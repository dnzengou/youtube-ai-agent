import { hasDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    service: "veriscope",
    version: "0.3.0",
    storage: hasDb() ? "neon" : "memory",
    signing: Boolean(process.env.VERISCOPE_SIGNING_KEY),
    embeddings: Boolean(process.env.AI_GATEWAY_API_KEY),
    time: new Date().toISOString(),
  });
}
