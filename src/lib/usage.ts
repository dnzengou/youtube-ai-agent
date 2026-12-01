import { ensureSchema, hasDb, sql } from "./db";

const FREE_UNITS_PER_DAY = Number(process.env.FREE_UNITS_PER_DAY ?? 50);

export type UsageKind = "ingest" | "chat" | "repurpose" | "search";

export interface UsageStore {
  consume(key: string, kind: UsageKind, units: number): Promise<{ allowed: boolean; used: number; limit: number }>;
  today(key: string): Promise<{ used: number; limit: number }>;
}

class MemoryUsage implements UsageStore {
  private m = new Map<string, number>();
  private k(key: string) {
    return `${key}:${new Date().toISOString().slice(0, 10)}`;
  }
  async consume(key: string, _kind: UsageKind, units: number) {
    const k = this.k(key);
    const used = (this.m.get(k) ?? 0) + units;
    if (used > FREE_UNITS_PER_DAY) {
      return { allowed: false, used: this.m.get(k) ?? 0, limit: FREE_UNITS_PER_DAY };
    }
    this.m.set(k, used);
    return { allowed: true, used, limit: FREE_UNITS_PER_DAY };
  }
  async today(key: string) {
    return { used: this.m.get(this.k(key)) ?? 0, limit: FREE_UNITS_PER_DAY };
  }
}

class NeonUsage implements UsageStore {
  private async ensure() {
    await ensureSchema();
    await sql()`
      CREATE TABLE IF NOT EXISTS usage (
        key    TEXT NOT NULL,
        day    DATE NOT NULL DEFAULT CURRENT_DATE,
        kind   TEXT NOT NULL,
        units  INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (key, day, kind)
      )
    `;
  }
  async consume(key: string, kind: UsageKind, units: number) {
    await this.ensure();
    const rows = (await sql()`
      WITH day_total AS (
        SELECT COALESCE(SUM(units), 0)::int AS used
          FROM usage WHERE key = ${key} AND day = CURRENT_DATE
      )
      SELECT used FROM day_total
    `) as Array<{ used: number }>;
    const used = rows[0]?.used ?? 0;
    if (used + units > FREE_UNITS_PER_DAY) {
      return { allowed: false, used, limit: FREE_UNITS_PER_DAY };
    }
    await sql()`
      INSERT INTO usage (key, day, kind, units)
      VALUES (${key}, CURRENT_DATE, ${kind}, ${units})
      ON CONFLICT (key, day, kind) DO UPDATE SET units = usage.units + EXCLUDED.units
    `;
    return { allowed: true, used: used + units, limit: FREE_UNITS_PER_DAY };
  }
  async today(key: string) {
    await this.ensure();
    const rows = (await sql()`
      SELECT COALESCE(SUM(units), 0)::int AS used
        FROM usage WHERE key = ${key} AND day = CURRENT_DATE
    `) as Array<{ used: number }>;
    return { used: rows[0]?.used ?? 0, limit: FREE_UNITS_PER_DAY };
  }
}

const g = globalThis as unknown as { __veriscopeUsage?: UsageStore };
export const usage: UsageStore =
  g.__veriscopeUsage ?? (g.__veriscopeUsage = hasDb() ? new NeonUsage() : new MemoryUsage());

// Identity key. When Clerk is wired, read x-clerk-user-id or similar; today
// fall back to IP from standard Vercel headers. x-veriscope-key allows API
// clients to tag requests with their own token.
export function identityKey(req: Request): string {
  const custom = req.headers.get("x-veriscope-key");
  if (custom) return `k:${custom.slice(0, 64)}`;
  const user = req.headers.get("x-clerk-user-id");
  if (user) return `u:${user}`;
  const fwd = req.headers.get("x-forwarded-for") ?? "";
  const ip = fwd.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "anon";
  return `ip:${ip}`;
}

export function paymentRequired(key: string, used: number, limit: number) {
  return Response.json(
    {
      error: "quota_exceeded",
      used,
      limit,
      reset: "midnight UTC",
      hint: "Add an AI_GATEWAY_API_KEY of your own via /pricing, or upgrade to Studio.",
      key: key.split(":")[0], // never leak the identity, only its kind
    },
    { status: 402, headers: { "retry-after": "86400" } },
  );
}
