# The Rick's Clips look

This file describes the look as measured from ten Rick's Clips Shorts: 13,852 frames and 164 shots, from the ricks-clips-check research. The P-numbers are that research's pattern IDs. It also includes what the user has shown or told us. Where the two disagree, the user's frames win.

## The picture in one paragraph
Flat cartoon people stand inside a solid, lit 3D world:
- Their heads are big and round, and they are drawn with thick plum ink.
- Their bodies are shaded beans with richly detailed clothes.
- The world is painted, saturated and glossy, with no outlines.
- One warm key light makes soft shadows, and **the people's silhouettes fall on the floor and the walls behind them**.

The camera never stops: it drifts and pushes in. Joins are short dissolves. The picture is always busy with readable jokes: signs, labels, props.

## The two frames the user gave as targets
1. **Route 66 car.** A driver in a goggled cap sits in an old wooden car.
   - The head is big in frame and the car body fills the bottom third: a vehicle or set piece in the foreground frames the figure.
   - Behind is a soft, painted desert road and a blue sky with cumulus.
2. **Space-station toilet.** Three people sit on a bench.
   - Dark silhouette shadows of all three fall on the quilted wall behind them.
   - Polo shirts with patches, a "NEW GUY" name tag, a pencil in the mouth, a sticky note and a cup as props.
   - A "HEAD" sign and a screen on the wall.
   - The user said "like this", and then of our characters: "amazing… same look at shadow, shade, character bodies… love it".

## Figures
- **Head size.** The median head is 21.7% of the frame width; the largest head per shot is about 26.6% (most shots 21–35%) (P075).
  - Our first version had heads around 5–8% and the user said "not even close".
  - At least one head per shot should be this big. Wide shots are the exception, and even they stay short and low.
- **Proportions.** A figure is 2.6–4.7 heads tall (P177). Doors, seats, desks and vehicles are life-size relative to the body (P180).
- **Same size.** The user asked that every character be the same height. There is no tall build and no scaling for a "big" character; tell them apart by width, clothes and hats.
- **Drawing.**
  - The head is white and nearly round, with a slight crown point, a cheek bulge on the facing side and soft radial shading with a crescent shade at the lower back.
  - The ink is plum `#241726`, about 4.5% of head width, heavier on the shadow side.
  - No neck. No white highlight lines on heads or clothes.
- **Eyes and mouths.**
  - Eyes are plain upright black ovals, never slanted, with a flat lid line at rest; thick short brows on every face.
  - Feelings move the brows. Happy: arcs. Shock: white rings with a pupil. Strain: > <. Grin: the oval cut by the cheek.
  - Mouths are bold solid black shapes: a deadpan dash or a frown at rest; a smirk, smile, grin, "o" or open D as reactions.
  - Faces act: they change during every shot, through in-between frames, and blink every 1.5–2.5 s (characters.md §5).
  - **Not cute:** features are spread like an adult's (eyes on the head's middle line, mouth low) and resting faces are deadpan. The full spec is in characters.md §4.
- **Torso.**
  - A slim straight-sided pill, about 0.7 of the head wide, with a gradient (light upper-left, dark lower-right).
  - A soft shadow under the chin and occlusion at the bottom; smooth, no weave or speckle.
  - The generator draws all of this; never paint over it with flat fills.
- **Clothes.** Plain, every piece inked: a normal shirt or jacket plus the one to three items that say the job (a cap, a hi-vis vest, a badge). The user's last word on coats: "ricks detail on things isnt that detailed" (characters.md §2).
- **Arms and legs.**
  - Arms are thick ink lines from the shoulder edge of the torso, ending in plain round black ball hands: no fingers, no gloves.
  - No hand ever goes over the face; the face and the body (squash, hops, leans) do the acting.
  - Legs are thick lines in the trouser colour mixed with ink; each foot is the line bending forward. Walkers step through four poses.
- **Figure shadows.** The research found these mostly absent, but common in sunlit exteriors (P178). The user wants them, as in the toilet frame:
  - every figure card casts its silhouette onto the floor and onto any wall behind it;
  - shadows are soft-edged, dark blue-grey and never black.

## The world
- **No outlines.** Only figures and the things they hold or wear are inked (P066). An earlier plan to ink the world was dropped.
- **Shading.** Sets look like shaded 3D renders: perspective, gradients, speculars and glossy, volumetric props (P072).
- **Density.** Dense, readable sets with lettering jokes on signs, labels and screens (P067).
- **Painted materials.** Ballast, wood grain, tiles, bricks, quilted panels and carpets as soft painted textures, not photographs.
- **Focus.** Deep focus: the background stays readable (P181). Haze in the distance, glow around lamps.
- **Sky.** Saturated blue, white flat-bottomed cumulus, warmer near the horizon (P067).

## Light
- **One key light**, soft shadows, about 1–2 stops between lit and shadowed surfaces (P074).
- **Colour.** Highlights warm, shadows bluish (P073). Never pure black.
- **Mood by act.** Day or golden hour for the story; a darker, bluer look for the "you see" explanation; morning light for the ending.
- **Post.** Ambient occlusion → bloom → neutral tone mapping → FXAA → a light grade. Ambient occlusion gives the contact darkness under feet and furniture that makes the cards sit in the set.

## Camera and edit
- **Never still.** The camera is at rest only about 8% of the time (P029). Push-in is the default move in about 70% of shots (P031). Moves come in about one-second chains with eased starts and stops.
- **Angle.** Low and wide in most shots. Use a POV for key moments (a driver's seat, a hand on a lever).
- **Length.** 10–22 shots in 60 s. Joins are mostly 6-frame dissolves; hard cuts only for quoted lines or comic snaps.
- **Updates.** Camera and bodies update on every frame. No animation on twos.
- **Captions.**
  - One or two words, white with a black outline, just below the middle of the frame.
  - Keep heads and key props out of that band.
  - Captions are not part of the checker.

## Timing and sound (more in sound.md)
- 201–235 words a minute, 0.2 s pauses, length = the voice plus 0.04–0.52 s.
- −14 LUFS integrated, −1 dBTP.
- A continuous light score under the voice.
- Quiet effects on actions.

## What "close" means
Measured closeness is not enough. A bland build once passed 92% of the measured checks and still looked like another channel. Always put our frames beside the user's reference frames (`scripts/sbs_sheet.py`) and judge the drawing, sets and light by eye before saying it matches.
