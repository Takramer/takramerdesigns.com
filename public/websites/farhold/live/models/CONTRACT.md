# Tern GLB contract (direction-v2 §6, as built)

Files: `tern-stub.glb` (grey boxes) and `tern.glb` (final, v3: 2.77 MB, 49,988 triangles,
28 meshes, 44 draw calls). Same names and pivots.
Swapping one for the other needs no code change.

## Load

```js
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
const gltf = await new GLTFLoader().loadAsync('models/tern.glb');
const tern = gltf.scene.getObjectByName('Tern');
```

Plain GLB. No Draco, no meshopt, no KTX2: textures are WebP inside the GLB,
which three r187 decodes natively. No decoder to set up.

## Frame and scale

- +X bow, +Y up, +Z starboard. 1 unit = 1 u = 34.333 m.
- `Tern` scale is 1; the scale is applied into every node and mesh.
- The hull shell is two meshes: `hull_shell` (child of `P_hull`, x -4.49 to +6.000) and
  `hull_shell_stern` (child of `P_stern`, transom at x -6.000). `hull_shell_stern` also
  carries the main bell, which reaches x -6.47. The ring top reaches y 3.22.
- The stern radiators are on `P_stern`, so they slide with it.
- Every `P_*` has rotation 0 and scale 1 at rest, except `P_jd_ring`:
  rotation z = +18° (top aft). Pose offsets go into each node's local position/rotation.
- Meshes are children of their `P_*` node. Nothing else is animated in the file.

## Nodes (world position in u; parent)

| Node | Pivot | Parent |
|---|---|---|
| `P_hull` | 0, 0, 0 | Tern |
| `P_plate_bridge` | 4.49, 0.25, 0 | P_hull |
| `P_plate_qtr_P` / `_S` | 2.39, 0.33, -0.38 / +0.38 (hinge axis X) | P_hull |
| `P_shield` | 2.39, 0.04, 0 | P_hull |
| `P_deck_1..4` | 2.39, 0.23 / 0.10 / -0.03 / -0.16, 0 | P_hull |
| `P_dock` | 0.87, 0.45, 0 | P_hull |
| `P_cargo_door_P` / `_S` | -0.41, -0.40, -0.23 / +0.23 (hinge axis X) | P_hull |
| `P_cargo_rack` | -0.41, -0.20, 0 | P_hull |
| `P_skiff` | 0.41, -0.35, 0 | P_hull |
| `P_stern` | -5.24, 0, 0 | P_hull |
| `P_reactor` | -5.01, 0, 0 | P_hull |
| `P_fuel` | -2.60, 0, 0 | P_hull |
| `P_jd` | -2.04, 0, 0 | Tern |
| `P_jd_jaw_P` / `_S` | -2.04, 0.45, 0 (hinge axis X) | P_jd |
| `P_jd_ring` | -2.40, 1.15, 0, rot z 18° | P_jd |
| `P_jd_coil` | local 0; spins about local X | P_jd_ring |
| `P_jd_shell_P` / `_S` | -2.04, 0.64, 0 | P_jd |
| `P_jd_core` | -2.04, 0.64, 0 | P_jd |
| `P_jd_gimbal_1` / `_2` / `_3` | local 0; spin about local X / Y / Z | P_jd_core |

Port is -Z, starboard +Z: `_P` nodes sit at negative z.

## Anchors (empties; +X of the empty is the direction)

| Node | At (u) | Parent | +X points |
|---|---|---|---|
| `A_bow` | 6.00, 0, 0 | P_hull | +X |
| `A_stern` | -6.00, 0, 0 | P_hull | -X |
| `A_plume_main` | -6.47, 0, 0 | P_stern | -X |
| `A_plume_aux_1..4` | -6.23, (+.17,+.26) (+.17,-.26) (-.17,+.26) (-.17,-.26) | P_stern | -X |
| `A_rcs_1..2` | 5.6, 0.15, +0.3 / -0.3 | P_hull | out (±Z) |
| `A_rcs_3..4` | -5.6, 0.15, +0.3 / -0.3 | P_stern | out (±Z) |
| `A_strobe_1` | -3.05, 3.14, 0 (ring apex) | P_jd_ring | +Y |
| `A_strobe_2` | 5.9, 0.03, 0 (bow) | P_hull | +X |
| `A_strobe_3` | -5.9, 0.27, 0 (stern top) | P_stern | +Y |
| `A_num` | 3.90, 0.03, 0.42 (painted FH-001, starboard) | P_hull | +Z |

