"""Cast of the stolen-road short, on the approved vodka puppets (same body, head, eyes, ball hands, laced boots). Men only, moustaches only.
  mailman  the hero: blue peaked cap with an envelope badge, blue jacket, leather satchel full of letters
  boss     the thief: scratched yellow hard hat, orange safety vest over a shirt and tie, clipboard
  cop      navy cap with a checked band, uniform with a star, a doughnut
Run: python3 road_cast.py OUTDIR   -> <name>.png, dusk.png, faces_road.png"""
import os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../../vodka-short/chars"))
import vodka_poses as V
from vodka_cast import W, INK, mix, ink, clean_shape, GOLD, line, gloss, st
SILVER = "#D9DEE4"


# ---------------------------------------------------------------- hats
def side_hair(d, c):
    for s in (-1, 1): clean_shape(d, f"M {s*88},-52 C {s*112},-50 {s*112},-10 {s*101},12 C {s*92},8 {s*88},-14 {s*84},-34 Z", c, light=.25, dark=.3)
def peaked(d, c, band, hair, badge, visor="#23202C", check=False, back=False):
    side_hair(d, hair)
    clean_shape(d, "M -96,-72 C -140,-92 -134,-136 -84,-150 C -40,-164 44,-164 88,-150 C 136,-136 140,-92 96,-72 Z", c, light=.34, dark=.38,
                inner=lambda d: (gloss(d, "M -104,-108 C -98,-126 -78,-136 -56,-141", 8, .55), d.add(f'<path d="M -70,-78 Q -84,-104 -66,-122 M 74,-78 Q 92,-100 76,-124 M 24,-78 Q 34,-92 28,-104" fill="none" stroke="{mix(c, INK, .45)}" stroke-width="4" stroke-linecap="round"/>'),
                                 st(d, "M -110,-98 C -60,-116 60,-116 110,-98", mix(c, "#ffffff", .35))))
    clean_shape(d, "M -98,-84 C -40,-100 40,-100 98,-84 L 101,-50 C 40,-66 -40,-66 -101,-50 Z", band, light=.2, dark=.3)
    if check:
        for r in range(2):
            for k in range(-6, 7):
                if (k + r) % 2 == 0: x = k * 15; y = -93 + r * 13 + (x / 98) ** 2 * 14; d.add(f'<rect x="{x-7.5}" y="{y}" width="15" height="12.5" fill="#F4F1EA"/>')
    if back: return
    clean_shape(d, "M -92,-60 C -40,-76 40,-76 92,-60 C 90,-44 70,-34 44,-36 C 16,-40 -16,-40 -44,-36 C -70,-34 -90,-44 -92,-60 Z", visor, light=.3, dark=.25, inner=lambda d: gloss(d, "M -66,-54 C -44,-60 -18,-63 4,-63", 6, .7))
    d.add(f'<circle cx="-88" cy="-62" r="6" fill="{GOLD}" {ink(3)}/><circle cx="88" cy="-62" r="6" fill="{GOLD}" {ink(3)}/>'); badge(d)
def envelope(d):
    d.add(f'<rect x="-27" y="-129" width="54" height="37" rx="5" fill="{GOLD}" {ink(6)}/><rect x="-20" y="-123" width="40" height="25" rx="2" fill="#FFF9EC" {ink(3)}/><path d="M -20,-122 L 0,-107 L 20,-122" fill="none" {ink(3.4)}/>')
def star(d, x=0, y=-110, r=25, w=6):
    import math
    p = " ".join(f"{'M' if k == 0 else 'L'} {x+(r if k%2==0 else r*.5)*math.sin(k*math.pi/5):.1f},{y-(r if k%2==0 else r*.5)*math.cos(k*math.pi/5):.1f}" for k in range(10)) + " Z"
    d.add(f'<path d="{p}" fill="{GOLD}" {ink(w)}/><path d="{p}" fill="none" stroke="#FFF0B8" stroke-width="2" transform="translate({x*.2:.1f},{y*.2:.1f}) scale(.8)"/><circle cx="{x}" cy="{y}" r="{r*.25:.1f}" fill="#2F6FB0" {ink(2.5)}/>')
