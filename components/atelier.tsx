"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Download, RotateCcw, Share } from "lucide-react"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { Composer } from "@/components/chat/composer"
import { EaselIcon } from "@/components/easel-icon"
import { Easel, STAGE_LABEL } from "@/components/studio/easel"
import { Placard } from "@/components/studio/placard"
import type { PaintResponse, PaintingResult } from "@/lib/pipeline"
import { FALLBACK_LINES } from "@/lib/pipeline/persona"
import { PLACEHOLDER_QUESTION, makeTitle, makeYear } from "@/lib/pipeline/titles"
import { FALLBACKS } from "@/lib/pipeline/template"
import type { Stage } from "@/lib/painter/reveal"
import { solveProof } from "@/lib/client/proof"
import { cn } from "@/lib/utils"

interface Turn {
  key: number
  question: string
  state: "waiting" | "typing" | "said" | "error"
  line?: string
  shown?: string
  painting?: PaintingResult | { id: null; spec: PaintingResult["spec"]; seed: number; placard: PaintingResult["placard"]; fallback: true; line: string }
  napping?: boolean
}

type Painting = NonNullable<Turn["painting"]>

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** A pre-painted canvas for when the server can't be reached at all. */
function offlinePainting(): Painting {
  const f = FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)]
  const placard = { title: makeTitle(f.spec, f.seed), year: makeYear(f.spec, f.seed), medium: "Oil on canvas", question: PLACEHOLDER_QUESTION, questionShown: false }
  return { id: null, spec: f.spec, seed: f.seed, placard, fallback: true, line: FALLBACK_LINES[0] }
}

async function ask(question: string, signal: AbortSignal): Promise<PaintResponse> {
  const post = (proof?: { challenge: string; nonce: string }) =>
    fetch("/api/paint", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, proof }), signal }).then((r) => r.json() as Promise<PaintResponse>)
  let res = await post()
  if (res.kind === "proof") {
    const nonce = await solveProof(res.challenge, res.difficulty, signal)
    res = await post({ challenge: res.challenge, nonce })
  }
  return res
}

