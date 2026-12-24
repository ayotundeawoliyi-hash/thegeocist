# Cast for the Hong Kong "villain hitting" short, drawn with the ricks-clips skill's character code (make_characters.py):
# Tony (office worker), Gary (the lunch-thief coworker), the granny with the slipper, five more grannies, and a crowd.
# Props are drawn in the same ink style and gripped in a hand: slipper, paper doll with a name, $50 note, lunch box,
# chopsticks, coffee cup, a fan of cash. Output: iceland-short/public/hk/chars/<name>.png (600x1000 frame, feet at y=955).
import os, sys, random
sys.path.insert(0, "/home/user/thegeocist/crash-short/chars"); sys.argv = ["x"]
import make_characters as M

OUT = "/home/user/thegeocist/iceland-short/public/hk/chars"
os.makedirs(OUT, exist_ok=True)
INK = M.INK
ARMS = {"rest": ((0.45, 0.55), (0.46, 0.96)), "front": ((0.45, 0.64), (0.09, 0.60)), "up": ((0.62, 0.02), (0.76, -0.42)),
        "half": ((0.60, 0.40), (0.72, 0.10)), "hold": ((0.52, 0.58), (0.30, 0.42)), "raise": ((0.66, -0.05), (0.62, -0.50)),
        "strike": ((0.60, 0.30), (0.70, 0.56)), "out": ((0.70, 0.30), (0.95, 0.30))}

# ---------- props (local units, scaled by s) ----------
def slipper(ang=None, sole="#7a2430", strap="#2f5aa8"):
    def draw(hx, hy, s, side):
        a = ang if ang is not None else side * 22
        sh = "M -21 10 C -33 -40 -32 -104 -15 -132 C -5 -146 11 -146 19 -132 C 34 -104 32 -40 21 10 C 12 19 -12 19 -21 10 Z"
        ins = "M -14 2 C -24 -40 -23 -98 -10 -122 C -3 -132 8 -132 13 -122 C 25 -98 24 -40 14 2 C 8 8 -8 8 -14 2 Z"
        return (f'<g transform="translate({hx:.1f},{hy:.1f}) rotate({a}) scale({s:.3f})">'
                f'<path d="{sh}" fill="{sole}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
                f'<path d="{ins}" fill="#d9b48a" opacity="0.9"/>'
                f'<path d="M -27 -66 Q 0 -100 27 -66 L 25 -50 Q 0 -80 -25 -50 Z" fill="{strap}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
                f'<path d="M -16 -20 L 16 -20" stroke="#5a1a22" stroke-width="3" opacity="0.5"/></g>')
    return draw

def doll(name, col="#c4161c"):
    def draw(hx, hy, s, side):
        body = [(-13, -108), (13, -108), (46, -94), (47, -80), (19, -82), (24, -40), (36, 8), (19, 11), (0, -24), (-19, 11), (-36, 8), (-24, -40), (-19, -82), (-47, -80), (-46, -94)]
        d = "M " + " L ".join(f"{x} {y}" for x, y in body) + " Z"
        s = s * 1.55
        return (f'<g transform="translate({hx + side * 4 * s:.1f},{hy + 62 * s:.1f}) rotate({-side * 6}) scale({s:.3f})">'
                f'<path d="{d}" fill="#fbf6e8" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
                f'<circle cx="0" cy="-128" r="23" fill="#fbf6e8" stroke="{INK}" stroke-width="4"/>'
                f'<path d="M -11 -136 L -3 -131 M 11 -136 L 3 -131" stroke="{col}" stroke-width="3.5" stroke-linecap="round"/>'
                f'<circle cx="-7" cy="-126" r="3" fill="{col}"/><circle cx="7" cy="-126" r="3" fill="{col}"/>'
                f'<path d="M -8 -114 Q 0 -119 8 -114" stroke="{col}" stroke-width="3" fill="none"/>'
                f'<text x="0" y="-52" font-family="DejaVu Sans" font-weight="bold" font-size="17" fill="{col}" text-anchor="middle" textLength="42" lengthAdjust="spacingAndGlyphs">{name}</text></g>')
    return draw

