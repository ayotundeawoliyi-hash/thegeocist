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


BILL = {"off": False, "rec": None}   # turnaround renders draw cap bills per view (the hat itself is warped round the head)


def _bill(d, path, color, light=0.2, dark=0.3):
    """a cap bill / peak (kit front view: pointing to viewer-left). Recorded for the turnaround views; skipped when BILL off"""
    BILL["rec"] = (path, color, light, dark)
    if not BILL["off"]: clean_shape(d, path, color, light=light, dark=dark)


def trucker(d, color, front="#F1ECE0"):
    """a trucker cap: a dome with a pale front panel and a bill out to the facing side (viewer-left)"""
    clean_shape(d, "M -100,-46 C -104,-128 -50,-156 4,-156 C 58,-154 104,-124 100,-46 Z", color, light=0.3, dark=0.3)
    clean_shape(d, "M -96,-50 C -96,-118 -50,-146 -6,-148 L -4,-56 Z", front, light=0.15, dark=0.2)
    _bill(d, "M -98,-52 C -150,-50 -186,-40 -196,-24 C -160,-30 -120,-36 -96,-34 Z", mix(color, INK, 0.15), light=0.2, dark=0.3)
    d.add(f'<circle cx="4" cy="-156" r="8" fill="{color}" {ink(5)}/>')


def scarf(d, top, wt, color):
    d.add(f'<path d="M {-wt/2+4},{top-4} C -30,{top+18} 30,{top+18} {wt/2-4},{top-4} L {wt/2-8},{top+22} C 30,{top+40} -30,{top+40} {-wt/2+8},{top+22} Z" fill="{color}" {ink(6)}/>')
    d.add(f'<path d="M 18,{top+24} L 30,{top+92} L 54,{top+88} L 40,{top+22} Z" fill="{mix(color, INK, 0.12)}" {ink(6)}/>')
    for k in range(3):
        d.add(f'<path d="M {31+k*8},{top+90-k} L {33+k*8},{top+104}" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')


# back view (seen from behind, e.g. through a car's rear window): no face, hair at the back of the head, the hat from behind
NOARMS = {"on": False}   # drivers: no drawn arms (3D arms hold the steering wheel in the car)
BACK = {"on": False, "hair": "#3A2E26", "kind": "hair", "scarf": None, "quiff": 0}
LEGS = {"pose": None}     # actor rig: a legs pose ("stand"|"f"|"r"|"l"|"crouch"|"squat"|"kneel"|"sit", frame) drawn by legs2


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


def _person(cid, seed, coat, wt, wb, bot, eyes, brow, headwear, puffer=True, zip_col="#D8DCE2", extra=None, boots="#2B2A30", under_face=None, feet="boots", shape=None):
    """feet: "boots" (default) or "slippers"; shape: a body outline path in place of the bell (e.g. a long coat)"""
    if BACK["on"]:
        zip_col = None; extra = (lambda d, top, bot: d.add(f'<path d="M {-wt/2+4},{top-4} C -30,{top+18} 30,{top+18} {wt/2-4},{top-4} L {wt/2-8},{top+22} C 30,{top+40} -30,{top+40} {-wt/2+8},{top+22} Z" fill="{BACK["scarf"]}" {ink(6)}/>')) if BACK["scarf"] else None
    d = Doc(cid, seed=seed)
    d.vb = (-300, -200, 600, 790)
    top = 90
    d.meta = dict(top=top, bot=bot, wt=wt, wb=wb, feet=feet, boots=boots)
    if LEGS["pose"] is not None or feet != "boots": legs2(d, bot, boots, feet, LEGS["pose"] or ("stand", 0))
    else: legs(d, bot, boots)
    def inner(d):
        if puffer:   # quilted puffer jacket: soft horizontal baffles
            for k in range(1, 6):
                y = top + k * (bot - top) / 6
                d.add(f'<path d="M {-wb/2+6},{y} Q 0,{y+10} {wb/2-6},{y}" fill="none" stroke="{mix(coat, INK, 0.35)}" stroke-width="4" opacity="0.75"/>')
        if zip_col: d.add(f'<path d="M -6,{top+6} L -10,{bot-4}" stroke="{zip_col}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>')
        else: d.add(f'<path d="M 0,{top+30} L 0,{bot-10}" stroke="{mix(coat, INK, 0.3)}" stroke-width="4" opacity="0.5"/>')   # back seam
        if extra: extra(d, top, bot)
    painted(d, shape or bell(top, bot, wt, wb), coat, rim="#E4ECF8", rim_op=0.5, folds=[(-52, top + 220, bot), (50, top + 220, bot)], inner=inner)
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
    _bill(d, "M -100,-48 C -140,-48 -168,-40 -176,-30 C -150,-30 -120,-34 -96,-36 Z", mix(color, INK, 0.2), light=0.2, dark=0.3)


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
# ====================================================================================== actor rig support (wactor.ts)
# Faces for the 3D actor: every mood can also talk (mouth open) or blink (eyes shut); new moods sleep, wink, baffled,
# squint. The five original moods without talk/blink are drawn by mstyle exactly as before.
_MOOD0 = M.mood_face
from mstyle import shout, laugh, angry_eye, boot, leg


def _closed(d, x, y, up=False, w=15):
    """a shut eye: a soft arc (up=True: a happy ^ arc, as in a wink)"""
    q = -10 if up else 9
    d.add(f'<path d="M {x-w},{y} Q {x},{y+q} {x+w},{y}" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')


