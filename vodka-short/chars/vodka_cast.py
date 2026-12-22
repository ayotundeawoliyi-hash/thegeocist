"""Cast of the vodka-pipeline short, on the winter kit (winter-short/chars/cast.py). Men only, moustaches only.
  planner   the brains: yellow swim cap, goggles pushed up, burgundy leather jacket over a striped shirt
  partner   the muscle: round, orange knit beanie, cream fisherman's sweater, green rubber waders
  guard     border guard: grey fur hat with a badge, long steel-blue coat, brass buttons, belt
  brother   unimpressed: bald, glasses, vest and braces
  customer  dandy: purple waistcoat, bow tie, slick hair
Run: python3 vodka_cast.py OUTDIR [names]  |  --actor OUTDIR [names]
"""
import os, sys, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("wcast", os.path.join(HERE, "../../winter-short/chars/cast.py"))
W = importlib.util.module_from_spec(_s); sys.modules["wcast"] = W; _s.loader.exec_module(W)
from mstyle import INK, mix, ink, clean_shape
GOLD = "#E2B23A"


def gloss(d, p, w=8, op=0.9): d.add(f'<path d="{p}" fill="none" stroke="#ffffff" stroke-width="{w}" stroke-linecap="round" opacity="{op}"/>')
def st(d, p, c, w=3): d.add(f'<path d="{p}" fill="none" stroke="{c}" stroke-width="{w}" stroke-dasharray="8 6"/>')
def line(d, p, c, w, o=8): d.add(f'<path d="{p}" fill="none" stroke="{INK}" stroke-width="{w+o}" stroke-linecap="round"/><path d="{p}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>')


# ---------------------------------------------------------------- headwear
GOGGLES = True
def swim_cap(d, back=False):
    """a round glossy yellow motor cap with a trimmed wide face opening, a leather chin strap and brass goggles pushed up"""
    c, tan = "#F2B01C", "#8A5A2A"
    op = "M -74,56 C -104,14 -98,-34 -58,-46 C -20,-55 20,-55 58,-46 C 98,-34 104,14 74,56"
    if not back: line(d, "M -71,50 A 87 87 0 0 0 71,50", tan, 5, 7)
    clean_shape(d, "M -74,58 C -100,54 -121,18 -119,-28 C -116,-102 -64,-146 0,-146 C 64,-146 116,-102 119,-28 C 121,18 100,54 74,58 C 104,14 98,-34 58,-46 C 20,-55 -20,-55 -58,-46 C -98,-34 -104,14 -74,58 Z", c, light=0.35, dark=0.42,
                inner=lambda d: (d.add(f'<path d="M -34,-150 Q -46,-100 -44,-44 M 34,-150 Q 46,-100 44,-44" fill="none" stroke="{mix(c, INK, 0.5)}" stroke-width="4"/>'),
                                 gloss(d, "M -101,-52 Q -92,-92 -66,-114", 12, 0.95), gloss(d, "M -105,-32 L -105,-29", 11, 0.95)))
    d.add(f'<path d="{op}" fill="none" {ink(14)}/><path d="{op}" fill="none" stroke="#6E5A48" stroke-width="5" stroke-linecap="round"/>')
    if back: return
    for sx in (-1, 1): d.add(f'<circle cx="{sx*107}" cy="4" r="13" fill="#2A2630" {ink(4)}/><circle cx="{sx*107}" cy="4" r="4" fill="#C9CED6"/>')
    if not GOGGLES:   # the plain cap
        return
    line(d, "M -114,-64 C -60,-104 60,-104 114,-64", tan, 11, 6)
    for sx in (-1, 1):
        x = sx * 36; g = d.lin([(0, "#D4F4F6"), (.5, "#4FB4CC"), (1, "#2A6E8C")], 0, 0, 0, 1)
        d.add(f'<ellipse cx="{x}" cy="-93" rx="33" ry="27" fill="#B98440" {ink(6)}/><ellipse cx="{x}" cy="-93" rx="23" ry="18" fill="{g}" {ink(4)}/><path d="M {x-12},-91 L {x-3},-103 M {x-4},-85 L {x+9},-103" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>')
    d.add(f'<path d="M -5,-95 L 5,-95" {ink(9)}/>')


