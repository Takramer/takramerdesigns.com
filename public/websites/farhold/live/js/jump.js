// Pure jump timeline and planet table (v4: the hoop opens; planets direction.md §6.4).
// No DOM, no three: Node imports it.

export const JUMP_MS = 5200;
export const ARM_MS = 1000;    // charge ends, the stars let go
export const PUNCH_MS = 1760;  // she snaps into the vanishing point
export const SWAP_MS = 1880;   // the one peak: planet, stars and name change under it
export const OUT_MS = 3360;    // the tunnel collapses
export const HOME_MS = 4260;   // ship home, new planet resolved
export const PUFFS_WINDUP = [120, 240];        // RCS puffs at the bow anchors (the ship backs off)
export const PUFFS_BRAKE = [OUT_MS + 620, OUT_MS + 700, OUT_MS + 780]; // braking puffs at the bow anchors

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const easeOut = (x) => 1 - Math.pow(1 - x, 3);
export const easeIn = (x) => x * x * x;
export const expoOut = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const lerp = (a, b, x) => a + (b - a) * x;

export const smooth = (x) => x * x * (3 - 2 * x);
const TAU = Math.PI * 2;

// Spring k 170, c 18, m 1: zeta*omega = 9, damped frequency sqrt(89).
const W = Math.sqrt(170 - 81);
const spring = (sec, a, v0) => Math.exp(-9 * sec) * (a * Math.cos(W * sec) + ((v0 + 9 * a) / W) * Math.sin(W * sec));
// Ship after drop-out: carried toward the camera so it overshoots to about -0.3 u once.
const V_ARRIVE = -10;
// Attitude spring, softer than the surge (a heavy hull sways): zeta*omega 3.2, 0.72 Hz. From 0 with rate v0 (deg/s).
const soft = (sec, v0) => Math.exp(-3.2 * sec) * (v0 / 4.5) * Math.sin(4.5 * sec);

// Star travel through the tunnel, as a closed form so every frame is a pure function of t.
// Speed: 0 to V_MAX on a cubic through the stretch, held through the tunnel, a cubic back down after.
const V_MAX = 1.9, STRETCH_S = (PUNCH_MS - ARM_MS) / 1000, TUNNEL_S = (OUT_MS - PUNCH_MS) / 1000, BRAKE_S = 0.9;
function flowAt(t) {
  if (t <= ARM_MS) return 0;
  if (t < PUNCH_MS) return V_MAX * STRETCH_S * seg(t, ARM_MS, PUNCH_MS) ** 4 / 4;
  const f1 = V_MAX * STRETCH_S / 4;
  if (t < OUT_MS) return f1 + V_MAX * (t - PUNCH_MS) / 1000;
  const x = seg(t, OUT_MS, OUT_MS + BRAKE_S * 1000);
  return f1 + V_MAX * TUNNEL_S + V_MAX * BRAKE_S * (1 - (1 - x) ** 4) / 4;
}

