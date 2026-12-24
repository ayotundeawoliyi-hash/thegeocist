"""Hats for the ice-oranges cast, rebuilt on the kit's approved construction (make_characters.straw_hat / kid_cap):
every hat is built from the head's own outline, so it wraps the skull instead of floating on it, and it sits
above the brows (P063: the hat is the character's head marker; the face stays fully readable).

Rules kept from the user's notes: flat fills in two or three tones (P146), a near-black contour (P070), no white
highlight lines, no clusters of small round shapes (stitching is dashes, never dots; one pompom at most).
No hair shows under a hat: their sheriff, cap kid and tow guy show none from the front.

Head geometry (make_oranges.geom): W = head width, H = head height, (cx, hcy) = head centre, f = facing side
(+1 right, -1 left). The face is drawn at (cx + 0.10 f W, hcy + 0.08 H); the brows reach up to about hcy - 0.21 H
on the most surprised faces, so every brim and bill keeps its lower edge above that line over the face.
"""
import math
from make_characters import INK, mix, stroke, poly, catmull, ink_ring, tapered

# every hat sits this much (head heights) higher than the first fit: their cop cap leaves ~0.1 head of forehead
# between the visor and the brows, and our raised brows (surprised, nervous) must stay clear of every hat
LIFT = 0.07

_n = [0]
def _cid(p):
    _n[0] += 1
    return f"{p}{_n[0]}"

def _fill(pts, col, ring=8.0, s=1.0, taper=0.45):
    return f'<path d="{poly(pts)}" fill="{col}"/>' + ink_ring(pts, ring*s, taper)

def _clip(pts, inner, p="hc"):
    c = _cid(p)
    return f'<clipPath id="{c}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{c})">{inner}</g>'

def head_span(hp, y):
    """left and right x of the head outline at height y"""
    xs = []
    for (x1, y1), (x2, y2) in zip(hp, hp[1:] + hp[:1]):
        if (y1 - y)*(y2 - y) <= 0 and y1 != y2:
            xs.append(x1 + (y - y1)*(x2 - x1)/(y2 - y1))
    return (min(xs), max(xs)) if xs else (None, None)

def dome(hp, cx, hcy, W, H, base, sag, grow, fc, lift=0.0, lean=0.0):
    """the top of the skull above a base curve (lowest at the face centre fc, sag px), grown by `grow` and lifted
    by `lift` px so the hat stands a little proud of the head; lean shifts the crown toward one side (px)"""
    def by(x):
        u = (x - fc)/(W*0.62)
        return base + sag*max(0.0, 1 - u*u)
    pts = []
    for x, y in hp:
        gx, gy = cx + (x - cx)*grow, hcy + (y - hcy)*grow - lift
        k = max(0.0, (base - gy)/(H*0.5))          # 0 at the base, ~1 at the crown
        gx += lean*k
        pts.append((gx, gy))
    top = [p for p in pts if p[1] < by(p[0])]
    top.sort(key=lambda p: math.atan2(p[1] - hcy, p[0] - cx))      # left end, over the crown, right end
    xl, xr = top[0][0], top[-1][0]
    steps = 18
    close = [(xr + (xl - xr)*i/steps, by(xr + (xl - xr)*i/steps)) for i in range(steps + 1)]
    return top + close, by

def side_hair(color, f, back=0.13, front=0.06, top=0.30, back_end=-0.02, front_end=-0.11):
    """hair showing under a hat: a sideburn on the facing side and a fuller patch over the ear on the back side,
    both hugging the head outline from the hat's base down (fractions of H below the head centre)"""
    dark = mix(color, INK, 0.40)
    def draw(cx, hcy, W, H, s, f_, hp):
        out = ""
        for side in (-1, 1):
            is_back = side == -f
            th = (back if is_back else front)*W
            y0, y1 = hcy - top*H, hcy + (back_end if is_back else front_end)*H
            n = 14
            outer, inner = [], []
            for i in range(n + 1):
                y = y0 + (y1 - y0)*i/n
                xl, xr = head_span(hp, y)
                if xl is None: continue
                x = xr if side > 0 else xl
                ox = cx + (x - cx)*1.035
                t = th*(1 - 0.75*(i/n)**1.6)
                outer.append((ox, y))
                inner.append((ox - side*t, y + (4*s if i == n else 0)))
            if len(outer) < 3: continue
            shape = catmull(outer + inner[::-1], 6)
            out += f'<path d="{poly(shape)}" fill="{color}"/>'
            st = ""
            for q in range(2 if is_back else 1):
                xa = outer[1][0] - side*th*(0.35 + 0.3*q)
                st += stroke(f"M {xa:.1f} {y0 + 6*s:.1f} Q {xa - side*4*s:.1f} {(y0 + y1)/2:.1f} {outer[-2][0] - side*th*0.2:.1f} {y1 - 6*s:.1f}", s, 2.4, dark)
            out += _clip(shape, st, "sh") + ink_ring(shape, 6*s, 0.35)
        return out
    return draw

def under(hair, hat):
    def draw(*a):
        return hair(*a) + hat(*a)
    return draw

# ---------------------------------------------------------------- work cap
def bowl(cx, top_y, band_y, hw, f, sag, n=48):
    """a cap crown like theirs: half a ball sitting on the head, as wide as the head at its band, with a soft
    point toward the back; the band curves down a little toward the front"""
    pts = []
    for i in range(n + 1):
        a = math.pi + math.pi*i/n                       # left end, over the top, right end
        x, y = math.cos(a), math.sin(a)
        k = 1.0 + 0.04*math.exp(-((a - (1.5*math.pi - 0.35*f))**2)/0.08)
        pts.append((cx + hw*x*k, band_y + (band_y - top_y)*y*k))
    for i in range(1, n):
        u = 1 - 2*i/n                                   # right end back to the left end
        pts.append((cx + hw*u, band_y + sag*(1 - u*u)))
    return pts

def work_cap(color, band_f=0.33, top_f=0.67):
    """a work cap drawn the way their kid's cap is: half a ball on the head (as wide as the head at the band), six
    panels with seams and dashed stitching beside them, a cloth button on top, a dark band with a stitch line, and a
    short stub of bill poking out on the facing side"""
    dark, light, band_c = mix(color, INK, 0.30), mix(color, "#ffffff", 0.22), mix(color, INK, 0.55)
    stitch = mix(color, "#ffffff", 0.60)
    def draw(cx, hcy, W, H, s, f, hp):
        hcy -= LIFT*H                                              # sits a tenth of a head above the brows, like their cop's cap
        dash = lambda d, w=2.4: (f'<path d="{d}" stroke="{stitch}" stroke-width="{w*s:.1f}" stroke-dasharray="{7*s:.1f} {5*s:.1f}" '
                                 f'stroke-linecap="round" fill="none" opacity="0.9"/>')
        bx = cx + f*0.03*W
        band_y, top_y, hw, sag = hcy - band_f*H, hcy - top_f*H, 0.53*W, 0.035*H
        cap = bowl(bx, top_y, band_y, hw, f, sag)
        by = lambda x: band_y + sag*max(0.0, 1 - ((x - bx)/hw)**2)
        crown = (bx - f*0.02*W, top_y + 2*s)
        inner = (f'<ellipse cx="{bx - f*0.40*W:.1f}" cy="{band_y - 0.10*H:.1f}" rx="{0.26*W:.1f}" ry="{0.30*H:.1f}" fill="{dark}" opacity="0.55"/>'
                 f'<ellipse cx="{bx + f*0.08*W:.1f}" cy="{top_y + 0.10*H:.1f}" rx="{0.28*W:.1f}" ry="{0.09*H:.1f}" fill="{light}" opacity="0.65"/>')
        for xb, bend in ((bx - f*0.30*W, -0.10), (bx + f*0.16*W, 0.06), (bx + f*0.46*W, 0.14)):    # panel seams
            yb = by(xb) - 0.05*H
            inner += stroke(f"M {crown[0]:.1f} {crown[1]:.1f} Q {xb + f*bend*W:.1f} {(crown[1] + yb)/2 - 0.04*H:.1f} {xb:.1f} {yb:.1f}", s, 3.0, dark)
            inner += dash(f"M {crown[0] + f*9*s:.1f} {crown[1] + 7*s:.1f} Q {xb + f*bend*W + f*9*s:.1f} {(crown[1] + yb)/2 - 0.04*H:.1f} {xb + f*9*s:.1f} {yb - 4*s:.1f}")
        # the band: a dark strip along the bottom with a stitch line above it
        bh = 0.055*H
        bp = [(bx - hw*1.1 + 2.2*hw*i/20, by(bx - hw*1.1 + 2.2*hw*i/20)) for i in range(21)]
        inner += f'<path d="M {bp[0][0]:.1f} {bp[0][1] - bh:.1f} ' + " ".join(f"L {x:.1f} {y - bh:.1f}" for x, y in bp[1:]) + \
                 " ".join(f" L {x:.1f} {y + 4*s:.1f}" for x, y in bp[::-1]) + f' Z" fill="{band_c}"/>'
        inner += dash("M " + " L ".join(f"{x:.1f} {y - bh - 7*s:.1f}" for x, y in bp), 2.2)
        out = f'<path d="{poly(cap)}" fill="{color}"/>' + _clip(cap, inner, "cp") + ink_ring(cap, 8.5*s, 0.45)
        out += (f'<ellipse cx="{crown[0]:.1f}" cy="{crown[1]:.1f}" rx="{0.055*W:.1f}" ry="{0.032*W:.1f}" fill="{color}" '
                f'stroke="{INK}" stroke-width="{3.6*s:.1f}"/>')
        # a short stub of bill on the facing side, at band level, tipping a little down
        ex = bx + f*hw*0.90; ey = by(ex)
        bill = [(ex - f*0.10*W, ey - bh*0.9), (ex + f*0.10*W, ey - bh*0.6), (ex + f*0.22*W, ey + 0.01*H),
                (ex + f*0.20*W, ey + 0.05*H), (ex + f*0.06*W, ey + 0.045*H), (ex - f*0.14*W, ey + 0.012*H)]
        bill = catmull(bill if f > 0 else bill[::-1], 8)
        out += _fill([(x, y + 5*s) for x, y in bill], band_c, 6.5, s, 0.4)
        out += f'<path d="{poly(bill)}" fill="{mix(color, INK, 0.18)}"/>' + ink_ring(bill, 7*s, 0.4)
        return out
    return draw

