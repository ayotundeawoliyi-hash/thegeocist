"""Cast of "The Cook No Knight Could Beat" (medieval), on the ice-wall kit (icewall-short/chars/medieval.py).
  cook      the hero: round, floppy cook's cap, ginger moustache, apron with soup stains and a ladle
  grandpa   small and old: bald, huge white moustache, red neckerchief, patched teal waistcoat, wooden spoon
  king      tall gold crown, purple robe with ermine
  champion  the king's giant: winged iron helmet, navy tabard with a gold star
  knight    the king's knight: kettle helmet, navy tabard
  general   the enemy: black crested helmet, dark green tabard
Run: python3 cook_cast.py OUTDIR [names]  |  --actor OUTDIR [names]
"""
import os, sys, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("medieval", os.path.join(HERE, "../../icewall-short/chars/medieval.py"))
V = importlib.util.module_from_spec(_s); sys.modules["medieval"] = V; _s.loader.exec_module(V)
W = V.W
from mstyle import INK, mix, ink, clean_shape
NAVY, GOLD, BLACK = "#27508F", "#E2B23A", "#3C4048"


# ---------------------------------------------------------------- headwear
def cook_cap(d, back=False):
    c = "#F6F0E2"
    folds = lambda d: d.add(f'<path d="M -62,-84 Q -78,-120 -58,-146 M -20,-86 Q -26,-128 -8,-162 M 30,-86 Q 36,-124 50,-150 M 70,-84 Q 100,-104 106,-126" fill="none" stroke="{mix(c, INK, 0.3)}" stroke-width="4.5" stroke-linecap="round" opacity="0.7"/>')
    clean_shape(d, "M -88,-72 C -134,-92 -128,-150 -82,-152 C -66,-190 -12,-194 8,-172 C 40,-196 92,-184 100,-150 C 146,-150 156,-100 118,-88 C 108,-80 98,-76 88,-72 Z", c, light=0.15, dark=0.22, inner=folds)
    clean_shape(d, "M -100,-46 C -98,-70 -96,-80 -92,-88 C -40,-102 40,-102 92,-88 C 96,-80 98,-70 100,-46 C 50,-64 -50,-64 -100,-46 Z", "#C8432F", light=0.25, dark=0.3)


def crown(d, hole=True):
    """a tall gold crown with ball points and gems over grey hair, a purple cap showing inside"""
    if hole:
        for sx in (-1, 1): clean_shape(d, f"M {sx*98},-50 C {sx*124},-20 {sx*122},26 {sx*104},44 C {sx*92},30 {sx*96},0 {sx*88},-40 Z", "#B5B1B9", light=0.25, dark=0.3)
    clean_shape(d, "M -78,-90 C -84,-150 84,-150 78,-90 Z", "#6E3A92", light=0.3, dark=0.3)
    def inn(d):
        d.add('<path d="M -84,-62 L -92,-128" stroke="#FFF3C0" stroke-width="8" opacity="0.7" stroke-linecap="round"/>')
    clean_shape(d, "M -100,-44 L -112,-146 L -66,-104 L -38,-164 L 0,-108 L 38,-164 L 66,-104 L 112,-146 L 100,-44 C 50,-60 -50,-60 -100,-44 Z", GOLD, light=0.4, dark=0.35, inner=inn)
    for x, y in ((-112, -150), (-38, -168), (38, -168), (112, -150)): d.add(f'<circle cx="{x}" cy="{y}" r="10" fill="#FFD766" {ink(5)}/>')
    for x, y, c in ((-60, -76, "#2FA39A"), (0, -82, "#C8352B"), (60, -76, "#2FA39A")): d.add(f'<path d="M {x},{y-13} L {x+12},{y} L {x},{y+13} L {x-12},{y} Z" fill="{c}" {ink(4.5)}/><circle cx="{x-3}" cy="{y-4}" r="2.6" fill="#fff"/>')


