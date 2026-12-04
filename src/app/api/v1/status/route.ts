import { hasDb } from "@/lib/db";
import { hasBotId } from "@/lib/botid";

export const dynamic = "force-dynamic";

export async function GET() {
  const gateway = Boolean(process.env.AI_GATEWAY_API_KEY);
  return Response.json({
    service: "veriscope",
    version: "0.5.0",
    storage: hasDb() ? "neon" : "memory",
    signing: Boolean(process.env.VERISCOPE_SIGNING_KEY),
    embeddings: gateway,
    chat: gateway,
    whisper_fallback: gateway,
    ingest_mode: "async (waitUntil)",
    bot_protection: await hasBotId(),
    time: new Date().toISOString(),
  });
}
