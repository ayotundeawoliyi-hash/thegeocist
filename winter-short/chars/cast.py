"""Cast of the winter-mechanic short, drawn with the same kit as the ninja short (dipper-short/chars2d/mstyle.py via
ninja-short/chars/cast.py): bell bodies, round white heads, thick ink, brows on every face, black ball hands, round boots.
Modern winter clothes instead of old Japan.

  ron      the mechanic: navy coveralls with a name patch, red trucker cap, grey stubble moustache, a wrench
  dale     the sheriff; earl hank walt benny lou frank: drivers in the queue; timmy: a kid. Men and boys only.
Run: python3 cast.py OUTDIR [names...] [--variants]  ->  OUTDIR/<name>[_face].png (+ lineup.png)
"""
import os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../ninja-short/chars"))
sys.path.insert(0, os.path.join(HERE, "../../dipper-short/chars2d"))
import cast as NJ
from cast import legs, rest_rec, rig_arm, RIG, rig_mark
import mstyle as M
from mstyle import Doc, INK, FACE, mix, ink, bell, painted, arm, hand, head, head_line, face_mark, clean_shape, turned
from mstyle import soft_brow, lid_eye, oval_eye, line_mouth, mood_face, hair_cap


def beanie(d, color, band=None, pom=True):
    """a knitted beanie pulled over the top of the head: rib lines, a folded band, a pompom"""
    band = band or mix(color, INK, 0.2)
    cap = "M -104,-40 C -108,-120 -56,-160 0,-160 C 56,-160 108,-120 104,-40 Z"
    def inner(d):
        d.add(turned(16))
        for k in range(-4, 5):
            d.add(f'<path d="M {k*22},-150 Q {k*24},-100 {k*25},-48" fill="none" stroke="{mix(color, INK, 0.3)}" stroke-width="3" opacity="0.6"/>')
        d.add('</g>')
    clean_shape(d, cap, color, light=0.3, dark=0.3, inner=inner)
    clean_shape(d, "M -110,-58 C -60,-74 60,-74 110,-58 L 108,-30 C 60,-44 -60,-44 -108,-30 Z", band, light=0.2, dark=0.3)
    if pom:
        d.add(f'<circle cx="6" cy="-168" r="24" fill="{mix(color, "#ffffff", 0.35)}" {ink(7)}/>')


def trucker(d, color, front="#F1ECE0"):
    """a trucker cap: a dome with a pale front panel and a bill out to the facing side (viewer-left)"""
    clean_shape(d, "M -100,-46 C -104,-128 -50,-156 4,-156 C 58,-154 104,-124 100,-46 Z", color, light=0.3, dark=0.3)
    clean_shape(d, "M -96,-50 C -96,-118 -50,-146 -6,-148 L -4,-56 Z", front, light=0.15, dark=0.2)
    clean_shape(d, "M -98,-52 C -150,-50 -186,-40 -196,-24 C -160,-30 -120,-36 -96,-34 Z", mix(color, INK, 0.15), light=0.2, dark=0.3)
    d.add(f'<circle cx="4" cy="-156" r="8" fill="{color}" {ink(5)}/>')


def scarf(d, top, wt, color):
    d.add(f'<path d="M {-wt/2+4},{top-4} C -30,{top+18} 30,{top+18} {wt/2-4},{top-4} L {wt/2-8},{top+22} C 30,{top+40} -30,{top+40} {-wt/2+8},{top+22} Z" fill="{color}" {ink(6)}/>')
    d.add(f'<path d="M 18,{top+24} L 30,{top+92} L 54,{top+88} L 40,{top+22} Z" fill="{mix(color, INK, 0.12)}" {ink(6)}/>')
    for k in range(3):
        d.add(f'<path d="M {31+k*8},{top+90-k} L {33+k*8},{top+104}" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')


