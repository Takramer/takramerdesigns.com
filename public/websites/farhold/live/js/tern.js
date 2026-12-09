/**
 * The Farhold Tern from models/tern.glb (direction-v2 §6). One loader for the hero, the footer and the cutaway.
 *
 *   import { loadTern } from './tern.js';
 *   const ship = await loadTern({ shadows: true });   // a THREE.Group; place, rotate and scale it freely
 *   scene.add(ship);
 *
 * One fetch per page: every caller gets its own clone with its own materials (textures and geometry are shared),
 * so the hero, footer and cutaway can each drive glow values without touching the others.
 * Axes: +X bow, +Y up, +Z starboard. 1 u = 34.333 m. Hull centre line on y = 0, bow tip x = +6, transom x = -6.
 *
 * ship.userData (same shape as round 1's buildShip, so the footer swaps with a one-line import change):
 *   body        the `Tern` node. idle() bobs and rolls it; never move it yourself.
 *   box         Box3 of the ship at rest, in ship space (no plumes, no halo)
 *   nodes       every P_* and A_* by name. Each P_* keeps its rest pose in node.userData.rest { p, r }.
 *   parts       { hull: P_hull, ring: P_jd_ring, coil: P_jd_coil, jd: P_jd, halo, plumes: [main, aux×4],
 *                 strobe: [sprites at A_strobe_1 (ring apex) and A_strobe_3 (stern)]; the bow lens is a mesh on M_strobe }
 *   materials   { M_hull, M_struct, M_interior, M_glass, M_cut, M_coil, M_engine, M_window, M_deck_light, M_core, M_reactor, M_strobe, M_fuel,
 *                 halo, plume, flash }. Set emissiveIntensity / opacity on these directly (§6.5 values).
 *   setCoil(intensity = 1.6, hex = 0xFFB454)   coil emissive colour and strength; the halo follows
 *   setPlume(mainU = 1.8, auxU = 0.6)           plume lengths in u
 *   setSpin(revPerSec)                          ring spin rate used by idle()
 *   setEngine(v) / setCore(v)                   M_engine / M_core emissiveIntensity
 *   idle(tMs, { motion = true })                bob ±0.06 u / 7 s, roll ±0.8° / 11 s, coil 1.6 ± 0.2 / 4 s,
 *                                               ring spin, strobes 80 ms per 2,400 ms. motion: false holds rest.
 *   rest()                                      every P_* back to its rest pose
 * Rest glow (§6.5, hero and footer idle): engine 2.0, windows 1.2, deck lights, core, reactor and cut faces 0.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** True when WebGL2 works. The probe context is released at once so it never counts against the browser's live-context limit. */
export function hasWebGL2() {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
}

let sky = null;
function windowSky() {
  if (sky) return sky;
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);   // row 0 is straight up
  gr.addColorStop(0, '#FFF3DE'); gr.addColorStop(0.3, '#F2D7A8'); gr.addColorStop(0.5, '#9A6A2E');
  gr.addColorStop(0.56, '#20160C'); gr.addColorStop(1, '#050403');
  g.fillStyle = gr; g.fillRect(0, 0, 8, 64);
  sky = new THREE.CanvasTexture(cv);
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace;
  return sky;
}

// From this file, not the page. loadTern({ url }) still overrides it;
// models/tern-stub.glb has the same names and pivots (grey boxes, for quick tests).
export const TERN_URL = new URL('../models/tern.glb', import.meta.url).href;
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const cache = new Map();

