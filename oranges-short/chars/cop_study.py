"""Style study: the cop from Rick's Clips' furniture short, drawn with our kit, beside their frame.
Run: python3 cop_study.py OUT_PREFIX REFERENCE_FRAME"""
import sys, math
import make_oranges as O, make_characters as M, ricks_eyes as R, hats as HT, coats as C
from make_characters import INK, mix
import cairosvg
from PIL import Image

def police_shirt(base, f, star="#f4c430"):
    """their cop's shirt (oar.jpg, head W = 627 px): the kit's three-band shading underneath; two chest pockets drawn
    ONLY with dark navy lines (no ink outline, no stitching), each with a flap strip LIGHTER than the shirt; one dark
    placket line; a near-black belt (0.096 W) with a flat gold buckle (no outline); a small gold star by the collar on
    the facing side; thin light-blue glints on the shadow side (a shoulder seam line and a tick at the facing edge).
    Sizes in head widths W: pockets 0.20 x 0.19, centres +/-0.245 of the torso width, tops 0.04 below the chin."""
    rim, mid, shade = M.cloth_tones(base)
    line = mix(shade, "#000000", 0.05)                         # his pocket / placket lines #0c2a6a, #0b2a66
    glint = "#c9d5ed"
    def draw(cx, t, w, h, s):
        W = 200*s
        chin = t + 0.140*W                                     # the head's outline bottom (torso top + 0.14 W)
        out = ""
        pw, ph, fl, lw = 0.20*W, 0.19*W, 0.043*W, 0.011*W
        for side in (-1, 1):
            px, py = cx + side*0.245*w*1.02 - pw/2, chin + 0.04*W
            out += f'<rect x="{px:.1f}" y="{py:.1f}" width="{pw:.1f}" height="{fl:.1f}" fill="#ffffff" opacity="0.12"/>'
            out += (f'<rect x="{px:.1f}" y="{py:.1f}" width="{pw:.1f}" height="{ph:.1f}" fill="none" stroke="{line}" '
                    f'stroke-width="{lw:.1f}" stroke-linejoin="round"/>')
            out += f'<path d="M {px:.1f} {py + fl:.1f} L {px + pw:.1f} {py + fl:.1f}" stroke="{line}" stroke-width="{lw:.1f}"/>'
        by = chin + 0.713*(t + h*1.02 - chin) - 0.02*W             # his belt top: 0.71 of the way from the chin to the hem
        out += (f'<path d="M {cx:.1f} {chin - 0.02*W:.1f} L {cx:.1f} {by:.1f}" stroke="{line}" stroke-width="{0.015*W:.1f}" '
                f'stroke-linecap="round"/>')
        bh = 0.096*W
        out += f'<rect x="{cx - w*1.2:.1f}" y="{by:.1f}" width="{w*2.4:.1f}" height="{bh:.1f}" fill="#111226"/>'
        out += (f'<rect x="{cx - f*0.016*W - 0.058*W:.1f}" y="{by - 0.004*W:.1f}" width="{0.116*W:.1f}" height="{0.113*W:.1f}" '
                f'fill="#eccf4c"/>')
        # glints on the shadow (facing) side: a seam line just inside the shoulder, a short tick at the edge
        ex = cx + f*0.5*w*1.02
        a = (ex - f*0.135*W, chin - 0.03*W); b = (ex - f*0.07*W, chin + 0.02*W); c = (ex - f*0.04*W, chin + 0.075*W)
        out += (f'<path d="M {a[0]:.1f} {a[1]:.1f} Q {b[0]:.1f} {b[1]:.1f} {c[0]:.1f} {c[1]:.1f}" stroke="{glint}" '
                f'stroke-width="{0.007*W:.1f}" stroke-linecap="round" fill="none"/>')
        tx, ty = ex - f*0.035*W, chin + 0.55*W
        out += f'<rect x="{tx - 0.0055*W:.1f}" y="{ty:.1f}" width="{0.011*W:.1f}" height="{0.05*W:.1f}" rx="{0.005*W:.1f}" fill="{glint}"/>'
        out += HT._star(cx + f*0.21*w*1.02, chin + 0.015*W, 0.078*W, star, s, 0.15)  # by the collar, facing side (0.10 W of yellow)
        return out
    return draw

