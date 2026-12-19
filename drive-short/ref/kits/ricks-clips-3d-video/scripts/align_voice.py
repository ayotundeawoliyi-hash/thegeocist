"""Word-level timings for a voiceover from its script (offline, no internet model download).
pip install pocketsphinx
python align_voice.py voice.wav script.txt captions.json
script.txt = the exact words read, as written on screen (numbers as you want them shown).
Writes [{"text","start","end"}] — one entry per on-screen word, for captions and lip flap."""
import sys, json, re, subprocess, wave, os, tempfile
from pocketsphinx import Decoder
NUM = {"0":"zero","1":"one","2":"two","3":"three","4":"four","5":"five","6":"six","7":"seven","8":"eight","9":"nine"}
def spoken(tok):
    t = re.sub(r"[^\w']", "", tok.lower())
    if re.fullmatch(r"(19|20)\d\d", t):                       # years like 2009 -> two thousand nine
        y = int(t); words = ["two","thousand"] if y >= 2000 else []
        r = y - 2000 if y >= 2000 else y
        small = ["","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"]
        tens = ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"]
        if y < 2000: words = (["nineteen"] if y // 100 == 19 else []) + ([tens[(y % 100) // 10]] if y % 100 >= 20 else []) + ([small[y % 10]] if y % 100 >= 20 and y % 10 else ([small[y % 100]] if y % 100 < 20 and y % 100 else []))
        elif r: words += ([tens[r // 10]] if r >= 20 else []) + ([small[r % 10]] if r >= 20 and r % 10 else ([small[r]] if r < 20 else []))
        return words
    return [t] if t else []
wav, txt, out = sys.argv[1:4]
tmp = os.path.join(tempfile.gettempdir(), "v16.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", tmp], check=True)
display = open(txt).read().split()
groups = [spoken(t) for t in display]
d = Decoder(samprate=16000, bestpath=False); d.set_align_text(" ".join(w for g in groups for w in g))
w = wave.open(tmp, "rb"); d.start_utt(); d.process_raw(w.readframes(w.getnframes()), full_utt=True); d.end_utt()
segs = [[re.sub(r"\(\d\)$", "", s.word), s.start_frame / 100, (s.end_frame + 1) / 100] for s in d.seg() if s.word not in ("<s>", "</s>", "<sil>", "[NOISE]")]
caps, i = [], 0
for tok, g in zip(display, groups):
    n = max(1, len(g)); seg = segs[i:i + n]; i += n
    caps.append({"text": tok.replace("...", "…"), "start": round(seg[0][1], 2), "end": round(seg[-1][2], 2)})
for k in range(len(caps) - 1):
    if caps[k + 1]["start"] - caps[k]["end"] < 0.35: caps[k]["end"] = caps[k + 1]["start"]
json.dump(caps, open(out, "w"), indent=0); print(f"{len(caps)} words -> {out}")