def winged_helmet(d, hole=True):
    V.coif(d, hole)
    for sx in (-1, 1):   # three-feather wings
        for (a, b, r) in ((150, -190, 0), (166, -148, 1), (160, -108, 2)):
            clean_shape(d, f"M {sx*88},{-60-r*2} C {sx*110},{b+10} {sx*132},{b-8} {sx*a},{b} C {sx*(a-4)},{b+44} {sx*126},{b+66-r*8} {sx*92},{-44+r*4} Z", "#F1ECE0", light=0.1, dark=0.25)
    def sh(d):
        d.add('<path d="M -62,-76 C -62,-118 -44,-140 -24,-150" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity="0.85"/>')
    clean_shape(d, "M -104,-40 C -110,-128 -58,-174 0,-176 C 58,-174 110,-128 104,-40 Z", "#9FA8B4", light=0.4, dark=0.4, inner=sh)
    clean_shape(d, "M -13,-176 L 13,-176 L 15,-46 L -15,-46 Z", GOLD, light=0.3, dark=0.3)
    clean_shape(d, "M -110,-54 C -60,-70 60,-70 110,-54 L 108,-30 C 60,-46 -60,-46 -108,-30 Z", GOLD, light=0.25, dark=0.3)
    for x in (-84, -50, 50, 84): d.add(f'<circle cx="{x}" cy="{-50 - (4 if abs(x) < 60 else 0)}" r="5" fill="#8A6A1E"/>')


def crested_helmet(d, hole=True):
    """black iron, a stiff green brush crest, a pointed brow plate"""
    V.coif(d, hole, "#6A6E76")
    G = "#4E7A3A"
    clean_shape(d, "M -64,-146 C -72,-202 72,-202 64,-146 C 30,-172 -30,-172 -64,-150 Z", G, light=0.25, dark=0.35,
                inner=lambda d: [d.add(f'<path d="M {x*0.8},-158 L {x*1.12},-196" stroke="{mix(G, INK, 0.45)}" stroke-width="4"/>') for x in range(-48, 56, 16)])
    clean_shape(d, "M -104,-40 C -110,-124 -58,-168 0,-172 C 58,-168 110,-124 104,-40 Z", BLACK, light=0.4, dark=0.4,
                inner=lambda d: d.add('<path d="M -66,-82 C -64,-116 -46,-136 -28,-144" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity="0.6"/>'))
    clean_shape(d, "M -112,-58 C -60,-74 60,-74 112,-58 L 108,-30 C 70,-42 30,-46 0,-24 C -30,-46 -70,-42 -108,-30 Z", mix(BLACK, "#ffffff", 0.15), light=0.3, dark=0.3)
    for x in (-86, -52, 52, 86): d.add(f'<circle cx="{x}" cy="-52" r="5" fill="#B9BEC6" {ink(2.5)}/>')


# ---------------------------------------------------------------- outfits
def cook_kit(d, top, bot):
    ap = "#FBF7EC"
    for sx in (-1, 1): d.add(f'<path d="M {sx*30},{top+10} L {sx*50},{top+66}" stroke="{INK}" stroke-width="17"/><path d="M {sx*30},{top+10} L {sx*50},{top+66}" stroke="{ap}" stroke-width="9"/>')
    clean_shape(d, f"M -58,{top+58} C -20,{top+68} 20,{top+68} 58,{top+58} L 74,{top+128} C 92,{top+150} 96,{bot-60} 88,{bot-26} C 40,{bot-12} -40,{bot-12} -88,{bot-26} C -96,{bot-60} -92,{top+150} -74,{top+128} Z", ap, light=0.1, dark=0.2)
    for x, y, r in ((-42, top + 92, 9), (-28, top + 106, 5), (34, bot - 70, 13), (54, bot - 58, 6), (22, bot - 54, 4)):   # soup stains
        d.add(f'<ellipse cx="{x}" cy="{y}" rx="{r*1.25}" ry="{r}" fill="#D98A34" opacity="0.8"/>')
    d.add(f'<path d="M -140,{top+136} Q 0,{top+150} 140,{top+136}" fill="none" stroke="{INK}" stroke-width="15"/><path d="M -140,{top+136} Q 0,{top+150} 140,{top+136}" fill="none" stroke="#C8432F" stroke-width="8"/>')
    d.add(f'<path d="M -46,{top+172} L 46,{top+172} L 40,{top+214} Q 0,{top+226} -40,{top+214} Z" fill="{mix(ap, INK, 0.07)}" {ink(4.5)}/>')
    V.stitches(d, -40, 40, top + 181, "#C8432F")
    d.add(f'<path d="M 20,{top+196} L 30,{top+118}" stroke="{INK}" stroke-width="13" stroke-linecap="round"/><path d="M 20,{top+196} L 30,{top+118}" stroke="#A9773F" stroke-width="6" stroke-linecap="round"/>'
          f'<ellipse cx="32" cy="{top+106}" rx="15" ry="18" fill="#C08A4C" {ink(4.5)}/><ellipse cx="30" cy="{top+103}" rx="7" ry="9" fill="#8A5A2A" opacity="0.6"/>'
          f'<path d="M -46,{top+186} L -40,{top+214} Q 0,{top+226} 40,{top+214} L 45,{top+182} Q 0,{top+192} -45,{top+182} Z" fill="{mix(ap, INK, 0.07)}"/>')


