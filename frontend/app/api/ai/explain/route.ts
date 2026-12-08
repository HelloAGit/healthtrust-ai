import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";
import { createExplanationAPI } from "../../../../lib/explanation-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const handlers = createExplanationAPI(async (model, system, prompt) => {
  const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY, baseURL: "https://api.anthropic.com/v1" });
  return generateText({ model: anthropic(model), system, prompt,
    maxOutputTokens: 512, maxRetries: 0, abortSignal: AbortSignal.timeout(20_000),
    providerOptions: { anthropic: { thinking: { type: "disabled" } } },
  });
});
export const GET = handlers.GET;
export const POST = handlers.POST;
