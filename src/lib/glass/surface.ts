// A surface of liquid glass on any element: the vanilla form of the kit's GlassLayer (no React, no
// droplet). It paints the page under the element into a texture and hands it to the shared WebGL2
// engine, so it bends the same way in Chrome, Safari and Firefox. Until the first frame, and for good
// without WebGL2, the element keeps its CSS material (styles/glass.css).
// After github.com/bilalgursen/liquid-glass, MIT.
import { drawDom } from './dom-snapshot'
import { DESIGN_HEIGHT, SAMPLE_H as PH, SAMPLE_W as PW, SPRINGS, clamp, getGlassEngine, lerp, mixRgb, rgbCss, stepSpring, surfaceColorOf, type GlassLens, type GlassView, type Rgb, type Spring } from './engine'

/** Readers who asked for less keep the plain CSS material. */
export const GLASS = !matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)').matches

export type SurfaceOpts = {
  /** A menu: the browser's own backdrop blur, which reads past the menu's edge. The engine's cannot, and smears streaks there. */
  frosted?: boolean
  /** Swells under the pointer and deepens when pressed. */
  swell?: boolean
  /** Filled with the element's own CSS background instead of clear. */
  solid?: boolean
  /** Glass only while this matches (the bar's capsule on a desk, its sheet on a phone). */
  when?: MediaQueryList
  /** 0 while nothing behind it moves on its own; under a playing film, a number that changes with each new film frame. */
  live?: () => number
  /** A frozen state, for the style guide's examples: 1 = held, 0.5 = hovered. */
  frozen?: number
}

// The page's fades under the bar and Contents (glass.css): an ::after or ::before cannot be read by a snapshot.
const FADE: [number, number][] = [[0.2, 1], [0.3, 0.92], [0.4, 0.8], [0.5, 0.64], [0.6, 0.46], [0.7, 0.29], [0.8, 0.15], [0.9, 0.05], [1, 0]]

function paintFade(ctx: CanvasRenderingContext2D, owner: Element | null, pseudo: string, top: number, width: number, c: Rgb, foot = false) {
  if (!owner) return
  const st = getComputedStyle(owner, pseudo), opacity = parseFloat(st.opacity), h = parseFloat(st.height)
  if (!opacity || !h) return
  const y = (foot ? innerHeight - h : owner.getBoundingClientRect().top) - top
  const g = foot ? ctx.createLinearGradient(0, y + h, 0, y) : ctx.createLinearGradient(0, y, 0, y + h)
  const [r, gr, b] = c.map((v) => Math.round(v * 255))
  for (const [at, a] of FADE) g.addColorStop(at, `rgb(${r} ${gr} ${b} / ${a})`)
  ctx.globalAlpha = opacity; ctx.fillStyle = g; ctx.fillRect(-32, y, width + 64, h); ctx.globalAlpha = 1
}

// While the page scrolls, at most one floating surface re-reads the page per frame, and a control
// scrolling into view keeps its CSS material until the scroll settles.
const STRIP = 640
let lastScroll = 0, readFrame: CSSNumberish | null = null
addEventListener('scroll', () => { lastScroll = performance.now() }, { passive: true, capture: true })

// The footer's and Contact's skies are masked and always moving, which a snapshot cannot follow. Glass
// over one hands back to the CSS material, whose backdrop-filter reads the real pixels.
const SKIES = '.foot, html.ksky-live canvas.ksky' // the whole footer: its sky covers only part, and the bar must not split
const overSky = (el: Element) => {
  const r = el.getBoundingClientRect()
  for (const c of document.querySelectorAll(SKIES)) {
    const b = c.getBoundingClientRect()
    if (b.width && b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom) return c
  }
  return null
}
const skyIsDark = (sky: Element) => sky.matches('.foot') || !document.documentElement.classList.contains('ksky-day')

// On the clearer steps a label takes the colour that suits what shows through.
const linear = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const shade = new Float32Array(PW * PH)
/** The page as it looks through the glass: `t` of the ground `g` over the pixels `d`. */
function readShade(d: Uint8Array, t: number, g: Rgb) {
  for (let i = 0; i < shade.length; i++) shade[i] = 0.2126 * linear(d[i * 4] * (1 - t) + g[0] * 255 * t) + 0.7152 * linear(d[i * 4 + 1] * (1 - t) + g[1] * 255 * t) + 0.0722 * linear(d[i * 4 + 2] * (1 - t) + g[2] * 255 * t)
}
/** Mean luminance of a box, its edges as shares of the surface. */
function shadeIn(l: number, t: number, r: number, b: number) {
  const x0 = clamp(Math.floor(l * PW), 0, PW - 1), x1 = clamp(Math.ceil(r * PW), x0 + 1, PW), y0 = clamp(Math.floor(t * PH), 0, PH - 1), y1 = clamp(Math.ceil(b * PH), y0 + 1, PH)
  let sum = 0
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) sum += shade[y * PW + x]
  return sum / ((x1 - x0) * (y1 - y0))
}