def mood_face(d, brow="#8E8A94", ey=14, my=58, bt=8.5):
    m = FACE.get("mood"); talk = FACE.get("talk"); blink = FACE.get("blink")
    if not m: return False
    if m in ("happy", "shock", "angry", "worried", "smirk") and not talk and not blink:
        return _MOOD0(d, brow=brow, ey=ey, my=my, bt=bt)
    k = 1.45 if talk == 2 else 1.0
    def talk_mouth(x=-8, w=26, dy=0):
        shout(d, x, my - 4 + dy, rx=w * 0.3 * k, ry=w * 0.36 * k)
    if m == "happy":
        soft_brow(d, -44, ey - 32, -0.08, w=18, t=bt, color=brow); soft_brow(d, 26, ey - 32, 0.08, w=18, t=bt, color=brow)
        lid_eye(d, -42, ey, w=18, h=22, lid=30, cover=0.55); lid_eye(d, 24, ey, w=18, h=22, lid=30, cover=0.55)
        if talk: laugh(d, -8, my - 2, w=36, h=22 * k)
        else: d.add(f'<path d="M -26,{my+2} Q -8,{my+16} 12,{my+2}" fill="none" {ink(6)}/>')
    elif m == "shock":
        soft_brow(d, -44, ey - 38, -0.18, w=17, t=bt, color=brow); soft_brow(d, 26, ey - 38, 0.18, w=17, t=bt, color=brow)
        for ex in (-42, 24):
            if blink: _closed(d, ex, ey)
            else: d.add(f'<ellipse cx="{ex}" cy="{ey}" rx="12" ry="16" fill="{INK}"/>')
        if talk: shout(d, -8, my - 6, rx=12 * k, ry=15 * k)
        else: shout(d, -8, my - 2, rx=9, ry=11)
    elif m == "angry":
        soft_brow(d, -42, ey - 24, 0.3, w=19, t=bt + 1, color=brow); soft_brow(d, 24, ey - 24, -0.3, w=19, t=bt + 1, color=brow)
        angry_eye(d, -42, ey - 2, 1, h=18, slant=8); angry_eye(d, 24, ey - 2, -1, h=18, slant=8)
        if talk: talk_mouth(w=28, dy=4)
        else: d.add(f'<path d="M -22,{my+10} Q -8,{my} 6,{my+10}" fill="none" {ink(6)}/>')
    elif m == "worried":
        soft_brow(d, -44, ey - 30, -0.3, w=17, t=bt, color=brow); soft_brow(d, 26, ey - 30, 0.3, w=17, t=bt, color=brow)
        lid_eye(d, -42, ey + 2, w=17, h=22, lid=28, cover=0.3, tilt=-6); lid_eye(d, 24, ey + 2, w=17, h=22, lid=28, cover=0.3, tilt=6)
        if talk: talk_mouth(w=24, dy=4)
        else: line_mouth(d, "wavy", -8, my + 4, w=26)
    elif m == "smirk":
        soft_brow(d, -44, ey - 32, 0.06, w=18, t=bt, color=brow); soft_brow(d, 26, ey - 34, -0.06, w=18, t=bt, color=brow)
        lid_eye(d, -42, ey, w=17, h=22, lid=29, cover=0.5); lid_eye(d, 24, ey, w=17, h=22, lid=29, cover=0.5)
        if talk: talk_mouth(x=-2, w=24, dy=4)
        else:
            x = -8
            d.add(f'<path d="M {x-18},{my+8} Q {x-4},{my+11} {x+8},{my+8} Q {x+20},{my+5} {x+24},{my-6}" fill="none" {ink(6)}/>')
    elif m == "sleep":   # eyes shut, brows slack, mouth hanging open (a snore)
        soft_brow(d, -44, ey - 24, 0.12, w=18, t=bt, color=brow); soft_brow(d, 26, ey - 24, -0.12, w=18, t=bt, color=brow)
        _closed(d, -42, ey + 6); _closed(d, 24, ey + 6)
        shout(d, -8, my - 2, rx=10 * k, ry=13 * k)
    elif m == "wink":    # smirk with the right eye shut in a happy arc and its brow pulled down
        soft_brow(d, -44, ey - 36, -0.1, w=18, t=bt, color=brow); soft_brow(d, 26, ey - 22, 0.12, w=18, t=bt, color=brow)
        lid_eye(d, -42, ey, w=17, h=22, lid=29, cover=0.42); _closed(d, 24, ey + 4, up=True, w=16)
        x = -8
        d.add(f'<path d="M {x-18},{my+6} Q {x-2},{my+12} {x+10},{my+8} Q {x+22},{my+4} {x+26},{my-8}" fill="none" {ink(6)}/>')
    elif m == "baffled":   # one brow shot up, the other low; small round eyes; a crooked mouth
        soft_brow(d, -44, ey - 42, -0.28, w=18, t=bt, color=brow); soft_brow(d, 26, ey - 20, 0.16, w=18, t=bt, color=brow)
        if blink: _closed(d, -42, ey); _closed(d, 24, ey + 2)
        else:
            d.add(f'<ellipse cx="-42" cy="{ey}" rx="11" ry="15" fill="{INK}"/>')
            lid_eye(d, 24, ey + 2, w=16, h=21, lid=27, cover=0.45)
        if talk: talk_mouth(x=-4, w=22, dy=4)
        else: d.add(f'<path d="M -24,{my+8} Q -14,{my+2} -6,{my+8} T 12,{my+4}" fill="none" {ink(6)}/>')
    elif m == "squint":    # suspicious: brows low and pinched, eyes narrowed to slits, mouth pressed flat
        soft_brow(d, -42, ey - 20, 0.2, w=19, t=bt + 1, color=brow); soft_brow(d, 24, ey - 20, -0.2, w=19, t=bt + 1, color=brow)
        lid_eye(d, -42, ey + 4, w=17, h=20, lid=30, cover=0.72); lid_eye(d, 24, ey + 4, w=17, h=20, lid=30, cover=0.72)
        if talk: talk_mouth(w=22, dy=4)
        else: d.add(f'<path d="M -22,{my+8} L 6,{my+6}" fill="none" {ink(6)}/>')
    else:
        return _MOOD0(d, brow=brow, ey=ey, my=my, bt=bt)
    return True


# ---- legs for the rig: walk cycles, crouch, kneel, sit; boots or slippers
def slipper(d, x, ground, color, toe=1):
    """a fuzzy house slipper seen from the front: a low rounded clog with a fluffy cuff, the toe turned a little"""
    w, h = 60, 30; top = ground - h; tx = x - toe * 5
    p = (f"M {tx-w/2},{ground} Q {tx-w/2-4},{top+8} {x-w/2+12},{top} L {x+w/2-12},{top} "
         f"Q {tx+w/2+4},{top+8} {tx+w/2},{ground} Q {tx},{ground+6} {tx-w/2},{ground} Z")
    g = d.lin([(0, mix(color, INK, 0.4)), (0.3, mix(color, "#ffffff", 0.22)), (0.6, color), (1, mix(color, INK, 0.45))])
    d.add(f'<path d="{p}" fill="{g}"/>')
    cuff = " ".join(f"Q {x-w/2+12+i*9+4.5},{top-9 if i%2==0 else top-6} {x-w/2+12+(i+1)*9},{top-1}" for i in range(4))
    d.add(f'<path d="M {x-w/2+10},{top+2} {cuff} L {x+w/2-12},{top+8} Q {x},{top+12} {x-w/2+10},{top+8} Z" fill="{mix(color, "#ffffff", 0.55)}" {ink(4)}/>')
    for k in range(4):
        xx = tx - 16 + k * 10
        d.add(f'<path d="M {xx},{ground-12} q 2,5 0,9" fill="none" stroke="{mix(color, "#ffffff", 0.35)}" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>')
    d.add(f'<path d="{p}" fill="none" {ink(6)}/>')


GROUND = 195   # the near foot's sole (with its ink) sits this far below the body hem line `bot`
WALK_N, WALK_S, WALK_LIFT = 12, 80, 26   # lateral cycle: frames, step length (units), foot lift


def lat_feet(i, dirn):
    """lateral walk frame i of WALK_N (moving to viewer-right when dirn = 1): (dx, lift) of the far and near foot.
    A planted foot slides back at exactly the speed the body moves forward (one step = WALK_S units per half cycle),
    so on the ground it stays put; the other foot swings forward in an arc."""
    import math
    out = []
    for ph in (((i / WALK_N) + 0.5) % 1.0, i / WALK_N):
        if ph < 0.5: dx, lift = WALK_S / 2 - WALK_S * (ph / 0.5), 0.0
        else:
            u = (ph - 0.5) / 0.5; e = u * u * (3 - 2 * u)
            dx, lift = -WALK_S / 2 + WALK_S * e, WALK_LIFT * math.sin(math.pi * u)
        out.append((dirn * dx, lift))
    return out


def pose_drop(kind, bot):
    """how far the hips (and the whole upper body) drop for a legs pose, in units"""
    g = bot + GROUND
    return {"crouch": 40, "squat": 72, "kneel": (g - 120) - (bot - 10), "sit": (g - 178) - (bot - 10)}.get(kind, 0)