def note(n=1, col="#8a6ad0"):
    def one(rot, dx, dy):
        return (f'<g transform="translate({dx},{dy}) rotate({rot})"><rect x="-8" y="-48" width="104" height="54" rx="4" fill="{col}" stroke="{INK}" stroke-width="4"/>'
                f'<ellipse cx="44" cy="-21" rx="22" ry="17" fill="{M.mix(col, "#ffffff", 0.5)}"/>'
                f'<text x="82" y="-6" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="#ffffff" text-anchor="middle">50</text>'
                f'<text x="10" y="-30" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#ffffff">50</text></g>')
    def draw(hx, hy, s, side):
        inner = "".join(one(-side * (12 + 16 * k), 0, -4 * k) for k in range(n))
        return f'<g transform="translate({hx:.1f},{hy:.1f}) scale({side * s:.3f},{s:.3f})">{inner}</g>'
    return draw

def cup():
    def draw(hx, hy, s, side):
        return (f'<g transform="translate({hx:.1f},{hy + 24 * s:.1f}) rotate({side * 8}) scale({s:.3f})">'
                f'<path d="M -22 -74 L 22 -74 L 17 0 L -17 0 Z" fill="#fbfaf6" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
                f'<path d="M -20 -50 L 20 -50 L 18 -26 L -18 -26 Z" fill="#a8693a" stroke="{INK}" stroke-width="3"/>'
                f'<rect x="-26" y="-86" width="52" height="13" rx="4" fill="#3a2a22" stroke="{INK}" stroke-width="3.5"/>'
                f'<path d="M -6 -100 Q 0 -112 -4 -124 M 8 -98 Q 14 -110 10 -122" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.7"/></g>')
    return draw

def lunchbox():
    def draw(hx, hy, s, side):
        meat = "".join(f'<rect x="{-38 + k * 17}" y="{-46 + (k % 2) * 4}" width="20" height="12" rx="4" transform="rotate({-12 + k * 6} {-28 + k * 17} -40)" fill="#b8432f" stroke="#6a1e14" stroke-width="2.5"/>' for k in range(4))
        return (f'<g transform="translate({hx:.1f},{hy - 4 * s:.1f}) scale({s:.3f})">'
                f'<path d="M -56 -34 L -50 -96 L 50 -96 L 56 -34 Z" fill="#ecebe4" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
                f'<rect x="-58" y="-36" width="116" height="40" rx="8" fill="#f8f7f2" stroke="{INK}" stroke-width="4"/>'
                f'<ellipse cx="0" cy="-38" rx="52" ry="12" fill="#ffffff" stroke="#d8d4c8" stroke-width="2"/>'
                + meat + f'<path d="M 22 -50 Q 40 -62 50 -44 Q 36 -40 22 -50 Z" fill="#4f9a3a" stroke="#2a5a20" stroke-width="2"/>'
                f'<text x="0" y="-8" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#c4161c" text-anchor="middle">TONY</text></g>')
    return draw

def chopsticks():
    def draw(hx, hy, s, side):
        return (f'<g transform="translate({hx:.1f},{hy:.1f}) scale({side * s:.3f},{s:.3f})">'
                f'<path d="M -2 6 L -34 -112 M 6 4 L -18 -116" stroke="#c9a46a" stroke-width="6" stroke-linecap="round"/>'
                f'<path d="M -2 6 L -34 -112 M 6 4 L -18 -116" stroke="{INK}" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>'
                f'<rect x="-36" y="-124" width="20" height="12" rx="4" fill="#b8432f" stroke="#6a1e14" stroke-width="2.5"/></g>')
    return draw

