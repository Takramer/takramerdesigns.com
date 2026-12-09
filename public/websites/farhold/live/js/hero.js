// Hero v2 (direction-v2 §9): the cursor is the sun on the Blender-built Tern. One scene, one shadowed light,
// a canvas-drawn environment that turns with the sun, DOM text on top.
import * as THREE from 'three';
import { loadTern, silhouette, hasWebGL2, bellyLight } from './tern.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOut = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// §9.5 framing per layout: ship box x0 → x1 of the width (the bow runs off the right edge), hull line at y.
const LAYOUT = {
  d: { x0: 0.38, x1: 1.03, y: 0.34, swing: 0 },
  t: { x0: 0.04, x1: 1.00, y: 0.30, swing: 0 },
  p: { x0: 0.02, x1: 1.08, y: 0.27, swing: 15 * DEG },
};
const mode = (w) => (w >= 1024 ? 'd' : w >= 768 ? 't' : 'p');
// Rest is the lit frame: sun up and to the left of the ship, in front of it. Below 1024 rest also forces depth +7.
const REST_D = { x: 0.30, y: 0.14 }, REST_T = { x: 0.16, y: 0.12 }, REST_DEPTH = 7;
const restFor = (w) => (w >= 1024 ? REST_D : REST_T);
const IDLE_MS = 6000, SWEEP_AT = 600, SWEEP_MS = 1600;
const SUN = 3.8;   // taste v2 #2; ACES holds the ceramic at 209 (rest) to 217 (idle-orbit peak), top 5%
const CAM0 = [10.5, 1.2, 16.5];   // low and to starboard (taste v2 #3): the red-lead underbody and the paint line read
const STAGE_LABEL = 'The Tern, hull FH-001, in sunlight. Arrow keys move the sun.';

