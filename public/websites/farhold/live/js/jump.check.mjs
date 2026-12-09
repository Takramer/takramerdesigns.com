// node js/jump.check.mjs — asserts the jump timeline (v4: the hoop opens) and its photosensitive limits.
import assert from 'node:assert/strict';
import { jumpState, flight, JUMP_MS, ARM_MS, PUNCH_MS, SWAP_MS, OUT_MS, HOME_MS, stopLine } from './jump.js';

const near = (a, b, msg, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${msg}: ${a} != ${b}`);
const S = jumpState;
const FRAME = 1000 / 60;

// length and order of the beats
assert.ok(JUMP_MS >= 4500 && JUMP_MS <= 6000, 'jump is 4.5 to 6 s');
assert.ok(ARM_MS < PUNCH_MS && PUNCH_MS < SWAP_MS && SWAP_MS < OUT_MS && OUT_MS < HOME_MS && HOME_MS < JUMP_MS, 'beats in order');
assert.equal(S(-1).busy, false); assert.equal(S(0).busy, true);
assert.equal(S(JUMP_MS - 0.1).busy, true, 'busy until the end'); assert.equal(S(JUMP_MS).busy, false, 'free at the end');
for (let t = 0; t < SWAP_MS; t += 10) assert.equal(S(t).next, false, `planet swapped early at ${t}`);
assert.equal(S(SWAP_MS).next, true, 'planet swaps at the peak');
near(S(SWAP_MS).bloom, 1, 'the peak is at the swap');
assert.equal(S(HOME_MS - 1).holding, false); assert.equal(S(HOME_MS).holding, true, 'Holding off once home');

// charge: the hoop fills, she lines up, the camera comes round behind her
near(S(ARM_MS).gather, 1, 'hoop full at the end of the charge');
near(S(ARM_MS).stretch, 0, 'no streak length before the stretch');
assert.ok(S(ARM_MS).swing > 0.9, 'camera behind her by the end of the charge');
near(S(ARM_MS).calm, 0, 'lined up (no drift)');
near(S(540).shipX, -0.8, 'backs off 0.8 u');
near(S(540).pitch, 3.5, 'leans 3.5 deg');
near(S(ARM_MS).spin, 3, 'ring at 3 rev/s');
assert.ok(S(ARM_MS).dim < 0.35, 'planet dims in the charge');

// stretch and punch
near(S(PUNCH_MS).stretch, 1, 'full streak length at the punch');
near(S(PUNCH_MS - 0.001).scaleX, 1.8, 'stretch to 1.8', 1e-3);
assert.ok(S(PUNCH_MS).iris > 20, 'the iris is past the frame by the punch');
assert.equal(S(PUNCH_MS + 100).shipOn, true); assert.equal(S(PUNCH_MS + 200).shipOn, false, 'she is gone into the point');
assert.ok(S(PUNCH_MS + 130).shipX > 300, 'snaps ahead');

// tunnel: full light, no ship, no text
for (let t = PUNCH_MS + 200; t < OUT_MS - 40; t += 20) assert.equal(S(t).shipOn, false, `ship seen in the tunnel at ${t}`);
for (let t = ARM_MS + 200; t < OUT_MS + 200; t += 20) assert.equal(S(t).lit, true, `text not yielding at ${t}`);
near(S(OUT_MS - 1).flood, 1, 'tunnel holds', 1e-6);
assert.equal(S(0).lit, false); assert.equal(S(HOME_MS).lit, false, 'text is back by the time she is home');
for (let t = 0; t + FRAME <= JUMP_MS; t += 8) assert.ok(S(t + FRAME).flow >= S(t).flow, `flow runs backward at ${t}`);

// arrival: drops in from ahead, overshoots toward the camera once, home by HOME_MS
let min = 1;
for (let t = OUT_MS + 300; t <= HOME_MS; t += 2) min = Math.min(min, S(t).shipX);
assert.ok(min < -0.1 && min > -0.45, `arrival overshoot ${min}`);
near(S(HOME_MS).shipX, 0, 'home', 0.01);
near(S(HOME_MS + 400).flood, 0, 'light gone');
near(S(OUT_MS + 900).rays, 0, 'streaks are points and gone');

// WCAG 2.3.1, on the timeline: the light rises once and falls once, in smooth ramps. (Measured on real frames by the QA run.)
const level = (t) => { const s = S(t); return 0.55 * s.flood + 0.45 * s.bloom; };
let turns = 0, dir = 0, ref = level(0);
for (let t = FRAME; t <= JUMP_MS; t += FRAME) {
  const y = level(t);
  if (dir >= 0 && ref - y > 0.02) { if (dir > 0) turns++; dir = -1; ref = y; } else if (dir <= 0 && y - ref > 0.02) { if (dir < 0) turns++; dir = 1; ref = y; } else if ((dir >= 0 && y > ref) || (dir <= 0 && y < ref)) ref = y;
}
assert.equal(turns, 1, `the light turns ${turns} times: one peak only`);
for (let t = 0; t + FRAME <= JUMP_MS; t += 4) {
  assert.ok(Math.abs(level(t + FRAME) - level(t)) < 0.05, `luminance step at ${t}`);
  const u = S(t), w = S(t + FRAME);
  for (const k of ['flood', 'bloom', 'gather', 'rays', 'dim']) assert.ok(Math.abs(w[k] - u[k]) < 0.1, `${k} step at ${t}`);
}

// no pops: attitude and drift stay continuous at 60 fps
for (let t = 0; t + FRAME <= JUMP_MS; t += 4) {
  const u = S(t), w = S(t + FRAME);
  assert.ok(Math.abs(w.pitch - u.pitch) < 0.6 && Math.abs(w.roll - u.roll) < 0.6, `attitude step at ${t}`);
  assert.ok(Math.abs(w.calm - u.calm) < 0.06, `calm step at ${t}`);
  assert.ok(Math.abs(w.swing - u.swing) < 0.05, `camera step at ${t}`);
}

// holding flight: bounded, and smooth enough that no frame jumps (60 fps over ten minutes)
let prev = flight(0), maxRoll = 0, maxYaw = 0, maxPitch = 0, maxPos = 0;
for (let t = 16.7; t < 600000; t += 16.7) {
  const f = flight(t);
  maxRoll = Math.max(maxRoll, Math.abs(f.roll)); maxYaw = Math.max(maxYaw, Math.abs(f.yaw));
  maxPitch = Math.max(maxPitch, Math.abs(f.pitch)); maxPos = Math.max(maxPos, Math.abs(f.x), Math.abs(f.y), Math.abs(f.z));
  for (const k of ['roll', 'yaw', 'pitch']) assert.ok(Math.abs(f[k] - prev[k]) < 0.12, `${k} step ${f[k] - prev[k]} at ${t}`);
  for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(f[k] - prev[k]) < 0.012, `${k} step at ${t}`);
  prev = f;
}
assert.ok(maxRoll > 5 && maxRoll < 9, `bank range ${maxRoll}`);
assert.ok(maxYaw > 3.5 && maxYaw < 7, `yaw range ${maxYaw}`);
assert.ok(maxPitch > 2.5 && maxPitch < 5, `pitch range ${maxPitch}`);
assert.ok(maxPos < 1.3, `drift range ${maxPos} u`);

// rest values match at both ends so nothing pops
const a = S(0), b = S(JUMP_MS);
for (const k of ['swing', 'focus', 'fov', 'dolly', 'pull', 'shipX', 'scaleX', 'scaleYZ', 'roll', 'pitch', 'calm', 'spin', 'coil', 'core', 'engine', 'plume', 'dim', 'drop', 'zoom', 'detail', 'atmo', 'gather', 'flood', 'bloom', 'rays', 'stretch', 'nameAlpha'])
  assert.ok(Math.abs(a[k] - b[k]) < 0.02, `${k} differs at ends: ${a[k]} vs ${b[k]}`);
assert.ok(Math.abs(b.nameWidth - 150) < 1, `name width home: ${b.nameWidth}`);
assert.equal(a.shipOn, true); assert.equal(b.shipOn, true);
near(a.fov, 30, 'fov rest'); near(a.coil, 1.6, 'coil rest'); near(a.spin, 0.025, 'spin rest');

assert.equal(stopLine(1).replaceAll("\u2060", ""), 'Stop 2 of 6. 9.8 light-years from Calder IV.');
console.log('jump.check: ok');
