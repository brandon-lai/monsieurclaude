import { getStore } from "@/lib/store"
import { IMAGE_CACHE, composeDownload } from "@/lib/server/compose"

export async function GET(_req: Request, ctx: RouteContext<"/p/[id]/download">) {
  const { id } = await ctx.params
  const record = await getStore().get(id)
  if (!record) return new Response("Not found", { status: 404 })
  const name = record.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
  return new Response(new Uint8Array(composeDownload(record)), {
    headers: { "content-type": "image/png", "cache-control": IMAGE_CACHE, "content-disposition": `attachment; filename="monet-${name}.png"` },
  })
}
