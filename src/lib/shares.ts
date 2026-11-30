import { randomBytes } from "node:crypto";
import { ensureSchema, hasDb, sql } from "./db";

export type Share = {
  id: string;
  video_id: string;
  format: "linkedin" | "x" | "newsletter" | "shorts";
  content: string;
  provenance: Record<string, unknown>;
  created_at: string;
};

function newId() {
  return randomBytes(8).toString("base64url");
}

export interface SharesStore {
  put(s: Omit<Share, "id" | "created_at">): Promise<Share>;
  get(id: string): Promise<Share | null>;
  recent(limit?: number): Promise<Share[]>;
}

class MemorySharesStore implements SharesStore {
  private m = new Map<string, Share>();
  async put(s: Omit<Share, "id" | "created_at">) {
    const share: Share = { ...s, id: newId(), created_at: new Date().toISOString() };
    this.m.set(share.id, share);
    return share;
  }
  async get(id: string) {
    return this.m.get(id) ?? null;
  }
  async recent(limit = 50) {
    return Array.from(this.m.values()).slice(-limit).reverse();
  }
}

class NeonSharesStore implements SharesStore {
  private async ensure() {
    await ensureSchema();
    await sql()`
      CREATE TABLE IF NOT EXISTS shares (
        id          TEXT PRIMARY KEY,
        video_id    TEXT NOT NULL,
        format      TEXT NOT NULL,
        content     TEXT NOT NULL,
        provenance  JSONB NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
  }
  async put(s: Omit<Share, "id" | "created_at">) {
    await this.ensure();
    const id = newId();
    const rows = (await sql()`
      INSERT INTO shares (id, video_id, format, content, provenance)
      VALUES (${id}, ${s.video_id}, ${s.format}, ${s.content}, ${JSON.stringify(s.provenance)}::jsonb)
      RETURNING id, video_id, format, content, provenance, created_at
    `) as Share[];
    return rows[0];
  }
  async get(id: string) {
    await this.ensure();
    const rows = (await sql()`SELECT id, video_id, format, content, provenance, created_at FROM shares WHERE id = ${id}`) as Share[];
    return rows[0] ?? null;
  }
  async recent(limit = 50) {
    await this.ensure();
    return (await sql()`
      SELECT id, video_id, format, content, provenance, created_at
        FROM shares ORDER BY created_at DESC LIMIT ${limit}
    `) as Share[];
  }
}

const g = globalThis as unknown as { __veriscopeShares?: SharesStore };
export const shares: SharesStore =
  g.__veriscopeShares ?? (g.__veriscopeShares = hasDb() ? new NeonSharesStore() : new MemorySharesStore());
