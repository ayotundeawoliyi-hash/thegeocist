"""Hats, hair and clothes of the puppy cast drawn for ANY angle: every mark has a place round the body (longitude: 0 = front, 90 = his right side of the picture, 180 = back)
and is projected before it is inked, so a side view is a real drawing and not a squeezed front. th = where he faces, degrees (0 us, 90 right, 180 away)."""
import math
from road_cast import V, INK, mix, ink, clean_shape, GOLD, SILVER, line
import puppy_cast as PC
WH, NAVY = PC.WH, PC.NAVY; rad = math.radians
class Pr:
    def __init__(s, th, R): s.th, s.R = (th + 180) % 360 - 180, R
    def x(s, phi, y): return s.R(y) * math.sin(rad(max(-90, min(90, phi))))
    def lon(s, x, y, back=False): a = math.degrees(math.asin(max(-1, min(1, x / s.R(y))))); return 180 - a if back else a
    def poly(s, P, n=6, close=True):
        """P = [(lon, y)] in order; returns the visible pieces as svg paths"""
        Q = []
        for (a, b), (c, e) in zip(P, P[1:] + (P[:1] if close else [])): Q += [(a + (c - a) * k / n, b + (e - b) * k / n) for k in range(n)]
        if not close: Q.append(P[-1])
        out = []
        for w in (0, 360, -360):
            F = [(a + s.th + w, y) for a, y in Q]
            if max(f[0] for f in F) < (-72 if close else -84) or min(f[0] for f in F) > (72 if close else 84): continue
            if close: out.append("M " + " L ".join(f"{s.x(a, y):.1f},{y:.1f}" for a, y in F) + " Z")
            else:   # a line: only the part we can see
                run = []
                for a, y in F + [(999, 0)]:
                    if abs(a) <= 88: run.append(f"{s.x(a, y):.1f},{y:.1f}")
                    elif run: out.append("M " + " L ".join(run)) if len(run) > 1 else None; run = []
        return out
    def front(s, P, back=False): return [(s.lon(x, y, back), y) for x, y in P]
    def fill(s, d, P, c, light=.2, dark=.25, inner=None, n=6):
        for p in s.poly(P, n): clean_shape(d, p, c, light=light, dark=dark, **({"inner": inner} if inner else {}))
    def ring(s, d, K, top, c, light=.2, dark=.25, inner=None):
        """a collar or shawl that goes all the way round: K = [(lon 0..180, lower edge)], no seam anywhere"""
        def low(l):
            l = abs((l + 180) % 360 - 180)
            for (a, b), (g, e) in zip(K, K[1:]):
                if a <= l <= g: return b + (e - b) * (l - a) / max(1e-6, g - a)
            return K[-1][1]
        E = [(v, low(v - s.th)) for v in range(-90, 91, 3)]; clean_shape(d, f"M {s.x(-90, top):.1f},{top} L {s.x(90, top):.1f},{top} L " + " L ".join(f"{s.x(v, y):.1f},{y:.1f}" for v, y in E[::-1]) + " Z", c, light=light, dark=dark, **({"inner": inner} if inner else {}))
    def ln(s, d, P, c=INK, w=4.5, dash=None, n=6):
        for p in s.poly(P, n, False): d.add(f'<path d="{p}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"' + (f' stroke-dasharray="{dash}"' if dash else "") + '/>')
    def spot(s, d, lon, y, f, lo=.14, mn=.3):
        """a thing sewn on at (lon, y): f draws it round 0,0"""
        a = (lon + s.th + 180) % 360 - 180; k = math.cos(rad(a))
        if k > lo: d.add(f'<g transform="translate({s.x(a, y):.1f},{y:.1f}) scale({max(mn, k):.3f},1)">'); f(d); d.add('</g>')
def ball(y): return 107 * math.sqrt(max(.02, 1 - (y / 108) ** 2))
def face_turn(h):
    """how far the face has gone round when the head faces h: it lags behind at first, so a side view still has an eye and a mouth (the same curve as rpuppet.ts)"""
    h = (h + 180) % 360 - 180; a = abs(h); r = .48 * a if a < 90 else 43.2 + (a - 90) * 2.252 if a < 140 else 155.8 + (a - 140) * .605; return math.copysign(r, h)