# back view (seen from behind, e.g. through a car's rear window): no face, hair at the back of the head, the hat from behind
NOARMS = {"on": False}   # drivers: no drawn arms (3D arms hold the steering wheel in the car)
BACK = {"on": False, "hair": "#3A2E26", "kind": "hair", "scarf": None, "quiff": 0}


def back_hair(d, color, quiff=0, low=84):
    """hair over the back of the head down to the nape"""
    q = quiff
    clean_shape(d, f"M -106,16 C -112,-70 -60,{-122-q} 0,{-124-q} C 60,{-122-q} 112,-70 106,16 C 90,{low-24} 50,{low} 0,{low} C -50,{low} -90,{low-24} -106,16 Z", color, light=0.25, dark=0.3,
                inner=lambda d: [d.add(f'<path d="M {k*26},{-100-q*0.5} Q {k*30},-20 {k*24},{low-12}" fill="none" stroke="{mix(color, INK, 0.35)}" stroke-width="3" opacity="0.6"/>') for k in range(-3, 4)])


def back_headwear(d, kind, hair, quiff=0):
    if kind == "hair": back_hair(d, hair, quiff); return
    back_hair(d, hair, 0, low=80)
    if kind.startswith("beanie"): beanie(d, kind.split(":")[1], band=(kind.split(":")[2] if kind.count(":") > 1 else None), pom=not kind.endswith("nopom"))
    elif kind.startswith("trucker"):
        c = kind.split(":")[1]
        clean_shape(d, "M -100,-46 C -104,-128 -50,-156 0,-156 C 50,-156 104,-128 100,-46 Z", c, light=0.3, dark=0.3)
        d.add(f'<path d="M -30,-46 C -30,-78 30,-78 30,-46 Z" fill="{hair}" {ink(5)}/><path d="M -34,-62 L 34,-62" stroke="{mix(c, INK, 0.3)}" stroke-width="8"/>')
        d.add(f'<circle cx="0" cy="-156" r="8" fill="{c}" {ink(5)}/>')
    elif kind.startswith("flat"):
        c = kind.split(":")[1]; clean_shape(d, "M -104,-44 C -108,-124 -50,-150 0,-150 C 50,-150 108,-124 104,-44 Z", c, light=0.3, dark=0.3)
    elif kind == "campaign": campaign_hat(d)


def _person(cid, seed, coat, wt, wb, bot, eyes, brow, headwear, puffer=True, zip_col="#D8DCE2", extra=None, boots="#2B2A30", under_face=None):
    if BACK["on"]:
        zip_col = None; extra = (lambda d, top, bot: d.add(f'<path d="M {-wt/2+4},{top-4} C -30,{top+18} 30,{top+18} {wt/2-4},{top-4} L {wt/2-8},{top+22} C 30,{top+40} -30,{top+40} {-wt/2+8},{top+22} Z" fill="{BACK["scarf"]}" {ink(6)}/>')) if BACK["scarf"] else None
    d = Doc(cid, seed=seed)
    d.vb = (-300, -200, 600, 790)
    top = 90
    legs(d, bot, boots)
    def inner(d):
        if puffer:   # quilted puffer jacket: soft horizontal baffles
            for k in range(1, 6):
                y = top + k * (bot - top) / 6
                d.add(f'<path d="M {-wb/2+6},{y} Q 0,{y+10} {wb/2-6},{y}" fill="none" stroke="{mix(coat, INK, 0.35)}" stroke-width="4" opacity="0.75"/>')
        if zip_col: d.add(f'<path d="M -6,{top+6} L -10,{bot-4}" stroke="{zip_col}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>')
        else: d.add(f'<path d="M 0,{top+30} L 0,{bot-10}" stroke="{mix(coat, INK, 0.3)}" stroke-width="4" opacity="0.5"/>')   # back seam
        if extra: extra(d, top, bot)
    painted(d, bell(top, bot, wt, wb), coat, rim="#E4ECF8", rim_op=0.5, folds=[(-52, top + 220, bot), (50, top + 220, bot)], inner=inner)
    for k, s in (() if NOARMS["on"] else ((0, 1), (1, -1))):   # arms down the sides, hands by the hips
        rest_rec(d, k, (s * (wt/2 - 6), top + 46), [None, (s * (wt/2 + 26), top + 120)], (s * (wb/2 + 6), top + 196))
        if RIG.get(f"a{k}"): rig_arm(d, k, (s * (wt/2 - 6), top + 46), None, None, r=18)
        else:
            arm(d, [(s * (wt/2 - 6), top + 46), (s * (wt/2 + 26), top + 120), (s * (wb/2 + 6), top + 192)])
            hand(d, s * (wb/2 + 6), top + 196, r=18)
    rig_mark(d, "H")
    head(d); head_line(d)
    if BACK["on"]:
        d.clean = True; back_headwear(d, BACK["kind"], BACK["hair"], BACK["quiff"]); d.clean = False
        if getattr(d, "post", None): d.body.extend(d.post); d.post = []
        d.rbot = bot; return d
    d.clean = True; headwear(d); d.clean = False
    face_mark(d)
    if under_face: under_face(d)   # a beard: drawn on the face, under the eyes and mouth
    if not mood_face(d, brow=brow, ey=14, my=60, bt=9):
        eyes(d)
    if getattr(d, "post", None): d.body.extend(d.post); d.post = []   # front arms (a wave) over the face
    d.rbot = bot
    return d


