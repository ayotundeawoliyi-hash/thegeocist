# Drive short: next session

Done, needs a v2 render:
- [x] Softer dusk palette for London/roads (0-19 s)
- [x] Higher overhead wagon camera (about 38 s)
- [x] Tourist seated in the passenger seat for "no steering wheel" (60.3 s)
- [x] Changed sections re-rendering to scratchpad/drv/render2. Splice into render/video.mp4, then re-mux with drive-short/audio/mix.wav.

To do:
- [ ] Money bags (fortune, 44.5-48.2 s): the new code drops 6 "£" bags from the sky with a squash landing and a coin splash (sets/london.ts). Untested: render frames 1384,1400,1412,1440 and check them.
  - Add whoosh + thud + coin SFX at BAG_T (45.75, 46.15, 46.5, 46.95, 47.35, 47.7) in iceland-short/audio/drive_audio.py, then re-mix.
- [ ] PATH DEPENDENCE sign (26.34-28.16 s, sets/roads.ts "path"): the steel gantry beam/pole blocks the green sign. Move the truss/beam so the sign face is fully clear, or reframe the camera.
- [ ] Re-render frames 1335-1446 (fortune) and 790-845 (path), splice, mux, deliver v2.
