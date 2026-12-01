import type { SceneSpec } from "../scene/schema"

const SUBJECT: Record<SceneSpec["subject"], string> = {
  "water lilies": "water lilies",
  "Japanese bridge": "a Japanese footbridge over a lily pond",
  haystacks: "haystacks in a field",
  poplars: "poplars along a river",
  "cathedral facade": "a cathedral facade",
  "river with boats": "a river with sailing boats",
  "sea cliffs": "sea cliffs with an arch",
  "poppy field": "a poppy field",
  "garden path": "a garden path between flower beds",
  "train station": "a train station full of steam",
  "foggy bridge over a river": "a bridge over a river",
  "snowy village": "a village with a church",
}

const TIME: Record<SceneSpec["time_of_day"], string> = {
  dawn: "at dawn",
  morning: "in the morning",
  midday: "at midday",
  afternoon: "in the afternoon",
  "golden hour": "at sunset",
  dusk: "at dusk",
  night: "at night",
}

const WEATHER: Record<SceneSpec["weather"], string> = { clear: "", haze: " in haze", fog: " in fog", rain: " in the rain", snow: " in falling snow", wind: " on a windy day" }

/** Alt text: what the painting shows, in plain words. */
export function describe(spec: SceneSpec): string {
  const motif = spec.motif === "none" ? "" : `, with ${/^[aeiou]/.test(spec.motif) ? "an" : "a"} ${spec.motif}`
  const people = spec.figures === "none" ? "" : spec.figures === "one distant figure" ? " and one distant figure" : " and a few distant figures"
  return `An Impressionist oil painting of ${SUBJECT[spec.subject]}${motif}${people}, ${TIME[spec.time_of_day]}${WEATHER[spec.weather]} in ${spec.season}.`
}
