import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { EaselIcon } from "@/components/easel-icon"

export const metadata = { title: "Not found" }

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-wall px-5 text-wall-foreground">
      <div className="max-w-md text-center">
        <EaselIcon className="mx-auto size-8 text-wall-muted" />
        <h1 className="mt-6 font-display text-4xl leading-tight font-normal">Monsieur Monet never painted this page.</h1>
        <p className="mt-3 text-wall-muted">The link may be mistyped, or the painting was never hung.</p>
        <Link href="/" className={buttonVariants({ size: "pill", className: "mt-8" })}>
          Ask Claude anything
        </Link>
      </div>
    </main>
  )
}
