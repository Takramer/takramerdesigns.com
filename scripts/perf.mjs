// What a page costs while it sits, scrolls and follows the mouse: node scripts/perf.mjs dist (after a build).
//   node scripts/perf.mjs <url|build-dir> [paths...] [--views=1440x1,1440x2,390x3] [--off=films,glass] [--json=out.json] [--do=idle,move] [--plain]
//   node scripts/perf.mjs dist --check     exit 1 when a budget below is broken
// It drives a real browser with real mouse and wheel input and reads the browser's own trace. CPU time is counted
// per thread, so another program running at the same time does not add to it; frame times (gap, lag) do suffer from
// one, and mean something only on an idle machine.
//   main    ms of main-thread CPU for each second of the scene (1000 is a full thread)
//   gpu     the same for the GPU process: uploads, compositing, video frames
//   script  ms of script for each frame drawn; p95 of the same
//   long    tasks over 50 ms; lay/sty/pnt: layouts, style passes and paints a second
//   gl      WebGL draws a second; up: texture uploads a second; mp: millions of pixels those uploads carry a second
//   film    films playing, and how many of those lie outside the window
//   gap     p95 of the time between two frames; lag: p95 from a mouse event to the frame that shows it
// --off switches one suspect off, to get its real cost: films, glass (WebGL glass, its CSS stays), cursor (the glass's
// light that follows the mouse), grain, sky (the footer's and Contact's gradients), halo (text shadows on glass), blur.
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import http from 'node:http'
process.env.QA_MEDIA = '1' // the films are the point here
const { playwright, target, fileFor } = await import(path.join(os.homedir(), '.claude/skills/deep-redesign/scripts/lib.mjs'))

// Budgets for --check, on counts and CPU only, so they hold on a busy machine. Set 22 December 2026 (see the brief).
// Before the glass was reworked, Home and /work over a film at 1440 (1x) took 41 and 50 ms of script a frame, and Home drew
// 133 textures a second at rest. After, 1.1 and 1.4 ms, and 35. A budget leaves room for a slower machine.
const BUDGET = { script: 5, idleUploads: 80 }

const t = await target('usage: node scripts/perf.mjs <url|build-dir> [paths...]')
let { base, opts, dir } = t
const pages = process.argv.slice(3).some((a) => !a.startsWith('--')) ? t.pages : opts.check ? ['/', '/work', '/projects/underline'] : ['/', '/work', '/projects/underline', '/contact']
if (dir) { // lib.mjs serves no byte ranges, and a looping film asks for them, as it does from Cloudflare
  t.close()
  const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2' }
  const srv = http.createServer((q, r) => {
    const f = fileFor(dir, q.url); if (!f) { r.writeHead(404); return r.end() }
    const size = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? ''), a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : size - 1
    r.writeHead(m ? 206 : 200, { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': b - a + 1, ...(m && { 'content-range': `bytes ${a}-${b}/${size}` }) })
    fs.createReadStream(f, { start: a, end: b }).on('error', () => r.destroy()).pipe(r)
  })
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); srv.unref(); base = `http://127.0.0.1:${srv.address().port}`
}
const off = String(opts.off ?? '').split(',').filter(Boolean), only = opts.do ? String(opts.do).split(',') : opts.check ? ['idle', 'move', 'film', 'glass'] : null
const views = String(opts.views ?? (opts.check ? '1440x1' : '1440x1,1440x2,390x3')).split(',').map((v) => v.split('x').map(Number))
const SECS = +(opts.secs ?? 3)

const browser = await (await playwright()).chromium.launch({ channel: 'chromium', headless: !opts.headed, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] })

// Runs in the page before its own scripts.
function probe(off) {
  const c = (window.__p = { gl: 0, up: 0, px: 0, gaps: [], lags: [] })
  for (const G of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const d = G.prototype.drawArrays, u = G.prototype.texImage2D
    G.prototype.drawArrays = function (...a) { c.gl++; return d.apply(this, a) }
    G.prototype.texImage2D = function (...a) { const s = a.at(-1); if (s?.width) { c.up++; c.px += s.width * s.height } return u.apply(this, a) }
  }
  let last = 0
  const f = (now) => { if (last) c.gaps.push(now - last); last = now; requestAnimationFrame(f) }
  requestAnimationFrame(f)
  let waits = 0
  addEventListener('pointermove', (e) => { if (waits) return; waits = 1; const at = e.timeStamp; requestAnimationFrame(() => { const ch = new MessageChannel(); ch.port1.onmessage = () => { waits = 0; c.lags.push(performance.now() - at) }; ch.port2.postMessage(0) }) }, { capture: true, passive: true })
  const css = [], no = (k) => { HTMLCanvasElement.prototype.getContext = ((g) => function (t, ...a) { return t === k ? null : g.call(this, t, ...a) })(HTMLCanvasElement.prototype.getContext) }
  if (off.includes('films')) HTMLMediaElement.prototype.play = () => Promise.reject(new Error('off'))
  if (off.includes('glass')) no('webgl2')
  if (off.includes('sky')) no('webgl')
  if (off.includes('cursor')) { const add = window.addEventListener; window.addEventListener = function (n, fn, o) { if (n === 'pointermove' && /pointerType/.test(fn)) return; return add.call(this, n, fn, o) } }
  if (off.includes('grain')) css.push('.grain{display:none!important}')
  if (off.includes('halo')) css.push('*{text-shadow:none!important}.bar svg,.button svg,.clip-btn svg{filter:none!important}')
  if (off.includes('blur')) css.push('*,*::before,*::after{backdrop-filter:none!important}')
  if (css.length) addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: css.join('') })))
}

