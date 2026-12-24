---
name: ricks-clips-maker
description: Make a finished 60-second Rick's Clips style YouTube Short (1080x1920, 30 fps) the way the user builds them, in 13 steps with one decision per step - story, first version, camera, voice, action, characters, animation, light, textures, sky, clean-up, small fixes, sound - using the user's ricks-clips character generator (white bean heads, plum ink, slim shaded torsos, plain job clothes, black ball hands), flat figures that cast real shadows in lit, painted 3D sets (Remotion + three.js), a Kokoro "Michael" voice, and the ricks-clips-check gauge at the end. Use this skill whenever the user asks to make, build, animate, render, continue or fix a Short or "vid" in the Rick's Clips / RicksClips3000 style, mentions the Japan train-pointing video, a "13 steps" build, "step N of 13", the cast, coats, characters, sets, shots or stills for such a video, even if they only say "make the video" or "next step".
---

# Rick's Clips maker

This skill turns a strange-but-true idea into a finished Short that looks **exactly** like Rick's Clips: flat 2D cartoon people (big round white heads, thick plum ink, slim shaded bodies in plain clothes that say the job) acting inside detailed, softly lit 3D sets. They throw real shadows, and the camera never stops moving.

The user builds in **13 steps, one decision after another**. Version 1 and version 69 of a video tell the same story with the same words. What separates them is the steps, so don't rush to a full render. At each step:
1. Do the step.
2. Show the user a **before/after card** (`scripts/step_pair.py`: before in a red frame, after in a green frame, titled "N  The step · step N of 13").
3. Take their decision.

Small previews are cheap; full renders are not.

**Start here:**
- Read `references/look.md` before the first frame. It has the measured style of the ten reference Shorts, plus the user's own corrections.
- If the job is the Japan train-pointing video, also read `references/japan_pointing.md`. It says what is done and what is next.

## The user's standing rules

These came from the user's feedback over many videos. Keep them unless the user changes them.

- **Format:** 1080x1920, 30 fps, delivered at 1080p.
- **Originality:** borrow the Rick's Clips techniques, not their stories. The story, jokes and ending are our own ("not 100% Ricks"). The *look*, though, should be 100% Rick's Clips.
- **Script:**
  - Numbers as words, roles instead of names, no dates.
  - Scripts go in code blocks.
  - Captions are small: one or two words, white with a black outline, just below the middle of the frame.
- **Voice:** Kokoro `am_michael` for every line, quoted lines included. The user rejected a Cartesia voice as "so ai" and does not use ElevenLabs, so don't ask for that key.
- **Music:** "Fluffing a Duck" by Kevin MacLeod, CC BY 4.0. Credit line: `"Fluffing a Duck" Kevin MacLeod (incompetech.com), licensed under CC BY 4.0`.
- **Characters:** only from `scripts/make_characters.py`, the user's ricks-clips generator.
  - Clothes are our own (`scripts/coats.py`): a plain shirt or jacket plus the job's one to three signature items.
  - **Everyone is the same size.** No tall figures; every head sits at the same height.
  - Not cute: adult face proportions, deadpan or grumpy resting faces, Rick's Clips eyes and mouths (`scripts/ricks_eyes.py`).
  - No toothy grins.
  - Hands are plain black balls: no fingers, no gloves. Never a hand over the face; the face does the acting.
  - Accessories stay on in every reaction.
- **Sound effects:** quiet. The mix is −14 LUFS.
- **Files:** finished videos and WAVs stay out of the git repository. Commit the code; keep renders in a scratch folder.
- **Cost:** the user watches credits. Do the work directly, use at most one modest helper agent, and run no multi-agent workflows unless they ask.

## The 13 steps

Every step ends with a decision card and a short message saying what changed. If the user answers with a picture, it is the target: match it.

### 1. The story
Write the script in the ricks-clips-style-shorts shape:
- an impossible one-line hook
- "You see," starting the story
- three escalating beats
- a quiet turn
- "So, why…? Well, it's called…" at about 0.55–0.75 of the running time
- a twist payoff that calls back something planted early

