"""Cast of the ice-wall short (medieval), drawn with the winter short's kit (winter-short/chars/cast.py): bell bodies,
round white heads, thick ink, brows on every face, black ball hands, round boots. Men only, moustaches only.

  lord      the small lord who builds the wall: blue tunic, fur collar, fur cap with a thin gold circlet
  brute     the enemy's biggest soldier: kettle helmet, red tabard over mail
  captain   the enemy captain: round helmet with a red plume, red tabard
  spy       the enemy spy: dark green hooded cloak
  soldier1, soldier2   enemy soldiers (kettle helmets, red tabards)
  peasant1, peasant2   the lord's men: a straw hat, a cloth hood
Run: python3 medieval.py OUTDIR [names...]          -> front views + lineup.png
     python3 medieval.py --actor OUTDIR [names...]  -> layered turnaround sprites for the 3D actor rig
"""
import os, sys, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("wcast", os.path.join(HERE, "../../winter-short/chars/cast.py"))
W = importlib.util.module_from_spec(_spec); sys.modules["wcast"] = W; _spec.loader.exec_module(W)
M = W.M
from mstyle import INK, mix, ink, clean_shape, soft_brow, lid_eye, oval_eye, line_mouth

ENEMY = "#A8262C"      # enemy tabards
MAIL = "#8E949C"       # mail shirts
IRON = "#9AA2AC"


# ---------------------------------------------------------------- headwear
def kettle_helmet(d, metal=IRON):
    """an iron kettle hat: a round dome with a wide flat brim, a ridge and a row of rivets"""
    clean_shape(d, "M -172,-44 C -132,-70 132,-70 172,-44 C 132,-24 -132,-24 -172,-44 Z", mix(metal, INK, 0.12), light=0.3, dark=0.35)
    clean_shape(d, "M -98,-50 C -102,-128 -54,-162 0,-162 C 54,-162 102,-128 98,-50 Z", metal, light=0.35, dark=0.35,
                inner=lambda d: d.add(f'<path d="M 0,-160 L 0,-54" stroke="{mix(metal, INK, 0.35)}" stroke-width="6" opacity="0.7"/>'))
    for x in range(-80, 90, 32):
        d.add(f'<circle cx="{x}" cy="-60" r="5" fill="{mix(metal, INK, 0.45)}"/>')


def plumed_helmet(d, metal=IRON, plume=ENEMY):
    """the captain's round helmet: a tall dome, a rim band and a red plume sweeping back"""
    clean_shape(d, "M 6,-160 C 34,-196 100,-204 150,-176 C 110,-182 66,-176 30,-150 Z", plume, light=0.25, dark=0.3,
                inner=lambda d: [d.add(f'<path d="M {24+k*26},{-166-k*7} q 26,-16 {50-k*6},-14" fill="none" stroke="{mix(plume, INK, 0.35)}" stroke-width="3.5" opacity="0.6"/>') for k in range(4)])
    clean_shape(d, "M -104,-40 C -110,-124 -58,-172 0,-176 C 58,-172 110,-124 104,-40 Z", metal, light=0.35, dark=0.35)
    clean_shape(d, "M -110,-54 C -60,-70 60,-70 110,-54 L 108,-32 C 60,-46 -60,-46 -108,-32 Z", "#C9A23A", light=0.25, dark=0.3)


def lord_cap(d, velvet="#2C4A9A", fur="#EDE6D6", gold="#E2B23A"):
    """a velvet cap with a white fur band and a thin gold circlet with three small points"""
    clean_shape(d, "M -96,-60 C -100,-130 -50,-162 0,-162 C 50,-162 100,-130 96,-60 Z", velvet, light=0.3, dark=0.3)
    for x in (-56, 0, 56):
        d.add(f'<path d="M {x-12},-92 L {x},{-128 if x == 0 else -118} L {x+12},-92 Z" fill="{gold}" {ink(4.5)}/>')
    d.add(f'<path d="M -92,-90 C -40,-102 40,-102 92,-90" fill="none" stroke="{INK}" stroke-width="13"/><path d="M -92,-90 C -40,-102 40,-102 92,-90" fill="none" stroke="{gold}" stroke-width="7"/>')
    clean_shape(d, "M -112,-40 C -112,-80 -60,-92 0,-92 C 60,-92 112,-80 112,-40 C 80,-56 -80,-56 -112,-40 Z", fur, light=0.2, dark=0.25,
                inner=lambda d: [d.add(f'<path d="M {x},-86 q 4,10 0,20" fill="none" stroke="{mix(fur, INK, 0.25)}" stroke-width="3" opacity="0.55"/>') for x in range(-96, 100, 16)])