const p95 = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.95))] }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function trace(cdp, act) {
  const ev = [], on = (e) => { for (const x of e.value) ev.push(x) } // a spread push overflows the stack on a long trace
  cdp.on('Tracing.dataCollected', on)
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', '__metadata'], excludedCategories: ['*'] } })
  await act()
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r))
  await cdp.send('Tracing.end'); await done; cdp.off('Tracing.dataCollected', on)
  return ev
}
function read(ev, secs, pid) {
  const proc = {}, thr = {}
  for (const e of ev) if (e.ph === 'M') { if (e.name === 'process_name') proc[e.pid] = e.args.name; if (e.name === 'thread_name') thr[`${e.pid}:${e.tid}`] = e.args.name }
  const X = ev.filter((e) => e.ph === 'X'), th = (e) => thr[`${e.pid}:${e.tid}`]
  // The outermost task on a thread, so nothing is counted twice.
  const cpu = (keep) => { const by = {}; for (const e of X) if (keep(e)) (by[`${e.pid}:${e.tid}`] ??= []).push(e); let sum = 0; for (const l of Object.values(by)) { l.sort((a, b) => a.ts - b.ts || b.dur - a.dur); let end = -1; for (const e of l) if (e.ts >= end) { sum += (e.tdur ?? 0) / 1000; end = e.ts + e.dur } } return sum }
  const main = (e) => e.pid === pid && th(e) === 'CrRendererMain', M = X.filter(main), n = (k) => M.filter((e) => e.name === k).length
  const frames = M.filter((e) => e.name === 'FireAnimationFrame'), js = M.filter((e) => ['FireAnimationFrame', 'EventDispatch', 'TimerFire', 'FunctionCall'].includes(e.name)).sort((a, b) => a.ts - b.ts || b.dur - a.dur)
  // Script between one frame and the next, outermost calls only.
  const starts = M.filter((e) => e.name === 'Commit').map((e) => e.ts).sort((a, b) => a - b)
  const bins = Array.from({ length: starts.length + 1 }, () => 0); let end = -1, k = 0
  for (const e of js) if (e.ts >= end) { while (k < starts.length && starts[k] < e.ts) k++; bins[k] += (e.tdur ?? 0) / 1000; end = e.ts + e.dur }
  const r = (v, d = 0) => +v.toFixed(d)
  return {
    main: r(cpu(main) / secs), gpu: r(cpu((e) => /GPU/i.test(proc[e.pid] ?? '')) / secs), script: r(bins.reduce((a, b) => a + b, 0) / Math.max(1, bins.length), 2), script95: r(p95(bins), 2),
    long: M.filter((e) => /RunTask|ThreadControllerImpl/.test(e.name) && e.dur > 50000).length, lay: r(n('Layout') / secs), sty: r(n('UpdateLayoutTree') / secs), pnt: r(n('Paint') / secs), frames: r(frames.length / secs),
  }
}

