#!/usr/bin/env node
// Smoke test: exercises the golden path against a running server.
//   node scripts/smoke.mjs [BASE_URL]
// Default BASE_URL is http://localhost:3000. Requires a public YouTube video
// with captions. Exits non-zero on failure.

const base = process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000";
const sample = process.env.SMOKE_VIDEO ?? "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

let failures = 0;
function ok(label, cond, extra = "") {
  const mark = cond ? "✔" : "✘";
  console.log(`${mark} ${label}${extra ? " — " + extra : ""}`);
  if (!cond) failures++;
}

async function j(path, init = {}) {
  const r = await fetch(new URL(path, base), init);
  const text = await r.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, headers: r.headers };
}

const status = await j("/api/v1/status");
ok("status endpoint", status.status === 200, `storage=${status.data.storage}`);

const llmsTxt = await fetch(new URL("/llms.txt", base));
ok("llms.txt", llmsTxt.status === 200);

const mcpManifest = await j("/.well-known/mcp.json");
ok("mcp manifest", mcpManifest.status === 200);

const openapi = await j("/openapi.json");
ok("openapi", openapi.status === 200 && openapi.data.openapi?.startsWith("3."));

const ingest = await j("/api/v1/ingest", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ url: sample, sync: true }),
});
ok(
  "ingest (sync)",
  ingest.status === 200 && typeof ingest.data.content_hash === "string",
  `segments=${ingest.data?.transcript?.length ?? 0}`,
);

const vid = ingest.data?.id;
if (vid) {
  const fetchDoc = await j(`/api/v1/video/${vid}`);
  ok("video fetch", fetchDoc.status === 200 && fetchDoc.data.id === vid);

  const quote = await j(`/api/v1/quote?id=${vid}&t=5`);
  ok("quote", quote.status === 200 && typeof quote.data.quote === "string");
}

const mcpCall = await j("/mcp", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    jsonrpc: "2.0", id: 1, method: "tools/list",
  }),
});
ok("mcp tools/list", mcpCall.status === 200 && Array.isArray(mcpCall.data.result?.tools));

process.exit(failures ? 1 : 0);
