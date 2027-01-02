// Two reader states a build can't see, on every page in the sitemap: npm run qa (after a build).
//   node scripts/states.mjs dist [paths...]      node scripts/states.mjs dist --update
//   no-script  with JavaScript off, no new <button> shows: every button here needs the script, so
//              one that shows does nothing. Hide it with CSS keyed on html.js, not the hidden
//              attribute alone (.clip-btn sets display, which beats [hidden]).
//              ponytail: a ratchet. states-baseline.json holds the dead buttons already live on
//              11 December (film Pause buttons, /logos, /style, Praxis), per page and class; a count
//              may only fall. Fix those, then run --update so the floor drops with them.
//   reduced    under prefers-reduced-motion nothing plays by itself, so no visible control may offer
//              to Pause; it reads Play, or it is not there.
// Both came from the 11 December agent-text audit: two of three runs on the Good Word sphere's
// Pause control broke one or the other.
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
const S = path.join(os.homedir(), '.claude/skills/deep-redesign/scripts/lib.mjs')
const { playwright, target, finish } = await import(S)

const BASE = new URL('./states-baseline.json', import.meta.url), floor = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {}
const seen = {}
const { base, pages, close, opts } = await target('usage: node scripts/states.mjs <url|build-dir> [paths...]')
const { chromium } = await playwright()
const browser = await chromium.launch(), fails = []
const shown = (page, sel) => page.$$eval(sel, (els) => els.filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 1)
  .map((e) => ({ cls: String(e.className).split(/\s+/)[0] || 'button', name: (e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 40) })))
for (const [state, opts] of [['no-script', { javaScriptEnabled: false }], ['reduced', { reducedMotion: 'reduce' }]]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts }), page = await ctx.newPage()
  for (const p of pages) {
    try { await page.goto(base + p, { waitUntil: 'load' }) } catch { fails.push(`${state} ${p}: did not load`); continue }
    if (state === 'reduced') { await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(300) }
    const btns = await shown(page, 'button')
    if (state === 'reduced') { for (const b of btns.filter((b) => /^pause/i.test(b.name))) fails.push(`reduced  ${p}  .${b.cls} "${b.name}" offers Pause while nothing should move`); continue }
    const n = {}
    for (const b of btns) n[b.cls] = (n[b.cls] || 0) + 1
    for (const [cls, k] of Object.entries(n)) {
      seen[`${p} ${cls}`] = k
      if (k > (floor[`${p} ${cls}`] || 0)) fails.push(`no-script  ${p}  ${k} visible .${cls} button(s), the floor is ${floor[`${p} ${cls}`] || 0}: ${btns.filter((b) => b.cls === cls).map((b) => `"${b.name}"`).join(', ')}`)
    }
  }
  await ctx.close()
}
await browser.close(); close()
if (opts.update) { fs.writeFileSync(BASE, JSON.stringify(seen, null, 1) + '\n'); console.log(`states: floor written, ${Object.keys(seen).length} page and class pairs`); process.exit(0) }
finish(fails, `states: no dead buttons without script and no Pause under reduced motion on ${pages.length} pages.`)
