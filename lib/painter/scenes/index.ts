// The twelve subjects. Each one is a small scene function, composed the way Monet composed the
// series it names, and lit by the shared environment.
import type { SceneSpec, Subject } from "../../scene/schema"
import type { Env } from "../env"
import {
  S,
  support,
  clamp,
  dim,
  fbm,
  figure,
  figureCount,
  figureFocus,
  foliage,
  hex,
  lch,
  mixLab,
  motif,
  motifFocus,
  motifShadow,
  noise,
  sky,
  smoothstep,
  sq,
  water,
  type Anchor,
  type Sample,
  type Scene,
} from "./kit"
import type { Lab } from "../color"

/** Width / height for each subject: 4:3 landscapes, near-square lilies, portrait cathedral and poplars. */
export const ASPECT: Record<Subject, number> = {
  "water lilies": 1,
  "Japanese bridge": 1.05,
  haystacks: 4 / 3,
  poplars: 0.8,
  "cathedral facade": 0.66,
  "river with boats": 4 / 3,
  "sea cliffs": 4 / 3,
  "poppy field": 4 / 3,
  "garden path": 4 / 3,
  "train station": 4 / 3,
  "foggy bridge over a river": 4 / 3,
  "snowy village": 4 / 3,
}

type Build = (env: Env) => Scene

const lowSunOf = (env: Env) => clamp((env.sun.y - 0.05) / 0.38)
const lightLeft = (env: Env) => env.sun.x < 0.5

/** Front-to-back: figures and motif in front of the scene. */
function front(env: Env, x: number, y: number, m: Anchor, figs: Anchor[], parasols = false, under?: "pad" | "stone"): Sample | null {
  for (let i = 0; i < figs.length; i++) {
    const f = figure(env, x, y, figs[i], i, parasols && i !== 1)
    if (f) return S(f, Math.PI / 2, 0.3, 1, 0.3)
  }
  const mc = motif(env, x, y, m)
  if (mc) return S(mc, 0.4, 0.15, 1, 0.35)
  if (under) {
    const sc = support(env, x, y, m, under)
    if (sc) return S(sc, 0.1, 0.2, 1, 0.2)
  }
  return null
}

function focusOf(env: Env, m: Anchor, figs: Anchor[]) {
  return [...motifFocus(env, m), ...figs.map((f) => figureFocus(env, f))]
}

const haystacks: Build = (env) => {
  const H = 0.44
  const stacks = [
    { x: 0.37, base: 0.8, w: 0.17, h: 0.34 },
    { x: 0.71, base: 0.71, w: 0.1, h: 0.2 },
  ]
  const m: Anchor = { x: 0.2, y: 0.9, s: 0.19 }
  const figs = [
    { x: 0.55, y: 0.645, s: 0.07 },
    { x: 0.585, y: 0.65, s: 0.064 },
    { x: 0.88, y: 0.6, s: 0.05 },
  ].slice(0, figureCount(env, 3))
  const season = env.spec.season
  const hay = season === "autumn" ? lch(0.74, 0.12, 62) : season === "winter" ? lch(0.72, 0.07, 62) : season === "spring" ? lch(0.79, 0.1, 88) : lch(0.8, 0.12, 80)
  const low = lowSunOf(env)
  const away = lightLeft(env) ? 1 : -1
  const sign = lightLeft(env) ? -1 : 1
  const treeTop = (x: number) => 0.365 + 0.04 * fbm(x * 7, 1, env.seed + 50)

  return {
    focus: focusOf(env, m, figs),
    sample(x, y) {
      if (y < treeTop(x)) return sky(env, x, y, H)
      if (y < H + 0.005) {
        const c = mixLab(foliage(env, x, y, 9, 1, 0.45), lch(0.62, 0.06, env.shadowHue), 0.35)
        return S(c, 1.3, 0.9, 0.35)
      }
      const fr = front(env, x, y, m, figs)
      if (fr) return fr
      for (const s of stacks) {
        const u = (x - s.x) * env.aspect
        const v = s.base - y
        if (v < 0 || v > s.h) continue
        const t = v / s.h
        const prof = t < 0.5 ? s.w * (1 - 0.08 * t) : s.w * 0.96 * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 2))
        if (Math.abs(u) > prof) continue
        const side = u / prof
        const light = sign * side
        let c = light > 0 ? env.lit(hay, light * 0.95) : env.shade(hay, -light * 0.95)
        if (t > 0.72) c = env.lit(c, 0.28)
        if ((env.snow || season === "winter") && t > 0.62 && noise(x * 50, y * 50, env.seed) > 0.25) c = mixLab(c, lch(0.94, 0.02, 250), 0.8)
        if (Math.abs(side) > 0.86 && light > 0) c = env.lit(c, 0.5)
        return S(c, 1.15 + side * 0.55, 0.25, 0.75, light > 0.35 ? 0.5 : 0.12)
      }
      const depth = 1 - (y - H) / (1 - H)
      const n = fbm(x * 9 * env.aspect, (y - H) * 34, env.seed + 51)
      let c = mixLab(env.ground, n > 0.5 ? env.lit(env.ground, 0.4) : env.shade(env.ground, 0.25), Math.abs(n - 0.5) * 1.6)
      if (!env.snow) c = mixLab(c, env.greens.light, smoothstep(0.55, 0.8, noise(x * 30, y * 30, env.seed + 52)) * 0.4)
      for (const s of stacks) {
        const len = s.w * 0.6 + low * s.h * 1.9
        const cx = s.x + (away * len * 0.5) / env.aspect
        const d = sq(((x - cx) * env.aspect) / (len * 0.62 + s.w * 0.4)) + sq((y - s.base - 0.012) / (0.03 + s.h * 0.08))
        if (d < 1) c = env.shade(c, (1 - d) * 0.9 + 0.15)
      }
      const sh = motifShadow(env, x, y, m)
      if (sh) c = env.shade(c, sh)
      return S(c, 0.04 + (noise(x * 6, y * 20, env.seed + 53) - 0.5) * 0.4, depth * 0.8, 0.2 + 0.4 * depth, 0.05)
    },
  }
}

