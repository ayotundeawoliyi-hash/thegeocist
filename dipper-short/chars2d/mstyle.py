"""Characters drawn like the reference mayor: a tall bell body, a round head,
thin ink legs, soft painted shading, a light rim along one edge, round 3D boots
and a slight hand-drawn wobble. Rendered by Chromium (render_svg.js) for the filters.

Units: head about 206 wide, centre (0, 0), +y down. Characters face viewer-left.
"""
import os, sys, subprocess

INK = os.environ.get("PUPINK", "#18151C")   # the puppy cast uses a softer brown ink and a finer line (PUPLINE)
SW = 10.5
FINE = float(os.environ.get("PUPLINE", "1"))
VB = (-230, -190, 460, 780)
HERE = os.path.dirname(os.path.abspath(__file__))
FACE = {"blink": False, "talk": False, "happy": False, "mood": None, "turn": 0, "stick": False, "pose": ""}   # sprite variants for animation


def mix(a, b, t):
    a = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(a, b))


def ink(w=SW):
    w = w if w < 7 else max(6, w * FINE)
    return f'stroke="{INK}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'


class Doc:
    def __init__(self, cid, seed=3):
        self.cid, self.defs, self.body, self.n = cid, [], [], 0
        self.over, self.clean = [], False
        self.face_at = None
        self.vb = VB
        self.defs.append(
            f'<filter id="{cid}_wob" x="-10%" y="-10%" width="120%" height="120%">'
            f'<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="{seed}"/>'
            f'<feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>')
        for s in (2, 5, 9, 14):
            self.defs.append(f'<filter id="{cid}_b{s}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{s}"/></filter>')

    def blur(self, s):
        return f'filter="url(#{self.cid}_b{s})"'

    def uid(self, s):
        self.n += 1
        return f"{self.cid}_{s}{self.n}"

    def lin(self, stops, x1=0, y1=0, x2=1, y2=0):
        i = self.uid("g")
        st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
        self.defs.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>')
        return f"url(#{i})"

    def rad(self, stops, cx=0.4, cy=0.35, r=0.7):
        i = self.uid("r")
        st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
        self.defs.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>')
        return f"url(#{i})"

    def clip(self, shape):
        i = self.uid("c")
        self.defs.append(f'<clipPath id="{i}">{shape}</clipPath>')
        return i

    def add(self, s):
        (self.over if self.clean else self.body).append(s)

    def svg(self, scale=1.0):
        x, y, w, h = self.vb
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*scale:.0f}" height="{h*scale:.0f}" '
                f'viewBox="{x} {y} {w} {h}"><defs>{"".join(self.defs)}</defs>'
                f'<g filter="url(#{self.cid}_wob)">{self.body_svg()}</g>{"".join(self.over)}</svg>')

    def body_svg(self):
        """the head-turn trick of the reference: eyes, brows, glasses, moustache and mouth slide toward one side of the
        round head (and squeeze a little), so a flat face reads as turned left or right"""
        t = FACE.get("turn", 0)
        if not t or self.face_at is None:
            return "".join(self.body)
        a, b = self.body[:self.face_at], self.body[self.face_at:]
        return "".join(a) + f'<g transform="translate({t * 26},2) translate(-8,20) scale(0.9,1) translate(8,-20)">' + "".join(b) + "</g>"


# ------------------------------------------------------------------ shapes

def bell(top, bot, wt, wb, rt=22, sag=24):
    """Mayor-style body: narrow rounded top, straight flaring sides, a round curved hem."""
    a, b = wt / 2, wb / 2
    return (f"M {-a+rt},{top} L {a-rt},{top} Q {a},{top} {a+2},{top+rt} "
            f"L {b-4},{bot-52} C {b+2},{bot-20} {b-8},{bot+4} {b-46},{bot+10} "
            f"Q 0,{bot+sag+10} {-b+46},{bot+10} C {-b+8},{bot+4} {-b-2},{bot-20} {-b+4},{bot-52} "
            f"L {-a-2},{top+rt} Q {-a},{top} {-a+rt},{top} Z")


def painted(d, path, color, rim="#ffffff", rim_op=0.75, folds=(), dark_side=-1, inner=None):
    """Fill a shape with soft painted shading: base, soft dark side, folds, light rim."""
    cid = d.clip(f'<path d="{path}"/>')
    dark, lite = mix(color, INK, 0.45), mix(color, "#ffffff", 0.22)
    d.add(f'<g clip-path="url(#{cid})">')
    d.add(f'<path d="{path}" fill="{color}"/>')
    # soft darker half on the shadow side, soft light on the other
    d.add(f'<rect x="{-300 if dark_side < 0 else 30}" y="-400" width="270" height="1400" fill="{dark}" opacity="0.55" {d.blur(14)}/>')
    d.add(f'<rect x="{-20 if dark_side < 0 else -250}" y="-400" width="120" height="1400" fill="{lite}" opacity="0.35" {d.blur(14)}/>')
    for x, y0, y1 in folds:
        d.add(f'<path d="M {x},{y0} Q {x+3},{(y0+y1)/2} {x-2},{y1}" fill="none" stroke="{lite}" stroke-width="3" opacity="0.55" {d.blur(2)}/>')
        d.add(f'<path d="M {x+5},{y0+10} Q {x+8},{(y0+y1)/2} {x+3},{y1}" fill="none" stroke="{dark}" stroke-width="4" opacity="0.5" {d.blur(2)}/>')
    if inner:
        d.add(f'<g transform="translate({FACE.get("turn", 0) * 12},0)">')
        inner(d)
        d.add('</g>')
    # light rim inside the outline on the lit edge (reference: white rim on the robe's right side)
    # light rim on the lit (right) side and bottom-right only, like the reference robe
    rc = d.clip('<rect x="10" y="-400" width="400" height="1400"/>')
    d.add(f'<g clip-path="url(#{rc})"><path d="{path}" fill="none" stroke="{rim}" stroke-width="7" opacity="{rim_op}" '
          f'transform="translate(-9,-6)" {d.blur(2)}/></g>')
    d.add(f'<path d="{path}" fill="none" stroke="{INK}" stroke-width="16" opacity="0.35" transform="translate(-6,8)" {d.blur(5)}/>')
    d.add('</g>')
    d.add(f'<path d="{path}" fill="none" {ink()}/>')


def leg(d, pts, w=9.5):
    (ax, ay), (bx, by), (cx, cy) = pts
    d.add(f'<path d="M {ax},{ay} Q {bx},{by} {cx},{cy}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round"/>')


def arm(d, pts, w=9):
    leg(d, pts, w)


def hand(d, x, y, r=19):
    d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"/>')


# arm gestures for acting (FACE["pose"]): (cid, pose, arm) -> (shoulder/elbow/hand points, hand centre[, hand r]).
# Head centre is (0, 0), the coat top is y 90; every arm still starts on the shoulder outline.
POSES = {
    ("general", "wide", 0): ([(71, 138), (150, 112), (178, 50)], (180, 46)),
    ("general", "wide", 1): ([(-69, 140), (-150, 112), (-178, 50)], (-180, 46)),
    ("general", "fist", 1): ([(-69, 140), (-150, 130), (-150, 40)], (-150, 34), 22),
    ("general", "hips", 0): ([(71, 138), (150, 180), (100, 244)], (100, 244)),
    ("general", "hips", 1): ([(-69, 140), (-150, 180), (-100, 244)], (-100, 244)),
    ("eng", "point", 1): ([(67, 136), (140, 120), (136, 30)], (136, 26)),
    ("eng", "shrug", 0): ([(-67, 136), (-140, 190), (-160, 128)], (-162, 124)),
    ("eng", "shrug", 1): ([(67, 136), (140, 190), (160, 128)], (162, 124)),
    ("rival", "present", 1): ([(-67, 136), (-130, 180), (-170, 150)], (-172, 148)),
    ("pilot", "down", 1): ([(-70, 136), (-112, 220), (-100, 292)], (-100, 296)),
    ("pilot", "up", 0): ([(72, 136), (150, 100), (150, 20)], (150, 14)),
    ("pilot", "up", 1): ([(-70, 136), (-150, 100), (-150, 20)], (-150, 14)),
    ("radar", "point", 1): ([(-64, 136), (-140, 150), (-186, 112)], (-188, 110)),
    ("radar", "shrug", 0): ([(66, 136), (138, 190), (158, 128)], (160, 124)),
    ("radar", "shrug", 1): ([(-64, 136), (-138, 190), (-158, 128)], (-160, 124)),
}
POSE_SET = {"general": ("wide", "fist", "hips"), "eng": ("point", "shrug"), "rival": ("present",), "pilot": ("down", "up"), "radar": ("point", "shrug")}