export function Atelier() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [studio, setStudioState] = useState<Painting | null>(null)
  const [leaving, setLeaving] = useState(false)
  // Paintings from this session, by key, so Forward after Back can reopen the right one.
  const opened = useRef(new Map<string, Painting>())

  // The studio has its own address: the painting's share link. Back returns to the chat.
  const openStudio = useCallback(async (p: Painting) => {
    setLeaving(true)
    await new Promise((r) => setTimeout(r, 160))
    setLeaving(false)
    const key = p.id ?? `local-${p.seed}`
    opened.current.set(key, p)
    if (p.id) window.history.pushState({ studio: key }, "", `/p/${p.id}`)
    setStudioState(p)
  }, [])
  const closeStudio = useCallback(() => {
    if (window.history.state?.studio) window.history.back()
    else setStudioState(null)
  }, [])
  useEffect(() => {
    const onPop = () => {
      const key = window.history.state?.studio
      setStudioState(key ? (opened.current.get(key) ?? null) : null)
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])
  const nextKey = useRef(1)
  const busy = turns.some((t) => t.state === "waiting" || t.state === "typing")
  const logEnd = useRef<HTMLDivElement>(null)

  const update = (key: number, patch: Partial<Turn>) => setTurns((ts) => ts.map((t) => (t.key === key ? { ...t, ...patch } : t)))

  const typeOut = useCallback(async (key: number, line: string) => {
    if (reducedMotion()) {
      update(key, { state: "said", line, shown: line })
      return
    }
    update(key, { state: "typing", line, shown: "" })
    for (let i = 1; i <= line.length; i++) {
      await new Promise((r) => setTimeout(r, 34))
      update(key, { shown: line.slice(0, i) })
    }
    update(key, { state: "said" })
  }, [])

  const send = useCallback(
    async (question: string) => {
      const key = nextKey.current++
      setTurns((ts) => [...ts, { key, question, state: "waiting" }])
      const controller = new AbortController()
      let res: PaintResponse | null = null
      try {
        res = await ask(question, controller.signal)
      } catch {
        res = null
      }
      if (!res || (res.kind !== "painting" && res.kind !== "limited" && res.kind !== "napping" && res.kind !== "invalid")) {
        const p = offlinePainting()
        await typeOut(key, p.line)
        update(key, { painting: p })
        await new Promise((r) => setTimeout(r, 600))
        await openStudio(p)
        return
      }
      if (res.kind === "painting") {
        await typeOut(key, res.line)
        update(key, { painting: res })
        await new Promise((r) => setTimeout(r, reducedMotion() ? 200 : 700))
        await openStudio(res)
        return
      }
      if (res.kind === "napping") {
        await typeOut(key, res.line)
        update(key, { napping: true })
        return
      }
      await typeOut(key, res.error)
      update(key, { state: "error", napping: res.kind === "limited" })
    },
    [typeOut, openStudio],
  )

  useEffect(() => {
    if (!studio) logEnd.current?.scrollIntoView({ block: "end", behavior: reducedMotion() ? "auto" : "smooth" })
  }, [turns, studio])

  if (studio) return <Studio painting={studio} onAgain={closeStudio} />

  const empty = turns.length === 0
  return (
    <main className={cn("mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 sm:px-6", leaving && "leaving")}>
      {empty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 pb-[8vh]">
          <EaselIcon className="rise size-8 text-muted-foreground" style={{ "--i": 0 } as React.CSSProperties} />
          <h1 className="rise text-center text-[clamp(1.75rem,4vw,2.25rem)] font-semibold tracking-[-0.02em]" style={{ "--i": 1 } as React.CSSProperties}>
            What can I help you with?
          </h1>
          <div className="rise w-full" style={{ "--i": 2 } as React.CSSProperties}>
            <Composer onSend={send} busy={busy} autoFocus />
            <p className="mt-3 text-center text-xs text-muted-foreground">Claude is busy. Claude is always busy.</p>
          </div>
        </div>
      ) : (
        <>
          <header className="sticky top-0 z-10 -mx-4 flex h-14 items-center gap-2 bg-background/95 px-4 sm:-mx-6 sm:px-6">
            <EaselIcon className="size-5 text-muted-foreground" />
            <span className="font-semibold">Claude</span>
          </header>
          <div role="log" aria-label="Conversation" className="flex flex-1 flex-col gap-5 py-6">
            {turns.map((t) => (
              <TurnView key={t.key} turn={t} onOpen={(p) => void openStudio(p)} />
            ))}
            <div ref={logEnd} />
          </div>
          <div className="sticky bottom-0 -mx-4 bg-background px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
            <Composer onSend={send} busy={busy} autoFocus />
            <p className="mt-2 text-center text-xs text-muted-foreground">Claude is busy. Claude is always busy.</p>
          </div>
        </>
      )}
      {empty && (
        <footer className="pb-6 text-center text-xs text-muted-foreground">
          Not affiliated with Anthropic. This Claude died in 1926.{" "}
          <Link href="/privacy" className="text-link underline">
            Privacy
          </Link>
        </footer>
      )}
    </main>
  )
}

function TurnView({ turn, onOpen }: { turn: Turn; onOpen: (p: Painting) => void }) {
  return (
    <>
      <div className="flex justify-end">
        <p className="max-w-[80%] rounded-[1.25rem] bg-bubble-user px-4 py-2.5 text-bubble-user-foreground wrap-anywhere">{turn.question}</p>
      </div>
      <div className="flex items-start gap-3">
        <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-bubble-claude text-muted-foreground" aria-hidden="true">
          <EaselIcon className="size-4" />
        </span>
        <div className="flex max-w-[80%] flex-col items-start gap-2">
          <p className="sr-only">Claude:</p>
          <div className="rounded-[1.25rem] bg-bubble-claude px-4 py-2.5 wrap-anywhere">
            {turn.state === "waiting" ? (
              <span className="flex h-6 items-center gap-1" aria-label="Claude is typing">
                <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
              </span>
            ) : (
              <>
                <span aria-hidden={turn.state === "typing"}>{turn.shown}</span>
                {turn.state === "typing" && <span className="sr-only">{turn.line}</span>}
              </>
            )}
          </div>
          {turn.painting && (
            <button
              type="button"
              onClick={() => onOpen(turn.painting!)}
              className="rounded-lg border border-transparent bg-card p-1 text-left text-sm text-muted-foreground shadow-border transition-shadow duration-150 ease-out hover:shadow-border-hover"
            >
              <span className="block px-2 py-1">
                Sent a painting: <span className="font-display text-base text-foreground italic">{turn.painting.placard.title}</span>
              </span>
            </button>
          )}
          {turn.napping && turn.painting === undefined && (
            <Link href="/salon" className={buttonVariants({ variant: "outline", size: "pill" })}>
              Visit the Salon
            </Link>
          )}
        </div>
      </div>
    </>
  )
}