def smooth(a, b, x): k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k)
# ---------------------------------------------------------------- heads
def short_hair(d, p, c, A=60):
    p = Pr(face_turn(p.th), p.R)   # the hairline goes round with the face
    low = lambda l: 10 + 44 * smooth(A, A + 52, min(l, 360 - l)) + (3 if int(l / 9) % 2 else -1)
    E = [(A + (360 - 2 * A) * k / 44, 0) for k in range(45)]; E = [(l, low(l)) for l, _ in E]
    def strands(d): [p.ln(d, [(l, -44), (l, low(l) - 9)], mix(c, INK, .42), 3.4) for l in range(int(A) + 14, 360 - int(A) - 6, 15)]
    p.fill(d, [(A - 5, -40), (360 - A + 5, -40)] + E[::-1], c, .25, .32, strands, 5)
def visor(d, p, c, y=-54, out=34):
    """the peak: it stands out from the band in front, so from the side it sticks out"""
    th = p.th; N = range(-72, 73, 6); I, O = [], []
    for a in N:
        f = a + th; k = math.cos(rad(a * 1.22)); r = 100; cy = math.cos(rad(f))
        if cy < -.28: continue
        I.append((r * math.sin(rad(f)) * .98, y + 9 * cy - 6)); O.append(((r + out * k * abs(math.sin(rad(th)))) * math.sin(rad(f)), y + 9 * cy + (18 * k * max(0, cy) + 3 * k) + 2))
    if len(I) < 3: return
    clean_shape(d, "M " + " L ".join(f"{x:.1f},{q:.1f}" for x, q in I + O[::-1]) + " Z", c, light=.26, dark=.2)
def h_captain(d, th):
    p = Pr(th, ball); short_hair(d, p, "#CFC9D4"); c, band = "#F4F1EA", "#2A4078"; q = Pr(th, lambda y: 113)
    def folds(d): [q.ln(d, [(l - 9 * math.sin((y + 84) / -38 * 3.1), y) for y in range(-84, -124, -5)], mix(c, INK, .38), 4) for l in (-52, 28, 70, 128, 176, 232)]; q.ln(d, [(l, -100 + 4 * math.cos(rad(l + th))) for l in range(8, 353, 8)], mix(c, INK, .16), 3, "9 7", 1)
    visor(d, p, "#2E2C3A"); clean_shape(d, "M -100,-74 C -124,-88 -122,-122 -88,-140 C -46,-160 46,-160 88,-140 C 122,-122 124,-88 100,-74 Z", c, light=.3, dark=.26, inner=folds)
    clean_shape(d, "M -104,-86 C -50,-70 50,-70 104,-86 L 105,-58 C 50,-40 -50,-40 -105,-58 Z", band, light=.2, dark=.24); b = Pr(th, lambda y: 103)
    for l in (-62, 62): a = (l + th + 180) % 360 - 180; b.spot(d, l, -56 + 9 * math.cos(rad(a)), lambda d: d.add(f'<circle r="6.5" fill="{GOLD}" {ink(3.4)}/>'), .05, .55)
    q.spot(d, 0, -111, lambda d: (d.add('<g transform="translate(0,111)">'), PC.anchor(d), d.add('</g>')), .16, .3)
def mop(d, th, c):
    """a whole head of hair, all of it inside the ball of the head"""
    p = Pr(face_turn(th), ball); short_hair(d, p, c); bk = smooth(80, 120, abs((th + 180) % 360 - 180)); sh = 40 * math.sin(rad(p.th)) * (1 - bk)
    fl = lambda x: (-50 - 8 * math.cos((x - sh) / 104 * 1.5) + (5 if int((x + 200) / 17) % 2 else -3)) * (1 - bk) - 4 * bk + 26 * smooth(66, 92, abs(x)) * (1 - bk)
    clean_shape(d, "M -104,-22 C -112,-84 -58,-109 0,-109 C 58,-109 112,-84 104,-22 L " + " L ".join(f"{x},{fl(x):.0f}" for x in range(96, -97, -8)) + " Z", c, light=.3, dark=.26, inner=lambda d: [d.add(f'<path d="M {x*.3+sh*.5:.0f},-108 Q {x*.9+sh*.5:.0f},-92 {x+sh*.3:.0f},{-50 if bk < .5 else -10}" fill="none" stroke="{mix(c, INK, .42)}" stroke-width="3.4" stroke-linecap="round"/>') for x in range(-90, 91, 18)])
