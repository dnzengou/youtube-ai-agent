import { jobs } from "@/lib/jobs";
import { store } from "@/lib/store";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const job = await jobs.get(id);
  if (!job) return Response.json({ error: "not_found" }, { status: 404 });

  const doc = job.state === "done" ? await store.get(job.video_id) : null;
  return Response.json({
    id: job.id,
    video_id: job.video_id,
    state: job.state,
    error: job.error,
    created_at: job.created_at,
    updated_at: job.updated_at,
    doc_url: doc ? `/api/v1/video/${doc.id}` : null,
    workspace_url: doc ? `/v/${doc.id}` : null,
  });
}
