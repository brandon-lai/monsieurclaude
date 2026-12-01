// The atelier: one Durable Object holding Monsieur Claude's paintings, counters and logs in
// SQLite. A single instance keeps every counter exact (one request at a time), which is all
// the PRD's limits need. Only the Next.js server talks to it, with a shared secret.
import { DurableObject } from "cloudflare:workers"

interface Env {
  ATELIER: DurableObjectNamespace<Atelier>
  STORE_SECRET: string
}

const DAY = 86_400_000
const LOG_RETENTION_DAYS = 14

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } })

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const auth = request.headers.get("authorization") ?? ""
    if (!env.STORE_SECRET || !same(auth, `Bearer ${env.STORE_SECRET}`)) return json({ error: "unauthorized" }, 401)
    const stub = env.ATELIER.get(env.ATELIER.idFromName("main"))
    return stub.fetch(request)
  },
}

export default worker

export class Atelier extends DurableObject<Env> {
  sql: SqlStorage

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS paintings (id TEXT PRIMARY KEY, data TEXT NOT NULL, salon INTEGER NOT NULL, reports INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS paintings_salon ON paintings (salon, created);
      CREATE TABLE IF NOT EXISTS counters (key TEXT PRIMARY KEY, n REAL NOT NULL, until INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS challenges (key TEXT PRIMARY KEY, until INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS logs (id INTEGER PRIMARY KEY AUTOINCREMENT, created INTEGER NOT NULL, data TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS logs_created ON logs (created);
    `)
  }

  async alarm() {
    const now = Date.now()
    this.sql.exec("DELETE FROM logs WHERE created < ?", now - LOG_RETENTION_DAYS * DAY)
    this.sql.exec("DELETE FROM counters WHERE until < ?", now)
    this.sql.exec("DELETE FROM challenges WHERE until < ?", now)
    await this.ctx.storage.setAlarm(now + DAY / 4)
  }

  private async ensureAlarm() {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + DAY / 4)
  }

  private counter(key: string, now: number): number {
    const row = this.sql.exec<{ n: number; until: number }>("SELECT n, until FROM counters WHERE key = ?", key).toArray()[0]
    return row && row.until > now ? row.n : 0
  }

  private bump(key: string, by: number, until: number, now: number) {
    const row = this.sql.exec<{ until: number }>("SELECT until FROM counters WHERE key = ?", key).toArray()[0]
    if (row && row.until > now) this.sql.exec("UPDATE counters SET n = n + ? WHERE key = ?", by, key)
    else this.sql.exec("INSERT OR REPLACE INTO counters (key, n, until) VALUES (?, ?, ?)", key, by, until)
  }

  async fetch(request: Request): Promise<Response> {
    await this.ensureAlarm()
    const url = new URL(request.url)
    const path = url.pathname
    const now = Date.now()
    const body = request.method === "POST" ? ((await request.json().catch(() => ({}))) as Record<string, unknown>) : {}

    if (path === "/rate") {
      const keys = (body.keys as string[]).slice(0, 4)
      const limit = Number(body.limit)
      const proofAfter = Number(body.proofAfter)
      const windowSec = Number(body.windowSec)
      const count = Math.max(0, ...keys.map((k) => this.counter(k, now)))
      const status = count >= limit ? "limited" : count >= proofAfter && !body.hasProof ? "proof" : "ok"
      if (status === "ok") for (const k of keys) this.bump(k, 1, now + windowSec * 1000, now)
      return json({ status, count: status === "ok" ? count + 1 : count })
    }

    if (path === "/challenge") {
      const key = String(body.key)
      const used = this.sql.exec("SELECT 1 FROM challenges WHERE key = ? AND until > ?", key, now).toArray().length > 0
      if (!used) this.sql.exec("INSERT OR REPLACE INTO challenges (key, until) VALUES (?, ?)", key, now + Number(body.ttlSec) * 1000)
      return json({ fresh: !used })
    }

    if (path === "/spend") {
      const day = new Date(now).toISOString().slice(0, 10)
      const until = Date.parse(day) + DAY
      if (request.method === "POST") {
        this.bump(`usd:${day}`, Number(body.usd) || 0, until, now)
        this.bump(`paintings:${day}`, Number(body.paintings) || 0, until, now)
      }
      return json({ usd: this.counter(`usd:${day}`, now), paintings: this.counter(`paintings:${day}`, now) })
    }

    if (path === "/paintings" && request.method === "POST") {
      const id = String(body.id)
      if (!/^[2-9a-zA-Z]{5,12}$/.test(id)) return json({ error: "bad id" }, 400)
      this.sql.exec("INSERT INTO paintings (id, data, salon, created) VALUES (?, ?, ?, ?)", id, JSON.stringify(body), body.salon ? 1 : 0, now)
      return json({ id })
    }

    const one = path.match(/^\/paintings\/([2-9a-zA-Z]{5,12})(\/report)?$/)
    if (one) {
      const [, id, report] = one
      if (report) {
        this.sql.exec("UPDATE paintings SET reports = reports + 1 WHERE id = ?", id)
        const row = this.sql.exec<{ reports: number }>("SELECT reports FROM paintings WHERE id = ?", id).toArray()[0]
        return row ? json({ reports: row.reports }) : json({ error: "not found" }, 404)
      }
      const row = this.sql.exec<{ data: string; reports: number }>("SELECT data, reports FROM paintings WHERE id = ?", id).toArray()[0]
      return row ? json({ ...JSON.parse(row.data), reports: row.reports }) : json({ error: "not found" }, 404)
    }

    if (path === "/salon") {
      const limit = Math.min(60, Math.max(1, Number(url.searchParams.get("limit")) || 24))
      // One report is enough to take a painting off the public wall.
      const rows = this.sql.exec<{ data: string }>("SELECT data FROM paintings WHERE salon = 1 AND reports = 0 ORDER BY created DESC LIMIT ?", limit).toArray()
      return json(rows.map((r) => JSON.parse(r.data)))
    }

    if (path === "/log" && request.method === "POST") {
      this.sql.exec("INSERT INTO logs (created, data) VALUES (?, ?)", now, JSON.stringify(body).slice(0, 4000))
      return json({ ok: true })
    }

    if (path === "/health") {
      const paintings = this.sql.exec<{ n: number }>("SELECT count(*) AS n FROM paintings").toArray()[0].n
      const logs = this.sql.exec<{ n: number }>("SELECT count(*) AS n FROM logs").toArray()[0].n
      return json({ ok: true, paintings, logs })
    }

    return json({ error: "not found" }, 404)
  }
}