def h_dixie(hair):
    def f(d, th):
        p = Pr(th, ball); short_hair(d, p, hair) if hair else None; d.add('<g transform="translate(0,-15)">'); clean_shape(d, "M -86,-104 C -84,-148 -44,-156 0,-156 C 44,-156 84,-148 86,-104 Z", "#F6F3EC", light=.1, dark=.2, inner=lambda d: Pr(th, lambda y: 86 * math.sqrt(max(.01, 1 - ((y + 104) / 53) ** 2)) if y < -104 else 86).ln(d, [(150, -104), (150, -128), (150, -152)], "#A7A0B6", 3))
        q = Pr(th, lambda y: 108)
        def rows(d): d.add("".join(f'<path d="M -114,{y} Q 0,{y+17} 114,{y}" fill="none" stroke="#A7A0B6" stroke-width="2.6" stroke-dasharray="9 6" stroke-dashoffset="{-th*1.5:.1f}"/>' for y in (-104, -93, -82, -71))); [q.ln(d, [(l + 5 * math.sin((y + 106) / 60 * 3.1), y) for y in range(-106, -44, 6)], "#8F889E", 3.4) for l in (-30, 150)]
        clean_shape(d, "M -112,-122 C -60,-106 60,-106 112,-122 L 102,-56 C 60,-38 -60,-38 -102,-56 Z", "#FBF9F4", light=.1, dark=.2, inner=rows)
    return f
def h_boy(d, th, c="#A8744A", hair="#6B4630"):
    p = Pr(th, ball); short_hair(d, p, hair); d.add('<g transform="translate(0,-15)">'); s = math.sin(rad(th)); r = lambda y: 122 * math.sqrt(max(.01, 1 - ((y + 84) / 66) ** 2)) if y < -84 else 122 - (y + 84) * .5; q = Pr(th, r)
    def tweed(d): d.add("".join(f'<path d="M -130,{y} L 130,{y}" stroke="{mix(c, "#ffffff", .3)}" stroke-width="2.2" stroke-dasharray="6 10" stroke-dashoffset="{-th*1.6:.1f}"/>' for y in range(-134, -44, 12))); [q.ln(d, [(l, y) for y in range(-146, -43, 8)], mix(c, INK, .42), 4, n=2) for l in range(0, 360, 60)]
    visor(d, p, mix(c, INK, .3), -50, 30); clean_shape(d, f"M -106,-54 C -138,-84 -108,-140 {-4+s*8:.1f},-146 C 108,-146 138,-88 106,-54 C 56,-44 -56,-44 -106,-54 Z", c, light=.24, dark=.26, inner=tweed)
    d.add(f'<path d="M -104,-55 C -56,-44 56,-44 104,-55" fill="none" stroke="{INK}" stroke-width="15" stroke-linecap="round"/><path d="M -103,-55 C -56,-44 56,-44 103,-55" fill="none" stroke="{mix(c, INK, .22)}" stroke-width="6.5" stroke-linecap="round"/><circle cx="{s*4:.1f}" cy="-145" r="8" fill="{c}" {ink(4.5)}/></g>')
def h_girl(d, th):
    H = PC.HAIR; R = lambda y: 109 * math.sqrt(max(.004, 1 - ((y + 20) / 115) ** 2)) if y < -20 else 109 - (y + 20) * .13; p = Pr(face_turn(th), R); A = 55
    b = lambda y: A * smooth(-96, -26, y) if y < -26 else A + (y + 26) * .1; low = lambda l: 48 + 20 * smooth(A, A + 50, min(l, 360 - l)) + (3.5 if int(l / 10) % 2 else -1.5)
    ys = [-134, -122, -108, -98] + list(range(-90, 47, 8)); E = [(b(46) + (360 - 2 * b(46)) * k / 40) for k in range(41)]
    def strands(d): [p.ln(d, [(l * (1 if abs(l) > 0 else 1), y) for y in range(-120 if m % 2 else -96, int(low(l % 360)) - 8, 8)], mix(H, INK, .38), 3.4, n=2) for m, l in enumerate(range(int(A) + 13, 360 - int(A) - 6, 15))]; [p.ln(d, [(sg * (4 + (A + 9) * smooth(-120, -20, y)), y) for y in range(-118, -18, 8)], mix(H, INK, .38), 3.4, n=2) for sg in (-1, 1)]
    p.fill(d, [(b(y), y) for y in ys] + [(l, low(l)) for l in E] + [(360 - b(y), y) for y in ys[::-1]], H, .3, .26, strands, 3)
    Pr(th, lambda y: 62).spot(d, 44, -112, lambda d: PC.ribbon(d, 0, 0), -.3, .5)
