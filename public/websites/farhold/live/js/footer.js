// Footer (direction-v2 §8, v4): space shader + ship in one canvas, six planets with moons and
// clouds, holding flight with RCS corrections, pointer parallax, the jump on its own every 18 s
// (pause button), readout and controls, the dispatch sign-up (a demo: it sends nothing).
// Timeline values come from jump.js (pure, checked by jump.check.mjs).
import * as THREE from 'three';
import { loadTern, bellyLight, silhouette } from './tern.js';
import { jumpState, flight, smooth, PLANETS, JUMP_MS, PUFFS_WINDUP, PUFFS_BRAKE, stopLine } from './jump.js';

export { jumpState };

const AUTO_MS = 18000;  // hold between jumps
const FIRST_MS = 8000;  // the first jump after the footer comes into view
const HOLD_MS = 400;    // pause and play ease all footer motion over this long
const SIMPLE_MS = 400; // reduced motion / no WebGL: cross-fade through 50% black
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

// Scene numbers per breakpoint (§8.1). ship: [x fraction, centre px above the apex, length px];
// vp: [x fraction, px above the apex], the centre the star field is laid out around;
// rK: planet radius / width; sy: sun height, tuned so the lit band at the apex is 150 / 110 / 90 px.
// ponytail: x positions are minimums; layoutScene() pushes the ship and moon clear of the text.
function layoutFor(w) {
  // ponytail: apexUp 320 at 1280+ (spec 360): v3's planet line and six-link Yard column need the 40 px in a 900 px footer
  // foot: the bottom bar's strip below the first screen (--sf-legal in footer.css), so the scene fills the screen on arrival
  if (w >= 1024) return { ship: [0.66, 150, 190], vp: [0.80, 60], apexUp: w >= 1280 ? 320 : 300, foot: w >= 1440 ? 76 : w >= 1280 ? 108 : 0, rK: 1.15, sy: 0.44, ref: 1440, sxMax: 0.40 };
  if (w >= 768) return { ship: [0.62, 130, 150], vp: [0.92, 95], apexUp: 300, foot: 0, rK: 1.25, sy: 0.50, ref: 768, sxMax: 0.50 };
  return { ship: [0.58, 0, 140], vp: [0.86, 0], apexUp: 300, foot: 0, rK: 1.33, sy: 0.66, ref: 390, sxMax: 0.44 };
}

const VERT = /* glsl */`void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform float uDpr, uTime, uShort, uMaxR, uScrimY, uBottom;
uniform vec2 uVP, uApex, uOffFar, uOffNear, uOffPlanet;
uniform float uR, uZoom, uDrop, uDetail, uAtmo, uSeed, uDrift, uCloudDrift, uDim;
uniform float uPull, uClouds;
uniform vec3 uS, uMoon;
uniform vec3 uA, uB, uC, uAtmoCol, uSunCol, uGlowCol, uRingCol;
uniform float uH, uBanding, uGlowTh, uGlowCut, uRidged;
uniform vec2 uNoise, uRingGap;
uniform vec4 uRing; // inner, outer, tilt (rad), alpha
uniform vec4 uQ[4];  // text boxes (x0, y0, x1, y1): stars and glow stay out of them

float quiet(vec2 p, vec2 soft) { // 1 inside a text box, 0 beyond soft px (x and y fall off separately)
  float q = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 dd = max(max(uQ[i].xy - p, p - uQ[i].zw), 0.) / soft;
    q = max(q, 1. - smoothstep(0., 1., length(dd)));
  }
  return q;
}

float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0., a = .5, n = 0.;
  for (int i = 0; i < OCT; i++) { s += a * vnoise(p); n += a; p = mat2(.8, -.6, .6, .8) * p * 2.07 + vec2(13.7, 7.3); a *= .5; } // turned each octave: no square cells
  return clamp((s / n - .5) * 2.2 + .5, 0., 1.);
}
float ridged(vec2 p) {
  float s = 0., a = .5, n = 0.;
  for (int i = 0; i < OCT; i++) { float v = 1. - abs(2. * vnoise(p) - 1.); s += a * pow(v, 11.); n += a; p = p * 2.13 + vec2(5.1, 1.7); a *= .5; }
  return s / n * 2.2;
}

// One star per angular cell around VP. p is already offset (drift, parallax, pull).
vec3 starLayer(vec2 p, float cells, float seed) {
  vec2 rel = p - uVP;
  float r = length(rel);
  float turn = atan(rel.y, rel.x) / 6.2831853 + .5;
  float ci = floor(turn * cells);
  vec3 acc = vec3(0.);
  for (int k = -1; k <= 1; k++) {
    float c = mod(ci + float(k), cells);
    vec2 key = vec2(c, seed);
    float h1 = hash(key), h2 = hash(key + 17.17), h3 = hash(key + 41.3), h4 = hash(key + 71.9);
    float rn = sqrt(h1);
    float da = fract(turn - (c + h3) / cells + .5) - .5;
    float d = length(vec2(abs(da) * 6.2831853 * r, r - rn * uMaxR));
    float m = 1. - smoothstep(.1, 1.4, d);
    float b = (.22 + .78 * h2 * h2) * (.82 + .18 * sin(uTime * (.6 + 2. * h3) + h1 * 60.));
    b *= smoothstep(.02, .15, rn); // clear space around VP
    vec3 sc = mix(vec3(1.), mix(vec3(.75, .85, 1.), vec3(1., .88, .69), step(.95, h4)), step(.85, h4));
    acc += sc * b * m;
  }
  return acc;
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr;   // CSS px, y up
  vec3 col = vec3(0.);
  float qq = quiet(p, vec2(96.)), qs = quiet(p, vec2(640., 200.)), qa = quiet(p, vec2(320., 320.));

  // stars and rays: the first layer is the near one (drifts and parallaxes more)
  vec2 pp = uVP + (p - uVP) * (1. + uPull); // charge: stars slide toward VP
  vec3 st = starLayer(pp + uOffNear, 180., uSeed) + starLayer(pp + uOffFar, 260., uSeed + 3.1);
#if LAYERS > 2
  st += starLayer(pp + uOffFar, 340., uSeed + 7.7);
#endif
  st = min(st, vec3(9.)) * (1. - quiet(p, vec2(24.))); // no star inside a text box

  // planet: zooms toward VP and drops with the jump
  float Rs = uR * uZoom;
  vec2 C = uVP + (vec2(uApex.x, uApex.y - uR) + uOffPlanet - uVP) * uZoom - vec2(0., uDrop);
  vec2 d = (p - C) / Rs;
  float rr = length(d);
  float aa = 1.2 / Rs;
  float disc = 1. - smoothstep(1. - aa, 1. + aa, rr);
  float nz = sqrt(max(0., 1. - rr * rr));
  vec3 n = vec3(d, nz);
  float ndl = dot(n, uS);
  float lit = smoothstep(-.04, .10, ndl);

  vec3 surf = vec3(0.);
  if (rr < 1. + 2. * aa) {
    // surface, mapped along the horizon (x) and toward the viewer (y) so it foreshortens at the limb
    float lon = atan(n.x, n.y);
    vec2 sc = vec2(1. - .85 * uBanding, 1.) * uNoise * 9.;
    vec2 uv = vec2(lon + uDrift, nz) * sc;
    float n1 = mix(.5, fbm(uv), uDetail);
    vec3 ramp = mix(mix(uA, uB, smoothstep(.0, .5, n1)), uC, smoothstep(.5, 1., n1));
    float shade = mix(.55, 1., smoothstep(0., .22, ndl));
    float limb = .35 + .65 * pow(nz, .4);
    float light = lit * shade * limb * 1.5;
    surf = ramp * uSunCol * light;
    // night glow: clustered specks (cities) or ridged fissures (lava)
    float specks = vnoise(uv * 12. + 5.) * (.35 + .9 * fbm(uv * .5 + 3.));
    float n2 = mix(specks, ridged(uv * .9 + 7.), uRidged);
    float glowMask = smoothstep(uGlowTh, uGlowTh + .12, n2) * uDetail;
    surf += uGlowCol * glowMask * (1. - lit * uGlowCut) * smoothstep(40., 220., p.y) * (1. - qq) * .9; // never under text
    // clouds: a second layer drifting against the surface
    if (uClouds > 0.) {
      vec2 cuv = vec2(lon + uCloudDrift, nz) * sc * .8 + 21.;
      cuv += .35 * vec2(fbm(cuv + 7.), fbm(cuv + 19.)); // warped, so the edges curl instead of stepping
      float cl = smoothstep(.5, .85, fbm(cuv));
      surf = mix(surf, vec3(.92, .94, .97) * uSunCol * light, cl * uClouds * uDetail);
    }
    surf += uAtmoCol * pow(1. - nz, 3.) * lit * .9 * uAtmo;
  }

  // moon: same sun, same zoom and drop as the planet; gone while the planet is plain
  vec2 Mc = uVP + (uMoon.xy - uVP) * uZoom - vec2(0., uDrop);
  float Mr = max(uMoon.z * uZoom, 1e-3);
  vec2 dm = (p - Mc) / Mr;
  float rm = length(dm);
  float mdisc = (1. - smoothstep(1. - 1.2 / Mr, 1. + 1.2 / Mr, rm)) * step(.5, uMoon.z) * smoothstep(.2, .8, uDetail);
  float nzm = sqrt(max(0., 1. - rm * rm));
  vec3 uSm = normalize(vec3(normalize(C + Rs * normalize(uS.xy) - Mc), -.35)); // from the glint, not the planet's sun vector
  float litm = smoothstep(-.02, .12, dot(vec3(dm, nzm), uSm));
  vec3 moon = vec3(.62, .60, .58) * uSunCol * litm * (.45 + .55 * pow(nzm, .3)) * 1.4 + uAtmoCol * .01;

  // atmosphere beyond the limb
  float h = max(rr - 1., 0.);
  vec2 ln = d / max(rr, 1e-4);
  float sunSide = smoothstep(-.2, .6, dot(ln, uS.xy));
  vec3 atm = uAtmoCol * exp(-h / uH) * (.25 + .75 * sunSide) * uAtmo;
  vec2 Lb = C + Rs * normalize(uS.xy);
  float bloom = exp(-dot(p - Lb, p - Lb) / (2. * pow(.16 * Rs, 2.)));
  bloom *= uDetail * (1. - .9 * qa);
  atm *= (1. + 2.2 * bloom) * (1. - .35 * qa); // light protection only: a strong mask reads as a box
  surf *= 1. + 1.2 * bloom;

  // ring: ellipse family around C, semi-axes 1.6R and R(1 + h)
  float ct = cos(uRing.z), sn = sin(uRing.z);
  vec2 q = mat2(ct, -sn, sn, ct) * (p - C);
  float ex = q.x / (1.6 * Rs);
  float rh = q.y / (Rs * sqrt(max(1. - ex * ex, 1e-4))) - 1.;
  float fw = fwidth(rh);
  float band = smoothstep(uRing.x - fw, uRing.x + fw, rh) * (1. - smoothstep(uRing.y - fw, uRing.y + fw, rh));
  band *= 1. - smoothstep(uRingGap.x - fw, uRingGap.x + fw, rh) * (1. - smoothstep(uRingGap.y - fw, uRingGap.y + fw, rh));
  band *= step(0., q.y) * step(abs(ex), 1.);
  float far = uS.x >= 0. ? p.x : uRes.x - p.x;
  float rshade = mix(.15, 1., smoothstep(.35 * uRes.x - 60., .35 * uRes.x + 60., far));
  // ponytail: from 600 up the top text row spans the footer, so the ring has no clear run: it stays off. Phones use the box mask.
  float qx = step(600., uRes.x);
  float ra = uRing.w * band * uDetail * (1. - max(qs, qx));

  // the planet's light never reaches the legal row, whatever the sun does
  float bf = smoothstep(uBottom, uBottom + 48., p.y);
  col = mix(st, moon, mdisc) + atm * bf;
  col = mix(col, uRingCol * uSunCol * rshade * 1.4, ra * bf);
  col = mix(col, surf * bf, disc);

  // sun glint at the limb point nearest the sun, plus a thin horizontal spike
  vec2 L = C + Rs * normalize(uS.xy);
  vec2 gl = p - L;
  float g2 = dot(gl, gl);
  float g = 2.2 * exp(-g2 / (2. * pow(.006 * Rs, 2.))) + .22 * exp(-g2 / (2. * pow(.035 * Rs, 2.)));
  float spike = .35 * exp(-gl.y * gl.y / 2.) * exp(-gl.x * gl.x / (2. * pow(.03 * Rs, 2.)));
  float qg = 1. - .995 * quiet(p, vec2(420., 160.)); // wide ramp: the halo is ~120 px, a 96 px cut showed as an edge
  col += uSunCol * (g + spike) * smoothstep(-.004, .004, rr - 1.) * uAtmo * qg * bf;

  col *= uDim; // the charge dims the world; the arrival brings it back

  // soft shoulder above .8, then linear -> sRGB, then dither
  col = max(col, 0.);
  col = mix(col, .8 + .2 * (1. - exp(-(col - .8) / .2)), step(.8, col));
  col = mix(col * 12.92, 1.055 * pow(col, vec3(1. / 2.4)) - .055, step(.0031308, col));
  col += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 255.;
  gl_FragColor = vec4(col, 1.);
}`;