def guard_hat(d, back=False):
    f, c = "#8D95A3", "#4E617E"
    def tuft(d):
        for x in range(-100, 104, 14): d.add(f'<path d="M {x},-92 q 6,14 -2,26 M {x+6},-70 q 4,8 0,16" fill="none" stroke="{mix(f, INK, 0.4)}" stroke-width="3.5" opacity="0.6"/>')
    clean_shape(d, "M -92,-70 C -98,-148 -56,-168 0,-168 C 56,-168 98,-148 92,-70 Z", c, light=0.3, dark=0.35, inner=lambda d: gloss(d, "M -66,-108 C -62,-130 -48,-144 -34,-150", 7, 0.4))
    clean_shape(d, "M -118,-34 C -128,-92 -84,-104 0,-106 C 84,-104 128,-92 118,-34 C 80,-54 -80,-54 -118,-34 Z", f, light=0.25, dark=0.3, inner=tuft)
    if not back: d.add(f'<path d="M 0,-104 L 20,-94 L 15,-70 L 0,-58 L -15,-70 L -20,-94 Z" fill="{GOLD}" {ink(5)}/><circle cx="0" cy="-82" r="7" fill="#2F6FB0" {ink(3)}/>')
    for sx in (-1, 1): clean_shape(d, f"M {sx*104},-52 C {sx*132},-44 {sx*130},6 {sx*116},34 C {sx*104},38 {sx*98},20 {sx*100},-10 Z", f, light=0.2, dark=0.3)


def slick(d):
    clean_shape(d, "M -106,-6 C -118,-96 -66,-134 4,-132 C 74,-134 116,-92 106,-4 C 98,-30 92,-54 76,-66 C 20,-54 -30,-70 -48,-88 C -66,-72 -94,-46 -106,-6 Z", "#2A2028", light=0.3, dark=0.3,
                inner=lambda d: (gloss(d, "M -30,-112 C 10,-104 50,-104 76,-94", 6, 0.45), gloss(d, "M -14,-98 C 16,-90 40,-90 62,-84", 4, 0.35)))


# ---------------------------------------------------------------- outfits
def leather(d, top, bot):
    j = "#7E2430"
    d.add(f'<path d="M -34,{top} L 34,{top} L 26,{bot+20} L -26,{bot+20} Z" fill="#F4EFE2" {ink(5)}/>')
    for y in range(top + 40, bot + 10, 26): d.add(f'<path d="M -31,{y} Q 0,{y+7} 31,{y}" fill="none" stroke="#2F6FB0" stroke-width="9"/>')
    for sx in (-1, 1):
        clean_shape(d, f"M {sx*20},{top-6} L {sx*64},{top+2} L {sx*70},{top+56} L {sx*52},{top+58} L {sx*34},{top+104} Z", mix(j, "#ffffff", 0.1), light=0.3, dark=0.3)
        line(d, f"M {sx*33},{top+104} L {sx*28},{bot-6}", "#C9CED6", 4, 6)
        d.add(f'<path d="M {sx*50},{top+182} L {sx*86},{top+168}" {ink(6)}/><circle cx="{sx*52}" cy="{top+182}" r="5" fill="#C9CED6" {ink(2.5)}/>')
        st(d, f"M {sx*44},{top+112} L {sx*40},{bot-22}", mix(j, "#ffffff", 0.35))
    line(d, f"M -150,{bot-20} Q 0,{bot-8} 150,{bot-20}", mix(j, INK, 0.25), 15, 6)
    d.add(f'<path d="M -78,{top+100} L -50,{top+96}" stroke="#C9CED6" stroke-width="5"/>')


