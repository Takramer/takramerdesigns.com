// 17 December: the glass engine (WebGL2) is made after the page's first frame, not as this module runs (desktop LCP).
import { getGlassEngine, glassReady } from '../lib/glass/engine'
import { Lens } from '../lib/glass/lens'
import { GLASS, surface } from '../lib/glass/surface'

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

// ---- Springs, on one shared frame loop ---------------------------------------------------------
// Apple's default interactive spring: a response of about 0.3 s, damped to 0.7, so it settles with
// one small overshoot. Four steps a frame keep it stable on long frames.
class Spring {
  x: number; v = 0; to: number; w: number; z: number; eps: number
  constructor(x: number, eps = 0.05, response = 0.3, damping = 0.7) {
    this.x = this.to = x; this.eps = eps; this.w = (2 * Math.PI) / response; this.z = damping
  }
  step(dt: number) {
    if (reduce) return this.snap()
    const k = this.w * this.w, c = 2 * this.z * this.w, h = dt / 4
    for (let i = 0; i < 4; i++) { this.v += (-k * (this.x - this.to) - c * this.v) * h; this.x += this.v * h }
  }
  get still() { return Math.abs(this.x - this.to) < this.eps && Math.abs(this.v) < this.eps * 10 }
  snap() { this.x = this.to; this.v = 0 }
}
const running = new Set<(dt: number) => boolean>() // each returns true while it still has to move
const tick = (dt: number) => { for (const f of running) if (!f(dt)) running.delete(f); return running.size > 0 }
let raf = 0, last = 0
const loop = (t: number) => {
  const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60)
  last = t
  raf = tick(dt) ? requestAnimationFrame(loop) : 0
  if (!raf) last = 0
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }
// First in the engine's list, so springs step before any glass draws in that frame.
// The engine (a WebGL2 context and its shaders, compiled at once) is made in start(), after the page's
// first frame: made as this module ran, it held that frame back (desktop LCP p75 7.5 s, 17 December).
let engine: ReturnType<typeof getGlassEngine> = null, driven = false
const boot = () => {
  engine = GLASS ? getGlassEngine() : null
  driven = !!engine
  if (!engine) return
  const canvas = document.createElement('canvas')
  engine.add({ canvas, ctx: canvas.getContext('2d')!, dirty: false, visible: false, step: tick, lens: () => null, lost: () => { driven = false; if (running.size) kick() } })
}
const animate = (f: (dt: number) => boolean) => { running.add(f); if (driven) engine!.wake(); else kick() }

const knobOf = (host: HTMLElement) => {
  const k = document.createElement('span')
  k.className = 'lq-knob'; k.setAttribute('aria-hidden', 'true')
  // Last, so site.js's firstElementChild and the label's own span stay what they were.
  host.append(k)
  return k
}

