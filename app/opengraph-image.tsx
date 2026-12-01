import { composeShareCard } from "@/lib/server/compose"
import { makeTitle, makeYear } from "@/lib/pipeline/titles"
import type { SceneSpec } from "@/lib/scene/schema"

export const alt = "A question, “how do I center a div”, beside the oil painting Claude Monet made of it: a garden path at golden hour with a picture of a window box."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const spec: SceneSpec = { subject: "garden path", motif: "window box", time_of_day: "golden hour", weather: "clear", season: "summer", palette: "greens and pinks", mood: "restless", figures: "none" }
const seed = 4242

export default function Image() {
  const png = composeShareCard({
    id: "home",
    spec,
    seed,
    title: makeTitle(spec, seed),
    year: makeYear(spec, seed),
    question: "how do I center a div",
    questionShown: true,
    salon: false,
    fallback: false,
    verdicts: { input: { flagged: false, categories: [], source: "local" }, interpreter: "local", schema: "valid", output: "valid", display: "shown" },
    createdAt: new Date(0).toISOString(),
  })
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400, s-maxage=2592000" } })
}