def waders(d, top, bot):
    g, s = "#3F7A4E", "#EFE3C6"
    for x in range(-110, 120, 22):   # cable knit
        d.add(f'<path d="M {x},{top+20} ' + " ".join(f"q {8 if k%2 else -8},8 0,16" for k in range(8)) + f'" fill="none" stroke="{mix(s, INK, 0.3)}" stroke-width="3.5" opacity="0.7"/>')
    clean_shape(d, f"M -64,{top+92} C -20,{top+100} 20,{top+100} 64,{top+92} L 78,{top+140} C 110,{top+148} 150,{top+146} 170,{top+140} L 170,{bot+30} L -170,{bot+30} L -170,{top+140} C -150,{top+146} -110,{top+148} -78,{top+140} Z", g, light=0.25, dark=0.35,
                inner=lambda d: gloss(d, f"M 104,{top+168} C 112,{top+190} 114,{bot-60} 108,{bot-36}", 8, 0.35))
    for sx in (-1, 1):
        line(d, f"M {sx*46},{top-4} L {sx*52},{top+104}", "#C8432F", 13)
        d.add(f'<rect x="{sx*52-13}" y="{top+98}" width="26" height="20" rx="4" fill="{GOLD}" {ink(4.5)}/>')
    d.add(f'<path d="M -38,{top+128} L 38,{top+128} L 34,{top+170} Q 0,{top+180} -34,{top+170} Z" fill="{mix(g, INK, 0.12)}" {ink(4.5)}/>'); st(d, f"M -32,{top+138} L 32,{top+138}", mix(g, "#ffffff", 0.45))
    d.add(f'<path d="M 72,{top+176} l 30,-6 l 6,28 l -30,6 Z" fill="#6FA97C" {ink(4)}/>')
    d.add(f'<path d="M 4,{top+128} q -4,-30 16,-32 q 16,2 10,18" fill="none" {ink(9)}/><path d="M 4,{top+128} q -4,-30 16,-32 q 16,2 10,18" fill="none" stroke="#C9CED6" stroke-width="4"/>')   # a fish hook on the bib


def greatcoat(d, top, bot):
    c = "#4E617E"
    d.add(f'<path d="M 18,{top+20} L 24,{bot+10}" {ink(5)}/>'); st(d, f"M 30,{top+30} L 36,{bot-10}", mix(c, "#ffffff", 0.35))
    for y in range(top + 66, bot - 20, 42):
        for x in (-26, 4): d.add(f'<circle cx="{x}" cy="{y}" r="8" fill="{GOLD}" {ink(4)}/><circle cx="{x-2}" cy="{y-2}" r="2.5" fill="#FFF0B8"/>')
    line(d, f"M -140,{top+158} Q 0,{top+168} 140,{top+158}", "#6A3F22", 17)
    d.add(f'<rect x="-32" y="{top+150}" width="42" height="28" rx="4" fill="{GOLD}" {ink(5)}/><rect x="-20" y="{top+158}" width="18" height="12" fill="#6A3F22" {ink(3)}/>')
    line(d, f"M -66,{top+16} L 62,{top+158}", "#6A3F22", 9, 7)
    for sx in (-1, 1):
        clean_shape(d, f"M {sx*40},{top+4} L {sx*84},{top-2} L {sx*92},{top+18} L {sx*44},{top+22} Z", "#3E8A5A", light=0.2, dark=0.3); d.add(f'<circle cx="{sx*66}" cy="{top+10}" r="5" fill="{GOLD}" {ink(2.5)}/>')
        clean_shape(d, f"M 0,{top+4} L {sx*40},{top-4} L {sx*50},{top+34} L {sx*14},{top+48} Z", mix(c, INK, 0.2), light=0.2, dark=0.3)
        d.add(f'<path d="M {sx*60},{top+196} l {sx*34},-6 l {sx*4},16 l {sx*-34},8 Z" fill="{mix(c, INK, 0.15)}" {ink(4)}/>')


def braces(d, top, bot):
    for x in range(-100, 110, 20): d.add(f'<path d="M {x},{top+6} L {x*1.1:.0f},{top+178}" stroke="#D5CCB8" stroke-width="3.5"/>')
    d.add(f'<rect x="-170" y="{top+176}" width="340" height="{bot-top}" fill="#6B5644"/>'); line(d, f"M -150,{top+176} Q 0,{top+186} 150,{top+176}", "#3A2A20", 12, 7)
    for sx in (-1, 1): line(d, f"M {sx*44},{top} L {sx*52},{top+172}", "#C8432F", 11); d.add(f'<rect x="{sx*52-10}" y="{top+150}" width="20" height="16" fill="{GOLD}" {ink(4)}/>')
    d.add(f'<path d="M -26,{top} Q 0,{top+34} 26,{top}" fill="#F0C9A8" {ink(5)}/><path d="M 0,{top+30} L 0,{top+170}" {ink(3.5)}/>')
    for y in (top + 58, top + 94, top + 130): d.add(f'<circle cx="7" cy="{y}" r="4.5" fill="#ffffff" {ink(2.5)}/>')
    d.add(f'<ellipse cx="26" cy="{top+120}" rx="13" ry="8" fill="#D98A34" opacity="0.75"/>')