Label anchors (leader-line ends, §7.2), each parented to the part it names so it
moves with the pose: `A_lbl_ring` (P_jd_ring), `A_lbl_collar` (P_jd), `A_lbl_core`
(P_jd_core), `A_lbl_bridge` (P_deck_1), `A_lbl_window` (P_hull), `A_lbl_cabins`
(P_deck_2), `A_lbl_jacket` (P_shield), `A_lbl_mess`, `A_lbl_medbay` (P_deck_3),
`A_lbl_hydro` (P_deck_4), `A_lbl_pods` (P_cargo_rack), `A_lbl_skiff` (P_skiff),
`A_lbl_reactor` (P_reactor), `A_lbl_shield` (P_hull), `A_lbl_engine` (P_stern),
`A_lbl_fuel` (P_fuel; top of the centre LH2 tank, ship X 140 m = u -1.92, 0.13, 0).

## Propellant bay (`P_fuel`, v3)

One mesh `fuel` on `M_fuel`, inside the hull from ship X 56 to 172 m (u -4.37 to -0.99), frames FR 14-43
(4 m frames, FR 0 at the transom). Bulkheads at X 56.6 and 176; a third at X 108 splits the bay.
- Aft of X 108: 2 LOX spheres, 22.4 m across, centres X 71 and 95, in a strut cage, painted "LOX".
- Forward, under the jump drive: 3 LH2 cylinders, 12 m across and 58 m long (X 113-171), side by side at
  z -13 / 0 / +13 m, three strap frames, saddles on a grating deck, painted "LH2".
- Feed lines run aft to the reactor shield: LH2 trunks low (y -8 m), LOX lines at the centreline height.
Nothing lifts off the bay, and the jump-drive collar (`P_jd_jaw_P/_S`) wraps the hull over the LH2 tanks.
To show it: pose the jump drive off (jaws open, `P_jd` up, as the Jump drive view does) and cut the hull with a
clipping plane on `M_hull` + `M_interior` (e.g. keep z < 0 in ship space, or a plane through the centreline),
or hide `hull_shell`. `P_fuel` itself never moves at rest.

One strobe lens mesh sits at the bow (`A_strobe_2`) with `M_strobe` (emissive white,
strength 1 in the file). `A_strobe_1` and `_3` are anchors only: draw those flashes
as sprites. `A_lbl_window` sits on `P_hull` at the bridge slit; the slit itself is on
`P_plate_bridge`, so the label does not follow the plate when it lifts.

## Materials (exactly one of each)

`M_hull`, `M_struct`, `M_interior`, `M_glass` (alphaMode BLEND, opacity 0.22),
`M_cut`, `M_coil`, `M_engine`, `M_window`, `M_deck_light`, `M_core`, `M_reactor`, `M_strobe`, `M_fuel`.

`M_fuel` (v3) reads the exterior atlas (frost white #CCD7DE tanks, graphite straps); emissive 0, so a view
can light it on its own without touching `M_interior`.
`M_window` (v3) is a gold mirror coating: base #F0BE62, metalness 1, roughness 0.16, dim warm emissive.
`tern.js` gives it its own small sky envMap (pale top, warm horizon, dark below), so it reads gold in every
scene whatever `scene.environment` is. The glasshouse is 2 x 8 panes in a raised graphite frame on
`P_plate_bridge` (X 348.6-365.6 m, 55 degrees each side of the dorsal line); the bridge plate now reaches
62 degrees a side.

Hull depth (v3): plate seams are 1 m bevelled grooves in `ext_normal` (two lit faces per seam) with AO in
the occlusion channel; about 7% of the big plates carry a recessed hatch with bolts. Three raised
section belts (1.6 m wide, 0.35 m proud) at X 60, 108 and 168 are geometry.

Emitters carry `emissive` = their colour at strength 1.0. The page drives
`emissiveIntensity` on `M_coil`, `M_engine`, `M_window`, `M_deck_light`, `M_core`,
`M_reactor`, `M_cut`, `M_strobe`, and `opacity` on `M_glass` (values in §6.5).
`M_cut` is in the file at 1.0: set it to 0 at rest.

## Check

`node Farhold/js/tern/contract.check.mjs models/tern-stub.glb models/tern.glb`
(dev server on :8787). Asserts every node, pivot, rotation, scale, material, the hull
bow at x +6.000 and stern at x -6.000 (union of `hull_shell*`), triangles ≤ 60,000;
for the final also file ≤ 3,000,000 bytes and draw calls ≤ 44 (v3 uses all 44: a new material on any
existing mesh needs a draw call taken back first).

Rebuild: `build_tern.py` (geometry) → `python3 paint_textures.py` → `Blender --background
blender/tern_geo.blend --python blender/scripts/finish.py` (writes tern.blend and exports tern.glb) →
`render_stills.py -- beauty side cutaway exploded` → cwebp → posters from `/tmp/farhold-qa/poster.mjs`.

Cut faces: only the hull openings, the quarter plates and the pod shells use `M_cut`.
Other cut edges (the collar jaws, the deck slabs) use a red-lead swatch on `M_struct`/`M_interior`,
so they stay red but do not glow.