// Everything the scene and UI need at time t (ms) into a jump. t <= 0 or >= JUMP_MS is rest.
export function jumpState(t) {
  const busy = t >= 0 && t < JUMP_MS;
  if (!busy) t = t < 0 ? 0 : JUMP_MS;

  // 1 Charge 0-1000, 2 Stretch 1000-1760, 3 Punch and tunnel 1760-3360, 4 Arrival 3360-4260, 5 Settle 4260-5200
  // Camera: swings in behind her and looks along her heading, through the hoop; arcs back as she lands.
  const swing = t < OUT_MS ? smooth(seg(t, 120, 1120)) : 1 - smooth(seg(t, OUT_MS + 80, HOME_MS + 160));
  const focus = swing; // the hoop slides to the middle of the frame with the same move
  const fov = t < ARM_MS ? lerp(30, 27, smooth(seg(t, 0, ARM_MS)))
    : t < OUT_MS ? lerp(27, 44, easeIn(seg(t, ARM_MS, PUNCH_MS)))
    : lerp(44, 30, smooth(seg(t, OUT_MS, HOME_MS)));
  const dolly = t < ARM_MS ? lerp(1, 1.04, easeOut(seg(t, 0, 600))) : lerp(1.04, 1, smooth(seg(t, OUT_MS, HOME_MS + 300)));
  const pull = t < ARM_MS ? 0.05 * easeIn(seg(t, 100, ARM_MS)) : 0.05 * (1 - smooth(seg(t, ARM_MS, ARM_MS + 400)));

  // Ship. shipX is the stern's offset along the axis (u); scaleX stretches about the stern.
  const shipOn = t < PUNCH_MS + 140 || t >= OUT_MS - 40; // in the tunnel she is gone
  let shipX, scaleX, scaleYZ = 1;
  if (t < ARM_MS) {
    const k = easeOut(seg(t, 0, 540));
    shipX = -0.8 * k; scaleX = lerp(1, 0.94, k); scaleYZ = lerp(1, 1.03, k);
  } else if (t < PUNCH_MS) {
    const k = easeIn(seg(t, ARM_MS, PUNCH_MS));
    shipX = -0.8; scaleX = lerp(0.94, 1.8, k); scaleYZ = lerp(1.03, 1, k);
  } else if (t < OUT_MS - 40) {
    shipX = -0.8 + 360 * easeIn(seg(t, PUNCH_MS, PUNCH_MS + 130)); scaleX = lerp(1.8, 1, seg(t, PUNCH_MS, PUNCH_MS + 100)); // snap to the vanishing point
  } else {
    const sec = (t - OUT_MS + 40) / 1000;
    shipX = t >= HOME_MS ? 0 : 280 * Math.exp(-18 * sec) + spring(Math.max(0, sec - 0.36), 0, V_ARRIVE); scaleX = 1; // in from ahead, past the mark, back
  }
  // Attitude, degrees. Charge: the nose lifts and she rolls into the move. Arrival: the nose dips and sways out.
  const roll = t < PUNCH_MS ? 6 * smooth(seg(t, 200, ARM_MS)) * (1 - smooth(seg(t, ARM_MS + 200, PUNCH_MS))) : soft(Math.max(0, t - OUT_MS) / 1000, -26);
  const pitch = t < ARM_MS ? 3.5 * easeOut(seg(t, 0, 540)) : t < OUT_MS ? 3.5 * (1 - smooth(seg(t, ARM_MS, PUNCH_MS))) : soft((t - OUT_MS) / 1000, -28);
  // How much of the holding flight (flight() below) rides on the ship: she lines up before the jump, drifts again after.
  const calm = t < OUT_MS ? 1 - smooth(seg(t, 0, 540)) : smooth(seg(t, OUT_MS + 200, JUMP_MS));

  const spin = t < ARM_MS ? lerp(0.025, 3, easeIn(seg(t, 0, ARM_MS))) : t < HOME_MS ? 3 : lerp(3, 0.025, easeOut(seg(t, HOME_MS, JUMP_MS)));
  const coil = t < HOME_MS ? lerp(1.6, 9, smooth(seg(t, 0, ARM_MS))) : lerp(9, 1.6, easeOut(seg(t, HOME_MS, JUMP_MS)));
  const coilWhite = t < HOME_MS ? smooth(seg(t, ARM_MS, PUNCH_MS)) : 1 - easeOut(seg(t, HOME_MS, JUMP_MS)); // 0 #FFB454, 1 #FFF6E8
  const core = t < HOME_MS ? 8 * seg(t, 400, ARM_MS) : 8 * (1 - easeOut(seg(t, HOME_MS, JUMP_MS)));
  const engine = t < OUT_MS ? lerp(2, 6, seg(t, ARM_MS, PUNCH_MS)) : lerp(6, 2, easeOut(seg(t, OUT_MS, HOME_MS)));
  const plume = t < ARM_MS ? lerp(1.8, 0.5, easeOut(seg(t, 0, 600))) : t < OUT_MS ? 0.5 : lerp(0.5, 1.8, expoOut(seg(t, OUT_MS + 200, HOME_MS)));

  // Planet: dims and sinks through the charge; the new one rises and sharpens out of the glow.
  const dim = t < OUT_MS ? 1 - 0.97 * smooth(seg(t, 200, ARM_MS + 200)) : 0.03 + 0.97 * smooth(seg(t, OUT_MS + 80, OUT_MS + 800)); // linear, so 0.03 reads as about 19% on screen
  const drop = t < OUT_MS ? 1.2 * easeIn(seg(t, ARM_MS - 300, PUNCH_MS)) : 1.2 * (1 - expoOut(seg(t, OUT_MS, OUT_MS + 1000)));
  const zoom = t < OUT_MS ? 1 - 0.3 * easeIn(seg(t, ARM_MS, PUNCH_MS)) : 0.7 + 0.3 * expoOut(seg(t, OUT_MS, OUT_MS + 1000));
  const detail = t < OUT_MS ? 1 - seg(t, ARM_MS, PUNCH_MS) : expoOut(seg(t, OUT_MS + 80, OUT_MS + 1000));
  const atmo = t < SWAP_MS ? 1 : lerp(1.4, 1, easeOut(seg(t, OUT_MS + 300, JUMP_MS - 200)));

  // The light. gather: fills the hoop. iris: the opening, in ring radii. flood: the tunnel at full frame.
  // bloom: the one peak. All are C1 ramps, so frame-average luminance never steps (WCAG 2.3.1, checked in jump.check).
  const gather = t < ARM_MS ? smooth(seg(t, 260, ARM_MS)) : 1 - smooth(seg(t, PUNCH_MS, PUNCH_MS + 460));
  const fill = gather * (1 - smooth(seg(t, PUNCH_MS - 140, PUNCH_MS + 90))); // the disc of light inside the hoop is gone before the ring is thrown
  const hoopR = 1.03 + 7 * easeOut(seg(t, PUNCH_MS, PUNCH_MS + 520)); // the ring's light, thrown outward at the punch
  const iris = 1 + 26 * easeIn(seg(t, ARM_MS, PUNCH_MS + 60));
  const flood = t < OUT_MS ? smooth(seg(t, ARM_MS + 80, PUNCH_MS + 40)) : 1 - smooth(seg(t, OUT_MS, OUT_MS + 640));
  const bloom = t < SWAP_MS ? smooth(seg(t, PUNCH_MS - 200, SWAP_MS)) : 1 - smooth(seg(t, SWAP_MS, SWAP_MS + 820));
  const rays = t < OUT_MS ? smooth(seg(t, ARM_MS - 180, ARM_MS + 180)) : 1 - smooth(seg(t, OUT_MS + 240, OUT_MS + 900));
  const stretch = t < OUT_MS ? easeIn(seg(t, ARM_MS, PUNCH_MS)) : 1 - easeOut(seg(t, OUT_MS, OUT_MS + 720));
  const flow = flowAt(t);
  const twist = 0.11 * smooth(seg(t, ARM_MS, OUT_MS + 900)); // a slow turn of the whole tunnel, in turns
  const lit = t >= 460 && t < OUT_MS + 760; // the text waits until she has cleared it on her way home
  const swatch = easeOut(seg(t, ARM_MS, OUT_MS));            // light colours cross from the old planet to the new

  // Planet name: squash 150 -> 60 (ease-in), hidden from the stretch, stretches back on the spring as she lands.
  const nameWidth = t < 600 ? lerp(150, 60, easeIn(seg(t, 0, 600))) : t < OUT_MS ? 60 : 150 - 90 * spring((t - OUT_MS) / 1000, 1, 0);
  const nameAlpha = t < OUT_MS ? 1 - seg(t, PUNCH_MS - 160, PUNCH_MS) : seg(t, OUT_MS + 260, OUT_MS + 420);

  return {
    busy, swing, focus, fov, dolly, pull, shipOn, shipX, scaleX, scaleYZ, roll, pitch, calm, spin, coil, coilWhite, core, engine, plume,
    dim, drop, zoom, detail, atmo, gather, fill, hoopR, iris, flood, bloom, rays, stretch, flow, twist, lit, swatch, nameWidth, nameAlpha,
    next: t >= SWAP_MS,          // planet uniforms, star seed and name text swapped
    holding: !busy || t >= HOME_MS, // state line back to Holding off
  };
}

