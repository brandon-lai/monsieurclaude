// OKLab colour, so hue shifts and lightness moves behave the way a painter means them.
// Björn Ottosson's matrices (public domain, https://bottosson.github.io/posts/oklab/).

export interface Lab {
  L: number
  a: number
  b: number
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

export function srgbToLab(r: number, g: number, bl: number): Lab {
  const lr = toLinear(r)
  const lg = toLinear(g)
  const lb = toLinear(bl)
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  }
}

/** OKLab to gamma-encoded sRGB in [0, 1], clipped. */
export function labToSrgb(c: Lab): [number, number, number] {
  const l = (c.L + 0.3963377774 * c.a + 0.2158037573 * c.b) ** 3
  const m = (c.L - 0.1055613458 * c.a - 0.0638541728 * c.b) ** 3
  const s = (c.L - 0.0894841775 * c.a - 1.291485548 * c.b) ** 3
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  const f = (x: number) => Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, x)))))
  return [f(r), f(g), f(b)]
}

export function hex(h: string): Lab {
  const n = parseInt(h.replace("#", ""), 16)
  return srgbToLab(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

/** OKLCH constructor: hue in degrees. */
export function lch(L: number, C: number, h: number): Lab {
  const r = (h * Math.PI) / 180
  return { L, a: C * Math.cos(r), b: C * Math.sin(r) }
}

export const chroma = (c: Lab) => Math.hypot(c.a, c.b)
export const hue = (c: Lab) => ((Math.atan2(c.b, c.a) * 180) / Math.PI + 360) % 360

export function mixLab(x: Lab, y: Lab, t: number): Lab {
  return { L: x.L + (y.L - x.L) * t, a: x.a + (y.a - x.a) * t, b: x.b + (y.b - x.b) * t }
}

/** Rotate hue by degrees and scale chroma, keeping lightness. */
export function shift(c: Lab, deg: number, chromaScale = 1, dL = 0): Lab {
  const r = (deg * Math.PI) / 180
  const cos = Math.cos(r)
  const sin = Math.sin(r)
  return { L: c.L + dL, a: (c.a * cos - c.b * sin) * chromaScale, b: (c.a * sin + c.b * cos) * chromaScale }
}

export function css(c: Lab, alpha = 1): string {
  const [r, g, b] = labToSrgb(c)
  const R = Math.round(r * 255)
  const G = Math.round(g * 255)
  const B = Math.round(b * 255)
  return alpha >= 1 ? `rgb(${R},${G},${B})` : `rgba(${R},${G},${B},${alpha.toFixed(3)})`
}
