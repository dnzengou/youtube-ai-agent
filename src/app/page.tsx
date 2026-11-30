import Link from "next/link";
import { Steward } from "@/components/steward";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-24">
      <nav className="mb-16 flex items-center justify-between text-sm">
        <span className="font-mono tracking-tight">veriscope</span>
        <div className="flex gap-6 opacity-70">
          <Link href="/docs">docs</Link>
          <Link href="/mcp">mcp</Link>
          <Link href="/pricing">pricing</Link>
        </div>
      </nav>

      <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
        Veriscope. The agent's verifiable lens on YouTube.
      </h1>

      <p className="mt-6 max-w-xl text-lg opacity-80">
        Paste a YouTube URL. You get a signed <code className="font-mono text-base">VideoDoc</code> an
        agent can call, a chat that cites every claim with a timestamp, and a
        repurpose pass that drafts the post before you sign it.
      </p>

      <form action="/ingest" method="post" className="mt-10 flex gap-2">
        <input
          name="url"
          type="url"
          placeholder="https://www.youtube.com/watch?v=…"
          className="w-full rounded-md border border-current/20 bg-transparent px-4 py-3 font-mono text-sm outline-none focus:border-current"
          required
        />
        <button
          type="submit"
          className="rounded-md bg-accent px-5 py-3 text-sm font-medium text-white transition hover:opacity-90"
        >
          Scope it
        </button>
      </form>

      <section className="mt-16 border-t border-current/10 pt-10">
        <div className="font-mono text-xs uppercase tracking-wider opacity-60">Three ways out</div>
        <ol className="mt-4 grid gap-6 sm:grid-cols-3">
          <Step n="01" title="Chat">
            Ask anything. Every sentence ends with the second it came from.
          </Step>
          <Step n="02" title="Repurpose">
            One click → LinkedIn, X, newsletter or Shorts. Provenance on every draft.
          </Step>
          <Step n="03" title="Feed">
            Signed JSON over REST and MCP. Plug it into the agent you already have.
          </Step>
        </ol>
      </section>

      <section className="mt-16 border-t border-current/10 pt-10 text-sm">
        <div className="font-mono text-xs uppercase tracking-wider opacity-60">For agents</div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <CodeLink href="/.well-known/mcp.json" label="/.well-known/mcp.json" />
          <CodeLink href="/openapi.json" label="/openapi.json" />
          <CodeLink href="/llms.txt" label="/llms.txt" />
          <CodeLink href="/api/v1/status" label="/api/v1/status" />
        </div>
      </section>

      <footer className="mt-24 flex items-center justify-between text-xs opacity-60">
        <span>A Desired Solutions venture · Agent Economy</span>
        <Link href="https://desiredsolutions.me">desiredsolutions.me</Link>
      </footer>

      <Steward />
    </main>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <li>
      <div className="font-mono text-xs opacity-50">{n}</div>
      <div className="mt-1 text-sm font-semibold">{title}</div>
      <div className="mt-1 text-sm opacity-80">{children}</div>
    </li>
  );
}

function CodeLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="rounded-md border border-current/15 px-3 py-2 font-mono text-xs hover:border-current"
    >
      {label}
    </a>
  );
}
