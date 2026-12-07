import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_BODY_BYTES = 200_000;

async function bridge(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const allowed = ["health", "v2", "agents", ".well-known", "mcp", "a2a"];
  if (!path.length || !allowed.includes(path[0]) || path.some(segment => !/^[a-zA-Z0-9._-]+$/.test(segment) || segment === "." || segment === "..")) {
    return NextResponse.json({ detail: "Unsupported platform route. The legacy signature demo is local only." }, { status: 404 });
  }
  const origin = request.headers.get("origin");
  const incoming = new URL(request.url);
  // Next's internal URL can use localhost while the browser uses 127.0.0.1.
  // Host is the public request authority; don't accept arbitrary forwarded hosts.
  const requestOrigin = `${incoming.protocol}//${request.headers.get("host") || incoming.host}`;
  if (origin && origin !== requestOrigin) return NextResponse.json({ detail: "Untrusted origin" }, { status: 403 });
  const base = process.env.BACKEND_URL || (!process.env.VERCEL ? "http://127.0.0.1:8000" : "");
  if (!base) return NextResponse.json({ detail: "Hosted API binding is not configured", mode: "setup-required" }, { status: 503 });
  try {
    const body = request.method === "GET" ? undefined : await boundedBody(request);
    const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
    const authorization = request.headers.get("authorization");
    if (authorization) headers.Authorization = authorization;
    const version = request.headers.get("mcp-protocol-version");
    if (version) headers["MCP-Protocol-Version"] = version;
    const url = new URL(`${base.replace(/\/$/, "")}/${path.join("/")}`);
    // URL base is trusted deployment configuration; no caller-supplied destination or cookies.
    const upstream = await fetch(url, { method: request.method, headers, body,
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(25000) });
    const bytes = await upstream.arrayBuffer();
    return new Response(bytes.byteLength ? bytes : null, { status: upstream.status, headers: {
      "Content-Type": upstream.headers.get("content-type") || "application/json", "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    if (error instanceof RangeError) return NextResponse.json({ detail: "Request too large" }, { status: 413 });
    return NextResponse.json({ detail: "Hosted API unavailable; no verification inferred" }, { status: 503 });
  }
}

async function boundedBody(request: Request): Promise<ArrayBuffer> {
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) { await reader.cancel(); throw new RangeError("Request too large"); }
      chunks.push(value);
    }
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes.buffer;
}

export const GET = bridge;
export const POST = bridge;
