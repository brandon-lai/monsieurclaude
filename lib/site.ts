export const SITE = {
  name: "Monsieur Claude",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://monsieurclaude.vercel.app",
  repo: "https://github.com/brandon-lai/monsieurclaude",
  tagline: "Ask Claude anything. He only paints.",
}

export const paintingUrl = (id: string) => `/p/${id}`
