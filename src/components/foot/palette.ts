// The footer's palettes, moved out of Flow.astro (20 November) so the contact page's sky uses the same ones.
import { sky, type Sky, type Wx } from './sky'

// Palettes: four points each, by role: the field, the main mass, an accent, the light. One for each
// phase the sun clock names (SunClock.astro), so the footer and the map agree (Thomas, 17 November).
// Night has two ends, new moon and full moon; the moon's lit fraction mixes them (palette()).
export const PAL: Record<string, string[]> = {
  newMoon: ['#07091a', '#13163a', '#1e1b4c', '#36468a'],
  fullMoon: ['#1b2647', '#344374', '#4c5d92', '#c7d4f0'],
  dawn: ['#1b2352', '#3e4d8e', '#6a5aa2', '#c98aaa'], // blue hour before the sun
  daybreak: ['#6e64a0', '#e59aa8', '#a9c3e8', '#f5c9a4'],
  sunrise: ['#9c6aa8', '#f08a74', '#f5b07a', '#ffd2a6'], // morning golden hour: peach and coral, softer than the evening's
  day: ['#5b7fd2', '#a9c8f0', '#6fc0d6', '#f3e8d6'], // clear sky; cream turned khaki under the light ceiling
  golden: ['#7a3f9e', '#ef5714', '#d0407e', '#f6a447'], // evening golden hour
  dusk: ['#1e1d46', '#b8367a', '#5b3a9a', '#ef5714'],
  nightfall: ['#11133a', '#382465', '#682e78', '#b4367a'], // the last colour going out of the sky
}
// By the sun's height in degrees, on the sun clock's bands: night under -12, dawn or nightfall to -6,
// daybreak or dusk to the horizon (-0.833), golden hour to 6 up, then day. Each phase holds through
// most of its band and blends into the next over about two degrees (eight minutes or so).
const AM: [number, string][] = [[-14, 'night'], [-11, 'dawn'], [-7, 'dawn'], [-5, 'daybreak'], [-1.8, 'daybreak'], [0.2, 'sunrise'], [5, 'sunrise'], [8, 'day']]
const PM: [number, string][] = [[-14, 'night'], [-11, 'nightfall'], [-7, 'nightfall'], [-5, 'dusk'], [-1.8, 'dusk'], [0.2, 'golden'], [5, 'golden'], [8, 'day']]
// Weather, applied in OKLab: chroma kept, contrast kept, a colour mixed in and how much, light, speed.
const MOD: Record<string, [number, number, string | null, number, number, number]> = {
  clear: [1, 1, null, 0, 1, 1], cloudy: [0.35, 0.55, '#8a8f98', 0.15, 0.95, 0.9], rain: [0.5, 0.8, '#56677f', 0.25, 0.8, 0.7],
  storm: [0.55, 0.9, '#3a3f55', 0.25, 0.62, 0.85], fog: [0.25, 0.35, '#bfc3c9', 0.35, 1, 0.6], snow: [0.45, 0.7, '#dce6f3', 0.35, 1.05, 0.8], wind: [1, 1, null, 0, 1, 1.8],
}
const lin = (c: number) => (c < 0.04 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
export const ok = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.substr(i, 2), 16) / 255))
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b)
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]
}
export const mix = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k)
export const ss = (x: number) => x * x * (3 - 2 * x)
// The palette for a sky (the sun's height, morning or evening, the moon's lit fraction) and a reading:
// four OKLab colours, and the flow's speed. The footer (Flow.astro) and the contact page's sky
// (contact/Sky.astro) both draw from it, so they agree.
export const palette = (w: Wx | null, s: Pick<Sky, 'sun' | 'pm' | 'lit'> = sky()): [number[][], number, boolean] => {
  const st = s.pm ? PM : AM, e = Math.max(st[0][0], Math.min(st[st.length - 1][0], s.sun))
  let i = 0
  while (i < st.length - 2 && e > st[i + 1][0]) i++
  const k = ss((e - st[i][0]) / (st[i + 1][0] - st[i][0]))
  // Night is the moon's: near black and violet at a new moon, a cool silver at a full one.
  const at = (n: string) => n === 'night' ? PAL.newMoon.map((h, j) => mix(ok(h), ok(PAL.fullMoon[j]), s.lit)) : PAL[n].map(ok)
  const A = at(st[i][1]), B = at(st[i + 1][1])
  let p = A.map((c, j) => mix(c, B[j], k))
  const [ch, ct, tint, tk, li, sp] = MOD[w?.wx ?? 'clear']
  const L = p.reduce((a, c) => a + c[0], 0) / 4
  p = p.map((c) => { let o = [L + (c[0] - L) * ct, c[1] * ch, c[2] * ch]; if (tint) o = mix(o, ok(tint), tk); return [o[0] * li, o[1], o[2]] })
  return [p, sp * (w && w.windMph !== null && w.windMph > 19 ? 1.3 : 1), w?.wx === 'storm']
}
