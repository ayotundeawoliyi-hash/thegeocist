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
