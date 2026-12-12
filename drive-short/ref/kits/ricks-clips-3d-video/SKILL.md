---
name: ricks-clips-3d-video
description: Build and render a 60-second Ricks-Clips-style 3D animated Short in Remotion + three.js on the user's PC from a finished voiceover, with stylized dusk skies, country street sets (London, India, Japan, Australia, Texas, Samoa, medieval), code-built cars with real headlight parts, a driver's-seat interior, flat 2D bean characters and word-by-word captions.
---

# Ricks-Clips-style 3D video builder

Use this after the script and voiceover exist (the `ricks-clips-style-shorts` skill writes scripts). This skill turns `voice.wav` + the script into a finished 1080×1920, 30 fps MP4 that looks like @RicksClips3000: a colorful stylized 3D world, flat 2D cartoon characters standing in it, one-word captions and a camera that never stops moving.

**Originality:** copy the *look and pacing*, never another creator's stories, characters, shots or on-screen text. Every screen, sign and UI text in the kits is our own wording.

## Files
- `scripts/world_kit.js`: skies (`dusk` violet→pink like the reference, `golden`, `day`, `night`), painterly trees (`broad`, `pine`, `cypress`, `palm`, `gum`, `cherry`), roads, sidewalks, buildings and props, plus `country(name)` sets:
  - `london`: brick terraces, double-yellow lines, zebra crossing with Belisha beacons and **LOOK RIGHT** painted on the road, red phone box, double-decker bus, clock tower
  - `india`: colorful buildings with balconies and shop signs, tangled power lines, green-and-yellow auto-rickshaws, a painted **HORN OK PLEASE** truck
  - `japan`: narrow street, utility poles and wires, vending machines, tiled roofs, cherry trees, snow-capped volcano in the distance
  - `australia`: red earth, gum trees, spinifex, kangaroo warning sign, mesas
  - `texas`: desert highway, double yellow centre line, water tower, pickups
  - `samoa`: palms, ocean, fale houses, colorful wooden bus
  - `medieval`: dirt road, castle, tree lines (for history beats)