# their cop, measured on the 1080x1920 frame against the head outline's width (625 px there): eyes 0.090 wide and
# 0.096 tall below the lid, centres 0.27 apart; lid lines 0.19 long; brows 0.18 long and 0.04 thick, 0.18 above
# the lid (the raised one 0.23, arched); mouth a flat pill 0.29 wide, 0.05 tall, 0.235 below the lid; the
# features are a softer plum (#3d313d) than the outline
FEATURE = "#3b2f3c"
def cop_face(x, y, W, H, s, f):
    keep = R.EYE, R.EX, R.BROW_HW, R.BROW_UP, R.LID_K, R.LID_ARCH
    R.EYE, R.EX, R.BROW_HW, R.BROW_UP, R.LID_K, R.LID_ARCH = 1.18, 0.136, 0.058, 0.12, 1.82, 0.004
    try:
        ye = y + H*R.EYE_Y; my = y + H*R.MOUTH_Y + 0.014*W
        out = R.eyes(x, ye, W, f, "open", 0.18, brows=())         # eyes and lids; the brows are drawn below
        We = W*R.EYE
        for side in (-1, 1):                                      # their brows: thick in the middle, tapering ends
            tilt, lift, arch = (0.27, 0.043, 0.008) if side == f else (0.34, 0.0, 0.0035)
            bx = x + side*R.EX*W
            by = ye - R.BROW_UP*We - 0.052*We - lift*We
            hw = R.BROW_HW*We + 0.012*We
            T = 0.034*We
            top, bot = [], []
            for i in range(21):
                u = i/20; xx = bx - side*hw + side*2*hw*u
                yy = by + (-tilt*0.03*We)*(1 - u) + (tilt*0.03*We)*u - arch*We*2*4*u*(1 - u)
                th = T*(0.60 + 0.40*math.sin(math.pi*u))/2
                top.append((xx, yy - th)); bot.append((xx, yy + th))
            pts = top + bot[::-1]
            out += f'<path d="{M.poly(pts)}" fill="{M.INK}"/>'
            for (ax, ay), (bx_, by_) in ((top[0], bot[0]), (top[-1], bot[-1])):      # round ends
                out += f'<circle cx="{(ax + bx_)/2:.1f}" cy="{(ay + by_)/2:.1f}" r="{(by_ - ay)/2:.1f}" fill="{M.INK}"/>'
        mw, mh = 0.262*W, 0.030*W                                 # a flat lens with round ends, as thick top as bottom
        d = (f"M {x - mw/2:.1f} {my:.1f} Q {x:.1f} {my - mh:.1f} {x + mw/2:.1f} {my:.1f} "
             f"Q {x:.1f} {my + mh:.1f} {x - mw/2:.1f} {my:.1f} Z")
        out += f'<path d="{d}" fill="{FEATURE}" stroke="{FEATURE}" stroke-width="{0.026*W:.1f}" stroke-linejoin="round"/>'
    finally:
        R.EYE, R.EX, R.BROW_HW, R.BROW_UP, R.LID_K, R.LID_ARCH = keep
    return out.replace(M.INK, FEATURE)

# his shirt base is #1c4ba3 (rim #467ae5, shadow #0d2b67 come from M.cloth_tones); ours was #2f5bd0, half the contrast
COP = dict(id="cop", rest=(0.30, 0.0), mouth="flat", seed=401, face_dir=1, torso="#1c4ba3", pants="#1c2440",
           build="stocky", scale=O.S, hat=HT.police_cap(), torso_extra=police_shirt("#1c4ba3", 1), gloves=False,
           eyes=O.eyes_plain, poses=["hips"], faces=["neutral"], talk=False,
           gloss=False)                    # police_shirt draws its own glints
COP.update(O.LEGS)

if __name__ == "__main__":
    out, ref = sys.argv[1], sys.argv[2]
    parts = [O.body_inner(COP, "hips", 400, 1030, cop_face, True)[0]]
    svg = M.svg_doc("".join(parts), 800, 1150, bg="#f3f0ea")
    cairosvg.svg2png(bytestring=svg.encode(), write_to=out + "_cop.png", output_width=1200)
    ours = Image.open(out + "_cop.png").convert("RGB")
    theirs = Image.open(ref).convert("RGB")
    T = 1100
    a = theirs.resize((int(theirs.width*T/theirs.height), T), Image.LANCZOS)
    b = ours.resize((int(ours.width*T/ours.height), T), Image.LANCZOS)
    S = Image.new("RGB", (a.width + b.width + 30, T + 20), "white"); S.paste(a, (10, 10)); S.paste(b, (a.width + 20, 10))
    S.save(out + "_vs.png"); print(out + "_vs.png")
