# Winter Mechanic: pre-production test plan

**Gate:** the 31-shot production does not start until every **essential** test below passes in rendered frames.

- A test passes only from pictures:
  - a contact sheet of frames,
  - from at least **3 camera angles** (front or 3/4, side, high or low),
  - plus a numeric check where one is listed.
- A test never passes because code compiled, a render finished, or a log line printed.
- Code alone proves nothing.

## How to test (cheap, low resolution)
- **Test harness:** write `sets/dev_t_<system>.ts` + `dev/t_<system>.tsx` (copy `dev_shadow.ts`). One shot per camera angle, 2–4 s each.
- **Motion strips:** render every 3rd frame across the move at **scale 0.33** (360×640), then tile them into a contact sheet with PIL (e.g. 6×3).
  - Use scale 0.5 only for close detail (fingers, chip, frost edge).
- **Renders:** go through the render lock in BRIEF.md, and clean up `/tmp/remotion-webpack-bundle-*` after every run.
- **Output:**
  - Sheets go in `$SP/winter/tests/<system>/`.
  - A short report goes in `winter-short/build/tests/<system>.md`: each test, PASS or FAIL, the sheet file, and what you saw.
- **Fixing:** fix problems where they come from (the rig, the model, the material), never by moving the camera so the problem is out of view.
- **Preserving:** whatever already works must keep working. Re-render the earlier passing sheet after a fix to prove it.

## Essential systems

### A. Character rig (`wactor.ts`, `cast.py`). Test with Ron, Earl and Dale; Dale has the campaign hat.
- **Run the rig tests inside the real sets** (Main Street, the garage forecourt, the lot), not on the empty test ground: the user rejected the plain background. That also tests the lighting and contact in real places.
- **A1. 360° turn.**
  - The heading sweeps 0→360° in 3 s. The 8 views step in order with the in-between squash.
  - Hat, face and body agree in every frame: the cap bill and hat brim turn correctly, and the face is gone in the back views.
  - Check it from 3 camera angles.
- **A2. Walk and turn.**
  - The character walks 4 m with a 90° turn.
  - Numeric check: a planted foot's world position moves **< 2 cm** during its stance. Log it with console.warn.
  - Stride length matches the distance; no moonwalk.
- **A3. Head vs torso.** The head looks over the shoulder (body front, head profile) and back. The hat stays on the head.
- **A4. Bend, crouch, sit.** Sitting must match BRIEF Round 5: hips on the seat, thighs forward, knees at 90°, feet planted forward, torso leaning slightly.
  - Real posed drawings. Feet stay flat on the ground.
  - Seated: the thighs rest on the seat, which is a real 3D bench or car seat.
  - The contact shadow follows the feet and the seat.
- **A5. Reach, grab, hold.**
  - The hand travels to the prop's real 3D position, the fingers close in front of the prop, and the prop is parented to the hand and moves with it.
  - Test with the card, gauge, cup and flashlight.
  - Close-ups at scale 0.5.
- **A6. Joints.**
  - Elbows and knees bend the natural way through the motion (no backwards bends, no stretch beyond the limb length).
  - Shoulders rise and fall with the arm.
