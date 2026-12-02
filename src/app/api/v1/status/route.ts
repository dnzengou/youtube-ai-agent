import { hasDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  const gateway = Boolean(process.env.AI_GATEWAY_API_KEY);
  return Response.json({
    service: "veriscope",
    version: "0.4.0",
    storage: hasDb() ? "neon" : "memory",
    signing: Boolean(process.env.VERISCOPE_SIGNING_KEY),
    embeddings: gateway,
    chat: gateway,
    whisper_fallback: gateway, // requires caller to supply audio_url
    ingest_mode: "async (waitUntil)",
    time: new Date().toISOString(),
  });
}
