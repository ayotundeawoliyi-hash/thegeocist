"""Riders and animals for the drive-left short (1500x1000, hooves/feet at y=955, facing RIGHT; flip the card to face left).
Same ink style as the people: flat colours + soft gradient shading + thick plum outline.
knight1_ride_{a,b}_{smirk,suspicious}, knight2_ride_{a,b}_{smirk,suspicious}, wagoner_ride_{a,b}_{content,smirk}, horse_{a,b}, kangaroo_{a,b}"""
import math, random
import make_characters as M
import drive_parts as P
from make_characters import INK, mix, poly, catmull, ink_ring, stroke

CW, CH, FOOT = 1500, 1000, 955
_uid = [0]
def uid(p="a"):
    _uid[0] += 1
    return f"{p}{_uid[0]}"

def area(pts):
    return 0.5*sum(pts[i][0]*pts[(i+1) % len(pts)][1] - pts[(i+1) % len(pts)][0]*pts[i][1] for i in range(len(pts)))

def cw(pts):
    return pts if area(pts) > 0 else pts[::-1]

def spline(pts, per=10):
    """open Catmull-Rom through pts"""
    q = [pts[0]] + pts + [pts[-1]]; out = []
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = q[i-1], q[i], q[i+1], q[i+2]
        for k in range(per):
            t = k/per; t2, t3 = t*t, t*t*t
            out.append(tuple(0.5*((2*p1[j]) + (-p0[j]+p2[j])*t + (2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2 + (-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3) for j in (0, 1)))
    out.append(pts[-1])
    return out

def shaded(pts, col, ink=9.0, light=0.18, dark=0.30, shadow=None, extra=""):
    """closed shape: diagonal gradient fill, soft lower-right shadow, variable-width ink ring"""
    pts = cw(catmull(pts, 8))
    gid, cid = uid("g"), uid("c")
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    out = (f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0.6" y2="1">'
           f'<stop offset="0" stop-color="{mix(col, "#fff4dc", light)}"/><stop offset="0.55" stop-color="{col}"/>'
           f'<stop offset="1" stop-color="{mix(col, "#1b1030", dark)}"/></linearGradient></defs>')
    out += f'<path d="{poly(pts)}" fill="url(#{gid})"/>'
    out += f'<clipPath id="{cid}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{cid})">'
    out += f'<ellipse cx="{(x0+x1)/2 + (x1-x0)*0.15:.1f}" cy="{y1 + (y1-y0)*0.15:.1f}" rx="{(x1-x0)*0.62:.1f}" ry="{(y1-y0)*0.42:.1f}" fill="#1b1030" opacity="{0.16 if shadow is None else shadow}"/>'
    out += extra + '</g>'
    out += ink_ring(pts, ink, 0.45)
    return out, pts, cid

def tube(spine, widths, col, ink=7.0, per=8):
    """a tapered limb along a spine with per-point widths (outline + fill)"""
    sp = spline(spine, per)
    n = len(sp); W = []
    for i in range(n):
        u = i/(n-1)*(len(widths)-1); k = min(int(u), len(widths)-2); t = u - k
        W.append(widths[k]*(1-t) + widths[k+1]*t)
    L, R = [], []
    for i in range(n):
        a, b = sp[max(0, i-1)], sp[min(n-1, i+1)]
        dx, dy = b[0]-a[0], b[1]-a[1]; d = math.hypot(dx, dy) or 1
        nx, ny = -dy/d, dx/d
        L.append((sp[i][0] + nx*W[i]/2, sp[i][1] + ny*W[i]/2)); R.append((sp[i][0] - nx*W[i]/2, sp[i][1] - ny*W[i]/2))
    shape = L + R[::-1]
    return (f'<path d="{poly(shape)}" fill="{col}" stroke="{INK}" stroke-width="{ink:.1f}" stroke-linejoin="round"/>'
            f'<path d="{poly(shape)}" fill="none" stroke="{mix(col, "#fff4dc", 0.18)}" stroke-width="0" />'), sp

def hoof(fx, fy, hx, hy, col="#3a3236", w=44, h=34, feather=None):
    """hoof at the end of a leg (fetlock -> hoof direction)"""
    dx, dy = hx - fx, hy - fy; d = math.hypot(dx, dy) or 1; ux, uy = dx/d, dy/d; nx, ny = -uy, ux
    tx, ty = hx - ux*h*0.35, hy - uy*h*0.35
    pts = [(tx + nx*w*0.40, ty + ny*w*0.40), (tx + ux*h + nx*w*0.56, ty + uy*h + ny*w*0.56),
           (tx + ux*h - nx*w*0.50, ty + uy*h - ny*w*0.50), (tx - nx*w*0.40, ty - ny*w*0.40)]
    out = ""
    if feather:   # draft-horse feathering: a fluffy cuff over the hoof top
        fl = []
        for i in range(18):
            a = i/18*2*math.pi
            r = (30 if i % 2 else 24)
            fl.append((tx + ux*6 + math.cos(a)*r*1.05, ty + uy*6 + math.sin(a)*r*0.75))
        out += f'<path d="{poly(cw(fl))}" fill="{feather}"/>' + ink_ring(cw(fl), 5, 0.3)
    out += f'<path d="{poly(pts)}" fill="{col}" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
    out += f'<path d="M {pts[1][0]:.1f} {pts[1][1]:.1f} L {pts[2][0]:.1f} {pts[2][1]:.1f}" stroke="{mix(col, INK, 0.5)}" stroke-width="7"/>'
    return out

# ---------------- horse geometry (facing right) ----------------
BODY = [(840, 440), (930, 455), (985, 510), (992, 585), (935, 650), (800, 670), (640, 672), (522, 650), (455, 592), (442, 510), (478, 455), (560, 428), (700, 446)]
NECK = [(830, 470), (860, 410), (920, 330), (990, 268), (1050, 232), (1095, 250), (1104, 300), (1064, 362), (1024, 432), (998, 512), (960, 545), (880, 525)]
HEAD = [(1040, 242), (1090, 215), (1142, 236), (1200, 288), (1250, 345), (1264, 383), (1246, 410), (1202, 406), (1150, 382), (1100, 342), (1058, 300)]
MOUTH = (1220, 402)

# leg spines: [top, joint, fetlock, hoof]; frames: stand, gallop a (extended), gallop b (gathered), walk a/b
LEGS = {
    "stand": {"nf": [(905, 600), (912, 790), (916, 892), (924, 925)], "ff": [(865, 600), (872, 790), (874, 892), (880, 925)],
              "nh": [(560, 600), (515, 785), (530, 892), (540, 925)], "fh": [(600, 600), (560, 785), (574, 892), (584, 925)]},
    "gal_a": {"nf": [(912, 600), (1000, 735), (1072, 790), (1108, 800)], "ff": [(870, 600), (884, 785), (884, 892), (888, 925)],
              "nh": [(548, 610), (452, 742), (396, 822), (370, 842)], "fh": [(598, 605), (548, 770), (528, 880), (526, 916)]},
    "gal_b": {"nf": [(905, 600), (975, 690), (935, 770), (905, 790)], "ff": [(868, 600), (868, 790), (858, 892), (860, 925)],
              "nh": [(570, 610), (640, 760), (690, 880), (706, 925)], "fh": [(604, 605), (650, 742), (690, 818), (712, 842)]},
    "walk_a": {"nf": [(905, 600), (950, 770), (962, 860), (975, 885)], "ff": [(865, 600), (860, 790), (850, 892), (852, 925)],
               "nh": [(560, 600), (500, 785), (500, 892), (504, 925)], "fh": [(600, 600), (610, 770), (640, 860), (654, 888)]},
    "walk_b": {"nf": [(905, 600), (895, 790), (884, 892), (886, 925)], "ff": [(865, 600), (905, 770), (920, 860), (932, 885)],
               "nh": [(560, 600), (560, 770), (594, 860), (606, 888)], "fh": [(600, 600), (555, 785), (550, 892), (554, 925)]},
}
LEG_W = {"f": [60, 34, 30, 28], "h": [80, 40, 30, 28]}

def leg(spine, col, kind, feather=None):
    t, sp = tube(spine, LEG_W[kind], col)
    out = t
    # knee / hock knob
    jx, jy = spine[1]
    out += f'<ellipse cx="{jx:.1f}" cy="{jy:.1f}" rx="{20 if kind == "f" else 22}" ry="{18}" fill="{col}" stroke="{INK}" stroke-width="6"/>'
    out += t.replace('stroke-width="7.0"', 'stroke-width="0"')   # cover the knob's inner ring
    out += hoof(spine[2][0], spine[2][1], spine[3][0], spine[3][1], feather=feather)
    return out

def mane_shape(col, crest):
    """jagged mane band along the crest line (poll -> withers)"""
    out_pts, in_pts = [], []
    n = len(crest)
    for i, (x, y) in enumerate(crest):
        a, b = crest[max(0, i-1)], crest[min(n-1, i+1)]
        dx, dy = b[0]-a[0], b[1]-a[1]; d = math.hypot(dx, dy) or 1
        nx, ny = dy/d, -dx/d          # left of the direction poll->withers = up/back side
        r = (34 if i % 2 else 18) * (0.6 + 0.4*math.sin(math.pi*i/(n-1)))
        out_pts.append((x - nx*r, y - ny*r)); in_pts.append((x + nx*14, y + ny*14))
    return cw(out_pts + in_pts[::-1])

def horse(frame, col, mane, rider_layer="", caparison=None, harness=False, feather=None, blaze=False, dapple=False, tail_flow=0.0):
    """returns svg body for a horse (and a rider layer drawn between body and head)"""
    L = LEGS[frame]
    far = mix(col, INK, 0.30)
    out = ""
    out += f'<ellipse cx="740" cy="{FOOT+2}" rx="330" ry="16" fill="#2a1d3a" opacity="0.10"/><ellipse cx="740" cy="{FOOT}" rx="240" ry="9" fill="#2a1d3a" opacity="0.18"/>'
    out += leg(L["ff"], far, "f", feather and mix(feather, INK, 0.2)) + leg(L["fh"], far, "h", feather and mix(feather, INK, 0.2))
    # tail
    tx = tail_flow
    tail = [(478, 470), (440, 486), (405 - 60*tx, 560 - 40*tx), (380 - 130*tx, 660 - 110*tx), (392 - 170*tx, 760 - 190*tx), (418 - 120*tx, 712 - 150*tx),
            (430 - 70*tx, 640 - 90*tx), (452 - 30*tx, 560 - 40*tx), (480, 505)]
    ts, tp, tcid = shaded(tail, mane, 8)
    out += ts
    for k in range(4):
        out += stroke(f"M {455 - k*6:.1f} {500 + k*8:.1f} Q {420 - 70*tx - k*8:.1f} {600 - 60*tx:.1f} {400 - 150*tx - k*3:.1f} {730 - 170*tx - k*10:.1f}", 1, 3, mix(mane, INK, 0.5))
    # body
    extra = ""
    if dapple:
        rnd = random.Random(3)
        for _ in range(26):
            x, y = rnd.uniform(470, 980), rnd.uniform(450, 640)
            extra += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.uniform(9, 17):.0f}" fill="{mix(col, "#ffffff", 0.35)}" opacity="0.55"/>'
    extra += f'<ellipse cx="700" cy="470" rx="230" ry="26" fill="{mix(col, "#fff4dc", 0.30)}" opacity="0.5"/>'
    bs, bp, bcid = shaded(BODY, col, 10, extra=extra)
    out += bs
    out += leg(L["nf"], col, "f", feather) + leg(L["nh"], col, "h", feather)
    # neck + harness collar
    ns, npts, ncid = shaded(NECK, col, 9)
    out += ns
    if caparison: out += caparison
    if harness: out += harness_back()
    out += rider_layer
    # mane (crest from poll to withers) + head
    crest = spline([(1055, 236), (1000, 262), (940, 310), (890, 370), (858, 430), (840, 470)], 4)
    mp = mane_shape(mane, crest)
    out += f'<path d="{poly(mp)}" fill="{mane}"/>' + ink_ring(mp, 7, 0.35)
    for i in range(0, len(crest) - 2, 3):
        x, y = crest[i]
        out += stroke(f"M {x:.1f} {y:.1f} q {-18:.1f} {6:.1f} {-26:.1f} {22:.1f}", 1, 3, mix(mane, INK, 0.45))
    # ears
    for (bx, by, tipx, tipy, ex2, ey2, c2) in ((1058, 238, 1046, 172, 1080, 232, mix(col, INK, 0.3)), (1086, 226, 1090, 160, 1114, 228, col)):
        ear = cw(catmull([(bx, by), (tipx, tipy), (ex2, ey2)], 6))
        out += f'<path d="{poly(ear)}" fill="{c2}"/>' + ink_ring(ear, 6, 0.3)
        out += f'<path d="M {bx + 8:.1f} {by - 6:.1f} Q {tipx + 4:.1f} {tipy + 20:.1f} {ex2 - 6:.1f} {ey2 - 4:.1f}" fill="{mix(col, "#f2c6b6", 0.5)}" opacity="0.7"/>'
    hextra = f'<ellipse cx="1240" cy="385" rx="44" ry="36" fill="{mix(col, INK, 0.25)}" opacity="0.65"/>'
    if blaze:
        hextra += f'<path d="M 1092 230 Q 1120 240 1140 262 Q 1210 320 1248 372 L 1232 392 Q 1190 340 1130 290 Q 1100 262 1086 236 Z" fill="#f4f1ea"/>'
    hs, hpts, hcid = shaded(HEAD, col, 9, extra=hextra)
    out += hs
    # forelock
    fl = cw(catmull([(1078, 222), (1112, 214), (1128, 246), (1112, 266), (1098, 248), (1084, 260), (1070, 240)], 6))
    out += f'<path d="{poly(fl)}" fill="{mane}"/>' + ink_ring(fl, 5, 0.3)
    # eye, nostril, mouth
    out += f'<ellipse cx="1150" cy="281" rx="10" ry="12.5" fill="{P.DARK}"/>'
    out += M.tapered((1132, 262), (1150, 254), (1170, 262), 6, 1)
    out += f'<path d="M 1236 360 q 12 -2 14 12 q -8 4 -14 -2" fill="{P.DARK}"/>'
    out += stroke("M 1250 398 Q 1232 402 1214 396", 1, 4.5, P.DARK)
    # bridle
    br = "#3a2418"
    for d in ("M 1110 248 Q 1118 320 1196 392", "M 1100 330 Q 1170 330 1228 340", "M 1084 232 Q 1112 228 1136 236"):
        out += stroke(d, 1, 11, INK) + stroke(d, 1, 6, br)
    out += f'<circle cx="{MOUTH[0]}" cy="{MOUTH[1] - 6}" r="9" fill="#c9cfd8" stroke="{INK}" stroke-width="4"/>'
    if harness:
        out += harness_front()
    return out

def harness_back():
    """draft harness: traces running back to the (off-card) wagon, belly band, breeching, back pad"""
    lea, D = "#3a2418", "#24160e"
    out = ""
    for d, w in (("M 960 520 Q 760 540 600 560 L 0 585", 15), ("M 470 520 Q 520 600 600 640", 13), ("M 845 450 L 840 668", 16)):
        out += stroke(d, 1, w + 8, INK) + stroke(d, 1, w, lea)
    out += f'<path d="M 470 520 Q 455 560 470 600" stroke="{INK}" stroke-width="22" fill="none"/><path d="M 470 520 Q 455 560 470 600" stroke="{lea}" stroke-width="14" fill="none"/>'
    for x in (700, 560, 300, 120):
        out += f'<rect x="{x - 9}" y="{554 if x > 600 else 566 + (600 - x)*0.04:.0f}" width="18" height="16" rx="3" fill="#e2b84a" stroke="{INK}" stroke-width="3"/>'
    pad = cw(catmull([(780, 438), (900, 446), (905, 500), (860, 515), (790, 508), (770, 470)], 6))
    out += f'<path d="{poly(pad)}" fill="{lea}"/>' + ink_ring(pad, 6, 0.3)
    out += f'<circle cx="840" cy="470" r="9" fill="#e2b84a" stroke="{INK}" stroke-width="3"/>'
    return out

def harness_front():
    """heavy padded collar with brass hames around the neck base + blinkers"""
    lea = "#3a2418"
    col = cw(catmull([(905, 400), (965, 360), (1000, 400), (1030, 470), (1030, 540), (990, 560), (975, 520), (958, 455), (930, 420), (900, 430)], 8))
    out = f'<path d="{poly(col)}" fill="{lea}"/>' + ink_ring(col, 8, 0.4)
    inner = "M 925 410 Q 975 410 1000 470 Q 1012 510 1002 545"
    out += stroke(inner, 1, 16, "#7a4a2a") + stroke(inner, 1, 5, "#a86a3a")
    hames = "M 948 380 Q 1012 410 1022 520"
    out += stroke(hames, 1, 14, INK) + stroke(hames, 1, 8, "#e2b84a")
    for x, y in ((958, 372), (1024, 528)):
        out += f'<circle cx="{x}" cy="{y}" r="9" fill="#e2b84a" stroke="{INK}" stroke-width="3"/>'
    # blinker
    bl = cw([(1124, 258), (1170, 262), (1172, 300), (1128, 300)])
    out += f'<path d="{poly(bl)}" fill="{lea}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
    out += f'<circle cx="1148" cy="280" r="6" fill="#e2b84a" stroke="{INK}" stroke-width="2"/>'
    return out

def caparison(base, trim, emblem="cross", ecol="#c4262e", second=None):
    """a knight's cloth drape over the body with a scalloped hem and a badge"""
    top = [(470, 470), (520, 438), (600, 420), (700, 432), (800, 430), (880, 430), (950, 470), (995, 530)]
    hem_y = 770
    hem = []
    xs = [1000 - k*30 for k in range(19)]
    for i, x in enumerate(xs):
        hem.append((x, hem_y + (16 if i % 2 else 0) - (0 if x > 520 else (520 - x)*0.6)))
    pts = cw(top + [(1005, 620), (1010, hem_y)] + hem + [(450, 640), (448, 540)])
    cid = uid("cp")
    out = f'<path d="{poly(pts)}" fill="{base}"/><clipPath id="{cid}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{cid})">'
    if second:      # quartered pattern
        out += f'<rect x="700" y="400" width="320" height="200" fill="{second}"/><rect x="420" y="600" width="280" height="200" fill="{second}"/>'
    for k in range(7):   # cloth folds
        x = 500 + k*75
        out += f'<path d="M {x} 470 Q {x + 10} 620 {x - 6} 800" stroke="{mix(base, INK, 0.25)}" stroke-width="5" fill="none" opacity="0.55"/>'
    out += f'<path d="M 440 750 L 1020 750 L 1020 800 L 440 800 Z" fill="{trim}"/>'
    out += f'<path d="M 440 742 L 1020 742" stroke="{INK}" stroke-width="4"/>'
    out += f'<ellipse cx="820" cy="720" rx="330" ry="120" fill="#1b1030" opacity="0.14"/>'
    out += f'<ellipse cx="640" cy="470" rx="230" ry="40" fill="#ffffff" opacity="0.18"/></g>'
    out += ink_ring(pts, 9, 0.45)
    # badge on the flank
    bx, by = 585, 640
    shield = cw(catmull([(bx - 52, by - 58), (bx + 52, by - 58), (bx + 50, by + 10), (bx, by + 66), (bx - 50, by + 10)], 6))
    out += f'<path d="{poly(shield)}" fill="{trim if emblem == "lion" else "#f4f1ea"}"/>' + ink_ring(shield, 6, 0.3)
    if emblem == "cross":
        out += f'<rect x="{bx - 11}" y="{by - 48}" width="22" height="100" fill="{ecol}" stroke="{INK}" stroke-width="3"/><rect x="{bx - 40}" y="{by - 18}" width="80" height="22" fill="{ecol}" stroke="{INK}" stroke-width="3"/><rect x="{bx - 9}" y="{by - 16}" width="18" height="18" fill="{ecol}"/>'
    else:
        mane = [(bx + math.cos(a)*(30 if i % 2 else 22), by - 4 + math.sin(a)*(30 if i % 2 else 22)) for i, a in enumerate([k*2*math.pi/22 for k in range(22)])]
        out += f'<path d="{poly(mane)}" fill="#e7a52a" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
        out += f'<circle cx="{bx}" cy="{by - 4}" r="17" fill="{ecol}" stroke="{INK}" stroke-width="3"/>'
        out += f'<circle cx="{bx - 6}" cy="{by - 8}" r="2.8" fill="{INK}"/><circle cx="{bx + 6}" cy="{by - 8}" r="2.8" fill="{INK}"/>'
        out += f'<path d="M {bx - 4} {by + 2} L {bx} {by + 5} L {bx + 4} {by + 2}" stroke="{INK}" stroke-width="2.5" fill="none"/>'
    # chest piece (front drape over the chest) + saddle
    return out

def saddle(col="#6a3e22", hip=(700, 450)):
    hx, hy = hip
    seat = cw(catmull([(hx - 120, hy - 50), (hx - 96, hy - 8), (hx + 60, hy + 4), (hx + 110, hy - 40), (hx + 126, hy - 16), (hx + 90, hy + 28), (hx - 60, hy + 30), (hx - 132, hy - 12)], 6))
    return f'<path d="{poly(seat)}" fill="{col}"/>' + ink_ring(seat, 7, 0.35)

def stirrup(foot, strap_top, col="#c9cfd8"):
    fx, fy = foot
    out = stroke(f"M {strap_top[0]:.1f} {strap_top[1]:.1f} L {fx - 2:.1f} {fy - 18:.1f}", 1, 12, INK) + stroke(f"M {strap_top[0]:.1f} {strap_top[1]:.1f} L {fx - 2:.1f} {fy - 18:.1f}", 1, 6, "#5a3420")
    out += f'<path d="M {fx - 24:.1f} {fy - 18:.1f} L {fx - 26:.1f} {fy + 14:.1f} L {fx + 22:.1f} {fy + 14:.1f} L {fx + 18:.1f} {fy - 18:.1f}" fill="none" stroke="{INK}" stroke-width="11" stroke-linejoin="round"/>'
    out += f'<path d="M {fx - 24:.1f} {fy - 18:.1f} L {fx - 26:.1f} {fy + 14:.1f} L {fx + 22:.1f} {fy + 14:.1f} L {fx + 18:.1f} {fy - 18:.1f}" fill="none" stroke="{col}" stroke-width="5" stroke-linejoin="round"/>'
    return out

# ---------------- riders ----------------
HIP = (690, 452)
def rider_layer(c, s):
    """the rider drawn with make_characters.character in the 'ride' pose, hips on the saddle"""
    W = 200*s; H = 0.93*W
    build = M.BUILDS[c.get("build", "regular")]
    legs = 1.55*H*build["legs"]*c.get("leg_len", 1.0)
    span = legs*0.60
    oy = HIP[1] + span
    cc = dict(c); cc["scale"] = s; cc["legs_pose"] = "ride"
    body = M.character(cc, HIP[0], oy)
    return body, cc

def knight(variant, frame, face):
    mail = "#8d93a0"
    if variant == 1:
        tab, emb, ecol, hcol, mane_c, cap_base, cap_trim, cap_2, dap = "#f4f1ea", "cross", "#c4262e", "#b4b4be", "#e8e6ee", "#f4f1ea", "#c4262e", "#c4262e", True
    else:
        tab, emb, ecol, hcol, mane_c, cap_base, cap_trim, cap_2, dap = "#2f4fb0", "lion", "#f2c230", "#8a5a34", "#2a1d1a", "#2f4fb0", "#f2c230", None, False
    c = dict(id=f"knight{variant}", seed=611 + variant*10, face_dir=1, build="regular", torso=tab, pants=mail,
             torso_extra=P.tabard(tab, emb, ecol, mail), sleeve=mail, sleeve_len=0.78, leg_col=mix(mail, INK, 0.35),
             hat=P.helmet(), behind=P.mail_hood(mail), shoes="#5a5e6a", grain=False,
             arms={"near": ((0.60, 0.26), (0.82, 0.00)), "far": ((0.42, 0.62), (-0.62, 0.52))},
             hold={"near": P.sword(ang=36, L=215), "far": P.reins(MOUTH[0], MOUTH[1] - 6)}, face=P.face(face))
    rl, cc = rider_layer(c, 1.0)
    cp = caparison(cap_base, cap_trim, emb, ecol if variant == 2 else "#c4262e", cap_2)
    foot = foot_of(cc)
    layer = saddle("#6a3e22", HIP) + rl + stirrup(foot, (HIP[0] + 10, HIP[1] + 20))
    fr = "gal_a" if frame == "a" else "gal_b"
    return horse(fr, hcol, mane_c, layer, cp, dapple=dap, tail_flow=0.9)

def foot_of(cc):
    """ankle point of the rider's near leg (from the last character() call)"""
    g = cc["_geo"]
    s, f = g["s"], g["f"]
    legs = 1.55*g["H"]*M.BUILDS[cc.get("build", "regular")]["legs"]
    span = legs*0.60
    _, _, (ax, ay), _, _ = M.leg_geom("ride", True, f, f, g["cx"], g["torso_w"], g["hip_y"], g["hip_y"] + span, legs, span, s)
    return (ax + f*8*s, ay + 10*s)

def wagoner(frame, face):
    c = dict(id="wagoner", seed=651, face_dir=1, build="stocky", torso="#e8d7b4", pants="#5a4a3a",
             torso_extra=P.overall_wagoner(), sleeve="#e8d7b4", sleeve_len=0.45, shoes="#4a3022",
             hat=P.brim_hat("#6a4428", "#2a1a10", "round", curl=0.35, rx_k=0.86, ry_k=0.17, lift=0.44, ch=0.40),
             behind=M.make_behind("cap", "#7a5a3a", 651), face_extra=P.stubble,
             arms={"near": ((0.62, 0.20), (0.74, -0.10)), "far": ((0.42, 0.62), (-0.55, 0.55))},
             hold={"near": P.whip(), "far": P.reins(MOUTH[0], MOUTH[1] - 6)}, face=P.face(face))
    rl, cc = rider_layer(c, 1.0)
    foot = foot_of(cc)
    layer = rl + stirrup(foot, (HIP[0] + 30, HIP[1] + 10), "#8a8f9a")
    fr = "walk_a" if frame == "a" else "walk_b"
    return horse(fr, "#7a4a2a", "#2a1d1a", layer, None, harness=True, feather="#efe6d4", blaze=True, tail_flow=0.15)

def draft_horse(frame):
    fr = "walk_a" if frame == "a" else "walk_b"
    return horse(fr, "#7a4a2a", "#2a1d1a", "", None, harness=True, feather="#efe6d4", blaze=True, tail_flow=0.15)

# ---------------- kangaroo ----------------
def kangaroo(frame):
    col, belly, D = "#c98a4e", "#efd9b4", "#7a4a2a"
    out = f'<ellipse cx="720" cy="{FOOT+2}" rx="260" ry="14" fill="#2a1d3a" opacity="0.10"/><ellipse cx="720" cy="{FOOT}" rx="170" ry="8" fill="#2a1d3a" opacity="0.18"/>'
    if frame == "a":     # crouched, tail on the ground, ready to spring
        tail = [(640, 740), (520, 820), (400, 890), (280, 935), (240, 945), (300, 950), (420, 930), (560, 880), (680, 820)]
        body = [(760, 520), (840, 520), (880, 580), (880, 680), (850, 790), (780, 860), (680, 870), (610, 820), (610, 720), (660, 610)]
        thigh = [(640, 740), (720, 700), (790, 760), (790, 850), (730, 900), (650, 880), (620, 810)]
        foot = [(690, 900), (820, 925), (875, 940), (880, 957), (690, 957), (660, 940)]
        far_foot = [(650, 915), (780, 930), (835, 944), (838, 957), (650, 957)]
        head_c, head_a = (900, 470), -10
        arm = [(860, 600), (905, 650), (915, 690)]
    else:                # push-off: body stretched forward, legs extended back, toes on the ground
        tail = [(560, 600), (430, 590), (290, 600), (170, 628), (150, 640), (190, 650), (300, 640), (440, 640), (570, 650)]
        body = [(780, 430), (880, 440), (950, 500), (960, 580), (900, 650), (790, 690), (660, 690), (560, 650), (545, 580), (620, 500)]
        thigh = [(560, 600), (650, 570), (720, 620), (700, 700), (620, 730), (555, 700), (535, 640)]
        foot = far_foot = None
        head_c, head_a = (1000, 400), 10
        arm = [(930, 540), (985, 575), (1010, 610)]
    if frame == "a":
        ff = cw(catmull(far_foot, 6))
        out += f'<path d="{poly(ff)}" fill="{mix(col, INK, 0.3)}"/>' + ink_ring(ff, 7, 0.35)
    else:   # far hind leg: shin + long foot as tapered tubes, darker, a little behind the near one
        fc = mix(col, INK, 0.3)
        out += tube([(600, 650), (612, 770), (548, 878)], [70, 46, 32], fc)[0] + tube([(548, 876), (596, 924), (652, 943)], [36, 30, 24], fc)[0]
    ts, _, _ = shaded(tail, col, 8)
    out += ts
    bs, bp, bcid = shaded(body, col, 10, extra=f'<ellipse cx="{(body[0][0] + body[3][0])/2 + 30:.0f}" cy="{(body[2][1] + body[4][1])/2:.0f}" rx="70" ry="120" fill="{belly}" transform="rotate({-20 if frame == "a" else -60} {(body[0][0] + body[3][0])/2 + 30:.0f} {(body[2][1] + body[4][1])/2:.0f})"/>')
    out += bs
    th, _, _ = shaded(thigh, col, 9)
    out += th
    if frame == "a":
        ft = cw(catmull(foot, 6))
        out += f'<path d="{poly(ft)}" fill="{mix(col, INK, 0.08)}"/>' + ink_ring(ft, 8, 0.4)
    else:   # near hind leg pushing off: strong shin back-down to a raised heel, toes on the ground
        nc = mix(col, INK, 0.08)
        out += tube([(642, 660), (660, 772), (598, 878)], [74, 50, 34], nc, ink=8)[0] + tube([(596, 876), (648, 926), (712, 943)], [38, 32, 26], nc, ink=8)[0]
        out += f'<circle cx="598" cy="878" r="18" fill="{nc}"/>'
        th, _, _ = shaded(thigh, col, 9)
        out += th
    # small arms with dark paws
    out += stroke(f"M {arm[0][0]} {arm[0][1]} Q {arm[1][0]} {arm[1][1]} {arm[2][0]} {arm[2][1]}", 1, 30, INK) + stroke(f"M {arm[0][0]} {arm[0][1]} Q {arm[1][0]} {arm[1][1]} {arm[2][0]} {arm[2][1]}", 1, 21, col)
    out += f'<circle cx="{arm[2][0]}" cy="{arm[2][1]}" r="13" fill="{D}" stroke="{INK}" stroke-width="5"/>'
    # head: oval skull + long snout, tall ears
    hx, hy = head_c
    a = math.radians(head_a)
    def R(px, py):
        return (hx + px*math.cos(a) - py*math.sin(a), hy + px*math.sin(a) + py*math.cos(a))
    for ex, c2 in ((-40, mix(col, INK, 0.3)), (-6, col)):
        ear = cw(catmull([R(ex - 18, -40), R(ex - 26, -120), R(ex - 6, -150), R(ex + 14, -110), R(ex + 14, -40)], 6))
        out += f'<path d="{poly(ear)}" fill="{c2}"/>' + ink_ring(ear, 6, 0.3)
        inner = cw(catmull([R(ex - 12, -50), R(ex - 16, -112), R(ex - 6, -132), R(ex + 4, -104), R(ex + 6, -52)], 6))
        out += f'<path d="{poly(inner)}" fill="#e8a88a" opacity="0.85"/>'
    head = [R(-70, -10), R(-40, -50), R(20, -52), R(70, -20), R(118, 8), R(128, 34), R(110, 50), R(50, 52), R(-20, 50), R(-66, 30)]
    hs, _, _ = shaded(head, col, 9, extra="")
    out += hs
    nx, ny = R(122, 22)
    out += f'<ellipse cx="{nx:.1f}" cy="{ny:.1f}" rx="13" ry="10" fill="{P.DARK}"/>'
    ex2, ey2 = R(22, -10)
    out += f'<ellipse cx="{ex2:.1f}" cy="{ey2:.1f}" rx="10" ry="12.5" fill="{P.DARK}"/>'
    b0, b1, b2 = R(6, -30), R(22, -38), R(40, -30)
    out += M.tapered(b0, b1, b2, 7, 1)
    m0, m1, m2 = R(70, 40), R(90, 46), R(112, 40)
    out += stroke(f"M {m0[0]:.1f} {m0[1]:.1f} Q {m1[0]:.1f} {m1[1]:.1f} {m2[0]:.1f} {m2[1]:.1f}", 1, 4.5, P.DARK)
    if frame == "b":   # speed puff behind the feet
        for k in range(3):
            out += f'<circle cx="{560 - k*38}" cy="{944 - k*6}" r="{22 - k*5}" fill="#e8dcc8" stroke="{INK}" stroke-width="4" opacity="0.9"/>'
    return out

def plan(add):
    doc = lambda body: M.svg_doc(body, CW, CH)
    for v in (1, 2):
        for fr in ("a", "b"):
            for fc in ("smirk", "suspicious"):
                add(f"knight{v}_ride_{fr}_{fc}", doc(knight(v, fr, fc)), CW)
    for fr in ("a", "b"):
        for fc in ("content", "smirk"):
            add(f"wagoner_ride_{fr}_{fc}", doc(wagoner(fr, fc)), CW)
        add(f"horse_{fr}", doc(draft_horse(fr)), CW)
        add(f"kangaroo_{fr}", doc(kangaroo(fr)), CW)
