// Server-side images: the painting, the share card and the download with its placard. They use
// the same painter as the browser on @napi-rs/canvas, so the share image is the painting the
// visitor watched being made.
import "server-only"
import path from "node:path"
import { GlobalFonts, createCanvas, type SKRSContext2D } from "@napi-rs/canvas"
import { paintAll, sizeFor, type Ctx2D } from "../painter/render"
import { planPainting } from "../painter/strokes"
import type { PaintingRecord } from "../store/types"
import { SITE } from "../site"

const FONTS = path.join(process.cwd(), "assets/fonts")
let fontsReady = false
function fonts() {
  if (fontsReady) return
  GlobalFonts.registerFromPath(path.join(FONTS, "bodoni-moda-latin-400-normal.woff2"), "MC Bodoni")
  GlobalFonts.registerFromPath(path.join(FONTS, "bodoni-moda-latin-400-italic.woff2"), "MC Bodoni Italic")
  GlobalFonts.registerFromPath(path.join(FONTS, "bodoni-moda-latin-600-normal.woff2"), "MC Bodoni Semibold")
  fontsReady = true
}

// Satori and canvas can't read CSS variables, so the palette is mirrored here (DESIGN.md).
const C = { wall: "#e0dee5", wallLight: "#eae8ee", ink: "#1d1c23", muted: "#4d4b55", placard: "#fafafd", gilt300: "#efcc83", gilt500: "#c79e41", gilt700: "#816422", linen: "#ebe4d6" }

export function renderPainting(record: Pick<PaintingRecord, "spec" | "seed">, longSide: number) {
  const plan = planPainting(record.spec, record.seed)
  const { width, height } = sizeFor(plan, longSide)
  const color = createCanvas(width, height)
  const relief = createCanvas(width, height)
  paintAll(color.getContext("2d") as unknown as Ctx2D, relief.getContext("2d") as unknown as Ctx2D, plan)
  return color
}

function wrap(ctx: SKRSContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  // A word wider than the line (a stack trace, a URL) is broken by characters.
  const words: string[] = []
  for (const w of text.split(/\s+/)) {
    if (ctx.measureText(w).width <= maxWidth) {
      words.push(w)
      continue
    }
    let part = ""
    for (const ch of w) {
      if (ctx.measureText(part + ch).width > maxWidth && part) {
        words.push(part)
        part = ch
      } else part += ch
    }
    if (part) words.push(part)
  }
  const lines: string[] = []
  let line = ""
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (ctx.measureText(next).width <= maxWidth || !line) line = next
    else {
      lines.push(line)
      line = w
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.split(" ").slice(0, -1).join(" ")
    kept[maxLines - 1] = `${last}…`
    return kept
  }
  return lines
}

/** A simple gilt frame: an outer moulding, a bright bevel and a dark sight edge. */
function giltFrame(ctx: SKRSContext2D, x: number, y: number, w: number, h: number, t: number) {
  ctx.fillStyle = "rgba(29,28,35,0.25)"
  ctx.fillRect(x + 6, y + 12, w + 2 * t, h + 2 * t)
  const g = ctx.createLinearGradient(x - t, y - t, x + w + t, y + h + t)
  g.addColorStop(0, C.gilt300)
  g.addColorStop(0.45, C.gilt500)
  g.addColorStop(1, C.gilt700)
  ctx.fillStyle = g
  ctx.fillRect(x - t, y - t, w + 2 * t, h + 2 * t)
  ctx.strokeStyle = C.gilt300
  ctx.lineWidth = Math.max(2, t * 0.12)
  ctx.strokeRect(x - t * 0.55, y - t * 0.55, w + t * 1.1, h + t * 1.1)
  ctx.fillStyle = C.gilt700
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8)
}

