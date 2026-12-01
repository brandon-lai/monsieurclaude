import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // The painter runs on @napi-rs/canvas on the server; it ships a native binary per platform.
  serverExternalPackages: ["@napi-rs/canvas"],
  // Fonts read from disk by the image routes.
  outputFileTracingIncludes: {
    "/p/[id]/og": ["./assets/fonts/**"],
    "/p/[id]/download": ["./assets/fonts/**"],
    "/opengraph-image": ["./assets/fonts/**"],
  },
}

export default nextConfig
