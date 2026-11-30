"use client";

import { useEffect, useState } from "react";

// DS voice: specific over clever, mechanism over benefit, agents draft humans sign.
// Three moves in the opener: number/name, mechanism, commitment.

type Exit = "chat" | "repurpose" | "feed" | null;

export function Steward({ videoId }: { videoId?: string }) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Exit>(null);

  useEffect(() => {
    try {
      const seen = localStorage.getItem("vs.steward.seen");
      if (!seen) setOpen(true);
      const prev = localStorage.getItem("vs.steward.exit") as Exit;
      if (prev) setChoice(prev);
    } catch {
      setOpen(true);
    }
  }, []);

  function pick(exit: Exit) {
    setChoice(exit);
    try {
      localStorage.setItem("vs.steward.seen", "1");
      if (exit) localStorage.setItem("vs.steward.exit", exit);
    } catch {}
    if (videoId && exit && exit !== "feed") {
      // Nudge the tab active on the workspace by storing it. The workspace
      // reads this on mount; if we're on landing, the user still gets their
      // chosen tab when they open a video.
      try {
        localStorage.setItem("vs.workspace.tab", exit);
      } catch {}
      // Fire a storage event for same-tab listeners.
      window.dispatchEvent(new Event("vs:tab"));
    }
    setTimeout(() => setOpen(false), 300);
  }

  function dismiss() {
    try {
      localStorage.setItem("vs.steward.seen", "1");
    } catch {}
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[min(92vw,380px)] rounded-lg border border-current/15 bg-[rgb(var(--bg))] p-5 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="font-mono text-[11px] uppercase tracking-wider opacity-60">
          Veriscope
        </div>
        <button
          onClick={dismiss}
          aria-label="Dismiss"
          className="-mr-1 -mt-1 rounded p-1 text-xs opacity-50 hover:opacity-100"
        >
          ✕
        </button>
      </div>

      <p className="mt-2 text-sm leading-relaxed">
        <strong>One primitive, two surfaces.</strong> Paste a YouTube URL and I
        turn it into a signed <code className="font-mono">VideoDoc</code> your
        agents can call. A human signs before anything ships.
      </p>

      <div className="mt-4 text-[11px] font-mono uppercase tracking-wider opacity-60">
        Three ways out — pick one
      </div>
      <div className="mt-2 flex flex-col gap-1.5 text-sm">
        <PickBtn label="Chat the video" sub="Answers cite the second." onClick={() => pick("chat")} active={choice === "chat"} />
        <PickBtn label="Repurpose it" sub="LinkedIn, X, newsletter, Shorts." onClick={() => pick("repurpose")} active={choice === "repurpose"} />
        <PickBtn label="Pipe it into my agent" sub="REST + MCP, signed JSON." onClick={() => pick("feed")} active={choice === "feed"} />
      </div>

      <p className="mt-4 text-[11px] opacity-50">
        Build leverage. Keep the upside.
      </p>
    </div>
  );
}

function PickBtn({
  label,
  sub,
  onClick,
  active,
}: {
  label: string;
  sub: string;
  onClick: () => void;
  active: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "rounded-md border px-3 py-2 text-left transition " +
        (active
          ? "border-accent bg-accent/5 text-accent"
          : "border-current/15 hover:border-current")
      }
    >
      <div className="text-sm font-medium">{label}</div>
      <div className="mt-0.5 text-xs opacity-70">{sub}</div>
    </button>
  );
}
