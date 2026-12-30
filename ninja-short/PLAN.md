# Ninja short: plan to reach the Rick's Clips look

Script: "Why Ninjas Only Attacked at 3 AM" (212 words, awaiting the Puck voice upload).
Targets: `ref/RICK_LOOK.md`, `ref/rick_targets.json`, `ref/jar_targets.json`. Judge by eye beside the reference frames, not by the numbers alone.

## What is wrong now (hall v3, prison v2)
Shapes and colours are there, but the light is flat. Every surface is evenly lit, colours are at full saturation edge to edge,
and nothing sits in shade. Rick's rooms are mostly soft shadow with pools of light.

## Step 1: light and shade (the biggest gap; do this first, on the hall, then reuse in every set)
The render harness (`steamboat/dev/partview.ts`, `kit/light.ts`) has no post effects at all. Add a post chain
(three `EffectComposer`; passes are in `node_modules/three/examples/jsm/postprocessing`):
1. **Contact shade (GTAOPass)**: dark soft shade where things meet: pillar feet, under trays and cushions, ceiling coffers, wall corners.
2. **Glow (UnrealBloomPass)**: lanterns, candles, torches, the moon and sunlit paper bleed light. Threshold high so only lights glow.
3. **Soft background (BokehPass)**: medium and close shots blur the set behind the character; wides stay sharp.
4. **Grade**: vignette (darker corners), shadows tinted plum (#2d0a1a day, #221737 night), slight warm lift in highlights.
Then relight, with fewer and stronger sources:
- Day hall: one low sun through the paper doors as the only strong light; fill low (sky 0.35) so the far side and ceiling fall into
  plum shade; sun stripes cross the runner; faint dusty light shafts (`beam()` from barings/real.ts) from each door.
- Lanterns and candles each light a small warm pool with falloff, not the whole room.
- Night hall and prison: blue moon key, warm small pools, the rest dark violet (never black: near-black under 5 %).
- Soft shadows: PCFSoft or larger `shadow.radius`, shadow map 4096 on the key.

## Step 2: surfaces that take the light
- Less flat colour: add painted wear and gradient to big areas (runner, pillars, floor boards darker toward the walls, stone stains,
  moss and cracks in the prison wall). Use roughness and normal maps (`tex()` in barings/real.ts) so light rakes across them.
- Gloss where Rick has it: lacquer pillars and floor boards get a soft reflection streak (low roughness + env map 0.3).
- Prison: darker cooler wood, wall stains, a row of cells down a corridor for depth, puddle reflecting the torch.

## Step 3: characters (after the user approves one hall still and one prison still)
Draw with `dipper-short/chars2d/mstyle.py` (the approved look: bell body, round white head, thick ink, black ball hands, soft painted
shading, 3D-looking boots). Men only, brows on every face, nothing covering the face. New file `ninja-short/chars/cast.py`:
- **ninja** (hero, one of a pair): dark indigo suit, hood pushed back off the face, red sash, straw sandals; sleepy and yawn faces.
- **shogun**: wide gold-and-black robe with crest, topknot, small moustache, fan; laugh and shock faces.
- **guards x3** (different builds): lamellar chest, spear, tea cup pose; drooping-eyes and asleep faces.
- **servants x2**: plain blue and brown robes, tea tray pose, bowed pose.
- **second ninja** (the hero's partner, they work together; no rival): shorter and rounder, dark green suit, different hair and brows.
Each: rest/blink/talk, moods, head turns l/r, 2 to 3 arm poses. Send a lineup picture before building shots.
Characters get the same light as the set: rim light on the lit side, ground contact shadow, warm tint near lanterns.

## Step 4: remaining sets
Castle wall and gate at night (moon, pines, roof tiles), roof ridge where the ninja waits, corridor to the shogun's door,
shogun's bedroom (morning). Same light rules.

## Step 5: film
Shot plan to the voice timings; camera glides only (no shake, never rests, slow push-ins); dissolves and follow-the-object
transitions; acting from poses and faces. Stills for approval, then render 1080x1920 at 30 fps plus 4K upscale.

## Order and checkpoints
1 hall light test still (before/after) -> user OK -> 2 surfaces + prison -> user OK -> 3 lineup -> user OK -> 4 -> 5.