def ron():
    def eyes(d):
        soft_brow(d, -44, -20, 0.1, w=20, t=12, color="#6A6670"); soft_brow(d, 26, -22, -0.1, w=20, t=12, color="#6A6670")
        lid_eye(d, -42, 16, w=17, h=22, lid=28, cover=0.45); lid_eye(d, 24, 16, w=17, h=22, lid=28, cover=0.45)
        d.add(f'<path d="M -22,74 Q -8,80 8,74" fill="none" {ink(6)}/>')
    def extra(d, top, bot):   # name patch, chest pocket, a wrench in the leg pocket
        d.add(f'<ellipse cx="44" cy="{top+64}" rx="30" ry="16" fill="#F4F0E6" {ink(4)}/>')
        d.add(f'<text x="44" y="{top+70}" font-family="Inter, DejaVu Sans, sans-serif" font-weight="900" font-size="18" text-anchor="middle" fill="#B3141C">RON</text>')
        d.add(f'<rect x="-70" y="{top+52}" width="44" height="38" rx="5" fill="none" {ink(4)}/>')
        d.add(f'<path d="M 66,{top+200} L 74,{top+262}" stroke="#AEB4BC" stroke-width="12" stroke-linecap="round"/><circle cx="64" cy="{top+196}" r="12" fill="none" stroke="#AEB4BC" stroke-width="7"/>')
        d.add(f'<path d="M -90,{top+150} L 90,{top+150}" stroke="{mix("#2F4A78", INK, 0.4)}" stroke-width="5"/>')
    return _person("ron", 51, "#2F4A78", 170, 224, 350, eyes, "#6A6670", lambda d: trucker(d, "#C0242C"), puffer=False, zip_col="#C9CED6", extra=extra, boots="#3A2A20", under_face=lambda d: M.stache(d, -8, 50, color="#7C7882"))