def mail_cap(d): peaked(d, "#3576CC", "#214A8C", "#B9622C", envelope)
def cop_cap(d): peaked(d, "#35437A", "#232B4C", "#3A2C26", star, check=True)
def hard_hat(d):
    c = "#F5B81E"; side_hair(d, "#2A2028")
    clean_shape(d, "M -106,-58 C -112,-126 -62,-164 0,-164 C 62,-164 112,-126 106,-58 Z", c, light=.38, dark=.42, inner=lambda d: (
        gloss(d, "M -86,-88 C -82,-118 -62,-136 -44,-143", 11, .9), gloss(d, "M -88,-72 L -88,-70", 10, .9),
        d.add(f'<path d="M 58,-120 l 16,9 M 62,-108 l 9,5 M 78,-84 l 10,-7 M -62,-74 l 13,6" stroke="{mix(c, INK, .45)}" stroke-width="3.4" stroke-linecap="round"/><path d="M 84,-64 q 6,-14 -4,-22" fill="none" stroke="#8A6A48" stroke-width="7" opacity=".5"/>')))
    for x in (-52, 52): line(d, f"M {x},-64 Q {x*1.02:.0f},-128 {x*.55:.0f},-150", mix(c, INK, .1), 6, 5)
    clean_shape(d, "M -20,-62 L -17,-160 Q 0,-172 17,-160 L 20,-62 Z", mix(c, "#ffffff", .12), light=.35, dark=.3)
    clean_shape(d, "M -124,-50 C -120,-74 -60,-80 0,-80 C 60,-80 120,-74 124,-50 C 118,-38 100,-40 84,-44 C 40,-54 -40,-54 -84,-44 C -100,-40 -118,-38 -124,-50 Z", c, light=.35, dark=.4, inner=lambda d: gloss(d, "M -92,-60 C -60,-67 -30,-69 -8,-69", 5, .7))
    d.add(f'<path d="M -21,-132 L 21,-132 L 19,-98 L -19,-98 Z" fill="#FFF9EC" {ink(5)}/><path d="M -11,-104 L -5,-126 M 11,-104 L 5,-126 M 0,-125 l 0,5 M 0,-115 l 0,8" stroke="#33242C" stroke-width="3.4" stroke-linecap="round"/>')   # a road badge


# ---------------------------------------------------------------- outfits
def postal(d, top, bot):
    c = "#3F82D6"; dk = mix(c, INK, .3)
    d.add(f'<path d="M -26,{top-4} L 26,{top-4} L 0,{top+58} Z" fill="#F7F3E8" {ink(5)}/><path d="M -8,{top+18} L 8,{top+18} L 11,{top+62} L 0,{top+76} L -11,{top+62} Z" fill="#B8332C" {ink(4)}/>')
    d.add(f'<path d="M 0,{top+66} L 2,{bot+10}" {ink(5)}/>')
    for s in (-1, 1): clean_shape(d, f"M {s*20},{top-6} L {s*62},{top} L {s*54},{top+44} L 0,{top+70} Z", dk, light=.25, dark=.3)
    for y in (top + 98, top + 140, top + 182): d.add(f'<circle cx="14" cy="{y}" r="7.5" fill="{GOLD}" {ink(4)}/><circle cx="12" cy="{y-2}" r="2.4" fill="#FFF0B8"/>')
    for s in (-1, 1): d.add(f'<path d="M {s*36},{top+178} l {s*46},-4 l 0,44 l {s*-44},4 Z" fill="{mix(c, INK, .1)}" {ink(4)}/><path d="M {s*34},{top+176} l {s*50},-5 l 0,15 l {s*-50},6 Z" fill="{dk}" {ink(4)}/>')
    d.add(f'<rect x="38" y="{top+86}" width="46" height="28" rx="3" fill="#FFF9EC" {ink(4)}/><path d="M 39,{top+88} L 61,{top+103} L 83,{top+88}" fill="none" {ink(3)}/>')
    line(d, f"M -170,{bot-28} Q 0,{bot-16} 170,{bot-28}", "#E8C24A", 7, 5)
    line(d, f"M 82,{top-2} L -98,{top+176}", "#7A4A28", 15, 7); st(d, f"M 82,{top-2} L -98,{top+176}", "#C08A56", 2.6)
