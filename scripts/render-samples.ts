// Render one painting per subject to /tmp/mc-samples for review.
import { createCanvas } from "@napi-rs/canvas"
import { mkdirSync, writeFileSync } from "node:fs"
import { SUBJECTS, type SceneSpec } from "../lib/scene/schema"
import { planPainting } from "../lib/painter/strokes"
import { paintAll, sizeFor, type Ctx2D } from "../lib/painter/render"

const out = process.argv[2] ?? "/tmp/mc-samples"
mkdirSync(out, { recursive: true })
const long = Number(process.env.LONG ?? 1200)
const base: Omit<SceneSpec, "subject"> = {
  motif: process.env.MOTIF ?? "cat",
  time_of_day: (process.env.TIME as SceneSpec["time_of_day"]) ?? "golden hour",
  weather: (process.env.WEATHER as SceneSpec["weather"]) ?? "clear",
  season: (process.env.SEASON as SceneSpec["season"]) ?? "summer",
  palette: (process.env.PALETTE as SceneSpec["palette"]) ?? "warm golds",
  mood: (process.env.MOOD as SceneSpec["mood"]) ?? "calm",
  figures: (process.env.FIGURES as SceneSpec["figures"]) ?? "a few distant figures",
}
const only = process.env.ONLY?.split(",")
for (const subject of SUBJECTS) {
  if (only && !only.some((o) => subject.startsWith(o))) continue
  const t0 = performance.now()
  const plan = planPainting({ ...base, subject }, 12345)
  const t1 = performance.now()
  const { width, height } = sizeFor(plan, long)
  const c = createCanvas(width, height)
  const h = createCanvas(width, height)
  paintAll(c.getContext("2d") as unknown as Ctx2D, h.getContext("2d") as unknown as Ctx2D, plan)
  const t2 = performance.now()
  const file = `${out}/${subject.replace(/\W+/g, "-")}.jpg`
  writeFileSync(file, c.toBuffer("image/jpeg", 88))
  console.log(subject.padEnd(28), plan.strokes.length, "strokes", `plan ${(t1 - t0).toFixed(0)}ms paint ${(t2 - t1).toFixed(0)}ms`, `${width}x${height}`)
}
