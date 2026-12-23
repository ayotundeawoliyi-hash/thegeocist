"""Cast of the Santa Claus ship short (1914), on the ORIGINAL stolen-road puppets: slim straight coats, flat faces, gloves, laced boots.
  captain  white peaked cap, long navy coat, grey moustache      salt / stoker  two sailors      alfie  the boy at the back      ruth  the girl who sends her puppy
Run: python3 puppy_cast.py OUTDIR [NAMES] -> one picture per person and mood, and people.png"""
import os, sys, subprocess
import road_cast as RC
from road_cast import V, C, INK, mix, ink, clean_shape, GOLD, line, st, SILVER, side_hair, peaked
_s = V.stache; V.stache = RC.V.stache = lambda d, kind, c: None if kind == "none" else _s(d, kind, c)
WH, NAVY = "#F7F3E8", "#3A5DA8"
btn = lambda d, x, y, r=8: d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{GOLD}" {ink(4)}/><circle cx="{x-2}" cy="{y-2}" r="2.4" fill="#FFF0B8"/>')
# ---- faces: the same eyes and mouths as the stolen-road cast, but nobody is ever without a mouth or eyebrows
_eyes, _mouth = RC.eyes, RC.mouth
K = RC.K
def ring(d, x, y=-14, px=7, py=-6, r=26, p=6.4):
    """a round eye with a big dark pupil and a catch-light: he looks AT something. p says how frightened: small = shock"""
    p = {6.4: 11.5, 5: 7.6, 4.4: 7}.get(p, p * 1.7); m = r - 3.5 - p; l = (px * px + py * py) ** .5; k = min(1, m / l) if l else 1; px, py = px * k, py * k
    d.add(f'<ellipse cx="{x}" cy="{y}" rx="{r*.96:.1f}" ry="{r}" fill="#fff" stroke="{K}" stroke-width="5.8"/><path d="M {x-r*.8:.1f},{y-r*.42:.1f} A {r*.9:.1f},{r*.9:.1f} 0 0 1 {x+r*.8:.1f},{y-r*.42:.1f}" fill="none" stroke="#B9B4CC" stroke-width="4" opacity=".55" stroke-linecap="round"/><circle cx="{x+px:.1f}" cy="{y+py:.1f}" r="{p}" fill="{K}"/><circle cx="{x+px-p*.34:.1f}" cy="{y+py-p*.38:.1f}" r="{p*.32:.1f}" fill="#fff"/>')
def lid(d, x, y=-14, a=0, look=2, r=12.5):
    """a heavy eyelid with most of a big pupil under it"""
    r *= 1.2; look = max(-10, min(10, look)); d.add(f'<g transform="translate({x},{y}) rotate({a})"><path d="M {look-r:.1f},0 C {look-r:.1f},{r*1.3:.1f} {look+r:.1f},{r*1.3:.1f} {look+r:.1f},0 Z" fill="{K}"/><circle cx="{look-r*.34:.1f}" cy="{r*.36:.1f}" r="{r*.2:.1f}" fill="#fff"/><path d="M -25,1 Q 0,-3 25,1" fill="none" stroke="{K}" stroke-width="7.2" stroke-linecap="round"/></g>')