def legs2(d, bot, color, wear, pose):
    import math
    kind, i = pose
    d.post = []
    if wear == "boots" and kind in ("stand", "f"):   # the original drawing, untouched
        was = FACE.get("walk"); FACE["walk"] = i if kind == "f" else None
        legs(d, bot, color); FACE["walk"] = was; return
    gs = (bot + 180, bot + 192)   # far / near sole line (the near foot is drawn a little lower, as in the kit)
    def foot(x, g, toe=1):
        if wear == "slippers": slipper(d, x, g, color, toe)
        else: boot(d, x, g - 74, color=color, toe=toe)
    ftop = (lambda g: g - 24) if wear == "slippers" else (lambda g: g - 68)
    def bent(hx, hy, px, py, L, kx):
        """an ink leg from the hip to the ankle with the knee pushed toward kx (+1 right, -1 left)"""
        D = math.hypot(px - hx, py - hy); bend = math.sqrt(max(0.0, L * L - D * D)) / 2
        nx, ny = (py - hy) / max(D, 1), -(px - hx) / max(D, 1)
        if nx * kx < 0: nx, ny = -nx, -ny
        leg(d, [(hx, hy), ((hx + px) / 2 + nx * bend * 1.6, (hy + py) / 2 + ny * bend * 1.6), (px, py)])
    if kind in ("stand", "f"):   # slippers: the kit's own leg lines, a shorter shin onto the slipper
        WALKT = {0: ((34, -14), (0, 6)), 1: ((0, -16), (0, 14)), 2: ((0, -6), (34, 14)), 3: ((0, 10), (0, -12))}
        (l0, s0), (l1, s1) = WALKT.get(i, ((0, 0), (0, 0))) if kind == "f" else ((0, 0), (0, 0))
        lx, rx = -42 + s0, 40 + s1
        leg(d, [(-42, bot - 10), (-50 - l0 * 0.9, bot + 60 - l0 * 0.6), (lx, ftop(gs[0]) - l0)])
        leg(d, [(40, bot - 10), (44 + l1 * 0.9, bot + 66 - l1 * 0.6), (rx, ftop(gs[1]) - l1)])
        foot(lx, gs[0] - l0); foot(rx, gs[1] - l1)
    elif kind in ("r", "l"):
        dirn = 1 if kind == "r" else -1
        (f0, l0), (f1, l1) = lat_feet(i, dirn)
        for (hx, nx0, g), (fx, fl) in (((-26, -14, gs[0]), (f0, l0)), ((24, 12, gs[1]), (f1, l1))):
            px, py = nx0 + fx, ftop(g) - fl
            bent(hx, bot - 10, px, py, ftop(g) - (bot - 10) + 18, dirn)
            foot(px, g - fl, toe=-dirn)
    elif kind in ("crouch", "squat"):
        b = pose_drop(kind, bot)
        for side, g in ((-1, gs[0]), (1, gs[1])):
            hx, hy = side * 42 - (2 if side > 0 else 0), bot - 10 + b
            px, py = side * (54 if kind == "squat" else 48), ftop(g)
            bent(hx, hy, px, py, (ftop(g) - (bot - 10)) + 16, side)
            foot(px, g, toe=-side * 0.5)
    elif kind == "kneel":   # both knees on the ground, shins folded back, boot soles peeking out behind the knees
        hy = bot - 10 + pose_drop("kneel", bot)
        for side, g in ((-1, gs[0] + 4), (1, gs[1])):
            kx, ky = side * 50, g - 12
            leg(d, [(side * 70, g - 46), (side * 66, g - 22), (kx, ky)])   # the shin, going back from the knee
            d.add(f'<g transform="rotate({side * 62} {side * 78} {g - 52})">'); foot(side * 78, g - 16, toe=-side); d.add('</g>')
        for side, g in ((-1, gs[0] + 4), (1, gs[1])):
            hx = side * 42 - (2 if side > 0 else 0); kx, ky = side * 50, g - 12
            leg(d, [(hx, hy), (hx + side * 6, (hy + ky) / 2), (kx, ky)])
            d.add(f'<circle cx="{kx}" cy="{ky}" r="7" fill="{INK}"/>')
    elif kind == "sit":   # on a low stool or seat: thighs come toward the camera (short), shins straight down
        hy = bot - 10 + pose_drop("sit", bot)
        for side, g in ((-1, gs[0]), (1, gs[1])):
            hx = side * 42 - (2 if side > 0 else 0); kx, ky = side * 54, hy + 26
            leg(d, [(hx, hy), (hx + side * 10, hy + 8), (kx, ky)])
            d.add(f'<circle cx="{kx}" cy="{ky}" r="8" fill="{INK}"/>')
            leg(d, [(kx, ky), (kx + side * 2, (ky + ftop(g)) / 2), (side * 52, ftop(g))])
            foot(side * 52, g, toe=-side * 0.4)
    rig_mark(d, "U")


# ---- new headwear
def bed_hair(d, color):
    """slept-on hair: a cap of hair with tufts sticking up and out"""
    p = ("M -106,-4 C -116,-60 -90,-104 -60,-118 L -66,-146 L -34,-126 L -20,-160 L 4,-128 L 30,-156 L 40,-122 "
         "L 76,-136 L 70,-104 C 104,-80 116,-40 106,-2 C 96,-30 84,-50 58,-52 C 28,-46 -30,-40 -72,-50 C -90,-44 -100,-24 -106,-4 Z")
    def inner(d):
        d.add(turned(18))
        for k in range(4):
            d.add(f'<path d="M {-50+k*30},-110 q 8,22 {-4+k*3},44" fill="none" stroke="{mix(color, "#ffffff", 0.25)}" stroke-width="3.5" stroke-linecap="round"/>')
        d.add('</g>')
    clean_shape(d, p, color, light=0.3, dark=0.3, inner=inner)


def trapper(d, color, fur="#E8DCC4"):
    """a trapper hat: a quilted crown, a fur brim turned up at the front and fur ear flaps hanging down"""
    for sx in (-1, 1):   # ear flaps behind the head edge
        clean_shape(d, f"M {sx*84},-60 C {sx*120},-50 {sx*124},10 {sx*112},52 C {sx*100},62 {sx*86},56 {sx*84},40 Z", fur, light=0.2, dark=0.25,
                    inner=lambda d: [d.add(f'<path d="M {sx*96},{y} q {sx*8},6 0,12" fill="none" stroke="{mix(fur, INK, 0.3)}" stroke-width="3" opacity="0.6"/>') for y in (-30, -6, 18)])
    clean_shape(d, "M -100,-56 C -104,-132 -52,-164 0,-164 C 52,-164 104,-132 100,-56 Z", color, light=0.3, dark=0.3,
                inner=lambda d: [d.add(f'<path d="M {k*30},-160 Q {k*33},-110 {k*34},-60" fill="none" stroke="{mix(color, INK, 0.35)}" stroke-width="3.5" opacity="0.6"/>') for k in range(-3, 4)])
    clean_shape(d, "M -112,-40 C -112,-78 -60,-90 0,-90 C 60,-90 112,-78 112,-40 C 80,-56 -80,-56 -112,-40 Z", fur, light=0.2, dark=0.25,
                inner=lambda d: [d.add(f'<path d="M {x},-84 q 4,10 0,20" fill="none" stroke="{mix(fur, INK, 0.25)}" stroke-width="3" opacity="0.55"/>') for x in range(-96, 100, 16)])


