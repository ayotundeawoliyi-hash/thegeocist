"""Cast of the ninja short, drawn with the Dipper kit (dipper-short/chars2d/mstyle.py): bell bodies, round white heads,
thick ink, black ball hands, soft painted shading, round 3D boots. Men only, brows on every face; only the ninjas wear a cloth mask over nose and mouth (eyes and brows free).

  ninja    the hero: indigo suit, hood pushed open round the face, red headband and sash, calm half-lidded eyes
  ninja2   his partner: shorter and rounder, moss-green suit, yellow headband, round eager eyes
  shogun   wide gold-and-black robe with stiff shoulder wings and crests, tall black court cap, thin moustache, a fan
  guard    lamellar armour, black war hat with a gold crest, a spear (guard, guard2, guard3: three builds and faces)
  servant  plain blue robe, topknot, a tray with a tea cup (servant, servant2)
Run: python3 cast.py OUTDIR [names...]  ->  OUTDIR/<name>.png (+ lineup.png)
"""
import os, sys, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../dipper-short/chars2d"))
import mstyle as M
from mstyle import Doc, INK, FACE, mix, ink, bell, body_path, painted, arm, hand, head, head_line, face_mark, clean_shape, turned
from mstyle import soft_brow, lid_eye, oval_eye, drop_eye, angry_eye, line_mouth, mood_face, boot, leg, gold_button

HERE = os.path.dirname(os.path.abspath(__file__))
GOLD = "#E2B53A"


# a walk cycle for FACE["walk"] = 0..3: (lift, swing) of the left and right foot. 0 left foot up and forward,
# 1 both down, feet apart, 2 right foot up, 3 both down; the swing pushes the moving foot out and the knee bends
WALK = {0: ((34, -14), (0, 6)), 1: ((0, -16), (0, 14)), 2: ((0, -6), (34, 14)), 3: ((0, 10), (0, -12))}


def legs(d, bot, boots, strap=None, sep=42):
    """legs and tall soft boots (tabi); strap = a sandal thong colour drawn across each foot. FACE['walk'] picks a
    walk-cycle pose: the lifted foot comes up, the knee pushes out and the shin tucks under. With the rig, RIG['feet']
    places each foot and the knees bend outward as much as the hips (RIG['bob'], RIG['shift']) come down toward them"""
    d.post = []
    if "feet" in RIG or "bob" in RIG or "shift" in RIG:
        import math
        (f0x, f0l), (f1x, f1l) = RIG.get("feet", ((0, 0), (0, 0))); bob, sh = RIG.get("bob", 0), RIG.get("shift", 0)
        for side, (fx, fl), dy in ((-1, (f0x, f0l), 112), (1, (f1x, f1l), 124)):
            hx, hy = side * sep + sh - (2 if side > 0 else 0), bot - 10 + bob
            px, py = side * sep - (2 if side > 0 else 0) + fx, bot + dy - fl
            L = dy + 10 + 6; D = math.hypot(px - hx, py - hy)
            bend = math.sqrt(max(0, L * L - D * D)) / 2
            nx, ny = (py - hy) / max(D, 1), -(px - hx) / max(D, 1)   # the leg's normal; knees go outward
            if nx * side < 0: nx, ny = -nx, -ny
            mx, my = (hx + px) / 2 + nx * bend * 1.6, (hy + py) / 2 + ny * bend * 1.6
            leg(d, [(hx, hy), (mx, my), (px, py)])
            t = py - 6
            boot(d, px, t, color=boots)
            if strap:
                for yy in (t + 22, t + 40):
                    d.add(f'<path d="M {px-23},{yy} Q {px},{yy+7} {px+23},{yy}" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>')
                    d.add(f'<path d="M {px-22},{yy} Q {px},{yy+7} {px+22},{yy}" fill="none" stroke="{strap}" stroke-width="3.6" stroke-linecap="round"/>')
        rig_mark(d, "U"); return
    (l0, s0), (l1, s1) = WALK.get(FACE.get("walk"), ((0, 0), (0, 0)))
    lx, rx = -sep + s0, sep - 2 + s1
    leg(d, [(-sep, bot - 10), (-sep - 8 - l0 * 0.9, bot + 60 - l0 * 0.6), (lx, bot + 112 - l0)])
    leg(d, [(sep - 2, bot - 10), (sep + 4 + l1 * 0.9, bot + 66 - l1 * 0.6), (rx, bot + 124 - l1)])
    for x, t in ((lx, bot + 106 - l0), (rx, bot + 118 - l1)):
        boot(d, x, t, color=boots)
        if strap:
            for yy in (t + 22, t + 40):
                d.add(f'<path d="M {x-23},{yy} Q {x},{yy+7} {x+23},{yy}" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>')
                d.add(f'<path d="M {x-22},{yy} Q {x},{yy+7} {x+22},{yy}" fill="none" stroke="{strap}" stroke-width="3.6" stroke-linecap="round"/>')
    rig_mark(d, "U")


def wrap(d, top, wt, col, under="#F1ECE0", sash=None, sash_y=150, wb=200, knot=-1):
    """a kimono front: the left side crossing over the right in a V with a pale under-collar, and a tied sash"""
    edge = mix(col, INK, 0.45)
    d.add(f'<path d="M -34,{top-8} L 30,{top-8} L 4,{top+74} Z" fill="{under}"/>')
    d.add(f'<path d="M -40,{top-8} L 6,{top+84} L -16,{top+sash_y}" fill="none" stroke="{edge}" stroke-width="13" stroke-linejoin="round"/>')
    d.add(f'<path d="M 36,{top-8} L -2,{top+62}" fill="none" stroke="{edge}" stroke-width="13"/>')
    d.add(f'<path d="M -40,{top-8} L 6,{top+84} M 36,{top-8} L -2,{top+62}" fill="none" stroke="{mix(col, "#ffffff", 0.3)}" stroke-width="3" opacity="0.7"/>')
    if sash:
        by = top + sash_y
        d.add(f'<path d="M {-wb/2-10},{by} Q 0,{by+9} {wb/2+10},{by} L {wb/2+10},{by+30} Q 0,{by+39} {-wb/2-10},{by+30} Z" fill="{sash}" stroke="{INK}" stroke-width="3.6"/>')
        d.add(f'<path d="M {-wb/2},{by+10} Q 0,{by+19} {wb/2},{by+10}" fill="none" stroke="{mix(sash, "#ffffff", 0.35)}" stroke-width="3" opacity="0.7"/>')
        kx = knot * 34
        d.add(f'<path d="M {kx-4},{by+20} L {kx-22},{by+84} L {kx-4},{by+78} Z M {kx+6},{by+20} L {kx+20},{by+70} L {kx+4},{by+66} Z" fill="{sash}" {ink(3.4)}/>')
        d.add(f'<rect x="{kx-13}" y="{by+6}" width="26" height="26" rx="7" fill="{mix(sash, INK, 0.2)}" {ink(3.6)}/>')


