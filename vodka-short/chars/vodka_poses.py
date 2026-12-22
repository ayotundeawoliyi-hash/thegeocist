"""Acting drawings of the vodka cast: small bodies under big tilted heads, thick ink, ring eyes and gritted teeth, laced
side-view boots, cuffed hands with fingers, one prop each. Designs and outfits come from vodka_cast.py.
Run: python3 vodka_poses.py OUTDIR   -> <name>.png + lineup.png + faces.png"""
import os, sys, subprocess, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vodka_cast as C
from vodka_cast import W, INK, mix, ink, clean_shape, GOLD, line, gloss
import mstyle as M
S = 0.80            # body scale under the head
SKIN = "#F6F3F8"
REND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../dipper-short/chars2d/render_svg.js")


# ---------------------------------------------------------------- faces (head centre 0,0; radius 103)
def brows(d, c, l, r, t=15):
    for x, (y, a) in ((-42, l), (28, r)):
        dx, dy = 23 * math.cos(a), 23 * math.sin(a)
        d.add(f'<path d="M {x-dx:.1f},{y-dy:.1f} Q {x},{y-4} {x+dx:.1f},{y+dy:.1f}" fill="none" stroke="{INK}" stroke-width="{t+5}" stroke-linecap="round"/><path d="M {x-dx:.1f},{y-dy:.1f} Q {x},{y-4} {x+dx:.1f},{y+dy:.1f}" fill="none" stroke="{c}" stroke-width="{t-5}" stroke-linecap="round"/>')
def ring(d, x, y, r=21, p=6.5, px=0, py=0): d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" {ink(8)}/><circle cx="{x+px}" cy="{y+py}" r="{p}" fill="{INK}"/>')
def lid(d, x, y, slant=0, look=0, h=17):
    d.add(f'<path d="M {x-15+look},{y-slant*.4} L {x+15+look},{y+slant*.4} Q {x+14+look},{y+h} {x+look},{y+h} Q {x-14+look},{y+h} {x-15+look},{y-slant*.4} Z" fill="{INK}"/><path d="M {x-25},{y-slant} L {x+25},{y+slant}" {ink(8)}/>')
def teeth(d, x, y, w=62, h=32, tilt=0):
    cid = d.clip(f'<rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}"/>')
    d.add(f'<g transform="rotate({tilt} {x} {y})"><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}" fill="#fff"/><g clip-path="url(#{cid})"><path d="M {x-w/2},{y} L {x+w/2},{y} ' + " ".join(f"M {x-w/2+k*w/5},{y-h/2} L {x-w/2+k*w/5},{y+h/2}" for k in range(1, 5)) + f'" {ink(4)}/></g><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}" fill="none" {ink(8)}/></g>')
def mouth_open(d, x, y, w=54, h=34, smile=True):
    p = f"M {x-w/2},{y-h*.35} Q {x},{y-h*.12} {x+w/2},{y-h*.45} Q {x+w*.42},{y+h*.62} {x},{y+h*.62} Q {x-w*.42},{y+h*.62} {x-w/2},{y-h*.35} Z"
    cid = d.clip(f'<path d="{p}"/>')
    d.add(f'<path d="{p}" fill="#5A1420"/><g clip-path="url(#{cid})"><ellipse cx="{x+3}" cy="{y+h*.62}" rx="{w*.3}" ry="{h*.38}" fill="#E8707A"/><path d="M {x-w/2},{y-h*.55} L {x+w/2},{y-h*.55} L {x+w/2},{y-h*.12} Q {x},{y+h*.08} {x-w/2},{y-h*.05} Z" fill="#fff"/></g><path d="{p}" fill="none" {ink(8)}/>')
def dots(d, pts, c, r=3.4): d.add("".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x, y in pts))
STUB = [(-58, 60), (-48, 74), (-34, 84), (44, 74), (54, 58), (30, 86), (-66, 46), (60, 44), (12, 92), (-14, 92)]
FREC = [(-70, 28), (-60, 36), (-76, 38), (56, 26), (66, 34), (50, 36)]


