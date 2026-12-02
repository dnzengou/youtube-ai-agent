import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { shares } from "@/lib/shares";
import { store } from "@/lib/store";

const FORMAT_LABEL: Record<string, string> = {
  linkedin: "LinkedIn post",
  x: "X thread",
  newsletter: "Newsletter",
  shorts: "Shorts script",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const s = await shares.get(id);
  if (!s) return { title: "Not found" };
  const title = `${FORMAT_LABEL[s.format] ?? "Draft"} · Veriscope`;
  const description = s.content.slice(0, 200).replace(/\[t=\d+(?:\.\d+)?\]/g, "").trim();
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: s.created_at,
      url: `/s/${s.id}`,
    },
    twitter: { card: "summary_large_image", title, description },
    alternates: { canonical: `/s/${s.id}` },
  };
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const s = await shares.get(id);
  if (!s) notFound();

  const doc = await store.get(s.video_id);
  const title = `${FORMAT_LABEL[s.format] ?? "Draft"}`;
  const plainText = s.content.replace(/\[t=\d+(?:\.\d+)?\]/g, "").trim();

  // JSON-LD: Article + CreativeWork linking back to the source video, and a
  // ClaimReview per cited timestamp for GEO (agent discovery + credibility).
  const cites = extractCites(s.content);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: title,
        datePublished: s.created_at,
        articleBody: plainText,
        author: { "@type": "Organization", name: "Veriscope" },
        publisher: {
          "@type": "Organization",
          name: "Desired Solutions",
          url: "https://desiredsolutions.me",
        },
        isBasedOn: doc?.url,
        identifier: s.provenance?.content_hash,
      },
      ...(doc
        ? [
            {
              "@type": "VideoObject",
              name: doc.title,
              uploadDate: doc.published_at,
              duration: `PT${Math.round(doc.duration_s)}S`,
              contentUrl: doc.url,
              embedUrl: `https://www.youtube.com/embed/${doc.id}`,
              author: { "@type": "Person", name: doc.channel.name },
            },
          ]
        : []),
      ...cites.slice(0, 20).map((t) => ({
        "@type": "ClaimReview",
        url: `${doc?.url ?? ""}&t=${Math.floor(t)}`,
        datePublished: s.created_at,
        itemReviewed: {
          "@type": "Claim",
          appearance: `${doc?.url ?? ""}&t=${Math.floor(t)}`,
        },
      })),
    ],
  };

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Link href="/" className="font-mono text-xs opacity-60 hover:opacity-100">
        ← veriscope
      </Link>

      <div className="mt-6 flex items-center gap-2 text-xs opacity-70">
        <span className="font-mono uppercase tracking-wider">{FORMAT_LABEL[s.format] ?? s.format}</span>
        <span>·</span>
        <time dateTime={s.created_at}>{s.created_at.slice(0, 10)}</time>
      </div>

      <h1 className="mt-2 text-2xl font-semibold leading-tight">
        {doc?.title ?? "Draft from a video"}
      </h1>

      <article className="prose-sm mt-6 whitespace-pre-wrap text-[15px] leading-relaxed">
        {renderWithCites(s.content, doc?.url ?? "")}
      </article>

      <footer className="mt-10 rounded-md border border-current/10 p-4 text-xs opacity-80">
        <div className="font-mono uppercase tracking-wider opacity-60">Provenance</div>
        <ul className="mt-2 space-y-1">
          {doc && (
            <li>
              Source:{" "}
              <a href={doc.url} target="_blank" rel="noreferrer" className="underline">
                {doc.title}
              </a>
            </li>
          )}
          {s.provenance?.content_hash != null && (
            <li className="font-mono">content-hash: {String(s.provenance.content_hash).slice(0, 24)}…</li>
          )}
          {s.provenance?.model != null && (
            <li className="font-mono">model: {String(s.provenance.model)}</li>
          )}
          <li>
            Drafted by an agent. A human signed off before publishing.{" "}
            <Link href="/docs" className="underline">How verification works</Link>.
          </li>
        </ul>
      </footer>

      <div className="mt-6 flex items-center justify-between text-xs opacity-60">
        <span>A Desired Solutions venture · Agent Economy</span>
        <Link href="/">Build your own</Link>
      </div>
    </main>
  );
}

function extractCites(text: string): number[] {
  const out: number[] = [];
  const re = /\[t=(\d+(?:\.\d+)?)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) out.push(Number(m[1]));
  return [...new Set(out)];
}

function renderWithCites(text: string, sourceUrl: string) {
  const parts = text.split(/(\[t=\d+(?:\.\d+)?\])/g);
  return parts.map((p, i) => {
    const m = p.match(/^\[t=(\d+(?:\.\d+)?)\]$/);
    if (!m) return <span key={i}>{p}</span>;
    const t = Math.floor(Number(m[1]));
    return (
      <a
        key={i}
        href={sourceUrl ? `${sourceUrl}&t=${t}` : "#"}
        target="_blank"
        rel="noreferrer"
        className="ml-0.5 inline-block rounded bg-accent/10 px-1.5 py-0.5 font-mono text-[11px] text-accent hover:bg-accent/20"
      >
        {fmt(t)}
      </a>
    );
  });
}

function fmt(t: number) {
  const m = Math.floor(t / 60),
    s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
