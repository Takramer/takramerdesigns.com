// The zine's book (Zine.astro), loaded when the book comes near the viewport. The pages at rest are
// the component's own <img> layers, two at a time; only a page in motion is drawn, by WebGL2: a mesh
// of the leaf wrapped round a cylinder lying on the fold line, so the paper bends at any angle, with
// its shading, a gloss where it rounds over, and the shadows it casts on the pages under it. No
// WebGL2, or reduced motion: pages crossfade. The fold-out's flap is a CSS 3D hinge drawn here too.

type Stop = { p: number; o: 0 | 1; l: string; fold?: 1 }
// A pose of what the script draws itself: the flap (0 shut, 1 open), the book's shift (pt) and scale.
type Pose = { f: number; x: number; s: number }
type V = [number, number]

const html = document.documentElement
const fine = matchMedia('(hover: hover) and (pointer: fine)')
const pad = (n: number) => String(n).padStart(2, '0')
const lerp = (a: number, b: number, q: number) => a + (b - a) * q
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const still = () => html.classList.contains('still')
const now = () => performance.now()
const PI = Math.PI

// A critically damped spring in closed form, from x at velocity v toward `to`: [position, velocity]
// after t seconds. Read from elapsed time, never stepped, so a move lands the same at 60 or 120 Hz.
const sp = (x: number, v: number, to: number, w: number, t: number): V => {
  const x0 = x - to, e = Math.exp(-w * t), b = v + w * x0
  return [to + (x0 + b * t) * e, (v - w * b * t) * e]
}
// q runs from q0 to 1 at rest on a spring of stiffness w: it never overshoots and lands soft. fn(q)
// draws; resolves at rest. Under html.still it is one jump.
const spring = (w: number, fn: (q: number) => void, q0 = 0) => new Promise<void>((done) => {
  if (still()) { fn(1); return done() }
  const t0 = now()
  const tick = (ts: number) => {
    const [q] = sp(q0, 0, 1, w, Math.max(0, ts - t0) / 1000)
    if (1 - q < 1e-3) { fn(1); return done() }
    fn(q); requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})

// ---- The curl ----------------------------------------------------------------------------------
// Curl space: the spine on x = 0, the leaf flat over 0..W, the grabbed corner C at (W, H). The fold
// line lies d short of C along n (the unit vector from the dragged corner P back to C); past it the
// leaf wraps a cylinder of radius R and lies back over itself at height 2R. A turn mirrors this
// space in x (a leaf turning back) and y (a leaf grabbed by its top corner).
const GL_SHADOW = `
const float PI = 3.14159265;
uniform vec2 W; uniform vec2 N; uniform vec2 F; uniform vec2 S;
float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
// What the lifted paper casts on the paper under it at q (curl space, z = 0): the roll's shadow on
// the page it uncovers, and the flap's, a soft copy of its outline thrown away from the light.
float shadow(vec2 q, bool page) {
  float d = F.x, R = F.y, a = 0.;
  float s = dot(q - W, N) + d;
  if (page && s > 0.) {
    float ext = d >= PI * R * .5 ? R : R * sin(d / max(R, 1e-3));
    a = .34 * smoothstep(0., 24., d) * min(1., R / (.02 * W.x)) * exp(-max(s - ext, 0.) / (.05 * W.x + .7 * R));
  }
  float h = 2. * R;
  vec2 p = q - vec2(.22 * S.x, .32 * S.y) * h;
  float sp = dot(p - W, N) + d;
  if (sp <= 0.) {
    float e = box(p + N * (PI * R - 2. * sp) - W * .5, W * .5), b = 1.5 + .3 * h;
    a = 1. - (1. - a) * (1. - .26 * smoothstep(0., 4., h) * (1. - smoothstep(-b, b, e)));
  }
  return a;
}`
const VS_LEAF = `#version 300 es
precision highp float;
in vec2 a;
uniform vec2 W; uniform vec2 N; uniform vec2 F; uniform vec2 S;
uniform vec4 B; // spine top (canvas px), perspective centre y, focal length
uniform vec2 C; // canvas size
uniform float K; // 0 while the leaf lands
out vec2 vUV; out vec2 vQ; out float vS;
const float PI = 3.14159265;
void main() {
  vec2 X = a * W, Y = vec2(X.x, S.y > 0. ? X.y : W.y - X.y);
  float d = F.x, R = F.y, s = dot(Y - W, N) + d;
  vec3 P = vec3(Y, 0.);
  if (s > 0.) {
    if (s < PI * R) { float th = s / R; P = vec3(Y + N * (R * sin(th) - s), R * (1. - cos(th))); }
    else P = vec3(Y + N * (PI * R - 2. * s), 2. * R);
    P.z += .6 * min(s, 1.) * step(K, -1.); // the flap over the flat leaf, never level with it; none while landing
  }
  if (S.y < 0.) P.y = W.y - P.y;
  vec3 Q = vec3(B.x + S.x * P.x, B.y + P.y, P.z);
  float w = 1. - Q.z / B.w;
  vec2 o = vec2(B.x, B.z), q = (o * w + Q.xy - o) / C * 2. - w;
  gl_Position = vec4(q.x, -q.y, -Q.z / B.w * w, w);
  vUV = a; vQ = Y; vS = s;
}`
const FS_LEAF = `#version 300 es
precision highp float;
in vec2 vUV; in vec2 vQ; in float vS;
uniform sampler2D TA, TB; // recto (lies right of the spine), verso
uniform vec2 L;           // x: the up face is the recto; y: front-facing is the up face
uniform float K;          // flat paper nearer the fold than this is the canvas's: -2 px, or 0 to draw none
out vec4 o;
${GL_SHADOW}
void main() {
  if (vS < K) discard; // the flat part is the page's own <img>, clipped; 2 px of overlap hides the join
  bool up = gl_FrontFacing == (L.y > .5), ra = up == (L.x > .5);
  vec3 c = ra ? texture(TA, vUV).rgb : texture(TB, vec2(1. - vUV.x, vUV.y)).rgb;
  // The normal from the exact distance past the fold, per pixel: interpolated from the vertices it
  // smeared through edge-on in the cell that holds the fold, a grey band at the spine on landing.
  float th = clamp(vS / max(F.y, 1e-4), 0., PI);
  vec3 n = vec3(-N * sin(th), cos(th));
  n.x *= S.x; n.y *= S.y; n *= up ? 1. : -1.;
  // Flat paper keeps its own colour exactly, so the drawn leaf meets the <img> it replaces. Where it
  // bends: half from facing the reader, half from a light at the upper left, over a room's worth of
  // ambient, so paper turned away from the light dims to 62%, never to a flat grey; a soft gloss
  // along the roll. A roll thinner than a pixel and a half is not shaded at all: its one pixel
  // would read as a grey line at the spine.
  vec3 l = normalize(vec3(-.4, -.55, 1.)), h = normalize(l + vec3(0., 0., 1.));
  float bend = smoothstep(0., .03, 1. - n.z) * clamp(F.y / 1.5, 0., 1.);
  float lit = .62 + .38 * (.5 * max(n.z, 0.) + .5 * max(dot(n, l), 0.)) / (.5 + .5 * l.z);
  c = c * mix(1., lit, bend) + .22 * bend * pow(max(dot(n, h), 0.), 48.);
  if (up && vS <= 0.) c *= 1. - shadow(vQ, false);
  o = vec4(c, 1.);
}`
const VS_BASE = `#version 300 es
in vec2 a;
uniform vec4 Q; uniform vec2 C;
out vec2 vP;
void main() { vP = Q.xy + a * Q.zw; vec2 q = vP / C * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.); }`
const FS_BASE = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec4 B;
out vec4 o;
${GL_SHADOW}
void main() {
  vec2 q = vec2(S.x * (vP.x - B.x), vP.y - B.y);
  if (S.y < 0.) q.y = W.y - q.y;
  float a = shadow(q, q.x >= 0. && q.y >= 0. && q.y <= W.y);
  o = vec4(0., 0., 0., a);
}`

type Geo = { n: V; d: number; R: number; P: V; m: number; mx: number } // m, mx: the near and far spine ends' distance from C
// The held corner goes no further out than the edges it sits on: paper lying on the table cannot
// follow a pull off its own edge. Past the bottom edge the pull toward the spine eases off by the
// overshoot, so a corner pulled straight off lies back down, while a sideways drag that dips a few
// pixels below the edge carries on.
const edge = (P: V, W: number, H: number): V => {
  const x = Math.min(P[0], W), o = Math.max(0, P[1] - H)
  return [W - (W - x) * clamp(1 - o / (0.5 * (W - x) + 1), 0, 1), Math.min(P[1], H)]
}
// The leaf's mesh: 128 x 192 cells, about 4 CSS px at the widest book.
const GX = 128, GY = 192
// The fold for a corner dragged to P. P is held where paper can reach: no farther from the spine's
// near end than the page is wide, nor from its far end than the page's diagonal, so the spine never
// moves. The roll grows with the pull, up to the paper's stiffness (a cover is stiffer), and narrows
// as the fold nears the spine so the leaf lands flat on the other side.
const fold = (P: V, W: number, H: number, hard: boolean): Geo => {
  let [x, y] = edge(P, W, H), l = Math.hypot(x, y - H)
  if (l > W) { x *= W / l; y = H + (y - H) * (W / l) }
  const G = Math.hypot(W, H)
  l = Math.hypot(x, y)
  if (l > G) { x *= G / l; y *= G / l }
  const cx = W - x, cy = H - y, D = Math.hypot(cx, cy)
  if (D < 0.5) return { n: [1, 0], d: -1e4, R: 0, P: [x, y], m: 1e4, mx: 1e4 }
  const n: V = [cx / D, cy / D]
  const m = Math.min(W * n[0], W * n[0] + H * n[1]) // the farthest the fold may sit from C
  // A corner pulled away from the spine, or straight off an edge, has no fold to make: flat.
  if (m <= 0) return { n: [1, 0], d: -1e4, R: 0, P: [x, y], m: 1e4, mx: 1e4 }
  // The roll narrows to flat as the fold nears the spine, squared so the last frames of a landing
  // carry no sliver of bent paper. Until the leaf lands it never gets narrower than 1.5 mesh cells
  // (πR spans 4.7): a tighter roll shows the cells as teeth along its edge. d ≤ m below keeps
  // the spine still either way.
  const gap = Math.max(0, 2 * m - D), cell = Math.max(W / GX, H / GY)
  const floor = 1.5 * cell * clamp((x + W) / (0.15 * W), 0, 1)
  const R = Math.max(floor, Math.min((hard ? 0.24 : 0.13) * W, 0.035 * W + 0.45 * D, (gap / PI) * 0.95 * clamp(gap / (0.2 * W), 0, 1)))
  // d from D: the corner, d past the fold, shows at R sin(d/R) on the roll, or πR − d on the flap.
  let d = (D + PI * R) / 2
  if (D < PI * R) {
    let lo = 0, hi = PI * R
    for (let i = 0; i < 24; i++) { d = (lo + hi) / 2; if (d - R * Math.sin(d / R) < D) lo = d; else hi = d }
  }
  return { n, d: Math.min(d, m), R, P: [x, y], m, mx: Math.max(W * n[0], W * n[0] + H * n[1]) }
}
// How far the paper rises past the far edge (curl y = 0) as seen through a lens of focal length f:
// the top edge's point farthest past the fold, s - R sin(s/R) back along n (2s - πR on the flap).
const over = (g: Geo, H: number, f: number) => {
  const s = g.d - H * g.n[1], R = g.R
  const back = s <= 0 ? 0 : s < PI * R ? s - R * Math.sin(s / R) : 2 * s - PI * R
  return g.n[1] * back + (H / 2) * ((2 * R) / (f - 2 * R))
}
// The fold, with P held so the lifted paper stays inside the mat around the book (lim px past the
// far edge): a corner pulled on a slant flattens its slant until it fits.
const geom = (P: V, W: number, H: number, hard: boolean, f: number, lim: number): Geo => {
  const p = edge(P, W, H)
  const g = fold(p, W, H, hard)
  if (over(g, H, f) * 1.3 <= lim) return g // 1.3: the estimate runs a little low on fast touch drags
  let lo = 0, hi = 1, best = fold([p[0], H], W, H, hard)
  for (let i = 0; i < 14; i++) {
    const q = (lo + hi) / 2, h = fold([p[0], lerp(p[1], H, q)], W, H, hard)
    if (over(h, H, f) * 1.3 <= lim) { best = h; hi = q } else lo = q
  }
  return best
}

function curl(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true, depth: true })
  if (!gl) return null
  const prog = (vs: string, fs: string) => {
    const p = gl.createProgram()!
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(t)!
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s)
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'zine: shader')
    const u: Record<string, WebGLUniformLocation | null> = {}
    for (const k of ['W', 'N', 'F', 'S', 'B', 'C', 'L', 'Q', 'TA', 'TB', 'K']) u[k] = gl.getUniformLocation(p, k)
    return { p, u }
  }
  const leaf = prog(VS_LEAF, FS_LEAF), base = prog(VS_BASE, FS_BASE)
  // The leaf's grid, written straight into typed arrays (25k points; plain arrays cost 50 ms at 4x).
  const pts = new Float32Array((GX + 1) * (GY + 1) * 2), idx = new Uint16Array(GX * GY * 6)
  for (let j = 0, k = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) { pts[k++] = i / GX; pts[k++] = j / GY }
  for (let j = 0, k = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
    const a = j * (GX + 1) + i, b = a + GX + 1
    idx.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6 // counter-clockwise on screen when unmirrored
  }
  const vaoOf = (data: Float32Array, ix?: Uint16Array) => {
    const v = gl.createVertexArray()!
    gl.bindVertexArray(v)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    if (ix) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW) }
    return v
  }
  const mesh = vaoOf(pts, idx), quad = vaoOf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]))
  let cw = 1, ch = 1
  return {
    size(w: number, h: number, dpr: number) {
      cw = w; ch = h
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    },
    tex(src: TexImageSource) {
      const t = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return t
    },
    drop: (t: WebGLTexture) => gl.deleteTexture(t),
    clear() { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT) },
    // One frame: the shadows on the pages in view (rects, canvas px), then the leaf.
    draw(o: { W: number; H: number; g: Geo; sx: number; sy: number; spine: V; f: number; recto: boolean; ta: WebGLTexture; tb: WebGLTexture; under: number[][]; k: number }) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      const B = [o.spine[0], o.spine[1], o.spine[1] + o.H / 2, o.f]
      const common = (u: Record<string, WebGLUniformLocation | null>) => {
        gl.uniform2f(u.W, o.W, o.H); gl.uniform2f(u.N, o.g.n[0], o.g.n[1]); gl.uniform2f(u.F, o.g.d, o.g.R)
        gl.uniform2f(u.S, o.sx, o.sy); gl.uniform4f(u.B, B[0], B[1], B[2], B[3]); gl.uniform2f(u.C, cw, ch)
      }
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(base.p); common(base.u); gl.bindVertexArray(quad)
      for (const r of o.under) { gl.uniform4f(base.u.Q, r[0], r[1], r[2], r[3]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS)
      gl.useProgram(leaf.p); common(leaf.u)
      gl.uniform1f(leaf.u.K, o.k)
      gl.uniform2f(leaf.u.L, o.recto ? 1 : 0, o.sx > 0 ? 1 : 0) // the y mirror is undone in the shader; only x flips the winding
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.ta); gl.uniform1i(leaf.u.TA, 0)
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.tb); gl.uniform1i(leaf.u.TB, 1)
      gl.bindVertexArray(mesh); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0)
    },
    lost: () => gl.isContextLost(),
  }
}

// ---- The book ----------------------------------------------------------------------------------
export function book(z: HTMLElement) {
  const list: Stop[] = JSON.parse(z.dataset.stops!)
  const FO: { p: number; bw: number; fw: number } = JSON.parse(z.dataset.fold!)
  const stage = z.querySelector<HTMLElement>('.zine-stage')!
  const bk = z.querySelector<HTMLElement>('.zine-book')!
  const items = [...z.querySelectorAll<HTMLElement>('.zp')]
  const ov = z.querySelector<HTMLElement>('.zine-ov')!
  const flap = ov.querySelector<HTMLElement>('.zo-flap')!
  const ff = [...flap.querySelectorAll<HTMLElement>('.zf')]
  const base = ov.querySelector<HTMLElement>('.zo-base')!
  const fold = z.querySelector<HTMLButtonElement>('.zine-fold')!
  const [prev, next] = [...z.querySelectorAll<HTMLButtonElement>('[data-go]')]
  const iEl = z.querySelector('.zine-i')!, tEl = z.querySelector('.zine-t')!, lEl = z.querySelector('.zine-l')!
  const canvas = z.querySelector<HTMLCanvasElement>('.zine-gl')!
  const last = items.length - 1, NL = items.length / 2 // pages, leaves
  let k = 0, busy = false
  const pw = () => bk.offsetWidth / 2 // a 396 pt page in px
  const ph = () => (pw() * 612) / 396
  // The canvas reaches 48 px past the book, room for a lifted page; paper rises past the top or
  // bottom edge by LIM at most, so it stays on the stage's mat.
  const M = 48
  let LIM = 40

  // ---- Pages at rest: t leaves turned. The left slot shows face 2t−1, the right face 2t. ----
  let t = 0
  const pg = () => Math.max(0, 2 * t - 1) // the stop's page for t
  let shown: number[] = []
  const edge = (n: number, side: number) => Array.from({ length: Math.min(3, Math.ceil(n / 4)) }, (_, i) => `${side * (i + 1)}px 0 0 var(--zine-e${i % 2})`).join(', ') || 'none'
  // Shows faces l and r (−1 or out of range: none). The page block's fore-edges show the leaves on
  // each side. fade: the new faces fade in over the old (reduced motion, no WebGL).
  const place = (l: number, r: number, fade = false) => {
    const want = [l, r].map((i) => (i >= 0 && i <= last ? i : -1))
    const out = shown.filter((i) => !want.includes(i))
    for (const i of out) { items[i].classList.remove('in'); if (!fade) items[i].removeAttribute('data-s') }
    want.forEach((i, s) => {
      if (i < 0) return
      const el = items[i]
      if (fade && !shown.includes(i)) { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in') }
      el.dataset.s = s ? 'r' : 'l'
      el.style.boxShadow = edge(s ? NL - Math.ceil(i / 2) : Math.ceil(i / 2), s ? 1 : -1)
    })
    if (fade && out.length) setTimeout(() => out.forEach((i) => { if (!shown.includes(i)) { items[i].removeAttribute('data-s'); items[i].classList.remove('in') } }), 260)
    shown = want.filter((i) => i >= 0)
  }
  const rest = (fade = false) => place(2 * t - 1, 2 * t, fade)

  // ---- Textures: a face drawn once to a canvas (its layers and crease), uploaded, kept for 8. ----
  let gl = still() ? null : (() => { try { return curl(canvas) } catch { return null } })()
  // A lost context is not restored: the book crossfades for the rest of the visit. A held peel goes down.
  canvas.addEventListener('webglcontextlost', () => { gl = null; tex.clear(); if (cur && !busy && !g?.own) end(false) })
  const tex = new Map<number, Promise<WebGLTexture>>()
  let TW = 0
  const reveal = (im: HTMLImageElement) => { if (!im.dataset.src) return; im.srcset = im.dataset.srcset!; im.src = im.dataset.src; im.removeAttribute('data-src') }
  const scratch = document.createElement('canvas')
  const face = (i: number): Promise<WebGLTexture> => {
    const hit = tex.get(i)
    if (hit) { tex.delete(i); tex.set(i, hit); return hit }
    const job = (async () => {
      const el = items[i], ims = [...el.querySelectorAll('img')]
      ims.forEach(reveal)
      // Decoded and scaled to the texture's size off the main thread: an <img> handed to WebGL
      // straight is decoded again on it, 50 ms a face at 4x CPU throttle.
      const w = TW, h = Math.round((w * 612) / 396)
      const at = (im: HTMLImageElement, k: string, d: number) => parseFloat(im.style.getPropertyValue(k) || String(d))
      const bms = await Promise.all(ims.map((im) => im.decode().then(() => createImageBitmap(im, { resizeWidth: Math.round((at(im, '--w', 396) / 396) * w), resizeHeight: h, resizeQuality: 'high' })).catch(() => null)))
      if (!gl) throw new Error('zine: no WebGL')
      // One full-page image and no crease: the bitmap is the texture.
      if (ims.length === 1 && bms[0] && !el.querySelector('.zine-crease')) { const t = gl.tex(bms[0]); bms[0].close(); return t }
      scratch.width = w; scratch.height = h
      const c = scratch.getContext('2d', { willReadFrequently: true })! // on the CPU: the upload reads it once
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h)
      bms.forEach((bm, j) => { if (bm) { c.drawImage(bm, (at(ims[j], '--x', 0) / 396) * w, 0, (at(ims[j], '--w', 396) / 396) * w, h); bm.close() } })
      for (const cr of el.querySelectorAll<HTMLElement>('.zine-crease')) {
        const L = cr.classList.contains('l'), o = (parseFloat(cr.style.getPropertyValue('--o')) / 396) * w, cw = (8 / 396) * w
        const at = L ? o : w - o - cw, ink = getComputedStyle(cr)[L ? 'borderLeftColor' : 'borderRightColor']
        const g = c.createLinearGradient(L ? at + cw : at, 0, L ? at : at + cw, 0)
        g.addColorStop(0, 'transparent'); g.addColorStop(1, ink)
        c.globalAlpha = 8 / 22; c.fillStyle = g; c.fillRect(at, 0, cw, h)
        const hair = w / pw() // 1 CSS px
        c.globalAlpha = 1; c.fillStyle = ink; c.fillRect(L ? at : at + cw - hair, 0, hair, h)
      }
      return gl.tex(scratch)
    })()
    tex.set(i, job)
    job.catch(() => tex.delete(i))
    while (tex.size > 8) { const [o, p] = tex.entries().next().value!; tex.delete(o); p.then((x) => gl?.drop(x), () => {}) }
    return job
  }
  const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 60))
  // The leaves either side of the spread are drawn ahead, one face per idle moment.
  const prep = () => { if (!gl) return; const q = [2 * t, 2 * t + 1, 2 * t - 2, 2 * t - 1].filter((i) => i >= 0 && i <= last && !tex.has(i)); const go = () => { const i = q.shift(); if (i !== undefined && gl) face(i).finally(() => idle(go)) }; idle(go) }

  // ---- A leaf in motion. ----
  type Turn = { landing?: boolean; j: number; dir: 1 | -1; bot: boolean; hard: boolean; P: V; peel: boolean; ta: WebGLTexture; tb: WebGLTexture; el: HTMLElement }
  let cur: Turn | null = null, tok = 0
  const mark = () => z.classList.toggle('mv', !!cur && !cur.peel)
  const render = () => {
    if (!gl || !cur) return
    const W = pw(), H = ph(), g = geom(cur.P, W, H, cur.hard, 8 * W, LIM)
    cur.P = g.P
    // The lifting face keeps its flat part on screen as its own <img>, clipped at the fold: the
    // rectangle cut by the half-plane s ≤ 0, in the face's own box.
    const C: V = [W, H], pts: V[] = [], sd = (p: V) => (p[0] - C[0]) * g.n[0] + (p[1] - C[1]) * g.n[1] + g.d
    const box: V[] = [[0, 0], [W, 0], [W, H], [0, H]]
    box.forEach((a, i) => {
      const b = box[(i + 1) % 4], sa = sd(a), sb = sd(b)
      if (sa <= 0) pts.push(a)
      if ((sa <= 0) !== (sb <= 0)) { const q = sa / (sa - sb); pts.push([lerp(a[0], b[0], q), lerp(a[1], b[1], q)]) }
    })
    // Landing, the fold within 2 px of the spine: the sliver of page still flat there goes, so the page
    // beneath shows as it will at rest, rather than a hairline of the turning page along the spine.
    const near = g.mx - g.d < 2 // both spine ends within 2 px of the fold: the leaf is landing
    if (near) pts.length = 0
    // Landing, the page that will lie there goes into place under the canvas, so no gap at the
    // spine shows the page it is covering.
    if (near !== cur.landing) {
      cur.landing = near
      if (near) place(cur.dir > 0 ? 2 * t + 1 : 2 * t - 3, cur.dir > 0 ? 2 * t + 2 : 2 * t - 2)
      else place(cur.dir > 0 ? 2 * t - 1 : 2 * t - 3, cur.dir > 0 ? 2 * t + 2 : 2 * t)
    }
    cur.el.style.clipPath = `polygon(${(pts.length ? pts : [[0, 0] as V]).map(([x, y]) => `${(cur!.dir > 0 ? x : W - x).toFixed(2)}px ${(cur!.bot ? y : H - y).toFixed(2)}px`).join(', ')})`
    const under = [...new Set([...shown.map((i) => items[i].dataset.s), cur.el.dataset.s])].map((sl) => [M + (sl === 'r' ? W : 0), M, W, H])
    gl.draw({ W, H, g, sx: cur.dir, sy: cur.bot ? 1 : -1, spine: [M + W, M], f: 8 * W, recto: cur.dir > 0, ta: cur.ta, tb: cur.tb, under, k: near ? 0 : -2 })
  }
  // Lifts leaf j off the page: the face under it goes in beneath, the lifting face stays on top as
  // its own <img>, clipped at the fold each frame, and the canvas draws the bent part past it.
  // False if something else moved the book meanwhile.
  const begin = async (dir: 1 | -1, bot: boolean, peel = false) => {
    const j = dir > 0 ? t : t - 1, me = ++tok
    if (!gl || j < 0 || j >= NL) return false
    let ta: WebGLTexture, tb: WebGLTexture
    try { [ta, tb] = await Promise.all([face(2 * j), face(2 * j + 1)]) } catch { return false }
    if (me !== tok || !gl || (peel && busy)) return false
    const el = items[dir > 0 ? 2 * j : 2 * j + 1]
    if (fading) unfade()
    cur = { j, dir, bot, hard: j === 0 || j === NL - 1, P: [pw(), ph()], peel, ta, tb, el }
    ovOn(false)
    place(dir > 0 ? 2 * t - 1 : 2 * t - 3, dir > 0 ? 2 * t + 2 : 2 * t)
    el.dataset.s = dir > 0 ? 'r' : 'l'; el.classList.add('lift') // over the face it uncovers
    render(); mark()
    return true
  }
  let fading = 0
  const unfade = () => { clearTimeout(fading); fading = 0; canvas.style.transition = canvas.style.opacity = ''; if (!cur) gl?.clear() }
  // Puts the leaf down: turned over, or back where it was.
  const end = (turned: boolean) => {
    if (!cur) return
    if (turned) t += cur.dir
    const el = cur.el
    el.classList.remove('lift'); el.style.clipPath = ''
    if (turned) el.removeAttribute('data-s')
    cur = null; ch = null; tok++
    rest(); mark()
    // A landed leaf fades out over its image rather than cutting to it: the drawn page and the image
    // are resampled by different code, and a cut shows as the text sharpening in one frame.
    if (turned && gl) { canvas.style.transition = 'opacity 160ms linear'; canvas.style.opacity = '0'; fading = setTimeout(unfade, 170) }
    else gl?.clear()
    setTimeout(prep, 120) // after the leaf has settled: an upload then costs no frame anyone sees
  }

  // P chases a goal on a spring; a new goal keeps its position and speed. Resolves at rest.
  let ch: { from: V; v: V; to: V; t0: number; w: number; done: () => void } | null = null
  const chaseAt = (c: NonNullable<typeof ch>, ts: number) => {
    const s = Math.max(0, ts - c.t0) / 1000, x = sp(c.from[0], c.v[0], c.to[0], c.w, s), y = sp(c.from[1], c.v[1], c.to[1], c.w, s)
    return { P: [x[0], y[0]] as V, v: [x[1], y[1]] as V }
  }
  const chase = (to: V, w: number, v?: V) => new Promise<void>((done) => {
    if (!cur) return done()
    const ts = now(), at = ch ? chaseAt(ch, ts) : { P: cur.P, v: [0, 0] as V }
    ch?.done()
    const c = (ch = { from: at.P, v: v ?? at.v, to, t0: ts, w, done })
    const tick = (ts: number) => {
      if (ch !== c || !cur) return done()
      const s = chaseAt(c, ts)
      cur.P = s.P; render()
      if (Math.hypot(s.P[0] - to[0], s.P[1] - to[1]) < 0.1 && Math.hypot(...s.v) < 4) { cur.P = to; render(); ch = null; return done() }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })

  // One whole turn, from the bottom or top corner: the corner sweeps to the far side on a spring,
  // rising a little on the way, as a hand turns a page.
  const flip = async (dir: 1 | -1, bot: boolean, pace: number) => {
    if (!gl || still() || gl.lost()) { t += dir; return rest(true) }
    drop()
    if (!(await begin(dir, bot))) { t += dir; return rest() }
    const c = cur!, W = pw(), H = ph(), t0 = now(), w = 11 / pace
    await new Promise<void>((done) => {
      const tick = (ts: number) => {
        if (cur !== c) return done()
        const [u] = sp(0, 0, 1, w, Math.max(0, ts - t0) / 1000)
        if (2 * W * (1 - u) < 0.1) return done() // within a tenth of a pixel of rest, so the hand-off shows no step
        c.P = [W - 2 * W * u, H - 0.14 * H * Math.sin(PI * u)]; render()
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    if (cur === c) end(true)
  }
  // A hover peel or held fold put away at once.
  // Also cancels a lift still loading, and gives the fold-out its layer back.
  const drop = () => { tok++; if (cur) { end(false); if (!busy) ovOn(needOv(list[k])) } }

  // ---- The fold-out's flap, the book's shift and scale: the stops. ----
  // The flap swings on its hinge toward the reader; the side facing out shows (set by angle, not
  // backface-visibility, which WebKit's screenshots ignore), shaded as it stands on edge.
  let fa = 0
  const setFlap = (f: number) => {
    fa = f
    ov.classList.toggle('open', f >= 0.5)
    flap.style.transform = `rotateY(${-180 * f}deg)`
    flap.style.setProperty('--sh', String(0.14 * Math.abs(Math.sin(PI * f))))
    ff[0].style.visibility = f < 0.5 ? 'visible' : 'hidden'
    ff[1].style.visibility = f < 0.5 ? 'hidden' : 'visible'
  }
  // Where each stop puts the book. The cover and back sit alone, slid half a page to the centre; the
  // open fold-out is three pages wide and scales to fit inside the stage's side padding.
  const x0 = (p: number) => (p === 0 ? -198 : p === last ? 198 : 0)
  const pose = (s: Stop): Pose => {
    if (!s.o) return { f: 0, x: x0(s.p), s: 1 }
    const room = stage.clientWidth - 2 * parseFloat(getComputedStyle(stage).paddingLeft)
    const span = FO.bw + FO.fw + 396, c = Math.min(1, room / ((span * pw()) / 396))
    return { f: 1, x: ((FO.bw + FO.fw - 396) / 2) * c, s: c }
  }
  const draw = (a: Pose, b: Pose, q: number) => {
    setFlap(lerp(a.f, b.f, q))
    stage.style.setProperty('--xp', String(lerp(a.x, b.x, q)))
    bk.style.setProperty('--s', String(lerp(a.s, b.s, q)))
  }
  const ovOn = (on: boolean) => { ov.classList.toggle('on', on); z.classList.toggle('ov', on) }
  // The layer shows at the fold-out's stops, open and shut, where it takes the press that unfolds it
  // and the hover that lifts it. It hides the moment a page moves.
  const needOv = (s: Stop) => s.o > 0 || s.p === FO.p
  const atFold = () => list[k].p === FO.p && !list[k].o

  // Faces load around the page in view: the spreads either side, and the fold-out's own faces near it.
  const load = (p: number) => {
    for (let i = p - 2; i <= p + 3; i++) items[i]?.querySelectorAll<HTMLImageElement>('img[data-src]').forEach(reveal)
    if (Math.abs(p - FO.p) <= 2) ov.querySelectorAll<HTMLImageElement>('img[data-src]').forEach(reveal)
  }
  // Screen readers hear the faces in view only.
  const expose = (s: Stop) => {
    const vis = s.o ? [s.p + 1] : s.p === 0 || s.p === last ? [s.p] : [s.p, s.p + 1]
    items.forEach((it, i) => it.setAttribute('aria-hidden', String(!vis.includes(i))))
    ff[1].setAttribute('aria-hidden', String(!s.o))
    base.setAttribute('aria-hidden', String(!s.o))
  }
  const show = () => {
    const s = list[k]
    shut = false
    iEl.textContent = pad(k + 1); tEl.textContent = pad(list.length); lEl.textContent = s.l
    prev.setAttribute('aria-disabled', String(k === 0)); next.setAttribute('aria-disabled', String(k === list.length - 1))
    fold.classList.toggle('off', !s.fold)
    if (!s.fold && document.activeElement === fold) stage.focus({ preventScroll: true }) // a hidden button would drop focus to <body>, and the keys with it
    fold.setAttribute('aria-pressed', String(!!s.o)); fold.firstElementChild!.textContent = s.o ? 'Fold' : 'Unfold'
    z.classList.toggle('spread', s.p > 0 && s.p < last)
    if (k > 0) z.classList.add('opened')
    expose(s); load(s.p)
  }
  let peekRun = 0, peekTo = 0
  const settle = () => {
    const s = list[k], b = pose(s)
    peekRun++; peekTo = 0
    ovOn(needOv(s)); draw(b, b, 1)
  }
  const jump = (to: number) => {
    drop()
    k = to
    if (pg() !== list[k].p) { t = (list[k].p + 1) >> 1; rest(); prep() }
    settle(); show()
  }

  // One turn, from the corner `from`, the book sliding with it when the cover or back comes or goes.
  let from: 'top' | 'bottom' = 'bottom'
  const turn = (to: Stop, pace: number) => { const b = from === 'bottom'; from = 'bottom'; return flip(to.p > pg() ? 1 : -1, b, pace) }
  const slide = (a: number, b: number, pace: number) => (a === b ? Promise.resolve() : spring(9 / pace, (q) => stage.style.setProperty('--xp', String(lerp(a, b, q)))))
  const swing = (a: Pose, b: Pose, pace: number) => { ovOn(true); return spring(14 / pace, (q) => draw(a, b, q), clamp(a.f === b.f ? 0 : (fa - a.f) / (b.f - a.f), 0, 0.9)) }

  // One move between neighbouring stops.
  const run = async (a: Stop, b: Stop, pace: number) => {
    if (a.p === b.p) return swing(pose(a), pose(b), pace)
    if (a.o) await swing(pose(a), pose({ ...a, o: 0 }), pace * 0.75) // the flap shuts before the leaf turns
    ovOn(false)
    await Promise.all([turn(b, pace), slide(x0(a.p), x0(b.p), pace)])
    if (b.o) await swing(pose({ ...b, o: 0 }), pose(b), pace * 0.75)
  }
  // Presses made during a move wait in a queue (+ forward, - back) and play at twice the speed. Home or
  // End during a move waits too (pend), then jumps, and arrows pressed after it count from there.
  let queue = 0, pend = -1, refit = false, shut = false
  const go = async (to: number, pace = 1) => {
    if (busy) { if (Math.abs(to - k) === 1) queue += to - k; return } // bounds apply when it plays
    if (!g) drop() // a hover peel gives way to the key or press
    if (cur || to < 0 || to >= list.length || to === k) return
    const a = list[k], b = list[to]
    if (Math.abs(to - k) > 1 && a.p !== b.p) return jump(to)
    busy = true
    k = to; show()
    await run(a, b, pace)
    land()
  }
  const land = () => {
    busy = false
    if (refit) { refit = false; queue = 0; pend = -1; return fit() } // the window changed during the turn
    settle()
    if (pend >= 0) { if (pend !== k) jump(pend); pend = -1 }
    queue = Math.max(-k, Math.min(list.length - 1 - k, queue))
    if (queue) { const d = Math.sign(queue); queue -= d; go(k + d, 0.5) }
  }
  const toggle = () => {
    const s = list[k]
    if (s.fold) go(list.findIndex((x) => x.p === s.p && !x.o !== !s.o))
  }
  const stopOf = (page: number) => {
    const p = page === 0 || page === last || page % 2 ? page : page - 1
    return list.findIndex((s) => s.p === p && !s.o)
  }

  // Safari does not focus a clicked button, so focus would fall out of the zine and the keys with it.
  const keep = () => { if (!z.contains(document.activeElement)) { stage.dataset.pt = ''; stage.focus({ preventScroll: true }) } }
  stage.addEventListener('blur', () => delete stage.dataset.pt)
  // Firefox leaves a tabbed-to stage below the fold: bring all of it, and its ring, into view.
  stage.addEventListener('focus', () => { if (!stage.dataset.pt && stage.matches(':focus-visible')) stage.scrollIntoView({ block: 'nearest' }) })
  prev.addEventListener('click', () => { keep(); go(k - 1) })
  next.addEventListener('click', () => { keep(); go(k + 1) })
  fold.addEventListener('click', () => { keep(); toggle() })
  // Keys work wherever focus is inside the zine; Enter and Space toggle the fold from the stage only,
  // so they still press a focused button.
  z.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    delete stage.dataset.pt
    const to = ({ ArrowLeft: k - 1, ArrowRight: k + 1, Home: 0, End: list.length - 1 } as Record<string, number>)[e.key]
    if (to !== undefined) { e.preventDefault(); if (e.key === 'Home' || e.key === 'End') { queue = 0; if (busy) pend = to; else if (to !== k) jump(to) } else go(to) }
    else if (e.target === stage && (e.key === 'Enter' || e.key === ' ') && list[k].fold) { e.preventDefault(); toggle() }
  })

  // ---- Gestures. A drag holds the leaf's corner; a press that never moves turns a page. ----
  type Press = { id: number; x: number; y: number; mouse: boolean; corner: boolean; left: boolean; bot: boolean; moved: boolean; own: boolean; d: 1 | -1; P0: V; hist: [number, number, number][] }
  let g: Press | null = null, hv: PointerEvent | null = null
  // A move into the fold-out's panels walks the stops; a corner may still turn the shut leaf whole.
  const foldable = (d: number, corner: boolean) => {
    const b = list[k + d]
    return !busy && !!gl && !still() && !list[k].o && !!b && (!b.o || corner)
  }
  const zoomed = () => (visualViewport?.scale ?? 1) > 1.01
  visualViewport?.addEventListener('resize', () => z.classList.toggle('zoomed', zoomed()))
  const where = (e: PointerEvent) => {
    const r = bk.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
    const c = Math.hypot(pw(), ph()) / 5 // the corner's reach
    return { on: x > 0 && y > 0 && x < r.width && y < r.height, left: x < r.width / 2, bot: y >= r.height / 2, corner: (x < c || x > r.width - c) && (y < c || y > r.height - c) }
  }
  // A pointer in curl space for the leaf in motion.
  const toCurl = (e: { clientX: number; clientY: number }, c: Turn): V => {
    const r = bk.getBoundingClientRect(), W = pw(), H = ph()
    const x = e.clientX - r.left - W, y = e.clientY - r.top
    return [c.dir * x, c.bot ? y : H - y]
  }
  // A press that never moved. Right of centre turns forward, left of it back; on the shut fold-out it
  // unfolds. The bare mat beside the cover and back does nothing.
  const tap = (e: PointerEvent) => {
    const w = where(e), bare = !w.on || (k === 0 ? w.left : k === list.length - 1 ? !w.left : false)
    if (bare && !busy && !list[k].o) return
    from = w.bot ? 'bottom' : 'top'
    if (atFold() && !(w.left && shut)) { from = 'bottom'; return toggle() } // once folded by a press, the next press back moves on
    if (k === 0) return go(1)
    if (k === list.length - 1) return go(k - 1)
    const r = stage.getBoundingClientRect()
    const open = !!list[k].o
    go(k + (e.clientX < r.left + r.width / 2 ? -1 : 1))
    shut = open && atFold()
  }
  // A held leaf let go: on over, or back flat, carrying the finger's speed.
  const release = async (turned: boolean, v: V) => {
    const a = list[k], c = cur!, W = pw(), H = ph()
    busy = true; c.peel = false; mark()
    if (turned) { k = stopOf(clamp(pg() + c.dir * 2, 0, last)); show() }
    await Promise.all([chase(turned ? [-W, H] : [W, H], 13, v), slide(x0(a.p), x0(list[k].p), 1)])
    if (cur === c) end(turned)
    land()
  }
  // The pointer's speed at release, from its last 90 ms; none if it was held still for 60 ms first.
  const speed = (h: Press, at: number): V => {
    const s = h.hist, a = s[0], b = s[s.length - 1]
    if (!b || at - b[0] > 60) return [0, 0]
    const dt = (b[0] - a[0]) / 1000
    return dt > 0.008 ? [(b[1] - a[1]) / dt, (b[2] - a[2]) / dt] : [0, 0]
  }
  let raf = 0
  const frame = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render() }) }
  stage.addEventListener('pointerdown', (e) => {
    stage.dataset.pt = ''; keep()
    if (!e.isPrimary) { if (g?.own && cur) release(false, [0, 0]); g = null; return } // a second finger: the browser's pinch
    if (e.button !== 0 || g || (e.pointerType === 'touch' && zoomed())) return
    if (cur?.peel && ch) { const c = ch.to, W = pw(), H = ph(); if (c[0] === W && c[1] === H) drop() } // a peel on its way down does not decide this press
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse', ...where(e), moved: false, own: false, d: 1, P0: [0, 0], hist: [] }
    if (cur?.peel && !busy) { ch?.done(); ch = null; g.d = cur.dir; g.own = true; g.P0 = cur.P; cur.peel = false; mark() } // a press on the peel takes it over where it stands
    stage.setPointerCapture(e.pointerId)
  })
  stage.addEventListener('pointermove', (e) => {
    if (!g) { if (e.pointerType === 'mouse') hover(e); return }
    if (e.pointerId !== g.id) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    if (!g.moved) {
      if (Math.hypot(dx, dy) < (g.mouse ? 4 : 10)) return
      if (!g.own && !(g.mouse && g.corner) && Math.abs(dy) > Math.abs(dx)) { g = null; return } // mostly vertical: the browser's scroll
      g.moved = true
      if (!g.own) {
        g.d = g.mouse && g.corner ? (g.left ? -1 : 1) : dx < 0 ? 1 : -1
        if (foldable(g.d, g.corner)) {
          const h = g
          h.own = true; h.P0 = [pw(), ph()]
          begin(h.d, h.bot).then((ok) => { if (!ok && g === h) h.own = false; else if (g !== h && cur) release(false, [0, 0]); else frame() })
        }
      }
    }
    if (g.own && cur) {
      const p = toCurl(e, cur), q = toCurl({ clientX: g.x, clientY: g.y }, cur)
      cur.P = [g.P0[0] + p[0] - q[0], g.P0[1] + p[1] - q[1]]
      g.hist.push([e.timeStamp, cur.P[0], cur.P[1]])
      while (g.hist.length > 2 && e.timeStamp - g.hist[0][0] > 90) g.hist.shift()
      frame()
    }
  })
  stage.addEventListener('pointerup', (e) => {
    if (!g || e.pointerId !== g.id) return
    const h = g, dx = e.clientX - h.x, dy = e.clientY - h.y
    g = null
    if (h.own) {
      if (!cur) return // the leaf is still loading; nothing was lifted
      // A cover has no page beside it to cross, so it turns a little before the spine.
      const v = speed(h, e.timeStamp), x = cur.P[0], at = k === 0 || k === list.length - 1 ? 0.5 * pw() : 0
      const turned = !h.moved || x + v[0] * 0.12 < at || (!h.mouse && x - h.P0[0] <= -40 && v[0] < 60) // a finger's swipe commits at 40 px
      return void release(turned, v)
    }
    if (!h.moved) return tap(e)
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) go(k + (dx < 0 ? 1 : -1))
  })
  stage.addEventListener('pointercancel', (e) => {
    if (g?.id !== e.pointerId) return
    const own = g.own
    g = null
    if (own && cur) release(false, [0, 0])
  })
  stage.addEventListener('dragstart', (e) => e.preventDefault()) // a dragged image would cancel the pointer

  // Hover, mouse only. Near a corner the leaf lifts toward the pointer and follows it there; on the
  // shut fold-out the left page lifts the flap, and the lifted flap comes down before a peel.
  const peel = (e: PointerEvent, c: Turn) => {
    const W = pw(), H = ph(), p = toCurl(e, c), vx = p[0] - W, vy = p[1] - H, l = Math.hypot(vx, vy)
    const n: V = l > 1 ? [vx / l, vy / l] : [-Math.SQRT1_2, -Math.SQRT1_2], s = clamp(0.06 * W + 0.35 * l, 0.06 * W, 0.16 * W)
    chase([W + n[0] * s, H + n[1] * s], 24)
  }
  const retract = () => {
    const c = cur!
    chase([pw(), ph()], 30).then(() => { if (cur === c && c.peel && ch === null) { end(false); if (!busy) ovOn(needOv(list[k])); if (hv) hover(hv) } })
  }
  const peek = (want: number) => {
    if (want === peekTo || still()) return
    const a = fa, me = ++peekRun; peekTo = want
    spring(want ? 22 : 34, (q) => { if (me === peekRun && !busy) setFlap(lerp(a, want, q)) })
      .then(() => { if (me === peekRun && hv) hover(hv) })
  }
  let lifting = false
  const hover = (e: PointerEvent) => {
    hv = e
    if (busy || g || lifting || still() || !gl || list[k].o) return
    const w = where(e), d = w.left ? -1 : 1, want = w.on && w.corner && foldable(d, true)
    if (cur) {
      if (!cur.peel) return
      if (want && cur.dir === d && cur.bot === w.bot) return peel(e, cur)
      return ch?.to[0] === pw() && ch?.to[1] === ph() ? undefined : retract()
    }
    if (!want) return peek(fine.matches && atFold() && w.on && w.left ? 14 / 180 : 0)
    if (fa > 0) return peek(0)
    lifting = true
    begin(d as 1 | -1, w.bot, true).then((ok) => { lifting = false; if (ok && hv) hover(hv) })
  }
  stage.addEventListener('pointerleave', () => {
    hv = null
    if (g) return
    if (cur?.peel) retract(); else if (!busy && !cur && !list[k].o) peek(0)
  })

  // ---- Size. The page follows the column; the canvas covers the book and M around it. ----
  let ow = 0
  const fit = () => {
    if (busy) { refit = true; return }
    drop()
    const W = pw(), dpr = Math.min(3, devicePixelRatio || 1), tw = clamp(Math.ceil(W * dpr), 256, 2048)
    LIM = Math.min(M, parseFloat(getComputedStyle(stage).paddingTop)) - 8
    gl?.size(2 * W + 2 * M, ph() + 2 * M, dpr)
    if (Math.abs(tw - TW) > TW * 0.15) { TW = tw; for (const p of tex.values()) p.then((x) => gl?.drop(x), () => {}); tex.clear() }
    jump(k)
    prep()
  }
  // Width only, a frame later: acting inside the callback made WebKit log a ResizeObserver loop.
  new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width)
    if (w !== ow) { ow = w; requestAnimationFrame(fit) }
  }).observe(stage)
  shown = [0]
  rest()
  z.dataset.ready = ''
}