def ball_cap(d, color, front=None):
    """a plain ball cap (no logo) with the bill toward the facing side"""
    clean_shape(d, "M -100,-46 C -104,-128 -50,-156 4,-156 C 58,-154 104,-124 100,-46 Z", color, light=0.3, dark=0.3,
                inner=lambda d: [d.add(f'<path d="M {x},-150 Q {x*1.1},-100 {x*1.15},-50" fill="none" stroke="{mix(color, INK, 0.3)}" stroke-width="3" opacity="0.55"/>') for x in (-40, 10, 56)])
    _bill(d, "M -98,-52 C -150,-50 -186,-40 -196,-24 C -160,-30 -120,-36 -96,-34 Z", front or mix(color, INK, 0.15), light=0.2, dark=0.3)
    d.add(f'<circle cx="4" cy="-156" r="8" fill="{color}" {ink(5)}/>')


def fedora(d, color, band="#2A2420"):
    clean_shape(d, "M -168,-50 C -130,-74 130,-74 168,-50 C 140,-34 -140,-34 -168,-50 Z", color, light=0.25, dark=0.3)
    clean_shape(d, "M -86,-58 C -92,-120 -60,-158 -16,-150 L 0,-136 L 16,-150 C 60,-158 92,-120 86,-58 Z", color, light=0.3, dark=0.3)
    d.add(f'<path d="M -86,-66 C -40,-78 40,-78 86,-66 L 86,-80 C 40,-92 -40,-92 -86,-80 Z" fill="{band}" {ink(5)}/>')


def fur_hood(d, color, fur="#D9CBB0"):
    """a parka hood up round the head: the shell behind, a thick fur ruff framing the face (a hole for the face)"""
    clean_shape(d, "M -132,30 C -150,-80 -90,-178 0,-178 C 90,-178 150,-80 132,30 C 112,10 106,-20 100,-30 C 96,-110 -96,-110 -100,-30 C -106,-20 -112,10 -132,30 Z", color, light=0.3, dark=0.3)
    ring = "M -124,40 C -142,-70 -84,-160 0,-160 C 84,-160 142,-70 124,40 C 108,30 100,10 96,-4 C 92,-96 -92,-96 -96,-4 C -100,10 -108,30 -124,40 Z"
    def inner(d):
        import random
        r = random.Random(7)
        for k in range(46):
            a = -3.0 + k * 0.135; import math
            x, y = 112 * math.sin(a * 0.52), -60 - 92 * math.cos(a * 0.52)
            d.add(f'<path d="M {x:.0f},{y:.0f} l {r.uniform(-8, 8):.0f},{r.uniform(8, 16):.0f}" stroke="{mix(fur, INK, 0.3)}" stroke-width="3" opacity="0.55" stroke-linecap="round"/>')
    clean_shape(d, ring, fur, light=0.25, dark=0.25, inner=inner)


def goggles_beanie(d, color, band, lens="#E89A3A"):
    beanie(d, color, band=band, pom=False)
    d.add(f'<path d="M -104,-70 C -60,-86 60,-86 104,-70" fill="none" stroke="{INK}" stroke-width="16"/>')
    d.add(f'<path d="M -104,-70 C -60,-86 60,-86 104,-70" fill="none" stroke="#2C2E33" stroke-width="10"/>')
    g = d.lin([(0, mix(lens, "#ffffff", 0.45)), (0.5, lens), (1, mix(lens, INK, 0.4))], 0, 0, 0, 1)
    d.add(f'<rect x="-62" y="-104" width="124" height="44" rx="20" fill="{g}" {ink(7)}/>')
    d.add(f'<path d="M -44,-96 L -20,-96" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.7"/>')


def earmuffs(d, color):
    d.add(f'<path d="M -104,-10 C -112,-128 112,-128 104,-10" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round"/>')
    d.add(f'<path d="M -104,-10 C -112,-128 112,-128 104,-10" fill="none" stroke="#4A4650" stroke-width="7" stroke-linecap="round"/>')
    for x in (-112, 112):
        d.add(f'<ellipse cx="{x}" cy="0" rx="22" ry="30" fill="{color}" {ink(6)}/>')
        d.add(f'<ellipse cx="{x-6}" cy="-8" rx="8" ry="10" fill="#ffffff" opacity="0.45"/>')


def bald(d, fringe):
    """a bald dome with a fringe of hair round the sides and a shine"""
    for sx in (-1, 1):
        clean_shape(d, f"M {sx*104},-20 C {sx*108},-50 {sx*96},-66 {sx*82},-70 C {sx*76},-50 {sx*80},-20 {sx*90},4 C {sx*98},6 {sx*104},-6 {sx*104},-20 Z", fringe, light=0.25, dark=0.3)
    d.add('<ellipse cx="-34" cy="-70" rx="22" ry="11" fill="#ffffff" opacity="0.85" transform="rotate(-24 -34 -70)"/>')


# ---- body extras
def robe_extra(color):
    def f(d, top, bot):
        lap = mix(color, "#ffffff", 0.28)
        d.add(f'<path d="M -46,{top-2} C -30,{top+60} -6,{top+120} 4,{top+150} L 22,{top+150} C 10,{top+110} -8,{top+50} -18,{top-4} Z" fill="{lap}" {ink(5)}/>')
        d.add(f'<path d="M 46,{top-2} C 38,{top+40} 26,{top+100} 22,{top+150} L 6,{top+150} C 14,{top+100} 22,{top+46} 20,{top-4} Z" fill="{lap}" {ink(5)}/>')
        for y in range(top + 170, bot, 22):   # terry towelling ribs
            d.add(f'<path d="M -110,{y} Q 0,{y+8} 110,{y}" fill="none" stroke="{mix(color, INK, 0.25)}" stroke-width="3" opacity="0.45"/>')
        d.add(f'<path d="M -96,{top+146} Q 0,{top+158} 96,{top+146} L 96,{top+166} Q 0,{top+178} -96,{top+166} Z" fill="{lap}" {ink(5)}/>')
        d.add(f'<ellipse cx="18" cy="{top+162}" rx="14" ry="11" fill="{lap}" {ink(5)}/>')
        d.add(f'<path d="M 12,{top+170} Q 2,{top+210} 8,{top+236} L 22,{top+234} Q 18,{top+204} 24,{top+172} Z" fill="{lap}" {ink(4.5)}/>')
        d.add(f'<path d="M 24,{top+170} Q 40,{top+206} 44,{top+226} L 56,{top+220} Q 48,{top+196} 30,{top+168} Z" fill="{lap}" {ink(4.5)}/>')
        d.add(f'<path d="M -82,{top+196} L -40,{top+196} L -42,{top+236} L -80,{top+236} Z" fill="none" {ink(4)}/>')
    return f


def plaid(base, line, wt, wide=False):
    def f(d, top, bot):
        step = 34 if wide else 26
        for y in range(top + 10, bot + 20, step):
            d.add(f'<path d="M -140,{y} L 140,{y}" stroke="{line}" stroke-width="{10 if wide else 6}" opacity="0.55"/>')
        for x in range(-130, 140, step):
            d.add(f'<path d="M {x},{top} L {x},{bot+30}" stroke="{line}" stroke-width="{10 if wide else 6}" opacity="0.45"/>')
        d.add(f'<path d="M -30,{top-2} L 0,{top+40} L 30,{top-2}" fill="{mix(base, "#ffffff", 0.15)}" {ink(5)}/>')
        for y in (top + 70, top + 130, top + 190):
            d.add(f'<circle cx="0" cy="{y}" r="5" fill="#F1ECE0" {ink(3)}/>')
    return f


