import type { VideoDoc } from "./videodoc";
import { ensureSchema, hasDb, sql } from "./db";
import { embedBatch } from "./embed";

export interface Store {
  get(id: string): Promise<VideoDoc | null>;
  put(doc: VideoDoc): Promise<void>;
  list(limit?: number): Promise<VideoDoc[]>;
  search(q: string, limit?: number): Promise<SearchHit[]>;
}

export type SearchHit = {
  video_id: string;
  title: string;
  t: number;
  text: string;
  score: number;
};

class MemoryStore implements Store {
  private m = new Map<string, VideoDoc>();
  async get(id: string) {
    return this.m.get(id) ?? null;
  }
  async put(doc: VideoDoc) {
    this.m.set(doc.id, doc);
  }
  async list(limit = 50) {
    return Array.from(this.m.values()).slice(0, limit);
  }
  async search(q: string, limit = 20) {
    const ql = q.toLowerCase();
    const hits: SearchHit[] = [];
    for (const d of this.m.values()) {
      for (const s of d.transcript) {
        if (s.text.toLowerCase().includes(ql)) {
          hits.push({ video_id: d.id, title: d.title, t: s.t, text: s.text, score: 1 });
          if (hits.length >= limit) return hits;
        }
      }
    }
    return hits;
  }
}

class NeonStore implements Store {
  async get(id: string) {
    await ensureSchema();
    const rows = (await sql()`SELECT doc FROM video_docs WHERE id = ${id}`) as Array<{ doc: VideoDoc }>;
    return rows[0]?.doc ?? null;
  }

  async put(doc: VideoDoc) {
    await ensureSchema();
    const q = sql();
    await q`
      INSERT INTO video_docs (id, doc, content_hash)
      VALUES (${doc.id}, ${JSON.stringify(doc)}::jsonb, ${doc.content_hash})
      ON CONFLICT (id) DO UPDATE SET doc = EXCLUDED.doc, content_hash = EXCLUDED.content_hash
    `;
    // Segments + embeddings (best-effort; search still works via FTS fallback).
    await q`DELETE FROM segments WHERE video_id = ${doc.id}`;
    const texts = doc.transcript.map((s) => s.text);
    const vectors = await embedBatch(texts);
    for (let i = 0; i < doc.transcript.length; i++) {
      const s = doc.transcript[i];
      const v = vectors?.[i];
      if (v) {
        await q`
          INSERT INTO segments (video_id, idx, t, text, embedding)
          VALUES (${doc.id}, ${i}, ${s.t}, ${s.text}, ${toVec(v)}::vector)
        `;
      } else {
        await q`
          INSERT INTO segments (video_id, idx, t, text)
          VALUES (${doc.id}, ${i}, ${s.t}, ${s.text})
        `;
      }
    }
  }

  async list(limit = 50) {
    await ensureSchema();
    const rows = (await sql()`
      SELECT doc FROM video_docs ORDER BY created_at DESC LIMIT ${limit}
    `) as Array<{ doc: VideoDoc }>;
    return rows.map((r) => r.doc);
  }

  async search(q: string, limit = 20): Promise<SearchHit[]> {
    await ensureSchema();
    const [qvec] = (await embedBatch([q])) ?? [];
    const db = sql();
    if (qvec) {
      const rows = (await db`
        SELECT s.video_id, v.doc->>'title' AS title, s.t, s.text,
               1 - (s.embedding <=> ${toVec(qvec)}::vector) AS score
          FROM segments s
          JOIN video_docs v ON v.id = s.video_id
         WHERE s.embedding IS NOT NULL
         ORDER BY s.embedding <=> ${toVec(qvec)}::vector
         LIMIT ${limit}
      `) as SearchHit[];
      if (rows.length > 0) return rows;
    }
    // Lexical fallback.
    const like = `%${q}%`;
    const rows = (await db`
      SELECT s.video_id, v.doc->>'title' AS title, s.t, s.text, 0.0 AS score
        FROM segments s
        JOIN video_docs v ON v.id = s.video_id
       WHERE s.text ILIKE ${like}
       LIMIT ${limit}
    `) as SearchHit[];
    return rows;
  }
}

function toVec(v: number[]): string {
  return `[${v.join(",")}]`;
}

const g = globalThis as unknown as { __veriscopeStore?: Store };
export const store: Store =
  g.__veriscopeStore ?? (g.__veriscopeStore = hasDb() ? new NeonStore() : new MemoryStore());
