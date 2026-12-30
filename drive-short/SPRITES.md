# Sprite contract (the character builder makes EXACTLY these names; set builders use only these)

Format: `<id>_<pose>_<face>.png` in `iceland-short/public/drive/chars/`. People are 600x1000 with feet at y=955. Riders and animals are 1500x1000 with hooves/feet at y=955, facing RIGHT (flip the card to face left).
`src/videos/drive/sprites.ts` lists every name. The builder may add extra sprites, but every name below must exist.

Faces: `content` (relaxed, small smile), `oh` (round mouth), `nervous` (wobbly mouth, sweat drop), `suspicious` (narrowed eyes, one brow), `stunned` (wide eyes, flat mouth), `smirk`, `yell`, `angry` (V brows, open shouting mouth), `grin` (closed big smile, no teeth), `wow`, `big_laugh`, `unimpressed`.

## The hero: `tourist` (Texan)
Stocky. Wide brown cowboy hat (curled brim, pinched crown, dark band). Light-blue western shirt with pearl snaps, a bolo tie and a big belt buckle. Jeans and brown boots.
- `tourist_{rest,walk1,walk2,reach,shrug,point,drive}_{content,oh,nervous,suspicious,stunned,smirk,yell,angry,grin,wow}`
  - `walk1` and `walk2` are a 2-frame stride.
  - `reach` has the near arm out forward at hip-chest height, as if grabbing a door handle.
  - `shrug` has both arms out with palms up.
  - `drive` has both arms forward at chest height (for a card seen through a car window).
- `tourist_purple_{rest,shrug,drive,fist}_{angry,yell}`: SAME character with a PURPLE face (`skin="#9a4fd0"`) and steam puffs from the head. `fist` has one fist raised and shaking.

## The other crash driver: `driver2`
Regular build. Red trucker cap. Green plaid shirt. Jeans.
- `driver2_{drive,rest}_{content,oh,stunned}`
- `driver2_purple_{rest,shrug,drive,fist}_{angry,yell}`: purple face and steam, like the tourist's purple set.

## London
- `londoner_{rest,jump,point}_{stunned,unimpressed,oh,suspicious}`: thin, black bowler hat, grey suit, black umbrella. `jump` = recoiling, arms up, one foot off the ground.
- `worker1`, `worker2`, `worker3`: UK road workers in orange hi-vis vests and white hard hats; mixed builds.
  - `worker{1,2,3}_{rest,carry,wrench}_{nervous,stunned,oh}`
  - `carry` = holding a sign/board above the head with both hands.
  - `wrench` = holding a spanner.

## Abroad
- `rickshaw_{drive,rest}_{big_laugh,content}`: khaki shirt, dark hair.
- `salary_{rest,drive}_{content,oh}`: white shirt, navy tie, neat dark hair.
- `aussie_{rest,drive}_{content,grin}`: wide khaki bush hat, khaki shirt.
- `kangaroo_{a,b}`: 1500x1000, side view, a 2-frame hop.

## History
- `knight1_ride_{a,b}_{smirk,suspicious}`: 1500x1000. A knight riding a horse; a/b = gallop frames.
  - Rounded steel helmet with a nose guard (face visible), white tabard with a red cross.
  - The rider faces right, with the sword raised in the hand nearest the viewer (it must be clearly visible).
  - Grey horse with a red/white caparison.
- `knight2_ride_{a,b}_{smirk,suspicious}`: blue tabard with a yellow lion, brown horse with a blue caparison, sword visible.
- `wagoner_ride_{a,b}_{content,smirk}`: a stocky wagon driver (wide leather hat, suspenders, whip) riding a brown draft horse in harness.
- `horse_{a,b}`: a brown draft horse in harness with collar and traces, no rider, 2 walk/trot frames.
- `general_{rest,push,point}_{smirk,grin,suspicious}`: a short cartoon general with a black two-point hat, navy coat, gold epaulettes, white sash and one hand tucked in the coat (rest). `push` = both arms forward, pushing.

## Islands
- `samoan_{rest,drive,wave}_{big_laugh,wow,grin,content}`: bright floral shirt (red hibiscus on teal), dark curly hair.

## Crowd / extras (mixed builds, clothes, hats; varied faces baked in)
- `crowd_00` … `crowd_23`: standing at rest.
- `crowd_00_drive` … `crowd_11_drive`: the same people in the drive pose (for drivers in cars).