# ---------------------------------------------------------------- cowboy hat
def cowboy_hat(color="#9a6538", band="#3a2418"):
    """the neighbour's felt cowboy hat on the straw-hat construction: an oval brim seen from slightly above with
    the sides curling up hard, the brim's thickness under its front edge, a tall pinched crown with a centre crease
    and front dents, and a dark band"""
    dark, light, under_c = mix(color, INK, 0.32), mix(color, "#ffffff", 0.12), mix(color, INK, 0.50)
    def draw(cx, hcy, W, H, s, f, hp):
        hcy -= LIFT*H                                              # sits a tenth of a head above the brows, like their cop's cap
        sx = cx + f*0.04*W
        bcy = hcy - 0.49*H
        rx, ry, lift = 0.84*W, 0.13*W, 0.15*W
        tilt = math.radians(-3*f)
        def brim_pts(dy=0.0, k=1.0):
            pts = []
            for i in range(160):
                a = 2*math.pi*i/160
                x, y = rx*k*math.cos(a), ry*k*math.sin(a)
                y -= lift*abs(math.cos(a))**3                      # the sides curl up
                if math.sin(a) > 0: y += 0.012*W*math.sin(a)**3     # a slight dip at the front
                pts.append((sx + x*math.cos(tilt) - y*math.sin(tilt), bcy + dy + x*math.sin(tilt) + y*math.cos(tilt)))
            return pts
        # the brim's soft shadow on the forehead (their sheriff), clipped to the head
        sh = f'<ellipse cx="{sx:.1f}" cy="{bcy + ry + 0.02*H:.1f}" rx="{0.62*W:.1f}" ry="{0.07*H:.1f}" fill="#5a4e66" opacity="0.30"/>'
        out = _clip(hp, sh, "hs")
        out += _fill(brim_pts(7*s), under_c, 7, s, 0.4)               # thickness
        brim = brim_pts()
        inner = f'<ellipse cx="{sx:.1f}" cy="{bcy - 0.02*H:.1f}" rx="{0.62*W:.1f}" ry="{0.09*W:.1f}" fill="{dark}" opacity="0.45"/>'
        inner += f'<ellipse cx="{sx + f*0.30*W:.1f}" cy="{bcy + 0.10*W:.1f}" rx="{0.36*W:.1f}" ry="{0.05*W:.1f}" fill="{light}" opacity="0.6"/>'
        out += f'<path d="{poly(brim)}" fill="{color}"/>' + _clip(brim, inner, "br") + ink_ring(brim, 8*s, 0.4)
        # crown
        cw, ch = 0.41*W, 0.44*H
        cr = sx + f*0.06*W                                         # the crease sits a little toward the face
        crown = [(sx - cw, bcy + ry*0.10), (sx - cw*1.06, bcy - ch*0.50), (sx - cw*0.90, bcy - ch*0.90),
                 (sx - cw*0.50, bcy - ch*1.05), (cr - 0.06*W, bcy - ch*1.0), (cr, bcy - ch*0.94), (cr + 0.06*W, bcy - ch*1.0),
                 (sx + cw*0.50, bcy - ch*1.05), (sx + cw*0.90, bcy - ch*0.90), (sx + cw*1.06, bcy - ch*0.50),
                 (sx + cw, bcy + ry*0.10), (sx + cw*0.5, bcy + ry*0.36), (sx, bcy + ry*0.42), (sx - cw*0.5, bcy + ry*0.36)]
        crown = catmull(crown, 10)
        bt = bcy - ch*0.20
        inner = f'<ellipse cx="{sx - f*cw*0.95:.1f}" cy="{bcy - ch*0.45:.1f}" rx="{cw*0.50:.1f}" ry="{ch*0.75:.1f}" fill="{dark}" opacity="0.6"/>'
        inner += f'<ellipse cx="{cr + f*cw*0.40:.1f}" cy="{bcy - ch*0.62:.1f}" rx="{cw*0.28:.1f}" ry="{ch*0.30:.1f}" fill="{light}" opacity="0.5"/>'
        inner += (f'<path d="M {sx - cw*1.2:.1f} {bt:.1f} Q {sx:.1f} {bt + ry*0.40:.1f} {sx + cw*1.2:.1f} {bt:.1f} '
                  f'L {sx + cw*1.2:.1f} {bcy + ry*0.6:.1f} L {sx - cw*1.2:.1f} {bcy + ry*0.6:.1f} Z" fill="{band}"/>')
        out += f'<path d="{poly(crown)}" fill="{color}"/>' + _clip(crown, inner, "cw")
        out += tapered((cr, bcy - ch*0.84), (cr + f*0.01*W, bcy - ch*0.66), (cr - f*0.01*W, bcy - ch*0.48), 4.5, 1)   # crease
        out += ink_ring(crown, 8.5*s, 0.45)
        return out
    return draw

# ---------------------------------------------------------------- night cap
def night_cap(color="#4f7fd0", cuff="#f1ede4", pom="#f1ede4"):
    """a pajama night cap: a soft cloth cone over the skull above a rolled cuff, its long tail flopping over the
    crown and hanging down the back of the head, ending in one round pompom"""
    dark = mix(color, INK, 0.30); light = mix(color, "#ffffff", 0.18)
    def draw(cx, hcy, W, H, s, f, hp):
        hcy -= LIFT*H                                              # sits a tenth of a head above the brows, like their cop's cap
        P = lambda u, v: (cx + f*u*W, hcy + v*H)                  # u > 0 = toward the face
        y0 = hcy - 0.435*H                                        # top of the cuff
        body = [P(0.47, -0.41), P(0.45, -0.53), P(0.30, -0.64), P(0.06, -0.78), P(-0.24, -0.86), P(-0.52, -0.78),
                P(-0.72, -0.56), P(-0.82, -0.26), P(-0.82, 0.02), P(-0.73, 0.0), P(-0.70, -0.22), P(-0.62, -0.42),
                P(-0.50, -0.45), P(-0.46, -0.41)]
        body = catmull(body if f > 0 else body[::-1], 8)
        inner = f'<ellipse cx="{P(-0.55, -0.35)[0]:.1f}" cy="{P(-0.55, -0.35)[1]:.1f}" rx="{0.30*W:.1f}" ry="{0.32*H:.1f}" fill="{dark}" opacity="0.5"/>'
        inner += f'<ellipse cx="{P(0.10, -0.55)[0]:.1f}" cy="{P(0.10, -0.55)[1]:.1f}" rx="{0.26*W:.1f}" ry="{0.07*H:.1f}" fill="{light}" opacity="0.6"/>'
        for q in range(2):                                         # soft folds where the tail bends
            a_, c_, b_ = P(-0.06 - 0.18*q, -0.74), P(-0.46 - 0.08*q, -0.66), P(-0.60 - 0.06*q, -0.36 + 0.04*q)
            inner += stroke(f"M {a_[0]:.1f} {a_[1]:.1f} Q {c_[0]:.1f} {c_[1]:.1f} {b_[0]:.1f} {b_[1]:.1f}", s, 2.8, dark)
        out = f'<path d="{poly(body)}" fill="{color}"/>' + _clip(body, inner, "nc") + ink_ring(body, 8*s, 0.45)
        # rolled cuff: a rounded band across the head
        y1 = hcy - 0.335*H; hw = 0.47*W; bxc = cx + f*0.02*W; r = (y1 - y0)/2
        top = [(bxc - hw + 2*hw*i/16, y0 + 0.03*H*(1 - (2*i/16 - 1)**2)) for i in range(17)]
        bot = [(bxc + hw - 2*hw*i/16, y1 + 0.035*H*(1 - (2*i/16 - 1)**2)) for i in range(17)]
        rend = [(bxc + hw + r*0.6*math.sin(math.pi*i/8), (y0 + y1)/2 - r*math.cos(math.pi*i/8)) for i in range(1, 8)]
        lend = [(bxc - hw - r*0.6*math.sin(math.pi*i/8), (y0 + y1)/2 + r*math.cos(math.pi*i/8)) for i in range(1, 8)]
        cu = top + rend + bot + lend
        cin = stroke("M " + " L ".join(f"{x:.1f} {y + r*0.9:.1f}" for x, y in top[2:-2]), s, 2.4, mix(cuff, INK, 0.22))
        out += f'<path d="{poly(cu)}" fill="{cuff}"/>' + _clip(cu, cin, "cu") + ink_ring(cu, 7*s, 0.4)
        # one pompom, shaded so it reads as a ball
        px, py = P(-0.78, 0.07); rr = 0.09*W
        ball = [(px + math.cos(t)*rr, py + math.sin(t)*rr*0.96) for t in [i*math.pi/24 for i in range(48)]]
        sh = f'<ellipse cx="{px + f*0.30*rr:.1f}" cy="{py + 0.35*rr:.1f}" rx="{rr*0.85:.1f}" ry="{rr*0.72:.1f}" fill="{mix(pom, INK, 0.22)}" opacity="0.8"/>'
        out += f'<path d="{poly(ball)}" fill="{pom}"/>' + _clip(ball, sh, "pp") + ink_ring(ball, 6.5*s, 0.35)
        return out
    return draw

