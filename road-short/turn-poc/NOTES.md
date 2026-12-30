# Round-character test (isolated, not used by the film yet)
What the reference does (30 fps, head locked to a fixed circle, positions read by eye, about 3 px):
- The head outline stays one circle. Ear muffs (66 deg) and lenses (+-17 deg) move as points on ONE sphere: 2.1 px rms error on an 84 px radius; lens widths follow the cosine.
- Two cheats: the ear muff fades in over 2 frames; the face art is swapped between frames 27 and 28 (hair band vanishes, brows and lids change).
- The body turns first, the head hangs back and catches up, he blinks on arrival, the camera is already pulling back.
What our film rig lacks: the face is one flat sticker (slides, squeezes, pops on at about 80 deg), no peak in profile, front and back art drawn apart (the strap crossed his back the wrong way), hands are pictures.
How this works: figure.js = 3D forms (elliptical rings) with ink lines placed by longitude and height, cut at the contour, inked again each frame at constant pen width. Shading stays with the viewer.
Arms, fingers, bag and boots are points in space. act.js = targets per joint, one spring per joint, stepping feet.
Run: node render.cjs sheet out.png | node render.cjs film OUTDIR 0 390
To do: moustache and glove cuff shapes in profile, cloth texture, other eight characters, drawing it onto a card in the 3D street.

## Flat faces + post office preview
- `faces.js` holds the approved expression drawings (from `chars/road_cast.py`) as points on the head. Moods are timed in `act.js` (`MD`, `close`). The user wants these flat drawings, not round eyeballs or ball shading.
- Post office set: `iceland-short/src/videos/drive/sets/rpost.ts`; the figure on a card: `sets/rround.ts`; stills: `dev/postfilm.tsx` (frame 0 with him, 3 empty front, 2 window).
- Preview: `BG=<folder with bg_wide.jpg, bg_close.jpg> node render.cjs film OUT 0 530`. The backdrop there is a still, so the sign does not move yet.
- To do: mouth in full profile, relaxed wrist when his left hand lifts, sign interaction in the live set.

## Sign scene (8 s, live 3D set)
- Acting + sign physics: `signscene.js`; scene + camera: `iceland-short/src/videos/drive/dev/signfilm.tsx`; quiet effects: `sign_sound.py`. About 3 s a frame at 1080p, four parts in parallel.
- Face: features are flat drawings pinned to a spot on the head (`sticker` in `figure.js`), flat fills, no shading on head, hair or cap. The user rejected anything that bends round the ball ("Face looks 3d").
- Reference camera, measured: bursts of 20-60 % zoom a second that ease out, sideways slides of 10-25 % of the width a second, then near rest. Ours: a spring chasing framings (`CK`), small tilts, a foreground object on the pull-back.
- `RoundMan.turn` redraws him from the camera's real angle; `RoundMan.local` + `grip` lock the hand to the sign.
- To do: open hands in the shrug look like fans; sign is cropped in the closest framing.
