// The moving lens: a slider's thumb, a tab's selection, a switch's knob. At rest it is a flat pill in
// CSS. Held or travelling it swells into clear glass that bends and magnifies the labels it passes.
// The optics are the kit's GlassLens; the caller (Liquid.astro) owns the gestures and springs.
// After github.com/bilalgursen/liquid-glass, MIT.
import { GLASS } from './surface'
import { clamp, getGlassEngine, lerp, surfaceColorOf, type GlassLens, type GlassView, type Rgb } from './engine'

const UNITS = 80, OPTICS = (UNITS * 1.35) / 120
/** Inside a scroller a lens cannot pass the control's box: anything past it would add scroll or be cut flat. */
const clipped = (el: Element | null) => {
  for (; el && el !== document.body; el = el.parentElement) if (!/^(visible)+$/.test(getComputedStyle(el).overflowX)) return true
  return false
}
const icons = new WeakMap<Element, Map<string, HTMLImageElement>>()

function drawIcon(ctx: CanvasRenderingContext2D, el: SVGSVGElement, color: string, x: number, y: number, w: number, h: number, redraw: () => void) {
  let by = icons.get(el)
  if (!by) icons.set(el, (by = new Map()))
  let img = by.get(color)
  if (!img) {
    const c = el.cloneNode(true) as SVGSVGElement
    c.removeAttribute('class'); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', String(w)); c.setAttribute('height', String(h)); c.style.color = color
    img = new Image(); img.onload = redraw
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(c))}`
    by.set(color, img)
  }
  if (img.complete && img.naturalWidth) ctx.drawImage(img, x, y, w, h)
}

const shows = (c: string) => !!c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c)

/** Paints a control into `back` (what the lens bends) and its labels into `front` (what rides on the resting pill). */
function paintControl(back: CanvasRenderingContext2D, front: CanvasRenderingContext2D, root: HTMLElement, selected: string, redraw: () => void) {
  const o = root.getBoundingClientRect()
  // Layout pixels: the phone sheet opens from scale 0.5, and its on-screen boxes are half size until it lands.
  const k = o.width / (root.offsetWidth || o.width) || 1
  const walk = (el: Element) => {
    if (el instanceof HTMLCanvasElement || el instanceof HTMLInputElement || el.classList.contains('lq-knob')) return
    const st = getComputedStyle(el)
    if (st.display === 'none' || st.visibility === 'hidden') return
    const b = el.getBoundingClientRect(), r = { width: b.width / k, height: b.height / k }, x = (b.left - o.left) / k, y = (b.top - o.top) / k
    if (st.display !== 'contents' && (r.width <= 1 || r.height <= 1)) return // a visually hidden label
    if (el instanceof SVGSVGElement) {
      drawIcon(back, el, st.color, x, y, r.width, r.height, redraw); drawIcon(front, el, selected, x, y, r.width, r.height, redraw)
      return
    }
    if (st.display !== 'contents') {
      const radius = Math.min(parseFloat(st.borderTopLeftRadius) || 0, r.width / 2, r.height / 2)
      if (shows(st.backgroundColor)) { back.beginPath(); back.roundRect(x, y, r.width, r.height, radius); back.fillStyle = st.backgroundColor; back.fill() }
    }
    for (const n of el.childNodes) {
      if (n instanceof Element) walk(n)
      else if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) {
        const range = document.createRange(); range.selectNodeContents(n)
        const q = range.getBoundingClientRect(), m = { left: (q.left - o.left) / k, top: (q.top - o.top) / k, width: q.width / k, height: q.height / k }
        if (m.width < 1) continue
        const raw = n.textContent.trim(), text = st.textTransform === 'uppercase' ? raw.toUpperCase() : st.textTransform === 'lowercase' ? raw.toLowerCase() : raw
        for (const [ctx, color] of [[back, st.color], [front, selected]] as const) {
          ctx.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`
          ctx.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color
          const t = ctx.measureText(text)
          ctx.fillText(text, m.left, m.top + (m.height - t.fontBoundingBoxAscent - t.fontBoundingBoxDescent) / 2 + t.fontBoundingBoxAscent)
        }
      }
    }
  }
  walk(root)
}

export class Lens {
  w: number; h: number; r: number; private bend: number; private mag: number; private anchor?: () => number
  readonly pill = document.createElement('span')
  private x = 0; private y = 0; private sx = 1; private sy = 1; private p = 0
  private view?: GlassView
  private wake = () => {}
  private moved = false
  private nudge = () => {}