def face(d, kind, brow):
    if kind == "smug": brows(d, brow, (-42, .12), (-54, -.22)); lid(d, -42, -12, 2, 5); lid(d, 28, -14, -2, 5); mouth_open(d, -2, 66, 60, 34)
    elif kind == "grit": brows(d, brow, (-32, .42), (-32, -.42), 17); lid(d, -42, -8, 9); lid(d, 28, -8, -9); teeth(d, -6, 66, 64, 34, -4)
    elif kind == "strain":
        brows(d, brow, (-42, .3), (-42, -.3), 17)
        d.add(f'<path d="M -62,-24 L -32,-8 L -62,8 M 50,-24 L 20,-8 L 50,8" fill="none" {ink(9)}/>'); teeth(d, -6, 68, 70, 34, 3)
        d.add('<path d="M -92,-6 q -14,20 0,26 q 13,-6 0,-26 Z M 84,-26 q -12,18 0,24 q 12,-6 0,-24 Z" fill="#8FD0EE" ' + ink(4.5) + '/>')
    elif kind == "shock": brows(d, brow, (-54, -.2), (-54, .2)); ring(d, -42, -10); ring(d, 28, -10); d.add(f'<ellipse cx="-6" cy="70" rx="15" ry="20" fill="#5A1420" {ink(8)}/><ellipse cx="-6" cy="81" rx="8" ry="6" fill="#E8707A"/>')
    elif kind == "deadpan": brows(d, brow, (-38, 0), (-38, 0)); lid(d, -42, -12, 0, 6, 15); lid(d, 28, -12, 0, 6, 15); d.add(f'<path d="M -24,70 L 16,67" fill="none" {ink(8)}/>')
    elif kind == "laugh":
        brows(d, brow, (-46, -.15), (-46, .15)); d.add(f'<path d="M -62,-2 Q -42,-28 -22,-2 M 8,-2 Q 28,-28 48,-2" fill="none" {ink(9)}/>'); mouth_open(d, -6, 66, 68, 44)
    elif kind == "yuck":
        brows(d, brow, (-34, .35), (-52, -.3)); d.add(f'<path d="M -62,-20 L -30,-8 L -62,4" fill="none" {ink(9)}/>'); ring(d, 28, -10, 19, 6, -4, 4)
        d.add(f'<path d="M -34,66 Q -16,54 -4,66 T 26,60" fill="none" {ink(8)}/><path d="M -14,62 L 12,64 L 10,86 Q -2,100 -13,86 Z" fill="#E8707A" {ink(6)}/><path d="M -1,68 L -1,84" stroke="#A8404C" stroke-width="4"/>')


def stache(d, kind, c):
    if kind == "pencil": d.add(f'<path d="M -10,36 Q -26,32 -46,44 M -2,36 Q 14,32 34,42" fill="none" stroke="{c}" stroke-width="9" stroke-linecap="round"/>')
    elif kind == "bushy": clean_shape(d, "M -6,28 C -26,14 -58,24 -64,50 C -46,48 -26,52 -6,44 C 14,52 34,48 52,50 C 46,24 14,14 -6,28 Z", c, light=.3, dark=.25)
    elif kind == "walrus": clean_shape(d, "M -6,24 C -34,12 -66,28 -72,66 C -54,54 -28,56 -6,48 C 16,56 42,54 60,66 C 54,28 22,12 -6,24 Z", c, light=.3, dark=.25)
    elif kind == "curl": d.add(f'<path d="M -6,38 Q -34,56 -58,40 Q -70,28 -60,20 M -6,38 Q 22,56 46,40 Q 58,28 48,20" fill="none" stroke="{c}" stroke-width="10" stroke-linecap="round"/>')
    elif kind == "brush": clean_shape(d, "M -34,28 Q -6,18 22,28 L 26,48 Q -6,40 -38,48 Z", c, light=.3, dark=.25)


