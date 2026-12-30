"""The hero engineer drawn from the user's reference picture (not the kit's bean body): a round white head, a tall
boxy torso with straight sides and rounded bottom corners, an orange hi-vis vest (cream bands, pockets) over a blue
button shirt, a denim band below the vest, thin arms with the elbows out wide and high, tan work gloves with a thumb,
thin straight stick legs, front-facing brown ankle boots with crossed laces. The hard hat sits tilted on the head
with an oval brim (back arc behind the dome, front arc over the forehead) and a square block of dark hair shows at
the back of the head under it.

Units: W = head width (200*s). Ratios measured on the reference (head 265 px): torso 0.89 W wide, 1.25 W tall, its
top 0.30 W under the head centre; legs 0.75 W; boots 0.36 W tall, 0.20 W wide."""
import math
INK = "#241726"
FACE_DX = 0.09      # the reference's face sits a little toward the facing side

def mix(a, b, t):
    a = [int(a[i:i+2], 16) for i in (1, 3, 5)]; b = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x)*t):02x}" for x, y in zip(a, b))

def rrect(x0, y0, x1, y1, rt, rb):
    return (f"M {x0 + rt:.1f} {y0:.1f} L {x1 - rt:.1f} {y0:.1f} Q {x1:.1f} {y0:.1f} {x1:.1f} {y0 + rt:.1f} "
            f"L {x1:.1f} {y1 - rb:.1f} Q {x1:.1f} {y1:.1f} {x1 - rb:.1f} {y1:.1f} L {x0 + rb:.1f} {y1:.1f} "
            f"Q {x0:.1f} {y1:.1f} {x0:.1f} {y1 - rb:.1f} L {x0:.1f} {y0 + rt:.1f} Q {x0:.1f} {y0:.1f} {x0 + rt:.1f} {y0:.1f} Z")

# arm poses: per screen side (-1 left, +1 right): (elbow, hand) in W from the torso's centre x and top y.
# "near" poses are written for face_dir +1 (near arm = right) and mirrored for -1.
REST = ((-0.50, 0.48), (-0.53, 0.88)), ((0.50, 0.48), (0.53, 0.88))
ARMS = {
    "hipsv": (((-0.66, 0.22), (-0.47, 0.57)), ((0.67, 0.22), (0.44, 0.62))),
    "hips":  (((-0.66, 0.22), (-0.47, 0.57)), ((0.67, 0.22), (0.44, 0.62))),
    "rest":  REST,
    "point": (REST[0], ((0.72, 0.16), (1.12, 0.06))),
    "both_up": (((-0.70, -0.02), (-0.80, -0.46)), ((0.70, -0.02), (0.80, -0.46))),
    "shrug": (((-0.62, 0.42), (-0.86, 0.14)), ((0.62, 0.42), (0.86, 0.14))),
    "wave":  (REST[0], ((0.72, 0.04), (0.82, -0.42))),
    "cross": (((-0.56, 0.40), (0.14, 0.40)), ((0.56, 0.46), (-0.14, 0.46))),
}
# walk: (left boot dx, lift), (right boot dx, lift), arm swing
WALK = {"walk1": ((-0.10, 0.00), (0.12, 0.06), 1), "walk2": ((-0.02, 0.00), (0.03, 0.00), 0),
        "walk3": ((0.12, 0.06), (-0.10, 0.00), -1), "walk4": ((0.03, 0.00), (-0.02, 0.00), 0)}

def glove(x, y, s, W, side, up=False):
    r = 0.078*W
    out = f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{r:.1f}" ry="{r*0.92:.1f}" fill="#d9a865" stroke="{INK}" stroke-width="{0.024*W:.1f}"/>'
    tx, ty = x - side*r*0.55, y - r*0.75
    out += f'<ellipse cx="{tx:.1f}" cy="{ty:.1f}" rx="{r*0.36:.1f}" ry="{r*0.52:.1f}" transform="rotate({-side*25:.0f} {tx:.1f} {ty:.1f})" fill="#d9a865" stroke="{INK}" stroke-width="{0.020*W:.1f}"/>'
    out += f'<path d="M {x - r*0.5:.1f} {y + r*0.25:.1f} Q {x:.1f} {y + r*0.45:.1f} {x + r*0.5:.1f} {y + r*0.25:.1f}" stroke="#a9773e" stroke-width="{0.012*W:.1f}" fill="none"/>'
    return out