def hivis(d, top, bot):
    for y in (top + 120, top + 190):
        d.add(f'<path d="M -120,{y} Q 0,{y+10} 120,{y} L 120,{y+18} Q 0,{y+28} -120,{y+18} Z" fill="#D8DCE0" {ink(4)}/>')
        d.add(f'<path d="M -100,{y+6} Q 0,{y+15} 100,{y+6}" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.8"/>')
    for x in (-40, 40):
        d.add(f'<path d="M {x},{top+2} L {x*1.1},{top+120}" stroke="#D8DCE0" stroke-width="16"/>')
        d.add(f'<path d="M {x},{top+2} L {x*1.1},{top+120}" stroke="#ffffff" stroke-width="4" opacity="0.7"/>')


def napkin(d, top, bot):
    d.add(f'<path d="M -36,{top+2} L 36,{top+2} L 0,{top+66} Z" fill="#F7F4EE" {ink(5)}/>')
    for k in range(3):
        d.add(f'<path d="M {-24+k*16},{top+10} L {-12+k*8},{top+30}" stroke="#C8352B" stroke-width="3" opacity="0.6"/>')
    d.add(f'<path d="M -110,{top+20} L -40,{top+20}" stroke="#7A3E1C" stroke-width="0"/>')


def toggles(d, top, bot):
    for y in (top + 60, top + 120, top + 180):
        d.add(f'<rect x="-14" y="{y-5}" width="28" height="10" rx="5" fill="#E8D8B0" {ink(3.5)}/><path d="M -30,{y} L -14,{y} M 14,{y} L 30,{y}" stroke="{INK}" stroke-width="3"/>')


def gilet(color):
    def f(d, top, bot):
        d.add(f'<path d="M -60,{top+4} L -20,{top+4} L -26,{bot-40} L -96,{bot-30} Z" fill="{color}" {ink(5)}/>')
        d.add(f'<path d="M 60,{top+4} L 20,{top+4} L 26,{bot-40} L 96,{bot-30} Z" fill="{color}" {ink(5)}/>')
        for y in range(top + 30, bot - 40, 30):
            d.add(f'<path d="M -88,{y+8} L -28,{y}" stroke="{mix(color, INK, 0.35)}" stroke-width="3" opacity="0.7"/><path d="M 28,{y} L 88,{y+8}" stroke="{mix(color, INK, 0.35)}" stroke-width="3" opacity="0.7"/>')
    return f


def sweater_band(d, top, bot):
    y = top + 120
    d.add(f'<path d="M -120,{y} L 120,{y} L 120,{y+40} L -120,{y+40} Z" fill="#F1ECE0" opacity="0.92"/>')
    for x in range(-110, 120, 30):
        d.add(f'<path d="M {x},{y+8} L {x+10},{y+20} L {x},{y+32} L {x-10},{y+20} Z" fill="#B3141C"/>')
    d.add(f'<path d="M -120,{y} L 120,{y} M -120,{y+40} L 120,{y+40}" stroke="{INK}" stroke-width="3" opacity="0.5"/>')


def ski_panel(d, top, bot):
    d.add(f'<path d="M -130,{top+150} L 130,{top+60} L 130,{top+120} L -130,{top+210} Z" fill="#1F3F6B" opacity="0.9"/>')
    d.add(f'<path d="M -130,{top+150} L 130,{top+60}" stroke="#ffffff" stroke-width="4" opacity="0.6"/>')


def chain_trim(d, top, bot):
    for y in range(top + 40, bot, 46):
        d.add(f'<path d="M -110,{y} Q 0,{y+12} 110,{y}" fill="none" stroke="#E2B53A" stroke-width="3" opacity="0.8"/>')
    d.add(f'<path d="M -34,{top+4} Q 0,{top+40} 34,{top+4}" fill="none" stroke="#E8C34A" stroke-width="6"/>')


def work_jacket(d, top, bot):
    d.add(f'<path d="M -50,{top-2} Q 0,{top+30} 50,{top-2} L 40,{top+26} Q 0,{top+46} -40,{top+26} Z" fill="#5A3E26" {ink(5)}/>')
    for x, y in ((-62, top + 150), (34, top + 150)):
        d.add(f'<rect x="{x}" y="{y}" width="30" height="34" rx="4" fill="none" {ink(4)}/>')
    for y in range(top + 60, bot - 10, 50):
        d.add(f'<circle cx="0" cy="{y}" r="5" fill="#C9A35A" {ink(3)}/>')


def long_coat(top, bot, wt, wb):
    """a long overcoat: like the bell but straighter, reaching lower"""
    return bell(top, bot, wt, wb, rt=20, sag=14)


def _townsman(cid, seed, coat, hw, eyes_kind, brow="#2E2622", stache=None, glasses=False, extra=None, puffer=True, zip_col="#D8DCE2", boots="#2B2A30",
              wt=150, wb=204, bot=340, feet="boots", shape=None, shades=False):
    """a new townsman built like _man, with any body extra (stripes, plaid, robe), footwear and body outline"""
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
        elif eyes_kind == "tired": d.add(f'<path d="M -20,66 L 4,66" fill="none" {ink(6)}/>')
        else: line_mouth(d, "smile", -8, 60 if not stache else 68, w=26)
    uf = (lambda d: M.stache(d, -8, 48, color=stache)) if stache else None
    sh = shape(90, bot, wt, wb) if shape else None
    return _person(cid, seed, coat, wt, wb, bot, eyes, brow, hw, puffer=puffer, zip_col=zip_col, extra=extra, boots=boots, under_face=uf, feet=feet, shape=sh)


