import { z } from "zod";
import { store } from "@/lib/store";
import { ingest } from "@/lib/ingest";
import { chatStream, hasLlm } from "@/lib/llm";
import { chatSystem } from "@/lib/prompts";
import { identityKey, paymentRequired, usage } from "@/lib/usage";

const Body = z.object({
  video_id: z.string(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
    .min(1),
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
  const quota = await usage.consume(key, "chat", 1);
  if (!quota.allowed) return paymentRequired(key, quota.used, quota.limit);

  const { video_id, messages } = parsed.data;
  let doc = await store.get(video_id);
  if (!doc) {
    try {
      doc = await ingest(video_id);
    } catch {
      return Response.json({ error: "video_not_ingested" }, { status: 404 });
    }
  }

  const stream = await chatStream([
    { role: "system", content: chatSystem(doc) },
    ...messages,
  ]);
  return new Response(stream, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "x-veriscope-video": video_id,
      "x-veriscope-content-hash": doc.content_hash,
      "x-veriscope-quota-used": String(quota.used),
      "x-veriscope-quota-limit": String(quota.limit),
    },
  });
}
