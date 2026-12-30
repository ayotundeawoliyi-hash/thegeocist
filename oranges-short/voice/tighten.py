# Shrink every pause in the narrator take to Rick's gaps (0.2 s at sentence ends, 0.1 s at commas), keeping speech untouched.
import json, re, subprocess, sys, numpy as np, soundfile as sf
src, words_json, out = sys.argv[1], sys.argv[2], sys.argv[3]
x, sr = sf.read(src, dtype="float32")
W = json.load(open(words_json))
# silence intervals from ffmpeg
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", "silencedetect=noise=-40dB:d=0.08", "-f", "null", "-"], capture_output=True, text=True).stderr
st = [float(v) for v in re.findall(r"silence_start: ([\d.]+)", log)]; en = [float(v) for v in re.findall(r"silence_end: ([\d.]+)", log)]
segs = []; pos = 0; edits = []
for s0, s1 in zip(st, en):
    if s0 < 0.05 or s1 > len(x) / sr - 0.05: continue
    prev = [w for w in W if w["e"] <= s0 + 0.15]
    p = prev[-1]["w"] if prev else ""
    T = 0.20 if re.search(r"[.?!]$", p) else 0.10 if p.endswith(",") else 0.06
    L = s1 - s0
    if L <= T: continue
    a = s0 + T / 2; b = s1 - T / 2          # cut [a, b)
    ia, ib = int(a * sr), int(b * sr)
    segs.append(x[pos:ia]); pos = ib; edits.append((a, b))
segs.append(x[pos:])
# 8 ms crossfade at joins
fade = int(0.008 * sr); y = segs[0]
for s in segs[1:]:
    if len(y) > fade and len(s) > fade:
        r = np.linspace(0, 1, fade, dtype=np.float32)
        y = np.concatenate([y[:-fade], y[-fade:] * (1 - r) + s[:fade] * r, s[fade:]])
    else: y = np.concatenate([y, s])
sf.write(out, y, sr)
def mapt(t):
    d = 0.0
    for a, b in edits:
        if t >= b: d += b - a
        elif t > a: return a - d
    return t - d
json.dump([dict(w, s=round(mapt(w["s"]), 3), e=round(mapt(w["e"]), 3)) for w in W], open(out.replace(".wav", "_words.json"), "w"), indent=0)
print(f"in {len(x)/sr:.2f}s -> out {len(y)/sr:.2f}s, {len(edits)} pauses shortened")
