# words.json -> captions.ts: chunks of 1-3 words (<= 14 chars); money, numbers, the account and the concept name in yellow
import json, re, sys
words = json.load(open(sys.argv[1])); out = sys.argv[2]
toks = []
for w in words:
    raw = w["w"].strip()
    if toks and re.match(r"^[-,.]", raw) and not toks[-1]["p"]:  # "20" ",000" -> "20,000"; "200" "-year" "-old" -> "200-year-old"
        toks[-1]["t"] += re.sub(r"[^\w',.-]", "", raw).rstrip(".").rstrip(","); toks[-1]["e"] = w["e"]; toks[-1]["p"] = bool(re.search(r"[.,?!;:]$", raw) and not raw.startswith(",") or raw.endswith(".")); continue
    t = re.sub(r"[^\w'%,.-]", "", raw).rstrip(".").rstrip(","); end_p = bool(re.search(r"[.,?!;:]$", raw))
    toks.append({"t": t, "s": w["s"], "e": w["e"], "p": end_p, "q": raw.endswith("?")})
for x in toks:  # spoken numbers read better with separators
    if x["t"] == "827": x["t"] = "827"
KEY = re.compile(r"^(\d[\d,]*(-\w+)*|pounds?|-pound|million|88888|eights|luckiest|escalation|commitment|bonus|genius|earthquake|secret|Louisiana)$", re.I)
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
    res.append({"s": round(s, 2), "e": round(e, 2), "w": [{"t": x["t"] + ("?" if x.get("q") else ""), "k": bool(KEY.match(x["t"]))} for x in c]})
open(out, "w").write("// word-by-word captions (generated from barings-short/voice/words.json by barings-short/tools_captions.py): 1-3 words, key words in yellow\n"
    "export type Cap = { s: number; e: number; w: { t: string; k: boolean }[] };\nexport const CAPS: Cap[] = " + json.dumps(res, ensure_ascii=False) + ";\n")
print(len(res), "chunks"); print(" | ".join(" ".join(("*" if x["k"] else "") + x["t"] for x in c["w"]) for c in res))
