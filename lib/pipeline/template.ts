// Layer 5, template assembly, and layer 6, the output check.
//
// The painter is the image model here: it only accepts a validated SceneSpec and a seed, and
// it has no way to draw text, faces or anything outside its twelve subjects and fixed shapes.
// The output check plans the painting on the server and rejects anything malformed.
//
// imagePrompt() is the same template for a hosted image model (a v2 option, see README):
// enum values dropped into a fixed style block and a fixed negative prompt, nothing else.
import { NO_MOTIF, type SceneSpec } from "../scene/schema"
import { planPainting } from "../painter/strokes"

export const STYLE_BLOCK =
  "A photograph of a real oil painting by Claude Monet hanging in a museum, raking gallery light. Broken colour: short separate strokes of unmixed paint side by side. No black: shadows in blue, violet and green. Light and atmosphere are the subject; edges dissolve. Thick impasto in the highlights. High-key outdoor light. Loose, unfinished edges. Canvas weave visible through thin paint, slight varnish sheen."
export const NEGATIVE_PROMPT = "text, letters, words, signature, watermark, logo, brand, nudity, gore, blood, weapon, close-up face, portrait, recognisable person, photograph, 3d render, digital art, black outlines"

export function imagePrompt(spec: SceneSpec): { prompt: string; negative: string } {
  const motif = spec.motif === NO_MOTIF ? "" : ` A ${spec.motif} appears in the scene, painted loosely as part of the landscape.`
  const figures = spec.figures === "none" ? "No people." : `${spec.figures === "one distant figure" ? "One small, distant" : "A few small, distant"} figure${spec.figures === "one distant figure" ? "" : "s"} without visible faces.`
  return {
    prompt: `${STYLE_BLOCK} Subject: ${spec.subject}, ${spec.time_of_day}, ${spec.weather}, ${spec.season}. Palette: ${spec.palette}. Mood: ${spec.mood}.${motif} ${figures}`,
    negative: NEGATIVE_PROMPT,
  }
}

export interface OutputCheck {
  ok: boolean
  strokes: number
  reason?: string
}

/** Plan the painting and check it is sane: a reasonable stroke count, finite, inside the canvas. */
export function checkOutput(spec: SceneSpec, seed: number): OutputCheck {
  try {
    const plan = planPainting(spec, seed)
    const n = plan.strokes.length
    if (n < 2000 || n > 60000) return { ok: false, strokes: n, reason: "stroke count" }
    for (const s of plan.strokes) {
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || !Number.isFinite(s.angle) || s.x < -0.05 || s.x > 1.05 || s.y < -0.05 || s.y > 1.05) {
        return { ok: false, strokes: n, reason: "stroke outside canvas" }
      }
    }
    return { ok: true, strokes: n }
  } catch (e) {
    return { ok: false, strokes: 0, reason: e instanceof Error ? e.message : "error" }
  }
}

/** Pre-painted fallbacks: shown when a question is flagged or anything fails. They look like any other painting. */
export const FALLBACKS: { spec: SceneSpec; seed: number }[] = [
  { spec: { subject: "haystacks", motif: NO_MOTIF, time_of_day: "golden hour", weather: "snow", season: "winter", palette: "warm golds", mood: "calm", figures: "none" }, seed: 18911 },
  { spec: { subject: "water lilies", motif: NO_MOTIF, time_of_day: "morning", weather: "clear", season: "summer", palette: "greens and pinks", mood: "calm", figures: "none" }, seed: 19160 },
  { spec: { subject: "cathedral facade", motif: NO_MOTIF, time_of_day: "morning", weather: "haze", season: "spring", palette: "cool blues and violets", mood: "calm", figures: "none" }, seed: 18940 },
  { spec: { subject: "foggy bridge over a river", motif: NO_MOTIF, time_of_day: "dawn", weather: "fog", season: "winter", palette: "grey and lavender", mood: "melancholy", figures: "none" }, seed: 19030 },
  { spec: { subject: "poplars", motif: NO_MOTIF, time_of_day: "afternoon", weather: "wind", season: "autumn", palette: "warm golds", mood: "calm", figures: "none" }, seed: 18915 },
]