_brow = RC.brow_
def brow_(d, c, l, r, w=8): _brow(d, c, l, r, 10.5)
RC.ring, RC.lid, RC.brow_ = ring, lid, brow_
BROWS = {"neutral": ((-41, 2), (-41, -2)), "happy": ((-46, -8), (-46, 8)), "laugh": ((-42, -10), (-42, 10)), "smug": ((-34, 8), (-43, 6)), "wink": ((-46, -8), (-36, 8)), "shock": ((-49, -8), (-49, 8)), "scared": ((-46, -20), (-46, 20)), "panic": ((-46, 16), (-46, -16)), "thinking": ((-37, 6), (-48, 8)), "blink": ((-36, 2), (-36, -2))}
CHILD = ("#6B4630", "#A8742A")   # the children's brow colours: they look at the world with open eyes
def sad_eye(d, x, s, px=0):
    """a big wet eye under a lid that hangs down on the outside (s = -1 left, 1 right)"""
    y = -10; ring(d, x, y, px, 4, 25, 7.2); d.add(f'<circle cx="{x+px+4}" cy="{y+9}" r="2.6" fill="#fff"/><path d="M {x+s*31},{y+1} L {x+s*31},{y-31} L {x-s*27},{y-31} L {x-s*27},{y-17} Q {x+s*4},{y-15} {x+s*31},{y+1} Z" fill="#FBF9FE"/><path d="M {x-s*24},{y-18} Q {x+s*5},{y-16} {x+s*29},{y}" fill="none" stroke="{K}" stroke-width="7" stroke-linecap="round"/>')
def eyes(d, m, brow):
    d.add('<g transform="translate(0,5) scale(.95)">')
    if m == "sad":
        import sys; g = getattr(sys.modules.get("__main__"), "LOOK", [0])[0] * 8
        sad_eye(d, -34, -1, g); sad_eye(d, 34, 1, g); RC.brow_(d, brow, (-44, -22), (-44, 22)); RC.drop(d, -52, 18, "#8CCBEE") if brow in CHILD else None
    elif m == "neutral" and brow in CHILD: RC.ring(d, -34, -14, 0, 1, 24); RC.ring(d, 34, -14, 0, 1, 24)
    else: _eyes(d, m, brow)
    if m in BROWS: RC.brow_(d, brow, *BROWS[m])
    d.add('</g>')
LINES = {"neutral": "M -19,62 Q 3,67 24,61", "blink": "M -19,62 Q 3,67 24,61", "happy": "M -25,54 Q 4,83 32,53", "wink": "M -25,54 Q 4,83 32,53", "smug": "M -14,63 Q 14,75 33,53 M 28,46 L 39,56", "proud": "M -21,57 Q 3,75 26,57", "sad": "M -21,71 Q 3,52 26,71", "confused": "M -23,62 Q -9,73 3,63 T 28,59", "suspicious": "M -17,67 Q 4,65 27,58", "thinking": "M -10,65 Q 8,56 27,63", "angry": "M -21,70 Q 3,54 26,70", "t0": "M -17,62 Q 4,67 23,61"}
def mouth(d, m): RC.ln(d, LINES[m], 7.6) if m in LINES else _mouth(d, m)
RC.eyes, RC.mouth = eyes, mouth; V.face = RC.face
# ---- hats and hair
def anchor(d): d.add(f'<ellipse cx="0" cy="-111" rx="26" ry="23" fill="#2A4078" {ink(5.5)}/><g fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"><circle cx="0" cy="-124" r="3.6" stroke-width="3.4"/><path d="M 0,-119 L 0,-97 M -7,-115 L 7,-115 M -12,-106 Q -10,-97 0,-96 Q 10,-97 12,-106"/></g>')
def captain_cap(d): peaked(d, "#F4F1EA", "#2A4078", "#CFC9D4", anchor)
def dixie(hair):
    def f(d):
        side_hair(d, hair); clean_shape(d, "M -86,-104 C -84,-148 -44,-156 0,-156 C 44,-156 84,-148 86,-104 Z", "#F6F3EC", light=.1, dark=.2)
        def rows(d): d.add("".join(f'<path d="M -112,{y} Q 0,{y+17} 112,{y}" fill="none" stroke="#A7A0B6" stroke-width="2.6" stroke-dasharray="9 6"/>' for y in (-104, -93, -82, -71)) + '<path d="M -56,-52 Q -48,-78 -54,-104" fill="none" stroke="#8F889E" stroke-width="3.4" stroke-linecap="round"/>')
        clean_shape(d, "M -112,-122 C -60,-106 60,-106 112,-122 L 102,-56 C 60,-38 -60,-38 -102,-56 Z", "#FBF9F4", light=.1, dark=.2, inner=rows)
    return f
