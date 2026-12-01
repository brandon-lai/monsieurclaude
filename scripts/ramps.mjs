import { formatHex, wcagContrast, clampChroma } from "culori"
const ramp = (name, hue, steps) => Object.fromEntries(steps.map(([k, L, C]) => [`${name}-${k}`, formatHex(clampChroma({ mode: "oklch", l: L, c: C, h: hue }, "oklch"))]))
// Gallery wall: a cool grey leaning to Monet's violet shadow. Light end steps finely.
const wall = ramp("wall", 295, [["0", 0.985, 0.004], ["50", 0.968, 0.006], ["100", 0.935, 0.008], ["150", 0.905, 0.009], ["200", 0.87, 0.01], ["300", 0.8, 0.012], ["400", 0.68, 0.014], ["500", 0.58, 0.016], ["600", 0.5, 0.016], ["700", 0.42, 0.016], ["800", 0.32, 0.016], ["900", 0.23, 0.014], ["950", 0.17, 0.012]])
// Giverny green: the footbridge and the shutters.
const green = ramp("giverny", 160, [["50", 0.965, 0.022], ["100", 0.93, 0.045], ["200", 0.87, 0.075], ["500", 0.6, 0.12], ["600", 0.5, 0.115], ["700", 0.43, 0.1], ["800", 0.35, 0.08]])
const wood = ramp("easel", 55, [["300", 0.7, 0.06], ["500", 0.55, 0.075], ["700", 0.4, 0.06]])
const gilt = ramp("gilt", 85, [["300", 0.86, 0.1], ["500", 0.72, 0.12], ["700", 0.52, 0.09]])
const all = { ...wall, ...green, ...wood, ...gilt }
console.log(JSON.stringify(all, null, 1))
const c = (a, b) => wcagContrast(all[a], all[b]).toFixed(2)
console.log("ink wall-950 on wall-50", c("wall-950", "wall-50"), "on wall-0", c("wall-950", "wall-0"))
console.log("muted wall-600 on wall-50", c("wall-600", "wall-50"), "on wall-100", c("wall-600", "wall-100"), "on wall-0", c("wall-600", "wall-0"), "on wall-150", c("wall-600", "wall-150"))
console.log("muted wall-700 on wall-100", c("wall-700", "wall-100"), "on wall-150", c("wall-700", "wall-150"))
console.log("white on giverny-600", c("wall-0", "giverny-600"), "on giverny-700", c("wall-0", "giverny-700"))
console.log("giverny-700 text on wall-50", c("giverny-700", "wall-50"), "on giverny-50", c("giverny-700", "giverny-50"))
console.log("input border wall-500 on wall-0", c("wall-500", "wall-0"), "wall-400 on wall-0", c("wall-400", "wall-0"))
console.log("focus giverny-600 on wall-50", c("giverny-600", "wall-50"))