def boot(x, gy, s, W, lift=0.0):
    w, h = 0.19*W, 0.32*W; y1 = gy - lift*W; y0 = y1 - h
    col, dk, sole = "#a8743f", "#7a5028", "#3a2a20"
    d = (f"M {x - w*0.40:.1f} {y0:.1f} L {x + w*0.40:.1f} {y0:.1f} L {x + w*0.44:.1f} {y1 - h*0.40:.1f} "
         f"Q {x + w*0.56:.1f} {y1 - h*0.22:.1f} {x + w*0.52:.1f} {y1:.1f} L {x - w*0.52:.1f} {y1:.1f} "
         f"Q {x - w*0.56:.1f} {y1 - h*0.22:.1f} {x - w*0.44:.1f} {y1 - h*0.40:.1f} Z")
    out = f'<path d="{d}" fill="{col}"/>'
    out += f'<path d="M {x + w*0.18:.1f} {y0 + 2*s:.1f} L {x + w*0.40:.1f} {y0:.1f} L {x + w*0.48:.1f} {y1 - h*0.3:.1f} L {x + w*0.52:.1f} {y1:.1f} L {x + w*0.25:.1f} {y1:.1f} Z" fill="{dk}" opacity="0.55"/>'
    out += f'<rect x="{x - w*0.55:.1f}" y="{y1 - h*0.13:.1f}" width="{w*1.10:.1f}" height="{h*0.13:.1f}" rx="{h*0.04:.1f}" fill="{sole}"/>'
    out += f'<rect x="{x - w*0.42:.1f}" y="{y0:.1f}" width="{w*0.84:.1f}" height="{h*0.12:.1f}" fill="{dk}"/>'
    for k in range(4):
        yy = y0 + h*(0.20 + 0.14*k)
        out += (f'<path d="M {x - w*0.20:.1f} {yy:.1f} L {x + w*0.20:.1f} {yy + h*0.09:.1f} M {x - w*0.20:.1f} {yy + h*0.09:.1f} '
                f'L {x + w*0.20:.1f} {yy:.1f}" stroke="#f2e6cc" stroke-width="{0.016*W:.1f}" stroke-linecap="round"/>')
    out += f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{0.026*W:.1f}" stroke-linejoin="round"/>'
    return out