FRE_L = [(x, y) for x, y in V.FREC]
def h_nell(d, th):
    """auburn hair in a bun under a small straw hat with a plum ribbon"""
    H = "#8A5230"; p = Pr(th, ball); a = face_turn(th) % 360 - 180; k = math.cos(rad(a)); bx = 104 * math.sin(rad(a))
    bun = lambda: clean_shape(d, f"M {bx-31},14 C {bx-33},-26 {bx+33},-26 {bx+31},14 C {bx+33},52 {bx-33},52 {bx-31},14 Z", H, light=.3, dark=.3, inner=lambda d: d.add("".join(f'<path d="{q}" fill="none" stroke="{mix(H, INK, .42)}" stroke-width="3.2"/>' for q in (f"M {bx-24:.1f},22 C {bx-22:.1f},-14 {bx+22:.1f},-14 {bx+20:.1f},14 C {bx+18:.1f},36 {bx-12:.1f},34 {bx-10:.1f},16 C {bx-8:.1f},4 {bx+8:.1f},4 {bx+7:.1f},15", f"M {bx-16:.1f},38 Q {bx+8:.1f},44 {bx+24:.1f},26"))))
    if -.5 < k <= .05: bun()
    short_hair(d, p, H, 56)
    if k > .05: bun()
    c = "#E8C376"; weave = lambda d: d.add("".join(f'<path d="M -150,{y} Q 0,{y+16} 150,{y}" fill="none" stroke="{mix(c, INK, .26)}" stroke-width="2.4" stroke-dasharray="8 5" stroke-dashoffset="{-th*1.5:.1f}"/>' for y in range(-150, -30, 9)))
    clean_shape(d, "M -138,-66 C -140,-92 -90,-100 0,-100 C 90,-100 140,-92 138,-66 C 132,-48 70,-42 0,-42 C -70,-42 -132,-48 -138,-66 Z", c, light=.24, dark=.26, inner=weave)
    clean_shape(d, "M -82,-74 C -86,-118 -70,-142 0,-144 C 70,-142 86,-118 82,-74 C 50,-62 -50,-62 -82,-74 Z", c, light=.3, dark=.22, inner=weave); clean_shape(d, "M -83,-98 C -40,-86 40,-86 83,-98 L 82,-74 C 46,-62 -46,-62 -82,-74 Z", "#6A3E6E", light=.2, dark=.24)
    q = Pr(th, lambda y: 82)
    q.spot(d, 62, -82, lambda d: d.add("".join(f'<ellipse cx="{12*math.cos(i*1.256):.1f}" cy="{12*math.sin(i*1.256):.1f}" rx="10" ry="10" fill="#F4E6EE" {ink(4)}/>' for i in range(5)) + f'<circle r="7" fill="#F0B84A" {ink(3.4)}/>'), .05, .4)
def h_docker(d, th): h_boy(d, th, "#5E6678", "#5A4638")
def marks(d, n, th):
    th = face_turn(th)
    m = PC.PUP[n]["marks"]
    if m:
        p = Pr(th, ball); pts, c = (V.FREC, m[1]) if m[0] == "F" else (V.STUB, "#6A5A60"); r = 3.2 if m[0] == "F" else 2.1
        for i, (x, y) in enumerate(pts): p.spot(d, p.lon(x, y), y, lambda d: d.add(f'<ellipse rx="{r*(1.25 if i%2 else .8):.1f}" ry="{r*(.8 if i%3 else 1.1):.1f}" fill="{c}" opacity=".95"/>'), .5)
def h_night(d, th):
    """a striped nightcap: the end flops over to one side and has a bobble"""
    p = Pr(th, ball); short_hair(d, p, "#6B4630"); c, r = "#FBF3EA", "#D8404E"; a = th - 82; tx, front = 116 * math.sin(rad(a)), math.cos(rad(a)) > -.25
    def tail():
        clean_shape(d, f"M {-30 if tx < 0 else 30},-150 C {tx*.75:.1f},-158 {tx*1.18:.1f},-120 {tx*1.12:.1f},-34 L {tx*.94:.1f},-36 C {tx*.9:.1f},-80 {tx*.62:.1f},-96 {8 if tx < 0 else -8},-104 Z", c, light=.12, dark=.24, inner=lambda d: d.add("".join(f'<path d="M {tx*(.3+k*.2):.1f},{-166+k*k*7} L {tx*(.18+k*.2):.1f},{-84+k*k*4}" stroke="{r}" stroke-width="11"/>' for k in range(1, 4)) + f'<path d="M {tx*.8:.1f},-62 L {tx*1.25:.1f},-62" stroke="{r}" stroke-width="11"/>'))
        clean_shape(d, f"M {tx*1.03-19:.1f},-22 C {tx*1.03-20:.1f},-48 {tx*1.03+20:.1f},-48 {tx*1.03+19:.1f},-22 C {tx*1.03+20:.1f},4 {tx*1.03-20:.1f},4 {tx*1.03-19:.1f},-22 Z", "#FFFDF8", light=.1, dark=.2)
    if not front:   # gone round the back: only what sticks out past the head is seen
        k = d.clip('<path clip-rule="evenodd" d="M -400,-400 H 400 V 400 H -400 Z M -108,0 A 108,108 0 1 0 108,0 A 108,108 0 1 0 -108,0 Z"/>'); d.add(f'<g clip-path="url(#{k})">'); tail(); d.add("</g>")
    q = Pr(th, lambda y: 108 * math.sqrt(max(.01, 1 - ((y + 50) / 112) ** 2)) if y < -50 else 108)
    clean_shape(d, "M -106,-54 C -112,-112 -70,-158 0,-160 C 70,-158 112,-112 106,-54 C 56,-40 -56,-40 -106,-54 Z", c, light=.1, dark=.22, inner=lambda d: [q.ln(d, [(l, y) for y in range(-158, -40, 8)], r, 11, n=2) for l in range(0, 360, 30)])
    clean_shape(d, "M -110,-76 C -50,-60 50,-60 110,-76 L 108,-46 C 50,-30 -50,-30 -108,-46 Z", "#FFFDF8", light=.08, dark=.2, inner=lambda d: [q.ln(d, [(l, -70), (l + 3, -38)], "#CFC6D2", 3, n=2) for l in range(0, 360, 10)])
    if front: tail()
