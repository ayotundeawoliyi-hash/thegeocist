# words.json -> captions.ts: chunks of 1-3 words (<= 14 chars), all white (no keyword colour)
import json, re, sys
words = json.load(open(sys.argv[1])); out = sys.argv[2]
FIX = {"Kiev,": "Kyiv,", "Udainese,": "Udinese,"}
toks = []
for w in words:
    raw = FIX.get(w["w"], w["w"])
    if toks and (raw.startswith(",") or raw.startswith("-")) and re.match(r"^\d+$", toks[-1]["t"]):  # "1" ",283" -> "1,283"
        toks[-1]["t"] += re.sub(r"[.?!]$", "", raw.rstrip(",")); toks[-1]["e"] = w["e"]; toks[-1]["p"] = bool(re.search(r"[.,?!;:]$", raw)); continue
    t = re.sub(r"[^\w'%,é-]", "", raw).rstrip(","); end_p = bool(re.search(r"[.,?!;:]$", raw))
    toks.append({"t": t, "s": w["s"], "e": w["e"], "p": end_p, "q": raw.endswith("?")})
caps, cur = [], []
def flush():
    global cur
    if cur: caps.append(cur); cur = []
for t in toks:
    if cur and (len(cur) >= 3 or len(" ".join(x["t"] for x in cur + [t])) > 14): flush()
    cur.append(t)
    if t["p"]: flush()
flush()
# the fan's slow read-out of 1,283, as he says it
i = next(k for k, c in enumerate(caps) if abs(c[0]["s"] - 44.24) < 0.01)
caps[i:i + 1] = [[{"t": "1,000…", "s": 44.24, "e": 45.0, "p": True}], [{"t": "200…", "s": 45.05, "e": 45.7, "p": True}], [{"t": "and 83?", "s": 45.75, "e": 46.4, "p": True}]]
for c in caps:
    for x in c:
        if x["t"] == "in" and abs(x["s"] - 52.14) < 0.01: x["t"] = "and"
res = []
for k, c in enumerate(caps):
    s = c[0]["s"]; e = caps[k + 1][0]["s"] if k + 1 < len(caps) else c[-1]["e"] + 0.6
    e = min(e, c[-1]["e"] + 0.7)
    res.append({"s": round(s, 2), "e": round(e, 2), "w": [{"t": x["t"] + ("?" if x.get("q") else ""), "k": False} for x in c]})
open(out, "w").write("// word-by-word captions (generated from pele-short/voice/words.json by pele-short/tools_captions.py): chunks of 1-3 words, all white\n"
    "export type Cap = { s: number; e: number; w: { t: string; k: boolean }[] };\nexport const CAPS: Cap[] = " + json.dumps(res, ensure_ascii=False) + ";\n")
print(len(res), "chunks")
for c in res[:0]: print(c["s"], c["e"], " ".join(x["t"] for x in c["w"]))