export async function initHero(hero) {
  const stage = hero.querySelector('.hero-stage');
  const copy = hero.querySelector('.hero-copy');
  const h1 = hero.querySelector('.hero-h1');
  const quiet = STILL || reduced();

  let renderer, ship;
  try {
    if (Q.has('nogl') || !hasWebGL2()) throw 0;   // ?nogl forces the fallback; asking first keeps three from logging an error
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    return fallback(hero, h1);
  }
  const weak = innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
  try { ship = await loadTern({ shadows: !weak }); }
  catch (e) { console.warn('hero: ship unavailable', e); renderer.dispose(); return fallback(hero, h1); }

  renderer.setPixelRatio(Math.min(devicePixelRatio, weak ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x05070a, 1);
  // ponytail: r187 removed PCFSoftShadowMap; PCF + shadow.radius is the same look.
  renderer.shadowMap.enabled = !weak;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.style.opacity = '0';   // fades in over the poster (the same rest frame) after the first frame
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 400);
  const TARGET = new THREE.Vector3(0, 0.7, 0);
  const DIR0 = new THREE.Vector3(...CAM0).sub(TARGET).normalize();
  scene.add(ship);
  const { box, idle, setPlume, nodes } = ship.userData;
  const centreLocal = box.getCenter(new THREE.Vector3());
  const samples = silhouette(ship);                                         // frames the ship (§9.5)
  const pixels = silhouette(ship, { budget: 24000, skip: (o) => o.name === 'halo' });   // plumes too, for the 24 px rule; dense, or the ring's rim slips between samples
  const blockers = [nodes.P_hull, nodes.P_jd].filter(Boolean);

  // §9.2 environment: void with one warm spot 20° wide; it turns with the sun so reflections come from the cursor.
  const buildEnv = () => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
    const g = cv.getContext('2d');
    g.fillStyle = '#05070A'; g.fillRect(0, 0, 64, 32);
    const spot = g.createRadialGradient(32, 16, 0, 32, 16, 2.6);
    spot.addColorStop(0, '#FFE9CC'); spot.addColorStop(0.7, '#FFE9CC'); spot.addColorStop(1, 'rgba(255,233,204,0)');
    g.fillStyle = spot; g.fillRect(26, 10, 12, 12);
    const tex = new THREE.CanvasTexture(cv);
    tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment?.dispose();
    scene.environment = pm.fromEquirectangular(tex).texture;   // the spot sits on +X before rotation
    pm.dispose(); tex.dispose();
  };
  buildEnv();
  const envQ = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);

  // Lights: the sun is the key and the only shadow caster (ring, arms, stays and pod cast; the hull receives).
  const sun = new THREE.DirectionalLight(0xffe9cc, SUN);
  sun.castShadow = !weak;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 60 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x9fc2ff, 0.8);
  rim.position.set(-6, 4, -10);
  scene.add(rim, new THREE.HemisphereLight(0x7c93b8, 0x05070a, 0.35), bellyLight(1.6));

  const stars = makeStars(weak ? 500 : 1400);
  scene.add(stars);

  // Sun: a plain disc (depth-tested, so the hull hides it), a 1 px ring 28 px across drawn on top, a cream halo.
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('#FFE9CC', [[0, 1], [0.7, 1], [1, 0]]), sizeAttenuation: false, depthWrite: false, toneMapped: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('#FFE9CC', [[0, 1], [0.15, 0.55], [0.45, 0.14], [1, 0]]), sizeAttenuation: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture(), sizeAttenuation: false, depthTest: false, depthWrite: false, toneMapped: false }));
  halo.renderOrder = 4; core.renderOrder = 5; ring.renderOrder = 6;
  scene.add(halo, core, ring);

  // State
  let W = 1, H = 1, Hv = 1, L = LAYOUT.d;
  const sunPx = new THREE.Vector2(), sunGoal = new THREE.Vector2(), pointer = new THREE.Vector2(), centrePx = new THREE.Vector2(), hullPx = new THREE.Vector2();
  let atRest = true, dirty = true, overControl = false, coreA = 1, lastInput = -1e9, moved = false, eclipse = 0, scrollP = 0;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(), tmp = new THREE.Vector3(), wPt = new THREE.Vector3(), cWorld = new THREE.Vector3();
  const planeZ0 = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), planeBack = new THREE.Plane(new THREE.Vector3(0, 0, 1), 6);

  const toPx = (v, out) => { tmp.copy(v).project(camera); return out.set((tmp.x + 1) * W / 2, (1 - tmp.y) * H / 2); };
  const shipBoxPx = () => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; const p = new THREE.Vector2();
    for (const s of samples) { toPx(s, p); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    return { x0, x1, y0, y1 };
  };

  // fitShip: distance sets the projected width, the view offset slides it into place. Then §9.6: no ship pixel
  // within 24 px of a text box; where the numbers break it, the ship shrinks about its bow, 1% a step.
  const textBoxes = () => {
    const hr = hero.getBoundingClientRect(), keep = copy.style.transform, out = [];
    copy.style.transform = '';
    const range = document.createRange();
    for (const el of document.querySelectorAll('.hero-h1 .l, .hero-sub, .hero-ctas > *, .hero-credit, .bar .lockup, .bar .menu-btn')) {
      let q;
      if (el.matches('.l')) { q = el.getBoundingClientRect(); const pad = parseFloat(getComputedStyle(el).paddingTop); q = { left: q.left, right: q.right, top: q.top + pad, bottom: q.bottom - pad }; }
      else if (el.matches('.btn, .lockup, .menu-btn')) q = el.getBoundingClientRect();
      else { range.selectNodeContents(el); q = range.getBoundingClientRect(); }
      // the intro rise holds lines 24 px low until it plays; measure where they land, or the ship frames to the wrong spot
      let dy = 0; for (let a = el; a && a !== hero; a = a.parentElement) { const tf = getComputedStyle(a).transform; if (tf !== 'none') dy += new DOMMatrix(tf).m42; }
      if (q.right - q.left > 0) out.push({ l: q.left - hr.left, r: q.right - hr.left, t: q.top - dy - hr.top, b: q.bottom - dy - hr.top });
    }
    copy.style.transform = keep;
    return out;
  };
  const clearance = (boxes) => {
    let min = Infinity; const p = new THREE.Vector2();
    for (const s of pixels) {
      toPx(s, p);
      if (p.x < -24 || p.x > W + 24) continue;   // off screen: the bow's 3% overhang never meets text
      for (const q of boxes) min = Math.min(min, Math.hypot(Math.max(q.l - p.x, 0, p.x - q.r), Math.max(q.t - p.y, 0, p.y - q.b)));
    }
    return min;
  };
  let shipScale = 1, plumeLen = 4.4;
  function place(D, dir, anchorRight) {
    camera.clearViewOffset();
    camera.position.copy(TARGET).addScaledVector(dir, D);
    camera.lookAt(TARGET);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const b = shipBoxPx();
    toPx(new THREE.Vector3(0, 0, 0), hullPx);
    camera.setViewOffset(W, H, anchorRight ? b.x1 - L.x1 * W : b.x0 - L.x0 * W, hullPx.y - L.y * Hv, W, H);
    camera.updateProjectionMatrix();
    toPx(new THREE.Vector3(0, 0, 0), hullPx);
    return b;
  }
  function fit() {
    W = hero.clientWidth; H = hero.clientHeight;
    Hv = Math.min(H, innerHeight);           // tablet and phone heroes can grow past the screen; frame to the screen
    renderer.setSize(W, H, false);
    L = LAYOUT[mode(W)];
    const dir = DIR0.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), L.swing);
    camera.aspect = W / H;
    let D = 22;
    for (let i = 0; i < 10; i++) { const b = place(D, dir, false); D *= (b.x1 - b.x0) / ((L.x1 - L.x0) * W); }
    place(D, dir, true);
    const boxes = textBoxes();
    for (shipScale = 1; shipScale > 0.7 && clearance(boxes) < 24; shipScale -= 0.01) place(D / (shipScale - 0.01), dir, true);
    // The rest burn is about 120 px at 1440 (taste v2 #3) but stops 24 px short of the copy where the H1 sits high (720-780 tall).
    // Its glow fades as (1 - v)², so the visible tip is about 3/4 of the cone.
    const tip = new THREE.Vector2(), v = new THREE.Vector3();
    for (plumeLen = 4.4; plumeLen > 1.8; plumeLen -= 0.2) {
      toPx(ship.worldToLocal(nodes.A_plume_main.localToWorld(v.set(0.75 * plumeLen, 0, 0))), tip);
      if (boxes.every((q) => Math.hypot(Math.max(q.l - tip.x, 0, tip.x - q.r), Math.max(q.t - tip.y, 0, tip.y - q.b)) >= 32)) break;   // 24 + the glow's half-width
    }
    const k = 2 / (camera.projectionMatrix.elements[5] * H);   // sprite px = scale × P11 × H / 2
    core.scale.setScalar(14 * k); halo.scale.setScalar(180 * k); ring.scale.setScalar(RING_BOX * k);
    const dpr = renderer.getPixelRatio(), clear = stars.material.uniforms.uClear.value;
    stars.material.uniforms.uDpr.value = dpr;
    clear.forEach((v, i) => { const q = boxes[i]; q ? v.set((q.l - 8) * dpr, (H - q.b - 8) * dpr, (q.r + 8) * dpr, (H - q.t + 8) * dpr) : v.set(0, 0, -1, -1); });
    if (atRest) { const R = restFor(W); pointer.set(R.x * W, R.y * Hv); }
  }

  function placeSun(px, py, depthOverride) {
    ndc.set((px / W) * 2 - 1, 1 - (py / H) * 2);
    ray.setFromCamera(ndc, camera);
    cWorld.copy(centreLocal).add(ship.position);
    toPx(cWorld, centrePx);
    ray.ray.intersectPlane(planeZ0, wPt);
    const d = Math.hypot(px - centrePx.x, py - centrePx.y) / (0.5 * Math.hypot(W, H));
    const wz = depthOverride ?? mix(-6, 10, smooth(0.10, 0.85, d));
    tmp.set(wPt.x - cWorld.x, wPt.y - cWorld.y, wz).normalize();
    sun.position.copy(cWorld).addScaledVector(tmp, 30);
    sun.target.position.copy(cWorld); sun.target.updateMatrixWorld();
    ray.ray.intersectPlane(planeBack, wPt);
    core.position.copy(wPt); halo.position.copy(wPt); ring.position.copy(wPt);
    return tmp;
  }

  // Input
  const markInput = () => { lastInput = performance.now(); moved = true; };
  hero.addEventListener('pointermove', (e) => {
    // Over a link or button the sun parks at its last point outside it and its disc fades.
    overControl = !!e.target.closest('a, button, summary, input');
    dirty = true; wake();
    if (overControl) return;
    const r = hero.getBoundingClientRect();
    pointer.set(e.clientX - r.left, e.clientY - r.top);
    atRest = false; markInput(); wake();
  }, { passive: true });
  stage.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) { pointer.set(clamp(pointer.x + step[0] * 0.04 * W, 0, W), clamp(pointer.y + step[1] * 0.04 * H, 0, H)); atRest = false; }
    else if (e.key === 'Home') { const R = restFor(W); pointer.set(R.x * W, R.y * Hv); atRest = true; }
    else return;
    e.preventDefault(); dirty = true; markInput(); wake();
  });

  // Loop
  let raf = 0, visible = true, lost = false, parked = false, t0 = 0, prev = 0, ftSum = 0, ftN = 0, budgetStep = 0, idleFrom = null, idleTheta0 = 0, shown = false;
  const intro = !quiet;

  function frame(now) {
    raf = 0;
    if (lost || parked) return;
    const r = hero.getBoundingClientRect();
    if (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) < 0.01 * r.height) { visible = false; return; }
    if (quiet && !dirty) return;
    dirty = false;
    const dt = Math.min(now - prev, 100); prev = now;
    const t = now - t0;
    const motion = !quiet;
    const it = intro ? t : 1e9;

    // §9.11: the poster is already lit, so the sun starts at rest; it sweeps over the hull once if nobody moved by 600 ms.
    const R = restFor(W), rest = { x: R.x * W, y: R.y * Hv };
    let depth;
    const sweep = intro && !moved && it >= SWEEP_AT && it < SWEEP_AT + SWEEP_MS;
    if (sweep) {
      const s = Math.sin(Math.PI * easeInOut((it - SWEEP_AT) / SWEEP_MS));
      const m = { x: 0.44 * W, y: Math.max(0.10 * Hv, 88) };   // up and back, never across the ring (taste v2 #10); clear of the 64 px bar
      sunGoal.set(mix(rest.x, m.x, s), mix(rest.y, m.y, s));
      if (W < 1024) depth = mix(REST_DEPTH, 2, s);
    } else if (motion && now - lastInput > IDLE_MS && it > SWEEP_AT + SWEEP_MS) {
      // Idle orbit: ellipse 22vw × 12svh round (30%, 20%), above and left of the ship, 24 s a lap; it never puts the hull in shade.
      const ox = 0.30 * W, oy = 0.20 * Hv, rx = 0.22 * W, ry = 0.12 * Hv;
      if (idleFrom === null) { idleFrom = now; idleTheta0 = Math.atan2((sunPx.y - oy) / ry, (sunPx.x - ox) / rx); }
      const th = idleTheta0 + (2 * Math.PI * (now - idleFrom)) / 24000;
      const blend = easeOut((now - idleFrom) / 1500);
      sunGoal.set(mix(pointer.x, ox + rx * Math.cos(th), blend), mix(pointer.y, oy + ry * Math.sin(th), blend));
      depth = mix(mix(-6, 10, smooth(0.10, 0.85, Math.hypot(sunGoal.x - centrePx.x, sunGoal.y - centrePx.y) / (0.5 * Math.hypot(W, H)))), 7, blend);   // in front: lit side
    } else {
      idleFrom = null;
      sunGoal.copy(pointer);
      if (atRest && W < 1024) depth = REST_DEPTH;
    }
    if (quiet) sunPx.copy(sunGoal);
    else sunPx.lerp(sunGoal, 1 - Math.exp(-dt / 120));

    // Ship idle (§6.5 hero column) and scroll-out
    idle(t, { motion });
    ship.position.x = motion ? 4 * scrollP : 0;
    setPlume(motion ? plumeLen + 1.8 * scrollP : plumeLen, 0.6);
    if (motion) { copy.style.transform = `translateY(${-40 * scrollP}px)`; copy.style.opacity = String(clamp(1 - scrollP / 0.6, 0, 1)); }
    ship.updateMatrixWorld();

    const Lv = placeSun(sunPx.x, sunPx.y, depth);
    scene.environmentRotation.setFromQuaternion(envQ.setFromUnitVectors(X, Lv));

    // Eclipse: one ray through the disc.
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(blockers, true).length > 0;
    eclipse = quiet ? (hit ? 1 : 0) : clamp(eclipse + (hit ? dt / 200 : -dt / 400), 0, 1);
    sun.intensity = SUN + 1.6 * eclipse;
    coreA = quiet ? (overControl ? 0 : 1) : clamp(coreA + (overControl ? -dt : dt) / 120, 0, 1);
    if (!quiet && coreA > 0 && coreA < 1) dirty = true;
    halo.material.opacity = (0.35 + 0.25 * eclipse) * mix(0.5, 1, coreA);
    core.material.opacity = coreA;
    ring.material.opacity = coreA;

    stars.rotation.y = 0.6 * DEG * clamp((sunPx.x / W - 0.5) * 2, -1, 1);
    stars.rotation.x = 0.6 * DEG * clamp((sunPx.y / H - 0.5) * 2, -1, 1);

    // Headline lit from the disc
    const hr = h1.getBoundingClientRect();
    h1.style.setProperty('--sx', `${(sunPx.x - (hr.left - r.left)).toFixed(1)}px`);
    h1.style.setProperty('--sy', `${(sunPx.y - (hr.top - r.top)).toFixed(1)}px`);

    renderer.render(scene, camera);
    if (!shown) { shown = true; canvas.style.opacity = '1'; hero.classList.add('is-live'); }

    // §9 budget: mean frame over 60 frames past 20 ms drops the shadow map to 1024, then the pixel ratio to 1, once each.
    if (budgetStep < 2 && t > 2000 && motion) {
      ftSum += dt; ftN++;
      if (ftN === 60) {
        if (ftSum / 60 > 20) {
          if (budgetStep++ === 0 && sun.castShadow) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }
          else { budgetStep = 2; renderer.setPixelRatio(1); fit(); }
        }
        ftSum = 0; ftN = 0;
      }
    }
    if (visible && !quiet) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible && !lost && !parked) { prev = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  // Context loss shows the drawing. Parking (§7.5: at most two live contexts) gives the context back on purpose
  // once the hero is half a screen out of view, and takes it again on the way back.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); stop();
    if (parked) return;
    lost = true; canvas.hidden = true; fallback(hero, h1);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false; canvas.hidden = false;
    hero.classList.remove('no-webgl'); hero.classList.add('is-live');
    stage.tabIndex = 0; stage.setAttribute('aria-label', STAGE_LABEL);
    buildEnv(); fit(); dirty = true; wake();
  });
  const park = (on) => {
    if (on === parked || lost) return;
    parked = on;
    // ponytail: WEBGL_lose_context frees the slot; three re-uploads geometry and textures on restore, we rebuild the env.
    on ? renderer.forceContextLoss() : renderer.forceContextRestore();
  };

  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].intersectionRatio >= 0.01;   // newest entry; the first can be stale
    dirty = true;
    visible ? wake() : stop();
  }, { threshold: [0, 0.01, 0.02] }).observe(hero);
  const onScroll = () => {
    const r = hero.getBoundingClientRect();
    scrollP = clamp(-r.top / r.height, 0, 1);
    visible = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= 0.01 * r.height;
    park(r.bottom < -0.5 * innerHeight);
    if (visible && (!quiet || dirty)) wake();
  };
  addEventListener('scroll', onScroll, { passive: true });
  new ResizeObserver(() => { if (!parked && !lost) { fit(); dirty = true; wake(); } }).observe(hero);

  fit();
  sunPx.copy(pointer);
  t0 = prev = performance.now();
  lastInput = t0 + (intro ? SWEEP_AT + SWEEP_MS : 0);   // idle orbit counts from the end of the intro
  hero.classList.add('is-ready', quiet ? 'is-quiet' : 'is-intro');
  if (Q.has('qa')) window.__hero = { THREE, camera, ship, scene, renderer, sunPx, pointer, fit, park, get shipScale() { return shipScale; }, get raf() { return raf; } };
  onScroll();
  if (!parked) raf = requestAnimationFrame(frame);
}