const rows = []
for (const [w, dpr] of views) for (const p of pages) {
  const touch = w < 600, h = touch ? 844 : 900
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page)
  await page.addInitScript(probe, off)
  // Set both ways, never left to the Mac: with Reduce transparency on, Chrome gave the plain controls and no glass was measured (24 December).
  // --plain measures that version; without it, the glass most readers get.
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: opts.plain ? 'reduce' : 'no-preference' }] })
  await page.goto(base + p, { waitUntil: 'load' }); await wait(1500)
  const bc = await browser.newBrowserCDPSession()
  const go = async (y) => { await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y); await wait(900) }
  const sweep = async (x0, y0, x1, y1) => { const T = Date.now(); let i = 0; while (Date.now() - T < SECS * 1000) { const a = (Date.now() - T) / 700; await page.mouse.move(x0 + (x1 - x0) * (0.5 + 0.5 * Math.sin(a * 2.3)), y0 + (y1 - y0) * (0.5 + 0.5 * Math.cos(a * 1.7))); i++; await wait(6) } return i }
  const box = (sel) => page.evaluate((s) => { const r = [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()).find((r) => r.width > 4 && r.bottom > 0 && r.top < innerHeight); return r && [r.left, r.top, r.right, r.bottom] }, sel)
  const film = await page.evaluate(() => { const v = document.querySelector('main video, video'); return v ? Math.max(0, v.getBoundingClientRect().top + scrollY - 30) : 0 }) // a film right under the bar
  const foot = await page.evaluate(() => document.documentElement.scrollHeight)
  const SCENES = {
    idle: async () => { await wait(SECS * 1000) },
    move: () => sweep(w * 0.1, h * 0.2, w * 0.9, h * 0.9),
    scroll: async () => { const T = Date.now(); while (Date.now() - T < SECS * 1000) { await page.mouse.wheel(0, 40); await wait(12) } },
    film: () => sweep(w * 0.1, h * 0.2, w * 0.9, h * 0.9),
    glass: async () => { const b = await box('.bar nav > ul, .bar .menu, .bar .name') ?? [0, 0, w, 64]; await sweep(b[0], b[1], b[2], b[3]) },
    foot: () => sweep(w * 0.1, h * 0.1, w * 0.9, h * 0.9),
  }
  const at = { idle: 0, move: 0, scroll: 0, film, glass: film, foot }
  for (const [name, act] of Object.entries(SCENES)) {
    if (only && !only.includes(name)) continue
    if (touch && ['move', 'film', 'glass'].includes(name) && !(name === 'film')) continue
    await go(at[name]); if (!touch) await page.mouse.move(w / 2, h / 2); await wait(700)
    await page.evaluate(() => Object.assign(window.__p, { gl: 0, up: 0, px: 0, gaps: [], lags: [] }))
    const T = Date.now()
    const ev = await trace(bc, touch && name !== 'scroll' ? SCENES.idle : act)
    const secs = (Date.now() - T) / 1000, c = await page.evaluate(() => ({ ...window.__p, broken: [...document.querySelectorAll('video')].filter((v) => v.error && v.currentSrc).map((v) => `${v.currentSrc.split('/').pop()}: ${v.error.message}`), films: [...document.querySelectorAll('video')].filter((v) => !v.paused).map((v) => { const r = v.getBoundingClientRect(); return { file: v.currentSrc.split('/').pop(), w: v.videoWidth, shown: Math.round(r.width * devicePixelRatio), out: r.bottom <= 0 || r.top >= innerHeight } }) }))
    // The renderer that holds this page: the one that fired our animation frames.
    const n = {}; for (const e of ev) if (e.name === 'FireAnimationFrame') n[e.pid] = (n[e.pid] ?? 0) + 1
    const pid = +Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0]
    const row = { page: p, view: `${w}@${dpr}`, scene: name, off: off.join('+') || undefined, ...read(ev, secs, pid), gl: Math.round(c.gl / secs), up: Math.round(c.up / secs), mp: +(c.px / 1e6 / secs).toFixed(1), film: c.films.length, out: c.films.filter((f) => f.out).length, gap: Math.round(p95(c.gaps)), lag: Math.round(p95(c.lags)), files: c.films, broken: c.broken }
    rows.push(row)
    if (rows.length === 1) console.log(['page'.padEnd(20), 'view'.padEnd(7), 'scene'.padEnd(6), ...'main gpu script s95 long lay sty pnt gl up mp film gap lag'.split(' ').map((s) => s.padStart(6))].join(' '))
    console.log([p.padEnd(20), row.view.padEnd(7), name.padEnd(6), ...[row.main, row.gpu, row.script, row.script95, row.long, row.lay, row.sty, row.pnt, row.gl, row.up, row.mp, row.out ? `${row.film}-${row.out}` : row.film, row.gap, row.lag].map((s) => String(s).padStart(6))].join(' '))
  }
  await ctx.close()
}
await browser.close()
if (opts.json) fs.writeFileSync(opts.json, JSON.stringify(rows, null, 1))
if (opts.check) {
  const bad = rows.flatMap((r) => [
    r.script > BUDGET.script && `${r.page} ${r.scene}: ${r.script} ms of script a frame, over ${BUDGET.script}`,
    r.scene === 'idle' && r.up > BUDGET.idleUploads && `${r.page} idle: ${r.up} texture uploads a second, over ${BUDGET.idleUploads}`,
    ...r.broken.map((b) => `${r.page} ${r.scene}: a film stopped with an error, ${b}`),
  ]).filter(Boolean)
  if (!rows.some((r) => r.up > 0)) bad.push('no glass was drawn in any scene: WebGL2 did not start, so the figures mean nothing')
  // A 4:4:4 (or 4:2:2) film has no decoder on a graphics chip: Chrome decodes it on the processor. The byte after 'avcC' and its version is the profile.
  const clips = dir ? path.join(dir, 'clips') : null
  for (const f of clips && fs.existsSync(clips) ? fs.readdirSync(clips).filter((f) => f.endsWith('.mp4')) : []) {
    const b = fs.readFileSync(path.join(clips, f)), i = b.indexOf('avcC')
    if (i > 0 && [122, 244].includes(b[i + 5])) bad.push(`clips/${f}: H.264 profile ${b[i + 5]}, not 4:2:0. Encode it with format=yuv420p`)
  }
  console.log(bad.length ? `\nFAIL\n${bad.join('\n')}` : '\nPASS')
  process.exit(bad.length ? 1 : 0)
}
process.exit(0)
