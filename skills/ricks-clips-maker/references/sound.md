# Sound: voice, timings, music, effects, mix

## 1. The voice: Kokoro "Michael"
- **Who reads.** `am_michael` from kokoro-onnx reads every line, quoted lines included, in his own plain voice.
  - The user rejected a Cartesia voice ("so ai") and does not use ElevenLabs. Don't ask for keys.
- **Model files.** You need `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx GitHub release (`thewh1teagle/kokoro-onnx`, tag `model-files-v1.0`).
  - Keep them in the scratchpad (`<scratch>/kokoro/`), not in git.
  - `pip install kokoro-onnx soundfile` if they are missing.
- **Script file.** `lines.txt` sits next to the voice script, one line per row, as `ROLE|text`:
  - `N` = narrator
  - `T`, `D`, … = quoted lines by a character
  - Numbers are written as words.
- **Read.** Run `python3 make_voice.py <kokoro_dir> <speed> <out.wav>`. It reads each line and trims its silence. Lines are joined with short 0.14 s gaps; Rick's Clips pauses run about 0.2 s, never 0.5 s or more.
  - Speed 1.0–1.15. Aim for 201–235 words a minute and about 60 s.
  - Use `SAY` to respell words the voice misreads.
- **Too long.** Run `cut_take.py in.wav words.json out.wav`. It drops whole phrases (its `DROP` list) at the quietest points and caps pauses, without changing tempo or pitch.
  - Then update lines.txt to match what remains.
  - Never speed up the voice to fit.

## 2. Word timings
`faster-whisper` is installed. openai-whisper is not; ask before installing it, because it pulls in PyTorch.

1. `python3 words.py <model_dir>` writes `words.json` with word timestamps.
   - Its `initial_prompt` is set per video: put the video's odd words in it.
   - It needs a faster-whisper (CTranslate2) model folder. Hugging Face is not reachable here. The earlier `base` model came from a third-party npm mirror, so ask the user before fetching one that way again.
2. `python3 lines_asr.py` matches the script's tokens to the ASR words and writes the line marks (`voice_raw_lines.json`: role, text, s, e). Numbers the ASR wrote as digits are spread over the gap between their neighbours.
3. `python3 captions.py` builds the word-by-word captions from the script's spelling, with ASR times:
   - one word at a time
   - a short function word rides with the next word
   - each caption is held until the next
4. `python3 gen_timing.py <total_s>` writes `timing.ts` (`LINES`, `EV` key-word onsets, `END`) and `captions.ts`.
   - Captions lead the voice by 0.06 s.
   - Add the key words each shot cuts or acts on to its `EV` table.

All four scripts carry the Japan video's paths and prompt; copy them into the new video's voice folder and edit the names.

## 3. Music
- **Track.** "Fluffing a Duck" by Kevin MacLeod, the user's file `/root/.claude/uploads/14c48f94-a140-56ed-b6ca-442231532eb8/953a4c17-Fluffing_a_Duck.mp3`.
  - If it is missing, ask the user to upload it again.
- **Credit** (put it in the delivery message):
  `"Fluffing a Duck" Kevin MacLeod (incompetech.com), licensed under CC BY 4.0`
- **Level.** The bed runs continuously under the whole video, at voice −10 LU, ducked about 3 dB under speech. Never a gap in a pause.

## 4. Effects
- Effects are quiet: high-passed at 120 Hz and about 14 LU under the voice.
- Play one effect on each action's contact frame (from `EV`).
- Room or outdoor beds go per set (birds, traffic, room tone, a train's rumble), and a soft whoosh goes on dissolves (not on hard cuts).
- The synth kit is in `iceland-short/audio/`:
  - `sfx_gen.py`: generated effects
  - `dsp.py`: filters, place, pan, loudness helpers
  - `mix.py`: limiter, LUFS
  - `iceland_audio.py` / `yahoo_audio.py`: ready effects such as shutter, sparkle, chair scrape, paper, boom
- Copy the newest mixer (`shed_audio.py`) to `<name>_audio.py`. Point it at the new `timing.ts`, shot list and sets, then write the effect cues per shot.

## 5. Mix and master
- **Targets.** −14 LUFS integrated, −1 dBTP true peak. The voice stays clearly on top.
- **Ending.** It ends on the last spoken word, with the picture's held tail; a soft fade of about 0.9 s is fine. No outro, logo or call to action.
- **Run.** `python3 <name>_audio.py <mix.wav>`. It prints the loudness and peak; check both before assembling.
- **Files.** WAVs stay in the scratchpad. Never commit them, and remove any `voice_raw.wav` symlink before a commit.