// ---- The light, jump only (v4). The Tern's hoop opens the way: light gathers in the ring, then the tunnel
// pours out through it. Streaks are instanced quads moving through depth, drawn additively into a small
// half-float target; LIGHT_FRAG adds their glow from its mips, the tunnel wall and the white core, and is
// screened over the sky behind the ship, so she stays a silhouette against it. FLARE_FRAG is the one peak,
// drawn in front of her. Colour runs amber at the throat, white through the middle, ice blue at the rim.
const HEAT = /* glsl */`
vec3 heat(float k) { // by radius: amber at the throat, white through the middle, ice, then full blue at the rim
  vec3 c = mix(vec3(1., .56, .13), vec3(1., .84, .52), smoothstep(.0, .10, k));
  c = mix(c, vec3(1., .97, .90), smoothstep(.10, .24, k));
  c = mix(c, vec3(.66, .86, 1.), smoothstep(.24, .50, k));
  return mix(c, vec3(.13, .40, 1.), smoothstep(.50, .98, k));
}`;
const RAY_VERT = /* glsl */`
attribute vec4 iA, iB; // iA: cos, sin, radius off the axis, depth phase. iB: speed, width px, brightness, tint
uniform vec2 uRes, uLightVP;
uniform float uShort, uMaxR, uFlow, uStretch, uRays, uTwist;
varying vec2 vQ; varying vec3 vC;
${HEAT}
void main() {
  float z = 1. - fract(iA.w + uFlow * iB.x);     // depth: 1 far, 0 at the lens
  float zh = max(z, .03);
  float zt = min(1., zh + (.004 + .62 * uStretch) * iB.x);
  float rh = iA.z * uShort / zh, rt = iA.z * uShort / zt;
  float c = cos(uTwist * 6.2831853), s = sin(uTwist * 6.2831853);
  vec2 dir = vec2(iA.x * c - iA.y * s, iA.x * s + iA.y * c), side = vec2(-dir.y, dir.x);
  float near = 1. - z;
  float w = iB.y * (.55 + 2.3 * near * near) * (.6 + .4 * uStretch);
  float r = mix(rt, rh, position.x);
  vec2 px = uLightVP + dir * r + side * position.y * w;
  gl_Position = vec4(px / uRes * 2. - 1., 0., 1.);
  float fade = smoothstep(1., .84, z) * smoothstep(0., .05, z) * uRays;
  vC = mix(heat(r / uMaxR), vec3(1.), .18 + .3 * iB.w * position.x) * iB.z * fade; // each streak keeps a whiter head
  vQ = vec2(position.x, position.y);
}`;
const RAY_FRAG = /* glsl */`
precision highp float;
varying vec2 vQ; varying vec3 vC;
void main() {
  float x = vQ.x * vQ.x * (3. - 2. * vQ.x);      // fades toward the tail
  float y = vQ.y * vQ.y;
  gl_FragColor = vec4(vC * x * (1. / (1. + y * 26.) - .04), 1.);
}`;
const LIGHT_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tRays, tNoise;
uniform vec2 uRes, uLightVP, uRingC;
uniform vec4 uRingM;
uniform float uDpr, uMaxR, uFlow, uTwist, uFlood, uFill, uIris;
${HEAT}
void main() {
  vec2 p = gl_FragCoord.xy / uDpr, rel = p - uLightVP, uv = p / uRes;
  float k = length(rel) / uMaxR;
  float a = atan(rel.y, rel.x) / 6.2831853 + uTwist, l = log(k + .012);
  // the hoop, in ring radii: the light fills her real aperture from any camera
  vec2 o = p - uRingC, e = vec2(uRingM.x * o.x + uRingM.y * o.y, uRingM.z * o.x + uRingM.w * o.y);
  float ed = length(e);
  // the light leaves the hoop as uneven shafts, so its front edge never reads as a second ring
  vec4 lobes = texture2D(tNoise, vec2(a + .41, .23));
  float reach = uIris * mix(1., .58 + .84 * (lobes.r * .55 + lobes.g * .45), smoothstep(1., 2.4, uIris));
  float open = 1. - smoothstep(reach * .6, reach * 1.04, ed);
  // the wall: four bands of radial streak, each channel its own lobe count around the circle, so nothing repeats
  float n1 = texture2D(tNoise, vec2(a, l * .055 - uFlow * .16)).r;
  float n2 = texture2D(tNoise, vec2(a + .31, l * .085 - uFlow * .27)).g;
  float n3 = texture2D(tNoise, vec2(a + .63, l * .13 - uFlow * .44)).b;
  float n4 = texture2D(tNoise, vec2(a + .17, l * .21 - uFlow * .74)).a;
  float wall = n1 * .30 + n2 * .28 + n3 * .25 + n4 * .17;
  wall = smoothstep(.36, .74, wall);
  wall = wall * wall * (.62 + 1.25 / (1. + k * k * 6.));
  vec3 tint = heat(k);
  vec3 tunnel = tint * tint * wall * 1.75 + vec3(.022, .07, .24) * smoothstep(1.25, .15, k); // the gaps stay deep blue, never grey
  vec3 throat = vec3(1., .98, .94) * exp(-k * k / .0026) * 4. + vec3(1., .72, .34) * exp(-k * k / .020) * 1.25 + vec3(1., .80, .50) * exp(-k * k / .10) * .22;
  vec3 rays = texture2D(tRays, uv).rgb + textureLod(tRays, uv, 2.).rgb * .5 + textureLod(tRays, uv, 4.).rgb * .42;
  vec3 L = rays;
  L += (tunnel + throat) * open * uFlood;
  // light gathering in the hoop: amber at the rim, white in the middle, moving with the wall
  float inHoop = 1. - smoothstep(.90, 1.01, ed);
  L += mix(vec3(1., .90, .70), vec3(1., .52, .10), smoothstep(.05, .95, ed)) * inHoop * uFill * (.42 + 1.5 * n2 * n3 + .9 * exp(-ed * ed * 4.));
  // exposure on the brightest channel, so colour keeps its hue, then only the hottest light burns to white
  float m = max(L.r, max(L.g, L.b));
  vec3 c = L / max(m, 1e-4) * (1. - exp(-m * 1.5));
  c = mix(c, vec3(1.), smoothstep(1.1, 3.4, m));
  gl_FragColor = vec4(c, 1.);
}`;
const FLARE_FRAG = /* glsl */`
precision highp float;
uniform vec2 uLightVP, uRingC; uniform vec4 uRingM; uniform float uDpr, uMaxR, uBloom, uGather, uHoopR;
void main() {
  vec2 p = gl_FragCoord.xy / uDpr, o = p - uRingC;
  float k = length(p - uLightVP) / uMaxR;
  // the one peak: white at the throat, full blue at the rim, so the frame blazes without turning grey
  vec3 c = mix(vec3(.24, .50, 1.), vec3(1., .97, .90), exp(-k * k / .20)) * uBloom * (.34 + .66 * exp(-k * k / .12));
  // the hoop itself burns: a line of amber on the ring, thrown outward as she goes through
  float ed = length(vec2(uRingM.x * o.x + uRingM.y * o.y, uRingM.z * o.x + uRingM.w * o.y));
  float line = exp(-pow((ed - uHoopR) / (.016 * uHoopR), 2.)) + .34 * exp(-pow((ed - uHoopR) / (.09 * uHoopR), 2.));
  c += mix(vec3(1., .62, .20), vec3(1., .95, .84), uGather * uGather) * line * uGather * .92 * (1. - smoothstep(1.2, 3.4, uHoopR));
  gl_FragColor = vec4(c, 1.);
}`;

const hex6 = (n) => '#' + n.toString(16).padStart(6, '0');
const isField = (el) => el && (el.matches?.('input:not([type="checkbox"]), textarea, select') || el.isContentEditable);

export function initFooter(root) {
  if (!root) return;
  const q = new URLSearchParams(location.search);
  const still = q.has('still');
  let tFreeze = q.has('t') ? Math.max(0, +q.get('t') || 0) : null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const low = innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
  const pinned = +q.get('planet');
  let current = pinned >= 1 && pinned <= 6 ? pinned - 1 : (Math.random() * 6) | 0;

  const $ = (s) => root.querySelector(s);
  const ui = {
    canvas: $('.sf-canvas'), dim: $('.sf-dim'), state: $('.sf-state'), name: $('.sf-name'), stop: $('.sf-stop'), line: $('.sf-line'),
    jump: $('.sf-jump'), jumpText: $('.sf-jump-text'), pause: $('.sf-pause'), live: $('.sf-live'),
    form: $('.sf-news'), email: $('#sf-email'), msg: $('.sf-news-msg'),
  };
  const set = (el, txt) => { if (el.textContent !== txt) el.textContent = txt; };
  // Strings (copy-v3 §3.5). The stop sentence comes from jump.js stopLine(), the planet line from PLANETS[i].line.
  const TXT = { holding: 'Holding off', transit: 'In transit', jump: (p) => `Jump to ${p}`, busy: 'Hold on', arrived: (p) => `Arrived off ${p}.` };

  // ---- static text for a planet
  function showPlanet(i) {
    set(ui.name, PLANETS[i].name);
    set(ui.stop, stopLine(i));
    set(ui.line, PLANETS[i].line);
    ui.name.style.fontStretch = ''; fade('');
    document.documentElement.style.setProperty('--atmo', hex6(PLANETS[i].atmo)); // the menu reads both
    document.documentElement.dataset.planet = PLANETS[i].name;
  }
  // the name's two sentences fade and swap with it, so the panel never names two planets
  function fade(a) { ui.stop.style.opacity = ui.line.style.opacity = ui.name.style.opacity = a; }
  function setIdleButton() {
    ui.jump.removeAttribute('aria-disabled');
    set(ui.jumpText, TXT.jump(PLANETS[(current + 1) % 6].name));
  }
  // The planet line is one or two lines long; hold the longest so nothing in the panel moves when it changes.
  function reserveLine() {
    ui.line.style.minHeight = '';
    const now = ui.line.textContent;
    let h = 0;
    for (const p of PLANETS) { ui.line.textContent = p.line; h = Math.max(h, ui.line.offsetHeight); }
    ui.line.textContent = now;
    ui.line.style.minHeight = `${h}px`;
  }
  showPlanet(current);
  setIdleButton();

  // Sitemap groups fold on phones only; the markup ships them open so no-JS shows every link.
  const wide = matchMedia('(min-width: 768px)');
  const fold = () => root.querySelectorAll('.sf-col').forEach((d) => {
    d.open = wide.matches;
    d.querySelector('summary').tabIndex = wide.matches ? -1 : 0; // not a control on wide screens
  });
  wide.addEventListener('change', fold);
  fold();
  root.querySelector('.sf-links').addEventListener('click', (e) => { if (wide.matches && e.target.closest('summary')) e.preventDefault(); });

  // ---- dispatch sign-up: a demo, it sends nothing. Messages live on the form's data-* attributes.
  const helpText = ui.msg.textContent;
  const say = (txt, state) => { ui.msg.textContent = txt; ui.msg.dataset.state = state || ''; };
  // Hold the tallest of the four messages, so neither an error nor the thank-you moves anything below the line.
  // Measured in a silent copy: the real line is a live region.
  function reserveMsg() {
    const m = ui.msg.cloneNode(false), d = ui.form.dataset;
    m.removeAttribute('id'); m.removeAttribute('role'); m.setAttribute('aria-hidden', 'true');
    m.style.cssText = `position:absolute;visibility:hidden;min-height:0;width:${ui.msg.offsetWidth}px`;
    ui.form.append(m);
    let h = 0;
    for (const t of [helpText, d.ok, d.empty, d.bad]) { m.textContent = t; h = Math.max(h, m.offsetHeight); }
    m.remove();
    ui.msg.style.minHeight = `${h}px`;
  }
  ui.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = ui.email.validity, d = ui.form.dataset;
    if (!v.valid) {
      ui.email.setAttribute('aria-invalid', 'true');
      say(v.valueMissing ? d.empty : d.bad, 'error');
      ui.email.focus();
      return;
    }
    ui.email.removeAttribute('aria-invalid');
    say(d.ok, 'ok');
    ui.form.reset();
  });
  ui.email.addEventListener('input', () => {
    ui.email.removeAttribute('aria-invalid'); // checked again on the next submit
    if (ui.msg.dataset.state) say(helpText);
  });

  // ---- state. Auto-jump is always on; the pause button stops it and all footer motion (WCAG 2.2.2).
  // Reduced motion starts paused.
  let paused = reduced;
  let inView = false, vis40 = false, fieldFocus = false, started = false;
  let holdElapsed = 0, last = performance.now();
  let jump = null; // { from, to, start, simple, manual }
  let isLit = false;
  let raf = 0;
  // Pause slows one scene clock to zero, so everything holds where it is and Play carries on from there.
  // run drives the clock (a jump runs it even while paused); follow drives pointer parallax (paused means off).
  let run = paused ? 0 : 1, follow = run, clock = performance.now(), asleep = false;
  const toward = (v, to, dt) => v + Math.max(-dt / HOLD_MS, Math.min(dt / HOLD_MS, to - v));
  const ptrT = { x: 0, y: 0 }, ptr = { x: 0, y: 0 };
  let gl = null; // scene handle when WebGL is up

  const setPaused = (on) => { paused = on; ui.pause.setAttribute('aria-pressed', String(on)); holdElapsed = AUTO_MS - FIRST_MS; loop(); };
  setPaused(paused);
  ui.pause.addEventListener('click', () => setPaused(!paused));
  ui.jump.addEventListener('click', () => startJump(performance.now(), true));
  root.addEventListener('focusin', (e) => { fieldFocus = isField(e.target); });
  root.addEventListener('focusout', () => { fieldFocus = false; });
  // pointer parallax: mouse only (off on touch), eased over 400 ms in frame()
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduced) return;
    const r = root.getBoundingClientRect();
    ptrT.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    ptrT.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  });
  root.addEventListener('pointerleave', () => { ptrT.x = 0; ptrT.y = 0; });
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  function startJump(at = performance.now(), manual = false) {
    if (jump) return;
    const simple = reduced || !gl;
    jump = { from: current, to: (current + 1) % 6, start: at, simple, swapped: false, manual };
    const box = root.getBoundingClientRect();
    gl?.frame((Math.max(box.top, 0) + Math.min(box.bottom, innerHeight)) / 2 - box.top); // the hoop takes the middle of what is on screen
    holdElapsed = 0;
    ui.jump.setAttribute('aria-disabled', 'true');
    set(ui.jumpText, TXT.busy);
    set(ui.state, TXT.transit);
    loop();
  }

  function finishJump() {
    const { to, manual } = jump;
    if (!jump.swapped) gl?.setPlanet(to);
    current = to;
    jump = null;
    showPlanet(current);
    set(ui.state, TXT.holding);
    ui.dim.style.opacity = '';
    root.classList.remove('is-lit'); isLit = false;
    gl?.rest();
    setIdleButton();
    if (manual) ui.live.textContent = TXT.arrived(PLANETS[current].name); // auto jumps arrive quietly: no announcement every 18 s
    holdElapsed = 0;
  }

  // Readout during a full jump: the name squashes 150 -> 60, swaps unseen under the peak, springs back.
  // The sentence under it fades out and in with the name, so the two never name different planets.
  function readout(t, s) {
    const i = s.next ? jump.to : jump.from;
    set(ui.state, s.holding ? TXT.holding : TXT.transit);
    set(ui.name, PLANETS[i].name);
    set(ui.stop, stopLine(i)); set(ui.line, PLANETS[i].line); // the sentences fade and swap with the name
    ui.name.style.fontStretch = `${s.nameWidth.toFixed(1)}%`;
    fade(s.nameAlpha.toFixed(3));
    if (s.lit !== isLit) root.classList.toggle('is-lit', isLit = s.lit); // text and controls give way to the light (footer.css)
  }

  function frame(now) {
    raf = 0;
    const dt = Math.max(0, Math.min(now - last, 100));
    last = now;
    const e = (1 - Math.exp(-dt / 400)) * smooth(follow = toward(follow, paused ? 0 : 1, dt));
    ptr.x += (ptrT.x - ptr.x) * e; ptr.y += (ptrT.y - ptr.y) * e;

    let s = null, jt = 0;
    if (jump) {
      const t = jt = tFreeze ?? Math.max(0, now - jump.start); // a click can land after this frame's rAF time
      if (jump.simple) {
        const k = Math.abs(t - SIMPLE_MS / 2) / (SIMPLE_MS / 2); // 1 -> 0 -> 1
        ui.dim.style.opacity = String(0.5 * (1 - k));
        fade(String(Math.min(1, k))); // name and sentences swap with a 200 ms fade each way
        if (!jump.swapped && t >= SIMPLE_MS / 2) { jump.swapped = true; gl?.setPlanet(jump.to); showPlanet(jump.to); fade('0'); }
        if (t >= SIMPLE_MS && tFreeze == null) finishJump();
      } else {
        s = jumpState(t);
        if (!jump.swapped && s.next) { jump.swapped = true; gl?.setPlanet(jump.to); }
        readout(t, s);
        if (!s.busy && tFreeze == null) { finishJump(); s = null; }
      }
    } else if (!paused && vis40 && !document.hidden && !(fieldFocus && ui.email.value) && !still && tFreeze == null) { // never mid-typing
      holdElapsed += dt;
      if (holdElapsed >= AUTO_MS) startJump(now);
    }

    run = toward(run, paused && !jump ? 0 : 1, dt);
    const rate = smooth(run);
    clock += dt * rate;
    gl?.render(now, s, ptr, jt, dt, clock, rate);
    asleep = !jump && run === 0 && follow === 0; // held: no more frames until something wakes the loop
    if (inView && !asleep) loop();
  }
  function loop() {
    if (raf || !started || !inView) return;
    if (asleep) { asleep = false; last = performance.now(); }
    raf = requestAnimationFrame(frame);
  }

  // ---- observers: lazy start within one viewport; run only on screen; auto-jump counts only at 40% in view
  // Entries queue up while the main thread is busy (hero boot); only the newest is the truth.
  const vis = new IntersectionObserver((es) => {
    const e = es[es.length - 1];
    inView = e.isIntersecting;
    const was = vis40;
    vis40 = e.intersectionRatio >= 0.399;
    if (vis40 && !was) holdElapsed = AUTO_MS - FIRST_MS; // each visit: the first jump comes 8 s after arrival
    if (!inView && jump && tFreeze == null) finishJump();
    last = performance.now();
    loop();
  }, { threshold: [0, 0.4] });
  // Context budget (§10.15: two live WebGL contexts at most): build within 0.15 screen, give the
  // context back when it is farther, take it again on the way back.
  // ponytail: 0.15, not 0.5: with the hero parking at half a screen past itself, 0.5 left three live at 1440
  let far = false;
  const near = new IntersectionObserver((es) => {
    const e = es[es.length - 1];
    if (!e.isIntersecting) { if (gl) { far = true; gl.park(true); } return; }
    if (far) { far = false; parked?.park(false); return; }
    if (started || root.getBoundingClientRect().top > 1.15 * innerHeight) return; // stale entry during load
    started = true;
    if (!q.has('nogl')) gl = startScene(root, ui.canvas, { low, light: !reduced, still: still || reduced, onLost, onRestored, sxQA: q.has('qa') && q.has('sx') ? +q.get('sx') : null });
    if (!gl) root.classList.add('is-fallback');
    gl?.setPlanet(current);
    onResize();
    if (tFreeze != null) startJump(performance.now());
    if (q.has('qa')) {
      root.footerQA = () => gl?.qa();
      root.jumpAt = (ms) => { tFreeze = ms; if (!jump) startJump(performance.now()); loop(); }; // QA: hold the jump at ms
      root.jumpPixels = (ms) => { // QA: draw that frame now and read it back
        tFreeze = ms; if (!jump) startJump(performance.now());
        const st = jumpState(ms);
        if (!jump.swapped && st.next) { jump.swapped = true; gl.setPlanet(jump.to); }
        return gl.pixelsAt(st, ms, ptr, clock);
      };
    }
    loop();
  }, { rootMargin: '15% 0px 15% 0px' });
  vis.observe(root);
  near.observe(root);

  let parked = null; // scene handle while the context is lost
  function onLost() {
    parked = gl; gl = null;
    if (!far) root.classList.add('is-fallback'); // parking is off screen: no fallback needed
    if (jump && !jump.simple) { jump.simple = true; }
  }
  function onRestored() {
    if (!parked) return;
    gl = parked; parked = null;
    root.classList.remove('is-fallback');
    gl.setPlanet(current); gl.rest();
    onResize();
    loop();
  }

  // Text boxes in footer px (y down): brand + newsletter, links, readout, legal.
  const quietRects = () => {
    const o = root.getBoundingClientRect();
    const rel = (els) => {
      const rs = els.map((el) => el.getBoundingClientRect());
      return { left: Math.min(...rs.map((r) => r.left)) - o.left, right: Math.max(...rs.map((r) => r.right)) - o.left,
        top: Math.min(...rs.map((r) => r.top)) - o.top, bottom: Math.max(...rs.map((r) => r.bottom)) - o.top };
    };
    // the readout box is its widest child, not the section (which can be wider than its text)
    return [rel([$('.sf-brand'), ui.form]), rel([$('.sf-links')]), rel([...$('.sf-loc').children].filter((c) => c.offsetParent)), rel([$('.sf-legal')])];
  };
  // Below 1280 the footer outgrows a screen: Voyages lands with the bottom bar just out of view (footer.css).
  const land = () => {
    const bar = root.querySelector('.sf-legal');
    const box = root.getBoundingClientRect(), top = bar.getBoundingClientRect().top - box.top;
    root.style.setProperty('--sf-bar', `${box.height - top}px`);   // the bar and the space under it
    root.style.setProperty('--sf-land', `${root.clientWidth >= 1280 ? 0 : Math.max(0, top - innerHeight - 12)}px`);
  };
  addEventListener('resize', land);
  const onResize = () => {
    land();
    reserveLine();
    reserveMsg();
    const w = root.clientWidth, h = root.clientHeight;
    const l = layoutFor(w);
    root.style.setProperty('--apex-y', `${h - l.foot - l.apexUp}px`);
    root.style.setProperty('--hz-r', `${l.rK * w}px`);
    gl?.resize(w, h, quietRects());
    loop(); // a held scene still redraws once at the new size
  };
  new ResizeObserver(onResize).observe(root);
  document.fonts?.ready.then(onResize);
}

// ---------------------------------------------------------------------------------------
// The jump's light: a few thousand instanced streaks, a small HDR target and two full-frame quads.
// Nothing here draws at rest. ponytail: one target with mips stands in for a bloom chain; add a chain if the glow bands.
function makeLight(renderer, low) {
  const N = low ? 1600 : innerWidth >= 1024 ? 6400 : 3400;
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // seeded: every jump draws the same field
  const A = new Float32Array(N * 4), B = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const th = rnd() * TAU, tier = rnd(), near = tier > 0.93, mid = !near && tier > 0.62;
    A[i * 4] = Math.cos(th); A[i * 4 + 1] = Math.sin(th); A[i * 4 + 2] = 0.015 + 0.6 * Math.sqrt(rnd()); A[i * 4 + 3] = rnd();
    B[i * 4] = near ? 1.4 : mid ? 1 : 0.7;                            // depth layers: the near ones travel faster
    B[i * 4 + 1] = near ? 2.4 + 1.4 * rnd() : mid ? 1.5 : 1.05;       // width px
    B[i * 4 + 2] = (near ? 2.6 : mid ? 1.35 : 0.8) * (0.45 + rnd());  // brightness
    B[i * 4 + 3] = rnd();                                             // how blue the rim end runs
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4));
  geo.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4));
  geo.instanceCount = N;

  // Tiling noise for the tunnel wall. u runs once around the circle, so each channel gets its own lobe count and
  // the wall never shows a rotational repeat; v runs along the radius and is long.
  const SU = 512, SV = 128, data = new Uint8Array(SU * SV * 4), row = new Float32Array(SU);
  [[11, 5], [29, 7], [67, 9], [151, 11]].forEach(([nu, nv], c) => {
    const grid = Float32Array.from({ length: nu * nv }, rnd);
    const at = (i, j) => grid[((j + nv) % nv) * nu + ((i + nu) % nu)];
    for (let y = 0; y < SV; y++) for (let x = 0; x < SU; x++) {
      const fx = (x / SU) * nu, fy = (y / SV) * nv, ix = fx | 0, iy = fy | 0;
      const tx = fx - ix, ty = fy - iy, ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
      const v = (at(ix, iy) * (1 - ux) + at(ix + 1, iy) * ux) * (1 - uy) + (at(ix, iy + 1) * (1 - ux) + at(ix + 1, iy + 1) * ux) * uy;
      row[x] = v;
      if (x === SU - 1) { // every row gets the same mean and spread, so the tunnel's overall brightness holds steady as the wall flows past
        const mean = row.reduce((a, b) => a + b) / SU, sd = Math.sqrt(row.reduce((a, b) => a + (b - mean) ** 2, 0) / SU) || 1;
        for (let i = 0; i < SU; i++) data[(y * SU + i) * 4 + c] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + ((row[i] - mean) * 0.2) / sd)));
      }
    }
  });
  const noise = new THREE.DataTexture(data, SU, SV, THREE.RGBAFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.needsUpdate = true;

  const hdr = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const rt = new THREE.WebGLRenderTarget(4, 4, {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false,
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  const U = (v) => ({ value: v });
  const u = {
    uRes: U(new THREE.Vector2()), uDpr: U(1), uLightVP: U(new THREE.Vector2()), uRingC: U(new THREE.Vector2()), uRingM: U(new THREE.Vector4(1, 0, 0, 1)),
    uShort: U(1), uMaxR: U(1), uFlow: U(0), uStretch: U(0), uRays: U(0), uTwist: U(0), uFlood: U(0), uGather: U(0), uFill: U(0), uIris: U(1), uBloom: U(0), uHoopR: U(1),
    tRays: U(rt.texture), tNoise: U(noise),
  };
  const add = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false };
  const screen = { ...add, blendDst: THREE.OneMinusSrcColorFactor }; // screen, so light on light rolls off instead of clipping
  const rays = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: RAY_VERT, fragmentShader: RAY_FRAG, uniforms: u, transparent: true, ...add }));
  rays.frustumCulled = false;
  const rayScene = new THREE.Scene(); rayScene.add(rays);
  const rayCam = new THREE.Camera();
  const plane = new THREE.PlaneGeometry(2, 2);
  const wash = new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: LIGHT_FRAG, uniforms: u, ...screen })); // opaque queue: drawn before the ship
  wash.frustumCulled = false; wash.renderOrder = -0.5; wash.visible = false;
  const flare = new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FLARE_FRAG, uniforms: u, transparent: true, ...screen }));
  flare.frustumCulled = false; flare.renderOrder = 9; flare.visible = false;
  const scale = low ? 0.7 : 1; // the streak target is never larger than CSS pixels
  return {
    u, wash, flare,
    resize(w, h, dpr) {
      rt.setSize(Math.max(4, Math.round(w * scale)), Math.max(4, Math.round(h * scale)));
      u.uRes.value.set(w, h); u.uDpr.value = dpr; u.uShort.value = Math.min(w, h); u.uMaxR.value = Math.hypot(w, h) * 0.62;
    },
    drawRays() {
      const clear = renderer.getClearColor(tmpColor), alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(rayScene, rayCam);
      renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha);
    },
    // compile and allocate before the first jump, so its first frame does not stall
    compile(camera) { renderer.compile(rayScene, rayCam); wash.visible = flare.visible = true; renderer.compile(wash.parent, camera); wash.visible = flare.visible = false; this.drawRays(); },
  };
}
const tmpColor = new THREE.Color();

// ---------------------------------------------------------------------------------------
function startScene(root, canvas, { low, light, still, onLost, onRestored, sxQA }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x05070a, 1);
  let dpr = Math.min(devicePixelRatio || 1, low ? 1.5 : 2);
  renderer.setPixelRatio(dpr);

  const V2 = () => new THREE.Vector2();
  const U = (v) => ({ value: v });
  const uniforms = {
    uRes: U(V2()), uDpr: U(dpr), uTime: U(0), uShort: U(1), uMaxR: U(1), uScrimY: U(0), uBottom: U(96),
    uVP: U(V2()), uApex: U(V2()), uOffFar: U(V2()), uOffNear: U(V2()), uOffPlanet: U(V2()),
    uR: U(1), uZoom: U(1), uDrop: U(0), uDetail: U(1), uAtmo: U(1), uSeed: U(1), uDim: U(1),
    uDrift: U(0), uCloudDrift: U(0), uPull: U(0), uClouds: U(0),
    uS: U(new THREE.Vector3(0, 0.24, -1).normalize()), uMoon: U(new THREE.Vector3()),
    uA: U(new THREE.Color()), uB: U(new THREE.Color()), uC: U(new THREE.Color()), uAtmoCol: U(new THREE.Color()),
    uSunCol: U(new THREE.Color()), uGlowCol: U(new THREE.Color()), uRingCol: U(new THREE.Color()),
    uH: U(0.01), uBanding: U(0), uGlowTh: U(2), uGlowCut: U(0), uRidged: U(0),
    uNoise: U(new THREE.Vector2(3, 3)), uRingGap: U(new THREE.Vector2(9, 9)), uRing: U(new THREE.Vector4(0, 0, 0, 0)),
    uQ: U([0, 1, 2, 3].map(() => new THREE.Vector4(-1e4, -1e4, -1e4, -1e4))),
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms,
    defines: { OCT: low ? 3 : innerWidth >= 1024 ? 5 : 4, LAYERS: low ? 2 : 3 },
    depthTest: false, depthWrite: false,
  }));
  quad.frustumCulled = false;
  quad.renderOrder = -1;

  const scene = new THREE.Scene();
  scene.add(quad);
  const fx = light ? makeLight(renderer, low) : null;
  if (fx) scene.add(fx.wash, fx.flare);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  // ponytail: y 3.5 -> 0.8 (taste v2 #2): from above, the red-lead belly was out of sight whatever the light did
  const CAM_DIR = new THREE.Vector3(-13, 0.8, 9).normalize();
  let camDist = 16;

  let ship = null, sil = [new THREE.Vector3(6, 0, 0), new THREE.Vector3(-6.47, 0, 0)];
  const rig = new THREE.Group(); // jump and station-keeping offsets live here; the ship animates its own body
  scene.add(rig);
  // The Tern GLB (tern.js) loads async; the space scene draws without it meanwhile.
  const mount = (s) => {
    ship = s; rig.add(s);
    puffs.forEach((sp) => s.add(sp));
    puffs.forEach((sp) => (sp.visible = true)); renderer.compile(scene, camera); // no shader stall on the first jump
    puffs.forEach((sp) => (sp.visible = false));
    fx?.compile(camera);
    sil = silhouette(s, { budget: 1500 });
    if (W > 1) placeShip(); // re-measure on the real silhouette
    s.userData.materials.M_struct.emissiveIntensity = 1.5; // ring face 14 -> ~20 here (spec floor 16): no light in this rig faces it
    dirty = true;
  };
  loadTern().then(mount).catch((e) => console.warn('footer: tern.glb unavailable; the scene runs without the ship', e));
  const sun = new THREE.DirectionalLight(0xffffff, 2.8); // 3.0 put Calder IV ceramic at 218 with the belly light (cap 215)
  const hemi = new THREE.HemisphereLight(0x05070a, 0x000000, 1.6);
  const kick = new THREE.DirectionalLight(0xffffff, 1.8);
  const KICK = new THREE.Vector3(-0.5, 0.7, 0.5).normalize(); // camera space
  // belly (taste v2 #2): planet light from below, mix(atmo, #FFF4E6, 0.6) at 1.2, so the red lead reads
  const belly = bellyLight(1.2);
  const BELLY = new THREE.Vector3(0.15, -1, 0.3).normalize(); // camera space: the planet sits under the ship
  scene.add(sun, hemi, kick, belly);

  // RCS puffs (§8.2, §6.5): 6 px sprites, 80 ms on, 600 ms fade, #EDEFF2, at the GLB's topside anchors:
  // A_rcs_1 bow starboard, A_rcs_2 bow port, A_rcs_3 stern starboard, A_rcs_4 stern port (z +0.3 is starboard).
  const RCS = { bow: ['A_rcs_1', 'A_rcs_2'], stern: ['A_rcs_3', 'A_rcs_4'] };
  const puffTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const puffs = [0, 1, 2, 3].map(() => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0xEDEFF2, transparent: true, depthTest: false,
      depthWrite: false, sizeAttenuation: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    sp.visible = false; sp.renderOrder = 5; sp.userData.t0 = -1e9;
    return sp;
  });
  function puff(side, now) { // side: an anchor name, or a pair to pick from at random
    const at = ship.userData.nodes[typeof side === 'string' ? side : side[Math.random() < 0.5 ? 0 : 1]];
    if (!at) return;
    const sp = puffs.reduce((a, b) => (b.userData.t0 < a.userData.t0 ? b : a));
    at.add(sp); sp.position.set(0, 0, 0);
    sp.userData.t0 = now;
  }
  function updatePuffs(now) {
    const k = (6 * 2) / (H * camera.projectionMatrix.elements[5]); // 6 px in sprite units (sizeAttenuation off)
    for (const sp of puffs) {
      const age = now - sp.userData.t0;
      const a = age < 80 ? 1 : 1 - (age - 80) / 600;
      sp.visible = a > 0;
      sp.material.opacity = Math.max(0, a);
      sp.scale.set(k / (ship?.scale.x || 1), k / (ship?.scale.y || 1), 1);
    }
  }

  const coilA = new THREE.Color(0xFFB454), coilB = new THREE.Color(0xFFF6E8), coilC = new THREE.Color();
  let W = 1, H = 1, lay = layoutFor(1440), planet = PLANETS[0], sx = 0, idx = 0, prevIdx = 0;
  let boxes = []; // text boxes in px, y down
  let shipPx = [0, 0], vpPx = [0, 0], moonPx = [0, 0, 0];
  let dirty = true; // still / reduced motion: draw only when something changed
  let seed = 1, lastJt = 0, focusY = 0;
  let driftFar = 0, driftNear = 0;
  // RCS corrections ride on the holding flight: where the drift turns (its yaw or pitch rate changes sign), a
  // thruster pair fires and kicks the turn on a spring (zeta 0.55, 0.7 Hz; a 10 deg/s kick peaks near 1.2 deg).
  const rcs = { yaw: [0, 0], pitch: [0, 0] }; // [angle deg, rate deg/s]
  let lastYawRate = 0, lastPitchRate = 0, lastFire = 0;
  const RCS_K = (TAU * 0.7) ** 2, RCS_C = 2 * 0.55 * TAU * 0.7, RCS_GAP = 3500;
  const STILL_FLIGHT = { x: 0, y: 0, z: 0, roll: 0, yaw: 0, pitch: 0, yawRate: 0, pitchRate: 0 };
  const frames = []; let dropped = false;
  const v = new THREE.Vector3(), camTo = new THREE.Vector3(), camAt = new THREE.Vector3(), rA = new THREE.Vector3(), rB = new THREE.Vector3();
  const RING_C = new THREE.Vector3(-2.4, 1.15, 0), RING_R = 1.76; // the hoop's centre and inner radius, ship space (u)

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; onRestored(); }); // three rebuilds its GL state

  // Does a circle (x, y, r), y down, come within `gap` px of a text box?
  const hits = (x, y, r, gap) => boxes.some((b) => x + r + gap > b.left && x - r - gap < b.right && y + r + gap > b.top && y - r - gap < b.bottom);

  // Ship, vanishing point and moon in px (y down), clear of the text.
  function layoutScene() {
    const apexY = H - lay.foot - lay.apexUp;
    const [xf, above, len] = lay.ship;
    const loc = boxes[2], links = boxes[1], brand = boxes[0];
    if (W < 768 && loc && links) {
      // phone: the ship flies in the gap between the sitemap and the readout
      const top = Math.max(links.bottom, brand.bottom);
      shipPx = [xf * W, (top + loc.top) / 2];
      vpPx = [Math.min(W - 24, shipPx[0] + len * 0.5 + 40), shipPx[1] - 10];
    } else {
      const x = Math.max(xf * W, (loc ? loc.right : 0) + 48 + len * 0.6); // the ring makes the box ~1.12 x len wide
      shipPx = [Math.min(x, W - 48 - len * 0.6), apexY - above];
      vpPx = [lay.vp[0] * W, apexY - lay.vp[1]];
    }
    // moon: the planet's numbers at 1440, scaled; pushed right or down when it meets text, dropped if no room
    moonPx = [0, 0, 0];
    const m = planet.moon;
    if (m) {
      const r = m[0] * Math.min(1, Math.max(0.6, W / 1440));
      const tries = [[m[1] * W, apexY - m[2] * (lay.apexUp / 360)]];
      for (const b of boxes) tries.push([b.right + 48 + r, tries[0][1]], [tries[0][0], b.bottom + 48 + r]);
      const ok = tries.find(([x, y]) => x + r < W - 24 && y - r > 24 && y + r < apexY - 24 && !hits(x, y, r, 48)
        && Math.hypot(x - shipPx[0], y - shipPx[1]) > len * 0.6 + r);
      if (ok) moonPx = [ok[0], ok[1], r];
    }
    placeShip();
  }

  function placeShip() {
    const len = lay.ship[2];
    camera.fov = 30; camera.aspect = W / H; camera.clearViewOffset();
    for (let i = 0; i < 4; i++) {
      camera.position.copy(CAM_DIR).multiplyScalar(camDist);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      // the silhouette (ring and bell included), so the drawn ship is len px wide; bow to stern until it loads
      let x0 = Infinity, x1 = -Infinity;
      for (const pt of sil) { const x = v.copy(pt).project(camera).x; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      camDist *= ((x1 - x0) * W / 2) / len;
    }
    camera.userData.off = [W / 2 - shipPx[0], H / 2 - shipPx[1]];
    aimCamera();
  }
  // Rest: three-quarter view of the ship. swing 1: on her axis, looking through the hoop along her heading.
  function aimCamera(near = 1, swing = 0, back = 0) {
    camera.position.copy(CAM_DIR).multiplyScalar(camDist * near);
    if (swing > 0) {
      camTo.set(RING_C.x - back, RING_C.y, RING_C.z);
      camera.position.lerp(camTo, swing);
      camAt.copy(RING_C).multiplyScalar(swing);
      camera.lookAt(camAt);
    } else camera.lookAt(0, 0, 0);
  }

  function resize(w, h, rects) {
    if (!w || !h) return;
    W = w; H = h; lay = layoutFor(w);
    renderer.setSize(w, h, false);
    const u = uniforms;
    u.uRes.value.set(w, h);
    u.uDpr.value = renderer.getPixelRatio();
    fx?.resize(w, h, u.uDpr.value);
    u.uShort.value = Math.min(w, h);
    u.uMaxR.value = Math.hypot(w, h);
    u.uScrimY.value = h - 0.46 * (h - lay.foot);
    u.uR.value = lay.rK * w;
    u.uApex.value.set(0.54 * w, lay.apexUp + lay.foot);
    if (rects) {
      boxes = rects;
      rects.forEach((r, i) => u.uQ.value[i].set(r.left - 8, H - r.bottom - 8, r.right + 8, H - r.top + 8));
      u.uBottom.value = H - rects[3].top + 8;
    }
    layoutScene();
    dirty = true;
  }

  function setPlanet(i) {
    planet = PLANETS[i];
    const p = planet, u = uniforms;
    u.uA.value.set(p.a); u.uB.value.set(p.b); u.uC.value.set(p.c);
    u.uAtmoCol.value.set(p.atmo); u.uSunCol.value.set(p.sun);
    u.uH.value = p.H; u.uBanding.value = p.banding;
    u.uNoise.value.set(p.noise[0] * 2, p.noise[1] * 2); // v2: the planet is smaller, the detail doubles
    u.uClouds.value = p.clouds;
    u.uGlowCol.value.set(p.glow ? p.glow.color : 0); u.uGlowTh.value = p.glow ? p.glow.threshold : 2;
    u.uGlowCut.value = p.glow ? p.glow.dayCut : 0; u.uRidged.value = p.glow ? p.glow.ridged : 0;
    const r = p.ring;
    u.uRing.value.set(r ? r.inner : 0, r ? r.outer : 0, r ? (r.tilt * Math.PI) / 180 : 0, r ? r.alpha : 0);
    u.uRingCol.value.set(r ? r.color : 0);
    u.uRingGap.value.set(...(r?.gap || [9, 9]));
    seed = 1 + i * 13.37 + Math.random() * 100; // reseed the stars
    driftFar = driftNear = 0; // under the flash, so nobody sees the drift reset
    prevIdx = idx; idx = i;
    lightsFor(planet, 0);
    if (W > 1) layoutScene();
    dirty = true;
  }
  // During a jump the light colours cross over 1300-2300, not at the swap.
  const cA = new THREE.Color(), cB = new THREE.Color(), WARM = new THREE.Color(0xFFF4E6);
  function lightsFor(to, mixT, from = to) {
    sun.color.copy(cA.set(from.sun)).lerp(cB.set(to.sun), mixT);
    kick.color.copy(sun.color);
    hemi.groundColor.copy(cA.set(from.atmo)).lerp(cB.set(to.atmo), mixT);
    belly.color.copy(hemi.groundColor).lerp(WARM, 0.6);
  }

  const REST = jumpState(JUMP_MS);
  function rest() { if (ship) ship.visible = true; applyShip(REST); dirty = true; }
  function applyShip(s) {
    if (!ship) return;
    const d = ship.userData;
    ship.scale.set(s.scaleX, s.scaleYZ, s.scaleYZ);
    ship.position.x = 6 * (s.scaleX - 1); // stretch about the stern (x = -6), so the bow leaps first
    d.setPlume(s.plume);
    d.setSpin(s.spin); d.setEngine(s.engine); d.setCore(s.core);
    if (s !== REST) {
      d.setCoil(s.coil, coilC.copy(coilA).lerp(coilB, s.coilWhite));
      strobesOff(); // strobes off during a jump
    }
  }
  const strobesOff = () => { const d = ship.userData; d.materials.M_strobe.emissiveIntensity = 0; d.parts.strobe.forEach((sp) => (sp.visible = false)); };

  // The hoop on screen: its centre and the matrix that maps footer px (y up) to ring radii.
  function drawLight(j, active) {
    if (!fx) return;
    const on = active && (j.rays > 0 || j.flood > 0 || j.bloom > 0 || j.gather > 0);
    fx.wash.visible = fx.flare.visible = on;
    if (!on) return;
    const l = fx.u;
    camera.updateMatrixWorld();
    v.copy(RING_C).project(camera);
    l.uLightVP.value.set((v.x + 1) * W / 2, (v.y + 1) * H / 2);
    const ring = ship?.userData.nodes.P_jd_ring;
    if (ring && j.shipOn && j.shipX < 1) { // once she has snapped ahead the hoop stays where it last was: the iris is past the frame by then
      rig.updateMatrixWorld(true);
      ring.getWorldPosition(rA).project(camera);
      const cx = (rA.x + 1) * W / 2, cy = (rA.y + 1) * H / 2;
      ring.localToWorld(rB.set(0, RING_R, 0)).project(camera);
      const ax = (rB.x + 1) * W / 2 - cx, ay = (rB.y + 1) * H / 2 - cy;
      ring.localToWorld(rB.set(0, 0, RING_R)).project(camera);
      const bx = (rB.x + 1) * W / 2 - cx, by = (rB.y + 1) * H / 2 - cy, det = ax * by - ay * bx;
      if (Math.abs(det) > 1) { l.uRingC.value.set(cx, cy); l.uRingM.value.set(by / det, -bx / det, -ay / det, ax / det); }
    }
    l.uFlow.value = j.flow; l.uStretch.value = j.stretch; l.uRays.value = j.rays; l.uTwist.value = j.twist;
    l.uFlood.value = j.flood; l.uGather.value = j.gather; l.uFill.value = j.fill; l.uIris.value = j.iris; l.uBloom.value = j.bloom; l.uHoopR.value = j.hoopR;
    fx.drawRays();
  }

  function render(now, s, ptr, jt, dt, clock, rate) {
    if ((still || rate === 0) && !s && !dirty) return;
    dirty = false;
    const t = still ? 0 : clock; // every idle movement reads this clock, so pause holds them all
    const j = s || REST;
    const u = uniforms;
    const move = still ? 0 : 1; // idle movement and parallax stop under ?still and reduced motion

    // frame-time guard: one drop to pixel ratio 1.0
    frames.push(dt); if (frames.length > 60) frames.shift();
    if (!dropped && frames.length === 60 && frames.reduce((a, b) => a + b) / 60 > 22) {
      dropped = true; renderer.setPixelRatio(1); resize(W, H);
    }

    // sun: creeps along the horizon and leans toward the pointer
    const target = sxQA ?? (still ? planet.sx0 : planet.sx0 + 0.28 * Math.sin((TAU * t) / 80000) + 0.15 * ptr.x);
    sx = Math.max(-lay.sxMax, Math.min(lay.sxMax, target));
    const k = Math.sqrt(lay.ref / W); // same band thickness in px at any width of a breakpoint
    u.uS.value.set(sx * k, lay.sy * k, -1).normalize();

    // idle drift and pointer parallax (§8.2). Parallax moves against the pointer.
    // ponytail: the drift wraps every 800 px (53 min far, 22 min near without a jump); a jump resets it unseen
    driftFar = (driftFar + 0.25 * move * rate * dt / 1000) % 800;
    driftNear = (driftNear + 0.6 * move * rate * dt / 1000) % 800;
    const px = ptr.x * move, py = ptr.y * move;
    u.uOffFar.value.set(driftFar + 3 * px, -3 * py);
    u.uOffNear.value.set(driftNear + 7 * px, -7 * py);
    u.uOffPlanet.value.set(-14 * px, 14 * py);
    u.uMoon.value.set(moonPx[0] - 10 * px, H - moonPx[1] + 10 * py, moonPx[2]);

    u.uTime.value = t / 1000;
    u.uDrift.value = (0.006 * t) / 1000; u.uCloudDrift.value = (-0.010 * t) / 1000;
    u.uSeed.value = seed; u.uDim.value = j.dim;
    u.uZoom.value = j.zoom; u.uDrop.value = j.drop * (lay.apexUp + lay.foot + 80); // visible height includes the atmosphere
    u.uDetail.value = j.detail; u.uAtmo.value = j.atmo;
    u.uPull.value = j.pull;

    // camera: breathes ±0.35° over 19 s at rest; dollies with the jump and holds the ship's length
    camera.fov = j.fov + 0.35 * move * Math.sin((TAU * t) / 19000);
    const halfFov = Math.tan((camera.fov * Math.PI) / 360);
    aimCamera(j.dolly * Math.min(1, Math.tan(TAU / 24) / halfFov), j.swing, (RING_R * 2 * H) / (2 * Math.max(170, 0.46 * Math.min(W, H)) * halfFov)); // the hoop fills 46% of the short side
    if (s) lightsFor(s.next ? planet : PLANETS[(idx + 1) % 6], s.swatch, s.next ? PLANETS[prevIdx] : planet);
    else lightsFor(planet, 0);
    // ship parallax (±22 px) rides on the view offset; the flight itself is 3D, on the rig. The swing brings the hoop to mid-frame.
    const [ox, oy] = camera.userData.off, slide = 1 - j.focus;
    camera.setViewOffset(W, H, ox * slide + 22 * px * slide, oy * slide + (H / 2 - focusY) * j.focus + 22 * py * slide, W, H);
    camera.updateProjectionMatrix();

    if (ship) {
      // Holding flight (jump.js flight()): drift, bank, nose-lead and climb, faded by the jump's calm so she lines
      // up for the jump and drifts again after it. The jump adds its own lean, roll and arrival sway on top.
      const f = move ? flight(t) : STILL_FLIGHT, c = j.calm;
      if (move && !s && rate === 1 && c > 0.95 && clock - lastFire > RCS_GAP) {
        if (lastYawRate && Math.sign(f.yawRate) !== Math.sign(lastYawRate)) {
          const k = Math.sign(f.yawRate); // the new turn; k < 0 swings the bow to starboard: bow port + stern starboard fire
          rcs.yaw[1] += 10 * k; lastFire = clock;
          puff(k < 0 ? 'A_rcs_2' : 'A_rcs_1', clock); puff(k < 0 ? 'A_rcs_3' : 'A_rcs_4', clock);
        } else if (lastPitchRate && Math.sign(f.pitchRate) !== Math.sign(lastPitchRate)) {
          const k = Math.sign(f.pitchRate); // nose up: the stern pair pushes the stern down; nose down: the bow pair
          rcs.pitch[1] += 8 * k; lastFire = clock;
          puff(k > 0 ? RCS.stern : RCS.bow, clock);
        }
      }
      lastYawRate = f.yawRate; lastPitchRate = f.pitchRate;
      for (let left = dt * rate / 1000; left > 1e-6; left -= 0.008) { // semi-implicit Euler, 8 ms steps
        const h = Math.min(0.008, left);
        for (const a of [rcs.yaw, rcs.pitch]) { a[1] += (-RCS_K * a[0] - RCS_C * a[1]) * h; a[0] += a[1] * h; }
      }
      ship.visible = j.shipOn;
      rig.position.set(j.shipX + c * f.x, c * f.y, c * f.z);
      rig.rotation.set((c * f.roll + j.roll) * DEG, (c * f.yaw + rcs.yaw[0]) * DEG, (c * f.pitch + j.pitch + rcs.pitch[0]) * DEG, 'YZX');
      ship.userData.idle(t, { motion: !still }); // ring spin, bob ±0.06 u, roll ±0.8°, coil pulse, strobes
      applyShip(s || REST); // a jump then overrides coil, plume, glow and scale
      if (rate < 1) strobesOff(); // a blink slowed by the pause would stay lit
      // jump puffs: wind-up and braking from the bow
      if (s) {
        for (const m of [...PUFFS_WINDUP, ...PUFFS_BRAKE]) if (lastJt < m && jt >= m) puff(RCS.bow, clock);
        lastJt = jt;
      } else lastJt = 0;
      updatePuffs(clock);
    }
    u.uVP.value.set(vpPx[0], H - vpPx[1]);
    drawLight(j, !!s);

    sun.position.copy(u.uS.value).applyQuaternion(camera.quaternion).multiplyScalar(30);
    kick.position.copy(KICK).applyQuaternion(camera.quaternion).multiplyScalar(30);
    belly.position.copy(BELLY).applyQuaternion(camera.quaternion).multiplyScalar(30);
    renderer.render(scene, camera);
  }

  resize(root.clientWidth, root.clientHeight);
  // compile every program now (puff sprites included) so the first jump frame does not stall on it
  // (mount() compiles again once the ship and its puff sprites are in the scene)
  // QA only (?qa): the ship's projected box, planet, moon and VP in footer px, y down.
  function qa() {
    const r = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, halo = ship?.userData.parts.halo;
    rig.updateMatrixWorld(true);
    rig.traverse((o) => {
      if (!o.isMesh || o === halo || o.name === 'plume' || !o.visible) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).project(camera);
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.y0 = Math.min(r.y0, y); r.y1 = Math.max(r.y1, y);
      }
    });
    const vpGap = Math.min(...boxes.map((b) => Math.hypot(Math.max(b.left - vpPx[0], 0, vpPx[0] - b.right), Math.max(b.top - vpPx[1], 0, vpPx[1] - b.bottom))));
    return { ship: r, apex: [0.54 * W, H - lay.foot - lay.apexUp], R: lay.rK * W, sy: lay.sy, sxMax: lay.sxMax, k: Math.sqrt(lay.ref / W), vp: vpPx, vpGap, moon: moonPx, boxes };
  }
  // ponytail: three re-uploads geometry and textures on restore; the shader recompiles on the next render
  const park = (on) => (on ? renderer.forceContextLoss() : renderer.forceContextRestore());
  // QA: draw frame ms now and read the canvas back in the same task (no preserveDrawingBuffer needed).
  function pixelsAt(s, ms, ptr, clock) {
    render(performance.now(), s, ptr, ms, 16.7, clock, 1);
    const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, buf = new Uint8Array(w * h * 4);
    g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, buf);
    return { buf, w, h };
  }
  const frame = (y) => { focusY = y; };
  return { render, resize, setPlanet, rest, qa, park, pixelsAt, frame };
}
