// The light of the scene: everything the spec says about time, weather, season, palette and mood,
// turned into colours and stroke habits that every subject shares.
import type { MotifInfo, SceneSpec } from "../scene/schema"
import { MOTIFS } from "../scene/schema"
import { chroma, hex, hue, lch, mixLab, shift, type Lab } from "./color"
import { clamp, mix } from "./rng"

export interface Env {
  spec: SceneSpec
  seed: number
  /** width / height of the canvas */
  aspect: number
  skyTop: Lab
  skyHorizon: Lab
  sun: { x: number; y: number; color: Lab; strength: number; isMoon: boolean }
  light: Lab
  shadowHue: number
  fog: number
  fogColor: Lab
  rain: number
  snow: number
  wind: number
  greens: { light: Lab; mid: Lab; dark: Lab; blossom: Lab | null }
  ground: Lab
  key: number
  stroke: { angleJitter: number; length: number; chroma: number; broken: number; warm: number }
  motif: MotifInfo | null
  /** Turn a scene colour into a finished one: fog, palette, mood and Monet's no-black rule. */
  finish(c: Lab, depth: number): Lab
  /** Warm a colour toward the light. */
  lit(c: Lab, amount: number): Lab
  /** Cool a colour into shadow: down in lightness, toward blue and violet, never toward black. */
  shade(c: Lab, amount: number): Lab
}

type Sky = { top: Lab; horizon: Lab; sun: [number, number]; sunColor: Lab; strength: number; key: number; shadowHue: number }

const SKIES: Record<SceneSpec["time_of_day"], Sky> = {
  dawn: { top: lch(0.8, 0.05, 280), horizon: lch(0.88, 0.07, 35), sun: [0.24, 0.42], sunColor: lch(0.92, 0.08, 45), strength: 0.6, key: 0, shadowHue: 290 },
  morning: { top: lch(0.83, 0.065, 248), horizon: lch(0.93, 0.045, 95), sun: [0.3, 0.18], sunColor: lch(0.96, 0.05, 92), strength: 0.75, key: 0.02, shadowHue: 270 },
  midday: { top: lch(0.78, 0.085, 245), horizon: lch(0.92, 0.025, 225), sun: [0.52, 0.04], sunColor: lch(0.98, 0.03, 95), strength: 0.85, key: 0.04, shadowHue: 260 },
  afternoon: { top: lch(0.8, 0.075, 240), horizon: lch(0.91, 0.045, 80), sun: [0.7, 0.2], sunColor: lch(0.95, 0.06, 85), strength: 0.8, key: 0.02, shadowHue: 270 },
  "golden hour": { top: lch(0.8, 0.055, 262), horizon: lch(0.86, 0.11, 70), sun: [0.76, 0.36], sunColor: lch(0.9, 0.13, 70), strength: 0.95, key: 0, shadowHue: 285 },
  dusk: { top: lch(0.64, 0.075, 285), horizon: lch(0.77, 0.11, 38), sun: [0.8, 0.43], sunColor: lch(0.8, 0.15, 42), strength: 0.75, key: -0.07, shadowHue: 295 },
  // Monet's nights are still high key: deep blue-violet, never dark.
  night: { top: lch(0.52, 0.085, 266), horizon: lch(0.62, 0.07, 290), sun: [0.72, 0.16], sunColor: lch(0.92, 0.06, 95), strength: 0.45, key: -0.08, shadowHue: 275 },
}

const SEASON_GREENS: Record<SceneSpec["season"], Env["greens"]> = {
  spring: { light: lch(0.84, 0.13, 118), mid: lch(0.69, 0.13, 135), dark: lch(0.5, 0.09, 152), blossom: lch(0.9, 0.06, 5) },
  summer: { light: lch(0.79, 0.13, 125), mid: lch(0.61, 0.12, 142), dark: lch(0.43, 0.08, 162), blossom: null },
  autumn: { light: lch(0.79, 0.14, 78), mid: lch(0.63, 0.14, 52), dark: lch(0.46, 0.09, 38), blossom: null },
  winter: { light: lch(0.8, 0.035, 80), mid: lch(0.62, 0.045, 55), dark: lch(0.46, 0.05, 295), blossom: null },
}

const GROUND: Record<SceneSpec["season"], Lab> = {
  spring: lch(0.8, 0.11, 115),
  summer: lch(0.8, 0.11, 92),
  autumn: lch(0.74, 0.11, 68),
  winter: lch(0.86, 0.03, 85),
}