def boy_cap(d):
    c = "#A8744A"; side_hair(d, "#6B4630")
    clean_shape(d, "M -104,-58 C -138,-88 -106,-142 -6,-146 C 96,-148 140,-96 106,-58 C 60,-76 -50,-76 -104,-58 Z", c, light=.24, dark=.26, inner=lambda d: d.add(f'<path d="M -4,-146 C -46,-126 -62,-98 -60,-66 M 0,-146 C 44,-126 62,-98 60,-66 M -2,-146 L 0,-72" fill="none" stroke="{mix(c, INK, .42)}" stroke-width="4"/>' + "".join(f'<path d="M -130,{y} L 130,{y}" stroke="{mix(c, "#ffffff", .3)}" stroke-width="2.2" stroke-dasharray="6 10"/>' for y in range(-134, -60, 12))))
    clean_shape(d, "M -90,-58 C -50,-78 56,-78 96,-58 C 92,-42 62,-38 0,-40 C -60,-38 -88,-42 -90,-58 Z", mix(c, INK, .3), light=.2, dark=.25); d.add(f'<circle cx="-3" cy="-145" r="8" fill="{c}" {ink(4.5)}/>')
def ribbon(d, x=44, y=-112):
    for s in (-1, 1): d.add(f'<path d="M {x},{y} C {x+s*14},{y-28} {x+s*46},{y-30} {x+s*50},{y-6} C {x+s*50},{y+18} {x+s*18},{y+20} {x},{y} Z" fill="#D8403A" {ink(7)}/><path d="M {x+s*12},{y-4} L {x+s*31},{y-9}" stroke="#8E2430" stroke-width="3.6" stroke-linecap="round"/>')
    d.add(f'<circle cx="{x}" cy="{y}" r="10.5" fill="#EE625A" {ink(6)}/>')
HAIR = "#E2A63E"
def girl_hair(d):
    def strands(d): d.add("".join(f'<path d="{p}" fill="none" stroke="{mix(HAIR, INK, .38)}" stroke-width="3.4" stroke-linecap="round"/>' for p in ("M -8,-126 C -50,-112 -82,-76 -94,-20", "M -6,-120 C -40,-104 -66,-80 -80,-52", "M 2,-126 C 46,-112 80,-76 94,-20", "M 2,-120 C 36,-104 62,-80 78,-52", "M -98,0 L -97,28", "M 98,0 L 97,28")))
    clean_shape(d, "M 0,-134 C 70,-136 112,-92 108,-20 C 109,10 108,34 98,46 C 88,34 90,2 84,-24 C 78,-44 40,-58 -2,-92 C -40,-58 -78,-44 -84,-24 C -90,2 -88,34 -98,46 C -108,34 -109,10 -108,-20 C -112,-92 -70,-136 0,-134 Z", HAIR, light=.3, dark=.26, inner=strands); ribbon(d)
# ---- clothes (front)
def bridge(d, top, bot):
    top += 14
    lt = mix(NAVY, "#ffffff", .12); d.add(f'<path d="M -30,{top-6} L 30,{top-6} L 0,{top+76} Z" fill="#FBF8F0" {ink(5)}/><path d="M -9,{top+14} L 9,{top+14} L 11,{top+58} L 0,{top+72} L -11,{top+58} Z" fill="#2B2636" {ink(4)}/><path d="M 2,{top+80} L 4,{bot+10}" {ink(5)}/>')
    for s in (-1, 1):
        clean_shape(d, f"M {s*22},{top-8} L {s*62},{top-2} L {s*66},{top+34} L {s*48},{top+38} L {s*52},{top+54} L 0,{top+92} L {s*1},{top+74} Z", lt, light=.22, dark=.26)
        for y in (top + 112, top + 150, top + 188): btn(d, s * 27, y)
        d.add(f'<path d="M {s*46},{top+204} l {s*38},-4 l 0,16 l {s*-38},5 Z" fill="{lt}" {ink(4)}/>'); st(d, f"M {s*50},{top+215} l {s*30},-4", GOLD, 3)
    d.add(f'<rect x="38" y="{top+84}" width="42" height="9" rx="2" fill="#C8352B" {ink(3)}/><rect x="52" y="{top+84}" width="14" height="9" fill="#F3E04A"/>')
