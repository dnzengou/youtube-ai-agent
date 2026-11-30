import { randomBytes } from "node:crypto";
import { ensureSchema, hasDb, sql } from "./db";

export type JobState = "queued" | "running" | "done" | "error";
export type Job = {
  id: string;
  video_id: string;
  state: JobState;
  error?: string | null;
  created_at: string;
  updated_at: string;
};

function newId() {
  return "job_" + randomBytes(8).toString("base64url");
}

export interface JobsStore {
  create(video_id: string): Promise<Job>;
  get(id: string): Promise<Job | null>;
  setState(id: string, state: JobState, error?: string): Promise<void>;
}

class MemoryJobs implements JobsStore {
  private m = new Map<string, Job>();
  async create(video_id: string) {
    const now = new Date().toISOString();
    const j: Job = { id: newId(), video_id, state: "queued", created_at: now, updated_at: now };
    this.m.set(j.id, j);
    return j;
  }
  async get(id: string) {
    return this.m.get(id) ?? null;
  }
  async setState(id: string, state: JobState, error?: string) {
    const j = this.m.get(id);
    if (j) {
      j.state = state;
      j.error = error ?? null;
      j.updated_at = new Date().toISOString();
    }
  }
}

class NeonJobs implements JobsStore {
  private async ensure() {
    await ensureSchema();
    await sql()`
      CREATE TABLE IF NOT EXISTS jobs (
        id          TEXT PRIMARY KEY,
        video_id    TEXT NOT NULL,
        state       TEXT NOT NULL,
        error       TEXT,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
  }
  async create(video_id: string) {
    await this.ensure();
    const id = newId();
    const rows = (await sql()`
      INSERT INTO jobs (id, video_id, state) VALUES (${id}, ${video_id}, 'queued')
      RETURNING id, video_id, state, error, created_at, updated_at
    `) as Job[];
    return rows[0];
  }
  async get(id: string) {
    await this.ensure();
    const rows = (await sql()`
      SELECT id, video_id, state, error, created_at, updated_at FROM jobs WHERE id = ${id}
    `) as Job[];
    return rows[0] ?? null;
  }
  async setState(id: string, state: JobState, error?: string) {
    await this.ensure();
    await sql()`
      UPDATE jobs SET state = ${state}, error = ${error ?? null}, updated_at = now()
       WHERE id = ${id}
    `;
  }
}

const g = globalThis as unknown as { __veriscopeJobs?: JobsStore };
export const jobs: JobsStore =
  g.__veriscopeJobs ?? (g.__veriscopeJobs = hasDb() ? new NeonJobs() : new MemoryJobs());
