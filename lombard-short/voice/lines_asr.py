# Line marks (role, text, s, e) for a voice read in one take (Kokoro am_michael): every script token from lines.txt is matched to
# the ASR words (difflib over the whole read); unmatched tokens (numbers the ASR wrote as digits) are spread over the gap
# between their matched neighbours. A line starts at its first token's start and ends at its last token's end.
import json, re, difflib
lines = [l.split("|", 1) for l in open("lines.txt").read().strip().split("\n")]
asr = json.load(open("words.json")); norm = lambda w: re.sub(r"[^a-z']", "", w.lower())
toks = [(i, t) for i, (_, txt) in enumerate(lines) for t in txt.split()]
T = [None] * len(toks)
sm = difflib.SequenceMatcher(a=[norm(t) for _, t in toks], b=[norm(w["w"]) for w in asr], autojunk=False)
for b in sm.get_matching_blocks():
    for k in range(b.size): T[b.a + k] = (asr[b.b + k]["s"], asr[b.b + k]["e"])
i = 0
while i < len(toks):
    if T[i]: i += 1; continue
    j = i
    while j < len(toks) and not T[j]: j += 1
    t0 = T[i - 1][1] if i else 0.0; t1 = T[j][0] if j < len(toks) else asr[-1]["e"]
    L = [len(norm(t)) + 1 for _, t in toks[i:j]]; c = t0
    for k, l in zip(range(i, j), L): d = (t1 - t0) * l / sum(L); T[k] = (c, c + d); c += d
    i = j
out = []
for li, (role, txt) in enumerate(lines):
    ks = [k for k, (i, _) in enumerate(toks) if i == li]
    out.append({"role": role, "text": txt, "s": round(T[ks[0]][0], 3), "e": round(T[ks[-1]][1], 3)})
json.dump(out, open("voice_raw_lines.json", "w"), indent=1)
print(sum(1 for t in T if t), "/", len(toks), "tokens matched")
for o in out: print(f'{o["role"]} {o["s"]:6.2f}-{o["e"]:6.2f}  {o["text"][:60]}')
