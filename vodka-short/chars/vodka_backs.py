"""BACK VIEW puppet layers for the planner and the customer: <who>_{torso,skull,hat,boot}_back.png, on the same canvas, box
and pixel scale as the front layers of vodka_puppet.py, so they swap 1:1. usage: python3 vodka_backs.py [OUTDIR]"""
import sys, os, re, subprocess, tempfile
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import vodka_puppet as P
V, M, C = P.V, P.M, P.V.C
INK, mix, ink, clean_shape, gloss, line, st = C.INK, C.mix, C.ink, C.clean_shape, C.gloss, C.line, C.st
TB, HB, BB = (-160, 60, 320, 330), (-165, -250, 330, 375), (-45, -45, 90, 135)


def seam(d, p, w=4.5): d.add(f'<path d="{p}" fill="none" {ink(w)}/>')
def fold(d, p, op=.3): d.add(f'<path d="{p}" fill="{INK}" opacity="{op}"/>')


def jacket_back(d, top, bot):
    j = "#7E2430"; hi = mix(j, "#ffffff", 0.35)
    seam(d, f"M 0,{top+30} Q 2,{top+120} 0,{bot-22}", 5); st(d, f"M 9,{top+44} Q 11,{top+120} 9,{bot-30}", hi)
    for sx in (-1, 1):
        seam(d, f"M {sx*38},{top+32} Q {sx*66},{top+66} {sx*110},{top+76}"); st(d, f"M {sx*36},{top+42} Q {sx*62},{top+76} {sx*108},{top+87}", hi)
        fold(d, f"M {sx*62},{top+100} Q {sx*40},{top+124} {sx*30},{top+160} Q {sx*48},{top+134} {sx*66},{top+108} Z", .28)
        fold(d, f"M {sx*76},{bot-62} Q {sx*48},{bot-48} {sx*24},{bot-42} Q {sx*54},{bot-38} {sx*80},{bot-52} Z", .24)
    clean_shape(d, f"M -46,{top-8} L 46,{top-8} L 50,{top+22} Q 26,{top+40} 0,{top+40} Q -26,{top+40} -50,{top+22} Z", mix(j, "#ffffff", 0.1), light=0.3, dark=0.3)
    st(d, f"M -42,{top+20} Q 0,{top+42} 42,{top+20}", hi)
    line(d, f"M -150,{bot-20} Q 0,{bot-8} 150,{bot-20}", mix(j, INK, 0.25), 15, 6)
    st(d, f"M -140,{bot-35} Q 0,{bot-23} 140,{bot-35}", hi)


def waistcoat_back(d, top, bot):
    p = "#6E3A92"
    for y in range(top + 70, bot, 34):
        for x in (-92, -60, -30, 30, 58, 90): d.add(f'<path d="M {x},{y-7} l 6,7 l -6,7 l -6,-7 Z" fill="{mix(p, "#ffffff", 0.28)}"/>')
    seam(d, f"M 0,{top+30} L 0,{bot}", 5)
    for sx in (-1, 1): fold(d, f"M {sx*66},{top+84} Q {sx*44},{top+108} {sx*36},{top+142} Q {sx*54},{top+116} {sx*70},{top+92} Z", .26)
    clean_shape(d, f"M -36,{top-8} L 36,{top-8} L 40,{top+36} Q 0,{top+56} -40,{top+36} Z", "#FBF7EC", light=0.2, dark=0.25)
    line(d, f"M -50,{top+30} Q 0,{top+72} 50,{top+30}", mix(p, INK, 0.25), 8, 6)
    y = top + 170
    for sx in (-1, 1): clean_shape(d, f"M {sx*120},{y-14} L {sx*4},{y-9} L {sx*4},{y+9} L {sx*120},{y+12} Z", mix(p, INK, 0.25), light=0.2, dark=0.3)
    d.add(f'<rect x="-17" y="{y-14}" width="34" height="28" rx="6" fill="{C.GOLD}" {ink(5)}/><rect x="-8" y="{y-6}" width="16" height="12" fill="{mix(p, INK, 0.25)}" {ink(3)}/><path d="M 0,{y-12} L 0,{y+4}" {ink(3.5)}/>')


def helmet_back(d):
    c, tan = "#F2B01C", "#8A5A2A"; dk = mix(c, INK, 0.5)
    nape = "M 74,58 C 50,74 26,82 0,82 C -26,82 -50,74 -74,58"
    def panels(d):
        d.add(f'<path d="M 0,-150 L 0,84 M -34,-150 C -62,-90 -68,0 -50,76 M 34,-150 C 62,-90 68,0 50,76" fill="none" stroke="{dk}" stroke-width="4"/>')
        st(d, "M 8,-134 L 8,72", dk, 2.5)
        gloss(d, "M -101,-52 Q -92,-92 -66,-114", 12, 0.95); gloss(d, "M -105,-32 L -105,-29", 11, 0.95)
    clean_shape(d, f"M -74,58 C -100,54 -121,18 -119,-28 C -116,-102 -64,-146 0,-146 C 64,-146 116,-102 119,-28 C 121,18 100,54 74,58 C 50,74 26,82 0,82 C -26,82 -50,74 -74,58 Z", c, light=0.35, dark=0.42, inner=panels)
    d.add(f'<path d="{nape}" fill="none" {ink(14)}/><path d="{nape}" fill="none" stroke="#6E5A48" stroke-width="5" stroke-linecap="round"/>')
    line(d, "M -114,-64 C -60,-36 60,-36 114,-64", tan, 11, 6)
    d.add(f'<rect x="-17" y="-55" width="34" height="24" rx="6" fill="#B98440" {ink(5)}/><rect x="-8" y="-49" width="16" height="12" fill="{tan}" {ink(3)}/><path d="M 0,-53 L 0,-40" {ink(3.5)}/>')
    for sx in (-1, 1): d.add(f'<circle cx="{sx*107}" cy="4" r="13" fill="#2A2630" {ink(4)}/><circle cx="{sx*107}" cy="4" r="4" fill="#C9CED6"/>')