# ---------------------------------------------------------------- beanie
def beanie(color="#43a86b"):
    """the burglar's beanie from their furniture short: a smooth soft dome, wider than tall, over a THICK rolled
    cuff that runs straight across the forehead just above the brows, a shade lighter than the dome, with a few
    faint knit ribs (lines, never dots) and no pompom"""
    dark, light, cuff_c = mix(color, INK, 0.30), mix(color, "#ffffff", 0.16), mix(color, "#ffffff", 0.10)
    rib = mix(color, INK, 0.22)
    def draw(cx, hcy, W, H, s, f, hp):
        hcy -= LIFT*H
        bxc = cx + f*0.02*W
        y1 = hcy - 0.335*H; y0 = hcy - 0.465*H; r = (y1 - y0)/2; hw = 0.47*W
        crown = bowl(bxc - f*0.01*W, hcy - 0.83*H, y0 + 0.03*H, hw + 0.6*r, f, 0.02*H)
        inner = (f'<ellipse cx="{bxc - f*0.36*W:.1f}" cy="{y0 - 0.08*H:.1f}" rx="{0.26*W:.1f}" ry="{0.30*H:.1f}" fill="{dark}" opacity="0.55"/>'
                 f'<ellipse cx="{bxc + f*0.10*W:.1f}" cy="{hcy - 0.72*H:.1f}" rx="{0.24*W:.1f}" ry="{0.07*H:.1f}" fill="{light}" opacity="0.6"/>')
        inner += stroke(f"M {bxc - f*0.02*W:.1f} {hcy - 0.80*H:.1f} Q {bxc + f*0.16*W:.1f} {hcy - 0.66*H:.1f} {bxc + f*0.22*W:.1f} {y0 + 0.01*H:.1f}", s, 2.4, dark)
        out = f'<path d="{poly(crown)}" fill="{color}"/>' + _clip(crown, inner, "bn") + ink_ring(crown, 8*s, 0.45)
        top = [(bxc - hw + 2*hw*i/16, y0 + 0.025*H*(1 - (2*i/16 - 1)**2)) for i in range(17)]
        bot = [(bxc + hw - 2*hw*i/16, y1 + 0.03*H*(1 - (2*i/16 - 1)**2)) for i in range(17)]
        rend = [(bxc + hw + r*0.6*math.sin(math.pi*i/8), (y0 + y1)/2 - r*math.cos(math.pi*i/8)) for i in range(1, 8)]
        lend = [(bxc - hw - r*0.6*math.sin(math.pi*i/8), (y0 + y1)/2 + r*math.cos(math.pi*i/8)) for i in range(1, 8)]
        cu = top + rend + bot + lend
        cin = f'<rect x="{bxc - hw - r:.1f}" y="{(y0 + y1)/2 + 0.2*r:.1f}" width="{2*hw + 2*r:.1f}" height="{r*1.2:.1f}" fill="{dark}" opacity="0.22"/>'
        for k in range(-6, 7):                                    # knit ribs
            x = bxc + k*0.07*W
            cin += stroke(f"M {x:.1f} {y0 + 0.02*H:.1f} L {x:.1f} {y1 + 0.03*H:.1f}", s, 2.0, rib)
        out += f'<path d="{poly(cu)}" fill="{cuff_c}"/>' + _clip(cu, cin, "bc") + ink_ring(cu, 7.5*s, 0.4)
        return out
    return draw

