import { NextResponse, type NextRequest } from "next/server"
import { paint } from "@/lib/pipeline"
import { DEVICE_COOKIE, limitKeys } from "@/lib/server/request"

export const maxDuration = 20

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { question?: unknown; proof?: { challenge?: unknown; nonce?: unknown } } | null
  const { ip, device, deviceCookie } = await limitKeys(req)
  const proof =
    body?.proof && typeof body.proof.challenge === "string" && typeof body.proof.nonce === "string"
      ? { challenge: body.proof.challenge, nonce: body.proof.nonce }
      : null
  const result = await paint({
    question: body?.question,
    ip,
    device,
    proof,
    env: {
      anthropicKey: process.env.ANTHROPIC_API_KEY || undefined,
      anthropicModel: process.env.ANTHROPIC_MODEL || undefined,
      openaiKey: process.env.OPENAI_API_KEY || undefined,
    },
  })
  const status = result.kind === "invalid" ? 400 : result.kind === "limited" ? 429 : result.kind === "proof" ? 428 : 200
  const res = NextResponse.json(result, { status, headers: { "cache-control": "no-store" } })
  if (deviceCookie.fresh) res.cookies.set(DEVICE_COOKIE, deviceCookie.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" })
  return res
}