NEW = {
    # story extras (storyboard v3)
    "gus": lambda: _townsman("gus", 91, "#8A2E3E", lambda d: bed_hair(d, "#6A4A30"), "tired", brow="#6A4A30", stache="#6A4A30", extra=robe_extra("#8A2E3E"),
                             puffer=False, zip_col=None, boots="#5C7FA8", feet="slippers", wt=160, wb=226, bot=356),          # the dad in a robe (#5)
    "mort": lambda: _townsman("mort", 92, "#B8322C", lambda d: trapper(d, "#4E5A3A"), "calm", brow="#8E8A94", stache="#B5B1B9", glasses=True,
                              extra=plaid("#B8322C", "#1E1A1E", 150, wide=True), puffer=False, zip_col=None, boots="#3A2A20"),    # ear to the tire (#5)
    "bud": lambda: _townsman("bud", 93, "#F07A1A", lambda d: beanie(d, "#2C2E33", band="#F07A1A", pom=False), "grumpy", brow="#2E2622", stache="#2E2622",
                             extra=hivis, puffer=True, zip_col="#C9CED6", wt=168, wb=232, bot=348),                               # snowplow driver (#12)
    "stan": lambda: _townsman("stan", 94, "#3E6B48", lambda d: ball_cap(d, "#2C4A7A"), "eager", brow="#B5562A", stache="#B5562A",
                              extra=lambda d, t, b: (plaid("#3E6B48", "#24402A", 180)(d, t, b), napkin(d, t, b)), puffer=False, zip_col=None, wt=184, wb=254, bot=346),  # sandwich eater (#10)
    "vic": lambda: _townsman("vic", 95, "#5E3A9A", lambda d: hair_cap(d, "#1E1A1E", quiff=26), "eager", brow="#1E1A1E", stache="#1E1A1E",
                             extra=chain_trim, puffer=True, zip_col="#E8C34A"),                                                    # cash waver (#7)
    "rex": lambda: _townsman("rex", 96, "#8A6A3E", lambda d: (hair_cap(d, "#7C7882", quiff=4), earmuffs(d, "#C8352B")), "tired", brow="#7C7882", stache="#9A96A0",
                             extra=work_jacket, puffer=False, zip_col=None, wt=170, wb=232, bot=348),                              # sleeping driver (#7)
    # townsfolk on the sidewalks
    "hal": lambda: _townsman("hal", 97, "#B08A5A", lambda d: fedora(d, "#4A4038"), "calm", brow="#8E8A94", stache="#B5B1B9",
                             extra=lambda d, t, b: [d.add(f'<circle cx="-14" cy="{y}" r="5" fill="#3A2E26"/>') for y in (t + 60, t + 120, t + 180, t + 240)],
                             puffer=False, zip_col=None, shape=long_coat, bot=372, wb=196),
    "ike": lambda: _townsman("ike", 98, "#55603A", lambda d: fur_hood(d, "#55603A"), "eager", brow="#3A2E26", puffer=True, zip_col="#C9CED6", wt=162, wb=222),
    "jim": lambda: _townsman("jim", 99, "#2C4A7A", lambda d: beanie(d, "#F1ECE0", band="#B3141C"), "calm", brow="#9A7A3A", stache="#9A7A3A", glasses=True,
                             extra=sweater_band, puffer=False, zip_col=None),
    "kurt": lambda: _townsman("kurt", 100, "#2FA39A", lambda d: goggles_beanie(d, "#3A3D44", "#2FA39A"), "eager", brow="#C9A35A", stache="#C9A35A", extra=ski_panel),
    "moe": lambda: _townsman("moe", 101, "#C8A46A", lambda d: (bald(d, "#5A4A3E"), earmuffs(d, "#2C4A7A")), "grumpy", brow="#3A2E26", stache="#3A2E26",
                             extra=lambda d, t, b: (toggles(d, t, b), scarf(d, t, 160, "#2C4A7A")), puffer=False, zip_col=None, wt=160, wb=224),
    "wes": lambda: _townsman("wes", 102, "#6E5A48", lambda d: flat_cap(d, "#3A4A3E"), "tired", brow="#E8E6E0", stache="#F1EFEA", extra=gilet("#2F4A3A"),
                             puffer=False, zip_col=None, wb=196),
}
CHARS.update(NEW)
BACKS.update({
    "gus": ("#6A4A30", "hair", None, 18), "mort": ("#B5B1B9", "trapper:#4E5A3A", None, 0), "bud": ("#2E2622", "beanie:#2C2E33:#F07A1A:nopom", None, 0),
    "stan": ("#B5562A", "cap:#2C4A7A", None, 0), "vic": ("#1E1A1E", "hair", None, 26), "rex": ("#7C7882", "muffs:#C8352B", None, 4),
    "hal": ("#B5B1B9", "fedora:#4A4038", None, 0), "ike": ("#3A2E26", "hood:#55603A", None, 0), "jim": ("#9A7A3A", "beanie:#F1ECE0:#B3141C", None, 0),
    "kurt": ("#C9A35A", "beanie:#3A3D44:#2FA39A:nopom", None, 0), "moe": ("#5A4A3E", "muffsbald:#2C4A7A", "#2C4A7A", 0), "wes": ("#E8E6E0", "flat:#3A4A3E", None, 0),
    "otis": ("#B5B1B9", "flat:#3A3D44", None, 0), "ned": ("#C9A35A", "hair", None, 14), "abe": ("#2E2622", "beanie:#E2A52A", "#E8E6E0", 0), "sol": ("#7A3E1C", "hair", None, 6),
})
_back_headwear0 = back_headwear


def back_headwear(d, kind, hair, quiff=0):
    """back views of the new hats; everything else as before"""
    if kind.startswith("trapper"):
        back_hair(d, hair, 0, low=80); trapper(d, kind.split(":")[1])
    elif kind.startswith("cap"):
        back_hair(d, hair, 0, low=80); c = kind.split(":")[1]
        clean_shape(d, "M -100,-46 C -104,-128 -50,-156 0,-156 C 50,-156 104,-128 100,-46 Z", c, light=0.3, dark=0.3)
        d.add(f'<path d="M -30,-46 C -30,-78 30,-78 30,-46 Z" fill="{hair}" {ink(5)}/><circle cx="0" cy="-156" r="8" fill="{c}" {ink(5)}/>')
    elif kind.startswith("fedora"):
        back_hair(d, hair, 0, low=80); fedora(d, kind.split(":")[1])
    elif kind.startswith("hood"):
        c = kind.split(":")[1]
        clean_shape(d, "M -132,30 C -150,-80 -90,-178 0,-178 C 90,-178 150,-80 132,30 C 90,70 -90,70 -132,30 Z", c, light=0.3, dark=0.3,
                    inner=lambda d: d.add(f'<path d="M 0,-176 L 0,60" stroke="{mix(c, INK, 0.35)}" stroke-width="4" opacity="0.6"/>'))
    elif kind.startswith("muffsbald"):
        clean_shape(d, "M -104,10 C -108,-40 -96,-60 -80,-66 C -40,-40 40,-40 80,-66 C 96,-60 108,-40 104,10 C 80,60 -80,60 -104,10 Z", hair, light=0.25, dark=0.3)
        earmuffs(d, kind.split(":")[1])
    elif kind.startswith("muffs"):
        back_hair(d, hair, quiff); earmuffs(d, kind.split(":")[1])
    else: _back_headwear0(d, kind, hair, quiff)


# ---- the layered actor sprites with full turnarounds (sets/wactor.ts)
# Every character is split into separate cards that share one unit space (head centre (0, 0), y down, 1 unit = head
# width / 206): torso (armless, legless), head (the round head), face, hat. Arms and legs are drawn by the rig in 3D.
# Views by heading angle a (degrees; + = the character turns to face viewer-right, 180 = seen from behind):
#   0, +-20  the kit's own drawings (front, and its head-turn trick)       180  the kit's back drawing
#   +-45, +-90, +-135  turnaround views made from the front and back drawings by wrapping them round the body: the torso
#   round an elliptic cylinder (it narrows in profile), the face round the head sphere (it slides to the facing side and
#   is gone from behind), the hat round the head (brims stay round, ear flaps come to the middle in profile); cap bills are
#   redrawn per view (to the facing side in profile, foreshortened at 3/4, behind the head at 3/4 back). The silhouette
#   of every wrapped view gets a fresh ink outline of the kit's width.
A_FACES = ["", "blink", "talk", "talk2", "m_happy", "m_shock", "m_angry", "m_worried", "m_smirk",
           "m_happy+talk", "m_shock+talk", "m_angry+talk", "m_worried+talk", "m_smirk+talk",
           "m_happy+blink", "m_shock+blink", "m_angry+blink", "m_worried+blink", "m_smirk+blink",
           "m_sleep", "m_sleep+talk", "m_wink", "m_baffled", "m_baffled+talk", "m_baffled+blink", "m_squint", "m_squint+talk"]
A_SCALE = {"torso": 2.0, "head": 2.0, "hat": 2.0, "face": 3.0}
A_VIEWS = [0, 20, -20, 45, -45, 90, -90, 135, -135, 180]
A_FACE_VIEWS = [0, 20, -20, 45, -45, 90, -90]
BODY_DEPTH = 0.66   # torso depth / width


def _build(n, face="", turn=0):
    parts = [x for x in face.split("+") if x]
    FACE.update(fan=None, spear=None, walk=None, turn=turn, happy=False, mood=None)
    FACE["blink"] = "blink" in parts; FACE["talk"] = 2 if "talk2" in parts else ("talk" in parts)
    for x in parts:
        if x.startswith("m_"): FACE["mood"] = x[2:]
    RIG.clear(); NOARMS["on"] = True
    try: return CHARS[n]()
    finally: NOARMS["on"] = False


