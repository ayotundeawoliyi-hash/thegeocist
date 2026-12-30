# Captions for the Shed: the SCRIPT's words (not the ASR's spelling: "eighteen thousand", not "18,000") timed by the
# ASR word times. Per line, script tokens are matched to ASR tokens (difflib); unmatched script words are spread over
# the gap between matched neighbours by length. Ricks style: one word at a time, a short function word rides with the
# next word, punctuation kept, each caption held until the next one (never a caption-free stretch).
import json, re, difflib
lines = json.load(open("voice_raw_lines.json")); asr = json.load(open("words.json"))
norm = lambda w: re.sub(r"[^a-z']", "", w.lower())
out = []
for ln in lines:
    toks = ln["text"].replace("Five-star", "Five-star").split()
    A = [w for w in asr if ln["s"] - 0.08 <= (w["s"] + w["e"]) / 2 <= ln["e"] + 0.08]
    T = [None] * len(toks)
    sm = difflib.SequenceMatcher(a=[norm(t) for t in toks], b=[norm(w["w"]) for w in A], autojunk=False)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size): T[blk.a + k] = (A[blk.b + k]["s"], A[blk.b + k]["e"])
    i = 0
    while i < len(toks):
        if T[i]: i += 1; continue
        j = i
        while j < len(toks) and not T[j]: j += 1
        t0 = T[i - 1][1] if i > 0 else ln["s"]; t1 = T[j][0] if j < len(toks) else ln["e"]
        L = [len(norm(t)) + 1 for t in toks[i:j]]; c = t0
        for k, l in zip(range(i, j), L): d = (t1 - t0) * l / sum(L); T[k] = (c, c + d); c += d
        i = j
    out += [{"w": t, "s": round(s, 3), "e": round(e, 3), "q": ln["role"] != "N"} for t, (s, e) in zip(toks, T)]
FUNC = {"a", "an", "the", "in", "of", "to", "it", "is", "on", "at", "for", "his", "he", "we're", "you", "your", "and", "so,", "so", "but", "then", "no", "just", "it's"}
caps, i = [], 0
while i < len(out):
    w = out[i]
    if norm(w["w"]) in FUNC and not w["w"].endswith((".", ",", "?", "!")) and i + 1 < len(out) and len(w["w"]) + len(out[i + 1]["w"]) <= 12:
        caps.append({"t": w["w"] + " " + out[i + 1]["w"], "s": w["s"]}); i += 2
    else: caps.append({"t": w["w"], "s": w["s"]}); i += 1
for a, b in zip(caps, caps[1:]): a["e"] = b["s"]
caps[-1]["e"] = round(out[-1]["e"] + 0.25, 3)
json.dump({"words": out, "caps": caps}, open("captions.json", "w"), indent=0)
print(len(out), "words,", len(caps), "captions,", round(len(caps) / caps[-1]["e"], 2), "per s")
print(" | ".join(c["t"] for c in caps[:40]))
