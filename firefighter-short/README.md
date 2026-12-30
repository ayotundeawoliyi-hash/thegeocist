# The Firefighter Who Needed Someone Else to Breathe

A 66 second vertical Short (1080x1920, 30 fps, loops). Realistic 3D made in Blender with Python, no hand modelling and no image AI.

**Story (made up):** 1878. A firefighter's smoke helmet has no air tank. Every breath comes through a long hose from a kid who stomps on a bellows in the street. The kid is the only one who hears the roof crack, and there is no signal for that.

**The helmet is real.** Smoke helmets fed by a hose and foot bellows were used in the late 1800s. Pulls on the hose were the only signals. Sources used for the script:
- London Fire Brigade museum, history of breathing apparatus: https://www.london-fire.gov.uk/museum/history-and-stories/a-brief-history-of-our-breathing-apparatus
- Science Museum Group, smoke helmet kit with foot bellows and hose, about 1900: https://collection.sciencemuseumgroup.org.uk/objects/co45396
- 1878 Siebe Gorman "Spirelmo" smoke helmet: https://www.proantic.com/en/686745-1878-spirelmo-siebe-gorman-firefighter-smoke-helmet-steampunk.html

## How it is built
| File | What it does |
|---|---|
| `lib/core.py`, `kit.py`, `scene.py`, `sets.py`, `stage.py` | render settings, shape tools, people in the street, shared sets |
| `lib/rb.py`, `cast.py`, `wear.py`, `hair.py`, `hairlong.py`, `shoes.py`, `boot.py`, `helm.py` | the people: skin, sewn clothes, hair strands, old boots, smoke helmet |
| `lib/pose.py`, `act.py`, `moves.py` | bones, inverse kinematics, faces, walking, stomping, kneeling, grabbing |
| `lib/props.py`, `pump.py`, `street.py`, `ware.py`, `hall.py` | bellows, hose, slate, fire engine, street, warehouse, burning hall |
| `lib/fxp.py`, `fxsim.py`, `puffs.py` | fire, smoke and sparks |
| `shots_day.py`, `shots_party.py`, `shots_hall.py`, `shots_night.py` | every shot: acting and camera, timed to the voice |
| `film.py`, `renderall.sh`, `live.py` | render frames, look at single moments |
| `finish.py`, `plate.py`, `cap.py`, `join.py`, `thumb.py` | steady and grade the frames, smoke transition, captions, final file, thumbnail |
| `capsheet.py`, `fsheet.py`, `flick2.py` | contact sheets of raw and finished frames with captions, search for flicker |
| `sound/sfx_timeline.md`, `sound/src/*.py` | sound effects timeline, effects, music, mix |

The scripts expect the working folder at `/work/bl/fire` with the free models, textures, sounds and the recorded voice next to it. Those files are not in this repository.

## Credits
- Textures and models: Poly Haven and ambientCG (CC0)
- People: Microsoft Rocketbox avatars (MIT licence), extra parts MakeHuman / MPFB assets (CC0)
- Sounds: CC0 clips from freesound.org, VSCO 2 Community Edition orchestra (CC0)
- Fonts: Montserrat, Rye, Abril Fatface, Playfair Display, IM Fell, Schoolbell (SIL Open Font License / Apache 2.0)
