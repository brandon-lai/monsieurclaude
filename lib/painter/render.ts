// Draws planned strokes and lights the paint. The same code runs on a browser canvas and on
// @napi-rs/canvas on the server; only the canvas factory differs.
import type { Plan, Stroke } from "./strokes"
import { rng } from "./rng"

/** The subset of CanvasRenderingContext2D both the browser and @napi-rs/canvas provide. */
export interface Ctx2D {
  canvas: { width: number; height: number }
  globalAlpha: number
  globalCompositeOperation: string
  lineCap: string
  lineWidth: number
  strokeStyle: unknown
  fillStyle: unknown
  beginPath(): void
  moveTo(x: number, y: number): void
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void
  arc(x: number, y: number, r: number, a0: number, a1: number): void
  stroke(): void
  fill(): void
  fillRect(x: number, y: number, w: number, h: number): void
  getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray }
  putImageData(data: unknown, x: number, y: number): void
  createImageData(w: number, h: number): { data: Uint8ClampedArray }
}

export function sizeFor(plan: Plan, longSide: number): { width: number; height: number } {
  return plan.aspect >= 1
    ? { width: longSide, height: Math.round(longSide / plan.aspect) }
    : { width: Math.round(longSide * plan.aspect), height: longSide }
}

export function prepare(color: Ctx2D, height: Ctx2D, plan: Plan) {
  const { width, height: h } = color.canvas
  color.globalAlpha = 1
  color.globalCompositeOperation = "source-over"
  color.fillStyle = plan.ground
  color.fillRect(0, 0, width, h)
  height.globalAlpha = 1
  height.globalCompositeOperation = "source-over"
  height.fillStyle = "rgb(0,0,0)"
  height.fillRect(0, 0, width, h)
}

const grays: string[] = Array.from({ length: 256 }, (_, v) => `rgb(${v},${v},${v})`)

/** Paint strokes [from, to) onto the colour and height canvases. */
export function drawStrokes(color: Ctx2D, height: Ctx2D, strokes: Stroke[], from: number, to: number) {
  const W = color.canvas.width
  const H = color.canvas.height
  const scale = W / 1200
  color.lineCap = "round"
  height.lineCap = "round"
  for (let k = from; k < to; k++) {
    const s = strokes[k]
    const r = rng(s.seed)
    const lenPx = s.len * W
    const widPx = s.wid * W
    const dx = Math.cos(s.angle)
    const dy = Math.sin(s.angle)
    const px = -dy
    const py = dx
    const n = s.bristles
    const lw = Math.max(0.7, (widPx / n) * 1.6)
    color.lineWidth = lw
    color.globalAlpha = s.alpha
    height.lineWidth = lw
    // Paint on top sets the surface: each stroke has its own thickness, and each bristle
    // leaves a slightly different ridge, which is what the raking light picks up.
    const base = 18 + s.height * 150
    for (let i = 0; i < n; i++) {
      const o = ((i + 0.5) / n - 0.5) * widPx
      const l = lenPx * (0.8 + 0.34 * r())
      const along = (r() - 0.5) * 0.2 * lenPx
      const cx = s.x * W + px * o + dx * along
      const cy = s.y * H + py * o + dy * along
      const x0 = cx - (dx * l) / 2
      const y0 = cy - (dy * l) / 2
      const x1 = cx + (dx * l) / 2
      const y1 = cy + (dy * l) / 2
      const qx = cx + px * s.curve * l * 0.18
      const qy = cy + py * s.curve * l * 0.18
      color.strokeStyle = s.colors[i === 0 || i === n - 1 ? 2 : r() < 0.35 ? 1 : 0]
      color.beginPath()
      color.moveTo(x0, y0)
      color.quadraticCurveTo(qx, qy, x1, y1)
      color.stroke()
      height.strokeStyle = grays[Math.min(255, Math.max(0, Math.round(base + (r() - 0.5) * 26)))]
      height.beginPath()
      height.moveTo(x0, y0)
      height.quadraticCurveTo(qx, qy, x1, y1)
      height.stroke()
    }
    if (s.height > 0.8) {
      // Paint piles up where the brush lifts.
      height.fillStyle = grays[Math.min(255, Math.round(base + 40))]
      height.beginPath()
      height.arc(s.x * W + (dx * lenPx) / 2, s.y * H + (dy * lenPx) / 2, Math.max(1, widPx * 0.35 * scale), 0, Math.PI * 2)
      height.fill()
    }
  }
}

