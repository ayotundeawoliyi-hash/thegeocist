# Shortens a voice take WITHOUT changing its speed: drops whole phrases (cut at the quietest point of the gaps around
# them, located from the take's word timings) and caps every pause at Ricks length (0.18-0.30 s). No tempo change, no
# pitch change: the voice stays exactly as recorded.
# usage: python3 cut_take.py in.wav words.json out.wav
import json, re, subprocess, sys, numpy as np, soundfile as sf
src, wj, dst = sys.argv[1], sys.argv[2], sys.argv[3]
# phrases dropped from the read (the script in lines.txt is the read minus these)
DROP = [
    "white gloves perfect hat",
    "it's just you two",
    "an empty platform platform clear and you're thinking",
    "at first it's kind of funny",
    "the conductor at the back",
    "then at the next",  # only "then" goes: matched with its context, see KEEP_TAIL
]
KEEP_TAIL = {"then at the next": 3}  # keep the last 3 words of this match
x, sr = sf.read(src, dtype="float32")
if x.ndim > 1: x = x.mean(1)
W = json.load(open(wj))
norm = lambda w: re.sub(r"[^a-z0-9']", "", w.lower())
toks = [norm(w["w"]) for w in W]
win = int(0.01 * sr)
def quiet(a, b):
    """the quietest 10 ms point between times a and b (s)"""
    i0, i1 = int(a * sr), max(int(a * sr) + win, int(b * sr))
    seg = x[i0:i1]; n = max(1, len(seg) // win)
    rms = [np.sqrt(np.mean(seg[k * win:(k + 1) * win] ** 2) + 1e-12) for k in range(n)]
    return (i0 + (int(np.argmin(rms)) + 0.5) * win) / sr
cuts = []
for ph in DROP:
    p = ph.split(); n = len(p)
    hits = [i for i in range(len(toks) - n + 1) if toks[i:i + n] == p]
    assert len(hits) == 1, (ph, hits)
    i, j = hits[0], hits[0] + n - 1 - KEEP_TAIL.get(ph, 0)
    a = quiet(W[i - 1]["e"] - 0.04, W[i]["s"] + 0.04); b = quiet(W[j]["e"] - 0.04, W[j + 1]["s"] + 0.04)
    cuts.append((a, b))
keep, pos = [], 0.0
for a, b in sorted(cuts): keep.append((pos, a)); pos = b
keep.append((pos, len(x) / sr))
fade = int(0.008 * sr)
parts = []
for a, b in keep:
    s = x[int(a * sr):int(b * sr)].copy(); s[:fade] *= np.linspace(0, 1, fade); s[-fade:] *= np.linspace(1, 0, fade); parts.append(s)
y = np.concatenate(parts)
sf.write(dst + ".tmp.wav", y, sr)
# cap the pauses (same rule as the Shed tightener, without its tempo step)
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", dst + ".tmp.wav", "-af", "silencedetect=n=-40dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
st = [float(v) for v in re.findall(r"silence_start: ([0-9.]+)", log)]; en = [float(v) for v in re.findall(r"silence_end: ([0-9.]+)", log)]
nz = np.flatnonzero(np.abs(y) > 0.004); lo, hi = max(0, nz[0] - int(0.02 * sr)), nz[-1] + int(0.06 * sr)
out, p0 = [], lo
for a, b in zip(st, en):
    if a * sr < lo + 0.05 * sr or b * sr > hi - 0.05 * sr: continue
    g = b - a; new = min(0.30, 0.18 + 0.4 * max(0.0, g - 0.18))
    if g <= new + 0.01: continue
    ka, kb = int((a + new / 2) * sr), int((b - new / 2) * sr)
    s = y[p0:ka].copy(); s[-fade:] *= np.linspace(1, 0, fade)
    if out: s[:fade] *= np.linspace(0, 1, fade)
    out.append(s); p0 = kb
s = y[p0:hi].copy(); s[:fade] *= np.linspace(0, 1, fade); out.append(s)
z = np.concatenate(out)
sf.write(dst + ".tmp.wav", z, sr)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dst + ".tmp.wav", "-af", "aresample=48000:resampler=soxr", "-ar", "48000", dst], check=True)
import os; os.remove(dst + ".tmp.wav")
print(f"cut {sum(b - a for a, b in cuts):.2f} s of phrases; {len(x) / sr:.2f} s -> {len(z) / sr:.2f} s (no tempo change)")
