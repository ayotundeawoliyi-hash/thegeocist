# Characters

The user's verdicts: "characters are amazing… love it" on the first cast, then a long steer toward Rick's Clips proper,
ending with "love it so far". **Their favourite face** is a man with brown swept hair, flat-lidded oval eyes under
thick brows, one brow raised, and a lopsided black smirk (`x01`, `smirk`): use it as the target when in doubt.

The steer, in their words, and what it means:
- "rick clips body is skinner not fat": slim straight-sided pill torsos (section 1).
- "bigger eyes mouth" / "i want that eyes": brows on every face, bigger eyes and arcs, bold black mouths (section 4).
- "ricks detail on things isnt that detailed" / "the shirt… just looking like a normal shirt… so the viewer knows
  what person that guy is": plain clothes plus the job's signature items, nothing decorative (section 2).
- "no bald people, if old [grey hair]… no glasses… hardly any woman, just men" (section 3).
- "the hat, the hair… look at the hands": caps sit on top of the head; hands are plain black balls, no fingers, no gloves.
- "make the face move": the face does the acting. Faces change within every shot, with in-between frames and blinks,
  and no hand ever covers the face (section 5). The body helps: lively poses, squash, hops and leans, never just
  standing there bored.
- "don't make them spawn like crazy, like on Roblox": walkers on continuous paths that never pop in or out (section 6).
- "it doesnt need to be 100% it just try well": close and well made, not a copy.

## 1. The generator: `scripts/make_characters.py`
This is the user's own ricks-clips generator from their 3D-video project. Don't edit it; extend it from outside, the way `make_cast.py` does.
Its one addition is the optional `stride` key for walking legs (section 3).

**What it draws**
- Bean heads (white, radial shade, crescent) and plum ink `#241726`.
- Pill torsos with a gradient, chin shadow and bottom occlusion. `FABRIC = False` (the default now) leaves out the
  weave, speckle grain and dashed hem, and the speckle on heads: their clothes and heads are smooth.
- Arms from the shoulder on the torso outline with ink-ball hands, and thick legs with feet.
- 17 faces (`face_lib2(name)`). We keep the names but draw the faces with `ricks_eyes.py` (section 4), because the generator's dot eyes and thin mouths are not their look.
- Talk frames (`talk_face`), hair (`make_hair`, `hair_front`, `hair_back`, `make_behind`), hats, glasses (`glasses_overlay`), teacher eyes and hair, and patterns (`make_pattern`).
  For hair use `ricks_eyes.hair` instead (section 3); the generator's caps and beanies (`make_hair("cap")`) are fine.

**Builds** (`M.BUILDS`), measured on Rick's full figures: the torso is a straight-sided pill about 0.7 of the head's width
and about one head tall, the legs about 1.1 head widths, about three head widths in all. `w` multiplies the base torso
width (0.82 of the head), so w .88 gives 0.72 of the head. The user called w .64 with longer legs "too thin" and "a bit
too tall".
- `regular` (w .88, h .94, legs .76), `stocky` (w .95, short), `chubby` (w 1.0, only for a story reason), `thin` (w .76, taller).
- Because everyone must be the same height, don't use `thin`. `make_cast.py` adds `slim` (w .78) for narrow people.

**A character** is a dict with these keys:
- `id`, `seed`, `face_dir` (+1 faces right, −1 left), `torso` (colour), `pants`, `build`, `scale`, `hat`, `behind` (hair behind the head)
- `torso_extra` (the clothes), `arms={"near": (elbow, hand), "far": (elbow, hand)}`, `leg_len`, `stride` (walking legs, optional)

For arms, x is in head widths from the centre, y is a fraction of torso height from the top, and negative y means raised. "near" is the arm on the facing side.

## 2. Clothes: `scripts/coats.py`
Each costume is a `torso_extra(cx, t, w, h, s)` function that returns SVG; the generator clips it to the torso and lays
its gradient and shadow over it, so the clothes take the body's shading.

