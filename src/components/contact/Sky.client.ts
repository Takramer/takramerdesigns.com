// 17 December: the sky's WebGL context is made after the page's first frame, not as this module runs (desktop LCP).
import { skyAt, subsolar, weather, loop, still, type Wx } from '../foot/sky'
import { palette, mix, ok } from '../foot/palette'
import { NORTH } from '../../data/land'

const C = document.querySelector<HTMLCanvasElement>('.ksky')
const html = document.documentElement
if (C && !matchMedia('(prefers-contrast: more), (forced-colors: active)').matches) {
  // The time the sky shows: the sun clock's, so the slider scrubs it.
  const clock = document.querySelector<HTMLElement>('.cw .sunclock'), ctl = document.querySelector('.cw-ctl'), foot = document.querySelector('footer'), words = document.querySelector('.fa-text')
  const when = () => { const a = clock?.dataset.at; return a ? Date.parse(a) : Date.now() + (+clock?.dataset.off! || 0) * 6e4 }
  let wx: Wx | null = null
  weather().then((w) => { wx = w; lastRamp = -1e9 })

  let gl: WebGLRenderingContext | null = null, tex: WebGLTexture | null = null
  const u: Record<string, WebGLUniformLocation | null> = {}
  // Part 17 (Thomas, on his phone: "When scrolling quickly on mobile the sun line is very jittery"): the canvas was
  // fixed and redrew the line where the map stood, 30 times a second at most, from the scroll the main thread saw;
  // a phone scrolls the page on its own thread, faster, so the line trailed the map and caught up in steps. Now
  // the canvas lies on the page itself, as tall as it is, and scrolls with it: nothing in it depends on the scroll,
  // the map, the words and the content's end are measured once per layout, and only time moves it. The colour field
  // repeats each screen height (VH, the height when the width was last set, so the iPhone's bar coming and going
  // changes nothing) instead of standing still behind the page.
  const phone = matchMedia('(max-width: 599px)')
  let k = 1, W = 0, H = 0, VH = innerHeight
  const L = { map: [0, 0, 1, 1], txt: 1e6, txtR: 1e6, end: 0, fall: 0, foot: 0 }
  const layout = () => {
    const y = scrollY, map = clock?.getBoundingClientRect(), tr = words?.getBoundingClientRect(), cr = ctl?.getBoundingClientRect(), fr = foot?.getBoundingClientRect()
    L.map = map ? [map.left, map.top + y, map.width || innerWidth, map.height || VH] : [0, 0, innerWidth, VH]
    L.txt = tr ? tr.top + y : 1e6
    L.txtR = tr && tr.right < innerWidth - 64 ? tr.right : 1e6 // a right edge only where the words stop short of the screen's (desktop)
    L.end = cr ? cr.bottom + y : 2 * VH
    L.fall = tr ? tr.top + y : fr ? fr.top + y : L.end + VH // where the day has fallen into the footer's dark
    L.foot = fr ? fr.bottom + y : document.documentElement.scrollHeight
  }
  const size = () => {
    layout()
    W = document.documentElement.clientWidth; H = L.foot
    // ponytail: one canvas the page's height (2 to 2.5 screens here); the GPU's largest buffer caps its density.
    const cap = gl ? Math.min(...(gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array)) : 4096
    k = Math.min(devicePixelRatio, phone.matches ? 1 : 1.25, cap / H, cap / W)
    C.style.height = `${H}px` // to the fraction: a whole pixel more made the page 1 px taller
    C.width = Math.round(W * k); C.height = Math.round(H * k)
    if (gl) gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
  }

  // The palette at every sun height from -20 to +12 degrees, morning and evening, as a 128 x 8
  // texture (rows: morning roles 0-3, evening roles 0-3), OKLab packed in bytes.
  const RW = 128
  const ramp = (t: number) => {
    const lit = skyAt(t).lit, d = new Uint8Array(RW * 8 * 4)
    for (let i = 0; i < RW; i++) for (let pm = 0; pm < 2; pm++) {
      const [p] = palette(wx, { sun: -20 + (32 * i) / (RW - 1), pm: !!pm, lit })
      p.forEach((c, r) => { const o = ((pm * 4 + r) * RW + i) * 4; d[o] = c[0] * 255; d[o + 1] = (c[1] / 0.4 + 0.5) * 255; d[o + 2] = (c[2] / 0.4 + 0.5) * 255; d[o + 3] = 255 })
    }
    gl!.bindTexture(gl!.TEXTURE_2D, tex)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, RW, 8, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, d)
  }

  const FS = `precision highp float;
uniform vec2 Z;uniform float T,F,SC,NIGHT,DEEP,DAY,HI,VH;uniform vec2 DESC;uniform vec3 SUN,CB,P[4];uniform vec4 MAP,TXT;uniform sampler2D RAMP;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float W(vec2 p){return n(p)*.65+n(p*2.1+3.7)*.35;}
float q(vec2 d){d.y-=floor(d.y+.5);return dot(d,d);}
vec3 L(vec3 c){float l=c.x+.3963*c.y+.2158*c.z,m=c.x-.1056*c.y-.0639*c.z,s=c.x-.0895*c.y-1.2915*c.z;l*=l*l;m*=m*m;s*=s*s;return max(vec3(4.0767*l-3.3077*m+.2310*s,-1.2684*l+2.6098*m-.3413*s,-.0042*l-.7034*m+1.7076*s),0.);}
vec3 rp(float e,float r){vec3 t=texture2D(RAMP,vec2((.5+clamp((e+20.)/32.,0.,1.)*127.)/128.,(r+.5)/8.)).rgb;return vec3(t.r,(t.g-.5)*.4,(t.b-.5)*.4);}
void main(){
vec2 px=vec2(gl_FragCoord.x,Z.y-gl_FragCoord.y);
float a=Z.x/VH;vec2 p=vec2(px.x,VH-px.y)/VH;
p+=(vec2(W(p*1.2+vec2(T*.07,-T*.05)),W(p*1.2+vec2(5.2-T*.06,1.3+T*.045)))-.5)*.6;
vec2 c0=vec2(a*(.18+.12*sin(T*.31)),.72+.18*cos(T*.23+1.));
vec2 c1=vec2(a*(.55+.2*sin(T*.19+2.)),.32+.2*cos(T*.27+4.));
vec2 c2=vec2(a*(.88+.1*sin(T*.23+5.)),.78+.15*cos(T*.17+2.));
vec2 c3=vec2(a*(.72+.16*sin(T*.13+1.)),.12+.14*cos(T*.21+3.));
float w0=exp(-q(p-c0)/.16),w1=exp(-q(p-c1)/.2),w2=exp(-q(p-c2)/.12),w3=exp(-q(p-c3)/.1);
// the place under this pixel on the map's projection (360 x 132 units, NORTH at the top), and the sun's height there
float lon=radians(-180.+360.*(px.x-MAP.x)/MAP.z),lat=radians(clamp(SUN.z-132.*(px.y-MAP.y)/MAP.w,-89.,89.));
float hl=lon-SUN.y,e=degrees(asin(sin(lat)*sin(SUN.x)+cos(lat)*cos(SUN.x)*cos(hl)))+(W(p*2.+T*.05)-.5)*3.;
// the sky: Charlotte's palette now (P, the footer's), so the whole page follows the time and the slider
float ws=w0+w1+w2+w3+1e-3;
vec3 k=(P[0]*w0+P[1]*w1+P[2]*w2+P[3]*w3+P[0]*1e-3)/ws;
// the line: where the sun is within about 5 degrees of the horizon, a quiet wash of the dawn or dusk
// palette for that spot, at most half strength and half its colour (Thomas: the full band looked on fire);
// morning and evening eased into each other across local noon and midnight, so there is no seam
float pm=smoothstep(-.35,.35,sin(hl)),bw=.5*exp(-e*e/24.);
vec3 km=(rp(e,0.)*w0+rp(e,1.)*w1+rp(e,2.)*w2+rp(e,3.)*w3)/ws,ke=(rp(e,4.)*w0+rp(e,5.)*w1+rp(e,6.)*w2+rp(e,7.)*w3)/ws;
// deep night (DEEP: Charlotte's sun 6 to 24 degrees under) takes the sky's light down by up to 60 per cent
k.x*=1.-.6*DEEP;
vec3 kb=mix(km,ke,pm);kb.yz*=.5;k=mix(k,kb,bw);
// day: a clear bright sky under the dark text, its light at .90 or more (carbon 13:1, graphite 6:1) and
// rising to about .96 as the sun climbs to noon (HI), its colour fuller. It holds over the content; below
// the last line it falls into the darker sky of the footer.
vec3 ky=k;ky.x=.90+.055*HI+(k.x-.5)*.03;ky.yz=mix(k.yz,vec2(-.018,-.058),.65)*(1.+.25*HI); // the palette pulled toward a clear azure
// and sunlight: a warm yellow wash riding two of the drifting points, fullest at noon
ky.yz=mix(ky.yz,vec2(-.004,.085),.75*HI*(w0+w2)/ws);ky.x+=.02*HI*(w0+w2)/ws;
float dw=DAY*(1.-smoothstep(DESC.x,DESC.y,px.y));
// otherwise: light held under .44 for the light text
k.x=k.x<.36?k.x:.36+.08*(1.-exp(-(k.x-.36)/.08));
k=mix(k,ky,dw*dw*(3.-2.*dw));
// slow caustics, softer by day
float n1=W(p*3.+vec2(T*.09,T*.04)),n2=W(p*3.3+vec2(4.-T*.07,1.+T*.05));k.x+=(.04-.025*dw)*pow(1.-abs(n1-n2),6.);
// carbon behind the footer's words: a rounded box 72 px clear of them, its edge warped by slow noise
// (never more than 65 px, so the words stay on carbon) and feathered over 180 px, so it breathes
vec2 bc=(TXT.xy+TXT.zw)*.5,bb=(TXT.zw-TXT.xy)*.5+72.*SC,bq=abs(px-bc)-bb+220.*SC;
float bd=length(max(bq,0.))+min(max(bq.x,bq.y),0.)-220.*SC;
bd+=(W(px/(260.*SC)+vec2(T*.05,-T*.04))-.5)*100.*SC+(W(px/(90.*SC)-vec2(T*.03,T*.06))-.5)*30.*SC;
float tb=1.-smoothstep(-20.*SC,160.*SC,bd);
k=mix(k,CB,tb);
k.x+=(h(gl_FragCoord.xy+F*vec2(91.7,37.3))-.5)*.02;
vec3 c=pow(L(k),vec3(.4545));
// stars, when it is night in Charlotte, and never on the line or the day side of the map
float nt=NIGHT*smoothstep(-2.,-10.,e)*(1.-tb);
if(nt>0.){vec2 cell=floor(px/(64.*SC));float r=h(cell*1.7+3.1);if(r<.06){vec2 sp=(cell+.2+.6*vec2(h(cell+.3),h(cell+7.1)))*64.*SC;
 c+=vec3(.9,.92,1.)*exp(-dot(px-sp,px-sp)/(1.6*SC*SC))*nt*(.55+.45*sin(T*(2.+r*30.)+r*80.));}}
gl_FragColor=vec4(c+(h(gl_FragCoord.xy+vec2(17.,F))+h(gl_FragCoord.xy*1.3+F)-1.)/255.,1);}`

  const init = () => {
    gl = C.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' })
    if (!gl) return
    const pr = gl.createProgram()!
    for (const [t, src] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, FS]] as const) {
      const sh = gl.createShader(t)!
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(pr, sh)
    }
    gl.linkProgram(pr)
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return (gl = null)
    gl.useProgram(pr)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v)
    for (const n of ['Z', 'T', 'F', 'SC', 'NIGHT', 'DEEP', 'DAY', 'HI', 'VH', 'DESC', 'P', 'SUN', 'CB', 'MAP', 'TXT', 'RAMP']) u[n] = gl.getUniformLocation(pr, n)
    gl.uniform1i(u.RAMP, 0); gl.uniform3fv(u.CB, ok('#141414'))
    lastRamp = -1e9
    html.classList.add('ksky-live')
  }

  document.querySelector('.cw-rs input')?.addEventListener('input', () => drawNow())

  let day = 0, ft = Math.random() * 300, last = 0, lastRamp = -1e9, pal = palette(null, skyAt(when()))[0], foot0 = ''
  const frame = (t: number) => {
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0
    last = t
    const at = when()
    const s = skyAt(at), [tp, sp] = palette(wx, s)
    // eased, so a quick drag of the slider glides rather than jumps
    pal = pal.map((c, j) => mix(c, tp[j], dt ? Math.min(1, dt * 6) : 1))
    ft += dt * 0.6 * sp
    // day or not, with the tokens flipped at once and the sky eased across in about half a second
    const isDay = s.sun >= 8
    html.classList.toggle('ksky-day', isDay)
    day += ((isDay ? 1 : 0) - day) * (dt ? Math.min(1, dt * 5) : 1)
    if (!gl) return
    if (Math.abs(at - lastRamp) > 6e4) { ramp(at); lastRamp = at }
    const [dec, lon] = subsolar(at)
    gl.uniform2f(u.Z, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.uniform1f(u.VH, VH * k); gl.uniform1f(u.T, ft); gl.uniform1f(u.F, (t / 41) % 97); gl.uniform1f(u.SC, k)
    gl.uniform3fv(u.P, pal.flat())
    gl.uniform1f(u.NIGHT, Math.max(0, Math.min(1, (-6 - s.sun) / 6))); gl.uniform1f(u.DEEP, Math.max(0, Math.min(1, (-6 - s.sun) / 18)))
    gl.uniform1f(u.DAY, day); gl.uniform1f(u.HI, Math.max(0, Math.min(1, (s.sun - 8) / 28)))
    // All in the page's own coordinates (layout(), once per layout), so a scroll changes none of them.
    gl.uniform2f(u.DESC, L.end * k, L.fall * k)
    gl.uniform3f(u.SUN, dec * Math.PI / 180, lon * Math.PI / 180, NORTH)
    gl.uniform4f(u.MAP, L.map[0] * k, L.map[1] * k, L.map[2] * k, L.map[3] * k)
    // carbon from the screen's left edge and down to the page's end; a right edge only where the words stop short of it (desktop)
    gl.uniform4f(u.TXT, -1e6, L.txt * k, L.txtR * k, 1e6)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    // Past the page's end (under Safari's floating bar on an iPhone, or a bounce) the page's own background shows; the
    // canvas lies on the page now and stops there, so that background takes the sky's carbon as drawn (its 2.2 curve
    // lifts #141414 a little), read once from the page's last pixel, which always lies under the words' carbon.
    if (!foot0) { const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); foot0 = `rgb(${px[0]} ${px[1]} ${px[2]})`; html.style.setProperty('--ksky-end', foot0) }
  }
  const drawNow = () => frame(performance.now())

  // The context is made once the page's first frame has painted (17 December): made as the script ran, it held that
  // frame back, the title with it. The canvas fades in over 900 ms anyway (Sky.astro).
  requestAnimationFrame(() => setTimeout(() => { init(); size(); drawNow() }))
  // A new width lays the page out again; a height alone (a phone's bar sliding away) changes nothing on the page.
  let lastW = innerWidth
  addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; VH = innerHeight; size(); drawNow() })
  new ResizeObserver(() => { size(); drawNow() }).observe(document.body) // fonts, the map's sentence wrapping: the page's height
  document.fonts?.ready.then(() => { size(); drawNow() })
  C.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; html.classList.remove('ksky-live') })
  C.addEventListener('webglcontextrestored', () => { init(); size(); drawNow() })
  drawNow()
  // ponytail: the canvas covers the whole page, so loop() pauses only on a hidden tab. No scroll listener: under
  // reduced motion the one frame lies on the page and scrolls with it.
  loop(html, frame)
}