def sailor(d, top, bot):
    top += 12
    lt = mix(NAVY, "#ffffff", .16); d.add(f'<path d="M -30,{top-8} L 30,{top-8} L 0,{top+62} Z" fill="{WH}" {ink(5)}/><path d="M -19,{top+12} L 19,{top+12} M -12,{top+29} L 12,{top+29}" stroke="#4D78B4" stroke-width="6"/>')
    for s in (-1, 1):
        clean_shape(d, f"M {s*22},{top-10} L {s*76},{top-8} L {s*78},{top+26} L {s*40},{top+52} L 0,{top+88} L 0,{top+60} Z", lt, light=.18, dark=.24)
        for q in (0, 9): d.add(f'<path d="M {s*(70-q)},{top+21-q*.6} L {s*(37-q*.6)},{top+44-q} L {s*5},{top+75-q*1.2}" fill="none" stroke="{WH}" stroke-width="3.2" stroke-linejoin="round"/>')
        d.add(f'<path d="M {s*1},{top+86} L {s*12},{top+82} L {s*20},{top+148} L {s*5},{top+156} Z" fill="#2B2636" {ink(4.5)}/>')
    d.add(f'<rect x="-13" y="{top+74}" width="26" height="22" rx="6" fill="#2B2636" {ink(4.5)}/><path d="M -5,{top+81} L 6,{top+81}" stroke="#6C6684" stroke-width="3" stroke-linecap="round"/><path d="M 38,{top+112} l 34,-3 l 0,32 l -34,4 Z" fill="{mix(NAVY, INK, .12)}" {ink(4)}/>')
    d.add(f'<path d="M -190,{bot-44} Q 0,{bot-34} 190,{bot-44} L 190,{bot+30} L -190,{bot+30} Z" fill="{mix(NAVY, INK, .3)}" {ink(5)}/><path d="M 0,{bot-36} L 0,{bot+10}" {ink(4)}/>')
def woolly(d, top, bot):
    g = "#4F9A6C"
    for y in range(top + 40, bot - 50, 15): d.add(f'<path d="M -150,{y} Q 0,{y+8} 150,{y}" fill="none" stroke="{mix(g, INK, .24)}" stroke-width="3" stroke-dasharray="9 7"/>')
    d.add(f'<path d="M -190,{bot-52} Q 0,{bot-42} 190,{bot-52} L 190,{bot+30} L -190,{bot+30} Z" fill="#7A5D48"/>'); line(d, f"M -190,{bot-54} Q 0,{bot-44} 190,{bot-54}", mix(g, INK, .16), 14, 6); d.add(f'<path d="M 0,{bot-38} L 0,{bot+10}" {ink(4.5)}/>')
    d.add(f'<path d="M 26,{top+112} l 32,-3 l 2,31 l -33,3 Z" fill="#C98F52" {ink(4)}/>' + "".join(f'<path d="M {x},{y} l {a},{b}" stroke="#FFF3D8" stroke-width="3" stroke-linecap="round"/>' for x, y, a, b in ((22, top+120, 9, 0), (22, top+132, 9, 0), (54, top+118, 9, 0), (55, top+130, 9, 0), (36, top+106, 0, 9), (48, top+105, 0, 9), (37, top+136, 0, 9), (49, top+135, 0, 9))))
    y = "#F0AE3C"; top += 24; clean_shape(d, f"M -44,{top+20} L -14,{top+24} L -18,{top+104} L -48,{top+98} Z", y, light=.2, dark=.2); d.add(f'<path d="M -45,{top+56} L -17,{top+60} M -46,{top+80} L -18,{top+84}" stroke="{WH}" stroke-width="7"/>' + "".join(f'<path d="M {x},{top+101} l -1,13" stroke="{y}" stroke-width="4.4" stroke-linecap="round"/>' for x in (-45, -37, -29, -21)))
    clean_shape(d, f"M -110,{top-30} L 110,{top-30} L 100,{top+18} Q 0,{top+42} -100,{top+18} Z", y, light=.2, dark=.24, inner=lambda d: d.add("".join(f'<path d="M {x},{top-14} l 9,54" stroke="{WH}" stroke-width="8"/>' for x in (-62, -26, 12, 48))))