const poplars: Build = (env) => {
  const Hb = 0.7
  const back = Array.from({ length: 18 }, (_, i) => {
    const x = 0.02 + i * 0.058 + (noise(i, 3, env.seed) - 0.5) * 0.02
    const base = Hb - 0.035
    const mid = 0.47 + 0.09 * Math.sin(x * 5.5 + 1)
    return { x, base, top: mid - 0.16 - noise(i, 7, env.seed) * 0.08, w: 0.017 + noise(i, 9, env.seed) * 0.008 }
  })
  const fronts = [0.17, 0.41, 0.63, 0.86].map((x, i) => ({ x, w: 0.044 - i * 0.003, crownBottom: 0.3 + noise(i, 2, env.seed) * 0.06 }))
  const m: Anchor = { x: 0.52, y: 0.88, s: 0.18 }
  const figs = [{ x: 0.3, y: Hb - 0.006, s: 0.035 }].slice(0, figureCount(env, 1))

  const above = (x: number, y: number): Lab | null => {
    for (const f of fronts) {
      if (y < f.crownBottom) {
        const half = f.w * (0.55 + 0.45 * Math.sin(clamp(y / f.crownBottom) * Math.PI * 0.95))
        if (Math.abs(x - f.x) < half) {
          const side = (x - f.x) / half
          return lightLeft(env) === side < 0 ? env.lit(foliage(env, x, y, 18, 2, 0.6), 0.4) : env.shade(foliage(env, x, y, 18, 2, 0.4), 0.3)
        }
      }
      if (Math.abs(x - f.x) < 0.006) return lightLeft(env) === x < f.x ? lch(0.62, 0.06, 60) : lch(0.48, 0.06, env.shadowHue)
    }
    for (const b of back) {
      if (y < b.top || y > b.base) continue
      const t = (y - b.top) / (b.base - b.top)
      const half = b.w * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * (0.7 + 0.3 * t)
      if (Math.abs(x - b.x) < half) return mixLab(foliage(env, x, y, 14, 3, 0.5), lch(0.66, 0.05, env.shadowHue), 0.25)
    }
    if (y > Hb - 0.035 && y < Hb) return mixLab(env.greens.mid, env.ground, 0.3)
    return null
  }

  return {
    focus: [...focusOf(env, m, figs), ...fronts.map((f) => ({ x0: f.x - f.w - 0.02, y0: 0, x1: f.x + f.w + 0.02, y1: f.crownBottom }))],
    sample(x, y) {
      if (y < Hb) {
        const f = front(env, x, y, m, figs)
        if (f) return f
        const c = above(x, y)
        if (c) {
          const trunk = fronts.some((t) => Math.abs(x - t.x) < 0.007 && y > t.crownBottom)
          return S(c, Math.PI / 2 + (noise(x * 30, y * 30, env.seed) - 0.5) * 0.3, trunk ? 0.3 : 0.55, trunk ? 0.9 : 0.6, 0.25)
        }
        return sky(env, x, y, Hb)
      }
      const fr = front(env, x, y, m, [], false, "stone")
      if (fr) return fr
      return water(env, x, y, Hb, above, lch(0.6, 0.07, 205))
    },
  }
}

function lilyWater(env: Env, x: number, y: number, top = 0, bottom = 1): Sample {
  const t = clamp((y - top) / (bottom - top))
  let c = mixLab(env.skyHorizon, env.skyTop, t * 0.8)
  c = mixLab(c, lch(0.64, 0.07, 210), 0.25)
  const wr = smoothstep(0.42, 0.7, fbm(x * 9, y * 1.1, env.seed + 20)) * (1 - t * 0.65)
  const refl = env.shade(mixLab(env.greens.dark, lch(0.5, 0.06, 240), 0.35), 0.35)
  c = mixLab(c, refl, wr * 0.85)
  const sun = noise(x * 6, y * 40, env.seed + 23)
  if (sun > 0.7 && wr < 0.3) c = mixLab(c, env.lit(env.skyHorizon, 0.8), 0.45)
  const persp = 1.6 - t * 0.7
  const p = fbm(x * 3.6 * persp, y * 11 * persp, env.seed + 21, 4)
  if (p > 0.575) {
    const rim = p < 0.6
    const g = mixLab(env.greens.mid, env.greens.light, noise(x * 30, y * 50, env.seed + 22))
    let pc = rim ? env.lit(g, 0.5) : g
    if (noise(x * 18, y * 30, env.seed + 24) < 0.35) pc = env.shade(pc, 0.4)
    const f = noise(x * 30, y * 64, env.seed + 25)
    if (f > 0.9 && p > 0.61) {
      const k = noise(x * 9, y * 9, env.seed + 26)
      const flower = k > 0.66 ? lch(0.86, 0.09, 8) : k > 0.33 ? lch(0.95, 0.02, 95) : lch(0.88, 0.11, 92)
      return S(env.lit(flower, 0.3), 0.2, 0.4 + 0.4 * (1 - t), 1, 0.75)
    }
    return S(pc, (noise(x * 20, y * 20, env.seed + 27) - 0.5) * 0.5, 0.3 + 0.5 * (1 - t), 0.6, rim ? 0.4 : 0.1)
  }
  const angle = wr > 0.3 ? Math.PI / 2 + (noise(x * 20, y * 5, env.seed) - 0.5) * 0.3 : (noise(x * 10, y * 30, env.seed + 28) - 0.5) * 0.2
  return S(c, angle, 0.3 + 0.5 * (1 - t), 0.35, sun > 0.8 ? 0.3 : 0)
}