def short_hair(color, fringe=0.05):
    """the dad's hair from their furniture short: a short soft cap over the top of the skull, the hairline well
    above the brows with a few shallow points of fringe, a darker band just inside the hairline, and a few thin
    curved tufts standing up at the crown, leaning back"""
    dark, hi = mix(color, INK, 0.28), mix(color, "#ffffff", 0.25)
    def draw(cx, hcy, W, H, s, f, hp):
        top = min(y for x, y in hp)
        R = hcy - top
        def hl(x):
            u = f*(x - cx)/W                                          # head widths, > 0 toward the face
            zig = 0.016*max(0.0, math.cos(u*math.pi*4.4 + 0.6))**3    # shallow points of fringe
            v = 0.418 - zig                     # high over the brows (theirs sit higher than the dad's): a bare forehead
            if u < -0.22: v -= 0.30*min(1.0, (-0.22 - u)/0.25)**1.2   # down the back of the head toward the ear
            if u > 0.26: v -= 0.22*min(1.0, (u - 0.26)/0.18)**1.3     # a short lock at the temple
            return hcy - v*W
        # the cap a little fuller than the dad's (0.05 W proud on top): with the hairline cut high it needs the body
        G = [(cx + (x - cx)*1.05, top - 0.11*R + (y - top)*1.05) for x, y in hp]
        arc = [p for p in G if p[1] < hl(p[0])]
        arc.sort(key=lambda q: math.atan2(q[1] - (hcy + 0.3*H), q[0] - cx))
        xl, xr = arc[0][0], arc[-1][0]
        edge = [(xr + (xl - xr)*t/60, hl(xr + (xl - xr)*t/60)) for t in range(61)]
        edge = _tuck(edge, cx, hcy, W, f, _hair_frame(cx, hcy, W, f, hp)[0])     # on the skin at the temples too
        out = ""
        for bx, h, lean in ((-0.02, 0.32, 0.11), (0.09, 0.25, 0.08)):   # two tufts, drawn first
            x0 = cx + f*bx*W; y0 = top + 0.12*R
            tx, ty = x0 - f*lean*W, top - h*R
            bw = 0.065*W
            d = (f"M {x0 - bw:.1f} {y0:.1f} Q {x0 - f*0.02*W:.1f} {top - 0.10*R:.1f} {tx:.1f} {ty:.1f} "
                 f"Q {x0 + f*0.03*W:.1f} {top - 0.02*R:.1f} {x0 + bw:.1f} {y0:.1f} Z")
            out += f'<path d="{d}" fill="{color}" stroke="{INK}" stroke-width="{4.5*s:.1f}" stroke-linejoin="round"/>'
        line = "M " + " L ".join(f"{x:.1f} {y - 0.05*R:.1f}" for x, y in edge[3:-3])
        inner = f'<path d="{line}" stroke="{dark}" stroke-width="{0.035*W:.1f}" fill="none" opacity="0.55"/>'
        inner += f'<ellipse cx="{cx + f*0.06*W:.1f}" cy="{top + 0.10*R:.1f}" rx="{0.26*W:.1f}" ry="{0.06*H:.1f}" fill="{hi}" opacity="0.45"/>'
        for q in range(2):                                            # two strand bands following the skull
            pts = [(cx + (x - cx)*(0.78 - 0.18*q), top + (y - top)*(0.78 - 0.18*q) + R*(0.12 + 0.07*q)) for x, y in arc[5:-5:3]]
            inner += stroke("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts), s, 2.6, hi)
        # the head's ink round the cap, a thin even line along the hairline (_hair_body), in the facing frame:
        # the cap from the back end over the crown to the front end, the hairline back again
        outer, hline = (arc, edge) if f > 0 else (arc[::-1], edge[::-1])
        out += _hair_body(color, s, f, outer, hline, inner)
        return out
    return draw

# ---------------------------------------------------------------- hair (the user: "no hat please, hair please")
# Measured on their haired men (scratchpad or/wf2: the dad in oar.jpg, head 153 px; face crops 04, 05, 08, 12, 14, the
# realtor t49), in head widths W from the eye line, which is our head centre; u toward the facing side, v up:
# - the hair is a cap over the top of the skull whose outer edge FOLLOWS the head outline (the dad's hair top is the
#   head's top: it stands at most ~0.03 W proud of the skull), outlined in the head's own ink, hairline inked too
# - over the brows the hairline sits HIGH: 0.265 W (the dad, his brows lower than ours at 0.19), 0.30 (05), 0.31-0.34
#   (04), 0.40 (08), 0.44 (14, worried brows at 0.36); the gap from the brow tops to the hairline is 0.02-0.08 W.
#   Ours: their brows sit higher than the dad's (scream/stunned tops 0.355 at the centre, 0.31 at |u| 0.20, ending
#   at |u| ~0.25), so every hairline stays >= 0.39 over the centre and >= 0.35 at |u| 0.22, and _tuck keeps it 0.035 W
#   inside the skull's outline. make_oranges.fit_face keeps every face as drawn when its ink stays HAIR_GAP (0.02 W)
#   under the hair: measured gap 0.033-0.046 W on every built face; only the worried brows (top 0.42) are fitted lower
# - outside the brows (|u| > 0.30) it comes further down: the back side to ~0.15 W above the eye line (the dad, crop 12,
#   ending in a point), a short pointed lock or sideburn on the facing side (the dad's flap, crop 12's corner)
# - colours: near-black plum #3c313a / #341e32 (04, 05, 12, 14: the commonest), dark brown #53302a (08), the dad's
#   brown #74492f with a lighter tan streak; flat fills, one darker band along the hairline or a few strand lines,
#   never dots (trypophobia rule)
# - shapes seen: the dad's short cap with two thin tufts, the realtor's short crop of spikes all over (t49), blocky
#   notched fringes (04), a pointed temple corner (12)
# Each style below is ONE closed shape: the head outline pushed out by a "proud" profile (the silhouette) from the
# back end over the crown to the front end, then the hairline back again (the style's fringe), filled flat, a darker
# band inside the hairline, a few strand lines, the head's ink around it all.

def _hair_frame(cx, hcy, W, f, hp):
    """helpers in the facing frame: r(a) = the head ring's radius (px) at angle a (radians from straight up, + toward
    the face); O(deg, d) = the outline at that angle pushed d head widths out (d < 0: inside); U(u, v) = screen point"""
    import numpy as np
    ph = np.array([math.atan2(f*(x - cx), hcy - y) for x, y in hp])
    rr = np.array([math.hypot(x - cx, y - hcy) for x, y in hp])
    o = np.argsort(ph); ph, rr = ph[o], rr[o]
    r = lambda a: float(np.interp(a, ph, rr, period=2*math.pi))
    def O(deg, d=0.0):
        a = math.radians(deg); R = r(a) + d*W
        return (cx + f*R*math.sin(a), hcy - R*math.cos(a))
    U = lambda u, v: (cx + f*u*W, hcy - v*W)
    return r, O, U

def _lin(x, a, b):
    """0 at a, 1 at b, straight (the pointed ends of a hair shape keep a clear angle)"""
    return min(1.0, max(0.0, (x - a)/(b - a))) if b != a else 1.0

def _ramp(x, a, b):
    """0 at a, 1 at b, smooth"""
    t = min(1.0, max(0.0, (x - a)/(b - a))) if b != a else 1.0
    return t*t*(3 - 2*t)

def _tuck(pts, cx, hcy, W, f, r, d=0.035, vmin=0.25):
    """keep a hairline ON the skin: any point over v = vmin that comes within d head widths of the head's outline (or
    past it) is pulled in along its radius to d inside it, so the hair always covers the head's own ink ring and never
    shows it, or the background, under the hairline"""
    out = []
    for x, y in pts:
        a = math.atan2(f*(x - cx), hcy - y); R = math.hypot(x - cx, y - hcy); lim = r(a) - d*W   # r: _hair_frame's
        if (hcy - y)/W > vmin and R > lim: x, y = cx + (x - cx)*lim/R, hcy + (y - hcy)*lim/R
        out.append((x, y))
    return out

def _hair_ink(shape, n_outer, s, line=4.2):
    """the hair's ink as a filled ring (make_characters.ink_ring's construction): along the outer edge (the first
    n_outer points) the head's own ink, 8.16 s x (1 + 0.59 cos), thick at the lower back like the head ring it covers;
    along the hairline a thin even line (`line` x s, ~0.021 W: the dad's hairline ink is 0.02 W)"""
    import make_characters as _M
    th = _M.INK_DIR if _M.INK_DIR is not None else _M.LIGHT + math.pi
    n = len(shape); outer, inner = [], []
    for i in range(n):
        x0, y0 = shape[i-1]; x1, y1 = shape[i]; x2, y2 = shape[(i+1) % n]
        tx, ty = x2 - x0, y2 - y0; L = math.hypot(tx, ty) or 1
        nx, ny = ty/L, -tx/L
        w = line*s
        if i < n_outer:                                             # the outer edge, easing into the line at both ends
            e = min(i, n_outer - 1 - i)
            w = line*s + (8.16*s*(1 + 0.59*math.cos(math.atan2(ny, nx) - th)) - line*s)*min(1.0, e/4)
        outer.append((x1 + nx*w*0.55, y1 + ny*w*0.55)); inner.append((x1 - nx*w*0.45, y1 - ny*w*0.45))
    return outer, inner

def _hair_body(color, s, f, outer, inner, details):
    """fill, the inside details clipped to the shape, and the ink: outer runs from the back end over the crown to the
    front end, inner back along the hairline from the front end to the back end (facing frame)"""
    shape = outer + inner
    k = len(outer)
    if f < 0:                                                       # clockwise on screen for the ink's normals
        shape = shape[::-1]
        shape = shape[len(inner):] + shape[:len(inner)]             # the outer edge first again
    # the ink is the shape grown by the outer half of the line, the hair the shape shrunk by the inner half laid
    # over it (no even-odd ring: where the line's inner edge folds over itself at a pointed end it stays ink-free
    # hair, never a hole)
    ink_out, ink_in = _hair_ink(shape, k, s)
    hair = f'<path d="{poly(ink_in)}" fill="{color}"/>' + _clip(ink_in, details, "hr")
    return f'<path d="{poly(ink_out)}" fill="{INK}"/>' + _clip(shape, hair, "hk")   # never past the shape's own edge

def _band(pts, W, s, col, up=0.030, w=0.040, op=0.55):
    """a darker band just inside the hairline: the hairline points moved up by `up` W, stroked `w` W wide"""
    return (f'<path d="M ' + " L ".join(f"{x:.1f} {y - up*W:.1f}" for x, y in pts) +
            f'" stroke="{col}" stroke-width="{w*W:.1f}" stroke-linejoin="round" stroke-linecap="round" fill="none" opacity="{op}"/>')

def _lines(curves, s, w, col, op=1.0):
    out = ""
    for c in curves:
        out += (f'<path d="M ' + " L ".join(f"{x:.1f} {y:.1f}" for x, y in c) + f'" stroke="{col}" stroke-width="{w*s:.1f}" '
                f'stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="{op}"/>')
    return out

def _q(p0, p1, p2, n=14):
    return [((1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0], (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1])
            for t in [k/n for k in range(n + 1)]]

def _arc(O, a0, a1, prof, n=120):
    return [O(a0 + (a1 - a0)*i/n, prof(a0 + (a1 - a0)*i/n)) for i in range(n + 1)]

def _strip(O, a0, a1, depth, n=24):
    """the hairline running parallel to the outline `depth(a)` head widths inside it, from angle a0 to a1"""
    return [O(a0 + (a1 - a0)*i/n, -depth(a0 + (a1 - a0)*i/n)) for i in range(n + 1)]

def _cr(pts, per=8):
    """an OPEN Catmull-Rom curve through pts (end points kept)"""
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i-1], P[i], P[i+1], P[i+2]
        for k in range(per):
            t = k/per; t2, t3 = t*t, t*t*t
            out.append(tuple(0.5*((2*p1[j]) + (-p0[j] + p2[j])*t + (2*p0[j] - 5*p1[j] + 4*p2[j] - p3[j])*t2
                                  + (-p0[j] + 3*p1[j] - 3*p2[j] + p3[j])*t3) for j in (0, 1)))
    out.append(pts[-1])
    return out

def _needle(base, tip, bend, bw):
    """one thin pointed strand standing out of the cap (the dad's tufts, the realtor's spikes): the path of a curved
    sliver from a base of half-width bw (px) to a sharp tip, bending `bend` px sideways"""
    bx, by = base; tx, ty = tip
    dx, dy = tx - bx, ty - by; L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy/L, dx/L
    mx, my = (bx + tx)/2 + nx*bend, (by + ty)/2 + ny*bend
    a = (bx + nx*bw, by + ny*bw); b = (bx - nx*bw, by - ny*bw)
    d = (f"M {a[0]:.1f} {a[1]:.1f} Q {mx + nx*bw*0.45:.1f} {my + ny*bw*0.45:.1f} {tx:.1f} {ty:.1f} "
         f"Q {mx - nx*bw*0.45:.1f} {my - ny*bw*0.45:.1f} {b[0]:.1f} {b[1]:.1f} Z")
    return d