def waistcoat(d, top, bot):
    p = "#6E3A92"
    d.add(f'<path d="M -46,{top-4} L 46,{top-4} L 0,{top+92} Z" fill="#FBF7EC" {ink(5)}/>')
    for sx in (-1, 1): clean_shape(d, f"M {sx*28},{top-6} L {sx*60},{top-2} L {sx*52},{top+50} L 0,{top+96} Z", mix(p, INK, 0.25), light=0.2, dark=0.3); clean_shape(d, f"M 0,{top+20} C {sx*14},{top+2} {sx*34},{top} {sx*38},{top+8} L {sx*38},{top+36} C {sx*30},{top+42} {sx*14},{top+36} 0,{top+22} Z", "#C8352B", light=0.3, dark=0.3)
    d.add(f'<circle cx="0" cy="{top+21}" r="8" fill="#A8262C" {ink(4)}/><path d="M 0,{top+96} L 0,{bot}" {ink(5)}/>')
    for y in range(top + 114, bot - 20, 32): d.add(f'<circle cx="12" cy="{y}" r="6.5" fill="{GOLD}" {ink(3)}/>')
    for y in range(top + 70, bot, 34):
        for x in (-92, -60, 58, 90): d.add(f'<path d="M {x},{y-7} l 6,7 l -6,7 l -6,-7 Z" fill="{mix(p, "#ffffff", 0.28)}"/>')
    d.add(f'<path d="M 12,{top+146} Q 44,{top+182} 78,{top+148}" fill="none" stroke="{INK}" stroke-width="9"/><path d="M 12,{top+146} Q 44,{top+182} 78,{top+148}" fill="none" stroke="{GOLD}" stroke-width="4.5" stroke-dasharray="6 3"/>')


def man(cid, seed, coat, hw, eyes, stache, brow, extra, **k): return W._townsman(cid, seed, coat, hw, eyes, brow=brow, stache=stache, extra=extra, puffer=False, zip_col=None, **k)
CAST = {
    "planner": lambda: man("planner", 401, "#7E2430", swim_cap, "eager", "#2A2028", "#2A2028", leather, boots="#3A2A20", wt=146, wb=196, bot=350),
    "partner": lambda: man("partner", 402, "#EFE3C6", lambda d: W.beanie(d, "#E8702A", band="#F2934E", pom=True), "calm", "#B5562A", "#B5562A", waders, boots="#3F7A4E", wt=196, wb=284, bot=338),
    "guard": lambda: man("guard", 403, "#4E617E", guard_hat, "grumpy", "#4A3A30", "#4A3A30", greatcoat, boots="#22212A", wt=166, wb=222, bot=368),
    "brother": lambda: man("brother", 404, "#F4EFE2", lambda d: W.bald(d, "#6A4A30"), "tired", "#6A4A30", "#6A4A30", braces, boots="#6A3F22", wt=162, wb=236, bot=340, glasses=True),
    "customer": lambda: man("customer", 405, "#6E3A92", slick, "calm", "#2A2028", "#2A2028", waistcoat, boots="#2B2A30", wt=150, wb=200, bot=344),
}
W.CHARS.update(CAST)
_b = W.back_headwear
def back_headwear(d, kind, hair, quiff=0):
    if kind == "swim": swim_cap(d, True)
    elif kind == "ghat": W.back_hair(d, hair, 0, low=80); guard_hat(d, True)
    else: _b(d, kind, hair, quiff)
W.back_headwear = back_headwear
BACKS = {"planner": ("#2A2028", "swim", None, 0), "partner": ("#B5562A", "beanie:#E8702A:#F2934E", None, 0), "guard": ("#4A3A30", "ghat", None, 0),
         "brother": ("#6A4A30", "hair", None, 0), "customer": ("#2A2028", "hair", None, 0)}
W.BACKS.update(BACKS)
for _n in BACKS: W.CHARS[_n + "_back"] = W._back(_n)
if __name__ == "__main__":
    actor = "--actor" in sys.argv
    if actor: sys.argv.remove("--actor")
    out = sys.argv[1]; names = sys.argv[2:] or list(CAST); os.makedirs(out, exist_ok=True)
    if actor: W.render_actor(names, out); print("done", len(names)); sys.exit(0)
    W.NJ.CHARS.update(W.CHARS); W.NJ.render(names, out); W.NJ.lineup(names, out); print("done")
