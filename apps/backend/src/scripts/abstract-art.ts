/**
 * Generates abstract "paintings" as SVG, used as placeholder images for the demo products.
 * (Real photos are uploaded in the Medusa admin.)
 */

export const PALETTES = [
  ["#efe6d8", "#c9a27a", "#8a5a3b", "#d8c3a5", "#b8860b"],
  ["#e9eef0", "#9fb4bd", "#4e6a77", "#d7c9b8", "#c2a46d"],
  ["#f3e9e4", "#d9a6a0", "#a2655e", "#efd9c7", "#caa45a"],
  ["#ecebe4", "#a8b59a", "#5f6f52", "#d9d4c3", "#b99b5b"],
  ["#f1ede6", "#2f2c28", "#8f8578", "#e6dfd3", "#c8a96a"],
  ["#eae4f0", "#b7a5c9", "#6b5a85", "#e8dbe0", "#c4a86c"],
]

/** Small deterministic random generator, so every seed run produces the same pictures. */
function random(seed: number): () => number {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

export function abstractArtSvg(width: number, height: number, palette: string[], seed: number): string {
  const next = random(seed)
  const [background, ...colors] = palette
  let shapes = ""
  for (let i = 0; i < 14; i++) {
    const color = colors[Math.floor(next() * colors.length)]
    const cx = next() * width
    const cy = next() * height
    const rx = 80 + next() * width * 0.45
    const ry = 60 + next() * height * 0.3
    shapes += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${0.25 + next() * 0.5}" transform="rotate(${next() * 180} ${cx} ${cy})"/>`
  }
  for (let i = 0; i < 6; i++) {
    const y = next() * height
    shapes += `<path d="M0 ${y} C ${width * 0.3} ${y - 120 * next()}, ${width * 0.6} ${y + 160 * next()}, ${width} ${y - 40}" stroke="${colors[3]}" stroke-width="${2 + next() * 10}" fill="none" opacity="0.8"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><filter id="b"><feGaussianBlur stdDeviation="${18 + next() * 20}"/></filter>
    <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.08 0"/></filter></defs>
    <rect width="100%" height="100%" fill="${background}"/><g filter="url(#b)">${shapes}</g><rect width="100%" height="100%" filter="url(#n)"/></svg>`
}
