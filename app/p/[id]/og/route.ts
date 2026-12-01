import { getStore } from "@/lib/store"
import { IMAGE_CACHE, composeShareCard } from "@/lib/server/compose"

export async function GET(_req: Request, ctx: RouteContext<"/p/[id]/og">) {
  const { id } = await ctx.params
  const record = await getStore().get(id)
  if (!record) return new Response("Not found", { status: 404 })
  return new Response(new Uint8Array(composeShareCard(record)), { headers: { "content-type": "image/png", "cache-control": IMAGE_CACHE } })
}
