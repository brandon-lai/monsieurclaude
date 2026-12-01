// Plans every brushstroke of a painting, in the order a painter would lay them: a thin wash,
// blocks of colour, then broken colour, then the fine strokes that hold small shapes and the
// thick light-catching ones. Pure and seeded, so the same spec and seed always give the same
// painting in the browser and on the server.
import type { SceneSpec } from "../scene/schema"
import { chroma, css, hue, lch, mixLab, shift, type Lab } from "./color"
import { makeEnv, type Env } from "./env"
import { clamp, pick, rng, smoothstep, type Rng } from "./rng"
import { ASPECT, buildScene } from "./scenes"
import type { Box, Scene } from "./scenes/kit"

export const PASSES = ["wash", "blocks", "broken", "details"] as const
export type Pass = 0 | 1 | 2 | 3

export interface Stroke {
  pass: Pass
  /** centre, 0..1 across and down */
  x: number
  y: number
  angle: number
  /** length and width as fractions of the canvas width */
  len: number
  wid: number
  curve: number
  /** three bristle colours: base, lighter, darker */
  colors: [string, string, string]
  alpha: number
  bristles: number
  /** paint thickness 0..1 (impasto) */
  height: number
  seed: number
}

export interface Plan {
  spec: SceneSpec
  seed: number
  aspect: number
  strokes: Stroke[]
  /** index of the first stroke of each pass, plus the total at the end */
  passStarts: number[]
  ground: string
}

export const GROUND: Lab = lch(0.9, 0.018, 82)

function brokenColor(c: Lab, env: Env, r: Rng): Lab {
  let out = c
  if (r() < env.stroke.broken) {
    let target: number
    if (c.L < 0.6) target = r() < 0.55 ? env.shadowHue : env.shadowHue - 45
    else if (c.L > 0.8) target = r() < env.stroke.warm ? pick(r, [95, 62, 12]) : pick(r, [250, 285, 300])
    else target = hue(c) + (r() < 0.5 ? -38 : 38)
    out = mixLab(c, lch(c.L + (r() - 0.5) * 0.07, Math.max(chroma(c), 0.055) * 1.12, target), 0.32 + r() * 0.3)
  }
  return shift(out, (r() - 0.5) * 12, 1 + (r() - 0.5) * 0.2, (r() - 0.5) * 0.05)
}

function trio(c: Lab): [string, string, string] {
  return [css(c), css({ ...c, L: Math.min(0.98, c.L + 0.028) }), css({ ...c, L: c.L - 0.03 })]
}

const edgeDist = (x: number, y: number) => Math.min(x, 1 - x, y, 1 - y)