  /** `rest`: how clear it stays at rest (0 = a flat pill, 1 = a lens even when still). */
  constructor(private root: HTMLElement, private knob: HTMLElement, size: { w: number; h: number; r: number; bend?: number; mag?: number; anchor?: () => number }, private rest = 0) {
    this.w = size.w; this.h = size.h; this.r = size.r; this.bend = size.bend ?? 1; this.anchor = size.anchor; this.mag = size.mag ?? 0.12
    this.pill.className = 'lq-in lqg-glass'
    this.pill.setAttribute('aria-hidden', 'true')
    knob.prepend(this.pill)
    knob.setAttribute('data-glass-skip', '')
    const engine = GLASS ? getGlassEngine() : null, canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
    if (!engine || !ctx) return
    canvas.className = 'gl-canvas'; canvas.setAttribute('aria-hidden', 'true')
    knob.append(canvas)
    let color: Rgb = [1, 1, 1], surface: Rgb = [1, 1, 1], selected = '#141414', fit = false
    const redraw = () => { view.dirty = true; engine.wake() }
    const view: GlassView = {
      canvas, ctx, dirty: true, visible: false,
      step: () => { const m = this.moved; this.moved = false; return m },
      lens: (refresh): GlassLens | null => {
        const pc = Math.max(this.rest, clamp(this.p))
        if (pc < 0.004 || !knob.checkVisibility({ checkVisibilityCSS: true })) { delete knob.dataset.live; return null }
        if (refresh) {
          const s = engine.resolveColor(surfaceColorOf(root.parentElement)); surface = [s[0], s[1], s[2]]
          const c = engine.resolveColor(getComputedStyle(this.pill).getPropertyValue('--lq-rest').trim() || '#fff'); color = [c[0], c[1], c[2]]
          selected = getComputedStyle(root).getPropertyValue('--carbon').trim() || selected
          fit = clipped(root)
        }
        const padX = fit ? 0 : 16, padTop = fit ? 0 : Math.round(this.h * 0.3 + 6), padBottom = fit ? 0 : Math.round(this.h * 1.1 + 8)
        const box = root.getBoundingClientRect(), unit = this.h / UNITS
        const hx = fit ? Math.min((this.w / 2) * this.sx, this.x, root.offsetWidth - this.x) : (this.w / 2) * this.sx
        const hy = fit ? Math.min((this.h / 2) * this.sy, this.y, root.offsetHeight - this.y) : (this.h / 2) * this.sy
        const round = this.r >= Math.min(this.w, this.h) / 2 - 0.5
        const radius = round ? 999 : Math.min(this.r * this.sy, hx, hy)
        const bevel = lerp(UNITS * 0.42, 62 * OPTICS, pc)
        return {
          left: -padX, top: -padTop, width: root.offsetWidth + 2 * padX, height: root.offsetHeight + padTop + padBottom, unit,
          cx: padX + this.x, cy: padTop + this.y, hx, hy, radius, bodyX: 0,
          bevel: round ? bevel : Math.min(bevel, (radius / unit) * 1.2), band: round ? undefined : bevel * 0.35,
          shadow: fit ? 0 : 0.12 * lerp(0.55, 1, pc), shadowSoftness: 34 * OPTICS * lerp(0.6, 1, pc), shadowOffset: 22 * OPTICS * lerp(0.5, 1, pc),
          strength: pc, color, surface, edgeClear: 0, cursorLight: true,
          tune: { inner: 0.22, reflection: 0.25, rim: 0.6 }, // the kit's stock shading goes muddy on a pale page
          refraction: {
            paint: (back, front) => {
              // Magnifying grows from the lens's centre: this shift holds the anchor (a label's left edge) in its column.
              const m = this.mag * pc, dx = this.anchor ? ((this.x - this.anchor()) * m) / (1 + m) : 0
              back.translate(padX + dx, padTop); front.translate(padX + dx, padTop); paintControl(back, front, root, selected, redraw)
            },
            refract: lerp(6, 37, pc) * OPTICS * lerp(0.06, 1, pc) * this.bend, magnify: this.mag * pc, dispersion: 0.12 * pc * this.bend,
            blurCenter: 0, blurEdge: 0, frost: 1 - pc, // 1 is the flat pill, 0 is perfectly clear
          },
          screenX: box.left + this.x, screenY: box.top + this.y,
        }
      },
      drawn: () => { knob.dataset.live = '' },
      lost: () => { delete knob.dataset.live; this.view = undefined; this.wake = this.nudge = () => {} },
    }
    this.view = view
    this.wake = () => { view.dirty = true; engine.wake() }
    this.nudge = () => { this.moved = true; engine.wake() } // redraw without re-reading sizes and colours
    new IntersectionObserver(([e]) => { view.visible = e.isIntersecting; this.wake() }).observe(root)
    document.fonts?.ready.then(this.wake)
    engine.add(view)
  }

  /** Place it: centre in the control, stretch on each axis, and how far open it is (0 to 1). */
  pose(x: number, y: number, sx: number, sy: number, p: number) {
    this.x = x; this.y = y; this.sx = sx; this.sy = sy; this.p = p
    const s = this.pill.style
    s.left = `${x - this.w / 2}px`; s.top = `${y - this.h / 2}px`; s.width = `${this.w}px`; s.height = `${this.h}px`; s.borderRadius = `${this.r}px`
    s.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
    this.knob.style.setProperty('--lq-p', p.toFixed(3))
    this.nudge()
  }
  /** What is under it changed. */
  refresh() { this.wake() }
}