HEAD = {"nightb": h_night, "captain": h_captain, "salt": h_dixie("#B9622C"), "stoker": h_dixie("#3A2C26"), "alfie": h_boy, "ruth": h_girl, "nell": h_nell, "docker": h_docker}
# ---------------------------------------------------------------- clothes: fit(th, w) gives the drawing V.draw wants
def Rt(w, top, bot): return lambda y: PC.half(max(0, min(1, (y - top) / (bot + 6 - top))), *w) * 1.03
def f_coat(th, w):
    def f(d, top, bot):
        p = Pr(th, Rt(w, top, bot)); top += 14; lt, dk = mix(NAVY, "#ffffff", .12), mix(NAVY, INK, .3); F, B = p.front, lambda P: p.front(P, True)
        p.ln(d, F([(3, top + 80), (4, bot + 10)])); p.ln(d, [(180, top + 30), (180, bot + 10)]); [p.ln(d, [(l, top + 60), (l, bot + 10)], mix(NAVY, INK, .45), 3.4) for l in (-96, 96)]
        p.fill(d, F([(-30, top - 10), (30, top - 10), (0, top + 76)]), "#FBF8F0", .05, .1); p.fill(d, F([(-9, top + 12), (9, top + 12), (11, top + 58), (0, top + 72), (-11, top + 58)]), "#2B2636", .1, .1)
        p.fill(d, [(58, top - 14), (302, top - 14), (304, top + 26), (180, top + 40), (56, top + 26)], lt, .22, .28)
        for s in (-1, 1):
            p.fill(d, F([(s * 22, top - 12), (s * 62, top - 8), (s * 60, top + 34), (s * 46, top + 38), (s * 50, top + 54), (0, top + 92), (s * 1, top + 74)][::s]), lt, .22, .26)
            for y in (top + 112, top + 150, top + 188): p.spot(d, p.lon(s * 27, y), y, lambda d: PC.btn(d, 0, 0))
            p.fill(d, F([(s * 46, top + 204), (s * 80, top + 200), (s * 80, top + 216), (s * 46, top + 221)][::s]), lt, .1, .1)
        [p.ln(d, F([(a, top + 88), (b, top + 88)]), c, wd, n=2) for a, b, c, wd in ((38, 72, INK, 17), (40, 70, "#C8352B", 8.5), (52, 58, "#F3E04A", 8.5))]
        p.fill(d, [(132, top + 158), (228, top + 158), (228, top + 184), (132, top + 184)], dk, .2, .25); [p.spot(d, l, top + 171, lambda d: PC.btn(d, 0, 0)) for l in (143, 217)]
    return f
