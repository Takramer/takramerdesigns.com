// Draft alt text for site images with a free NVIDIA vision model. Drafts only:
// it writes a review file beside the current alt and never edits src/data.
//
//   node --env-file=../../nydex/.env.local scripts/alt-draft.mjs --changed
//   node --env-file=../../nydex/.env.local scripts/alt-draft.mjs nydex/mock/n3-scan.png one-offs/67.jpg
//
// --changed: every image under src/assets that differs from origin/main, untracked
// ones included. A replaced image with its old alt is the case this exists for.
// Paths are relative to src/assets. Output: ../.scratch/alt-drafts.md (takd/, not
// the site repo, so nothing here can ship).
//
// Env: NYDEX_MODEL_KEY or NVIDIA_API_KEY (an nvapi- key). ALT_MODEL overrides the model.
// gemma-4-31b-it (free endpoint) read every figure right on a 3-image test, about 10s each;
// nemotron-3.5-super-vl returned empty replies (19 November).
// NVIDIA's free tier records inputs and may train on them: these are portfolio
// images already public on takramerdesigns.com, so that costs nothing here.
//
// Not wired into the build on purpose: a network call would make Cloudflare builds
// flaky, and alt text a model wrote unreviewed would go live.

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import sharp from 'sharp'

const ROOT = join(import.meta.dirname, '..')
const ASSETS = join(ROOT, 'src/assets')
const OUT = join(ROOT, '../.scratch/alt-drafts.md')
const MODEL = process.env.ALT_MODEL || 'google/gemma-4-31b-it'
const KEY = process.env.NYDEX_MODEL_KEY || process.env.NVIDIA_API_KEY
const IMG = /\.(png|jpe?g|webp)$/i

// House style, taken from the alts Thomas wrote in src/data/projects.ts.
const SYSTEM = `You write alt text for a designer's portfolio site. One sentence, under 300 characters.
Rules:
- Start with what it is and where: "Nydex’s Backtests view in Safari on a MacBook", "Niner Times cover", "Event poster".
- Name the visible headline and the few figures or labels that carry the point, exactly as printed.
- Plain words. No "image of", "picture of", "screenshot of". No praise: never "sleek", "modern", "vibrant", "stunning".
- Text set in capitals goes in sentence case. Leave out issue numbers, dates, URLs and page numbers unless they carry the point.
- Do not guess what you cannot read. If small text is blurry or tiny, describe it in general words ("a list of sample transactions") and name none of its entries.
- Name toys and builds as what they are: a LEGO figure is a minifigure, a model built from bricks is brick-built.
- If the image says sample, preview or fake prices, say so.
Reply with the alt text only, no quotes.
Examples:
Nydex’s Tax / Records view in Safari on a MacBook, with ten sample paper trades: an estimated total tax of $372.18 for a single filer in North Carolina, with the federal breakdown and the state summary
University Recreation entry sign reading Must Tap to Enter, with hands holding a phone and a student ID card for Norm the Niner, on teal.`

// Current alt and a context hint (title or caption) for an asset path.
const PROJECTS = readFileSync(join(ROOT, 'src/data/projects.ts'), 'utf8')
const ONE_OFFS = JSON.parse(readFileSync(join(ROOT, 'src/data/one-offs.json'), 'utf8'))
export function current(rel, projects = PROJECTS, oneOffs = ONE_OFFS) {
  if (rel.startsWith('one-offs/')) {
    const p = oneOffs.find((o) => o.file === rel.slice(9))
    return p ? { alt: p.alt, hint: `${p.title} (${p.type})` } : null
  }
  // ponytail: text search, not a TS parse. The first alt after the path is its own,
  // for a thumb and for a shot; a caption before the path is the plate's.
  const at = projects.indexOf(`'${rel}'`)
  if (at < 0) return null
  const alt = projects.slice(at).match(/alt: '((?:[^'\\]|\\.)*)'/)?.[1]
  const hint = projects.slice(Math.max(0, at - 400), at).match(/caption: '((?:[^'\\]|\\.)*)'[^']*$/)?.[1]
  return alt ? { alt, hint } : null
}

function changed() {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).split('\n')
  const files = [
    ...git('diff', '--name-only', 'origin/main', '--', 'src/assets'),
    ...git('ls-files', '--others', '--exclude-standard', 'src/assets'),
  ]
  return [...new Set(files)].filter((f) => IMG.test(f) && existsSync(join(ROOT, f))).map((f) => f.slice('src/assets/'.length))
}

async function draft(rel, hint) {
  // 1280px is enough to read UI text; full-size PNGs would blow the request size.
  const jpg = await sharp(join(ASSETS, rel)).resize(1280, 1280, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer()
  const text = hint ? `Context from the site: ${hint}. Write the alt text.` : 'Write the alt text.'
  const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      max_tokens: 400,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: [{ type: 'text', text }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${jpg.toString('base64')}` } }] },
      ],
    }),
    signal: AbortSignal.timeout(90_000),
  })
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`)
  const out = (await res.json()).choices?.[0]?.message?.content || ''
  // Reasoning models may prefix a <think> block; keep only the answer.
  return out.replace(/<think>[\s\S]*?<\/think>/g, '').trim().replace(/^["“]|["”]$/g, '')
}

function selfCheck() {
  const ts = `{ caption: 'Backtest', shots: [{ src: 'a/b.png', alt: 'Two’s alt, \\'quoted\\'' }] },\n    thumb: 'thumbs/x.jpg',\n    alt: 'Hero alt',`
  const oo = [{ file: '1.jpg', title: 'T', type: 'Poster', alt: 'Poster alt' }]
  assert.ok(current('a/b.png', ts, oo)?.alt === "Two’s alt, \\'quoted\\'", 'shot alt')
  assert.ok(current('a/b.png', ts, oo)?.hint === 'Backtest', 'caption hint')
  assert.ok(current('thumbs/x.jpg', ts, oo)?.alt === 'Hero alt', 'thumb alt')
  assert.ok(current('one-offs/1.jpg', ts, oo)?.hint === 'T (Poster)', 'one-off')
  assert.ok(current('missing.png', ts, oo) === null, 'missing')
  console.log('alt-draft self-check: 5 passed')
}

const args = process.argv.slice(2)
if (args[0] === '--check') selfCheck()
else {
  const files = args[0] === '--changed' ? changed() : args
  if (!files.length) throw new Error('No images. Pass paths under src/assets, or --changed.')
  if (!KEY) throw new Error('No key. Run with --env-file=../../nydex/.env.local, or set NVIDIA_API_KEY.')
  const rows = []
  for (const rel of files) {
    const now = current(rel)
    let text
    try { text = await draft(rel, now?.hint) } catch (e) { text = `(failed: ${e.message})` }
    console.log(`${rel}\n  now:   ${now?.alt ?? '(none found)'}\n  draft: ${text}\n`)
    rows.push(`## ${rel}\n\n**Now:** ${now?.alt ?? '(none found in projects.ts or one-offs.json)'}\n\n**Draft:** ${text}\n`)
  }
  // Merge by image: a rerun on a few paths replaces their sections and keeps the rest.
  const kept = existsSync(OUT) ? readFileSync(OUT, 'utf8').split(/^(?=## )/m).slice(1).filter((s) => !files.includes(s.slice(3, s.indexOf('\n')))) : []
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, `# Alt-text drafts\n\n${MODEL}, last run ${new Date().toISOString().slice(0, 10)}. Drafts, not edits: copy what holds into src/data by hand.\n\n${[...rows.map((r) => r + '\n'), ...kept].join('')}`)
  console.log(`Wrote ${OUT}`)
}