def _grown(paths, col, s, ink=4.4, keep=None):
    """strands that GROW out of a cap, with no ink across their roots: under the cap each is drawn with a double-width
    ink stroke; over the cap its fill alone is laid again, which hides the cap's outline where it rises and the inner
    half of its own stroke, leaving one even ink line (ink x s) down its sides into the cap's outline"""
    under = "".join(f'<path d="{d}" fill="{col}" stroke="{INK}" stroke-width="{2*ink*s:.1f}" stroke-linejoin="round"/>' for d in paths)
    over = "".join(f'<path d="{d}" fill="{col}"/>' for d in paths)
    if keep:                                                          # (hair shape, head outline): only over the hair or off the head
        shape, hp = keep; c = _cid("gr")
        # cairosvg fills a clipPath's children as ONE nonzero path: the hair shape must wind like the big rectangle
        # (positive area, y down) and the head outline against it, or their windings cancel where they overlap
        area = lambda P: sum(x0*y1 - x1*y0 for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]))
        hole = hp[::-1] if area(hp) > 0 else hp
        shape = shape if area(shape) > 0 else shape[::-1]
        cp = f'<clipPath id="{c}"><path d="{poly(shape)}"/><path d="M -9999 -9999 H 9999 V 9999 H -9999 Z {poly(hole)}"/></clipPath>'
        under = cp + f'<g clip-path="url(#{c})">{under}</g>'
        over = f'<g clip-path="url(#{c})">{over}</g>'
    return under, over

def slick_hair(color="#3a2b3b"):
    """the farmer (day and night: the same man): Rick's commonest hair, a near-black plum cap that hugs the skull
    (0.03-0.045 W proud), parted high on the back side; from the part the fringe sweeps across the forehead and down
    to ONE pointed corner at the facing temple (crop 12), cut in two blocky notches on the way (crop 04); the back
    comes down behind the ear line to a point (the dad). Inside: a lighter plum sheen and strand lines along the sweep."""
    sheen, dark = mix(color, "#ffffff", 0.22), mix(color, INK, 0.45)
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -76.0, 64.0                                       # back end (v 0.12), front end (v 0.21)
        def prof(a):
            k = 0.3 + 0.7*_lin(a, ab, ab + 16)*_lin(-a, -af, -af + 12)
            return 0.004 + (0.036 + 0.018*_ramp(a, -40, 0)*(1 - _ramp(a, 10, 50)))*k   # a little fuller over the sweep
        outer = _arc(O, ab, af, prof, 140)
        # the hairline from the front end: the temple corner, the notched sweep, the part, the back
        corner = [U(0.368, 0.222), U(0.322, 0.318)]
        sweep = [U(0.262, 0.366), U(0.205, 0.382), U(0.192, 0.368), U(0.112, 0.394), U(0.022, 0.410),
                 U(0.008, 0.398), U(-0.080, 0.416), U(-0.150, 0.412)]            # two blocky notches, up to the part
        back = [U(-0.215, 0.392), U(-0.265, 0.366), U(-0.312, 0.332)] + _strip(O, -46, ab, lambda a: 0.036 + 0.042*(1 - _lin(a, -58, ab)))
        inner = _tuck(corner + sweep + back, cx, hcy, W, f, r)
        det = _lines([_cr([U(-0.17, 0.50), U(0.02, 0.505), U(0.22, 0.455), U(0.36, 0.34)]),
                      _cr([U(-0.21, 0.46), U(0.00, 0.465), U(0.20, 0.42), U(0.34, 0.30)]),
                      _cr([U(-0.30, 0.42), U(-0.36, 0.34), U(-0.42, 0.20)])], s, 3.0, sheen, 0.85)
        det += _lines([_cr([U(-0.180, 0.525), U(-0.185, 0.49), U(-0.190, 0.452)])], s, 3.6, dark)   # the part line
        return _hair_body(color, s, f, outer, inner, det)
    return draw

def quiff_hair(color="#a7a3b0"):
    """the neighbour: an older man's grey, combed up and back into a quiff: flush with the skull over the back and the
    crown, then rising in one wave over the forehead to a rounded crest 0.15 W above the skull that leans forward and
    curls down at its front; neat short back and sides, a smooth high hairline; darker comb lines sweep back from the
    crest over the crown"""
    band, comb, hi = mix(color, INK, 0.32), mix(color, INK, 0.42), mix(color, "#ffffff", 0.40)
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -80.0, 66.0
        prof = lambda a: 0.012 + 0.016*_lin(a, ab, ab + 14)
        back = _arc(O, ab, -12, prof, 70)
        crest = _cr([O(-12, 0.026), U(0.02, 0.540), U(0.14, 0.592), U(0.27, 0.622), U(0.36, 0.612), U(0.402, 0.578),
                     U(0.406, 0.528), U(0.392, 0.470), O(50, 0.022)], 10)
        front = _arc(O, 50, af, lambda a: 0.022 - 0.010*_lin(a, 54, af), 16)
        outer = back + crest[1:] + front[1:]
        line = _cr([U(0.335, 0.300), U(0.270, 0.360), U(0.150, 0.396), U(0.030, 0.410), U(-0.090, 0.408),
                    U(-0.200, 0.388), U(-0.290, 0.350)], 6)
        line = _tuck(line, cx, hcy, W, f, r)
        inner = [U(0.392, 0.222)] + line + _strip(O, -40, ab, lambda a: 0.034 + 0.026*(1 - _lin(a, -64, ab)))
        det = _band(line, W, s, band, up=0.030, w=0.036, op=0.50)
        det += _lines([_cr([U(0.30, 0.60), U(0.15, 0.585), U(-0.02, 0.535), U(-0.22, 0.47)]),
                       _cr([U(0.34, 0.55), U(0.18, 0.535), U(0.00, 0.49), U(-0.26, 0.42)]),
                       _cr([U(0.33, 0.47), U(0.17, 0.47), U(-0.02, 0.44), U(-0.30, 0.36)])], s, 3.0, comb, 0.85)
        det += _lines([_cr([U(0.20, 0.625), U(0.30, 0.615), U(0.37, 0.585)])], s, 4.0, hi, 0.9)   # a shine along the crest
        det += _lines([_cr([U(0.392, 0.500), U(0.365, 0.520), U(0.352, 0.552)])], s, 3.0, comb, 0.9)   # the curl
        return _hair_body(color, s, f, outer, inner, det)
    return draw

def bowl_hair(color="#d9aa45"):
    """a friend: a blond mop-top bowl cut: a round full cap 0.045 W proud on top, a straight fringe across the
    forehead whose edge is cut in short choppy points, the sides falling past the temples and tapering to points at
    ear height on both sides; darker comb lines fanning from the crown"""
    band, comb = mix(color, INK, 0.30), mix(color, INK, 0.34)
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -79.0, 79.0
        def prof(a):
            k = 0.35 + 0.65*_lin(abs(a), 79, 64)
            return 0.004 + (0.030 + 0.045*math.cos(math.radians(a))**2)*k
        outer = _arc(O, ab, af, prof, 140)
        teeth = []
        cuts = (0.270, 0.215, 0.160, 0.100, 0.040, -0.020, -0.080, -0.140, -0.195, -0.250)
        arch = lambda u: 0.426 - 0.80*u*u                              # the fringe follows the skull's curve
        for i, u in enumerate(cuts):                                   # cut in short uneven points
            teeth.append(U(u, arch(u) - (0.004 if i % 2 else 0.0)))
            if i < len(cuts) - 1:
                m = (u + cuts[i + 1])/2 + 0.006
                teeth.append(U(m, arch(m) - (0.024, 0.019, 0.026, 0.021)[i % 4]))
        side = lambda k, u0: _cr([U(u0, arch(u0)), U(k*0.300, 0.310), U(k*0.340, 0.230), U(k*0.392, 0.125)], 6)
        teeth = _tuck(teeth, cx, hcy, W, f, r)
        inner = side(1, cuts[0])[::-1][:-1] + teeth + side(-1, cuts[-1])[1:]
        det = _band(teeth[1:-1], W, s, band, up=0.028, w=0.030, op=0.40)
        cr = U(0.0, 0.575)
        fan = [_cr([cr, U(u*0.55, 0.515), U(u, 0.442)]) for u in (-0.20, -0.07, 0.07, 0.20)]
        fan += [_cr([U(k*0.20, 0.550), U(k*0.39, 0.44), U(k*0.44, 0.22)]) for k in (-1, 1)]
        det += _lines(fan, s, 2.6, comb, 0.75)
        return _hair_body(color, s, f, outer, inner, det)
    return draw

