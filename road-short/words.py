# Word timings: aligns each voice part to its script lines. usage: python3 words.py <dir with t1..t4.wav> <out.json>
import sys, re, json, subprocess, wave, os
from pocketsphinx import Decoder
D, out = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__))
P = [" ".join(p.split()) for p in open(here + "/voice_script.txt").read().split("\n\n")]
parts = [P[0:4], P[4:6], P[6:8], P[8:11]]
SUB = {"mailman's": ["mailman", "is"]}
GAP, off, res = 0.28, 0.0, []
for i, p in enumerate(parts, 1):
    toks = " ".join(p).split(); g = [SUB.get(k, [k]) for k in (re.sub(r"[^\w']", "", t.lower()) for t in toks)]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{D}/t{i}.wav", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
    d = Decoder(samprate=16000, bestpath=False); d.set_align_text(" ".join(w for x in g for w in x))
    d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
    seg = [s for s in d.seg() if not s.word.startswith(("<", "["))]
    assert len(seg) == sum(map(len, g)), (i, len(seg))
    k = 0
    for t, x in zip(toks, g):
        res.append({"w": t, "s": round(off + seg[k].start_frame / 100, 2), "e": round(off + (seg[k + len(x) - 1].end_frame + 1) / 100, 2)}); k += len(x)
    with wave.open(f"{D}/t{i}.wav") as w: off += w.getnframes() / w.getframerate() + GAP
json.dump(res, open(out, "w"), indent=0)
print(len(res), "words"); print(" ".join(f"{r['w']}@{r['s']}" for r in res))