def _svg(d, content, vb, wob=True, defs=None):
    x, y, w, h = vb
    body = f'<g filter="url(#{d.cid}_wob)">{content}</g>' if wob else content
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{x} {y} {w} {h}"><defs>{"".join(defs if defs is not None else d.defs)}</defs>{body}</svg>'


def _fname(a): return f"a{a}" if a >= 0 else f"am{-a}"


def _premul(path):
    import numpy as np
    from PIL import Image
    a = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32) / 255.0
    a[..., :3] *= a[..., 3:4]; return a


def _save(arr, path):
    import numpy as np
    from PIL import Image
    a = arr.copy(); al = np.clip(a[..., 3:4], 1e-6, 1); a[..., :3] = np.where(a[..., 3:4] > 1e-4, a[..., :3] / al, 0)
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(path, optimize=True)


def _wrap(front, back, theta, depth, cx, inset=0.9, hairline=None, ink=0.0):
    """wrap a front and a back drawing round a vertical elliptic cylinder (per row: half width from the drawings,
    depth = width x depth) and look at it from heading theta (deg, + = turned to face viewer-right)"""
    import numpy as np
    H, W = front.shape[:2]; th = np.radians(theta); out = np.zeros_like(front)
    al = np.maximum(front[..., 3], back[..., 3] if back is not None else 0)
    xs = np.arange(W, dtype=np.float32) + 0.5 - cx
    for y in range(H):
        cols = np.nonzero(al[y] > 0.02)[0]
        if not len(cols): continue
        a = max(cx - cols.min(), cols.max() + 1 - cx); b = a * depth
        A = np.hypot(a * np.cos(th), b * np.sin(th)); psi = np.arctan2(b * np.sin(th), a * np.cos(th))
        ok = np.abs(xs) < A
        phi = np.arcsin(np.clip(xs / A, -1, 1)) - psi
        phi = (phi + np.pi) % (2 * np.pi) - np.pi
        # the front / back seam: a soft cross-fade over a few degrees; hairline(y) pushes it back (hair ends behind the ear)
        edge = np.pi / 2 + (hairline(y) if hairline else 0.0)
        wf = np.clip((edge + 0.1 - np.abs(phi)) / 0.2, 0, 1)
        pb = (phi - np.pi + np.pi) % (2 * np.pi) - np.pi
        # sample each drawing inside its OWN row extent (left and right separately): stay clear of its edge ink
        def ext(img, sp):
            cc = np.nonzero(img[y, :, 3] > 0.02)[0] if img is not None else []
            if not len(cc): return a * inset * sp
            lo, hi = cx - cc.min(), cc.max() + 1 - cx
            e = np.where(sp < 0, lo, hi)
            e = np.maximum(0, np.minimum(e * inset, e - ink))
            return e * sp
        xf = cx + ext(front, np.sin(phi)) - 0.5
        xb = cx + ext(back, np.sin(pb)) - 0.5
        src = np.arange(W, dtype=np.float32)
        for c in range(4):
            vf = np.interp(xf, src, front[y, :, c]); vb = np.interp(xb, src, back[y, :, c]) if back is not None else 0 * vf
            out[y, :, c] = np.where(ok, vf * wf + vb * (1 - wf), 0)
    return out


def _sphere_face(face, theta, cx, cy, R, ppu):
    """slide a face drawing round the head sphere (radius R px); the moustache / mouth rows may stick out a little past
    the outline on the facing side, as a profile moustache does"""
    import numpy as np
    H, W = face.shape[:2]; th = np.radians(theta); out = np.zeros_like(face)
    xs = np.arange(W, dtype=np.float32) + 0.5 - cx; src = np.arange(W, dtype=np.float32); sg = 1 if theta > 0 else -1
    for y in range(H):
        yy = y + 0.5 - cy
        if abs(yy) >= R: continue
        r = np.sqrt(R * R - yy * yy)
        phi = np.arcsin(np.clip(xs / r, -1, 1)) - th
        ok = (np.abs(xs) < r) & (np.abs(phi) <= np.pi / 2)
        yu = yy / ppu
        if 38 < yu < 84 and theta != 0:   # protruding moustache / mouth on the facing side
            over = (xs * sg > r) & (xs * sg < r + 22 * ppu)
            pe = sg * (np.pi / 2) - th + sg * (xs * sg - r) / (0.8 * r)
            phi = np.where(over, pe, phi); ok = ok | (over & (np.abs(pe) <= np.pi / 2))
        xsrc = cx + r * np.sin(phi) - 0.5
        for c in range(4): out[y, :, c] = np.where(ok, np.interp(xsrc, src, face[y, :, c]), 0)
    return out


def _outline(img, width_px, ink_rgb=(0x18 / 255, 0x15 / 255, 0x1C / 255)):
    """a fresh anti-aliased ink outline of the given width centred on the silhouette edge"""
    import numpy as np
    from scipy.ndimage import distance_transform_edt as edt
    m = img[..., 3] > 0.5
    pad = int(width_px) + 4
    mp = np.pad(m, pad); sd = edt(~mp) - edt(mp)
    sd = sd[pad:-pad, pad:-pad]
    a = np.clip(width_px / 2 + 0.5 - np.abs(sd), 0, 1)[..., None]
    out = img * (1 - a); out[..., :3] += np.array(ink_rgb, np.float32) * a; out[..., 3:4] += a
    return np.clip(out, 0, 1)


def _deink(img, px):
    """replace the silhouette's own edge band (its ink outline and edge shading, px wide) by the nearest interior colour,
    so a wrap can sample right up to the edge; the outline is redrawn afterwards"""
    import numpy as np
    from scipy.ndimage import distance_transform_edt as edt
    m = img[..., 3] > 0.5
    if not m.any(): return img
    inner = edt(np.pad(m, 2))[2:-2, 2:-2] > px
    if not inner.any(): return img
    _, (iy, ix) = edt(~inner, return_indices=True)
    out = img.copy(); a = np.maximum(img[..., 3:4], 1e-4)
    col = img[iy, ix, :3] / np.maximum(img[iy, ix, 3:4], 1e-4)
    band = (m & ~inner)[..., None]
    out[..., :3] = np.where(band, col * a, img[..., :3])
    return out


def _bill_svg(n, theta, vb):
    """the cap bill for a turnaround view, from the bill recorded while drawing the hat (kit: pointing viewer-left)"""
    rec = BILL["rec"]
    if not rec or abs(theta) in (0, 20, 180): return None
    path, color, light, dark = rec
    d = Doc(n + "_bill", seed=5); d.vb = vb
    T = {90: "", 45: "translate(-2.8,6) scale(0.7,1)", 135: "translate(-2.8,-2) scale(0.7,1)"}[abs(theta)]
    if theta > 0: T = "scale(-1,1) " + T
    d.add(f'<g transform="{T}">'); clean_shape(d, path, color, light=light, dark=dark); d.add('</g>')
    return _svg(d, "".join(d.body) + "".join(d.over), vb, wob=False)