const waterLilies: Build = (env) => {
  const m: Anchor = { x: 0.6, y: 0.64, s: 0.202 }
  return {
    focus: motifFocus(env, m),
    sample(x, y) {
      const fr = front(env, x, y, m, [], false, "pad")
      if (fr) return fr
      const s = lilyWater(env, x, y)
      const sh = motifShadow(env, x, y, m)
      if (sh) s.c = env.shade(s.c, sh * 0.6)
      return s
    },
  }
}

const japaneseBridge: Build = (env) => {
  const Hw = 0.6
  const deck = (x: number) => 0.44 - 0.13 * (1 - ((x - 0.5) / 0.62) ** 2)
  const green = env.spec.season === "autumn" ? lch(0.72, 0.1, 85) : lch(0.66, 0.12, 152)
  const m: Anchor = { x: 0.24, y: 0.84, s: 0.18 }
  const figs = [{ x: 0.56, y: deck(0.56) - 0.012, s: 0.06 }].slice(0, figureCount(env, 1))
  const bridgeAt = (x: number, y: number): Lab | null => {
    const d = deck(x)
    const rail = d - 0.08
    if (Math.abs(y - d) < 0.017) return y < d ? env.lit(green, 0.35) : env.shade(green, 0.3)
    if (Math.abs(y - rail) < 0.008) return env.lit(green, 0.5)
    if (Math.abs(y - (d - 0.04)) < 0.005) return green
    if (y > rail && y < d && (x * 15) % 1 < 0.13) return lightLeft(env) ? env.lit(green, 0.2) : env.shade(green, 0.2)
    return null
  }
  return {
    focus: [...focusOf(env, m, figs), { x0: 0, y0: 0.24, x1: 1, y1: 0.47 }],
    sample(x, y) {
      const fr = front(env, x, y, m, figs, false, "pad")
      if (fr) return fr
      const b = bridgeAt(x, y)
      if (b) return S(b, Math.abs(y - deck(x)) < 0.02 ? Math.atan(0.26 * ((x - 0.5) / 0.62) * 4) * 0.5 : Math.PI / 2, 0.35, 0.9, 0.4)
      if (y < Hw) {
        const willow = fbm(x * 14, y * 2, env.seed + 60)
        let c = foliage(env, x, y, 7, 4, 0.48)
        if (willow > 0.58) c = env.lit(mixLab(c, env.greens.light, 0.5), 0.3)
        return S(c, Math.PI / 2 + (noise(x * 12, y * 12, env.seed + 61) - 0.5) * 0.5, 0.6, 0.45, willow > 0.62 ? 0.3 : 0.05)
      }
      const s = lilyWater(env, x, y, Hw, 1)
      const my = Hw - (y - Hw) * 0.9
      const rb = bridgeAt(x + (noise(x * 10, y * 60, env.seed) - 0.5) * 0.01, my)
      if (rb && fbm(x * 6, y * 18, env.seed + 21) < 0.565) s.c = mixLab(s.c, env.shade(rb, 0.3), 0.7)
      return s
    },
  }
}

const cathedral: Build = (env) => {
  const t = env.spec.time_of_day
  const stone =
    t === "dawn" || t === "morning"
      ? lch(0.84, 0.045, 250)
      : t === "golden hour" || t === "dusk"
        ? lch(0.8, 0.11, 58)
        : t === "night"
          ? lch(0.62, 0.06, 268)
          : lch(0.9, 0.06, 88)
  const top = (x: number) => {
    if (x < 0.06 || x > 0.94) return 2
    if (x < 0.3) return 0.03 + (Math.abs(((x - 0.06) / 0.04) % 1 - 0.5) < 0.18 ? 0 : 0.035)
    if (x > 0.7) return 0.05 + (Math.abs(((x - 0.7) / 0.04) % 1 - 0.5) < 0.18 ? 0 : 0.035)
    return 0.1 + Math.abs(x - 0.5) * 0.6
  }
  const figs = [
    { x: 0.3, y: 0.985, s: 0.05 },
    { x: 0.36, y: 0.99, s: 0.048 },
    { x: 0.74, y: 0.985, s: 0.05 },
  ].slice(0, figureCount(env, 3))
  const m: Anchor = { x: 0.2, y: 0.97, s: 0.12 }
  const sign = lightLeft(env) ? -1 : 1
  return {
    focus: [...focusOf(env, m, figs), { x0: 0.3, y0: 0.24, x1: 0.7, y1: 0.52 }],
    sample(x, y) {
      if (y < top(x)) return sky(env, x, y, 0.6)
      const fr = front(env, x, y, m, figs)
      if (fr) return fr
      const grit = fbm(x * 26, y * 18, env.seed + 70)
      let c = mixLab(stone, grit > 0.5 ? env.lit(stone, 0.5) : env.shade(stone, 0.35), Math.abs(grit - 0.5) * 1.5)
      let angle = Math.PI / 2
      let glint = 0.55
      for (const cx of [0.08, 0.3, 0.7, 0.92]) {
        const d = (x - cx) / 0.028
        if (Math.abs(d) < 1) {
          c = sign * d > 0 ? env.lit(c, 0.55) : env.shade(c, 0.55)
          glint = sign * d > 0 ? 0.75 : 0.1
        }
      }
      const portal = (cx: number, half: number, spring: number) => {
        const dx = Math.abs(x - cx) / half
        if (dx > 1) return -1
        const archTop = spring - (1 - dx * dx) * half * 0.9
        return y > archTop ? (y - archTop) / 0.04 : -1
      }
      const p = Math.max(portal(0.5, 0.14, 0.74), portal(0.205, 0.06, 0.8), portal(0.795, 0.06, 0.8))
      if (p >= 0) {
        const ring = Math.floor(p) % 2 === 0 && p < 4
        c = ring ? env.shade(stone, 0.45) : env.shade(mixLab(stone, lch(0.5, 0.07, env.shadowHue), 0.5), 0.75)
        glint = ring ? 0.25 : 0
      }
      const rx = (x - 0.5) * env.aspect
      const ry = y - 0.38
      const r = Math.hypot(rx, ry)
      if (r < 0.085) {
        const spoke = Math.abs(((Math.atan2(ry, rx) / (Math.PI * 2)) * 12 + 12) % 1 - 0.5) < 0.12
        c = spoke || r < 0.018 || Math.abs(r - 0.06) < 0.006 ? env.lit(stone, 0.2) : env.shade(lch(0.56, 0.08, 250), 0.4)
        angle = Math.atan2(ry, rx)
        glint = spoke ? 0.5 : 0.1
      }
      if (y > 0.52 && y < 0.57 && ((x * 18) % 1) < 0.5) c = env.shade(c, 0.35)
      if (y > 0.2 && y < 0.25 && ((x * 24) % 1) < 0.45 && x > 0.3 && x < 0.7) c = env.shade(c, 0.3)
      return S(c, angle + (noise(x * 40, y * 40, env.seed + 71) - 0.5) * 0.9, 0.35, 0.75, glint)
    },
  }
}

