"use client"

import { useId, useRef, useState } from "react"
import { ArrowUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const MAX_LENGTH = 280

export function Composer({ onSend, busy, autoFocus, className }: { onSend: (q: string) => void; busy: boolean; autoFocus?: boolean; className?: string }) {
  const [value, setValue] = useState("")
  const ref = useRef<HTMLTextAreaElement>(null)
  const id = useId()
  const remaining = MAX_LENGTH - [...value].length
  const trimmed = value.trim()

  const send = () => {
    if (!trimmed || busy) return
    onSend(trimmed)
    setValue("")
    ref.current?.focus()
  }

  return (
    <form
      className={cn("rounded-[1.75rem] border border-transparent bg-card p-2 shadow-float has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-solid has-[textarea:focus-visible]:outline-ring", className)}
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <label htmlFor={id} className="sr-only">
        Ask Claude anything
      </label>
      <div className="flex items-end gap-2">
        <textarea
          id={id}
          ref={ref}
          name="question"
          value={value}
          onChange={(e) => setValue([...e.target.value].slice(0, MAX_LENGTH).join(""))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send()
            }
          }}
          rows={1}
          maxLength={MAX_LENGTH}
          placeholder="Ask Claude anything"
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="send"
          aria-describedby={`${id}-count`}
          className="field-sizing-content max-h-40 min-h-11 w-full resize-none rounded-[1.25rem] bg-transparent px-3 py-2.5 text-base leading-6 placeholder:text-muted-foreground focus-visible:outline-none"
        />
        <Button type="submit" size="icon" disabled={!trimmed || busy} aria-label="Send" className="rounded-full">
          <ArrowUp aria-hidden="true" />
        </Button>
      </div>
      <p id={`${id}-count`} className={cn("px-3 pb-1 text-right text-xs tabular-nums text-muted-foreground", remaining > 40 && "sr-only")}>
        {remaining} {remaining === 1 ? "character" : "characters"} left
      </p>
    </form>
  )
}
