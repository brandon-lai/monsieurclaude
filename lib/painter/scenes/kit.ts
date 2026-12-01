// Shared pieces every subject is built from: sky, water, foliage, the motif and distant figures.
// Coordinates: x and y run 0..1 across and down the canvas; horizontal distances are multiplied
// by env.aspect so shapes stay round.
import type { Env } from "../env"
import { chroma, hex, hue, lch, mixLab, shift, type Lab } from "../color"
import { clamp, fbm, noise, smoothstep } from "../rng"

export interface Sample {
  c: Lab
  /** Preferred stroke direction in radians (0 = horizontal, PI/2 = vertical). */
  angle: number
  /** 0 = right here, 1 = as far as the eye goes. Drives fog and haze. */
  depth: number
  /** 0 = broad strokes are fine, 1 = needs small strokes to hold its shape. */
  detail: number
  /** 0..1, how much thick, light-catching paint belongs here. */
  glint: number
}

export interface Anchor {
  x: number
  /** where the object meets the ground */
  y: number
  /** height of the object as a fraction of canvas height */
  s: number
}

export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

export interface Scene {
  sample(x: number, y: number): Sample
  /** Boxes that get extra small strokes so their shapes survive, in canvas units. */
  focus: Box[]
}

export const S = (c: Lab, angle: number, depth: number, detail = 0.4, glint = 0): Sample => ({ c, angle, depth, detail, glint })

export function sky(env: Env, x: number, y: number, horizon: number, opts: { sunDisk?: boolean; clouds?: number } = {}): Sample {
  const t = clamp(y / Math.max(horizon, 0.05))
  let c = mixLab(env.skyTop, env.skyHorizon, t ** 0.85)
  const sy = Math.min(env.sun.y, horizon - 0.05)
  const dx = (x - env.sun.x) * env.aspect
  const dy = y - sy
  const d2 = dx * dx + dy * dy
  const glow = env.sun.strength * Math.exp(-d2 / 0.035)
  c = mixLab(c, env.sun.color, glow * 0.65)
  let glint = glow * 0.35
  const cloudAmount = opts.clouds ?? (env.spec.weather === "clear" ? 0.55 : env.wind ? 0.95 : 0.75)
  const n = fbm(x * 3.1 * env.aspect + (env.wind ? y * 2.5 : 0), y * 7.5, env.seed + 3, 5)
  const m = smoothstep(0.5, 0.7, n) * cloudAmount
  if (m > 0.01) {
    const top = fbm(x * 3.1 * env.aspect + (env.wind ? y * 2.5 : 0), (y - 0.025) * 7.5, env.seed + 3, 5)
    const litSide = clamp((n - top) * 9 + 0.5)
    const cloudLit = env.lit(lch(Math.min(0.97, c.L + 0.1), 0.035, hue(env.sun.color)), 0.7)
    const cloudShade = lch(c.L - 0.06, 0.055, env.shadowHue + 10)
    c = mixLab(c, mixLab(cloudShade, cloudLit, litSide), m)
    glint += m * litSide * 0.25
  }
  if (opts.sunDisk && Math.sqrt(d2) < 0.045) {
    c = env.sun.isMoon ? lch(0.94, 0.05, 95) : lch(0.82, 0.16, 48)
    glint = 0.9
  }
  const angle = (env.wind ? -0.45 : -0.15) + (noise(x * 9, y * 9, env.seed + 4) - 0.5) * 0.9
  return S(c, angle, 1, 0.15, glint)
}

/** Water below a horizon, reflecting whatever `above` returns for the mirrored point. */
export function water(
  env: Env,
  x: number,
  y: number,
  horizon: number,
  above: (x: number, y: number) => Lab | null,
  tint: Lab = lch(0.62, 0.07, 200),
): Sample {
  const dist = clamp((y - horizon) / (1 - horizon))
  const ripple = (noise(x * 14, y * 80, env.seed + 5) - 0.5) * (0.012 + 0.03 * dist) * (env.wind ? 2 : 1)
  const my = horizon - (y - horizon) * 0.95
  const reflected = above(x + ripple, my)
  let c = reflected ?? sky(env, x + ripple, Math.max(0, my), horizon).c
  c = mixLab(c, tint, 0.22 + 0.25 * dist)
  c = { ...c, L: c.L - 0.05 - 0.04 * dist }
  const band = noise(x * 5 * env.aspect, y * (70 + 120 * dist), env.seed + 6)
  if (band > 0.64) c = mixLab(c, env.lit(env.skyHorizon, 0.4), 0.38)
  else if (band < 0.28) c = env.shade(c, 0.3)
  const col = Math.exp(-((((x - env.sun.x) * env.aspect) / (0.04 + dist * 0.14)) ** 2)) * env.sun.strength
  const glit = col * smoothstep(0.55, 0.78, noise(x * 36, y * 140, env.seed + 7))
  if (glit > 0.02) c = mixLab(c, env.lit(env.sun.color, 1), clamp(glit * 1.2))
  const angle = (noise(x * 7, y * 30, env.seed + 8) - 0.5) * 0.18 + (env.wind ? -0.12 : 0)
  return S(c, angle, 0.35 + 0.65 * (1 - dist), 0.35 + 0.35 * (1 - dist), glit * 0.8)
}

