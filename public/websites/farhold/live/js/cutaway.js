// The cutaway (direction-v2 §7): the Tern takes itself apart, one part per button.
// Views, poses, labels and cards are the table below; tern.js owns the model. Each view frames its own subject (fit),
// so the camera sits as close at 390 and 768 as at 1440. Whole and Apart turn all the way round; the part views turn a
// little and settle back. The stage renders only while in view and while something moves; it holds a WebGL context only
// within half a screen of the viewport.
import * as THREE from 'three';
import { loadTern, hasWebGL2, bellyLight, followCamera, GLOW } from './tern.js';

const Q = new URLSearchParams(location.search);
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 4);                 // ≈ cubic-bezier(.16,1,.3,1)
const easeIn = (t) => { t = clamp(t, 0, 1); return t * t * t; };        // ≈ cubic-bezier(.4,0,1,1)
const easeInOut = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const wrapPi = (a) => a - TAU * Math.round(a / TAU);
// Rubber band: follows the drag to 70% of the limit, then gives less and less, never past it.
const soft = (x, L) => { const a = Math.abs(x), k = 0.7 * L; return a <= k ? x : Math.sign(x) * (k + (L - k) * Math.tanh((a - k) / (L - k))); };
const OPEN_MS = 1000, CLOSE_MS = 500, OPEN_DELAY = 300, CAM_MS = 1300, LABEL_AT = 1000;   // labels land as the move ends: placed against the final pose
// Turning. Part views: ±35° across, ±18° up and down, back to their camera 1,200 ms after you let go.
// Whole and Apart: any amount across, up and down to 10° short of either pole, with a throw that dies out over ~1 s.
const SET_YAW = 35 * DEG, SET_PITCH = 18 * DEG, POLE = 10 * DEG, KEY_YAW = 15 * DEG, KEY_PITCH = 10 * DEG;
const IDLE_TURN = 4.5 * DEG / 1000;   // Whole, left alone: one turn in 80 s (rad per ms)
const FUEL = { lamp: 2.4, glow: 0.35, zc: 0.05 };   // the bay's work light, the tanks' lift, how deep the cut goes (u)

// Ops: [node, 'p' (offset in u) | 'r' (degrees), [x, y, z], window start, window end] — §7.2, sub-steps share the 1,000 ms.
const JAWS = [['P_jd_jaw_P', 'r', [38, 0, 0], 0, .35], ['P_jd_jaw_S', 'r', [-38, 0, 0], 0, .35]];
const JD = (y) => [...JAWS, ['P_jd', 'p', [-1.2, y, 0], .25, .8], ['P_jd_shell_P', 'p', [0, 0, -.35], .6, 1], ['P_jd_shell_S', 'p', [0, 0, .35], .6, 1]];
const QTR = (lift) => [['P_plate_qtr_P', 'r', [-72, 0, 0], 0, .6], ['P_plate_qtr_S', 'r', [72, 0, 0], 0, .6],
  ['P_plate_qtr_P', 'p', [0, lift, 0], 0, .6], ['P_plate_qtr_S', 'p', [0, lift, 0], 0, .6]];
const BRIDGE = [['P_plate_bridge', 'p', [.3, .9, 0], 0, 1], ['P_plate_bridge', 'r', [0, 0, -12], 0, 1]];
const DOORS = [['P_cargo_door_P', 'r', [80, 0, 0], 0, .5], ['P_cargo_door_S', 'r', [-80, 0, 0], 0, .5]];
// Four rows only: Fig. 1's table, a screen below, carries all seven (fixes-taste-v2 #8).
const ROWS0 = [['Length', '412 m'], ['Ring across', '144 m'], ['Height', '137 m'], ['Aboard', '38']];
const CARD0 = { plate: 'FH-001', h: 'The\u00A0Tern', p: 'All 412 metres of the ship. Turn it right round and look for a bad side. We never found one.', rows: ROWS0 };

