# "Why some countries drive on the left": build brief (shared by every builder)

Channel: TheGeocist (YouTube Shorts, 1080x1920, 30 fps). The voice is `drive-short/voice/voice48.wav` (61.28 s). Word timings are in `drive-short/voice/words.json`.
The picture runs to **64.6 s**: the last 3.3 s are a funny no-voice tail where two PURPLE cars crash and both drivers turn purple-faced with rage.

## Goal: look exactly like @RicksClips3000 (study these first)
- `drive-short/ref/ricks_sheet1.jpg`, `ricks_sheet2.jpg`: 1 frame/s of a real Ricks Clips short (the roller coaster one).
- `drive-short/ref/ricks_characters.jpg`: the characters up close.
- `drive-short/ref/user_road_reference.png`: the user's road reference. **Roads must look like this**: multi-lane asphalt, crisp lane paint, yellow edge line, concrete barrier, overhead gantry with green signs, lush tree walls, a glossy realistic car.
- `drive-short/ref/our_look_test.jpg`: our current look test (approved direction; the character in it is a placeholder).
- The measured style rules: `drive-short/ref/kits/STYLE_BIBLE.md`, `drive-short/ref/kits/reports/*.md`, and the skill `drive-short/ref/kits/ricks-clips-3d-video/SKILL.md` (with `world_kit.js` / `car_kit.js` / `make_characters.py` / `shots_drive_left.md`).
- Originality: copy the LOOK and PACING only. Every sign, logo and text is our own wording. No real brands.

