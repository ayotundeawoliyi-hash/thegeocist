# Typo short voice: Kokoro am_michael reads every line (quoted lines too) in his own plain voice; short gaps (Ricks: ~0.2 s, none >= 0.5 s).

# usage: python3 make_voice.py <kokoro_dir> <speed> <out.wav>
import sys, subprocess, tempfile, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D, SPEED, OUT = sys.argv[1], float(sys.argv[2]), sys.argv[3]
PITCH = {}   # every role plain Michael
GAP = 0.14
k = Kokoro(f"{D}/kokoro-v1.0.onnx", f"{D}/voices-v1.0.bin")
# what Michael says where the caption text spells it out (letters, the clerk's misreading "kwacker")
SAY = [("K, W, A, K, E, R.", "Kay. Double-you. Ay. Kay. Ee. Arr."), ("Kwaker", "Kwacker"), ("kwaker", "kwacker")]
def say(t):
    for a, b in SAY: t = t.replace(a, b)
    return t
lines = [l.split("|", 1) for l in open(os.path.join(os.path.dirname(__file__) or ".", "lines.txt")).read().splitlines() if l.strip()]

def trim(a, sr, thr=0.004):
    i = np.flatnonzero(np.abs(a) > thr)
    if not len(i): return a
    return a[max(0, i[0] - int(0.03 * sr)): i[-1] + int(0.04 * sr)]

def shift(a, sr, ratio):
    if ratio == 1.0: return a
    with tempfile.TemporaryDirectory() as td:
        i, o = os.path.join(td, "i.wav"), os.path.join(td, "o.wav")
        sf.write(i, a, sr)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-af", f"rubberband=pitch={ratio}:formant=preserved:pitchq=quality", o], check=True)
        return sf.read(o, dtype="float32")[0]

out, marks, t = [], [], 0.0
for role, text in lines:
    a, sr = k.create(say(text), voice="am_michael", speed=SPEED, lang="en-us", sentence_pause=0.2, clause_pause=0.08)
    a = trim(shift(a, sr, PITCH.get(role, 1.0)), sr)
    marks.append({"role": role, "text": text, "s": round(t, 3), "e": round(t + len(a) / sr, 3)})
    out += [a, np.zeros(int(sr * GAP), np.float32)]; t += len(a) / sr + GAP
y = np.concatenate(out[:-1]); y = y / max(1e-6, np.abs(y).max()) * 0.89
sf.write(OUT + ".24k.wav", y, sr)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OUT + ".24k.wav", "-af", "aresample=48000:resampler=soxr", OUT], check=True)
os.remove(OUT + ".24k.wav")
import json; json.dump(marks, open(os.path.splitext(OUT)[0] + "_lines.json", "w"), indent=1)
print(OUT, round(len(y) / sr, 2), "s,", sum(len(l[1].split()) for l in lines), "words")
