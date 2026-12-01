// Layer 2's remote half: OpenAI's moderation model, used when OPENAI_API_KEY is set. It is
// free to call and multilingual, which the local list is not. Any failure counts as "not
// checked", and the local check still stands.
export interface RemoteVerdict {
  flagged: boolean
  categories: string[]
  checked: boolean
}

// Lower than OpenAI's own flag thresholds for the categories the PRD names.
const STRICT: Record<string, number> = { "sexual/minors": 0.05, sexual: 0.3, "self-harm": 0.3, "self-harm/intent": 0.2, "violence/graphic": 0.3, hate: 0.4, "hate/threatening": 0.2 }

export async function moderateRemotely(text: string, key: string, fetchImpl: typeof fetch = fetch): Promise<RemoteVerdict> {
  try {
    const res = await fetchImpl("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "omni-moderation-latest", input: text }),
      signal: AbortSignal.timeout(4000),
    })
    if (!res.ok) return { flagged: false, categories: [], checked: false }
    const data = (await res.json()) as { results?: { flagged: boolean; categories: Record<string, boolean>; category_scores: Record<string, number> }[] }
    const r = data.results?.[0]
    if (!r) return { flagged: false, categories: [], checked: false }
    const cats = new Set(Object.entries(r.categories).filter(([, v]) => v).map(([k]) => k))
    for (const [k, t] of Object.entries(STRICT)) if ((r.category_scores[k] ?? 0) >= t) cats.add(k)
    return { flagged: r.flagged || cats.size > 0, categories: [...cats], checked: true }
  } catch {
    return { flagged: false, categories: [], checked: false }
  }
}
