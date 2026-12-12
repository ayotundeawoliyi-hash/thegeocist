# Characters

The user's verdict on this cast was: "characters are amazing… same look at shadow, shade, character bodies… love it". Keep exactly this construction: draw only with the generator, add clothes with the kit, use one height for everyone, and make cards that cast shadows.

## 1. The generator: `scripts/make_characters.py`
This is the user's own ricks-clips generator from their 3D-video project. Don't edit it; extend it from outside, the way `make_cast.py` does.

**What it draws**
- Bean heads (white, radial shade, crescent) and plum ink `#241726`.
- Barrel torsos with gradient, weave, speckle, chin shadow, dashed hem and bottom occlusion.
- Arms from the shoulder on the torso outline with ink-ball hands, and thick legs with feet.
- 17 faces (`face_lib2(name)`). We keep the names but draw the faces with `ricks_eyes.py` (section 4), because the generator's dot eyes and thin mouths are not their look.
- Talk frames (`talk_face`), hair (`make_hair`, `hair_front`, `hair_back`, `make_behind`), hats, glasses (`glasses_overlay`), teacher eyes and hair, and patterns (`make_pattern`).

**Builds** (`M.BUILDS`): `regular` (1/1/1), `chubby` (wide belly), `stocky` (broad, short torso), `thin` (narrow and a head taller).
- Because everyone must be the same height, don't use `thin`.
- `make_cast.py` adds `slim` (w .70, h 1.04, legs 1.0) for narrow people.

**A character** is a dict with these keys:
- `id`, `seed`, `face_dir` (+1 faces right, −1 left), `torso` (colour), `pants`, `build`, `scale`, `hat`, `behind` (hair behind the head)
- `torso_extra` (the clothes), `arms={"near": (elbow, hand), "far": (elbow, hand)}`, `leg_len`

For arms, x is in head widths from the centre, y is a fraction of torso height from the top, and negative y means raised. "near" is the arm on the facing side.

## 2. Clothes: `scripts/coats.py`
The clothes are our own, but built the generator's way. Each costume is a `torso_extra(cx, t, w, h, s)` function that returns SVG. The generator clips it to the bean torso, then lays its own gradient, shadow, hem, speckle and weave on top. So the clothes take the same shading as the body, and that is why they look like they belong.

**Ready-made costumes**
| Function | What it gives |
|---|---|
| `crew_jacket(base, f, ...)` | Uniform jacket. Shirt and tie (striped), buttons, epaulettes with stripes, lapels, wing pin, chest item (pen/notebook), pocket-watch chain, trainee leaf mark, lanyard, whistle cord, bag strap, belly. |
| `platform_vest(shirt, f)` | Hi-vis vest with silver bands, radio, whistle cord, armband. |
| `tourist_hoodie(col, f)` | Hood rim, drawstrings, print, kangaroo pocket, ribbed waistband, ice-cream drip, backpack straps and clip, flag pin. |
| `lab_coat(f, shirt, tie, ...)` | Lapels, pens, lanyard and ID card, stain, lower pockets with items (ruler, paper, notebook, pencil). |
| `office_suit(col, f, ...)` | Suit with tie, pocket square, buttons. |
| `shirt_plus(pattern, col, f, pen, lanyard)` | A patterned shirt with optional pen and lanyard. |

**Parts for new costumes**
- `pocket` (flap, button, welt, tilt, item), `shirt_v`, `lapels`, `epaulette`, `belt`
- `name_tag`, `wing_pin`, `beginner_mark`, `flag_pin`, `cord`, `chain`, `id_card`, `radio`
- `creases`, `side_seams`, `stain`, `stitch`, `button`
- items: `pens`, `pencil`, `notebook`, `ruler`, `folded_paper`, `whistle`

**Density rule.** A main character's coat should have at least 8–12 distinct elements, and a crowd member's 2–4. Put things in pockets.
- Pockets are placed from the torso centre (`cx + side*w*0.25 - pw/2`), so they stay inside the bean.
- `f` is the facing direction: details shift toward the facing side.

**Costume ideas by job**
- **Polo shirt with patches.** Patches, a name tag ("NEW GUY"), a pen. Prop: a pencil in the mouth.
- **Mechanic.** Overall bib, rag in the pocket, wrench, oil stains.
- **Chef.** Double-breasted buttons, towel, thermometer pen.
- **Police.** Badge, radio, belt, cuffs.
- **Pilot.** Wings, stripes, lanyard.
- **Farmer.** Overalls with buckles, patch, wheat stalk.