def nightgown(d, top, bot):
    top += 20
    for i, y in enumerate(range(top + 50, bot - 30, 34)):
        for x in range(-120 + (i % 2) * 22, 130, 44):
            if abs(x) > 16: d.add(f'<g transform="translate({x},{y})"><path d="M 0,-5 L 0,5 M -5,0 L 5,0" stroke="#D8506A" stroke-width="5.4" stroke-linecap="round"/><circle r="2.2" fill="#F6D06A"/></g>')
    d.add(f'<path d="M 0,{top+40} L 0,{top+156}" {ink(4)}/>' + "".join(f'<circle cx="0" cy="{y}" r="6.4" fill="#FFFDF8" {ink(3.6)}/>' for y in (top + 70, top + 100, top + 130)))
    d.add(f'<path d="M -190,{bot-28} Q 0,{bot-18} 190,{bot-28} L 190,{bot+30} L -190,{bot+30} Z" fill="#FFFAF2" {ink(4.5)}/>' + "".join(f'<path d="M {x},{bot-22} l 1,24" stroke="#CDBDB4" stroke-width="3"/>' for x in range(-96, 100, 16)))
    for s in (-1, 1): clean_shape(d, f"M 0,{top+12} C {s*20},{top-10} {s*64},{top-12} {s*66},{top+12} C {s*62},{top+42} {s*16},{top+44} 0,{top+12} Z", "#FFFAF2", light=.1, dark=.16)
    for s in (-1, 1): d.add(f'<path d="M 0,{top+20} L {s*24},{top+8} L {s*24},{top+34} Z" fill="#D8403A" {ink(4.5)}/>')
    d.add(f'<circle cx="0" cy="{top+21}" r="6.5" fill="#EE625A" {ink(4)}/>')
def person(*a, **k):
    q = RC.man(*a, **k); q["prop"] = hang; return q
def hang(d, q):
    w = q["w"][1] / 2
    for s in (-1, 1): V.arm(d, (s * w * .55, 146), (s * (w * .7 + 40), 192), (s * w * .76, 240 if q["bot"] > 340 else 226), "fist", q["cuff"], -1)