# ---------------------------------------------------------------- hands, arms, boots
def hand(d, x, y, a, kind="fist", cuff="#fff", flip=1):
    """a cuffed hand; a = the way the forearm points (deg, 0 = right)"""
    g = f'<g transform="translate({x},{y}) rotate({a}) scale(1,{flip})">'
    g += f'<rect x="-24" y="-17" width="17" height="34" rx="6" fill="{cuff}" {ink(7)}/>'
    if kind == "fist":
        g += f'<path d="M -8,-17 Q 8,-26 26,-18 Q 36,-10 35,4 Q 34,20 18,21 L -8,18 Z" fill="{SKIN}" {ink(7)}/><path d="M 33,-6 L 16,-5 M 34,6 L 17,6 M 4,-20 Q 10,-6 0,2" fill="none" {ink(5)}/>'
    elif kind == "point":
        g += f'<path d="M -8,-16 L 14,-18 L 54,-16 Q 63,-9 54,-2 L 26,-1 Q 32,20 14,21 L -8,18 Z" fill="{SKIN}" {ink(7)}/><path d="M 26,0 L 10,0 M 26,10 L 11,10" fill="none" {ink(5)}/>'
    elif kind == "open":
        for (fx, fy, r) in ((30, -20, -38), (38, -7, -12), (38, 7, 12)): g += f'<rect x="{fx-20}" y="{fy-7}" width="34" height="14" rx="7" fill="{SKIN}" transform="rotate({r} {fx-14} {fy})" {ink(6.5)}/>'
        g += f'<rect x="-4" y="14" width="26" height="13" rx="6.5" fill="{SKIN}" transform="rotate(48 0 16)" {ink(6.5)}/><path d="M -8,-16 Q 10,-24 21,-14 L 23,12 Q 12,21 -8,17 Z" fill="{SKIN}" {ink(6.5)}/><rect x="2" y="-10" width="20" height="20" fill="{SKIN}"/>'
    d.add(g + "</g>")


def arm(d, p0, p1, p2, kind, cuff, flip=1):
    a = math.degrees(math.atan2(p2[1] - p1[1], p2[0] - p1[0])); ax, ay = p2
    r = math.radians(a); wx, wy = ax - 22 * math.cos(r), ay - 22 * math.sin(r)
    d.add(f'<path d="M {p0[0]},{p0[1]} Q {p1[0]},{p1[1]} {wx:.1f},{wy:.1f}" fill="none" {ink(15)}/>')
    hand(d, ax, ay, a, kind, cuff, flip)


def boot(d, x, y, c, dirn=1, rot=0):
    """a laced ankle boot from the side; (x, y) = the ankle, toe toward dirn"""
    p = "M -19,-22 L 17,-22 Q 18,2 24,10 Q 58,12 60,34 L 60,38 L -21,38 Q -24,8 -19,-22 Z"
    dk, lt = mix(c, INK, .4), mix(c, "#ffffff", .3)
    d.add(f'<g transform="translate({x},{y}) rotate({rot}) scale({dirn},1)"><path d="{p}" fill="{c}"/><path d="M -19,-22 L -6,-22 Q -8,10 -4,38 L -21,38 Q -24,8 -19,-22 Z" fill="{dk}" opacity=".6"/><path d="M 34,18 Q 48,20 52,28" fill="none" stroke="{lt}" stroke-width="6" stroke-linecap="round"/>'
          f'<path d="M 2,-12 L 16,-6 M 16,-14 L 3,-2 M 4,2 L 20,6 M 18,-2 L 6,10" stroke="#F2E4C0" stroke-width="4" stroke-linecap="round"/><path d="{p}" fill="none" {ink(9)}/><path d="M -22,38 L 62,38" {ink(13)}/></g>')


