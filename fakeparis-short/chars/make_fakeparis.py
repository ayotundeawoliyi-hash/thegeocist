"""Cast for "The Fake Paris of World War I" (fakeparis-short), in the approved Ricks-Clips character style
(the drive-short builder: white bean heads, thick plum ink, ball hands, thick legs, softly shaded clothes).
Run:  python3 make_fakeparis.py [only_prefix]  ->  iceland-short/public/fakeparis/chars/<name>.png
People are 600x1000 with the soles at y=955.
"""
import os, sys, math
DC = "/home/user/thegeocist/drive-short/chars"; sys.path.insert(0, DC)
ARGS = sys.argv[1:]; sys.argv = [sys.argv[0]]
import make_drive as D
import make_characters as M
import drive_parts as P
from make_characters import INK, mix, poly, catmull, ink_ring, stroke

OUT = "/home/user/thegeocist/iceland-short/public/fakeparis/chars"
S = D.S

# ---------------- WWI kit ----------------
def adrian_helmet(col="#6f7f99"):
    """French WWI steel helmet: low dome that sits down to the brows, a crest ridge along the top, a front + back peak."""
    def draw(cx, hcy, W, H, s, f, hp):
        Dk = mix(col, INK, 0.38); L = mix(col, "#ffffff", 0.42)
        base = hcy - H * 0.21
        dcx = cx + f * W * 0.02
        # brim first (behind the dome): long front peak on the facing side, shorter back peak
        brim = [(dcx - f * W * 0.70, base + 2 * s), (dcx - f * W * 0.40, base - 7 * s), (dcx + f * W * 0.40, base - 7 * s),
                (dcx + f * W * 0.80, base + 6 * s), (dcx + f * W * 0.72, base + 15 * s), (dcx + f * W * 0.20, base + 12 * s),
                (dcx - f * W * 0.30, base + 12 * s), (dcx - f * W * 0.66, base + 11 * s)]
        brim = catmull(brim if f > 0 else brim[::-1], 8)
        out = f'<path d="{poly(brim)}" fill="{mix(col, INK, 0.18)}"/>' + ink_ring(brim, 7 * s, 0.4)
        dome = [(dcx + math.cos(a) * W * 0.50, base + math.sin(a) * H * 0.42) for a in [math.pi + i * math.pi / 32 for i in range(33)]]
        dome += [(dcx + W * 0.50, base + 4 * s), (dcx - W * 0.50, base + 4 * s)]
        cid = f"ad{int(cx)}{int(hcy)}"
        out += f'<path d="{poly(dome)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(dome)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<ellipse cx="{dcx + f * W * 0.30:.1f}" cy="{base:.1f}" rx="{W * 0.42:.1f}" ry="{H * 0.36:.1f}" fill="{Dk}" opacity="0.5"/>'
        out += f'<ellipse cx="{dcx - f * W * 0.20:.1f}" cy="{base - H * 0.25:.1f}" rx="{W * 0.12:.1f}" ry="{H * 0.10:.1f}" fill="{L}" opacity="0.75"/>'
        # rim band
        out += f'<path d="M {dcx - W * 0.6:.1f} {base - 1 * s:.1f} Q {dcx:.1f} {base + 8 * s:.1f} {dcx + W * 0.6:.1f} {base - 1 * s:.1f}" stroke="{Dk}" stroke-width="{9 * s:.1f}" fill="none" opacity="0.8"/>'
        out += '</g>' + ink_ring(dome, 8 * s, 0.5)
        # crest along the top (seen 3/4: a raised ridge leaning to the facing side)
        cr = [(dcx - f * W * 0.34, base - H * 0.30), (dcx - f * W * 0.12, base - H * 0.46), (dcx + f * W * 0.12, base - H * 0.47), (dcx + f * W * 0.34, base - H * 0.34)]
        cr = catmull(cr if f > 0 else cr[::-1], 10)
        out += f'<path d="{poly(cr)}" stroke="{INK}" stroke-width="{15 * s:.1f}" fill="none" stroke-linecap="round"/>'
        out += f'<path d="{poly(cr)}" stroke="{mix(col, "#ffffff", 0.18)}" stroke-width="{8 * s:.1f}" fill="none" stroke-linecap="round"/>'
        # small grenade badge on the front
        bx, by = dcx + f * W * 0.26, base - H * 0.14
        out += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{9 * s:.1f}" fill="{mix(col, "#e8e2c8", 0.35)}" stroke="{INK}" stroke-width="{3 * s:.1f}"/>'
        out += stroke(f"M {bx:.1f} {by - 9 * s:.1f} L {bx + f * 3 * s:.1f} {by - 18 * s:.1f}", s, 3.5, INK)
        return out
    return draw

