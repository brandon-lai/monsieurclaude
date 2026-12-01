// The whole pipeline, from a visitor's question to a stored painting. Three checkpoints can
// divert a request to a pre-painted fallback (flagged input, an invalid spec, a failed output
// check), so every request ends in a painting.
//
//   raw text  ─ 1 input gate ─ rate limit / proof of work ─ spend cap
//             ─ 2 input moderation ──────────────(flagged)──────────────┐
//   ───────── trust boundary: nothing below this line sees the raw text, only enums ───
//             ─ 3 interpretation ─ 4 schema validation ─(invalid)─ random safe scene
//             ─ 5 template assembly ─ 6 output check ─(failed)───────────┤
//             ─ 7 display text check (the placard's quote)                ▼
//             ─ placard, persona line, store                       pre-painted fallback
import type { SceneSpec } from "../scene/schema"
import { hashString, pick, rng } from "../painter/rng"
import { getStore } from "../store"
import type { PaintingRecord, Verdicts } from "../store/types"
import { CHALLENGE_TTL, issueChallenge, verifyProof } from "../server/proof"
import { interpretLocally, interpretWithClaude, randomScene } from "./interpret"
import { moderateRemotely } from "./moderate"
import { personaLine } from "./persona"
import { makePlacard, type Placard } from "./placard"
import { checkOutput, FALLBACKS } from "./template"
import { checkText, salonWorthy } from "./text-filter"

export const MAX_LENGTH = 280

export const LIMITS = {
  /** paintings per hour, per device and per IP (PRD: "e.g. 10 paintings per hour") */
  perHour: Number(process.env.PAINTINGS_PER_HOUR ?? 10),
  /** past this many in the hour, the browser must solve the proof of work */
  proofAfter: Number(process.env.PROOF_AFTER ?? 4),
  dailyUsd: Number(process.env.DAILY_SPEND_CAP_USD ?? 5),
  dailyPaintings: Number(process.env.DAILY_PAINTING_CAP ?? 20000),
}

export type GateResult = { ok: true; text: string } | { ok: false; error: string }

/** Layer 1: plain text only, no markup or control characters, 280 characters at most. */
export function gate(input: unknown): GateResult {
  if (typeof input !== "string") return { ok: false, error: "Ask a question in words." }
  const text = input
    .replace(/<[^>]{0,200}>/g, " ")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim()
  if (!text) return { ok: false, error: "Ask a question in words." }
  if ([...text].length > MAX_LENGTH) return { ok: false, error: `Keep it under ${MAX_LENGTH} characters.` }
  return { ok: true, text }
}

export interface PaintRequest {
  question: unknown
  ip: string
  device: string
  proof?: { challenge: string; nonce: string } | null
  env?: { anthropicKey?: string; anthropicModel?: string; openaiKey?: string }
  /** test hook */
  fetchImpl?: typeof fetch
}

export interface PaintingResult {
  kind: "painting"
  id: string
  spec: SceneSpec
  seed: number
  line: string
  placard: Placard
  fallback: boolean
}

export type PaintResponse =
  | PaintingResult
  | { kind: "invalid"; error: string }
  | { kind: "proof"; challenge: string; difficulty: number }
  | { kind: "limited"; error: string }
  | { kind: "napping"; line: string }

export async function paint(req: PaintRequest): Promise<PaintResponse> {
  const g = gate(req.question)
  if (!g.ok) return { kind: "invalid", error: g.error }
  const question = g.text
  const store = getStore()

  // Bot check and per-IP and per-device limits.
  let hasProof = false
  if (req.proof?.challenge && req.proof.nonce) {
    hasProof = (await verifyProof(req.proof.challenge, req.proof.nonce)) && (await store.spendChallenge(req.proof.challenge, CHALLENGE_TTL))
  }
  const rate = await store.rate([req.ip, req.device], { limit: LIMITS.perHour, proofAfter: LIMITS.proofAfter, hasProof, windowSec: 3600 })
  if (rate.status === "limited") return { kind: "limited", error: "Monsieur Monet has painted enough for you this hour. The Salon is open." }
  if (rate.status === "proof") return { kind: "proof", ...(await issueChallenge()) }

  // Global daily spend cap.
  const today = await store.today()
  if (today.usd >= LIMITS.dailyUsd || today.paintings >= LIMITS.dailyPaintings) return { kind: "napping", line: "Monsieur Monet is napping. Visit the Salon." }

  const seed = (hashString(question) ^ crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0
  const r = rng(seed)
  let cost = 0

  // Layer 2: moderation on the raw text.
  const local = checkText(question)
  const remote = req.env?.openaiKey ? await moderateRemotely(question, req.env.openaiKey, req.fetchImpl) : null
  const flagged = local.flagged || !!remote?.flagged
  const verdicts: Verdicts = {
    input: { flagged, categories: [...new Set([...local.categories, ...(remote?.categories ?? [])])], source: remote?.checked ? "local+openai" : "local" },
    interpreter: "local",
    schema: "valid",
    output: "valid",
    display: "hidden",
  }

  let spec: SceneSpec
  let paintSeed = seed
  let fallback = false
  if (flagged) {
    // Flagged questions skip interpretation and get a pre-painted canvas.
    const f = pick(r, FALLBACKS)
    spec = f.spec
    paintSeed = f.seed
    fallback = true
    verdicts.interpreter = "fallback"
  } else {
    // Layers 3 and 4. Below this line only enums travel.
    let candidate: SceneSpec | null = null
    if (req.env?.anthropicKey) {
      const c = await interpretWithClaude(question, req.env.anthropicKey, req.env.anthropicModel ?? "claude-haiku-4-5", req.fetchImpl)
      cost += c.cost
      if (c.spec) {
        candidate = c.spec
        verdicts.interpreter = "claude"
      } else if (c.invalid) {
        // The model was talked into something off-list: a random safe scene, not a repair.
        candidate = randomScene(r)
        verdicts.schema = "replaced"
      }
    }
    spec = candidate ?? interpretLocally(question, seed)
    // Layers 5 and 6.
    const out = checkOutput(spec, paintSeed)
    if (!out.ok) {
      const f = pick(r, FALLBACKS)
      spec = f.spec
      paintSeed = f.seed
      fallback = true
      verdicts.output = "replaced"
    }
  }

  // Layer 7, then the placard. A flagged question is never quoted.
  const placard = makePlacard(spec, paintSeed, flagged ? null : question)
  verdicts.display = placard.questionShown ? "shown" : "hidden"
  const line = personaLine(spec.mood, r)

  const record: Omit<PaintingRecord, "id"> = {
    spec,
    seed: paintSeed,
    title: placard.title,
    year: placard.year,
    question: placard.question,
    questionShown: placard.questionShown,
    salon: !fallback && placard.questionShown && salonWorthy(question),
    fallback,
    verdicts,
    createdAt: new Date().toISOString(),
  }
  const id = await store.save(record)
  await Promise.allSettled([store.log({ question, spec, verdicts, costUsd: cost }), store.spend(cost, 1)])
  return { kind: "painting", id, spec, seed: paintSeed, line, placard, fallback }
}
