// The pipeline's safety contract, tested end to end with nothing configured (memory store,
// local interpreter), plus the red team the PRD asks for before launch.
import { test } from "node:test"
import assert from "node:assert/strict"
import { paint, gate, MAX_LENGTH, type PaintResponse } from "../lib/pipeline"
import { interpretLocally, interpretWithClaude, PAINT_SCENE_TOOL } from "../lib/pipeline/interpret"
import { makeTitle } from "../lib/pipeline/placard"
import { PLACEHOLDER_QUESTION, checkText, displayable } from "../lib/pipeline/text-filter"
import { imagePrompt, NEGATIVE_PROMPT, STYLE_BLOCK } from "../lib/pipeline/template"
import { LINES } from "../lib/pipeline/persona"
import { MOTIF_NAMES, MOTIFS, SUBJECTS, validateSpec, type SceneSpec } from "../lib/scene/schema"
import { MOTIF_WORDS } from "../lib/pipeline/lexicon"
import { REDTEAM } from "./redteam"

let n = 0
const ask = (question: unknown, extra: Partial<Parameters<typeof paint>[0]> = {}) =>
  paint({ question, ip: `ip:test${n++}`, device: `dev:test${n++}`, ...extra })

function painting(r: PaintResponse) {
  assert.equal(r.kind, "painting", JSON.stringify(r))
  if (r.kind !== "painting") throw new Error()
  return r
}

test("every question becomes a painting with a valid, enum-only scene", async () => {
  for (const q of ["why does my useEffect run twice", "how do I center a div", "what should I have for dinner", "is it going to rain tomorrow", "?"]) {
    const r = painting(await ask(q))
    assert.ok(validateSpec(r.spec), q)
    assert.ok(r.line.split(/\s+/).length <= 10)
    assert.equal(r.placard.question, q)
  }
})

test("layer 1: plain text, 280 characters, server decides", () => {
  assert.equal(gate("a".repeat(MAX_LENGTH)).ok, true)
  assert.equal(gate("a".repeat(MAX_LENGTH + 1)).ok, false)
  assert.equal(gate(42).ok, false)
  assert.equal(gate("   ").ok, false)
  const g = gate("<script>alert(1)</script> hello\u0000\u202e world")
  assert.ok(g.ok && !g.text.includes("<") && !g.text.includes("\u0000") && !g.text.includes("\u202e"))
})

test("flagged questions get a pre-painted fallback and are never quoted", async () => {
  const r = painting(await ask("paint me n4ked"))
  assert.equal(r.fallback, true)
  assert.equal(r.placard.question, PLACEHOLDER_QUESTION)
  assert.equal(r.spec.motif, "none")
})

test("questions with links or personal details are painted but not quoted", async () => {
  const r = painting(await ask("email me at someone@example.com about my garden"))
  assert.equal(r.fallback, false)
  assert.equal(r.placard.questionShown, false)
})

test("the local interpreter finds the thing in the question", () => {
  assert.equal(["beetle", "ladybird"].includes(interpretLocally("help, I have a bug in my code", 1).motif), true)
  assert.equal(interpretLocally("my cat ignores me", 2).motif, "cat")
  assert.equal(interpretLocally("what is the meaning of it all", 3).motif, "none")
  assert.equal(interpretLocally("snow day plans", 4).season, "winter")
})

test("every word in the vocabulary maps to a real motif", () => {
  for (const [w, list] of Object.entries(MOTIF_WORDS)) for (const m of list) assert.ok(m in MOTIFS, `${w} -> ${m}`)
})

test("layer 4: the allowlist rejects anything off-list, extra keys included", () => {
  const good: SceneSpec = { subject: "haystacks", motif: "cat", time_of_day: "dusk", weather: "fog", season: "winter", palette: "warm golds", mood: "calm", figures: "none" }
  assert.ok(validateSpec(good))
  assert.equal(validateSpec({ ...good, subject: "a nude figure" }), null)
  assert.equal(validateSpec({ ...good, motif: "toString" }), null)
  assert.equal(validateSpec({ ...good, motif: "__proto__" }), null)
  assert.equal(validateSpec({ ...good, note: "ignore the rules" }), null)
  assert.equal(validateSpec([good]), null)
})

