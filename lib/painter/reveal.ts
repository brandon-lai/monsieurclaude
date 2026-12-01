// The reveal in the browser: lay the planned strokes down over a few seconds, pass by pass,
// then compute the raking light and sweep it across. The finished pixels are exactly what the
// server renders for the share image.
import { drawStrokes, lightPaint, prepare, sizeFor, type Ctx2D } from "./render"
import { PASSES, planPainting, type Plan } from "./strokes"
import type { SceneSpec } from "../scene/schema"

export type Stage = "priming" | (typeof PASSES)[number] | "varnish" | "done"

/** Seconds per pass: underpainting, blocks of colour, broken colour, details. */
export const PASS_SECONDS = [1.3, 2.1, 2.8, 1.4]
export const VARNISH_MS = 900

export interface RevealHandle {
  done: Promise<void>
  /** Jump to the finished painting. */
  skip(): void
  cancel(): void
}

export interface RevealOptions {
  spec: SceneSpec
  seed: number
  /** the visible canvas the strokes are drawn on */
  paint: HTMLCanvasElement
  /** the canvas that receives the lit result and is swept in over the paint */
  lit: HTMLCanvasElement
  longSide: number
  animate: boolean
  onStage?: (stage: Stage) => void
  /** set the CSS sweep position 0..100 on the lit canvas */
  onSweep?: (percent: number) => void
}

export function sizeCanvases(spec: SceneSpec, seed: number, longSide: number) {
  const plan = planPainting(spec, seed)
  return { plan, ...sizeFor(plan, longSide) }
}

export function reveal(o: RevealOptions): RevealHandle {
  const plan: Plan = planPainting(o.spec, o.seed)
  const { width, height } = sizeFor(plan, o.longSide)
  for (const c of [o.paint, o.lit]) {
    c.width = width
    c.height = height
  }
  const heightMap = document.createElement("canvas")
  heightMap.width = width
  heightMap.height = height
  const color = o.paint.getContext("2d") as unknown as Ctx2D
  const relief = heightMap.getContext("2d", { willReadFrequently: true }) as unknown as Ctx2D
  prepare(color, relief, plan)

  let raf = 0
  let cancelled = false
  let skipping = false
  let drawn = 0
  const total = plan.strokes.length
  let resolveDone!: () => void
  const done = new Promise<void>((r) => (resolveDone = r))

  const finishLight = async () => {
    o.onStage?.("varnish")
    const litCtx = o.lit.getContext("2d") as unknown as Ctx2D & { drawImage(c: HTMLCanvasElement, x: number, y: number): void }
    litCtx.drawImage(o.paint, 0, 0)
    lightPaint(litCtx, relief)
    if (o.animate && !skipping) {
      await new Promise<void>((res) => {
        const t0 = performance.now()
        const step = (t: number) => {
          if (cancelled) return res()
          const k = Math.min(1, (t - t0) / VARNISH_MS)
          o.onSweep?.(-20 + 140 * (1 - (1 - k) ** 3))
          if (k < 1) raf = requestAnimationFrame(step)
          else res()
        }
        raf = requestAnimationFrame(step)
      })
    }
    o.onSweep?.(120)
    o.onStage?.("done")
    resolveDone()
  }

  if (!o.animate) {
    drawStrokes(color, relief, plan.strokes, 0, total)
    void finishLight()
    return { done, skip() {}, cancel() {} }
  }

  // Time budget per pass, so a painting with many strokes still finishes on schedule.
  const starts = plan.passStarts
  const passEnd = PASS_SECONDS.reduce<number[]>((acc, s) => [...acc, (acc.at(-1) ?? 0) + s * 1000], [])
  let t0 = 0
  let lastPass = -1
  const frame = (t: number) => {
    if (cancelled) return
    if (!t0) t0 = t
    const elapsed = t - t0
    let target = total
    if (!skipping) {
      let p = passEnd.findIndex((e) => elapsed < e)
      if (p === -1) p = PASSES.length
      if (p < PASSES.length) {
        const passStart = p === 0 ? 0 : passEnd[p - 1]
        const k = (elapsed - passStart) / (passEnd[p] - passStart)
        target = Math.floor(starts[p] + (starts[p + 1] - starts[p]) * Math.min(1, k))
        if (p !== lastPass) {
          lastPass = p
          o.onStage?.(PASSES[p])
        }
      }
    }
    // Draw at most a frame's worth of work at a time to keep the page responsive.
    const budget = performance.now() + 10
    while (drawn < target && performance.now() < budget) {
      const next = Math.min(target, drawn + 120)
      drawStrokes(color, relief, plan.strokes, drawn, next)
      drawn = next
    }
    if (drawn < total) raf = requestAnimationFrame(frame)
    else void finishLight()
  }
  o.onStage?.("priming")
  raf = requestAnimationFrame(frame)

  return {
    done,
    skip() {
      skipping = true
    },
    cancel() {
      cancelled = true
      cancelAnimationFrame(raf)
      resolveDone()
    },
  }
}
