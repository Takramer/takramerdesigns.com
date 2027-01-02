// Zero-pixel check between two builds: every page at 390, 768 and 1440, motion reduced, full page.
//   node scripts/pixdiff.mjs <before-dist> <after-dist> [page ...]   (pages: /, /logos, ...; default all)
// Both builds get the same frozen clock, the same seeded Math.random and no network past localhost
// (no analytics, weather or usage feed), so a pixel that differs is one the change moved.
// Exits 1 on any difference; writes before/after/diff PNGs for each to /tmp/pixdiff.
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import os from 'node:os'

const QA = path.join(os.homedir(), '.claude/skills/deep-redesign/scripts')
const { fileFor } = await import(path.join(QA, 'lib.mjs'))
const { chromium } = createRequire(path.join(QA, 'x.js'))('playwright')
const sharp = (await import('sharp')).default

const [A, B, ...only] = process.argv.slice(2)
const WIDTHS = (process.env.WIDTHS || '390,768,1440').split(',').map(Number)
const OUT = '/tmp/pixdiff'
fs.mkdirSync(OUT, { recursive: true })
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.pdf': 'application/pdf' }
const serve = (dir) => new Promise((res) => {
  const s = http.createServer((q, r) => {
    const f = fileFor(dir, q.url) || fileFor(dir, '/404')
    r.writeHead(fileFor(dir, q.url) ? 200 : 404, { 'content-type': TYPES[path.extname(f).toLowerCase()] ?? 'application/octet-stream' })
    fs.createReadStream(f).pipe(r)
  }).listen(0, '127.0.0.1', () => res(`http://127.0.0.1:${s.address().port}`))
})

const pages = only.length ? only : fs.readdirSync(B, { recursive: true })
  .filter((f) => f.endsWith('.html') && !f.startsWith('_astro'))
  .map((f) => '/' + f.replace(/\.html$/, '').replace(/(^|\/)index$/, ''))
  .sort()
const [ua, ub] = [await serve(path.resolve(A)), await serve(path.resolve(B))]
const browser = await chromium.launch()

async function shot(base, page, w) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1 })
  await ctx.route((u) => !u.href.startsWith(base), (r) => r.abort())
  const p = await ctx.newPage()
  await p.clock.setFixedTime(new Date('2026-12-03T15:00:00-05:00'))
  // The footer's and Contact's WebGL skies add fresh grain every frame: both builds draw their CSS fallback.
  await p.addInitScript(() => {
    let s = 7; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    const gc = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : gc.call(this, t, ...a) }
  })
  await p.goto(base + page, { waitUntil: 'load' })
  // Walk down so every lazy image loads, then back to the top.
  await p.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)) }
    scrollTo(0, 0)
    // ponytail: a lazy image scrolled past too fast may never start; 5 s cap, both builds alike.
    await Promise.race([Promise.all([...document.images].map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r }))), new Promise((r) => setTimeout(r, 5000))])
    await document.fonts.ready
  })
  await p.waitForTimeout(400)
  const png = await p.screenshot({ fullPage: true, animations: 'disabled' })
  await ctx.close()
  return png
}

const raw = async (png) => sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
let bad = 0
for (const page of pages) {
  for (const w of WIDTHS) {
    const [a, b] = [await shot(ua, page, w), await shot(ub, page, w)]
    const [x, y] = [await raw(a), await raw(b)]
    let n = 0
    const sameSize = x.info.width === y.info.width && x.info.height === y.info.height
    if (sameSize) for (let i = 0; i < x.data.length; i += 4) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) n++
    const tag = `${page === '/' ? 'home' : page.slice(1).replace(/\//g, '_')}@${w}`
    if (sameSize && !n) { console.log(`same  ${tag}`); continue }
    bad++
    console.log(`DIFF  ${tag}: ${sameSize ? `${n} px` : `size ${x.info.width}x${x.info.height} vs ${y.info.width}x${y.info.height}`}`)
    fs.writeFileSync(`${OUT}/${tag}.before.png`, a); fs.writeFileSync(`${OUT}/${tag}.after.png`, b)
    if (sameSize) {
      const d = Buffer.from(y.data)
      for (let i = 0; i < d.length; i += 4) { const hit = x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]; d[i] = hit ? 255 : d[i] >> 2; d[i + 1] = hit ? 0 : d[i + 1] >> 2; d[i + 2] = hit ? 0 : d[i + 2] >> 2 }
      await sharp(d, { raw: y.info }).png().toFile(`${OUT}/${tag}.diff.png`)
    }
  }
}
await browser.close()
console.log(`\n${pages.length} pages x ${WIDTHS.length} widths: ${bad ? `${bad} differ (see ${OUT})` : 'zero changed pixels'}`)
process.exit(bad ? 1 : 0)
