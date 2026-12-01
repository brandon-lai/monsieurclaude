import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { Toaster } from "@/components/ui/sonner"
import { SITE } from "@/lib/site"
import "./globals.css"

// The chat is a system sans on purpose: it should look like every chat app until you press send.
// The studio's placards are set in Bodoni, a Didone like the French museum labels of Monet's day.
const display = localFont({
  src: [
    { path: "./fonts/bodoni-moda-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/bodoni-moda-latin-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/bodoni-moda-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Ask Claude anything", template: "%s · Monsieur Claude" },
  description: "Ask Claude anything. He doesn't answer. He paints.",
  openGraph: { siteName: SITE.name, type: "website" },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = {
  themeColor: "#fafafd",
  colorScheme: "light",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={display.variable}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  )
}
