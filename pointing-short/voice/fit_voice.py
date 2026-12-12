# Michael at a calmer, less robotic speed, fitted back into the timeline: every line is read at <speed> and then
# time-squeezed (rubberband, pitch kept) to exactly the slot the 1.33 read gave it in voice_raw_lines.json, so the
# lip sync, captions and shot cuts of the rendered film still match.  usage: python3 fit_voice.py <kokoro_dir> <speed> <out.wav>
import sys, os, json, subprocess, tempfile, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D, SPEED, OUT = sys.argv[1], float(sys.argv[2]), sys.argv[3]
HERE = os.path.dirname(os.path.abspath(__file__))
slots = json.load(open(os.path.join(HERE, "voice_raw_lines.json")))
k = Kokoro(f"{D}/kokoro-v1.0.onnx", f"{D}/voices-v1.0.bin")
def trim(a, sr, thr=0.004):
    i = np.flatnonzero(np.abs(a) > thr)
    return a if not len(i) else a[max(0, i[0] - int(0.03 * sr)): i[-1] + int(0.04 * sr)]
def tighten(a, sr, thr=0.012, cap=0.2):
    """trim quiet heads and tails and cap every pause inside the line (the slower read pauses longer than the 1.33 one)"""
    w = int(0.01 * sr); n = len(a) // w
    rms = np.sqrt(np.array([np.mean(a[k * w:(k + 1) * w] ** 2) for k in range(n)]) + 1e-12); loud = rms > thr
    if not loud.any(): return a
    i0, i1 = max(0, (np.flatnonzero(loud)[0] - 2) * w), min(len(a), (np.flatnonzero(loud)[-1] + 4) * w)
    out, p, k, fd = [], i0, i0 // w, int(0.006 * sr)
    while k < i1 // w:
        if not loud[k]:
            j = k
            while j < i1 // w and not loud[j]: j += 1
            g = (j - k) * w
            if g > cap * sr:
                ka, kb = k * w + int(cap * sr / 2), j * w - int(cap * sr / 2)
                seg = a[p:ka].copy(); seg[-fd:] *= np.linspace(1, 0, fd); out.append(seg); p = kb
            k = j
        else: k += 1
    seg = a[p:i1].copy(); seg[:fd] *= np.linspace(0, 1, fd); out.append(seg)
    return np.concatenate(out)
def tempo(a, sr, r):
    with tempfile.TemporaryDirectory() as td:
        i, o = os.path.join(td, "i.wav"), os.path.join(td, "o.wav"); sf.write(i, a, sr)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-af", f"rubberband=tempo={r:.5f}:pitchq=quality:transients=mixed", o], check=True)
        return sf.read(o, dtype="float32")[0]
SR = 24000; end = slots[-1]["e"]
OLD = os.path.join(os.path.dirname(OUT), "pointing_voice_raw.wav")  # the 1.33 read, for calls that will not fit
old = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", OLD, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
# exact speech edges of every line in the old read: the slots come from ASR word times (off by ~0.1 s), so snap each
# boundary to the longest quiet run around it
w10 = int(0.01 * SR); rms = np.sqrt(np.array([np.mean(old[k * w10:(k + 1) * w10] ** 2) for k in range(len(old) // w10)]) + 1e-12); q = rms < 0.012
def quiet_run(a, b):
    k0, k1 = max(0, int(a * 100)), min(len(q), int(b * 100)); best, bk, k = (0, k0, k0), k0, k0
    while k < k1:
        if q[k]:
            j = k
            while j < k1 and q[j]: j += 1
            if j - k > best[0]: best = (j - k, k, j)
            k = j
        else: k += 1
    return best[1] / 100, best[2] / 100
edges = [[sl["s"], sl["e"]] for sl in slots]
edges[0][0] = np.flatnonzero(~q)[0] / 100 - 0.02; edges[-1][1] = np.flatnonzero(~q)[-1] / 100 + 0.04
for i in range(len(slots) - 1):
    qa, qb = quiet_run(slots[i]["e"] - 0.3, slots[i + 1]["s"] + 0.3)
    if qb - qa >= 0.08: edges[i][1], edges[i + 1][0] = qa + 0.02, qb - 0.02
for sl, (a_, b_) in zip(slots, edges): sl["s"], sl["e"] = round(float(a_), 3), round(float(b_), 3)
y = np.zeros(int((end + 0.5) * SR), np.float32); ratios = []
for sl in slots:
    n = int(round((sl["e"] - sl["s"]) * SR)); sp = SPEED
    for _ in range(3):  # short calls: read them a little faster rather than squeezing them hard (squeeze <= 1.25)
        a, sr = k.create(sl["text"], voice="am_michael", speed=sp, lang="en-us", sentence_pause=0.2, clause_pause=0.08)
        assert sr == SR; a = tighten(trim(a, sr), sr); r = len(a) / n
        if r <= 1.25 or sp >= 1.45: break
        sp = min(1.45, sp * r / 1.2)
    i0 = int(round(sl["s"] * SR))
    if r > 1.3:  # a short call whose slot is cut tight: keep the original read
        ratios.append((0.0, 1.33)); b = old[i0:i0 + n].copy(); b = b / max(1e-6, np.abs(b).max()) * np.abs(a).max()
    else:
        ratios.append((r, sp)); b = tempo(a, sr, r); b = b[:n] if len(b) >= n else np.pad(b, (0, n - len(b)))
    fo = int(0.006 * SR); b[-fo:] *= np.linspace(1, 0, fo)
    y[i0:i0 + n] += b
y = y[: int(round(end * SR)) + int(0.04 * SR)]; y = y / max(1e-6, np.abs(y).max()) * 0.89
sf.write(OUT + ".24k.wav", y, SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OUT + ".24k.wav", "-af", "aresample=48000:resampler=soxr", OUT], check=True); os.remove(OUT + ".24k.wav")
print(OUT, round(len(y) / SR, 2), "s; squeeze per line", " ".join(f"{r:.2f}@{q:.2f}" for r, q in ratios))