def spiky_hair(color="#c4622d"):
    """a friend: the realtor's hair from their furniture short (t49): a short ginger cap with thin pointed strands
    sticking out of it all round the top, each a curved needle like the dad's tufts, leaning every way; the hairline
    cut in a few small points"""
    band = mix(color, INK, 0.35)
    # (angle on the head, length in W, bend in W): the needles fan out all round the crown
    spikes = ((-66, 0.080, -0.012), (-45, 0.115, -0.018), (-23, 0.130, -0.014), (-2, 0.135, 0.004), (19, 0.125, 0.016),
              (38, 0.105, 0.018), (54, 0.075, 0.012))
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -76.0, 66.0
        prof = lambda a: 0.004 + 0.040*(0.3 + 0.7*_lin(a, ab, ab + 12)*_lin(-a, -af, -af + 10))
        outer = _arc(O, ab, af, prof, 140)
        paths = [_needle(O(a, 0.0), O(a - 5.0, prof(a) + L), f*b*W, 0.046*W) for a, L, b in spikes]
        teeth = [U(0.395, 0.215), U(0.340, 0.300), U(0.300, 0.360), U(0.255, 0.384), U(0.222, 0.366), U(0.175, 0.398),
                 U(0.110, 0.410), U(0.072, 0.386), U(0.022, 0.418), U(-0.060, 0.422), U(-0.100, 0.396),
                 U(-0.150, 0.418), U(-0.215, 0.400), U(-0.262, 0.372), U(-0.305, 0.345)]
        inner = _tuck(teeth, cx, hcy, W, f, r) + _strip(O, -44, ab, lambda a: 0.034 + 0.032*(1 - _lin(a, -62, ab)))
        under, over = _grown(paths, color, s, keep=(outer + inner, hp))
        det = ""
        cut = _lines([_cr([O(a - 0.5, 0.0), O(a - 2.5, prof(a) + 0.45*L*0.6), O(a - 4.0, prof(a) + 0.6*L*0.6)]) for a, L, _ in spikes[1:-1]],
                     s, 2.4, band, 0.7)                               # a strand line up each spike
        return under + _hair_body(color, s, f, outer, inner, det) + over + cut
    return draw

def _star(x, y, r, col, s, rot=0.0):
    pts = []
    for i in range(10):
        a = -math.pi/2 + rot + i*math.pi/5
        rr = r if i % 2 == 0 else r*0.45
        pts.append((x + rr*math.cos(a), y + rr*math.sin(a)))
    return (f'<path d="{poly(pts)}" fill="{col}" stroke="{INK}" stroke-width="{3.6*s:.1f}" stroke-linejoin="round"/>')

def _rounded(pts, r, n=5):
    """a closed polygon with its corners rounded (quadratic, radius r px), densely sampled"""
    out = []; m = len(pts)
    for i in range(m):
        p0, p1, p2 = pts[i-1], pts[i], pts[(i+1) % m]
        d0 = math.hypot(p1[0]-p0[0], p1[1]-p0[1]) or 1; d2 = math.hypot(p2[0]-p1[0], p2[1]-p1[1]) or 1
        r0, r2 = min(r, d0*0.45), min(r, d2*0.45)
        a = (p1[0] + (p0[0]-p1[0])*r0/d0, p1[1] + (p0[1]-p1[1])*r0/d0)
        b = (p1[0] + (p2[0]-p1[0])*r2/d2, p1[1] + (p2[1]-p1[1])*r2/d2)
        for k in range(n + 1):
            t = k/n
            out.append(((1-t)**2*a[0] + 2*(1-t)*t*p1[0] + t*t*b[0], (1-t)**2*a[1] + 2*(1-t)*t*p1[1] + t*t*b[1]))
    return out

# his cap front (oar.jpg, x fraction across the crown, light on the BACK side): a flat horizontal gradient
CAP_GRAD = ((0, "#2f5ac1"), (0.10, "#2651bc"), (0.25, "#1f46a6"), (0.50, "#143086"), (0.75, "#12266a"),
            (0.90, "#0e205c"), (1, "#0d1c53"))

