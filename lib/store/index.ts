import { FIGURES, MOODS, MOTIF_NAMES, NO_MOTIF, PALETTES, SEASONS, SUBJECTS, TIMES, WEATHERS, validateSpec, type SceneSpec } from "../scene/schema"
import { makePlacard } from "../pipeline/placard"
import { displayable, salonWorthy } from "../pipeline/text-filter"
import { b64url, fromB64url, hmac, same, shortId } from "../server/crypto"
import type { LogEntry, PaintingRecord, RateStatus, Store } from "./types"

// Self-contained links: the painting's choices, its seed and the question, signed. Used when
// no store is configured, so a share link still works on any server instance, forever.
const LISTS = [SUBJECTS, [NO_MOTIF, ...MOTIF_NAMES], TIMES, WEATHERS, SEASONS, PALETTES, MOODS, FIGURES] as const
const KEYS = ["subject", "motif", "time_of_day", "weather", "season", "palette", "mood", "figures"] as const

export async function encodeToken(record: Omit<PaintingRecord, "id">): Promise<string> {
  const idx = KEYS.map((k, i) => (LISTS[i] as readonly string[]).indexOf(record.spec[k] as string))
  const payload = b64url(new TextEncoder().encode(JSON.stringify([idx, record.seed, record.fallback ? 1 : 0, record.questionShown ? record.question : ""])))
  return `t${payload}.${(await hmac(payload)).slice(0, 12)}`
}

/** Signed tokens are "t" + payload + "." + signature; short ids never contain a dot. */
export const isToken = (id: string) => id.startsWith("t") && id.includes(".")

export async function decodeToken(id: string): Promise<PaintingRecord | null> {
  if (!isToken(id) || id.length > 1200) return null
  const [payload, sig] = id.slice(1).split(".")
  if (!payload || !sig || !same(sig, (await hmac(payload)).slice(0, 12))) return null
  try {
    const [idx, seed, fallback, q] = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as [number[], number, number, string]
    const spec = validateSpec(Object.fromEntries(KEYS.map((k, i) => [k, (LISTS[i] as readonly string[])[idx[i]]])))
    if (!spec || !Number.isInteger(seed)) return null
    const question = typeof q === "string" && q && displayable(q) ? q : null
    const placard = makePlacard(spec, seed, question)
    return {
      id,
      spec,
      seed,
      title: placard.title,
      year: placard.year,
      question: placard.question,
      questionShown: placard.questionShown,
      salon: false,
      fallback: fallback === 1,
      verdicts: { input: { flagged: false, categories: [], source: "local" }, interpreter: "local", schema: "valid", output: "valid", display: placard.questionShown ? "shown" : "hidden" },
      createdAt: new Date(0).toISOString(),
    }
  } catch {
    return null
  }
}

type G = typeof globalThis & { __mcMemory?: MemoryState }
interface MemoryState {
  counters: Map<string, { n: number; until: number }>
  challenges: Map<string, number>
  day: { key: string; usd: number; paintings: number }
  salon: PaintingRecord[]
  reports: Map<string, number>
}

function state(): MemoryState {
  const g = globalThis as G
  g.__mcMemory ??= { counters: new Map(), challenges: new Map(), day: { key: "", usd: 0, paintings: 0 }, salon: [], reports: new Map() }
  return g.__mcMemory
}

export class MemoryStore implements Store {
  kind = "memory" as const

  async rate(keys: string[], o: { limit: number; proofAfter: number; hasProof: boolean; windowSec: number }) {
    const s = state()
    const now = Date.now()
    const count = Math.max(0, ...keys.map((k) => (s.counters.get(k)?.until ?? 0) > now ? s.counters.get(k)!.n : 0))
    let status: RateStatus = "ok"
    if (count >= o.limit) status = "limited"
    else if (count >= o.proofAfter && !o.hasProof) status = "proof"
    if (status === "ok") {
      for (const k of keys) {
        const c = s.counters.get(k)
        if (c && c.until > now) c.n++
        else s.counters.set(k, { n: 1, until: now + o.windowSec * 1000 })
      }
    }
    return { status, count: status === "ok" ? count + 1 : count }
  }