# ---------- clothes ----------
def office_shirt(tie, lanyard="#2f6fd0", stains=0, pocket=True):
    def draw(cx, t, w, h, s):
        out = ""
        for sd in (-1, 1):
            out += f'<path d="M {cx + sd * w * 0.03:.1f} {t - 3:.1f} L {cx + sd * w * 0.19:.1f} {t - 3:.1f} L {cx + sd * w * 0.05:.1f} {t + h * 0.13:.1f} Z" fill="#ffffff" stroke="{INK}" stroke-width="{2.5 * s:.1f}" stroke-linejoin="round"/>'
        out += f'<path d="M {cx - 7 * s:.1f} {t + 5 * s:.1f} L {cx + 7 * s:.1f} {t + 5 * s:.1f} L {cx + 5 * s:.1f} {t + 16 * s:.1f} L {cx - 5 * s:.1f} {t + 16 * s:.1f} Z" fill="{M.mix(tie, INK, 0.2)}" stroke="{INK}" stroke-width="{2.5 * s:.1f}"/>'
        out += f'<path d="M {cx - 5 * s:.1f} {t + 16 * s:.1f} L {cx + 5 * s:.1f} {t + 16 * s:.1f} L {cx + 9 * s:.1f} {t + h * 0.44:.1f} L {cx:.1f} {t + h * 0.52:.1f} L {cx - 9 * s:.1f} {t + h * 0.44:.1f} Z" fill="{tie}" stroke="{INK}" stroke-width="{2.5 * s:.1f}" stroke-linejoin="round"/>'
        out += f'<path d="M {cx - 3 * s:.1f} {t + h * 0.2:.1f} L {cx + 6 * s:.1f} {t + h * 0.26:.1f}" stroke="{M.mix(tie, "#ffffff", 0.4)}" stroke-width="{3 * s:.1f}" opacity="0.7"/>'
        if pocket: out += f'<rect x="{cx + w * 0.12:.1f}" y="{t + h * 0.22:.1f}" width="{22 * s:.1f}" height="{18 * s:.1f}" rx="{3 * s:.1f}" fill="none" stroke="{INK}" stroke-width="{2.5 * s:.1f}" opacity="0.6"/>' \
                       f'<rect x="{cx + w * 0.12 + 5 * s:.1f}" y="{t + h * 0.18:.1f}" width="{4 * s:.1f}" height="{12 * s:.1f}" fill="#2f6fd0"/>'
        if lanyard:
            out += f'<path d="M {cx - w * 0.14:.1f} {t + 2:.1f} Q {cx - w * 0.2:.1f} {t + h * 0.2:.1f} {cx - w * 0.24:.1f} {t + h * 0.40:.1f}" stroke="{lanyard}" stroke-width="{4 * s:.1f}" fill="none"/>'
            bx, by = cx - w * 0.33, t + h * 0.40
            out += f'<rect x="{bx:.1f}" y="{by:.1f}" width="{24 * s:.1f}" height="{30 * s:.1f}" rx="{3 * s:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{2.5 * s:.1f}"/>' \
                   f'<rect x="{bx:.1f}" y="{by:.1f}" width="{24 * s:.1f}" height="{8 * s:.1f}" fill="{lanyard}"/><rect x="{bx + 6 * s:.1f}" y="{by + 11 * s:.1f}" width="{12 * s:.1f}" height="{10 * s:.1f}" fill="#9aa6b8"/>'
        spots = [(-0.12, 0.40, 1.0), (0.16, 0.66, 0.8)][:stains]
        for k, (dx, dy, sc) in enumerate(spots):
            x0, y0, r = cx + dx * w, t + dy * h, 26 * s * sc
            rnd = random.Random(7 + k); import math
            pts = [(x0 + r * (0.72 + 0.5 * rnd.random()) * 1.15 * math.cos(i / 14 * 6.283), y0 + r * (0.72 + 0.5 * rnd.random()) * math.sin(i / 14 * 6.283)) for i in range(14)]
            out += f'<path d="{M.poly(M.catmull(pts + pts[:1], 6))}" fill="#7a4a22" opacity="0.92"/>'
            for j in range(3): out += f'<path d="M {x0 - r * 0.5 + j * r * 0.5:.1f} {y0 + r * 0.6:.1f} l 0 {r * (0.6 + 0.3 * j):.1f}" stroke="#7a4a22" stroke-width="{7 * s:.1f}" stroke-linecap="round"/>'
        return out
    return draw