def crest(d, x, y, r=13, col=GOLD):
    d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}" stroke="{col}" stroke-width="2.6"/>')
    for a, b in ((0, -0.42), (-0.38, 0.26), (0.38, 0.26)):
        d.add(f'<circle cx="{x+a*r}" cy="{y+b*r}" r="{r*0.3}" fill="{col}"/>')


def topknot(d, color, shaved=True):
    """a samurai topknot: hair round the sides and back, the crown shaved, a folded tail lying forward on top"""
    side = ("M -106,-6 C -112,-58 -86,-104 -44,-114 C -58,-84 -70,-58 -72,-34 C -88,-30 -98,-22 -106,-6 Z "
            "M 106,-4 C 112,-58 86,-104 44,-114 C 60,-84 70,-58 70,-34 C 88,-30 98,-20 106,-4 Z")
    if not shaved:
        side = "M -106,-6 C -114,-70 -70,-124 0,-124 C 70,-124 114,-70 106,-4 C 98,-34 80,-56 50,-60 C 10,-66 -40,-64 -72,-50 C -90,-40 -100,-24 -106,-6 Z"
    clean_shape(d, side, color, light=0.3, dark=0.3)
    d.add(turned(14))
    clean_shape(d, "M -22,-146 C -22,-158 26,-158 26,-146 L 22,-104 C 22,-96 -18,-96 -18,-104 Z", color, light=0.35, dark=0.25)
    d.add(f'<path d="M -21,-128 L 25,-128" stroke="#F1ECE0" stroke-width="7"/><path d="M -21,-128 L 25,-128" fill="none" stroke="{INK}" stroke-width="1.5" opacity="0.5"/></g>')


def hood(d, color, band="#C8352B"):
    """the ninja's hood pushed open: cloth round the back and sides of the head, the whole face free; a headband
    tied at the side with two tails"""
    shell = ("M -116,40 C -134,-76 -74,-150 0,-150 C 74,-150 134,-76 116,40 L 92,44 "
             "C 104,-30 66,-92 0,-92 C -66,-92 -104,-30 -92,44 Z")
    def inner(d):
        for x in (-104, 104):
            d.add(f'<path d="M {x},-60 Q {x*0.98},-10 {x*0.94},40" fill="none" stroke="{mix(color, "#ffffff", 0.3)}" stroke-width="3" opacity="0.6"/>')
    clean_shape(d, shell, color, light=0.25, dark=0.4, inner=inner)
    d.add(turned(-14))
    d.add(f'<path d="M 96,-66 L 150,-92 L 156,-66 L 112,-50 Z M 100,-52 L 148,-30 L 136,-8 L 104,-38 Z" fill="{band}" {ink(4.5)}/>')
    d.add(f'<path d="M -101,-50 C -84,-96 84,-96 101,-50 L 99,-28 C 80,-72 -80,-72 -99,-28 Z" fill="{band}" {ink(5)}/>')
    d.add(f'<path d="M -92,-52 C -70,-84 70,-84 92,-52" fill="none" stroke="{mix(band, "#ffffff", 0.4)}" stroke-width="3" opacity="0.7"/>')
    d.add(f'<rect x="88" y="-64" width="24" height="26" rx="7" fill="{mix(band, INK, 0.25)}" {ink(4.5)}/></g>')


def war_hat(d, color="#24222A", crest_col=GOLD):
    """a guard's flat lacquered war hat (jingasa): a wide shallow cone seen a little from above, a gold crest in front"""
    brim = "M -150,-70 C -150,-92 150,-92 150,-70 C 150,-50 -150,-50 -150,-70 Z"
    d.add(f'<path d="M -150,-64 C -150,-44 150,-44 150,-64 L 150,-70 L -150,-70 Z" fill="{mix(color, "#000000", 0.4)}" {ink()}/>')
    cone = "M -150,-70 C -100,-96 -30,-132 0,-140 C 30,-132 100,-96 150,-70 C 150,-54 -150,-54 -150,-70 Z"
    def inner(d):
        d.add(f'<path d="M -150,-68 C -60,-56 60,-56 150,-68" fill="none" stroke="{crest_col}" stroke-width="5"/>')
        d.add(f'<path d="M -70,-110 Q -40,-96 -30,-62 M 70,-110 Q 40,-96 30,-62" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.18"/>')
    clean_shape(d, cone, color, light=0.35, dark=0.3, inner=inner)
    d.add(turned(26)); crest(d, -30, -86, 15, crest_col); d.add('</g>')
    d.add(f'<circle cx="0" cy="-140" r="8" fill="{crest_col}" {ink(4)}/>')
    d.add(f'<path d="M -98,-52 Q -104,10 -70,64 M 98,-52 Q 104,10 74,60" fill="none" stroke="#C8352B" stroke-width="5" stroke-linecap="round"/>')


def court_cap(d, color="#1B1920"):
    """the shogun's tall black court cap with a gold cord tied under it"""
    cap = "M -70,-84 C -78,-150 -40,-196 6,-198 C 50,-196 78,-150 70,-84 C 40,-98 -40,-98 -70,-84 Z"
    def inner(d):
        d.add(turned(18) + f'<path d="M 0,-196 Q 10,-140 2,-92" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.22"/>'
              f'<path d="M -40,-160 Q 0,-170 44,-158 M -52,-128 Q 0,-140 56,-126" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.14"/></g>')
    clean_shape(d, cap, color, light=0.3, dark=0.3, inner=inner)
    d.add(f'<path d="M -72,-88 C -40,-104 40,-104 72,-88" fill="none" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>')
    d.add(f'<path d="M -72,-88 C -40,-104 40,-104 72,-88" fill="none" stroke="{GOLD}" stroke-width="6.5" stroke-linecap="round"/>')


def thin_stache(d, x, y, color=INK):
    d.add(f'<path d="M {x},{y} Q {x-18},{y-8} {x-36},{y+8} M {x},{y} Q {x+18},{y-8} {x+36},{y+8}" fill="none" stroke="{color}" stroke-width="7" stroke-linecap="round"/>')


def pole(d, x0, y0, x1, y1, wood="#9A6634", w=8):
    d.add(f'<path d="M {x0},{y0} L {x1},{y1}" stroke="{INK}" stroke-width="{w+8}" stroke-linecap="round"/>')
    d.add(f'<path d="M {x0},{y0} L {x1},{y1}" stroke="{wood}" stroke-width="{w}" stroke-linecap="round"/>')
    d.add(f'<path d="M {x0-2},{y0} L {x1-2},{y1}" stroke="#D49A5C" stroke-width="2" stroke-linecap="round" opacity="0.7"/>')


# ------------------------------------------------------------------ the rig: per-frame joints (rig.py fills RIG; empty = rest pose)
# RIG["a0"] / RIG["a1"]: far / near arm as ((elbow out, down), (hand out, down)) from the shoulder, "out" = away from the body;
# RIG["feet"]: ((dx, lift), (dx, lift)) near / far foot; "bob" drops the body (knees bend), "shift" slides it, "lean" (deg)
# tips the upper body about the hips, "head" = (tilt deg, dx, dy); "front" = arms drawn over the face (hands to the eyes);
# props: "spear" angle (+ "spear_ghost" smear copies), "fan" angle, "cup" = the hand holding a tea cup; "ghost" = arm smears
RIG = {}
RIG_M, RIG_MT = 150, 130   # rig frames have a wider view box (arms fling out past the rest silhouette); the feet stay put