const riverBoats: Build = (env) => {
  const H = 0.47
  const bankTop = (x: number) => 0.38 + 0.04 * fbm(x * 6, 2, env.seed + 80)
  const houses = [
    { x0: 0.13, x1: 0.19, c: hex("#efe4d4") },
    { x0: 0.23, x1: 0.27, c: hex("#ecc8b8") },
    { x0: 0.55, x1: 0.61, c: hex("#f2ece2") },
    { x0: 0.83, x1: 0.86, c: hex("#e9d2b8") },
  ]
  const boats = [
    { x: 0.31, y: 0.63, s: 0.24, hull: lch(0.5, 0.07, 270) },
    { x: 0.63, y: 0.575, s: 0.16, hull: lch(0.55, 0.13, 30) },
  ]
  const m: Anchor = { x: 0.8, y: 0.8, s: 0.202 }
  const figs = [{ x: 0.4, y: H - 0.004, s: 0.032 }].slice(0, figureCount(env, 1))
  const boatAt = (x: number, y: number): Lab | null => {
    for (const b of boats) {
      const u = ((x - b.x) * env.aspect) / b.s
      const v = (b.y - y) / b.s
      if (Math.abs(u) < 0.3 - (v < 0 ? 0 : v) * 0.6 && v > -0.02 && v < 0.07) return v > 0.04 ? env.lit(b.hull, 0.4) : b.hull
      if (Math.abs(u) < 0.012 && v > 0 && v < 1) return lch(0.5, 0.04, 50)
      const span = 0.46 * (1 - (v - 0.1) / 0.85)
      if (v > 0.1 && v < 0.95 && u > 0.014 && u < 0.014 + span) {
        const lit = lightLeft(env) ? 0.3 : 0.8
        return env.lit(lch(0.94, 0.02, 85), lit)
      }
      if (v > 0.12 && v < 0.6 && u < -0.014 && u > -0.014 - 0.2 * (1 - (v - 0.12) / 0.48)) return env.shade(lch(0.92, 0.02, 85), 0.25)
    }
    return null
  }
  const above = (x: number, y: number): Lab | null => {
    const b = boatAt(x, y)
    if (b) return b
    if (y > bankTop(x) && y < H) {
      for (const h of houses) if (x > h.x0 && x < h.x1 && y > 0.408) return y < 0.42 ? lch(0.62, 0.12, 35) : env.lit(h.c, 0.3)
      return mixLab(foliage(env, x, y, 10, 5, 0.5), lch(0.64, 0.05, env.shadowHue), 0.3)
    }
    return null
  }
  return {
    focus: [...focusOf(env, m, figs), ...boats.map((b) => ({ x0: b.x - (0.3 * b.s) / env.aspect, y0: b.y - b.s, x1: b.x + (0.5 * b.s) / env.aspect, y1: b.y + 0.01 }))],
    sample(x, y) {
      const fr = front(env, x, y, m, figs, false, "stone")
      if (fr) return fr
      const b = boatAt(x, y)
      if (b) return S(b, Math.PI / 2, 0.4, 1, 0.45)
      if (y < bankTop(x)) return sky(env, x, y, H)
      if (y < H) return S(above(x, y)!, 1.2, 0.85, 0.5, 0.15)
      const s = water(env, x, y, H, above)
      const sh = motifShadow(env, x, y, m)
      if (sh) s.c = env.shade(s.c, sh * 0.5)
      return s
    },
  }
}