def pipe(d, pts, c="#4FA3A0", w=24):
    p = f"M {pts[0][0]},{pts[0][1]} " + " ".join(f"Q {a[0]},{a[1]} {b[0]},{b[1]}" for a, b in zip(pts[1::2], pts[2::2]))
    d.add(f'<path d="{p}" fill="none" {ink(w+13)}/><path d="{p}" fill="none" stroke="{c}" stroke-width="{w}"/><path d="{p}" fill="none" stroke="{mix(c, "#ffffff", .5)}" stroke-width="5" transform="translate(-3,-6)"/>')


# ---------------------------------------------------------------- the cast
#   coat, outfit, widths, hat, hat-behind, face, brow, stache kind+colour, marks, head (dx, dy, tilt), body lean, boots, legs
P = {
    "planner": dict(coat="#7E2430", fit=C.leather, w=(150, 208), bot=318, hat=C.swim_cap, face="smug", brow="#2A2028", st=("pencil", "#2A2028"), marks=("F", "#D99A8A"), head=(6, 0, 7), lean=-3, boots="#8A5A30", cuff="#C9CED6",
                    legs=[((-32, 0), (-52, 72), -1), ((30, 0), (44, 72), 1)]),
    "partner": dict(coat="#EFE3C6", fit=C.waders, w=(196, 292), bot=312, hat=lambda d: W.beanie(d, "#E8702A", band="#F2934E", pom=True), face="strain", brow="#B5562A", st=("bushy", "#C4622A"), marks=("S", "#C98A6A"), head=(-20, 6, -12), lean=7, boots="#5C7A3E", cuff="#EFE3C6",
                    legs=[((-36, 0), (-70, 68), -1), ((44, 0), (88, 50), 1)]),
    "guard": dict(coat="#4E617E", fit=C.greatcoat, w=(166, 226), bot=336, hat=C.guard_hat, face="grit", brow="#4A3A30", st=("walrus", "#5A4638"), marks=None, head=(-14, 2, -6), lean=3, boots="#2B2A30", cuff="#3E8A5A",
                  legs=[((-34, 0), (-56, 66), -1), ((34, 0), (52, 66), 1)]),
    "brother": dict(coat="#F4EFE2", fit=C.braces, w=(164, 250), bot=314, hat=lambda d: W.bald(d, "#6A4A30"), face="deadpan", brow="#6A4A30", st=("brush", "#6A4A30"), marks=("S", "#A9A0A8"), head=(0, 4, 4), lean=0, boots="#7A4A28", cuff="#F4EFE2",
                    legs=[((-34, 0), (-44, 72), -1), ((34, 0), (44, 72), 1)]),
    "customer": dict(coat="#6E3A92", fit=C.waistcoat, w=(146, 200), bot=318, hat=C.slick, face="yuck", brow="#2A2028", st=("curl", "#2A2028"), marks=None, head=(-16, 2, -10), lean=6, boots="#3A2A44", cuff="#FBF7EC",
                     legs=[((-30, 0), (-34, 72), -1), ((30, 0), (62, 66), 1)]),
}


