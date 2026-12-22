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
def kettle_helmet(d, metal="#B8C0CA", hole=True):
    """a polished kettle hat over a mail coif (reference look): a bright silver dome with one long white highlight arc,
    a row of gold rivets at its base, a wide brim whose dark underside shows below the rim"""
    coif(d, hole)
    # brim: a wide band, top face light, underside darker
    clean_shape(d, "M -150,-46 C -116,-72 116,-72 150,-46 C 146,-36 132,-30 106,-27 C 52,-22 -52,-22 -106,-27 C -132,-30 -146,-36 -150,-46 Z",
                mix(metal, INK, 0.38), light=0.2, dark=0.35,
                inner=lambda d: d.add(f'<path d="M -150,-46 C -116,-72 116,-72 150,-46 C 112,-30 -112,-30 -150,-46 Z" fill="{mix(metal, INK, 0.08)}"/>'
                                      f'<path d="M -128,-50 C -86,-62 86,-62 128,-50" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.45"/>'))
    def dome_in(d):
        d.add(f'<path d="M 14,-155 C 44,-150 62,-130 66,-100" fill="none" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>'
              f'<path d="M 14,-155 C 44,-150 62,-130 66,-100" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>'
              f'<ellipse cx="-34" cy="-120" rx="30" ry="18" fill="#ffffff" opacity="0.35"/>')
    clean_shape(d, "M -98,-50 C -102,-128 -54,-162 0,-162 C 54,-162 102,-128 98,-50 Z", metal, light=0.45, dark=0.4, inner=dome_in)
    for x in range(-66, 70, 33):
        d.add(f'<circle cx="{x}" cy="-72" r="7" fill="#D9AA3C" {ink(3.5)}/><circle cx="{x-2}" cy="-74" r="2.2" fill="#FFF0B8"/>')


def plumed_helmet(d, metal=IRON, plume=ENEMY, hole=True):
    """the captain's round helmet over a mail coif: a tall dome, a gold rim band and a red plume sweeping back"""
    coif(d, hole)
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