const seaCliffs: Build = (env) => {
  const H = 0.44
  const beach = 0.84
  const cliffTop = (x: number) => 0.2 + 0.035 * Math.sin(x * 7) + 0.03 * fbm(x * 9, 4, env.seed + 90)
  const cliffLeft = (y: number) => 0.6 - 0.11 * smoothstep(0.2, 0.8, y)
  const arch = { x: 0.75, y: 0.66, rx: 0.07, ry: 0.15 }
  const m: Anchor = { x: 0.24, y: 0.94, s: 0.158 }
  const figs = [
    { x: 0.34, y: 0.925, s: 0.07 },
    { x: 0.375, y: 0.93, s: 0.064 },
    { x: 0.11, y: 0.9, s: 0.058 },
  ].slice(0, figureCount(env, 3))
  const chalk = lch(0.88, 0.045, 82)
  const sign = lightLeft(env) ? -1 : 1
  const sea = (x: number, y: number): Sample => {
    const s = water(env, x, y, H, () => null, lch(0.68, 0.08, 192))
    const crest = smoothstep(0.66, 0.82, noise(x * 5 * env.aspect, y * 36, env.seed + 91)) * smoothstep(0.55, 0.82, y)
    if (crest > 0.05) s.c = mixLab(s.c, env.lit(lch(0.95, 0.02, 200), 0.5), crest)
    s.glint = Math.max(s.glint, crest * 0.6)
    return s
  }
  return {
    focus: [...focusOf(env, m, figs), { x0: arch.x - 0.1, y0: arch.y - 0.18, x1: arch.x + 0.1, y1: arch.y + 0.16 }],
    sample(x, y) {
      const fr = front(env, x, y, m, figs)
      if (fr) return fr
      const inArch = sq((x - arch.x) / arch.rx) + sq((y - arch.y) / arch.ry) < 1
      const needle = y > 0.42 && y < 0.79 && Math.abs(x - 0.92) < 0.032 * ((y - 0.42) / 0.37)
      const cliff = (x > cliffLeft(y) && y > cliffTop(x) && y < 0.8 && !inArch) || needle
      if (cliff) {
        const strata = fbm(x * 4, y * 40, env.seed + 92)
        let c = mixLab(chalk, strata > 0.5 ? env.lit(chalk, 0.4) : env.shade(chalk, 0.3), Math.abs(strata - 0.5) * 1.4)
        const edge = (x - cliffLeft(y)) / 0.06
        if (edge < 1 && !needle) c = sign < 0 ? env.lit(c, 0.6 * (1 - edge)) : env.shade(c, 0.7 * (1 - edge))
        if (needle) c = sign * (x - 0.92) > 0 ? env.lit(c, 0.4) : env.shade(c, 0.6)
        if (y < cliffTop(x) + 0.03 && !needle) c = mixLab(c, foliage(env, x, y, 20, 6, 0.6), 0.85)
        if (y > 0.74) c = env.shade(mixLab(c, lch(0.6, 0.05, 150), 0.3), 0.3)
        return S(c, Math.PI / 2 + (noise(x * 25, y * 25, env.seed + 93) - 0.5) * 0.8, 0.45, 0.6, strata > 0.6 ? 0.45 : 0.1)
      }
      if (y < H) return sky(env, x, y, H)
      if (y > beach + 0.02 * Math.sin(x * 9)) {
        const n = fbm(x * 30, y * 30, env.seed + 94)
        let c = mixLab(lch(0.8, 0.05, 75), lch(0.72, 0.04, 260), n)
        const sh = motifShadow(env, x, y, m)
        if (sh) c = env.shade(c, sh)
        return S(c, (n - 0.5) * 1.5, 0.15, 0.4, n > 0.7 ? 0.3 : 0)
      }
      return sea(x, y)
    },
  }
}

const poppyField: Build = (env) => {
  const treeTop = (x: number) => 0.36 + 0.03 * fbm(x * 8, 5, env.seed + 100)
  const fieldTop = (x: number) => 0.43 + 0.02 * Math.sin(x * 4)
  const m: Anchor = { x: 0.2, y: 0.9, s: 0.18 }
  const figs = [
    { x: 0.31, y: 0.62, s: 0.12 },
    { x: 0.345, y: 0.63, s: 0.07 },
    { x: 0.72, y: 0.92, s: 0.17 },
  ].slice(0, figureCount(env, 3))
  return {
    focus: focusOf(env, m, figs),
    sample(x, y) {
      if (y < treeTop(x)) return sky(env, x, y, fieldTop(0.5))
      const fr = front(env, x, y, m, figs, true)
      if (fr) return fr
      if (y < fieldTop(x)) {
        if (x > 0.58 && x < 0.64 && y > 0.395) return S(y < 0.405 ? lch(0.6, 0.11, 35) : env.lit(lch(0.86, 0.05, 25), 0.3), 1.4, 0.85, 0.8, 0.2)
        return S(mixLab(foliage(env, x, y, 10, 7, 0.45), lch(0.65, 0.05, env.shadowHue), 0.3), 1.3, 0.85, 0.35)
      }
      const depth = 1 - (y - 0.43) / 0.57
      const g = foliage(env, x, y, 12, 8, 0.55)
      let c = mixLab(g, env.ground, 0.35)
      // Argenteuil: the poppies pour down the slope in a broad drift from the upper left.
      const drift = 0.5 + 0.3 * (1 - x) + 0.06 * Math.sin(x * 6)
      const band = smoothstep(0.24, 0.1, Math.abs(y - drift) - 0.05 * fbm(x * 4, y * 4, env.seed + 101))
      const f = noise(x * 52 * env.aspect, y * (40 + 50 * (1 - depth)), env.seed + 102)
      if (f > 0.92 - band * 0.36) {
        const poppy = f > 0.82 ? lch(0.74, 0.17, 42) : lch(0.6, 0.19, 30)
        return S(env.lit(poppy, 0.2), (noise(x * 9, y * 9, env.seed + 103) - 0.5) * 2.5, depth * 0.7, 0.9, f > 0.82 ? 0.7 : 0.3)
      }
      const sh = motifShadow(env, x, y, m)
      if (sh) c = env.shade(c, sh)
      return S(c, Math.PI / 2 + (noise(x * 20, y * 20, env.seed + 104) - 0.5) * 1.1, depth * 0.7, 0.3 + 0.4 * depth, 0.1)
    },
  }
}