def wwi_coat(col, pants, belt="#2a2228", pouch="#3a3036"):
    """greatcoat: collar, two button rows, chest pockets, a dark belt with three ammo pouches each side + buckle"""
    Dk = mix(col, INK, 0.40)
    tb = P.trousers_top(pants, belt, P.plain_buckle, y0=0.70)
    def draw(cx, t, w, h, s):
        out = tb(cx, t, w, h, s)
        y = t + h * 0.70
        for side in (-1, 1):
            for k in range(3):
                px = cx + side * w * (0.30 + 0.20 * k)
                out += (f'<rect x="{px - 11 * s:.1f}" y="{y - 14 * s:.1f}" width="{22 * s:.1f}" height="{24 * s:.1f}" rx="{3 * s:.1f}" '
                        f'fill="{pouch}" stroke="{INK}" stroke-width="{3 * s:.1f}"/>')
                out += f'<circle cx="{px:.1f}" cy="{y - 6 * s:.1f}" r="{2.6 * s:.1f}" fill="#b9a46a"/>'
            # chest pocket
            qx = cx + side * w * 0.40
            out += f'<rect x="{qx - 16 * s:.1f}" y="{t + h * 0.22:.1f}" width="{32 * s:.1f}" height="{26 * s:.1f}" rx="{3 * s:.1f}" fill="none" stroke="{Dk}" stroke-width="{3 * s:.1f}"/>'
            out += f'<path d="M {qx - 17 * s:.1f} {t + h * 0.22:.1f} L {qx + 17 * s:.1f} {t + h * 0.22:.1f}" stroke="{Dk}" stroke-width="{5 * s:.1f}"/>'
            for j in range(3):
                out += f'<circle cx="{cx + side * w * 0.12:.1f}" cy="{t + h * (0.18 + 0.16 * j):.1f}" r="{3.4 * s:.1f}" fill="#c9b47a" stroke="{Dk}" stroke-width="{1.5 * s:.1f}"/>'
        out += P.collar(mix(col, "#ffffff", 0.06), cx, t, w, h, s, spread=0.26, depth=0.14)
        return out
    return draw

HB = "#7f95b8"     # horizon blue
POILU1 = dict(id="poilu1", seed=801, face_dir=1, build="regular", scale=S, torso=HB, pants=mix(HB, "#3a4a66", 0.25),
              torso_extra=wwi_coat(HB, mix(HB, "#3a4a66", 0.25)), sleeve=HB, sleeve_len=0.80, leg_col=mix(HB, INK, 0.45),
              hat=adrian_helmet(), behind=M.make_behind("cap", "#3a2a20", 801), shoes="#3a2a20")
POILU2 = dict(id="poilu2", seed=809, face_dir=-1, build="stocky", scale=S, torso=HB, pants=mix(HB, "#3a4a66", 0.25),
              torso_extra=wwi_coat(HB, mix(HB, "#3a4a66", 0.25)), sleeve=HB, sleeve_len=0.80, leg_col=mix(HB, INK, 0.45),
              hat=adrian_helmet("#66768f"), behind=M.make_behind("cap", "#2a2224", 809), face_extra=P.moustache("#2a2024", 1.0), shoes="#2a2224")

def plan():
    for c in (POILU1, POILU2):
        for pose in ("rest", "point", "shrug", "jump"):
            for fc in ("stunned", "suspicious", "nervous", "oh", "unimpressed", "content", "grin", "wow"):
                D.person(c, f"{c['id']}_{pose}_{fc}", pose, fc)

if __name__ == "__main__":
    plan()
    D.run(OUT, ARGS or None)