def police_cap(color="#2f5bd0", band="#10162c", peak="#0e1525", star="#f4c430"):
    """the cop's peaked cap, measured on their furniture short (oar.jpg, head W = 627 px, y from the head centre):
    a crown front about one head wide (fill -0.51..+0.46 W at the top, -0.48..+0.44 lower, centred 0.02 W to the
    back) and 0.23 W tall, its top edge ARCHED (-0.71 W in the middle, -0.63/-0.64 at the corners), the bottom at
    -0.48 W; a flat horizontal gradient light on the back side (CAP_GRAD), no highlight ellipse, one thin glint line
    under the top edge near the facing corner; a near-black navy band (-0.48..-0.42 W); a dark peak like a flat
    lens under the band from -0.22 W out past the crown on the facing side, its lower edge -0.33 W in the middle, with
    a small glint at its tip; an even ink line about 0.03 W. It sits at a fixed height on the head (cap top -0.74 W,
    head visible from -0.33 W): it does not follow the head's top point."""
    if color.lower() == "#2f5bd0":
        stops = CAP_GRAD
    else:
        from make_characters import cloth_tones
        lt, md, dk = cloth_tones(color)
        stops = ((0, lt), (0.25, md), (1, dk))
    def draw(cx, hcy, W, H, s, f, hp):
        P = lambda u, v: (cx + f*u*W, hcy + v*W)                 # u > 0 toward the facing side, v down (head widths)
        ring = 0.030*W/s                                          # ink width, in kit units (x s)
        def shape(pts, r=0.0, smooth=False):
            """points in (u, v) along the ink's centre line, clockwise for f = +1; corners rounded by r (W)"""
            pts = [P(u, v) for u, v in pts]
            if f < 0: pts = pts[::-1]
            return catmull(pts, 8) if smooth else (_rounded(pts, r*W) if r > 0 else pts)
        arch = lambda u, k: -0.720 + k*(u + 0.02)**2              # the crown's arched top (his: -0.72 / -0.664 / -0.69)
        # the peak: a flat dark lens under the band, from -0.22 W out past the crown on the facing side
        def bez(p0, p1, p2, p3, n=16):
            return [tuple((1-t)**3*p0[i] + 3*(1-t)**2*t*p1[i] + 3*(1-t)*t*t*p2[i] + t**3*p3[i] for i in (0, 1))
                    for t in [k/n for k in range(n)]]
        lt, rt = (-0.222, -0.362), (0.565, -0.362)                # a sharp back tip, a round facing tip
        lens = (bez(lt, (-0.05, -0.402), (0.40, -0.406), (0.545, -0.384)) + bez((0.545, -0.384), (0.585, -0.374), (0.585, -0.348), (0.54, -0.340), 5)
                + bez((0.54, -0.340), (0.45, -0.320), (0.0, -0.324), lt))
        pk = shape(lens, 0.0)
        out = f'<path d="{poly(pk)}" fill="{peak}"/>' + ink_ring(pk, ring*s, 0.1)
        gx, gy = P(0.41, -0.372)
        out += (f'<rect x="{gx - 0.0065*W:.1f}" y="{gy - 0.0095*W:.1f}" width="{0.013*W:.1f}" height="{0.019*W:.1f}" '
                f'rx="{0.005*W:.1f}" fill="#cbc5ca"/>')
        # the band: near-black navy between two ink lines, its ends rounded
        top = [(-0.476, -0.446), (-0.25, -0.458), (-0.02, -0.468), (0.20, -0.462), (0.444, -0.458)]
        bot = [(0.440, -0.402), (0.20, -0.403), (-0.02, -0.407), (-0.25, -0.399), (-0.472, -0.392)]
        bp = shape(top + bot, 0.022)
        out += f'<path d="{poly(bp)}" fill="{band}"/>' + ink_ring(bp, ring*s, 0.1)
        # the crown front: an arched top, sides leaning OUT toward the top (a trapezoid), a slightly curved bottom
        tl = [(u, arch(u, 0.388)) for u in (-0.47, -0.40, -0.30, -0.20, -0.10)]
        tr = [(u, arch(u, 0.293)) for u in (-0.02, 0.08, 0.18, 0.28, 0.37, 0.44)]
        cr = shape([(-0.523, -0.628)] + tl + tr + [(0.482, -0.646), (0.470, -0.58), (0.452, -0.46), (0.20, -0.462),
                   (-0.02, -0.469), (-0.25, -0.457), (-0.484, -0.444), (-0.503, -0.54)], 0.02)
        gid = _cid("pg")
        xa, xb = ("0", "1") if f > 0 else ("1", "0")               # light on the back side
        grad = (f'<linearGradient id="{gid}" x1="{xa}" x2="{xb}" y1="0" y2="0">'
                + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient>')
        out += f'<defs>{grad}</defs><path d="{poly(cr)}" fill="url(#{gid})"/>'
        # one thin glint line under the top edge near the facing corner (his: 0.08 W long, about 2 px)
        a, b, c = P(0.365, -0.648), P(0.41, -0.641), P(0.452, -0.627)
        out += (f'<path d="M {a[0]:.1f} {a[1]:.1f} Q {b[0]:.1f} {b[1]:.1f} {c[0]:.1f} {c[1]:.1f}" stroke="#a9c2f2" '
                f'stroke-width="{0.0055*W:.1f}" stroke-linecap="round" fill="none" opacity="0.85"/>')
        out += ink_ring(cr, ring*s, 0.1)
        st = P(-0.019, -0.587)
        out += _star(st[0], st[1], 0.078*W, star, s)                  # his: 0.10 W of yellow tip to tip
        return out
    return draw


# ---------------------------------------------------------------- hair, round 2 (the user: "hairs better")
# His haired men at the same head width W (study3 bodies: the dad in oar.jpg, the bowl-cut and black-bob men, the
# realtor): the hair is a solid shape in the head's own ink that HUGS the skull (0.04-0.06 W proud, a bob or a full
# cut up to 0.12); lighter at the crown, darker toward the hairline with a dark band (0.03-0.05 W) along it; 2-3 thin
# darker strand lines from the crown or the parting; the fringe edge uneven and SWEPT to one side, its locks ending in
# points; the sides drop to ear or jaw level. What read as hats in round 1: a smooth dome with a straight lower edge
# parallel to the brows (neigh: a beanie), a straight notched fringe over boxy side panels (fr1: a helmet), an even
# zigzag (fr2: a crown), hair as dark as the outline (the farmer: a thicker outline).
# Our brows sit high (tops at v 0.30-0.34 W over the head centre for |u| < 0.25; the scream 0.36, the worried 0.42)
# and the skull's outline is only 0.41-0.48 W up there, so over the brows every hairline keeps 0.03-0.05 W clear of
# the brow tops (make_oranges.fit_face lowers the brows of a face that would come within 0.02 W: only the worried);
# outside them (|u| > 0.27) the hair comes down the temples to the ears. The hair's body therefore stands proud of
# the skull (0.06-0.11 W) rather than coming low over the forehead.

def _grad(cx, hcy, W, f, stops, v0=0.56, v1=0.20, u0=0.0, u1=0.0):
    """a linear gradient in user space from (u0, v0) to (u1, v1) in the facing frame: stops [(offset, colour)]"""
    gid = _cid("hg")
    x0, y0 = cx + f*u0*W, hcy - v0*W
    x1, y1 = cx + f*u1*W, hcy - v1*W
    st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return gid, (f'<defs><linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{x0:.1f}" y1="{y0:.1f}" '
                 f'x2="{x1:.1f}" y2="{y1:.1f}">{st}</linearGradient></defs>')

def _hair2(s, f, outer, inner, fill_defs, fill_ref, details):
    """_hair_body with a gradient fill: the ink as in round 1, the hair filled with url(#fill_ref)"""
    shape = outer + inner
    k = len(outer)
    if f < 0:
        shape = shape[::-1]
        shape = shape[len(inner):] + shape[:len(inner)]
    ink_out, ink_in = _hair_ink(shape, k, s)
    hair = f'<path d="{poly(ink_in)}" fill="url(#{fill_ref})"/>' + _clip(ink_in, details, "hr")
    return fill_defs + f'<path d="{poly(ink_out)}" fill="{INK}"/>' + _clip(shape, hair, "hk")

def _locks(U, pts):
    """a hairline through (u, v, tip) points: tip > 0 makes that point a pointed lock hanging tip W lower, with sharp
    corners (no smoothing across it); the stretches between are smooth"""
    out = []
    for u, v, tip in pts:
        out.append(U(u, v - tip))
    return out

def farmer_hair(base="#4a3226", crown="#634634", band="#32221a", strand="#2e1e16", hi="#7f5e4a"):
    """the farmer (the same man in his pyjamas): dark brown, NOT ink-black, parted high on the back side. A full mass
    0.08-0.11 W over the crown sweeps from the part across the forehead toward the facing side; its fringe edge falls
    in a long diagonal from the part to the facing temple in three pointed locks, the last one hanging down at the
    temple beside the brow end; squared sideburns down to 0.45 of the head's height; the back covers the head down to
    the ear line. A dark band along the fringe, two strand lines following the sweep, a dark part line, one broad
    lighter arc along the lit top."""
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -94.0, 82.0
        def prof(a):
            end = _ramp(a, ab, ab + 34)*_ramp(-a, -af, -af + 30)
            swell = 0.080*math.exp(-((a - 2)/48.0)**2)
            return 0.010 + (0.016 + swell)*end
        outer = _arc(O, ab, af, prof, 170)
        side = [O(af, -0.004), U(0.408, 0.050), U(0.372, 0.062), U(0.360, 0.140), U(0.352, 0.210)]   # squared sideburn
        fringe = [U(0.345, 0.232), U(0.322, 0.200),                                    # the temple lock's tip
                  U(0.296, 0.268), U(0.272, 0.322), U(0.240, 0.348), U(0.206, 0.340),   # a second, shorter lock
                  U(0.180, 0.366), U(0.120, 0.380), U(0.060, 0.388), U(0.030, 0.378),   # a third
                  U(0.000, 0.398), U(-0.080, 0.410), U(-0.150, 0.420), U(-0.200, 0.428)]
        back = [U(-0.250, 0.405), U(-0.300, 0.350), U(-0.330, 0.285), U(-0.352, 0.215)] + \
            _strip(O, -47, ab, lambda a: 0.090 - 0.040*_lin(a, -62, ab))
        inner = _tuck(side + fringe + back, cx, hcy, W, f, r, d=0.03, vmin=0.22)
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.40, base), (1, mix(base, band, 0.4))), 0.60, 0.30, -0.05, 0.10)
        det = _band(fringe[2:], W, s, band, up=0.020, w=0.034, op=0.85)
        det += _band(side[1:] + fringe[:2], W, s, band, up=0.0, w=0.034, op=0.6)
        det += _lines([_cr([U(-0.06, 0.545), U(0.12, 0.54), U(0.28, 0.48), U(0.38, 0.38)])], s, 9.0, hi, 0.9)   # the light arc
        det += _lines([_cr([U(-0.17, 0.50), U(0.00, 0.485), U(0.16, 0.445), U(0.27, 0.38)]),
                       _cr([U(-0.12, 0.455), U(0.04, 0.445), U(0.17, 0.410), U(0.30, 0.30)])], s, 3.2, strand, 0.75)
        det += _lines([_cr([U(-0.215, 0.575), U(-0.208, 0.52), U(-0.20, 0.46)])], s, 3.6, strand, 0.9)          # the part
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

def grey_hair(base="#b9b6bf", crown="#d6d3da", band="#8d8996", strand="#7a7684"):
    """the neighbour: an older man's grey side-parted cut, close to the skull (0.02-0.05 W proud), combed back: a
    slightly receding hairline with a small widow's peak (NOT a straight edge parallel to the brows), one swept quiff
    lock lifting at the front over the parting, neat grey sides tight to the head down past the ears, ending in soft
    points; lighter on the crown, a darker underside band along the hairline, three strands combed from the front
    back over the crown, short comb lines on the sides"""
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -98.0, 90.0
        def prof(a):
            end = _ramp(a, ab, ab + 24)*_ramp(-a, -af, -af + 24)
            quiff = 0.032*math.exp(-((a - 18)/22.0)**2)                       # the quiff's lift at the front-top
            return 0.008 + (0.018 + quiff)*end
        outer = _arc(O, ab, af, prof, 170)
        side_f = [O(af, -0.004), U(0.440, -0.040), U(0.410, 0.030), U(0.398, 0.000), U(0.372, 0.080), U(0.356, 0.170),
                  U(0.340, 0.240)]
        line = [U(0.312, 0.300), U(0.270, 0.360), U(0.215, 0.388),                     # the temple, receding a little
                U(0.130, 0.384), U(0.060, 0.392), U(0.010, 0.376),                     # the widow's peak
                U(-0.050, 0.398), U(-0.120, 0.418), U(-0.200, 0.414), U(-0.260, 0.378), U(-0.305, 0.320)]
        side_b = [U(-0.338, 0.240), U(-0.362, 0.160), U(-0.385, 0.070), U(-0.402, 0.010), U(-0.418, 0.040),
                  U(-0.446, -0.040)]
        inner = _tuck(side_f + line + side_b, cx, hcy, W, f, r, d=0.03, vmin=0.22)
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.55, base), (1, base)), 0.55, 0.30)
        det = _band(line, W, s, band, up=0.016, w=0.028, op=0.85)
        det += _band(side_f[2:], W, s, band, up=0.0, w=0.028, op=0.55) + _band(side_b[:-1], W, s, band, up=0.0, w=0.028, op=0.55)
        det += _lines([_cr([U(0.26, 0.46), U(0.10, 0.50), U(-0.10, 0.505), U(-0.30, 0.44)]),
                       _cr([U(0.30, 0.40), U(0.16, 0.445), U(-0.02, 0.455), U(-0.24, 0.425), U(-0.38, 0.33)]),
                       _cr([U(0.05, 0.53), U(-0.12, 0.535), U(-0.30, 0.47)])], s, 3.0, strand, 0.85)
        det += _lines([_cr([U(0.38, 0.22), U(0.41, 0.13), U(0.43, 0.05)]),
                       _cr([U(-0.38, 0.22), U(-0.41, 0.13), U(-0.43, 0.05)])], s, 3.0, strand, 0.7)
        det += _lines([_cr([U(0.24, 0.53), U(0.34, 0.50), U(0.40, 0.44)])], s, 5.0, "#ecebef", 0.8)   # sheen on the quiff
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