def granny_top(col, flower, panel=None):
    pc = panel or M.mix(col, INK, 0.28)
    def draw(cx, t, w, h, s):
        out = ""
        for sd in (-1, 1):
            out += f'<path d="M {cx + sd * w * 0.12:.1f} {t - 2:.1f} L {cx + sd * w * 0.55:.1f} {t + h * 0.05:.1f} L {cx + sd * w * 0.62:.1f} {t + h * 0.95:.1f} L {cx + sd * w * 0.2:.1f} {t + h * 0.98:.1f} Z" fill="{pc}" opacity="0.9"/>'
        rnd = random.Random(int(col[1:], 16) % 997)
        for i in range(16):
            x, y = cx + (rnd.random() - 0.5) * w * 0.34, t + h * (0.12 + 0.8 * rnd.random())
            out += "".join(f'<circle cx="{x + 5 * s * M.math.cos(a * 1.2566):.1f}" cy="{y + 5 * s * M.math.sin(a * 1.2566):.1f}" r="{3.4 * s:.1f}" fill="{flower}"/>' for a in range(5)) if hasattr(M, "math") else ""
            out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{2.6 * s:.1f}" fill="#f6e27a"/>'
        for i in range(4): out += f'<circle cx="{cx - w * 0.17:.1f}" cy="{t + h * (0.18 + 0.2 * i):.1f}" r="{4.5 * s:.1f}" fill="#f4f1ea" stroke="{INK}" stroke-width="{2 * s:.1f}"/>'
        return out
    return draw

if not hasattr(M, "math"):
    import math as _m; M.math = _m

# ---------- the characters ----------
TONY = dict(id="tony", seed=51, face_dir=1, torso="#f2f4f8", build="regular", pants="#2f3a52",
            hat=M.make_hair("bowl", "#1f1a1c", 51), behind=M.make_behind("bowl", "#1f1a1c", 51), torso_extra=office_shirt("#2f5fb0"))
GARY = dict(id="gary", seed=63, face_dir=-1, torso="#9fd0b4", build="thin", pants="#3b3f52",
            hat=M.make_hair("spiky", "#6a4024", 63), behind=M.make_behind("spiky", "#6a4024", 63), torso_extra=office_shirt("#c8323a", "#d0482f"))
GRAN = dict(id="granny", seed=77, face_dir=1, torso="#b23c5a", build="chubby", scale=0.92, leg_len=0.42, pants="#3b3f52",
            hat=M.make_hair("curly", "#dcd8d0", 77), behind=M.make_behind("curly", "#dcd8d0", 77), torso_extra=granny_top("#b23c5a", "#f6c2d0"))
GRANNIES = [
    dict(id="g1", seed=81, face_dir=-1, torso="#3f7fc6", build="chubby", scale=0.9, leg_len=0.42, pants="#2a2f3c",
         hat=M.make_hair("curly", "#cfcbc4", 81), behind=M.make_behind("curly", "#cfcbc4", 81), torso_extra=granny_top("#3f7fc6", "#ffffff")),
    dict(id="g2", seed=85, face_dir=1, torso="#4f9a5a", build="regular", scale=0.9, leg_len=0.42, pants="#3b3f52",
         hat=M.hair_front("bob", "#e6e2da", 85), behind=M.hair_back("bob", "#e6e2da", 85), torso_extra=granny_top("#4f9a5a", "#f2e27a")),
    dict(id="g3", seed=89, face_dir=-1, torso="#d9772e", build="chubby", scale=0.88, leg_len=0.42, pants="#4a3b33",
         hat=M.make_hair("curly", "#9a948c", 89), behind=M.make_behind("curly", "#9a948c", 89), torso_extra=granny_top("#d9772e", "#fff1c2")),
    dict(id="g4", seed=93, face_dir=1, torso="#7a5ac0", build="regular", scale=0.9, leg_len=0.42, pants="#2f3a52",
         hat=M.hair_front("bob", "#bdb8b0", 93), behind=M.hair_back("bob", "#bdb8b0", 93), torso_extra=granny_top("#7a5ac0", "#f6c2f0")),
    dict(id="g5", seed=97, face_dir=-1, torso="#2fa3a0", build="chubby", scale=0.9, leg_len=0.42, pants="#3a3a48",
         hat=M.make_hair("curly", "#f0ece6", 97), behind=M.make_behind("curly", "#f0ece6", 97), torso_extra=granny_top("#2fa3a0", "#ffd0d8")),
]
ACC = {"gary": M.glasses_overlay}

