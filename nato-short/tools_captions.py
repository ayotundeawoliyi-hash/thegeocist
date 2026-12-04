# words.json -> captions.ts: chunks of 1-3 words (<= 13 chars), phrase joins kept together, key words in yellow
import json, re, sys
words = json.load(open(sys.argv[1])); out = sys.argv[2]
JOIN = [("stealth", "jet"), ("78", "days"), ("short", "radar"), ("long", "waves"), ("two", "missiles"), ("dale", "zelko"), ("march", "27th"), ("human", "rights"), ("became", "friends"), ("similar", "routes"), ("night", "after"), ("faint", "blip")]
KEY = {"soviet", "missile", "1960s", "invisible", "stealth jet", "1999,", "1999", "nato", "yugoslavia", "78 days", "kosovo", "f-117", "nighthawk", "radar", "zoltán", "dani", "s-125", "flat", "short radar", "long waves", "faint", "seconds", "moving", "similar routes", "march 27th", "belgrade", "faint blip", "two missiles", "exploded", "dale zelko", "ejected", "rescued", "first", "combat", "june", "500", "civilians", "became friends", "how…"}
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
open(out, "w").write("// word-by-word captions (generated from nato-short/voice/words.json): chunks of 1-3 words, key words in yellow\n"
    "export type Cap = { s: number; e: number; w: { t: string; k: boolean }[] };\nexport const CAPS: Cap[] = " + json.dumps(res) + ";\n")
print(len(res), "chunks")
for c in res[:60]: print(c["s"], " ".join(("*" if x["k"] else "") + x["t"] for x in c["w"]))
