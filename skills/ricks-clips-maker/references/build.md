# The build: Remotion + three.js

The project lives in `iceland-short/` in the user's repo: Remotion 4, three 0.169, @remotion/three, postprocessing and n8ao. Each video is a folder `src/videos/<name>/`, registered in `src/Root.tsx`. Static files go in `public/<name>/`, which is gitignored; rebuild them with make_cast.py.

## Contents
1. Files of a video
2. Timeline (story.ts)
3. Cameras and framing
4. Sets, light and sky (world.ts)
5. Post
6. Fast stills (dev harness)
7. QA
8. Render, dissolves, assembly
9. Speed notes

## 1. Files of a video
| File | Holds |
|---|---|
| `timing.ts` | `LINES` (role, text, s, e), `EV` (key-word onsets in seconds) and `END`. Generated from the voice (sound.md). |
| `captions.ts` | `CAPS` (one or two words with s/e). Generated. |
| `sprites.json` / `sprites.ts` | The cast manifest from make_cast.py. |
| `cards.ts` | The figure cards (copy `scripts/cards.ts`; change the `./sprites` import if needed). |
| `acting.ts` | Face tracks, in-betweens, blinks, lip flap, squash and hops (copy `scripts/acting.ts`). |
| `crowd.ts` | Walkers and suitcases (copy `scripts/crowd.ts`). |
| `paint.ts` | Painted canvas textures (ballast, wood, tiles, brick, quilting, signs) and `skyTex(kind)`. |
| `sets.ts` | One builder per set, returning a root group plus live handles (signs, lamps, moving parts). |
| `story.ts` | Shots, joins, marks, cameras, who stands where and which face is on, effects. |
| `world.ts` | A `World` class: builds the sets, light rigs and sky. `pose(f)` places everything for frame f, and `qa(cam)` checks the framing. |
| `<Name>.tsx` | Compositions: `<Name>Short` (main), `<Name>Handles` (dissolve handles), `<Name>Tail` (optional held end). |
| `dev/frame.ts`, `dev/post.ts` | The dev harness: the same world outside Remotion, for fast stills. |

To start a new video, copy the newest folder (`pointing/` or `shed/`). Keep `cards.ts`, `acting.ts`, `crowd.ts`, `paint.ts`, `dev/` and the composition file. Rewrite `sets.ts`, `story.ts` and the timings.

## 2. Timeline (story.ts)
**Shots.** `S(id, a, b, set, light, focus, R)` gives a shot from second a to second b, on one set, under one light. `R` is the shadow-camera half-size.
- Start shots on line starts: `A(n) = LINES[n-1].s + 0.1`.
- Aim for 10–22 shots.

**Joins.** `JOINS` lists every join with its length `d`: 6 frames for dissolves, 0 for hard cuts. Hard cuts are only for quoted lines and comic snaps.

**Marks.** `M` holds set-local floor marks (x, z) for each person. `head(mark, pose)` is the 3D head point:
- head centre about 1.49 m standing, 1.15 m seated (`headLocal` in cards.ts gives the exact point)
- the same for everyone, because everyone is the same size

**Puts per frame.** Each frame lists who, pose, face, position and the extras (`flip`, `hop`, `sq`, `roll`). Faces come from face tracks keyed to `EV` (`faceAt` in acting.ts, characters.md §5):
- every person's face changes during the shot, with in-between frames
- quoted lines get talk frames (`QUOTES`)
- blinks come from the seeded `blinking` schedule
- `sq` and `hop` carry `facePop`, `squashAt` and `hopAt`

**Walkers.** Background people come from `walkerAt(w, f, cam)` in crowd.ts, appended to the puts every frame. Each one exists for the whole shot on one straight path at one speed and enters from off-screen or far away (characters.md §6).

**Effects.** Small sprites (sparkles, sweat drops, speed lines, `!`, stars) are placed in 3D at a time from `EV`, in about three shots out of four.

## 3. Cameras and framing
**Framing by rule.** `fr(at, size, az, el, fov, y, x)` places the camera from a subject point:
- `size`: the head's share of the frame height. A negative value is a fixed distance in metres.
- `az`, `el`: the angle.
- `x`, `y`: the subject's screen spot.

The Rick's Clips head sits at 21–35% of frame **width**. With a 0.58 m head in a 9:16 frame, width 0.25 ≈ height 0.14, so use `size` 0.12–0.20 for the main framings.

**Moves**
- `PF(fr, t0, rate)` is a slow push-in from t0, and is the default move.
- `TF(frA, frB, t0, t1, ease, rate)` travels from one framing to another and then keeps pushing.
- `run(keys)` chains keys. Each key either `glide`s for `dur` frames from the previous camera, or `cut`s.
- Keep the camera moving all the time. Moves last about a second, start eased and settle over 8–10 frames.
- For drama, use a Dutch roll of 4–5°; on impacts, a short shake.

**Composition**
- Put a set piece in the foreground: a car body, a desk, a seat back, a windshield frame. It should fill the bottom of the frame, as in the Route 66 frame.
- Keep the camera low, from about chest height down to knee height.
- Keep heads out of the caption band (y 0.665–0.745 of the frame).