/** Massed foliage: clumps lit on the sun's side, cool in their hollows. */
export function foliage(env: Env, x: number, y: number, scale = 6, seedOffset = 0, light = 0.5): Lab {
  const n = fbm(x * scale * env.aspect, y * scale, env.seed + 11 + seedOffset, 4)
  const lean = (env.sun.x - 0.5) * 2
  const n2 = fbm((x + lean * 0.012) * scale * env.aspect, (y - 0.012) * scale, env.seed + 11 + seedOffset, 4)
  const lit = clamp((n2 - n) * 7 + light)
  const g = env.greens
  let c = n < 0.45 ? mixLab(g.dark, g.mid, n / 0.45) : mixLab(g.mid, g.light, (n - 0.45) / 0.55)
  c = lit > 0.55 ? env.lit(c, (lit - 0.55) * 1.6) : env.shade(c, (0.55 - lit) * 1.1)
  const f = noise(x * 60 * env.aspect, y * 60, env.seed + 12 + seedOffset)
  if (g.blossom && f > 0.8) c = mixLab(c, g.blossom, 0.8)
  if (env.spec.season === "autumn" && f > 0.82) c = mixLab(c, lch(0.62, 0.15, 35), 0.7)
  if (env.snow && n2 > 0.55 && f > 0.6) c = mixLab(c, lch(0.93, 0.02, 250), 0.7)
  return c
}

const sq = (v: number) => v * v

interface FormHit {
  /** -1 = turned from the light, 1 = facing it */
  light: number
  top: boolean
}