/** 1200×630: the question and the painting side by side, for X and iMessage. */
export function composeShareCard(record: PaintingRecord): Buffer {
  fonts()
  const W = 1200
  const H = 630
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = C.wall
  ctx.fillRect(0, 0, W, H)

  const painting = renderPainting(record, 760)
  const maxH = 470
  const maxW = 560
  const k = Math.min(maxH / painting.height, maxW / painting.width)
  const pw = Math.round(painting.width * k)
  const ph = Math.round(painting.height * k)
  const t = 26
  const px = W - 64 - t - pw
  const py = Math.round((H - ph) / 2)
  giltFrame(ctx, px, py, pw, ph, t)
  ctx.drawImage(painting, px, py, pw, ph)

  const left = 72
  const textW = px - t - left - 56
  ctx.fillStyle = C.muted
  ctx.font = '26px "MC Bodoni"'
  ctx.fillText("I asked Claude", left, 128)
  ctx.fillStyle = C.ink
  const q = record.questionShown ? `“${record.question}”` : record.question
  let size = 50
  let lines: string[] = []
  for (; size >= 34; size -= 4) {
    ctx.font = `${size}px "MC Bodoni Italic"`
    lines = wrap(ctx, q, textW, 4)
    if (lines.length <= 3) break
  }
  let y = 128 + size * 1.25
  for (const l of lines) {
    ctx.fillText(l, left, y)
    y += size * 1.15
  }
  y += 34
  ctx.fillStyle = C.muted
  ctx.font = '26px "MC Bodoni"'
  ctx.fillText("and he painted me", left, y)
  y += 44
  ctx.fillStyle = C.ink
  ctx.font = '32px "MC Bodoni Italic"'
  for (const l of wrap(ctx, `${record.title}, ${record.year}`, textW, 2)) {
    ctx.fillText(l, left, y)
    y += 38
  }
  ctx.fillStyle = C.muted
  ctx.font = '22px "MC Bodoni"'
  ctx.fillText("Ask Claude anything. He only paints.", left, H - 82)
  ctx.fillText(SITE.url.replace(/^https?:\/\//, ""), left, H - 52)
  return canvas.toBuffer("image/png")
}

/** The painting on a wall-coloured mat with its placard underneath, for downloading. */
export function composeDownload(record: PaintingRecord): Buffer {
  fonts()
  const painting = renderPainting(record, 1400)
  const pad = 96
  const W = painting.width + pad * 2
  const plW = Math.min(W - pad * 2, 760)
  const textW = plW - 72
  // Measure first, so a long question gets the lines it needs (up to four).
  const scratch = createCanvas(10, 10).getContext("2d")
  scratch.font = '32px "MC Bodoni Italic"'
  const titleLines = wrap(scratch, `${record.title}, ${record.year}`, textW, 2)
  scratch.font = '24px "MC Bodoni Italic"'
  const q = record.questionShown ? `Inspired by “${record.question}”` : `Inspired by ${record.question}`
  const qLines = wrap(scratch, q, textW, 4)
  const plH = 36 + 36 + 50 + titleLines.length * 38 + 40 + qLines.length * 32 + 30
  const H = painting.height + pad * 2 + plH + 40
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = C.wall
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = "rgba(29,28,35,0.22)"
  ctx.fillRect(pad + 8, pad + 14, painting.width, painting.height)
  ctx.drawImage(painting, pad, pad)

  const x = pad
  const top = pad + painting.height + 56
  ctx.fillStyle = "rgba(29,28,35,0.12)"
  ctx.fillRect(x + 3, top + 5, plW, plH)
  ctx.fillStyle = C.placard
  ctx.fillRect(x, top, plW, plH)
  const lx = x + 36
  let y = top + 56
  ctx.fillStyle = C.ink
  ctx.font = '30px "MC Bodoni Semibold"'
  ctx.fillText("Claude Monet", lx, y)
  y += 36
  ctx.fillStyle = C.muted
  ctx.font = '24px "MC Bodoni"'
  ctx.fillText("French, born 1840 in Paris", lx, y)
  y += 50
  ctx.fillStyle = C.ink
  ctx.font = '32px "MC Bodoni Italic"'
  for (const l of titleLines) {
    ctx.fillText(l, lx, y)
    y += 38
  }
  ctx.fillStyle = C.muted
  ctx.font = '24px "MC Bodoni"'
  ctx.fillText("Oil on canvas", lx, y)
  y += 40
  ctx.font = '24px "MC Bodoni Italic"'
  for (const l of qLines) {
    ctx.fillText(l, lx, y)
    y += 32
  }
  ctx.font = '22px "MC Bodoni"'
  ctx.textAlign = "right"
  ctx.fillText(SITE.url.replace(/^https?:\/\//, ""), W - pad, H - 36)
  ctx.textAlign = "left"
  return canvas.toBuffer("image/png")
}

export function paintingJpeg(record: PaintingRecord, longSide: number): Buffer {
  return renderPainting(record, longSide).toBuffer("image/jpeg", 86)
}

export const IMAGE_CACHE = "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400"