def hivis(d, top, bot):
    o = "#FF7422"
    d.add(f'<rect x="-190" y="{top-10}" width="380" height="{bot-top+40}" fill="#EFEAF2"/>')
    d.add(f'<path d="M -34,{top-6} L 0,{top+24} L 34,{top-6} L 26,{top+38} L 0,{top+22} L -26,{top+38} Z" fill="#fff" {ink(5)}/><path d="M -10,{top+26} L 10,{top+26} L 15,{top+128} L 0,{top+146} L -15,{top+128} Z" fill="#6E3A92" {ink(5)}/>')
    for y in (52, 78, 104): d.add(f'<path d="M -12,{top+y+8} L 12,{top+y-6}" stroke="#E2B23A" stroke-width="6"/>')
    d.add(f'<rect x="-190" y="{bot-46}" width="380" height="80" fill="#3B3F56"/>'); line(d, f"M -190,{bot-46} Q 0,{bot-36} 190,{bot-46}", "#3A2A20", 13, 7); d.add(f'<rect x="-17" y="{bot-55}" width="34" height="24" rx="4" fill="{GOLD}" {ink(5)}/>')
    for s in (-1, 1):
        clean_shape(d, f"M {s*40},{top-10} L {s*200},{top-10} L {s*200},{bot-30} L {s*34},{bot-26} C {s*30},{top+150} {s*24},{top+80} {s*40},{top-10} Z", o, light=.3, dark=.32)
        for y in (top + 92, top + 150): d.add(f'<path d="M {s*31},{y} Q {s*110},{y-4} {s*200},{y-14} L {s*200},{y+12} Q {s*110},{y+22} {s*32},{y+26} Z" fill="#F3E04A" {ink(4)}/><path d="M {s*32},{y+7} Q {s*110},{y+3} {s*200},{y-7} L {s*200},{y+4} Q {s*110},{y+14} {s*32},{y+18} Z" fill="{SILVER}"/>')
        line(d, f"M {s*72},{top-8} L {s*66},{top+92}", "#F3E04A", 15, 6); d.add(f'<path d="M {s*72},{top-6} L {s*66},{top+88}" stroke="{SILVER}" stroke-width="7"/>')
        st(d, f"M {s*48},{top+16} L {s*42},{top+84}", mix(o, "#ffffff", .5))
    d.add(f'<rect x="-104" y="{top+34}" width="8" height="34" rx="3" fill="#2F6FB0" {ink(3.5)}/><rect x="-92" y="{top+38}" width="8" height="30" rx="3" fill="#C8352B" {ink(3.5)}/>')
    d.add(f'<path d="M 96,{top+192} q 18,-9 28,6 q -6,16 -24,9 Z M -84,{top+196} q 12,-8 20,4 q -8,10 -18,5 Z" fill="#6A4A34" opacity=".55"/>')
def uniform(d, top, bot):
    c = "#46558A"; dk = mix(c, INK, .3)
    d.add(f'<path d="M 0,{top+20} L 0,{bot}" {ink(5)}/><path d="M -9,{top+10} L 9,{top+10} L 13,{top+112} L 0,{top+126} L -13,{top+112} Z" fill="#1E2236" {ink(5)}/><rect x="-17" y="{top+70}" width="34" height="8" rx="3" fill="{GOLD}" {ink(3)}/>')
    for s in (-1, 1):
        clean_shape(d, f"M 0,{top+16} L {s*30},{top-8} L {s*46},{top+22} L {s*18},{top+46} Z", mix(c, "#ffffff", .1), light=.25, dark=.3)
        d.add(f'<path d="M {s*32},{top+80} l {s*46},-4 l 0,38 l {s*-23},9 l {s*-23},-7 Z" fill="{mix(c, INK, .12)}" {ink(4.5)}/><path d="M {s*31},{top+78} l {s*48},-5 l 0,15 l {s*-48},5 Z" fill="{dk}" {ink(4)}/>')
    star(d, 54, top + 52, 22, 5)
    line(d, f"M -170,{top+172} Q 0,{top+184} 170,{top+172}", "#23202C", 20, 7); d.add(f'<rect x="-23" y="{top+166}" width="46" height="28" rx="4" fill="{GOLD}" {ink(5)}/><rect x="-11" y="{top+174}" width="22" height="12" fill="#23202C"/>')
    for x in (-74, 58): d.add(f'<rect x="{x}" y="{top+166}" width="32" height="40" rx="6" fill="#35303E" {ink(5)}/><circle cx="{x+16}" cy="{top+178}" r="4" fill="{SILVER}"/>')
    d.add(f'<path d="M -58,{top+34} l 0,20 l 20,0 l 0,-20 Z" fill="#23202C" {ink(4)}/><path d="M -54,{top+34} l -4,-22" {ink(6)}/><path d="M -38,{top+48} q 26,26 -6,60 q -28,28 -24,62" fill="none" {ink(4.5)}/>')


