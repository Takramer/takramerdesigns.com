// How long a visitor waits for a page, on a throttled line so a busy machine changes little: node scripts/load.mjs dist
//   node scripts/load.mjs <build-dir> [paths...] [--runs=5] [--view=phone] [--json=out.json]
// phone: 390 px, 1.6 Mbit/s, 150 ms, CPU 4x slower. laptop: 1440 px, 10 Mbit/s, 40 ms. Empty cache each run; medians, ms.
//   fcp first paint; lcp largest paint; film: first film on screen moves; tbt: main thread blocked; cls: layout shift
//   KB: everything fetched in the first 12 s, and the parts of it (text is brotli, as Cloudflare sends it)
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import http from 'node:http'
import zlib from 'node:zlib'
process.env.QA_MEDIA = '1'
const { playwright, fileFor } = await import(path.join(os.homedir(), '.claude/skills/deep-redesign/scripts/lib.mjs'))
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')))
const [dir, ...rest] = args.filter((a) => !a.startsWith('--'))
if (!dir) { console.error('usage: node scripts/load.mjs <build-dir> [paths...]'); process.exit(2) }
const pages = rest.length ? rest : ['/', '/work', '/projects/underline', '/websites/farhold', '/about'], RUNS = +(opt.runs ?? 5)
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2' }
const br = new Map()
const srv = http.createServer((q, r) => {
  const f = fileFor(path.resolve(dir), q.url); if (!f) { r.writeHead(404); return r.end() }
  const ext = path.extname(f), type = TYPE[ext] ?? 'application/octet-stream'
  if (['.html', '.js', '.css', '.svg'].includes(ext)) {
    if (!br.has(f)) br.set(f, zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }))
    const b = br.get(f); r.writeHead(200, { 'content-type': type, 'content-encoding': 'br', 'content-length': b.length }); return r.end(b)
  }
  const size = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? ''), a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : size - 1
  r.writeHead(m ? 206 : 200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': b - a + 1, ...(m && { 'content-range': `bytes ${a}-${b}/${size}` }) })
  fs.createReadStream(f, { start: a, end: b }).on('error', () => r.destroy()).pipe(r)
})
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok))
const base = `http://127.0.0.1:${srv.address().port}`
const browser = await (await playwright()).chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] })
const VIEWS = { phone: { w: 390, h: 844, dpr: 3, kbps: 1600, rtt: 150, cpu: 4 }, laptop: { w: 1440, h: 900, dpr: 2, kbps: 10000, rtt: 40, cpu: 1 } }
function probe() {
  const p = (window.__l = { fcp: 0, lcp: 0, el: '', cls: 0, tbt: 0, film: 0 })
  const on = (type, f) => new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({ type, buffered: true })
  on('paint', (e) => { if (e.name === 'first-contentful-paint') p.fcp = e.startTime })
  on('largest-contentful-paint', (e) => { p.lcp = e.startTime; p.el = `${e.element?.tagName ?? ''} ${(e.url || e.element?.className || '').toString().split('/').pop().slice(0, 40)}` })
  on('layout-shift', (e) => { if (!e.hadRecentInput) p.cls += e.value })
  on('longtask', (e) => { p.tbt += Math.max(0, e.duration - 50) })
  const look = () => { if (p.film) return; for (const v of document.querySelectorAll('video')) { const r = v.getBoundingClientRect(); if (v.currentTime > 0 && !v.paused && r.width && r.bottom > 0 && r.top < innerHeight) { p.film = performance.now(); return } } requestAnimationFrame(look) }
  requestAnimationFrame(look)
}
// --waterfall: one run, each file's start, end, priority and KB
if ('waterfall' in opt) {
  const V = VIEWS[opt.view ?? 'phone'], ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: V.dpr, isMobile: V.w < 600, hasTouch: V.w < 600 })
  const page = await ctx.newPage(), c = await ctx.newCDPSession(page), q = {}; let t0
  await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: V.rtt, downloadThroughput: V.kbps * 125, uploadThroughput: V.kbps * 60 }); await c.send('Emulation.setCPUThrottlingRate', { rate: V.cpu })
  c.on('Network.requestWillBeSent', (e) => { t0 ??= e.timestamp; q[e.requestId] = { u: e.request.url.replace(base, '').slice(0, 60), p: e.request.initialPriority, s: e.timestamp - t0, kb: 0 } })
  c.on('Network.responseReceived', (e) => { if (q[e.requestId]) q[e.requestId].r = e.timestamp - t0 })
  c.on('Network.dataReceived', (e) => { if (q[e.requestId]) { q[e.requestId].kb += e.encodedDataLength / 1024; q[e.requestId].e = e.timestamp - t0 } })
  c.on('Network.resourceChangedPriority', (e) => { if (q[e.requestId]) q[e.requestId].p += `>${e.newPriority}` })
  await page.addInitScript(probe); await page.goto(base + pages[0], { waitUntil: 'commit' }); await page.waitForTimeout(6000)
  for (const r of Object.values(q)) console.log([r.s, r.r, r.e].map((x) => (x == null ? '-' : Math.round(x * 1000) + '').padStart(6)).join(''), String(Math.round(r.kb)).padStart(5), (r.p ?? '').padEnd(16), r.u)
  console.log(await page.evaluate(() => window.__l)); process.exit(0)
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1], rows = []
for (const [view, V] of Object.entries(VIEWS).filter(([v]) => !opt.view || v === opt.view)) for (const pg of pages) {
  const runs = []
  for (let i = 0; i < RUNS; i++) {
    const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: V.dpr, isMobile: view === 'phone', hasTouch: view === 'phone' })
    const page = await ctx.newPage(), c = await ctx.newCDPSession(page), kb = {}, type = {}, files = {}
    await c.send('Network.enable'); await c.send('Network.setCacheDisabled', { cacheDisabled: false })
    await c.send('Network.emulateNetworkConditions', { offline: false, latency: V.rtt, downloadThroughput: V.kbps * 125, uploadThroughput: V.kbps * 60 })
    await c.send('Emulation.setCPUThrottlingRate', { rate: V.cpu })
    c.on('Network.responseReceived', (e) => { type[e.requestId] = [e.type, e.response.url.replace(base, '')] })
    c.on('Network.dataReceived', (e) => { const [t, u] = type[e.requestId] ?? ['Other', '?']; kb[t] = (kb[t] ?? 0) + e.encodedDataLength / 1024; files[u] = (files[u] ?? 0) + e.encodedDataLength / 1024 })
    c.on('Network.loadingFinished', (e) => { if (type[e.requestId]?.[0] === 'Document' && !kb.Document) kb.Document = e.encodedDataLength / 1024 })
    await page.addInitScript(probe)
    await page.goto(base + pg, { waitUntil: 'commit' }); await page.waitForTimeout(12000)
    runs.push({ ...(await page.evaluate(() => window.__l)), kb, files }); await ctx.close()
  }
  const m = (k) => med(runs.map((r) => r[k])), part = (k) => Math.round(med(runs.map((r) => r.kb[k] ?? 0)))
  const row = { view, page: pg, fcp: m('fcp'), lcp: m('lcp'), film: m('film'), tbt: m('tbt'), cls: +m('cls').toFixed(3), kb: Math.round(med(runs.map((r) => Object.values(r.kb).reduce((a, b) => a + b, 0)))), doc: part('Document'), css: part('Stylesheet'), js: part('Script'), font: part('Font'), img: part('Image'), media: part('Media'), spread: Math.round(Math.max(...runs.map((r) => r.lcp)) - Math.min(...runs.map((r) => r.lcp))), el: runs[0].el, files: Object.entries(runs[0].files).sort((a, b) => b[1] - a[1]).map(([u, k]) => [u, Math.round(k)]) }
  for (const k of ['fcp', 'lcp', 'film', 'tbt']) row[k] = Math.round(row[k])
  rows.push(row)
  const cols = ['view', 'page', 'fcp', 'lcp', 'spread', 'film', 'tbt', 'cls', 'kb', 'doc', 'css', 'js', 'font', 'img', 'media', 'el']
  const line = (f) => cols.map((k, i) => String(f(k)).padEnd(i === 1 ? 20 : 7)).join('')
  if (rows.length === 1) console.log(line((k) => k)); console.log(line((k) => row[k]))
}
if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(rows, null, 1))
await browser.close(); process.exit(0)
