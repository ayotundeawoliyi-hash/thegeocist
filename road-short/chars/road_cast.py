"""Cast of the stolen-road short, on the approved vodka puppets (same body, head, eyes, ball hands, laced boots). Men only, moustaches only.
  mailman  the hero: blue peaked cap with an envelope badge, blue jacket, leather satchel full of letters
  boss     the thief: scratched yellow hard hat, orange safety vest over a shirt and tie, clipboard
  cop      navy cap with a checked band, uniform with a star, a doughnut
Run: python3 road_cast.py OUTDIR   -> <name>.png, dusk.png, faces_road.png"""
import os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../../vodka-short/chars"))
import math
import vodka_poses as V
import vodka_cast as C
from vodka_cast import W, INK, mix, ink, clean_shape, GOLD, line, gloss, st
_gl = gloss
def gloss(d, p, w=8, op=.9): _gl(d, p, w * 1.5, op * .2)   # matt: a faint wide sheen, no polished plastic
SILVER = "#D9DEE4"


# ---------------------------------------------------------------- hats
def side_hair(d, c):
    for s in (-1, 1): clean_shape(d, f"M {s*88},-52 C {s*112},-50 {s*112},-10 {s*101},12 C {s*92},8 {s*88},-14 {s*84},-34 Z", c, light=.25, dark=.3)
def peaked(d, c, band, hair, badge, visor="#2E2C3A", check=False, back=False):
    """a soft cloth cap pulled down on the head: the crown is only a little wider than the skull, the band wraps round it (lowest in the middle)"""
    side_hair(d, hair)
    clean_shape(d, "M -100,-74 C -124,-88 -122,-122 -88,-140 C -46,-160 46,-160 88,-140 C 122,-122 124,-88 100,-74 Z", c, light=.3, dark=.26,
                inner=lambda d: (d.add(f'<path d="M -84,-82 Q -96,-104 -78,-120 M 86,-82 Q 98,-102 80,-122 M 46,-78 Q 56,-92 48,-104" fill="none" stroke="{mix(c, INK, .38)}" stroke-width="4" stroke-linecap="round"/>'),
                                 st(d, "M -108,-104 C -60,-90 60,-90 108,-104", mix(c, "#ffffff", .3))))
    clean_shape(d, "M -104,-86 C -50,-70 50,-70 104,-86 L 105,-58 C 50,-40 -50,-40 -105,-58 Z", band, light=.2, dark=.24)
    if check:
        for r in range(2):
            for k in range(-6, 7):
                if (k + r) % 2 == 0: x = k * 15.5; y = -73 + r * 12 - (x / 104) ** 2 * 13; d.add(f'<rect x="{x-7.75:.1f}" y="{y:.1f}" width="15.5" height="12" fill="#F4F1EA"/>')
    if back: return
    clean_shape(d, "M -86,-56 C -44,-42 44,-42 86,-56 C 88,-44 66,-31 0,-30 C -66,-31 -88,-44 -86,-56 Z", visor, light=.26, dark=.2)
    d.add(f'<circle cx="-86" cy="-57" r="6" fill="{GOLD}" {ink(3)}/><circle cx="86" cy="-57" r="6" fill="{GOLD}" {ink(3)}/>'); badge(d)
def envelope(d):
    d.add(f'<rect x="-27" y="-129" width="54" height="37" rx="5" fill="{GOLD}" {ink(6)}/><rect x="-20" y="-123" width="40" height="25" rx="2" fill="#FFF9EC" {ink(3)}/><path d="M -20,-122 L 0,-107 L 20,-122" fill="none" {ink(3.4)}/>')
def star(d, x=0, y=-110, r=25, w=6):
    import math
    p = " ".join(f"{'M' if k == 0 else 'L'} {x+(r if k%2==0 else r*.5)*math.sin(k*math.pi/5):.1f},{y-(r if k%2==0 else r*.5)*math.cos(k*math.pi/5):.1f}" for k in range(10)) + " Z"
    d.add(f'<path d="{p}" fill="{GOLD}" {ink(w)}/><path d="{p}" fill="none" stroke="#FFF0B8" stroke-width="2" transform="translate({x*.2:.1f},{y*.2:.1f}) scale(.8)"/><circle cx="{x}" cy="{y}" r="{r*.25:.1f}" fill="#2F6FB0" {ink(2.5)}/>')
def mail_cap(d): peaked(d, "#3F86E0", "#214A8C", "#B9622C", envelope)
def cop_cap(d): peaked(d, "#3F66B8", "#2A4078", "#3A2C26", star, check=True)
def hard_hat(d, c="#FFC629", hair="#2A2028"):
    side_hair(d, hair)
    clean_shape(d, "M -101,-60 C -108,-124 -62,-160 0,-160 C 62,-160 108,-124 101,-60 Z", c, light=.34, dark=.26, inner=lambda d:
        d.add(f'<path d="M 62,-118 l 14,8 M 66,-106 l 9,5 M -72,-84 l 13,6" stroke="{mix(c, INK, .32)}" stroke-width="3.4" stroke-linecap="round"/>'))
    for x in (-50, 50): line(d, f"M {x},-62 Q {x*1.02:.0f},-124 {x*.55:.0f},-147", mix(c, INK, .08), 6, 5)
    clean_shape(d, "M -19,-58 L -16,-156 Q 0,-167 16,-156 L 19,-58 Z", mix(c, "#ffffff", .14), light=.3, dark=.2)
    clean_shape(d, "M -118,-66 C -84,-60 -50,-54 0,-54 C 50,-54 84,-60 118,-66 C 122,-52 100,-40 60,-34 C 20,-29 -20,-29 -60,-34 C -100,-40 -122,-52 -118,-66 Z", c, light=.32, dark=.24)
    d.add(f'<path d="M -21,-128 L 21,-128 L 19,-94 L -19,-94 Z" fill="#FFF9EC" {ink(5)}/><path d="M -11,-100 L -5,-122 M 11,-100 L 5,-122 M 0,-121 l 0,5 M 0,-111 l 0,8" stroke="#33242C" stroke-width="3.4" stroke-linecap="round"/>')   # a road badge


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
    c = "#4B70BC"; dk = mix(c, INK, .3)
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