# ---------------------------------------------------------------- props
def letter(d, x, y, r, w=58, h=38, stamp="#C8352B"):
    d.add(f'<g transform="translate({x},{y}) rotate({r})"><rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="2" fill="#FFF9EC" {ink(6)}/><rect x="{w/2-17}" y="{-h/2+6}" width="11" height="13" fill="{stamp}"/><path d="M {-w/2+9},{-2} h {w*.42} M {-w/2+9},{7} h {w*.3}" stroke="#8A8298" stroke-width="3"/></g>')
def grip(d, q, p0, elbow, x, y, r, item, flip=1):
    """really holding it: palm and fingers behind the item, the thumb pressed over its front; (x, y) = the item's lower edge, r = the hand's tilt"""
    import math
    c, cf = q["glove"]; a = math.radians(r); w = (x - 40 * math.sin(a), y + 40 * math.cos(a)); e = elbow
    def tow(k, n=26): L = math.hypot(k[0] - e[0], k[1] - e[1]) or 1; n = min(n, L * .6); return f"{e[0]+(k[0]-e[0])*n/L:.1f},{e[1]+(k[1]-e[1])*n/L:.1f}"
    d.add(f'<path d="M {p0[0]},{p0[1]} L {tow(p0)} Q {e[0]},{e[1]} {tow(w)} L {w[0]:.1f},{w[1]:.1f}" fill="none" {ink(13)}/>')
    g = d.lin([(0, mix(c, "#ffffff", .22)), (.5, c), (1, mix(c, INK, .32))], 0, 0, 1, 1); T = f'<g transform="translate({x},{y}) rotate({r}) scale({flip*1.08},1.08)">'
    d.add(T + f'<path d="M -21,26 C -27,8 -27,-22 -19,-33 C -14,-42 -5,-40 -3,-34 C 0,-43 11,-42 13,-33 C 18,-39 27,-32 26,-20 C 27,-4 26,12 21,26 Z" fill="{g}" {ink(7.5)}/></g>')
    item(d)
    d.add(T + f'<path d="M -21,20 C -28,4 -24,-12 -13,-21 C -4,-28 7,-22 5,-12 C 3,-3 -1,4 2,14" fill="{g}" {ink(7)}/><path d="M -20,14 C -25,4 -22,-8 -13,-15 L 1,-12 C -2,-3 -4,4 -1,14 L 0,22 L -18,22 Z" fill="{g}"/><path d="M -9,-17 Q -4,-20 0,-16" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".5"/>'
          f'<path d="M -25,22 Q 0,28 25,22 L 23,40 Q 0,46 -23,40 Z" fill="{cf}" {ink(7)}/><path d="M -14,33 Q 0,36 14,33" fill="none" stroke="{mix(cf, INK, .4)}" stroke-width="2.6" stroke-linecap="round"/></g>')
def clipboard(d):
    d.add(f'<g transform="translate(-138,128) rotate(-8)"><rect x="-50" y="-66" width="100" height="130" rx="7" fill="#9A6A3C" {ink(8)}/><rect x="-41" y="-52" width="82" height="108" fill="#FFF9EC" {ink(4)}/><rect x="-20" y="-75" width="40" height="19" rx="5" fill="{SILVER}" {ink(5)}/><rect x="-33" y="-44" width="66" height="13" fill="#F26A21"/>'
          + "".join(f'<rect x="-33" y="{y}" width="13" height="13" fill="none" {ink(3)}/><path d="M -31,{y+6} l 5,6 l 9,-14" fill="none" stroke="#3E8A5A" stroke-width="4.6"/><path d="M -12,{y+7} h {44 if y % 2 else 34}" stroke="#8A8298" stroke-width="4"/>' for y in (-24, -3, 18)) + '</g>')
