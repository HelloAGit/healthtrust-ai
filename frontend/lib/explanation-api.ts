import { createHash, timingSafeEqual } from "node:crypto";
import { explanationAgents, explanationScenarios } from "./explanation-scenarios";

type Completion = { text: string; response: { modelId?: string }; usage: { inputTokens?: number; outputTokens?: number } };
export type Explain = (model: string, system: string, prompt: string) => Promise<Completion>;

export function createExplanationAPI(complete: Explain) {
  // Per-instance defence only; provider-side budgets are required for a global cap.
  let quota = { since: 0, count: 0, last: 0, inFlight: false };
  const models = new Set(["claude-haiku-5-5", "claude-haiku-4-5", "claude-haiku-4-5-20251001"]);
  const system = "You explain fixed technical evidence for the HealthTrust AI synthetic research demonstration. " +
    "Respond in plain text, at most 120 words. Describe the selected agent's role, the supplied deterministic outcome and a safe next step. " +
    "These are fictional demonstration scenarios, not actual stored records. Do not invent evidence, proof verification, transactions or capabilities. " +
    "You cannot override the deterministic outcome, authenticate anyone, issue credentials, approve disclosure, call tools, sign, spend, or make hiring, clinical or professional eligibility decisions. " +
    "State that your response is advisory and that human review remains required.";

  function reply(body: object, status = 200, headers?: Record<string, string>) {
    return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers } });
  }
  function settings() {
    const model = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
    const enabled = process.env.ENABLE_ANTHROPIC_EXPLANATIONS === "true";
    const token = process.env.AI_EXPLANATIONS_ACCESS_TOKEN || "";
    const configured = Boolean(process.env.ANTHROPIC_API_KEY && token.length >= 32 && models.has(model));
    return { model, enabled, token, configured };
  }

  async function GET() {
    const { enabled, configured } = settings();
    return reply({ enabled, configured, ready: enabled && configured, provider_connection: "untested",
      advisory_only: true, credential_operations_enabled: false });
  }

  async function POST(request: Request) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    if (origin && origin !== `${url.protocol}//${request.headers.get("host") || url.host}`) {
      return reply({ detail: "Untrusted origin" }, 403);
    }
    const config = settings();
    if (!config.enabled || !config.configured) return reply({ detail: "Anthropic explanations require server configuration. No live inference was performed.", mode: "setup-required" }, 503);
    const authorization = request.headers.get("authorization") || "";
    const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const digest = (value: string) => createHash("sha256").update(value).digest();
    if (!supplied || supplied.length > 512 || !timingSafeEqual(digest(supplied), digest(config.token))) {
      return reply({ detail: "A valid AI explanation access token is required." }, 401);
    }
    let body: Record<string, unknown>;
    try {
      // Bound the actual stream; Content-Length is caller-controlled.
      const reader = request.body?.getReader();
      if (!reader) return reply({ detail: "Choose an agent and synthetic scenario." }, 400);
      let length = 0;
      const chunks: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > 1024) { await reader.cancel(); return reply({ detail: "Request too large" }, 413); }
        chunks.push(value);
      }
      const bytes = new Uint8Array(length);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid request");
      body = parsed as Record<string, unknown>;
    } catch { return reply({ detail: "Invalid JSON request" }, 400); }
    if (Object.keys(body).some(key => !["agent", "scenario"].includes(key)) ||
        !explanationAgents.includes(body.agent as typeof explanationAgents[number]) ||
        typeof body.scenario !== "string" || !Object.hasOwn(explanationScenarios, body.scenario)) {
      return reply({ detail: "Only a listed agent and synthetic scenario are accepted. Free text and credential data are not accepted." }, 400);
    }
    const now = Date.now();
    if (now - quota.since >= 3_600_000 && !quota.inFlight) quota = { since: now, count: 0, last: 0, inFlight: false };
    if (quota.inFlight || quota.count >= 30 || now - quota.last < 10_000) {
      return reply({ detail: "Explanation rate limit reached. Try again later." }, 429, { "Retry-After": quota.count >= 30 ? "3600" : "10" });
    }
    quota.count++; quota.last = now; quota.inFlight = true;
    try {
      const scenario = explanationScenarios[body.scenario as keyof typeof explanationScenarios];
      const result = await complete(config.model, system, `Agent: ${body.agent}. Fixed synthetic scenario: ${scenario.facts}`);
      if (!result.text.trim()) throw new Error("No explanation returned");
      return reply({ mode: "live-anthropic", advisory_only: true, context: "fixed-synthetic-scenario",
        agent: body.agent, scenario: body.scenario, explanation: result.text,
        model: result.response.modelId || config.model,
        usage: { input_tokens: result.usage.inputTokens, output_tokens: result.usage.outputTokens },
        cryptographic_verification: "not-performed-by-llm", credential_operations_enabled: false });
    } catch {
      // Never return/log provider errors: they can contain headers or request data.
      return reply({ detail: "Anthropic did not return an explanation. Check the server API key, model access, billing and provider availability. No verification result was changed." }, 502);
    } finally { quota.inFlight = false; }
  }

  return { GET, POST };
}