export async function loadTern({ url = TERN_URL, shadows = false } = {}) {
  if (!cache.has(url)) cache.set(url, new GLTFLoader().loadAsync(url).catch((e) => { cache.delete(url); throw e; }));   // a failed fetch can retry
  const gltf = await cache.get(url);
  const src = gltf.scene.getObjectByName('Tern');
  if (!src) throw new Error(`tern.js: no "Tern" node in ${url}`);
  const body = src.clone(true);
  body.position.set(0, 0, 0);
  const ship = new THREE.Group();
  ship.name = 'tern';
  ship.add(body);

  // Own materials per clone, by name.
  const m = {};
  body.traverse((o) => {
    if (!o.isMesh) return;
    const mat = o.material, key = mat.name || mat.uuid;
    m[key] ||= mat.clone();
    o.material = m[key];
  });
  const need = (n) => m[n] || (m[n] = new THREE.MeshStandardMaterial({ name: n }));   // ponytail: a missing slot is a contract bug; a blank stand-in keeps the page up
  for (const n of ['M_hull', 'M_struct', 'M_interior', 'M_glass', 'M_cut', 'M_coil', 'M_engine', 'M_window', 'M_deck_light', 'M_core', 'M_reactor', 'M_strobe', 'M_fuel']) need(n);
  m.M_hull.envMapIntensity = 0.6;
  m.M_struct.envMapIntensity = 1.0;
  m.M_struct.emissive.set(0x0E1218); m.M_struct.emissiveIntensity = 4.0;   // ring floor (taste v2 #2): graphite reads 16-30, never blacker than the void; ACES crushes 1.0 to 5
  Object.assign(m.M_glass, { transparent: true, opacity: 0.22, depthWrite: false });
  m.M_cut.emissive.set(0xEB5A3C);
  // Bridge glass (v3): gold mirror coating from the GLB (metalness 1, roughness 0.16). A mirror in the void reflects
  // nothing, so the glass carries its own tiny sky (pale top, warm horizon, dark below) whatever the scene's
  // environment is. three turns an equirect envMap into a PMREM on first use: no renderer needed here.
  m.M_window.envMap = windowSky();
  m.M_window.envMapIntensity = 1.5;

  const nodes = {};
  body.traverse((o) => {
    if (/^[PA]_/.test(o.name)) nodes[o.name] = o;
    if (o.name.startsWith('P_')) o.userData.rest = { p: o.position.clone(), r: o.rotation.clone() };
  });
  const need3 = (n) => nodes[n] || body;
  if (shadows) {
    nodes.P_jd?.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    nodes.P_hull?.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  }

  // Coil halo: fake bloom on the ring (no post-processing). Additive, strongest where the band faces the camera.
  m.halo = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xFFB454) }, uOpacity: { value: 0.10 } },
    vertexShader: /* glsl */`
      varying float vFacing;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uOpacity; varying float vFacing;
      void main() { float a = uOpacity * 1.6 * vFacing * vFacing * vFacing; gl_FragColor = vec4(uColor * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.22, 8, 96).rotateY(Math.PI / 2), m.halo);
  halo.renderOrder = 2;
  halo.name = 'halo';
  need3('P_jd_ring').add(halo);

  // Plumes at the anchors; each anchor's +X is the exhaust direction.
  m.plume = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xFFC978) }, uGain: { value: 1 } },
    vertexShader: /* glsl */`
      varying float vV; varying float vFacing;
      void main() {
        vV = uv.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uGain; varying float vV; varying float vFacing;
      void main() { float a = uGain * (1.0 - vV) * (1.0 - vV) * (0.3 + 0.7 * vFacing); gl_FragColor = vec4(uColor * a, a); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const cone = (r) => new THREE.ConeGeometry(r, 1, 20, 1, true).translate(0, 0.5, 0).rotateZ(-Math.PI / 2);   // base at 0, tip at +1 on X
  const plumes = [];
  const addPlume = (name, r) => {
    const a = nodes[name]; if (!a) return;
    const p = new THREE.Mesh(cone(r), m.plume);
    p.name = 'plume'; p.renderOrder = 3; a.add(p); plumes.push(p);
  };
  addPlume('A_plume_main', 0.2);
  // The main plume's hot core: a thin bright cone inside it, so the centre rocket reads at hero size (taste v2 #3).
  m.plumeCore = m.plume.clone();
  m.plumeCore.uniforms = { uColor: { value: new THREE.Color(0xFFE2B0) }, uGain: { value: 2.2 } };
  if (plumes[0]) { const c = new THREE.Mesh(cone(0.035), m.plumeCore); c.name = 'plume'; c.renderOrder = 3; plumes[0].add(c); }
  for (let i = 1; i <= 4; i++) addPlume(`A_plume_aux_${i}`, 0.07);

  // Strobes: the bow lens is a mesh on M_strobe; the ring apex and the stern are anchors only, so they flash as sprites.
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const g = dot.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.25, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  m.flash = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dot), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const strobe = ['A_strobe_1', 'A_strobe_3'].filter((n) => nodes[n]).map((n) => {
    const s = new THREE.Sprite(m.flash); s.name = 'strobe'; s.scale.setScalar(0.3); s.visible = false; nodes[n].add(s); return s;
  });

  // Rest box: hull and drive, not light (Box3.setFromObject ignores .visible, so skip the glow meshes by name).
  ship.updateMatrixWorld(true);
  const box = new THREE.Box3();
  body.traverse((o) => { if (o.isMesh && o.name !== 'plume' && o.name !== 'halo') box.expandByObject(o); });

  const coilBase = new THREE.Color();
  const setCoil = (intensity = 1.6, hex = 0xFFB454) => {
    coilBase.set(hex);
    m.M_coil.emissive.copy(coilBase);
    m.M_coil.emissiveIntensity = intensity;
    m.halo.uniforms.uColor.value.copy(coilBase);
    m.halo.uniforms.uOpacity.value = 0.10 * Math.min(intensity / 1.6, 4);
  };
  const setPlume = (main = 1.8, aux = 0.6) => plumes.forEach((p, i) => (p.scale.x = Math.max(i ? aux : main, 0.001)));
  let spin = 0.025;
  const setSpin = (rps) => { spin = rps; };
  const setEngine = (v) => { m.M_engine.emissiveIntensity = v; };
  const setCore = (v) => { m.M_core.emissiveIntensity = v; };
  const flash = (on) => { m.M_strobe.emissiveIntensity = on ? 3 : 0; strobe.forEach((s) => (s.visible = on)); };
  const coil = nodes.P_jd_coil;
  let lastT = null, angle = 0;
  const idle = (t, { motion = true } = {}) => {
    if (!motion) {
      body.position.y = 0; body.rotation.x = 0; setCoil(1.6); flash(false); lastT = null;
      return;
    }
    const dt = lastT === null ? 0 : Math.min(t - lastT, 100); lastT = t;
    angle = (angle + TAU * spin * dt / 1000) % TAU;
    if (coil) coil.rotation.x = angle;
    body.position.y = 0.06 * Math.sin((TAU * t) / 7000);
    body.rotation.x = 0.8 * DEG * Math.sin((TAU * t) / 11000);   // roll about the long axis
    setCoil(1.6 + 0.2 * Math.sin((TAU * t) / 4000));
    flash(t % 2400 < 80);
  };
  const rest = () => {
    for (const o of Object.values(nodes)) if (o.userData.rest) { o.position.copy(o.userData.rest.p); o.rotation.copy(o.userData.rest.r); }
  };

  setCoil(); setPlume();
  setEngine(2.0); m.M_window.emissiveIntensity = 1.2;
  for (const n of ['M_deck_light', 'M_core', 'M_reactor', 'M_cut', 'M_strobe']) m[n].emissiveIntensity = 0;

  ship.userData = {
    body, box, nodes, materials: m, setCoil, setPlume, setSpin, setEngine, setCore, idle, rest,
    parts: { hull: nodes.P_hull, ring: nodes.P_jd_ring, coil, jd: nodes.P_jd, halo, plumes, strobe },
  };
  return ship;
}