def rig_arm(d, k, shoulder, default, hand_default, r=19):
    """an arm from the rig (or its rest pose); returns the hand centre. Arms in RIG['front'] go over the face"""
    s = 1 if k == 0 else -1
    q = RIG.get(f"a{k}")
    if default: rest_rec(d, k, shoulder, default, hand_default)
    if q:
        (eo, ed), (ho, hd) = q
        sx, sy = shoulder
        pts = [(sx, sy), (sx + s * eo, sy + ed), (sx + s * ho, sy + hd)]
        hp = (sx + s * ho, sy + hd + 3)
    else:
        pts, hp = default, hand_default
    for g in RIG.get("ghost", ()):   # smear copies of a fast arm, fading behind it
        if g[0] == k:
            (eo, ed), (ho, hd) = g[1]; sx, sy = shoulder
            d.add(f'<g opacity="{g[2]}">'); arm(d, [(sx, sy), (sx + s * eo, sy + ed), (sx + s * ho, sy + hd)]); hand(d, sx + s * ho, sy + hd + 3, r); d.add('</g>')
    front = k in RIG.get("front", ()) or RIG.get("cup") == k or (q and q[1][0] < -10) or (q and (hp[0] ** 2 + hp[1] ** 2) ** 0.5 < 128) or (q and q[1][1] < -30)   # a hand crossing the body or touching the head goes in front
    if front: was, d.body = d.body, d.post
    arm(d, pts); hand(d, hp[0], hp[1], r)
    if RIG.get("cup") == k: tea_cup(d, hp[0], hp[1])
    if RIG.get("clap"): clapper(d, hp[0], hp[1], k, RIG["clap"])
    if front: d.body = was
    return hp


def rest_rec(d, k, shoulder, pts, hp):
    """remember the rest arm as rig numbers ((elbow out, down), (hand out, down)) so rig.py can blend from it"""
    s = 1 if k == 0 else -1
    if not hasattr(d, "rest"): d.rest = {}
    d.rest[k] = ((round(s * (pts[1][0] - shoulder[0])), round(pts[1][1] - shoulder[1])), (round(s * (hp[0] - shoulder[0])), round(hp[1] - 3 - shoulder[1])))


def tea_cup(d, x, y):
    """a small celadon tea cup held in the fingers (the ball hand), rim up, a wisp of steam"""
    g = d.lin([(0, "#D6E8D2"), (1, "#8FB29A")])
    d.add(f'<path d="M {x-24},{y-40} L {x+24},{y-40} L {x+16},{y-6} L {x-16},{y-6} Z" fill="{g}" {ink(4.5)}/>'
          f'<ellipse cx="{x}" cy="{y-40}" rx="24" ry="6" fill="#A8C878" {ink(3)}/>'
          f'<path d="M {x-6},{y-52} q -8,-10 0,-20 q 8,-10 0,-18" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.6" stroke-linecap="round"/>')


def clapper(d, x, y, k, mode):
    """a night watchman's hyoshigi: a wooden clapper block in each ball hand, joined by a cord; mode 2 = the knock
    (the blocks meet, three short strike marks fly off)"""
    a = -14 if k == 0 else 14
    g = d.lin([(0, "#D9A86A"), (1, "#8A5A2E")])
    d.add(f'<g transform="rotate({a} {x} {y})"><rect x="{x-16}" y="{y-108}" width="32" height="114" rx="5" fill="{g}" {ink(5)}/>'
          f'<path d="M {x-6},{y-98} L {x-6},{y-10}" stroke="#F2D2A0" stroke-width="4" opacity="0.6"/></g>')
    if k == 0:
        d.add(f'<path d="M {x},{y-108} q 36,-40 72,-6" fill="none" stroke="#C8302A" stroke-width="5"/>')
        if mode == 2:
            for ang in (-60, -20, 20):
                import math as _m
                c, s_ = _m.cos(_m.radians(ang - 90)), _m.sin(_m.radians(ang - 90))
                d.add(f'<path d="M {x + 30 + c*70:.0f},{y - 60 + s_*70:.0f} L {x + 30 + c*110:.0f},{y - 60 + s_*110:.0f}" stroke="#FFF2B0" stroke-width="8" stroke-linecap="round"/>')


def rig_mark(d, what):
    if what == "U": d.iU = len(d.body)
    else: d.iH = len(d.body)


def rig_svg(d, bot, scale=1.0):
    """the figure with the rig applied: legs stay planted, the upper body bobs / leans about the hips, the head tilts on
    the neck, hats (d.over) follow the head, front arms (d.post) are drawn last"""
    x, y, w, h = d.vb; vb = (x - RIG_M, y - RIG_MT, w + 2 * RIG_M, h + RIG_MT)
    U = f'translate({RIG.get("shift", 0)},{RIG.get("bob", 0)}) rotate({RIG.get("lean", 0)} 0 {bot})'
    ht, hx, hy = RIG.get("head", (0, 0, 0))
    H = f'translate({hx},{hy}) rotate({ht} 0 80)'
    b, iU, iH, fa = d.body, d.iU, d.iH, d.face_at
    j = lambda i, k: "".join(b[i:k])
    t = FACE.get("turn", 0)
    hd = (j(iH, fa) + f'<g transform="translate({t * 26},2) translate(-8,20) scale(0.9,1) translate(8,-20)">' + j(fa, len(b)) + "</g>") if (t and fa is not None) else j(iH, len(b))
    body = j(0, iU) + f'<g transform="{U}">' + j(iU, iH) + f'<g transform="{H}">' + hd + '</g></g>'
    over = f'<g transform="{U}"><g transform="{H}">' + "".join(d.over) + '</g></g>'
    post = f'<g transform="{U}"><g filter="url(#{d.cid}_wob)">' + "".join(d.post) + '</g></g>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{vb[2]*scale:.0f}" height="{vb[3]*scale:.0f}" viewBox="{vb[0]} {vb[1]} {vb[2]} {vb[3]}">'
            f'<defs>{"".join(d.defs)}</defs><g filter="url(#{d.cid}_wob)">{body}</g>{over}{post}</svg>')


# ------------------------------------------------------------------ the cast