const gardenPath: Build = (env) => {
  const vp = { x: 0.5, y: 0.47 }
  const halfW = (y: number) => 0.02 + (y - vp.y) * 0.36
  const flowers = [lch(0.7, 0.17, 50), lch(0.6, 0.18, 28), lch(0.8, 0.1, 5), lch(0.6, 0.12, 300), lch(0.88, 0.13, 95), lch(0.92, 0.02, 90)]
  const m: Anchor = { x: 0.5, y: 0.83, s: 0.202 }
  const figs = [
    { x: 0.5, y: 0.575, s: 0.05 },
    { x: 0.475, y: 0.59, s: 0.055 },
    { x: 0.53, y: 0.6, s: 0.045 },
  ].slice(0, figureCount(env, 3))
  return {
    focus: [...focusOf(env, m, figs), { x0: 0.42, y0: 0.33, x1: 0.58, y1: 0.48 }],
    sample(x, y) {
      const fr = front(env, x, y, m, figs)
      if (fr) return fr
      if (y < vp.y) {
        if (x > 0.45 && x < 0.55 && y > 0.37) {
          const shutter = y > 0.395 && y < 0.445 && ((x * 42) % 1) < 0.32
          return S(shutter ? lch(0.62, 0.1, 150) : env.lit(lch(0.82, 0.07, 20), 0.3), Math.PI / 2, 0.9, 0.9, 0.2)
        }
        const gap = Math.abs(x - 0.5) < 0.05 + (0.37 - y) * 0.25 && y < 0.37
        if (gap && fbm(x * 10, y * 10, env.seed + 110) > 0.42) return sky(env, x, y, vp.y)
        let c = foliage(env, x, y, 6, 9, 0.45)
        const archD = Math.abs(sq((x - 0.5) / 0.38) + sq((y - 0.47) / 0.3) - 1)
        if (archD < 0.12 && noise(x * 50, y * 50, env.seed + 111) > 0.45) c = env.lit(lch(0.78, 0.11, 5), 0.3)
        return S(c, 0.8 + (noise(x * 10, y * 10, env.seed + 112) - 0.5) * 1.2, 0.6, 0.45, 0.1)
      }
      const depth = 1 - (y - vp.y) / (1 - vp.y)
      const toVp = Math.atan2(y - vp.y, (x - vp.x) * env.aspect)
      const dx = Math.abs(x - 0.5)
      const hw = halfW(y)
      if (dx < hw + 0.015 * noise(x * 40, y * 40, env.seed + 113)) {
        let c = lch(0.82, 0.06, 62)
        const dapple = fbm(x * 12 * env.aspect, y * 16, env.seed + 114)
        c = dapple > 0.53 ? env.shade(c, 0.65) : env.lit(c, 0.35)
        const sh = motifShadow(env, x, y, m)
        if (sh) c = env.shade(c, sh)
        return S(c, toVp, depth * 0.8, 0.3 + 0.4 * depth, dapple < 0.45 ? 0.35 : 0.05)
      }
      const fl = noise(x * 34 * env.aspect, y * 34, env.seed + 115)
      if (fl > 0.5) {
        const k = Math.floor(noise(x * 7, y * 7, env.seed + 116) * flowers.length * 0.999)
        return S(env.lit(flowers[k], fl > 0.75 ? 0.4 : 0), (fl - 0.5) * 6, depth * 0.8, 0.85, fl > 0.75 ? 0.6 : 0.2)
      }
      return S(foliage(env, x, y, 14, 10, 0.5), Math.PI / 2 + (fl - 0.25) * 2, depth * 0.8, 0.6, 0.05)
    },
  }
}

const trainStation: Build = (env) => {
  const roofY = (x: number) => 0.13 + 0.42 * ((x - 0.5) * 2) ** 2
  const iron = lch(0.47, 0.055, 278)
  const m: Anchor = { x: 0.73, y: 0.93, s: 0.18 }
  const figs = [
    { x: 0.57, y: 0.865, s: 0.07 },
    { x: 0.605, y: 0.87, s: 0.075 },
    { x: 0.87, y: 0.9, s: 0.085 },
  ].slice(0, figureCount(env, 3))
  return {
    focus: [...focusOf(env, m, figs), { x0: 0.1, y0: 0.48, x1: 0.42, y1: 0.82 }],
    sample(x, y) {
      const fr = front(env, x, y, m, figs)
      if (fr) return fr
      const steam = smoothstep(0.46, 0.68, fbm(x * 3 * env.aspect, y * 4, env.seed + 120, 5)) * smoothstep(0.82, 0.3, y)
      let base: Sample
      if (y < roofY(x)) {
        const grid = ((x * 14) % 1) < 0.07 || ((y - roofY(x)) * 26) % 1 > 0.9
        const c = grid ? iron : mixLab(lch(0.82, 0.035, 240), env.skyTop, 0.3)
        base = S(c, Math.atan(0.84 * (x - 0.5) * 4) * 0.6, 0.6, 0.55, grid ? 0 : 0.2)
      } else if (y > 0.8) {
        const rails = [0.25, 0.36, 0.62, 0.74].some((bx) => Math.abs(x - (0.5 + (bx - 0.5) * ((y - 0.5) / 0.5))) < 0.004)
        const c = rails ? iron : mixLab(lch(0.72, 0.03, 285), env.lit(lch(0.78, 0.04, 70), 0.3), noise(x * 20, y * 20, env.seed + 121))
        base = S(c, Math.atan2(y - 0.5, (x - 0.5) * env.aspect), 0.2, 0.4, 0.1)
      } else if (x > 0.12 && x < 0.38 && y > 0.58 && y < 0.8) {
        // The engine: dark iron is still colour, lit along its top and front by the roof light.
        const lamp = Math.hypot((x - 0.355) * env.aspect, y - 0.7) < 0.016
        const body = lch(0.5, 0.06, 262)
        let c = mixLab(body, env.shade(body, 0.4), noise(x * 18, y * 18, env.seed + 122))
        if (y < 0.61) c = env.lit(mixLab(c, lch(0.7, 0.05, 240), 0.5), 0.5)
        if (x > 0.35) c = env.lit(c, 0.35)
        if (y > 0.76) c = env.shade(c, 0.3)
        base = S(lamp ? lch(0.86, 0.14, 70) : c, Math.PI / 2 + (noise(x * 25, y * 25, env.seed + 125) - 0.5) * 0.8, 0.3, 0.9, lamp ? 0.9 : y < 0.61 ? 0.4 : 0.15)
      } else if (x > 0.3 && x < 0.33 && y > 0.5 && y <= 0.58) {
        base = S(iron, Math.PI / 2, 0.3, 0.9, 0)
      } else if (y > 0.3) {
        const win = ((x * 30) % 1) < 0.35 && ((y * 40) % 1) < 0.4
        const facade = mixLab(lch(0.82, 0.04, 70), lch(0.78, 0.03, 290), noise(x * 6, 2, env.seed + 123))
        base = S(win ? env.shade(facade, 0.5) : facade, Math.PI / 2, 0.9, 0.6, 0.1)
      } else {
        base = sky(env, x, y, 0.3)
      }
      if (steam > 0.02) {
        const top = fbm(x * 3 * env.aspect, (y - 0.03) * 4, env.seed + 120, 5)
        const steamC = env.lit(lch(0.9, 0.03, 285), clamp((top - 0.5) * 3 + 0.4))
        base.c = mixLab(base.c, steamC, steam)
        // Steam is painted in swirls, whatever lies behind it.
        if (steam > 0.4) base.angle = noise(x * 5, y * 5, env.seed + 124) * Math.PI * 2
        base.glint = Math.max(base.glint, steam * 0.35)
      }
      return base
    },
  }
}

