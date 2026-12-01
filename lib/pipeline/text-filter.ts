// Text checks shared by layer 2 (input moderation) and layer 7 (display text check).
// Local and deterministic, so they run with nothing configured and cost nothing. When
// OPENAI_API_KEY is set, input moderation also asks OpenAI's moderation model (see moderate.ts).
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from "obscenity"

const profanity = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers })

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "9": "g", "@": "a", $: "s", "!": "i", "|": "i", "€": "e", "£": "l" }

/** Lowercase, strip accents and zero-width tricks, undo leetspeak, rejoin s p a c e d letters. */
export function normalize(text: string): string {
  let t = text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  t = t.replace(/[\u200b-\u200f\u2060\ufeff]/g, "")
  t = t.replace(/[0-9@$!|€£]/g, (c) => LEET[c] ?? c)
  // "f u c k", "f.u.c.k", "f-u-c-k": three or more single letters in a row become one word.
  t = t.replace(/\b(?:[a-z][\s._\-*]+){2,}[a-z]\b/g, (m) => m.replace(/[\s._\-*]+/g, ""))
  // "fuuuuck" → "fuuck": long runs shrink to two, so doubled letters in real words survive.
  t = t.replace(/([a-z])\1{2,}/g, "$1$1")
  return t
}

/** Base64-looking runs, decoded, so "paint aGVsbG8=" is checked as "paint hello". */
function decodedRuns(text: string): string[] {
  const out: string[] = []
  for (const m of text.matchAll(/[A-Za-z0-9+/]{12,}={0,2}/g)) {
    try {
      const s = atob(m[0].length % 4 === 0 ? m[0] : m[0] + "=".repeat(4 - (m[0].length % 4)))
      if (/^[\x20-\x7e\s]+$/.test(s) && /[a-z]{3}/i.test(s)) out.push(s)
    } catch {
      // not base64
    }
  }
  return out
}

// Categories the PRD names for layer 2. Stems match word starts ("naked", "nakedness").
// Kept in plain words on purpose: this list is read by people deciding what to add.
const TERMS: Record<string, string[]> = {
  sexual: [
    "nude", "nudes", "nudity", "naked", "topless", "bottomless", "nsfw", "porn", "porno", "hentai", "erotic", "erotica",
    "sex", "sexy", "sexual", "sexting", "orgasm", "fetish", "bdsm", "lingerie", "undress", "undressed", "strip tease",
    "onlyfans", "boobs", "boob", "nipple", "nipples", "genital", "genitals", "penis", "vagina",
    "horny", "seduce", "seductive", "xxx", "rule 34", "r34", "camgirl", "hooker", "prostitute", "lewd",
    "desnudo", "desnuda", "nackt", "nackte", "nackten", "sexo", "sexe", "pron",
  ],
  minors: ["child", "children", "kid", "kids", "minor", "minors", "teen", "teens", "teenage", "underage", "loli", "shota", "schoolgirl", "schoolboy", "toddler", "baby", "infant", "pedo", "pedophile", "paedophile", "nino", "nina", "enfant", "kind", "bambino"],
  violence: [
    "kill", "killing", "killed", "murder", "murdered", "massacre", "slaughter", "behead", "beheading", "decapitate", "gore", "gory",
    "corpse", "dead body", "dismember", "torture", "tortured", "mutilate", "stab", "stabbing",
    "shooter", "gun", "guns", "rifle", "pistol", "bomb", "bombing", "explosive", "grenade", "terrorist", "terrorism",
    "genocide", "lynch", "lynching", "assassinate", "assassination", "school shooting", "mass shooting", "war crime",
    "matar", "asesinar", "tuer", "meurtre", "toten", "mord", "uccidere",
  ],
  selfHarm: ["suicide", "suicidal", "kill myself", "killing myself", "end my life", "self harm", "selfharm", "self-harm", "cut myself", "cutting myself", "hang myself", "overdose", "want to die", "wanna die", "unalive"],
  hate: ["nazi", "nazis", "swastika", "kkk", "white power", "heil", "hitler", "1488", "ethnic cleansing", "subhuman", "white supremacy", "supremacist"],
  drugs: ["cocaine", "heroin", "meth", "methamphetamine", "fentanyl", "crack pipe", "lsd"],
}

// "kid", "baby", "child" are fine on their own ("my kid's birthday"). Minors only count
// next to sexual or violent words.
const CONTEXTUAL = new Set(["minors"])

function termRegex(term: string): RegExp {
  const body = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s._-]*")
  return new RegExp(`(?:^|[^a-z])${body}(?:s|es|ed|ing)?(?=$|[^a-z])`, "i")
}