def _drv(cid, seed, coat, hw, eyes_kind, brow="#2E2622", wt=150, wb=200, bot=340, scarf_col=None):
    def eyes(d):
        if eyes_kind == "calm":
            soft_brow(d, -44, -20, -0.12, w=17, t=10, color=brow); soft_brow(d, 26, -20, 0.12, w=17, t=10, color=brow)
            oval_eye(d, -42, 14, w=17, h=24); oval_eye(d, 24, 14, w=17, h=24); line_mouth(d, "smile", -8, 60, w=24)
        elif eyes_kind == "tired":
            soft_brow(d, -44, -16, 0.0, w=18, t=10, color=brow); soft_brow(d, 26, -16, 0.0, w=18, t=10, color=brow)
            lid_eye(d, -42, 16, w=17, h=21, lid=27, cover=0.55); lid_eye(d, 24, 16, w=17, h=21, lid=27, cover=0.55); (line_mouth(d, "smile", -8, 62, w=24) if FACE["talk"] else d.add(f'<path d="M -20,62 L 4,62" fill="none" {ink(6)}/>'))
        else:   # eager
            soft_brow(d, -44, -26, -0.2, w=16, t=9, color=brow); soft_brow(d, 26, -26, 0.2, w=16, t=9, color=brow)
            oval_eye(d, -42, 14, w=19, h=27); oval_eye(d, 24, 14, w=19, h=27); line_mouth(d, "smile", -8, 58, w=28)
    extra = (lambda d, top, bot: scarf(d, top, wt, scarf_col)) if scarf_col else None
    return _person(cid, seed, coat, wt, wb, bot, eyes, brow, hw, extra=extra)


def campaign_hat(d, color="#8A6A3E"):
    """the sheriff's wide-brim campaign hat with a pinched crown and a gold band"""
    clean_shape(d, "M -190,-52 C -150,-70 150,-70 190,-52 C 150,-36 -150,-36 -190,-52 Z", color, light=0.25, dark=0.3)
    clean_shape(d, "M -88,-60 C -92,-120 -60,-170 -20,-168 L 0,-150 L 20,-168 C 60,-170 92,-120 88,-60 Z", color, light=0.3, dark=0.3)
    d.add(f'<path d="M -88,-66 C -40,-76 40,-76 88,-66" fill="none" stroke="#D9A82A" stroke-width="10"/>')


def sheriff_as(cid="dale"):
    def eyes(d):
        soft_brow(d, -42, -22, 0.28, w=19, t=12, color="#3A2E26"); soft_brow(d, 24, -22, -0.28, w=19, t=12, color="#3A2E26")
        lid_eye(d, -42, 14, w=17, h=21, lid=27, cover=0.42); lid_eye(d, 24, 14, w=17, h=21, lid=27, cover=0.42)
        d.add(f'<path d="M -20,72 L 4,70" fill="none" {ink(6)}/>')
    def extra(d, top, bot):   # star badge, belt with buckle, shirt pockets
        import math
        pts = " ".join(f"{48+ (22 if k%2==0 else 9)*math.cos(-math.pi/2+k*math.pi/5):.1f},{top+70+(22 if k%2==0 else 9)*math.sin(-math.pi/2+k*math.pi/5):.1f}" for k in range(10))
        d.add(f'<polygon points="{pts}" fill="#E8C34A" {ink(4)}/>')
        d.add(f'<rect x="-70" y="{top+56}" width="40" height="34" rx="4" fill="none" {ink(4)}/>')
        d.add(f'<path d="M {-110},{top+176} L 110,{top+176}" stroke="#3A2A20" stroke-width="16"/><rect x="-22" y="{top+166}" width="28" height="22" rx="3" fill="#D9A82A" {ink(4)}/>')
    return _person(cid, 71, "#C2A878", 172, 236, 352, eyes, "#3A2E26", campaign_hat, puffer=False, zip_col="#8A7650", extra=extra, boots="#3A2A20", under_face=lambda d: M.stache(d, -8, 48, color="#3A2E26"))


def kid_as(cid="timmy", seed=81, coat="#2FA39A", brow="#4A2E1A", hw=None, scarf_col="#E2702A"):
    def eyes(d):
        soft_brow(d, -44, -28, -0.2, w=15, t=9, color=brow); soft_brow(d, 26, -28, 0.2, w=15, t=9, color=brow)
        oval_eye(d, -42, 14, w=20, h=28); oval_eye(d, 24, 14, w=20, h=28); line_mouth(d, "smile", -8, 58, w=30)
    hw = hw or (lambda d: beanie(d, "#F2C230", band="#E2702A"))
    d = _person(cid, seed, coat, 130, 168, 300, eyes, brow, hw, extra=(lambda d, t, b: scarf(d, t, 130, scarf_col)) if scarf_col else None)
    return d