def _ninja(cid, seed, suit, band, wt, wb, bot, eyes, sword=True):
    d = Doc(cid, seed=seed)
    top = 90
    legs(d, bot, mix(suit, INK, 0.35), strap="#CDBB8A")
    if sword:   # a katana slung across the back: black lacquer scabbard from the far shoulder down past the near hip,
        # the wrapped hilt with its gold guard rising over the shoulder, the scabbard tip showing below the other side
        d.add(f'<g transform="rotate(36 0 {top+120})">'
              f'<rect x="-11" y="{top-150}" width="22" height="330" rx="10" fill="#141218" {ink(5)}/>'          # scabbard
              f'<path d="M -5,{top-140} L -5,{top+170}" stroke="#4A4458" stroke-width="3" opacity="0.8"/>'
              f'<rect x="-14" y="{top+150}" width="28" height="22" rx="6" fill="{GOLD}" {ink(4)}/>'             # chape
              f'<rect x="-14" y="{top-60}" width="28" height="14" rx="4" fill="{band}" {ink(3)}/>'              # cord knot
              f'<ellipse cx="0" cy="{top-158}" rx="30" ry="9" fill="{GOLD}" {ink(4.5)}/>'                        # tsuba
              f'<rect x="-10" y="{top-250}" width="20" height="92" rx="7" fill="#F0EAE0" {ink(5)}/>'            # hilt
              + "".join(f'<path d="M -10,{top-246+k*15} L 10,{top-236+k*15} M 10,{top-246+k*15} L -10,{top-236+k*15}" stroke="#1A1820" stroke-width="5"/>' for k in range(6))
              + f'<rect x="-12" y="{top-262}" width="24" height="14" rx="5" fill="#2A2630" {ink(4)}/></g>')     # pommel
    a0 = [(wt/2 - 6, top + 46), (wt/2 + 34, top + 128), (wt/2 + 20, top + 206)]
    rig_arm(d, 0, a0[0], a0, (wt/2 + 20, top + 210))
    def inner(d):
        wrap(d, top, wt, suit, under="#3A3644", sash=band, sash_y=140, wb=wb)
        d.add(f'<path d="M -30,{top+10} L 4,{top+70} L 26,{top+10}" fill="none" stroke="#6E6A78" stroke-width="2.5" stroke-dasharray="5 5"/>')   # mesh shirt edge
        for s in (-1, 1):   # wrapped forearm guards show as bands low on the sides
            for k in range(3):
                d.add(f'<path d="M {s*(wb/2-34)},{bot-58+k*18} L {s*(wb/2+6)},{bot-62+k*18}" stroke="{mix(suit, INK, 0.5)}" stroke-width="5"/>')
        d.add(f'<rect x="34" y="{top+178}" width="34" height="40" rx="6" fill="{mix(suit, INK, 0.3)}" {ink(3.4)}/>')    # a tool pouch
        d.add(f'<path d="M 34,{top+192} L 68,{top+192}" stroke="{INK}" stroke-width="3"/><circle cx="51" cy="{top+200}" r="4" fill="{GOLD}"/>')
    painted(d, bell(top, bot, wt, wb), suit, rim="#AEB6E8", rim_op=0.5, folds=[(-52, top + 190, bot), (58, top + 186, bot)], inner=inner)
    a1 = [(-wt/2 + 6, top + 48), (-wt/2 - 34, top + 128), (-wt/2 - 22, top + 204)]
    rig_arm(d, 1, a1[0], a1, (-wt/2 - 22, top + 208))
    rig_mark(d, "H"); head(d); head_line(d)
    d.clean = True; hood(d, suit, band); d.clean = False
    face_mark(d)
    if not mood_face(d, brow=INK, ey=18, my=62, bt=9):
        eyes(d)
    mask(d, suit)
    d.rbot = bot
    return d


def mask(d, col):
    """the ninja's cloth mask over nose and mouth, drawn with the face so it slides when the head turns, clipped to
    the round head (in the face group's own space). The mouth under it still acts: a crease that opens when he
    talks, rounds in shock and curves up when he grins"""
    t = FACE.get("turn", 0)
    cx = (-t * 26 + 8) / 0.9 - 8
    cid = d.clip(f'<ellipse cx="{cx}" cy="-2" rx="{103/0.9}" ry="103"/>')
    top = "M -150,46 C -100,40 -50,44 -24,38 Q -8,30 8,38 C 40,44 100,40 160,46 L 160,200 L -150,200 Z"
    d.add(f'<g clip-path="url(#{cid})"><path d="{top}" fill="{col}"/>'
          f'<path d="M -150,46 C -100,40 -50,44 -24,38 Q -8,30 8,38 C 40,44 100,40 160,46" fill="none" stroke="{mix(col, "#ffffff", 0.28)}" stroke-width="5" transform="translate(0,6)" {d.blur(2)}/>'
          f'<ellipse cx="{cx+60}" cy="110" rx="90" ry="60" fill="#000" opacity="0.35" {d.blur(16)}/>'
          f'<path d="M -10,40 Q -4,70 -14,98" fill="none" stroke="#000" stroke-width="5" opacity="0.35" {d.blur(2)}/>')  # the nose ridge under cloth
    m, k = FACE.get("mood"), FACE.get("talk")
    fold = mix(col, "#000000", 0.55)
    if k:
        r = 9 if k == 2 else 6
        d.add(f'<ellipse cx="-8" cy="74" rx="{r*2.2}" ry="{r}" fill="{fold}" opacity="0.8" {d.blur(2)}/>')
    elif m == "shock":
        d.add(f'<ellipse cx="-8" cy="74" rx="11" ry="12" fill="{fold}" opacity="0.8" {d.blur(2)}/>')
    elif m in ("happy", "smirk"):
        d.add(f'<path d="M -30,70 Q -8,86 16,{66 if m == "smirk" else 70}" fill="none" stroke="{fold}" stroke-width="5" opacity="0.9" {d.blur(1)}/>')
    else:
        d.add(f'<path d="M -26,74 Q -8,78 10,74" fill="none" stroke="{fold}" stroke-width="4" opacity="0.7" {d.blur(1)}/>')
    d.add('</g>')
    d.add(f'<g clip-path="url(#{cid})"><path d="M -150,46 C -100,40 -50,44 -24,38 Q -8,30 8,38 C 40,44 100,40 160,46" fill="none" {ink(5)}/></g>')


def ninja():
    def eyes(d):
        soft_brow(d, -44, -14, 0.1, w=18, t=9, color=INK); soft_brow(d, 26, -14, -0.1, w=18, t=9, color=INK)
        lid_eye(d, -42, 20, w=17, h=22, lid=28, cover=0.44); lid_eye(d, 24, 20, w=17, h=22, lid=28, cover=0.44)
        line_mouth(d, "smirk", -8, 64, w=30)
    return _ninja("ninja", 21, "#1E1E28", "#C8352B", 148, 186, 354, eyes)


def ninja2():
    def eyes(d):
        soft_brow(d, -44, -18, -0.2, w=15, t=10, color=INK); soft_brow(d, 26, -18, 0.2, w=15, t=10, color=INK)
        oval_eye(d, -42, 20, w=24, h=32); oval_eye(d, 24, 20, w=24, h=32)
        line_mouth(d, "smile", -8, 64, w=28)
    return _ninja("ninja2", 23, "#26252E", "#E0A62A", 164, 222, 330, eyes)