// Views, in button order. Copy lives here: card text, and label text on each leader line.
//   cam    [position, target]: only the direction the camera looks from. fit decides how close it sits.
//   fit    what fills the stage at the open pose: part names ('all' is the whole ship) or [[min], [max]] boxes in u.
//   orbit  'free' turns all the way round; other views turn a little and settle back.
//   fill   × the stage share the subject may take (default 1). max: labels at [phone, tablet, desktop], default [1, 2, 3].
//   column labels share one text edge, to the right of the subject.
//   labels { at: anchor, text, short: text below 768, dir: first direction to try as [sx, sy] on screen,
//            off: offset from the anchor in its own units (moves it onto the part you can see) }
// Headings bind their last two words (\u00A0) so no card ends on one word. A full stop in plate text comes from Anybody (base.css).
export const PARTS = [
  { orbit: 'free', cam: [[12.1, 5.6, 10.9], [0, 0.9, 0]], fit: ['all'], ops: [], labels: [], card: CARD0 },
  { cam: [[-10.2, 5.9, -9.9], [-2.4, 2.2, 0]], push: .08, fill: .94, fit: ['P_jd'], ops: JD(2.2),
    labels: [{ at: 'A_lbl_ring', text: 'Ring, 144 m' }, { at: 'A_lbl_collar', text: 'Saddle collar' }, { at: 'A_lbl_core', text: 'Jump core' }],
    card: { plate: 'FR 26–40', h: 'The jump\u00A0drive', p: 'Ring, saddle and core lift off as one piece. That took us longest to get right, and it means we can mend the drive without cutting the hull.',
      rows: [['Ring across', '144 m'], ['Range per jump', '11.9 ly'], ['Charge time', '6 min 40 s']] } },
  { cam: [[7.6, 3.0, 3.4], [4.3, 0.35, 0]], fov: 19, fit: ['P_plate_bridge', [[3.95, -.05, -.3], [4.85, .42, .3]]], ops: BRIDGE,
    labels: [{ at: 'A_lbl_bridge', text: 'Bridge, five seats' }, { at: 'A_lbl_window', text: 'Window, 16 m' }],
    card: { plate: 'D1-FR86-C', h: 'The\u00A0bridge', p: 'Five seats and a window sixteen metres wide. Forward of the glass the ship is solid to the tip, so the first thing to arrive anywhere is never a person.',
      rows: [['Seats', '5'], ['Window', '16 m']] } },
  // Quarters: D2 alone, close and from above. The plates swing open, D1 and the water jacket rise out of the picture,
  // and D2 lifts just clear of the open plates so both rows of cabins read.
  { cam: [[5.4, 8.3, 5.3], [2.27, 0.42, 0]], fit: ['P_deck_2'],
    ops: [...QTR(.15), ['P_shield', 'p', [0, 6, 0], .15, .7], ['P_deck_1', 'p', [0, 5.5, 0], .25, .8], ['P_deck_2', 'p', [0, .8, 0], .45, 1]],
    labels: [{ at: 'A_lbl_cabins', text: '38 cabins', dir: [1, -1] }, { at: 'A_lbl_cabins', text: 'Passage, 3 m', dir: [1, -1], off: [-.62, 0, .17] },
      { at: 'A_lbl_cabins', text: 'Cabin, 4.0 × 3.2 m', dir: [1, -1], off: [.46, 0, .26] }],
    card: { plate: 'D2-FR62–82', h: 'Where you\u00A0sleep', p: 'Nineteen cabins a side. Each has a bunk, a desk and a lamp where a window would be, and all of them sit behind 1.2 metres of water. When a star throws a storm, the water is why you sleep through it.',
      rows: [['Cabins', '38'], ['Cabin', '4.0 × 3.2 m'], ['Water wall', '1.2 m']] } },
  // Decks: all four pulled apart into a stacked section, top deck first, each labelled on its aft end.
  { cam: [[5.7, 5.55, 8.4], [2.3, 1.35, 0]], fit: ['P_deck_1', 'P_deck_2', 'P_deck_3', 'P_deck_4'], max: [4, 4, 4], column: true,
    ops: [...QTR(.15), ['P_deck_1', 'p', [0, 2.6, 0], .25, .85], ['P_deck_2', 'p', [0, 2.1, 0], .35, .9],
      ['P_deck_3', 'p', [0, 1.6, 0], .45, .95], ['P_deck_4', 'p', [0, 1.1, 0], .55, 1]],
    labels: [
      { at: 'A_lbl_bridge', text: 'D1 Bridge and charts', short: 'D1', off: [-1.59, .13, .16] },
      { at: 'A_lbl_cabins', text: 'D2 Cabins', short: 'D2', off: [1.09, -.04, .5] },
      { at: 'A_lbl_mess', text: 'D3 Mess and med bay', short: 'D3', off: [.62, -.04, .33] },
      { at: 'A_lbl_hydro', text: 'D4 Garden', short: 'D4', off: [1.32, -.06, .33] }],
    card: { plate: 'D1–D4', h: 'Four decks, top\u00A0down', p: 'D1 flies the ship, D2 sleeps, D3 feeds and mends, D4 grows the salad. The mess seats forty, which leaves two chairs for company.',
      rows: [['Decks', '4'], ['Mess seats', '40'], ['Med bay beds', '4'], ['Grow racks', '12']] } },
  // Fuel: the jump drive lifts off, the starboard hull opens over the bay (clipping planes, below), a lamp lights the tanks.
  // The reactor sits aft of the frame, so its leader lands on the lit hull over it.
  { cam: [[1.1, 3.0, 8.6], [-2.65, .05, 0]], fit: [[[-4.45, -.36, -.2], [-.9, .4, .66]]], fuel: true, max: [2, 4, 4],
    ops: [...JAWS, ['P_jd', 'p', [0, 6, 0], .2, .75]],
    labels: [{ at: 'A_lbl_fuel', text: 'Hydrogen, 3 tanks', short: 'Hydrogen', off: [0, -.1, .5] }, { at: 'A_lbl_fuel', text: 'Oxygen, 2 spheres', short: 'Oxygen', off: [-1.31, -.08, .3] },
      { at: 'A_lbl_reactor', text: 'Reactor', off: [.33, .1, .29] }, { at: 'A_lbl_pods', text: 'Hold', off: [-.51, .1, .6] }],
    card: { plate: 'FR 14–43', h: 'The\u00A0fuel', p: 'The tanks ride low, under the jump drive, between the hold and the reactor. A jump barely touches them. They are for the slow days either side of it, and they hold enough to arrive badly twice and still get home.',
      rows: [['Oxygen spheres', '2 at 22 m across'], ['Hydrogen tanks', '3 at 12 × 58 m']] } },
  { cam: [[-2.6, -3.2, 5.4], [0.2, -0.7, 0]], fov: 21, fit: ['P_cargo_rack', 'P_skiff', 'P_cargo_door_P', 'P_cargo_door_S'],
    ops: [...DOORS, ['P_cargo_rack', 'p', [0, -1.1, 0], .35, 1], ['P_skiff', 'p', [.4, -.8, 0], .45, 1]],
    labels: [{ at: 'A_lbl_pods', text: '24 pods' }, { at: 'A_lbl_skiff', text: 'Skiff' }],
    card: { plate: 'FR 44–58', h: 'The hold and the\u00A0skiff', p: 'Twenty-four pods on one rack that lowers through the keel. Behind it sits the skiff, which is how you get anywhere. The Tern never lands.',
      rows: [['Pods', '24'], ['Hold', '32 × 24 × 14 m'], ['Skiff', '20 m']] } },
  { cam: [[-13.3, 2.0, -4.4], [-5.0, 0.55, 0]], fit: ['P_stern', 'P_reactor', [[-4.6, -.4, -.6], [-4.2, .42, .6]]],
    ops: [['P_stern', 'p', [-1.4, 0, 0], 0, 1], ['P_reactor', 'p', [-.6, 0, 0], .2, 1]],
    labels: [{ at: 'A_lbl_reactor', text: 'Reactor' }, { at: 'A_lbl_shield', text: 'Shadow shield' }, { at: 'A_lbl_engine', text: 'Main engine' }],
    card: { plate: 'FR 0–14', h: 'The\u00A0reactor', p: 'One sphere in a cage of twelve ribs, as far aft as we could put it, behind a shield three metres thick. The cabins are more than 200 metres forward. We did that on purpose.',
      rows: [['Shield', '3 m'], ['Main bell', '22 m']] } },
  // Apart: the turntable sweeps one turn or so and comes to rest on the lit side; then it turns freely like Whole.
  { orbit: 'free', turntable: true, cam: [[12.5, 7.5, 13.5], [0, 0.9, 0]], fov: 30, fit: ['all'],
    ops: [...JD(2.6), ['P_stern', 'p', [-2.2, 0, 0], .1, .7], ['P_reactor', 'p', [-1.3, 0, 0], .2, .8], ['P_fuel', 'p', [0, -1.0, 0], .3, .9],
      ...QTR(.75), ['P_deck_4', 'p', [0, .5, 0], .4, 1], ['P_deck_3', 'p', [0, 1.2, 0], .4, 1], ['P_deck_2', 'p', [0, 1.9, 0], .4, 1], ['P_deck_1', 'p', [0, 2.6, 0], .4, 1],
      ['P_shield', 'p', [0, 3.6, 0], .3, .9], ['P_dock', 'p', [0, 1.0, 0], .2, .7], ...DOORS, ['P_cargo_rack', 'p', [0, -1.4, 0], .35, 1], ['P_skiff', 'p', [.4, -2.0, 0], .45, 1],
      ...BRIDGE], labels: [], card: { plate: 'FH-001', h: 'The whole ship,\u00A0apart', p: 'Everything that comes off, off. It goes back together in the same order. We have done it more than once.', rows: ROWS0 } },
];
const LAST = PARTS.length - 1, FUEL_V = PARTS.findIndex((P) => P.fuel);
// Which part a pointer on the canvas opens
const PICK = { 1: ['P_jd'], 2: ['P_plate_bridge'], 3: ['P_plate_qtr_P', 'P_plate_qtr_S', 'P_shield'], 4: ['P_deck_1', 'P_deck_2', 'P_deck_3', 'P_deck_4'],
  5: ['P_fuel'], 6: ['P_cargo_door_P', 'P_cargo_door_S', 'P_cargo_rack', 'P_skiff'], 7: ['P_stern', 'P_reactor'] };
// The long film's script (§7.6), played in place: view index, start in s. 0 is "assemble".
const TOUR = [[0, 0], [2, 3.0], [7, 5.7], [3, 8.2], [6, 10.8], [LAST, 13.3], [0, 16.5]], TOUR_S = 21.2, TOUR_JUMP = 17.7;