Write each new costume as a function in coats.py, reusing the parts.

## 3. Writing the cast: `scripts/make_cast.py`
Copy it and replace `CAST` (main characters) and `make_crowd` (extras). Point the output with environment variables:

```bash
CAST_OUT=<project>/public/<video>/chars CAST_MANIFEST=<project>/src/videos/<video>/sprites.json \
LINEUP=<scratch>/cast.png LINEUP2=<scratch>/crowd.png python3 -I make_cast.py
```

**Cast-entry keys** beyond the generator's:
- `poses`: from `POSE`. `seat_` + a pose gives the seated version.
- `faces`, plus `talk=True` for the talk frames and `extra_faces` for overlays such as sunglasses.
- `rest=(lid, brow_tilt)` (their resting eyes, see section 4), `acc` (an accessory drawn on every face: `R.glasses`, a moustache), `gloves`.

**Poses** (`POSE` = (left arm, right arm) as screen sides):
- `rest`, `point`, `pointup`, `front`, `both_up`, `half_up`, `phone`, `clip`, `wheel`
- Add new ones as (elbow, hand) pairs. `arms_for` turns them into the generator's near/far for the facing direction.

**Same size**
- Everyone uses scale `S`.
- `same_height(c, seated)` sets `leg_len` so that torso + legs equals a regular figure's. Every head centre then lands at the same height: y 212.4 standing and 429.8 seated, in the base canvas.
- Check this in the manifest after every change. The heads must match within a pixel.
- Children, if a story needs them, are the one exception: a smaller scale, stated on purpose.

**Output** for each person:
- `<id>_body_<pose>.png`: the body with a blank face and no hat.
- `<id>_face_<kind>.png` and `<id>_hat.png` in a head-local box.
- Manifest entries with the head box and the head centre per body.
- Faces (all from ricks_eyes.py) include `blink` and, when `talk=True`, `talk_0..2`.

**Accessories stay on in every reaction.** Glasses, moustaches and sunglasses are drawn into every face layer via `acc` / overlays.

## 4. Faces: `scripts/ricks_eyes.py` (their eyes and mouths)
The generator's own faces have small dot eyes and thin mouths. Rick's Clips faces do not, and the user pointed straight at the eyes and mouths ("see eyes on rick clips", "look at eyes and mouth"). So every face comes from `ricks_eyes.py`. It was measured on close-ups from their Japan office Short and checked against the user's crops.

**Not cute.** The user said: "u make it cute i dont want it cute". Two things made our first faces cute:
- **Features bunched low on the big round head.** That is a baby face. Theirs are spread like an adult's:
  - eyes on the head's middle line
  - brows about a tenth of the head width above the lids
  - mouth about 0.2 of the head height below the eyes
  - `EYE_Y` / `MOUTH_Y` in ricks_eyes.py hold this; don't move the features back down.
- **A friendly smile on everyone at rest.** Their adults rest deadpan or grumpy: heavy lids (0.35–0.55) and a flat dash or a small frown (`mouth="flat"` / `"frown"`). Give a resting smirk to only one or two cheeky characters. Smiles belong to reactions, on the key word.
- Under a cap brim the brows may hide. That is how their capped characters look too.

**Eyes**
- A solid dark oval, about 0.07 x 0.13 of the head width, with no highlight.
- The oval hangs under a **thick lid line** that reaches further out than in and dips at the outer end.
- Their usual resting look is **half-lidded**: lid about 0.3, so the visible eye is a "D" hanging from the lid. Lid 0.5–0.6 reads as bored or unimpressed; lid 0 is wide awake.
- Eye centres sit ±0.125 head widths from the face centre, a little below the generator's eye line, so the brows clear a cap brim.

**Brows**
- Heavy rounded bars, about a tenth of the head width above the lid.
- Tilt them for mood: inner end down for stern or angry, inner end up for worried. A single raised brow means skeptical.

**Mouths: filled dark shapes, never thin lines**
- a thick flat dash (deadpan, the usual resting mouth)
- a lopsided **half-smirk**: a crescent with the facing-side end curled up
- a crescent smile
- a small upside-down crescent frown
- a small "o"
- an open D with a tongue

**Happy, shocked, strained**
- Happy closes the eyes into thick ∩ arcs.
- Shock opens them into white rings with a small pupil.
- Strain is > < with gritted teeth.