def boot(d, x, y, c, dirn=1, rot=0, shadow=True):
    """a round leather boot standing flat: upright shaft, the foot turned outward, the whole sole on the ground; (x, y) = the ankle"""
    lace = "#F6DFC0"; dk, lt = mix(c, INK, .45), mix(c, "#ffffff", .22)
    out = "M -19,-20 C -19,-30 21,-30 21,-20 L 22,20 C 23,38 26,50 25,72 L -50,72 C -58,60 -54,44 -40,37 C -28,32 -21,26 -20,10 Z"
    sole = "M -50,66 L 25,66 C 31,68 31,82 24,82 L -48,82 C -58,82 -60,70 -50,66 Z"
    g = d.lin([(0, lt), (.45, c), (1, dk)], .1, 0, .95, .8); cid = d.clip(f'<path d="{out}"/>')
    if shadow and not os.environ.get("CARDS"):
        k = d.uid("shd"); d.defs.append(f'<radialGradient id="{k}"><stop offset="0" stop-color="#0E0918" stop-opacity=".9"/><stop offset=".6" stop-color="#0E0918" stop-opacity=".55"/><stop offset="1" stop-color="#0E0918" stop-opacity="0"/></radialGradient>')
        d.add(f'<ellipse cx="{x+dirn*13}" cy="{y+70}" rx="56" ry="11" fill="url(#{k})"/>')
    X = "".join(f'<g transform="translate({a},{b}) rotate({r})"><path d="M -7.5,-5.5 L 7.5,5.5 M 7.5,-5.5 L -7.5,5.5" stroke="{lace}" stroke-width="2.9" stroke-linecap="round"/></g>' for a, b, r in ((-7, 0, 0), (-7.5, 11, 4), (-10, 22, 16), (-17, 32, 34)))
    d.add(f'<g transform="translate({x},{y}) rotate({rot}) scale({-dirn*.86},.86)"><path d="{sole}" fill="{INK}" {ink(5)}/><path d="{out}" fill="{g}" {ink(10)}/><g clip-path="url(#{cid})">'
          f'<path d="M -64,62 C -40,70 0,70 40,60 L 40,90 L -64,90 Z" fill="{INK}" opacity=".3"/><path d="M 9,-24 C 14,10 10,40 14,80 L 40,80 L 40,-24 Z" fill="{INK}" opacity=".22"/><ellipse cx="-37" cy="48" rx="11" ry="5" transform="rotate(-24 -37 48)" fill="#fff" opacity=".28"/><path d="M -20,-2 Q 0,5 23,-2" fill="none" stroke="{dk}" stroke-width="3"/>'
          f'<path d="M -30,36 C -20,44 -18,56 -22,72" fill="none" stroke="{dk}" stroke-width="3" stroke-linecap="round" opacity=".8"/></g><path d="{out}" fill="none" {ink(9)}/><ellipse cx="1" cy="-19" rx="14" ry="5" fill="{mix(c, INK, .72)}"/>{X}<path d="M -46,76 L 18,76" stroke="{mix(c, lace, .4)}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/></g>')
V.boot = boot
def boot_back(d, x, y, c):
    """the same boot from behind: straight shaft, back seam, pull loop, stiff heel cup and heel block; no laces, the toe only peeps out on the outer side"""
    dk, lt = mix(c, INK, .45), mix(c, "#ffffff", .2); out = "M -20,-20 C -20,-30 21,-30 21,-20 L 22,20 C 24,40 27,54 26,72 L -28,72 C -28,54 -23,40 -21,20 Z"
    toe = "M -20,44 C -34,46 -41,58 -39,72 L -20,72 Z"; g = d.lin([(0, lt), (.45, c), (1, dk)], .1, 0, .95, .8); cid = d.clip(f'<path d="{out}"/>')
    d.add(f'<g transform="translate({x},{y}) scale(-.86,.86)"><path d="{toe}" fill="{mix(c, INK, .25)}" {ink(9)}/><path d="M -40,67 L -20,67 L -20,80 L -38,80 C -45,80 -45,70 -40,67 Z" fill="{INK}" {ink(4)}/><path d="M -30,66 L 28,66 L 29,83 L -31,83 Z" fill="{INK}" {ink(5)}/><path d="{out}" fill="{g}" {ink(10)}/><g clip-path="url(#{cid})">'
          f'<path d="M 10,-24 C 15,10 12,40 15,80 L 40,80 L 40,-24 Z" fill="{INK}" opacity=".2"/><path d="M -30,76 L -30,46 C -16,34 16,34 30,46 L 30,76 Z" fill="{dk}" opacity=".55"/><path d="M -29,46 C -16,34 16,34 29,46" fill="none" stroke="{mix(c, INK, .6)}" stroke-width="3"/><path d="M -21,-2 Q 0,5 23,-2" fill="none" stroke="{dk}" stroke-width="3"/></g>'
          f'<path d="{out}" fill="none" {ink(9)}/><ellipse cx="1" cy="-19" rx="14" ry="5" fill="{mix(c, INK, .72)}"/><path d="M 0,-14 L 0,36" stroke="{mix(c, INK, .6)}" stroke-width="3" stroke-linecap="round"/><path d="M 5,-12 L 5,34" stroke="{mix(c, "#F6DFC0", .55)}" stroke-width="1.8" stroke-dasharray="4 4"/>'
          f'<path d="M -6,-16 L -6,-31 C -6,-37 7,-37 7,-31 L 7,-16" fill="{lt}" {ink(5)}/><path d="M -24,75 L 22,75" stroke="{mix(c, "#F6DFC0", .4)}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/></g>')