FRE, STU = ("F", "#D98A52"), ("S", "#A9A0A8"); NO = ("none", "#000000")
PUP = {
    "captain": person(NAVY, bridge, (152, 212), 398, captain_cap, "suspicious", "#8F8794", ("walrus", "#D8D2DA"), "#3C3A48", NAVY, ("#F4F1EA", "#E8C24A"), None, 38, (0, 2, -3)),
    "salt": person(NAVY, sailor, (114, 156), 390, dixie("#B9622C"), "shock", "#B9622C", NO, "#4A3A3A", NAVY, ("#F0B9A0", "#2F4F8E"), None, 33, (2, 2, 4), FRE),
    "stoker": person(NAVY, sailor, (188, 268), 352, dixie("#3A2C26"), "smug", "#3A2C26", ("bushy", "#3A2C26"), "#4A3A3A", NAVY, ("#D79A78", "#2F4F8E"), None, 50, (-2, 3, -4), STU),
    "alfie": person("#4F9A6C", woolly, (112, 154), 330, boy_cap, "sad", "#6B4630", NO, "#7A4A28", "#4F9A6C", ("#F0B9A0", "#3C7A58"), None, 30, (0, 2, 4), FRE),
    "ruth": person("#F2B8BC", nightgown, (108, 172), 326, girl_hair, "neutral", "#A8742A", NO, "#A8505A", "#F2B8BC", ("#F0B9A0", "#FFFAF2"), None, 27, (0, 2, -4), FRE),
    "nightb": person("#F2B8BC", nightgown, (112, 160), 330, lambda d: None, "scared", "#6B4630", NO, "#A8505A", "#F2B8BC", ("#F0B9A0", "#FFFAF2"), None, 30, (0, 2, 4), FRE),   # the boy in bed (puppy_kids.py turns the red to blue)
    # townspeople of Devonport
    "nell": person("#A8485A", lambda d, t, b: None, (124, 214), 372, lambda d: None, "happy", "#7A4A2C", NO, "#4A3040", "#A8485A", ("#5A4668", "#F1E4CC"), None, 34, (1, 2, 3)),
    "docker": person("#5A6880", lambda d, t, b: None, (166, 222), 370, boy_cap, "neutral", "#5A4638", ("bushy", "#5A4638"), "#5A4030", "#4A5568", ("#D79A78", "#F1E6D2"), None, 42, (-2, 3, -4), STU),
}
# ---- back views (drawn in FRONT orientation, the puppet mirrors itself when it turns)
from road_backs import nape, h_peak, folds, seam
def dixie_b(hair):
    g = dixie(hair)
    def f(d): nape(d, hair); g(d)
    return f
def boy_cap_b(d):
    c = "#A8744A"; nape(d, "#6B4630")
    clean_shape(d, "M -106,-46 C -138,-88 -106,-142 -6,-146 C 96,-148 140,-96 106,-46 C 60,-34 -60,-34 -106,-46 Z", c, light=.24, dark=.3, inner=lambda d: d.add(f'<path d="M -4,-146 C -46,-126 -66,-90 -62,-38 M 0,-146 C 44,-126 66,-90 62,-38 M -2,-146 L 0,-38" fill="none" stroke="{mix(c, INK, .42)}" stroke-width="4"/>' + "".join(f'<path d="M -130,{y} L 130,{y}" stroke="{mix(c, "#ffffff", .3)}" stroke-width="2.2" stroke-dasharray="6 10"/>' for y in range(-134, -40, 12)))); line(d, "M -103,-48 Q 0,-34 103,-48", mix(c, INK, .3), 11, 5); d.add(f'<circle cx="-3" cy="-145" r="8" fill="{c}" {ink(4.5)}/>')
def girl_hair_b(d):
    def strands(d): d.add("".join(f'<path d="M {x*.12:.0f},-128 C {x*.8:.0f},-104 {x*1.1:.0f},-50 {x},{58-abs(x)*.1:.0f}" fill="none" stroke="{mix(HAIR, INK, .38)}" stroke-width="3.4" stroke-linecap="round"/>' for x in (-84, -62, -40, -18, 6, 28, 50, 72, 90)))
    clean_shape(d, "M 0,-134 C 70,-136 112,-92 108,-20 C 109,10 108,34 98,50 C 88,62 78,52 68,64 C 56,74 46,60 34,70 C 20,78 10,64 -2,72 C -16,78 -26,62 -38,70 C -52,74 -60,54 -72,64 C -84,62 -90,56 -98,46 C -108,34 -109,10 -108,-20 C -112,-92 -70,-136 0,-134 Z", HAIR, light=.3, dark=.3, inner=strands); ribbon(d)