/**
 * Light helpers (taste v2 #2), one rig for the hero, the cutaway and the footer.
 *   bellyLight(intensity = 1.6, from = [4, -10, 8])   #FFF4E6 from below, so the red-lead underbody reads. scene.add(it).
 *   followCamera(light, camera, target, dist = 20)    puts a key light at target + dist × (-0.5, 0.8, 0.4) in camera
 *                                                     space and aims it at target. Call whenever the camera moves.
 *   GLOW                                              shared emissive levels: GLOW.reactor = 12 (the seams show; 3 did not).
 */
export const GLOW = { reactor: 12 };
export function bellyLight(intensity = 1.6, from = [4, -10, 8]) {
  const l = new THREE.DirectionalLight(0xFFF4E6, intensity);
  l.name = 'belly'; l.position.set(...from);   // aims at the origin: its target never moves, so it needs no scene.add
  return l;
}
const KEY_OFFSET = new THREE.Vector3(-0.5, 0.8, 0.4);
export function followCamera(light, camera, target, dist = 20) {
  light.position.copy(KEY_OFFSET).applyQuaternion(camera.quaternion).multiplyScalar(dist).add(target);
  light.target.position.copy(target);
  light.target.updateMatrixWorld();
  return light;
}

/** Ship-space points that stand for the silhouette: a stride through every mesh plus each mesh's six extremes. */
export function silhouette(ship, { budget = 6000, skip = (o) => o.name === 'plume' || o.name === 'halo' } = {}) {   // sprites are not meshes, so strobes never count
  const meshes = [];
  ship.updateMatrixWorld(true);
  ship.traverse((o) => { if (o.isMesh && !skip(o)) meshes.push(o); });
  const total = meshes.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
  const stride = Math.max(1, Math.ceil(total / budget)), inv = new THREE.Matrix4().copy(ship.matrixWorld).invert(), out = [];
  for (const o of meshes) {
    const pos = o.geometry.attributes.position, mw = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const ext = new Array(6).fill(0), val = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity], v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mw);
      for (let k = 0; k < 3; k++) {
        const c = v.getComponent(k);
        if (c < val[2 * k]) { val[2 * k] = c; ext[2 * k] = i; }
        if (c > val[2 * k + 1]) { val[2 * k + 1] = c; ext[2 * k + 1] = i; }
      }
      if (i % stride === 0) out.push(v.clone());
    }
    for (const i of new Set(ext)) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mw));
  }
  return out;
}