def torso(cx, t, W, s, f):
    w, h = 0.89*W, 1.25*W; x0, x1, y1 = cx - w/2, cx + w/2, t + h
    shape = rrect(x0, t, x1, y1, 0.07*W, 0.17*W)
    cid = f"eqt{int(cx)}{int(t)}"
    blue, denim, vest, band, vd = "#4a86cf", "#4a6a9e", "#f0702a", "#f2e7c9", "#c04f18"
    out = f'<clipPath id="{cid}"><path d="{shape}"/></clipPath><path d="{shape}" fill="{blue}"/><g clip-path="url(#{cid})">'
    vb = t + h*0.75                                                   # the vest's bottom
    out += f'<rect x="{x0 - 5:.1f}" y="{vb:.1f}" width="{w + 10:.1f}" height="{h*0.3:.1f}" fill="{denim}"/>'
    out += f'<rect x="{x0 - 5:.1f}" y="{vb:.1f}" width="{w + 10:.1f}" height="{h*0.035:.1f}" fill="{mix(denim, "#ffffff", 0.25)}"/>'
    out += f'<path d="M {cx - f*0.02*W:.1f} {vb + h*0.04:.1f} L {cx - f*0.02*W:.1f} {y1:.1f}" stroke="{mix(denim, INK, 0.3)}" stroke-width="{0.012*W:.1f}"/>'
    sx = cx + f*0.04*W                                                # the shirt strip turns a little with the face
    for sd in (-1, 1):
        a, b = (x0 - 5, sx - 0.095*W) if sd < 0 else (sx + 0.095*W, x1 + 5)
        out += f'<rect x="{a:.1f}" y="{t - 5:.1f}" width="{b - a:.1f}" height="{vb - t + 5:.1f}" fill="{vest}"/>'
        out += f'<path d="M {(b if sd < 0 else a):.1f} {t:.1f} L {(b if sd < 0 else a):.1f} {vb:.1f}" stroke="{vd}" stroke-width="{0.014*W:.1f}"/>'
        bx = sx + sd*0.25*W                                           # the band over the shoulder
        out += f'<rect x="{bx - 0.028*W:.1f}" y="{t - 5:.1f}" width="{0.056*W:.1f}" height="{h*0.34:.1f}" fill="{band}"/>'
        for yy in (0.36, 0.53):
            out += f'<rect x="{a:.1f}" y="{t + h*yy:.1f}" width="{b - a:.1f}" height="{0.055*W:.1f}" fill="{band}"/>'
        px0, px1 = (a + 0.05*W, b - 0.03*W) if sd < 0 else (a + 0.03*W, b - 0.05*W)
        out += f'<rect x="{px0:.1f}" y="{t + h*0.62:.1f}" width="{px1 - px0:.1f}" height="{h*0.11:.1f}" fill="#e2601f" stroke="{vd}" stroke-width="{0.014*W:.1f}"/>'
    out += f'<path d="M {sx - 0.09*W:.1f} {t:.1f} L {sx:.1f} {t + 0.12*W:.1f} L {sx + 0.09*W:.1f} {t:.1f} Z" fill="{mix(blue, "#ffffff", 0.2)}" stroke="{mix(blue, INK, 0.4)}" stroke-width="{0.010*W:.1f}"/>'
    for k in range(4):
        out += f'<circle cx="{sx:.1f}" cy="{t + h*(0.16 + 0.15*k):.1f}" r="{0.022*W:.1f}" fill="#f4f6fa" stroke="{mix(blue, INK, 0.4)}" stroke-width="{0.008*W:.1f}"/>'
    # soft shade on the back side, light on the front
    out += f'<rect x="{(x0 if f > 0 else x1 - 0.16*W) - 2:.1f}" y="{t:.1f}" width="{0.16*W + 2:.1f}" height="{h:.1f}" fill="{INK}" opacity="0.13"/>'
    out += '</g>' + f'<path d="{shape}" fill="none" stroke="{INK}" stroke-width="{0.040*W:.1f}" stroke-linejoin="round"/>'
    return out

def head(cx, hcy, W, s, f):
    r = W/2; gid = f"egh{int(cx)}{int(hcy)}"
    out = (f'<radialGradient id="{gid}" cx="{0.55 + 0.1*f:.2f}" cy="0.40" r="0.70"><stop offset="0.55" stop-color="#fbf9f6"/>'
           f'<stop offset="1" stop-color="#d9d4dd"/></radialGradient>')
    out += f'<circle cx="{cx:.1f}" cy="{hcy:.1f}" r="{r:.1f}" fill="url(#{gid})" stroke="{INK}" stroke-width="{0.040*W:.1f}"/>'
    return out