- `scripts/car_kit.js`: `makeCar("sedan"|"suv"|"pickup"|"hatch", {color, plate, interior})` and `addDashboard(car, {mph, rpm, gear, msg1, msg2})` (driver's-seat cockpit: glowing gauges, P R N D screen, flat-bottom wheel with backlit buttons, blue ambient LEDs, radio screen, climate knobs, seats).
  - Headlights: smoked housing, chrome outline, 2 projector lenses, LED DRL, amber indicator.
  - Tail lights by type: bar, vertical or corner.
- `scripts/make_characters.py` + `scripts/new_cast.py`: the approved character generator (bean head, ink outline, ball hands, thick legs, 17 faces, props in hand, optional `skin=` for the face only).
- `scripts/align_voice.py`: offline word timings from `voice.wav` + `script.txt` (pocketsphinx, no model download).
- `assets/captions_drive_left.json`: word timings for the "Why some countries drive on the left" voiceover (Cartesia Daniel, 61.28 s).
- `shots_drive_left.md`: the shot list for that video, timed to the voice.

## Workflow
1. **Voice:** put the voiceover at `public/audio/voice.wav`. Run `python scripts/align_voice.py public/audio/voice.wav script.txt public/captions.json` (skip for the drive-left video: use `assets/captions_drive_left.json`).
2. **Characters:** run `python scripts/new_cast.py` (and `make_characters.py`) to write transparent PNGs. Add new characters as dicts (see "Characters" below). Render every face a character needs, plus `talk_0/1/2` mouth frames.
3. **Remotion project:** one composition, `1080×1920`, `fps 30`, `durationInFrames = ceil(voice seconds × 30)`. Each shot is a `<Sequence>` holding a `<ThreeCanvas>`, with world, cars and characters built once per shot in `useMemo`. Animate only by reading `useCurrentFrame()`: no `requestAnimationFrame`, no `Math.random()` at render time (the kits use a seeded `rnd`).
4. **Per shot:**
   - `initWorldKit({ scene, world, renderer })`, then `country(...)`.
   - Place the cars: left-hand traffic heading away at `x = -1.8` with `rotation.y = π/2`; right-hand traffic at `x = +1.8`.
   - Stand character sprites in the world as camera-facing cards with shadows.
   - Animate the camera.
5. **Post:** bloom (strength ~0.35, threshold ~0.9) for lamps and LEDs; light depth of field in medium and close shots, none in wides; ACES tone mapping.
6. **Captions:** an HTML overlay reading `captions.json` (see the style below).
7. **Audio:** voice, music and SFX (see the mix below). Render: `npx remotion render <id> out/video.mp4 --codec h264 --crf 18`.
8. **Check before the full render:** render stills of the 4 busiest frames (`npx remotion still --frame=N`) and look at them. Then render once.

## The Ricks Clips look (match these)
- **World:** stylized, not photoreal. Saturated colors, soft painterly trees, puffy flat-bottomed clouds, a strong sky gradient. Default sky `dusk`: deep violet-blue top, lilac middle, pink-peach horizon, with fog the same pink so distance melts into the sky.
- **Lighting follows the story:**
  - dusk or golden for the main story
  - **night** for the "So, why does this keep happening?" turn
  - day for the ending location
- **Characters:** flat 2D sprites inside the 3D world (never 3D models), white bean heads, thick plum ink. Sizes on a 1080×1920 frame:

| Shot | Character height | Head width |
|---|---|---|
| Wide | 8–10% of frame (~170 px) | ~50 px |
| Medium | ~22% (~435 px) | ~120 px |
| Medium close-up | 30–40% | ~200 px |
| Face close-up | head fills ~50% of the width | ~500 px |

- **Characters inside cars:** use a card **1.08 × 1.8 m** at `car.userData.driverSeat + (0.08, -0.03, 0)`, about 35% bigger than real scale, so the face reads through the windshield. Lower the steering wheel so it never covers the face.
- **Faces change on the key word of every line** (land the swap 0–3 frames early). Lip flap: swap `talk_0/1/2` every 3–4 frames while that character speaks. Blink every 0.5–2 s. Listeners react too.
- **Camera:**
  - always moving: slow push-in during holds; quick ease-out moves (fast start, settle over 8–10 frames) on beats
  - 0–1 hard cuts per video; change shots with whip pans (motion blur), object-follow moves, fly-throughs, or a 6–8 frame crossfade when the place changes
  - a white flash right after the hook
  - 4–5° Dutch tilt for chaos
  - low, wide lenses (fov 40–55) for exteriors; driver POV fov ~90
- **Pacing:** something new on screen every 2–3 s, so about 25 shots in 60 s.

## Captions
- One word at a time, held until the next word starts (gaps over 0.35 s go empty).
- Font: white, extra-bold rounded sans (e.g. "Nunito Black" or "Montserrat ExtraBold"), 88–96 px, thick black outline (8–10 px stroke + soft shadow).
- Position: centred horizontally, about 55% down the frame (just below the middle). Keep inside the safe area (top 15% and bottom 20% are covered by the YouTube UI).
- Pop-in: scale 0.85→1.0 over 4 frames.
- Highlight key words in yellow `#FFD23A`: the hook verb, numbers, names of countries, and the CONCEPT NAME.
- The concept name also appears as an in-world sign, e.g. a green highway sign reading PATH DEPENDENCE.

## Audio mix
- Loudness: -14 LUFS integrated, true peak -1 dBTP.
- Voice at 100%.
- Music: 15–20% under the voice, rising to 35% in pauses longer than 0.4 s.
- SFX: 60–65% (max 80%), with music ducked to 10% under big SFX.
- Room tone or ambience at 8%.
- Use light, playful, march-like music (CC BY needs credit in the description).
- Cartoon SFX on every impact, whoosh on every whip pan, horn and tyre squeal for traffic gags, a click for indicators, a wiper swish.

## Characters
Add a dict to a cast list (see `new_cast.py` for working examples: hats, props, `torso_extra`, per-arm poses `arms={"near": ..., "far": ...}`, `prop=`). Mix the body builds (`thin`, `regular`, `chubby`, `stocky`) in every scene.

House rules:
- No white lines on characters.
- No eyelashes.
- No shorts.
- No toothy or scheming grins.
- Arms start on the torso outline at the shoulder.
- Round ball hands.

Cast for the drive-left video (build the hats as SVG functions like `straw_hat` / `newsboy_cap` / `engineer_cap`):
- **Tourist (Texas), the hero:** stocky; wide brown cowboy hat (curled brim, pinched crown, dark band); western shirt with pearl snaps and a bolo tie; jeans. Faces: `content` (hook), `oh` (no steering wheel), `nervous` (wipers, roundabout), `suspicious` (the "So, why" turn), `stunned` (ending).
- **Londoner:** thin; bowler hat; grey suit; black umbrella prop; `stunned` or `unimpressed` at the crosswalk.
- **Knights (2):** rounded steel helmet with nose guard (face visible); white tabard with a red cross or a blue lion; sword prop in the right hand; `smirk` and `suspicious`.
- **Wagon driver:** stocky; wide leather hat; suspenders; whip prop; rides the back-left horse.
- **Napoleon (cartoon general):** short and regular build; black two-point hat; navy coat with gold epaulettes and a white sash; one hand tucked in the coat; `smirk`.
- **Samoan driver:** regular build; bright floral shirt; dark curly hair; `big_laugh` when the cheap cars arrive.
- **Extras:** India (auto-rickshaw driver in a khaki shirt), Japan (white shirt and navy tie), Australia (wide khaki bush hat).

## Cars and driving side
- UK, India, Japan, Australia and Samoa drive on the **left**. Their cars are right-hand drive, so mirror the car on z (`car.scale.z = -1`, and fix normals with `side: DoubleSide`), or build the RHD cockpit by placing the driver at `+z` in `addDashboard`.
- Texas and the USA drive on the **right**, with left-hand-drive cars.
- Roundabouts run **clockwise** in left-traffic countries.
- For the wipers gag: two thin black wiper blades on the windshield base, rotating ±70° around their pivots, 1.2 s per sweep. The cluster shows a blinking green arrow.

## Rendering notes
- Build heavy geometry once per shot (`useMemo`). Keep shadow maps at 2048. Reuse materials.
- If a shot is slow, drop bloom for that shot rather than the frame rate.
- If you have GPU access, download real assets to make it richer (Poly Haven CC0 textures and HDRIs, Kenney / Quaternius CC0 models). Keep the stylized palette, and record every source and licence in `CREDITS.md`.
- Render stills first, then one full render.