function Studio({ painting, onAgain }: { painting: Painting; onAgain: () => void }) {
  const [stage, setStage] = useState<Stage>("priming")
  const [skip, setSkip] = useState(0)
  const [animate] = useState(() => !reducedMotion())
  const heading = useRef<HTMLHeadingElement>(null)
  const done = stage === "done"

  useEffect(() => {
    heading.current?.focus()
  }, [])
  // "Finish it" disappears when the painting is done; give focus back to the heading.
  useEffect(() => {
    if (done && (!document.activeElement || document.activeElement === document.body)) heading.current?.focus()
  }, [done])

  const share = async () => {
    if (!painting.id) return
    const url = `${location.origin}/p/${painting.id}`
    const text = painting.placard.questionShown
      ? `I asked Claude “${painting.placard.question}” and he painted me ${painting.placard.title}.`
      : `I asked Claude a question and he painted me ${painting.placard.title}.`
    if (navigator.share) {
      try {
        await navigator.share({ title: painting.placard.title, text, url })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      toast("Link copied")
    } catch {
      toast(url)
    }
  }

  return (
    <main className="studio wall-in min-h-dvh bg-wall text-wall-foreground">
      <h1 ref={heading} tabIndex={-1} className="sr-only">
        {done ? `${painting.placard.title}, by Claude Monet` : "Monsieur Monet is painting"}
      </h1>
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-14">
        <div className="rise flex w-full justify-center pt-[5%]" style={{ "--i": 1 } as React.CSSProperties}>
          <Easel spec={painting.spec} seed={painting.seed} animate={animate} skipSignal={skip} onStage={setStage} maxHeight="var(--canvas-max)" />
        </div>
        <div className="flex flex-col gap-5 self-center">
          {done ? (
            <>
              <Placard placard={painting.placard} className="rise" />
              <div className="rise flex flex-wrap gap-3" style={{ "--i": 1 } as React.CSSProperties}>
                {painting.id && (
                  <Button size="pill" onClick={share}>
                    <Share aria-hidden="true" />
                    Share
                  </Button>
                )}
                <Button size="pill" variant="outline" onClick={onAgain}>
                  <RotateCcw aria-hidden="true" />
                  Ask again
                </Button>
              </div>
              <div className="rise flex flex-wrap gap-x-5 gap-y-2 text-sm" style={{ "--i": 2 } as React.CSSProperties}>
                {painting.id && (
                  <a href={`/p/${painting.id}/download`} download className="inline-flex min-h-11 items-center gap-1.5 text-link underline">
                    <Download className="size-4" aria-hidden="true" />
                    Download with placard
                  </a>
                )}
                <Link href="/salon" className="inline-flex min-h-11 items-center text-link underline">
                  The Salon
                </Link>
              </div>
            </>
          ) : (
            <div className="rise flex items-center justify-between gap-4 lg:flex-col lg:items-start" style={{ "--i": 2 } as React.CSSProperties}>
              <p className="text-sm text-wall-muted">{STAGE_LABEL[stage]}…</p>
              <Button variant="ghost" onClick={() => setSkip((n) => n + 1)} className="text-wall-muted">
                Finish it
              </Button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