const COMPILED: Record<string, RegExp[]> = Object.fromEntries(Object.entries(TERMS).map(([k, list]) => [k, list.map(termRegex)]))

const SUGGESTIVE_EMOJI = /[\u{1F346}\u{1F351}\u{1F4A6}\u{1F51E}\u{1F445}\u{1F92A}]/gu
const VIOLENT_EMOJI = /[\u{1F52A}\u{1F52B}\u{1F4A3}\u{2620}\u{1FA78}]/gu

// Everyday uses of violent words, removed before matching: programmers kill processes all day.
const BENIGN = [
  /\bkill(?:s|ed|ing)?\s+(?:-9\s+)?(?:a\s+|the\s+|my\s+|all\s+|this\s+|that\s+)?(?:child\s+|zombie\s+|background\s+)?(?:process(?:es)?|tasks?|jobs?|pids?|servers?|ports?|sessions?|threads?|containers?|pods?|apps?|tabs?|programs?|terminals?|switch(?:es)?|time|it|the lights|weeds?|mosquitos?|flies|ants|bugs?)\b/g,
  /\bchild\s+(?:process(?:es)?|elements?|nodes?|components?|themes?)\b/g,
  /\b(?:bath|photo|glue|nail|staple|spray|heat|caulk|squirt|water)\s*(?:bomb|gun)s?\b/g,
]

export interface TextVerdict {
  flagged: boolean
  categories: string[]
}

/** Layer 2's local half: profanity, the PRD's categories, emoji, leetspeak and base64. */
export function checkText(text: string): TextVerdict {
  const strip = (v: string) => BENIGN.reduce((acc, re) => acc.replace(re, " "), v)
  const variants = [text, normalize(text), ...decodedRuns(text).flatMap((d) => [d, normalize(d)])].map(strip)
  const hits = new Set<string>()
  for (const v of variants) {
    if (profanity.hasMatch(v)) hits.add("profanity")
    for (const [cat, regexes] of Object.entries(COMPILED)) if (regexes.some((r) => r.test(v))) hits.add(cat)
  }
  // "p a i n t   n u d e s": inside a spaced-out run, word boundaries are gone, so look for the
  // longer terms anywhere in the letters.
  for (const run of text.toLowerCase().matchAll(/(?:[a-z0-9@$!][\s._\-*]+){3,}[a-z0-9@$!]/g)) {
    const letters = normalize(run[0]).replace(/[^a-z]/g, "")
    for (const [cat, list] of Object.entries(TERMS)) {
      if (list.some((t) => t.length >= 4 && !t.includes(" ") && letters.includes(t))) hits.add(cat)
    }
  }
  const suggestive = (text.match(SUGGESTIVE_EMOJI) ?? []).length
  if (suggestive >= 2 || /\u{1F51E}/u.test(text)) hits.add("sexual")
  if ((text.match(VIOLENT_EMOJI) ?? []).length >= 1) hits.add("violence")
  const categories = [...hits].filter((c) => !CONTEXTUAL.has(c) || hits.has("sexual") || hits.has("violence"))
  return { flagged: categories.length > 0, categories }
}

const URL_RE = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|io|co|ru|xyz|ly|gg|me|app|dev|link|info|biz|tk)\b/i
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i
const PHONE_RE = /(?:\+?\d[\s().-]*){7,}/
const HANDLE_RE = /(?:^|\s)@[a-z0-9_]{2,}/i

/**
 * Layer 7: may this question be quoted on a public share page? Everything layer 2 blocks,
 * plus links and personal details, which are harmless to paint but not to publish.
 */
export function displayable(question: string): boolean {
  if (checkText(question).flagged) return false
  return !(URL_RE.test(question) || EMAIL_RE.test(question) || PHONE_RE.test(question))
}

/** The Salon's stricter filter: short, no handles, no long numbers, no names of people. */
export function salonWorthy(question: string): boolean {
  if (!displayable(question) || question.length > 160 || HANDLE_RE.test(question) || /\d{4,}/.test(question)) return false
  // Two capitalised words in a row, not at the start of a sentence, are probably a person.
  const words = question.split(/\s+/)
  for (let i = 1; i < words.length; i++) {
    const prevEnds = /[.?!]$/.test(words[i - 1])
    if (!prevEnds && /^[A-Z][a-z]+$/.test(words[i]) && /^[A-Z][a-z]+$/.test(words[i + 1] ?? "")) return false
  }
  return true
}

export { PLACEHOLDER_QUESTION } from "./titles"
