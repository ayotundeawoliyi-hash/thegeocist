# TheGeocist look: reusable kit and quality standard

Flat, expressive 2D characters inside richly detailed, stylised 3D places. Handmade, warm and lived-in. Never photoreal, never plastic.

## The kit (`src/videos/drive/sets`)
| File | What it gives |
|---|---|
| `geokit.ts` | `kit(kind, colour)` materials, `PRESETS` lighting, `surface()` shader, `bake()` to merge finished buildings |
| `arch.ts` | `windowUnit`, `doorUnit`, `gutter`, `chimney`, `wallLamp`, `quoins`, `gableRoof`, `clutter` |
| `vkit.ts` | `box` (rounded edges), `add`, `lathe`, `tubeG`, `glow`, `mood`, `hang` (sagging hose) |
| `puppet.ts` | the character rig: turn, talk, walk, run, blink, held props, contact shadow |
| `storymap.tsx` | going into and out of a flashback through a paper map |
| `vnation.ts`, `vprops.ts` | country buildings, flags, kiosks, truck, bottles, plant, tubs |

Start a set: `needKit([...])` at module load, `mood(root, PRESETS.x)` every frame, `clean(root)` last.

## Materials
`brick plaster stone rubble cobble tile slate wood planks rust fabric leather`. The colour comes from our palette and the relief from CC0 scans.
Plain paint uses `std()`: roughness .84 by default, with uneven tone built in. Only glass, brass and wet spots go below .3.

## Light
- Pick a preset: `nightLake nightStreet nightRoad dawnRoad lamplitCellar warmBar underwater`.
- Night is a neutral slate key with a warm bounce. Blue belongs in the sky, not on walls or faces.
- Colour comes from things you can see: lamps, windows, lanterns, headlights.
- Bloom .30 at threshold .78. Glow sprites .3 to .6. Shadows stay readable on a phone.

## Direction
- Every change of place has a reason: follow an object, go through something, or a whip pan between places. No cuts between near-identical framings.
- A flashback enters and leaves through the same object and keeps a visible sign (the torn paper edge).
- A character stays where the last shot left them. Turns go head, body, shoulders, then feet.
- Things placed far apart in the story are never shown side by side.

## Check before export
1. Foreground, middle and background in every wide shot.
2. Buildings have frames, sills, a door with a handle, roof edge, gutter and one imperfection.
3. Hands touch what they hold. Nothing floats, clips or covers a face.
4. Every character has a contact shadow, both feet and both arms.
5. No dense hole patterns or tight repeated dots.
6. No white blocks (run `clean`), no blown highlights, no pure-black ground.
7. Captions clear of faces.

## Check motion, not only stills
A still is always the first frame of a fresh page, so bugs that build up or appear from the second frame on never show in it (lights falling back to the old palette, characters drifting in size). Before a full render, render a 3-frame clip from every location at scale 0.3 and look at the **last** frame, then a 0.3-scale pass of the whole short.

## Joining scenes (from a frame-by-frame look at the benchmark film)
- Most joins are plain cuts on a new action. A few big ones are carried by an object: something round, moving or handed over fills the frame, and the same shape starts the next scene. `push()` / `pull()` in `sets/vodka.ts` do this: goggle lens -> painted fish eye, bar lamp -> headlamp.
- Whip only with a reason: a pan inside the same place, a drop when the story goes down.
- The first half second of a shot is the fastest camera move; then it creeps. Nothing is ever still.
- Captions: Montserrat 800, 78 px, thin black outline, at 69 % of the height.
- Vehicles: real models with an open licence (`sets/vtruck.ts`, Sprinter cab, Apache 2.0). Webots "licensed for use only with Webots" files are off limits.

## Environment presets (`src/videos/drive/preset.ts`)

A preset is the whole finish of a place at one hour: key light, sky fill, reflections, haze, water, lamps, wet ground, colour on the flat characters, grade, lens, and the checks.

```ts
const P = PRESETS.blueHour;
RUN.rig = () => P.rig;               // light, haze, contact shade, shadow softness
buildHarbor(root, P);                // sky, moon, water, lit windows, lamps, wet stones, mist, foreground props
{ name: "harbor", grade: P.grade, shots: [shot(..., { sunDir: P.rig.sun, dof: P.lens.dof })] }
```

Rules that make it look finished:
1. The key light comes from exactly where the moon or sun stands in the picture (`body`).
2. Cool light everywhere at low strength, warm light only where a lamp, window or fire can be seen. Never one even brightness.
3. Every lamp over water also gets `water.setLamp(i, x, y, z, strength)`: it draws the broken golden streak.
4. Wet ground = darker colour and half the roughness on the stones, plus small mirror puddles (`wet`). Not a shiny sheet.
5. Foreground, middle, distance: something close to the lens, the action, then a town that fades into the haze colour.
6. A lamp's light source stands at least 1.5 m from the nearest surface, or it burns a white spot.
7. Before showing anything: `python3 -I puppy-short/qc.py FRAMES` (never more than 3 full-size renders at once: 15 GB of memory), then full-size crops of every hand, foot, rope and edge.

The opening in the preset: props `{"only":"harbor","hero":"blueHour"}`. Its sound map: `puppy-short/hero_sound.py`.
