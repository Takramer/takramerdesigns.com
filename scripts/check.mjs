// The house rules a build can't see, checked: npm run check (after npm run build).
//   node scripts/check.mjs            check src and dist
//   node scripts/check.mjs --self-test
// Copy, read from the built pages as a reader gets them (dist/**/*.html, scripts and styles cut):
//   dash     no em or en dash; use a period, colon, comma or "to"
//   buzz     none of the banned words (list below)
//   count    page titles, h1s, ledes, intros and meta descriptions never count the work
//            ("Ten projects", "15 marks"); filter buttons and results inside a case may
//   voice    third person: no "I", "my", "me" in a title, h1, lede or meta description
// Styles, read from src/**/*.css and .astro style blocks. The system's values are listed here; a new
// one fails until it is added on purpose (the review decides, not the build):
//   radius   border-radius values
//   colour   hex colours (tokens live in :root; a new colour belongs there first)
//   depth    box-shadow, text-shadow, drop-shadow and gradient uses, per file, may not grow
import fs from 'node:fs'
import path from 'node:path'

const BUZZ = ['delve', 'testament', 'seamless', 'seamlessly', 'elevate', 'tapestry', 'craftsmanship', 'reimagined', 'beacon', 'synergy', 'holistic', 'cutting-edge', 'realm', 'unleash', 'game-changer']
const RADII = new Set(['0', '2px', '3px', '12px', '16px', '20px', '22px', '28px', '50%', '999px', 'inherit'])
const COLOURS = new Set(['#000', '#FFF', '#FFFFFF', '#F6F6F3', '#EEECE7', '#ECEAE6', '#CFCBC4', '#E6E6E6', '#B3B1AC', '#B0B0B0', '#9A9A9A', '#6D6B67', '#504E4A', '#141414', '#EF5714', '#046B60', '#76021B', '#7A3518', '#5C2647', '#2F2658', '#1D1B3C', '#FFF7E1'])
// ponytail: per-file counts from 11 December 2026; moving a rule between files means editing this
// table, which is the point: depth is a choice someone signs off.
const DEPTH = { 'src/styles/glass.css': 29, 'src/styles/site.css': 24, 'src/components/foot/Flow.astro': 8, 'src/pages/logos.astro': 5, 'src/components/foot/FootAscii.astro': 4, 'src/components/Zine.astro': 3, 'src/pages/style.astro': 3 }
const DEPTH_DEFAULT = 2

const NUM = String.raw`\b(\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|dozens?|hundreds?)\b`
const WORK = String.raw`(projects?|marks?|logos?|cases?|case studies|studies|pieces|websites?|sites?|one-offs?|clients?|brands?|identities|campaigns?|works?)\b`
const COUNT = new RegExp(`${NUM}(\\s+[\\w-]+){0,2}\\s+${WORK}`, 'i')
const FIRST = /(^|[^\w'’])(I|[Mm]y|[Mm]e|I'm|I’m|I've|I’ve)(?=[^\w'’]|$)/