// ---- Buttons --------------------------------------------------------------------------------------
// The press moves the whole control, label and all, as Apple's do; the glass is surface()'s.
function button(el: HTMLElement, peak = 1.1) {
  el.classList.add('lq')
  const s = new Spring(1, 0.001), ox = new Spring(0), oy = new Spring(0)
  let held = false, x0 = 0, y0 = 0
  const frame = (dt: number) => {
    for (const sp of [s, ox, oy]) sp.step(dt)
    const w = el.offsetWidth || 1, h = el.offsetHeight || 1
    // Pulled sideways it grows that way and narrows the other, keeping its volume, like a drop.
    const ax = Math.abs(ox.x) / w, ay = Math.abs(oy.x) / h
    const sx = s.x * (1 + 0.9 * ax - 0.45 * ay), sy = s.x * (1 + 0.9 * ay - 0.45 * ax)
    el.style.transform = `translate(${ox.x.toFixed(2)}px, ${oy.x.toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
    el.style.setProperty('--lq-p', clamp((s.x - 1) / (peak - 1), 0, 1).toFixed(3))
    const moving = held || ![s, ox, oy].every((sp) => sp.still)
    if (!moving) { el.style.transform = ''; el.style.setProperty('--lq-p', '0') }
    return moving
  }
  const light = (e: PointerEvent) => {
    const r = el.getBoundingClientRect()
    el.style.setProperty('--lx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
    el.style.setProperty('--ly', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
  }
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return
    held = true; x0 = e.clientX; y0 = e.clientY; s.to = peak; light(e)
    animate(frame)
  })
  addEventListener('pointermove', (e) => {
    if (!held) return
    light(e)
    // Rubber band: it follows the finger at first, then less and less, up to about 14 px.
    const band = (d: number, r: number) => Math.sign(d) * r * (1 - Math.exp(-Math.abs(d) / (r * 2.5)))
    ox.to = band(e.clientX - x0, 14); oy.to = band(e.clientY - y0, 10)
  }, { passive: true })
  const up = () => { if (!held) return; held = false; s.to = 1; ox.to = 0; oy.to = 0; animate(frame) }
  addEventListener('pointerup', up); addEventListener('pointercancel', up)
}

// ---- The reading-size slider ----------------------------------------------------------------------
// At rest the thumb is a white pill. Pressed, it swells into clear glass that magnifies the track
// under it, follows the finger without stepping, stretches with its speed, and on release shrinks
// back and settles on the nearest step. The range stays in the page, unseen, for keys and screen
// readers; touch and pointer drive it from the track.
function slider(host: HTMLElement) {
  const range = host.querySelector<HTMLInputElement>('input[type="range"]')
  if (!range) return
  // A slider without a drawn track (a case's mark scrubber) gets one: a line and its fill.
  let track = host.querySelector<HTMLElement>('.rs-track')
  if (!track) {
    track = document.createElement('span'); track.className = 'rs-track'; track.setAttribute('aria-hidden', 'true')
    track.append(document.createElement('i')); range.before(track)
  }
  host.classList.add('lq', 'lq-range')
  const W = 64, H = 40, REST = 0.62, RW = W * REST
  const knob = knobOf(host)
  // Less bend than the tabs: at full strength the rim wraps the dark track round the thumb.
  const g = new Lens(host, knob, { w: W, h: H, r: H / 2, bend: 0.35 })
  const min = +range.min, max = +range.max, step = +range.step || 1
  const geo = () => {
    const b = host.getBoundingClientRect(), t = track.getBoundingClientRect()
    return { left: b.left, tx: t.left - b.left, tw: t.width, cy: t.top - b.top + t.height / 2 }
  }
  const at = (val: number, G = geo()) => G.tx + RW / 2 + ((val - min) / (max - min)) * (G.tw - RW)
  const x = new Spring(at(+range.value), 0.05, 0.28, 0.75), s = new Spring(REST, 0.001)
  // A drag moves the thumb by how far the finger travels, measured against the track as it was when
  // pressed: the text grows as the value does and moves the track, which must not feed back.
  let held = false, px = 0, px0 = 0, f0 = 0, tw0 = 1
  const frac = () => clamp(f0 + (px - px0) / (tw0 - RW), 0, 1)
  const frame = (dt: number) => {
    const G = geo()
    if (held) x.to = G.tx + RW / 2 + frac() * (G.tw - RW)
    x.step(dt); s.step(dt)
    const st = clamp(Math.abs(x.v) / 2400, 0, 0.28)
    const fill = x.x - G.tx // at the minimum the thumb's round end would show a sliver of it
    host.style.setProperty('--rs-fill', fill <= RW / 2 + 0.5 ? '0px' : `${fill.toFixed(2)}px`)
    g.pose(x.x, G.cy, s.x * (1 + st), s.x * (1 - st * 0.45), clamp((s.x - REST) / (1 - REST), 0, 1))
    return held || !(x.still && s.still)
  }
  const set = () => {
    const f = frac()
    const val = min + Math.round((f * (max - min)) / step) * step
    if (val !== +range.value) { range.value = String(val); range.dispatchEvent(new Event('input', { bubbles: true })) }
  }
  const start = (cx: number, id: number) => {
    const G = geo(), here = cx - G.left
    // Pressed on the thumb it picks it up where it is; pressed on the track it jumps there first.
    f0 = Math.abs(here - x.x) <= RW / 2 + 6 ? (+range.value - min) / (max - min) : clamp((here - G.tx - RW / 2) / (G.tw - RW), 0, 1)
    held = true; px = px0 = cx; tw0 = G.tw; s.to = 1
    try { host.setPointerCapture(id) } catch {} // ponytail: a finger already lifted has no capture to take
    set(); animate(frame)
  }
  // A finger waits to see which way it goes: a page scroll that starts on the track must not move the
  // value (17 November, touch audit). Sideways past 6 px, or a tap, takes the slider; up or down, the
  // browser scrolls and cancels, and the value is put back as it was.
  let down: { x: number; y: number; id: number; v: string } | null = null
  host.addEventListener('pointerdown', (e) => {
    if (e.button) return
    if (e.pointerType === 'touch') { if (!down && !held) down = { x: e.clientX, y: e.clientY, id: e.pointerId, v: range.value }; return } // a second finger (a pinch) keeps the first's start
    e.preventDefault(); start(e.clientX, e.pointerId)
  })
  host.addEventListener('pointermove', (e) => {
    if (down && !held) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) start(down.x, down.id)
    }
    if (held) { px = e.clientX; set() }
  })
  const up = (e: PointerEvent) => {
    if (down && !held && e.type === 'pointerup') start(down.x, down.id) // a tap on the track
    const was = down; down = null
    if (!held) return
    held = false; s.to = REST
    if (e.type === 'pointercancel' && was && range.value !== was.v) { range.value = was.v; range.dispatchEvent(new Event('input', { bubbles: true })) }
    x.to = at(+range.value); animate(frame)
  }
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up)
  // Keys move the range; the thumb glides to it.
  range.addEventListener('input', () => { if (!held) { x.to = at(+range.value); animate(frame) } })
  // A value set by script (a mark drawing itself) moves the thumb with it, at once.
  range.addEventListener('lq:set', () => { if (!held) { x.to = at(+range.value); x.snap(); animate(frame) } })
  new ResizeObserver(() => { g.refresh(); x.to = at(+range.value); x.snap(); animate(frame) }).observe(track)
  animate(frame)
}

// ---- The /projects filters: a glass selection, like iOS's tab bar ----------------------------------
// A pill sits behind the chosen filter. Choosing another, it slides there and, while it moves, turns
// to clear glass that magnifies the labels it passes. It can also be dragged along the row; let go,
// it lands on the nearest filter and chooses it.
// Filters mark their choice with aria-pressed. Contents marks the section in view with aria-current.
function filters(group: HTMLElement, sel = 'button', attr = 'aria-pressed') {
  const buttons = [...group.querySelectorAll<HTMLElement>(sel)]
  if (!buttons.length) return
  group.classList.add('lq', 'lq-seg')
  const knob = knobOf(group)
  const PAD = 0
  // The pill is as tall as a filter: 36 at a desk, 44 under a finger (glass.css).
  const box = (b: HTMLElement) => {
    const g = group.getBoundingClientRect(), r = b.getBoundingClientRect()
    return { cx: r.left - g.left + r.width / 2, cy: r.top - g.top + r.height / 2, w: r.width + PAD * 2, h: Math.round(b.offsetHeight) || 36 }
  }
  const marked = (b: HTMLElement) => (attr === 'aria-current' ? b.hasAttribute(attr) : b.getAttribute(attr) === 'true')
  // After a jump, the lens waits on the target while the page scrolls past the sections between.
  let aim: HTMLElement | null = null, aimT = 0
  const current = () => aim ?? buttons.find(marked)
  const chosen = () => current() ?? buttons[0]
  let B = box(chosen())
  const g = new Lens(group, knob, { w: B.w, h: B.h, r: B.h / 2, bend: 0.3, mag: 0.05 }) // more, and the rim catches the label's ends and tops
  const x = new Spring(B.cx, 0.05, 0.34, 0.68), y = new Spring(B.cy, 0.05, 0.34, 0.68), s = new Spring(1, 0.001), wide = new Spring(B.w, 0.05, 0.34, 0.68)
  let held = false, dragged = false, x0 = 0, px = 0, py = 0
  const size = (w: number) => { wide.to = w; g.h = B.h; g.r = B.h / 2 }
  const frame = (dt: number) => {
    const r = group.getBoundingClientRect()
    if (held && dragged) {
      // It stays on the filters: up and down only between the rows' centres (on a phone the row
      // wraps), side to side only between the outer filters' centres, never over empty paper.
      const bs = buttons.map(box)
      y.to = clamp(py - r.top, Math.min(...bs.map((q) => q.cy)), Math.max(...bs.map((q) => q.cy)))
      const row = bs.filter((q) => Math.abs(q.cy - y.to) < 12)
      const xs = (row.length ? row : bs).map((q) => q.cx)
      x.to = clamp(px - r.left, Math.min(...xs), Math.max(...xs))
      // As wide as the filter under it, so its rim never crosses that label.
      wide.to = bs.reduce((a, q) => (Math.hypot(q.cx - x.x, (q.cy - y.x) * 2) < Math.hypot(a.cx - x.x, (a.cy - y.x) * 2) ? q : a)).w
      // Near a scrolling row's end, the row moves so the lens can reach what is cut off.
      const scroller = group.parentElement!
      if (scroller.scrollWidth > scroller.clientWidth) {
        const e = scroller.getBoundingClientRect()
        scroller.scrollLeft += (px < e.left + 36 ? -420 : px > e.right - 36 ? 420 : 0) * dt
      }
    }
    x.step(dt); y.step(dt); s.step(dt); wide.step(dt)
    knob.style.visibility = held || current() ? '' : 'hidden' // above the first section, nothing is marked
    const speed = Math.hypot(x.v, y.v)
    const st = clamp(speed / 2600, 0, 0.25)
    g.w = wide.x
    // Glass while it is held or moving, a quiet pill once it rests.
    g.pose(x.x, y.x, s.x * (1 + st), s.x * (1 - st * 0.4), clamp(Math.max((s.x - 1) / 0.15, speed / 500), 0, 1))
    return held || !(x.still && y.still && s.still && wide.still)
  }
  const goTo = (b: HTMLElement) => { B = box(b); size(B.w); x.to = B.cx; y.to = B.cy; animate(frame) }
  const dist = (b: HTMLElement) => { const q = box(b); return Math.hypot(q.cx - x.x, (q.cy - y.x) * 2) } // rows count double: on a phone the row wraps
  const nearest = () => buttons.reduce((a, b) => (dist(b) < dist(a) ? b : a))
  group.addEventListener('pointerdown', (e) => {
    if (e.button) return
    held = true; dragged = false; x0 = px = e.clientX; py = e.clientY; s.to = 1.15
    const on = (e.target as Element).closest<HTMLElement>(sel)
    // Pressing the chosen filter picks the glass up; pressing another sends it there.
    if (on && !current()) { B = box(on); size(B.w); wide.snap(); x.to = B.cx; y.to = B.cy; x.snap(); y.snap() }
    else if (on && on !== chosen()) goTo(on)
    animate(frame)
  })
  group.addEventListener('pointermove', (e) => {
    if (!held) return
    px = e.clientX; py = e.clientY
    if (!dragged && Math.abs(px - x0) > 8) { dragged = true; group.setPointerCapture(e.pointerId); size(B.w) }
  })
  // Only a lift chooses. A cancel (the browser took the gesture to scroll the row or the page) puts the
  // glass back on the filter that is chosen (17 November, touch audit).
  const up = (e: PointerEvent) => {
    if (!held) return
    held = false; s.to = 1
    if (e.type === 'pointercancel') goTo(chosen())
    else if (dragged) { const b = nearest(); goTo(b); if (b !== chosen()) b.click() } // captured, the native click lands on the group and does nothing
    animate(frame)
  }
  group.addEventListener('pointerup', up); group.addEventListener('pointercancel', up)
  // site.js marks the choice (keys, a click, the URL); the glass follows and re-takes the labels.
  new MutationObserver(() => {
    if (aim?.hasAttribute(attr)) { aim = null; clearTimeout(aimT) }
    goTo(chosen()); g.refresh()
  }).observe(group, { subtree: true, attributes: true, attributeFilter: [attr] })
  if (attr === 'aria-current') {
    group.addEventListener('dragstart', (e) => e.preventDefault()) // a mouse drag moves the lens, not the link
    group.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>(sel)
      if (!b) return
      // The style guide's example capsule has buttons and no page to follow.
      if (b.tagName === 'BUTTON') { buttons.forEach((q) => q.removeAttribute(attr)); b.setAttribute(attr, 'true'); return }
      aim = b; clearTimeout(aimT)
      aimT = window.setTimeout(() => { aim = null; goTo(chosen()) }, 1400) // ponytail: a fixed wait, scrollend is not Baseline widely available
      goTo(b)
    })
  }
  new ResizeObserver(() => { B = box(chosen()); size(B.w); wide.snap(); g.refresh(); x.to = B.cx; y.to = B.cy; x.snap(); y.snap(); animate(frame) }).observe(group)
}

// ---- The phone menu: a selection that follows the finger down the rows --------------------------------
// The filters' lens, turned on its side. Press a row and a pill of glass takes it; drag, and the pill
// follows the finger from row to row, magnifying the names it passes; let go, and the row under it
// opens. At rest it sits on the page the reader is on.
function menu(ul: HTMLElement) {
  const items = [...ul.querySelectorAll<HTMLAnchorElement>('a')]
  if (!items.length) return
  // One column only: the lens runs up and down. A phone on its side sets the three pages in a row
  // (glass.css), where the lens stays off and a tap is a plain link.
  const narrow = matchMedia('(max-width: 899px) and (min-height: 481px)')
  ul.classList.add('lq', 'lq-menu')
  const knob = knobOf(ul)
  const H = 52
  // Measured in the list's own layout, not on screen: the closed menu is drawn at half size.
  const cy = (a: HTMLElement) => {
    let y = a.offsetHeight / 2
    for (let n: HTMLElement | null = a; n && n !== ul; n = n.offsetParent as HTMLElement | null) y += n.offsetTop
    return y
  }
  const chosen = () => items.find((a) => a.getAttribute('aria-current') === 'page') ?? items.find((a) => a.hasAttribute('aria-current') && !a.matches('.nav-l')) // on a detail page, its section's row
  // A lens at rest too (Thomas, 17 November): it magnifies the row under it. A low bend: the label sits inside the rim, and full bend tears it.
  const labelX = () => {
    let x = parseFloat(getComputedStyle(items[0]).paddingLeft) || 0
    for (let n: HTMLElement | null = items[0]; n && n !== ul; n = n.offsetParent as HTMLElement | null) x += n.offsetLeft
    return x
  }
  const g = new Lens(ul, knob, { w: Math.max(40, ul.offsetWidth), h: H, r: 20, bend: 0.2, anchor: labelX }, 1)
  const c0 = chosen()
  const y = new Spring(c0 ? cy(c0) : H / 2, 0.05, 0.34, 0.68), s = new Spring(1, 0.001), o = new Spring(c0 ? 1 : 0, 0.01, 0.2, 1)
  let held = false, dragged = false, y0 = 0, py = 0
  const nearest = (at: number) => items.reduce((a, b) => (Math.abs(cy(b) - at) < Math.abs(cy(a) - at) ? b : a))
  const frame = (dt: number) => {
    if (held && dragged) {
      const ys = items.map(cy)
      y.to = clamp(py - ul.getBoundingClientRect().top, Math.min(...ys), Math.max(...ys))
    }
    y.step(dt); s.step(dt); o.step(dt)
    const st = clamp(Math.abs(y.v) / 2600, 0, 0.2)
    g.w = Math.max(40, ul.offsetWidth)
    knob.style.opacity = clamp(o.x, 0, 1).toFixed(3)
    // The press swells the pill in height only: wider, it would pass the sheet's 8 px edge and push the label off its column.
    g.pose(ul.offsetWidth / 2, y.x, 1 - st * 0.4, s.x * (1 + st), 1)
    return held || !(y.still && s.still && o.still)
  }
  const rest = () => { const c = chosen(); o.to = c ? 1 : 0; if (c) y.to = cy(c) }
  ul.addEventListener('pointerdown', (e) => {
    if (e.button || !narrow.matches) return
    held = true; dragged = false; y0 = py = e.clientY; s.to = 1.04
    const at = cy(nearest(py - ul.getBoundingClientRect().top))
    if (o.x < 0.5) { y.x = y.to = at; y.v = 0 } else y.to = at // unseen, it appears under the finger; seen, it glides there
    o.to = 1
    animate(frame)
  })
  ul.addEventListener('pointermove', (e) => {
    if (!held) return
    py = e.clientY
    if (!dragged && Math.abs(py - y0) > (e.pointerType === 'touch' ? 16 : 8)) { dragged = true; ul.setPointerCapture(e.pointerId) } // a finger wobbles more than a mouse
  })
  // A tap opens its link here, not on the browser's click: Safari drops the click of a tap that makes
  // something appear, and the first tap fades the pill in, so a link took two taps (17 November).
  // The browser's own click, if it still comes, is then ignored.
  let tapAt = -1e4
  // On the window, not the list: the menu shuts at once, so that click lands on whatever lay under the row.
  addEventListener('click', (e) => { if (e.isTrusted && performance.now() - tapAt < 700) { e.preventDefault(); e.stopImmediatePropagation() } }, true)
  const up = (e: PointerEvent) => {
    if (!held) return
    held = false; s.to = 1
    const link = (e.target as Element).closest?.<HTMLAnchorElement>('a')
    if (e.type === 'pointerup' && (dragged || (link && e.pointerType !== 'mouse'))) {
      const a = dragged ? nearest(py - ul.getBoundingClientRect().top) : link! // the link under the finger, not under the glass still catching up
      y.to = cy(a); tapAt = performance.now(); a.click()
    }
    else if (dragged || !(e.target as Element).closest?.('a')) rest()
    animate(frame)
  }
  ul.addEventListener('pointerup', up); ul.addEventListener('pointercancel', up)
  ul.addEventListener('dragstart', (e) => e.preventDefault()) // a mouse drag moves the lens, not the link
  new ResizeObserver(() => {
    g.refresh(); rest(); y.snap(); o.snap(); animate(frame)
  }).observe(ul)
  // Shut, it goes back to the page the reader is on, ready for the next opening.
  new MutationObserver(() => { if (!document.documentElement.classList.contains('menu-open') && !held) { rest(); y.snap(); o.snap(); animate(frame) } }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  animate(frame)
}

// ---- On/off buttons: a switch whose knob swells into clear glass as it crosses ----------------------
// The button stays the control and aria-pressed stays the state (site.js and the pages set it); the
// switch only shows it. Track 55 x 24 and knob 32.4 x 20.4 are the kit's proportions.
function toggle(el: HTMLElement) {
  const sw = document.createElement('span')
  sw.className = 'lq lq-sw'; sw.setAttribute('aria-hidden', 'true')
  el.append(sw)
  const knob = knobOf(sw), W = 55, H = 24, KW = 32.4, KH = 20.4, PAD = (H - KH) / 2, PEAK = 1.35
  const g = new Lens(sw, knob, { w: KW, h: KH, r: KH / 2, bend: 0.5 })
  const on = () => el.getAttribute('aria-pressed') === 'true'
  const pos = new Spring(on() ? 1 : 0, 0.002, 0.42, 0.7), s = new Spring(0, 0.002)
  let held = false
  const frame = (dt: number) => {
    pos.to = on() ? 1 : 0
    s.to = held || Math.abs(pos.x - pos.to) > 0.08 ? 1 : 0
    pos.step(dt); s.step(dt)
    const p = clamp(s.x, 0, 1), k = 1 + (PEAK - 1) * p
    sw.style.backgroundColor = `color-mix(in srgb, var(--carbon) ${(14 + clamp(pos.x, 0, 1) * 86).toFixed(1)}%, transparent)`
    g.pose(PAD + KW / 2 + pos.x * (W - KW - 2 * PAD), H / 2, k, k, p * 0.6) // part white, so it never reads as a dark blob on the track
    return held || !(pos.still && s.still)
  }
  el.addEventListener('pointerdown', (e) => { if (!e.button) { held = true; animate(frame) } })
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, () => { held = false; animate(frame) })
  new MutationObserver(() => animate(frame)).observe(el, { attributes: true, attributeFilter: ['aria-pressed'] })
  animate(frame)
}

// The films playing now and where they stand, looked up once a frame for all the glass.
let films: { v: HTMLVideoElement; b: DOMRect }[] = [], filmsAt: CSSNumberish | null = null
const playing = () => {
  const now = document.timeline.currentTime
  if (now === null || now !== filmsAt) { filmsAt = now; films = [...document.querySelectorAll('video')].filter((v) => !v.paused).map((v) => ({ v, b: v.getBoundingClientRect() })) }
  return films
}
// A film's frame count, kept only while glass lies over it. Each new frame wakes the engine, so 30 a second of
// film is 30 draws, not one for every frame of the screen.
const shown = new WeakMap<HTMLVideoElement, { id: number; n: number; wait: boolean }>()
let ids = 0
const frameOf = (v: HTMLVideoElement) => {
  if (!v.requestVideoFrameCallback) return performance.now() // Firefox before 132: every frame of the screen
  let s = shown.get(v)
  if (!s) shown.set(v, (s = { id: ++ids, n: 0, wait: false }))
  if (!s.wait) { s.wait = true; v.requestVideoFrameCallback(() => { s.n++; s.wait = false; engine?.wake() }) }
  return s.id * 1e8 + s.n
}
// 0 with no playing film under this control, else a number that changes with each frame of one.
const movingUnder = (el: HTMLElement) => () => {
  const r = el.getBoundingClientRect()
  let n = 0
  for (const { v, b } of playing()) if (b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom) n += frameOf(v)
  return n
}

const start = () => {
  if (!('ResizeObserver' in window)) return
  boot()
  const all = (q: string) => [...document.querySelectorAll(q)].filter((e): e is HTMLElement => e instanceof HTMLElement) // .zoom also names SVG art
  if (engine) document.documentElement.classList.add('gl-live')
  document.querySelector('.bar')?.setAttribute('data-glass-skip', '')
  const desk = matchMedia('(min-width: 900px)'), phone = matchMedia('(max-width: 899px)')
  // On/off buttons first: their surface reads whether a switch shows the state.
  for (const el of all('.sg-grid, .v-press[aria-pressed], .zine-fold')) toggle(el)
  if (engine) {
    // Panels that hold rows are cards: frosted, with a rim that pulls toward the centre.
    for (const el of all('.bar .sub')) surface(el, { frosted: true })
    for (const el of all('.bar nav')) surface(el, { frosted: true })
    for (const el of all('.bar nav > ul')) surface(el, { when: desk, live: movingUnder(el) })
    for (const el of all('.bar .name, .hint:not(.sg-menu), .zoom')) surface(el, { live: movingUnder(el) }) // the style guide's menu example keeps the CSS frost, as the menus do
    for (const el of all('.seg, .toc')) surface(el, { live: movingUnder(el) })
    for (const el of all('.button:not(.st), .v-press, .clip-btn, .bar .menu, .v-nav button:not(.v-press), .pan button')) { el.classList.add('lq'); surface(el, { swell: true, live: movingUnder(el) }) }
    for (const el of all('.proto-load')) { el.classList.add('lq'); surface(el, { swell: true, solid: true }) }
    for (const el of all('.button.st')) surface(el, { frozen: el.classList.contains('st-press') ? 1 : el.classList.contains('st-hover') ? 0.5 : 0 })
  }
  // Every slider: About's reading size and each case's mark scrubber.
  for (const el of all('.rs-in, .draw-scrub')) slider(el)
  for (const el of all('.filters, .views, .proto-tabs')) filters(el)
  for (const el of all('.toc ol')) filters(el, 'a, button', 'aria-current')
  const nav = document.querySelector<HTMLElement>('.bar nav > ul')
  if (nav) menu(nav)
  for (const el of all('.button:not(.st), .v-press, .proto-load, .clip-btn')) button(el)
  for (const el of all('.bar .menu, .v-nav button:not(.v-press), .pan button, .zoom button')) button(el, 1.15)
}
// site.js sets the slider and the filters on DOMContentLoaded; its listener was added first.
// After a page change the glass builds once the change is over, so the change stays smooth.
// The timeout lets that first frame paint before the build starts: work in the frame's own callback
// ran ahead of its paint (17 December).
const afterReveal = () => requestAnimationFrame(() => setTimeout(async () => {
  const vt = (window as unknown as { tkdVt?: ViewTransition }).tkdVt
  await Promise.all([GLASS && glassReady(), vt?.finished.catch(() => {})])
  start()
}))
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', afterReveal, { once: true })
else afterReveal()

// Never glass on glass (glass.css, rule 4). A control stuck under the bar is let go where its section
// ends, and rode up under the bar's capsules (Logos, 23 November; the same on /projects, /one-offs and
// every Contents). It fades out as soon as it is 8 px above its line and comes back when it is on it.
// Reread when the width changes (a tablet turned): a control can pin at one width and not at another.
let watching: IntersectionObserver[] = []
const leave = () => {
  watching.forEach((o) => o.disconnect())
  watching = []
  for (const el of document.querySelectorAll<HTMLElement>('.seg, .toc, .oo-ctl, .lx-ctl')) {
    el.classList.remove('gl-left')
    // Logos' controls do not pin on a narrow screen, and scroll up into the bar: they leave at its foot.
    const free = el.matches('.lx-ctl'), pinned = () => getComputedStyle(el).position === 'sticky'
    const line = pinned() ? parseFloat(getComputedStyle(el).top) : free ? 64 : NaN
    if (!(line >= 0)) continue
    const io = new IntersectionObserver(([e]) => {
      el.classList.toggle('gl-left', e.intersectionRatio < 1 && e.boundingClientRect.top < line - 8 && (free || pinned()))
    }, { rootMargin: `${8 - line}px 0px 0px 0px`, threshold: [0, 1] })
    io.observe(el)
    watching.push(io)
  }
}
let leaveW = innerWidth, leaveT = 0
addEventListener('resize', () => {
  if (innerWidth === leaveW) return // a phone's address bar changes the height alone
  leaveW = innerWidth
  clearTimeout(leaveT)
  leaveT = window.setTimeout(leave, 150)
}, { passive: true })
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', leave, { once: true })
else leave()