def figure(pose, cx, oy, W, s, f, face=None, hat=None, H=None):
    """the whole engineer standing on the ground line oy; returns (svg, head centre y)"""
    H = H or 0.93*W
    walk = WALK.get(pose)
    leg = 0.78*W; bh = 0.32*W; th = 1.25*W
    tb = oy - bh - leg; t = tb - th; hcy = t - 0.30*W
    out = ""
    # legs + boots
    hips = ((cx - 0.13*W, tb - 4*s), (cx + 0.11*W, tb - 4*s))
    feet = [(cx - 0.20*W, 0.0), (cx + 0.15*W, 0.0)]
    swing = 0
    if walk:
        (dl, ll), (dr, lr), swing = walk
        feet = [(cx - 0.17*W + f*dl*W, ll), (cx + 0.12*W + f*dr*W, lr)]
    for (hx, hy), (fx, lift) in zip(hips, feet):
        ky = oy - bh - lift*W
        out += f'<path d="M {hx:.1f} {hy:.1f} Q {(hx + fx)/2 + f*0.01*W:.1f} {(hy + ky)/2:.1f} {fx:.1f} {ky + 0.02*W:.1f}" stroke="{INK}" stroke-width="{0.034*W:.1f}" fill="none" stroke-linecap="round"/>'
    for fx, lift in feet: out += boot(fx, oy, s, W, lift)
    # arms behind? they are drawn over the torso like the reference (they leave its sides at the shoulders)
    arms = ARMS.get("rest" if walk else pose, REST)
    if walk:
        arms = (((-0.52, 0.48), (-0.55 - 0.06*swing*f, 0.86)), ((0.52, 0.48), (0.55 + 0.06*swing*f, 0.86)))
    out += torso(cx, t, W, s, f)
    for side, ((ex, ey), (hx, hy)) in zip((-1, 1), arms):
        if f < 0:   # mirror a near-arm pose
            ((ex, ey), (hx, hy)) = arms[1 if side < 0 else 0]; ex, hx = -ex, -hx
        sx, sy = cx + side*0.42*W, t + 0.10*W
        E = (cx + ex*W, t + ey*W); Hd = (cx + hx*W, t + hy*W)
        out += (f'<path d="M {sx:.1f} {sy:.1f} Q {(sx + E[0])/2:.1f} {min(sy, E[1]) - 0.03*W:.1f} {E[0]:.1f} {E[1]:.1f} '
                f'Q {E[0] + (Hd[0] - E[0])*0.25:.1f} {E[1] + (Hd[1] - E[1])*0.6:.1f} {Hd[0]:.1f} {Hd[1]:.1f}" '
                f'stroke="{INK}" stroke-width="{0.036*W:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
        out += glove(Hd[0], Hd[1], s, W, side)
    out += head(cx, hcy, W, s, f)
    if face: out += face(cx + f*W*FACE_DX, hcy + H*0.08, W, H, s, f)
    if hat: out += hat(cx, hcy, W, H, s, f, None)
    return out, hcy

def hard_hat(col="#f2c128", hair="#3a2a26"):
    """the reference's hard hat, tilted a little toward the back: an oval brim (its back arc shows behind the dome,
    its front arc crosses the forehead), a dome with a raised centre ridge and a short peak ridge at the front, and a
    square block of dark hair at the back of the head under it (a straight inner edge, a flat bottom at the eyes)"""
    def draw(cx, hcy, W, H, s, f, hp):
        r = W/2; out = ""
        D, L = mix(col, "#7a4a10", 0.35), mix(col, "#ffffff", 0.35)
        cid = f"ehc{int(cx)}{int(hcy)}"
        out += f'<clipPath id="{cid}"><circle cx="{cx:.1f}" cy="{hcy:.1f}" r="{r - 0.02*W:.1f}"/></clipPath>'
        ix = cx - f*0.17*W                                           # the hair block's straight inner edge
        x_out = cx - f*0.60*W
        out += (f'<g clip-path="url(#{cid})"><path d="M {x_out:.1f} {hcy - 0.6*W:.1f} L {ix:.1f} {hcy - 0.6*W:.1f} L {ix:.1f} {hcy + 0.03*W:.1f} '
                f'L {x_out:.1f} {hcy + 0.03*W:.1f} Z" fill="{hair}"/>'
                f'<path d="M {ix:.1f} {hcy - 0.3*W:.1f} L {ix:.1f} {hcy + 0.03*W:.1f} L {x_out:.1f} {hcy + 0.03*W:.1f}" stroke="{INK}" stroke-width="{0.022*W:.1f}" fill="none"/></g>')
        out += f'<circle cx="{cx:.1f}" cy="{hcy:.1f}" r="{r:.1f}" fill="none" stroke="{INK}" stroke-width="{0.040*W:.1f}"/>'
        bx, by = cx - f*0.02*W, hcy - 0.33*W                         # brim centre
        rx, ry, tilt = 0.60*W, 0.16*W, -6*f
        g = f'transform="rotate({tilt} {bx:.1f} {by:.1f})"'
        # back arc of the brim (behind the dome)
        out += f'<g {g}><path d="M {bx - rx:.1f} {by:.1f} A {rx:.1f} {ry:.1f} 0 0 1 {bx + rx:.1f} {by:.1f} L {bx + rx*0.80:.1f} {by:.1f} A {rx*0.80:.1f} {ry*0.6:.1f} 0 0 0 {bx - rx*0.80:.1f} {by:.1f} Z" fill="{D}" stroke="{INK}" stroke-width="{0.026*W:.1f}" stroke-linejoin="round"/></g>'
        # dome
        dx, dw, dh = bx + f*0.01*W, 0.44*W, 0.40*W
        dome = (f"M {dx - dw:.1f} {by:.1f} C {dx - dw:.1f} {by - dh*1.25:.1f} {dx + dw:.1f} {by - dh*1.25:.1f} {dx + dw:.1f} {by:.1f} "
                f"A {dw:.1f} {ry*0.55:.1f} 0 0 1 {dx - dw:.1f} {by:.1f} Z")
        did = f"ehd{int(cx)}{int(hcy)}"
        out += f'<g {g}><clipPath id="{did}"><path d="{dome}"/></clipPath><path d="{dome}" fill="{col}"/><g clip-path="url(#{did})">'
        out += f'<ellipse cx="{dx - f*0.30*W:.1f}" cy="{by:.1f}" rx="{0.26*W:.1f}" ry="{0.36*W:.1f}" fill="{D}" opacity="0.45"/>'
        out += f'<ellipse cx="{dx + f*0.14*W:.1f}" cy="{by - 0.26*W:.1f}" rx="{0.13*W:.1f}" ry="{0.05*W:.1f}" fill="{L}" opacity="0.8"/>'
        out += (f'<path d="M {dx - 0.07*W:.1f} {by + 0.03*W:.1f} Q {dx - 0.06*W:.1f} {by - 0.30*W:.1f} {dx + f*0.02*W:.1f} {by - 0.32*W:.1f} '
                f'Q {dx + 0.07*W:.1f} {by - 0.30*W:.1f} {dx + 0.07*W:.1f} {by + 0.03*W:.1f} Z" fill="{mix(col, "#ffffff", 0.15)}" stroke="{D}" stroke-width="{0.014*W:.1f}"/>')
        for k in (-1, 1):
            out += f'<path d="M {dx + k*0.20*W:.1f} {by + 0.02*W:.1f} Q {dx + k*0.18*W:.1f} {by - 0.22*W:.1f} {dx + k*0.05*W:.1f} {by - 0.30*W:.1f}" stroke="{D}" stroke-width="{0.010*W:.1f}" fill="none" opacity="0.8"/>'
        out += '</g>' + f'<path d="{dome}" fill="none" stroke="{INK}" stroke-width="{0.032*W:.1f}" stroke-linejoin="round"/></g>'
        # front arc of the brim (over the forehead)
        out += (f'<g {g}><path d="M {bx - rx:.1f} {by:.1f} A {rx:.1f} {ry:.1f} 0 0 0 {bx + rx:.1f} {by:.1f} L {dx + dw:.1f} {by:.1f} '
                f'A {dw:.1f} {ry*0.55:.1f} 0 0 1 {dx - dw:.1f} {by:.1f} Z" fill="{mix(col, "#7a4a10", 0.12)}" stroke="{INK}" stroke-width="{0.028*W:.1f}" stroke-linejoin="round"/></g>')
        return out
    return draw

def glasses(x, y, W, H, s, f):
    """small round wire glasses (the reference's): thin rims close together, a bridge, tiny arms back to the ears"""
    out = ""; ey = y - 0.08*H; ex = 0.14*W; r = 0.085*W; th = 0.016*W
    for side in (-1, 1):
        out += f'<circle cx="{x + side*ex:.1f}" cy="{ey:.1f}" r="{r:.1f}" fill="#ffffff" fill-opacity="0.15" stroke="{INK}" stroke-width="{th:.1f}"/>'
    out += f'<path d="M {x - ex + r:.1f} {ey - 0.01*W:.1f} Q {x:.1f} {ey - 0.035*W:.1f} {x + ex - r:.1f} {ey - 0.01*W:.1f}" stroke="{INK}" stroke-width="{th:.1f}" fill="none"/>'
    out += f'<path d="M {x - f*(ex + r):.1f} {ey:.1f} L {x - f*(ex + r + 0.10*W):.1f} {ey - 0.01*W:.1f}" stroke="{INK}" stroke-width="{th:.1f}"/>'
    return out

def calm_eyes(x, y, W, H, s, f, lid=0.5, look=0.0):
    """the reference's calm eyes inside the glasses: a flat dark lid line across each eye and a small dark pupil
    under it (half-closed, content)"""
    out = ""; ey = y - 0.08*H; ex = 0.14*W
    for side in (-1, 1):
        x0 = x + side*ex + look*0.02*W
        pr = 0.045*W
        top = ey - pr + lid*pr*1.2
        out += f'<path d="M {x0 - pr:.1f} {top:.1f} A {pr:.1f} {pr:.1f} 0 0 0 {x0 + pr:.1f} {top:.1f} Z" fill="#3a2f3c"/>'
        out += f'<path d="M {x0 - 0.06*W:.1f} {top:.1f} L {x0 + 0.06*W:.1f} {top:.1f}" stroke="{INK}" stroke-width="{0.020*W:.1f}" stroke-linecap="round"/>'
    return out

def calm_face(x, y, W, H, s, f):
    out = calm_eyes(x, y, W, H, s, f) + "<!--m-->"
    mx, my = x + f*0.02*W, y + 0.17*H
    out += f'<path d="M {mx - 0.07*W:.1f} {my - 0.01*W:.1f} Q {mx:.1f} {my + 0.05*W:.1f} {mx + 0.08*W:.1f} {my - 0.02*W:.1f}" stroke="{INK}" stroke-width="{0.020*W:.1f}" fill="none" stroke-linecap="round"/>'
    return out

# ---------------- his own expressions, all inside the small glasses (the kit's eyes are too big for them) ----------------
DARK, TONGUE = "#3a2f3c", "#e8707a"
def _eyes(x, y, W, H, s, f, kind, look=(0.0, 0.0), lid=None):
    out = ""; ey = y - 0.08*H; ex = 0.14*W; lw = 0.018*W
    for side in (-1, 1):
        cx_ = x + side*ex + look[0]*0.03*W; cy_ = ey + look[1]*0.03*W
        if kind == "calm":
            out += calm_eyes(x, y, W, H, s, f, lid=0.5 if lid is None else lid).split("</path>")[0] if False else ""
        if kind in ("calm", "smug", "sleepy"):
            l = {"calm": 0.5, "smug": 0.8, "sleepy": 0.95}[kind] if lid is None else lid
            pr = 0.045*W; top = cy_ - pr + l*pr*1.2
            if l < 1.0: out += f'<path d="M {cx_ - pr:.1f} {top:.1f} A {pr:.1f} {pr:.1f} 0 0 0 {cx_ + pr:.1f} {top:.1f} Z" fill="{DARK}"/>'
            out += f'<path d="M {cx_ - 0.06*W:.1f} {top:.1f} L {cx_ + 0.06*W:.1f} {top:.1f}" stroke="{INK}" stroke-width="{0.020*W:.1f}" stroke-linecap="round"/>'
        elif kind == "open":
            out += f'<circle cx="{cx_ + f*0.008*W:.1f}" cy="{cy_:.1f}" r="{0.036*W:.1f}" fill="{DARK}"/>'
        elif kind == "wide":
            out += f'<circle cx="{cx_:.1f}" cy="{cy_:.1f}" r="{0.024*W:.1f}" fill="{DARK}"/>'
        elif kind == "happy":       # closed, arched up (laughing)
            out += f'<path d="M {cx_ - 0.05*W:.1f} {cy_ + 0.015*W:.1f} Q {cx_:.1f} {cy_ - 0.04*W:.1f} {cx_ + 0.05*W:.1f} {cy_ + 0.015*W:.1f}" stroke="{INK}" stroke-width="{0.020*W:.1f}" fill="none" stroke-linecap="round"/>'
        elif kind == "shut":        # a blink: a flat closed line
            out += f'<path d="M {cx_ - 0.055*W:.1f} {cy_ + 0.005*W:.1f} Q {cx_:.1f} {cy_ + 0.02*W:.1f} {cx_ + 0.055*W:.1f} {cy_ + 0.005*W:.1f}" stroke="{INK}" stroke-width="{0.020*W:.1f}" fill="none" stroke-linecap="round"/>'
        elif kind == "squeeze":     # > <
            d = side*0.04*W
            out += f'<path d="M {cx_ - d:.1f} {cy_ - 0.03*W:.1f} L {cx_ + d:.1f} {cy_:.1f} L {cx_ - d:.1f} {cy_ + 0.03*W:.1f}" stroke="{INK}" stroke-width="{0.020*W:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    return out

def _brows(x, y, W, H, s, f, kind):
    """short brows just above the glasses, only on the faces that need them (his resting face has none, like the
    reference)"""
    if not kind: return ""
    out = ""; by = y - 0.08*H - 0.125*W; ex = 0.14*W
    for side in (-1, 1):
        bx = x + side*ex
        di, do = {"up": (-0.03, -0.03), "worried": (-0.035, 0.01), "angry": (0.02, -0.025), "flat": (0, 0)}.get(kind, (0, 0))
        if kind == "one":
            di, do = ((-0.04, -0.04) if side == f else (0.0, 0.0))
        ix, ox = bx - side*0.045*W, bx + side*0.05*W
        out += f'<path d="M {ix:.1f} {by + di*W:.1f} Q {bx:.1f} {by + min(di, do)*W - 0.012*W:.1f} {ox:.1f} {by + do*W:.1f}" stroke="{INK}" stroke-width="{0.022*W:.1f}" fill="none" stroke-linecap="round"/>'
    return out

def _mouth(x, y, W, H, s, f, kind):
    mx, my = x + f*0.02*W, y + 0.17*H; lw = 0.020*W
    if kind == "smile":
        return f'<path d="M {mx - 0.07*W:.1f} {my - 0.01*W:.1f} Q {mx:.1f} {my + 0.05*W:.1f} {mx + 0.08*W:.1f} {my - 0.02*W:.1f}" stroke="{INK}" stroke-width="{lw:.1f}" fill="none" stroke-linecap="round"/>'
    if kind == "smirk":
        return f'<path d="M {mx - 0.05*W:.1f} {my + 0.01*W:.1f} Q {mx + 0.02*W:.1f} {my + 0.03*W:.1f} {mx + 0.08*W:.1f} {my - 0.03*W:.1f}" stroke="{INK}" stroke-width="{lw:.1f}" fill="none" stroke-linecap="round"/>'
    if kind == "flat":
        return f'<path d="M {mx - 0.05*W:.1f} {my + 0.01*W:.1f} L {mx + 0.05*W:.1f} {my + 0.01*W:.1f}" stroke="{INK}" stroke-width="{lw:.1f}" stroke-linecap="round"/>'
    if kind == "frown":
        return f'<path d="M {mx - 0.06*W:.1f} {my + 0.03*W:.1f} Q {mx:.1f} {my - 0.015*W:.1f} {mx + 0.06*W:.1f} {my + 0.03*W:.1f}" stroke="{INK}" stroke-width="{lw:.1f}" fill="none" stroke-linecap="round"/>'
    if kind == "wavy":
        return f'<path d="M {mx - 0.07*W:.1f} {my + 0.01*W:.1f} q {0.023*W:.1f} {-0.02*W:.1f} {0.047*W:.1f} 0 t {0.047*W:.1f} 0 t {0.047*W:.1f} 0" stroke="{INK}" stroke-width="{lw*0.9:.1f}" fill="none" stroke-linecap="round"/>'
    if kind in ("o", "O", "talk1", "talk2"):
        rx, ry = {"o": (0.028, 0.032), "O": (0.045, 0.06), "talk1": (0.05, 0.025), "talk2": (0.055, 0.045)}[kind]
        return (f'<ellipse cx="{mx:.1f}" cy="{my + 0.01*W:.1f}" rx="{rx*W:.1f}" ry="{ry*W:.1f}" fill="{DARK}" stroke="{INK}" stroke-width="{lw*0.7:.1f}"/>'
                + (f'<ellipse cx="{mx:.1f}" cy="{my + 0.01*W + ry*W*0.55:.1f}" rx="{rx*W*0.6:.1f}" ry="{ry*W*0.35:.1f}" fill="{TONGUE}"/>' if kind in ("O", "talk2") else ""))
    if kind == "laugh":         # a wide open D
        return (f'<path d="M {mx - 0.09*W:.1f} {my - 0.015*W:.1f} L {mx + 0.09*W:.1f} {my - 0.015*W:.1f} Q {mx + 0.08*W:.1f} {my + 0.10*W:.1f} {mx:.1f} {my + 0.10*W:.1f} '
                f'Q {mx - 0.08*W:.1f} {my + 0.10*W:.1f} {mx - 0.09*W:.1f} {my - 0.015*W:.1f} Z" fill="{DARK}" stroke="{INK}" stroke-width="{lw*0.8:.1f}" stroke-linejoin="round"/>'
                f'<ellipse cx="{mx:.1f}" cy="{my + 0.07*W:.1f}" rx="{0.045*W:.1f}" ry="{0.022*W:.1f}" fill="{TONGUE}"/>')
    return ""

# name: (eyes, brows, mouth, look)
EXPR = {
    "calm":      ("calm", None, "smile", (0, 0)),
    "smirk":     ("smug", "one", "smirk", (0, 0)),
    "smug":      ("smug", None, "smirk", (0, 0)),
    "smile":     ("open", None, "smile", (0, 0)),
    "content":   ("happy", None, "smile", (0, 0)),
    "laugh":     ("happy", None, "laugh", (0, 0)),
    "big_laugh": ("squeeze", None, "laugh", (0, 0)),
    "oh":        ("wide", "up", "o", (0, 0)),
    "stunned":   ("wide", "up", "O", (0, 0)),
    "nervous":   ("open", "worried", "wavy", (0, 0)),
    "worried":   ("open", "worried", "frown", (0, 0)),
    "neutral":   ("open", None, "flat", (0, 0)),
    "unimpressed": ("sleepy", None, "flat", (0, 0)),
    "look_up":   ("open", "up", "flat", (0.2, -0.8)),
    "angry":     ("open", "angry", "frown", (0, 0)),
}
TALK = {0: None, 1: "talk1", 2: "talk2"}

def expr(name, mouth=None, eyes=None):
    e, b, m, look = EXPR[name]
    def fn(x, y, W, H, s, f):
        return _eyes(x, y, W, H, s, f, eyes or e, look) + _brows(x, y, W, H, s, f, b) + _mouth(x, y, W, H, s, f, mouth or m)
    return fn

def all_faces():
    """every face the planner may ask for: the expressions, their blinks, and three talk frames for each"""
    out = {}
    for k in EXPR:
        out[k] = expr(k)
        if EXPR[k][0] not in ("happy", "squeeze", "shut"):
            out[f"blink_{k}"] = expr(k, eyes="shut")
            out[f"blink_half_{k}"] = expr(k, eyes="sleepy")
        for st in (0, 1, 2):
            out[f"talk_{k}_{st}"] = expr(k, mouth=TALK[st]) if st else expr(k)
    out["blink"] = out["blink_calm"]; out["blink_half"] = out["blink_half_calm"]
    for st in (0, 1, 2): out[f"talk_{st}"] = out[f"talk_calm_{st}"]
    return out
