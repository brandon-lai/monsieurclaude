import { NextResponse, type NextRequest } from "next/server"
import { getStore } from "@/lib/store"
import { limitKeys } from "@/lib/server/request"

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { id?: unknown } | null
  const id = typeof body?.id === "string" ? body.id : ""
  const store = getStore()
  const painting = id ? await store.get(id) : null
  if (!painting) return NextResponse.json({ error: "No painting by that name." }, { status: 404 })
  // Reports share the painting limit, so nobody can report the whole Salon off the wall in a minute.
  const { ip, device } = await limitKeys(req)
  const rate = await store.rate([`report:${ip}`, `report:${device}`], { limit: 20, proofAfter: 20, hasProof: true, windowSec: 3600 })
  if (rate.status !== "ok") return NextResponse.json({ error: "Too many reports. Try again later." }, { status: 429 })
  const reports = await store.report(id)
  return NextResponse.json({ ok: true, reports }, { headers: { "cache-control": "no-store" } })
}