def straw_hat(d, straw="#E2C06A"):
    """a peasant's woven straw hat: a low round crown and a wide drooping brim"""
    weave = lambda y0, y1: (lambda d: [d.add(f'<path d="M -200,{y} Q 0,{y+10} 200,{y}" fill="none" stroke="{mix(straw, INK, 0.3)}" stroke-width="3" opacity="0.55"/>') for y in range(y0, y1, 12)])
    clean_shape(d, "M -188,-30 C -150,-74 150,-74 188,-30 C 150,-40 -150,-40 -188,-30 Z", mix(straw, INK, 0.06), light=0.25, dark=0.3, inner=weave(-64, -30))
    clean_shape(d, "M -86,-52 C -92,-110 -50,-136 0,-136 C 50,-136 92,-110 86,-52 Z", straw, light=0.3, dark=0.3, inner=weave(-130, -52))
    d.add(f'<path d="M -86,-62 C -40,-74 40,-74 86,-62" fill="none" stroke="#8A5A2A" stroke-width="10"/>')


def cloth_hood(d, color):
    """a cloth hood up round the head with the face showing (spy, peasant)"""
    clean_shape(d, "M -130,34 C -150,-80 -90,-182 6,-176 C 94,-172 150,-80 130,34 C 112,14 104,-16 100,-30 C 96,-110 -96,-110 -100,-30 C -104,-16 -112,14 -130,34 Z",
                color, light=0.3, dark=0.35,
                inner=lambda d: d.add(f'<path d="M -60,-150 Q -100,-90 -116,0 M 60,-150 Q 100,-90 116,0" fill="none" stroke="{mix(color, INK, 0.35)}" stroke-width="3.5" opacity="0.55"/>'))


# ---------------------------------------------------------------- body extras
def tabard(color, emblem="#F1ECE0"):
    """a long cloth tabard over the mail shirt: mail rings show at the sides and hem; a pale tower emblem on the chest"""
    def f(d, top, bot):
        for y in range(top + 20, bot - 4, 16):
            for x in range(-110, 112, 18):
                d.add(f'<path d="M {x-6},{y} q 6,8 12,0" fill="none" stroke="{mix(MAIL, INK, 0.45)}" stroke-width="2.6" opacity="0.7"/>')
        d.add(f'<path d="M -62,{top-6} L 62,{top-6} L 70,{bot-24} L -70,{bot-24} Z" fill="{color}" {ink(5)}/>')
        d.add(f'<path d="M -52,{top+20} L 52,{top+20}" stroke="{mix(color, INK, 0.3)}" stroke-width="4" opacity="0.6"/>')
        d.add(f'<path d="M -18,{top+58} L -18,{top+44} L -9,{top+44} L -9,{top+52} L -3,{top+52} L -3,{top+44} L 3,{top+44} L 3,{top+52} L 9,{top+52} L 9,{top+44} L 18,{top+44} L 18,{top+58} L 14,{top+100} L -14,{top+100} Z" fill="{emblem}" {ink(3.5)}/>')
        d.add(f'<path d="M -96,{top+150} L 96,{top+150}" stroke="#3A2A20" stroke-width="14"/><rect x="-14" y="{top+141}" width="24" height="18" rx="3" fill="#B9BEC6" {ink(4)}/>')
    return f


def lord_tunic(d, top, bot):
    """fur collar over the shoulders, gold trim down the front, a belt with a gold buckle"""
    d.add(f'<path d="M 0,{top+30} L 0,{bot-6}" stroke="#E2B23A" stroke-width="8"/>')
    d.add(f'<path d="M -104,{top+156} L 104,{top+156}" stroke="#3A2A20" stroke-width="15"/><rect x="-16" y="{top+146}" width="30" height="22" rx="4" fill="#E2B23A" {ink(4)}/>')
    clean_shape(d, f"M -86,{top-8} C -40,{top+30} 40,{top+30} 86,{top-8} L 90,{top+22} C 40,{top+58} -40,{top+58} -90,{top+22} Z", "#EDE6D6", light=0.2, dark=0.25,
                inner=lambda d: [d.add(f'<path d="M {x},{top+20} q 3,9 0,18" fill="none" stroke="{mix("#EDE6D6", INK, 0.25)}" stroke-width="3" opacity="0.55"/>') for x in range(-76, 80, 16)])


def peasant_tunic(belt="#C9A35A"):
    def f(d, top, bot):
        d.add(f'<path d="M -20,{top+4} L 0,{top+44} L 20,{top+4}" fill="none" {ink(4.5)}/>')
        d.add(f'<path d="M -100,{top+160} Q 0,{top+172} 100,{top+160}" fill="none" stroke="{belt}" stroke-width="10"/>')
        d.add(f'<path d="M 30,{top+166} q -4,30 4,46 M 42,{top+166} q 6,26 14,36" fill="none" stroke="{belt}" stroke-width="7" stroke-linecap="round"/>')
        d.add(f'<path d="M -70,{top+110} L -36,{top+108} L -38,{top+138} L -68,{top+140} Z" fill="{mix("#8A6A48", INK, 0.1)}" {ink(3.5)}/>')   # a patch
    return f


