// A run-together name splits where its parts meet (Operations|HERO): a narrow column may break it
// there, never mid-word.
export const JOIN = /^(.*[a-z])([A-Z].*)$/

// I and L carry the font's widest side bearings, so a heading that opens on one hangs further (measured at 3x).
export const hang = (t: string) => ({ I: '--hang: -0.085em', L: '--hang: -0.055em' } as Record<string, string>)[t[0]]

// A fact breaks only between the items of its list (QA, 3 December: balance split "Linearity /
// Curve" and "University / Recreation"): an item's words, or a phrase's inside one ("and Framer build",
// "by Will Carpenter", "2025 to 2026"), are held together, as Home's roles are (terms() in index.astro);
// a hyphenated word is held by tidy() below.
// ponytail: no-break spaces, so an item wider than its cell would run out of it; the widest, 22
// characters, fits the narrowest cell (measured at 320, 3 December).
export const whole = (t: string) => {
  const u = t.split(/(?<=,) | (?=(?:and|by|with|who)[ \u00a0])/).map((x) => x.replace(/ /g, '\u00a0'))
  if (u.length > 1 && u.at(-1)!.length <= 4) u.splice(-2, 2, u.at(-2) + '\u00a0' + u.at(-1)) // "solo" and "code" never stand alone
  return u.join(' ')
}

// A paragraph's last line never holds one word alone (QA, 3 December: "brief." and "time." stood
// alone): its last break becomes a no-break space, and text-wrap: pretty does the rest where it runs.
// Two words, not three: a three-word tie left middle lines at 20% of the measure at 330 ("has no");
// two kept every last line at 18% or more and no middle line under 42% at 320 to 768, against 9% for
// pretty alone (measured, Chromium, 3 December).
export const keep = (t: string) => t.trim().replace(/ (\S+)$/, '\u00a0$1')
// A section heading keeps its last two words together only where they are 12 characters or fewer:
// longer pairs ("honest reading", "and education") are wider than the narrowest heading column, at
// 900 px, and the browser then broke the word itself (measured 5 December). "Two hard / resets" now
// reads "Two / hard resets".
// ponytail: a character count, not a measure; a new heading size means measuring again.
export const head = (t: string) => ((t.match(/\S+ \S+$/)?.[0].length ?? 99) <= 12 ? keep(t) : t)
// Their checks, at every build: a name held whole and a no-break space already there kept; the last two
// words held together, a no-break space already there kept.
if (whole('Concept, not\u00a0affiliated with\u00a0Robinhood') !== 'Concept, not\u00a0affiliated with\u00a0Robinhood' || whole('Procreate, Linearity Curve, front-end') !== 'Procreate, Linearity\u00a0Curve, front-end' || whole('Design, 3D, code') !== 'Design, 3D,\u00a0code') throw new Error('whole() in src/lib/text.ts')
if (keep(' calls behind a brief. ') !== 'calls behind a\u00a0brief.' || keep('no affiliation with\u00a0Robinhood.') !== 'no affiliation with\u00a0Robinhood.') throw new Error('keep() in src/lib/text.ts')

// Every page, once, after it renders (src/middleware.ts). A hyphenated word never breaks at its hyphen
// (QA, 5 December: "reduced- / motion", "re- / ran", "31- / degree") and a number never ends a line
// without its unit ("75 / ms"). Each such word sits in a span.nw (white-space: nowrap), not behind a
// word joiner (U+2060), which rode along into copied text and AI quotes ("Full-\u2060time", readers,
// 5 December). Only text between tags changes: never an attribute, a script, a style, a title or
// anything inside svg, pre or code.
// ponytail: a regex tokenizer, not a parser; it reads the HTML Astro writes (quoted attributes,
// raw-text elements closed by their own tag). A hand-written page with a bare ">" in an attribute
// would need a real parser (ultrahtml ships with Astro).
const TOKEN = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b[\s\S]*?<\/\1\s*>|<\/?[a-zA-Z][^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*>|[^<]+|</gi
const OUT = /^<(\/?)(svg|pre|code|math)\b/i
const HY = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu
const UNIT = /(\d) (?=(?:ms|px|pts?|KB|MB|GB|fps|min)\b)/g
// Endless carries no kerning for these pairs, so W, Y and T stand apart from the letter after them (critique,
// 21 December). The first letter gives back a share of an em in the h1s, the h2s and the card names. The font
// file is licensed and stays as it came.
const PAIR: Record<string, number> = { Yo: 0.09, We: 0.055, Wo: 0.055, Wa: 0.06, To: 0.075, Tw: 0.05, Ty: 0.05, Te: 0.07 }
const kern = (t: string) => t.replace(/\b(?:Yo|W[eoa]|T[owye])/g, (m) => `<span class="kn" style="margin-right:-${PAIR[m]}em">${m[0]}</span>${m[1]}`)
export const tidy = (html: string) => {
  let out = 0, big = false
  return html.replace(TOKEN, (t, raw) => {
    if (raw || t[0] === '<') { const m = t.match(OUT); if (m && !t.endsWith('/>')) out += m[1] ? -1 : 1; if (/^<h[12]\b|^<span class="n"/.test(t)) big = true; else if (/^<\/h[12]|^<\/a\b/.test(t)) big = false; return t }
    if (out > 0) return t
    const s = t.replace(HY, '<span class="nw">$&</span>').replace(UNIT, '$1\u00a0')
    return big ? kern(s) : s
  })
}
if (tidy('<p title="a-b">re-ran in 75 ms</p><svg><text>x-y</text></svg><script>a-b</script>') !== '<p title="a-b"><span class="nw">re-ran</span> in 75\u00a0ms</p><svg><text>x-y</text></svg><script>a-b</script>') throw new Error('tidy() in src/lib/text.ts')
if (tidy('<h2>Work</h2><p>Work</p>') !== '<h2><span class="kn" style="margin-right:-0.055em">W</span>ork</h2><p>Work</p>') throw new Error('kern() in src/lib/text.ts')
