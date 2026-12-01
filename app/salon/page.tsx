import type { Metadata } from "next"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { EaselIcon } from "@/components/easel-icon"
import { describe } from "@/lib/painter/describe"
import { ASPECT } from "@/lib/painter/scenes"
import { getStore } from "@/lib/store"

export const metadata: Metadata = {
  title: "The Salon",
  description: "Recent questions Claude Monet refused to answer, and what he painted instead.",
}

export const dynamic = "force-dynamic"

export default async function Salon() {
  const store = getStore()
  const paintings = await store.salon(36).catch(() => [])
  return (
    <main className="min-h-dvh bg-wall text-wall-foreground">
      <header className="mx-auto flex h-16 max-w-6xl items-center px-5 sm:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold">
          <EaselIcon className="size-5" />
          Monsieur Claude
        </Link>
      </header>
      <div className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <h1 className="mt-6 font-display text-[clamp(2.5rem,6vw,4rem)] leading-[1.05] font-normal tracking-[-0.02em]">The Salon</h1>
        <p className="mt-3 max-w-xl text-wall-muted">Recent questions, and what Monsieur Monet painted instead of answering them. Only questions that pass a stricter check hang here.</p>
        {paintings.length === 0 ? (
          <div className="mt-14 max-w-md">
            <p className="font-display text-2xl italic">The walls are bare.</p>
            <p className="mt-2 text-wall-muted">
              {store.kind === "memory" ? "This server keeps no gallery, so paintings don’t hang here yet." : "Nobody has asked anything worth hanging today."}
            </p>
            <Link href="/" className={buttonVariants({ size: "pill", className: "mt-6" })}>
              Ask Claude anything
            </Link>
          </div>
        ) : (
          <ul className="mt-12 columns-1 gap-8 sm:columns-2 lg:columns-3">
            {paintings.map((p, i) => {
              const a = ASPECT[p.spec.subject]
              return (
                <li key={p.id} className="mb-10 break-inside-avoid">
                  <Link href={`/p/${p.id}`} className="group block rounded-sm transition-[scale] duration-300 ease-out motion-safe:hover:scale-[1.01]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- server-rendered painting, cached at the edge */}
                    <img
                      src={`/p/${p.id}/image?size=s`}
                      width={a >= 1 ? 480 : Math.round(480 * a)}
                      height={a >= 1 ? Math.round(480 / a) : 480}
                      alt={describe(p.spec)}
                      loading={i < 3 ? "eager" : "lazy"}
                      fetchPriority={i === 0 ? "high" : undefined}
                      className="h-auto w-full bg-linen shadow-canvas"
                    />
                    <p className="mt-4 font-display text-lg leading-snug italic">
                      {p.title}, <span className="not-italic">{p.year}</span>
                    </p>
                    <p className="mt-1 text-sm text-wall-muted wrap-anywhere">
                      Inspired by <q>{p.question}</q>
                    </p>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </main>
  )
}