def head(d, q, fkind):
    d.add('<g>'); cid = d.clip('<ellipse cx="0" cy="0" rx="106" ry="102"/>')
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="0" cy="0" rx="106" ry="102" fill="{SKIN}"/><ellipse cx="-14" cy="-14" rx="110" ry="106" fill="none" stroke="#8F86A8" stroke-width="44" opacity=".75" transform="translate(34 30)" {d.blur(9)}/><path d="M -110,-60 Q 0,-20 110,-60 L 110,-120 L -110,-120 Z" fill="#8F86A8" opacity=".35" {d.blur(9)}/>')
    if fkind == "yuck": d.add(f'<ellipse cx="0" cy="50" rx="110" ry="60" fill="#A9D08A" opacity=".55" {d.blur(14)}/>')
    if fkind == "strain": d.add(f'<ellipse cx="0" cy="20" rx="110" ry="70" fill="#F08A7A" opacity=".38" {d.blur(14)}/>')
    d.add(f'</g><ellipse cx="0" cy="0" rx="106" ry="102" fill="none" {ink(14)}/>')
    if q["marks"]: dots(d, FREC if q["marks"][0] == "F" else STUB, q["marks"][1])
    face(d, fkind, q["brow"]); stache(d, *q["st"])
    if q["fit"] is C.braces: d.add(f'<g fill="none"><circle cx="-42" cy="-8" r="30" {ink(7)}/><circle cx="28" cy="-8" r="30" {ink(7)}/><path d="M -12,-10 Q -7,-16 -2,-10 M 58,-12 L 98,-20 M -72,-12 L -98,-18" {ink(7)}/><path d="M -58,-20 L -48,-30 M 12,-20 L 22,-30" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>')
    d.add(f'<g transform="translate(0,{-15 if q["hat"] is C.swim_cap else -6}) scale(1.05)">'); q["hat"](d); d.add('</g></g>')