/** Shapes for the motif forms, in local units: u across, v up from the base, height about 1. */
function form(kind: string, u: number, v: number): FormHit | null {
  switch (kind) {
    case "round":
      return sq(u) + sq(v - 0.42) < sq(0.42) ? { light: -u / 0.42, top: v > 0.62 } : null
    case "box":
      return Math.abs(u) < 0.62 && v > 0 && v < 0.42 ? { light: -u / 0.62, top: v > 0.33 } : null
    case "tall": {
      const half = v > 0.78 ? 0.09 : v > 0.68 ? 0.09 + (0.78 - v) * 1.1 : 0.2
      return Math.abs(u) < half && v > 0 && v < 1 ? { light: -u / half, top: v > 0.9 } : null
    }
    case "cup": {
      const half = 0.3 + 0.12 * (v / 0.45)
      if (v > 0 && v < 0.45 && Math.abs(u) < half) return { light: -u / half, top: v > 0.38 }
      const r = Math.hypot(u - 0.5, v - 0.24)
      return r > 0.08 && r < 0.15 && u > 0.42 ? { light: 0.2, top: false } : null
    }
    case "animal": {
      if (sq(u / 0.55) + sq((v - 0.45) / 0.22) < 1) return { light: -(u / 0.55), top: v > 0.55 }
      if (sq(u - 0.58) + sq(v - 0.66) < sq(0.15)) return { light: -0.2, top: v > 0.72 }
      // ears, and a tail curling up from the rump
      for (const ex of [0.5, 0.66]) if (v > 0.74 && v < 0.88 && Math.abs(u - ex) < 0.05 * (0.88 - v) / 0.14) return { light: 0, top: true }
      const tx = -0.55 - 0.18 * Math.sin((v - 0.45) * 4)
      if (v > 0.45 && v < 0.85 && Math.abs(u - tx) < 0.045) return { light: -0.4, top: false }
      for (const lx of [-0.38, -0.2, 0.22, 0.4]) if (Math.abs(u - lx) < 0.05 && v > 0 && v < 0.32) return { light: -0.6, top: false }
      return null
    }
    case "bird":
      if (sq(u / 0.36) + sq((v - 0.3) / 0.17) < 1) return { light: -u / 0.36, top: v > 0.36 }
      if (sq(u - 0.3) + sq(v - 0.62) < sq(0.1)) return { light: 0, top: true }
      return Math.abs(u - 0.25) < 0.04 && v > 0.35 && v < 0.6 ? { light: 0, top: false } : null
    case "tree":
      if (Math.abs(u) < 0.06 && v > 0 && v < 0.62) return { light: -u / 0.06, top: false }
      return sq(u / 0.48) + sq((v - 0.98) / 0.42) < 1 ? { light: -u / 0.48, top: v > 1.1 } : null
    case "flower":
      for (const [fx, fy] of [
        [-0.18, 0.62],
        [0.12, 0.74],
        [0.3, 0.55],
        [-0.02, 0.86],
        [-0.3, 0.48],
      ]) {
        if (sq(u - fx) + sq(v - fy) < sq(0.12)) return { light: -(u - fx) / 0.12, top: true }
      }
      return Math.abs(u - Math.sin(v * 9) * 0.05) < 0.03 && v > 0 && v < 0.8 ? { light: -1, top: false } : null
    case "boat": {
      const half = 0.72 - sq(v / 0.2) * 0.25
      return v > 0 && v < 0.2 && Math.abs(u) < half ? { light: -u / 0.72, top: v > 0.14 } : null
    }
    case "wheels": {
      for (const wx of [-0.42, 0.42]) {
        const r = Math.hypot(u - wx, v - 0.24)
        if (r > 0.17 && r < 0.25) return { light: -(u - wx) / 0.25, top: false }
      }
      return Math.abs(v - 0.42) < 0.05 && Math.abs(u) < 0.45 ? { light: 0.2, top: true } : null
    }
    case "flat":
      return sq(u / 0.75) + sq((v - 0.05) / 0.07) < 1 ? { light: 0.4, top: true } : null
    case "stick": {
      const t = clamp(v)
      return v > 0 && v < 1 && Math.abs(u - (-0.35 + 0.7 * t)) < 0.05 ? { light: 0, top: false } : null
    }
    case "heap":
      return v > 0 && sq(u / 0.62) + sq(v / 0.46) < 1 ? { light: -u / 0.62, top: v > 0.3 } : null
    case "parasol":
      if (v > 0.78 && sq(u / 0.52) + sq((v - 0.78) / 0.26) < 1) return { light: -u / 0.52, top: v > 0.9 }
      return Math.abs(u) < 0.025 && v > 0 && v < 0.8 ? { light: 0, top: false } : null
    case "seat":
      if (Math.abs(u) < 0.55 && v > 0.36 && v < 0.46) return { light: 0.5, top: true }
      if (Math.abs(u) < 0.55 && v > 0.62 && v < 0.88) return { light: -0.2, top: false }
      for (const lx of [-0.48, 0.48]) if (Math.abs(u - lx) < 0.04 && v > 0 && v < 0.88) return { light: -0.5, top: false }
      return null
  }
  return null
}

const FRUIT: Record<string, string> = {
  "lemon tree": "#f2d33b",
  "orange tree": "#ef8a1c",
  "apple tree": "#c8362b",
  "cherry tree": "#f3c6d4",
  "fig tree": "#6d4560",
  "olive tree": "#5a5f3a",
}

/** The motif at an anchor, lit by the scene. Returns null outside it. */
export function motif(env: Env, x: number, y: number, a: Anchor): Lab | null {
  if (!env.motif) return null
  let u = ((x - a.x) * env.aspect) / a.s
  let v = (a.y - y) / a.s
  if (u < -1.2 || u > 1.2 || v < -0.15 || v > 1.6) return null
  // Lost and found edges: the outline wanders a little, so the object sits in the paint.
  u += (noise(x * 70, y * 70, env.seed + 33) - 0.5) * 0.09
  v += (noise(x * 70 + 9, y * 70, env.seed + 34) - 0.5) * 0.09
  const hit = form(env.motif.form, u, v)
  if (!hit) return null
  const side = env.sun.x < 0.5 ? hit.light : -hit.light
  let c = hex(env.motif.color)
  const fruit = FRUIT[env.spec.motif]
  if (fruit && v > 0.6 && noise(u * 9, v * 9, env.seed + 31) > 0.68) c = hex(fruit)
  c = side > 0 ? env.lit(c, side * 0.8) : env.shade(c, -side * 0.7)
  if (hit.top) c = env.lit(c, 0.3)
  return c
}