def render(c, name, arms, face, hold=None, width=600, torso=None):
    cc = dict(c); cc["arms"] = arms if isinstance(arms, dict) else {"both": ARMS[arms]}
    fn = M.face_lib2(face); acc = ACC.get(c["id"]); cc["face"] = M.with_overlay(fn, acc) if acc else fn
    if hold: cc["hold"] = hold
    if torso: cc["torso_extra"] = torso
    svg = f"{OUT}/{name}.svg"; open(svg, "w").write(M.svg_doc(M.character(cc, 300, 950), 600, 1000)); M.to_png(svg, svg[:-4] + ".png", width); os.remove(svg)

n = 0
TF = ["suspicious", "unimpressed", "smirk", "oh", "stunned", "nervous", "grin", "yell", "content", "wow", "big_laugh", "bored"]
for p in ["rest", "front", "half"]:
    for f in TF: render(TONY, f"tony_{p}_{f}", p, f, width=900); n += 1
for f in ["grin", "smirk", "suspicious", "nervous", "stunned"]:
    render(TONY, f"tony_money_{f}", {"L": ARMS["rest"], "R": ARMS["hold"]}, f, {"R": note()}, 900); n += 1
    render(TONY, f"tony_doll_{f}", {"L": ARMS["rest"], "R": ARMS["hold"]}, f, {"R": doll("GARY")}, 900); n += 1

GF = ["smirk", "big_laugh", "nervous", "stunned", "oh", "yell", "grin", "bored", "scream", "content", "suspicious"]
for p in ["rest", "front", "half", "up"]:
    for f in GF: render(GARY, f"gary_{p}_{f}", p, f, width=900); n += 1
for f in ["smirk", "blissful", "content", "oh", "nervous"]:
    render(GARY, f"gary_lunch_{f}", {"L": ARMS["hold"], "R": ARMS["hold"]}, f, {"L": lunchbox(), "R": chopsticks()}, 900); n += 1
for f in ["content", "smirk", "bored"]:
    render(GARY, f"gary_cup_{f}", {"L": ARMS["rest"], "R": ARMS["hold"]}, f, {"R": cup()}, 900); n += 1
for k in (1, 2):
    for f in ["scream", "stunned", "nervous", "oh"]:
        render(GARY, f"gary_spill{k}_{f}", "up" if f == "scream" else "out", f, None, 900, office_shirt("#c8323a", "#d0482f", stains=k)); n += 1
for f in ["smirk", "grin", "stunned", "nervous", "oh"]:
    render(GARY, f"gary_doll_{f}", {"L": ARMS["rest"], "R": ARMS["hold"]}, f, {"R": doll("TONY")}, 900); n += 1
    render(GARY, f"gary_money_{f}", {"L": ARMS["rest"], "R": ARMS["hold"]}, f, {"R": note()}, 900); n += 1

NF = ["content", "grin", "smirk", "suspicious", "yell", "big_laugh", "bored", "unimpressed", "oh", "blissful"]
for p in ["rest", "front", "half"]:
    for f in NF: render(GRAN, f"granny_{p}_{f}", p, f, width=900); n += 1
for f in ["yell", "grin", "content", "suspicious", "big_laugh"]:
    render(GRAN, f"granny_raise_{f}", {"L": ARMS["rest"], "R": ARMS["raise"]}, f, {"R": slipper()}, 900); n += 1
    render(GRAN, f"granny_strike_{f}", {"L": ARMS["rest"], "R": ARMS["strike"]}, f, {"R": slipper(ang=124)}, 900); n += 1