def hair_back(d):
    h = "#2A2028"
    def strands(d):
        gloss(d, "M -72,-84 C -42,-110 0,-116 34,-108", 6, 0.45); gloss(d, "M -58,-70 C -32,-90 -4,-96 22,-92", 4, 0.35)
        d.add(f'<path d="M 52,-126 Q 46,-104 30,-88" fill="none" {ink(5)}/>')
        d.add(f'<path d="M 30,-88 C -20,-60 -60,-30 -80,30 M 32,-86 C 6,-40 -18,10 -28,66 M 36,-90 C 40,-40 36,20 24,68 M 44,-100 C 74,-60 86,-10 78,46 M -40,-100 C -78,-76 -96,-40 -98,0" fill="none" stroke="#6A5668" stroke-width="3.5" stroke-linecap="round" opacity=".75"/>')
    clean_shape(d, "M -106,-6 C -118,-96 -66,-134 4,-132 C 74,-134 116,-92 106,-4 C 110,30 96,60 70,76 Q 56,84 46,76 Q 34,92 14,82 Q 2,96 -12,83 Q -32,92 -46,78 Q -60,84 -72,74 C -98,58 -112,28 -106,-6 Z", h, light=0.3, dark=0.3, inner=strands)


def torso(n, fit):
    old = V.P[n]; V.P[n] = dict(old, fit=fit, turn=0)
    try: return V.draw(n, torso=True)
    finally: V.P[n] = old


def skull(n): return V.draw(n, "smug", True, part="skull")


def hat(n):
    """the front hat's transform (vodka_poses.head), with the rear drawing inside"""
    old, cap, slick = V.P[n], C.swim_cap, C.slick
    f = helmet_back if old["hat"] is cap else hair_back
    d = M.Doc(n + "smug", seed=9); d.clean = False; d.defs[0] = d.defs[0].replace('scale="3.2"', 'scale="0.9"')
    d.add(f'<g transform="translate(0,{-12 if old["hat"] is cap else -6}) scale({1.17 if old["hat"] is cap else 1.0})">'); f(d); d.add("</g>")
    return d


def boot(n):
    c = V.P[n]["boots"]
    d = M.Doc(n + "boot", seed=9); d.clean = False
    V.boot(d, 0, 0, c, 1, 0, False)                       # only for its two outlines and gradient: the silhouette stays exact
    g = d.body.pop(); out, top = re.findall(r'<path d="(M [^"]+Z)"', g)[:2]; grad = re.search(r'fill="(url\(#[^"]+\))"', g.split(top)[1]).group(1)
    cid = d.clip(f'<path d="{top}"/>'); stitch = mix(c, "#F6DFC0", .55)
    # from behind the toe points away: the shaft narrows to the ankle and stands on a flat stacked heel (no round toe cap)
    cut = d.clip('<rect x="-70" y="-70" width="140" height="124"/>'); heel = mix(c, INK, .62)
    d.add(f'<g transform="scale(-.86,.86)"><g clip-path="url(#{cut})"><path d="{out}" fill="{INK}" {ink(3)}/><path d="{top}" fill="{grad}" stroke="{grad}" stroke-width="5" stroke-linejoin="round"/>'
          f'<g clip-path="url(#{cid})"><path d="M -40,34 Q -5,22 30,32 L 30,90 L -40,90 Z" fill="{mix(c, INK, .3)}" {ink(4)}/></g></g>'
          f'<path d="M -31,50 Q -33,83 -27,84 L 24,84 Q 31,83 29,50 Z" fill="{heel}" {ink(9)}/><path d="M -25,61 L 24,61 M -24,71 L 24,71" fill="none" stroke="{INK}" stroke-width="3" opacity=".7"/>'
          f'<path d="M -1,-6 Q -4,14 -4,28" fill="none" {ink(4)}/><path d="M 5,4 Q 3,16 2,26 M -8,3 Q -10,15 -11,26" fill="none" stroke="{stitch}" stroke-width="2.4" stroke-dasharray="4 5" stroke-linecap="round"/>'
          f'<ellipse cx="0" cy="-14" rx="11" ry="4.6" fill="{mix(c, INK, .25)}"/><rect x="-6" y="-13" width="11" height="20" rx="4.5" fill="{mix(c, "#ffffff", .16)}" {ink(3.5)}/><path d="M -.5,-8 L -.5,-1" {ink(2.5)}/></g>')
    return d


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "../../iceland-short/public/vodka/cast")
    with tempfile.TemporaryDirectory() as tmp:
        jobs = []
        for n, fit in (("planner", jacket_back), ("customer", waistcoat_back)):
            for k, d, box, dy in (("torso", torso(n, fit), TB, 0), ("skull", skull(n), HB, 75), ("hat", hat(n), HB, 75), ("boot", boot(n), BB, 440)):
                d.vb = box; name = f"{n}_{k}_back"; open(f"{tmp}/{name}.svg", "w").write(d.svg())
                jobs.append((f"{tmp}/{name}.svg", f"{out}/{name}.png", (box[0], box[1] + dy, box[2], box[3])))
        subprocess.run(["node", V.REND, "3"] + [x for s, p, _ in jobs for x in (s, p)], check=True)
        for _, p, box in jobs: P.lit(p, box); print(p)