**Their level of detail.** A normal plain shirt or jacket, plus the few things that say the JOB at a glance, so the
viewer knows who the person is: their traffic officer is a cap and a hi-vis vest with two bands; their soldiers are a
brim helmet and a tunic with pockets and an ammo belt; their sheriff is a campaign hat and a star. Job items are
welcome; decoration is not (no weave, stitching, pens in every pocket, pins, chains, name tags, cords).

**Use these** (the cast uses them):
| Function | What it gives |
|---|---|
| `plain_jacket(base, f, shirt, tie, btn, n_btn, mark, bag, lapel)` | Suit or uniform: shirt V, plain tie, a short row of buttons; lapels for suits (`lapel=False` for uniforms); `mark` = trainee leaf, `bag` = shoulder strap. |
| `plain_vest(shirt, f, vest)` | Shirt and tie under an open hi-vis vest with two silver bands. |
| `plain_tee(col, f, camera)` | Plain T-shirt with a round neck; `camera` hangs one on a strap (a tourist). |
| `plain_labcoat(f, shirt, tie, coat, lanyard)` | Lab coat: shirt V between lapels, one pocket with one pen, optional lanyard. |
| `plain_shirt(col, f, tie)` | Collar points and the button line, optional tie. |

The older busy costumes (`crew_jacket`, `platform_vest`, `tourist_hoodie`, `lab_coat`, `office_suit`, `shirt_plus`)
stay in the file for parts, but the user rejected that density: don't dress the cast with them.

**Parts for new costumes:** `shirt_v`, `lapels(edge_stitch=False)`, `button(holes=False)`, `pocket`, `belt`,
`beginner_mark`, `cord`, `id_card`, `radio`, `whistle`.

**Costume by job: pick the 1–3 signature items**
- Police / traffic: cap with badge, hi-vis vest or a badge and belt.
- Train crew: the cap below, a navy jacket with gold buttons, a tie.
- Soldier: brim helmet, pockets and a belt with pouches.
- Chef: white double-breasted jacket and a tall hat. Mechanic: overall bib and a wrench. Farmer: straw hat and overalls.
- Tourist: cap, plain tee, a camera. Scientist: white coat. Office: plain suit and tie.

## 3. Writing the cast: `scripts/make_cast.py`
Copy it and replace `CAST` (main characters) and `make_crowd` (extras). Point the output with environment variables:

```bash
CAST_OUT=<project>/public/<video>/chars CAST_MANIFEST=<project>/src/videos/<video>/sprites.json \
LINEUP=<scratch>/cast.png LINEUP2=<scratch>/crowd.png python3 -I make_cast.py
```
Ids on the command line (`python3 -I make_cast.py trainer x0`) rebuild only those people. `FACES_ONLY=1` redraws only the face
and hat layers and keeps every body already in the manifest: use it after a face change.

**Cast-entry keys** beyond the generator's:
- `poses`: from `POSE`. `seat_` + a pose gives the seated version.
- `faces`, plus `talk=True` for the talk frames and `extra_faces` for overlays such as sunglasses.
- `rest=(lid, brow_tilt)` (0 = the default resting lid, see section 4), `show` (the pose the lineup draws).
- No glasses, no white gloves: the user's rules. `acc` still draws an accessory on every face if a story ever needs one.

**Who is in it.** Men (their videos hardly have women). No bald heads: everyone has hair or a hat; older men get grey
hair with a side part.

**Hair: `R.hair(color, part=±1, style)`**, measured on their boss, the "Japan" guy and the office pair:
- A cap over the skull that comes down the temples to about eye level, ink outlined.
- The hairline has character: `sweep` (a fringe from high on one side to low on the other), `part` (two curtains
  splitting at a side part, with the part line drawn; the default for grey), `bowl` (a flat arc).
- A few long parallel strand bands following the flow: lighter on dark hair, darker on grey.
- Colours: black `#2a2430`, dark brown `#3e2c24`, brown `#6b4a32`, grey `#a39fae`.

**Hats sit ON TOP of the head** like their officer's cap: `rail_cap()` has a flared crown, a band with a gold cord, a
short dark peak and one big badge, with the brim above the brows so the face is clear. No hair shows under a cap.

