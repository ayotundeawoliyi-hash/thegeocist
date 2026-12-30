# Ricks pacing for a TTS take: every pause shortened to 0.18-0.30 s (Ricks: median 0.23 s, none >= 0.5 s), then a
# pitch-safe tempo change (ffmpeg rubberband) so the whole read lands on the target length.
# usage: python3 tighten.py in.wav out.wav target_seconds
import sys, re, subprocess, numpy as np, soundfile as sf
src, dst, target = sys.argv[1], sys.argv[2], float(sys.argv[3])
x, sr = sf.read(src, dtype="float32")
if x.ndim > 1: x = x.mean(1)
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", "silencedetect=n=-40dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
st = [float(v) for v in re.findall(r"silence_start: ([0-9.]+)", log)]; en = [float(v) for v in re.findall(r"silence_end: ([0-9.]+)", log)]
gaps = [(a, b) for a, b in zip(st, en) if a > 0.05 and b < len(x) / sr - 0.05]
# trailing / leading silence
nz = np.flatnonzero(np.abs(x) > 0.004); x = x[max(0, nz[0] - int(0.02 * sr)): nz[-1] + int(0.06 * sr)]; off = max(0, nz[0] - int(0.02 * sr)) / sr
out, pos, saved = [], 0, 0.0
fade = int(0.006 * sr)
for a, b in gaps:
    a -= off; b -= off; g = b - a
    new = min(0.30, 0.18 + 0.4 * max(0.0, g - 0.18))
    if g <= new + 0.01: continue
    keepA, keepB = int((a + new / 2) * sr), int((b - new / 2) * sr)
    seg = x[pos:keepA].copy()
    if out: seg[:fade] *= np.linspace(0, 1, fade)
    seg[-fade:] *= np.linspace(1, 0, fade)
    out.append(seg); pos = keepB; saved += g - new
seg = x[pos:].copy(); seg[:fade] *= np.linspace(0, 1, fade); out.append(seg)
y = np.concatenate(out); dur = len(y) / sr
tempo = dur / target
sf.write(dst + ".tmp.wav", y, sr)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dst + ".tmp.wav", "-af", f"rubberband=tempo={tempo:.4f}:pitchq=quality:transients=smooth:detector=soft:formant=preserved,aresample=48000:resampler=soxr", "-ar", "48000", dst], check=True)
import os; os.remove(dst + ".tmp.wav")
print(f"pauses cut {saved:.2f} s -> {dur:.2f} s; tempo x{tempo:.3f} -> {target:.2f} s")
