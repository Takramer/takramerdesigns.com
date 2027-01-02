// 17 December: the footer's WebGL context is made as the footer nears view, not as this module runs (desktop LCP).
import { weather, loop, near, still, type Wx } from './sky'
import { palette, mix } from './palette'
const box = document.querySelector<HTMLElement>('.fa-flow'), C = box?.querySelector('canvas')
if (box && C && !matchMedia('(prefers-contrast: more), (forced-colors: active)').matches) {

  // The palette follows the clock on every frame, so one phase fades into the next as the sun moves
  // (each change takes 10 to 20 minutes in Charlotte) instead of stepping every five minutes (Thomas,
  // 19 November). ease(k) moves the shown colours a share k toward the target, so a new weather
  // reading still comes in over about a second and a half.
  let wx: Wx | null = null, [pal, speed, storm] = palette(null)
  const ease = (k: number) => { const [p, sp, st] = palette(wx); pal = pal.map((c, j) => mix(c, p[j], k)); speed = sp; storm = st }

  let gl: WebGLRenderingContext | null = null
  const u: Record<string, WebGLUniformLocation | null> = {}
  const size = () => {
    const k = Math.min(devicePixelRatio, 1.5)
    C.width = Math.round(C.clientWidth * k); C.height = Math.round(C.clientHeight * k)
    if (gl) gl.viewport(0, 0, C.width, C.height)
  }
  const init = () => {
    gl = C.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' })
    if (!gl) return
    const p = gl.createProgram()!
    for (const [t, src] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, `precision highp float;
uniform vec2 Z,S;uniform float T,F,G;uniform vec3 P[4],M;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float W(vec2 p){return n(p)*.65+n(p*2.1+3.7)*.35;}
vec3 L(vec3 c){float l=c.x+.3963*c.y+.2158*c.z,m=c.x-.1056*c.y-.0639*c.z,s=c.x-.0895*c.y-1.2915*c.z;l*=l*l;m*=m*m;s*=s*s;return max(vec3(4.0767*l-3.3077*m+.2310*s,-1.2684*l+2.6098*m-.3413*s,-.0042*l-.7034*m+1.7076*s),0.);}
void main(){vec2 u=gl_FragCoord.xy/Z;float a=Z.x/Z.y;vec2 p=vec2(u.x*a,u.y);
vec2 d=vec2(M.x*a,M.y)-p;p+=d*M.z*.22*exp(-dot(d,d)/.09);
p+=(vec2(W(p*1.2+vec2(T*.07,-T*.05)),W(p*1.2+vec2(5.2-T*.06,1.3+T*.045)))-.5)*.6;
vec2 c0=vec2(a*(.18+.12*sin(T*.31)),.72+.18*cos(T*.23+1.));
vec2 c1=vec2(a*(.55+.2*sin(T*.19+2.)),.32+.2*cos(T*.27+4.));
vec2 c2=vec2(a*(.88+.1*sin(T*.23+5.)),.78+.15*cos(T*.17+2.));
vec2 c3=vec2(a*(.72+.16*sin(T*.13+1.)),.12+.14*cos(T*.21+3.));
float w0=exp(-dot(p-c0,p-c0)/.16),w1=exp(-dot(p-c1,p-c1)/.2),w2=exp(-dot(p-c2,p-c2)/.12),w3=exp(-dot(p-c3,p-c3)/.1);
vec3 k=(P[0]*w0+P[1]*w1+P[2]*w2+P[3]*w3+P[0]*1e-3)/(w0+w1+w2+w3+1e-3);
float c=length(k.yz);k.yz*=mix(S.x,1.,smoothstep(.06,.18,c));k.x+=G*.1*exp(-dot(p-c3,p-c3)/.3);
k.x=k.x<S.y?k.x:S.y+.16*(1.-exp(-(k.x-S.y)/.16));
k.x+=(h(gl_FragCoord.xy+F*vec2(91.7,37.3))-.5)*.035;
vec3 o=pow(L(k),vec3(.4545));
gl_FragColor=vec4(o+(h(gl_FragCoord.xy+vec2(17.,F))+h(gl_FragCoord.xy*1.3+F)-1.)/255.,1);}`]] as const) {
      const sh = gl.createShader(t)!
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return (gl = null)
    gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    for (const k of ['Z', 'S', 'T', 'F', 'G', 'P', 'M']) u[k] = gl.getUniformLocation(p, k)
    box.classList.add('live')
  }

  // Phones: the band is the footer's only picture, with no words over most of it, so its colour runs
  // richer (pale chroma up to x1.4; already vivid colour is left alone) and its light may rise further (0.46 against 0.42; 0.6 read pale, 17 November) before the soft ceiling.
  const phone = matchMedia('(max-width: 599px)')
  // The pointer: a soft attractor that eases in while it moves over the band and lets go after a second.
  // A finger gets it too: touching the band pulls the flow toward the touch until the page scrolls.
  const m = [0.5, 0.5, 0], aim = [0.5, 0.5, 0]
  let moved = 0
  const pull = (e: PointerEvent) => {
    const r = C.getBoundingClientRect(), y = e.clientY - r.top
    if (y < 0 || y > r.height) return
    aim[0] = (e.clientX - r.left) / r.width; aim[1] = 1 - y / r.height; moved = performance.now()
  }
  box.parentElement!.addEventListener('pointermove', pull, { passive: true })
  box.parentElement!.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') pull(e) }, { passive: true })

  // ponytail: the flow's clock starts at a random place so two page views never open on the same frame.
  let ft = Math.random() * 300, last = 0, pulse = 0, nextPulse = 8000
  const frame = (t: number) => {
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0
    // The flow's speed: 0.45 a second, 2.5 times the first cut, which read as a still (Thomas, 19
    // November). The colour points now loop in 45 to 80 seconds: slow enough to stay in the background.
    last = t; ft += dt * 0.45 * speed; ease(Math.min(1, dt * 2))
    aim[2] = t - moved < 1200 ? 1 : 0
    for (let i = 0; i < 3; i++) m[i] += (aim[i] - m[i]) * Math.min(1, dt * 2)
    // A storm: now and then a slow, soft swell of light, never a flash.
    let g = 0
    if (storm && !still) { if (t > nextPulse) { pulse = t; nextPulse = t + 7000 + Math.random() * 9000 } g = Math.max(0, Math.sin(Math.min(1, (t - pulse) / 1400) * Math.PI)) }
    if (!gl) return
    gl.uniform2f(u.Z, C.width, C.height); gl.uniform2f(u.S, phone.matches ? 1.4 : 1, phone.matches ? 0.46 : 0.42); gl.uniform1f(u.T, ft); gl.uniform1f(u.F, (t / 41) % 97); gl.uniform1f(u.G, g)
    gl.uniform3fv(u.P, pal.flat()); gl.uniform3fv(u.M, m)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  // The context and its shader are made as the footer nears view, with the weather. Made as the page's
  // script ran, they held back its first frame, the headline with it (desktop LCP, 17 December).
  // Until then the CSS gradient under the canvas stands in, as it does without WebGL.
  new ResizeObserver(() => { size(); frame(performance.now()) }).observe(C)
  C.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; box.classList.remove('live') })
  C.addEventListener('webglcontextrestored', () => { init(); size() })
  // The reading arrives as the footer nears view; the palette eases to it over 1.5 seconds.
  near(box, () => {
    init(); size(); frame(performance.now())
    weather().then((w) => { wx = w; if (still) { ease(1); frame(performance.now()) } })
    loop(box, frame)
  })
}