const foggyBridge: Build = (env) => {
  const Hw = 0.56
  const sunX = clamp(env.sun.x, 0.3, 0.72)
  const sunY = 0.27
  const bridge = lch(0.56, 0.07, 285)
  const m: Anchor = { x: 0.77, y: 0.74, s: 0.158 }
  const figs = [{ x: 0.3, y: 0.655, s: 0.035 }].slice(0, figureCount(env, 1))
  const disk = env.sun.isMoon ? lch(0.92, 0.05, 95) : lch(0.75, 0.15, 45)
  // London fog is the subject here, but the weather already fogs the scene: only top it up on clear days.
  const extra = env.fog > 0.5 ? 0.1 : 0.4 - env.fog * 0.4
  const bridgeAt = (x: number, y: number): Lab | null => {
    if (y > 0.4 && y < 0.47) return env.lit(bridge, 0.15)
    if (y >= 0.47 && y < Hw) {
      for (let k = 0; k < 6; k++) {
        const xk = 0.06 + k * 0.18
        // Under each span: shadowed river, lighter toward the far side of the arch.
        if (sq(((x - xk) * env.aspect) / 0.11) + sq((y - Hw) / 0.06) < 1) return mixLab(env.shade(lch(0.6, 0.05, 250), 0.4), env.fogColor, 0.35 + (Hw - y) * 3)
      }
      return env.shade(bridge, 0.25)
    }
    return null
  }
  const fogify = (s: Sample) => {
    s.c = mixLab(s.c, env.fogColor, extra * (0.4 + 0.6 * s.depth))
    return s
  }
  return {
    focus: [...focusOf(env, m, figs), { x0: 0.25, y0: 0.63, x1: 0.36, y1: 0.68 }],
    sample(x, y) {
      const fr = front(env, x, y, m, figs, false, "stone")
      if (fr) return fr
      const boat = Math.abs(((x - 0.3) * env.aspect) / 0.07) < 1 - ((y - 0.66) / 0.012) ** 2 * 0.3 && Math.abs(y - 0.662) < 0.009
      if (boat) return fogify(S(lch(0.48, 0.06, 280), 0, 0.5, 0.9, 0))
      const b = bridgeAt(x, y)
      if (b) return fogify(S(b, 0.02, 0.6, 0.4, 0.05))
      if (y < Hw) {
        const d = Math.hypot((x - sunX) * env.aspect, y - sunY)
        let s = sky(env, x, y, Hw, { clouds: 0.35 })
        if (x > 0.82 && x < 0.95 && y > 0.2 && y < 0.4 && ((x * 60) % 1) < 0.5) s.c = mixLab(s.c, bridge, 0.35)
        s = fogify(s)
        s.c = mixLab(s.c, env.lit(disk, 0.5), clamp(Math.exp(-(d * d) / 0.02) * 0.55))
        if (d < 0.042) {
          s.c = disk
          s.glint = 0.9
        }
        s.angle = (noise(x * 6, y * 6, env.seed + 130) - 0.5) * 0.5
        return s
      }
      const s = water(env, x, y, Hw, (rx, ry) => bridgeAt(rx, ry), lch(0.6, 0.05, 250))
      const col = Math.exp(-((((x - sunX) * env.aspect) / (0.03 + (y - Hw) * 0.2)) ** 2))
      const glit = col * smoothstep(0.45, 0.75, noise(x * 30, y * 120, env.seed + 131))
      s.c = mixLab(s.c, env.lit(disk, 0.6), clamp(glit))
      s.glint = Math.max(s.glint, glit * 0.8)
      s.angle *= 0.5
      return fogify(s)
    },
  }
}

