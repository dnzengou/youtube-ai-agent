import { z } from "zod";
import { store } from "@/lib/store";
import { ingest } from "@/lib/ingest";
import { chatOnce, CHAT_MODEL, hasLlm } from "@/lib/llm";
import { repurposeSystem } from "@/lib/prompts";
import { identityKey, paymentRequired, usage } from "@/lib/usage";
import { checkBot } from "@/lib/botid";
import { duration, m } from "@/lib/metrics";

const Body = z.object({
  video_id: z.string(),
  format: z.enum(["linkedin", "x", "newsletter", "shorts"]),
});

export async function POST(req: Request) {
  const startedAt = performance.now();

  if (!hasLlm()) {
    m("repurpose.rejected", 1, { reason: "no_llm" });
    return Response.json(
      { error: "llm_not_configured", hint: "Set AI_GATEWAY_API_KEY." },
      { status: 503 },
    );
  }
  const bot = await checkBot();
  if (bot.isBot) {
    m("repurpose.rejected", 1, { reason: "bot" });
    return Response.json({ error: "bot_rejected" }, { status: 403 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    m("repurpose.rejected", 1, { reason: "bad_request" });
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const key = identityKey(req);
  const quota = await usage.consume(key, "repurpose", 1);
  if (!quota.allowed) {
    m("repurpose.rejected", 1, { reason: "quota" });
    return paymentRequired(key, quota.used, quota.limit);
  }

  const { video_id, format } = parsed.data;
  let doc = await store.get(video_id);
  if (!doc) {
    try {
      doc = await ingest(video_id);
    } catch {
      m("repurpose.rejected", 1, { reason: "no_video" });
      return Response.json({ error: "video_not_ingested" }, { status: 404 });
    }
  }

  const content = await chatOnce([{ role: "system", content: repurposeSystem(doc, format) }]);
  m("repurpose.ok", 1, { format });
  duration("repurpose.latency_ms", startedAt, { format });

  return Response.json(
    {
      format,
      content,
      provenance: {
        source_video_id: video_id,
        source_url: doc.url,
        content_hash: doc.content_hash,
        model: CHAT_MODEL,
        generated_at: new Date().toISOString(),
      },
    },
    { headers: { "x-veriscope-quota-used": String(quota.used), "x-veriscope-quota-limit": String(quota.limit) } },
  );
}