def f_sailor(th, w):
    def f(d, top, bot):
        p = Pr(th, Rt(w, top, bot)); top += 12; lt, dk = mix(NAVY, "#ffffff", .16), mix(NAVY, INK, .3); F = p.front
        K = [(0, 88), (24, 64), (58, 50), (88, 54), (104, 72), (116, 106), (126, 114), (180, 120)]; e = lambda u: [(a, top + y - u) for a, y in K]
        for s in (-1, 1): [p.ln(d, [(s * 122, top + 128), (s * 134, top + 176)], mix(NAVY, INK, .4), 7), p.ln(d, [(s * 88, top + 100), (s * 88, bot - 48)], mix(NAVY, INK, .42), 3.4)]
        d.add(f'<path d="M -190,{bot-44} Q 0,{bot-34} 190,{bot-44} L 190,{bot+30} L -190,{bot+30} Z" fill="{dk}" {ink(5)}/>'); [p.ln(d, [(l, bot - 36), (l, bot + 10)], INK, 4) for l in (0, 180)]
        def stripes(d):
            for s in (-1, 1): [p.ln(d, [(s * (6 + a * .967), y) for a, y in e(u)], WH, 3.6, n=4) for u in (9, 18)]
        p.ring(d, e(0), top - 20, lt, .18, .26, stripes)
        p.fill(d, F([(-30, top - 12), (30, top - 12), (0, top + 62)]), WH, .05, .1); [p.ln(d, F([(-x, top + y), (x, top + y)]), "#4D78B4", 6) for x, y in ((19, 12), (11, 29))]
        for s in (-1, 1): p.fill(d, F([(s * 1, top + 86), (s * 12, top + 82), (s * 20, top + 148), (s * 5, top + 156)][::s]), "#2B2636", .1, .1)
        p.spot(d, 0, top + 85, lambda d: d.add(f'<rect x="-13" y="-11" width="26" height="22" rx="6" fill="#2B2636" {ink(4.5)}/><path d="M -5,-4 L 6,-4" stroke="#6C6684" stroke-width="3" stroke-linecap="round"/>'))
        p.fill(d, F([(38, top + 112), (70, top + 109), (70, top + 141), (38, top + 145)]), mix(NAVY, INK, .12), .1, .1)
    return f
def f_woolly(th, w):
    def f(d, top, bot):
        g, y0 = "#4F9A6C", "#F0AE3C"; p = Pr(th, Rt(w, top, bot)); F = p.front
        for y in range(top + 40, bot - 50, 15): d.add(f'<path d="M -150,{y} Q 0,{y+8} 150,{y}" fill="none" stroke="{mix(g, INK, .24)}" stroke-width="3" stroke-dasharray="9 7" stroke-dashoffset="{-th*1.2:.1f}"/>')
        d.add(f'<path d="M -190,{bot-52} Q 0,{bot-42} 190,{bot-52} L 190,{bot+30} L -190,{bot+30} Z" fill="#7A5D48"/>'); line(d, f"M -190,{bot-54} Q 0,{bot-44} 190,{bot-54}", mix(g, INK, .16), 14, 6); [p.ln(d, [(l, bot - 38), (l, bot + 10)]) for l in (0, 180)]
        p.fill(d, F([(26, top + 112), (58, top + 109), (60, top + 140), (27, top + 143)]), "#C98F52", .1, .1)
        for x, y, a, b in ((22, 120, 9, 0), (22, 132, 9, 0), (54, 118, 9, 0), (55, 130, 9, 0), (36, 106, 0, 9), (48, 105, 0, 9), (37, 136, 0, 9), (49, 135, 0, 9)): p.ln(d, F([(x, top + y), (x + a, top + y + b)]), "#FFF3D8", 3, n=2)
        top += 24; p.fill(d, F([(-44, top + 14), (-14, top + 18), (-18, top + 104), (-48, top + 98)]), y0, .2, .2); [p.ln(d, F([(-45 - k, top + 56 + 24 * k), (-17 - k, top + 60 + 24 * k)]), WH, 7) for k in (0, 1)]; [p.ln(d, F([(x, top + 103), (x - 1, top + 114)]), y0, 4.4) for x in (-45, -37, -29, -21)]
        clean_shape(d, f"M -110,{top-30} L 110,{top-30} L 100,{top+18} Q 0,{top+42} -100,{top+18} Z", y0, light=.2, dark=.24, inner=lambda d: [p.ln(d, [(l, top - 26), (l + 10, top + 34)], WH, 8) for l in range(-160, 200, 40)])
    return f