// Holding flight (v3). She drifts on a few slow sines, and her attitude follows the drift the way a hull's would:
// she banks into lateral acceleration, her nose leads lateral velocity, she pitches with the climb.
// t in ms; position in u (1 u is about 15 px at 1440), angles in degrees, rates in degrees per second.
const DRIFT = { // [amplitude u, period s, phase rad]
  x: [[0.55, 11.3, 0.0], [0.18, 4.7, 1.9]], // fore-aft surge
  y: [[0.50, 7.9, 0.6], [0.15, 3.7, 2.4]],  // bob (tern.js adds its own 0.06 u)
  z: [[0.96, 13.7, 1.1], [0.25, 5.9, 0.3]], // lateral drift, toward and away from the camera
};
const BANK = 13, LEAD = 8, CLIMB = 6;       // degrees per u/s^2, per u/s, per u/s
export function flight(t) {
  const s = t / 1000, p = {}, v = {}, a = {};
  for (const k in DRIFT) {
    p[k] = v[k] = a[k] = 0;
    for (const [A, P, ph] of DRIFT[k]) {
      const w = TAU / P, sn = Math.sin(w * s + ph), cs = Math.cos(w * s + ph);
      p[k] += A * sn; v[k] += A * w * cs; a[k] -= A * w * w * sn;
    }
  }
  return {
    x: p.x, y: p.y, z: p.z,
    roll: BANK * a.z + 1.4 * Math.sin((TAU * s) / 17.3 + 0.8), // plus the helm's own slow roll
    yaw: -LEAD * v.z,                                          // three.js rotation.y: negative turns the bow to +z
    pitch: CLIMB * v.y,
    yawRate: -LEAD * a.z, pitchRate: CLIMB * a.y,              // RCS fires where these change sign (footer.js)
  };
}

