"use client";

import { useEffect, useState } from "react";
import type { VideoDoc } from "@/lib/videodoc";

type Tab = "chat" | "repurpose" | "feed";
type Format = "linkedin" | "x" | "newsletter" | "shorts";

export function Workspace({ doc }: { doc: VideoDoc }) {
  const [tab, setTab] = useState<Tab>("chat");
  useEffect(() => {
    try {
      const pref = localStorage.getItem("vs.workspace.tab") as Tab | null;
      if (pref === "chat" || pref === "repurpose" || pref === "feed") setTab(pref);
    } catch {}
  }, []);
  return (
    <>
      <nav className="mt-8 flex gap-1 border-b border-current/10 text-sm">
        <TabBtn active={tab === "chat"} onClick={() => setTab("chat")}>Chat</TabBtn>
        <TabBtn active={tab === "repurpose"} onClick={() => setTab("repurpose")}>Repurpose</TabBtn>
        <TabBtn active={tab === "feed"} onClick={() => setTab("feed")}>Feed</TabBtn>
      </nav>
      <section className="mt-6">
        {tab === "chat" && <Chat doc={doc} />}
        {tab === "repurpose" && <Repurpose doc={doc} />}
        {tab === "feed" && <Feed doc={doc} />}
      </section>
    </>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "border-b-2 px-4 py-2 transition " +
        (active
          ? "border-accent text-current"
          : "border-transparent opacity-60 hover:opacity-100")
      }
    >
      {children}
    </button>
  );
}

function Chat({ doc }: { doc: VideoDoc }) {
  const [msgs, setMsgs] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || streaming) return;
    const next = [...msgs, { role: "user" as const, content: input.trim() }];
    setMsgs(next);
    setInput("");
    setStreaming(true);

    const r = await fetch("/api/v1/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ video_id: doc.id, messages: next }),
    });
    if (!r.ok || !r.body) {
      setMsgs([...next, { role: "assistant", content: `(error: ${r.status})` }]);
      setStreaming(false);
      return;
    }
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let acc = "";
    setMsgs([...next, { role: "assistant", content: "" }]);
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += dec.decode(value, { stream: true });
      setMsgs([...next, { role: "assistant", content: acc }]);
    }
    setStreaming(false);
  }

  return (
    <div>
      <div className="min-h-[200px] space-y-4 text-sm">
        {msgs.length === 0 && (
          <p className="opacity-60">
            Ask something concrete — "what's the one claim here with a number", "where does the speaker contradict themselves", "what's the actionable step".
          </p>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "" : "pl-0"}>
            <div className="mb-1 font-mono text-xs uppercase tracking-wider opacity-50">
              {m.role === "user" ? "you" : "veriscope"}
            </div>
            <div className="whitespace-pre-wrap">
              {renderWithCites(m.content, doc)}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="mt-6 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={streaming ? "…" : "Ask the video"}
          disabled={streaming}
          className="w-full rounded-md border border-current/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-current"
        />
        <button
          type="submit"
          disabled={streaming}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </div>
  );
}