  async spendChallenge(key: string, ttlSec: number) {
    const s = state()
    const now = Date.now()
    for (const [k, t] of s.challenges) if (t < now) s.challenges.delete(k)
    if (s.challenges.has(key)) return false
    s.challenges.set(key, now + ttlSec * 1000)
    return true
  }

  private roll() {
    const s = state()
    const k = new Date().toISOString().slice(0, 10)
    if (s.day.key !== k) s.day = { key: k, usd: 0, paintings: 0 }
    return s.day
  }

  async spend(usd: number, paintings: number) {
    const d = this.roll()
    d.usd += usd
    d.paintings += paintings
    return { usd: d.usd, paintings: d.paintings }
  }

  async today() {
    const d = this.roll()
    return { usd: d.usd, paintings: d.paintings }
  }

  async save(record: Omit<PaintingRecord, "id">) {
    const id = await encodeToken(record)
    if (record.salon && salonWorthy(record.question)) {
      const s = state()
      s.salon.unshift({ ...record, id })
      s.salon.length = Math.min(s.salon.length, 60)
    }
    return id
  }

  async get(id: string) {
    const r = await decodeToken(id)
    if (!r) return null
    return { ...r, reports: state().reports.get(id) ?? 0 }
  }

  async report(id: string) {
    const s = state()
    const n = (s.reports.get(id) ?? 0) + 1
    s.reports.set(id, n)
    s.salon = s.salon.filter((p) => p.id !== id)
    return n
  }

  async salon(limit: number) {
    return state().salon.slice(0, limit)
  }

  async log(entry: LogEntry) {
    void entry // Nothing configured: questions are not kept anywhere.
  }
}

/** The atelier Worker. Every call is authenticated with STORE_SECRET and times out quickly. */
export class RemoteStore implements Store {
  kind = "remote" as const
  constructor(
    private url: string,
    private token: string,
  ) {}

  private async call<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(this.url + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    })
    if (res.status === 404) return null as T
    if (!res.ok) throw new Error(`atelier ${path} ${res.status}`)
    return (await res.json()) as T
  }

  rate(keys: string[], opts: { limit: number; proofAfter: number; hasProof: boolean; windowSec: number }) {
    return this.call<{ status: RateStatus; count: number }>("/rate", { keys, ...opts })
  }
  async spendChallenge(key: string, ttlSec: number) {
    return (await this.call<{ fresh: boolean }>("/challenge", { key, ttlSec })).fresh
  }
  spend(usd: number, paintings: number) {
    return this.call<{ usd: number; paintings: number }>("/spend", { usd, paintings })
  }
  today() {
    return this.call<{ usd: number; paintings: number }>("/spend")
  }
  async save(record: Omit<PaintingRecord, "id">) {
    const id = shortId()
    await this.call("/paintings", { ...record, id })
    return id
  }
  async get(id: string) {
    if (isToken(id)) return decodeToken(id)
    if (!/^[2-9a-zA-Z]{5,12}$/.test(id)) return null
    return this.call<PaintingRecord | null>(`/paintings/${id}`)
  }
  async report(id: string) {
    return (await this.call<{ reports: number }>(`/paintings/${id}/report`, {})).reports
  }
  salon(limit: number) {
    return this.call<PaintingRecord[]>(`/salon?limit=${limit}`)
  }
  async log(entry: LogEntry) {
    await this.call("/log", entry)
  }
}

let cached: Store | null = null

export function getStore(): Store {
  if (cached) return cached
  const url = process.env.STORE_URL
  const token = process.env.STORE_SECRET
  cached = url && token ? new RemoteStore(url.replace(/\/$/, ""), token) : new MemoryStore()
  return cached
}

export const hasStore = () => getStore().kind === "remote"

export type { SceneSpec }
