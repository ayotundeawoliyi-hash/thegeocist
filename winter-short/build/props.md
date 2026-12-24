# Props (owner: props)

Hero props for the winter short. Everything is built in code from real proportions with PBR materials, except where a
Poly Haven CC0 model exists (the A-frame chalkboard frame and slate, and the wall clock). Every animation call is a
pure function of its arguments, so any frame renders on its own (no frame-to-frame state).

Import from `sets/wprops.ts`:

```ts
import { creditCard, scrapeRig, peepholePath, frostGlass, frostOnMesh, lensFrost, tireGauge, evidenceBag, bankSign,
  snowPillow, icicle, inflatedGlove, sandwichBoard, wallThermostat, wallClock, dialThermometer, tirePlacard } from "./wprops";
```

## Files
| File | What it holds |
|---|---|
| `sets/wprops.ts` | The re-exports (the public API). |
| `sets/wprops_card.ts` | `creditCard`, `scrapeRig`, `peepholePath`, `CARD`. |
| `sets/wprops_frost.ts` | `frostGlass`, `frostOnMesh`, `lensFrost`, `frostMaterial`, `ScrapeMask`. |
| `sets/wprops_gauge.ts` | `tireGauge`, `evidenceBag`. |
| `sets/wprops_sign.ts` | `bankSign`, `snowPillow`, `icicle`. |
| `sets/wprops_glove.ts` | `inflatedGlove`. |
| `sets/wprops_board.ts` | `sandwichBoard`. |
| `sets/wprops_wall.ts` | `wallThermostat`, `wallClock`, `dialThermometer`, `tirePlacard`. |
| `sets/wprops_font.ts` | The single-stroke chalk lettering font (used by the board). |
| `sets/wprops_util.ts` | Canvas, normal-map and material helpers. |
| `sets/dev_props.ts`, `dev/props.tsx` | The harness: one second per shot (see the header of `dev_props.ts` for the shot list). |

## 1. Earl's credit card + frost scrape (#1, #7)
- `creditCard()` returns a `THREE.Group`, metres.
  - Card-local axes: x along the 85.6 mm side, y along the 54 mm side, z out of the front.
  - It is an ISO ID-1 card: 85.60 × 53.98 × 0.76 mm, with 3.18 mm corners and a 0.12 mm bevel (extruded and bevelled geometry, not a box).
  - Front: an EMV chip module (11.8 × 9.8 mm, gold, with the etched 8-pad contact pattern, a normal map and its own roughness), placed at its ISO position and sitting slightly proud of the face.
  - Embossing: `4000 1234 5678 9010`, `12/29` and `EARL P. MOSS` are real displaced relief, 0.35 mm high, with silver tipping foil (metalness). The front normal map carries the same shapes.
  - Brand: the fictional NORTHWIND FROST BANK, with a snowflake and compass mark and a fictional "NORTHPAY" rings mark.
  - Clearcoat: its roughness map carries fine pocket scratches, so the card catches the sky.
  - Edge: a white PVC core shows between the printed films.
  - Back: a magnetic stripe at the ISO position, a signature panel signed "Earl P. Moss", CVV 123, a hologram, "Not a real card" small print and the debossed reverse of the embossing.
- Anchors for the hand rig:
  - `card.userData.grip` is the thumb pad on the front face.
  - `grip.userData.finger` is the finger pad on the back face.
  - `card.userData.edge` is the centre of the scraping (bottom long) edge.
  - Parent the card to the hand so that the grip anchor sits on the thumb.
- `frostGlass({ w, h, maskRect?, maskRes?, segs?, tile?, grow? })` builds a flat pane in its own frame (x right, y up, frost on the +z face).
  - `maskRect` is the area the scrape mask covers. Keep it tight for a macro: 0.6 × 0.45 m at 1024 px gives about 0.6 mm per pixel.
  - `segs` is the frost-layer subdivision. The frost has real relief (0.35 mm thick, with a ridge up to 1.2 mm where the card piles it), so use about 400 for a macro and 64 for a wide.
  - `setGrow(k)`: 0 is clear glass and 1 is fully frosted. Crystals arrive first along the fern veins (from the edges by default), then fill in.
  - `setRegrow(k)`: frost creeps back into anything scraped, starting at the hole's rim. It follows a distance transform of the cleared area (up to about 5.6 cm in from each edge at k = 1), with a dendritic front.
