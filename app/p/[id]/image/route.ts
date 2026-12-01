import type { NextRequest } from "next/server"
import { getStore } from "@/lib/store"
import { IMAGE_CACHE, paintingJpeg } from "@/lib/server/compose"

const SIZES: Record<string, number> = { s: 480, m: 960, l: 1600 }

export async function GET(req: NextRequest, ctx: RouteContext<"/p/[id]/image">) {
  const { id } = await ctx.params
  const record = await getStore().get(id)
  if (!record) return new Response("Not found", { status: 404 })
  const size = SIZES[req.nextUrl.searchParams.get("size") ?? "m"] ?? SIZES.m
  return new Response(new Uint8Array(paintingJpeg(record, size)), { headers: { "content-type": "image/jpeg", "cache-control": IMAGE_CACHE } })
}
