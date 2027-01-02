// Page weight per built page: HTML raw and brotli bytes, inline CSS bytes, stylesheet files,
// script requests (script tags with src, plus every module they import statically, followed down)
// and eager images. Exits 1 past the T1 targets.
//   node scripts/weight.mjs dist            table + targets
//   node scripts/weight.mjs dist --json     machine-readable rows
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative, dirname, resolve } from 'node:path'
import { brotliCompressSync } from 'node:zlib'

const root = process.argv[2] || 'dist'
const TARGET = { inlineCss: 15 * 1024, raw404: 25 * 1024, scripts: 3, eagerProjects: 6 }
// ponytail: the zine alone needs page-flip (52 KB); folded into the shared module every page would
// download it, so its page keeps a fourth request. That is its floor, not a miss.
const SCRIPT_FLOOR = { 'studies/paula-scher-zine.html': 4 }

const pages = []
;(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f)
    if (statSync(p).isDirectory()) { if (f !== '_astro') walk(p) }
    else if (f.endsWith('.html')) pages.push(p)
  }
})(root)

// A local module and everything it imports statically. Dynamic import() is left out: it loads later.
function moduleGraph(url, seen) {
  if (!url.startsWith('/') || seen.has(url)) return
  seen.add(url)
  const file = join(root, url.split('?')[0])
  if (!existsSync(file)) return
  const src = readFileSync(file, 'utf8')
  for (const m of src.matchAll(/(?:^|[;\s}])(?:import|export)\s*(?:[^'"();]*?\bfrom\s*)?["']([^"']+\.js)["']/g)) {
    moduleGraph('/' + relative(root, resolve(dirname(file), m[1])), seen)
  }
}

const rows = pages.sort().map((p) => {
  const html = readFileSync(p, 'utf8')
  const inlineCss = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].reduce((n, m) => n + Buffer.byteLength(m[1]), 0)
  const cssFiles = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].length
  const seen = new Set()
  let external = 0
  for (const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) {
    if (m[1].startsWith('/')) moduleGraph(m[1], seen)
    else external++
  }
  // Inline module scripts can import too.
  for (const m of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) {
    for (const i of m[1].matchAll(/(?:import|from)\s*["'](\/[^"']+)["']/g)) moduleGraph(i[1], seen)
  }
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0])
  return {
    page: relative(root, p),
    raw: Buffer.byteLength(html),
    br: brotliCompressSync(html).length,
    inlineCss,
    cssFiles,
    scripts: seen.size + external,
    imgs: imgs.length,
    // Eager means fetched at load: an <img> with no src or srcset yet (the wall's later frames) fetches nothing.
    eager: imgs.filter((t) => /\s(src|srcset)="/.test(t) && !/\bloading="lazy"/.test(t)).length,
  }
})

if (process.argv.includes('--json')) { console.log(JSON.stringify(rows, null, 1)); process.exit(0) }

const kb = (n) => (n / 1024).toFixed(1).padStart(6)
console.log('page'.padEnd(34) + '   raw KB    br KB  css KB  css files  scripts  eager/img')
for (const r of rows) {
  console.log(r.page.padEnd(34) + kb(r.raw) + '   ' + kb(r.br) + '  ' + kb(r.inlineCss) + String(r.cssFiles).padStart(10) + String(r.scripts).padStart(9) + `${r.eager}/${r.imgs}`.padStart(11))
}
const sum = (k) => rows.reduce((n, r) => n + r[k], 0)
console.log(`\n${rows.length} pages. HTML total ${kb(sum('raw'))} KB raw, ${kb(sum('br'))} KB brotli.`)

const fails = []
for (const r of rows) {
  if (r.inlineCss > TARGET.inlineCss) fails.push(`${r.page}: inline CSS ${r.inlineCss} > ${TARGET.inlineCss}`)
  if (r.scripts > (SCRIPT_FLOOR[r.page] ?? TARGET.scripts)) fails.push(`${r.page}: ${r.scripts} script requests > ${SCRIPT_FLOOR[r.page] ?? TARGET.scripts}`)
  if (r.page === '404.html' && r.raw > TARGET.raw404) fails.push(`404.html: ${r.raw} bytes > ${TARGET.raw404}`)
  if (r.page === 'projects.html' && r.eager > TARGET.eagerProjects) fails.push(`projects.html: ${r.eager} eager images > ${TARGET.eagerProjects}`)
}
if (fails.length) { console.log(`\nFAIL (${fails.length})\n  ` + fails.join('\n  ')); process.exit(1) }
console.log('\nPASS: every page inside the targets.')
