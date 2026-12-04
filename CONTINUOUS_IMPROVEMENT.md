# Veriscope — Continuous Improvement Pass

The repeatable, executable version of the recurring "run another round" prompt. Every round is a PR. Every item has a Definition of Done.

## How to run a round

```
/round N       # where N is the round number
```

Each round goes through the gates below in order. Ship what passes DoD; defer what needs a decision I alone can't make.

---

## Gate 1 — Does it still run?

- [ ] `npm install && npm run build` green locally.
- [ ] `/api/v1/status` reports current `storage`, `signing`, `embeddings`, `chat`, `whisper_fallback`.
- [ ] Vercel preview URL on the branch returns 200 on `/`, `/docs`, `/pricing`, `/.well-known/mcp.json`, `/llms.txt`, `/openapi.json`.
- [ ] Production URL serves latest `main` (dashboard check).

## Gate 2 — Trim. Keep what pays rent.

Delete any code that does not pass one of:
- it is on the value-prop critical path (ingest → VideoDoc → chat/repurpose/feed/share);
- it is an agent-discovery surface (`llms.txt`, `/.well-known/*`, OpenAPI, JSON-LD);
- it is a trust surface (content_hash, signatures, provenance);
- it is on the ARM funnel (quota, share, pricing, Stripe hooks).

**DoD:** PR's `diff --stat` shows deletions ≥ 15% of this round's additions, OR a written line in the PR body saying nothing qualified.

## Gate 3 — Streamline UX, one steward.

- One primary CTA per screen.
- First-visit steward uses DS voice: three-moves opener → three-ways-out picker.
- Workspace honors the stored exit choice.
- No tour, no tooltips, no empty-state grids with > 3 CTAs.
- **DoD:** click-count from landing to a signed `VideoDoc` is ≤ 2 on the golden path.

## Gate 4 — Remove single points of failure.

- Every service has a memory fallback for local dev (store, shares, jobs, usage).
- AI calls route through AI Gateway (one key, model-swappable).
- No direct provider SDK pinning (`@ai-sdk/anthropic`, raw `openai`) unless the user asked.
- Crypto signing is optional (works unsigned).
- **DoD:** `/api/v1/status` works with every env var empty and every env var set — both runs.

## Gate 5 — Production readiness.

Each round ticks the next unticked box. Order is ROI-ranked (RRSS → ARM).

1. [x] Agent-SEO/GEO surface shipped (`llms.txt`, `ai.txt`, `/.well-known/*`, OpenAPI, sitemap).
2. [x] Persistence + semantic search (Neon + pgvector, embeddings via Gateway).
3. [x] Cite-first chat + Repurpose + Shares (JSON-LD `ClaimReview` per cite).
4. [x] Async ingest + Whisper fallback hook (waitUntil + jobs table).
5. [x] Per-identity metering + DS-voice steward.
6. [ ] **Observability** — `metric()` from `@vercel/functions` on every meaningful handler.
7. [ ] **Abuse protection** — Vercel BotID on `/api/v1/chat`, `/api/v1/repurpose`, `/api/v1/share`.
8. [ ] **Per-share OG image** — dynamic 1200×630 per `/s/[id]`.
9. [ ] **`vercel.ts`** replacing `vercel.json` (TypeScript config).
10. [ ] **Smoke tests** — one script that posts `/api/v1/ingest` (sync) + queries `/api/v1/search` + calls `/mcp`.
11. [ ] Clerk + Stripe wired (Marketplace install + env vars by owner).
12. [ ] Weekly digest email via Vercel Schedules.
13. [ ] Vercel Workflows for multi-step ingest (chapters + entities + claims extraction).
14. [ ] Rolling Releases on production branch.

## Gate 6 — Agent-detectable SEO (GEO).

- Landing: site-wide JSON-LD (`Organization` + `SoftwareApplication` with `Offers`).
- Share page: JSON-LD `@graph` with `Article` + `VideoObject` + one `ClaimReview` per cite.
- Signed responses on paid plan (Ed25519 over `content_hash`).
- `llms.txt`, `ai.txt`, `/.well-known/ai-plugin.json`, `/.well-known/mcp.json`, `/openapi.json` — all 200.
- Dynamic sitemap includes recent shares.
- **DoD:** rich-results checker passes on `/` and `/s/[any-id]`.

## Gate 7 — Credibility / trust (verifiability, traceability).

- Every chat answer renders `[t=N]` chips linking to the second on YouTube.
- Every repurposed draft carries `provenance: { source_video_id, content_hash, model, generated_at }` on its page.
- "Agents draft. Humans sign." visible on share pages.
- Content hash shown as badge on the workspace.
- **DoD:** no generated claim without a timestamp or a provenance footer.

## Gate 8 — Low-hanging fruit for commercial success.

Pick one new fruit per round if the queue above is clear:

- Public share pages → back-links + social cards (shipped).
- "Add to your agent in 30s" button on `/mcp` with copy-paste config.
- `/channel/[id]` page: ingest a channel's last N videos, offer a weekly digest.
- Chrome extension that posts a URL to `/api/v1/ingest`.
- Zapier/Make connector exposing the MCP tools over REST.

## Gate 9 — The shorthand

Interpretation of the user's shorthand symbols:

- **RRSS** = Reach, Resonance, Signal, Sale (funnel).
- **ARM** = Acquisition, Retention, Monetization (lifecycle).
- **KafCade / KafCa E+Im + Bl+Ci** = read as the order in which to apply changes: **K**eep the primitive, **a**mplify the surface, **f**ix what leaks; then **E**xtend + **Im**plement, finally **Bl**ock (abuse) + **Ci** (CI). Treated as a prioritization reminder, not a feature list.
- **B+P+D** = **B**uild, **P**rove, **D**istribute — same as "one usable primitive, then prove it with a share, then distribute via the agent surface".

## Reporting

Every round's PR opens with:

1. **TRL before → after** (1-9).
2. **Golden path** — one line showing clicks or calls proven.
3. **What moved on the Gate-5 checklist.**
4. **What was deferred and why.**