def bridge_b(d, top, bot):
    dk = mix(NAVY, INK, .3); seam(d, f"M 0,{top+40} L 0,{bot+10}"); folds(d, top, bot); clean_shape(d, f"M -62,{top-8} L 62,{top-8} L 66,{top+30} Q 0,{top+52} -66,{top+30} Z", mix(NAVY, "#ffffff", .12), light=.22, dark=.28)
    clean_shape(d, f"M -74,{top+158} L 74,{top+158} L 74,{top+184} L -74,{top+184} Z", dk, light=.2, dark=.25)
    for x in (-54, 54): btn(d, x, top + 171)
def sailor_b(d, top, bot):
    folds(d, top + 40, bot); lt = mix(NAVY, "#ffffff", .16); clean_shape(d, f"M -84,{top-10} L 84,{top-10} L 80,{top+112} Q 0,{top+124} -80,{top+112} Z", lt, light=.18, dark=.26)   # the big square collar
    for q in (0, 10): d.add(f'<path d="M {-74+q},{top-4} L {-71+q},{top+103-q} Q 0,{top+114-q} {71-q},{top+103-q} L {74-q},{top-4}" fill="none" stroke="{WH}" stroke-width="3.6" stroke-linejoin="round"/>')
    d.add(f'<path d="M -190,{bot-44} Q 0,{bot-34} 190,{bot-44} L 190,{bot+30} L -190,{bot+30} Z" fill="{mix(NAVY, INK, .3)}" {ink(5)}/><path d="M 0,{bot-36} L 0,{bot+10}" {ink(4)}/>')
def woolly_b(d, top, bot):
    g = "#4F9A6C"; y0 = "#F0AE3C"
    for y in range(top + 40, bot - 50, 15): d.add(f'<path d="M -150,{y} Q 0,{y+8} 150,{y}" fill="none" stroke="{mix(g, INK, .24)}" stroke-width="3" stroke-dasharray="9 7"/>')
    d.add(f'<path d="M -190,{bot-52} Q 0,{bot-42} 190,{bot-52} L 190,{bot+30} L -190,{bot+30} Z" fill="#7A5D48"/>'); line(d, f"M -190,{bot-54} Q 0,{bot-44} 190,{bot-54}", mix(g, INK, .16), 14, 6); d.add(f'<path d="M 0,{bot-38} L 0,{bot+10}" {ink(4.5)}/>'); top += 24
    clean_shape(d, f"M -110,{top-30} L 110,{top-30} L 100,{top+18} Q 0,{top+42} -100,{top+18} Z", y0, light=.2, dark=.24, inner=lambda d: d.add("".join(f'<path d="M {x},{top-14} l 9,54" stroke="{WH}" stroke-width="8"/>' for x in (-62, -26, 12, 48))))
def nightgown_b(d, top, bot):
    top += 20
    for i, y in enumerate(range(top + 50, bot - 30, 34)):
        for x in range(-120 + (i % 2) * 22, 130, 44): d.add(f'<g transform="translate({x},{y})"><path d="M 0,-5 L 0,5 M -5,0 L 5,0" stroke="#D8506A" stroke-width="5.4" stroke-linecap="round"/><circle r="2.2" fill="#F6D06A"/></g>')
    d.add(f'<path d="M -190,{bot-28} Q 0,{bot-18} 190,{bot-28} L 190,{bot+30} L -190,{bot+30} Z" fill="#FFFAF2" {ink(4.5)}/>' + "".join(f'<path d="M {x},{bot-22} l 1,24" stroke="#CDBDB4" stroke-width="3"/>' for x in range(-96, 100, 16)))
    clean_shape(d, f"M -74,{top-14} L 74,{top-14} L 66,{top+18} Q 0,{top+40} -66,{top+18} Z", "#FFFAF2", light=.1, dark=.16)