## Look rules (from the user; these are hard requirements)
- Smooth, gradient Ricks-Clips shading (MeshStandard lit by the sun + the sky environment), saturated colours, **black ink outlines on the 3D world** (`inkAll` is applied automatically to each set; tune per mesh with `mesh.userData.ink`, skip with `userData.noInk`).
- Sky: deep blue at the top fading to a pale, almost white horizon haze; hills melt into it. Clouds are smooth, soft and puffy with a flat, shaded bottom. **world.ts already does the sky, clouds, sun, fog and environment.** Don't add your own sky.
- Asphalt never goes navy: use the kit's lighter asphalt (`#606168` by day, `#6a6b72` at dusk/night). Cracks and tar seams stay faint.
- Bushes and leaves get thin ink (`userData.ink = 0.002`; kit trees and bushes already do this).
- Hills: 2–3 layered greens (kit `hills()`).
- Concrete barriers have the real profile (wide base, slanted face, narrow top), a concrete texture, ink and reflectors (see `sets/preview.ts`).
- Street lights have glowing lamp heads. Add faint distant traffic or people wherever it fits, so the world feels alive.
- **Detail on everything** (the user's words: "detail on everything like the reference… 10/10"). Props, kerbs, drains, signs, posts, bins, wires, windows with frames and sills, door steps, roof tiles, chimneys, road markings, puddles, leaves, flowers.
- Hidden subscribe stickers (kit `sticker()`): 0.5 m wide, ~1.6 m up, on a surface the camera passes. At least one per set, findable but not centre-frame. Also put the channel name **TheGeocist** somewhere in each set (a shop sign, bus ad, plate, poster, banner; kit `channelTex()`). **No corner watermark.**
- Camera (Ricks Clips): always moving.
  - Street-level shots sit low (~1.2 m) with a 2–3° roll and a slow push-in during holds (never frozen for 4+ frames).
  - Quick ease-out moves on beats (core `mv` = burst-then-creep, `keys` = keyframes).
  - Fov 40–55 outside, ~80–90 for the driver POV. 4–5° Dutch tilt for chaos.
  - Wides stay sharp; close-ups and medium shots get a little DOF (`dof` 0.6–2).
- Captions are drawn by the overlay (one word at a time, white with a thick black outline, at 1080–1220 px down the 1920 frame). Keep the key faces/props out of that band: faces in the upper half, or framed so the caption sits on the body.
- The music is added later by the user. We only do voice + quiet SFX (not your job).

## Characters (flat 2D cards in the 3D world)
- The approved style is in `drive-short/ref/ricks_characters.jpg`:
  - white round/bean heads with a thick dark ink outline
  - **thick dark legs with a soft knee bend and feet that turn forward**, and thicker arms (never thin wires)
  - round ball hands
  - shaded clothes (a soft darker side, gradient)
  - expressive faces with brows
- House rules: no white lines on characters, no eyelashes, no shorts, no toothy or scheming grins. Arms start on the torso outline at the shoulder.
- Sprites: `iceland-short/public/drive/chars/<name>.png` (1000 px tall, feet at 95.5% down; people 600 wide, riders and animals 1500 wide). The list is in `src/videos/drive/sprites.ts`.
- **SPRITE NAMES: see `drive-short/SPRITES.md`** (the contract between the character builder and the set builders).
- A card is 2.6 m tall for the full frame (a person reads ~2.3 m incl. head; that is cartoon scale, keep it). Use `Act.s` to scale (kids 0.8, a driver in a car ~0.7).

## Framework (iceland-short/src/videos/drive/): read these files first
- `core.ts`:
  - timing (FPS 30, END 64.6, CRASH_T 62.4, FLASHES)
  - types: `SetModule { name, build(root) -> { root, update?(ctx) }, shots: ShotSpec[] }` and `ShotSpec { key, a, tod, cam, cast?, dof?, focus?, near?, shadowR?, sunAz?, sunEl?, fog?, exposure?, shake? }`
  - camera helpers: `mv`, `sm`, `keys`, `fz` face timeline, `walk` bob, `kick` shake
- `kit.ts`:
  - materials: `std`, `stdMap`, `gloss`, `metal`, `lit` (glowing), `litMap`
  - geometry: `B`, `Bs`, `cyl`, `panel`, `flat`, `Batch` (merge static pieces: use it for anything repeated)
  - painted textures: `grassTex`, `dirtTex`, `asphaltTex`, `roadTex` (lane-marking road strips), `paveTex`, `brickTex`, `plasterTex`, `concreteTex`, `woodTex`, `channelTex`, `subTex` / `sticker`
  - nature: `tree(kind)`, `bush`, `hills`, `lumpy`
  - painters live in your own file unless they're truly shared.
- `cars.ts`: code-built glossy cars (`makeCar(type, opts)`, `addDashboard`). See its header for the full API once the car builder is done.
- `cast.ts`: `Act { k, x, z, y?, s?, flip?, roll?, hop?, yaw?, f?, shadow? }` positions are set-local; `f` = a parent object (e.g. a car group, for a seated driver).
- `world.ts`:
  - builds every set at the origin; only the current shot's set is visible
  - sky/clouds/sun/fog/env per `tod` (`day | golden | dusk | night | sunrise`); the sun is placed relative to the camera (`sunAz` relative angle, default behind-right)
  - calls your `update({ t, u, shot, cam })` every frame **before** the cast is placed; animate with absolute time t only (no randomness at render time, no requestAnimationFrame)
- `sets/preview.ts`: a worked example (highway look test). Copy its patterns.
- `Short.tsx`: post (DOF, bloom, tone map, grade, FXAA), captions, flashes. `Drive.tsx`: the final cut. Don't edit these (owner: lead).

## How to check your work
From `/home/user/thegeocist/iceland-short`:

```bash
npx tsc --noEmit -p . 2>&1 | grep "videos/drive"
```

```bash
ENTRY=src/videos/drive/dev/<yourset>.tsx node scripts/stills.mjs Dev /tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/drv/<yourset>/x_ <frame,frame,...> 0.4
```

- The stills script takes ~15 s to bundle plus ~10 s per still. Frames = seconds × 30.
- Look at every still (Read the jpg). **Use a new filename prefix each round**: the image viewer caches by path.
- Compare against the reference sheets. Iterate until each shot is clean, readable, detailed and Ricks-like.
- Check for:
  - the camera inside geometry
  - props blocking faces
  - characters floating or sunk
  - captions covering faces
  - dark/muddy areas
  - z-fighting
  - huge black outlines up close
- Keep each still under ~20 s to render (merge static geometry with Batch, keep tree counts sane, don't make 4k textures).
- Only edit the files you own. Never edit core.ts, kit.ts, world.ts, cast.ts, Short.tsx, Drive.tsx, Root.tsx or another builder's set. If you need a kit change, copy the helper into your own file.

## Shot list (start times in seconds; each shot runs until the next shot's start)

| key | start | voice line | set file | what we see |
|---|---|---|---|---|
| fly | 0.00 | "Fly to London, rent a car," | london | dusk drone dropping from the clock tower to the street; red double-decker passes on the LEFT; a "RENT-A-CAR" office with a white RHD hatch out front |
| walk | 2.10 | "and you'll walk straight to the passenger seat." | london | medium-low: the Texan tourist strolls confidently to the LEFT door of the white RHD hatch (UK plates) |
| see | 4.33 | "You see," | london | (white flash at 4.33) close-up of the tourist's face, push-in, content |
| opens | 5.12 | "a tourist from Texas opens the left door of his rental," | london | 3/4 medium: the door swings open (hinge), the camera slides to look inside |
| nowheel | 8.13 | "no steering wheel." | roads | interior from the left seat: empty dash where the wheel should be; the wheel is on the RIGHT; cut-in of his face `oh` |
| climbs | 9.42 | "He climbs in on the right," | london | quick follow: he walks round the bonnet to the right door, nervous |
| wipers | 10.82 | "and every time he signals, the wipers turn on." | roads | RHD driver view: he flicks the stalk, the WIPERS sweep across dry glass (click + swish), the cluster arrow blinks; his face stunned |
| roundabout | 13.90 | "At the roundabout, he goes the wrong way." | roads | aerial London roundabout, traffic circling CLOCKWISE, his white hatch enters ANTI-clockwise, cars swerve, 5° Dutch tilt |
| crosswalk | 16.22 | "Right past a crosswalk painted, look right." | london | ground level at a zebra crossing: big "LOOK RIGHT →" painted in the foreground, Belisha beacons blinking, his car whooshes past, a Londoner (bowler hat, umbrella) jumps back stunned |
| third | 19.00 | "A third of the world drives like this," | globe | a spinning cartoon globe; left-driving countries light up (UK, Ireland, India, Japan, Australia, NZ, southern Africa, Indonesia...) |
| india | 20.90 | "India," | abroad | golden: busy Indian street, colourful buildings with balconies and shop signs, tangled wires, green-yellow auto-rickshaws and a painted HORN OK PLEASE truck on the LEFT; rickshaw driver big_laugh |
| japan | 21.60 | "Japan," | abroad | dusk: narrow Japanese street, utility poles + wires, vending machines glowing, tiled roofs, cherry trees, kei cars on the LEFT, snow volcano far away |
| australia | 22.58 | "Australia." | abroad | golden outback road: red earth, gum trees, kangaroo warning sign, a ute driving on the LEFT, a kangaroo hops across |
| why | 23.78 | "So why does this keep happening?" | roads | NIGHT: the tourist still stuck in the roundabout, close-up through the windscreen or inside, dash screen says "LAP 7", suspicious |
| path | 26.34 | "Well, it's called path dependence." | roads | night/dusk motorway: the camera tilts up to a big green overhead gantry sign reading PATH DEPENDENCE (glowing in headlights) |
| knights | 28.16 | "A thousand years ago, knights kept left, so their sword hand faced strangers." | history | dusk medieval road, castle behind: two knights on horseback pass LEFT side to left side, sword hands (right) toward each other, then close on the swords; smirk / suspicious |
| wagon | 34.00 | "Then, wagon drivers rode the back left horse and kept right to see who was coming." | history | golden prairie road: a big freight wagon with a team of horses, the driver riding the rear-LEFT horse; a second wagon passes on the RIGHT, wheels just clearing |
| napoleon | 39.00 | "Napoleon pushed Europe right, but Britain never fell," | globe | war-room map table: the cartoon general shoves arrow tokens; Europe's roads flip RED (right); Britain across the Channel stays BLUE |
| ruled | 42.04 | "and took the left everywhere it ruled." | globe | a sailing ship sails across a big map/sea, then the globe: blue spreads to India, Australia, southern Africa, the Caribbean |
| fortune | 44.50 | "Once a country picks a side, switching costs a fortune." | london | day: workers in hi-vis swapping every sign, traffic light and bus door; coins pile up; a huge price tag; workers nervous |
| almost | 48.22 | "Well, almost." | islands | Samoa sunrise: the camera rises over palms to the coast road |
| samoa | 49.74 | "In 2009, Samoa switched to the left," | islands | 6 a.m. on a Samoan road: every car stops, then slides into the LEFT lane; a colourful wooden bus; a big "2009" banner/clock |
| cars | 52.46 | "just to get cheap used cars from Australia and New Zealand." | islands | a port: a ship unloads right-hand-drive used cars with price tags; the Samoan driver big_laugh |
| tourist2 | 55.28 | "And the tourist?" | globe | a plane flies across a golden sunset sky (back to Texas) |
| texas | 57.18 | "He flies home to Texas," | texas | Texas day: a wide highway like the user's reference, water tower "TEXAS", his PURPLE pickup parked; content |
| door | 58.72 | "opens the right door," | texas | he opens the RIGHT door of his left-hand-drive purple pickup |
| nowheel2 | 60.26 | "no steering wheel." | texas | close-up: face snaps to stunned |
| crash | 61.30 | (no voice) | texas | the funny ending, part 1: he drives off on the LEFT side of the Texas highway (habit); an oncoming PURPLE car in the same lane; horns; at CRASH_T = 62.40 they collide head-on (white flash, shake, debris, a hubcap flies, steam) |
| mad | 62.75 | (no voice) | texas | part 2: both crumpled purple cars nose to nose; both drivers standing (or leaning out), faces PURPLE with rage (purple sprites), shaking fists, steam from the bonnets, the hubcap rolls past; ends at 64.6 |

Left-hand traffic: the UK, India, Japan, Australia and Samoa drive on the LEFT with right-hand-drive cars. Texas/USA drive on the right with left-hand-drive cars. Roundabouts run clockwise in left-traffic countries.
