# The Country Whose Coach Was a Dentist

An original 71.5 s vertical cartoon short about Iceland at Euro 2016. It uses the "2D characters in a colourful 3D world" pipeline from the `cartoon-3d-short` skill: three.js inside Remotion, ink outlines, lens blur, a colour grade, and a synthesized score and SFX.

## Layout
| Path | What |
|---|---|
| `SCRIPT.md` | Facts with sources, the voiceover text, the rules kept |
| `voice/words.json` | Word timings of the voiceover (Whisper small, sentence onsets checked against the waveform) |
| `src/videos/iceland/story.ts` | Shots, story events (`EV`), ball flights, scoreboard states, camera keys, kicks, DOF |
| `src/videos/iceland/places.ts` | Stadium, village (plus the rising city and the painted mountain panorama), clinic, Eurovision stage, press room |
| `src/videos/iceland/cast.ts` | Every character per shot, plus confetti, sparkles, banknotes and flashes |
| `src/videos/iceland/toon.ts` | Character drawing: football kits, dentist coat, head mirror, viking helmets, back views, sheep |
| `src/videos/iceland/art.ts` | Painted textures: pitch, crowds, flags, scoreboard, newspaper, panorama |
| `src/videos/iceland/world.ts` | Per-frame posing: sky, fog per place, sun per shot, dynamic set pieces, the cast |
| `src/videos/iceland/Iceland.tsx` | Composition and post chain: ink, `LensPass`, bloom, tone map, grade, FXAA |
| `audio/iceland_audio.py` | Score, SFX event table and mix. Writes `mix.wav` and the stems; `cues.md` lists every cue |

## Run
```bash
npm install
```
```bash
cp voice/voice.wav public/voice.wav
```
```bash
node scripts/stills.mjs IcelandShort out/stills/x_ 50,700,1702 0.5
```
```bash
python3 audio/iceland_audio.py
```
```bash
node scripts/render.mjs IcelandShort out/final/video.mp4 1 1
```
```bash
ffmpeg -i out/final/video.mp4 -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -shortest out/final/iceland_short.mp4
```

The scripts use the pre-installed headless Chromium with software GL (`gl: "swangle"`).

## Notes from this build (software GL, no GPU)
- MSAA costs about 2× in software GL, and 1 sample costs the same as 4. The composer runs without MSAA, and a final FXAA pass smooths the edges.
- Without MSAA, the template's two-stage lens blur (two depth-reading EffectPasses) formed a GL feedback loop and the frame came out blank. `LensPass` in `lensblur.ts` runs both stages in its own render targets. It uses about half the template's taps, for speed.
- FXAA merged into the same EffectPass as the grade broke the vignette (a large ellipse in the frame), so it now runs as its own EffectPass.
- 3D mountain cones about 1 km away rendered as a triangle mosaic, so the mountains are a painted panorama on an open cylinder.
- The stands, roofs and floodlights cast no shadows; otherwise a low golden sun darkens the whole pitch.
- Speed: about 3 s per frame at 1080×1920 (4 CPUs). The full film takes about 1.8 h.