def beard(d, color):
    """a short full beard round the jaw, under the mouth"""
    clean_shape(d, "M -96,10 C -92,70 -50,104 -8,106 C 36,104 80,74 92,12 C 76,40 50,52 30,44 C 10,58 -28,58 -48,44 C -68,52 -86,40 -96,10 Z", color, light=0.2, dark=0.3)
    # a bare patch round the mouth (lips show through the beard), so the mouth and talk frames read
    d.add(f'<ellipse cx="-8" cy="66" rx="30" ry="15" fill="#F6F4F7" stroke="{mix(color, INK, 0.4)}" stroke-width="3"/>')


def flat_cap(d, color):
    """a tweed flat cap with a short peak to the facing side"""
    clean_shape(d, "M -104,-44 C -108,-120 -40,-150 20,-146 C 80,-142 110,-100 102,-50 Z", color, light=0.3, dark=0.3)
    clean_shape(d, "M -100,-48 C -140,-48 -168,-40 -176,-30 C -150,-30 -120,-34 -96,-36 Z", mix(color, INK, 0.2), light=0.2, dark=0.3)


def _man(cid, seed, coat, hw, eyes_kind, brow="#2E2622", wt=150, wb=204, bot=340, scarf_col=None, chin=None, glasses=False, stache=None):
    """a townsman: a resting face kind (eager, calm, tired, grumpy) plus optional beard, moustache, glasses"""
    def eyes(d):
        if eyes_kind == "calm":
            soft_brow(d, -44, -20, -0.12, w=18, t=11, color=brow); soft_brow(d, 26, -20, 0.12, w=18, t=11, color=brow)
            oval_eye(d, -42, 14, w=17, h=24); oval_eye(d, 24, 14, w=17, h=24)
        elif eyes_kind == "tired":
            soft_brow(d, -44, -16, 0.0, w=19, t=11, color=brow); soft_brow(d, 26, -16, 0.0, w=19, t=11, color=brow)
            lid_eye(d, -42, 16, w=17, h=21, lid=27, cover=0.55); lid_eye(d, 24, 16, w=17, h=21, lid=27, cover=0.55)
        elif eyes_kind == "grumpy":
            soft_brow(d, -42, -20, 0.3, w=20, t=13, color=brow); soft_brow(d, 24, -20, -0.3, w=20, t=13, color=brow)
            lid_eye(d, -42, 16, w=17, h=21, lid=27, cover=0.45); lid_eye(d, 24, 16, w=17, h=21, lid=27, cover=0.45)
        else:
            soft_brow(d, -44, -26, -0.2, w=17, t=10, color=brow); soft_brow(d, 26, -26, 0.2, w=17, t=10, color=brow)
            oval_eye(d, -42, 14, w=19, h=27); oval_eye(d, 24, 14, w=19, h=27)
        if glasses: M.glasses(d, (-42, 24), 16, r=25)
        if FACE["talk"]: line_mouth(d, "smile", -8, 62, w=26)
        elif eyes_kind == "grumpy": d.add(f'<path d="M -24,70 Q -8,62 8,70" fill="none" {ink(6)}/>')
        elif eyes_kind == "tired": d.add(f'<path d="M -20,64 L 4,64" fill="none" {ink(6)}/>')
        else: line_mouth(d, "smile", -8, 60 if not stache else 68, w=26)
    extra = (lambda d, top, bot: scarf(d, top, wt, scarf_col)) if scarf_col else None
    return _person(cid, seed, coat, wt, wb, bot, eyes, brow, hw, extra=extra, under_face=(lambda d: (beard(d, chin) if chin else None, M.stache(d, -8, 48, color=stache) if stache else None)) if (chin or stache) else None)