# ---------------------------------------------------------------- expressions: eyes and mouth are separate, so every mood can also talk
MOODS = "neutral happy laugh smug proud wink shock scared panic sad confused suspicious thinking angry grit yell".split()
FACE_NAMES = MOODS + ["talk_neutral_0", "talk_neutral_1", "talk_neutral_2", "blink"]
def drop(d, x, y, c="#A9DCF2", k=1): d.add(f'<path d="M {x},{y} q {-11*k},{17*k} 0,{22*k} q {11*k},{-5*k} 0,{-22*k} Z" fill="{c}" stroke="#33242C" stroke-width="3.6" stroke-linejoin="round"/>')
K = "#1E1822"
def ln(d, p, w=6): d.add(f'<path d="{p}" fill="none" stroke="{K}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
def shut(d, x, y, up=True, w=20): ln(d, f"M {x-w},{y} Q {x},{y-28 if up else y+20} {x+w},{y}", 6.4)
def ring(d, x, y=-14, px=7, py=-6, r=26, p=6.4): d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="{K}" stroke-width="5.6"/><circle cx="{x+px}" cy="{y+py}" r="{p}" fill="{K}"/>')
def lid(d, x, y=-14, a=0, look=2, r=12.5): d.add(f'<g transform="translate({x},{y}) rotate({a})"><path d="M {look-r},0 A {r},{r} 0 0 0 {look+r},0 Z" fill="{K}"/><path d="M -23,0 L 23,0" stroke="{K}" stroke-width="6.4" stroke-linecap="round"/></g>')
def brow_(d, c, l, r, w=8):
    for x, (y, a) in ((-34, l), (34, r)): d.add(f'<path d="M -17,2 Q 0,-4 17,2" transform="translate({x},{y}) rotate({a})" fill="none" stroke="{mix(c, INK, .45)}" stroke-width="{w}" stroke-linecap="round"/>')
def blush(d): d.add('<g fill="#F2A0A0" opacity=".5"><ellipse cx="-62" cy="24" rx="14" ry="9"/><ellipse cx="62" cy="24" rx="14" ry="9"/></g>')
def eyes(d, m, brow):
    L, R = -34, 34; b = lambda l, r: brow_(d, brow, l, r)
    if m == "neutral": lid(d, L); lid(d, R)
    elif m == "happy": blush(d); ring(d, L); ring(d, R)
    elif m == "laugh": blush(d); shut(d, L, -8); shut(d, R, -8)
    elif m == "smug": blush(d); lid(d, L, -14, 3, 5); lid(d, R, -14, -4, 5)
    elif m == "proud": blush(d); b((-40, -6), (-40, 6)); shut(d, L, -16, False); shut(d, R, -16, False)
    elif m == "wink": blush(d); ring(d, L, -14, 6, 0); shut(d, R, -10)
    elif m == "shock": ring(d, L, -14, 0, 0, 28, 5); ring(d, R, -14, 0, 0, 28, 5)
    elif m == "scared": ring(d, L, -12, 0, 8, 27, 4.4); ring(d, R, -12, 0, 8, 27, 4.4); drop(d, 82, -30)
    elif m == "panic": ln(d, "M -54,-30 L -20,-14 L -54,2", 7); ln(d, "M 54,-30 L 20,-14 L 54,2", 7); drop(d, 82, -36); drop(d, -84, -20, k=.8)
    elif m == "sad": b((-34, -20), (-34, 20)); lid(d, L, -10, -10, 0); lid(d, R, -10, 10, 0); drop(d, -46, 8, "#8CCBEE")
    elif m == "confused": b((-33, 4), (-50, 8)); lid(d, L, -12); ring(d, R, -12, 0, 0)
    elif m == "suspicious": b((-28, 7), (-28, -7)); lid(d, L, -12, 0, 9, 9); lid(d, R, -12, 0, 9, 9)
    elif m == "thinking": ring(d, L, -12, 9, -12); ring(d, R, -12, 9, -12)
    elif m in ("angry", "yell"): b((-32, 20), (-32, -20)); lid(d, L, -12, 14); lid(d, R, -12, -14)
    elif m == "grit": b((-30, 24), (-30, -24)); lid(d, L, -10, 18, 2, 10); lid(d, R, -10, -18, 2, 10)
    elif m == "blink": ln(d, "M -55,-13 Q -34,-3 -13,-12", 6.4); ln(d, "M 13,-12 Q 34,-3 55,-13", 6.4)
def hole(d, rx, ry, y=66, x=4): d.add(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#4A1C26" stroke="{K}" stroke-width="5.6"/>')
def grin(d, w, h, t=52):
    a = w / 2; p = f"M {-a},{t} L {a},{t} C {a},{t+h*.7:.1f} {a*.5:.1f},{t+h} 0,{t+h} C {-a*.5:.1f},{t+h} {-a},{t+h*.7:.1f} {-a},{t} Z"
    cid = d.clip(f'<path d="{p}"/>'); d.add(f'<path d="{p}" fill="#4A1C26"/><g clip-path="url(#{cid})"><rect x="{-a}" y="{t}" width="{w}" height="{h*.3:.1f}" fill="#FFFDF8"/><ellipse cx="2" cy="{t+h+1}" rx="{a*.5:.1f}" ry="{h*.32:.1f}" fill="#C8606A"/></g><path d="{p}" fill="none" stroke="{K}" stroke-width="5.6" stroke-linejoin="round"/>')
def mouth(d, m):
    b = lambda p, w=6: ln(d, p, w)
    if m in ("neutral", "blink"): b("M -13,62 Q 2,63.5 17,61.5")   # never a dead level line: a zero-height path under a filter is not drawn at all
    elif m in ("happy", "wink"): b("M -18,56 Q 4,78 26,55")
    elif m == "laugh": grin(d, 56, 34)
    elif m == "smug": b("M -4,62 Q 14,72 28,54 M 24,48 L 33,56")
    elif m == "proud": b("M -14,58 Q 2,70 18,58")
    elif m == "shock": hole(d, 13, 16, 67)
    elif m == "scared": b("M -22,64 q 6.5,-9 13,0 t 13,0 t 13,0 t 13,0")
    elif m == "panic": V.teeth(d, 0, 65, 52, 21, 2)
    elif m == "sad": b("M -16,70 Q 2,54 20,70")
    elif m == "confused": b("M -18,62 Q -8,71 2,63 T 22,60")
    elif m == "suspicious": b("M -4,65 L 22,60")
    elif m == "thinking": b("M 6,64 Q 14,58 22,63")
    elif m == "angry": b("M -16,68 Q 2,56 20,68")
    elif m == "grit": V.teeth(d, 0, 65, 56, 22, 0)
    elif m == "yell": grin(d, 48, 38, 50)
_st = V.stache
def stache(d, kind, c): d.add('<g transform="translate(0,-3.5) scale(.86)">'); _st(d, kind, c); d.add("</g>")   # under the nose, always clear of the mouth
V.stache = stache
def face(d, kind, brow):
    if kind.startswith("talk_"):
        _, m, k = kind.split("_"); eyes(d, m, brow)
        if k == "0": ln(d, "M -11,62 Q 4,66 18,61")
        elif k == "1": hole(d, 12, 7, 64)
        else: grin(d, 40, 26)
        return
    eyes(d, kind, brow); mouth(d, kind)
V.face = face
def face_sheets(out, names):
    """every expression of every character, three characters to a picture"""
    from PIL import Image, ImageDraw, ImageFont
    import vodka_puppet as VP
    os.makedirs(out, exist_ok=True); args = []; T = dict(mailman="MAILMAN", boss="BOSS", cop="COP", digger="WORKER", crane="CRANE MAN", driver="TRUCK DRIVER", cop2="SECOND COP", barber="BARBER", neighbor="NEIGHBOUR")
    for n in names:
        for f in FACE_NAMES: d = V.draw(n, f, True); open(f"{out}/{n}_{f}.svg", "w").write(d.svg()); args += [(f"{out}/{n}_{f}.svg", f"{out}/{n}_{f}.png")]
    ps = [subprocess.Popen(["node", V.REND, "0.9"] + [x for q in args[k::4] for x in q]) for k in range(4)]; assert not any(p.wait() for p in ps)
    F = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
    for g in range(0, len(names), 3):
        cw, ch, top = 270, 335, 60; per = top + 4 * ch; S = Image.new("RGB", (5 * cw, per), "#111")
        for n in names[g:g+3]:
            S = Image.new("RGB", (5 * cw, per), "#2A2036"); dr = ImageDraw.Draw(S); dr.text((16, 10), T[n], fill="#FFD27A", font=F(36))
            for k, f in enumerate(FACE_NAMES):
                VP.lit(f"{out}/{n}_{f}.png", (-150, -140, 300, 340)); im = Image.open(f"{out}/{n}_{f}.png").convert("RGBA"); x, y = (k % 5) * cw, top + (k // 5) * ch
                dr.rounded_rectangle([x + 5, y + 5, x + cw - 5, y + ch - 5], 14, fill="#B9764E" if (k // 5 + k) % 2 else "#A5684E"); im = im.crop((8, 0, im.width - 8, round(im.height * .93))); im.thumbnail((cw - 14, ch - 44), Image.LANCZOS); S.paste(im, (x + (cw - im.width) // 2, y + 6), im)
                t = {"talk_neutral_0": "talk 1", "talk_neutral_1": "talk 2", "talk_neutral_2": "talk 3"}.get(f, f); w = dr.textlength(t, font=F(24)); dr.text((x + (cw - w) / 2, y + ch - 42), t, fill="white", font=F(24))
            S.save(f"{out}/sheet_{n}.png")


CAST = {
    "mailman": dict(coat="#3F82D6", fit=postal, w=(130, 190), rb=46, bot=374, bend=0, sq=.86, turn=-8, hat=mail_cap, dy=9, face="shock", brow="#B9622C", st=("walrus", "#B9622C"), marks=("F", "#D98A52"), head=(-4, 2, -5), lean=0, boots="#7A4A28", cuff="#F7F3E8", glove=("#A4683A", "#F2E4C8"), prop=p_mail, straight=True, legs=[((-34, 0), (-34, 32), -1), ((34, 0), (34, 32), 1)]),
    "boss": dict(coat="#F26A21", fit=hivis, w=(166, 240), rb=50, bot=368, bend=0, sq=.86, turn=-6, hat=hard_hat, dy=8, face="smug", brow="#2A2028", st=("curl", "#2A2028"), marks=("S", "#A9A0A8"), head=(4, 2, 6), lean=0, boots="#8A5A2A", cuff="#EFEAF2", glove=("#F0C038", "#3E8A5A"), prop=p_boss, straight=True, legs=[((-41, 0), (-41, 32), -1), ((41, 0), (41, 32), 1)]),
    "cop": dict(coat="#4B70BC", fit=uniform, w=(150, 216), rb=48, bot=372, bend=0, sq=.86, turn=-7, hat=cop_cap, dy=9, face="neutral", brow="#3A2C26", st=("bushy", "#3A2C26"), marks=("S", "#A9A0A8"), head=(-3, 3, -4), lean=0, boots="#3C3A48", cuff="#3A4466", glove=("#F4F1EA", "#C9CED6"), prop=p_cop, straight=True, legs=[((-38, 0), (-38, 32), -1), ((38, 0), (38, 32), 1)]),
}
# ---------------------------------------------------------------- the rest of the cast
def crew_hat(d): hard_hat(d, "#F4F1EA", "#A8562A")
def crane_hat(d): hard_hat(d, "#F0702A", "#4A3A30")
def cop2_cap(d): peaked(d, "#3F66B8", "#2A4078", "#D9A24A", star, check=True)
def trucker(d):
    c = "#3E8A5A"; side_hair(d, "#6A4A30")
    clean_shape(d, "M -104,-52 C -114,-122 -66,-158 0,-158 C 66,-158 114,-122 104,-52 Z", "#EDE6D6", light=.2, dark=.35,
                inner=lambda d: d.add("".join(f'<path d="M {x},-160 L {x},-40" stroke="#B9AE9C" stroke-width="2.4"/>' for x in range(-110, 112, 13)) + "".join(f'<path d="M -120,{y} L 120,{y}" stroke="#B9AE9C" stroke-width="2.4"/>' for y in range(-150, -44, 13))))
    clean_shape(d, "M -66,-56 C -72,-120 -44,-154 0,-154 C 44,-154 72,-120 66,-56 Z", c, light=.34, dark=.35, inner=lambda d: (gloss(d, "M -50,-96 C -46,-120 -34,-134 -22,-139", 8, .6), st(d, "M 0,-152 L 0,-140", mix(c, "#ffffff", .5))))
    d.add(f'<ellipse cx="0" cy="-98" rx="38" ry="25" fill="#FFF9EC" {ink(5)}/><path d="M -24,-91 L -24,-105 L 4,-105 L 4,-91 Z M 4,-101 L 15,-101 L 22,-94 L 22,-91 L 4,-91 Z" fill="#C8352B"/><circle cx="-14" cy="-89" r="5" fill="{INK}"/><circle cx="13" cy="-89" r="5" fill="{INK}"/>')
    clean_shape(d, "M -96,-52 C -76,-80 76,-80 96,-52 C 92,-38 70,-36 46,-42 C 18,-47 -18,-47 -46,-42 C -70,-36 -92,-38 -96,-52 Z", mix(c, INK, .15), light=.3, dark=.35, inner=lambda d: (gloss(d, "M -64,-58 C -44,-65 -20,-67 0,-67", 5, .55), st(d, "M -78,-50 C -50,-60 50,-60 78,-50", mix(c, "#ffffff", .45), 2.6)))
def flat_cap(d):
    c = "#7C6A58"; side_hair(d, "#D8D2DA")
    def tweed(d):
        for x in range(-150, 160, 24): d.add(f'<path d="M {x},-160 L {x+22},-30" stroke="{mix(c, INK, .32)}" stroke-width="3"/><path d="M {x+12},-160 L {x-12},-30" stroke="{mix(c, "#ffffff", .3)}" stroke-width="2.4"/>')
        gloss(d, "M -90,-96 C -80,-116 -56,-128 -34,-132", 7, .4)
    clean_shape(d, "M -108,-54 C -136,-96 -96,-144 -10,-146 C 80,-148 136,-112 112,-54 C 60,-74 -50,-74 -108,-54 Z", c, light=.28, dark=.36, inner=tweed)
    clean_shape(d, "M -92,-54 C -50,-78 60,-78 100,-54 C 92,-40 66,-40 40,-44 C 10,-48 -20,-48 -46,-44 C -70,-38 -88,-42 -92,-54 Z", mix(c, INK, .3), light=.25, dark=.3); d.add(f'<circle cx="4" cy="-143" r="8" fill="{c}" {ink(4.5)}/>')
def lime_vest(d, top, bot):
    o = "#C6DE34"; d.add(f'<rect x="-190" y="{top-10}" width="380" height="{bot-top+40}" fill="#6C7488"/><path d="M -30,{top-6} Q 0,{top+34} 30,{top-6}" fill="#4A5066" {ink(5)}/><path d="M -14,{top+20} l -3,44 M 14,{top+20} l 3,44" {ink(6)}/><path d="M -14,{top+20} l -3,42 M 14,{top+20} l 3,42" stroke="#F4F1EA" stroke-width="3"/>')
    d.add(f'<rect x="-190" y="{bot-44}" width="380" height="80" fill="#5A4636"/>')
    for s in (-1, 1):
        clean_shape(d, f"M {s*36},{top-10} L {s*200},{top-10} L {s*200},{bot-32} L {s*12},{bot-28} C {s*14},{top+170} {s*22},{top+80} {s*36},{top-10} Z", o, light=.3, dark=.3)
        for y in (top + 96, top + 156): d.add(f'<path d="M {s*18},{y} L {s*200},{y-12} L {s*200},{y+14} L {s*16},{y+26} Z" fill="#F26A21" {ink(4)}/><path d="M {s*18},{y+8} L {s*200},{y-4} L {s*200},{y+6} L {s*17},{y+18} Z" fill="{SILVER}"/>')
        st(d, f"M {s*46},{top+16} L {s*34},{top+84}", mix(o, INK, .35))
    line(d, f"M 0,{top+92} L 0,{bot-30}", SILVER, 4, 6)
    d.add(f'<path d="M 40,{top+38} l 40,-3 l 1,34 l -40,4 Z" fill="{mix(o, INK, .12)}" {ink(4)}/><path d="M 50,{top+40} l 1,-15 M 62,{top+39} l 1,-15" stroke="#C8352B" stroke-width="6"/><path d="M -98,{top+196} q 18,-9 28,6 q -6,16 -24,9 Z" fill="#6A4A34" opacity=".5"/>')
def overalls(d, top, bot):
    b = "#3E6AA6"
    for y in range(top - 6, bot, 24): d.add(f'<path d="M -190,{y} L 190,{y}" stroke="#F3E8D2" stroke-width="9"/>')
    clean_shape(d, f"M -56,{top+66} L 56,{top+66} L 66,{top+134} C 100,{top+142} 150,{top+142} 180,{top+132} L 180,{bot+30} L -180,{bot+30} L -180,{top+132} C -150,{top+142} -100,{top+142} -66,{top+134} Z", b, light=.28, dark=.35)
    for s in (-1, 1): line(d, f"M {s*50},{top-6} L {s*44},{top+80}", b, 15); d.add(f'<circle cx="{s*44}" cy="{top+82}" r="10" fill="{GOLD}" {ink(4.5)}/>'); d.add(f'<path d="M {s*54},{top+182} q {s*26},14 {s*50},-6" fill="none" {ink(5)}/>'); st(d, f"M {s*56},{top+174} q {s*24},12 {s*46},-6", mix(b, "#ffffff", .5), 2.6)
    d.add(f'<path d="M -30,{top+92} L 30,{top+92} L 28,{top+134} Q 0,{top+144} -28,{top+134} Z" fill="{mix(b, INK, .15)}" {ink(4.5)}/><path d="M -12,{top+94} l -2,-24 l 9,0 l 2,24" fill="{SILVER}" {ink(3.5)}/><path d="M 0,{top+142} L 0,{bot}" {ink(4)}/>'); st(d, f"M -24,{top+101} L 24,{top+101}", mix(b, "#ffffff", .5), 2.6)
    d.add(f'<path d="M -78,{top+214} q 14,-10 26,2 q -4,14 -20,10 Z M 70,{top+150} q 12,-6 18,4 q -6,10 -16,6 Z" fill="{INK}" opacity=".32"/>')
def plaid(d, top, bot):
    r, v = "#C9553A", "#4C6C98"
    d.add(f'<rect x="-190" y="{top-10}" width="380" height="{bot-top+40}" fill="{r}"/>')
    for x in range(-180, 190, 34): d.add(f'<rect x="{x}" y="{top-10}" width="13" height="300" fill="{INK}" opacity=".34"/><rect x="{x+21}" y="{top-10}" width="3" height="300" fill="#F6E3B0" opacity=".8"/>')
    for y in range(top - 6, bot + 20, 34): d.add(f'<rect x="-190" y="{y}" width="380" height="13" fill="{INK}" opacity=".34"/><rect x="-190" y="{y+21}" width="380" height="3" fill="#F6E3B0" opacity=".8"/>')
    d.add(f'<path d="M -24,{top-4} Q 0,{top+36} 24,{top-4}" fill="#F4F1EA" {ink(5)}/><path d="M 0,{top+26} L 0,{bot}" {ink(4)}/>')
    for y in (top + 60, top + 98, top + 136): d.add(f'<circle cx="7" cy="{y}" r="4.6" fill="#F4F1EA" {ink(2.6)}/>')
    d.add(f'<rect x="-190" y="{bot-46}" width="380" height="90" fill="#3A4668"/>'); line(d, f"M -190,{bot-48} Q 0,{bot-38} 190,{bot-48}", "#5A3A22", 15, 7); d.add(f'<ellipse cx="0" cy="{bot-42}" rx="22" ry="15" fill="{GOLD}" {ink(5)}/>')
    for s in (-1, 1):
        clean_shape(d, f"M {s*44},{top-10} L {s*200},{top-10} L {s*200},{bot-34} L {s*52},{bot-30} C {s*46},{top+160} {s*38},{top+80} {s*44},{top-10} Z", v, light=.28, dark=.34)
        st(d, f"M {s*54},{top+12} C {s*50},{top+90} {s*54},{top+150} {s*60},{bot-42}", "#E0B07A", 2.8); d.add(f'<path d="M {s*60},{top+76} l {s*36},-3 l {s*2},32 l {s*-18},10 l {s*-18},-8 Z" fill="{mix(v, INK, .15)}" {ink(4)}/>')
def tunic(d, top, bot):
    t = "#2E9C9A"
    for s in (-1, 1): clean_shape(d, f"M {s*8},{top-2} L {s*40},{top-10} L {s*46},{top+26} L {s*10},{top+30} Z", t, light=.25, dark=.3)
    d.add(f'<path d="M 34,{top+24} C 44,{top+80} 40,{top+160} 44,{bot+10}" {ink(5)} fill="none"/>'); line(d, f"M 34,{top+24} C 44,{top+80} 40,{top+160} 44,{bot+10}", t, 7, 6)
    for y in (top + 56, top + 96, top + 136, top + 176): d.add(f'<circle cx="24" cy="{y}" r="6.5" fill="{t}" {ink(3.5)}/>')
    d.add(f'<path d="M -88,{top+76} l 54,-3 l 1,46 l -27,9 l -28,-7 Z" fill="#E6E2EC" {ink(4.5)}/><rect x="-78" y="{top+50}" width="9" height="34" rx="2" fill="{INK}"/><path d="M -60,{top+50} l 0,30 M -52,{top+54} l 0,26" stroke="#C8352B" stroke-width="6"/><rect x="-88" y="{top+75}" width="54" height="10" fill="{t}" {ink(3)}/>')
    for k in range(-6, 8): d.add(f'<path d="M {k*30},{bot-18} l 15,0 l -10,30 l -15,0 Z" fill="{"#C8352B" if k % 2 else "#2F6FB0"}"/>')
    d.add(f'<path d="M -190,{bot-20} L 190,{bot-20}" {ink(4)}/>')
def cardigan(d, top, bot):
    c = "#8E3B52"
    d.add(f'<path d="M -46,{top-8} L 46,{top-8} L 0,{top+110} Z" fill="#F7F1E2" {ink(5)}/>')
    for s in (-1, 1): d.add(f'<path d="M 0,{top+20} L {s*26},{top+6} L {s*26},{top+36} Z" fill="#3E8A5A" {ink(4.5)}/>')
    d.add(f'<circle cx="0" cy="{top+21}" r="7" fill="#2E6A44" {ink(4)}/>')
    for x in range(-140, 150, 40):
        for y in range(top + 60, bot - 30, 58): d.add(f'<path d="M {x},{y-22} l 14,22 l -14,22 l -14,-22 Z" fill="{mix(c, "#F3C47A" if (x // 40) % 2 else "#ffffff", .3)}" opacity=".8"/>') if abs(x) > 24 or y > top + 130 else None
    for s in (-1, 1): line(d, f"M {s*46},{top-8} L 0,{top+112}", mix(c, INK, .28), 13, 6)
    line(d, f"M 0,{top+112} L 0,{bot+6}", mix(c, INK, .28), 13, 6)
    for y in (top + 132, top + 168, top + 204): d.add(f'<circle cx="0" cy="{y}" r="7" fill="#E0B07A" {ink(3.5)}/>')
    for k in range(-12, 14): d.add(f'<path d="M {k*14},{bot-20} l 0,34" stroke="{mix(c, INK, .45)}" stroke-width="4"/>')
    d.add(f'<path d="M -190,{bot-22} L 190,{bot-22}" {ink(4)}/>')


def shovel(d):
    d.add(f'<path d="M -144,40 L -140,410" {ink(20)}/><path d="M -144,44 L -140,408" stroke="#C08A4E" stroke-width="10"/><path d="M -146,60 L -143,380" stroke="#E6B878" stroke-width="2.6"/><path d="M -168,34 L -120,30 L -126,56 L -162,58 Z" fill="none" {ink(17)} stroke-linejoin="round"/><path d="M -168,34 L -120,30 L -126,56 L -162,58 Z" fill="none" stroke="#C8352B" stroke-width="8" stroke-linejoin="round"/>')
    clean_shape(d, "M -172,402 L -110,398 C -106,444 -116,480 -139,496 C -164,482 -176,446 -172,402 Z", "#A7ADB8", light=.35, dark=.4); d.add(f'<path d="M -140,404 L -139,452" {ink(5)}/><path d="M -164,452 C -160,474 -150,486 -139,492 C -126,484 -116,470 -113,450 C -130,460 -148,460 -164,452 Z" fill="#6A4A34" opacity=".8"/>')
def remote(d):
    d.add(f'<g transform="translate(140,96) rotate(8)"><path d="M 24,-40 L 30,-86" {ink(7)}/><circle cx="30" cy="-88" r="6" fill="#C8352B" {ink(4)}/><rect x="-38" y="-44" width="76" height="86" rx="10" fill="#F0C038" {ink(8)}/><rect x="-28" y="-34" width="56" height="20" rx="3" fill="#2A3A34" {ink(4)}/><path d="M -20,-24 l 14,0 M -2,-24 l 8,0 M 10,-24 l 10,0" stroke="#7CE08A" stroke-width="4"/><circle cx="-14" cy="6" r="11" fill="#C8352B" {ink(4.5)}/><path d="M 14,8 L 18,-6" {ink(8)}/><circle cx="18" cy="-8" r="7" fill="#35303E" {ink(4)}/><path d="M -28,28 l 8,-8 M -12,28 l 8,-8 M 4,28 l 8,-8 M 20,28 l 8,-8" stroke="{INK}" stroke-width="5"/></g>')
def mug(d):
    d.add(f'<path d="M 128,56 q -10,-13 0,-25 q 8,-11 0,-21 M 150,56 q -10,-13 0,-25" fill="none" stroke="#D8D2E2" stroke-width="7" stroke-linecap="round" opacity=".85"/><path d="M 166,92 q 28,0 25,21 q -4,18 -29,15" fill="none" {ink(16)}/><path d="M 166,92 q 28,0 25,21 q -4,18 -29,15" fill="none" stroke="#2F8FB0" stroke-width="7"/><path d="M 108,72 L 170,72 L 166,144 Q 139,150 112,144 Z" fill="#2F8FB0" {ink(8)}/><path d="M 109,96 L 169,96 L 168,112 L 110,112 Z" fill="#F7F3E8"/><ellipse cx="139" cy="73" rx="30" ry="8" fill="#4A2A1A" {ink(5)}/><path d="M 118,84 L 120,130" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>')
PH = "#C8352B"
def handset(d):
    d.add(f'<g transform="translate(140,96) rotate(10)"><path d="M 16,-52 L 16,52" stroke="{INK}" stroke-width="30" stroke-linecap="round"/><path d="M 16,-52 L 16,52" stroke="{PH}" stroke-width="16" stroke-linecap="round"/>'
          + "".join(f'<path d="M 28,{y-17} L -6,{y-17} L -24,{y-23} L -24,{y+23} L -6,{y+17} L 28,{y+17} Q 34,{y} 28,{y-17} Z" fill="{PH}" {ink(8)} stroke-linejoin="round"/><path d="M -24,{y-22} L -24,{y+22}" stroke="{mix(PH, INK, .5)}" stroke-width="7"/><path d="M -2,{y-8} L 18,{y-8}" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".5"/>' for y in (-68, 68)) + '</g>')
def telephone(d):
    d.add(f'<path d="M -196,118 L -90,118 M -186,116 l 0,-16 M -100,116 l 0,-16" {ink(17)}/><path d="M -196,118 L -90,118 M -186,116 l 0,-14 M -100,116 l 0,-14" stroke="{PH}" stroke-width="7" stroke-linecap="round"/>')
    clean_shape(d, "M -178,130 L -108,130 C -98,150 -88,176 -82,204 Q -80,218 -94,218 L -192,218 Q -206,218 -204,204 C -198,176 -188,150 -178,130 Z", PH, light=.3, dark=.34)
    d.add(f'<circle cx="-143" cy="174" r="33" fill="#F7F3E8" {ink(5.5)}/>' + "".join(f'<circle cx="{-143+22*math.cos(math.radians(a)):.1f}" cy="{174+22*math.sin(math.radians(a)):.1f}" r="4.7" fill="{INK}"/>' for a in range(75, 386, 34)) + f'<circle cx="-143" cy="174" r="9.5" fill="{PH}" {ink(3.5)}/><path d="M -176,140 Q -186,158 -190,180" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>')
def p_phone(d, q):
    w = q["w"][1] / 2; x0, y0, x1, y1, n = -84, 208, 132, 176, 26; pts = []     # the curly cord, hanging in front of the belly
    for k in range(n * 8 + 1):
        t = k / (n * 8); a = t * n * 2 * math.pi; pts.append(f"{x0+(x1-x0)*t+5*math.sin(a):.1f},{y0+(y1-y0)*t+58*4*t*(1-t)+6*math.cos(a):.1f}")
    d.add(f'<path d="M {" L ".join(pts)}" fill="none" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
    grip(d, q, (w * .55, 148), (w * .72 + 46, 214), 142, 96, 4, handset)
    grip(d, q, (-w * .55, 150), (-w * .7 - 26, 260), -143, 236, 0, telephone, -1)
def scissors(d):   # closed: the two blades lie together, one point
    d.add(f'<path d="M 128,104 L 133,28 Q 140,2 145,28 L 152,104 Z" fill="{SILVER}" {ink(8)} stroke-linejoin="round"/><path d="M 139,14 L 141,100" {ink(3.6)}/><path d="M 134,42 L 132,92" stroke="#fff" stroke-width="4" stroke-linecap="round"/>')
    for x, r in ((117, -14), (163, 14)): d.add(f'<path d="M {140+(x-140)*.3:.0f},98 L {x},124" {ink(19)}/><path d="M {140+(x-140)*.3:.0f},98 L {x},124" stroke="#C8352B" stroke-width="10"/><g transform="rotate({r} {x} 142)"><ellipse cx="{x}" cy="142" rx="16" ry="21" fill="none" {ink(18)}/><ellipse cx="{x}" cy="142" rx="16" ry="21" fill="none" stroke="#C8352B" stroke-width="8.5"/></g>')
    d.add(f'<circle cx="140" cy="100" r="7.5" fill="{GOLD}" {ink(4)}/>')
def cane(d):
    d.add(f'<path d="M 138,488 L 138,150 C 138,112 188,112 186,152" fill="none" {ink(21)} stroke-linecap="round"/><path d="M 138,486 L 138,150 C 138,112 188,112 186,152" fill="none" stroke="#8A5630" stroke-width="11" stroke-linecap="round"/><path d="M 135,470 L 135,160" stroke="#C08A56" stroke-width="3"/><path d="M 138,478 L 138,490" stroke="{INK}" stroke-width="20"/>')
def right(item, y, hip=True):
    def f(d, q):
        w = q["w"][1] / 2; grip(d, q, (w * .55, 148), (w * .72 + 42, y + 74), 138, y, 6, item)
        V.arm(d, (-w * .55, 146), (-w * .7 - 58, 188), (-w * .72, 238), "fist", q["cuff"], -1)
    return f
def p_shovel(d, q): grip(d, q, (-60, 150), (-88, 252), -143, 196, -4, shovel, -1); V.arm(d, (64, 146), (132, 192), (80, 240), "fist", q["cuff"], -1)
def man(coat, fit, w, bot, hat, face, hair, st_, boots, cuff, glove, prop, x, head=(0, 2, 4), marks=None, rb=48):
    return dict(dy=5 if hat is C.slick else 9, coat=coat, fit=fit, w=w, rb=rb, bot=bot, bend=0, sq=.86, turn=-6, hat=hat, face=face, brow=hair, st=st_, marks=marks, head=head, lean=0, boots=boots, cuff=cuff, glove=glove, prop=prop, straight=True, legs=[((-x, 0), (-x, 32), -1), ((x, 0), (x, 32), 1)])
MORE = {
    "digger": man("#6C7488", lime_vest, (158, 226), 368, crew_hat, "grit", "#A8562A", ("bushy", "#A8562A"), "#6A4A34", "#6C7488", ("#B9793E", "#F26A21"), p_shovel, 40, (2, 3, 5), ("F", "#D98A52")),
    "crane": man("#C8432F", overalls, (134, 188), 374, crane_hat, "happy", "#4A3A30", ("pencil", "#4A3A30"), "#5A4A3A", "#C8432F", ("#8A8F9C", "#3E6AA6"), right(remote, 134), 35, (-3, 2, -5), ("S", "#A9A0A8")),
    "driver": man("#C9553A", plaid, (172, 248), 366, trucker, "neutral", "#6A4A30", ("walrus", "#6A4A30"), "#7A4A28", "#C9553A", ("#A4683A", "#4C6C98"), right(mug, 140), 43, (3, 4, 4), ("S", "#A9A0A8"), 52),
    "cop2": man("#4B70BC", uniform, (126, 176), 378, cop2_cap, "laugh", "#D9A24A", ("walrus", "#C98A3A"), "#3C3A48", "#4B70BC", ("#F4F1EA", "#C9CED6"), p_phone, 33, (4, 2, 7), ("F", "#D98A52"), 44),
    "barber": man("#F4F1F6", tunic, (132, 184), 374, C.slick, "shock", "#2A2028", ("pencil", "#2A2028"), "#2F2C38", "#F4F1F6", ("#F0B9A0", "#2E9C9A"), right(scissors, 152), 34, (-4, 2, -6)),
    "neighbor": man("#8E3B52", cardigan, (142, 202), 360, flat_cap, "angry", "#CFC6CC", ("walrus", "#D8D2DA"), "#5A3A2A", "#8E3B52", ("#6E7F5A", "#E0B07A"), right(cane, 190), 36, (-2, 5, -3)),
}
CAST.update(MORE)
V.OPT["stache"] = True; V.OPT["hands"] = "glove"
if __name__ == "__main__":
    if "--faces" in sys.argv: sys.argv.remove("--faces"); V.P.update(CAST); face_sheets(sys.argv[1], sys.argv[2:] or list(CAST)); print("faces done"); sys.exit(0)
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); V.P.update(CAST); V.NAMES = sys.argv[2:] or list(CAST)
    src = open(V.__file__).read().split('if __name__ == "__main__":')[1].replace('F = ["smug", "shock", "grit", "laugh", "strain"]', 'F = ["smug", "shock", "grit", "laugh", "sad"]').replace('draw("planner", f, True)', 'draw("mailman", f, True)').replace("for n in P]", "for n in NAMES]").replace("list(P)", "NAMES")
    exec("if True:" + src, V.__dict__)