def draw(n, fkind=None, only_head=False):
    q = P[n]; d = M.Doc(n + (fkind or ""), seed=9); d.vb = (-310, -250, 620, 700) if not only_head else (-150, -215, 300, 340)
    d.clean = False
    if only_head: head(d, q, fkind); return d
    top, bot = 90, q["bot"]; wt, wb = q["w"]; hy = top + (bot - top) * S
    for (hx, _), (fx, fy), t in q["legs"]:
        x0, y0 = hx * S, hy - 4; x1, y1 = fx, hy + fy + 24
        d.add(f'<path d="M {x0},{y0} Q {(x0+x1)/2 + t*10},{(y0+y1)/2} {x1},{y1}" fill="none" {ink(15)}/>'); boot(d, x1, y1 + 6, q["boots"], t, -14 if (n == "partner" and t == 1) else 0)
    front = []
    # arms behind the body
    if n == "planner": arm(d, (-58, 118), (-150, 150), (-132, 30), "point", q["cuff"])
    if n == "guard": arm(d, (62, 118), (140, 176), (84, 196), "fist", q["cuff"], -1)
    if n == "customer": arm(d, (56, 118), (130, 150), (150, 70), "open", q["cuff"], -1)
    d.add(f'<g transform="rotate({q["lean"]} 0 {hy}) translate(0,{top}) scale({S}) translate(0,{-top})">')
    path = M.bell(top, bot, wt, wb); M.painted(d, path, q["coat"], rim="#E4ECF8", rim_op=.55, inner=lambda d: q["fit"](d, top, bot))
    d.add(f'<path d="{path}" fill="none" {ink(17)}/></g>')
    if n == "planner":   # the pipe's end on his shoulder, fist round it
        pipe(d, [(120, 330), (190, 260), (128, 196), (90, 130), (150, 60)]); d.add(f'<ellipse cx="152" cy="54" rx="21" ry="12" transform="rotate(20 152 54)" fill="#1F4746" {ink(7)}/>')
        arm(d, (58, 118), (60, 200), (120, 178), "fist", q["cuff"])
    if n == "partner":
        pipe(d, [(-262, 56), (-180, 130), (-80, 180), (20, 230), (110, 226), (190, 222), (262, 168)], w=30); d.add(f'<ellipse cx="-264" cy="54" rx="13" ry="22" transform="rotate(42 -264 54)" fill="#1F4746" {ink(7)}/><ellipse cx="264" cy="167" rx="13" ry="22" transform="rotate(-37 264 167)" fill="#1F4746" {ink(7)}/>')
        for x, y in ((-172, 122), (176, 212)): d.add(f'<path d="M {x-12},{y-24} L {x+8},{y+26} M {x+2},{y-26} L {x+22},{y+22}" {ink(14)}/><path d="M {x-12},{y-24} L {x+8},{y+26} M {x+2},{y-26} L {x+22},{y+22}" stroke="#D9A24A" stroke-width="7"/>')
        arm(d, (-74, 118), (-150, 190), (-96, 172), "fist", q["cuff"], -1); arm(d, (76, 126), (150, 170), (92, 226), "fist", q["cuff"], -1)
    if n == "guard":
        bm = d.lin([(0, "#FFF3C0"), (1, "#FFE9A0")]); d.add(f'<path d="M -190,132 L -290,96 L -290,212 L -190,174 Z" fill="{bm}" opacity=".55" {d.blur(5)}/>')
        d.add(f'<rect x="-168" y="140" width="76" height="24" rx="6" fill="#3A3D44" {ink(7)}/><path d="M -168,136 L -196,126 L -196,178 L -168,168 Z" fill="#C8352B" {ink(7)}/>')
        arm(d, (-62, 118), (-60, 196), (-122, 158), "fist", q["cuff"], -1)
    if n == "brother":   # a mug in one hand, the other on his hip
        arm(d, (-64, 118), (-150, 190), (-84, 218), "fist", q["cuff"]); arm(d, (64, 118), (150, 200), (112, 142), "fist", q["cuff"])
        d.add(f'<path d="M 100,82 L 154,82 L 150,136 L 104,136 Z" fill="#C8352B" {ink(8)}/><path d="M 154,92 q 28,2 24,20 q -4,16 -27,14" fill="none" {ink(9)}/><ellipse cx="127" cy="83" rx="26" ry="7" fill="#4A2A1A" {ink(5)}/><path d="M 116,66 q -10,-14 0,-26 q 8,-12 0,-22 M 138,66 q -10,-14 0,-26" fill="none" stroke="#B9B4C6" stroke-width="7" stroke-linecap="round"/>')
    if n == "customer":
        d.add(f'<path d="M -176,104 L -120,104 L -128,158 L -168,158 Z" fill="#DCEFF6" fill-opacity=".85" {ink(7)}/><path d="M -172,126 L -124,126 L -130,154 L -166,154 Z" fill="#EADFA0"/><path d="M -168,110 L -164,146" stroke="#fff" stroke-width="6"/>')
        arm(d, (-56, 118), (-70, 210), (-140, 172), "fist", q["cuff"], -1)
        d.add('<path d="M -184,84 l -14,-16 M -148,82 l 0,-22 M -114,86 l 12,-16" stroke="#7FA64E" stroke-width="7" stroke-linecap="round"/>')
    hx, hy2, t = q["head"]; d.add(f'<g transform="translate({hx},{hy2}) rotate({t} 0 90)">'); head(d, q, fkind or q["face"]); d.add('</g>')
    return d


if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); args = []
    F = ["smug", "shock", "grit", "laugh", "strain"]
    jobs = [(n, draw(n)) for n in P] + [(f"f_{k}", draw("planner", f, True)) for k, f in enumerate(F)]
    for n, d in jobs: open(f"{out}/{n}.svg", "w").write(d.svg()); args += [f"{out}/{n}.svg", f"{out}/{n}.png"]
    subprocess.run(["node", REND, "1.5"] + args, check=True)
    from PIL import Image
    def sheet(names, fn, h, bg):
        im = [Image.open(f"{out}/{n}.png").convert("RGBA") for n in names]; im = [i.resize((round(i.width * h / i.height), h)) for i in im]
        s = Image.new("RGBA", (sum(i.width for i in im), h), bg); x = 0
        for i in im: s.alpha_composite(i, (x, 0)); x += i.width
        s.convert("RGB").save(f"{out}/{fn}")
    sheet(list(P), "lineup.png", 800, "#E9D9B8"); sheet([f"f_{k}" for k in range(5)], "faces.png", 480, "#E9D9B8"); print("done")
