// Solves the server's proof-of-work challenge: a nonce whose SHA-256 begins with enough zero bits.
const enc = new TextEncoder()

function zeroBits(buf: ArrayBuffer): number {
  const bytes = new Uint8Array(buf)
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

export async function solveProof(challenge: string, difficulty: number, signal?: AbortSignal): Promise<string> {
  const batch = 512
  for (let base = 0; base < 50_000_000; base += batch) {
    if (signal?.aborted) throw new DOMException("aborted", "AbortError")
    const hashes = await Promise.all(Array.from({ length: batch }, (_, i) => crypto.subtle.digest("SHA-256", enc.encode(`${challenge}:${base + i}`))))
    const hit = hashes.findIndex((h) => zeroBits(h) >= difficulty)
    if (hit >= 0) return String(base + hit)
  }
  throw new Error("no proof found")
}