// Over a film the glass has to redraw with each of its frames. Walking the page for each one cost more than
// everything else on it (22 December), so a read keeps the drawing calls it made, and a film frame plays them
// back: the <video> among them then gives its current picture.
type Call = [name: string, args: unknown[] | null, value?: unknown]
function recorder(ctx: CanvasRenderingContext2D) {
  const calls: Call[] = []
  let whole = true
  const pen = new Proxy(ctx, {
    get(t, k: string) {
      const v = (t as any)[k]
      if (typeof v !== 'function') return v
      return (...args: unknown[]) => {
        const out = v.apply(t, args)
        if (out === undefined) calls.push([k, args]) // a call with an answer (measureText, a gradient) draws nothing
        return out
      }
    },
    set(t, k: string, v) {
      if (k === 'filter') whole = false // a frosted veil is blurred through a scratch canvas, which does not keep
      ;(t as any)[k] = v; calls.push([k, null, v])
      return true
    },
  })
  return { pen, calls: () => (whole ? calls : null) }
}
const play = (ctx: CanvasRenderingContext2D, calls: Call[]) => {
  for (const [k, args, v] of calls) {
    if (!args) { (ctx as any)[k] = v; continue }
    // The read covers a tall strip: a film up or down the strip from the control is not worth drawing.
    if (k === 'drawImage' && args[0] instanceof HTMLVideoElement) {
      const t = ctx.getTransform(), y = t.f + t.d * (args.at(-3) as number)
      if (y > ctx.canvas.height || y + t.d * (args.at(-1) as number) < 0) continue
    }
    (ctx as any)[k](...args)
  }
}

const floats = (el: Element | null) => {
  for (; el; el = el.parentElement) if (/fixed|sticky/.test(getComputedStyle(el).position)) return true
  return false
}