CHARS = {
    "ron": ron,
    "dale": lambda: sheriff_as("dale"),
    "earl": lambda: _man("earl", 61, "#3F6E4E", lambda d: hair_cap(d, "#5A3A22"), "tired", brow="#5A3A22", stache="#5A3A22"),
    "hank": lambda: _man("hank", 62, "#2D3138", lambda d: hair_cap(d, "#C9A35A", quiff=18), "eager", brow="#9A7A3A", wt=176, wb=236, bot=350),
    "walt": lambda: _man("walt", 63, "#5B7FB8", lambda d: beanie(d, "#E8E6E0"), "grumpy", brow="#8E8A94", scarf_col="#B3141C", stache="#B5B1B9"),
    "benny": lambda: _man("benny", 64, "#C8352B", lambda d: beanie(d, "#2C4A7A"), "eager", scarf_col="#F2C230", glasses=True),
    "lou": lambda: _man("lou", 65, "#8A6A48", lambda d: flat_cap(d, "#6E6458"), "calm", brow="#3A2E26", stache="#3A2E26"),
    "frank": lambda: _man("frank", 66, "#E2A52A", lambda d: beanie(d, "#3A3D44", pom=False), "calm", brow="#7A3E1C", stache="#7A3E1C", wb=214),
    "timmy": lambda: kid_as("timmy"),
    "sam": lambda: kid_as("sam", 82, "#D8453A", "#2E2622", lambda d: hair_cap(d, "#2E2622", quiff=14), None),
    "leo": lambda: kid_as("leo", 83, "#6A4FB0", "#B8862A", lambda d: beanie(d, "#3E9A5A", band="#F1ECE0"), "#F1ECE0"),
    "max": lambda: kid_as("max", 84, "#2F6FB8", "#7A3E1C", lambda d: hair_cap(d, "#B5562A", quiff=6), "#F2C230"),
    "ben": lambda: kid_as("ben", 85, "#E2A52A", "#2E2622", lambda d: beanie(d, "#C8352B", band="#F1ECE0"), None),
    "cal": lambda: kid_as("cal", 86, "#3F8A4E", "#9A7A3A", lambda d: hair_cap(d, "#C9A35A", quiff=10), "#2C4A7A"),
    "joe": lambda: kid_as("joe", 87, "#8A8F98", "#2E2622", lambda d: beanie(d, "#2C4A7A", band="#E2A52A", pom=False), "#C8352B"),
    "dan": lambda: kid_as("dan", 88, "#C85A8A", "#5A3A22", lambda d: hair_cap(d, "#5A3A22", quiff=2), None),
    "eli": lambda: kid_as("eli", 89, "#2C4A7A", "#7A3E1C", lambda d: beanie(d, "#E8E6E0", band="#C8352B"), "#3E9A5A"),
    # more townsmen: two more drivers (oncoming traffic) and four men on the sidewalks
    "pete": lambda: _man("pete", 67, "#7A4FA0", lambda d: hair_cap(d, "#2E2622"), "calm"),
    "gil": lambda: _man("gil", 68, "#3A7CA5", lambda d: beanie(d, "#C8352B"), "eager", glasses=True),
    "otis": lambda: _man("otis", 69, "#B8562E", lambda d: flat_cap(d, "#3A3D44"), "tired", brow="#8E8A94", stache="#B5B1B9"),
    "ned": lambda: _man("ned", 70, "#4A5A3A", lambda d: hair_cap(d, "#C9A35A", quiff=14), "calm", brow="#9A7A3A", wt=168, wb=226),
    "abe": lambda: _man("abe", 72, "#1F3F6B", lambda d: beanie(d, "#E2A52A"), "grumpy", scarf_col="#E8E6E0"),
    "sol": lambda: _man("sol", 73, "#A03A4A", lambda d: hair_cap(d, "#7A3E1C", quiff=6), "eager", brow="#7A3E1C", stache="#7A3E1C"),
}