function renderWithCites(text: string, doc: VideoDoc) {
  const parts = text.split(/(\[t=\d+(?:\.\d+)?\])/g);
  return parts.map((p, i) => {
    const m = p.match(/^\[t=(\d+(?:\.\d+)?)\]$/);
    if (!m) return <span key={i}>{p}</span>;
    const t = Math.floor(Number(m[1]));
    return (
      <a
        key={i}
        href={`${doc.url}&t=${t}`}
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

const FORMATS: { key: Format; label: string }[] = [
  { key: "linkedin", label: "LinkedIn post" },
  { key: "x", label: "X thread" },
  { key: "newsletter", label: "Newsletter" },
  { key: "shorts", label: "Shorts script" },
];

function Repurpose({ doc }: { doc: VideoDoc }) {
  const [format, setFormat] = useState<Format>("linkedin");
  const [out, setOut] = useState<string | null>(null);
  const [prov, setProv] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  async function generate() {
    setLoading(true);
    setOut(null);
    setProv(null);
    setShareUrl(null);
    const r = await fetch("/api/v1/repurpose", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ video_id: doc.id, format }),
    });
    const j = await r.json();
    setOut(j.content ?? `(error: ${j.error ?? r.status})`);
    setProv(j.provenance ?? null);
    setLoading(false);
  }

  async function share() {
    if (!out || !prov) return;
    setSharing(true);
    const r = await fetch("/api/v1/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ video_id: doc.id, format, content: out, provenance: prov }),
    });
    const j = await r.json();
    if (j.url) setShareUrl(j.url);
    setSharing(false);
  }

  async function copyLink() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(`${location.origin}${shareUrl}`);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {FORMATS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFormat(f.key)}
            className={
              "rounded-md border px-3 py-1.5 text-sm transition " +
              (format === f.key
                ? "border-accent bg-accent/10 text-accent"
                : "border-current/20 hover:border-current")
            }
          >
            {f.label}
          </button>
        ))}
        <button
          onClick={generate}
          disabled={loading}
          className="ml-auto rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Drafting…" : "Draft"}
        </button>
      </div>
      {out && (
        <article className="mt-6 whitespace-pre-wrap rounded-md border border-current/15 p-4 text-sm leading-relaxed">
          {renderWithCites(out, doc)}
        </article>
      )}
      {prov && (
        <footer className="mt-3 flex flex-wrap items-center gap-3 font-mono text-[11px] opacity-60">
          <span>
            provenance: {String(prov.model)} · hash {String(prov.content_hash).slice(0, 12)}… · drafted {String(prov.generated_at).slice(0, 19)}
          </span>
          {!shareUrl ? (
            <button
              onClick={share}
              disabled={sharing}
              className="ml-auto rounded border border-current/30 px-2 py-1 hover:border-current disabled:opacity-50"
            >
              {sharing ? "publishing…" : "publish share link"}
            </button>
          ) : (
            <span className="ml-auto flex items-center gap-2">
              <a href={shareUrl} target="_blank" rel="noreferrer" className="text-accent underline">
                {shareUrl}
              </a>
              <button
                onClick={copyLink}
                className="rounded border border-current/30 px-2 py-1 hover:border-current"
              >
                copy
              </button>
            </span>
          )}
        </footer>
      )}
    </div>
  );
}

function Feed({ doc }: { doc: VideoDoc }) {
  const curl = `curl ${typeof location !== "undefined" ? location.origin : ""}/api/v1/video/${doc.id}`;
  const mcp = JSON.stringify(
    {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_video", arguments: { url_or_id: doc.id } },
    },
    null,
    2,
  );
  return (
    <div className="space-y-6 text-sm">
      <div>
        <div className="mb-2 font-mono text-xs uppercase tracking-wider opacity-60">REST</div>
        <pre className="overflow-x-auto rounded-md border border-current/15 p-3 font-mono text-xs">{curl}</pre>
      </div>
      <div>
        <div className="mb-2 font-mono text-xs uppercase tracking-wider opacity-60">MCP (POST /mcp)</div>
        <pre className="overflow-x-auto rounded-md border border-current/15 p-3 font-mono text-xs">{mcp}</pre>
      </div>
      <div>
        <div className="mb-2 font-mono text-xs uppercase tracking-wider opacity-60">Transcript ({doc.transcript.length} segments)</div>
        <ol className="max-h-80 space-y-1 overflow-y-auto">
          {doc.transcript.slice(0, 200).map((s, i) => (
            <li key={i} className="flex gap-3">
              <a
                href={`${doc.url}&t=${Math.floor(s.t)}`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 font-mono text-[11px] opacity-50 hover:text-accent"
              >
                {fmt(s.t)}
              </a>
              <span className="text-xs">{s.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