**Hands** are plain black balls: no fingers (a point is the whole arm reaching out) and no gloves. Held props (phone,
clipboard) are drawn in `body_inner`, and the ball hand is redrawn over them.

**Never a hand over the face.** No facepalm, no hand fixing the cap, no chin stroke, and no layer drawn on top of the
face: the face does the acting, and the body helps with poses, squash, hops and leans (section 5).

**Poses** (`POSE` = (left arm, right arm) as screen sides):
- `rest`, `point`, `pointup`, `front`, `both_up`, `half_up`, `phone`, `clip`, `wheel`
- Acting: `point_h` (the arm on its way up to a point: play it a few frames before `point`), `cross` (arms folded,
  smug), `hips`, `shrug` (palms out, "what?"), `wave`, `present` (both hands out, "ta-da").
- Walking: `walk1`–`walk4` = contact, passing, contact, passing; the arms swing a little. The legs come from `STRIDE`:
  per pose, `(dx, lift)` in px for the near and far leg (dx moves the ankle the way he faces, lift raises the foot and
  bends the knee), passed to the generator as `stride`. Give walkers `poses=[...] + WALK`; the crowd has them.
- Add new ones as (elbow, hand) pairs. `arms_for` turns them into the generator's near/far for the facing direction.

**Same size**
- Everyone uses scale `S`.
- `same_height(c, seated)` sets `leg_len` so that torso + legs equals a regular figure's. Every head centre then lands at the same height: y 319.1 standing and 461.5 seated, in the base canvas (seated, the
  hip sits about half a standing leg up). `cards.ts` sets CARD_H 2.34 so a figure stands about 1.77 m in the 3D set.
- Check this in the manifest after every change. The heads must match within a pixel.
- Children, if a story needs them, are the one exception: a smaller scale, stated on purpose.

**Output** for each person:
- `<id>_body_<pose>.png`: the body with a blank face and no hat.
- `<id>_face_<kind>.png` and `<id>_hat.png` in a head-local box.
- Manifest entries with the head box and the head centre per body.
- Faces (all from ricks_eyes.py) include `blink` and, when `talk=True`, `talk_0..2`. `ALL_FACES` is the 17 library
  kinds plus the smile family (neutral, smile, happy, grin); the crowd gets a shorter list with the smile family in it.

**Accessories stay on in every reaction** (drawn into every face layer via `acc`), but the cast now has none.

