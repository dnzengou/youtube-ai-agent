import { z } from "zod";
import { shares } from "@/lib/shares";
import { checkBot } from "@/lib/botid";
import { m } from "@/lib/metrics";

const Body = z.object({
  video_id: z.string(),
  format: z.enum(["linkedin", "x", "newsletter", "shorts"]),
  content: z.string().min(1),
  provenance: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(req: Request) {
  const bot = await checkBot();
  if (bot.isBot) {
    m("share.rejected", 1, { reason: "bot" });
    return Response.json({ error: "bot_rejected" }, { status: 403 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });

  const s = await shares.put(parsed.data);
  m("share.ok", 1, { format: parsed.data.format });
  return Response.json({ id: s.id, url: `/s/${s.id}` });
}