**Mapping.** `R.face(kind, rest_lid, rest_tilt)` maps the library names:
| Kind | Face |
|---|---|
| unimpressed | heavy lids, frown |
| bored | lower lids, flat mouth |
| smirk | odd brow, curled mouth |
| suspicious | low lids, one brow down and one up |
| oh | open eyes, "o" |
| stunned | rings, small "o" |
| wow | rings, open D |
| scream | rings, worried brows, tall open mouth |
| yell | angry brows, open D |
| nervous | > < with gritted teeth |
| content | ∩ arcs, crescent |
| giggle, laugh, big_laugh, blissful | ∩ arcs with open mouths of growing size |
| lol | > < with an open mouth |
| blink | closed lines |
| neutral | resting eyes and resting mouth |

- `R.talk_face(R.talk_eyes(lid, tilt), state, mouth)` gives the talk frames: 0 = the resting mouth, 1 = a small dark oval, 2 = an open D.
- `R.glasses` and `R.sunglasses` sit on the same eye line and are sized to these eyes. Never use the generator's `glasses_overlay` with these eyes: the eyes would poke out.

**Rest per character.** Each cast entry has `rest=(lid, brow_tilt)` and `mouth="flat" | "frown" | "smirk"`, which give every person their own resting look. They are reused in all their reactions, blinks and talk frames (`talk_0` is the resting mouth). For example:
- stern trainer: (0.45, −0.5), frown
- deadpan rookie: (0.36, 0), flat
- grumpy guard: (0.42, −0.45), frown
- cheeky tourist: (0.3, 0.1), smirk

Give crowd members varied rests, mostly flat or frown.

**Teeth.** The user once rejected toothy grins, so smiles have no teeth. Gritted teeth are used only for strain (`nervous`). If the user asks for their closed-eye toothy grin, add it as its own kind and use it only where asked.

## 5. Acting
- **Choose a face per line.** Use the face that fits the line:
  - skeptic: `smirk` / `unimpressed`
  - reveal: `oh` / `stunned`
  - panic: `scream` / `nervous`
  - joy: `big_laugh` / `content`
- **When to swap.** On the key word, 0–3 frames early. Listeners react too.
- **Talk frames.** Only on quoted lines; the narrator's lines get no lip flap.
  - Cycle loosely (0-2-1-2-0-1) every 3–4 frames on the loud syllables, and hold `talk_0` in pauses.
- **Blinks.** A blink every 0.5–2 s lasts 3–4 frames, using the `blink` layer.
- **Body acting.** Pose changes on contact frames, a 2–4% squash or stretch on impact, a small hop of joy, and a slight breathing sway.

## 6. In the 3D scene: `scripts/cards.ts`
- Each person is a camera-facing card. The body, face and hat layers are composed on a canvas, which is redrawn only when the (who, pose, face) key changes.
- `CARD_H = 2.05` m for the 1000 px canvas, so an adult is about 1.78 m to the top of the head and the head is about 0.5 m wide.
- **Unlit.** Cards are `MeshBasicMaterial`, because the drawing carries its own shading. Don't light the cards; lighting them washes out the generator's shading.
- **Shadows.** Each card casts a real shadow from its silhouette (`customDepthMaterial` with `alphaTest 0.5`). For the toilet-frame look:
  - Enable `renderer.shadowMap` with PCFSoft.
  - Use one key light with `castShadow`, a 2048 map and radius about 3. Aim it from the camera side, up and to one side, so the shadow falls beside the figure on the wall behind.
  - Set `receiveShadow` on floors, walls and seats.
  - Keep walls 0.3–1.2 m behind seated or standing people, so the silhouette reads.
  - If the shadow is too dark, lift it with a blue hemisphere fill, never by turning the shadow off.
- **Placement.** Put cards on the floor marks at feet height. In story.ts, `head()` gives the head point the camera frames.
- **Facing.** `flip` mirrors a card to face the other way. Prefer drawing the right `face_dir`, so text on clothes reads correctly.

## 7. Showing the cast to the user
- Show a lineup sheet (`LINEUP`) and a crowd sheet (`LINEUP2`), rendered at roughly 2400–3000 px wide.
- For new clothes, show coat close-ups. For faces, show a reaction sheet: rows of people, columns of reactions.
- At step 6, use `step_pair.py` with the old lineup in red and the new one in green.
