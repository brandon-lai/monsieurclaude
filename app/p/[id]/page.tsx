import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Download } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { EaselIcon } from "@/components/easel-icon"
import { Placard } from "@/components/studio/placard"
import { ReportButton } from "@/components/studio/report-button"
import { describe } from "@/lib/painter/describe"
import { ASPECT } from "@/lib/painter/scenes"
import { getStore } from "@/lib/store"

async function load(id: string) {
  const record = await getStore().get(id)
  if (!record) return null
  // Reported three times or more: keep the painting, stop quoting the question.
  if ((record.reports ?? 0) >= 3 && record.questionShown) return { ...record, question: "a question Monsieur Monet did not care for", questionShown: false }
  return record
}

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await params
  const record = await load(id)
  if (!record) return { title: "No such painting" }
  const description = record.questionShown ? `I asked Claude “${record.question}”. He painted ${record.title}.` : `I asked Claude a question. He painted ${record.title}.`
  return {
    title: record.title,
    description,
    openGraph: { title: `${record.title}, ${record.year}`, description, images: [{ url: `/p/${id}/og`, width: 1200, height: 630, alt: `${describe(record.spec)} Beside it: ${record.questionShown ? `“${record.question}”` : "a question"}.` }] },
    twitter: { card: "summary_large_image", title: `${record.title}, ${record.year}`, description, images: [`/p/${id}/og`] },
  }
}

export default async function PaintingPage({ params }: PageProps<"/p/[id]">) {
  const { id } = await params
  const record = await load(id)
  if (!record) notFound()
  const aspect = ASPECT[record.spec.subject]
  const w = aspect >= 1 ? 1600 : Math.round(1600 * aspect)
  const h = aspect >= 1 ? Math.round(1600 / aspect) : 1600
  return (
    <main className="min-h-dvh bg-wall text-wall-foreground">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold">
          <EaselIcon className="size-5" />
          Monsieur Claude
        </Link>
        <Link href="/salon" className="inline-flex min-h-11 items-center text-[0.9375rem] text-link underline">
          The Salon
        </Link>
      </header>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pt-4 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-14 lg:pt-8">
        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered on demand and cached; next/image would re-encode it */}
          <img
            src={`/p/${id}/image?size=l`}
            width={w}
            height={h}
            alt={describe(record.spec)}
            className="h-auto max-h-[50dvh] w-auto max-w-full bg-linen shadow-canvas lg:max-h-[76dvh]"
            fetchPriority="high"
          />
        </div>
        <div className="flex flex-col gap-5">
          <Placard placard={{ title: record.title, year: record.year, medium: "Oil on canvas", question: record.question, questionShown: record.questionShown }} headingLevel={1} className="wrap-anywhere" />
          <Link href="/" className={buttonVariants({ size: "pill", className: "self-start" })}>
            Ask Claude anything
          </Link>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            <a href={`/p/${id}/download`} download className="inline-flex min-h-11 items-center gap-1.5 text-link underline">
              <Download className="size-4" aria-hidden="true" />
              Download with placard
            </a>
            <ReportButton id={id} />
          </div>
        </div>
      </div>
    </main>
  )
}