export function initCutaway(section) {
  const stage = section.querySelector('.cut-stage');
  const index = [...section.querySelectorAll('.cut-index button')];
  const zones = [...section.querySelectorAll('.ga-zones [data-part]')];   // pointer only: Parts is the keyboard route to the same views
  const hatches = [...section.querySelectorAll('.ga-hatches rect')];
  const card = section.querySelector('.cut-card');
  const tourBtn = section.querySelector('.cut-tour');
  const poster = stage.querySelector('.cut-poster'), hint = section.querySelector('.cut-hint');
  // Stills for the poster and the no-WebGL stage. ponytail: three stills for nine views; one per view when they are rendered.
  // The cutaway still shows the decks and pods, so it serves Quarters, Decks and Cargo; the rest keep the whole ship.
  const STILL = (k) => `renders/tern-${k === LAST ? 'exploded' : [3, 4, 6].includes(k) ? 'cutaway' : 'beauty'}.webp`;
  const still = Q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches || Q.has('part');
  let active = 0, cardTimer = 0;

  const labels = document.createElement('div');
  labels.className = 'cut-labels'; labels.setAttribute('aria-hidden', 'true');
  stage.appendChild(labels);

  const cardHTML = (c) => `<p class="plate">${c.plate}</p><h3 class="cut-card-h">${c.h}</h3><p class="cut-card-p">${c.p}</p>`
    + `<table class="parts"><tbody>${c.rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>`;
  const renderCard = (k) => {
    card.innerHTML = cardHTML(PARTS[k].card);
  };
  renderCard(0);
  // From 1024 the card sits on the stage, over the tour's corner. The stage holds the longest card plus that corner, so no
  // view runs into the button and the page never changes height between views.
  let cardW = 0;
  const holdCard = () => {
    if (innerWidth < 1024) { cardW = 0; stage.style.removeProperty('min-height'); return; }
    if (card.offsetWidth === cardW) return;
    cardW = card.offsetWidth;
    const m = Object.assign(document.createElement('div'), { className: 'cut-card' });
    m.setAttribute('aria-hidden', 'true');
    m.style.cssText = `position:absolute;visibility:hidden;margin:0;width:${cardW}px`;
    card.parentElement.append(m);
    let h = 0;
    for (const P of PARTS) { const c = P.card; m.innerHTML = cardHTML(c); h = Math.max(h, m.offsetHeight); }
    m.remove();
    stage.style.minHeight = `${h + 32 + 72}px`;   // 32 above the card, 72 for the tour (44 + its 12 + 16 clear)
  };
  new ResizeObserver(holdCard).observe(section);
  document.fonts?.ready.then(() => { cardW = 0; holdCard(); });

  // UI state for a part, with or without the 3D stage
  const showUI = (k) => {
    stage.classList.toggle('is-part', PARTS[k].orbit !== 'free');
    index.forEach((b) => { const on = +b.dataset.part === k; b.setAttribute('aria-pressed', String(on)); b.tabIndex = on ? 0 : -1; });   // Parts is one Tab stop
    zones.forEach((b) => b.classList.toggle('is-on', +b.dataset.part === k));
    hatches.forEach((h) => h.classList.toggle('is-on', +h.dataset.z === k));
    const row = index[0].parentElement, br = index.find((b) => +b.dataset.part === k)?.getBoundingClientRect();
    if (br && row.scrollWidth > row.clientWidth) {   // the sideways row (≤ 1023) keeps the pressed part in view; the page does not move
      const rr = row.getBoundingClientRect();
      row.scrollTo({ left: row.scrollLeft + br.left - rr.left - (rr.width - br.width) / 2, behavior: still ? 'auto' : 'smooth' });
    }
    if (poster && !stage.classList.contains('is-live') && !poster.src.endsWith(STILL(k))) {   // 200 ms cross-fade through the void
      poster.style.opacity = '0';
      setTimeout(() => { poster.onload = () => (poster.style.opacity = ''); poster.src = STILL(k); }, 200);
    }
    clearTimeout(cardTimer);
    if (still) { renderCard(k); return; }
    card.classList.add('is-swapping');
    cardTimer = setTimeout(() => { renderCard(k); card.classList.remove('is-swapping'); }, 150);
  };
  let go = (k) => { active = k; showUI(k); };   // replaced once the stage is live
  // Arrows: the live stage turns the ship; the stills step through the parts.
  const step = (sx) => { if (sx) go((active + (sx > 0 ? 1 : LAST)) % PARTS.length); };
  let nudge = step;

  index.forEach((b) => {
    b.addEventListener('click', () => { stopTour(); go(+b.dataset.part); });
    b.addEventListener('focus', () => b.scrollIntoView({ inline: 'nearest', block: 'nearest' }));   // the sideways row (≤ 1023) brings a focused part into view
    b.tabIndex = +b.dataset.part === active ? 0 : -1;
  });
  // Roving focus: arrows, Home and End move along Parts and open the part they land on. Up and down join in only when the list is a column.
  index[0].parentElement.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const i = index.indexOf(e.target), n = index.length;
    if (i < 0) return;
    const col = getComputedStyle(e.currentTarget).flexDirection === 'column';
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1 + n, Home: 0, End: n - 1, ...(col ? { ArrowDown: i + 1, ArrowUp: i - 1 + n } : {}) }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const b = index[to % n];
    b.focus(); stopTour(); go(+b.dataset.part);
  });
  // A parts row that scrolls ends inside a word, so it shows there is more: the gap takes up the slack at each width.
  const partsRow = index[0].parentElement;
  const cutRow = () => {
    partsRow.style.gap = '';
    const cs = getComputedStyle(partsRow);
    partsRow.setAttribute('aria-orientation', cs.flexDirection === 'column' ? 'vertical' : 'horizontal');
    if (cs.flexDirection === 'column' || partsRow.scrollWidth <= partsRow.clientWidth) return;
    const rr = partsRow.getBoundingClientRect(), left = rr.left - partsRow.scrollLeft, edge = Math.min(rr.right, innerWidth) - rr.left, gap = parseFloat(cs.columnGap);
    const pad = parseFloat(getComputedStyle(index[0]).paddingLeft);
    const words = index.map((b) => { const r = b.getBoundingClientRect(); return [r.left - left + pad, r.right - left - pad]; });
    for (let i = 0; i <= 40; i++) {   // the smallest change first: +1, -1, +2, -2 … never below touching
      const g = i % 2 ? (i + 1) / 2 : -i / 2;
      if (gap + g >= 0 && words.some(([x0, x1], k) => { const at = (edge - x0 - k * g) / (x1 - x0); return at > .2 && at < .8; })) { partsRow.style.gap = `${gap + g}px`; return; }
    }
  };
  new ResizeObserver(cutRow).observe(partsRow);
  document.fonts?.ready.then(cutRow);
  zones.forEach((b) => {
    const h = hatches.find((r) => r.dataset.z === b.dataset.part);
    const on = (v) => () => h?.classList.toggle('is-on', v || +b.dataset.part === active);
    b.addEventListener('pointerenter', on(true)); b.addEventListener('pointerleave', on(false));
    b.addEventListener('click', () => {
      stopTour(); go(+b.dataset.part);
      const r = stage.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (seen < 0.6 * r.height) stage.scrollIntoView({ block: 'center' });
    });
  });
  stage.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^[0-9]$/.test(e.key) && +e.key <= LAST) { e.preventDefault(); stopTour(); go(+e.key); return; }
    const t = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!t) return;
    e.preventDefault(); nudge(...t);
  });

  // Tour: the long film's timeline, in place.
  let tourT0 = null, tourStep = -1;
  function stopTour() {
    if (tourT0 === null) return;
    tourT0 = null; tourStep = -1; tourBtn.textContent = 'Show me round';
  }
  tourBtn.addEventListener('click', () => {
    if (tourT0 !== null) { stopTour(); go(0); return; }
    tourT0 = performance.now(); tourStep = -1; tourBtn.textContent = 'Stop the tour'; wakeStage();
  });

  let wakeStage = () => {}, teardown = () => {};
  // No WebGL, or the model failed: the stills, no tour, no drag. Also undoes a half-built stage.
  const fallback = () => {
    teardown(); teardown = () => {};
    stopTour(); tourBtn.hidden = true;
    stage.classList.remove('is-live');
    stage.setAttribute('aria-label', 'Pictures of the Tern. The part buttons change the picture and the card.');
    if (hint) hint.textContent = 'Press a part to open it.';
    labels.replaceChildren();
    wakeStage = () => {};
    go = (k) => { active = k; showUI(k); };
    nudge = step;
    showUI(active);
  };
  if (Q.has('nogl') || !hasWebGL2()) { fallback(); return; }

  // Build the 3D stage when it first comes within half a screen.
  let built = false;
  const io = new IntersectionObserver((es) => {
    if (!es[es.length - 1].isIntersecting || built) return;
    built = true; io.disconnect();
    buildStage().catch((e) => { console.warn('cutaway: stage unavailable', e); fallback(); });
  }, { rootMargin: '50% 0px' });
  io.observe(stage);

  async function buildStage() {
    const ship = await loadTern();
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 768 ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setClearColor(0x000000, 0);
    renderer.localClippingEnabled = true;   // the fuel bay's cut
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    stage.prepend(canvas);
    let onScroll = null, ro = null, raf = 0, dirty = true, visible = false, parked = false, prev = performance.now(), spinA = 0, wakeT = 0;
    teardown = () => {
      if (onScroll) removeEventListener('scroll', onScroll);
      ro?.disconnect(); cancelAnimationFrame(raf); clearTimeout(wakeT); parked = true;
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 400);
    scene.add(ship);
    const u = ship.userData, N = u.nodes, M = u.materials;
    // Label occupancy: the ship drawn flat into a tiny target (one texel per 8 px), so a label never sits on a part.
    const occRT = new THREE.WebGLRenderTarget(1, 1), occMat = new THREE.MeshBasicMaterial();
    let occBuf = new Uint8Array(4);
    // The window is a strip on the bridge plate, which lifts away; the GLB's A_lbl_window stays on the hull, so hang the
    // label on the strip itself.
    const win = []; N.P_plate_bridge?.traverse((o) => { if (o.isMesh && o.material.name === 'M_window') win.push(o); });
    if (win.length) { const a = new THREE.Object3D(); new THREE.Box3().setFromObject(win[0]).getCenter(a.position); N.P_plate_bridge.worldToLocal(a.position); N.P_plate_bridge.add(a); N.A_lbl_window = a; }
    if (N.P_fuel && !N.A_lbl_fuel) { const a = new THREE.Object3D(); N.P_fuel.add(a); N.A_lbl_fuel = a; }   // ponytail: the bay's pivot stands in for a missing anchor
    u.setPlume(0.6, 0.6);
    M.M_engine.emissiveIntensity = 1.0; M.M_window.emissiveIntensity = 2.0;

    // Fuel bay: the starboard hull opens over the tanks. Clipped away = inside all five planes: x from -4.40 to -0.92,
    // y from -0.30 to 0.34 (a strip of hull stays top and bottom), and outboard of z = zc, which the frame loop sweeps in
    // from the beam (nothing cut) to FUEL.zc. Only the hull shell clips, through its own copies of M_hull and M_interior;
    // the tanks are on M_fuel. ponytail: planes in ship space = world space; the ship only moves in the tour's jump, with the bay shut.
    const P3 = (x, y, z, c) => new THREE.Plane(new THREE.Vector3(x, y, z), c);
    const cut = [P3(-1, 0, 0, -4.40), P3(1, 0, 0, 0.92), P3(0, -1, 0, -0.30), P3(0, 1, 0, -0.34), P3(0, 0, -1, 9)];
    const clipped = new Set();
    N.P_hull?.getObjectByName('hull_shell')?.traverse((o) => {
      if (!o.isMesh || !['M_hull', 'M_interior'].includes(o.material.name)) return;
      o.material = o.material.clone(); Object.assign(o.material, { clippingPlanes: cut, clipIntersection: true }); clipped.add(o);
    });
    const inCut = (p) => cut.every((pl) => pl.distanceToPoint(p) < 0);
    const lamp = new THREE.PointLight(0xFFE9CC, 0, 3.5, 2); lamp.position.set(-2.65, 0.12, 1.15); scene.add(lamp);   // in the scene from the start: adding a light later recompiles every material
    if (M.M_fuel.map) { M.M_fuel.emissive.set(0xFFFFFF); M.M_fuel.emissiveMap = M.M_fuel.map; }   // lift the tanks' own paint, no new colour
    M.M_fuel.emissiveIntensity = 0;

    const env = () => {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
      const g = cv.getContext('2d'); g.fillStyle = '#05070A'; g.fillRect(0, 0, 64, 32);
      const s = g.createRadialGradient(20, 10, 0, 20, 10, 3); s.addColorStop(0, '#FFE9CC'); s.addColorStop(1, 'rgba(255,233,204,0)');
      g.fillStyle = s; g.fillRect(14, 4, 12, 12);
      const tex = new THREE.CanvasTexture(cv); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
      const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose();
    };
    env();
    // Key rides with the camera (upper left of the lens), so every view is lit on the side you see; a warm belly light
    // shows the red-lead underbody (fixes-taste-v2 #2).
    const key = new THREE.DirectionalLight(0xffe9cc, 3.0), belly = bellyLight(2.2, [-3, -8, 8]);
    const rim = new THREE.DirectionalLight(0x9fc2ff, 0.9); rim.position.set(-8, 4, -10);
    scene.add(key, key.target, belly, rim, new THREE.HemisphereLight(0x7c93b8, 0x05070a, 0.5));

    // Part clocks: each view's open amount runs 0 → 1 over OPEN_MS (from OPEN_DELAY after a press) and back over CLOSE_MS.
    const clocks = PARTS.map((_, k) => ({ v: k === 0 ? 1 : 0, from: 0, to: k === 0 ? 1 : 0, t0: 0, dur: 1 }));
    const camFrom = { p: new THREE.Vector3(), t: new THREE.Vector3(), fov: 28 }, camTo = { p: new THREE.Vector3(), t: new THREE.Vector3(), fov: 28 };
    let camT0 = -1e9, openT0 = -1e9, W = 1, H = 1, shiftX = 0, live = false;
    const tt = { az: 0, sweep: 0 };   // turntable: start azimuth and how far it turns to end on Apart's camera
    const v = new THREE.Vector3();

    // Pose: every P_* from rest, plus the strongest offset any open view asks for. amt and opening default to the clocks.
    const acc = new Map();
    const pose = (amt = (i) => clocks[i].v, opening = (i) => clocks[i].to) => {
      u.rest(); acc.clear();
      PARTS.forEach((P, i) => {
        const a = amt(i);
        if (a <= 0) return;
        for (const [name, kind, vec, a0, b0] of P.ops) {
          const w = seg(a, a0, b0), s = opening(i) ? ease(w) : 1 - easeIn(1 - w);   // out on --ease, back on (.4,0,1,1)
          for (let ax = 0; ax < 3; ax++) {
            const k = `${name}|${kind}|${ax}`, val = vec[ax] * s * (kind === 'r' ? DEG : 1);
            if (!acc.has(k) || Math.abs(val) > Math.abs(acc.get(k))) acc.set(k, val);
          }
        }
      });
      for (const [k, val] of acc) {
        const [name, kind, ax] = k.split('|'), o = N[name];
        if (!o) continue;   // a part the GLB does not have yet: skip its move, keep the view
        if (kind === 'p') o.position['xyz'[ax]] += val; else o.rotation['xyz'[ax]] += val;
      }
    };

    // Fit. Sample points on every mesh (a stride through its vertices plus its six extremes), each tagged with the parts it
    // hangs from. For a view: pose it open, take its subject's points, and find the target and camera distance that make the
    // subject fill the stage's share. Whole and Apart are framed tight on their own camera; as they turn, the camera backs
    // off just enough to keep the ship on the stage (see the frame loop).
    const samples = [];
    {
      ship.updateMatrixWorld(true);
      const meshes = []; ship.traverse((o) => { if (o.isMesh && o.name !== 'plume' && o.name !== 'halo') meshes.push(o); });
      const total = meshes.reduce((n, o) => n + o.geometry.attributes.position.count, 0), stride = Math.max(1, Math.ceil(total / 2500));
      for (const o of meshes) {
        const pos = o.geometry.attributes.position, pts = [], ext = new Array(6).fill(0), val = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
        for (let i = 0; i < pos.count; i++) {
          for (let k = 0; k < 3; k++) { const c = pos.getComponent(i, k); if (c < val[2 * k]) { val[2 * k] = c; ext[2 * k] = i; } if (c > val[2 * k + 1]) { val[2 * k + 1] = c; ext[2 * k + 1] = i; } }
          if (i % stride === 0) pts.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        }
        for (const i of new Set(ext)) pts.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        const parts = new Set(); for (let p = o; p; p = p.parent) if (p.name?.startsWith('P_')) parts.add(p.name);
        samples.push({ mesh: o, pts, parts });
      }
    }
    const fitPoints = (list) => {
      const out = [];
      for (const f of list) {
        if (Array.isArray(f)) { const [a, b] = f; for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) out.push(new THREE.Vector3(x, y, z).applyMatrix4(ship.matrixWorld)); continue; }
        for (const s of samples) if (f === 'all' || s.parts.has(f)) for (let i = 0; i < s.pts.length; i += 3) out.push(new THREE.Vector3(s.pts[i], s.pts[i + 1], s.pts[i + 2]).applyMatrix4(s.mesh.matrixWorld));
      }
      return out;
    };
    const widthClass = () => (innerWidth < 768 ? 0 : innerWidth < 1024 ? 1 : 2);
    // Share of the stage the subject may fill, [across, up]: Whole and Apart run wide; part views leave room for labels.
    const fillFor = (P) => {
      const f = (P.orbit === 'free' ? [[.94, .84], [.92, .84], [.96, .86]] : [[.88, .62], [.82, .70], [.86, .76]])[widthClass()];
      return [f[0] * (P.fill || 1), f[1] * (P.fill || 1)];
    };
    const views = [], proj = new THREE.PerspectiveCamera(), right = new THREE.Vector3(), up = new THREE.Vector3(), WORLD_UP = new THREE.Vector3(0, 1, 0);
    // The nearest camera distance from T along dir that keeps every point inside the share of the frame.
    const distFor = (V, T, dir) => {
      right.crossVectors(WORLD_UP, dir).normalize(); up.crossVectors(dir, right);
      const a = V.hw * V.tan * V.aspect, b = V.hh * V.tan;
      let d = 0;
      for (const p of V.pts) { v.copy(p).sub(T); d = Math.max(d, v.dot(dir) + Math.max(Math.abs(v.dot(right)) / a, Math.abs(v.dot(up)) / b)); }
      return d;
    };
    const fitView = (i, band) => {
      const P = PARTS[i];
      pose((j) => (j === i ? 1 : 0), () => 1); ship.updateMatrixWorld(true);
      let pts = fitPoints(P.fit); if (pts.length < 2) pts = fitPoints(['all']);
      const T = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
      const dir = new THREE.Vector3().fromArray(P.cam[0]).sub(new THREE.Vector3().fromArray(P.cam[1])).normalize();
      const [fw, fh] = fillFor(P), fov = P.fov || 28;
      const V = { pts, hw: fw * band / W, hh: fh, tan: Math.tan(fov * DEG / 2), aspect: W / H };
      proj.fov = fov; proj.aspect = W / H; proj.updateProjectionMatrix();
      let d = 0;
      for (let it = 0; it < 5; it++) {   // slide the target across the screen until the subject sits in the middle
        d = distFor(V, T, dir);
        proj.position.copy(T).addScaledVector(dir, d); proj.lookAt(T); proj.updateMatrixWorld();
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const p of pts) { v.copy(p).project(proj); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
        right.setFromMatrixColumn(proj.matrixWorld, 0); up.setFromMatrixColumn(proj.matrixWorld, 1);
        T.addScaledVector(right, (x0 + x1) / 2 * V.tan * d * V.aspect).addScaledVector(up, (y0 + y1) / 2 * V.tan * d);
      }
      d = distFor(V, T, dir);
      return Object.assign(V, { t: T, p: T.clone().addScaledVector(dir, d), fov, d0: d });
    };
    const camFor = (i, out) => { out.t.copy(views[i].t); out.p.copy(views[i].p); out.fov = views[i].fov; return out; };

    const fit = () => {
      W = stage.clientWidth; H = stage.clientHeight;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      // §7.4: at 1024 and up the ship sits in the band between the index and the card, 24 px clear of each.
      const wide = innerWidth >= 1024, sr = stage.getBoundingClientRect();
      const bandL = wide ? index[0].parentElement.getBoundingClientRect().right - sr.left + 24 : 0;
      const bandR = wide ? card.getBoundingClientRect().left - sr.left - 24 : W;
      shiftX = (bandL + bandR) / 2 - W / 2;
      // The mask's ellipse ends 8 px short of the index and the card, so no part ever runs under their text. In px: Chromium rejects a calc() with % as an ellipse radius.
      stage.style.setProperty('--cx', `${(bandL + bandR) / 2}px`); stage.style.setProperty('--rx', `${(bandR - bandL) / 2 + 16}px`);
      for (let i = 0; i <= LAST; i++) views[i] = fitView(i, bandR - bandL);
      pose(); ship.updateMatrixWorld(true);
      camFor(active, camTo);   // a resize reframes the open view too
      dirty = true;
    };

    // Turning (pointer, touch, arrow keys). yaw/pitch are added to the view's camera; g* are their goals, which the
    // camera reaches with a 70 ms lag. While dragging, r* hold the raw drag; after a part view lets go, r* hold where it
    // was let go and rel when it starts back.
    const O = { yaw: 0, pitch: 0, gy: 0, gp: 0, ry: 0, rp: 0, vy: 0, vp: 0, rel: -1e9, last: performance.now(), touched: false, auto: 0, hover: false, phi: Math.PI / 2, drag: null };
    const free = () => PARTS[active].orbit === 'free';
    const pitchRange = () => (free() ? [O.phi - (Math.PI - POLE), O.phi - POLE] : [-SET_PITCH, SET_PITCH]);
    const orbit = (now, dt) => {
      const f = free();
      let busy = false;
      if (!O.drag) {
        if (f) {
          if (O.vy || O.vp) {   // the throw dies out
            O.gy += O.vy * dt; O.gp += O.vp * dt; const k = Math.exp(-dt / 320); O.vy *= k; O.vp *= k;
            if (Math.abs(O.vy) + Math.abs(O.vp) < 2e-6) O.vy = O.vp = 0;
            busy = true;
          }
          // Whole, left alone: turns slowly. It waits 2.5 s, or 10 s once you have turned it yourself, and holds while
          // the pointer is over it or it has keyboard focus.
          const eligible = active === 0 && !still && tourT0 === null && !O.hover && !stage.matches(':focus-visible');
          const wait = (O.touched ? 10000 : 2500) - (now - O.last);
          if (eligible && wait <= 0) { O.auto = Math.min(1, O.auto + dt / 1500); O.gy -= IDLE_TURN * O.auto * dt; busy = true; }
          else { O.auto = 0; if (eligible) { clearTimeout(wakeT); wakeT = setTimeout(() => wakeStage(), wait + 20); } }
        } else if ((O.gy || O.gp) && now >= O.rel) {   // part views settle back
          const e = 1 - easeInOut((now - O.rel) / 1200);
          O.gy = O.ry * e; O.gp = O.rp * e;
          if (e <= 0) O.gy = O.gp = O.ry = O.rp = 0;
          busy = true;
        } else if (O.gy || O.gp) busy = true;   // held after a key press, until rel
      }
      const [p0, p1] = pitchRange(); O.gp = clamp(O.gp, p0, p1);
      const k = still ? 1 : 1 - Math.exp(-dt / 70);
      O.yaw += (O.gy - O.yaw) * k; O.pitch += (O.gp - O.pitch) * k;
      if (Math.abs(O.gy - O.yaw) < 1e-5) O.yaw = O.gy; else busy = true;
      if (Math.abs(O.gp - O.pitch) < 1e-5) O.pitch = O.gp; else busy = true;
      return busy;
    };
    const resetOrbit = (now) => { Object.assign(O, { yaw: 0, pitch: 0, gy: 0, gp: 0, ry: 0, rp: 0, vy: 0, vp: 0, auto: 0, last: now, rel: -1e9 }); };
    nudge = (sx, sy) => {
      const now = performance.now();
      O.touched = true; O.last = now; O.auto = 0; O.vy = O.vp = 0;
      if (free()) { O.gy -= sx * KEY_YAW; O.gp += sy * KEY_PITCH; }
      else { O.gy = clamp(O.gy - sx * KEY_YAW, -SET_YAW, SET_YAW); O.gp = clamp(O.gp + sy * KEY_PITCH, -SET_PITCH, SET_PITCH); O.ry = O.gy; O.rp = O.gp; O.rel = now + 800; }
      wakeStage();
    };

    const go3 = (i) => {
      if (i === active && i !== 0) return;
      const now = performance.now();
      clocks.forEach((c, j) => {
        const want = j === i ? 1 : 0;
        if (c.to === want) return;
        c.from = c.v; c.to = want; c.t0 = want ? now + (still ? 0 : OPEN_DELAY) : now; c.dur = still ? 1 : want ? OPEN_MS : CLOSE_MS;
      });
      // camera: from wherever it is now (the user's turn included) to the view's camera, on one path, over 1,300 ms
      camFrom.p.copy(camera.position); camFrom.t.copy(curT); camFrom.fov = camera.fov;
      resetOrbit(now);
      camFor(i, camTo);
      if (PARTS[i].turntable) {   // one turn, give or take half: from where the camera is to the lit side
        tt.az = Math.atan2(camera.position.x - camTo.t.x, camera.position.z - camTo.t.z);
        tt.sweep = (((Math.atan2(camTo.p.x - camTo.t.x, camTo.p.z - camTo.t.z) - tt.az) % TAU) + TAU) % TAU;
        if (tt.sweep < Math.PI) tt.sweep += TAU;
      }
      camT0 = still ? -1e9 : now; openT0 = still ? -1e9 : now;   // still: labels at once, or the loop sleeps before they are due
      active = i; showUI(i);
      labels.classList.remove('is-on'); labelsFor = -1;
      wakeStage();
    };
    go = go3;

    // Labels on leader lines (§7.4): Plate text on a 1 px line from the anchor, a run, an elbow, then 8 px to the text.
    let labelsFor = -1;
    const sticky = new Map();   // label text → the spot it took, so a label rides along while the ship turns instead of hopping
    const maxLabels = (P) => (P.max || [1, 2, 3])[widthClass()];
    const say = (l) => (innerWidth < 768 && l.short) || l.text;
    const widths = new Map();   // label text → its rendered width, measured once in a real span (canvas missed the tracking and font)
    const textW = (t) => {
      if (!widths.has(t)) { const s = document.createElement('span'); s.textContent = t; s.style.visibility = 'hidden'; labels.append(s); widths.set(t, s.offsetWidth); s.remove(); }
      return widths.get(t);
    };
    const drawLabels = (i, n, fresh) => {
      if (fresh) sticky.clear();
      const list = PARTS[i].labels.filter((l) => N[l.at]).slice(0, n);
      if (!list.length) { labels.replaceChildren(); return; }
      const sr = stage.getBoundingClientRect();
      const box = (el, m) => { const r = el.getBoundingClientRect(); return { l: r.left - sr.left - m, r: r.right - sr.left + m, t: r.top - sr.top - m, b: r.bottom - sr.top + m }; };
      const avoid = [hint && box(hint, 12), ...(innerWidth >= 1024 ? [box(index[0].parentElement, 24), box(card, 24), box(tourBtn, 12)] : [])].filter(Boolean);
      const c = v.copy(curT).project(camera);   // labels lean away from the middle of what the view frames
      const cx = (c.x + 1) * W / 2, cy = (1 - c.y) * H / 2;
      let svg = '', html = '';
      // ponytail: a synchronous readPixels of a ~180×90 target per label pass (only while parts move); fine at this size.
      const G = 8, cols = Math.ceil(W / G), rows = Math.ceil(H / G), occ = new Uint8Array(cols * rows), raw = new Uint8Array(cols * rows);
      if (occRT.width !== cols || occRT.height !== rows) { occRT.setSize(cols, rows); occBuf = new Uint8Array(cols * rows * 4); }
      const glow = [u.parts.halo, ...u.parts.plumes];
      glow.forEach((o) => (o.visible = false));
      scene.overrideMaterial = occMat; renderer.setRenderTarget(occRT); renderer.render(scene, camera);
      renderer.readRenderTargetPixels(occRT, 0, 0, cols, rows, occBuf);
      renderer.setRenderTarget(null); scene.overrideMaterial = null;
      glow.forEach((o) => (o.visible = true));
      const K = innerWidth < 768 ? 2 : 3;   // keep-out round every part pixel: 16 px on a phone, 24 px wider
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (!occBuf[((rows - 1 - y) * cols + x) * 4 + 3]) continue;   // GL rows run bottom-up
        raw[y * cols + x] = 1;
        for (let oy = -K; oy <= K; oy++) for (let ox = -K; ox <= K; ox++) { const yy = y + oy, xx = x + ox; if (yy >= 0 && yy < rows && xx >= 0 && xx < cols) occ[yy * cols + xx] = 1; }
      }
      // A leader starts on its own part. Count how often it runs back onto the ship after leaving it: 0 is clean.
      const reentries = (q) => {
        let off = false, m = 0;
        for (const [x1, y1, x2, y2] of segs(q)) for (let j = 0, s = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 4); j <= s; j++) {
          const x = Math.floor((x1 + (x2 - x1) * j / s) / G), y = Math.floor((y1 + (y2 - y1) * j / s) / G);
          const on = x >= 0 && x < cols && y >= 0 && y < rows && raw[y * cols + x];
          if (!on) off = true; else if (off) { m++; off = false; }
        }
        return m;
      };
      const onShip = (q) => { for (let y = Math.max(0, Math.floor(q.t / G)); y <= Math.min(rows - 1, Math.floor(q.b / G)); y++) for (let x = Math.max(0, Math.floor(q.l / G)); x <= Math.min(cols - 1, Math.floor(q.r / G)); x++) if (occ[y * cols + x]) return true; return false; };
      // A label may not overlap another label, cross another leader, or have its own leader run through a label.
      const inBox = (x, y, o) => x > o.l && x < o.r && y > o.t && y < o.b;
      const segHits = ([x1, y1, x2, y2], o) => { for (let j = 0, s = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 4); j <= s; j++) if (inBox(x1 + (x2 - x1) * j / s, y1 + (y2 - y1) * j / s, o)) return true; return false; };
      const segs = (q) => [[q.ax, q.ay, q.ex, q.ey], [q.ex, q.ey, q.hx, q.ey]];
      const cross = ([a, b, c1, d], [e, f, g, h]) => { const o = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px)); return o(a, b, c1, d, e, f) * o(a, b, c1, d, g, h) < 0 && o(e, f, g, h, a, b) * o(e, f, g, h, c1, d) < 0; };
      const placed = [...avoid], lines = [];
      const hit = (q) => q.l < 4 || q.r > W - 4 || q.t < 4 || q.b > H - 4 || placed.some((o) => q.l < o.r && q.r > o.l && q.t < o.b && q.b > o.t)
        || lines.some((g) => segHits(g, q)) || segs(q).some((g) => placed.some((o) => segHits(g, o)) || lines.some((k) => cross(g, k)));
      // Strictest first: clear of the ship and its leader clean; then up to two re-entries; then anywhere free of labels.
      const levels = [0, 1, 2].map((r) => (q) => !hit(q) && !onShip(q) && reentries(q) <= r).concat((q) => !hit(q));
      // Lowest anchor first: the deepest deck has the fewest ways out, so it chooses before the others take them.
      const todo = list.map((l) => {
        (l.off ? N[l.at].localToWorld(v.fromArray(l.off)) : N[l.at].getWorldPosition(v)).project(camera);
        return { text: say(l), short: l.short || l.text, hint: l.dir, ax: (v.x + 1) * W / 2, ay: (1 - v.y) * H / 2 };
      }).sort((p, q) => q.ay - p.ay);
      const col = PARTS[i].column ? Math.max(...todo.map((t) => t.ax)) + 32 : 0;   // one text edge, right of the furthest anchor
      // The column needs room for its longest label (24 of leader, 4 of clearance). Short of that, every label takes its short form.
      if (col && todo.some((t) => col + 28 + textW(t.text) > (innerWidth >= 1024 ? box(card, 24).l : W - 4))) todo.forEach((t) => { t.text = t.short; });
      for (const { text, hint: first, ax, ay } of todo) {
        const tw = textW(text);
        const ox = ax < cx ? -1 : 1, oy = ay < cy ? -1 : 1;
        const at = (sx, sy, d) => {
          if (!sx) {   // straight up or down, text centred on the line end and kept on the stage: narrow stages
            const ex = ax, ey = ay + sy * d, tx = Math.min(Math.max(ex - tw / 2, 8), W - 8 - tw), ty = sy < 0 ? ey - 24 : ey + 4;
            return { sx, sy, d, ax, ay, ex, ey, hx: ex, tx, ty, l: tx - 4, r: tx + tw + 4, t: ty - 4, b: ty + 24 };
          }
          const ex = ax + sx * d, ey = ay + sy * d, hx = ex + sx * 16, tx = sx > 0 ? hx + 8 : hx - 8 - tw, ty = ey - 10;
          return { sx, sy, d, ax, ay, ex, ey, hx, tx, ty, l: tx - 4, r: tx + tw + 4, t: ty - 4, b: ty + 24 };
        };
        // The spot it held last pass, if that still passes the test it passed then; else the shortest run that clears the
        // ship and every placed label, outward quadrant first. Anchors inside the hull (decks) walk until they leave it.
        let p = null, lvl = 0;
        const was = col ? null : sticky.get(text);
        if (was) { const q = at(was.sx, was.sy, was.d); if (levels[was.lvl](q)) { p = q; lvl = was.lvl; } }
        if (col) { const q = at(1, 0, col - ax); if (levels[3](q)) { p = q; lvl = 3; } }
        const dirs = [...(first ? [first] : []), [ox, oy], [-ox, oy], [ox, -oy], [-ox, -oy], [0, oy], [0, -oy], [ox, 0], [-ox, 0]];
        for (let L = 0; L < levels.length && !p; L++)
          for (let d = 40; d <= 480 && !p; d += 16) for (const [sx, sy] of dirs) { const q = at(sx, sy, d); if (levels[L](q)) { p = q; lvl = L; break; } }
        p ||= at(ox, oy, 40);   // ponytail: boxed in on every side, keep the outward spot
        sticky.set(text, { sx: p.sx, sy: p.sy, d: p.d, lvl });
        placed.push(p); lines.push(...segs(p));
        svg += `<path d="M${ax.toFixed(1)} ${ay.toFixed(1)}L${p.ex.toFixed(1)} ${p.ey.toFixed(1)}H${p.hx.toFixed(1)}"/>`;
        html += `<span style="left:${p.tx.toFixed(1)}px;top:${p.ty.toFixed(1)}px">${text}</span>`;
      }
      labels.innerHTML = `<svg>${svg}</svg>${html}`;
    };

    // Hover: one raycast per pointer move against the ship's meshes (the nearest surface wins, so the hull hides what is
    // inside it, except where the fuel bay's cut has removed it); a part brightens 8% and shows its first label.
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pickables = [], partOf = new Map();
    ship.traverse((m) => { if (m.isMesh && m.name !== 'halo' && m.name !== 'plume') pickables.push(m); });
    for (const [i, names] of Object.entries(PICK)) for (const n of names) N[n]?.traverse((m) => { if (m.isMesh) partOf.set(m, +i); });
    // Original material → its 8% brighter twin. Materials are shared across the hull, so the twin goes on the hovered
    // part's meshes only; the loop copies the glow values across every frame. ponytail: at most one twin per material (~13), kept.
    const bright = new Map();
    let hovered = -1;
    const setHover = (i) => {
      if (i === hovered) return;
      const swap = (part, on) => {
        for (const [m, j] of partOf) {
          if (j !== part || !m.material.color) continue;
          if (on) { const src = m.userData.baseMat = m.material; if (!bright.has(src)) { const b = src.clone(); b.color.multiplyScalar(1.08); bright.set(src, b); } m.material = bright.get(src); }
          else if (m.userData.baseMat) { m.material = m.userData.baseMat; delete m.userData.baseMat; }
        }
      };
      swap(hovered, false); swap(i, true);
      hovered = i; canvas.style.cursor = i >= 0 ? 'pointer' : '';
      dirty = true; wakeStage();
    };
    const pick = (e) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects(pickables, false).find((x) => !(clipped.has(x.object) && inCut(x.point)));
      return h ? partOf.get(h.object) ?? -1 : -1;
    };
    // Drag to turn. One pointer turns it (a second finger is ignored). On touch the stage keeps `touch-action: pan-y`,
    // so a vertical swipe still scrolls the page; a drag that starts sideways turns the ship, and may then tilt it too.
    const degPx = () => 200 / Math.min(W, 700) * DEG;
    canvas.addEventListener('pointerdown', (e) => {
      if (O.drag || e.button > 0) return;
      O.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, x0: e.clientX, y0: e.clientY };
      O.ry = O.gy; O.rp = O.gp; O.vy = O.vp = 0; O.auto = 0; O.touched = true; O.last = performance.now();
      canvas.setPointerCapture(e.pointerId); wakeStage();
    });
    canvas.addEventListener('pointermove', (e) => {
      const g = O.drag;
      if (!g) { if (e.pointerType === 'mouse') setHover(pick(e)); return; }
      if (e.pointerId !== g.id) return;
      const r = degPx(), dy = -(e.clientX - g.x) * r, dp = (e.clientY - g.y) * r, dt = Math.max(8, e.timeStamp - g.t);
      O.ry += dy; O.rp += dp;
      if (free()) { const [p0, p1] = pitchRange(); O.rp = clamp(O.rp, p0, p1); O.gy = O.ry; O.gp = O.rp; }
      else { O.gy = soft(O.ry, SET_YAW); O.gp = soft(O.rp, SET_PITCH); }
      O.vy = O.vy * .5 + dy / dt * .5; O.vp = O.vp * .5 + dp / dt * .5;
      g.x = e.clientX; g.y = e.clientY; g.t = e.timeStamp; O.last = performance.now();
      wakeStage();
    });
    const release = (e, up) => {
      const g = O.drag;
      if (!g || e.pointerId !== g.id) return;
      O.drag = null;
      const now = performance.now(); O.last = now;
      const cap = 0.6 * DEG;   // per ms: a hard flick carries about 190° more
      if (!up || still || !free() || e.timeStamp - g.t > 90) O.vy = O.vp = 0;   // held still before letting go: no throw
      O.vy = clamp(O.vy, -cap, cap); O.vp = clamp(O.vp, -cap, cap);
      if (!free()) { O.ry = O.gy; O.rp = O.gp; O.rel = now; }
      if (up && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 4) { const i = pick(e); if (i >= 0) { stopTour(); go3(i); } }
      wakeStage();
    };
    canvas.addEventListener('pointerup', (e) => release(e, true));
    canvas.addEventListener('pointercancel', (e) => release(e, false));   // the page took the swipe to scroll
    canvas.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') O.hover = true; });
    canvas.addEventListener('pointerleave', () => { setHover(-1); O.hover = false; wakeStage(); });
    stage.addEventListener('focusout', () => wakeStage());

    // Loop
    const gimbal = [0, 0, 0], curT = new THREE.Vector3(), lookDir = new THREE.Vector3();
    const sph = new THREE.Spherical(), sphA = new THREE.Spherical(), sphB = new THREE.Spherical();
    function frame(now) {
      raf = 0;
      if (parked) return;
      const dt = Math.min(now - prev, 100); prev = now;
      let moving = false, relayout = dirty;   // relayout: something a label hangs on moved (not the coil spin)

      // tour script
      if (tourT0 !== null) {
        const ts = (now - tourT0) / 1000;
        let step = -1; TOUR.forEach(([, at], j) => { if (ts >= at) step = j; });
        if (step !== tourStep) { tourStep = step; const i = TOUR[step][0]; if (i !== active || i === 0) go3(i); }
        if (ts >= TOUR_S) { stopTour(); }
        moving = true;
      }
      const jumpS = tourT0 !== null && !still ? (now - tourT0) / 1000 - TOUR_JUMP : -1;   // reduced motion: no stretch, no spin-up

      // part clocks
      for (const c of clocks) {
        const p = clamp((now - c.t0) / c.dur, 0, 1);
        const nv = now < c.t0 ? c.from : c.from + (c.to - c.from) * p;
        if (nv !== c.v) { c.v = nv; moving = relayout = true; }
        if (p < 1) moving = relayout = true;
      }
      pose();

      // §6.5 cutaway column
      const jdOpen = clocks[1].v > 0.01 || clocks[LAST].v > 0.01, jdAct = active === 1;
      const spin = still ? 0 : jumpS > 0 ? Math.min(3, 0.1 + jumpS * 5) : jdAct ? 0 : 0.1;
      spinA = (spinA + TAU * spin * dt / 1000) % TAU;
      if (N.P_jd_coil) N.P_jd_coil.rotation.x = spinA;
      u.setCoil(jumpS > 0 ? 6 : jdAct ? 4 : 1.6, jumpS > 0.4 ? 0xFFF6E8 : 0xFFB454);
      M.M_core.emissiveIntensity = jdOpen && (active === 1 || active === LAST) ? 8 : 0;
      M.M_reactor.emissiveIntensity = active === 7 || active === LAST ? GLOW.reactor * clocks[active].v : 0;   // 12, not §6.5's 3: at 3 the seams do not show
      M.M_glass.opacity = 0.22 - 0.10 * Math.max(clocks[3].v, clocks[4].v);   // the water jacket thins while the habitat is open
      M.M_deck_light.emissiveIntensity = [3, 4, LAST].includes(active) ? 1 + 3 * clocks[active].v : 1;   // ponytail: one material for every deck, so "the open deck" is every deck
      M.M_cut.emissiveIntensity = active ? 0.25 * clocks[active].v : 0;
      // the fuel bay: the cut sweeps in from the beam over the first 70% of the open, the lamp and the tanks come up with it
      const fv = FUEL_V >= 0 ? clocks[FUEL_V].v : 0, fs = fv <= 0 ? 0 : clocks[FUEL_V].to ? ease(seg(fv, 0, .7)) : 1 - easeIn(1 - seg(fv, 0, .7));
      cut[4].constant = fs > 0 ? 0.66 - (0.66 - FUEL.zc) * fs : 9;
      lamp.intensity = FUEL.lamp * fs; M.M_fuel.emissiveIntensity = FUEL.glow * fs;
      if (!still && jdOpen) [0.2, -0.31, 0.47].forEach((r, j) => { gimbal[j] += TAU * r * dt / 1000; const g = N[`P_jd_gimbal_${j + 1}`]; if (g) g.rotation['xyz'[j]] = gimbal[j]; });
      // the jump at the end of the tour: the ship stretches from the stern and comes back
      const stretch = jumpS > 0 ? 1 + 0.6 * Math.sin(Math.PI * clamp(jumpS / 3.5, 0, 1)) : 1;
      ship.scale.x = stretch; ship.position.x = (stretch - 1) * 6;   // stern (x -6) stays put
      if (spin > 0) moving = true;
      if (jumpS > 0) moving = relayout = true;

      // camera: the view's path, then the user's turn on top
      const cp = still ? 1 : clamp((now - camT0) / CAM_MS, 0, 1), ce = easeInOut(cp);
      if (cp < 1) moving = relayout = true;
      sphA.setFromVector3(v.copy(camFrom.p).sub(camFrom.t)); sphB.setFromVector3(v.copy(camTo.p).sub(camTo.t));
      curT.lerpVectors(camFrom.t, camTo.t, ce);
      sph.set(sphA.radius + (sphB.radius - sphA.radius) * ce, sphA.phi + (sphB.phi - sphA.phi) * ce, sphA.theta + wrapPi(sphB.theta - sphA.theta) * ce);
      const P = PARTS[active];
      if (P.turntable && !still) {
        const ttp = clamp((now - camT0) / 3200, 0, 1);
        if (ttp < 1) moving = relayout = true;
        const target = new THREE.Spherical(sphB.radius, sphB.phi, tt.az + tt.sweep * easeInOut(ttp));
        const b = ease(cp); sph.set(sph.radius + (target.radius - sph.radius) * b, sph.phi + (target.phi - sph.phi) * b, sph.theta + (target.theta - sph.theta) * b);
      }
      if (P.push && !still) sph.radius *= 1 - P.push * ease((now - openT0 - OPEN_DELAY) / OPEN_MS);
      O.phi = sph.phi;
      if (orbit(now, dt)) moving = relayout = true;
      sph.theta += O.yaw; sph.phi = clamp(sph.phi - O.pitch, POLE, Math.PI - POLE);
      if (P.orbit === 'free') {   // never closer than the view's own framing; further only when the ship would leave the stage
        const V = views[active], back = Math.max(1, distFor(V, V.t, lookDir.setFromSphericalCoords(1, sph.phi, sph.theta)) / V.d0);
        sph.radius *= 1 + (back - 1) * ce;
      }
      camera.position.setFromSpherical(sph).add(curT);
      camera.fov = camFrom.fov + (camTo.fov - camFrom.fov) * ce;
      camera.lookAt(curT);
      camera.setViewOffset(W, H, -shiftX, 0, W, H);
      camera.updateProjectionMatrix();
      followCamera(key, camera, curT);
      for (const [src, b] of bright) { b.emissive.copy(src.emissive); b.emissiveIntensity = src.emissiveIntensity; b.opacity = src.opacity; }
      ship.updateMatrixWorld();

      renderer.render(scene, camera);
      if (!live) { live = true; stage.classList.add('is-live'); }   // the poster fades out under the first frame

      // Labels once the part has opened, then they follow the turn. Hovering another part previews its first label.
      const preview = hovered > 0 && hovered !== active;
      if (preview || (active && now - openT0 >= OPEN_DELAY + LABEL_AT)) {
        const want = preview ? -hovered : active, fresh = labelsFor !== want;
        if (fresh || relayout) { drawLabels(preview ? hovered : active, preview ? 1 : maxLabels(P), fresh); labelsFor = want; }
        labels.classList.add('is-on');
      } else if (labelsFor !== -1 && !active) { labels.classList.remove('is-on'); labelsFor = -1; }

      dirty = false;
      if (visible && (moving || dirty)) raf = requestAnimationFrame(frame);
    }
    wakeStage = () => { if (!raf && visible && !parked) { prev = performance.now(); raf = requestAnimationFrame(frame); } };

    // Context budget: give the context back a screen away, take it again within half a screen.
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); cancelAnimationFrame(raf); raf = 0;
      if (!parked) { live = false; stage.classList.remove('is-live'); }   // a real loss: the poster comes back until the context does
    });
    canvas.addEventListener('webglcontextrestored', () => { env(); fit(); wakeStage(); });
    onScroll = () => {
      const r = stage.getBoundingClientRect();
      visible = r.bottom > 0 && r.top < innerHeight;
      const far = r.bottom < -innerHeight || r.top > 2 * innerHeight;
      if (far !== parked) { parked = far; far ? renderer.forceContextLoss() : renderer.forceContextRestore(); }
      if (visible) wakeStage();
    };
    addEventListener('scroll', onScroll, { passive: true });
    ro = new ResizeObserver(() => { fit(); wakeStage(); }); ro.observe(stage);

    fit();
    camFor(0, camFrom); camFor(0, camTo); curT.copy(camTo.t);
    camera.position.copy(camTo.p);
    // A part picked while the model was loading opens now.
    const start = Q.has('part') ? clamp(+Q.get('part') || 0, 0, LAST) : active;
    active = 0;
    if (start) go3(start); else showUI(0);
    if (Q.has('qa')) window.__cut = { THREE, camera, ship, renderer, go: go3, get active() { return active; }, labels, O, views, nudge: (...a) => nudge(...a) };
    onScroll();   // wakes the loop only if the stage is on screen
  }
}
