// The bot check: past a few paintings an hour, the browser must solve a small proof of work
// (find a nonce whose SHA-256 starts with enough zero bits). No third party, no account, about
// a second of work for a person and a real cost for a script asking thousands of times.
import { hmac, same, sha256, shortId } from "./crypto"

export const DIFFICULTY = 16
const TTL_SEC = 300

export async function issueChallenge(): Promise<{ challenge: string; difficulty: number }> {
  const body = `${Date.now() + TTL_SEC * 1000}.${shortId(10)}.${DIFFICULTY}`
  return { challenge: `${body}.${(await hmac(body)).slice(0, 16)}`, difficulty: DIFFICULTY }
}

export function leadingZeroBits(bytes: Uint8Array): number {
  let n = 0
  for (const b of bytes) {
    if (b === 0) {
      n += 8
      continue
    }
    return n + Math.clz32(b) - 24
  }
  return n
}

/** Checks signature, expiry and work. Spending it (one use only) is the caller's job. */
export async function verifyProof(challenge: string, nonce: string): Promise<boolean> {
  const parts = challenge.split(".")
  if (parts.length !== 4 || !/^\d{1,10}$/.test(nonce)) return false
  const [expires, , difficulty, sig] = parts
  const body = parts.slice(0, 3).join(".")
  if (!same(sig, (await hmac(body)).slice(0, 16))) return false
  if (Number(expires) < Date.now()) return false
  return leadingZeroBits(await sha256(`${challenge}:${nonce}`)) >= Number(difficulty)
}

export const CHALLENGE_TTL = TTL_SEC
