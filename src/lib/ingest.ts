import { contentHash, type VideoDoc } from "./videodoc";
import { fetchCaptions, fetchMeta, type RawSegment } from "./youtube";
import { signContentHash } from "./sign";
import { store } from "./store";
import { transcribe } from "./whisper";

export class IngestError extends Error {
  constructor(public code: "not_found" | "no_transcript" | "bad_url", message?: string) {
    super(message ?? code);
  }
}

export type IngestOptions = {
  // Optional publicly reachable audio URL for Whisper fallback when captions
  // are missing. Supplied by a daemon, a licensed caption provider, or an
  // authenticated client upload — never produced by this service.
  audioUrl?: string;
};

export async function ingest(id: string, opts: IngestOptions = {}): Promise<VideoDoc> {
  const cached = await store.get(id);
  if (cached) return cached;

  const meta = await fetchMeta(id);
  if (!meta?.title) throw new IngestError("not_found");

  let segments: RawSegment[] = await fetchCaptions(id);
  let transcriptSource: "captions" | "whisper" = "captions";

  if (segments.length === 0) {
    if (opts.audioUrl) {
      const w = await transcribe({ audioUrl: opts.audioUrl });
      if (w && w.length > 0) {
        segments = w;
        transcriptSource = "whisper";
      }
    }
  }
  if (segments.length === 0) throw new IngestError("no_transcript");

  const hash = contentHash(segments);
  const now = new Date().toISOString();
  const doc: VideoDoc = {
    schema_version: "veriscope/videodoc/v1",
    id,
    url: `https://www.youtube.com/watch?v=${id}`,
    title: meta.title,
    channel: meta.channel ?? { id: "", name: "" },
    published_at: now,
    duration_s: segments[segments.length - 1]?.t ?? 0,
    transcript: segments,
    chapters: [],
    entities: [],
    claims: [],
    provenance: {
      source: "youtube",
      fetched_at: now,
      transcript_source: transcriptSource,
      model_versions: transcriptSource === "whisper" ? { asr: "openai/whisper-1" } : {},
    },
    content_hash: hash,
    signature: signContentHash(hash),
  };
  await store.put(doc);
  return doc;
}
