"""Cast of the winter-mechanic short, drawn with the same kit as the ninja short (dipper-short/chars2d/mstyle.py via
ninja-short/chars/cast.py): bell bodies, round white heads, thick ink, brows on every face, black ball hands, round boots.
Modern winter clothes instead of old Japan.

  gus      the mechanic: navy coveralls with a name patch, red trucker cap, grey stubble moustache, a wrench
  d1..d6   drivers in the queue: puffer jackets, beanies, scarves, hair; each with its own resting face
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


def _person(cid, seed, coat, wt, wb, bot, eyes, brow, headwear, puffer=True, zip_col="#D8DCE2", extra=None, boots="#2B2A30"):
    d = Doc(cid, seed=seed)
    d.vb = (-300, -200, 600, 790)
    top = 90
    legs(d, bot, boots)
    def inner(d):
        if puffer:   # quilted puffer jacket: soft horizontal baffles
            for k in range(1, 6):
                y = top + k * (bot - top) / 6
                d.add(f'<path d="M {-wb/2+6},{y} Q 0,{y+10} {wb/2-6},{y}" fill="none" stroke="{mix(coat, INK, 0.35)}" stroke-width="4" opacity="0.75"/>')
        d.add(f'<path d="M -6,{top+6} L -10,{bot-4}" stroke="{zip_col}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>')
        if extra: extra(d, top, bot)
    painted(d, bell(top, bot, wt, wb), coat, rim="#E4ECF8", rim_op=0.5, folds=[(-52, top + 220, bot), (50, top + 220, bot)], inner=inner)
    for k, s in ((0, 1), (1, -1)):   # arms down the sides, hands by the hips
        rest_rec(d, k, (s * (wt/2 - 6), top + 46), [None, (s * (wt/2 + 26), top + 120)], (s * (wb/2 + 6), top + 196))
        if RIG.get(f"a{k}"): rig_arm(d, k, (s * (wt/2 - 6), top + 46), None, None, r=18)
        else:
            arm(d, [(s * (wt/2 - 6), top + 46), (s * (wt/2 + 26), top + 120), (s * (wb/2 + 6), top + 192)])
            hand(d, s * (wb/2 + 6), top + 196, r=18)
    rig_mark(d, "H")
    head(d); head_line(d)
    d.clean = True; headwear(d); d.clean = False
    face_mark(d)
    if not mood_face(d, brow=brow, ey=14, my=60, bt=9):
        eyes(d)
    d.rbot = bot
    return d


def gus():
    def eyes(d):
        soft_brow(d, -44, -20, 0.1, w=20, t=12, color="#6A6670"); soft_brow(d, 26, -22, -0.1, w=20, t=12, color="#6A6670")
        lid_eye(d, -42, 16, w=17, h=22, lid=28, cover=0.45); lid_eye(d, 24, 16, w=17, h=22, lid=28, cover=0.45)
        M.stache(d, -8, 50, color="#7C7882")
        d.add(f'<path d="M -22,74 Q -8,80 8,74" fill="none" {ink(6)}/>')
    def extra(d, top, bot):   # name patch, chest pocket, a wrench in the leg pocket
        d.add(f'<ellipse cx="44" cy="{top+64}" rx="30" ry="16" fill="#F4F0E6" {ink(4)}/>')
        d.add(f'<text x="44" y="{top+70}" font-family="Inter, DejaVu Sans, sans-serif" font-weight="900" font-size="18" text-anchor="middle" fill="#B3141C">GUS</text>')
        d.add(f'<rect x="-70" y="{top+52}" width="44" height="38" rx="5" fill="none" {ink(4)}/>')
        d.add(f'<path d="M 66,{top+200} L 74,{top+262}" stroke="#AEB4BC" stroke-width="12" stroke-linecap="round"/><circle cx="64" cy="{top+196}" r="12" fill="none" stroke="#AEB4BC" stroke-width="7"/>')
        d.add(f'<path d="M -90,{top+150} L 90,{top+150}" stroke="{mix("#2F4A78", INK, 0.4)}" stroke-width="5"/>')
    return _person("gus", 51, "#2F4A78", 170, 224, 350, eyes, "#6A6670", lambda d: trucker(d, "#C0242C"), puffer=False, zip_col="#C9CED6", extra=extra, boots="#3A2A20")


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


def sheriff():
    def eyes(d):
        soft_brow(d, -42, -22, 0.28, w=19, t=12, color="#3A2E26"); soft_brow(d, 24, -22, -0.28, w=19, t=12, color="#3A2E26")
        lid_eye(d, -42, 14, w=17, h=21, lid=27, cover=0.42); lid_eye(d, 24, 14, w=17, h=21, lid=27, cover=0.42)
        M.stache(d, -8, 48, color="#3A2E26")
        d.add(f'<path d="M -20,72 L 4,70" fill="none" {ink(6)}/>')
    def extra(d, top, bot):   # star badge, belt with buckle, shirt pockets
        import math
        pts = " ".join(f"{48+ (22 if k%2==0 else 9)*math.cos(-math.pi/2+k*math.pi/5):.1f},{top+70+(22 if k%2==0 else 9)*math.sin(-math.pi/2+k*math.pi/5):.1f}" for k in range(10))
        d.add(f'<polygon points="{pts}" fill="#E8C34A" {ink(4)}/>')
        d.add(f'<rect x="-70" y="{top+56}" width="40" height="34" rx="4" fill="none" {ink(4)}/>')
        d.add(f'<path d="M {-110},{top+176} L 110,{top+176}" stroke="#3A2A20" stroke-width="16"/><rect x="-22" y="{top+166}" width="28" height="22" rx="3" fill="#D9A82A" {ink(4)}/>')
    return _person("sheriff", 71, "#C2A878", 172, 236, 352, eyes, "#3A2E26", campaign_hat, puffer=False, zip_col="#8A7650", extra=extra, boots="#3A2A20")


def kid():
    def eyes(d):
        soft_brow(d, -44, -28, -0.2, w=15, t=9, color="#4A2E1A"); soft_brow(d, 26, -28, 0.2, w=15, t=9, color="#4A2E1A")
        oval_eye(d, -42, 14, w=20, h=28); oval_eye(d, 24, 14, w=20, h=28); line_mouth(d, "smile", -8, 58, w=30)
    d = _person("kid", 81, "#2FA39A", 130, 168, 300, eyes, "#4A2E1A", lambda d: beanie(d, "#F2C230", band="#E2702A"), extra=lambda d, t, b: scarf(d, t, 130, "#E2702A"))
    return d


def grandma():
    def eyes(d):
        soft_brow(d, -44, -18, -0.05, w=18, t=10, color="#A8A4AC"); soft_brow(d, 26, -18, 0.05, w=18, t=10, color="#A8A4AC")
        lid_eye(d, -42, 16, w=16, h=20, lid=26, cover=0.5); lid_eye(d, 24, 16, w=16, h=20, lid=26, cover=0.5)
        M.glasses(d, (-42, 24), 16, r=24); line_mouth(d, "smile", -8, 62, w=22)
    def hair(d):
        clean_shape(d, "M -100,-20 C -110,-110 -50,-140 0,-140 C 50,-140 110,-110 100,-20 C 80,-60 40,-70 0,-70 C -40,-70 -80,-60 -100,-20 Z", "#D8D6DC", light=0.2, dark=0.25)
        d.add(f'<circle cx="10" cy="-150" r="30" fill="#D8D6DC" {ink(7)}/>')
    return _person("grandma", 91, "#B4526E", 150, 222, 330, eyes, "#A8A4AC", hair, zip_col="#F0D6DE", extra=lambda d, t, b: scarf(d, t, 150, "#6A8A3A"), boots="#4A3A44")


CHARS = {
    "sheriff": sheriff, "kid": kid, "grandma": grandma,
    "gus": gus,
    "d1": lambda: _drv("d1", 61, "#C8352B", lambda d: beanie(d, "#2C4A7A"), "eager", scarf_col="#F2C230"),
    "d2": lambda: _drv("d2", 62, "#3F6E4E", lambda d: hair_cap(d, "#5A3A22"), "tired", brow="#5A3A22"),
    "d3": lambda: _drv("d3", 63, "#E2A52A", lambda d: beanie(d, "#7A2F6A", pom=False), "calm", scarf_col="#3A7BC8"),
    "d4": lambda: _drv("d4", 64, "#2D3138", lambda d: hair_cap(d, "#C9A35A", quiff=18), "eager", brow="#9A7A3A", wb=212),
    "d5": lambda: _drv("d5", 65, "#5B7FB8", lambda d: beanie(d, "#E8E6E0"), "tired", scarf_col="#B3141C"),
    "d6": lambda: _drv("d6", 66, "#8A4A8E", lambda d: hair_cap(d, "#1E1C22", part=False), "calm", brow="#1E1C22", wb=214, bot=330),
}

if __name__ == "__main__":
    var = "--variants" in sys.argv; argv = [a for a in sys.argv[1:] if a != "--variants"]
    names = argv[1:] or list(CHARS)
    NJ.CHARS.update(CHARS)
    NJ.render(names, argv[0], variants=var)
    if not var: NJ.lineup(names, argv[0])
    print("done")
