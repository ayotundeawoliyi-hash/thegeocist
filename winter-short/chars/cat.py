"""The night-lot cat (shot 15): a stray tabby sitting upright on a car hood, drawn with the cast's kit (mstyle: thick
ink, soft painted shading, a light rim on the lit side, the hand-drawn wobble). Faces viewer-left like the cast.

Run: python3 cat.py OUTDIR  ->  OUTDIR/cat.png, cat_blink.png, cat_look.png (eyes to the viewer's right), cat_back.png
PNG: 600 x 630 px (viewBox -200,-230 400x420 at 1.5x). Seat contact (bottom of the paws/haunches) at y = 590 px,
body centre x = 300 px. The head is ~260 px wide (ears to 0.2 of the height). Place it so y = 590 px sits on the hood.
"""
import os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../dipper-short/chars2d"))
import mstyle as M
from mstyle import Doc, INK, mix, ink, painted, clean_shape

FUR, BELLY, STRIPE, NOSE, EYE = "#C9874A", "#F2E3CC", "#8A5428", "#D98A8A", "#B9C93A"


def cat(blink=False, look=0, back=False):
    d = Doc("cat" + ("b" if blink else "") + ("k" if back else "") + str(look), seed=91)
    d.vb = (-200, -230, 400, 420)
    # tail: curls round the front paws (behind the body first, the tip in front)
    tail = "M 70,138 C 140,140 168,96 150,52 C 140,26 118,30 124,52 C 136,90 112,118 60,122 Z"
    clean_shape(d, tail, FUR, light=0.25, dark=0.35,
                inner=lambda d: [d.add(f'<path d="M {120+k*9},{40+k*22} q 14,-4 22,4" fill="none" stroke="{STRIPE}" stroke-width="9" stroke-linecap="round"/>') for k in range(4)])
    # body: a pear, wide haunches at the bottom, narrow at the neck
    body = "M -34,-20 C -70,10 -104,70 -98,118 C -94,150 -60,162 0,162 C 60,162 96,150 98,118 C 104,70 70,10 34,-20 Z"
    def stripes(d):
        for k, (x, y) in enumerate([(-70, 60), (-82, 92), (-80, 124), (62, 56), (76, 90), (78, 124)]):
            s = -1 if x < 0 else 1
            d.add(f'<path d="M {x},{y} q {s*-22},6 {s*-30},18" fill="none" stroke="{STRIPE}" stroke-width="10" stroke-linecap="round" opacity="0.9"/>')
        if not back:   # pale chest bib
            d.add(f'<path d="M -30,0 C -44,40 -40,96 -16,130 L 16,130 C 40,96 44,40 30,0 Z" fill="{BELLY}" opacity="0.95"/>')
        else:          # back stripe down the spine
            d.add(f'<path d="M 0,-10 L 0,150" stroke="{STRIPE}" stroke-width="14" stroke-linecap="round" opacity="0.8"/>')
    painted(d, body, FUR, rim="#FFE9CF", rim_op=0.55, folds=[(-56, 70, 150), (52, 70, 150)], inner=stripes)
    if not back:   # front paws side by side, toe lines
        for x in (-30, 22):
            d.add(f'<ellipse cx="{x}" cy="154" rx="24" ry="14" fill="{BELLY}" {ink(7)}/>')
            for t in (-8, 0, 8):
                d.add(f'<path d="M {x+t},146 L {x+t},158" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>')
    # tail tip over the paws (from behind, the tip stays hidden behind the haunches)
    if not back: d.add(f'<path d="M 58,122 C 30,128 4,150 24,166 C 44,174 80,150 82,134" fill="{FUR}" {ink(8)}/>')
    if not back: d.add(f'<path d="M 34,158 q 10,4 20,-4" fill="none" stroke="{STRIPE}" stroke-width="8" stroke-linecap="round"/>')
    # ears (behind the head), then the head
    for s in (-1, 1):
        ear = f"M {s*30},-118 L {s*70},-176 L {s*86},-100 Z"
        clean_shape(d, ear, FUR, light=0.2, dark=0.3)
        if not back: d.add(f'<path d="M {s*44},-116 L {s*68},-158 L {s*76},-108 Z" fill="{NOSE}" opacity="0.75"/>')
    hp = "M -86,-70 C -92,-120 -50,-146 0,-146 C 50,-146 92,-120 86,-70 C 84,-30 50,-8 0,-8 C -50,-8 -84,-30 -86,-70 Z"
    def head_in(d):
        for k in (-22, 0, 22):   # forehead stripes (an M)
            d.add(f'<path d="M {k},-144 L {k*0.8},-118" stroke="{STRIPE}" stroke-width="9" stroke-linecap="round"/>')
        for s in (-1, 1):
            d.add(f'<path d="M {s*88},-74 q {s*-20},4 {s*-28},14" fill="none" stroke="{STRIPE}" stroke-width="8" stroke-linecap="round"/>')
        if not back:
            d.add(f'<ellipse cx="0" cy="-40" rx="40" ry="26" fill="{BELLY}"/>')   # muzzle
    clean_shape(d, hp, FUR, light=0.3, dark=0.3, inner=head_in)
    if not back:
        # eyes: big round yellow-green with slit pupils; blink = closed curves; look shifts the pupils
        for x in (-38, 34):
            if blink:
                d.add(f'<path d="M {x-18},-82 Q {x},-70 {x+18},-82" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>')
            else:
                d.add(f'<ellipse cx="{x}" cy="-84" rx="19" ry="21" fill="{EYE}" {ink(6)}/>')
                d.add(f'<ellipse cx="{x + look*7}" cy="-84" rx="5" ry="16" fill="{INK}"/>')
                d.add(f'<circle cx="{x + look*7 - 6}" cy="-92" r="4" fill="#ffffff"/>')
        d.add(f'<path d="M -10,-56 L 10,-56 L 0,-46 Z" fill="{NOSE}" {ink(4)}/>')
        d.add(f'<path d="M 0,-46 L 0,-38 M 0,-38 Q -10,-28 -20,-36 M 0,-38 Q 10,-28 20,-36" fill="none" {ink(5)}/>')
        for s in (-1, 1):   # whiskers
            for k in (-1, 0, 1):
                d.add(f'<path d="M {s*36},{-44+k*8} L {s*104},{-50+k*14}" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>')
    return d


if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); args = []
    for name, kw in (("cat", {}), ("cat_blink", {"blink": True}), ("cat_look", {"look": 1}), ("cat_back", {"back": True})):
        open(f"{out}/{name}.svg", "w").write(cat(**kw).svg()); args += [f"{out}/{name}.svg", f"{out}/{name}.png"]
    subprocess.run(["node", os.path.join(HERE, "../../dipper-short/chars2d/render_svg.js"), "1.5"] + args, check=True)
    for k in range(0, len(args), 2): os.remove(args[k])
    print("done", len(args) // 2)