def f_gown(th, w):
    def f(d, top, bot):
        p = Pr(th, Rt(w, top, bot)); top += 20; F = p.front; fl = lambda d: d.add('<path d="M 0,-5 L 0,5 M -5,0 L 5,0" stroke="#D8506A" stroke-width="5.4" stroke-linecap="round"/><circle r="2.2" fill="#F6D06A"/>')
        for i, y in enumerate(range(top + 50, bot - 30, 34)): [p.spot(d, l, y, fl, .2, .5) for l in range(30 + (i % 2) * 18, 340, 36)]
        p.ln(d, [(0, top + 40), (0, top + 156)], INK, 4); [p.spot(d, 0, y, lambda d: d.add(f'<circle r="6.4" fill="#FFFDF8" {ink(3.6)}/>')) for y in (top + 70, top + 100, top + 130)]
        d.add(f'<path d="M -190,{bot-28} Q 0,{bot-18} 190,{bot-28} L 190,{bot+30} L -190,{bot+30} Z" fill="#FFFAF2" {ink(4.5)}/>'); [p.ln(d, [(l, bot - 20), (l, bot + 4)], "#CDBDB4", 3) for l in range(0, 360, 14)]
        lo = [(4, 12), (16, 32), (34, 40), (54, 34), (70, 22), (100, 20), (180, 26)]
        p.fill(d, [(a, top + y) for a, y in lo] + [(360 - a, top + y) for a, y in lo[::-1][1:]] + [(356, top - 24), (4, top - 24)], "#FFFAF2", .1, .16)
        for s in (-1, 1): p.fill(d, F([(0, top + 20), (s * 24, top + 8), (s * 24, top + 34)][::s]), "#D8403A", .1, .1)
        p.spot(d, 0, top + 21, lambda d: d.add(f'<circle r="6.5" fill="#EE625A" {ink(4)}/>'))
    return f
def f_lady(th, w):
    """a long wine-red coat with a cream knitted shawl crossed in front"""
    def f(d, top, bot):
        c = "#A8485A"; p = Pr(th, Rt(w, top, bot)); F = p.front; s = "#F1E4CC"
        for l in (-128, -84, -40, 44, 88, 132, 176): p.ln(d, [(l * .94, top + 120), (l, bot + 10)], mix(c, INK, .4), 3.6)
        p.ln(d, [(4, top + 90), (4, bot + 10)], INK, 4.4); [p.spot(d, -7, y, lambda d: d.add(f'<circle r="7" fill="#4A2A3A" {ink(3.6)}/><circle cx="-2" cy="-2" r="2" fill="#D8A8B4"/>')) for y in (top + 122, top + 156, top + 190)]
        [p.fill(d, [(g * 34, top + 160), (g * 70, top + 158), (g * 70, top + 172), (g * 34, top + 175)][::g], mix(c, INK, .18), .1, .1) for g in (-1, 1)]
        K = [(0, 104), (22, 84), (50, 74), (84, 78), (120, 92), (150, 116), (180, 134)]; knit = lambda d: [p.ln(d, [(l, top - 20), (l + 14, top + 140)], mix(s, INK, .24), 3, "7 6") for l in range(-180, 180, 17)]
        p.ring(d, [(a, top + y) for a, y in K], top - 20, s, .12, .24, knit)
        for l in range(-176, 180, 9): y = [b + (e - b) * ((abs(l) - a) / (g - a)) for (a, b), (g, e) in zip(K, K[1:]) if a <= abs(l) <= g][0]; p.ln(d, [(l, top + y), (l + 1, top + y + 13)], mix(s, INK, .1), 4)
        p.ln(d, [(-26, top + 10), (0, top + 62), (14, top + 96)], INK, 4.4); p.spot(d, -2, top + 58, lambda d: d.add(f'<circle r="10" fill="{GOLD}" {ink(4)}/><circle r="4" fill="#4E9A8C"/>'))
    return f