def honey_bowl(base="#d39a3c", crown="#e4b257", streak="#f0cd72", band="#9c6e22", strand="#a87424"):
    """a friend: his bowl cut, honey blond: a round full dome 0.07 W over the skull parted at the crown; the fringe
    a soft asymmetric curve following the brows, lower on the facing side, cut in four shallow points (0.03-0.045 W);
    the sides fall past the temples and TAPER to points at ear level (no boxy panels, no flat cut); lighter streaks at
    the crown, a darker underside band (0.04 W) along the fringe, three strands fanning from the parting"""
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -100.0, 98.0
        def prof(a):
            end = _ramp(a, ab, ab + 40)*_ramp(-a, -af, -af + 40)
            return 0.006 + (0.024 + 0.050*math.cos(math.radians(min(abs(a), 90)))**1.2)*end
        outer = _arc(O, ab, af, prof, 170)
        # the facing side tapers from the outline to a point at ear level
        side_f = [O(af, -0.006), U(0.418, 0.030), U(0.385, 0.120), U(0.352, 0.210)]
        fringe = [U(0.318, 0.282), U(0.300, 0.252), U(0.282, 0.318),                  # point 1 (at the temple)
                  U(0.240, 0.350), U(0.205, 0.336), U(0.180, 0.366),                  # point 2
                  U(0.110, 0.384), U(0.070, 0.370), U(0.040, 0.392),                  # point 3
                  U(-0.060, 0.408), U(-0.100, 0.394), U(-0.130, 0.418),               # point 4
                  U(-0.210, 0.420), U(-0.262, 0.390)]
        side_b = [U(-0.300, 0.330), U(-0.338, 0.240), U(-0.372, 0.140), U(-0.404, 0.040)]
        inner = _tuck(side_f + fringe + side_b, cx, hcy, W, f, r, d=0.03, vmin=0.22)
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.5, base), (1, base)), 0.58, 0.32, -0.05, 0.05)
        det = _band(fringe, W, s, band, up=0.022, w=0.040, op=0.8)
        det += _band(side_f[1:], W, s, band, up=0.0, w=0.034, op=0.5) + _band(side_b, W, s, band, up=0.0, w=0.034, op=0.5)
        det += _lines([_cr([U(-0.10, 0.545), U(0.06, 0.540), U(0.22, 0.50)]),
                       _cr([U(-0.18, 0.51), U(-0.32, 0.44)])], s, 6.0, streak, 0.9)            # light streaks at the crown
        part = U(-0.06, 0.565)
        det += _lines([_cr([part, U(0.08, 0.50), U(0.20, 0.40)]), _cr([part, U(-0.02, 0.49), U(0.02, 0.42)]),
                       _cr([part, U(-0.22, 0.48), U(-0.30, 0.37)])], s, 3.2, strand, 0.85)
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

def ginger_hair(base="#c45a28", under="#8a3a1a", hi="#e98a4a"):
    """a friend: a short ginger cap (no even zigzag) with six irregular curved tufts 0.05-0.15 W long, ALL swept
    the same way toward the back like the dad's messy hair; a ragged fringe of three locks swept the same way; a
    darker underside band, light strand highlights along the tufts"""
    tufts = ((-60, 0.055, 0.60), (-38, 0.095, 0.75), (-16, 0.140, 0.85), (6, 0.125, 0.80), (27, 0.100, 0.70),
             (47, 0.065, 0.60))                       # (angle on the head, length W, sweep toward the back)
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -88.0, 78.0
        prof = lambda a: 0.008 + 0.032*_ramp(a, ab, ab + 20)*_ramp(-a, -af, -af + 16)
        outer = _arc(O, ab, af, prof, 170)
        paths = []
        for a, L, sw in tufts:
            base_pt = O(a, prof(a) - 0.012)
            tip = O(a - 30*sw, prof(a) + L)                # swept back
            paths.append(_needle(base_pt, tip, -f*0.25*L*W, 0.050*W))
        side_f = [O(af, -0.004), U(0.420, 0.070), U(0.382, 0.150), U(0.355, 0.225)]
        fringe = [U(0.330, 0.270), U(0.296, 0.318), U(0.262, 0.290), U(0.236, 0.350), U(0.170, 0.370),   # lock 1
                  U(0.122, 0.350), U(0.090, 0.384), U(0.020, 0.394), U(-0.026, 0.374), U(-0.048, 0.404),  # locks 2, 3
                  U(-0.130, 0.418), U(-0.210, 0.416), U(-0.270, 0.380)]
        side_b = [U(-0.315, 0.300), U(-0.350, 0.210)] + _strip(O, -46, ab, lambda a: 0.07 - 0.03*_lin(a, -60, ab))
        inner = _tuck(side_f + fringe + side_b, cx, hcy, W, f, r, d=0.03, vmin=0.22)
        gid, defs = _grad(cx, hcy, W, f, ((0, mix(base, hi, 0.35)), (0.55, base), (1, base)), 0.58, 0.30)
        under_t, over_t = _grown(paths, base, s, keep=(outer + inner, hp))
        det = _band(fringe, W, s, under, up=0.020, w=0.036, op=0.8)
        det += _band(side_b[:2], W, s, under, up=0.0, w=0.034, op=0.6)
        det += _lines([_cr([U(0.24, 0.43), U(0.10, 0.48), U(-0.06, 0.49)]), _cr([U(0.10, 0.42), U(-0.06, 0.445), U(-0.20, 0.44)])],
                      s, 3.4, hi, 0.85)
        hl = _lines([_cr([O(a, prof(a) + 0.015), O(a - 16*sw, prof(a) + 0.5*L)]) for a, L, sw in tufts[1:5]], s, 3.0, hi, 0.8)
        return under_t + _hair2(s, f, outer, inner, defs, gid, det) + over_t + hl
    return draw

def dad_hair(base="#7a5232", streak="#c8925a", band="#4e321e"):
    """fr3: closest to his dad (oar.jpg): a short brown cap 0.04-0.06 W proud with the side sweep: from the part on
    the back side the fringe sweeps over the forehead in small pointed locks and drops to brow level at the facing
    temple in one longer lock that hugs the head (it pokes only a hair past the outline, pointing DOWN); the back
    comes down behind the ear line; 2-3 light tan streaks at the crown, a darker band along the hairline, his two
    thin cowlick tufts (0.10 W) at the crown"""
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _hair_frame(cx, hcy, W, f, hp)
        ab, af = -86.0, 70.0
        def prof(a):
            end = _ramp(a, ab, ab + 26)*_ramp(-a, -af, -af + 22)
            return 0.008 + (0.018 + 0.036*math.exp(-((a - 8)/42.0)**2))*end
        outer = _arc(O, ab, af, prof, 160)
        lock = [O(af, 0.012), U(0.430, 0.150), U(0.404, 0.118), U(0.378, 0.190)]      # the long temple lock, tip down
        fringe = [U(0.330, 0.268), U(0.296, 0.326), U(0.262, 0.304), U(0.236, 0.352),  # small pointed locks
                  U(0.180, 0.366), U(0.150, 0.346), U(0.112, 0.380), U(0.040, 0.394), U(0.004, 0.378),
                  U(-0.030, 0.404), U(-0.120, 0.418), U(-0.200, 0.414), U(-0.260, 0.384)]
        back = [U(-0.300, 0.330), U(-0.334, 0.260)] + _strip(O, -46, ab, lambda a: 0.055 - 0.015*_lin(a, -60, ab))
        inner = _tuck(lock + fringe + back, cx, hcy, W, f, r, d=0.03, vmin=0.22)
        gid, defs = _grad(cx, hcy, W, f, ((0, mix(base, streak, 0.25)), (0.5, base), (1, base)), 0.56, 0.30)
        det = _band(fringe, W, s, band, up=0.020, w=0.036, op=0.8) + _band(lock[1:], W, s, band, up=0.0, w=0.03, op=0.5)
        det += _lines([_cr([U(-0.18, 0.505), U(0.00, 0.515), U(0.16, 0.485), U(0.30, 0.41)]),
                       _cr([U(-0.22, 0.46), U(-0.02, 0.475), U(0.14, 0.45)]),
                       _cr([U(-0.08, 0.530), U(0.08, 0.525)])], s, 5.0, streak, 0.85)      # light tan streaks
        out = ""
        top = min(y for x, y in hp); R_ = hcy - top
        for bx, h, lean in ((-0.02, 0.34, 0.11), (0.09, 0.27, 0.08)):                      # his two cowlick tufts
            x0 = cx + f*bx*W; y0 = top + 0.10*R_
            tx, ty = x0 - f*lean*W, top - h*R_
            bw = 0.06*W
            d = (f"M {x0 - bw:.1f} {y0:.1f} Q {x0 - f*0.02*W:.1f} {top - 0.10*R_:.1f} {tx:.1f} {ty:.1f} "
                 f"Q {x0 + f*0.03*W:.1f} {top - 0.02*R_:.1f} {x0 + bw:.1f} {y0:.1f} Z")
            out += f'<path d="{d}" fill="{base}" stroke="{INK}" stroke-width="{4.5*s:.1f}" stroke-linejoin="round"/>'
        return out + _hair2(s, f, outer, inner, defs, gid, det)
    return draw