Aim for 201–235 words a minute, about 60 s. Show it in a code block and get a yes before anything else.

### 2. A first version
Block the whole video in grey:
- every shot from the shot list (10–22 shots, see `references/build.md`)
- rough sets, the cast cards standing on their marks, a temporary camera

Render one still per shot at 540x960 and make a contact sheet. Its only purpose is to agree on **what happens where**.

### 3. Composition and camera
Apply the camera rules from `references/look.md`:
- the largest head in a shot is 21–35% of the frame width
- low cameras
- a push-in by default, moves in chains of about one second, never locked off
- about 6-frame dissolves; hard cuts only for quoted lines

Run the framing QA (`qa()` in `references/build.md`): no camera inside a wall, no cropped heads, no faces in the caption band. Show stills.

### 4. The voice
Read `references/sound.md`:
1. Generate the Kokoro Michael read (`scripts/make_voice.py`).
2. Trim pauses to Rick's Clips length (`scripts/cut_take.py`): about 0.2 s, never 0.5 s or more.
3. Get word timings, and from them the line starts and key-word onsets the shots are timed to.

The video's length is the voice plus 0.04–0.52 s.

### 5. The action
For every line, decide what each character does on its key word.
- Props carry the jokes. A hand-held prop is about one head tall.
- Effects appear in about three shots out of four: small sprites in white, warm colours or a blue sweat drop.
- Write it as a shot table with these columns: time | line | shot | action | faces | effect.

### 6. The characters
Read `references/characters.md`:
1. Build each person with the generator, the clothes kit and `ricks_eyes.py` faces.
2. Show a lineup sheet and a reaction sheet (rows of people, columns of faces).
3. Show coat close-ups when the clothes are new.
4. Check the faces: plain upright black ovals under a flat resting lid (never slanted), thick brows on every face, bold solid black mouths, features spread like an adult's, deadpan at rest. Not cute.

The user steered the cast to Rick's Clips proper: slim pill torsos on same-size figures, plain clothes that say the job (a cap, a hi-vis vest, a lab coat), hair on everyone, black ball hands. Keep it that plain.

### 7. The animation
Read characters.md §5–6 and use `scripts/acting.ts` and `scripts/crowd.ts`.
- Faces are drawn states on a face track per person per shot. Swap them on the key word, 0–3 frames early.
- **Faces change during every shot**, for everyone on screen: happy → neutral → grin, two to four keys a shot.
- Changes play in-between frames: in the smile family (neutral → smile → grin, happy) the face passes through `smile` for 3 frames; other changes go through a 2-frame blink.
- Characters blink every 1.5–2.5 s, sometimes twice in a row, each on their own seed.
- Mouths flap (talk frames every 3–4 frames) only on quoted lines.
- The body helps the face: a small squash whenever the face changes, punchy squashes on beats, little hops, leans, lively poses and a slight breathing sway. Never a hand over the face.
- Walkers loop the four walk poses at 5 frames a pose on straight paths at one speed. They enter from off-screen or far away: nobody pops into view.
- Percussive actions go from a held pose to contact in 1–4 frames, with the effect on the contact frame.
- Most motion is the camera's. Update the camera and bodies on every frame, never animate on twos.

### 8. The light
- One key light with soft shadows, about one to two stops between lit and shadowed surfaces.
- Highlights are warm and shadows lean blue; shadows are never pure black.
- **The flat figures cast their silhouette shadows onto the floor and the wall behind them**, like the reference frames. Aim the key light from the front and upper side so the shadow lands beside the figure on the set.
- Light follows the story: day or golden hour for the story, a night-blue look for the "why" explanation, morning for the ending.

### 9. Textures and detail
- Sets look like shaded 3D renders: perspective, gradients, speculars, glow around lamps, haze in the distance.
- **No outlines on the world.** Only the figures, and the things they hold or wear, have ink.
- Sets are dense and readable: painted materials (ballast, wood, tiles, bricks, carpet, quilted panels) and legible joke lettering on signs and props.
- Doors, seats and vehicles are sized to the figure's body.

