"""Paints the citrus foliage textures for grove.py (run with a python that has PIL + numpy; not needed at render time):
  leaf_atlas_diff.png  2x2 atlas of leafy citrus sprigs (RGBA, alpha = the leaf shapes) for the canopy leaf cards
  leaf_atlas_nor.png   matching OpenGL normal map (leaf blades domed across, midrib groove)
  leaf_one_diff.png    one glossy citrus leaf filling the image (for the modelled leaves around the hero oranges)
Leaves are pointed elongated ovals (lanceolate), glossy dark green with a lighter midrib; some show their paler
underside. No holes, dots or pores anywhere (trypophobia rule)."""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.dirname(os.path.abspath(__file__))
SS = 2                      # supersampling
CELL = 1024                 # one sprig per atlas cell


def leaf_outline(L, W, bend, n=24):
    """leaf in its own frame: base at (0,0), tip at (0,L); returns (left edge, right edge, midrib) point lists"""
    left, right, mid = [], [], []
    for i in range(n + 1):
        s = i / n
        w = W * 0.5 * math.sin(math.pi * s ** 0.78) ** 0.85 * (1 - 0.12 * s)
        c = bend * L * s * s
        mid.append((c, s * L))
        left.append((c - w, s * L))
        right.append((c + w, s * L))
    return left, right, mid


def xf(pts, ox, oy, ang, sx=1.0):
    ca, sa = math.cos(ang), math.sin(ang)
    return [(ox + (x * sx) * ca - y * sa, oy + (x * sx) * sa + y * ca) for x, y in pts]


def draw_leaf(dc, dh, ox, oy, ang, L, W, bend, base_col, under, fore, rnd):
    """one leaf: concentric strips (dark edges -> light centre), gloss streak, midrib, faint veins; height map alike"""
    left, right, mid = leaf_outline(L, W, bend)
    K = 7
    for k in range(K):
        f = 1 - k / K
        lk = [(m[0] + (p[0] - m[0]) * f, p[1]) for p, m in zip(left, mid)]
        rk = [(m[0] + (p[0] - m[0]) * f, p[1]) for p, m in zip(right, mid)]
        poly = xf(lk + rk[::-1], ox, oy, ang, fore)
        shade = 0.66 + 0.42 * (k / (K - 1)) ** 0.8
        col = tuple(int(min(255, c * shade)) for c in base_col)
        dc.polygon(poly, fill=col + (255,))
        h = int(90 + 140 * (k / (K - 1)) ** 0.7)
        dh.polygon(poly, fill=(h, h, h))
    if not under:  # gloss streak on one half of the blade
        side = left if rnd.random() < 0.5 else right
        g = [(m[0] + (p[0] - m[0]) * 0.62, p[1]) for p, m in zip(side, mid)]
        g2 = [(m[0] + (p[0] - m[0]) * 0.28, p[1]) for p, m in zip(side, mid)]
        poly = xf(g[3:-4] + g2[3:-4][::-1], ox, oy, ang, fore)
        hl = tuple(int(min(255, c * 1.45 + 18)) for c in base_col)
        dc.polygon(poly, fill=hl + (255,))
    mr = xf(mid[1:-1], ox, oy, ang, fore)
    rib = tuple(int(min(255, c * (1.25 if under else 1.6) + 20)) for c in base_col)
    dc.line(mr, fill=rib + (255,), width=max(2, int(L * 0.018)))
    dh.line(mr, fill=(70, 70, 70), width=max(2, int(L * 0.02)))
    vein = tuple(int(min(255, c * 1.2 + 8)) for c in base_col)
    for j in range(3, 20, 3):
        for sd in (-1, 1):
            m = mid[j]
            e = (left if sd < 0 else right)[min(len(mid) - 1, j + 2)]
            p = (m[0] + (e[0] - m[0]) * 0.8, e[1])
            dc.line(xf([m, p], ox, oy, ang, fore), fill=vein + (255,), width=max(1, int(L * 0.007)))


