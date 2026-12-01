import { cn } from "@/lib/utils"

/** A studio easel, drawn on Lucide's 24px grid with its stroke, since Lucide has none. */
export function EaselIcon({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-6", className)} {...props}>
      <path d="M12 2v2" />
      <rect x="5" y="4" width="14" height="10" rx="1" />
      <path d="M4 14h16" />
      <path d="M8 14l-3 8M16 14l3 8M12 14v5" />
    </svg>
  )
}
