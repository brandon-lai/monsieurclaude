// Small server-side crypto helpers on Web Crypto, so they run the same in Node and Workers.

const enc = new TextEncoder()

export function secret(): string {
  const s = process.env.APP_SECRET
  if (s && s.length >= 16) return s
  if (process.env.VERCEL_ENV === "production") console.warn("APP_SECRET is not set; share links and limits use a development secret.")
  return "monsieurclaude-development-secret"
}

async function key(s: string) {
  return crypto.subtle.importKey("raw", enc.encode(s), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
}

export function b64url(bytes: Uint8Array): string {
  let s = ""
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

export function fromB64url(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4))
  return Uint8Array.from(b, (c) => c.charCodeAt(0))
}

export async function hmac(message: string, s = secret()): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await key(s), enc.encode(message))
  return b64url(new Uint8Array(sig))
}

export async function sha256(message: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(message)))
}

/** Constant-time comparison of two strings of equal length. */
export function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

// No "t": signed share tokens start with "t" (lib/store). No look-alikes either.
const ALPHABET = "23456789abcdefghijkmnpqrsuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ"

/** A short id without look-alike characters, e.g. "k7Qm2xa". */
export function shortId(n = 7): string {
  const bytes = crypto.getRandomValues(new Uint8Array(n))
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")
}

/** IP addresses are never stored: only a keyed hash that changes every day. */
export async function ipKey(ip: string): Promise<string> {
  const day = new Date().toISOString().slice(0, 10)
  return "ip:" + (await hmac(`${day}|${ip}`)).slice(0, 22)
}