def sprig(seed):
    rnd = random.Random(seed)
    S = CELL * SS
    col = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    hgt = Image.new("RGB", (S, S), (0, 0, 0))
    dc, dh = ImageDraw.Draw(col), ImageDraw.Draw(hgt)
    # a clump: 4-5 twigs fanning out from the bottom centre, leaves along each and a tuft at each tip
    pal = [(34, 84, 28), (40, 96, 32), (46, 104, 34), (30, 76, 26), (52, 110, 38), (38, 90, 34)]
    leaves, twigs = [], []
    nt = 6 + (1 if rnd.random() < 0.5 else 0)
    a0 = rnd.uniform(0, 2 * math.pi)
    for t in range(nt):
        ang = a0 + t / nt * 2 * math.pi + rnd.uniform(-0.25, 0.25)
        x, y = S * (0.5 + rnd.uniform(-0.02, 0.02)), S * (0.52 + rnd.uniform(-0.02, 0.02))
        tw = []
        n = int(26 * rnd.uniform(0.7, 1.0))
        for i in range(n):
            tw.append((x, y))
            ang += rnd.uniform(-0.07, 0.07)
            x += math.cos(ang) * S * 0.0128
            y += math.sin(ang) * S * 0.0128
        twigs.append(tw)
        for i in range(4, len(tw), 2):
            px, py = tw[i]
            for side in (-1, 1):
                if rnd.random() < 0.15:
                    continue
                nx, ny = tw[min(i + 1, len(tw) - 1)]
                a_tw = math.atan2(ny - py, nx - px)
                a = a_tw + side * rnd.uniform(0.5, 1.1) - math.pi / 2
                L = S * rnd.uniform(0.12, 0.17) * (0.8 + 0.2 * i / len(tw))
                leaves.append((px, py, a, L, rnd))
        tx, ty = tw[-1]
        a_end = math.atan2(tw[-1][1] - tw[-2][1], tw[-1][0] - tw[-2][0]) - math.pi / 2
        for k in range(3):
            leaves.append((tx, ty, a_end + rnd.uniform(-0.7, 0.7), S * rnd.uniform(0.11, 0.15), rnd))
    rnd.shuffle(leaves)
    # twigs under the leaves
    for tw in twigs:
        dc.line(tw, fill=(88, 76, 44, 255), width=int(S * 0.007))
        dh.line(tw, fill=(150, 150, 150), width=int(S * 0.007))
    for (px, py, a, L, r) in leaves:
        under = r.random() < 0.18
        base = pal[r.randrange(len(pal))]
        if under:
            base = (int(base[0] * 1.55 + 18), int(base[1] * 1.35 + 14), int(base[2] * 1.2 + 6))
        if r.random() < 0.08:
            base = (78, 128, 46)  # a younger, lighter leaf
        fore = r.uniform(0.55, 1.0)
        # petiole
        ex, ey = px + math.cos(a + math.pi / 2) * L * 0.08, py + math.sin(a + math.pi / 2) * L * 0.08
        dc.line([(px, py), (ex, ey)], fill=(70, 96, 40, 255), width=max(2, int(L * 0.02)))
        draw_leaf(dc, dh, ex, ey, a, L, L * r.uniform(0.36, 0.44) * 2 * 0.5, r.uniform(-0.12, 0.12), base, under, fore, r)
    col = col.resize((CELL, CELL), Image.LANCZOS)
    hgt = hgt.resize((CELL, CELL), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
    return col, hgt


def normal_from_height(h, strength=3.0):
    a = np.asarray(h.convert("L"), dtype=np.float32) / 255.0
    dx = (np.roll(a, -1, 1) - np.roll(a, 1, 1)) * strength
    dy = (np.roll(a, -1, 0) - np.roll(a, 1, 0)) * strength
    nz = 1.0 / np.sqrt(dx * dx + dy * dy + 1)
    n = np.stack([-dx * nz, dy * nz, nz], -1) * 0.5 + 0.5
    return Image.fromarray((n * 255).astype(np.uint8), "RGB")


def main():
    atlas = Image.new("RGBA", (CELL * 2, CELL * 2), (0, 0, 0, 0))
    natl = Image.new("RGB", (CELL * 2, CELL * 2), (128, 128, 255))
    for i in range(4):
        c, h = sprig(101 + i * 37)
        ox, oy = (i % 2) * CELL, (i // 2) * CELL
        # bleed colour into the transparent texels so mipmaps do not darken the leaf edges
        rgb = Image.new("RGB", c.size, (34, 80, 28))
        rgb.paste(c.convert("RGB"), mask=c.split()[3])
        blur = rgb.filter(ImageFilter.GaussianBlur(6))
        blur.paste(c.convert("RGB"), mask=c.split()[3])
        out = blur.convert("RGBA")
        out.putalpha(c.split()[3])
        atlas.paste(out, (ox, oy))
        natl.paste(normal_from_height(h), (ox, oy))
    atlas.save(os.path.join(OUT, "leaf_atlas_diff.png"))
    natl.save(os.path.join(OUT, "leaf_atlas_nor.png"))
    # one leaf filling the image (base at the bottom, tip at the top)
    W, H = 512 * SS, 1024 * SS
    one = Image.new("RGB", (W, H), (36, 88, 30))
    hh = Image.new("RGB", (W, H), (0, 0, 0))
    d1, d2 = ImageDraw.Draw(one, "RGBA"), ImageDraw.Draw(hh)
    rr = random.Random(7)
    # draw a leaf wider than the frame so the whole image is blade (the mesh outline cuts the shape)
    draw_leaf(d1, d2, W / 2, H * 1.0, math.pi, H * 1.0, W * 1.25, 0.0, (40, 96, 32), False, 1.0, rr)
    one = one.resize((512, 1024), Image.LANCZOS)
    one.save(os.path.join(OUT, "leaf_one_diff.png"))
    normal_from_height(hh.resize((512, 1024), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2)), 2.0).save(os.path.join(OUT, "leaf_one_nor.png"))


if __name__ == "__main__":
    main()
