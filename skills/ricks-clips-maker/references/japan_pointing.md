# First job: "Why Japanese Train Drivers Point at Nothing"

## Status
| Step | State |
|---|---|
| 1 Story | Done: the script below |
| 2 First version | Grey stills exist, and the user called them "not even close" (tiny people, cameras inside walls). Redo it with the rules in look.md. |
| 3 Camera | Cameras need rebuilding for big heads (21–35% of frame width) and foreground set pieces |
| 4 Voice | Done: Michael, 59.9 s, timings in `iceland-short/src/videos/pointing/timing.ts` |
| 5 Action | The shot plan below; key words in `EV` |
| 6 Characters | **Approved** ("characters are amazing"). Same size, detailed coats; faces with straight upright oval eyes and filled mouths (characters.md §4). |
| 7–13 | To do |

## Files
- Voice: `pointing-short/voice/` (lines.txt, words.json, voice_raw_lines.json, captions.json and the timing scripts).
- Cast: `pointing-short/chars/` (make_pointing.py = this skill's make_cast.py with the Japan paths, coats.py, ricks_eyes.py, make_characters.py).
- Video: `iceland-short/src/videos/pointing/`:
  - story.ts: 18 shots, marks, cameras
  - cards.ts, paint.ts, sprites.ts/json
  - Pointing.tsx, dev/
- **world.ts still imports the deleted `./cast` and `cast2d`.** Switch it to `cards.ts` (`Cards`, `loadCards`, `MAN`) before the next render.
- **sets.ts** holds the old small cab, station and lab. Replace them with the sets below.

## Script (lines.txt; N narrator, T trainer, D you)
```
N|In Japan, train drivers yell at things that can't hear them, and it's the smartest thing on the train.
N|Imagine it's your first day driving a train in Tokyo.
N|Your trainer squeezes in next to you, white gloves, perfect hat, and points at a green light.
T|Signal, green!
N|Nobody answers. It's just you two.
N|Then he points at the speed dial.
T|Speed, sixty!
N|The clock.
T|On time!
N|An empty platform.
T|Platform, clear!
N|And you're thinking, wait, is he okay?
N|At first, it's kind of funny. Then you notice everyone does it. The conductor at the back. Even the guy on the platform points down the track like he's seen a ghost.
N|So when he hands you the controls, you don't point. You just look. Way cooler.
N|Then, at the next station, you sail right past the stop line. Two hundred passengers watch their platform roll away.
N|You looked right at it. You just didn't see it.
N|You see, when you just look, your brain runs on autopilot. But when you point, say it, and hear it, your eyes, hands, mouth and ears all have to agree.
N|Japanese researchers tested it, and mistakes dropped by about eighty-five percent.
N|So the next morning, you point at the signal.
D|Signal, green!
N|And on the platform, a tourist films the weird guy yelling at things that can't hear him.
```

## Cast (all the same height; resting mouths in brackets)
| id | Who | Build and clothes |
|---|---|---|
| trainer | stern veteran (frown), white gloves, moustache, grey tufts | chubby; navy crew jacket with pen, pocket-watch chain, gold rail cap with chin cord |
| rook | you, the new driver (deadpan), white gloves | regular; blue jacket, red striped tie, silver buttons and epaulettes, notebook, green-yellow beginner leaf; sunglasses faces `cool_*` for "way cooler" |
| cond | conductor at the back (glasses) | slim; jacket with stripe, whistle cord, bag strap |
| guard | platform guard (frown) | stocky; hi-vis vest, radio, whistle, armband |
| tourist | films the ending (phone pose) | regular; orange hoodie with a Fuji print, backpack, green cap |
| res1, res2 | researchers (glasses / bob hair) | lab coats with pens, rulers, lanyard, stain; clipboards |
| x00–x13 | passengers | office suits and patterned shirts |

## Sets (to build: dense, painted, life-size, cutaway)
1. **Bullet-train cab (cutaway).** One side wall removed, so the camera stands outside and sees the two drivers big.
   - Inside: a desk of dials (a big speed dial at 60), a pocket-watch holder, levers, a stack of manuals and a bento.
   - A wide windshield with the line ahead: signals (green lamps), the Tokyo skyline streaming past.
   - The cab nose shell fills the bottom of the frame in low shots, like the Route 66 car.
   - The key light comes through the side, so the drivers' silhouettes fall on the back wall.
2. **Shinkansen platform.**
   - Painted tiles with the yellow tactile line, numbered stop marks (the "stop line" joke), a station-name board with joke lettering, vending machines, benches and queue markings.
   - A lofted white nose train (blue stripe) that pulls in and sails past.
   - Crowds of passengers.
   - Morning, day and golden light.
3. **Research lab.**
   - Green-brick walls (as in the Rick's Clips office Short), a bar chart showing −85%, a test cab rig, clipboards and coffee mugs.
   - A blue night look for the "you see" explanation.

## Shot plan (story.ts SHOTS; key words in EV)
| # | Line | Shot and action |
|---|---|---|
| 1 | hook | The trainer snaps a point at the green signal; push in to him on "smartest" |
| 2 | Imagine… Tokyo | Crane down from the skyline to you on the platform |
| 3 | squeezes in | Two-shot in the cab; gloves, hat, point |
| 4 | "Signal, green!" | Hard cut, trainer close, signal over the shoulder |
| 5 | Nobody answers | From the track, two men in the tiny cab |
| 6 | dial / clock | Long take at the desk: "Speed, sixty!", the watch, "On time!" |
| 7–8 | empty platform / "Platform, clear!" | The platform ahead, then a hard cut on the yell |
| 9 | is he okay? | Your `nervous` face |
| 10 | everyone does it | Conductor, guard, the "ghost" point (long take) |
| 11 | you just look | Sunglasses (`cool_smirk`), arms crossed |
| 12 | sail past | Train overshoots the stop line; 200 `stunned` faces |
| 13 | looked right at it | Your `stunned` face, the line behind |
| 14 | you see… autopilot | Night-blue cab; eyes, hands, mouth, ears |
| 15 | researchers | Lab, chart −85% |
| 16–17 | next morning / "Signal, green!" | Your first proud point (hard cut) |
| 18 | tourist films | The tourist `giggle`s at you through the phone; a settled last picture |

## Lessons so far
- **Heads and cameras.** Small heads and cameras inside walls made the first version "not even close". Frame heads big, cut away walls, and keep a foreground set piece.
- **Skills.** Use the user's own skills, invoked through the Skill tool (ricks-clips-check, this one). The user was annoyed when a skill they had given was not used.
- **Faces.** Plain upright oval eyes, straight with no slanted lids, and filled dark mouths. Not cute: no baby-face placement and no smiles at rest (characters.md §4).
- **Size.** Everyone is the same height.