def shogun():
    d = Doc("shogun", seed=25)
    d.vb = (-300, -230, 600, 820)
    top, bot, wt, wb = 90, 362, 170, 250
    robe, wing = "#1F1D26", "#C9962C"
    legs(d, bot, "#EDE8DC", strap="#C8352B", sep=48)
    a0 = [(wt/2 - 4, top + 50), (wt/2 + 54, top + 110), (wt/2 + 34, top + 170)]
    rig_arm(d, 0, a0[0], a0, (wt/2 + 36, top + 172))
    def inner(d):
        wrap(d, top, wt, wing, under="#F4EFE2", sash="#8E1F2C", sash_y=152, wb=wb, knot=0)
        # the gold over-robe panels with a woven pattern, crests on the chest
        for s in (-1, 1):
            d.add(f'<path d="M {s*44},{top-10} L {s*(wt/2+20)},{top-10} L {s*(wb/2+20)},{top+152} L {s*14},{top+152} Z" fill="{wing}"/>')
            for k in range(7):
                yy = top + 8 + k * 22
                d.add(f'<path d="M {s*30},{yy} L {s*150},{yy-12}" stroke="{mix(wing, INK, 0.35)}" stroke-width="2.5" opacity="0.7"/>')
            crest(d, s * 62, top + 66, 17, "#F6E3A0")
        d.add(f'<path d="M -40,{top-8} L 6,{top+84} L -8,{top+152} M 36,{top-8} L -2,{top+62}" fill="none" stroke="{INK}" stroke-width="5"/>')
        d.add(f'<path d="M -34,{top-8} L 30,{top-8} L 4,{top+66} Z" fill="#F4EFE2" stroke="{INK}" stroke-width="3"/>')
        # the black lower robe with gold cloud scrolls and a hem band
        for x, y in ((-70, top + 214), (10, top + 232), (78, top + 206)):
            d.add(f'<path d="M {x-22},{y} q 10,-16 22,-4 q 12,-14 24,2 q -8,12 -22,8 q -10,8 -24,-6 Z" fill="none" stroke="{GOLD}" stroke-width="3"/>')
        d.add(f'<path d="M {-wb/2-10},{bot-22} Q 0,{bot+14} {wb/2+10},{bot-22}" fill="none" stroke="{GOLD}" stroke-width="9"/>')
    painted(d, body_path(top, bot, wt, wb, bulge=14), robe, rim="#F6E8B8", rim_op=0.6,
            folds=[(-70, top + 196, bot), (-10, top + 200, bot), (62, top + 196, bot)], inner=inner)
    # stiff shoulder wings (kataginu) standing out past the body
    for s in (-1, 1):
        p = f"M {s*30},{top-12} L {s*(wt/2+62)},{top-30} L {s*(wt/2+40)},{top+30} L {s*(wt/2-6)},{top+44} Z"
        painted(d, p, wing, rim="#FFF1C0", rim_op=0.5, dark_side=-1)
        d.add(f'<path d="M {s*52},{top-10} L {s*(wt/2+8)},{top+34}" stroke="{mix(wing, INK, 0.4)}" stroke-width="3"/>')
    fx, fy = -wt/2 - 74, top + 54
    if FACE.get("fan") == "off" or RIG.get("fan") == "off":   # no fan: the near arm hangs relaxed at his side
        a1 = [(-wt/2 + 4, top + 52), (-wt/2 - 52, top + 112), (-wt/2 - 40, top + 176)]
        rig_arm(d, 1, a1[0], a1, (-wt/2 - 40, top + 178)); fx = None
    else:
        a1 = [(-wt/2 + 4, top + 52), (-wt/2 - 50, top + 104), (-wt/2 - 70, top + 60)]
        rest_rec(d, 1, a1[0], a1, (fx, fy))
        if RIG.get("a1"):
            (eo, ed), (ho, hd) = RIG["a1"]; hx, hy = a1[0][0] - ho, a1[0][1] + hd + 3
        else:
            hx, hy = fx, fy
        front = 1 in RIG.get("front", ())
        if front: was, d.body = d.body, d.post
        arm(d, [a1[0], (a1[0][0] - RIG["a1"][0][0], a1[0][1] + RIG["a1"][0][1]), (hx, hy - 3)] if RIG.get("a1") else a1)
        # a folding fan held up in the near hand; FACE["fan"] / RIG["fan"]: the wrist flicks it
        import math
        ribs = "".join(f'<path d="M {fx},{fy} L {fx - 84*math.cos(a):.1f},{fy - 84*math.sin(a):.1f}" stroke="{INK}" stroke-width="2.4"/>' for a in [0.25 + k*0.21 for k in range(7)])
        fa = RIG.get("fan", {0: 0, 1: 22, 2: 40}.get(FACE.get("fan"), 0))
        d.add(f'<g transform="translate({hx - fx},{hy - fy}) rotate({fa} {fx} {fy})">')
        d.add(f'<path d="M {fx},{fy} L {fx-82},{fy-20} A 84 84 0 0 1 {fx-22},{fy-81} Z" fill="#F4EFE2" {ink(5)}/>' + ribs)
        d.add(f'<circle cx="{fx-48}" cy="{fy-44}" r="15" fill="#C8352B"/></g>')
        hand(d, hx, hy)
        if front: d.body = was
    rig_mark(d, "H")
    head(d); head_line(d)
    d.clean = True; court_cap(d); d.clean = False
    face_mark(d)
    if mood_face(d, brow=INK, ey=10, my=60, bt=9):
        thin_stache(d, -8, 50)
    else:
        soft_brow(d, -44, -22, 0.24, w=20, t=10, color=INK); soft_brow(d, 26, -22, -0.24, w=20, t=10, color=INK)
        drop_eye(d, -42, 6, w=22, h=16, lid=36, tilt=6); drop_eye(d, 24, 6, w=22, h=16, lid=36, tilt=-6)
        thin_stache(d, -8, 50)
        line_mouth(d, "smirk", -8, 66, w=28)
    d.rbot = bot
    return d


