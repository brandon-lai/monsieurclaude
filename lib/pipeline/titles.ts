// Placard titles and dates, built from the scene spec alone. No text checks here, so the
// browser can name an offline fallback without loading the filter.
import { NO_MOTIF, type SceneSpec, type Subject } from "../scene/schema"
import { pick, rng } from "../painter/rng"

export const PLACEHOLDER_QUESTION = "a question Monsieur Monet did not care for"

// What Monet called each series, and the years he painted it.
export const SERIES: Record<Subject, { name: string; place: string; years: [number, number] }> = {
  "water lilies": { name: "Water Lilies", place: "the Pond", years: [1897, 1926] },
  "Japanese bridge": { name: "The Japanese Footbridge", place: "the Footbridge", years: [1899, 1924] },
  haystacks: { name: "Haystacks", place: "the Haystacks", years: [1890, 1891] },
  poplars: { name: "Poplars on the Epte", place: "the Poplars", years: [1891, 1891] },
  "cathedral facade": { name: "Rouen Cathedral", place: "the Cathedral", years: [1892, 1894] },
  "river with boats": { name: "Boats at Argenteuil", place: "the River", years: [1872, 1875] },
  "sea cliffs": { name: "The Cliffs at Étretat", place: "the Cliffs", years: [1883, 1886] },
  "poppy field": { name: "Poppy Field", place: "the Poppies", years: [1873, 1890] },
  "garden path": { name: "The Garden Path at Giverny", place: "the Garden", years: [1900, 1902] },
  "train station": { name: "Saint-Lazare Station", place: "the Station", years: [1877, 1877] },
  "foggy bridge over a river": { name: "Waterloo Bridge", place: "the Bridge", years: [1899, 1904] },
  "snowy village": { name: "The Village in Snow", place: "the Village", years: [1875, 1880] },
}

// "Effect" titles are how Monet named light: Haystacks, Snow Effect; Morning Effect.
export const EFFECT: Record<string, string> = {
  dawn: "Sunrise",
  morning: "Morning Effect",
  midday: "Full Sunlight",
  afternoon: "Afternoon",
  "golden hour": "Sunset",
  dusk: "Dusk",
  night: "Night Effect",
  fog: "Fog Effect",
  haze: "Effect of Haze",
  rain: "Rain",
  snow: "Snow Effect",
  wind: "Effect of Wind",
}

const PREPOSITIONS = ["Beneath", "Beside", "Before", "near"]

const title = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase())

/** Built from enum values only. Variations are seeded, so a painting keeps its name. */
export function makeTitle(spec: SceneSpec, seed: number): string {
  const r = rng(seed ^ 0x51a1)
  const series = SERIES[spec.subject]
  const effect = spec.weather !== "clear" && r() < 0.6 ? EFFECT[spec.weather] : EFFECT[spec.time_of_day]
  if (spec.motif === NO_MOTIF) return `${series.name}, ${effect}`
  const motif = title(spec.motif)
  const form = pick(r, [0, 1, 2, 3])
  if (form === 0) return `${series.name} with ${/^[aeiou]/i.test(motif) ? "an" : "a"} ${motif}`
  if (form === 1) return `The ${motif} ${pick(r, PREPOSITIONS)} ${series.place}`
  if (form === 2) return `The ${motif}, ${effect}`
  return `${series.name}: Study of ${/^[aeiou]/i.test(motif) ? "an" : "a"} ${motif}`
}

export function makeYear(spec: SceneSpec, seed: number): number {
  const [a, b] = SERIES[spec.subject].years
  return a + (Math.abs(seed) % (b - a + 1))
}