### 10. The sky
Use a painted dome: a saturated blue gradient with big white flat-bottomed cumulus, matched to the light of each shot (day, morning, golden, night with stars).

### 11. The clean-up
Run the framing and lettering QA on every shot and fix every flag:
- crops, overlaps, faces in the caption band, faces hidden by the set
- text cropped or hidden
- geometry passing through a card, anything right in front of the lens

Look at every still yourself.

### 12. The small fixes
1. Render a draft video (half scale is fine).
2. Run the **ricks-clips-check** skill on it (measure, compare, judged.md).
3. Fix its biggest differences, biggest first.
4. Report its three counts. Never report a single closeness percentage.

### 13. The sound
1. Lay the music bed under the voice and add quiet effects on actions.
2. Master to −14 LUFS with a −1 dBTP true peak, the voice clearly on top and the bed continuous through every pause.
3. Render at 1080p, assemble the dissolves, and run the checker once more.
4. Deliver the MP4 with a title and the music credit.

## Files

| File | What it is |
|---|---|
| `scripts/make_characters.py` | The user's ricks-clips generator, unchanged except the optional `stride` key for walking legs. It draws bean heads, ink, torso shading, arms, legs, 17 faces, talk frames, hair and hats. |
| `scripts/ricks_eyes.py` | The faces: plain upright oval eyes under a flat resting lid (no slant), thick brows on every face, bold solid black mouths, the smile family (neutral, smile, grin, happy), adult placement, hair. |
| `scripts/coats.py` | The clothes kit: plain jacket, vest, tee, lab coat and shirt (use these), the parts (pockets, lapels, buttons, belts, cords), and the older busy costumes. |
| `scripts/make_cast.py` | Writes each person as layers (`<id>_body_<pose>.png`, `<id>_face_<kind>.png`, `<id>_hat.png`) and a manifest (`sprites.json` / `sprites.ts`). It keeps everyone the same size and has the acting and walk poses; `FACES_ONLY=1` redraws just the faces. The Japan cast is the worked example. |
| `scripts/cards.ts` | three.js runtime. It composes the layers into camera-facing cards that swap faces per frame and cast silhouette shadows. |
| `scripts/acting.ts` | Face tracks with in-between frames, blinks (some double), lip flap, and the body pops: `facePop`, `squashAt`, `hopAt`. |
| `scripts/crowd.ts` | Walkers on continuous straight paths (the walk cycle, bob, sway, facing), and suitcases. |
| `scripts/step_pair.py` | The red/green before-after card for each step. |
| `scripts/sbs_sheet.py` | Our frames beside reference frames, scaled to the same height. |
| `scripts/make_voice.py`, `scripts/cut_take.py` | The Kokoro Michael read, and pause trimming without changing the speed. |
| `scripts/words.py`, `lines_asr.py`, `captions.py`, `gen_timing.py` | Word timings (faster-whisper), line marks, captions, and `timing.ts` / `captions.ts`. |
| `scripts/render.mjs`, `stills.mjs`, `dev_frames.js`, `dev_frame.html` | Remotion render and stills, plus the fast dev-harness stills. |
| `scripts/short_qa.py` | Frame-by-frame QA of a render: specs, loudness, black or frozen frames, contact sheets. |
| `references/look.md` | The Rick's Clips look in numbers, plus the user's corrections. |
| `references/characters.md` | Building and placing characters. |
| `references/build.md` | The Remotion + three.js build: timeline, framing, sets, light rigs, post, stills, render, assembly. |
| `references/sound.md` | Voice, timings, music, effects, mix. |
| `references/japan_pointing.md` | The first job: "Why Japanese Train Drivers Point at Nothing". |

Run Python on these scripts with `python3 -I`. They import each other from their own folder.

## Delivering

- **Previews and stills:** send them to be viewed (rendered inline).
- **Videos:** send them as attachments.
- **Each step:** say in one or two sentences what changed and what the user should decide.
- **Final message:** the title, the length, the checker's three counts and the music credit.