## 4. Faces: `scripts/ricks_eyes.py`
Every face comes from `ricks_eyes.py` (the generator's dot eyes and thin mouths are not their look). Measured on their
close-ups (the office boss, the worker, the smirking white head); sizes are in head widths W.

**Eyes**
- Plain UPRIGHT black ovals, about 0.10 x 0.14 W, centres ±0.15 W from the face centre (`EX`). Never slanted.
- At rest a straight lid line cuts the top off (`REST_LID` 0.30): calm, a little unimpressed, like their adults.
- **Happy:** thick ∩ arcs about 0.16 W wide. **Shock:** white rings with a dot pupil. **Strain:** "> <", each
  chevron pointing in toward the nose (the user: "> <", not "< >"). **Blink:** short flat lines.
- **Grin (`cheek`):** the upright oval cut from below by a soft upward arc, as if the cheek pushed it up.

**Brows on EVERY face**
- Short THICK dark bars about 0.15 W wide, gently arched, level at rest, about one eye-height above the eye and just
  under the hairline.
- Feelings move them: angry drops the inner ends (with lidded eyes), worried lifts them, skeptical raises one,
  surprise lifts both a little (not into the fringe).
- On the strain face they are straight worried bars with a clear gap above the "> <" (`brows=(0.8, 0.024, 0.0)`);
  crowded against the chevrons they read as doubled and "cringe".

**Mouths: bold and SOLID BLACK**
- a wide thin crescent smile, thickest in the middle with tapered lifted ends
- closed smile wedges for the smile family: a small one (`smile`) and a wide thick one (`grin`)
- a thick flat dash, a small frown, a lopsided smirk, a small "o"
- a wide open D: solid black, no tongue and no teeth (the user: "rick clips… just have the black mouth")
- a tall black oval for a scream
- gritted teeth for nervous only: a tall white bar, two rows, four columns

**Not cute.** Features spread like an adult's (`EYE_Y` / `MOUTH_Y`); resting mouths deadpan or grumpy, a resting
smirk for one or two cheeky characters; smiles land on the key word.

**Mapping.** `R.face(kind, rest_lid, rest_tilt, mouth)`:
| Kind | Face |
|---|---|
| unimpressed / bored | lower flat lid, frown / dash |
| smirk | resting lid, one raised brow, smirk (the user's favourite) |
| suspicious | flat lid, one brow pressed down |
| oh / stunned / wow | open ovals or rings, brows up a little, "o" or open D |
| scream | rings, worried brows, tall black oval |
| yell / angry | lidded eyes, angry brows, open D / frown |
| nervous | "> <", straight worried brows, gritted teeth |
| content | arcs, crescent smile |
| giggle, laugh, big_laugh, blissful | arcs with black open mouths of growing size |
| lol | "> <" with an open mouth |
| neutral | resting lid, a short flat dash (whatever the resting mouth) |
| smile | lid lifted a little, brows up a touch, a small closed upturned wedge |
| grin | `cheek` eyes, brows up, a wide thick closed wedge |
| happy | eyes fully open, brows up, a small open black D |
| blink | flat lines and the resting mouth |

- `R.talk_face(R.talk_eyes(lid, tilt), state, mouth)`: 0 = the resting mouth, 1 = a small dark oval, 2 = an open D.
- Glasses and sunglasses exist (`R.glasses`, `R.sunglasses`) but the user said no glasses. The one exception is a
  story joke: the Japan rookie's `cool_*` faces put sunglasses over `smirk`, `grin` and `neutral` (`extra_faces`).

**The smile family**, calm to full: neutral → smile → grin, and happy. A face moves through these steps instead of
cutting from deadpan to a laugh (`acting.ts` plays `smile` between them, section 5). They suit listeners, crowds and warm
beats; the resting mouth still decides who is deadpan or grumpy.

**Teeth.** No toothy grins (`grin` is a closed black wedge); gritted teeth only for strain.

## 5. Acting: `scripts/acting.ts`
The face carries the performance and the body helps. Never a frozen face, never a hand over the face.
- **A face track per person per shot:** `faceAt([[frame, face], ...], f, seed)`; the last key at or before f wins.
  - Choose by line: skeptic `smirk` / `unimpressed`, reveal `oh` / `stunned`, panic `scream` / `nervous`, joy
    `happy` / `grin` / `big_laugh`, warmth `smile` / `content`.
  - Swap on the key word, 0–3 frames early. Listeners react too.
- **Faces change during a shot.** Everyone on screen, listeners and extras included, gets two to four keys a shot:
  happy → neutral → grin, bored → oh → suspicious, unimpressed → yell → smirk. One face held for a whole shot reads
  as a sticker.
- **In-between frames.** `faceAt` plays them on every change, so the face moves instead of cutting:
  - inside the smile family (neutral, smile, grin, happy, content, smirk) it passes through `smile` for 3 frames;
  - other changes close the eyes (`blink`) for 2 frames;
  - a change to or from a shut-eye face (content, giggle, laugh, big_laugh, blissful, lol) is a straight swap.
- **Blinks.** `blinking(f, seed)`: about every 1.5–2.5 s (40–75 frames apart), 3 frames shut, and about one in four
  a double blink (shut, open 2 frames, shut again). Give each person their own seed so nobody blinks together.
  Shut-eye faces don't blink.
- **Talk frames.** A `"talk"` key flaps `talk_0/1/2` in a loose pattern, a new mouth every 3–4 frames (`talk`).
  Only on quoted lines; the narrator's lines get no lip flap.
- **Body acting.** Multiply these into the card's `sq`, add them to `hop`, and lean with `roll`:
  - `facePop(track, f)`: a small squash (0.965) on every change of face, so the face "lands";
  - `squashAt(f, hit, sq0)`: a punchy squash and overshoot over about 10 frames on an action beat (sq0 0.88–0.94);
  - `hopAt(f, start, n, h)`: a little hop of joy or surprise (0.08 m over 7 frames);
  - a lean of a few degrees (`roll`) toward what they look at, or back in shock;
  - pose changes on contact frames, with `point_h` a few frames before `point`.
  - `{ face: faceAt(t, f, 1), sq: facePop(t, f) * squashAt(f, 20, 0.88), hop: hopAt(f, 18, 7, 0.08) }`

## 6. Walkers and crowds: `scripts/crowd.ts`
People go about their business around the story, but nobody appears or vanishes in view.
- **The cycle.** `walkerAt(w, f, cam)` returns the walker's card for frame f: `walk1`–`walk4` at 5 frames a pose (a
  20-frame stride), a 3 cm bob on the passing poses, a small side-to-side sway (`roll`), and `flip` set from the way
  he moves on screen, so he always faces where he goes.
- **The path.** `Walker = {who, x, z0, v, phase, faces, seed, bag}`: one straight line along the set's z at one
  speed `v` (m/s, about 1.3 for a normal walk), never stopping, turning or changing speed. Vary `phase` so walkers
  don't step in sync.
- **Never spawn in view.** Every walker exists for the whole shot. Start him beyond the frame edge, behind a pillar
  or a train, or far down the platform where he is small in the haze, and let him leave the same way. Check the
  shot's first and last frames: nobody pops in or out.
- **Faces.** The default track is `neutral` with blinks; give a few walkers a change (neutral → smile, a glance `oh`).
- **Suitcases.** `bag: "<colour>"` returns `bagAt`, a point 0.55 m behind him; place a `suitcase(col)` there every
  frame (a 3D case on wheels, shaded like the set).

## 7. In the 3D scene: `scripts/cards.ts`
- Each person is a camera-facing card. The body, face and hat layers are composed on a canvas, which is redrawn only when the (who, pose, face) key changes.
- `CARD_H = 2.34` m for the 1000 px canvas, so an adult is about 1.77 m to the top of the head and the head is about 0.6 m wide.
- A `Put` is who, pose, face and the feet position, plus `flip`, `sq` (squash), `hop` (m), `roll` (lean, rad) and `pool`.
- **Unlit.** Cards are `MeshBasicMaterial`, because the drawing carries its own shading. Don't light the cards; lighting them washes out the generator's shading.
- **Shadows.** Each card casts a real shadow from its silhouette (`customDepthMaterial` with `alphaTest 0.5`). For the toilet-frame look:
  - Enable `renderer.shadowMap` with PCFSoft.
  - Use one key light with `castShadow`, a 2048 map and radius about 3. Aim it from the camera side, up and to one side, so the shadow falls beside the figure on the wall behind.
  - Set `receiveShadow` on floors, walls and seats.
  - Keep walls 0.3–1.2 m behind seated or standing people, so the silhouette reads.
  - If the shadow is too dark, lift it with a blue hemisphere fill, never by turning the shadow off.
- **Placement.** Put cards on the floor marks at feet height. In story.ts, `head()` gives the head point the camera frames.
- **Facing.** `flip` mirrors a card to face the other way. Prefer drawing the right `face_dir`, so text on clothes reads correctly.

## 8. Showing the cast to the user
- Show a lineup sheet (`LINEUP`) and a crowd sheet (`LINEUP2`), rendered at roughly 2400–3000 px wide.
- Put their close-ups beside ours at the same size (a "Rick's Clips / Ours now" sheet): the user judges side by side.
- For new clothes, show coat close-ups. For faces, show a reaction sheet: rows of people, columns of reactions.
- For acting, show a strip of frames across a face change (the in-betweens) and a walker's four poses.
- At step 6, use `step_pair.py` with the old lineup in red and the new one in green.
