// The footer's ASCII mark, drawn at build time (moved here from FootAscii.astro on 3 December).
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { shapes } from '../../lib/marks'
import raw from '../../assets/takd-mark.svg?raw'

// The ring atop the D-shaped glyph (bottom row) shows its anchors as a drawing would (Thomas, 17 December:
// for looks, not truth): the outer circle at its top and left, a pair where each bar joins it; the hole at
// its four quarters. Dropped: the curve's extra joins, and the bowl's start 0.26 past the ring, which
// doubled the right-hand pair. Each kept point is a real end on the outline.
const RING_DROP = new Set(['44.91 57.1', '44.9 57.1', '44.91 60.41', '34.59 60.12', '36.41 62.87', '37.73 58.5', '41.13 57.48'])
const all = shapes(raw)
const kept = all.anchors.split('M').filter((p) => p && !RING_DROP.has(p.replace('h0', '')))
export const m = { ...all, anchors: kept.map((p) => 'M' + p).join(''), count: kept.length }
const [, , VW, VH] = m.view
export const ADV = 0.602 // Menlo's advance in em; the script corrects for any other monospace
// ponytail: minus signs leave the stream so "-" can mean a flat edge; the digits are the real ones.
const STREAM = m.paths.join('').replace(/[\s,-]/g, '')

// mx: columns of drafting ground on each side of the mark; the rows give it the same depth above and
// below, and round up so the grid's cross rows meet the top and bottom edges. cols is odd, so the dots
// and crosses sit the same distance from the left and right edges: the ground frames the mark evenly.
// ext: rows of ground past the top and the bottom, for where the words stand taller than the mark
// (900 to about 1199 px): the art then grows by whole pairs of these rows, so the dots run from the
// name's capitals to the legal line (FootAscii.client.ts).
async function grid(cols: number, mx: number, ext = 0) {
  const cw = VW / (cols - 2 * mx), ch = cw / ADV, pad = mx * cw
  let rows = Math.ceil(VH / ch + 2 * mx * ADV)
  rows += (6 - ((rows - 1) % 6)) % 6
  const H = rows * ch, top = -(H - VH) / 2, x0 = ((cols - 1) % 12) / 2
  const SX = 6, SY = 10 // samples per cell
  const W = cols * SX
  const s = raw.replace(/viewBox="[^"]*"/, `viewBox="${-pad} ${top} ${VW + 2 * pad} ${H}" width="${W}" height="${rows * SY}" preserveAspectRatio="none"`)
  const a = await sharp(Buffer.from(s)).ensureAlpha().extractChannel(3).raw().toBuffer()
  const cell = (r: number, c: number) => {
    let sum = 0, mx = 0, my = 0
    for (let y = 0; y < SY; y++) for (let x = 0; x < SX; x++) {
      const v = a[(r * SY + y) * W + c * SX + x] / 255
      sum += v; mx += v * (x + 0.5 - SX / 2); my += v * (y + 0.5 - SY / 2)
    }
    return [sum / (SX * SY), mx, my]
  }
  const V = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => cell(r, c)))
  const near = (r: number, c: number) => [-1, 0, 1].some((i) => [-2, -1, 0, 1, 2].some((j) => (V[r + i]?.[c + j]?.[0] ?? 0) >= 0.1))
  let out = '', fld = '', k = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [v, mx, my] = V[r][c]
      // The drafting ground under the mark: a dot every third column and second row, a cross every
      // twelfth and sixth, clear of the ink by a cell.
      const d = c - x0 + 12
      fld += near(r, c) ? ' ' : d % 12 === 0 && r % 6 === 0 ? '+' : d % 3 === 0 && r % 2 === 0 ? '·' : ' '
      if (v < 0.1) out += ' '
      else if (v >= 0.8) out += STREAM[k++ % STREAM.length]
      else {
        // The ink's centre of mass points across the edge; the glyph runs along it.
        const t = ((Math.atan2(my, mx * 1.66) * 180) / Math.PI + 270) % 180
        out += t < 22.5 || t >= 157.5 ? '-' : t < 67.5 ? '\\' : t < 112.5 ? '|' : '/'
      }
    }
    if (r < rows - 1) { out += '\n'; fld += '\n' }
  }
  const r2 = (n: number) => +n.toFixed(3)
  // The ground's pattern carried on past the grid (a row of all spaces keeps one, so no line drops).
  const md = (n: number, k: number) => ((n % k) + k) % k
  const ground = (r: number) => Array.from({ length: cols }, (_, c) => { const d = c - x0 + 12; return d % 12 === 0 && md(r, 6) === 0 ? '+' : d % 3 === 0 && md(r, 2) === 0 ? '·' : ' ' }).join('').trimEnd() || ' '
  const band = (from: number) => Array.from({ length: ext }, (_, i) => ground(from + i)).join('\n')
  return { cols, rows, text: out, fld: fld.replace(/ +$/gm, ''), up: band(-ext), down: band(rows), box: [-pad, top, VW + 2 * pad, H].map(r2).join(' ') }
}
// Only the two smaller grids stand beside taller words (the art is under 760 px wide there).
export const grids = await Promise.all([grid(169, 6), grid(129, 6, 24), grid(89, 4, 24)])
export const AR = +(grids[0].rows / (grids[0].cols * ADV)).toFixed(4) // the art's height over its width
export const AR2 = +(grids[2].rows / (grids[2].cols * ADV)).toFixed(4) // the smallest grid's, the one a tablet shows

// The art itself rides in a stylesheet (/foot-art.css, src/pages/foot-art.css.ts), not in each page:
// it is the same on all of them, so a reader downloads it once. Each grid's empty <pre> shows its text
// as generated content; the footer script reads it back when it first animates (T1, 3 December).
const str = (t: string) => '"' + t.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\a ').replace(/[^\x20-\x7e]/g, (c) => `\\${c.codePointAt(0)!.toString(16)} `) + '"'
// The ground bands past the grid (.fa-xt, .fa-xb) are .fa-f too: their rules come after, so they win.
export const ART_CSS = grids.map((g, i) => `.fa-g${i} .fa-f:empty::before{content:${str(g.fld)}}\n.fa-g${i} .fa-m:empty::before{content:${str(g.text)}}\n`
  + (g.up ? `.fa-g${i} .fa-xt:empty::before{content:${str(g.up)}}\n.fa-g${i} .fa-xb:empty::before{content:${str(g.down)}}\n` : '')).join('')
export const ART_URL = `/foot-art.css?v=${createHash('sha1').update(ART_CSS).digest('hex').slice(0, 8)}`
