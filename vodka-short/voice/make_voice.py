# Vodka-pipeline short voice: Kokoro am_puck reads everything (one narrator, like the pacing reference).
# usage: python3 make_voice.py <kokoro_dir> <speed> <out.wav> [target_s]
# Lines are read, trimmed and joined with short gaps; the whole read is then time-squeezed (rubberband, pitch kept) to target_s.
import sys, subprocess, tempfile, os, json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D, SPEED, OUT = sys.argv[1], float(sys.argv[2]), sys.argv[3]
TARGET = float(sys.argv[4]) if len(sys.argv) > 4 else 0
VOICE = {"N": "am_puck", "BARON": "bm_george", "SOLDIER": "am_echo", "FARMER": "bm_fable"}
RATE = {"BARON": 1.05, "SOLDIER": 1.15, "FARMER": 0.95}           # speed relative to SPEED
PITCH = {"BARON": 0.94, "FARMER": 0.97}                            # rubberband pitch ratio (1 = as read)
GAIN = {"BARON": 1.0, "SOLDIER": 0.9, "FARMER": 0.85}
GAP, GAP_TALK = 0.14, 0.26                                         # longer gap into and out of a character line
SAY = [("pykrete", "pie-creet"), ("…", ",")]
def say(t):
    for a, b in SAY: t = t.replace(a, b)
    return t
lines = [l.split("|", 1) for l in open(os.path.join(os.path.dirname(__file__) or ".", "lines.txt")).read().splitlines() if l.strip()]
k = Kokoro(f"{D}/kokoro-v1.0.onnx", f"{D}/voices-v1.0.bin")

def trim(a, sr, thr=0.004):
    i = np.flatnonzero(np.abs(a) > thr)
    return a if not len(i) else a[max(0, i[0] - int(0.03 * sr)): i[-1] + int(0.04 * sr)]

def shift(a, sr, ratio):
    if ratio == 1.0: return a
    with tempfile.TemporaryDirectory() as td:
        i, o = os.path.join(td, "i.wav"), os.path.join(td, "o.wav")
        sf.write(i, a, sr)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-af", f"rubberband=pitch={ratio}:formant=preserved:pitchq=quality", o], check=True)
        return sf.read(o, dtype="float32")[0]

out, marks, t, prev = [], [], 0.0, "N"
for role, text in lines:
    if out and (role != "N" or prev != "N"):
        g = GAP_TALK - GAP; out.append(np.zeros(int(sr * g), np.float32)); t += g
    a, sr = k.create(say(text), voice=VOICE[role], speed=SPEED * RATE.get(role, 1.0), lang="en-us" if VOICE[role][0] == "a" else "en-gb", sentence_pause=0.2, clause_pause=0.08)
    a = trim(shift(a, sr, PITCH.get(role, 1.0)), sr)
    a = a / max(1e-6, np.abs(a).max()) * GAIN.get(role, 1.0)
    marks.append({"role": role, "text": text, "s": round(t, 3), "e": round(t + len(a) / sr, 3)})
    out += [a, np.zeros(int(sr * GAP), np.float32)]; t += len(a) / sr + GAP; prev = role
y = np.concatenate(out[:-1]); y = y / max(1e-6, np.abs(y).max()) * 0.89
sf.write(OUT + ".24k.wav", y, sr)
k_t = (len(y) / sr) / TARGET if TARGET else 1.0
af = (f"rubberband=tempo={k_t:.5f}:pitch=1:formant=preserved:pitchq=quality:transients=smooth," if TARGET else "") + "aresample=48000:resampler=soxr"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OUT + ".24k.wav", "-af", af, OUT], check=True)
for m in marks: m["s"] = round(m["s"] / k_t, 3); m["e"] = round(m["e"] / k_t, 3)
os.remove(OUT + ".24k.wav")
json.dump(marks, open(os.path.splitext(OUT)[0] + "_lines.json", "w"), indent=1)
print(OUT, round(len(y) / sr, 2), "s read,", round(len(y) / sr / k_t, 2), "s out,", round(k_t, 3), "x,", sum(len(l[1].split()) for l in lines), "words")