export function surface(host: HTMLElement, o: SurfaceOpts = {}) {
  if (o.frosted) { host.setAttribute('data-glass-host', ''); return true }
  const engine = getGlassEngine()
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
  if (!engine || !ctx) return false
  const inBar = !!host.closest('.bar')
  const hs = getComputedStyle(host), over = hs.overflowX + hs.overflowY
  const scrolls = /auto|scroll/.test(over), flat = scrolls || /hidden|clip/.test(over)
  canvas.className = scrolls ? 'gl-canvas gl-stick' : 'gl-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  host.setAttribute('data-glass-host', '')
  if (flat) host.setAttribute('data-glass-clip', '')
  // Last, so a control's :first-child rules hold. In a scroller, first and sticky, so it stays put.
  if (scrolls) host.prepend(canvas); else host.append(canvas)

  let scrolled = false, w = 0, h = 0, corner: number | null = null, tint = 0, blur = 0, labels: HTMLElement[] = [host], padY = 0, padL = 0, moves = false, ready = false, pressed = false, hovered = false
  let surfaceRgb: Rgb = [1, 1, 1], color: Rgb = [1, 1, 1], ground: Rgb = [1, 1, 1]
  const page = { canvas: document.createElement('canvas'), ctx: null as CanvasRenderingContext2D | null, key: '', at: 0, stale: true, timer: 0, sy: 0, ly: 0, m: 0, inkAt: 0, inkShift: 0, calls: null as Call[] | null, film: 0, drawn: '' }
  const press: Spring = { x: o.frozen === 1 ? 1 : 0, v: 0 }, growX: Spring = { x: o.frozen === 0.5 ? 1 : 0, v: 0 }, growY: Spring = { x: growX.x, v: 0 }
  const unready = () => { if (ready) { ready = false; delete host.dataset.glassReady } }
  // Each label takes its own colour. A chosen one stays Carbon: it sits on a white pill.
  const ink = (dark: (el: HTMLElement) => boolean) => {
    for (const el of labels) {
      const next = !(el !== host && el.matches('[aria-current], [aria-pressed="true"]')) && dark(el)
      if (next !== el.hasAttribute('data-glass-light')) { el.toggleAttribute('data-glass-light', next); if (el === host) view.dirty = true }
    }
  }

  const read = () => {
    w = host.offsetWidth; h = host.offsetHeight
    const st = getComputedStyle(host), rd = st.borderTopLeftRadius
    // A sticky canvas starts at the scroller's content edge: pull it back to the padding edge and out of the flow.
    if (scrolls) {
      const t = (padY = parseFloat(st.paddingTop) || 0), flex = /flex|grid/.test(st.display)
      padL = parseFloat(st.paddingLeft) || 0
      const gapX = flex ? parseFloat(st.columnGap) || 0 : 0, gapY = flex ? parseFloat(st.rowGap) || 0 : 0
      // Sized here too: an undrawn canvas (over the sky) must cancel its own margin or the host collapses.
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`
      canvas.style.flex = 'none'; canvas.style.margin = `${-t}px ${padL - w - gapX}px ${t - h - gapY}px ${-padL}px`
    }
    const px = rd.endsWith('%') ? (Math.min(w, h) * parseFloat(rd)) / 100 : parseFloat(rd) || 0
    corner = px >= Math.min(w, h) / 2 - 0.5 ? null : px
    moves = floats(host)
    const own = [...host.querySelectorAll<HTMLElement>('a, button, .zoom > span')].filter((e) => e.closest('[data-glass-host]') === host)
    labels = own.length ? own : [host]
    const s = engine.resolveColor(surfaceColorOf(host.parentElement))
    surfaceRgb = [s[0], s[1], s[2]]
    const g = engine.resolveColor(st.getPropertyValue('--ground').trim() || 'white')
    ground = [g[0], g[1], g[2]]
    color = ground
    tint = o.solid ? 1 : clamp((parseFloat(st.getPropertyValue('--gl-tint')) || 0) / 100)
    blur = o.solid ? 0 : parseFloat(st.getPropertyValue('--gl-blur')) || 0
    if (o.solid) {
      // The element's own fill, read with the glass briefly lifted.
      const had = ready
      if (had) delete host.dataset.glassReady
      const f = engine.resolveColor(getComputedStyle(host).backgroundColor)
      if (had) host.dataset.glassReady = ''
      color = mixRgb(surfaceRgb, [f[0], f[1], f[2]], f[3])
    } else if (host.getAttribute('aria-pressed') === 'true' && !host.querySelector('.lq-sw')) {
      const c = engine.resolveColor('var(--carbon)')
      color = mixRgb(ground, [c[0], c[1], c[2]], 0.14)
    }
  }

  const view: GlassView = {
    canvas, ctx, dirty: true, visible: false,
    step: (dt, still) => {
      // Scrolling redraws but does not re-read sizes and colours: that forced a style pass per surface per frame.
      const film = view.visible ? o.live?.() ?? 0 : 0, moved = scrolled || film !== page.film
      scrolled = false; page.film = film
      if (o.frozen !== undefined) return moved
      if (still) { press.x = growX.x = growY.x = press.v = growX.v = growY.v = 0; return moved }
      const hov = hovered ? 1 : 0
      const a = stepSpring(press, pressed ? 1 : 0, SPRINGS.press, dt)
      const b = stepSpring(growX, hov, SPRINGS.hoverX, dt)
      const c = stepSpring(growY, hov, SPRINGS.hoverY, dt)
      return a || b || c || moved
    },
    lens: (refresh): GlassLens | null => {
      if (o.when && !o.when.matches) { unready(); return null }
      if (refresh) { read(); page.stale = true; page.drawn = '' }
      const sky = overSky(host)
      if (sky) {
        // Read live: the bar frosts over the footer by a class on <html>, which no refresh follows.
        if (!o.solid) tint = clamp((parseFloat(getComputedStyle(host).getPropertyValue('--gl-tint')) || 0) / 100)
        ink(() => skyIsDark(sky) && tint < 0.45); unready(); return null
      }
      if (!host.checkVisibility({ checkVisibilityCSS: true })) return null
      if (w < 2 || h < 2) return null
      if (!ready && !moves && performance.now() - lastScroll < 160) {
        if (!page.timer) page.timer = window.setTimeout(() => { page.timer = 0; view.dirty = true; engine.wake() }, 170)
        return null
      }
      const padX = flat ? 0 : 8, padTop = flat ? 0 : 10, padBottom = flat ? 0 : Math.round(h * 0.8 + 4)
      const p = clamp(press.x, -0.12, 1.15), pc = clamp(press.x), unit = h / DESIGN_HEIGHT
      // The element's own transform (the press spring, Liquid.astro) scales this canvas with it.
      const grow = flat ? 0 : h * 0.08
      const hy = h / 2 + grow * growY.x * (1 + p * 0.1)
      const bevel = lerp(DESIGN_HEIGHT * 0.42, 62, pc)
      const radius = corner === null ? 999 : corner * (hy / (h / 2))
      const rect = host.getBoundingClientRect()
      let lx = 0, ly = 0, M = 0, key = '', shift = 0, take = false // changed() works these out, paint() uses them
      const lens: GlassLens = {
        left: (scrolls ? -padL : -padX) - host.clientLeft, top: (scrolls ? -padY : -padTop) - host.clientTop, width: w + 2 * padX, height: h + padTop + padBottom, unit,
        cx: padX + w / 2, cy: padTop + h / 2, hx: w / 2 + grow * growX.x, hy, radius, bodyX: 0,
        bevel: corner === null ? bevel : Math.min(bevel, (radius / unit) * 1.2),
        band: corner === null ? undefined : bevel * 0.35,
        shadow: flat ? 0 : 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * lerp(0.6, 1, pc), shadowOffset: 22 * lerp(0.5, 1, pc),
        strength: 1,
        // The kit's stock shading is built for busy backdrops; on the site's pale ground it reads as a grey ring.
        tune: { inner: 0.22, reflection: 0.25 },
        color, surface: surfaceRgb, edgeClear: 0.2,
        cursorLight: true,
        refraction: {
          // What there is to do, worked out before any painting: usually only the light has moved.
          changed: () => {
            lx = rect.left + (rect.width - w) / 2; ly = rect.top + (rect.height - h) / 2
            const now = performance.now(), dw = Math.round((w + 2 * padX) * Math.min(devicePixelRatio || 1, 2)), live = page.film
            // A floating control reads a tall strip of the page once, then slides it under itself every frame.
            // ponytail: STRIP px each way, a read every ~0.6 strip on a hard fling; raise it if a fling outruns it.
            M = moves ? STRIP : 0
            key = `${dw}:${h}:${moves ? Math.round(lx * 2) : ''}`
            shift = page.m ? page.sy - scrollY + page.ly - ly : 0
            const outside = !!page.m && Math.abs(shift) > page.m * 0.6
            // After the scroll stops, one true read picks up sticky items and images that loaded. Over a film the
            // page is read again a few times a second: a card there may be fading in. Once more when it stops, for the frame it stopped on.
            const settled = now - lastScroll > 120
            const needs = page.stale || key !== page.key || (live ? !page.calls || now - page.at > 400 : !!page.calls) || (!!page.m && (outside || (settled && (shift !== 0 || now - page.at > 400))))
            const due = !page.at || ((outside || now - page.at > 120) && !(moves && readFrame === document.timeline.currentTime))
            if (!live && !page.timer && (needs ? !due : !!page.m && shift !== 0)) page.timer = window.setTimeout(() => { page.timer = 0; scrolled = true; engine.wake() }, 130)
            take = needs && due
            const drawn = `${live}:${shift}`, same = drawn === page.drawn && !take
            page.drawn = drawn
            return !same
          },
          paint: (back) => {
            back.translate(padX, padTop)
            back.fillStyle = rgbCss(surfaceRgb)
            back.fillRect(-padX, -padTop, w + 2 * padX, h + padTop + padBottom)
            const target = back.canvas, now = performance.now(), s = target.width / (w + 2 * padX), live = !!page.film
            page.ctx ??= page.canvas.getContext('2d')
            if (page.ctx && take) {
              page.stale = false; page.key = key; page.at = now; page.sy = scrollY; page.ly = ly; page.m = M; shift = 0; if (moves) readFrame = document.timeline.currentTime
              const tall = target.height + Math.round(2 * M * s)
              if (page.canvas.width !== target.width || page.canvas.height !== tall) { page.canvas.width = target.width; page.canvas.height = tall }
              const pg = page.ctx, rec = live ? recorder(pg) : null
              pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, target.width, tall); pg.setTransform(back.getTransform()); pg.translate(0, M)
              drawDom(rec?.pen ?? pg, document.body, {
                origin: { left: lx, top: ly },
                region: { left: lx - padX, top: ly - padTop - M, right: lx + w + padX, bottom: ly + h + padBottom + M },
                // Glass never shows other glass, and the bar floats over everything.
                skip: (el) => el.hasAttribute('data-glass-host') || el.hasAttribute('data-glass-skip'),
                onStale: () => { page.stale = true; view.dirty = true; engine.wake() },
              })
              page.calls = rec?.calls() ?? null
            }
            back.save()
            if (live && !take && page.calls) { back.translate(0, shift); play(back, page.calls) }
            else { back.setTransform(1, 0, 0, 1, 0, 0); back.drawImage(page.canvas, 0, Math.round((shift - page.m) * s)) }
            back.restore()
            // The phone's fade under Contents stays on the screen, so it goes over the strip.
            if (moves) paintFade(back, document.body, '::after', ly, w, ground, true)
            // The dim behind the phone menu is an ::after a snapshot cannot read: without it the bar's clear glass looks frosted.
            if (inBar && document.documentElement.classList.contains('menu-open')) { back.fillStyle = 'rgb(20 20 20 / 0.22)'; back.fillRect(-padX, -padTop, w + 2 * padX, h + padTop + padBottom) }
            // Labels follow the page at about 20 reads a second while it slides, 8 over a film.
            const wait = now - page.inkAt
            lens.refraction!.sample = undefined
            if (live ? wait > 120 : take || (moves && shift !== page.inkShift && wait > 48)) {
              page.inkAt = now; page.inkShift = shift
              lens.refraction!.sample = { x: padX * s, y: padTop * s, w: w * s, h: h * s, done: (rgba) => {
                if (!ready) return // over the sky by now: skyIsDark() rules there
                readShade(rgba, tint, color)
                const b = host.getBoundingClientRect()
                // Carbon and white tie at a luminance of 0.185; the gap either side stops a label flickering there.
                ink((el) => {
                  const q = el === host ? b : el.getBoundingClientRect()
                  // A round control is read where its icon sits: a bright edge outvoted the dark middle, and the phone menu's bars stayed Carbon over dark films.
                  const L = el === host && b.width < b.height * 1.2 ? shadeIn(0.25, 0.25, 0.75, 0.75) : shadeIn((q.left - b.left) / b.width, (q.top - b.top) / b.height, (q.right - b.left) / b.width, (q.bottom - b.top) / b.height)
                  return el.hasAttribute('data-glass-light') ? L < 0.21 : L < 0.16
                })
                if (view.dirty) engine.wake()
              } }
            }
          },
          refract: lerp(44, 37, pc), magnify: 0, dispersion: 0.12, blurCenter: 0, blurEdge: 0,
          frost: tint, blur, blurMix: 1,
        },
        screenX: rect.left + rect.width / 2, screenY: rect.top + rect.height / 2,
      }
      return lens
    },
    drawn: () => { if (!ready) { ready = true; host.dataset.glassReady = '' } },
    lost: unready,
  }

  const dirty = () => { view.dirty = true; engine.wake() }
  if (o.swell && o.frozen === undefined) {
    const off = () => host.matches(":disabled, [aria-disabled='true']")
    host.addEventListener('pointerdown', () => { if (!off()) { pressed = true; engine.wake() } })
    for (const t of ['pointerup', 'pointercancel']) host.addEventListener(t, () => { pressed = false; engine.wake() })
    host.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !off()) { hovered = true; dirty() } })
    host.addEventListener('pointerleave', () => { pressed = hovered = false; dirty() })
  }
  new IntersectionObserver(([e]) => { view.visible = e.isIntersecting; dirty() }).observe(host)
  new ResizeObserver(dirty).observe(host)
  new MutationObserver(dirty).observe(host, { attributes: true, attributeFilter: ['class', 'disabled', 'aria-pressed', 'aria-current', 'hidden'] })
  if (inBar) new MutationObserver(dirty).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }) // the menu opening
  // The strip follows the window's scroll. An inner scroller changes what is in it, so that needs a new read.
  addEventListener('scroll', (e) => { if (moves) { if (e.target !== document) page.stale = true; scrolled = true; engine.wake() } }, { passive: true, capture: true })
  // A menu opening by transition is measured when it starts and again when it lands.
  for (const t of ['transitionrun', 'transitionend']) host.addEventListener(t, (e) => { if (e.target === host) dirty() })
  o.when?.addEventListener('change', dirty)
  if (o.live) document.addEventListener('play', dirty, true)
  document.fonts?.ready.then(dirty)
  engine.add(view)
  return true
}