const walk = (d, ok, out = []) => {
  if (!fs.existsSync(d)) return out
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f)
    if (p.startsWith(path.join('src', 'assets')) || p === path.join('dist', 'websites')) continue // other people's sites, shown as they are
    if (fs.statSync(p).isDirectory()) walk(p, ok, out)
    else if (ok(f)) out.push(p)
  }
  return out
}
const decode = (s) => s.replace(/&mdash;|&#8212;|&#x2014;/gi, '—').replace(/&ndash;|&#8211;|&#x2013;/gi, '–').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;|&#160;/g, ' ')
// Struck-out text (<s>, <del>) is a shown "don't", as on /style, so it is left out.
const text = (html) => decode(html.replace(/<(script|style|svg|template|noscript|s|del)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ')

// Primary copy: what a reader or a search result meets first on a page.
export function primary(html) {
  const out = []
  const meta = (n) => [...html.matchAll(new RegExp(`<meta[^>]+(?:name|property)="${n}"[^>]*content="([^"]*)"`, 'gi'))].map((m) => m[1])
  out.push(...meta('description'), ...meta('og:description'))
  for (const m of html.matchAll(/<title>([\s\S]*?)<\/title>/gi)) out.push(m[1])
  for (const m of html.matchAll(/<(h1|p|div)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    if (m[1] === 'h1' || /class="[^"]*\b(lede|intro-line|intro)\b/.test(m[2])) out.push(m[3])
  }
  return out.map((s) => text(s).trim()).filter(Boolean)
}

export function copyFaults(html) {
  const f = [], t = text(html)
  for (const m of t.matchAll(/.{0,30}[—–].{0,30}/g)) f.push(`dash: "${m[0].trim()}"`)
  for (const w of BUZZ) for (const m of t.matchAll(new RegExp(`.{0,30}\\b${w}\\b.{0,30}`, 'gi'))) f.push(`buzz: "${m[0].trim()}"`)
  for (const p of primary(html)) {
    if (COUNT.test(p)) f.push(`count: "${p.slice(0, 90)}"`)
    if (FIRST.test(p)) f.push(`voice: "${p.slice(0, 90)}"`)
  }
  return f
}

export function styleFaults(file, src) {
  const f = []
  for (const m of src.matchAll(/border-radius:\s*([^;}"\n]+)/g)) {
    const v = m[1].trim()
    if (/[\\(]/.test(v)) continue // a regex or a calc in a script, not a declared radius
    for (const part of v.split(/\s+/)) if (!RADII.has(part)) f.push(`radius ${part} (system: ${[...RADII].join(', ')})`)
  }
  for (const m of src.matchAll(/#[0-9A-Fa-f]{3,8}\b/g)) {
    const before = src.slice(Math.max(0, m.index - 6), m.index)
    if (/href=["']?$|url\(["']?$|&$/.test(before)) continue // a link target or an entity such as &#8212;
    if (!COLOURS.has(m[0].toUpperCase())) f.push(`colour ${m[0]} is not in the palette; use a token from :root`)
  }
  const depth = (src.match(/(box-shadow|text-shadow|drop-shadow|-gradient)\s*[:(]/g) || []).length
  const cap = DEPTH[file] ?? DEPTH_DEFAULT
  if (depth > cap) f.push(`depth: ${depth} shadows and gradients, the file allows ${cap}`)
  return f
}

function selfTest() {
  const bad = '<title>Ten projects by Thomas</title><h1>My work — seamless</h1><p class="lede">Fifteen marks drawn</p>'
  const k = copyFaults(bad).map((s) => s.split(':')[0]).sort().join(',')
  if (k !== 'buzz,count,count,dash,voice') throw new Error('copy faults missed: ' + k)
  if (copyFaults('<title>Projects in brand and product</title><h1>Thomas Kramer</h1><button>All 12</button>').length) throw new Error('clean copy flagged')
  if (styleFaults('x.css', '.a { border-radius: 7px; color: #123456 }').length !== 2) throw new Error('style faults missed')
  if (styleFaults('x.css', '.a { border-radius: 999px; color: #141414; background: url(#a) }').length) throw new Error('clean style flagged')
  console.log('check: self-test passed')
}

if (process.argv.includes('--self-test')) { selfTest(); process.exit(0) }
if (!fs.existsSync('dist/index.html')) { console.error('check: no dist/index.html; run npm run build first'); process.exit(2) }
const faults = []
for (const p of walk('dist', (f) => f.endsWith('.html'))) for (const x of copyFaults(fs.readFileSync(p, 'utf8'))) faults.push(`${p}: ${x}`)
if (/<video\b/.test(fs.readFileSync('dist/one-offs.html', 'utf8'))) faults.push('dist/one-offs.html: a one-off never has a film (Thomas, 21 December)')
for (const p of walk('src', (f) => /\.(css|astro)$/.test(f))) {
  let s = fs.readFileSync(p, 'utf8')
  if (p.endsWith('.astro')) s = [...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n') + [...s.matchAll(/style=\{?[`"']([^`"']*)/g)].map((m) => m[1]).join('\n')
  for (const x of styleFaults(p.split(path.sep).join('/'), s)) faults.push(`${p}: ${x}`)
}
for (const f of faults) console.error(f)
console.log(faults.length ? `check: ${faults.length} fault(s)` : 'check: copy and styles pass')
process.exit(faults.length ? 1 : 0)