function makeStars(n) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n);
  const c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.randomDirection().multiplyScalar(60 + Math.random() * 60).toArray(pos, i * 3);
    const r = Math.random();
    c.set(r < 0.85 ? 0xedeff2 : r < 0.95 ? 0xbfd9ff : 0xffe2b0).toArray(col, i * 3);
    size[i] = 1.0 + Math.random() * 1.2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uDpr: { value: Math.min(devicePixelRatio, 2) }, uClear: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -1, -1)) } },
    vertexShader: /* glsl */`
      attribute float aSize; attribute vec3 color; varying vec3 vC; uniform float uDpr;
      void main() { vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uDpr; }`,
    fragmentShader: /* glsl */`
      varying vec3 vC; uniform vec4 uClear[12];   // device-px boxes (x0, y0, x1, y1, GL y up) with no stars: behind text a star reads as punctuation
      void main() {
        for (int i = 0; i < 12; i++) { vec4 b = uClear[i]; if (gl_FragCoord.x > b.x && gl_FragCoord.x < b.z && gl_FragCoord.y > b.y && gl_FragCoord.y < b.w) discard; }
        float a = smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vC * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(g, m);   // ponytail: colour attributes are sRGB hex used as-is; fine for 1-2 px points
}

const RING_BOX = 30;   // a 28 px ring, 1 px line, 1 px slack each side
function ringTexture() {
  const k = 4, s = RING_BOX * k, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d');
  g.strokeStyle = '#FFE9CC'; g.lineWidth = k;
  g.beginPath(); g.arc(s / 2, s / 2, 14 * k - k / 2, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function radialTexture(hex, stops) {
  const s = 128, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d'), g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  const c = new THREE.Color(hex), rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;
  for (const [o, a] of stops) g.addColorStop(o, `rgba(${rgb},${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// No WebGL or context lost: the poster stays, H1 lit from the rest point.
function fallback(hero, h1) {
  hero.classList.add('no-webgl'); hero.classList.remove('is-live');
  const stage = hero.querySelector('.hero-stage');
  stage.removeAttribute('tabindex');   // nothing to move: no tab stop, no false instruction
  stage.setAttribute('aria-label', 'The Tern, hull FH-001, in sunlight.');
  const place = () => {
    if (!hero.classList.contains('no-webgl')) return;
    const hr = h1.getBoundingClientRect(), r = hero.getBoundingClientRect(), R = restFor(r.width);
    h1.style.setProperty('--sx', `${R.x * r.width - (hr.left - r.left)}px`);
    h1.style.setProperty('--sy', `${R.y * Math.min(r.height, innerHeight) - (hr.top - r.top)}px`);
  };
  place();
  if (!hero.dataset.fallbackResize) { hero.dataset.fallbackResize = '1'; addEventListener('resize', place); }
  hero.classList.add('is-ready', 'is-quiet');
}