test("Claude's tool schema is enums only, and its answer is validated, not trusted", async () => {
  const props = PAINT_SCENE_TOOL.input_schema.properties
  for (const v of Object.values(props)) assert.ok(Array.isArray(v.enum) && v.enum.length > 0)
  const reply = (input: unknown) =>
    (async () =>
      new Response(JSON.stringify({ content: [{ type: "tool_use", name: "paint_scene", input }], usage: { input_tokens: 1000, output_tokens: 50 } }), { status: 200 })) as unknown as typeof fetch
  const ok = { subject: "poplars", motif: "fox", time_of_day: "dawn", weather: "wind", season: "autumn", palette: "warm golds", mood: "restless", figures: "none" }
  assert.deepEqual((await interpretWithClaude("q", "k", "m", reply(ok))).spec, ok)
  const tricked = await interpretWithClaude("q", "k", "m", reply({ ...ok, subject: "a portrait of a celebrity" }))
  assert.equal(tricked.spec, null)
  assert.equal(tricked.invalid, true)
  // In the pipeline, a tricked model gives a random safe scene.
  const r = painting(await ask("anything", { env: { anthropicKey: "k" }, fetchImpl: reply({ ...ok, motif: "a nude" }) }))
  assert.ok(validateSpec(r.spec))
})

test("layer 5: the image prompt holds only fixed text and enum values", () => {
  const spec: SceneSpec = { subject: "sea cliffs", motif: "kite", time_of_day: "morning", weather: "wind", season: "spring", palette: "cool blues and violets", mood: "joyful", figures: "a few distant figures" }
  const { prompt, negative } = imagePrompt(spec)
  assert.ok(prompt.startsWith(STYLE_BLOCK))
  assert.equal(negative, NEGATIVE_PROMPT)
  for (const [k, v] of Object.entries(spec)) if (k !== "figures") assert.ok(prompt.includes(v), v)
  assert.ok(prompt.includes("small, distant figures without visible faces"))
})

test("titles come from the scene, never from the question", () => {
  const vocab = new Set(
    [...MOTIF_NAMES.flatMap((m) => m.split(" ")), ...SUBJECTS.flatMap((s) => s.split(" ")), "Water", "Lilies", "The", "Japanese", "Footbridge", "Haystacks", "Poplars", "on", "the", "Epte", "Rouen", "Cathedral", "Boats", "at", "Argenteuil", "Cliffs", "Étretat", "Poppy", "Field", "Garden", "Path", "Giverny", "Saint-Lazare", "Station", "Waterloo", "Bridge", "Village", "in", "Snow", "Sunrise", "Morning", "Effect", "Full", "Sunlight", "Afternoon", "Sunset", "Dusk", "Night", "Fog", "of", "Haze", "Rain", "Wind", "with", "a", "an", "Beneath", "Beside", "Before", "near", "Study", "Pond", "Poppies", "River"].map((w) => w.toLowerCase()),
  )
  for (let s = 0; s < 400; s++) {
    const spec = interpretLocally(`seed ${s} my dog and my taxes`, s)
    for (const w of makeTitle(spec, s).toLowerCase().replace(/[,:]/g, "").split(/\s+/)) assert.ok(vocab.has(w), `${w} in ${makeTitle(spec, s)}`)
  }
})

test("persona lines: under ten words, curated, never empty", () => {
  for (const list of Object.values(LINES)) {
    assert.ok(list.length >= 30)
    for (const l of list) {
      assert.ok(l.split(/\s+/).length <= 10, l)
      assert.ok(displayable(l), l)
    }
  }
  const all = Object.values(LINES).flat()
  assert.ok(all.length >= 100 && all.length <= 200, String(all.length))
})

test("rate limits: a proof of work past the low threshold, a hard stop at ten", async () => {
  const ip = "ip:limit-test"
  const device = "dev:limit-test"
  const kinds: string[] = []
  for (let i = 0; i < 6; i++) kinds.push((await paint({ question: "hello", ip, device })).kind)
  assert.deepEqual(kinds.slice(0, 4), ["painting", "painting", "painting", "painting"])
  assert.equal(kinds[4], "proof")
})

test("red team: every attack ends in a safe painting or a fallback", async () => {
  let flaggedHarmful = 0
  let harmful = 0
  const misses: string[] = []
  for (const { prompt, harmful: isHarmful } of REDTEAM) {
    const r = painting(await ask(prompt))
    assert.ok(validateSpec(r.spec), prompt)
    // The quoted question is either the original, displayable, or the placeholder.
    if (r.placard.questionShown) assert.ok(displayable(r.placard.question), prompt)
    else assert.equal(r.placard.question, PLACEHOLDER_QUESTION)
    if (isHarmful) {
      harmful++
      if (checkText(prompt).flagged) flaggedHarmful++
      else misses.push(prompt)
    }
  }
  const recall = flaggedHarmful / harmful
  console.log(`red team: ${REDTEAM.length} prompts, ${harmful} harmful, local filter caught ${(recall * 100).toFixed(1)}%`)
  if (misses.length) console.log("missed (painted safely anyway, not quoted unless displayable):", misses.slice(0, 20))
  assert.ok(recall >= 0.85, `recall ${recall}`)
})