/** The linen under the paint: a plain weave with uneven threads. Returns 0..1. */
export function weave(x: number, y: number, period: number): number {
  const wx = x / period
  const wy = y / period
  const ix = Math.floor(wx)
  const iy = Math.floor(wy)
  const fx = wx - ix
  const fy = wy - iy
  const over = (ix + iy) & 1
  const slub = 0.75 + 0.25 * Math.sin(ix * 12.9898 + iy * 4.1414)
  const t = over ? (0.5 - 0.5 * Math.cos(2 * Math.PI * fy)) * (0.55 + 0.45 * Math.sin(Math.PI * fx)) : (0.5 - 0.5 * Math.cos(2 * Math.PI * fx)) * (0.55 + 0.45 * Math.sin(Math.PI * fy))
  return t * slub
}

/** Lighting constants shared with the WebGL shader in components/studio/paint-gl.ts. */
export const LIGHT = { x: -0.62, y: -0.6, z: 0.55, relief: 0.9, diffuse: 0.9, spec: 0.16, shininess: 30, weave: 26, weaveCutoff: 55 }

/**
 * Raking gallery light across the brushwork: normals from the paint's height, a soft diffuse
 * term and a little varnish sheen, with the weave showing where the paint is thin.
 */
export function lightPaint(color: Ctx2D, height: Ctx2D) {
  const W = color.canvas.width
  const H = color.canvas.height
  const c = color.getImageData(0, 0, W, H)
  const h = height.getImageData(0, 0, W, H).data
  const d = c.data
  const period = Math.max(2.5, (W / 1200) * 5.5)
  const hf = new Float32Array(W * H)
  for (let i = 0, p = 0; i < hf.length; i++, p += 4) {
    const v = h[p]
    const thin = 1 - Math.min(1, v / LIGHT.weaveCutoff)
    hf[i] = v + weave(i % W, (i / W) | 0, period) * LIGHT.weave * thin
  }
  const len = Math.hypot(LIGHT.x, LIGHT.y, LIGHT.z)
  const lx = LIGHT.x / len
  const ly = LIGHT.y / len
  const lz = LIGHT.z / len
  const hl = Math.hypot(lx, ly, lz + 1)
  const hx = lx / hl
  const hy = ly / hl
  const hz = (lz + 1) / hl
  const k = (LIGHT.relief / 255) * Math.sqrt(W / 1200)
  for (let y = 0; y < H; y++) {
    const y0 = y > 0 ? y - 1 : y
    const y1 = y < H - 1 ? y + 1 : y
    for (let x = 0; x < W; x++) {
      const x0 = x > 0 ? x - 1 : x
      const x1 = x < W - 1 ? x + 1 : x
      const gx = (hf[y * W + x1] - hf[y * W + x0]) * k
      const gy = (hf[y1 * W + x] - hf[y0 * W + x]) * k
      const nl = Math.hypot(gx, gy, 1)
      const nx = -gx / nl
      const ny = -gy / nl
      const nz = 1 / nl
      const diff = nx * lx + ny * ly + nz * lz
      const shade = 1 + (diff - lz) * LIGHT.diffuse
      const ndh = Math.max(0, nx * hx + ny * hy + nz * hz)
      const thick = Math.min(1, hf[y * W + x] / 160)
      const spec = Math.pow(ndh, LIGHT.shininess) * LIGHT.spec * (0.35 + 0.65 * thick) * 255
      const p = (y * W + x) * 4
      d[p] = d[p] * shade + spec
      d[p + 1] = d[p + 1] * shade + spec * 0.98
      d[p + 2] = d[p + 2] * shade + spec * 0.93
    }
  }
  color.putImageData(c, 0, 0)
}

/** Draw a whole plan at once (server, thumbnails, the no-animation path). */
export function paintAll(color: Ctx2D, height: Ctx2D, plan: Plan) {
  prepare(color, height, plan)
  drawStrokes(color, height, plan.strokes, 0, plan.strokes.length)
  lightPaint(color, height)
}