export function makeEnv(spec: SceneSpec, seed: number, aspect: number): Env {
  const sky = SKIES[spec.time_of_day]
  const w = spec.weather
  const fog = w === "fog" ? 0.62 : w === "haze" ? 0.4 : w === "rain" ? 0.28 : w === "snow" ? 0.22 : 0
  const rain = w === "rain" ? 1 : 0
  const snow = w === "snow" ? 1 : 0
  const wind = w === "wind" ? 1 : 0
  const overcast = w === "fog" || w === "rain" || w === "snow"

  let skyTop = sky.top
  let skyHorizon = sky.horizon
  if (overcast) {
    // Grey days in Monet are still lavender, pearl and pink, never grey.
    skyTop = mixLab(skyTop, lch(0.8, 0.03, 285), 0.65)
    skyHorizon = mixLab(skyHorizon, lch(0.87, 0.03, 60), 0.6)
  }
  const fogColor = mixLab(skyHorizon, lch(0.86, 0.035, sky.shadowHue - 10), 0.5)

  const greens = { ...SEASON_GREENS[spec.season] }
  let ground = GROUND[spec.season]
  if (snow) ground = lch(0.9, 0.02, 250)

  const moodKey = spec.mood === "joyful" ? 0.03 : spec.mood === "melancholy" ? -0.035 : 0
  const stroke = {
    calm: { angleJitter: 0.22, length: 1.18, chroma: 1.04, broken: 0.45, warm: 0.4 },
    melancholy: { angleJitter: 0.3, length: 1.05, chroma: 0.82, broken: 0.4, warm: 0.2 },
    joyful: { angleJitter: 0.38, length: 1.0, chroma: 1.22, broken: 0.6, warm: 0.65 },
    restless: { angleJitter: 0.75, length: 0.82, chroma: 1.08, broken: 0.62, warm: 0.45 },
  }[spec.mood]

  const lightColor = sky.sunColor
  const shadowHue = sky.shadowHue
  const key = sky.key + moodKey - (rain ? 0.05 : 0)

  const motif = spec.motif in MOTIFS ? MOTIFS[spec.motif] : null

  const paletteGrade = (c: Lab): Lab => {
    const L = c.L
    switch (spec.palette) {
      case "cool blues and violets":
        return mixLab(c, lch(L, Math.max(0.07, chroma(c) * 0.8), 276), 0.26)
      case "warm golds":
        return L > 0.5 ? mixLab(c, lch(L, Math.max(0.09, chroma(c)), 76), 0.24) : mixLab(c, lch(L, 0.07, 285), 0.18)
      case "greens and pinks":
        return L > 0.72 ? mixLab(c, lch(L, 0.08, 8), 0.24) : mixLab(c, lch(L, Math.max(0.08, chroma(c)), 145), 0.2)
      case "grey and lavender": {
        const quiet = shift(c, 0, 0.58)
        return mixLab(quiet, lch(L, 0.035, 300), 0.3)
      }
    }
  }

  const env: Env = {
    spec,
    seed,
    aspect,
    skyTop,
    skyHorizon,
    sun: { x: sky.sun[0], y: sky.sun[1], color: sky.sunColor, strength: overcast ? sky.strength * 0.35 : sky.strength, isMoon: spec.time_of_day === "night" },
    light: lightColor,
    shadowHue,
    fog,
    fogColor,
    rain,
    snow,
    wind,
    greens,
    ground,
    key,
    stroke,
    motif,
    finish(c, depth) {
      let out = c
      if (fog > 0) out = mixLab(out, fogColor, clamp(fog * (0.2 + 0.8 * depth) * 0.82))
      out = paletteGrade(out)
      out = shift(out, 0, stroke.chroma)
      // High key: Monet's darkest notes sit far above black.
      let L = 0.11 + 0.93 * out.L + key
      if (L < 0.5) {
        // No black. Darks are blues, violets and greens.
        const h = hue(out)
        const c0 = Math.max(chroma(out), 0.06 + (0.5 - L) * 0.12)
        const toward = Math.abs(((h - shadowHue + 540) % 360) - 180) < 70 || (h > 120 && h < 170) ? h : mix(h, shadowHue, 0.6)
        out = lch(L, c0, toward)
      }
      L = clamp(L, 0.3, 0.97)
      return { L, a: out.a, b: out.b }
    },
    lit(c, amount) {
      const warm = mixLab(c, { L: c.L, a: lightColor.a, b: lightColor.b }, 0.35 * amount)
      return { L: c.L + 0.13 * amount, a: warm.a, b: warm.b }
    },
    shade(c, amount) {
      const cool = lch(c.L - 0.27 * amount, Math.max(chroma(c), 0.08), shadowHue)
      return mixLab(c, cool, clamp(0.68 * amount))
    },
  }
  return env
}

export { hex }
