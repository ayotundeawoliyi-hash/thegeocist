"""One-word captions: whisper timings mapped onto the script's own words. usage: make_caps.py whisper_dl voice16k.wav voice_lines.json out.ts"""
import sys, glob, os, wave, json, re, numpy as np
from faster_whisper import WhisperModel
b = [os.path.dirname(p) for p in glob.glob(sys.argv[1] + "/**/model.bin", recursive=True)]
m = WhisperModel(b[0], compute_type="int8", cpu_threads=4); w = wave.open(sys.argv[2]); a = np.frombuffer(w.readframes(10**9), np.int16).astype(np.float32) / 32768
out = []
for L in json.load(open(sys.argv[3])):
    s0 = max(0, L["s"] - .05); seg, _ = m.transcribe(a[int(s0 * 16000):int((L["e"] + .05) * 16000)], word_timestamps=True, language="en", initial_prompt=L["text"]); ws = [x for s in seg for x in s.words]; T = L["text"].split()
    if len(ws) == len(T): st = [s0 + x.start for x in ws]
    else:   # unequal split: spread by letters
        n = np.cumsum([0] + [len(t) + 1.5 for t in T]); st = list(L["s"] + (L["e"] - L["s"]) * .94 * n[:-1] / n[-1]); print("spread:", L["text"])
    st[0] = min(st[0], L["s"] + .12)
    for k, t in enumerate(T): out.append([t.strip(".,").upper() if False else t.rstrip(".,"), round(st[k], 2), round(st[k + 1] if k + 1 < len(T) else L["e"] + .08, 2)])
# very short words ride with the next one
caps = []; i = 0
while i < len(out):
    t, s, e = out[i]
    if e - s < .17 and i + 1 < len(out) and out[i + 1][1] - e < .05 and len(t + out[i + 1][0]) < 13: caps.append(dict(w=[t, out[i + 1][0]], s=s, e=out[i + 1][2])); i += 2
    else: caps.append(dict(w=[t], s=s, e=e)); i += 1
open(sys.argv[4], "w").write("// made by vodka-short/voice/make_caps.py\nexport const VODKA_CAPS: { w: string[]; s: number; e: number }[] = " + json.dumps(caps) + ";\n"); print(len(caps), "captions")