def _guard(cid, seed, lace, wt, wb, bot, eyes, bulge=0, plates="#3A3742", chin=False):
    d = Doc(cid, seed=seed)
    d.vb = (-300, -330, 600, 920)
    top = 90
    legs(d, bot, "#2A2630", strap=lace)
    a0 = [(wt/2 - 4, top + 48), (wt/2 + 40, top + 124), (wt/2 + 24, top + 200)]
    rig_arm(d, 0, a0[0], a0, (wt/2 + 24, top + 204))
    under = "#5A4A3C"
    def inner(d):
        wrap(d, top, wt, under, under="#EDE6D4")
        # the chest armour: rows of lacquer plates laced together, a gold rim
        x0, x1, y0 = -wb/2 - 10, wb/2 + 10, top + 44
        for r in range(5):
            yy = y0 + r * 30
            d.add(f'<rect x="{x0}" y="{yy}" width="{x1-x0}" height="27" fill="{plates if r % 2 == 0 else mix(plates, "#ffffff", 0.08)}" stroke="{INK}" stroke-width="3"/>')
            for k in range(int((x1 - x0) / 18)):
                xx = x0 + 9 + k * 18
                d.add(f'<path d="M {xx},{yy+5} L {xx},{yy+21}" stroke="{lace}" stroke-width="5" stroke-linecap="round"/>')
        d.add(f'<path d="M {x0},{y0} L {x1},{y0}" stroke="{GOLD}" stroke-width="6"/>')
        # shoulder straps and a skirt of hanging plates
        for s in (-1, 1):
            d.add(f'<path d="M {s*38},{top-10} L {s*52},{y0}" stroke="{INK}" stroke-width="16"/><path d="M {s*38},{top-10} L {s*52},{y0}" stroke="{lace}" stroke-width="9"/>')
        sy = y0 + 150 + 8
        for k in range(5):
            xx = x0 + 4 + k * (x1 - x0 - 8) / 5
            d.add(f'<rect x="{xx}" y="{sy}" width="{(x1-x0-8)/5-6}" height="{bot-sy+30}" rx="5" fill="{plates}" stroke="{INK}" stroke-width="3"/>')
            for j in range(4):
                d.add(f'<path d="M {xx+6},{sy+12+j*20} L {xx+(x1-x0-8)/5-12},{sy+12+j*20}" stroke="{lace}" stroke-width="4"/>')
        crest(d, 0, y0 + 44, 18)
    painted(d, body_path(top, bot, wt, wb, bulge=bulge), under, rim="#E8E0D0", rim_op=0.5, inner=inner)
    for s in (-1, 1):   # broad shoulder guards
        p = f"M {s*(wt/2-34)},{top-4} L {s*(wt/2+34)},{top+2} Q {s*(wt/2+44)},{top+50} {s*(wt/2+30)},{top+78} L {s*(wt/2-26)},{top+70} Z"
        painted(d, p, plates, rim="#D8D4E4", rim_op=0.45)
        for k in range(3):
            d.add(f'<path d="M {s*(wt/2-28)},{top+18+k*20} L {s*(wt/2+36)},{top+24+k*20}" stroke="{lace}" stroke-width="4.5"/>')
    a1 = [(-wt/2 + 4, top + 50), (-wt/2 - 44, top + 96), (-wt/2 - 62, top + 70)]
    sx = -wt/2 - 64
    def spear(hx, hy, ang, op=1.0):   # the spear sits in the near hand: it moves and turns with the hand
        g_ = RIG.get("grip", 0)   # the hand slides up the shaft: the tip comes closer to the hand
        d.add(f'<g opacity="{op}" transform="translate({hx - sx},{hy - top - 68}) rotate({ang} {sx} {top+68}) translate({-g_ * 0.05},{g_})">')
        pole(d, sx + 10, bot + 190 - g_, sx - 14, -250)   # choked up: the butt keeps its length behind the hand
        d.add(f'<path d="M {sx-14},-250 L {sx-30},-262 L {sx-20},-322 L {sx-2},-264 Z" fill="#D9DEE6" {ink(5)}/>')
        d.add(f'<path d="M {sx-20},-318 L {sx-15},-256" stroke="#ffffff" stroke-width="3" opacity="0.8"/>')
        d.add(f'<rect x="{sx-27}" y="-256" width="26" height="14" rx="4" fill="{GOLD}" {ink(4)}/>')
        d.add(f'<path d="M {sx-10},-236 q -18,10 -12,34 q 10,-8 14,-30 Z" fill="{lace}" {ink(3.4)}/></g>')
    if RIG.get("a1"):
        (eo, ed), (ho, hd) = RIG["a1"]; sh0 = a1[0]; hp = (sh0[0] - ho, sh0[1] + hd + 3)
    else:
        hp = (sx, top + 68)
    ang = RIG.get("spear", FACE.get("spear") or 0)
    if RIG.get("spear") != "off":
        for g in RIG.get("spear_ghost", ()):
            spear(g[0], g[1], g[2], g[3])
        if "spear_hand" not in RIG: spear(hp[0], hp[1], ang)
        else: spear(*RIG["spear_hand"], ang)   # the spear left the hand (it falls on its own)
    rest_rec(d, 1, a1[0], a1, (sx, top + 68))
    if RIG.get("a1"): rig_arm(d, 1, a1[0], a1, (sx, top + 68))
    else: arm(d, a1); hand(d, sx, top + 68)
    rig_mark(d, "H")
    head(d); head_line(d)
    d.clean = True; war_hat(d); d.clean = False
    face_mark(d)
    if not mood_face(d, brow=INK, ey=16, my=60, bt=10):
        eyes(d)
    if chin:
        d.add(f'<path d="M -24,84 Q -8,96 10,84" fill="none" stroke="{INK}" stroke-width="5" stroke-dasharray="2 6" stroke-linecap="round"/>')
    d.rbot = bot
    return d


def guard():
    def eyes(d):
        soft_brow(d, -44, -8, 0.26, w=21, t=11, color=INK); soft_brow(d, 26, -8, -0.26, w=21, t=11, color=INK)
        angry_eye(d, -42, 18, 1, h=22); angry_eye(d, 24, 18, -1, h=22)
        d.add(f'<path d="M -26,74 Q -8,62 10,74" fill="none" {ink(6)}/>')
    return _guard("guard", 31, "#C8352B", 156, 214, 354, eyes, bulge=10, chin=True)


def guard2():
    def eyes(d):
        soft_brow(d, -44, -10, 0.05, w=18, t=9, color=INK); soft_brow(d, 26, -10, -0.05, w=18, t=9, color=INK)
        oval_eye(d, -42, 20, w=20, h=28); oval_eye(d, 24, 20, w=20, h=28)
        line_mouth(d, "wavy", -8, 68, w=26)
    return _guard("guard2", 33, "#2F6DB5", 140, 180, 372, eyes, plates="#4A3A34")


def guard3():
    def eyes(d):
        soft_brow(d, -44, -6, 0.12, w=22, t=12, color="#6E6A74"); soft_brow(d, 26, -6, -0.12, w=22, t=12, color="#6E6A74")
        lid_eye(d, -42, 22, w=16, h=20, lid=27, cover=0.5); lid_eye(d, 24, 22, w=16, h=20, lid=27, cover=0.5)
        thin_stache(d, -8, 56, "#8E8A94")
        d.add(f'<path d="M -24,72 L 8,72" fill="none" {ink(6)}/>')
    return _guard("guard3", 35, "#3E8A4E", 170, 240, 334, eyes, bulge=18, plates="#2E3440")