- `peepholePath({ x, y, ang, L, n, step, t0, dur, tilt })` gives n wrist-arc strokes that open a peephole. The card lifts between strokes.
- `scrapeRig(frostGlass, card, path, { t0, t1, shavings })` returns `{ update(t) }`. On every update it:
  - poses the card so its long edge lies on the frost face, tilted back from the push direction (tilt 0.62 rad by default);
  - repaints the scrape mask from the whole path so far, so the frost clears exactly along the swept edge, with hairline streaks left by nicks in the edge;
  - throws curled ice shavings off the leading edge. They fly ballistically under real gravity in the pane's world orientation.
  - The card is moved in its parent's space, so the card can be parented to Earl's hand group and the rig still places it.
  - If the hand rig must drive the card instead, read the pose from `path(t)` and call `fg.paintScrape(...)` yourself.
- `frostOnMesh(glassMesh, { grow })` puts the same frost on an existing windshield mesh as a child layer, with planar UVs. Drive it with `.setGrow(k)` (#11, #25 frost spreading click by click).
- `lensFrost()` returns `{ mesh, update(cam, grow) }`. It is frost on the lens, growing in from the frame corners (#31 loop). Add `mesh` to the set root and call `update` every frame.

## 2. Ron's tire gauge (#8, #13, #18–22, #25, #26, #29)
- `tireGauge()` returns a group about 64 × 100 × 27 mm, 212 mm long overall.
  - Gauge-local: y runs up the body (LCD at the top) and z points out of the display.
  - Body: a graphite faceplate shell in an orange rubber bumper.
  - Display: a recessed backlit LCD with 21 mm 7-segment digits, a small decimal, PSI, a LOW tire icon that lights at 26 or below, and a 20-segment bar graph from 20 to 40 PSI.
  - Under the LCD sits a printed scale strip with a red WARN band from 20 to 26 and a red line at 26.
  - Also: ON/OFF and UNIT buttons, a lanyard loop, a chrome stem bent 30°, a brass hex and a chrome chuck with a rubber seal.
- `g.userData.setValue(psi, on = true)` redraws the LCD only when the value changes. `on = false` shows a dead screen.
- Anchors: `g.userData.grip` is where the palm wraps the body. `g.userData.tip` is the chuck mouth: put it on the valve.
- `evidenceBag(content?)` is a clear zip bag with a red EVIDENCE band, a custody panel ("ITEM: TIRE GAUGE", "Ron's?!") and the content lying inside (#13 passenger seat).

## 3. Bank time/temperature sign (#1, #4, #10, #11, #18, #25, #28)
- `bankSign({ mount: "pole" | "wall", poleH = 4.0, scale = 1.35 })`.
  - The origin is at the foot of the pole. For `"wall"` it is the wall bracket's root, with the arm along +z.
  - The cabinet is 2.3 × 2.2 × 0.49 m at scale 1.35. It is double-sided, and both faces always show the same state.
  - Characters are 0.46 m tall: white on charcoal flaps, with the split line.
- Every cell is a real split-flap. The upper flap falls on its axle with gravity-like acceleration, lands over the old lower half and bounces once. The new upper half is revealed behind it.
- Other parts:
  - a lit header box reading NORTHWIND FROST BANK;
  - a hood and a lamp strip, which light the flaps at night (`setGlow(1)`);
  - a service door with hinges and a lock on one end, louvres on the other;
  - a saddle bracket, a conduit and a pull box on the pole;
  - a snow pillow on top, and 28 icicles.
- API:
  - `s.show({ time: "12:00", temp: -4 })`
  - `s.flip(from, to, sec)`: cells that change flip left to right, 0.13 s apart. Each flip lasts 0.2 s.
  - `s.clacks(from, to)` returns the landing times for the sound designer.
  - `s.timeline([[t, { time?, temp? }], ...])` then `s.update(t)`: a stateless absolute-time timeline. The first key is the initial state.
    - Example for #25: `[[46.26, {temp: 56}], [46.6, {temp: 46}], ...]`.
    - Each step from 56 to -4 is one click per 10 °F. On cells, 56 → 46 is one flap and 6 → -4 is two.
  - `s.shed(sec)` makes the icicles fall under gravity after the BONG and vanish at the ground (#4).
  - `s.setGlow(k)`: 0 is day and 1 is night.

## 4. Inflated rubber glove (#24)
- `inflatedGlove({ chalk? })` lies on the ground plane y = 0, little finger down, fingers toward +x, thumb up.
  - It is one implicit surface, meshed by marching cubes: the palm, four two-segment fingers that meet each other with a crease, a thumb, a tapering cuff, a rolled bead and a tied knot.
  - The material is translucent yellow latex: clearcoat, sheen and a faint subsurface glow.
- `gl.shrink(k)`, k from 0 to 1:
  - The volume shrinks by exactly 14 % × k. The radius scale per k was found by bisection on the mesh's own signed volume.
  - Measured: k = 1 gives V/V0 = 0.860 and k = 0.5 gives 0.930. The physics says 253 K / 293 K = 0.863.
  - As the rubber loses stretch, the fingers droop (8° + 12°), the thumb wilts from upright to a ~42° "so-so" tilt, and creases appear at the finger roots.
  - It never collapses.
- `gl.volumeRatio(k)` re-measures the volume. `gl.calibrate()` re-derives the scale table, which is needed only if `prims()` is edited.
- `gl.outline` is a chalk line around the original (k = 0) footprint, 1.5 cm clear. `gl.outlineSide` is the original side silhouette on a vertical plane, hidden by default, for a shutter or wall.
- **Note:** white chalk does not read on snow. Set the glove on the cleared concrete apron, as in the harness, or pass `chalk: "#ff7a1a"` for marking chalk.

## 5. Sandwich board (#9, #23, #26, #28)
- `sandwichBoard()` uses the Poly Haven `standing_chalkboard_01` frame and slate with two chalk faces, each a 1024 × 1512 canvas fitted exactly to the slate planes.
- The chalk is a single-stroke hand-lettering font, drawn stroke by stroke with a seeded hand wobble, chalk grain knocked out of every stroke, and faint ghosts of old chalk on the slate.
- Front:
  - a RON'S GARAGE header;
  - "AIR: / FREE";
  - "$20" in yellow chalk, then "PER TIRE" and an underline;
  - "CASH ONLY".
- Back:
  - GAY-LUSSAC'S (boxed) and LAW;
  - a tire wearing a top hat (with a happy face and motion lines);
  - COLD AIR = / SOFTER PUSH in blue;
  - -10°F → -1 PSI in pink.
- API:
  - `b.setFront({ wipe, write, fade })`:
    - `wipe`: a sleeve sweeps left to right and leaves a faint smeared haze.
    - `write`: the pen length from 0 to 1.
    - `fade`: spring sun-fade (#28).
  - `b.chalkTip()`: the world position of the chalk tip while writing, for Ron's hand. `b.sleeve()`: the sleeve centre while wiping.
  - `b.pose({ spin, lift, rock })`: rock tips the board on one foot, without sliding.
  - `b.flip(k)`: lift, turn 180° and settle with a small rock (#23). For #9's wobble, use `pose({ rock })`, plus `spin` near π for the 3-frame flash of the back.

## 6. Wall and demo props
- `wallThermostat()` is a digital thermostat reading 68 °F: digits 21 mm tall, HEAT, INSIDE, up and down buttons and a wall plate. Use `.userData.set(f)`.
- `wallClock()` is the Poly Haven `wall_clock` with its three real hands rotating about the axle. Each hand's rest angle is measured from its geometry.
  - `.userData.setTime(h, m, s)` places the hands. 12 o'clock is +y, and positive time turns clockwise.
  - For #26's one-hour time-lapse, sweep `m` from 0 to 60 (and `h` with it).
- `dialThermometer({ stake })` is a 30 cm outdoor dial thermometer on a stake (head at 0.95 m).
  - The scale runs from -40 to 120 °F over 270°, numbered every 20 in 84 px type on a 1024 face, with blue, green and red bands.
  - It has a red needle with a tail, a chrome cap and a glass dome.
  - `.userData.setTemp(f)` sets it. For #26, sweep from -4 to -14 as the gauge goes from 26 to 25.
- `tirePlacard({ plate })` is the TIRE AND LOADING INFORMATION placard: FRONT and REAR 235/45R18, 35 PSI (240 kPa) in 150 px type. It is slightly bowed, with one corner lifting, wear and a fingerprint.
  - By default it sits on a painted B-pillar jamb plate with a weatherstrip and striker. Pass `plate: false` to stick it on a real car.

## Verified stills
See the report. They are under `/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/winter/build/props/`.

## Known issues
- The world environment map (`sky.jpg`) has green ground in its lower half, so chrome parts facing down pick up a green tint. This will go away when the lead's sky-only dome lands.
- The glove is re-meshed by marching cubes whenever `shrink(k)` changes. That costs about 0.2 s per new k at res 88, and nothing when k is unchanged.
