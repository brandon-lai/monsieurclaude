// Render N random specs to a contact sheet, to check variety.
import { createCanvas } from "@napi-rs/canvas"
import { mkdirSync, writeFileSync } from "node:fs"
import { FIGURES, MOODS, MOTIF_NAMES, PALETTES, SEASONS, SUBJECTS, TIMES, WEATHERS, type SceneSpec } from "../lib/scene/schema"
import { planPainting } from "../lib/painter/strokes"
import { paintAll, sizeFor, type Ctx2D } from "../lib/painter/render"
import { pick, rng } from "../lib/painter/rng"

const out = process.argv[2] ?? "/tmp/mc-random"
const n = Number(process.argv[3] ?? 12)
mkdirSync(out, { recursive: true })
const r = rng(Number(process.env.SEED ?? 7))
for (let i = 0; i < n; i++) {
  const spec: SceneSpec = {
    subject: pick(r, SUBJECTS),
    motif: pick(r, MOTIF_NAMES),
    time_of_day: pick(r, TIMES),
    weather: pick(r, WEATHERS),
    season: pick(r, SEASONS),
    palette: pick(r, PALETTES),
    mood: pick(r, MOODS),
    figures: pick(r, FIGURES),
  }
  const plan = planPainting(spec, Math.floor(r() * 1e9))
  const { width, height } = sizeFor(plan, 900)
  const c = createCanvas(width, height)
  const h = createCanvas(width, height)
  paintAll(c.getContext("2d") as unknown as Ctx2D, h.getContext("2d") as unknown as Ctx2D, plan)
  writeFileSync(`${out}/${String(i).padStart(2, "0")}.jpg`, c.toBuffer("image/jpeg", 85))
  console.log(i, Object.values(spec).join(" / "))
}