def f_docker(th, w):
    """rolled shirt, slate waistcoat, red neckerchief, leather apron"""
    def f(d, top, bot):
        p = Pr(th, Rt(w, top, bot)); F = p.front; v = "#5A6880"; le = "#A06C42"
        d.add(f'<path d="M -190,{bot-26} Q 0,{bot-16} 190,{bot-26} L 190,{bot+30} L -190,{bot+30} Z" fill="#4A4654" {ink(4.5)}/>')
        [p.ln(d, [(l, top), (l, bot - 30)], mix(v, INK, .24), 2.6, "3 7") for l in range(-170, 180, 14)]; [p.ln(d, [(l, top + 60), (l, bot - 30)], mix(v, INK, .5), 3.6) for l in (-100, 100, 180)]
        p.fill(d, [(-34, top - 16), (34, top - 16), (4, top + 118), (-4, top + 118)], "#F6EEDC", .05, .14, lambda d: [p.ln(d, [(l, top - 10), (l, top + 120)], mix("#F1E6D2", "#5A78A8", .5), 3) for l in range(-26, 34, 10)])
        p.ln(d, [(140, top + 150), (220, top + 150)], INK, 15, n=3); p.ln(d, [(140, top + 150), (220, top + 150)], mix(v, "#ffffff", .1), 8, n=3); p.spot(d, 180, top + 150, lambda d: d.add(f'<rect x="-10" y="-9" width="20" height="18" rx="3" fill="none" stroke="{SILVER}" stroke-width="4.4"/>'))
        p.fill(d, [(-62, top + 128), (62, top + 128), (74, bot - 4), (-74, bot - 4)], le, .2, .28, lambda d: [p.ln(d, [(-54, top + 140), (54, top + 140)], "#F0D0A0", 2.8, "7 6"), p.ln(d, [(-24, top + 172), (24, top + 172)], mix(le, INK, .4), 4)])
        p.ln(d, [(l, top + 131) for l in range(62, 299, 12)], INK, 13, n=1); p.ln(d, [(l, top + 131) for l in range(62, 299, 12)], mix(le, INK, .2), 6, n=1)
        p.fill(d, [(-92, top - 18), (92, top - 18), (60, top + 16), (0, top + 58), (-60, top + 16)], "#D2483C", .2, .24, lambda d: [p.spot(d, l, y, lambda d: d.add('<circle r="4" fill="#FBEFD8"/>')) for l, y in ((-40, top + 6), (-14, top + 14), (14, top + 10), (40, top + 4), (0, top + 34))])
        p.fill(d, [(92, top - 18), (268, top - 18), (262, top + 14), (98, top + 14)], "#D2483C", .1, .2)
    return f
FIT = {"nell": f_lady, "docker": f_docker, "captain": f_coat, "salt": f_sailor, "stoker": f_sailor, "alfie": f_woolly, "ruth": f_gown, "nightb": f_gown}
STEP = 15
def worn(fit, th, w):
    """cloth that has been worn: soft folds rising from the hem and out of the elbows' reach, with a stroke of light beside each"""
    def f(d, top, bot):
        fit(d, top, bot); p = Pr(th, Rt(w, top, bot)); h = bot - top
        for op, c, wd, dx in ((.42, INK, 5.2, 0), (.5, "#ffffff", 3, 5)):
            d.add(f'<g opacity="{op}">')
            for l, a, b, s in ((-64, .30, .06, 7), (-40, .16, .05, -4), (36, .22, .05, 5), (72, .34, .07, -8), (112, .2, .05, 6), (150, .28, .06, -6), (200, .24, .05, 6), (246, .32, .06, -7)): p.ln(d, [(l + dx, bot - h * b), (l + dx + s * .4, bot - h * (a + b) * .5), (l + dx + s, bot - h * a)], c, wd)
            d.add('</g>')
        b = w[1] / 2   # a few pencil strokes in the dark (the roundness itself is painted in road_puppet.soft_lit)
        d.add(f'<g opacity=".5" stroke="{INK}" stroke-width="3" stroke-linecap="round" fill="none">' + "".join(f'<path d="M {b*(.62+.07*i):.0f},{bot-h*(.2+.055*i):.0f} l {-9-i},{13+i}"/>' for i in range(5)) + "".join(f'<path d="M {-b*(.7-.06*i):.0f},{bot-h*(.17-.02*i):.0f} l 8,11"/>' for i in range(3)) + '</g>')
        d.add('<g opacity=".5">')
        for l, y in ((-66, .40), (-59, .43), (58, .62), (65, .65), (128, .45), (214, .4)): p.ln(d, [(l, top + h * y), (l + 9, top + h * (y - .085))], "#ffffff", 3.6)
        d.add('</g>')
    return f
def frames(n, doc, add, TB, HB):
    q = PC.PUP[n]
    for th in range(0, 360, STEP):
        k = f"{n}_t{th}"; V.P[k] = dict(q, fit=worn(FIT[n](th, q["w"]), th, q["w"])); add(f"torso_{th}", V.draw(k, torso=True), TB, (0, 0)); d = doc(f"{n}h{th}", HB); marks(d, n, th); d.add(f'<g transform="translate(0,{0 if n in ("ruth", "nightb") else -9}) scale(1.0)">'); HEAD[n](d, th); d.add('</g>'); add(f"hat_{th}", d, HB, (0, 75))
        if n == "salt": d = doc(f"{n}r{th}", HB); marks(d, n, th); mop(d, th, "#B9622C"); add(f"hair_{th}", d, HB, (0, 75))   # his hat jumps off his head once: the hair that was under it
    if n == "salt": d = doc(f"{n}cap", HB); d.add('<g transform="translate(0,-9)">'); h_dixie(None)(d, 0); d.add("</g>"); add("cap", d, HB, (0, 75))