for f in ["big_laugh", "grin", "blissful", "smirk", "content"]:
    render(GRAN, f"granny_cash_{f}", "up", f, {"L": note(3, "#8a6ad0"), "R": note(3, "#3f9a6a")}, 900); n += 1
    render(GRAN, f"granny_take_{f}", {"L": ARMS["out"], "R": ARMS["out"]}, f, None, 900); n += 1
for g in GRANNIES:
    for f in ["yell", "content", "bored"]:
        render(g, f"{g['id']}_raise_{f}", {"L": ARMS["rest"], "R": ARMS["raise"]}, f, {"R": slipper(sole=random.Random(g["seed"]).choice(["#7a2430", "#2a2a30", "#5a3b2a"]))}, 600); n += 1
        render(g, f"{g['id']}_strike_{f}", {"L": ARMS["rest"], "R": ARMS["strike"]}, f, {"R": slipper(ang=124)}, 600); n += 1
    render(g, f"{g['id']}_rest_bored", "rest", "bored", None, 600); n += 1

# the crowd: 40 grown-ups (office workers, aunties, students, tourists)
rnd = random.Random(2027)
BOY = ["bowl", "spiky", "curly", "messy", "bald", "cap", "beanie"]
GIRL = ["long", "ponytail", "bob", "braids", "long"]
FACES = ["bored", "unimpressed", "content", "oh", "suspicious", "smirk", "nervous", "grin"]
HAIRS = ["#1f1a1c", "#3b2a20", "#5a3b24", "#1f1a1c", "#8a4f2a", "#2a2224", "#c9c4bd"]
SH = ["#ef8a2e", "#3f8fd6", "#e04b4b", "#43a86b", "#8e5bd0", "#f2c230", "#2fb3b0", "#ea6fa4", "#6c7a89", "#f08c5a", "#f2f4f8", "#9fd0b4", "#2f3a52"]
for i in range(40):
    girl = i % 2 == 1; hair = rnd.choice(HAIRS); shirt = SH[(i * 5) % len(SH)]
    c = dict(id="crowd", seed=300 + i * 11, face_dir=rnd.choice([-1, 1]), torso=shirt, build=rnd.choice(["thin", "regular", "regular", "chubby", "stocky"]),
             leg_len=rnd.uniform(0.9, 1.1), scale=rnd.uniform(0.92, 1.04), pants=rnd.choice(["#2f4c8a", "#3a3a48", "#4a3b33", "#2c5d4a", "#2a2a30"]))
    if i % 4 == 0: c["torso_extra"] = office_shirt(rnd.choice(["#c8323a", "#2f5fb0", "#2a2a30", "#6a3a8a"]), rnd.choice(["#2f6fd0", "#d0482f", None]))
    else: c["torso_extra"] = M.make_pattern(rnd.choice(["stripes", "dots", "plain", "collar"]), shirt)
    if girl:
        st = rnd.choice(GIRL); c.update(hat=M.hair_front(st, hair, c["seed"]), behind=M.hair_back(st, hair, c["seed"]))
        if rnd.random() < 0.4: c["skirt"] = rnd.choice(["#2f4c8a", "#3a3a48", "#b23c5a", "#e8e2d4"])
    else:
        st = rnd.choice(BOY); col = rnd.choice(["#d8423a", "#3f8fd6", "#43a86b", "#f2c230"]) if st in ("cap", "beanie") else hair
        c.update(hat=M.make_hair(st, col, c["seed"]), behind=M.make_behind(st, hair, c["seed"]))
    hold = None
    if i % 5 == 2: hold = {"R": doll(rnd.choice(["BOSS", "EX", "LANDLORD", "KEVIN", "MAY", "UNCLE"]))}
    elif i % 7 == 3: hold = {"R": note()}
    render(c, f"crowd_{i:02d}", {"L": ARMS["rest"], "R": ARMS["hold"] if hold else ARMS[rnd.choice(["rest", "rest", "front"])]}, FACES[(i * 3) % len(FACES)], hold, 420); n += 1
print("sprites", n)