## 4. Sets, light and sky (world.ts)
**Sets**
- Each set sits at its own `ORIGIN` far from the others, so they never show in each other's shots.
- Sets are built at the figure's scale:
  - doors 2.0–2.1 m
  - seat height 0.45 m
  - desk 0.75 m
  - vehicle bodies life-size
- Cutaway sets (a removed wall or roof) let the camera stand outside a small interior and still see the people big. Never put the camera inside a wall.
- Use painted materials (`paint.ts` canvases): MeshStandardMaterial with a little roughness variation, glossy props, emissive lamps, signs and screens.
- Put joke lettering on signs, labels and screens, and keep it readable at 540 px.
- Add dense clutter on every surface: cups, papers, tools, cables, plants, posters.

**Light rigs** (`Light` = day, golden, morning, night, blue, lab):
- One `DirectionalLight` key with `castShadow` and a 2048 map, `shadow.radius` about 3, `bias` −0.0003 and `normalBias` 0.025. Size the shadow camera per shot with `R`.
- A `HemisphereLight` fill: warm sky, blue ground.
- Optional lamp point lights indoors.
- Warm key, blue fill. Lit and shadow sides 1–2 stops apart.
- The key comes from the camera's side, up and off to one side, so figure shadows land on the floor and on the wall behind.

**Sky.** `skyTex(kind)` paints a dome texture: a blue gradient, white flat-bottomed cumulus, warm at the horizon, and stars at night. Distance fog matches the sky's horizon colour.

## 5. Post (dev/post.ts and the composition)
The chain is:
1. N8AO: radius 1.2, intensity 2, plum-tinted (`#1c1420`)
2. Bloom on emissives: threshold 1.0, mips sized for 960 px
3. NEUTRAL tone mapping
4. FXAA
5. `GradeEffect` (vignette 0.16, no grain, no colour fringing)

No depth of field: the look has deep focus.

## 6. Fast stills (dev harness)
Remotion stills take several seconds each. The dev harness renders the same world in a plain page, in under a second per frame.

1. Bundle it:
   ```bash
   npx esbuild src/videos/<name>/dev/frame.ts --bundle --outfile=<scratch>/www/frame.js --log-level=warning
   ```
2. Copy `scripts/dev_frame.html` into `<scratch>/www/` as `frame.html`, together with the Montserrat woff2 fonts.
3. Serve it: `python3 -m http.server 8769 -d <scratch>/www`.
4. Take the stills: `PORT=8769 node scripts/dev_frames.js <outdir> f1,f2,... 540 960`. This uses the pre-installed Playwright.

`window.renderFrame(f)` poses and renders the frame; `renderShot(id, f)` renders a dissolve handle.

Make a contact sheet: one still per shot at its middle and at its key word.

## 7. QA
`World.qa(cam)` runs after posing a frame (see `shed/world.ts`). It returns these flags:
- `CAM_IN_MESH`: the camera is inside geometry.
- `CROP <who> %`: a head is cut by the frame edge.
- `CAPTION <who>`: a face is in the caption band.
- `HIDDEN <who> n/5 by …`: the set hides a face.
- `CLIP <who>`: geometry passes through a card.
- `OVERLAP a/b %`: two heads overlap.

Run it on every shot at several frames and fix every flag. Then look at the stills yourself: QA cannot see ugly, flat or empty frames.

To compare with Rick's Clips, use `scripts/sbs_sheet.py out.jpg ours.jpg ref.jpg ...`. It scales them to the same height side by side.

## 8. Render, dissolves, assembly
1. **Main picture.** Run `node scripts/render.mjs <Name>Short <out.mp4> [scale] [concurrency]` from `iceland-short/`. Scale 0.5 is the draft; 1 is the 1080x1920 final. Use `CRF=16`.
2. **Handles.** Render the `<Name>Handles` composition the same way: for each dissolve, the outgoing shot for d frames past the join.
3. **Optional tail.** If used, render `<Name>Tail` as well.
4. **Assemble.** Adapt `scripts/shed_assemble.py` to `<name>_assemble.py`. It lays each handle over the incoming shot with alpha falling from 1 to 0 (a 6-frame cross-dissolve), appends the tail, fades the end and muxes the mix:
   ```bash
   python3 -I <name>_assemble.py main.mp4 handles.mp4 tail.mp4 mix.wav out.mp4
   ```
5. **QA the file.** Run `python3 -I scripts/short_qa.py out.mp4`. It checks the specs and loudness, looks for black or frozen frames and writes a contact sheet.
6. **Checker.** Run ricks-clips-check on the draft and on the final. Pass `--shots` with the shot starts from story.ts.

Keep renders in the scratchpad, never in git.

## 9. Speed notes
- Rendering is software GL (swangle). Expect about 1–2 s per frame at 1080p with concurrency 1–2, so a full 60 s render takes a while. Run it in the background and do the sound meanwhile.
- Bloom mip sizes follow the 960 px reference, so drafts and finals look alike.
- Redraw card canvases only when the (who, pose, face) key changes.
- Build textures once at load (`paint.ts` caches them).
