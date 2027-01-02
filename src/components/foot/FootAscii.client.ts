import { near } from './sky'
// The art moves only for the pointer, in view, in a visible tab, and never under reduced motion. Every
// cell that moves flips through a few glyphs and lands back on its true one: the mark's own path data
// inside, the edge strokes on the outline. Rows are separate text nodes; only rows that changed
// are rewritten, at most 30 times a second.
const art = document.querySelector<HTMLElement>('.fa-art')
// 17 December: the grid is built as the footer nears view (sky.ts, near()). Built as this module ran, its
// rewrite of every grid and the reads around it came before the page's first frame (desktop LCP). Until
// then the art stands as /foot-art.css draws it, as it does without script.
if (art && !matchMedia('(prefers-reduced-motion: reduce)').matches) near(art, () => {
  const vec = art.querySelector('svg')!, ring = art.querySelector<HTMLElement>('.fa-ring')!, lens = art.querySelector<HTMLElement>('.fa-lens')!
  const IN = '0123456789.LMZhvc', ED = '-\\|/'
  const pick = (s: string) => s[(Math.random() * s.length) | 0]
  const ease = (p: number) => 1 - (1 - Math.min(1, p)) ** 3
  const gs = [...art.querySelectorAll<HTMLElement>('.fa-g')].map((box) => {
    const m = box.querySelector<HTMLElement>('.fa-m')!, o = box.querySelector<HTMLElement>('.fa-o')!
    // The text stands in /foot-art.css as the <pre>'s generated content until this first writes it.
    const css = getComputedStyle(m, '::before').content
    const text = m.textContent || css.slice(1, -1).replace(/\\([0-9a-f]{1,6}) ?|\\([^])/gi, (_, h, c) => c ?? String.fromCodePoint(parseInt(h, 16)))
    const lines = text.split('\n'), rows = lines.length, cols = lines[0].length
    const cur = lines.map((l) => [...l]), og = lines.map((l) => [...l.replace(/./g, ' ')])
    const nodes = (p: HTMLElement, a: string[][]) => { p.textContent = ''; return a.map((r, i) => p.appendChild(document.createTextNode(r.join('') + (i < rows - 1 ? '\n' : '')))) }
    const at = new Int32Array(rows * cols).fill(-1), R: number[] = [], C: number[] = [], T: string[] = []
    cur.forEach((l, r) => l.forEach((ch, c) => { if (ch !== ' ') { at[r * cols + c] = R.length; R.push(r); C.push(c); T.push(ch) } }))
    return { box, m, rows, cols, cur, og, nm: nodes(m, cur), no: nodes(o, og), at, R, C, T, e: new Float64Array(R.length), act: [] as number[], lit: [] as number[][] }
  })
  let g = gs[0], raf = 0, last = 0, n = 0, x = 0, y = 0, px = -1, hover = false, seen = 0, tapEnd = 0
  // A touch screen (no hover): the loupe stays on, resting on the mark until a finger moves it (Part 17). to: where
  // the finger last put it, applied once a frame; moved: the reader placed it, so a resize keeps it there.
  const touch = matchMedia('(hover: none)')
  let to: [number, number] | null = null, moved = false, grab: [number, number, number] | null = null, dragged = false
  const rings: number[][] = []
  const set = () => { art.style.setProperty('--x', x + 'px'); art.style.setProperty('--y', y + 'px') }
  const clampTo = (a: number, b: number): [number, number] => [Math.max(0, Math.min(g.box.clientWidth, a)), Math.max(0, Math.min(g.box.clientHeight, b))]
  // At rest: on a join of strokes near the middle, so it shows the vector and its anchors: each mark cell scores the
  // share of the circle the mark covers there, less its distance from the middle. ponytail: every cell tried once.
  const rest = () => {
    if (moved) [x, y] = clampTo(x, y)
    else {
      const { R, C, at, cols, rows } = g, cw = g.box.clientWidth / cols, ch = cw / 0.602, rc = (art.clientWidth * 0.08) / cw
      const cover = R.map((_, k) => {
        let s = 0
        for (let r = Math.max(0, Math.ceil(R[k] - rc * 0.602)); r <= Math.min(rows - 1, R[k] + rc * 0.602); r++)
          for (let c = Math.max(0, Math.ceil(C[k] - rc)); c <= Math.min(cols - 1, C[k] + rc); c++) if (at[r * cols + c] >= 0 && Math.hypot(c - C[k], (r - R[k]) / 0.602) <= rc) s++
        return s
      }), top = Math.max(...cover)
      let best = -Infinity
      for (let k = 0; k < R.length; k++) {
        const cx = (C[k] + 0.5) * cw, cy = (R[k] + 0.5) * ch, s = cover[k] / top - 2 * Math.hypot(cx / g.box.clientWidth - 0.5, cy / g.box.clientHeight - 0.5)
        if (s > best) { best = s; x = cx; y = cy }
      }
    }
    set(); hover = true; art.classList.add('fa-on', 'fa-touch')
  }
  const flip = (k: number, until: number) => { if (!g.e[k]) g.act.push(k); if (until > g.e[k]) g.e[k] = until }
  // Fit the shown grid to its box exactly, whatever monospace the reader's system draws it in.
  const fit = () => {
    g = gs.find((o) => o.m.offsetParent) || g
    const t = `scale(${g.box.clientWidth / g.m.offsetWidth},${g.box.clientHeight / g.m.offsetHeight})`
    g.box.querySelectorAll('pre').forEach((p) => (p.style.transform = t))
    vec.setAttribute('viewBox', g.m.dataset.box!)
    // Where the art shows ground past the grid, the vector and the ring keep to the grid itself.
    for (const el of [vec, ring]) { el.style.top = g.box.offsetTop + 'px'; el.style.height = g.box.offsetHeight + 'px' }
    lens.style.top = g.box.offsetTop + 'px'
    if (touch.matches) rest()
  }
  const tick = (t: number) => {
    const { R, C, T, e, at, cols, rows, cur, og } = g, rr = new Set<number>(), ro = new Set<number>()
    const cw = art.clientWidth / cols, ch = cw / 0.602
    n++
    for (let q = rings.length; q--;) { // a click or tap sends a ring of flips across the mark
      const [cx, cy, t0, prev] = rings[q], rad = ease((t - t0) / 1100) * cols * 1.2
      for (let k = 0; k < R.length; k++) { const d = Math.hypot(C[k] - cx, (R[k] - cy) / 0.602); if (d >= prev && d < rad) flip(k, t + 140 + Math.random() * 180) }
      rings[q][3] = rad
      if (t - t0 > 1100) rings.splice(q, 1)
    }
    if (px >= 0) { // the loupe's wake: cells it passes scramble, then settle by distance
      const W = (art.clientWidth * 0.12 * 1.7) / cw, c0 = x / cw, r0 = y / ch
      for (let r = Math.max(0, (r0 - W * 0.602) | 0); r <= Math.min(rows - 1, r0 + W * 0.602); r++)
        for (let c = Math.max(0, (c0 - W) | 0); c <= Math.min(cols - 1, c0 + W); c++) {
          const k = at[r * cols + c], d = Math.hypot(c - c0, (r - r0) / 0.602) / W
          if (k >= 0 && d < 1) flip(k, t + 200 + 420 * (1 - d) * (0.5 + 0.5 * Math.random()))
        }
      px = -1
    }
    for (const l of g.lit.splice(0)) { og[l[0]][l[1]] = ' '; ro.add(l[0]); if (cur[l[0]][l[1]] === ' ') { cur[l[0]][l[1]] = T[l[2]]; rr.add(l[0]) } }
    for (let i = g.act.length; i--;) {
      const k = g.act[i], r = R[k], c = C[k], edge = ED.includes(T[k])
      if (t >= e[k]) {
        e[k] = 0; g.act[i] = g.act[g.act.length - 1]; g.act.pop(); cur[r][c] = T[k]
        // Now and then a cell lands in orange for a moment: a handful at most, so orange stays a marker.
        if (g.lit.length < 4 && Math.random() < 0.025) { og[r][c] = T[k]; cur[r][c] = ' '; g.lit.push([r, c, k]); ro.add(r) }
      } else if ((n + k) & 1) cur[r][c] = edge ? ED[(ED.indexOf(T[k]) + (Math.random() < 0.5 ? 1 : 3)) % 4] : pick(IN)
      rr.add(r)
    }
    const nl = (r: number) => (r < rows - 1 ? '\n' : '')
    rr.forEach((r) => (g.nm[r].data = cur[r].join('') + nl(r)))
    ro.forEach((r) => (g.no[r].data = og[r].join('') + nl(r)))
  }
  const frame = (t: number) => {
    raf = requestAnimationFrame(frame)
    if (to) { [x, y] = to; to = null; set(); px = x } // a drag, once a frame
    if (tapEnd && t > tapEnd) { tapEnd = 0; if (!hover) art.classList.remove('fa-on') }
    if (t - last >= 33) { last = t; tick(t) }
  }
  const run = () => { cancelAnimationFrame(raf); raf = seen === 1 && !document.hidden ? requestAnimationFrame(frame) : 0; art.classList.toggle('fa-live', !!raf) }
  new IntersectionObserver(([en]) => {
    if (!seen && en.isIntersecting) fit()
    seen = en.isIntersecting ? 1 : seen && 2
    run()
  }).observe(art)
  document.addEventListener('visibilitychange', run)
  new ResizeObserver(fit).observe(art)
  const aim = (e: MouseEvent) => { const r = g.box.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top; set() } // from the grid's corner
  art.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    aim(e); px = x; hover = true; art.classList.add('fa-on')
  })
  art.addEventListener('pointerleave', () => { if (touch.matches) return; hover = false; art.classList.remove('fa-on') })
  // The circle under a finger: picked up where it was touched, so it never jumps to the finger, and held by it
  // (pointer capture) until the finger lifts; the page cannot scroll from it.
  lens.addEventListener('pointerdown', (e) => {
    if (e.button) return
    e.preventDefault()
    try { lens.setPointerCapture(e.pointerId) } catch {} // ponytail: a finger already lifted has no capture to take
    const r = g.box.getBoundingClientRect()
    grab = [e.clientX - r.left - x, e.clientY - r.top - y, e.pointerId]; dragged = false; art.classList.add('fa-drag')
  })
  lens.addEventListener('pointermove', (e) => {
    if (!grab || e.pointerId !== grab[2]) return
    const r = g.box.getBoundingClientRect(), [nx, ny] = clampTo(e.clientX - r.left - grab[0], e.clientY - r.top - grab[1])
    if (Math.hypot(nx - x, ny - y) > 2) dragged = moved = true
    to = [nx, ny]
  })
  const drop = () => { grab = null; art.classList.remove('fa-drag') }
  lens.addEventListener('pointerup', drop); lens.addEventListener('pointercancel', drop)
  art.addEventListener('click', (e) => {
    if (dragged) { dragged = false; return } // the end of a drag is not a tap
    if (touch.matches) moved = true
    aim(e); const cw = art.clientWidth / g.cols
    rings.push([x / cw, y / (cw / 0.602), performance.now(), 0])
    if (!hover) { art.classList.add('fa-on'); tapEnd = performance.now() + 900 }
  })
})
// One row of the shown grid, so the words can line up with its rows (the styles above). From 900 px
// the words and the art share top and bottom (QA, 4 December: from 900 to 1199 the mark stood 94 px
// short at each end): where the words need more height than the grid, the art shows as many pairs of
// the ground's rows past it, above and below, as close that gap, and the words stretch to the art.
// Without script the grid keeps its own height there, as before.
if (art) {
  const text = art.parentElement!.querySelector<HTMLElement>('.fa-text')!
  const px = (el: Element, p: string) => parseFloat(getComputedStyle(el).getPropertyValue(p)) || 0
  const size = () => {
    const b = [...art.querySelectorAll<HTMLElement>('.fa-g')].find((o) => o.offsetParent)
    if (!b) return
    const row = b.clientHeight / +b.dataset.rows!
    art.parentElement!.style.setProperty('--fa-row', row + 'px')
    let h = ''
    if (b.querySelector('.fa-xt') && getComputedStyle(art).getPropertyValue('--fa-ext').trim() === '1') {
      // The words' own height: from the column's top to its last part in the flow (the verse under both
      // columns is out of it), less the spare height the flexible part (--fa-flex) takes over the gap.
      const kids = [...text.children].filter((c) => (c as HTMLElement).offsetParent && getComputedStyle(c).position !== 'absolute')
      const last = kids.at(-1)!, i = kids.findIndex((c) => getComputedStyle(c).getPropertyValue('--fa-flex').trim() === '1')
      let need = last.getBoundingClientRect().bottom + px(last, 'margin-bottom') - text.getBoundingClientRect().top
      if (i > 0) need -= kids[i].getBoundingClientRect().top - kids[i - 1].getBoundingClientRect().bottom - px(kids[i - 1], 'margin-bottom') - px(text, 'row-gap')
      const k = Math.min(24, 2 * Math.ceil(Math.max(0, need - b.clientHeight) / (4 * row)))
      if (k) h = `${b.clientHeight + 2 * k * row}px`
    }
    if (art.style.height !== h) art.style.height = h
  }
  const ro = new ResizeObserver(size)
  ro.observe(art); ro.observe(text)
}
// Over the footer the bar takes the frosted material: the footer runs from paper to dark behind it.
// On Contact it frosts once the page moves, so the sky's controls never read through its labels.
const foot = document.querySelector<HTMLElement>('footer.foot'), bar = document.querySelector<HTMLElement>('.bar')
if (foot && bar) {
  const over = () => document.documentElement.classList.toggle('over-foot', (!foot.classList.contains('fa-full') && scrollY > 8) || foot.getBoundingClientRect().top < bar.getBoundingClientRect().bottom + 28)
  addEventListener('scroll', over, { passive: true }); addEventListener('resize', over); over()
}