def _servant(cid, seed, robe, sash, wt, wb, bot, eyes, hair, shaved):
    d = Doc(cid, seed=seed)
    d.vb = (-300, -190, 600, 780)
    top = 90
    legs(d, bot, "#EDE8DC", strap="#6B4423")
    def inner(d):
        wrap(d, top, wt, robe, sash=sash, sash_y=146, wb=wb, knot=1)
        for k in range(6):   # a fine stripe weave on the robe
            x = -wb/2 + 20 + k * (wb - 20) / 5
            d.add(f'<path d="M {x},{top+186} L {x-4},{bot+20}" stroke="{mix(robe, INK, 0.25)}" stroke-width="2.5" opacity="0.7"/>')
        d.add(f'<rect x="-140" y="{top+176}" width="280" height="70" fill="{mix(robe, "#ffffff", 0.75)}" opacity="0.9"/>')    # a white apron
        d.add(f'<path d="M -140,{top+246} L 140,{top+246}" stroke="{INK}" stroke-width="3.4"/>')
    painted(d, bell(top, bot, wt, wb), robe, rim="#E4ECF8", rim_op=0.55, folds=[(-50, top + 250, bot), (54, top + 250, bot)], inner=inner)
    # both hands hold a red lacquer tray with a tea cup in front of the chest (RIG["tray"]: (dx, dy, tilt) or "off")
    ty = top + 108
    tr = RIG.get("tray", (0, 0, 0))
    for k, s_ in ((0, 1), (1, -1)):
        rest_rec(d, k, (s_ * (wt/2 - 6), top + 48), [None, (s_ * (wt/2 + 40), top + 104)], (s_ * 62 - 10, ty + 13))
        if RIG.get(f"a{k}"): rig_arm(d, k, (s_ * (wt/2 - 6), top + 48), None, None, r=17)
        else:
            arm(d, [(s_ * (wt/2 - 6), top + 48), (s_ * (wt/2 + 40) + tr[0] * 0.5, top + 104 + tr[1] * 0.5), (s_ * 62 + tr[0], ty + 12 + tr[1])])
    if tr != "off":
        d.add(f'<g transform="translate({tr[0]},{tr[1]}) rotate({tr[2]} -10 {ty})">')
        g = d.lin([(0, "#E0484A"), (1, "#8E1F2C")], 0, 0, 0, 1)
        d.add(f'<path d="M -96,{ty-6} L 76,{ty-6} L 66,{ty+14} L -86,{ty+14} Z" fill="{g}" {ink(5)}/>')
        d.add(f'<path d="M -90,{ty-2} L 70,{ty-2}" stroke="#ffffff" stroke-width="2.5" opacity="0.5"/>')
        cg = d.lin([(0, "#FFFFFF"), (1, "#C9CCD6")])
        d.add(f'<path d="M -32,{ty-44} L 12,{ty-44} L 6,{ty-8} L -26,{ty-8} Z" fill="{cg}" {ink(5)}/>')
        d.add(f'<ellipse cx="-10" cy="{ty-44}" rx="22" ry="6" fill="#8DB85A" {ink(3.4)}/>')
        d.add(f'<path d="M -14,{ty-58} q -8,-10 0,-20 q 8,-10 0,-20" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.7" stroke-linecap="round"/>')
        d.add('</g>')
        for s_ in (-1, 1):
            if not RIG.get(f"a{0 if s_ > 0 else 1}"): hand(d, s_ * 62 - 10 + tr[0], ty + 10 + tr[1], r=17)
    rig_mark(d, "H")
    head(d); head_line(d)
    d.clean = True; topknot(d, hair, shaved); d.clean = False
    face_mark(d)
    if not mood_face(d, brow=hair, ey=14, my=60, bt=9):
        eyes(d)
    d.rbot = bot
    return d


def servant():
    def eyes(d):
        soft_brow(d, -44, -22, -0.22, w=16, t=9, color="#2E2622"); soft_brow(d, 26, -22, 0.22, w=16, t=9, color="#2E2622")
        oval_eye(d, -42, 14, w=18, h=25); oval_eye(d, 24, 14, w=18, h=25)
        line_mouth(d, "smile", -8, 60, w=24)
    return _servant("servant", 41, "#4C6FA8", "#2A2F4A", 140, 176, 346, eyes, "#2E2622", False)


def servant2():
    def eyes(d):
        soft_brow(d, -44, -18, 0.0, w=18, t=11, color="#7A7680"); soft_brow(d, 26, -18, 0.0, w=18, t=11, color="#7A7680")
        lid_eye(d, -42, 16, w=16, h=20, lid=27, cover=0.52); lid_eye(d, 24, 16, w=16, h=20, lid=27, cover=0.52)
        d.add(f'<path d="M -22,62 Q -8,70 8,62" fill="none" {ink(6)}/>')
    return _servant("servant2", 43, "#8A6A48", "#4A3424", 158, 214, 326, eyes, "#8E8A94", False)


def eboshi(d, color="#1B1920"):
    """a court official's small black lacquered cap, tied with a white cord under it"""
    cap = "M -58,-88 C -62,-132 -36,-160 2,-162 C 40,-160 64,-132 58,-88 C 30,-98 -30,-98 -58,-88 Z"
    def inner(d):
        d.add(turned(14) + '<path d="M -30,-140 Q 0,-150 34,-138" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.18"/></g>')
    clean_shape(d, cap, color, light=0.3, dark=0.3, inner=inner)
    d.add(f'<path d="M -60,-90 C -30,-102 30,-102 60,-90" fill="none" stroke="{INK}" stroke-width="11" stroke-linecap="round"/>')
    d.add(f'<path d="M -60,-90 C -30,-102 30,-102 60,-90" fill="none" stroke="#EDE8DC" stroke-width="5" stroke-linecap="round"/>')


def _official(cid, seed, robe, wing, wt, wb, bot, eyes, brow="#2E2622"):
    """a castle official in formal dress: a robe with stiff shoulder wings (kamishimo) in a plain colour, a family crest
    on each wing, a fan tucked in the sash, hands folded in front, a small black court cap"""
    d = Doc(cid, seed=seed)
    d.vb = (-300, -200, 600, 790)
    top = 90
    legs(d, bot, "#EDE8DC", strap="#4A3424")
    def inner(d):
        wrap(d, top, wt, wing, under="#F1ECE0", sash="#2A2630", sash_y=150, wb=wb, knot=0)
        for k in range(8):   # pleats of the hakama trousers
            x = -wb/2 + 22 + k * (wb - 30) / 7
            d.add(f'<path d="M {x},{top+190} L {x-3},{bot+16}" stroke="{mix(robe, INK, 0.35)}" stroke-width="3" opacity="0.8"/>')
        d.add(f'<rect x="30" y="{top+130}" width="12" height="62" rx="4" fill="#E9E2CC" {ink(3)} transform="rotate(-14 36 {top+160})"/>')   # the fan in the sash
    painted(d, bell(top, bot, wt, wb), robe, rim="#E4ECF8", rim_op=0.5, folds=[(-56, top + 196, bot), (-6, top + 200, bot), (52, top + 196, bot)], inner=inner)
    for s in (-1, 1):   # stiff shoulder wings
        p = f"M {s*30},{top-12} L {s*(wt/2+44)},{top-24} L {s*(wt/2+30)},{top+26} L {s*(wt/2-8)},{top+40} Z"
        painted(d, p, wing, rim="#ffffff", rim_op=0.35, dark_side=-1)
        crest(d, s * (wt/2 + 6), top + 8, 11, "#F4EFE2")
    for k, s in ((0, 1), (1, -1)):   # hands folded together in front of the sash
        rest_rec(d, k, (s * (wt/2 - 6), top + 46), [None, (s * (wt/2 + 22), top + 110)], (s * 14, top + 153))
        if RIG.get(f"a{k}"): rig_arm(d, k, (s * (wt/2 - 6), top + 46), None, None, r=17)
        else:
            arm(d, [(s * (wt/2 - 6), top + 46), (s * (wt/2 + 22), top + 110), (s * 14, top + 150)])
            hand(d, -12 if s < 0 else 14, top + 150 + (2 if s > 0 else 0), r=17)
    rig_mark(d, "H"); head(d); head_line(d)
    d.clean = True; eboshi(d); d.clean = False
    face_mark(d)
    if not mood_face(d, brow=brow, ey=14, my=60, bt=9):
        eyes(d)
    d.rbot = bot
    return d


