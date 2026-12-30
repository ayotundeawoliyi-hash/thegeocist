# Swap the narrator to another Kokoro voice without touching the picture: each line of voice_lines.json is read again
# by VOICE and time-fitted (rubberband, pitch kept) into the old line's exact slot, so shots, lip flap and captions stay put.
# usage: python3 fit_voice.py <kokoro_dir> <out.wav> [voice] [speed]
import sys, json, subprocess, tempfile, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D, OUT = sys.argv[1], sys.argv[2]
VOICE = sys.argv[3] if len(sys.argv) > 3 else "am_puck"
SPEED = float(sys.argv[4]) if len(sys.argv) > 4 else 1.08
SR = 48000
k = Kokoro(f"{D}/kokoro-v1.0.onnx", f"{D}/voices-v1.0.bin")
lines = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice_lines.json")))
def trim(a, thr=0.004):
    i = np.flatnonzero(np.abs(a) > thr)
    return a[max(0, i[0] - 600): i[-1] + 800] if len(i) else a
y = np.zeros(int(SR * (lines[-1]["e"] + 0.5)), np.float32)
for ln in lines:
    a, sr = k.create(ln["text"], voice=VOICE, speed=SPEED, lang="en-us", sentence_pause=0.2, clause_pause=0.08)
    a = trim(a); want = ln["e"] - ln["s"]; tempo = (len(a) / sr) / want
    with tempfile.TemporaryDirectory() as td:
        i, o = os.path.join(td, "i.wav"), os.path.join(td, "o.wav"); sf.write(i, a, sr)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-af", f"rubberband=tempo={tempo:.5f}:pitch=1:formant=preserved:pitchq=quality:transients=smooth,aresample={SR}:resampler=soxr", o], check=True)
        b = sf.read(o, dtype="float32")[0]
    s0 = int(ln["s"] * SR); b = b[: len(y) - s0]; y[s0: s0 + len(b)] += b
    print(f"{tempo:5.2f}x  {ln['text'][:60]}")
y = y / np.abs(y).max() * 0.89
sf.write(OUT, y, SR, subtype="PCM_16"); print(OUT, round(len(y) / SR, 2), "s")
