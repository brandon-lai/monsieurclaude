"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { reveal, type RevealHandle, type Stage } from "@/lib/painter/reveal"
import { ASPECT } from "@/lib/painter/scenes"
import type { SceneSpec } from "@/lib/scene/schema"
import { cn } from "@/lib/utils"
import { describe } from "@/lib/painter/describe"

const STAGE_LABEL: Record<Stage, string> = {
  priming: "Priming the canvas",
  wash: "Underpainting",
  blocks: "Blocking in colour",
  broken: "Broken colour",
  details: "The last touches",
  varnish: "Varnish",
  done: "Finished",
}

/**
 * A canvas on an easel that paints itself. The easel is plain geometry in the wood's colours;
 * the canvas edge shows its linen.
 */
export function Easel({
  spec,
  seed,
  animate,
  onStage,
  onDone,
  skipSignal,
  maxHeight = "72dvh",
  className,
}: {
  spec: SceneSpec
  seed: number
  animate: boolean
  onStage?: (s: Stage) => void
  onDone?: () => void
  skipSignal: number
  /** the tallest the canvas may be, as a CSS length; its width follows from the aspect */
  maxHeight?: string
  className?: string
}) {
  const paintRef = useRef<HTMLCanvasElement>(null)
  const litRef = useRef<HTMLCanvasElement>(null)
  const handle = useRef<RevealHandle | null>(null)
  const [sweep, setSweep] = useState(-20)
  const [stage, setStage] = useState<Stage>("priming")
  const aspect = ASPECT[spec.subject]
  const callbacks = useRef({ onStage, onDone })
  useLayoutEffect(() => {
    callbacks.current = { onStage, onDone }
  })

  useEffect(() => {
    const paint = paintRef.current
    const lit = litRef.current
    if (!paint || !lit) return
    const box = paint.parentElement!.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const longSide = Math.round(Math.min(1600, Math.max(900, Math.max(box.width, box.height) * dpr)))
    const h = reveal({
      spec,
      seed,
      paint,
      lit,
      longSide,
      animate,
      onStage: (s) => {
        setStage(s)
        callbacks.current.onStage?.(s)
      },
      onSweep: setSweep,
    })
    handle.current = h
    void h.done.then(() => callbacks.current.onDone?.())
    return () => h.cancel()
  }, [spec, seed, animate])

  useEffect(() => {
    if (skipSignal) handle.current?.skip()
  }, [skipSignal])

  const finished = stage === "done"
  return (
    <div className={cn("relative isolate mx-auto flex flex-col items-center", className)} style={{ width: `min(100%, calc(${maxHeight} * ${aspect}))` }}>
      {/* The mast and the two front legs stand behind the canvas. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-[6%] -bottom-6 -z-10 flex justify-center">
        <div className="absolute top-0 bottom-0 w-[3.5%] min-w-2.5 bg-easel shadow-[inset_-3px_0_0_var(--easel-shade)]" />
        <div className="absolute top-[4%] bottom-0 left-1/2 w-[3%] min-w-2 origin-top -translate-x-1/2 rotate-[9deg] bg-easel shadow-[inset_-3px_0_0_var(--easel-shade)]" />
        <div className="absolute top-[4%] bottom-0 left-1/2 w-[3%] min-w-2 origin-top -translate-x-1/2 -rotate-[9deg] bg-easel shadow-[inset_3px_0_0_var(--easel-shade)]" />
        <div className="absolute top-[3%] h-[2.5%] min-h-2 w-[10%] bg-easel-shade" />
      </div>
      <div
        className="relative w-full overflow-hidden bg-linen shadow-canvas"
        style={{ aspectRatio: `${aspect}` }}
        role="img"
        aria-label={finished ? describe(spec) : "A canvas being painted"}
      >
        <canvas ref={paintRef} className="absolute inset-0 size-full" />
        <canvas ref={litRef} className="varnish absolute inset-0 size-full" style={{ ["--sweep" as string]: `${sweep}%` }} />
      </div>
      {/* The ledge the canvas rests on. */}
      <div aria-hidden="true" className="relative h-3 w-[108%] bg-easel shadow-ledge" />
      <p className="sr-only" aria-live="polite">
        {STAGE_LABEL[stage]}
      </p>
    </div>
  )
}

export { STAGE_LABEL }