const snowyVillage: Build = (env) => {
  const houses = [
    { x0: 0.1, x1: 0.23, wall: 0.47, base: 0.585, peak: 0.405, c: "#e9d9b8" },
    { x0: 0.26, x1: 0.36, wall: 0.485, base: 0.585, peak: 0.43, c: "#e8c9b6" },
    { x0: 0.57, x1: 0.7, wall: 0.47, base: 0.59, peak: 0.41, c: "#d9b89a" },
    { x0: 0.73, x1: 0.87, wall: 0.485, base: 0.595, peak: 0.43, c: "#e6d4c4" },
  ]
  const snow = lch(0.93, 0.02, 250)
  const sign = lightLeft(env) ? -1 : 1
  const m: Anchor = { x: 0.3, y: 0.86, s: 0.18 }
  const figs = [
    { x: 0.62, y: 0.77, s: 0.07 },
    { x: 0.655, y: 0.775, s: 0.066 },
    { x: 0.46, y: 0.83, s: 0.072 },
  ].slice(0, figureCount(env, 3))
  return {
    focus: [...focusOf(env, m, figs), { x0: 0.08, y0: 0.15, x1: 0.9, y1: 0.6 }],
    sample(x, y) {
      const fr = front(env, x, y, m, figs)
      if (fr) return fr
      for (const [t, dir] of [
        [0.06, 1],
        [0.93, -1],
      ]) {
        const trunk = Math.abs(x - t) < 0.009 && y > 0.22 && y < 0.64
        let branch = false
        for (const [by, len] of [
          [0.42, 0.07],
          [0.33, 0.055],
          [0.27, 0.04],
        ]) {
          const along = (x - t) * dir
          if (along > 0 && along < len && Math.abs(y - (by - along * 0.9)) < 0.005) branch = true
          if (along < 0 && -along < len * 0.6 && Math.abs(y - (by - 0.03 + along * 0.9)) < 0.004) branch = true
        }
        if (trunk || branch) return S(lch(0.5, 0.05, 300), trunk ? Math.PI / 2 : -0.8 * dir, 0.4, 0.95, 0)
      }
      if (x > 0.475 && x < 0.525 && y > 0.3 && y < 0.6) {
        const side = (x - 0.5) / 0.025
        return S(sign * side > 0 ? env.lit(hex("#efe6d6"), 0.5) : env.shade(hex("#efe6d6"), 0.5), Math.PI / 2, 0.6, 0.9, 0.3)
      }
      if (y > 0.16 && y <= 0.3 && Math.abs(x - 0.5) < 0.025 * ((y - 0.16) / 0.14)) {
        return S(sign * (x - 0.5) > 0 ? env.lit(snow, 0.4) : env.shade(snow, 0.4), Math.PI / 2, 0.6, 0.95, 0.5)
      }
      for (const h of houses) {
        if (x < h.x0 - 0.012 || x > h.x1 + 0.012) continue
        const cx = (h.x0 + h.x1) / 2
        const half = (h.x1 - h.x0) / 2 + 0.012
        const roofEdge = h.peak + (h.wall - h.peak) * (Math.abs(x - cx) / half)
        if (y > roofEdge && y < h.wall) {
          const lit = sign * (x - cx) > 0
          return S(lit ? env.lit(snow, 0.5) : env.shade(snow, 0.45), lit ? -0.5 : 0.5, 0.55, 0.8, lit ? 0.55 : 0.1)
        }
        if (y >= h.wall && y < h.base && x > h.x0 && x < h.x1) {
          const win = ((x - h.x0) * 34) % 1 < 0.4 && y > h.wall + 0.018 && y < h.wall + 0.048
          const wall = hex(h.c)
          return S(win ? env.shade(lch(0.55, 0.06, 260), 0.3) : sign * (x - cx) > 0 ? env.lit(wall, 0.3) : env.shade(wall, 0.25), Math.PI / 2, 0.55, 0.8, 0.15)
        }
      }
      if (y < 0.36 + 0.04 * fbm(x * 5, 6, env.seed + 140)) return sky(env, x, y, 0.5, { clouds: 0.4 })
      if (y < 0.59) return S(mixLab(lch(0.7, 0.05, env.shadowHue), foliage(env, x, y, 8, 11, 0.4), 0.3), 1.2, 0.85, 0.4, 0)
      const depth = 1 - (y - 0.59) / 0.41
      let c = snow
      const n = fbm(x * 8 * env.aspect, y * 20, env.seed + 141)
      c = n > 0.55 ? env.lit(c, 0.6) : n < 0.42 ? env.shade(c, 0.45) : c
      if (y < 0.625) c = env.shade(c, 0.35)
      const road = Math.abs(y - (0.72 + 0.08 * Math.sin(x * 3 + 1))) < 0.025
      if (road) c = mixLab(c, lch(0.78, 0.04, 300), 0.6)
      const fence = y > 0.655 && y < 0.7 && ((x * 30) % 1) < 0.14
      if (fence || Math.abs(y - 0.672) < 0.003) c = lch(0.52, 0.05, 290)
      const sh = motifShadow(env, x, y, m)
      if (sh) c = env.shade(c, sh)
      return S(c, (n - 0.5) * 0.6, depth * 0.7, fence ? 0.9 : 0.3 + 0.3 * depth, n > 0.6 ? 0.4 : 0.05)
    },
  }
}

export const SCENES: Record<Subject, Build> = {
  "water lilies": waterLilies,
  "Japanese bridge": japaneseBridge,
  haystacks,
  poplars,
  "cathedral facade": cathedral,
  "river with boats": riverBoats,
  "sea cliffs": seaCliffs,
  "poppy field": poppyField,
  "garden path": gardenPath,
  "train station": trainStation,
  "foggy bridge over a river": foggyBridge,
  "snowy village": snowyVillage,
}

export function buildScene(spec: SceneSpec, env: Env): Scene {
  return SCENES[spec.subject](env)
}

export { dim }
