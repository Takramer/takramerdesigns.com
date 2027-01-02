#!/usr/bin/env node
// Every share card (1200 x 630) that shows work, rebuilt from the site's own data (Thomas, 22 December: "All share cards
// also need updating"). A project, study, site or tool with a cover film shows that film's still, so card and page match;
// run it again after a cover changes. The home card, the logos sheet, the style guide and the tools with no film keep
// theirs: they show no cover.
//   node scripts/og.mjs             writes src/assets/og/*.png
//   node scripts/og.mjs farhold     only the cards named
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildSync } from 'esbuild'
const { chromium } = createRequire(path.join(os.homedir(), '.claude/skills/deep-redesign/scripts/x.js'))('playwright')
const S = path.resolve(import.meta.dirname, '..') + '/', A = S + 'src/assets/', TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'takd-og-'))
buildSync({ stdin: { contents: `export { PROJECTS, FLAGSHIPS, num } from './projects'; export { WEBSITES } from './websites'; export { DEVICE_FILM, BRAND_FILM } from './brand-films'; export { default as TOOLS } from './tools.json'`, resolveDir: S + 'src/data', loader: 'ts' }, bundle: true, format: 'esm', outfile: TMP + '/data.mjs', logLevel: 'error' })
const D = await import(pathToFileURL(TMP + '/data.mjs').href)
// studies.ts gathers its files with Vite's glob, which Node has not: read each study's slug and name straight from its file.
const STUDIES = fs.readdirSync(S + 'src/data/studies').map((f) => fs.readFileSync(S + 'src/data/studies/' + f, 'utf8')).map((t) => ({ slug: t.match(/slug: '([^']+)'/)?.[1], name: t.match(/\bname: '([^']+)'/)?.[1].replace(/\\u00a0/g, '\u00a0') }))
const FILM = { ...D.BRAND_FILM, ...D.DEVICE_FILM }
const logo = fs.readFileSync(A + 'takd-logo.svg', 'utf8').replace(/<\?xml[^>]*>/, '')
const file = (f) => pathToFileURL(path.isAbsolute(f) ? f : A + f).href
const plate = (f) => `<img class="shot" src="${file(f)}">`
const grid = (fs) => `<div class="grid">${fs.map((f) => `<img src="${file(f)}">`).join('')}</div>`
// A study's and a site's own line runs past a card, so each has a short one here.
const SHORT = {
  'megapack-sales-deck': 'A Tesla concept: the case against the peaker plant, in one deck.',
  'robinhood-live-activities': 'A concept: Live Activities and widgets in every size, on real market data.',
  'uber-widgets': 'A concept: book a repeat ride or order from a button that shows the price.',
  learnai: 'One panel for learning AI tools by building real projects.',
  '8x-life': 'A careers site that answers one candidate question per page.',
  advent: 'A 3D village square, then 25 drawers with a toy in each.',
  optimus: 'An unofficial launch site for Tesla’s robot, about the people it helps.',
  lego: 'An unofficial LEGO.com where the page itself is built from bricks.',
  farhold: 'A made‑up shipyard and its ship, modeled in Blender, built in three.js.',
}
execFileSync('sips', ['-s', 'format', 'png', '-Z', '1400', S + 'public/Thomas-Kramer-Product-Designer-Resume.pdf', '--out', TMP + '/resume.png'], { stdio: 'ignore' }) // a PDF's first page
const TERMS = [...fs.readFileSync(S + 'src/pages/terms-of-service.astro', 'utf8').matchAll(/<h2 id="[^"]+">([^<]+)<\/h2>/g)].map((m) => m[1])
const kind = (t) => t.includes('brand') && t.includes('product') ? 'Brand and product' : t.includes('brand') ? 'Brand' : 'Product'
// [file, name, line, footer, picture]
const CARDS = [
  ...D.PROJECTS.map((p) => [p.slug, p.name, p.claim, [`Case ${D.num(p.slug)}`, kind(p.tags)], plate(FILM[p.slug]?.pic ?? `thumbs/${p.slug}.jpg`)]),
  ...STUDIES.filter((s) => FILM[s.slug]).map((s) => [`page-${s.slug}`, s.name, SHORT[s.slug], ['Study'], plate(FILM[s.slug].pic)]),
  ...D.WEBSITES.map((w) => [`page-${w.slug}`, w.name, SHORT[w.slug], ['Website'], plate(FILM[w.slug]?.pic ?? w.file)]),
  ...D.TOOLS.tools.filter((t) => FILM[t.slug]).map((t) => [`tool-${t.slug}`, t.name, t.line, ['Tool'], plate(FILM[t.slug].pic)]),
  ['page-work', 'Work', 'All of my design work, from full products and brand systems to a single poster.', ['Index'], grid(D.FLAGSHIPS.map((s) => FILM[s].pic))],
  ['page-websites', 'Sites', 'Whole websites designed and built in code, each around one idea.', ['Index'], grid(['optimus', 'lego', 'farhold', '8x-life'].map((s) => FILM[s].pic))],
  ['page-one-offs', 'One‑offs', 'Print, slides, illustration and social pieces too small for a case study.', ['One‑offs'], `<div class="two">${['covers/polar-plunge.jpg', 'covers/spirit-of-joy.jpg'].map((f) => `<img src="${file(f)}">`).join('')}</div>`],
  ['page-contact', 'Let’s talk!', 'Email Thomas or download his resume. Open to full‑time design roles.', ['Contact'], `<div class="paper"><img src="${file(TMP + '/resume.png')}"></div>`],
  ['page-terms', 'Terms', 'The standard terms for design work by Thomas Kramer.', ['Terms of Service'], `<ol class="toc">${TERMS.map((t, i) => `<li><span>0${i + 1}</span>${t}</li>`).join('')}</ol>`],
]
for (const c of CARDS) if (!c[2]) throw new Error(`${c[0]} has no line: add it to SHORT`)

const css = `
@font-face { font-family: Endless; src: url(file://${S}public/fonts/Endless-Regular.woff2); }
@font-face { font-family: Geist; src: url(file://${S}public/fonts/Geist-Regular.woff2); }
@font-face { font-family: Geist Mono; src: url(file://${S}public/fonts/GeistMono-Mini.woff2); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: #F6F6F3; color: #141414; }
.logo svg { display: block; height: 30px; width: auto; fill: #141414; }
.side { position: absolute; left: 64px; top: 56px; bottom: 56px; width: 480px; display: flex; flex-direction: column; justify-content: space-between; }
h1 { font-family: Endless, Geist; font-weight: 400; letter-spacing: 0.01em; white-space: nowrap; line-height: 1; }
.nw { white-space: nowrap; } /* the last word and its point travel together */
.pt { display: inline-block; width: 0.146em; height: 0.146em; background: #EF5714; margin-left: 0.033em; }
.bang { display: inline-block; width: 0.146em; height: 0.685em; margin-left: 0.033em; background: #EF5714; clip-path: polygon(0.023em 0, 0.123em 0, 0.123em 0.474em, 0.073em 0.474em, 0.073em 0.539em, 0.146em 0.539em, 0.146em 0.685em, 0 0.685em, 0 0.539em, 0.073em 0.539em, 0.073em 0.474em, 0.023em 0.474em); }
.claim { margin-top: 24px; max-width: 16em; font: 400 26px/34px Geist; color: #504E4A; text-wrap: balance; }
.mono { font: 400 15px/1 'Geist Mono', Geist; color: #504E4A; letter-spacing: 0.02em; display: flex; gap: 20px; }
.shot, .grid, .two { position: absolute; right: 64px; top: 135px; width: 540px; height: 360px; object-fit: cover; object-position: 0 50%; } /* Underline's still is 1.6 wide: its words start at the left */
.grid { display: grid; grid-template: 1fr 1fr / 1fr 1fr; gap: 4px; }
.two { top: 56px; height: 518px; display: grid; grid-template-rows: 1fr 1fr; gap: 4px; }
.grid img:first-child:nth-last-child(3) { grid-column: 1 / -1; } /* three pictures leave no hole */
.grid img, .two img { width: 100%; height: 100%; min-height: 0; object-fit: cover; display: block; }
.two img:first-child { object-position: 50% 75%; } /* keeps the shirt's logo clear of the gap */
.paper { position: absolute; right: 64px; top: 56px; width: 540px; height: 574px; overflow: hidden; border: 1px solid #1414142E; border-bottom: 0; background: #fff; } .paper img { display: block; width: 100%; }
.toc { position: absolute; right: 64px; top: 110px; width: 540px; list-style: none; border-top: 1px solid #1414142E; }
.toc li { display: flex; gap: 24px; align-items: baseline; height: 51px; padding-top: 14px; border-bottom: 1px solid #1414142E; font: 400 22px/1 Geist; }
.toc span { font: 400 15px/1 'Geist Mono', Geist; color: #504E4A; width: 24px; }`

const only = process.argv.slice(2), out = process.env.OG_OUT ? path.resolve(process.env.OG_OUT) + '/' : A + 'og/'
const run = only.length ? CARDS.filter(([s]) => only.some((o) => s === o || s === `page-${o}` || s === `tool-${o}`)) : CARDS
if (!run.length) throw new Error('no card by that name')
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1200, height: 630 } })
for (const [slug, name, line, foot, art] of run) {
  const bang = name.endsWith('!')
  fs.writeFileSync(TMP + '/card.html', `<!doctype html><meta charset="utf-8"><style>${css}</style>${art}<div class="side"><div class="logo">${logo}</div><div><h1>${name.replace(/!$/, '').replace(/[^ ]+$/, '<span class="nw">$&')}<i class="${bang ? 'bang' : 'pt'}"></i></span></h1><p class="claim">${line.replace(/(\d+)-by-(\d+)/, '$1\u2011by\u2011$2')}</p></div><div class="mono">${[...foot, 'takramerdesigns.com'].map((t) => `<span>${t}</span>`).join('')}</div></div>`)
  await pg.goto(pathToFileURL(TMP + '/card.html').href)
  await pg.evaluate(async () => {
    await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode()))
    // The name takes the largest size, 88 px down to 52, that keeps it on one line; past that it wraps at 52.
    const h = document.querySelector('h1'), w = h.parentElement.clientWidth
    for (let s = 88; s >= 52; s -= 2) { h.style.fontSize = s + 'px'; if (h.scrollWidth <= w) return }
    h.style.whiteSpace = 'normal'; h.style.lineHeight = '1.05'
  })
  await pg.screenshot({ path: `${out}${slug}.png` })
}
await b.close(); fs.rmSync(TMP, { recursive: true })
console.log(`og: ${run.length} cards written to ${out}`)
