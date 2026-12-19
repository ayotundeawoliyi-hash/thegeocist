# Ninja short: user notes (keep every note here)

- Make it like Rick's Clips: lighting, contrast, camera moves; characters blink, look left/right, jump, talk with moving mouths.
- Blink like normal people (every 2-4 s, quick), never 1 s on then 5 s off.
- No rounded/outlined "geometry" look on sets; real detail, old-Japan things a modern street does not have.
- Sky: real clouds drifting left like Rick's Clips.
- Keep our own (Dipper-style) characters and pipeline; take from the style kit only what is not weird.
- The two ninjas are partners, not rivals.
- At 3 AM the guards, servants and officials (8 of them) are half asleep; some sleep on the floor.
- When they fall over they look shocked, then snore.
- Snore sound: the user's uploaded "AUGHHH" clip, first 4 s only, quiet under the voice, on the fall.
- A valuable thing (the shogun's treasure) is the point the ninjas sneak toward; add more period things to the hall.
- Deliver 1080p + 4K. Be careful with credits: judge agents only if worth it.
- Sound (user, final): NO sound effects except the cup clink and the meme sound (the "AUGHHH" clip). Voice + those two only.
- Before building the film, the user wants the second-by-second plan (SHOTS.md) to approve.
- The shogun holds his fan only where he uses it (fanning on his seat, pointing on his line); no fan otherwise, never in bed.
- Meme "AUGHHH" sound only on the roof fall (34.9 s, the green ninja slips off the gate eave); not on the ninjas' snoring.
- "No errors": check every shot's stills before the full render.

## Acting rig (posable characters)
- Every figure is redrawn on every frame from a pose: chars/cast.py RIG (arms as elbow/hand offsets from the shoulder, feet, bob, lean, head tilt, spear/fan/cup/tray props, smear ghosts), chars/rig.py (pose library ARM, keys() with snap/back/out easing, walk/tiptoe/run/flail/shiver/breathe cycles, content-hashed PNG frames rendered by 4 Chromium workers), film/acting.py + plan.py card(act=...) per shot.
- Rules learned: hands crossing the body, touching the head or raised above the shoulder draw in front (else the hood/wings hide them); black hands vanish on the ninjas' black hood and mask, so ninja gestures stay away from the face; the shogun's fan exists only in shots 1 and 7.
