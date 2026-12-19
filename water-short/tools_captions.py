# words.json -> captions.ts: chunks of 1-3 words (<= 13 chars), phrase joins kept together, key words in yellow
import json, re, sys
words = json.load(open(sys.argv[1])); out = sys.argv[2]
JOIN = [("pop", "up"), ("root", "zone"), ("half", "time"), ("next", "time"), ("stop", "short"), ("slow", "down"), ("manchester", "city"), ("quick", "passing"), ("whole", "machine"), ("speeding", "up"), ("big", "stadiums")]
KEY = {"watered", "kick-off", "sprinklers", "ball", "dry", "friction", "bobble", "stop short", "water", "skids", "less", "faster", "smoother", "predictable", "short", "wet", "quick passing", "whole machine", "pipes", "sand", "root zone", "drains", "gravel", "drainage", "heating", "winter", "three", "20,000", "20", "tons", "half time", "speeding up", "game", "barcelona", "manchester city", "not",
 "moon", "free kick", "108", "one", "same", "no", "air", "curve", "dip", "swerve", "dead straight", "six times", "weaker", "rising", "24", "10", "crossbar",
       "stadium", "300", "11", "45", "half a", "kilometer", "hardest", "211", "two kilometers", "minute", "25", "30", "gentle pass", "three whole", "keeper", "always wins", "fast"}
toks = []
for w in words:
    t = re.sub(r"[^\w'%-]", "", w["w"]); end_p = bool(re.search(r"[.,?!;:]$", w["w"]))
    toks.append({"t": t, "s": w["s"], "e": w["e"], "p": end_p})
# merge joins into single tokens
m = []
i = 0
while i < len(toks):
    if i + 1 < len(toks) and (toks[i]["t"].lower(), toks[i + 1]["t"].lower()) in JOIN and not toks[i]["p"]:
        m.append({"t": toks[i]["t"] + " " + toks[i + 1]["t"], "s": toks[i]["s"], "e": toks[i + 1]["e"], "p": toks[i + 1]["p"]}); i += 2
    else: m.append(toks[i]); i += 1
caps, cur = [], []
def flush():
    global cur
    if cur: caps.append(cur); cur = []
for t in m:
    if cur and (len(cur) >= 3 or len(" ".join(x["t"] for x in cur + [t])) > 13): flush()
    cur.append(t)
    if t["p"]: flush()
flush()
res = []
for k, c in enumerate(caps):
    s = c[0]["s"]; e = caps[k + 1][0]["s"] if k + 1 < len(caps) else c[-1]["e"] + 0.6
    e = min(e, c[-1]["e"] + 0.7)
    res.append({"s": round(s, 2), "e": round(e, 2), "w": [{"t": x["t"], "k": x["t"].lower() in KEY} for x in c]})
open(out, "w").write("// word-by-word captions (generated from water-short/voice/words.json): chunks of 1-3 words, key words in yellow\n"
    "export type Cap = { s: number; e: number; w: { t: string; k: boolean }[] };\nexport const CAPS: Cap[] = " + json.dumps(res) + ";\n")
print(len(res), "chunks")
for c in res[:60]: print(c["s"], " ".join(("*" if x["k"] else "") + x["t"] for x in c["w"]))