def posed(cid, k, pts, hp, r=19):
    """the arm k of cid in the current pose (or its resting arm): (points, hand x, hand y, hand r)"""
    p = POSES.get((cid, FACE.get("pose", ""), k))
    if p:
        return p[0], p[1][0], p[1][1], (p[2] if len(p) > 2 else 19)
    return pts, hp[0], hp[1], r


def boot(d, x, top, color="#1E1C22", w=46, h=72, toe=1):
    """Boot like the reference: a rounded column, a rounded top, a soft cylinder shade,
    one soft light streak and a few fringe strokes at the foot, with a drawn outline."""
    bot = top + h
    dark, lite = mix(color, "#000000", 0.45), mix(color, "#ffffff", 0.3)
    toe_x = x - toe * 6
    path = (f"M {x-w/2+8},{top} Q {x-w/2},{top} {x-w/2},{top+12} L {x-w/2-1},{bot-16} "
            f"Q {toe_x-w/2-6},{bot-8} {toe_x-w/2-2},{bot+2} L {x+w/2-2},{bot+2} "
            f"Q {x+w/2+3},{bot-4} {x+w/2+1},{bot-16} L {x+w/2},{top+12} Q {x+w/2},{top} {x+w/2-8},{top} Z")
    cid = d.clip(f'<path d="{path}"/>')
    g = d.lin([(0, dark), (0.3, lite), (0.55, color), (1, dark)])
    d.add(f'<g clip-path="url(#{cid})"><path d="{path}" fill="{g}"/>'
          f'<ellipse cx="{x}" cy="{top+2}" rx="{w*0.48}" ry="9" fill="{lite}" opacity="0.55" {d.blur(2)}/>'
          f'<path d="M {x-w*0.2},{top+16} L {x-w*0.22},{bot-14}" stroke="#ffffff" stroke-width="4" opacity="0.28" stroke-linecap="round" {d.blur(2)}/>'
          f'<rect x="{x-w}" y="{bot-12}" width="{2*w}" height="20" fill="{dark}" opacity="0.6" {d.blur(5)}/></g>')
    for k in range(3):   # fringe strokes at the foot (reference)
        xx = toe_x - w * 0.2 + k * 7
        d.add(f'<path d="M {xx},{bot-16} L {xx-3},{bot-2}" stroke="{lite}" stroke-width="2.2" opacity="0.6" stroke-linecap="round"/>')
    d.add(f'<path d="{path}" fill="none" {ink(6.5)}/>')


