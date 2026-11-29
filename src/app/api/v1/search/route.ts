import { store } from "@/lib/store";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = u.searchParams.get("q")?.trim();
  const limit = Math.min(Number(u.searchParams.get("limit")) || 20, 100);
  if (!q) return Response.json({ error: "missing_q" }, { status: 400 });

  const hits = await store.search(q, limit);
  return Response.json({
    query: q,
    count: hits.length,
    results: hits.map((h) => ({
      video_id: h.video_id,
      title: h.title,
      t: h.t,
      text: h.text,
      score: h.score,
      verify_url: `https://www.youtube.com/watch?v=${h.video_id}&t=${Math.floor(h.t)}`,
    })),
  });
}
