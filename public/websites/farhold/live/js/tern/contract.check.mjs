// GLB contract check (direction-v2 §6, §12). Loads the GLB with three r187's GLTFLoader in
// headless Chromium via the dev server and asserts names, pivots, scale, materials, budgets.
// Run: node Farhold/js/tern/contract.check.mjs [models/tern.glb|models/tern-stub.glb ...]
// Needs the dev server on http://127.0.0.1:8787/ (serves website-demos/).
import { chromium } from '/Users/thomaskramer/.claude/skills/deep-redesign/scripts/node_modules/playwright/index.mjs';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, '..', '..');                       // Farhold/
const BASE = 'http://127.0.0.1:8787/Farhold/';
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['models/tern-stub.glb', 'models/tern.glb'];

// §6.3 world positions in u (rounded to 0.01 in the spec)
const P = {
  P_hull: [0, 0, 0], P_plate_bridge: [4.49, 0.25, 0], P_plate_qtr_P: [2.39, 0.33, -0.38],
  P_plate_qtr_S: [2.39, 0.33, 0.38], P_shield: [2.39, 0.04, 0], P_deck_1: [2.39, 0.23, 0],
  P_deck_2: [2.39, 0.10, 0], P_deck_3: [2.39, -0.03, 0], P_deck_4: [2.39, -0.16, 0],
  P_dock: [0.87, 0.45, 0], P_cargo_door_P: [-0.41, -0.40, -0.23], P_cargo_door_S: [-0.41, -0.40, 0.23],
  P_cargo_rack: [-0.41, -0.20, 0], P_skiff: [0.41, -0.35, 0], P_stern: [-5.24, 0, 0],
  P_reactor: [-5.01, 0, 0], P_fuel: [-2.60, 0, 0], P_jd: [-2.04, 0, 0], P_jd_jaw_P: [-2.04, 0.45, 0], P_jd_jaw_S: [-2.04, 0.45, 0],
  P_jd_ring: [-2.40, 1.15, 0], P_jd_coil: [-2.40, 1.15, 0], P_jd_shell_P: [-2.04, 0.64, 0],
  P_jd_shell_S: [-2.04, 0.64, 0], P_jd_core: [-2.04, 0.64, 0], P_jd_gimbal_1: [-2.04, 0.64, 0],
  P_jd_gimbal_2: [-2.04, 0.64, 0], P_jd_gimbal_3: [-2.04, 0.64, 0],
};
const PARENT = { P_hull: 'Tern', P_jd: 'Tern', P_jd_coil: 'P_jd_ring', P_jd_gimbal_1: 'P_jd_core',
  P_jd_gimbal_2: 'P_jd_core', P_jd_gimbal_3: 'P_jd_core' };
for (const k of Object.keys(P)) if (!PARENT[k]) PARENT[k] = k.startsWith('P_jd_') ? 'P_jd' : 'P_hull';
const A = {
  A_bow: [6, 0, 0], A_stern: [-6, 0, 0], A_plume_main: [-6.47, 0, 0],
  A_plume_aux_1: [-6.23, 0.17, 0.26], A_plume_aux_2: [-6.23, 0.17, -0.26],
  A_plume_aux_3: [-6.23, -0.17, 0.26], A_plume_aux_4: [-6.23, -0.17, -0.26],
  A_rcs_1: [5.6, 0.15, 0.3], A_rcs_2: [5.6, 0.15, -0.3], A_rcs_3: [-5.6, 0.15, 0.3], A_rcs_4: [-5.6, 0.15, -0.3],
  A_strobe_1: [-3.05, 3.14, 0], A_strobe_2: [5.9, 0.03, 0], A_strobe_3: [-5.9, 0.27, 0], A_num: [3.90, 0.03, 0.42],
};
const LBL = ['ring', 'collar', 'core', 'bridge', 'window', 'cabins', 'jacket', 'mess', 'medbay', 'hydro',
  'pods', 'skiff', 'reactor', 'shield', 'engine', 'fuel'].map((n) => 'A_lbl_' + n);
const MATS = ['M_hull', 'M_struct', 'M_interior', 'M_glass', 'M_cut', 'M_coil', 'M_engine', 'M_window',
  'M_deck_light', 'M_core', 'M_reactor', 'M_strobe', 'M_fuel'];

