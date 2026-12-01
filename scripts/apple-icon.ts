// Writes app/apple-icon.png: the easel on Giverny green, 180px.
import { createCanvas } from "@napi-rs/canvas"
import { writeFileSync } from "node:fs"
const s = 180
const c = createCanvas(s, s)
const g = c.getContext("2d")
g.fillStyle = "#00764c"
g.fillRect(0, 0, s, s)
g.strokeStyle = "#fafafd"
g.lineWidth = 11
g.lineCap = "round"
g.lineJoin = "round"
const k = s / 32
const line = (pts: number[][]) => {
  g.beginPath()
  g.moveTo(pts[0][0] * k, pts[0][1] * k)
  for (const p of pts.slice(1)) g.lineTo(p[0] * k, p[1] * k)
  g.stroke()
}
line([[16, 5], [16, 7.5]])
g.strokeRect(8.5 * k, 7.5 * k, 15 * k, 10.5 * k)
line([[7, 18], [25, 18]])
line([[11, 18], [7.5, 27]])
line([[21, 18], [24.5, 27]])
line([[16, 18], [16, 24]])
writeFileSync("app/apple-icon.png", c.toBuffer("image/png"))