def grandpa_kit(d, top, bot):
    d.add(f'<rect x="-160" y="{bot-50}" width="320" height="70" fill="#C9A878"/><path d="M -160,{bot-50} L 160,{bot-50}" stroke="{INK}" stroke-width="5"/>')
    d.add(f'<path d="M -26,{top} L 0,{top+116} L 26,{top} Z" fill="#F1E8D4" {ink(4.5)}/><path d="M 0,{top+116} L 0,{bot-50}" stroke="{INK}" stroke-width="5"/>')
    for y in range(top + 136, bot - 60, 32): d.add(f'<circle cx="13" cy="{y}" r="6.5" fill="{GOLD}" {ink(3)}/>')
    d.add(f'<path d="M 38,{top+128} L 76,{top+124} L 80,{top+160} L 40,{top+164} Z" fill="#D9A24A" {ink(4)}/>'); V.stitches(d, 44, 74, top + 134, INK)
    d.add(f'<path d="M -78,{top+142} L -36,{top+142} L -38,{top+178} Q -57,{top+186} -76,{top+178} Z" fill="#2A6E6A" {ink(4.5)}/>')
    clean_shape(d, f"M -88,{top-14} C -40,{top+26} 40,{top+26} 88,{top-14} L 90,{top+14} C 60,{top+36} 30,{top+44} 12,{top+44} L 30,{top+88} L 4,{top+74} L -20,{top+92} L -10,{top+44} C -40,{top+44} -66,{top+34} -90,{top+14} Z", "#C8352B", light=0.25, dark=0.3)
    for x, y in ((-60, top + 16), (-30, top + 28), (36, top + 28), (64, top + 14), (6, top + 60)): d.add(f'<circle cx="{x}" cy="{y}" r="4" fill="#F6E8D8"/>')


def king_robe(d, top, bot):
    fur = "#F6F1E6"
    spots = lambda pts: "".join(f'<path d="M {x},{y} q 5,8 0,15 q -5,-7 0,-15" fill="{INK}"/>' for x, y in pts)
    d.add(f'<path d="M -34,{top} L 34,{top} L 46,{bot+20} L -46,{bot+20} Z" fill="#B8323A" {ink(5)}/>')
    for y in range(top + 100, bot - 20, 40): d.add(f'<path d="M 0,{y} l 9,11 l -9,11 l -9,-11 Z" fill="{GOLD}"/>')
    for sx in (-1, 1): d.add(f'<path d="M {sx*30},{top} L {sx*54},{top} L {sx*68},{bot+20} L {sx*42},{bot+20} Z" fill="{fur}" {ink(4.5)}/>' + spots([(sx * (45 + (y - top) * 0.05), y) for y in range(top + 78, bot - 20, 36)]))
    d.add(f'<path d="M -46,{top+166} Q 0,{top+174} 46,{top+166}" fill="none" stroke="{INK}" stroke-width="20"/><path d="M -46,{top+166} Q 0,{top+174} 46,{top+166}" fill="none" stroke="{GOLD}" stroke-width="12"/>')
    clean_shape(d, f"M -110,{top-10} C -40,{top+28} 40,{top+28} 110,{top-10} L 116,{top+34} C 50,{top+80} -50,{top+80} -116,{top+34} Z", fur, light=0.1, dark=0.22,
                inner=lambda d: d.add(spots([(-78, top + 24), (-48, top + 38), (-16, top + 44), (18, top + 44), (50, top + 36), (80, top + 22)])))
    d.add(f'<circle cx="0" cy="{top+76}" r="15" fill="{GOLD}" {ink(4.5)}/><circle cx="0" cy="{top+76}" r="7" fill="#2FA39A"/>')


def star(d, x, y, r, c):
    import math
    p = " L ".join(f"{x+math.sin(k*math.pi/5)*(r if k%2==0 else r*.45):.1f},{y-math.cos(k*math.pi/5)*(r if k%2==0 else r*.45):.1f}" for k in range(10))
    d.add(f'<path d="M {p} Z" fill="{c}" {ink(4.5)}/>')