const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"${BASE}vendor/three.module.min.js"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from '${BASE}vendor/addons/loaders/GLTFLoader.js';
window.inspect = async (url) => {
  const g = await new GLTFLoader().loadAsync(url);
  const root = g.scene; root.updateMatrixWorld(true);
  const nodes = {}; let tris = 0, draws = 0; const mats = new Map();
  root.traverse((o) => {
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    o.matrixWorld.decompose(p, q, s);
    nodes[o.name] = { pos: p.toArray(), parent: o.parent && o.parent.name, rot: o.rotation.toArray().slice(0, 3),
      scale: o.scale.toArray(), lq: o.quaternion.toArray() };
    if (o.isMesh) {
      draws++;
      const gm = o.geometry, n = gm.index ? gm.index.count : gm.attributes.position.count;
      tris += (n / 3) * (o.isInstancedMesh ? o.count : 1);
      for (const m of [].concat(o.material)) mats.set(m.uuid, m.name);
    }
  });
  // the hull shell may be split (hull_shell + hull_shell_stern under P_stern): measure their union
  let hb = null;
  root.traverse((o) => { if (o.name.startsWith('hull_shell')) (hb ??= new THREE.Box3()).union(new THREE.Box3().setFromObject(o)); });
  const all = new THREE.Box3().setFromObject(root);
  return { nodes, tris, draws, mats: [...mats.values()],
    hull: hb && { min: hb.min.toArray(), max: hb.max.toArray() },
    all: { min: all.min.toArray(), max: all.max.toArray() } };
};
window.ready = true;
</script>`;

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.route(BASE + '__contract.html', (r) => r.fulfill({ contentType: 'text/html', body: PAGE }));
await page.goto(BASE + '__contract.html');
await page.waitForFunction('window.ready === true');

let failed = 0;
for (const f of files) {
  const fails = [];
  const ok = (c, msg) => { if (!c) fails.push(msg); };
  const size = statSync(join(SITE, f)).size;
  const r = await page.evaluate((u) => window.inspect(u), BASE + f);
  const near = (a, b, t) => a.every((v, i) => Math.abs(v - b[i]) <= t);
  ok(r.nodes.Tern, 'missing Tern');
  for (const [n, w] of Object.entries(P)) {
    const o = r.nodes[n];
    if (!o) { fails.push('missing ' + n); continue; }
    ok(o.parent === PARENT[n], `${n} parent ${o.parent} != ${PARENT[n]}`);
    ok(near(o.pos, w, 0.011), `${n} at ${o.pos.map((v) => v.toFixed(3))} != ${w}`);
    ok(near(o.scale, [1, 1, 1], 1e-4), `${n} scale ${o.scale}`);
    if (n === 'P_jd_ring') ok(Math.abs(o.rot[2] * 180 / Math.PI - 18) <= 0.2 && Math.abs(o.rot[0]) < 1e-3 && Math.abs(o.rot[1]) < 1e-3, `P_jd_ring rotation ${o.rot}`);
    else ok(near(o.rot, [0, 0, 0], 1e-4), `${n} rotation ${o.rot}`);
  }
  for (const [n, w] of Object.entries(A)) {
    const o = r.nodes[n];
    if (!o) { fails.push('missing ' + n); continue; }
    ok(near(o.pos, w, 0.011), `${n} at ${o.pos.map((v) => v.toFixed(3))} != ${w}`);
  }
  for (const n of LBL) ok(r.nodes[n], 'missing ' + n);
  ok(r.hull, 'missing hull_shell mesh');
  if (r.hull) {
    // bow tip at +6.000; the stern shell reaches the transom at -6.000 (the final file's
    // hull_shell_stern also carries the main bell, which runs 0.47 u further aft)
    ok(Math.abs(r.hull.max[0] - 6) <= 0.01, `hull bow x ${r.hull.max[0].toFixed(4)} u`);
    ok(r.hull.min[0] <= -5.99, `hull stern x ${r.hull.min[0].toFixed(4)} u`);
  }
  for (const m of MATS) {
    const c = r.mats.filter((x) => x === m).length;
    ok(c === 1, `material ${m} found ${c} times`);
  }
  const extra = r.mats.filter((x) => !MATS.includes(x));
  ok(!extra.length, 'unexpected materials ' + extra);
  ok(r.tris <= 60000, `triangles ${r.tris} > 60000`);
  const final = !f.includes('stub');
  if (final) {
    ok(size <= 3000000, `file ${size} bytes > 3,000,000`);
    ok(r.draws <= 44, `draw calls ${r.draws} > 44`);
  }
  console.log(`${f}: ${fails.length ? 'FAIL' : 'PASS'}  ${(size / 1e6).toFixed(2)} MB, ${Math.round(r.tris)} tris, ${r.draws} draws, bounds x ${r.all.min[0].toFixed(2)}..${r.all.max[0].toFixed(2)} y ${r.all.min[1].toFixed(2)}..${r.all.max[1].toFixed(2)}`);
  for (const x of fails) console.log('  - ' + x);
  failed += fails.length;
}
await browser.close();
process.exit(failed ? 1 : 0);
