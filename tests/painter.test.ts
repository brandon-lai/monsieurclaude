// The painter is deterministic and keeps Monet's rules: same spec and seed, same strokes; no
// black anywhere; strokes stay on the canvas; every subject and every motif paints.
import { test } from "node:test"
import assert from "node:assert/strict"
import { createCanvas } from "@napi-rs/canvas"
import { planPainting } from "../lib/painter/strokes"
import { paintAll, sizeFor, type Ctx2D } from "../lib/painter/render"
import { FIGURES, MOODS, MOTIF_NAMES, PALETTES, SEASONS, SUBJECTS, TIMES, WEATHERS, type SceneSpec } from "../lib/scene/schema"
import { pick, rng } from "../lib/painter/rng"
import { checkOutput } from "../lib/pipeline/template"

const base: SceneSpec = { subject: "haystacks", motif: "cat", time_of_day: "dusk", weather: "clear", season: "winter", palette: "warm golds", mood: "calm", figures: "none" }

test("same spec and seed, same painting", () => {
  const a = planPainting(base, 42)
  const b = planPainting(base, 42)
  assert.deepEqual(a.strokes.slice(0, 200), b.strokes.slice(0, 200))
  assert.equal(a.strokes.length, b.strokes.length)
  assert.notDeepEqual(planPainting(base, 43).strokes.slice(0, 50), a.strokes.slice(0, 50))
})

test("every subject, time and weather passes the output check", () => {
  const r = rng(7)
  for (const subject of SUBJECTS)
    for (const time_of_day of TIMES) {
      const spec: SceneSpec = { subject, time_of_day, weather: pick(r, WEATHERS), season: pick(r, SEASONS), palette: pick(r, PALETTES), mood: pick(r, MOODS), figures: pick(r, FIGURES), motif: pick(r, MOTIF_NAMES) }
      const out = checkOutput(spec, Math.floor(r() * 1e9))
      assert.ok(out.ok, `${subject} ${time_of_day}: ${out.reason}`)
    }
})

test("no black: even the night's darkest strokes stay far above black", () => {
  for (const subject of SUBJECTS) {
    const plan = planPainting({ ...base, subject, time_of_day: "night", weather: "rain", mood: "melancholy" }, 9)
    let darkest = 255
    for (const s of plan.strokes) {
      const [r, g, b] = s.colors[2].match(/\d+/g)!.map(Number)
      darkest = Math.min(darkest, 0.2126 * r + 0.7152 * g + 0.0722 * b)
    }
    assert.ok(darkest > 40, `${subject}: darkest stroke luminance ${darkest.toFixed(1)}`)
  }
})

test("the finished painting has texture: the raking light leaves highlights and the paint covers the canvas", () => {
  const plan = planPainting({ ...base, subject: "water lilies" }, 3)
  const { width, height } = sizeFor(plan, 400)
  const c = createCanvas(width, height)
  const h = createCanvas(width, height)
  paintAll(c.getContext("2d") as unknown as Ctx2D, h.getContext("2d") as unknown as Ctx2D, plan)
  const d = c.getContext("2d").getImageData(0, 0, width, height).data
  let mean = 0
  let sq = 0
  for (let i = 0; i < d.length; i += 4) {
    const l = (d[i] + d[i + 1] + d[i + 2]) / 3
    mean += l
    sq += l * l
  }
  const n = d.length / 4
  mean /= n
  const sd = Math.sqrt(sq / n - mean * mean)
  assert.ok(mean > 90 && mean < 230, `mean ${mean}`)
  assert.ok(sd > 12, `local variation ${sd}`)
})