def doughnut(d):
    d.add(f'<g transform="translate(140,122) rotate(14) scale(1.12)"><circle r="37" fill="#D99A52" {ink(7.5)}/><path d="M 0,-33 C 22,-34 34,-18 32,0 C 36,12 24,20 22,28 C 12,26 6,34 -4,30 C -14,34 -20,24 -28,20 C -36,8 -34,-6 -28,-16 C -22,-28 -12,-33 0,-33 Z" fill="#F08AB0" {ink(3.5)}/><circle r="11" fill="#5A3A48" {ink(5)}/>'
          + "".join(f'<path d="M {x},{y} l {a},{b}" stroke="{c}" stroke-width="5" stroke-linecap="round"/>' for x, y, a, b, c in ((-20, -12, 5, 5, "#fff"), (-6, -24, 7, 1, "#4FB4CC"), (14, -20, 5, 5, "#F3E04A"), (22, 0, 1, 7, "#fff"), (10, 20, 6, -3, "#4FB4CC"), (-14, 17, -5, -5, "#F3E04A"))) + '</g>')
def p_mail(d, q):
    letter(d, -128, 196, -16); letter(d, -100, 192, 9, stamp="#2F6FB0"); letter(d, -114, 188, -3, stamp="#3E8A5A")   # the bag on his hip
    clean_shape(d, "M -164,214 C -164,204 -72,200 -70,210 L -62,286 C -64,300 -164,304 -168,292 Z", "#8A5630", light=.28, dark=.38)
    clean_shape(d, "M -166,212 C -164,202 -72,198 -68,208 L -66,244 C -90,264 -140,266 -166,248 Z", "#A0683C", light=.3, dark=.32, inner=lambda d: st(d, "M -158,242 C -138,256 -94,254 -74,238", "#E0B07A", 2.8))
    d.add(f'<rect x="-128" y="246" width="22" height="24" rx="4" fill="{GOLD}" {ink(5)}/>')
    V.arm(d, (-48, 146), (-108, 160), (-92, 204), "fist", q["cuff"], -1)
    grip(d, q, (52, 148), (108, 220), 138, 134, 8, lambda d: letter(d, 144, 98, 12, 96, 64))
def p_boss(d, q):
    grip(d, q, (-64, 150), (-96, 262), -128, 194, -8, clipboard, -1); V.arm(d, (68, 146), (134, 196), (84, 240), "fist", q["cuff"], -1)
def p_cop(d, q):
    grip(d, q, (58, 148), (112, 236), 138, 162, 6, doughnut); V.arm(d, (-58, 146), (-128, 186), (-74, 238), "fist", q["cuff"], -1)


