import { z } from "zod";
import { waitUntil } from "@vercel/functions";
import { extractId } from "@/lib/youtube";
import { ingest, IngestError } from "@/lib/ingest";
import { jobs } from "@/lib/jobs";

const Body = z.object({
  url: z.string().url(),
  audio_url: z.string().url().optional(),
  // "sync": true waits for the VideoDoc (for small videos / CLI use). Default
  // is async: enqueue and return a job envelope the client polls.
  sync: z.boolean().optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "invalid_url" }, { status: 400 });

  const id = extractId(parsed.data.url);
  if (!id) return Response.json({ error: "not_a_youtube_url" }, { status: 400 });

  if (parsed.data.sync) {
    try {
      const doc = await ingest(id, { audioUrl: parsed.data.audio_url });
      return Response.json(doc, { status: 200 });
    } catch (e) {
      if (e instanceof IngestError) return Response.json({ error: e.code }, { status: 422 });
      return Response.json({ error: "ingest_failed" }, { status: 500 });
    }
  }

  // Async: create a job, kick off work in the background, return 202.
  const job = await jobs.create(id);
  waitUntil(
    (async () => {
      try {
        await jobs.setState(job.id, "running");
        await ingest(id, { audioUrl: parsed.data.audio_url });
        await jobs.setState(job.id, "done");
      } catch (e) {
        const code = e instanceof IngestError ? e.code : "ingest_failed";
        await jobs.setState(job.id, "error", code);
      }
    })(),
  );
  return Response.json(
    {
      job_id: job.id,
      video_id: id,
      state: job.state,
      poll_url: `/api/v1/job/${job.id}`,
    },
    { status: 202 },
  );
}
