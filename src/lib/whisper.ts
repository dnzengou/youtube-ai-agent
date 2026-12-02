import type { RawSegment } from "./youtube";

// Whisper via AI Gateway (OpenAI-compatible transcriptions endpoint).
// Caller supplies a URL to a publicly reachable audio file or an audio buffer.
// We never fetch YouTube audio ourselves — that belongs to a daemon or a
// licensed caption provider, out of band from this app.

type TranscribeInput = { audioUrl: string } | { audio: Blob; filename: string };

export function hasWhisper(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY);
}

export async function transcribe(input: TranscribeInput): Promise<RawSegment[] | null> {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) return null;

  let audio: Blob;
  let filename: string;
  if ("audioUrl" in input) {
    const r = await fetch(input.audioUrl);
    if (!r.ok) return null;
    audio = await r.blob();
    filename = new URL(input.audioUrl).pathname.split("/").pop() || "audio.mp3";
  } else {
    audio = input.audio;
    filename = input.filename;
  }

  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", "openai/whisper-1");
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "segment");

  const r = await fetch("https://ai-gateway.vercel.sh/v1/audio/transcriptions", {
    method: "POST",
    headers: { authorization: `Bearer ${key}` },
    body: form,
  });
  if (!r.ok) return null;
  const j = (await r.json()) as {
    segments?: Array<{ start: number; text: string }>;
    text?: string;
  };
  if (j.segments?.length) {
    return j.segments.map((s) => ({ t: s.start, text: s.text.trim() }));
  }
  // Fall back to a single segment if the provider skipped timestamps.
  if (j.text) return [{ t: 0, text: j.text.trim() }];
  return null;
}
