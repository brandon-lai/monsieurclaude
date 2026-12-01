import type { Metadata } from "next"
import Link from "next/link"
import { EaselIcon } from "@/components/easel-icon"

export const metadata: Metadata = { title: "Privacy", description: "What Monsieur Claude keeps, and for how long." }

const KEPT = [
  ["Your question", "Kept with its painting so the share link can show it, unless it fails our checks, in which case it is never shown. A copy for tuning the filters is deleted after 14 days."],
  ["The scene", "The choices the painting was made from: subject, light, weather and the one object. No picture is stored; it is repainted from these when someone opens the link."],
  ["Limits", "A random id in a cookie, and a keyed hash of your IP address that changes every day, so nobody can ask for a thousand paintings an hour. Never the address itself."],
  ["Reports", "How many times a painting was reported. Not who reported it."],
] as const

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold">
        <EaselIcon className="size-5" />
        Monsieur Claude
      </Link>
      <h1 className="mt-10 font-display text-[clamp(2.25rem,5vw,3rem)] leading-tight font-normal tracking-[-0.02em]">Privacy</h1>
      <p className="mt-4 text-lg text-muted-foreground">There are no accounts. Here is everything kept when you ask a question.</p>
      <dl className="mt-10 grid gap-8">
        {KEPT.map(([name, body]) => (
          <div key={name} className="grid gap-1 border-t border-border pt-4">
            <dt className="font-semibold">{name}</dt>
            <dd className="text-muted-foreground">{body}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-12 text-sm text-muted-foreground">
        Monsieur Claude is a joke, made with care. It is not affiliated with Anthropic, whose assistant is also called Claude. This Claude is Claude Monet, who died in 1926.{" "}
        <a className="text-link underline" href="https://github.com/brandon-lai/monsieurclaude">
          Source code
        </a>
      </p>
    </main>
  )
}