# ---------------------------------------------------------------- boots: one side view with the toe out, one square front view
def boot(d, x, y, c, dirn=1, rot=0, shadow=True, view=None):
    """flat leather, dark collar, cream crossed laces, a flat dark sole; (x, y) = the ankle; view: side | front (default: the left foot is side-on)"""
    side = (view or ("side" if dirn < 0 else "front")) == "side"; lace = "#F3E2B4"; col = mix(c, INK, .88); sh = mix(c, INK, .3)
    if side:
        out = "M -20,-20 C -20,-32 25,-32 25,-20 L 26,40 Q 27,62 29,80 L -52,80 C -57,66 -50,55 -37,48 C -26,42 -21,34 -21,20 Z"; collar = "M -20,-20 C -20,-32 25,-32 25,-20 L 25,-3 Q 2,2 -20,-3 Z"
        shade = "M 12,-4 L 40,-4 L 40,90 L 14,90 C 20,60 16,30 12,-4 Z"; sole = "M -56,74 L 30,74 L 31,87 Q 31,91 27,91 L -51,91 Q -57,91 -57,84 Z"
        pts = [(-11, 7, 0), (-12, 19, 4), (-15, 31, 14), (-22, 42, 32)]; seam = "M -30,52 L -38,60"
    else:
        out = "M -22,-20 C -22,-32 22,-32 22,-20 L 24,40 Q 26,64 26,80 L -26,80 Q -26,64 -24,40 Z"; collar = "M -22,-20 C -22,-32 22,-32 22,-20 L 22,-3 Q 0,2 -22,-3 Z"
        shade = "M 13,-4 L 40,-4 L 40,90 L 17,90 Z"; sole = "M -29,74 L 29,74 L 30,87 Q 30,91 26,91 L -26,91 Q -30,91 -30,87 Z"
        pts = [(0, 8, 0), (0, 20, 0), (0, 32, 0), (0, 44, 0), (0, 56, 0)]; seam = "M 0,64 L 0,72"
    if shadow: d.add(f'<ellipse cx="{x+(6*dirn if side else 0)}" cy="{y+77}" rx="{46 if side else 34}" ry="9" fill="#120C20" opacity=".7" {d.blur(6)}/>')
    cid = d.clip(f'<path d="{out}"/>'); X = "".join(f'<g transform="translate({a},{b}) rotate({r})"><path d="M -8,-6 L 8,6 M 8,-6 L -8,6" stroke="{lace}" stroke-width="3.6" stroke-linecap="round"/></g>' for a, b, r in pts)
    d.add(f'<g transform="translate({x},{y}) scale({(-dirn if side else 1)*.86},.86)"><path d="{sole}" fill="{INK}" {ink(5)}/><path d="{out}" fill="{c}" {ink(10)}/><g clip-path="url(#{cid})"><path d="{shade}" fill="{sh}" opacity=".6"/><path d="{collar}" fill="{col}"/></g>'
          f'<path d="{seam}" stroke="{mix(c, lace, .5)}" stroke-width="3" stroke-linecap="round"/><path d="{"M -46,83 L 4,83" if side else "M -20,83 L 12,83"}" stroke="{mix(c, "#F6DFC0", .4)}" stroke-width="2.8" stroke-linecap="round" opacity=".8"/><path d="{out}" fill="none" {ink(8)}/>{X}</g>')
V.boot = boot


CAST = {
    "mailman": dict(coat="#3F82D6", fit=postal, w=(130, 190), rb=46, bot=374, bend=0, sq=.86, turn=-8, hat=mail_cap, face="shock", brow="#B9622C", st=("walrus", "#B9622C"), marks=("F", "#D98A52"), head=(-4, 2, -5), lean=0, boots="#A85A2E", cuff="#F7F3E8", glove=("#A4683A", "#F2E4C8"), prop=p_mail, legs=[((-32, 0), (-46, 32), -1), ((32, 0), (48, 32), 1)]),
    "boss": dict(coat="#F26A21", fit=hivis, w=(166, 240), rb=50, bot=368, bend=0, sq=.86, turn=-6, hat=hard_hat, face="t_smug_0", brow="#2A2028", st=("curl", "#2A2028"), marks=("S", "#A9A0A8"), head=(4, 2, 6), lean=0, boots="#C98A3A", cuff="#EFEAF2", glove=("#F0C038", "#3E8A5A"), prop=p_boss, legs=[((-38, 0), (-56, 34), -1), ((40, 0), (60, 34), 1)]),
    "cop": dict(coat="#46558A", fit=uniform, w=(150, 216), rb=48, bot=372, bend=0, sq=.86, turn=-7, hat=cop_cap, face="deadpan", brow="#3A2C26", st=("brush", "#3A2C26"), marks=("S", "#A9A0A8"), head=(-3, 3, -4), lean=0, boots="#4C5578", cuff="#3A4466", glove=("#F4F1EA", "#C9CED6"), prop=p_cop, legs=[((-36, 0), (-50, 33), -1), ((36, 0), (54, 33), 1)]),
}
V.OPT["stache"] = True; V.OPT["hands"] = "glove"
if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); V.P.update(CAST); V.NAMES = list(CAST)
    src = open(V.__file__).read().split('if __name__ == "__main__":')[1].replace('draw("planner", f, True)', 'draw("mailman", f, True)').replace("for n in P]", "for n in NAMES]").replace("list(P)", "NAMES")
    exec("if True:" + src, V.__dict__)