export function planPainting(spec: SceneSpec, seed: number): Plan {
  const aspect = ASPECT[spec.subject]
  const env = makeEnv(spec, seed, aspect)
  const scene: Scene = buildScene(spec, env)
  const r = rng(seed ^ 0x9e3779b9)
  const out: Stroke[][] = [[], [], [], []]
  const jitter = env.stroke.angleJitter
  const L = env.stroke.length

  const at = (x: number, y: number) => {
    const s = scene.sample(clamp(x, 0, 0.9999), clamp(y, 0, 0.9999))
    return { s, c: env.finish(s.c, s.depth) }
  }

  const push = (pass: Pass, x: number, y: number, angle: number, len: number, widRatio: number, c: Lab, alpha: number, bristles: number, height: number) => {
    out[pass].push({
      pass,
      x,
      y,
      angle,
      len,
      wid: len * widRatio,
      curve: (r() - 0.5) * 1.2,
      colors: trio(c),
      alpha,
      bristles,
      height,
      seed: Math.floor(r() * 2 ** 31),
    })
  }

  const grid = (cell: number, box: Box, fn: (x: number, y: number) => void) => {
    const cols = Math.max(1, Math.round((box.x1 - box.x0) / cell))
    const rows = Math.max(1, Math.round(((box.y1 - box.y0) * (1 / aspect)) / cell))
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) fn(box.x0 + ((i + r()) / cols) * (box.x1 - box.x0), box.y0 + ((j + r()) / rows) * (box.y1 - box.y0))
  }
  const whole: Box = { x0: 0, y0: 0, x1: 1, y1: 1 }

  // 1. The wash: thin, broad, quieter than the final colour, so the weave shows through.
  grid(1 / 12, whole, (x, y) => {
    const { s, c } = at(x, y)
    const wash = shift(mixLab(c, GROUND, 0.28), 0, 0.75, 0.04)
    push(0, x, y, s.angle + (r() - 0.5) * 0.6, 0.17, 0.55, wash, 0.4, 10, 0.03)
  })

  // 2. Blocks of colour, broad where the scene is broad.
  grid(1 / 38, whole, (x, y) => {
    if (r() > smoothstep(-0.02, 0.03, edgeDist(x, y)) + 0.35) return
    const { s, c } = at(x, y)
    const broad = 1 - s.detail
    const len = 0.05 * L * (0.75 + 0.9 * broad) * (0.75 + 0.5 * r())
    push(1, x, y, s.angle + (r() - 0.5) * jitter, len, 0.34 + 0.16 * broad, shift(c, (r() - 0.5) * 8, 1, (r() - 0.5) * 0.04), 0.88, 7, 0.2)
  })

  // 3. Broken colour: short strokes of unmixed colour side by side, thinning out at the edges.
  grid(1 / 86, whole, (x, y) => {
    if (r() > smoothstep(0, 0.055, edgeDist(x, y)) + 0.12) return
    const { s, c } = at(x, y)
    const n = s.detail > 0.62 ? 2 : 1
    for (let k = 0; k < n; k++) {
      const xx = k ? x + (r() - 0.5) * 0.008 : x
      const yy = k ? y + (r() - 0.5) * 0.008 : y
      const broad = 1 - s.detail
      // Far away, marks get smaller and quieter; close and broad, they drag long.
      const near = 1 - 0.35 * s.depth
      const len = 0.024 * L * (0.55 + 1.15 * broad * broad) * near * (0.7 + 0.6 * r())
      push(2, xx, yy, s.angle + (r() - 0.5) * jitter, len, 0.3 + 0.2 * (1 - broad), brokenColor(c, env, r), 0.93, 5, 0.38 + 0.35 * s.glint)
    }
  })

  // 4. Details: small strokes that keep the motif and figures readable, then impasto in the lights.
  for (const box of scene.focus) {
    grid(1 / 250, box, (x, y) => {
      const { s, c } = at(x, y)
      if (s.detail < 0.85) return
      push(3, x, y, s.angle + (r() - 0.5) * jitter * 0.6, 0.0085, 0.5, shift(c, (r() - 0.5) * 6, 1.05), 0.96, 4, 0.45)
    })
  }
  grid(1 / 64, whole, (x, y) => {
    const { s, c } = at(x, y)
    if (s.glint < 0.3 || r() > s.glint * 0.9 || edgeDist(x, y) < 0.03) return
    const light = env.lit({ ...c, L: Math.min(0.97, c.L + 0.05) }, 0.5)
    push(3, x, y, s.angle + (r() - 0.5) * jitter, 0.02 * L, 0.42, light, 1, 5, 0.95)
  })
  if (env.rain) {
    for (let i = 0; i < 700; i++) {
      const x = r()
      const y = r()
      const { c } = at(x, y)
      push(3, x, y, Math.PI / 2 - 0.28, 0.05, 0.08, mixLab(c, lch(0.82, 0.03, 250), 0.45), 0.5, 2, 0.12)
    }
  }
  if (env.snow) {
    for (let i = 0; i < 650; i++) push(3, r(), r() * 0.97, r() * Math.PI, 0.006, 0.9, lch(0.95, 0.015, 250), 0.9, 2, 0.5)
  }

  // A painter works one area at a time: order strokes by patch, then loosely within it.
  const ordered = out.map((list, pass) => {
    const patchOrder = Array.from({ length: 12 }, (_, i) => i).sort(() => r() - 0.5)
    return list
      .map((s) => {
        const patch = pass === 0 ? Math.floor(s.y * 4) : patchOrder[Math.min(11, Math.floor(s.x * 4) + 4 * Math.floor(s.y * 3))]
        return { s, k: patch + r() * (pass === 0 ? 1.6 : 0.95) }
      })
      .sort((a, b) => a.k - b.k)
      .map((e) => e.s)
  })
  const strokes = ordered.flat()
  const passStarts = [0]
  let acc = 0
  for (const list of ordered) passStarts.push((acc += list.length))
  return { spec, seed, aspect, strokes, passStarts, ground: css(GROUND) }
}