def official():
    def eyes(d):
        soft_brow(d, -44, -20, 0.12, w=19, t=10, color=INK); soft_brow(d, 26, -20, -0.12, w=19, t=10, color=INK)
        drop_eye(d, -42, 8, w=20, h=16, lid=32); drop_eye(d, 24, 8, w=20, h=16, lid=32)
        thin_stache(d, -8, 46); line_mouth(d, "smile", -8, 64, w=22)
    return _official("official", 51, "#3E4A3A", "#5E7A52", 150, 196, 350, eyes)


def official2():
    def eyes(d):
        soft_brow(d, -44, -24, -0.2, w=16, t=12, color="#7A7680"); soft_brow(d, 26, -24, 0.2, w=16, t=12, color="#7A7680")
        oval_eye(d, -42, 12, w=16, h=22); oval_eye(d, 24, 12, w=16, h=22)
        d.add(f'<path d="M -24,64 Q -8,58 8,64" fill="none" {ink(6)}/>')
        for x in (-60, 44): d.add(f'<path d="M {x-8},30 L {x+8},30" stroke="#C9A0A8" stroke-width="5" stroke-linecap="round" opacity="0.6"/>')
    return _official("official2", 53, "#5A2A30", "#8E3A40", 170, 232, 330, eyes, "#7A7680")


def official3():
    def eyes(d):
        soft_brow(d, -44, -16, 0.0, w=20, t=9, color=INK); soft_brow(d, 26, -16, 0.0, w=20, t=9, color=INK)
        lid_eye(d, -42, 18, w=16, h=22, lid=28, cover=0.36); lid_eye(d, 24, 18, w=16, h=22, lid=28, cover=0.36)
        line_mouth(d, "smirk", -8, 64, w=24)
    return _official("official3", 55, "#2E3550", "#4A5C8A", 136, 172, 364, eyes)


CHARS = {"ninja": ninja, "ninja2": ninja2, "shogun": shogun, "guard": guard, "guard2": guard2, "guard3": guard3, "servant": servant, "servant2": servant2, "official": official, "official2": official2, "official3": official3}


WALKERS = ("ninja", "ninja2", "servant", "guard")
VARS = ("", "blink", "talk", "talk2", "talk_blink", "m_smirk", "m_shock", "m_happy", "m_angry", "m_worried")


def render(names, outdir, scale=1.5, variants=False):
    """rest poses, or (variants=True) every face x head turn for animation: NAME[_face][_l|_r].png
    face = blink / talk (mouth open) / talk_blink / m_<mood>; l, r = the head turned left or right"""
    os.makedirs(outdir, exist_ok=True); args = []
    for n in names:
        wk = [None] + ([0, 1, 2, 3] if variants and n in WALKERS else [])
        for w, v0 in [(None, v) for v in (VARS if variants else ("",))] + [(w, v) for w in wk[1:] for v in ("", "blink", "m_happy", "m_shock")]:
            for tn in (("", "l", "r") if variants else ("",)):
                FACE.update(fan=None, spear=None); FACE["walk"] = w
                FACE["turn"] = {"": 0, "l": -1, "r": 1}[tn]
                FACE["blink"], FACE["talk"], FACE["happy"] = "blink" in v0, (2 if "talk2" in v0 else "talk" in v0), False
                FACE["mood"] = v0[2:] if v0.startswith("m_") else None
                name = n + (f"_wk{w}" if w is not None else "") + "".join("_" + x for x in (v0, tn) if x)
                with open(f"{outdir}/{name}.svg", "w") as f:
                    f.write(CHARS[n]().svg())
                args += [f"{outdir}/{name}.svg", f"{outdir}/{name}.png"]
    FACE["blink"] = FACE["talk"] = False; FACE["mood"] = None; FACE["turn"] = 0; FACE["walk"] = None
    subprocess.run(["node", os.path.join(HERE, "../../dipper-short/chars2d/render_svg.js"), str(scale)] + args, check=True)


POSESETS = {   # pose -> (FACE overrides, faces)
    "shogun": {**{f"fan{k}": ({"fan": k}, ("", "blink", "talk", "talk2", "talk_blink", "m_happy", "m_smirk")) for k in (0, 1, 2)},
               "nf": ({"fan": "off"}, ("", "blink", "talk", "talk2", "talk_blink", "m_happy", "m_smirk", "m_shock", "m_worried", "m_angry"))},
    "guard": {"th": ({"spear": -86}, ("", "blink", "m_angry", "m_smirk", "m_happy"))},
}
POSESETS["guard2"] = POSESETS["guard3"] = POSESETS["guard"]


def render_poses(names, outdir, scale=1.5):
    os.makedirs(outdir, exist_ok=True); args = []
    for n in names:
        for pose, (ov, faces) in POSESETS.get(n, {}).items():
            for v0 in faces:
                for tn in ("", "l", "r"):
                    FACE.update({"walk": None, "fan": None, "spear": None, **ov})
                    FACE["turn"] = {"": 0, "l": -1, "r": 1}[tn]
                    FACE["blink"], FACE["talk"], FACE["happy"] = "blink" in v0, (2 if "talk2" in v0 else "talk" in v0), False
                    FACE["mood"] = v0[2:] if v0.startswith("m_") else None
                    name = f"{n}_{pose}" + "".join("_" + x for x in (v0, tn) if x)
                    with open(f"{outdir}/{name}.svg", "w") as f:
                        f.write(CHARS[n]().svg())
                    args += [f"{outdir}/{name}.svg", f"{outdir}/{name}.png"]
    FACE.update(blink=False, talk=False, mood=None, turn=0, walk=None, fan=None, spear=None)
    if args:
        subprocess.run(["node", os.path.join(HERE, "../../dipper-short/chars2d/render_svg.js"), str(scale)] + args, check=True)


def lineup(names, outdir):
    from PIL import Image, ImageDraw
    ims = [Image.open(f"{outdir}/{n}.png") for n in names]
    docs = [CHARS[n]() for n in names]
    # line the heads' feet up: every figure's ground line is its view box bottom minus a fixed margin
    H = max(i.height for i in ims) + 40; W = sum(i.width for i in ims) - 190 * (len(ims) - 1) + 40
    out = Image.new("RGB", (W, H), "#EFE9DC"); x = 20
    for im, dc in zip(ims, docs):
        out.paste(im, (x, H - im.height - 20), im); x += im.width - 190
    out.save(f"{outdir}/lineup.png")


if __name__ == "__main__":
    var = "--variants" in sys.argv; pz = "--poses" in sys.argv; argv = [a for a in sys.argv[1:] if a not in ("--variants", "--poses")]
    names = argv[1:] or list(CHARS)
    if pz:
        render_poses(names, argv[0]); print("done"); sys.exit()
    render(names, argv[0], variants=var)
    if not var: lineup(names, argv[0])
    print("done")
