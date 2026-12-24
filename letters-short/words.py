# Word timings: aligns each voice part to its script lines, joins the parts. usage: python3 words.py <dir with t1..t4.wav> <words.json> <voice.wav>
import sys, re, json, subprocess, wave, os
from pocketsphinx import Decoder
D, out, joined = sys.argv[1:4]; here = os.path.dirname(os.path.abspath(__file__))
parts = [re.sub(r"\[.*?\]", "", p).split() for p in re.split(r"PART \d\n", open(here + "/voice_script_fishaudio_parts.txt").read())[1:]]
SUB = {"papa's": ["papa", "is"], "1918": ["nineteen", "eighteen"]}
GAP, off, res, pcm = 0.38, 0.0, [], b""
for i, toks in enumerate(parts, 1):
    g = [SUB.get(k, [k]) for k in (re.sub(r"[^\w']", "", t.lower()) for t in toks)]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{D}/t{i}.wav", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
    d = Decoder(samprate=16000, bestpath=False)
    for w, p in {"marcel": "M AA R S EH L"}.items():
        if d.lookup_word(w) is None: d.add_word(w, p, True)
    miss = [w for x in g for w in x if d.lookup_word(w) is None]; assert not miss, miss
    d.set_align_text(" ".join(w for x in g for w in x)); d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
    seg = [s for s in d.seg() if not s.word.startswith(("<", "["))]; assert len(seg) == sum(map(len, g)), (i, len(seg)); k = 0
    for t, x in zip(toks, g):
        res.append({"w": t, "s": round(off + seg[k].start_frame / 100, 2), "e": round(off + (seg[k + len(x) - 1].end_frame + 1) / 100, 2)}); k += len(x)
    with wave.open(f"{D}/t{i}.wav") as w: a = w.readframes(w.getnframes()); sr = w.getframerate(); pcm += a + (b"\0\0" * int(GAP * sr) if i < 4 else b""); off += w.getnframes() / sr + GAP
with wave.open(joined, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm)
json.dump(res, open(out, "w"), indent=0); print(len(res), "words", round(off - GAP, 2), "s"); print(" ".join(f"{r['w']}@{r['s']}" for r in res))