# hair colour, back headwear, scarf colour, quiff for each back view
BACKS = {
    "ron": ("#7C7882", "trucker:#C0242C", None, 0), "dale": ("#3A2E26", "campaign", None, 0),
    "earl": ("#5A3A22", "hair", None, 0), "hank": ("#C9A35A", "hair", None, 18), "walt": ("#B5B1B9", "beanie:#E8E6E0", "#B3141C", 0),
    "benny": ("#3A2E26", "beanie:#2C4A7A", "#F2C230", 0), "lou": ("#3A2E26", "flat:#6E6458", None, 0), "frank": ("#7A3E1C", "beanie:#3A3D44:#2C2E33:nopom", None, 0),
    "timmy": ("#4A2E1A", "beanie:#F2C230:#E2702A", "#E2702A", 0),
    "sam": ("#2E2622", "hair", None, 14), "leo": ("#B8862A", "beanie:#3E9A5A:#F1ECE0", "#F1ECE0", 0), "max": ("#B5562A", "hair", "#F2C230", 6),
    "ben": ("#2E2622", "beanie:#C8352B:#F1ECE0", None, 0), "cal": ("#C9A35A", "hair", "#2C4A7A", 10), "joe": ("#2E2622", "beanie:#2C4A7A:#E2A52A:nopom", "#C8352B", 0), "dan": ("#5A3A22", "hair", None, 2),
    "pete": ("#2E2622", "hair", None, 0), "gil": ("#3A2E26", "beanie:#C8352B", None, 0),
}
def _back(n):
    def f():
        h, k, sc, q = BACKS[n]; BACK.update(on=True, hair=h, kind=k, scarf=sc, quiff=q)
        try: return CHARS[n]()
        finally: BACK["on"] = False
    return f
for _n in list(BACKS): CHARS[_n + "_back"] = _back(_n)

if __name__ == "__main__":
    if "--noarms" in sys.argv: NOARMS["on"] = True; sys.argv.remove("--noarms")
    if "--faces" in sys.argv:   # --faces ,blink,talk,m_shock : only these faces, no head turns -> OUTDIR/<name>[_face].png
        i = sys.argv.index("--faces"); faces = sys.argv[i + 1].split(","); del sys.argv[i:i + 2]
        out = sys.argv[1]; names = sys.argv[2:]; os.makedirs(out, exist_ok=True); args = []
        for n in names:
            for v0 in ([""] if n.endswith("_back") else faces):
                parts = [x for x in v0.split("+") if x]
                FACE.update(fan=None, spear=None, walk=None, turn=0, happy=False, mood=None); FACE["blink"], FACE["talk"] = "blink" in parts, "talk" in parts
                RIG.clear()
                for x in parts:
                    if x.startswith("m_"): FACE["mood"] = x[2:]
                    elif x.startswith("wk"): FACE["walk"] = int(x[2:])
                    elif x.startswith("wv"): RIG["a0"] = [((34, -6), (78, -92)), ((46, -10), (104, -74))][int(x[2:])]   # a raised hand, two wave frames
                name = n + "".join("_" + x for x in parts)
                open(f"{out}/{name}.svg", "w").write(CHARS[n]().svg()); args += [f"{out}/{name}.svg", f"{out}/{name}.png"]
        RIG.clear(); FACE.update(walk=None, mood=None, blink=False, talk=False)
        subprocess.run(["node", os.path.join(HERE, "../../dipper-short/chars2d/render_svg.js"), "1.5"] + args, check=True)
        for k in range(0, len(args), 2): os.remove(args[k])
        print("done", len(args) // 2); sys.exit(0)
    var = "--variants" in sys.argv; argv = [a for a in sys.argv[1:] if a != "--variants"]
    names = argv[1:] or [n for n in CHARS if not n.endswith("_back")]
    NJ.CHARS.update(CHARS)
    NJ.render(names, argv[0], variants=var)
    if not var and not all(n.endswith("_back") for n in names): NJ.lineup(names, argv[0])
    print("done")
