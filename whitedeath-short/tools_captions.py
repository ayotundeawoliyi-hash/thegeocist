# words.json -> captions.ts: chunks of 1-3 words (<= 14 chars), all white; the name shown as "Simo Häyhä"
import json, re, sys
words = json.load(open(sys.argv[1])); out = sys.argv[2]
FIX = {"Heihá.": "Häyhä.", "start": "started", "practice.": "Practice."}
toks = []
for w in words:
    raw = FIX.get(w["w"], w["w"])
    if toks and raw.startswith("-"):  # "five" "-foot" "-three" -> "five-foot-three"
        toks[-1]["t"] += re.sub(r"[^\w'-]", "", raw); toks[-1]["e"] = w["e"]; continue
    t = re.sub(r"[^\w'%,äöé-]", "", raw).rstrip(","); end_p = bool(re.search(r"[.,?!;:]$", raw))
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
res = []
for k, c in enumerate(caps):
    s = c[0]["s"]; e = caps[k + 1][0]["s"] if k + 1 < len(caps) else c[-1]["e"] + 1.0
    e = min(e, c[-1]["e"] + 0.7)
    res.append({"s": round(s, 2), "e": round(e, 2), "w": [{"t": x["t"] + ("?" if x.get("q") else ""), "k": False} for x in c]})
open(out, "w").write("// word-by-word captions (generated from whitedeath-short/voice/words.json by whitedeath-short/tools_captions.py): chunks of 1-3 words, all white\n"
    "export type Cap = { s: number; e: number; w: { t: string; k: boolean }[] };\nexport const CAPS: Cap[] = " + json.dumps(res, ensure_ascii=False) + ";\n")
print(len(res), "chunks"); print(" | ".join(" ".join(x["t"] for x in c["w"]) for c in res))
