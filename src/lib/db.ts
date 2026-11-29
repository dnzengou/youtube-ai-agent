import { neon } from "@neondatabase/serverless";

const g = globalThis as unknown as { __veriscopeSql?: ReturnType<typeof neon> };

export function hasDb(): boolean {
  return !!process.env.DATABASE_URL;
}

export function sql() {
  if (!hasDb()) throw new Error("DATABASE_URL not set");
  return g.__veriscopeSql ?? (g.__veriscopeSql = neon(process.env.DATABASE_URL!));
}

let initPromise: Promise<void> | null = null;

// Lazy, idempotent schema install. The first query on a cold instance pays
// the cost; afterwards it's a module-scope resolved promise.
export function ensureSchema(): Promise<void> {
  if (!hasDb()) return Promise.resolve();
  if (!initPromise) {
    initPromise = (async () => {
      const q = sql();
      await q`CREATE EXTENSION IF NOT EXISTS vector`;
      await q`
        CREATE TABLE IF NOT EXISTS video_docs (
          id            TEXT PRIMARY KEY,
          doc           JSONB NOT NULL,
          content_hash  TEXT NOT NULL,
          created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await q`
        CREATE TABLE IF NOT EXISTS segments (
          video_id   TEXT NOT NULL REFERENCES video_docs(id) ON DELETE CASCADE,
          idx        INTEGER NOT NULL,
          t          DOUBLE PRECISION NOT NULL,
          text       TEXT NOT NULL,
          embedding  VECTOR(1536),
          PRIMARY KEY (video_id, idx)
        )
      `;
      await q`
        CREATE INDEX IF NOT EXISTS segments_embedding_idx
          ON segments USING hnsw (embedding vector_cosine_ops)
      `;
      await q`
        CREATE INDEX IF NOT EXISTS segments_text_trgm_idx
          ON segments USING gin (text gin_trgm_ops)
      `.catch(() => {
        // pg_trgm may be unavailable; search falls back to ILIKE.
      });
    })();
  }
  return initPromise;
}