/** Boats and birds float. Anything else on water needs something to stand on. */
export function floats(env: Env): boolean {
  return !env.motif || env.motif.form === "boat" || env.motif.form === "bird"
}

/** A lily pad or a flat stone under a motif that would otherwise stand on water. */
export function support(env: Env, x: number, y: number, a: Anchor, kind: "pad" | "stone"): Lab | null {
  if (floats(env)) return null
  const u = ((x - a.x) * env.aspect) / (a.s * 1.25)
  const v = (y - a.y) / (a.s * 0.2)
  if (sq(u) + sq(v) > 1) return null
  if (kind === "pad") {
    const notch = Math.abs(Math.atan2(v, u) - 0.5) < 0.22
    if (notch) return null
    const c = mixLab(env.greens.mid, env.greens.light, 0.4)
    return v < -0.2 ? env.lit(c, 0.5) : env.shade(c, 0.2 + 0.4 * Math.max(0, v))
  }
  const stone = lch(0.66, 0.035, 60)
  return v < -0.25 ? env.lit(stone, 0.5) : env.shade(stone, 0.3 + 0.4 * Math.max(0, v))
}

/** How much the motif's cast shadow darkens the ground here (0..1). */
export function motifShadow(env: Env, x: number, y: number, a: Anchor): number {
  if (!env.motif) return 0
  const away = env.sun.x < 0.5 ? 1 : -1
  const lowSun = clamp(env.sun.y * 2.2)
  const cx = a.x + (away * a.s * (0.3 + lowSun * 0.6)) / env.aspect
  const d = sq(((x - cx) * env.aspect) / (a.s * (0.6 + lowSun * 0.6))) + sq((y - a.y - a.s * 0.02) / (a.s * 0.12))
  return d < 1 ? (1 - d) * 0.8 : 0
}

export function motifFocus(env: Env, a: Anchor): Box[] {
  if (!env.motif) return []
  const w = (a.s * 1.2) / env.aspect
  return [{ x0: a.x - w, y0: a.y - a.s * 1.5, x1: a.x + w, y1: a.y + a.s * 0.1 }]
}

const DRESSES = ["#f2efe9", "#4a5f9a", "#f0d6dc", "#3a3a5c", "#e8e2cf"]

/** A distant figure: a column of colour and a dab for a head, never a face. */
export function figure(env: Env, x: number, y: number, a: Anchor, index: number, parasol = false): Lab | null {
  const u = ((x - a.x) * env.aspect) / a.s
  const v = (a.y - y) / a.s
  if (u < -0.8 || u > 0.8 || v < 0 || v > 1.6) return null
  const lightLeft = env.sun.x < 0.5
  const dress = hex(DRESSES[(index + (env.seed % 5)) % DRESSES.length])
  const half = 0.17 - v * 0.09
  if (v < 0.78 && Math.abs(u) < half) return u < 0 === lightLeft ? env.lit(dress, 0.6) : env.shade(dress, 0.5)
  if (sq(u) + sq(v - 0.88) < sq(0.1)) return env.lit(lch(0.74, 0.07, 55), 0.3)
  if (parasol) {
    if (v > 1.05 && sq(u / 0.42) + sq((v - 1.05) / 0.2) < 1) return env.lit(lch(0.8, 0.09, 145), u < 0 === lightLeft ? 0.7 : 0)
    if (Math.abs(u - 0.12) < 0.025 && v > 0.6 && v < 1.08) return lch(0.5, 0.03, 60)
  }
  return null
}

export function figureFocus(env: Env, a: Anchor): Box {
  const w = (a.s * 0.8) / env.aspect
  return { x0: a.x - w, y0: a.y - a.s * 1.4, x1: a.x + w, y1: a.y + a.s * 0.05 }
}

/** How many figures the spec asks for, capped by how many places the scene offers. */
export function figureCount(env: Env, max: number): number {
  const f = env.spec.figures
  return Math.min(max, f === "none" ? 0 : f === "one distant figure" ? 1 : 3)
}

export function dim(c: Lab, amount: number): Lab {
  return { L: c.L - amount, a: c.a, b: c.b }
}

export function quiet(c: Lab, amount: number): Lab {
  return shift(c, 0, 1 - amount)
}

export { chroma, clamp, fbm, hex, hue, lch, mixLab, noise, shift, smoothstep, sq }