// direction.md §6.4, plus v2 moons and clouds (§8.1). leg: light-years from the previous stop.
// line: the station panel's sentence under the stop line (copy-v3 §3.5).
// moon: [radius px at 1440, x fraction, px above the apex]. clouds: alpha of the cloud layer.
export const PLANETS = [
  { name: 'Calder IV', leg: '11.2',
    line: 'Home. The yard is on the north shore, under most of that cloud.',
    a: 0x0A2540, b: 0x1B5E8A, c: 0xE6EEF5, atmo: 0x5AB4FF, H: 0.010, noise: [3, 3], banding: 0.25,
    sun: 0xFFF1DC, sx0: 0.10, moon: [22, 0.82, 250], clouds: 0.35 },
  { name: 'Oru', leg: '9.8',
    line: 'Sand from pole to pole and not much else. The skiff lands at dawn, before the ground gets too hot to stand on.',
    a: 0x3B1E10, b: 0x9A5527, c: 0xE0A566, atmo: 0xFFA868, H: 0.006, noise: [5, 2], banding: 0.45,
    ring: { inner: 0.045, outer: 0.060, tilt: 9, color: 0xE8C9A0, alpha: 0.35 }, sun: 0xFFE0B8, sx0: -0.15, clouds: 0.35 },
  { name: 'Nacre', leg: '11.9',
    line: 'The long leg, 11.9 exactly. All ice, and brighter than you expect. Bring dark glasses.',
    a: 0x5E8794, b: 0xBFD9E0, c: 0xF4FAFB, atmo: 0xB8F1FF, H: 0.005, noise: [4, 4], banding: 0.10,
    sun: 0xF2F8FF, sx0: 0.20, clouds: 0.35 },
  { name: 'Kiln', leg: '10.4',
    line: 'Nobody goes down to Kiln. We stop for the night side, which is on fire.',
    a: 0x0E0908, b: 0x2A1512, c: 0x5A2A1C, atmo: 0xFF7A3D, H: 0.014, noise: [6, 6], banding: 0,
    glow: { color: 0xFF5A1F, threshold: 0.62, dayCut: 0.7, ridged: 1 }, sun: 0xFFD2A8, sx0: -0.05, moon: [14, 0.30, 210], clouds: 0 },
  { name: 'Hespera', leg: '11.6',
    line: 'Nothing to land on. People stay at the window for hours anyway.',
    a: 0x3F5B5A, b: 0x8FA08A, c: 0xE3D3A6, atmo: 0xEADFB8, H: 0.016, noise: [0.6, 9], banding: 0.85,
    ring: { inner: 0.035, outer: 0.085, gap: [0.058, 0.062], tilt: 14, color: 0xD9CBA6, alpha: 0.45 },
    sun: 0xFFF4D6, sx0: 0.15, clouds: 0.35 },
  { name: 'Vant', leg: '8.7',
    line: 'Cities on the dark side, lit like a harbour. The last stop before home and the loudest.',
    a: 0x06101A, b: 0x101C26, c: 0x1E2E3A, atmo: 0x6FE3C4, H: 0.011, noise: [9, 9], banding: 0,
    glow: { color: 0xFFD08A, threshold: 0.78, dayCut: 1.0, ridged: 0 }, sun: 0xE8F4FF, sx0: -0.20, moon: [30, 0.86, 300], clouds: 0 },
];

// "Stop 2 of 6. 9.8 light-years from Calder IV." (direction-v2 §3 row 4)
export const stopLine = (i) => `Stop ${i + 1} of 6. ${PLANETS[i].leg} light\u2060-\u2060years from ${PLANETS[(i + 5) % 6].name}.`;