def laces(d, x, top, n=3, color="#F2E4C0"):
    was, d.clean = d.clean, False
    for k in range(n):
        y = top + 16 + k * 13
        for a, b in (((x-9, y), (x+9, y+9)), ((x+9, y), (x-9, y+9))):
            d.add(f'<path d="M {a[0]},{a[1]} L {b[0]},{b[1]}" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
            d.add(f'<path d="M {a[0]},{a[1]} L {b[0]},{b[1]}" stroke="{color}" stroke-width="3.4" stroke-linecap="round"/>')
    d.clean = was


def stand(d, bot, color="#1E1C22", laced=False):
    """Legs and tall boots exactly like the general."""
    leg(d, [(-44, bot - 10), (-52, bot + 60), (-44, bot + 112)])
    leg(d, [(40, bot - 10), (46, bot + 66), (40, bot + 124)])
    for x, t in ((-44, bot + 106), (40, bot + 118)):
        boot(d, x, t, color=color)
        if laced:
            laces(d, x, t)


def head(d):
    cid = d.clip('<circle cx="0" cy="0" r="103"/>')
    d.add(f'<g clip-path="url(#{cid})"><circle cx="0" cy="0" r="103" fill="#FBFAFC"/>'
          f'<circle cx="10" cy="9" r="104" fill="none" stroke="#B9B4C6" stroke-width="30" opacity="0.8" {d.blur(9)}/>'
          f'<circle cx="-30" cy="-34" r="40" fill="#ffffff" opacity="0.9" {d.blur(14)}/></g>')
    return cid


def head_line(d):
    d.add(f'<circle cx="0" cy="0" r="103" fill="none" {ink()}/>')


def soft_brow(d, x, y, ang, w=20, color="#8E8A94", t=11):
    import math
    dx, dy = math.cos(ang) * w, math.sin(ang) * w
    d.add(f'<path d="M {x-dx},{y-dy} L {x+dx},{y+dy}" stroke="{color}" stroke-width="{t}" stroke-linecap="round"/>')
    d.add(f'<path d="M {x-dx},{y-dy} L {x+dx},{y+dy}" stroke="#ffffff" stroke-width="{t*0.3}" stroke-linecap="round" opacity="0.35" transform="translate(-1,-2)"/>')


def angry_eye(d, x, y, side, w=22, h=27, lid=42, slant=10):
    """Reference eye: a thick slanted lid line with a narrow black drop hanging under it."""
    t = slant * side          # side -1: the eye on viewer-left, lid rises outward
    ly0, ly1 = y - t * 0.5, y + t * 0.5
    def ly(xx):
        return ly0 + (ly1 - ly0) * (xx - (x - lid / 2)) / lid
    a, b = x - w / 2, x + w / 2
    if FACE["blink"]:
        d.add(f'<path d="M {x-lid/2},{ly0} L {x+lid/2},{ly1}" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
        d.add(f'<path d="M {a},{ly(a)+2} Q {x},{y+12} {b},{ly(b)+2}" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
        return
    d.add(f'<path d="M {a},{ly(a)} L {b},{ly(b)} C {b+1},{ly(b)+h*0.8} {x+w*0.2},{y+h} {x},{y+h} '
          f'C {x-w*0.2},{y+h} {a-1},{ly(a)+h*0.8} {a},{ly(a)} Z" fill="{INK}"/>')
    d.add(f'<path d="M {x-lid/2},{ly0} L {x+lid/2},{ly1}" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')


def stache(d, x, y, color="#B5B1B9"):
    p = (f"M {x},{y-6} Q {x-16},{y-14} {x-34},{y-4} Q {x-44},{y+2} {x-40},{y+14} Q {x-32},{y+4} {x-18},{y+8} "
         f"Q {x-6},{y+10} {x},{y+4} Q {x+6},{y+10} {x+18},{y+8} Q {x+32},{y+4} {x+40},{y+14} "
         f"Q {x+44},{y+2} {x+34},{y-4} Q {x+16},{y-14} {x},{y-6} Z")
    cid = d.clip(f'<path d="{p}"/>')
    d.add(f'<path d="{p}" fill="{color}"/>')
    d.add(f'<g clip-path="url(#{cid})"><path d="M {x-36},{y+10} Q {x},{y} {x+36},{y+10}" stroke="{mix(color, INK, 0.4)}" stroke-width="7" fill="none" {d.blur(2)}/>'
          f'<path d="M {x-28},{y-4} Q {x-14},{y-8} {x-4},{y-2} M {x+4},{y-2} Q {x+14},{y-8} {x+28},{y-4}" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.7"/></g>')
    d.add(f'<path d="{p}" fill="none" {ink(4.5)}/>')


def shout(d, x, y, rx=16, ry=19):
    """Round open mouth like the reference: dark oval, teeth on top, pink tongue."""
    cy = y + ry
    cid = d.clip(f'<ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}"/>')
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#5E1A28"/>'
          f'<rect x="{x-rx}" y="{cy-ry}" width="{2*rx}" height="{ry*0.55}" fill="#ffffff"/>'
          f'<ellipse cx="{x}" cy="{cy+ry*0.75}" rx="{rx*0.7}" ry="{ry*0.5}" fill="#EC8E9C"/></g>')
    d.add(f'<ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}" fill="none" {ink(5.5)}/>')


def laugh(d, x, y, w=44, h=34):
    """Reference laugh: a wide open D mouth, white top teeth, pink tongue, thick ink edge."""
    p = f"M {x-w/2},{y} Q {x},{y-6} {x+w/2},{y} Q {x+w*0.42},{y+h} {x},{y+h} Q {x-w*0.42},{y+h} {x-w/2},{y} Z"
    cid = d.clip(f'<path d="{p}"/>')
    d.add(f'<g clip-path="url(#{cid})"><path d="{p}" fill="#5E1A28"/><rect x="{x-w/2}" y="{y-8}" width="{w}" height="{h*0.38+8}" fill="#ffffff"/>'
          f'<ellipse cx="{x}" cy="{y+h*0.95}" rx="{w*0.3}" ry="{h*0.35}" fill="#EC8E9C"/></g>')
    d.add(f'<path d="{p}" fill="none" {ink(5.5)}/>')


def mood_face(d, brow="#8E8A94", ey=14, my=58, bt=8.5):
    """A story reaction in place of the resting face (FACE['mood']), kept small and natural like the reference:
    happy = content (sleepy lids, soft smile), shock = surprised (lids up, small o), angry = annoyed (slanted lids,
    small frown), worried (lids tilted up inside, tight mouth), smirk (relaxed lids, one-sided smile).
    Eyes sit at x -42 and 24 like every resting face; returns False when no mood is set."""
    m = FACE.get("mood")
    if not m:
        return False
    if m == "happy":
        soft_brow(d, -44, ey - 32, -0.08, w=18, t=bt, color=brow); soft_brow(d, 26, ey - 32, 0.08, w=18, t=bt, color=brow)
        lid_eye(d, -42, ey, w=18, h=22, lid=30, cover=0.55); lid_eye(d, 24, ey, w=18, h=22, lid=30, cover=0.55)
        d.add(f'<path d="M -26,{my+2} Q -8,{my+16} 12,{my+2}" fill="none" {ink(6)}/>')
    elif m == "shock":
        soft_brow(d, -44, ey - 38, -0.18, w=17, t=bt, color=brow); soft_brow(d, 26, ey - 38, 0.18, w=17, t=bt, color=brow)
        for ex in (-42, 24):
            d.add(f'<ellipse cx="{ex}" cy="{ey}" rx="12" ry="16" fill="{INK}"/>')
        shout(d, -8, my - 2, rx=9, ry=11)
    elif m == "angry":
        soft_brow(d, -42, ey - 24, 0.3, w=19, t=bt + 1, color=brow); soft_brow(d, 24, ey - 24, -0.3, w=19, t=bt + 1, color=brow)
        angry_eye(d, -42, ey - 2, 1, h=18, slant=8); angry_eye(d, 24, ey - 2, -1, h=18, slant=8)
        d.add(f'<path d="M -22,{my+10} Q -8,{my} 6,{my+10}" fill="none" {ink(6)}/>')
    elif m == "worried":
        soft_brow(d, -44, ey - 30, -0.3, w=17, t=bt, color=brow); soft_brow(d, 26, ey - 30, 0.3, w=17, t=bt, color=brow)
        lid_eye(d, -42, ey + 2, w=17, h=22, lid=28, cover=0.3, tilt=-6); lid_eye(d, 24, ey + 2, w=17, h=22, lid=28, cover=0.3, tilt=6)
        line_mouth(d, "wavy", -8, my + 4, w=26)
    elif m == "smirk":
        soft_brow(d, -44, ey - 32, 0.06, w=18, t=bt, color=brow); soft_brow(d, 26, ey - 34, -0.06, w=18, t=bt, color=brow)
        lid_eye(d, -42, ey, w=17, h=22, lid=29, cover=0.5); lid_eye(d, 24, ey, w=17, h=22, lid=29, cover=0.5)
        x = -8
        d.add(f'<path d="M {x-18},{my+8} Q {x-4},{my+11} {x+8},{my+8} Q {x+20},{my+5} {x+24},{my-6}" fill="none" {ink(6)}/>')
    return True


def turned(k, y=0):
    """a group that slides with the head turn, so hat fronts, badges and stripes turn with the face"""
    return f'<g transform="translate({FACE.get("turn", 0) * k},{y})">'


def officer_cap(d, color="#56643A"):
    dark, lite = mix(color, INK, 0.4), mix(color, "#ffffff", 0.2)
    # band
    band = "M -98,-90 L 98,-90 L 95,-52 Q 0,-38 -95,-52 Z"
    cid = d.clip(f'<path d="{band}"/>')
    d.add(f'<path d="{band}" fill="#2A2621"/>')
    d.add(f'<g clip-path="url(#{cid})"><path d="M -98,-66 Q 0,-54 98,-66" stroke="#4A433A" stroke-width="8" fill="none" {d.blur(5)}/></g>')
    d.add(f'<path d="{band}" fill="none" {ink()}/>')
    # crown: a wide soft oval seen from a little above
    crown = "M -100,-86 C -158,-96 -132,-150 0,-152 C 132,-150 158,-96 100,-86 Q 0,-70 -100,-86 Z"
    cid = d.clip(f'<path d="{crown}"/>')
    d.add(f'<path d="{crown}" fill="{color}"/>')
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="-30" cy="-128" rx="80" ry="16" fill="{lite}" opacity="0.7" {d.blur(9)}/>'
          f'<path d="M -150,-92 Q 0,-70 150,-92" stroke="{dark}" stroke-width="16" fill="none" opacity="0.7" {d.blur(6)}/>'
          '</g>')
    d.add(f'<path d="{crown}" fill="none" {ink()}/>')
    # gold cord
    d.add(f'<path d="M -92,-60 Q 0,-46 92,-60" fill="none" stroke="#7A5A12" stroke-width="7"/>')
    d.add(f'<path d="M -92,-61 Q 0,-47 92,-61" fill="none" stroke="#E9BE45" stroke-width="3.4"/>')
    # visor: glossy black
    vis = "M -102,-56 Q -40,-44 24,-52 Q -18,-32 -110,-40 Q -120,-50 -102,-56 Z"
    g = d.lin([(0, "#3E3A44"), (1, "#0E0C10")], 0, 0, 0, 1)
    d.add(turned(16) + f'<path d="{vis}" fill="{g}" {ink(6)}/></g>')
    # badge
    gb = d.rad([(0, "#FFE9A0"), (0.6, "#E2B53A"), (1, "#9C7414")], 0.35, 0.3, 0.8)
    d.add(turned(30) + f'<path d="M -34,-104 L -18,-80 L -34,-62 L -50,-80 Z" fill="{gb}" {ink(4)}/>'
          f'<circle cx="-34" cy="-81" r="6" fill="#C23A2E" {ink(2)}/></g>')


def gold_button(d, x, y, r=6.5):
    g = d.rad([(0, "#FFF0B0"), (0.55, "#E2B53A"), (1, "#8E6A10")], 0.35, 0.3, 0.8)
    d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{g}" {ink(2.6)}/>')


# ------------------------------------------------------------------ characters

def general():
    d = Doc("gen", seed=5)
    d.vb = (-380, -190, 760, 780)      # wider, so the pointer stick fits (centre unchanged)
    top, bot, wt, wb = 90, 354, 150, 214
    coat = "#56643A"
    # legs and boots first (behind the coat)
    stand(d, bot)
    # far arm, hand on the hip
    p0 = posed("general", 0, [(wt/2 - 4, top + 48), (wt/2 + 52, top + 96), (wt/2 + 26, top + 150)], (wt/2 + 28, top + 152))
    arm(d, p0[0])
    hand(d, *p0[1:])
    # coat
    body = bell(top, bot, wt, wb)
    def inner(d):
        # wide turned-down collar with lapels
        col = mix(coat, INK, 0.22)
        lap = (f"M {-wt/2-10},{top-6} L {wt/2+10},{top-6} L {wt/2+6},{top+44} Q {wt/2-20},{top+52} 14,{top+92} "
               f"L -14,{top+92} Q {-wt/2+20},{top+52} {-wt/2-6},{top+44} Z")
        d.add(f'<path d="{lap}" fill="{col}"/>')
        d.add(f'<path d="M -30,{top-6} L 30,{top-6} L 0,{top+80} Z" fill="#CDBB8A"/>')
        d.add(f'<path d="M -9,{top+6} L 9,{top+6} L 6,{top+18} L -6,{top+18} Z" fill="#3A3420" {ink(2.4)}/>')
        d.add(f'<path d="M -6,{top+18} L 6,{top+18} L 7,{top+62} L 0,{top+72} L -7,{top+62} Z" fill="#3A3420" {ink(2.4)}/>')
        d.add(f'<path d="M -30,{top-6} L 0,{top+80} L 30,{top-6}" fill="none" {ink(3.4)}/>')
        d.add(f'<path d="{lap}" fill="none" stroke="{INK}" stroke-width="3.6" stroke-linejoin="round"/>')
        d.add(f'<path d="M {-wt/2},{top+50} Q -40,{top+66} -14,{top+92} M {wt/2},{top+50} Q 40,{top+66} 14,{top+92}" fill="none" stroke="{mix(coat, '#ffffff', 0.3)}" stroke-width="2.5" opacity="0.5"/>')
        # belt
        by = top + 150
        d.add(f'<path d="M {-wb/2},{by} Q 0,{by+8} {wb/2},{by} L {wb/2},{by+20} Q 0,{by+28} {-wb/2},{by+20} Z" fill="#5A3A22" stroke="{INK}" stroke-width="3.4"/>')
        gb = d.rad([(0, "#FFF0B0"), (0.6, "#E2B53A"), (1, "#8E6A10")], 0.35, 0.3, 0.8)
        d.add(f'<rect x="-16" y="{by-2}" width="32" height="28" rx="5" fill="{gb}" {ink(3.4)}/>')
        d.add(f'<rect x="-8" y="{by+6}" width="16" height="12" rx="2" fill="#5A3A22"/>')
        # two rows of gold buttons
        for k in range(3):
            for x in (-30, 30):
                gold_button(d, x * (1 + k * 0.06), top + 100 + k * 22)
        for x in (-42, 42):
            gold_button(d, x, by + 50)
        # ribbon bar and a hanging star on the chest
        cols = ["#C0392B", "#F3F0E6", "#2A57A6", "#2E7D4F", "#E2B53A", "#7A3E9C"]
        for i, c in enumerate(cols):
            xx, yy = 34 + (i % 3) * 14, top + 58 + (i // 3) * 11
            d.add(f'<rect x="{xx}" y="{yy}" width="14" height="11" rx="2" fill="{c}" stroke="{INK}" stroke-width="1.8"/>')
        d.add(f'<path d="M -66,{top+56} L -50,{top+56} L -53,{top+80} L -63,{top+80} Z" fill="#2A57A6" {ink(2.2)}/>')
        gs = d.rad([(0, "#FFF0B0"), (0.6, "#E2B53A"), (1, "#8E6A10")], 0.35, 0.3, 0.8)
        d.add(f'<path d="M -58,{top+76} l 6,12 l 13,1 l -10,8 l 4,13 l -13,-7 l -13,7 l 4,-13 l -10,-8 l 13,-1 Z" fill="{gs}" {ink(2.6)}/>')
        # gold shoulder boards
        for s in (-1, 1):
            d.add(f'<path d="M {s*(wt/2-44)},{top+2} L {s*(wt/2+4)},{top+4} Q {s*(wt/2+10)},{top+16} {s*(wt/2+2)},{top+24} L {s*(wt/2-44)},{top+20} Z" fill="#D9A92E" {ink(3)}/>')
    painted(d, body, coat, rim="#E8F0C8", rim_op=0.6,
            folds=[(-62, top + 176, bot), (-12, top + 176, bot), (48, top + 174, bot), (92, top + 170, bot - 10)],
            inner=inner)
    # near arm: pointing forward
    p1 = posed("general", 1, [(-wt/2 + 6, top + 50), (-wt/2 - 50, top + 70), (-wt/2 - 92, top + 58)], (-wt/2 - 98, top + 58))
    arm(d, p1[0])
    if FACE.get("stick"):
        # a long wooden map pointer with a brass tip, held out and down toward the table
        hx, hy = -wt/2 - 98, top + 58
        x0, y0, x1, y1 = hx + 22, hy - 12, hx - 196, hy + 104
        d.add(f'<path d="M {x0},{y0} L {x1},{y1}" stroke="{INK}" stroke-width="15" stroke-linecap="round"/>')
        d.add(f'<path d="M {x0},{y0} L {x1},{y1}" stroke="#9A6634" stroke-width="7.5" stroke-linecap="round"/>')
        d.add(f'<path d="M {x0},{y0-2} L {x1},{y1-2}" stroke="#D49A5C" stroke-width="2" stroke-linecap="round" opacity="0.8"/>')
        d.add(f'<circle cx="{x1}" cy="{y1}" r="8" fill="#E2B53A" {ink(4)}/>')
    hand(d, *p1[1:])
    # head
    head(d)
    head_line(d)
    d.clean = True
    officer_cap(d, coat)
    d.clean = False
    face_mark(d)
    if mood_face(d):
        stache(d, -10, 56)
        return d
    if FACE.get("happy"):
        # proud: brows up, eyes squeezed into happy arcs, a wide open grin under the moustache
        soft_brow(d, -44, -20, -0.1, w=22, t=8.5)
        soft_brow(d, 26, -20, 0.1, w=22, t=8.5)
        lid_eye(d, -42, 14, w=19, h=22, lid=32, cover=0.55); lid_eye(d, 24, 14, w=19, h=22, lid=32, cover=0.55)
        d.add(f'<path d="M -30,74 Q -10,88 10,74" fill="none" {ink(6)}/>')
        stache(d, -10, 56)
        return d
    soft_brow(d, -44, -14, 0.22, w=22, t=8.5)
    soft_brow(d, 26, -14, -0.22, w=22, t=8.5)
    angry_eye(d, -42, 14, 1)
    angry_eye(d, 24, 14, -1)
    stache(d, -10, 56)
    if FACE["talk"]:
        d.add(f'<path d="M -30,78 Q -10,64 10,78" fill="none" {ink(6)}/>')
    else:
        shout(d, -10, 66)
    return d


def body_path(top, bot, wt, wb, rt=24, sag=24, bulge=0):
    """Same construction as bell(), with optional bulging sides (round belly)."""
    a, b = wt / 2, wb / 2
    H = bot - top
    if not bulge:
        return bell(top, bot, wt, wb, rt, sag)
    return (f"M {-a+rt},{top} L {a-rt},{top} Q {a},{top} {a+3},{top+rt} "
            f"C {a+bulge},{top+H*0.35} {b+bulge},{top+H*0.6} {b-4},{bot-52} "
            f"C {b+2},{bot-20} {b-8},{bot+4} {b-46},{bot+10} "
            f"Q 0,{bot+sag+10} {-b+46},{bot+10} C {-b+8},{bot+4} {-b-2},{bot-20} {-b+4},{bot-52} "
            f"C {-b-bulge},{top+H*0.6} {-a-bulge},{top+H*0.35} {-a-3},{top+rt} "
            f"Q {-a},{top} {-a+rt},{top} Z")


def drop_eye(d, x, y, w=20, h=18, lid=34, tilt=0):
    """Flat heavy lid with a black drop under it (smug / calm)."""
    if FACE["blink"]:
        d.add(f'<path d="M {x-lid/2},{y-tilt/2} L {x+lid/2},{y+tilt/2}" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
        d.add(f'<path d="M {x-w/2},{y+2} Q {x},{y+12} {x+w/2},{y+2}" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
        return
    d.add(f'<path d="M {x-w/2},{y-tilt*0.2} L {x+w/2},{y+tilt*0.2} C {x+w/2+1},{y+h*0.8} {x+w*0.2},{y+h} {x},{y+h} '
          f'C {x-w*0.2},{y+h} {x-w/2-1},{y+h*0.8} {x-w/2},{y-tilt*0.2} Z" fill="{INK}"/>')
    d.add(f'<path d="M {x-lid/2},{y-tilt/2} L {x+lid/2},{y+tilt/2}" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')


def lid_eye(d, x, y, w=19, h=26, lid=30, cover=0.38, tilt=0):
    """Reference eye: a black oval with a thick lid line across its top (calm, half-lidded). tilt > 0 lowers the
    right end of the lid."""
    w, h, lid = w * 1.5, h * 1.4, lid * 1.25
    ly = y - h / 2 + h * cover
    if FACE["blink"]:
        d.add(f'<path d="M {x-lid/2},{ly-tilt/2} L {x+lid/2},{ly+tilt/2}" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
        d.add(f'<path d="M {x-w/2},{ly+3} Q {x},{ly+11} {x+w/2},{ly+3}" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
        return
    cid = d.clip(f'<path d="M {x-lid/2},{ly-tilt/2} L {x+lid/2},{ly+tilt/2} L {x+lid/2},{y+h} L {x-lid/2},{y+h} Z"/>')
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="{x}" cy="{y}" rx="{w/2}" ry="{h/2}" fill="{INK}"/></g>')
    d.add(f'<path d="M {x-lid/2},{ly-tilt/2} L {x+lid/2},{ly+tilt/2}" stroke="{INK}" stroke-width="7.5" stroke-linecap="round"/>')


def face_mark(d):
    d.face_at = len(d.body)


def oval_eye(d, x, y, w=19, h=27):
    if FACE["blink"]:
        d.add(f'<path d="M {x-w*0.75},{y} Q {x},{y+9} {x+w*0.75},{y}" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
        return
    d.add(f'<ellipse cx="{x}" cy="{y}" rx="{w/2}" ry="{h/2}" fill="{INK}"/>')


def line_mouth(d, kind, x, y, w=34):
    if FACE["talk"]:   # talk = 1 half open, 2 wide open (lip flap alternates them)
        k = 1.45 if FACE["talk"] == 2 else 1.0
        shout(d, x, y - 6, rx=w * 0.3 * k, ry=w * 0.36 * k)
        return
    if kind == "smirk":
        p = f"M {x-w*0.55},{y} Q {x},{y+14} {x+w*0.5},{y-4} q 5,-3 7,-10"
    elif kind == "smile":
        p = f"M {x-w*0.5},{y} Q {x},{y+16} {x+w*0.5},{y}"
    elif kind == "wavy":
        p = f"M {x-w/2},{y} q {w/8},-7 {w/4},0 t {w/4},0 t {w/4},0 t {w/4},0"
    d.add(f'<path d="{p}" fill="none" {ink(6)}/>')


def small_o(d, x, y):
    if FACE["talk"]:
        shout(d, x, y - 3, rx=14, ry=18)
    else:
        shout(d, x, y, rx=11, ry=14)


def clean_shape(d, path, color, light=0.22, dark=0.35, inner=None):
    """Hats and hair: a clean filled shape with smooth soft shading and a crisp outline."""
    cid = d.clip(f'<path d="{path}"/>')
    d.add(f'<g clip-path="url(#{cid})"><path d="{path}" fill="{color}"/>'
          f'<rect x="20" y="-300" width="300" height="600" fill="{mix(color, INK, dark)}" opacity="0.6" {d.blur(14)}/>'
          f'<ellipse cx="-40" cy="-120" rx="70" ry="30" fill="{mix(color, "#ffffff", light)}" opacity="0.8" {d.blur(14)}/>')
    if inner:
        inner(d)
    d.add(f'</g><path d="{path}" fill="none" {ink()}/>')


def hard_hat(d, color="#D9A21F"):
    cy, rx, ry = -60, 128, 30
    brim = f"M {-rx},{cy} A {rx} {ry} 0 1 0 {rx},{cy} A {rx} {ry} 0 1 0 {-rx},{cy} Z"
    under = f"M {-rx},{cy+8} A {rx} {ry} 0 1 0 {rx},{cy+8} A {rx} {ry} 0 1 0 {-rx},{cy+8} Z"
    d.add(f'<path d="{under}" fill="{mix(color, INK, 0.4)}" {ink()}/>')
    clean_shape(d, brim, color, light=0.3, dark=0.2)
    dome = (f"M -96,{cy} C -98,{cy-66} -56,{cy-86} 0,{cy-86} C 56,{cy-86} 98,{cy-66} 96,{cy} "
            f"C 64,{cy+20} -64,{cy+20} -96,{cy} Z")
    clean_shape(d, dome, color, inner=lambda d: d.add(turned(34) +
        f'<path d="M -12,{cy-90} L 12,{cy-90} L 14,{cy+16} L -14,{cy+16} Z" fill="{mix(color, "#ffffff", 0.5)}"/>'
        f'<path d="M -12,{cy-90} L -14,{cy+16} M 12,{cy-90} L 14,{cy+16}" stroke="{mix(color, INK, 0.3)}" stroke-width="2.5"/></g>'))


def flight_helmet(d, shell="#F2F2F5", stripe="#D23A2E", visor="#E3A33C"):
    for x in (-106, 106):
        d.add(f'<ellipse cx="{x}" cy="8" rx="24" ry="32" fill="#C9CCD6" {ink()}/>')
    shellp = ("M -118,14 C -128,-86 -68,-146 0,-146 C 68,-146 128,-86 118,14 "
              "L 94,18 C 98,-34 62,-64 0,-64 C -62,-64 -98,-34 -94,18 Z")
    clean_shape(d, shellp, shell, dark=0.25, inner=lambda d: d.add(turned(34) +
        f'<path d="M -15,-160 L 15,-160 L 15,-60 L -15,-60 Z" fill="{stripe}"/></g>'))
    vis = "M -100,-42 C -92,-104 92,-104 100,-42 C 76,-72 -76,-72 -100,-42 Z"
    d.add(turned(12))
    clean_shape(d, vis, visor, light=0.35, dark=0.3)
    d.add('</g>')
    for x in (-98, 98):
        d.add(f'<circle cx="{x}" cy="-34" r="9" fill="#8A8F9C" {ink(5)}/>')


def hair_cap(d, color, front_y=-50, top_y=-120, quiff=10, part=True):
    p = (f"M -106,-4 C -114,-62 -72,{top_y} {-8-quiff},{top_y-quiff} "
         f"C 62,{top_y-2} 114,-72 106,-2 C 98,-30 86,-50 60,-50 "
         f"C 30,{front_y+2} -30,{front_y+8} -72,{front_y} C -90,{front_y+6} -98,-24 -106,-4 Z")
    def inner(d):
        if part:   # side parting and combed strands (they slide with the head turn)
            d.add(turned(20))
            d.add(f'<path d="M -36,{top_y+8} Q -30,{front_y-20} -40,{front_y+4}" fill="none" {ink(5)}/>')
            for k in range(3):
                d.add(f'<path d="M {-20+k*22},{top_y+18+k*3} Q {20+k*20},{top_y+8+k*4} {60+k*12},{top_y+34+k*10}" fill="none" stroke="{mix(color, "#ffffff", 0.25)}" stroke-width="3.5" stroke-linecap="round"/>')
            d.add('</g>')
    clean_shape(d, p, color, light=0.3, dark=0.3, inner=inner)


def headset(d, color="#4C5260"):
    d.add(f'<path d="M -106,-6 C -114,-114 114,-114 106,-6" fill="none" stroke="{INK}" stroke-width="20" stroke-linecap="round"/>')
    d.add(f'<path d="M -106,-6 C -114,-114 114,-114 106,-6" fill="none" stroke="{color}" stroke-width="9" stroke-linecap="round"/>')
    for x in (-122, 88):
        d.add(f'<rect x="{x}" y="-28" width="34" height="54" rx="13" fill="{color}" {ink()}/>')
    t = FACE.get("turn", 0) * 26
    d.add(f'<path d="M -106,20 Q {-98+t/2},66 {-46+t},66" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
    d.add(f'<ellipse cx="{-42+t}" cy="66" rx="10" ry="8" fill="{INK}"/>')


def glasses(d, xs, y, r=25):
    for x in xs:
        d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" {ink(5)}/>')
    a, b = xs
    d.add(f'<path d="M {a+r},{y-3} Q {(a+b)/2},{y-9} {b-r},{y-3}" fill="none" {ink(4.5)}/>')
    d.add(f'<path d="M {b+r},{y-4} L {b+r+24},{y-8}" fill="none" {ink(4.5)}/>')


def side_hair(d, color, back=1):
    cid = d.clip('<circle cx="0" cy="0" r="103"/>')
    p = f"M {back*66},-44 L {back*112},-50 L {back*112},44 Q {back*76},34 {back*70},24 Q {back*60},-10 {back*66},-44 Z"
    d.add(f'<g clip-path="url(#{cid})">' + turned(16) + f'<path d="{p}" fill="{color}"/><path d="M {back*70},24 Q {back*60},-10 {back*66},-44" fill="none" {ink(5)}/></g></g>')


# ------------------------------------------------------------------ the other four

def engineer():
    d = Doc("eng", seed=7)
    top, bot, wt, wb = 90, 354, 150, 190
    stand(d, bot, "#7A4A24", laced=True)
    hipY = top + 150
    pa = [posed("eng", 0, [(-wt/2 + 8, top + 46), (-wt/2 - 50, top + 100), (-wt/2 - 6, hipY)], (-wt/2 - 6, hipY)),
          posed("eng", 1, [(wt/2 - 8, top + 46), (wt/2 + 50, top + 100), (wt/2 + 6, hipY)], (wt/2 + 6, hipY))]
    for p in pa:
        arm(d, p[0])
    vest, silver = "#C6D92E", "#DADFE6"
    def inner(d):
        jy = bot - 70
        # grey work shirt down the middle with a pocket and a pen
        d.add(f'<path d="M -34,{top-10} L 22,{top-10} L 18,{jy} L -30,{jy} Z" fill="#4E535D"/>')
        d.add(f'<path d="M -34,{top-10} L -30,{jy} M 22,{top-10} L 18,{jy}" stroke="{INK}" stroke-width="4.5"/>')
        d.add(f'<path d="M -22,{top-4} L -6,{top+22} L 10,{top-4}" fill="#3C4048" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>')
        for k in range(3):
            d.add(f'<circle cx="-6" cy="{top+44+k*38}" r="5.5" fill="#1E2026" stroke="#7A808C" stroke-width="1.8"/>')
        # reflective silver bands: two across, one up each side, with stitch lines
        for x0 in (-62, 34):
            d.add(f'<rect x="{x0}" y="{top-10}" width="14" height="{jy-top+10}" fill="{silver}"/>')
        for yb in (top + 64, top + 118):
            for x0, x1 in ((-140, -32), (20, 140)):
                d.add(f'<rect x="{x0}" y="{yb}" width="{x1-x0}" height="16" fill="{silver}"/>')
                d.add(f'<path d="M {x0},{yb+3} L {x1},{yb+3} M {x0},{yb+13} L {x1},{yb+13}" stroke="#9AA2AE" stroke-width="1.5" stroke-dasharray="4 3"/>')
        # company patch
        d.add(f'<circle cx="56" cy="{top+36}" r="13" fill="#2F6DB5" {ink(3)}/>')
        d.add(f'<path d="M 49,{top+40} L 56,{top+28} L 63,{top+40} Z" fill="#ffffff"/>')
        # khaki work trousers and a brown tool belt with a tape measure and a hammer
        d.add(f'<rect x="-140" y="{jy}" width="280" height="140" fill="#8E7B58"/>')
        d.add(f'<rect x="-140" y="{jy-4}" width="280" height="20" fill="#6B4423" stroke="{INK}" stroke-width="3.5"/>')
        d.add(f'<rect x="-14" y="{jy-8}" width="26" height="28" rx="4" fill="#C9CDD6" {ink(3.5)}/>')
        d.add(f'<rect x="-84" y="{jy+12}" width="30" height="30" rx="7" fill="#F2C230" {ink(3.5)}/>')
        d.add(f'<circle cx="-69" cy="{jy+27}" r="6" fill="#2A2730"/>')
        d.add(f'<rect x="44" y="{jy+10}" width="12" height="50" rx="4" fill="#A8743C" {ink(3.5)}/>')
        d.add(f'<path d="M -10,{jy+20} L -10,{bot+10}" stroke="#6E5E40" stroke-width="3"/>')
    painted(d, bell(top, bot, wt, wb), vest, rim="#F6FFC8", inner=inner)
    for p in pa:
        hand(d, *p[1:])
    head(d)
    side_hair(d, "#2E2622")
    head_line(d)
    # pencil behind the ear
    d.clean = True
    d.add(f'<g transform="translate({FACE.get("turn", 0) * 20},2) rotate(-28 92 -12)"><rect x="66" y="-18" width="52" height="11" rx="3" fill="#F2C230" {ink(3)}/>'
          f'<path d="M 118,-18 L 132,-12.5 L 118,-7 Z" fill="#E9C9A0" {ink(3)}/></g>')
    hard_hat(d, "#EE7E22")
    d.clean = False
    face_mark(d)
    if mood_face(d, brow=INK, bt=9):
        glasses(d, (-42, 24), 14, r=29)
    else:
        soft_brow(d, -44, -22, 0.12, w=17, t=9, color=INK)
        soft_brow(d, 24, -22, -0.12, w=17, t=9, color=INK)
        lid_eye(d, -42, 14, w=17, h=22, lid=28, cover=0.42)
        lid_eye(d, 24, 14, w=17, h=22, lid=28, cover=0.42)
        glasses(d, (-42, 24), 14, r=29)
        line_mouth(d, "smile", -8, 60, w=32)
    return d


def rival():
    d = Doc("rival", seed=11)
    top, bot, wt, wb = 90, 354, 150, 184
    navy = "#2B3552"
    stand(d, bot, "#151318")
    p0 = posed("rival", 0, [(wt/2 - 8, top + 46), (wt/2 + 26, top + 140), (wt/2 + 14, top + 216)], (wt/2 + 14, top + 220))
    arm(d, p0[0])
    hand(d, *p0[1:])
    def inner(d):
        lap = mix(navy, INK, 0.4)
        d.add(f'<path d="M -36,{top-10} L 26,{top-10} L -5,{top+126} Z" fill="#F4F3F7"/>')
        d.add(f'<path d="M -15,{top} L 5,{top} L 1,{top+16} L -11,{top+16} Z" fill="#C8352B" {ink(3)}/>')
        d.add(f'<path d="M -11,{top+16} L 1,{top+16} L 6,{top+104} L -5,{top+120} L -16,{top+104} Z" fill="#C8352B" {ink(3)}/>')
        for s in (-1, 1):
            d.add(f'<path d="M {-5+s*54},{top-6} L {-5+s*30},{top+56} L {-5+s*46},{top+66} L -5,{top+128}" fill="none" stroke="{lap}" stroke-width="5" stroke-linejoin="round"/>')
        d.add(f'<path d="M -5,{top+128} L -5,{bot+20}" stroke="{lap}" stroke-width="4"/>')
        for k in range(2):
            d.add(f'<circle cx="-15" cy="{top+150+k*36}" r="6" fill="#141A2A"/>')
        d.add(f'<path d="M 36,{top+86} L 66,{top+86} L 60,{top+70} L 52,{top+80} L 44,{top+68} Z" fill="#ffffff" {ink(3)}/>')
        for x0 in (-70, 26):
            d.add(f'<path d="M {x0},{top+200} L {x0+44},{top+200}" stroke="{lap}" stroke-width="5"/>')
    painted(d, bell(top, bot, wt, wb), navy, rim="#B8C4E8", rim_op=0.6,
            folds=[(-50, top + 140, bot), (60, top + 140, bot)], inner=inner)
    p1 = posed("rival", 1, [(-wt/2 + 8, top + 46), (-wt/2 - 26, top + 120), (-22, top + 86)], (-20, top + 82))
    arm(d, p1[0])
    hand(d, *p1[1:])
    head(d)
    head_line(d)
    d.clean = True
    hair_cap(d, "#A8542A", quiff=16)
    d.clean = False
    face_mark(d)
    if not mood_face(d, brow=INK, ey=8, my=54, bt=8):
        soft_brow(d, -44, -24, -0.12, w=18, t=8, color=INK)
        soft_brow(d, 24, -24, 0.12, w=18, t=8, color=INK)
        drop_eye(d, -42, 6, w=22, h=14, lid=36)
        drop_eye(d, 24, 6, w=22, h=14, lid=36)
        line_mouth(d, "smirk", -8, 54)
    return d


def pilot():
    d = Doc("pilot", seed=13)
    top, bot, wt, wb = 90, 354, 156, 206
    suit = "#5F80A8"
    stand(d, bot, "#24222A")
    p0 = posed("pilot", 0, [(wt/2 - 6, top + 46), (wt/2 + 40, top + 130), (wt/2 + 26, top + 204)], (wt/2 + 26, top + 208))
    arm(d, p0[0])
    hand(d, *p0[1:])
    def inner(d):
        harn, dark = "#F0B32E", mix(suit, INK, 0.35)
        d.add(f'<path d="M -46,{top-10} L 32,{top-10} L 20,{top+16} L -7,{top+34} L -34,{top+16} Z" fill="#B9BEC8" stroke="{INK}" stroke-width="3.5"/>')
        d.add(f'<path d="M -7,{top+34} L -7,{bot-20}" stroke="{dark}" stroke-width="4" stroke-dasharray="7 5"/>')
        for x0 in (-56, 30):
            d.add(f'<path d="M {x0},{top-10} L {x0+20},{top-10} L {x0+20+(x0>0)*6},{bot+20} L {x0-(x0<0)*6},{bot+20} Z" fill="{harn}" stroke="{INK}" stroke-width="3.5"/>')
        y = top + 108
        d.add(f'<rect x="-130" y="{y}" width="260" height="18" fill="{harn}" stroke="{INK}" stroke-width="3.5"/>')
        d.add(f'<rect x="-20" y="{y-7}" width="26" height="32" rx="5" fill="#C9CDD6" {ink(4)}/>')
        d.add(f'<circle cx="62" cy="{top+56}" r="15" fill="#C9372C" {ink(3.5)}/>')
        d.add(f'<path d="M 49,{top+56} q 13,-9 26,0 q -13,4 -26,0 Z" fill="#F4E9C8"/>')
        d.add(f'<rect x="-96" y="{top+50}" width="30" height="14" rx="3" fill="#3A3F4C" {ink(3)}/>')
        d.add(f'<rect x="-130" y="{bot-66}" width="260" height="16" fill="#3E3A36" stroke="{INK}" stroke-width="3.5"/>')
        d.add(f'<rect x="-20" y="{bot-70}" width="26" height="24" rx="4" fill="#C9CDD6" {ink(3.5)}/>')
    painted(d, bell(top, bot, wt, wb), suit, rim="#DDE8F8", rim_op=0.6,
            folds=[(-40, bot - 46, bot), (60, bot - 46, bot)], inner=inner)
    p1 = posed("pilot", 1, [(-wt/2 + 8, top + 46), (-wt/2 - 50, top + 66), (-wt/2 - 50, top - 6)], (-wt/2 - 50, top - 12))
    arm(d, p1[0])
    hand(d, *p1[1:])
    head(d)
    head_line(d)
    d.clean = True
    flight_helmet(d)
    d.clean = False
    face_mark(d)
    if not mood_face(d, brow=INK, ey=18, my=60, bt=8):
        lid_eye(d, -42, 18, w=19, h=26, lid=30, cover=0.34, tilt=-3)
        lid_eye(d, 24, 18, w=19, h=26, lid=30, cover=0.34, tilt=3)
        line_mouth(d, "wavy", -8, 60, w=36)
    return d


def radar():
    d = Doc("radar", seed=17)
    top, bot, wt, wb = 90, 354, 144, 180
    shirt = "#A9C4DE"
    stand(d, bot, "#6A4426")
    p0 = posed("radar", 0, [(wt/2 - 6, top + 46), (wt/2 + 18, top + 140), (wt/2 + 10, top + 220)], (wt/2 + 10, top + 224))
    arm(d, p0[0])
    hand(d, *p0[1:])
    def inner(d):
        dark = mix(shirt, INK, 0.4)
        for s in (-1, 1):
            d.add(f'<path d="M {-8+s*4},{top+8} L {-8+s*36},{top-8} L {-8+s*26},{top+30} Z" fill="#C6D9EB" stroke="{INK}" stroke-width="3.5"/>')
        d.add(f'<path d="M -16,{top+8} L 0,{top+8} L -2,{top+22} L -14,{top+22} Z" fill="#26325A" {ink(3)}/>')
        d.add(f'<path d="M -14,{top+22} L -2,{top+22} L 3,{top+150} L -8,{top+164} L -19,{top+150} Z" fill="#26325A" {ink(3)}/>')
        x0, y0 = 22, top + 76
        for i, c in enumerate(("#C0392B", "#2A57A6", "#1A1620")):
            d.add(f'<rect x="{x0+6+i*10}" y="{y0-18}" width="7" height="26" rx="3" fill="{c}" {ink(2.5)}/>')
        d.add(f'<rect x="{x0}" y="{y0}" width="42" height="44" rx="4" fill="{mix(shirt, "#ffffff", 0.15)}" stroke="{dark}" stroke-width="3.5"/>')
        d.add(f'<path d="M -50,{top-6} L -42,{top+140}" stroke="#C0392B" stroke-width="6"/>')
        d.add(f'<rect x="-62" y="{top+140}" width="38" height="46" rx="5" fill="#F4F3F7" {ink(3.5)}/>')
        d.add(f'<rect x="-55" y="{top+148}" width="15" height="17" fill="#8A95A8"/>')
        d.add(f'<rect x="-130" y="{bot-74}" width="260" height="90" fill="#5A5F6B"/>')
        d.add(f'<rect x="-130" y="{bot-88}" width="260" height="15" fill="#1E1C22"/>')
        d.add(f'<rect x="-18" y="{bot-92}" width="24" height="22" rx="4" fill="#B9BEC8" {ink(3.5)}/>')
    painted(d, bell(top, bot, wt, wb), shirt, rim="#ffffff", rim_op=0.7, inner=inner)
    p1 = posed("radar", 1, [(-wt/2 + 8, top + 46), (-wt/2 - 62, top + 10), (-114, 22)], (-118, 24))
    arm(d, p1[0])
    head(d)
    head_line(d)
    d.clean = True
    hair_cap(d, "#6B4A2E", quiff=4, part=False)
    headset(d)
    d.clean = False
    hand(d, *p1[1:])
    face_mark(d)
    if not mood_face(d, brow="#4A3326", ey=12, my=54, bt=8):
        soft_brow(d, -44, -30, 0.25, w=16, t=8, color="#4A3326")
        soft_brow(d, 24, -30, -0.25, w=16, t=8, color="#4A3326")
        lid_eye(d, -42, 10, w=21, h=30, lid=32, cover=0.3)
        lid_eye(d, 24, 10, w=21, h=30, lid=32, cover=0.3)
        small_o(d, -8, 52)
    return d


def ace():
    """Apex Skyworks' test pilot (flies the golden jet): navy suit with gold harness, a gold helmet with a navy stripe,
    clear confident eyes and an easy smile -- the opposite of the dipper's queasy pilot."""
    d = Doc("ace", seed=19)
    top, bot, wt, wb = 90, 354, 152, 200
    suit = "#2C3B66"
    stand(d, bot, "#1C1A20")
    arm(d, [(wt/2 - 6, top + 46), (wt/2 + 34, top + 132), (wt/2 + 22, top + 206)])
    hand(d, wt/2 + 22, top + 210)
    def inner(d):
        harn, dark = "#E9B530", mix(suit, INK, 0.35)
        d.add(f'<path d="M -44,{top-10} L 30,{top-10} L 18,{top+14} L -7,{top+30} L -32,{top+14} Z" fill="#E7E2D2" stroke="{INK}" stroke-width="3.5"/>')
        d.add(f'<path d="M -7,{top+30} L -7,{bot-20}" stroke="{dark}" stroke-width="4" stroke-dasharray="7 5"/>')
        for x0 in (-54, 28):
            d.add(f'<path d="M {x0},{top-10} L {x0+18},{top-10} L {x0+18+(x0>0)*6},{bot+20} L {x0-(x0<0)*6},{bot+20} Z" fill="{harn}" stroke="{INK}" stroke-width="3.5"/>')
        y = top + 112
        d.add(f'<rect x="-130" y="{y}" width="260" height="16" fill="{harn}" stroke="{INK}" stroke-width="3.5"/>')
        d.add(f'<rect x="-20" y="{y-7}" width="26" height="30" rx="5" fill="#C9CDD6" {ink(4)}/>')
        # Apex wing patch: a gold chevron on navy
        d.add(f'<circle cx="60" cy="{top+56}" r="16" fill="#1D2A52" {ink(3.5)}/>')
        d.add(f'<path d="M 48,{top+64} L 60,{top+46} L 72,{top+64} L 66,{top+64} L 60,{top+55} L 54,{top+64} Z" fill="#F2C443"/>')
        d.add(f'<rect x="-98" y="{top+48}" width="32" height="14" rx="3" fill="#E9B530" {ink(3)}/>')
        d.add(f'<rect x="-130" y="{bot-66}" width="260" height="16" fill="#1E2440" stroke="{INK}" stroke-width="3.5"/>')
    painted(d, bell(top, bot, wt, wb), suit, rim="#C8D4F4", rim_op=0.6,
            folds=[(-40, bot - 46, bot), (60, bot - 46, bot)], inner=inner)
    # near arm: a relaxed thumbs-up height fist
    arm(d, [(-wt/2 + 8, top + 46), (-wt/2 - 46, top + 96), (-wt/2 - 30, top + 30)])
    hand(d, -wt/2 - 30, top + 24)
    head(d)
    head_line(d)
    d.clean = True
    flight_helmet(d, shell="#F2C443", stripe="#1D2A52", visor="#2F4C8A")
    d.clean = False
    face_mark(d)
    if not mood_face(d, brow=INK, ey=16, my=58, bt=8):
        soft_brow(d, -44, -16, -0.08, w=18, t=8, color=INK)
        soft_brow(d, 24, -18, 0.18, w=18, t=8, color=INK)
        lid_eye(d, -42, 16, w=18, h=24, lid=28, cover=0.22)
        lid_eye(d, 24, 16, w=18, h=24, lid=28, cover=0.22)
        line_mouth(d, "smile", -8, 58, w=40)
        d.add(f'<path d="M 18,50 q 5,2 6,8" fill="none" {ink(4)}/>')     # a dimple: the easy grin
    return d


CHARS = {"rival": rival, "general": general, "eng": engineer, "pilot": pilot, "radar": radar, "ace": ace}



def render(names, outdir, scale=1.5):
    os.makedirs(outdir, exist_ok=True)
    args = []
    for n in names:
        for var0 in ("", "blink", "talk", "m_happy", "m_shock", "m_angry", "m_worried", "m_smirk") + (("happy", "talk_blink") if n == "general" else ()):
          for tn in ("", "l", "r"):
            var = "_".join(x for x in (var0, tn) if x)
            FACE["turn"] = {"": 0, "l": -1, "r": 1}[tn]
            FACE["blink"], FACE["talk"], FACE["happy"] = "blink" in var0, "talk" in var0, var0 == "happy"
            FACE["mood"] = var0[2:] if var0.startswith("m_") else None
            name = n + (f"_{var}" if var else "")
            svg = f"{outdir}/{name}.svg"
            with open(svg, "w") as f:
                f.write(CHARS[n]().svg())
            args += [svg, f"{outdir}/{name}.png"]
        for pose in POSE_SET.get(n, ()):       # arm gestures: every face and head turn again, with the pose
            FACE["pose"] = pose
            for var0 in ("", "blink", "talk", "m_happy", "m_shock", "m_angry", "m_worried", "m_smirk") + (("happy", "talk_blink") if n == "general" else ()):
              for tn in ("", "l", "r"):
                var = "_".join(x for x in (var0, tn) if x)
                FACE["turn"] = {"": 0, "l": -1, "r": 1}[tn]
                FACE["blink"], FACE["talk"], FACE["happy"] = "blink" in var0, "talk" in var0, var0 == "happy"
                FACE["mood"] = var0[2:] if var0.startswith("m_") else None
                name = n + (f"_{var}" if var else "") + f"__{pose}"
                with open(f"{outdir}/{name}.svg", "w") as f:
                    f.write(CHARS[n]().svg())
                args += [f"{outdir}/{name}.svg", f"{outdir}/{name}.png"]
            FACE["pose"] = ""
        if n == "general":     # the war room: the general with his map pointer
            FACE["stick"], FACE["turn"] = True, 0
            for var0 in ("", "talk", "talk_blink", "m_angry"):
                FACE["blink"], FACE["talk"], FACE["happy"] = "blink" in var0, "talk" in var0, False
                FACE["mood"] = var0[2:] if var0.startswith("m_") else None
                name = "general_stick" + (f"_{var0}" if var0 else "")
                with open(f"{outdir}/{name}.svg", "w") as f:
                    f.write(CHARS[n]().svg())
                args += [f"{outdir}/{name}.svg", f"{outdir}/{name}.png"]
            FACE["stick"] = False
    FACE["blink"] = FACE["talk"] = FACE["happy"] = False; FACE["mood"] = None; FACE["turn"] = 0
    subprocess.run(["node", os.path.join(HERE, "render_svg.js"), str(scale)] + args, check=True)


if __name__ == "__main__":
    render(sys.argv[2:] or list(CHARS), sys.argv[1])