# ---------------------------------------------------------------- detail helpers
def mail(d, x0, x1, y0, y1, col=MAIL, step=12):
    """a chain-mail texture: offset rows of small ring arcs"""
    dk = mix(col, INK, 0.5); lt = mix(col, "#ffffff", 0.45)
    for r, y in enumerate(range(y0, y1, step - 3)):
        off = (step // 2) * (r % 2)
        for x in range(x0 + off, x1, step):
            d.add(f'<path d="M {x-5},{y} q 5,7 10,0" fill="none" stroke="{dk}" stroke-width="2.4" opacity="0.8"/>')
            d.add(f'<path d="M {x-3},{y-1} q 3,-3 6,0" fill="none" stroke="{lt}" stroke-width="1.6" opacity="0.6"/>')


def coif(d, hole=True, col=MAIL):
    """a chain-mail hood under the helmet: round the head and under the chin, the face showing through an opening"""
    outer = "M -120,8 A 120 122 0 1 1 120,8 A 120 122 0 1 1 -120,8 Z"
    inner = " M -86,24 A 78 90 0 1 0 70,24 A 78 90 0 1 0 -86,24 Z" if hole else ""
    clean_shape(d, outer + inner, col, light=0.3, dark=0.4, inner=lambda d: mail(d, -130, 132, -124, 136, col))
    if hole:   # a tan leather edge round the face opening (reference)
        d.add(f'<path d="M -80,24 A 72 84 0 1 0 64,24 A 72 84 0 1 0 -80,24 Z" fill="none" stroke="#C9A066" stroke-width="5"/>')


def stitches(d, x0, x1, y, col):
    d.add(f'<path d="M {x0},{y} L {x1},{y}" stroke="{col}" stroke-width="3" stroke-dasharray="7 6" opacity="0.8"/>')


def hem_band(d, top_y, h, col, motif_col, kind="chevron", x0=-150, x1=150):
    """a woven band near the hem with a repeating motif"""
    d.add(f'<rect x="{x0}" y="{top_y}" width="{x1-x0}" height="{h}" fill="{col}"/>')
    d.add(f'<path d="M {x0},{top_y} L {x1},{top_y} M {x0},{top_y+h} L {x1},{top_y+h}" stroke="{INK}" stroke-width="4"/>')
    for x in range(x0 + 10, x1, 22):
        if kind == "chevron": d.add(f'<path d="M {x-8},{top_y+h*0.72} L {x},{top_y+h*0.28} L {x+8},{top_y+h*0.72}" fill="none" stroke="{motif_col}" stroke-width="3.5"/>')
        elif kind == "dots": d.add(f'<circle cx="{x}" cy="{top_y+h/2}" r="3.5" fill="{motif_col}"/>')
        else: d.add(f'<path d="M {x},{top_y+3} L {x+6},{top_y+h/2} L {x},{top_y+h-3} L {x-6},{top_y+h/2} Z" fill="{motif_col}"/>')


def pouch(d, x, y, col="#7A4E2A"):
    d.add(f'<path d="M {x-16},{y} L {x+16},{y} L {x+14},{y+30} Q {x},{y+40} {x-14},{y+30} Z" fill="{col}" {ink(4)}/>')
    d.add(f'<path d="M {x-16},{y} Q {x},{y+16} {x+16},{y}" fill="{mix(col, INK, 0.2)}" {ink(3.5)}/><circle cx="{x}" cy="{y+9}" r="3.5" fill="#C9A23A"/>')


def belt(d, top, col="#3A2A20", buckle="#B9BEC6", y=150):
    d.add(f'<path d="M -130,{top+y} Q 0,{top+y+8} 130,{top+y}" fill="none" stroke="{INK}" stroke-width="20"/>')
    d.add(f'<path d="M -130,{top+y} Q 0,{top+y+8} 130,{top+y}" fill="none" stroke="{col}" stroke-width="13"/>')
    d.add(f'<rect x="-15" y="{top+y-7}" width="26" height="20" rx="3" fill="none" stroke="{INK}" stroke-width="8"/><rect x="-15" y="{top+y-7}" width="26" height="20" rx="3" fill="none" stroke="{buckle}" stroke-width="4"/>')


def tower(d, x, y, col, s=1.0):
    d.add(f'<path d="M {x-18*s},{y+14*s} L {x-18*s},{y} L {x-9*s},{y} L {x-9*s},{y+8*s} L {x-3*s},{y+8*s} L {x-3*s},{y} L {x+3*s},{y} L {x+3*s},{y+8*s} '
          f'L {x+9*s},{y+8*s} L {x+9*s},{y} L {x+18*s},{y} L {x+18*s},{y+14*s} L {x+14*s},{y+58*s} L {x-14*s},{y+58*s} Z" fill="{col}" {ink(3.5)}/>'
          f'<path d="M {x-5*s},{y+58*s} L {x-5*s},{y+42*s} Q {x},{y+34*s} {x+5*s},{y+42*s} L {x+5*s},{y+58*s}" fill="{INK}" opacity="0.7"/>')


# ---------------------------------------------------------------- outfits (drawn inside the body shape)
def soldier_kit(surcoat, skirt="#E8DCC0", trim=ENEMY, emblem="#F1ECE0", gold=False):
    """mail cape over the shoulders, coloured surcoat on top, a pleated light skirt with a woven hem, a belt with a pouch,
    rounded iron shoulder plates"""
    def f(d, top, bot):
        waist = top + 158
        d.add(f'<rect x="-160" y="{waist}" width="320" height="{bot-waist+20}" fill="{skirt}"/>')
        d.add(f'<rect x="-160" y="{waist}" width="320" height="{bot-waist+20}" fill="{mix(skirt, INK, 0.25)}" opacity="0.35" transform="translate(70 0)" {d.blur(16)}/>')
        for x in range(-140, 150, 26):
            d.add(f'<path d="M {x},{waist+8} L {x*1.06:.0f},{bot-30}" stroke="{mix(skirt, INK, 0.3)}" stroke-width="3.5" opacity="0.6"/>')
        hem_band(d, bot - 46, 24, trim, "#F1ECE0" if not gold else "#E2B23A", kind="chevron")
        stitches(d, -150, 150, bot - 56, mix(skirt, INK, 0.35))
        d.add(f'<path d="M -160,{waist} L 160,{waist}" stroke="{INK}" stroke-width="4"/>')
        # mail cape over the shoulders
        cape = f"M -150,{top-40} L 150,{top-40} L 150,{top+30} C 90,{top+70} -90,{top+70} -150,{top+30} Z"
        clean_shape(d, cape, MAIL, light=0.3, dark=0.4, inner=lambda d: mail(d, -150, 152, top - 30, top + 72))
        for sx in (-1, 1):   # shoulder plates
            clean_shape(d, f"M {sx*30},{top+20} C {sx*60},{top-4} {sx*110},{top+2} {sx*120},{top+40} C {sx*100},{top+52} {sx*60},{top+50} {sx*30},{top+44} Z",
                        IRON, light=0.35, dark=0.35)
            for k in range(3): d.add(f'<circle cx="{sx*(52+k*22)}" cy="{top+30+k*3}" r="4" fill="{mix(IRON, INK, 0.5)}"/>')
        tower(d, 0, top + 72, emblem, 1.15)
        if gold: d.add(f'<path d="M -64,{top+64} L -64,{waist} M 64,{top+64} L 64,{waist}" stroke="#E2B23A" stroke-width="7"/>')
        belt(d, top, y=158 - 6)
        pouch(d, 58, waist + 6)
    return f


def lord_tunic(d, top, bot):
    """fur collar, gold trim down the front, a gold chain with a round medallion, a belt with a gold buckle, an
    embroidered hem band, a red under-tunic showing at the hem"""
    d.add(f'<rect x="-160" y="{bot-34}" width="320" height="60" fill="#A8262C"/>')
    hem_band(d, bot - 70, 30, "#E2B23A", "#2C4A9A", kind="diamond")
    stitches(d, -150, 150, bot - 80, "#E2B23A")
    d.add(f'<path d="M 0,{top+30} L 0,{bot-70}" stroke="#E2B23A" stroke-width="8"/>')
    for y in range(top + 60, top + 150, 30): d.add(f'<circle cx="12" cy="{y}" r="5" fill="#E2B23A" {ink(2.5)}/>')
    belt(d, top, buckle="#E2B23A", y=156)
    pouch(d, -56, top + 166, "#6A2E1C")
    d.add(f'<path d="M -50,{top+28} Q 0,{top+110} 50,{top+28}" fill="none" stroke="{INK}" stroke-width="9"/><path d="M -50,{top+28} Q 0,{top+110} 50,{top+28}" fill="none" stroke="#E2B23A" stroke-width="5" stroke-dasharray="6 3"/>')
    d.add(f'<circle cx="0" cy="{top+86}" r="15" fill="#E2B23A" {ink(4)}/><circle cx="0" cy="{top+86}" r="7" fill="#A8262C"/>')
    clean_shape(d, f"M -96,{top-8} C -40,{top+30} 40,{top+30} 96,{top-8} L 100,{top+24} C 40,{top+62} -40,{top+62} -100,{top+24} Z", "#EDE6D6", light=0.2, dark=0.25,
                inner=lambda d: [d.add(f'<path d="M {x},{top+20} q 3,9 0,18" fill="none" stroke="{mix("#EDE6D6", INK, 0.25)}" stroke-width="3" opacity="0.55"/>') for x in range(-86, 90, 14)])


def peasant_tunic(belt_col="#C9A35A", cape=None, apron=None):
    """a rough tunic: V neck with lacing, patches, a rope belt with a pouch, a stitched hem; optional hood-cape over the
    shoulders and a leather apron"""
    def f(d, top, bot):
        tun = "#8A6A48"
        if apron:
            d.add(f'<path d="M -56,{top+120} L 56,{top+120} L 62,{bot-20} L -62,{bot-20} Z" fill="{apron}" {ink(4.5)}/>')
            stitches(d, -50, 50, top + 132, mix(apron, "#ffffff", 0.3))
        d.add(f'<path d="M -20,{top+4} L 0,{top+50} L 20,{top+4}" fill="none" {ink(4.5)}/>')
        for y in (top + 18, top + 32): d.add(f'<path d="M -10,{y} L 10,{y+8} M 10,{y} L -10,{y+8}" stroke="#E8DCC0" stroke-width="3"/>')
        d.add(f'<path d="M -82,{top+96} L -44,{top+92} L -46,{top+128} L -80,{top+130} Z" fill="{mix(tun, "#ffffff", 0.18)}" {ink(3.5)}/>')
        stitches(d, -80, -46, top + 94, INK)
        d.add(f'<path d="M -110,{top+160} Q 0,{top+172} 110,{top+160}" fill="none" stroke="{INK}" stroke-width="14"/><path d="M -110,{top+160} Q 0,{top+172} 110,{top+160}" fill="none" stroke="{belt_col}" stroke-width="8" stroke-dasharray="10 4"/>')
        d.add(f'<path d="M 30,{top+166} q -4,30 4,46 M 42,{top+166} q 6,26 14,36" fill="none" stroke="{belt_col}" stroke-width="7" stroke-linecap="round"/>')
        pouch(d, -60, top + 168, "#6A4A2A")
        stitches(d, -150, 150, bot - 30, mix(tun, INK, 0.4))
        if cape:
            clean_shape(d, f"M -150,{top-40} L 150,{top-40} L 150,{top+26} L 110,{top+62} L 80,{top+40} L 50,{top+70} L 20,{top+44} L -10,{top+72} L -40,{top+44} L -70,{top+70} L -100,{top+42} L -150,{top+60} Z",
                        cape, light=0.25, dark=0.35)
    return f


def cloak(color, clasp="#C9A23A"):
    """the spy's cloak: a darker edge, folds, a clasp, and a dagger hilt and pouch peeking out at the belt"""
    def f(d, top, bot):
        d.add(f'<path d="M -30,{top+150} L 30,{top+150}" stroke="#3A2A20" stroke-width="12"/>')
        d.add(f'<path d="M 22,{top+136} L 22,{top+176}" stroke="{INK}" stroke-width="14" stroke-linecap="round"/><path d="M 22,{top+138} L 22,{top+174}" stroke="#8A6A48" stroke-width="8"/>')
        d.add(f'<path d="M 8,{top+140} L 36,{top+140}" stroke="{INK}" stroke-width="9" stroke-linecap="round"/><path d="M 10,{top+140} L 34,{top+140}" stroke="#C9A23A" stroke-width="4"/>')
        pouch(d, -20, top + 150, "#3A2A20")
        for sx in (-1, 1):
            d.add(f'<path d="M {sx*30},{top+10} C {sx*38},{top+120} {sx*44},{bot-60} {sx*50},{bot}" fill="none" stroke="{mix(color, INK, 0.5)}" stroke-width="10"/>')
            d.add(f'<path d="M {sx*30},{top+10} C {sx*38},{top+120} {sx*44},{bot-60} {sx*50},{bot}" fill="none" stroke="{mix(color, "#ffffff", 0.15)}" stroke-width="4"/>')
        for x in (-80, -56, 64, 88): d.add(f'<path d="M {x},{top+60} Q {x+4},{top+200} {x-2},{bot}" fill="none" stroke="{mix(color, INK, 0.35)}" stroke-width="4" opacity="0.6"/>')
        d.add(f'<circle cx="0" cy="{top+18}" r="12" fill="{clasp}" {ink(4)}/><circle cx="0" cy="{top+18}" r="5" fill="{mix(clasp, INK, 0.4)}"/>')
    return f


def man(cid, seed, coat, hw, eyes_kind, stache, brow="#2E2622", extra=None, boots="#3A2A20", wt=150, wb=204, bot=340, shape=None):
    return W._townsman(cid, seed, coat, hw, eyes_kind, brow=brow, stache=stache, extra=extra, puffer=False, zip_col=None, boots=boots, wt=wt, wb=wb, bot=bot, shape=shape)


CAST = {
    "lord": lambda: man("lord", 201, "#2C4A9A", lord_cap, "calm", "#8E8A94", brow="#8E8A94", extra=lord_tunic, boots="#4A2E1C", wt=160, wb=222, bot=346),
    "brute": lambda: man("brute", 202, ENEMY, kettle_helmet, "grumpy", "#3A2E26", brow="#3A2E26", extra=soldier_kit(ENEMY), boots="#2B2A30", wt=198, wb=272, bot=362),
    "captain": lambda: man("captain", 203, ENEMY, plumed_helmet, "grumpy", "#1E1A1E", brow="#1E1A1E", extra=soldier_kit(ENEMY, emblem="#E2B23A", gold=True), boots="#2B2A30", wt=164, wb=226, bot=350),
    "spy": lambda: man("spy", 204, "#2F4A38", lambda d: cloth_hood(d, "#2F4A38"), "eager", "#5A3A22", brow="#5A3A22", extra=cloak("#2F4A38"), boots="#2B2A30",
                       shape=W.long_coat, bot=366, wb=200),
    "soldier1": lambda: man("soldier1", 205, ENEMY, kettle_helmet, "calm", "#7A3E1C", brow="#7A3E1C", extra=soldier_kit(ENEMY, skirt="#D9CBA8")),
    "soldier2": lambda: man("soldier2", 206, ENEMY, kettle_helmet, "tired", "#C9A35A", brow="#9A7A3A", extra=soldier_kit(ENEMY, skirt="#E2D6BC"), wt=166, wb=226),
    "peasant1": lambda: man("peasant1", 207, "#8A6A48", straw_hat, "eager", "#5A3A22", brow="#5A3A22", extra=peasant_tunic(cape="#5E7A44"), boots="#5A3A22"),
    "peasant2": lambda: man("peasant2", 208, "#5E7A44", lambda d: W.bald(d, "#B5B1B9"), "tired", "#B5B1B9", brow="#8E8A94", extra=peasant_tunic("#8A6A48", apron="#7A4E2A"), boots="#4A2E1C", wt=158, wb=214),
}
W.CHARS.update(CAST)

# back views
_bh0 = W.back_headwear
def back_headwear(d, kind, hair, quiff=0):
    k = kind.split(":")[0]
    if k == "kettle": kettle_helmet(d, hole=False)
    elif k == "plume": plumed_helmet(d, hole=False)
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
        sys.argv.remove("--actor"); fl = None
        if "--only-faces" in sys.argv:
            i = sys.argv.index("--only-faces"); fl = [("" if x == "rest" else (x if not x.startswith("m_") else "m_" + x[2:].replace("_", "+", 1))) for x in sys.argv[i + 1].split(",")]; del sys.argv[i:i + 2]
        out = sys.argv[1]; names = sys.argv[2:] or list(CAST)
        W.render_actor(names, out, faces=fl); print("done", len(names)); sys.exit(0)
    out = sys.argv[1]; names = sys.argv[2:] or list(CAST)
    W.NJ.CHARS.update(W.CHARS); W.NJ.render(names, out); W.NJ.lineup(names, out); print("done")