- **A7. Follow-through.** The hat, coat hem, scarf and badge follow every view and pose; loose parts lag 1–3 frames.
- **A8. Face.** Lip flap on a line, a blink every 0.5–2 s, and a reaction change on a cue.
- **A9. Character shadows.**
  - The sun shadow turns and bends with the body (the twin uses the sun's view).
  - The contact shadow is under the shoes, in both sun and shade.
  - No black discs.

### B. Vehicles (`realcars.ts`, `wcruiser.ts`, `wlot.ts`)
- **B1. Police car.**
  - the approved COUNTY SHERIFF livery with the star badge (Round 6), a red and blue light bar (also lit at night), and a push bar.
  - The car model's own logos may stay (user approved).
  - Headliner and interior colours look real.
- **B2. Driving.**
  - The cruiser drives 15 m, turns into a parking space and stops.
  - The wheels roll at the speed of travel (numeric check: wheel rotation × radius ≈ distance), and the front wheels steer into the turn.
  - Suspension is subtle, not exaggerated.
  - No sliding: the body points along its path.
- **B3. Get in and get out.**
  - Dale opens the door (on its hinge), ducks, steps in, sits, and the door closes; then the reverse.
  - The door and roof hide his body correctly, and his hat stays on.
- **B4. Earl's car.**
  - The windshield is see-through, with frost, headlights, plates, wipers, mirrors and an interior dashboard.
  - Exhaust vapour shows at idle.
- **B5. Tyres.**
  - The tyres meet the ground (no gap, no sinking).
  - Tracks in snow where the cars have driven.

### C. Object interactions (`wprops*.ts`)
- **C1. Card scrape.**
  - The card touches the glass along its edge; Earl's fingers grip it.
  - Frost is removed exactly along the card's path.
  - Shot as a macro and as a medium shot.
- **C2. Gauge on the valve.**
  - The gauge seats on the tyre valve, and the needle and readout match the line.
  - The numbers can be read at phone size.
- **C3. Glove demo.**
  - It shrinks 14 % over the labelled TIME-LAPSE.
  - Its proportions hold and nothing pops.
- **C4. Evidence bag, cup, money, flashlight, bank sign.**
  - Held realistically.
  - The sign flips from 56 to −4 cleanly.

### D. Lighting and shadows
- **D1. One sun direction.** In every set, the shadow direction agrees with the sun direction `sunFor` gives.
  - Show one sheet per set: main street, garage outside and inside, homes, lot, lake.
- **D2. Shade and interiors.**
  - Characters in shade and indoors still have a contact shadow and soft shading.
  - Interiors are lit by their own lights.
- **D3. Windows.** See-through, with interiors visible behind the reflections; no dark opaque panes.
- **D4. Night or overnight.**
  - The lit windows, porch lights, light bar and headlights look right.
  - The OVERNIGHT time-lapse reads clearly.

### E. Physics
- **E1. Contact.**
  - Feet, tyres, the card and the gauge actually touch their surfaces.
  - Nothing floats; nothing goes through another object.
- **E2. Weight.**
  - A dropped object falls under gravity (y = ½gt²) and settles.
  - The car settles slightly when Dale sits in it.
- **E3. Snow.**
  - Footprints appear where feet land.
  - Snow builds up against walls, kerbs and objects.

### F. Camera
- **F1. Moves.** Quick bursts that ease out over 8–10 frames, and a slow push-in during holds. No fully static hold.
- **F2. Transitions.** The 6-frame dissolve and the white flash after the hook.
- **F3. DOF.** Background softness in close-ups and mediums; wide shots stay sharp.
- **F4. Framing at phone size.** Key numbers and text are readable in a 360×640 frame.

### G. Atmosphere (`wfx.ts`)
- **G1.** Breath puffs on speech beats.
- **G2.** Exhaust vapour.
- **G3.** Falling and drifting snow with wind.
- **G4.** Frost spreading in the OVERNIGHT time-lapse.

## Pass rule
- Each system's tester reports PASS or FAIL per test.
- An independent judge then looks at the same sheets without the tester's notes and must agree.
- A test passes only when both say PASS.
- A FAIL goes into a fix round, then a re-test.
- Production starts only when A, B, C, D, E and F are all PASS. G may carry minor notes.

## Who tests what (one specialist agent per system)
| Agent | Tests | May edit |
|---|---|---|
| rig | A1–A9 | `wactor.ts`, `cast.py`, `realcars.ts` (only `standCard`, `charMat`, `shadowTwin`, `contactShadow`) |
| vehicles | B1–B5 | `realcars.ts` (car parts), `wcruiser.ts`, `wlot.ts`, `cat.py` |
| props | C1–C4 | `wprops*.ts` |
| light | D1–D4 | `winter.ts` (`look`, `sunFor`), window and glass materials in the set files |
| physics | E1–E3 | snow accumulation and footprint code in the set files; contact offsets |
| camera+fx | F1–F4, G1–G4 | `core.ts` camera helpers, `Short.tsx` post chain, `wfx.ts` |
| judge | all | none (looks only) |

- **Each agent writes its own test harness,** `dev_t_<agent>.ts`.
- **Someone else's file:** if a fix belongs in a file another agent may edit, report the defect to that agent through the report and leave the file alone.

## Credit-saving plan (replaces the 7-agent table above)
- **Two tester agents on the lighter model:**
  - (1) characters and props: A and C;
  - (2) cars, lighting, physics and camera: B, D, E, F and G.
- Each tester also judges its own sheets. I do the final check from the same sheets.
- **One fix-and-retest round only.** Anything still failing comes to the user with the frames.
- **Fewer, smaller frames:** 6-frame sheets at scale 0.33, and close-ups only where detail matters.
