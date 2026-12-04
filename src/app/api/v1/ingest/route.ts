import { z } from "zod";
import { waitUntil } from "@vercel/functions";
import { extractId } from "@/lib/youtube";
import { ingest, IngestError } from "@/lib/ingest";
import { jobs } from "@/lib/jobs";
import { duration, m } from "@/lib/metrics";

const Body = z.object({
  url: z.string().url(),
  audio_url: z.string().url().optional(),
  sync: z.boolean().optional(),
});

export async function POST(req: Request) {
  const startedAt = performance.now();
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    m("ingest.rejected", 1, { reason: "invalid_url" });
    return Response.json({ error: "invalid_url" }, { status: 400 });
  }

  const id = extractId(parsed.data.url);
  if (!id) {
    m("ingest.rejected", 1, { reason: "not_a_youtube_url" });
    return Response.json({ error: "not_a_youtube_url" }, { status: 400 });
  }

  if (parsed.data.sync) {
    try {
      const doc = await ingest(id, { audioUrl: parsed.data.audio_url });
      m("ingest.ok", 1, { mode: "sync", source: doc.provenance.transcript_source });
      duration("ingest.latency_ms", startedAt, { mode: "sync" });
      return Response.json(doc, { status: 200 });
    } catch (e) {
      const code = e instanceof IngestError ? e.code : "ingest_failed";
      m("ingest.error", 1, { mode: "sync", code });
      return Response.json({ error: code }, { status: e instanceof IngestError ? 422 : 500 });
    }
  }

  const job = await jobs.create(id);
  waitUntil(
    (async () => {
      const bgStart = performance.now();
      try {
        await jobs.setState(job.id, "running");
        const doc = await ingest(id, { audioUrl: parsed.data.audio_url });
        await jobs.setState(job.id, "done");
        m("ingest.ok", 1, { mode: "async", source: doc.provenance.transcript_source });
        duration("ingest.latency_ms", bgStart, { mode: "async" });
      } catch (e) {
        const code = e instanceof IngestError ? e.code : "ingest_failed";
        await jobs.setState(job.id, "error", code);
        m("ingest.error", 1, { mode: "async", code });
      }
    })(),
  );
  m("ingest.queued", 1);
  return Response.json(
    { job_id: job.id, video_id: id, state: job.state, poll_url: `/api/v1/job/${job.id}` },
    { status: 202 },
  );
}
