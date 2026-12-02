import { z } from "zod";
import { shares } from "@/lib/shares";

const Body = z.object({
  video_id: z.string(),
  format: z.enum(["linkedin", "x", "newsletter", "shorts"]),
  content: z.string().min(1),
  provenance: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const s = await shares.put(parsed.data);
  return Response.json({
    id: s.id,
    url: `/s/${s.id}`,
  });
}