def tabard(col, trim, emblem, skirt="#E8DCC0", gold=False):
    base = V.soldier_kit(col, skirt=skirt, trim=trim, gold=gold)
    def f(d, top, bot):
        t0 = V.tower; V.tower = lambda d, x, y, c, s=1.0: emblem(d, y + 34)
        try: base(d, top, bot)
        finally: V.tower = t0
    return f


def axe_mark(d, y):
    d.add(f'<path d="M -20,{y-26} L 20,{y+26} M 20,{y-26} L -20,{y+26}" stroke="{INK}" stroke-width="15" stroke-linecap="round"/><path d="M -20,{y-26} L 20,{y+26} M 20,{y-26} L -20,{y+26}" stroke="#E9E2CC" stroke-width="8" stroke-linecap="round"/>')


def big_stache(c, s):
    """a wider, drooping moustache"""
    return lambda d: clean_shape(d, f"M -8,{44} C -30,{26} {-62*s},{34} {-78*s},{74*s} C {-52*s},{74} -28,{76} -8,{58} C 12,{76} {36*s},{74} {62*s},{74*s} C {46*s},{34} 14,{26} -8,{44} Z", c, light=0.25, dark=0.25)


def man(*a, big=None, **k):
    m0 = W.M.stache
    if big: W.M.stache = lambda d, x, y, color=None, **kw: big_stache(color, big)(d)
    try: return V.man(*a, **k)
    finally: W.M.stache = m0


CAST = {
    "cook": lambda: man("cook", 301, "#E0A03C", cook_cap, "eager", "#C4622A", brow="#C4622A", extra=cook_kit, boots="#6A3F22", wt=186, wb=270, bot=336),
    "grandpa": lambda: man("grandpa", 302, "#358C86", lambda d: W.bald(d, "#F1EFEA"), "tired", "#F4F1EA", brow="#E4E0DA", extra=grandpa_kit, boots="#4A2E1C", wt=140, wb=190, bot=316, big=1.12),
    "king": lambda: man("king", 303, "#6E3A92", crown, "grumpy", "#B5B1B9", brow="#9A96A0", extra=king_robe, boots="#8A2A2E", wt=172, wb=252, bot=366),
    "champion": lambda: man("champion", 304, NAVY, winged_helmet, "grumpy", "#D9A441", brow="#B9852E", extra=tabard(NAVY, NAVY, lambda d, y: star(d, 0, y, 40, GOLD), gold=True), boots="#2B2A30", wt=226, wb=304, bot=372, big=1.0),
    "knight": lambda: man("knight", 305, NAVY, V.kettle_helmet, "calm", "#4A2E1A", brow="#4A2E1A", extra=tabard(NAVY, NAVY, lambda d, y: star(d, 0, y, 30, "#F1ECE0"), skirt="#DDD0B0"), boots="#3A2A20"),
    "general": lambda: man("general", 306, "#3E5A34", crested_helmet, "grumpy", "#1E1A1E", brow="#1E1A1E", extra=tabard("#3E5A34", "#3E5A34", axe_mark, skirt="#C9BFA4"), boots="#22212A", wt=168, wb=232, bot=352),
}
W.CHARS.update(CAST)
_b = W.back_headwear
_H = {"cookcap": lambda d: cook_cap(d), "crown": lambda d: crown(d, False), "winged": lambda d: winged_helmet(d, False), "crest": lambda d: crested_helmet(d, False)}
def back_headwear(d, kind, hair, quiff=0):
    if kind in _H:
        if kind in ("cookcap", "crown"): W.back_hair(d, hair, 0, low=80)
        _H[kind](d)
    else: _b(d, kind, hair, quiff)
W.back_headwear = back_headwear
BACKS = {"cook": ("#C4622A", "cookcap", None, 0), "grandpa": ("#F1EFEA", "hair", None, 0), "king": ("#B5B1B9", "crown", None, 0),
         "champion": ("#B9852E", "winged", None, 0), "knight": ("#4A2E1A", "kettle", None, 0), "general": ("#1E1A1E", "crest", None, 0)}
W.BACKS.update(BACKS)
for _n in BACKS: W.CHARS[_n + "_back"] = W._back(_n)

if __name__ == "__main__":
    actor = "--actor" in sys.argv
    if actor: sys.argv.remove("--actor")
    out = sys.argv[1]; names = sys.argv[2:] or list(CAST); os.makedirs(out, exist_ok=True)
    if actor: W.render_actor(names, out); print("done", len(names)); sys.exit(0)
    W.NJ.CHARS.update(W.CHARS); W.NJ.render(names, out); W.NJ.lineup(names, out); print("done")
