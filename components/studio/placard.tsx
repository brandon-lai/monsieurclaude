import type { Placard as PlacardData } from "@/lib/pipeline/placard"
import { cn } from "@/lib/utils"

/** The museum wall label: artist, title and date, medium, and the question as the credit line. */
export function Placard({ placard, className, headingLevel = 2 }: { placard: PlacardData; className?: string; headingLevel?: 1 | 2 }) {
  const Title = headingLevel === 1 ? "h1" : "h2"
  return (
    <div className={cn("w-full max-w-72 border border-transparent bg-placard px-5 py-4 font-display text-base leading-snug text-foreground shadow-border", className)}>
      <p className="font-semibold">Claude Monet</p>
      <p className="text-muted-foreground">French, born 1840 in Paris</p>
      <Title className="mt-3 text-xl leading-tight font-normal">
        <span className="italic">{placard.title}</span>, {placard.year}
      </Title>
      <p className="mt-1 text-muted-foreground">{placard.medium}</p>
      <p className="mt-3 border-t border-border pt-3 text-muted-foreground wrap-anywhere">
        {placard.questionShown ? (
          <>
            Inspired by <q className="text-foreground">{placard.question}</q>
          </>
        ) : (
          <>Inspired by {placard.question}</>
        )}
      </p>
    </div>
  )
}