def render_actor(names, out, faces=None):
    """OUT/<name>/torso_<v>.png, hat_<v>.png, head.png, face_<face>_<v>.png (v = a0, a20, am20, ...) and OUT/<name>.json"""
    import json, numpy as np
    faces = faces if faces is not None else A_FACES
    VB = {"torso": (-170, -120, 340, None), "head": (-112, -112, 224, 224), "hat": (-230, -215, 460, 345), "face": (-112, -112, 224, 224)}
    for n in names:
        od = os.path.join(out, n); tmp = os.path.join(od, "_src"); os.makedirs(tmp, exist_ok=True)
        jobs = {}
        def job(kind, d, content, vb, path, wob=True, defs=None):
            open(path + ".svg", "w").write(_svg(d, content, vb, wob, defs)); jobs.setdefault(A_SCALE[kind], []).extend([path + ".svg", path + ".png"])
        d0 = _build(n); m = d0.meta; bot, top, wt, wb = m["bot"], m["top"], m["wt"], m["wb"]
        vbt = (-170, -120, 340, bot + 170)
        # direct drawings: front, the kit's two turns, back
        for a, t in ((0, 0), (20, 1), (-20, -1)):
            d = _build(n, "", t)
            job("torso", d, "".join(d.body[d.iU:d.iH]), vbt, f"{od}/torso_{_fname(a)}")
            job("hat", d, "".join(d.over), VB["hat"], f"{od}/hat_{_fname(a)}", wob=False)
            if a == 0:
                job("head", d, "".join(d.body[d.iH:d.face_at]), VB["head"], f"{od}/head")
                job("torso", d, "".join(d.body[d.iU:d.iH - 1]), vbt, f"{tmp}/torso_fill")   # no outline: the wrap source
            for f in faces:
                d = _build(n, f, t); fc = "".join(d.body[d.face_at:])
                if t: fc = f'<g transform="translate({t * 26},2) translate(-8,20) scale(0.9,1) translate(8,-20)">{fc}</g>'
                job("face", d, fc, VB["face"], f"{od}/face_{f.replace('+', '_') or 'rest'}_{_fname(a)}")
        BILL["off"] = True; BILL["rec"] = None
        try:
            d = _build(n); job("hat", d, "".join(d.over), VB["hat"], f"{tmp}/hat_front_nobill", wob=False)
        finally: BILL["off"] = False
        rec = BILL["rec"]
        h, k, sc, q = BACKS.get(n, ("#3A2E26", "hair", None, 0)); BACK.update(on=True, hair=h, kind=k, scarf=sc, quiff=q)
        try:
            d = _build(n)
            job("torso", d, "".join(d.body[d.iU:d.iH]), vbt, f"{od}/torso_a180")
            job("torso", d, "".join(d.body[d.iU:d.iH - 1]), vbt, f"{tmp}/torso_back_fill")
            job("hat", d, "".join(d.over), VB["hat"], f"{od}/hat_a180", wob=False)
        finally: BACK["on"] = False
        BILL["rec"] = rec
        bills = {}
        for a in (45, -45, 90, -90, 135, -135):
            s = _bill_svg(n, a, VB["hat"])
            if s: open(f"{tmp}/bill_{_fname(a)}.svg", "w").write(s); jobs.setdefault(2.0, []).extend([f"{tmp}/bill_{_fname(a)}.svg", f"{tmp}/bill_{_fname(a)}.png"]); bills[a] = f"{tmp}/bill_{_fname(a)}.png"
        for sc_, args in jobs.items():
            for i in range(0, len(args), 400):
                subprocess.run(["node", os.path.join(HERE, "../../dipper-short/chars2d/render_svg.js"), str(sc_)] + args[i:i + 400], check=True)
        for args in jobs.values():
            for i in range(0, len(args), 2): os.remove(args[i])
        # the wrapped views
        sT, sH, sF = A_SCALE["torso"], A_SCALE["hat"], A_SCALE["face"]
        tf, tb = _deink(_premul(f"{tmp}/torso_fill.png"), 9 * sT), _deink(_premul(f"{tmp}/torso_back_fill.png"), 9 * sT)
        hf, hb = _deink(_premul(f"{tmp}/hat_front_nobill.png"), 13 * sH), _deink(_premul(f"{od}/hat_a180.png"), 13 * sH)
        yy, xx = np.mgrid[0:hf.shape[0], 0:hf.shape[1]]
        outside_head = (np.hypot(xx + 0.5 - 230 * sH, yy + 0.5 - 215 * sH) > 106 * sH)[..., None]
        for a in (45, -45, 90, -90, 135, -135):
            _save(_outline(_wrap(tf, tb, a, BODY_DEPTH, 170 * sT, inset=0.97), 10.5 * sT), f"{od}/torso_{_fname(a)}.png")
            hw = _wrap(hf, hb, a, 1.0, 230 * sH, inset=0.97, hairline=lambda y: 0.5 * min(1.0, max(0.0, (y / sH - 215 - 10) / 80)))
            if hw[..., 3].max() > 0.05: hw = _outline(hw, 9.0 * sH)
            if a in bills:
                bl = _premul(bills[a])
                if abs(a) > 90: bl = bl * outside_head; hw = hw + bl * (1 - hw[..., 3:4])   # behind the head: only what shows past its edge
                else: hw = bl + hw * (1 - bl[..., 3:4])
            _save(hw, f"{od}/hat_{_fname(a)}.png")
        for f in faces:
            key = f.replace('+', '_') or 'rest'; fr = _premul(f"{od}/face_{key}_a0.png")
            for a in (45, -45, 90, -90):
                _save(_sphere_face(fr, a, 112 * sF, 112 * sF, 103 * sF, sF), f"{od}/face_{key}_{_fname(a)}.png")
        import shutil; shutil.rmtree(tmp, ignore_errors=True)
        lay = {"who": n, "unitsPerHead": 206, "bot": bot, "top": top, "wt": wt, "wb": wb, "ground": bot + GROUND, "kid": bot < 320, "depth": BODY_DEPTH,
               "shoulder": (wt / 2 - 6, top + 46), "hand": (wb / 2 + 6, top + 196), "hip": (34, bot - 10), "mouth": (-8, 64),
               "boots": m.get("boots", "#2B2A30"), "feet": m.get("feet", "boots"),
               "layers": {"torso": {"vb": vbt, "scale": sT}, "head": {"vb": VB["head"], "scale": A_SCALE["head"]}, "hat": {"vb": VB["hat"], "scale": sH}, "face": {"vb": VB["face"], "scale": sF}},
               "views": A_VIEWS, "faceViews": A_FACE_VIEWS, "faces": [f.replace("+", "_") or "rest" for f in faces]}
        json.dump(lay, open(os.path.join(out, n + ".json"), "w"), indent=1)
        print("actor", n, flush=True)
    FACE.update(walk=None, mood=None, blink=False, talk=False, turn=0)


def _back(n):
    def f():
        h, k, sc, q = BACKS[n]; BACK.update(on=True, hair=h, kind=k, scarf=sc, quiff=q)
        try: return CHARS[n]()
        finally: BACK["on"] = False
    return f
for _n in list(BACKS): CHARS[_n + "_back"] = _back(_n)

if __name__ == "__main__":
    if "--actor" in sys.argv:   # layered rig sprites: python3 cast.py --actor OUTDIR [names...] [--only-faces f1,f2]
        sys.argv.remove("--actor"); fl = None
        if "--only-faces" in sys.argv: i = sys.argv.index("--only-faces"); fl = [("" if x == "rest" else (x if not x.startswith("m_") else "m_" + x[2:].replace("_", "+", 1))) for x in sys.argv[i + 1].split(",")]; del sys.argv[i:i + 2]
        out = sys.argv[1]; names = sys.argv[2:] or [n for n in CHARS if not n.endswith("_back")]
        render_actor(names, out, faces=fl); print("done", len(names)); sys.exit(0)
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
