# Writes out/final/shots.json (shot ranges, crossfade windows, flash, planned cuts + impact kicks) from story.ts for short_qa.py
import json, re
src = open("src/videos/iceland/story.ts", encoding="utf-8").read()
total = int(re.search(r"TOTAL = (\d+)", src).group(1))
shots = [{"id": int(i), "a": int(a), "b": int(b) if b != "TOTAL" else total} for i, a, b in re.findall(r"\{ id: (\d+), a: (\d+), b: (\w+),", src)]
xf = {int(k): int(v) for k, v in re.findall(r"(\d+): (\d+)", re.search(r"XFADE[^=]*= \{([^}]*)\}", src).group(1))}
flash = int(re.search(r"FLASH_AT = (\d+)", src).group(1))
ev = {k: float(v) for k, v in re.findall(r"^\s+(\w+): ([\d.]+),", src, re.M)}
xfade = [[s["a"] - xf[s["id"]] // 2, s["a"] + xf[s["id"]] // 2] for s in shots if s["id"] in xf]
cuts = []
for expr in re.findall(r"\{ f: ([^,]+), cut: true", src):
    m = re.match(r"F\((?:EV\.)?([\w.]+)\)\s*([+-]\s*\d+)?", expr.strip())
    if m:
        base = ev.get(m.group(1), None) if not re.match(r"[\d.]+$", m.group(1)) else float(m.group(1))
        f = round(base * 30) + (int(m.group(2).replace(" ", "")) if m.group(2) else 0)
    else:
        f = int(expr)
    cuts.append([f, f])
kicks = []
m = re.search(r"const KICKS[^=]*= \[(.*?)\];", src, re.S)
for t0, _ in re.findall(r"\[EV\.(\w+)(?: \+ [\d.]+)?, ([\d.]+)\]", m.group(1)):
    f0 = round(ev[t0] * 30); kicks.append([f0, f0 + 8])
# big crowd flips (stand textures switch on goals) and the city rise are planned changes too
json.dump({"shots": shots, "xfade": xfade, "flash": [flash, flash + 4], "planned": cuts + kicks}, open("out/final/shots.json", "w"), indent=1)
print(len(shots), "shots; xfades", xfade, "; cuts", [c[0] for c in cuts], "; kicks", [k[0] for k in kicks])