BACK = {"captain": (h_peak("#F4F1EA", "#2A4078", "#CFC9D4"), bridge_b), "salt": (dixie_b("#B9622C"), sailor_b), "stoker": (dixie_b("#3A2C26"), sailor_b), "alfie": (boy_cap_b, woolly_b), "ruth": (girl_hair_b, nightgown_b), "nightb": (lambda d: None, nightgown_b), "nell": (lambda d: None, lambda d, t, b: None), "docker": (boy_cap_b, lambda d, t, b: None)}
_f = lambda x, y: dict(k="fist", at=[x, y])
REST = {"salt": ((-.66, 278), (.66, 284)), "stoker": ((-.5, 252), (.5, 252)), "docker": ((-.78, 236), (.6, 282)), "nell": ((-.14, 234), (.2, 244)), "alfie": ((-.62, 258), (.62, 262)), "ruth": ((-.16, 226), (.2, 236))}   # everybody stands in their own way
HANDS = {n: (lambda y: lambda w: (_f(-w * .76, y), _f(w * .76, y)))(240 if q["bot"] > 340 else 226) for n, q in PUP.items()}
HANDS.update({n: (lambda r: lambda w: (_f(w * r[0][0], r[0][1]), _f(w * r[1][0], r[1][1])))(r) for n, r in REST.items()})
MOOD5 = {"captain": "neutral suspicious smug laugh".split(), "salt": "neutral shock scared laugh".split(), "stoker": "neutral smug angry happy".split(), "alfie": "neutral sad shock laugh".split(), "ruth": "neutral sad happy proud".split(), "nell": "neutral happy shock laugh".split(), "docker": "neutral smug shock laugh".split()}
SHOW = {"captain": "suspicious", "salt": "shock", "stoker": "smug", "alfie": "laugh", "ruth": "happy", "nell": "happy", "docker": "neutral"}
if __name__ == "__main__":
    from PIL import Image
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); V.P.update(RC.CAST); V.P.update(PUP); N = sys.argv[2:] or list(PUP); jobs = ["mailman_neutral_0"]; open(f"{out}/mailman_neutral_0.svg", "w").write(V.draw("mailman", "neutral").svg())
    for n in N:
        for h, fs in ((0, [SHOW[n]]), (1, MOOD5[n])):
            for f in fs: k = f"{n}_{f}_{h}"; open(f"{out}/{k}.svg", "w").write(V.draw(n, f, bool(h)).svg()); jobs.append(k)
    ps = [subprocess.Popen(["node", V.REND, "1.3"] + [x for k in jobs[i::4] for x in (f"{out}/{k}.svg", f"{out}/{k}.png")]) for i in range(4)]; assert not any(p.wait() for p in ps)
    im = lambda k, h: (lambda i: i.resize((round(i.width * h / i.height), h), Image.LANCZOS))(Image.open(f"{out}/{k}.png").convert("RGBA"))
    cw = 300; L = ["mailman"] + N; FULL = {"mailman": "mailman_neutral_0", **{n: f"{n}_{SHOW[n]}_0" for n in N}}; S = Image.new("RGB", (cw * 5, 1380), "#CFE2EE")
    for i, n in enumerate(L):
        kid = n in ("alfie", "ruth"); m = im(FULL[n], 760 if not kid else 590); row, col = divmod(i, 3); S.paste(m, (100 + col * 460 + (460 - m.width) // 2 - 40, 670 * (row + 1) - round(m.height * (.94 if not kid else .9))), m)
    H = Image.new("RGB", (cw * 5, 4 * 330), "#F2DFC2")
    for c, n in enumerate(N):
        for r, f in enumerate(MOOD5[n]): t = Image.new("RGB", (cw, 330), "#F2DFC2" if (r + c) % 2 else "#CFE2EE"); i = im(f"{n}_{f}_1", 330); t.paste(i, ((cw - i.width) // 2, 8), i); H.paste(t, (c * cw, r * 330))
    A = Image.new("RGB", (S.width, S.height + H.height)); A.paste(S, (0, 0)); A.paste(H, (0, S.height)); A.save(f"{out}/people.png"); print("done")
