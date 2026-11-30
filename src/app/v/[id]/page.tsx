import { ingest, IngestError } from "@/lib/ingest";
import Link from "next/link";
import { Workspace } from "./workspace";

export default async function VideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let doc;
  try {
    doc = await ingest(id);
  } catch (e) {
    const code = e instanceof IngestError ? e.code : "ingest_failed";
    return (
      <main className="mx-auto max-w-2xl px-6 py-24">
        <h1 className="text-2xl font-semibold">Couldn't scope this one.</h1>
        <p className="mt-3 text-sm opacity-70">
          Reason: <code className="font-mono">{code}</code>. If the video has no
          captions, Whisper fallback lands when we wire the audio pipeline.
        </p>
        <Link href="/" className="mt-6 inline-block text-sm underline">
          ← back
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/" className="font-mono text-xs opacity-60 hover:opacity-100">
        ← veriscope
      </Link>
      <h1 className="mt-6 text-2xl font-semibold leading-tight">{doc.title}</h1>
      <div className="mt-2 text-sm opacity-70">
        {doc.channel.name} · {Math.round(doc.duration_s / 60)} min · {doc.transcript.length} segments
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <code className="rounded-md border border-current/10 px-2 py-1 font-mono opacity-70">
          hash {doc.content_hash.slice(0, 12)}…
        </code>
        {doc.signature && (
          <code className="rounded-md border border-accent/40 px-2 py-1 font-mono text-accent">
            signed
          </code>
        )}
      </div>

      <Workspace doc={doc} />
    </main>
  );
}
