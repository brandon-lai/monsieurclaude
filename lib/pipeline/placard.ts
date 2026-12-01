// The museum placard. The title comes from the scene spec, never from the question, and the
// quoted question is shown only when it passes the display check (layer 7).
import type { SceneSpec, Subject } from "../scene/schema"
import { PLACEHOLDER_QUESTION, displayable } from "./text-filter"
import { EFFECT, SERIES, makeTitle, makeYear } from "./titles"

export { makeTitle, makeYear }

export interface Placard {
  title: string
  year: number
  medium: string
  /** The question as quoted on the placard, or the placeholder when it failed the check. */
  question: string
  questionShown: boolean
}

export function makePlacard(spec: SceneSpec, seed: number, question: string | null): Placard {
  let t = makeTitle(spec, seed)
  // Defense in depth: titles are built from fixed words, but they pass the same check.
  if (!displayable(t)) t = `${SERIES[spec.subject].name}, ${EFFECT[spec.time_of_day]}`
  const shown = question !== null && displayable(question)
  return { title: t, year: makeYear(spec, seed), medium: "Oil on canvas", question: shown ? question : PLACEHOLDER_QUESTION, questionShown: shown }
}

export function seriesName(subject: Subject): string {
  return SERIES[subject].name
}
