# Steamboat short: look notes from the user

## The ending: the Iron Queen's boiler explodes (66.3–67.4 s, the pause after "goes very quiet")

The user's reference frame (a Rick's Clips explosion) shows a worm's-eye camera on the ground looking straight up
through the blast:

- A thick ring of white-grey blast cloud rolls outward around the frame edges: top corners, both sides and a low
  bank along the bottom.
- In the middle there is clear blue sky with a small, hard white flash core.
- Long, soft white light rays fan out from the core to the edges, about 20 of them at different lengths.
- Small dark debris flies up and out across the sky, sparse and scattered (never a dot cluster). For us: rivets,
  plank bits, a stack crown and the IRON QUEEN name board spinning.
- Sandy ground or dust haze fills the bottom band.

Beats:
1. Wide shot of the silent Iron Queen, with one last hiss.
2. A 2-frame white flash.
3. The look-up shot: the ring expands past the frame edges over about 1 s, the rays grow, debris flies, and the
   camera shakes.
4. A dissolve to the next morning at the dock.

Sound: a very loud boom, then a high ringing tone, then near silence under "Next morning…".

## Cast

- The owner's mad line ("You put a hole in my boat?") uses Rick's purple boss: the face goes purple from the chin
  up, he has V brows and gritted white teeth, and steam puffs shoot out of his temples. He opens his mouth when he
  talks.
- Legs follow Rick's railroad cast: thin sticks, close at the hip, a soft knee, and check-mark feet (the heel on
  the ground, the foot tipping up and forward).
- Every character gets his own reaction in each shot. Faces are never all the same.

## Sets and props are built in code (three.js), not Blender
- `iceland-short/src/videos/steamboat/items.ts`: plug, Geocist Heating Co. boiler, gold, contract desk, telegraph, crate, coal, shovel, barrel.
- `iceland-short/src/videos/steamboat/world.ts`: the Little Wren on the river; the boiler stands OUTSIDE on the open foredeck.
- `iceland-short/src/videos/steamboat/dev/view.ts`: preview harness (bundle with esbuild, serve next to `tex/` = steamboat-short/blender/tex and `cards/`).
- The engineer's held plug (`tex/held_plug.png`) is the three.js plug rendered on black and on white and matted
  (alpha = 1 - (white - black) / 240); `sb_cards.HELD` pastes it into his fist (108 px tall, fist over the bottom third).