def cloak(color, clasp="#C9A23A"):
    def f(d, top, bot):
        d.add(f'<path d="M -4,{top+20} L -16,{bot-6} M 8,{top+20} L 22,{bot-6}" stroke="{mix(color, INK, 0.35)}" stroke-width="4" opacity="0.6"/>')
        d.add(f'<circle cx="0" cy="{top+18}" r="11" fill="{clasp}" {ink(4)}/>')
    return f


def man(cid, seed, coat, hw, eyes_kind, stache, brow="#2E2622", extra=None, boots="#3A2A20", wt=150, wb=204, bot=340, shape=None):
    return W._townsman(cid, seed, coat, hw, eyes_kind, brow=brow, stache=stache, extra=extra, puffer=False, zip_col=None, boots=boots, wt=wt, wb=wb, bot=bot, shape=shape)


CAST = {
    "lord": lambda: man("lord", 201, "#2C4A9A", lord_cap, "calm", "#8E8A94", brow="#8E8A94", extra=lord_tunic, boots="#4A2E1C", wt=160, wb=222, bot=346),
    "brute": lambda: man("brute", 202, MAIL, kettle_helmet, "grumpy", "#3A2E26", brow="#3A2E26", extra=tabard(ENEMY), boots="#2B2A30", wt=198, wb=272, bot=362),
    "captain": lambda: man("captain", 203, MAIL, plumed_helmet, "grumpy", "#1E1A1E", brow="#1E1A1E", extra=tabard(ENEMY, "#E2B23A"), boots="#2B2A30", wt=164, wb=226, bot=350),
    "spy": lambda: man("spy", 204, "#2F4A38", lambda d: cloth_hood(d, "#2F4A38"), "eager", "#5A3A22", brow="#5A3A22", extra=cloak("#2F4A38"), boots="#2B2A30",
                       shape=W.long_coat, bot=366, wb=200),
    "soldier1": lambda: man("soldier1", 205, MAIL, kettle_helmet, "calm", "#7A3E1C", brow="#7A3E1C", extra=tabard(ENEMY)),
    "soldier2": lambda: man("soldier2", 206, MAIL, kettle_helmet, "tired", "#C9A35A", brow="#9A7A3A", extra=tabard(ENEMY), wt=166, wb=226),
    "peasant1": lambda: man("peasant1", 207, "#8A6A48", straw_hat, "eager", "#5A3A22", brow="#5A3A22", extra=peasant_tunic(), boots="#5A3A22"),
    "peasant2": lambda: man("peasant2", 208, "#5E7A44", lambda d: W.bald(d, "#B5B1B9"), "tired", "#B5B1B9", brow="#8E8A94", extra=peasant_tunic("#8A6A48"), boots="#4A2E1C", wt=158, wb=214),
}
W.CHARS.update(CAST)

# back views
_bh0 = W.back_headwear
def back_headwear(d, kind, hair, quiff=0):
    k = kind.split(":")[0]
    if k == "kettle": W.back_hair(d, hair, 0, low=80); kettle_helmet(d)
    elif k == "plume": W.back_hair(d, hair, 0, low=80); plumed_helmet(d)
    elif k == "lordcap": W.back_hair(d, hair, 0, low=80); lord_cap(d)
    elif k == "straw": W.back_hair(d, hair, 0, low=80); straw_hat(d)
    else: _bh0(d, kind, hair, quiff)
W.back_headwear = back_headwear
BACKS = {"lord": ("#8E8A94", "lordcap", None, 0), "brute": ("#3A2E26", "kettle", None, 0), "captain": ("#1E1A1E", "plume", None, 0),
         "spy": ("#2F4A38", "hood:#2F4A38", None, 0), "soldier1": ("#7A3E1C", "kettle", None, 0), "soldier2": ("#9A7A3A", "kettle", None, 0),
         "peasant1": ("#5A3A22", "straw", None, 0), "peasant2": ("#B5B1B9", "hair", None, 0)}
W.BACKS.update(BACKS)
for _n in BACKS: W.CHARS[_n + "_back"] = W._back(_n)

if __name__ == "__main__":
    if "--actor" in sys.argv:
        sys.argv.remove("--actor"); out = sys.argv[1]; names = sys.argv[2:] or list(CAST)
        W.render_actor(names, out); print("done", len(names)); sys.exit(0)
    out = sys.argv[1]; names = sys.argv[2:] or list(CAST)
    W.NJ.CHARS.update(W.CHARS); W.NJ.render(names, out); W.NJ.lineup(names, out); print("done")
