// Where paintings, counters and logs live.
//  - RemoteStore: the "atelier" Cloudflare Worker (one Durable Object, SQLite), when
//    STORE_URL and STORE_SECRET are set. Short links, exact rate limits, the Salon, reports.
//  - MemoryStore: nothing configured. Links are self-contained signed tokens, so they still
//    survive; limits and the Salon are per server instance and say so.
import type { SceneSpec } from "../scene/schema"

export interface Verdicts {
  input: { flagged: boolean; categories: string[]; source: "local" | "local+openai" }
  interpreter: "local" | "claude" | "fallback"
  schema: "valid" | "replaced"
  output: "valid" | "replaced"
  display: "shown" | "hidden"
}

export interface PaintingRecord {
  id: string
  spec: SceneSpec
  seed: number
  title: string
  year: number
  /** The question as it may be quoted publicly, or the placeholder line. */
  question: string
  questionShown: boolean
  salon: boolean
  fallback: boolean
  verdicts: Verdicts
  createdAt: string
  reports?: number
}

export type RateStatus = "ok" | "proof" | "limited"

export interface LogEntry {
  /** raw question, kept for tuning for 14 days at most */
  question: string
  spec: SceneSpec
  verdicts: Verdicts
  costUsd: number
}

export interface Store {
  kind: "remote" | "memory"
  /** Count one painting against every key; decides limits atomically. */
  rate(keys: string[], opts: { limit: number; proofAfter: number; hasProof: boolean; windowSec: number }): Promise<{ status: RateStatus; count: number }>
  /** Mark a proof-of-work challenge used. False if it was already used. */
  spendChallenge(key: string, ttlSec: number): Promise<boolean>
  /** Add today's spend and paintings; returns today's totals. */
  spend(usd: number, paintings: number): Promise<{ usd: number; paintings: number }>
  today(): Promise<{ usd: number; paintings: number }>
  /** Store a record and return its id (the store may choose the id). */
  save(record: Omit<PaintingRecord, "id">): Promise<string>
  get(id: string): Promise<PaintingRecord | null>
  report(id: string): Promise<number>
  salon(limit: number): Promise<PaintingRecord[]>
  log(entry: LogEntry): Promise<void>
}
