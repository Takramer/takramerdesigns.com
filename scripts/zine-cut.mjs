// Cuts the Paula Scher zine renders (200 dpi, printer's marks on) into page faces and flat spreads.
// Run from site/: node scripts/zine-cut.mjs. Exits 1 if a crop mark or an output size is off.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const RAW = '.scratch/studies/raw/zine'
const OUT = 'src/assets/studies/zine'
const TOP = 58, H = 1700 // trim box: 21 pt in from each edge at 2.7778 px per pt

// Vertical crop marks, measured once by pixel scan (spec §7). The script re-finds them and checks.
const MARKS = {
  1: [58, 1158], 2: [58, 1158, 2258], 3: [58, 1158, 2258], 4: [58, 1158, 2258],
  5: [58, 1158, 2233, 3283], 6: [58, 1108, 2183, 3283],
  7: [58, 1158, 2258], 8: [58, 1158, 2258], 9: [58, 1158, 2258], 10: [58, 1158, 2258], 11: [58, 1158],
}
// page name, file, left, width
const PAGES = [
  ['cover', 1, 58, 1100], ['ifc', 2, 58, 1100], ['title', 2, 1158, 1100],
  ['02', 3, 58, 1100], ['03', 3, 1158, 1100], ['04', 4, 58, 1100], ['05', 4, 1158, 1100],
  ['06', 5, 58, 1100], ['07', 5, 1158, 1075], ['08', 5, 2233, 1050],
  ['09', 6, 58, 1050], ['10', 6, 1108, 1075], ['11', 6, 2183, 1100],
  ['12', 7, 58, 1100], ['13', 7, 1158, 1100], ['14', 8, 58, 1100], ['15', 8, 1158, 1100],
  ['16', 9, 58, 1100], ['17', 9, 1158, 1100], ['18', 10, 58, 1100], ['ibc', 10, 1158, 1100],
  ['back', 11, 58, 1100],
]

const file = (n) => `${RAW}/p-${String(n).padStart(2, '0')}.jpg`
let bad = 0
const fail = (m) => { console.error('FAIL', m); bad++ }

async function marks(n) {
  const { data, info } = await sharp(file(n)).greyscale().raw().toBuffer({ resolveWithObject: true })
  const xs = []
  for (let x = 0; x < info.width; x++) {
    let c = 0
    for (let y = 0; y < 30; y++) if (data[y * info.width + x] < 110) c++
    if (c > 20) xs.push(x)
  }
  return xs
}

// Where two faces meet on an inner mark, the render blends the 2 px either side of the fold, so a face
// carries a hairline of its neighbour's ink (page 11's yellow on page 10). Faces drop those columns at
// each inner edge and repeat their own last clean column instead; trim edges and spreads stay as cut.
const FOLD = 2
async function cut(n, left, width, out, face = false) {
  const k = MARKS[n], l = face && left !== k[0] ? FOLD : 0, r = face && left + width !== k.at(-1) ? FOLD : 0
  await sharp(file(n)).extract({ left: left + l, top: TOP, width: width - l - r, height: H })
    .extend({ left: l, right: r, extendWith: 'copy' })
    .jpeg({ quality: 92, mozjpeg: true }).toFile(out)
  const m = await sharp(out).metadata()
  if (m.width !== width || m.height !== H) fail(`${out} is ${m.width} by ${m.height}, want ${width} by ${H}`)
}

mkdirSync(`${OUT}/pages`, { recursive: true })
mkdirSync(`${OUT}/spreads`, { recursive: true })

for (const [n, want] of Object.entries(MARKS)) {
  const got = await marks(+n)
  if (got.length !== want.length || want.some((x, i) => Math.abs(got[i] - x) > 2)) fail(`p-${n} marks ${got} want ${want}`)
}
if (bad) process.exit(1)

for (const [name, n, left, width] of PAGES) await cut(n, left, width, `${OUT}/pages/${name}.jpg`, true)
for (const [n, m] of Object.entries(MARKS)) {
  await cut(+n, m[0], m.at(-1) - m[0], `${OUT}/spreads/${String(n).padStart(2, '0')}.jpg`)
}
// The page list must agree with the marks: every face starts on a mark and ends on the next.
for (const [name, n, left, width] of PAGES) {
  const m = MARKS[n], i = m.indexOf(left)
  if (i < 0 || m[i + 1] !== left + width) fail(`${name} does not sit between two marks`)
}
// No face may end in a column that differs from its own art just inside the fold (mean channel gap).
for (const [name, n, left, width] of PAGES) {
  const { data, info } = await sharp(`${OUT}/pages/${name}.jpg`).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const gap = (a, b) => { let s = 0; for (let y = 0; y < info.height; y++) for (let c = 0; c < 3; c++) s += Math.abs(data[(y * info.width + a) * 3 + c] - data[(y * info.width + b) * 3 + c]); return s / info.height / 3 }
  if (left !== MARKS[n][0] && gap(0, FOLD + 1) > 6) fail(`${name} left fold edge carries other ink`)
  if (left + width !== MARKS[n].at(-1) && gap(info.width - 1, info.width - FOLD - 2) > 6) fail(`${name} right fold edge carries other ink`)
}
if (bad) process.exit(1)
console.log(`ok: ${PAGES.length} faces, ${Object.keys(MARKS).length} spreads`)
