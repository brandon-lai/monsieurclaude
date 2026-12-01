"use client"

import { useState } from "react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export function ReportButton({ id }: { id: string }) {
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const report = async () => {
    setBusy(true)
    try {
      const res = await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) })
      if (!res.ok) throw new Error(String(res.status))
      setSent(true)
      toast("Reported. It has left the Salon.")
    } catch {
      toast("The report didn’t go through. Try again in a moment.")
    } finally {
      setBusy(false)
    }
  }
  if (sent) return <span className="inline-flex min-h-11 items-center text-wall-muted">Reported</span>
  return (
    <AlertDialog>
      <AlertDialogTrigger className="inline-flex min-h-11 items-center text-wall-muted underline underline-offset-4">Report</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Report this painting?</AlertDialogTitle>
          <AlertDialogDescription>It leaves the public Salon right away. After a few reports its question stops being shown here.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={report} disabled={busy} variant="destructive">
            Report
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
