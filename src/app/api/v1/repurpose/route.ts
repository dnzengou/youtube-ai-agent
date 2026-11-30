import { z } from "zod";
import { store } from "@/lib/store";
import { ingest } from "@/lib/ingest";
import { chatOnce, CHAT_MODEL, hasLlm } from "@/lib/llm";
import { repurposeSystem } from "@/lib/prompts";
import { identityKey, paymentRequired, usage } from "@/lib/usage";

const Body = z.object({
  video_id: z.string(),
  format: z.enum(["linkedin", "x", "newsletter", "shorts"]),
});

export async function POST(req: Request) {
  if (!hasLlm()) {
    return Response.json(
      { error: "llm_not_configured", hint: "Set AI_GATEWAY_API_KEY." },
      { status: 503 },
    );
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });

  const key = identityKey(req);
  const quota = await usage.consume(key, "repurpose", 1);
  if (!quota.allowed) return paymentRequired(key, quota.used, quota.limit);

  const { video_id, format } = parsed.data;
  let doc = await store.get(video_id);
  if (!doc) {
    try {
      doc = await ingest(video_id);
    } catch {
      return Response.json({ error: "video_not_ingested" }, { status: 404 });
    }
  }

  const content = await chatOnce([{ role: "system", content: repurposeSystem(doc, format) }]);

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
