"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

// Monsieur Claude: one light scheme, so no theme lookup. Toasts announce politely and carry no icon.
const Toaster = ({ ...props }: ToasterProps) => (
  <Sonner
    theme="light"
    className="toaster group"
    position="bottom-center"
    style={
      {
        "--normal-bg": "var(--wall-900)",
        "--normal-text": "var(--wall-0)",
        "--normal-border": "transparent",
        "--border-radius": "9999px",
      } as React.CSSProperties
    }
    toastOptions={{ classNames: { toast: "cn-toast justify-center !w-auto !px-5 text-[0.9375rem]" } }}
    {...props}
  />
)

export { Toaster }
