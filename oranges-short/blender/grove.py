"""The orchard set for "To Save His Oranges, He Covered Them in Ice" (Blender 4.0, legacy EEVEE, metres, Z up).

build(scene) -> dict builds everything once: the ground, grass tufts, horizon hills, fence line and sky (terrain.py:
painted stylised ground from tex/make_terrain_tex.py masks, a GroveNight day/night palette switch set by light.py),
the farmer's grove (-X) and the neighbour's (+X) of citrus trees, the wire fence on x = 0, two farmhouses across the
lane, a barn, a water tower, poles and windbreaks.
Citrus trees (3.5-4 m), built like Rick's Clips' stylised trees: a grey-brown trunk with a few big grooves, clear for
0.6-0.85 m, forking into spreading limbs; a rounded crown of 13-16 big leaf clumps with gaps where limbs and sky show,
each a dark rounded leaf-mass body with modelled flat leaves rooted on it that break its outline (bright yellow-green
on the lit tops); bodies and leaves share the clump's normal field, fully matte, so every clump shades as one soft
mass (no per-leaf sparkle); a few single oranges hanging just outside the clumps. Repeated trees are collection
instances of 6 near and 4 far variants with random turn, scale and lean; the two hero trees are unique, with modelled
leaves round the hero oranges.

Per-frame callables (cheap: node values, shape-key values, a few transforms; never geometry):
  set_ice(u)    0 bare .. 1 the farmer's oranges in clear ice shells, glazed leaves, icicles on twigs, branches, fruit
  set_frost(u)  0 .. 1 the neighbour's oranges and leaves frozen solid (dull, pale, frosted, frost-burnt leaves)
  crack(u)      the hero orange's ice shell: 0 whole, then cracks, five shards split and fall, 1 gone
Objects: hero (the hero orange at HERO_ORANGE), hero_ice (its shell), neigh_hero (at NEIGH_ORANGE).
Preview: blender -b --python grove.py -- --preview <outdir> [--res 1080x1920] [--views wide,medium,...] [--time] [--no-ao]
  (--time renders each view twice and reports the second, shader-compiled, time; VIEWS lists the named views)

Trypophobia rules: no pores, dots, pits, gravel or bubbles; leaf textures are elongated leaves; fruit is smooth.
"""
import bpy, bmesh, math, os, random, sys, time
from mathutils import Vector, Matrix, Euler, Quaternion, noise

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from layout import *  # noqa: E402,F401,F403

TEX = os.path.join(HERE, "tex")
TAU = math.tau
UP = Vector((0, 0, 1))


def clamp01(x):
    return 0.0 if x < 0 else 1.0 if x > 1 else x


def sstep(a, b, x):
    t = clamp01((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def fbm(v, o=3):
    s, a, f, n = 0.0, 0.5, 1.0, 0.0
    for _ in range(o):
        s += a * noise.noise(v * f)
        n += a
        a *= 0.5
        f *= 2.03
    return s / n  # about -0.7..0.7


def srgb(h):
    """'#rrggbb' -> linear RGB tuple"""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# =====================================================================================================================
# mesh helpers
def mk_mesh(name, verts, faces, uvs=None, normals=None, cols=None, mat_idx=None, smooth=True, col_name="col"):
    """verts [(x,y,z)], faces [(i..)], uvs per loop [(u,v)], normals per loop, cols per loop (r,g,b), mat_idx per face"""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uvs is not None:
        uv = me.uv_layers.new(name="UVMap")
        uv.data.foreach_set("uv", [c for p in uvs for c in p])
    if cols is not None:
        ca = me.color_attributes.new(col_name, 'FLOAT_COLOR', 'CORNER')
        ca.data.foreach_set("color", [c for p in cols for c in (p[0], p[1], p[2], 1.0)])
    if mat_idx is not None:
        me.polygons.foreach_set("material_index", mat_idx)
    me.polygons.foreach_set("use_smooth", [smooth] * len(faces))
    me.update()
    if normals is not None:
        me.use_auto_smooth = True
        me.auto_smooth_angle = math.pi
        me.normals_split_custom_set(normals)
    return me


class MB:
    """mesh builder: accumulate verts / faces / per-loop uv, colour, normal"""

    def __init__(self):
        self.v, self.f, self.uv, self.col, self.nor, self.mi = [], [], [], [], [], []

    def face(self, idx, uvs=None, cols=None, nors=None, mi=0):
        self.f.append(tuple(idx))
        self.uv.extend(uvs or [(0, 0)] * len(idx))
        self.col.extend(cols or [(1, 1, 1)] * len(idx))
        if nors is not None:
            self.nor.extend(nors)
        self.mi.append(mi)

    def add(self, p):
        self.v.append(tuple(p))
        return len(self.v) - 1

    def mesh(self, name, normals=False, cols=True, smooth=True):
        return mk_mesh(name, self.v, self.f, self.uv, self.nor if normals else None, self.col if cols else None, self.mi, smooth)


def mb_append(dst, src, Mx, dst_keys=None, src_keys=None):
    """append builder src transformed by matrix Mx into dst (normals rotated; shape-key coords transformed too)"""
    R = Mx.to_3x3().normalized()
    base = len(dst.v)
    dst.v.extend(tuple(Mx @ Vector(p)) for p in src.v)
    dst.f.extend(tuple(base + i for i in f) for f in src.f)
    dst.uv.extend(src.uv)
    dst.col.extend(src.col)
    dst.mi.extend(src.mi)
    if src.nor:
        dst.nor.extend(tuple((R @ Vector(n)).normalized()) for n in src.nor)
    if dst_keys is not None:
        dst_keys.extend(tuple(Mx @ Vector(p)) for p in src_keys)


def obj(name, me, coll, mats=(), loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, me)
    for m in mats:
        o.data.materials.append(m) if len(o.data.materials) < len(mats) else None
    o.location = loc
    coll.objects.link(o)
    return o


def tube(mb, pts, rads, seg, tile, steps=3, col=(1, 1, 1), mi=0, cap=False):
    """tapered tube along a Catmull-Rom path into mesh builder mb (UV in metres / tile); cap closes the far end
    with a short rounded tip"""
    def cr(p0, p1, p2, p3, t):
        t2, t3 = t * t, t * t * t
        return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    P = [pts[0] * 2 - pts[1]] + list(pts) + [pts[-1] * 2 - pts[-2]]
    path = []
    for i in range(len(pts) - 1):
        for s in range(steps):
            path.append(cr(P[i], P[i + 1], P[i + 2], P[i + 3], s / steps))
    path.append(pts[-1].copy())
    n = len(path) - 1
    rings, nrm, length, circ = [], None, 0.0, TAU * rads[0]
    for i, c in enumerate(path):
        T = (path[min(i + 1, n)] - path[max(i - 1, 0)]).normalized()
        if nrm is None:
            nrm = T.cross(UP if abs(T.z) < 0.9 else Vector((1, 0, 0))).normalized()
        else:
            nrm = (nrm - T * nrm.dot(T)).normalized()
            length += (c - path[i - 1]).length
        B = T.cross(nrm)
        f = i / n * (len(rads) - 1)
        k = min(len(rads) - 2, int(f))
        r = rads[k] + (rads[k + 1] - rads[k]) * (f - k)
        ring = []
        for j in range(seg):
            a = j / seg * TAU
            d = nrm * math.cos(a) + B * math.sin(a)
            ring.append((mb.add(c + d * r), j / seg * circ / tile, length / tile))
        rings.append(ring)
    for i in range(n):
        for j in range(seg):
            a, b = rings[i][j], rings[i][(j + 1) % seg]
            c, d = rings[i + 1][j], rings[i + 1][(j + 1) % seg]
            ub = b[1] if j + 1 < seg else circ / tile
            ud = d[1] if j + 1 < seg else circ / tile
            mb.face((a[0], b[0], d[0], c[0]), [(a[1], a[2]), (ub, b[2]), (ud, d[2]), (c[1], c[2])], [col] * 4, mi=mi)
    if cap:
        T = (path[n] - path[n - 1]).normalized()
        tip = mb.add(path[n] + T * rads[-1] * 1.3)
        v = length / tile + rads[-1] / tile
        for j in range(seg):
            a, b = rings[n][j], rings[n][(j + 1) % seg]
            mb.face((a[0], b[0], tip), [(a[1], a[2]), (b[1] if j + 1 < seg else circ / tile, b[2]), (a[1], v)], [col] * 3, mi=mi)


# =====================================================================================================================
# materials
def node_tree(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return nt


def N(nt, kind, x=0, y=0, **kw):
    n = nt.nodes.new(kind)
    n.location = (x, y)
    for k, v in kw.items():
        if k.startswith("i_"):
            n.inputs[k[2:].replace("_", " ")].default_value = v
        else:
            setattr(n, k, v)
    return n


def L(nt, a, b):
    nt.links.new(a, b)


def math_n(nt, op, a, b=None, c=None, x=0, y=0, clamp=False):
    n = N(nt, "ShaderNodeMath", x, y, operation=op, use_clamp=clamp)
    for i, v in enumerate((a, b, c)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            L(nt, v, n.inputs[i])
    return n.outputs[0]


def mixrgb(nt, fac, a, b, blend='MIX', x=0, y=0):
    n = N(nt, "ShaderNodeMixRGB", x, y, blend_type=blend)
    for sock, v in ((n.inputs[0], fac), (n.inputs[1], a), (n.inputs[2], b)):
        if isinstance(v, (int, float)):
            sock.default_value = v
        elif isinstance(v, tuple):
            sock.default_value = v if len(v) == 4 else v + (1.0,)
        else:
            L(nt, v, sock)
    return n.outputs[0]


def image(path, noncolor=False):
    im = bpy.data.images.load(path, check_existing=True)
    if noncolor:
        im.colorspace_settings.name = 'Non-Color'
    return im


def tex(nt, name, kind, vec=None, x=0, y=0, noncolor=None):
    n = N(nt, "ShaderNodeTexImage", x, y)
    n.image = image(os.path.join(TEX, f"{name}_{kind}.jpg" if not name.endswith(".png") else name), noncolor if noncolor is not None else kind != "diff")
    n.interpolation = 'Linear'
    if vec is not None:
        L(nt, vec, n.inputs[0])
    return n


G = {}  # shared node groups: "ice", "frost", "gfrost", "haze"


def value_group(name, default):
    """a node group holding one shared Value (set once per frame, read by every material that uses it)"""
    ng = bpy.data.node_groups.get(name) or bpy.data.node_groups.new(name, 'ShaderNodeTree')
    for n in list(ng.nodes):
        ng.nodes.remove(n)
    ng.interface.clear()
    ng.interface.new_socket("Value", in_out='OUTPUT', socket_type='NodeSocketFloat')
    v = ng.nodes.new("ShaderNodeValue")
    v.name = "value"
    v.outputs[0].default_value = default
    o = ng.nodes.new("NodeGroupOutput")
    ng.links.new(v.outputs[0], o.inputs[0])
    return ng


def haze_group():
    """distance haze: mixes a surface toward a flat haze colour by view distance (light.py sets the values)"""
    ng = bpy.data.node_groups.get("GroveHaze") or bpy.data.node_groups.new("GroveHaze", 'ShaderNodeTree')
    for n in list(ng.nodes):
        ng.nodes.remove(n)
    ng.interface.clear()
    ng.interface.new_socket("Shader", in_out='INPUT', socket_type='NodeSocketShader')
    ng.interface.new_socket("Shader", in_out='OUTPUT', socket_type='NodeSocketShader')
    gi, go = ng.nodes.new("NodeGroupInput"), ng.nodes.new("NodeGroupOutput")
    cam = ng.nodes.new("ShaderNodeCameraData")
    col = ng.nodes.new("ShaderNodeRGB"); col.name = "color"; col.outputs[0].default_value = (0.05, 0.08, 0.2, 1)
    start = ng.nodes.new("ShaderNodeValue"); start.name = "start"; start.outputs[0].default_value = 25.0
    dist = ng.nodes.new("ShaderNodeValue"); dist.name = "distance"; dist.outputs[0].default_value = 120.0
    amt = ng.nodes.new("ShaderNodeValue"); amt.name = "amount"; amt.outputs[0].default_value = 0.85
    m1 = ng.nodes.new("ShaderNodeMath"); m1.operation = 'SUBTRACT'; m1.use_clamp = True
    ng.links.new(cam.outputs["View Distance"], m1.inputs[0]); ng.links.new(start.outputs[0], m1.inputs[1])
    m2 = ng.nodes.new("ShaderNodeMath"); m2.operation = 'DIVIDE'
    ng.links.new(m1.outputs[0], m2.inputs[0]); ng.links.new(dist.outputs[0], m2.inputs[1])
    m3 = ng.nodes.new("ShaderNodeMath"); m3.operation = 'MULTIPLY'; m3.inputs[1].default_value = -1.0
    ng.links.new(m2.outputs[0], m3.inputs[0])
    m4 = ng.nodes.new("ShaderNodeMath"); m4.operation = 'EXPONENT'
    ng.links.new(m3.outputs[0], m4.inputs[0])
    m5 = ng.nodes.new("ShaderNodeMath"); m5.operation = 'SUBTRACT'; m5.inputs[0].default_value = 1.0
    ng.links.new(m4.outputs[0], m5.inputs[1])
    m6 = ng.nodes.new("ShaderNodeMath"); m6.operation = 'MULTIPLY'
    ng.links.new(m5.outputs[0], m6.inputs[0]); ng.links.new(amt.outputs[0], m6.inputs[1])
    em = ng.nodes.new("ShaderNodeEmission")
    ng.links.new(col.outputs[0], em.inputs[0])
    mix = ng.nodes.new("ShaderNodeMixShader")
    ng.links.new(m6.outputs[0], mix.inputs[0]); ng.links.new(gi.outputs[0], mix.inputs[1]); ng.links.new(em.outputs[0], mix.inputs[2])
    ng.links.new(mix.outputs[0], go.inputs[0])
    return ng


def grp(nt, name, x=0, y=0):
    n = N(nt, "ShaderNodeGroup", x, y)
    n.node_tree = G[name]
    return n


def finish(nt, shader, alpha=None, x=600):
    """haze, then (optionally) alpha, then the output"""
    hz = grp(nt, "haze", x, 0)
    L(nt, shader, hz.inputs[0])
    out_sh = hz.outputs[0]
    if alpha is not None:
        tr = N(nt, "ShaderNodeBsdfTransparent", x, -200)
        mx = N(nt, "ShaderNodeMixShader", x + 200, 0)
        L(nt, alpha, mx.inputs[0]); L(nt, tr.outputs[0], mx.inputs[1]); L(nt, out_sh, mx.inputs[2])
        out_sh = mx.outputs[0]
    o = N(nt, "ShaderNodeOutputMaterial", x + 400, 0)
    L(nt, out_sh, o.inputs[0])


def principled(nt, x=300, y=0, **kw):
    p = N(nt, "ShaderNodeBsdfPrincipled", x, y)
    for k, v in kw.items():
        sock = p.inputs[k.replace("_", " ")]
        if isinstance(v, (int, float, tuple)):
            sock.default_value = v if not (isinstance(v, tuple) and len(v) == 3 and sock.type == 'RGBA') else v + (1.0,)
        else:
            L(nt, v, sock)
    return p


def world_up(nt):
    """world-space normal z (1 = facing up)"""
    g = N(nt, "ShaderNodeNewGeometry", -900, -400)
    s = N(nt, "ShaderNodeSeparateXYZ", -700, -400)
    L(nt, g.outputs["Normal"], s.inputs[0])
    return s.outputs[2]


def mat_photo(name, tex_name, tint=(1, 1, 1), tile=1.0, rough=None, metal=0.0, nstr=1.0, coords="UV"):
    """photo-textured material (Poly Haven maps); coords "UV" (metre UVs) or "OBJECT" (object-space box)"""
    m = bpy.data.materials.new(name)
    nt = node_tree(m)
    tc = N(nt, "ShaderNodeTexCoord", -1100, 0)
    mp = N(nt, "ShaderNodeMapping", -900, 0)
    mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1 / tile)
    L(nt, tc.outputs["UV" if coords == "UV" else "Object"], mp.inputs[0])
    d = tex(nt, tex_name, "diff", mp.outputs[0], -600, 200)
    nm = tex(nt, tex_name, "nor", mp.outputs[0], -600, -100)
    if coords != "UV":
        for t in (d, nm):
            t.projection = 'BOX'
            t.projection_blend = 0.25
    nmap = N(nt, "ShaderNodeNormalMap", -300, -100, i_Strength=nstr)
    L(nt, nm.outputs[0], nmap.inputs["Color"])
    col = mixrgb(nt, 1.0, d.outputs[0], tint + (1.0,), 'MULTIPLY', -300, 200)
    kw = dict(Base_Color=col, Normal=nmap.outputs[0], Metallic=metal)
    if rough is None:
        r = tex(nt, tex_name, "rough", mp.outputs[0], -600, -400)
        if coords != "UV":
            r.projection = 'BOX'
        kw["Roughness"] = r.outputs[0]
    else:
        kw["Roughness"] = rough
    p = principled(nt, **kw)
    finish(nt, p.outputs[0])
    return m


def mat_plain(name, col, rough=0.6, metal=0.0, emit=None, estr=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    nt = node_tree(m)
    kw = dict(Base_Color=srgb(col) if isinstance(col, str) else col, Roughness=rough, Metallic=metal)
    if emit:
        kw["Emission_Color"] = srgb(emit)
        kw["Emission_Strength"] = estr
    p = principled(nt, **kw)
    p.inputs["Specular IOR Level"].default_value = spec
    finish(nt, p.outputs[0])
    return m


# ---- trees: stylised foliage and bark (painted textures from tex/make_clump_tex.py) ----------------------------------
NIGHT_TOP = (0.6, 0.84, 1.34)       # night re-tint (x albedo luminance) of moonlit tops: blue-white, the faintest green
NIGHT_SIDE = (0.36, 0.58, 1.1)      # ... and of sides / undersides: navy with a little green (never teal)
NIGHT_LIFT = 0.06                   # night self-lift of foliage in shadow (x albedo): readable blue, never black


def night_shift(nt, col, up=None, k=1.0, top=NIGHT_TOP, side=NIGHT_SIDE, x=-500, y=1100):
    """albedo -> night albedo by the shared GroveNight value (light.py sets it per rig: 0 sunrise .. 1 night): the
    albedo's luminance is kept and re-tinted blue-white on top-facing surfaces, navy elsewhere (Rick's night: every
    tree a dark navy-green mass with soft blue-white moonlit tops)"""
    nf = grp(nt, "night", x - 500, y + 250).outputs[0]
    bw = N(nt, "ShaderNodeRGBToBW", x - 500, y)
    L(nt, col, bw.inputs[0])
    tint = top + (1.0,) if up is None else mixrgb(nt, N_sm(nt, -0.25, 0.85, up), side, top, 'MIX', x - 350, y - 200)
    nc = mixrgb(nt, 1.0, bw.outputs[0], tint, 'MULTIPLY', x - 200, y)
    return mixrgb(nt, math_n(nt, 'MULTIPLY', nf, k, x=x - 200, y=y + 250), col, nc, 'MIX', x - 50, y)



FOLIAGE_TEX_MEAN = (0.116, 0.244, 0.028)   # linear mean of tex/foliage_mass_diff.png (the bodies use it as +- variation)


BODY_TEX_K = 0.38                           # how much of the painted leaf-mass texture shows on a clump body (soft)


ICE_RIM = (0.55, 0.76, 1.0)                 # the thin bright edge of the glaze on the farmer's iced clumps


def mat_foliage(name, mode, kind):
    """Rick-style citrus foliage, shaded as a few big soft clump masses: every surface carries the normal of its clump
    (radial from the clump centre, see clump_crown), fully rough, no specular, no normal map, so a clump has one soft
    lit top and a dark underside and the leaves never sparkle one by one.
    kind "mass": the solid clump bodies (dark leaf-mass colour from the corner colours; the painted leaf-mass texture
    only as a soft +-variation), cast the shadows. kind "card": the modelled leaves (flat pointed ovals rooted on the
    bodies, brighter and yellower on the lit tops, breaking the clump outline), no shadows (no dapple noise).
    Per tree hue +-6 deg / value +-10 %; GroveNight re-tint; a faint night self-lift.
    mode "F": glazed by GroveIce (a clear glossy coat, a cool tint and a thin bright rim: a glass shell on each clump);
    "N": frost-burnt (dull olive-brown) with pale rime on the tops by GroveFrost; "plain": neither"""
    m = bpy.data.materials.new(name)
    leaf = kind == "card"
    m.use_backface_culling = True
    if leaf:
        m.shadow_method = 'NONE'
    nt = node_tree(m)
    vc = N(nt, "ShaderNodeVertexColor", -2000, 600, layer_name="col")
    uv = N(nt, "ShaderNodeUVMap", -2400, 0)
    if leaf:
        # one leaf (u across 0..1, v base 0 .. tip 1): a little darker at the base and toward the edges
        sep = N(nt, "ShaderNodeSeparateXYZ", -2200, 100)
        L(nt, uv.outputs[0], sep.inputs[0])
        along = math_n(nt, 'MULTIPLY_ADD', sep.outputs[1], 0.24, 0.86, x=-2000, y=150)
        cu = math_n(nt, 'MULTIPLY', math_n(nt, 'ABSOLUTE', math_n(nt, 'SUBTRACT', sep.outputs[0], 0.5, x=-2000, y=0), x=-1850, y=0), 2.0, x=-1700, y=0)
        across = math_n(nt, 'MULTIPLY_ADD', math_n(nt, 'MULTIPLY', cu, cu, x=-1550, y=0), -0.14, 1.0, x=-1400, y=0)
        base = mixrgb(nt, 1.0, vc.outputs[0], math_n(nt, 'MULTIPLY', along, across, x=-1300, y=100), 'MULTIPLY', -1150, 400)
    else:
        d = N(nt, "ShaderNodeTexImage", -2200, 300)
        d.image = image(os.path.join(TEX, "foliage_mass_diff.png"))
        L(nt, uv.outputs[0], d.inputs[0])
        vm = N(nt, "ShaderNodeVectorMath", -1900, 300, operation='MULTIPLY')
        L(nt, d.outputs[0], vm.inputs[0])
        vm.inputs[1].default_value = tuple(1.0 / v for v in FOLIAGE_TEX_MEAN)     # the texture / its mean: ~1 on average
        soft = mixrgb(nt, BODY_TEX_K, (1.0, 1.0, 1.0, 1.0), vm.outputs[0], 'MIX', -1700, 300)
        base = mixrgb(nt, 1.0, vc.outputs[0], soft, 'MULTIPLY', -1500, 400)
    oi = N(nt, "ShaderNodeObjectInfo", -1800, 900)                         # per tree: hue +-6 deg, value +-10 %
    hsv = N(nt, "ShaderNodeHueSaturation", -1000, 450)
    L(nt, math_n(nt, 'MULTIPLY_ADD', oi.outputs["Random"], 0.034, 0.483, x=-1500, y=850), hsv.inputs["Hue"])
    r2 = math_n(nt, 'FRACT', math_n(nt, 'MULTIPLY', oi.outputs["Random"], 7.31, x=-1650, y=1000), x=-1500, y=1000)
    L(nt, math_n(nt, 'MULTIPLY_ADD', r2, 0.2, 0.9, x=-1350, y=1000), hsv.inputs["Value"])
    L(nt, base, hsv.inputs["Color"])
    up = world_up(nt)
    base = night_shift(nt, hsv.outputs[0], up)
    night = grp(nt, "night", -600, -500).outputs[0]
    em = mixrgb(nt, 1.0, base, math_n(nt, 'MULTIPLY', night, NIGHT_LIFT, x=-450, y=-500), 'MULTIPLY', -300, -500)
    if mode == "F":
        ice = grp(nt, "ice", -900, 650).outputs[0]
        icy = mixrgb(nt, 1.0, base, (0.09, 0.12, 0.16, 1.0), 'SCREEN', -450, 400)
        col = mixrgb(nt, math_n(nt, 'MULTIPLY', ice, 0.28, x=-450, y=650), base, icy, 'MIX', -250, 350)
        p = principled(nt, Base_Color=col, Roughness=1.0, Coat_Weight=math_n(nt, 'MULTIPLY', ice, 1.0, x=-250, y=-50), Coat_Roughness=0.03)
        lw = N(nt, "ShaderNodeLayerWeight", -700, -700, i_Blend=0.3)
        rim = math_n(nt, 'MULTIPLY', math_n(nt, 'POWER', lw.outputs["Facing"], 2.6, x=-500, y=-700), math_n(nt, 'MULTIPLY', ice, 0.55, x=-500, y=-850), x=-350, y=-700)
        em = mixrgb(nt, 1.0, em, mixrgb(nt, 1.0, ICE_RIM + (1.0,), rim, 'MULTIPLY', -200, -750), 'ADD', -100, -550)
    elif mode == "N":
        fr = grp(nt, "frost", -900, 650).outputs[0]
        bw = N(nt, "ShaderNodeRGBToBW", -600, 500)
        L(nt, base, bw.inputs[0])
        dead = mixrgb(nt, 1.0, math_n(nt, 'MULTIPLY_ADD', bw.outputs[0], 1.25, 0.03, x=-600, y=650), (0.7, 0.6, 0.36, 1.0), 'MULTIPLY', -450, 500)
        c1 = mixrgb(nt, math_n(nt, 'MULTIPLY', fr, 0.7, x=-450, y=700), base, dead, 'MIX', -300, 400)
        # rime: a pale crust on the tops only (the sides stay dull frost-burnt green: a frosted tree, not cotton)
        rime = math_n(nt, 'MULTIPLY', fr, math_n(nt, 'MULTIPLY', N_sm(nt, 0.25, 0.9, up), 0.3, x=-450, y=850), x=-300, y=850)
        col = mixrgb(nt, rime, c1, (0.8, 0.85, 0.92, 1.0), 'MIX', -150, 400)
        p = principled(nt, Base_Color=col, Roughness=1.0)
    else:
        p = principled(nt, Base_Color=base, Roughness=1.0)
    p.inputs["Specular IOR Level"].default_value = 0.0
    L(nt, em, p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 1.0
    finish(nt, p.outputs[0])
    return m



BARK_LIT = "#6e665e"      # Rick's bark: plain grey-brown plates ...


BARK_GROOVE = "#2e2a28"   # ... split by a few big dark vertical grooves (no fine texture)


BARK_P = 0.3              # groove spacing in bark UV units (0.45 m): ~6 grooves round the trunk, 3-4 round a limb


def mat_leaf(name, mode):
    """the leaf-spray fringe cards (see mat_foliage)"""
    return mat_foliage(name, mode, "card")


def mat_core(name, farmer):
    """the solid leaf-mass clump bodies (see mat_foliage); farmer: glazed by the ice, else frost-burnt"""
    return mat_foliage(name, "F" if farmer else "N", "mass")


def mat_bark(name, tint=(1.0, 1.0, 1.0)):
    """painted bark, built in the shader: plain grey-brown with a few big soft vertical grooves that wander slowly
    along the limb (u round the limb, v along it), a matching soft bump; re-tinted navy-grey at night"""
    m = bpy.data.materials.new(name)
    nt = node_tree(m)
    uv = N(nt, "ShaderNodeUVMap", -1900, 0)
    sep = N(nt, "ShaderNodeSeparateXYZ", -1700, 0)
    L(nt, uv.outputs[0], sep.inputs[0])
    nz = N(nt, "ShaderNodeTexNoise", -1700, -300, i_Scale=1.3, i_Detail=0.0, i_Roughness=0.5)
    L(nt, uv.outputs[0], nz.inputs[0])
    u2 = math_n(nt, 'ADD', sep.outputs[0], math_n(nt, 'MULTIPLY_ADD', nz.outputs[0], 0.55, -0.275, x=-1500, y=-300), x=-1350, y=0)
    s = math_n(nt, 'SINE', math_n(nt, 'MULTIPLY', u2, TAU / BARK_P, x=-1200, y=0), x=-1050, y=0)
    groove = N_sm(nt, 0.45, 0.97, s)
    col = mixrgb(nt, groove, srgb(BARK_LIT) + (1.0,), srgb(BARK_GROOVE) + (1.0,), 'MIX', -800, 250)
    nz2 = N(nt, "ShaderNodeTexNoise", -1200, 500, i_Scale=0.6, i_Detail=0.0)
    L(nt, uv.outputs[0], nz2.inputs[0])
    col = mixrgb(nt, 1.0, col, math_n(nt, 'MULTIPLY_ADD', nz2.outputs[0], 0.22, 0.89, x=-1000, y=500), 'MULTIPLY', -650, 300)
    col = mixrgb(nt, 1.0, col, tint + (1.0,), 'MULTIPLY', -550, 300)
    bump = N(nt, "ShaderNodeBump", -700, -250, i_Strength=0.45, i_Distance=0.025, invert=True)
    L(nt, groove, bump.inputs["Height"])
    col = night_shift(nt, col, None, 0.85, (0.55, 0.68, 1.2), x=-300, y=700)
    p = principled(nt, Base_Color=col, Roughness=0.88, Normal=bump.outputs[0])
    p.inputs["Specular IOR Level"].default_value = 0.12
    finish(nt, p.outputs[0])
    return m


def mat_orange(name, farmer):
    """Rick-style hero-prop peel: clean saturated orange from the per-corner colour (warm yellow-orange top, deeper
    red-orange underside, per-fruit hue), no texture or pores, one soft broad highlight, a gentle rim light (cool blue by
    night, warm by day) and a slight warm self-glow so the fruit stays the brightest warm in the tree at night.
    The neighbour's (farmer False) go dull, pale and frost-capped by GroveFrost."""
    m = bpy.data.materials.new(name)
    nt = node_tree(m)
    vc = N(nt, "ShaderNodeVertexColor", -900, 300, layer_name="col")
    col = vc.outputs[0]
    # detail (still no pores or dots): broad soft painted mottling, a few shades lighter / deeper across the peel
    tco = N(nt, "ShaderNodeTexCoord", -1500, 200)
    mo = N(nt, "ShaderNodeTexNoise", -1300, 200, i_Scale=32.0, i_Detail=2.0, i_Roughness=0.45)
    L(nt, tco.outputs["Object"], mo.inputs[0])
    mfac = N(nt, "ShaderNodeMapRange", -1100, 200, i_From_Min=0.3, i_From_Max=0.7, i_To_Min=0.0, i_To_Max=1.0)
    L(nt, mo.outputs[0], mfac.inputs[0])
    light_c = mixrgb(nt, 1.0, col, (1.16, 1.14, 0.92, 1.0), 'MULTIPLY', -1000, 400)
    deep_c = mixrgb(nt, 1.0, col, (0.84, 0.66, 0.64, 1.0), 'MULTIPLY', -1000, 550)
    col = mixrgb(nt, mfac.outputs[0], deep_c, light_c, 'MIX', -900, 450)
    pw = N(nt, "ShaderNodeTexNoise", -1300, -100, i_Scale=95.0, i_Detail=1.0, i_Roughness=0.3)
    L(nt, tco.outputs["Object"], pw.inputs[0])
    pbump = N(nt, "ShaderNodeBump", -1100, -100, i_Strength=0.09, i_Distance=0.002)
    L(nt, pw.outputs[0], pbump.inputs["Height"])
    night = grp(nt, "night", -900, -600).outputs[0]
    lw = N(nt, "ShaderNodeLayerWeight", -900, -800, i_Blend=0.35)
    rim = math_n(nt, 'POWER', lw.outputs["Facing"], 2.4, x=-700, y=-800)
    rimcol = mixrgb(nt, night, (1.0, 0.66, 0.38, 1.0), (0.42, 0.58, 1.0, 1.0), 'MIX', -700, -600)
    rough, glow, rimk = 0.4, ORANGE_GLOW, 0.32
    if not farmer:
        fr = grp(nt, "frost", -900, 650).outputs[0]
        up = world_up(nt)
        bw = N(nt, "ShaderNodeRGBToBW", -700, 450)
        L(nt, col, bw.inputs[0])
        pale = mixrgb(nt, 0.3, col, bw.outputs[0], 'MIX', -550, 450)
        pale = mixrgb(nt, 1.0, pale, (0.64, 0.56, 0.28, 1), 'MULTIPLY', -400, 450)
        c1 = mixrgb(nt, fr, col, pale, 'MIX', -250, 400)
        # frost only as a soft pale cap on top (an even veil over the whole fruit read as pink)
        rime = math_n(nt, 'MULTIPLY', fr, math_n(nt, 'MULTIPLY', N_sm(nt, 0.35, 0.95, up), 0.32, x=-400, y=750), x=-250, y=750)
        col = mixrgb(nt, rime, c1, (0.74, 0.74, 0.72, 1), 'MIX', -100, 400)
        rough = math_n(nt, 'MULTIPLY_ADD', fr, 0.35, 0.4, x=-100, y=100)
        spec = math_n(nt, 'MULTIPLY_ADD', fr, -0.35, 0.5, x=-100, y=-200)     # frozen: dull, no sheen
        glow = math_n(nt, 'MULTIPLY_ADD', fr, -ORANGE_GLOW, ORANGE_GLOW, x=-100, y=-350)
        rimk = math_n(nt, 'MULTIPLY_ADD', fr, -0.16, 0.32, x=-100, y=-500)
    p = principled(nt, Base_Color=col, Roughness=rough)
    L(nt, pbump.outputs[0], p.inputs["Normal"])
    if farmer:
        p.inputs["Specular IOR Level"].default_value = 0.5
        p.inputs["Coat Weight"].default_value = 0.35            # a crisp small highlight on top of the soft broad one
        p.inputs["Coat Roughness"].default_value = 0.1
    else:
        L(nt, spec, p.inputs["Specular IOR Level"])
    g = mixrgb(nt, 1.0, col, (glow, glow, glow, 1.0) if isinstance(glow, float) else glow, 'MULTIPLY', -50, -350)
    rterm = mixrgb(nt, 1.0, rimcol, math_n(nt, 'MULTIPLY', rim, rimk, x=-500, y=-900), 'MULTIPLY', -300, -700)
    L(nt, mixrgb(nt, 1.0, g, rterm, 'ADD', 100, -450), p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 1.0
    finish(nt, p.outputs[0])
    return m


def mat_ice(name, opacity=0.9, tint=(0.93, 0.97, 1.0), edge=(0.6, 0.72, 0.85)):
    """clear ice: see-through (tinted, a touch milkier at the edges like refraction), strong glossy highlights"""
    m = bpy.data.materials.new(name)
    m.blend_method = 'BLEND'
    m.shadow_method = 'NONE'
    m.show_transparent_back = False
    m.use_backface_culling = True
    nt = node_tree(m)
    lw = N(nt, "ShaderNodeLayerWeight", -700, 200, i_Blend=0.35)
    facing = math_n(nt, 'POWER', lw.outputs["Facing"], 1.6, x=-500, y=250)
    tcol = mixrgb(nt, facing, tint + (1.0,), (edge[0] * opacity, edge[1] * opacity, edge[2] * opacity, 1.0), 'MIX', -300, 250)
    tr = N(nt, "ShaderNodeBsdfTransparent", -100, 250)
    L(nt, tcol, tr.inputs[0])
    gl = N(nt, "ShaderNodeBsdfGlossy", -100, 0, i_Roughness=0.03)
    gl.distribution = 'GGX'
    tc = N(nt, "ShaderNodeTexCoord", -1100, -300)
    nz = N(nt, "ShaderNodeTexNoise", -900, -300, i_Scale=28.0, i_Detail=1.0)
    L(nt, tc.outputs["Object"], nz.inputs[0])
    bump = N(nt, "ShaderNodeBump", -700, -300, i_Strength=0.35, i_Distance=0.01)
    L(nt, nz.outputs[0], bump.inputs["Height"])
    L(nt, bump.outputs[0], gl.inputs["Normal"])
    fr = N(nt, "ShaderNodeFresnel", -500, -100, i_IOR=1.31)
    L(nt, bump.outputs[0], fr.inputs["Normal"])
    gw = math_n(nt, 'MULTIPLY_ADD', fr.outputs[0], 0.92, 0.08, x=-300, y=-100)
    gc = N(nt, "ShaderNodeCombineXYZ", -200, -150)
    for i in range(3):
        L(nt, gw, gc.inputs[i])
    L(nt, gc.outputs[0], gl.inputs["Color"])
    em = N(nt, "ShaderNodeEmission", -100, -250)
    em.inputs["Color"].default_value = (0.75, 0.88, 1.0, 1)
    L(nt, math_n(nt, 'MULTIPLY_ADD', math_n(nt, 'POWER', lw.outputs["Facing"], 3.0, x=-500, y=-450), 0.09, 0.004, x=-300, y=-450), em.inputs["Strength"])
    a1 = N(nt, "ShaderNodeAddShader", 150, 100)
    L(nt, tr.outputs[0], a1.inputs[0]); L(nt, gl.outputs[0], a1.inputs[1])
    a2 = N(nt, "ShaderNodeAddShader", 350, 100)
    L(nt, a1.outputs[0], a2.inputs[0]); L(nt, em.outputs[0], a2.inputs[1])
    finish(nt, a2.outputs[0])
    return m


def mat_ground():
    """the near ground material (built by terrain.py: painted grass / earth / lane, night grade, frost, wet ice)"""
    import terrain
    return terrain.mat_ground()


def mat_far_ground():
    """the fields and hills material (terrain.py)"""
    import terrain
    return terrain.mat_far()


def N_sm(nt, a, b, x, invert=False):
    """smoothstep(a, b, x) (or 1 - it) as a Map Range node"""
    n = N(nt, "ShaderNodeMapRange", 0, 0, interpolation_type='SMOOTHSTEP')
    n.inputs[1].default_value, n.inputs[2].default_value = a, b
    n.inputs[3].default_value, n.inputs[4].default_value = (1.0, 0.0) if invert else (0.0, 1.0)
    L(nt, x, n.inputs[0])
    return n.outputs[0]


def fib_dirs(n, seed):
    """n well-spread random directions (jittered Fibonacci sphere: random but never a lattice look)"""
    r = random.Random(seed)
    out = []
    for i in range(n):
        z = 1 - 2 * (i + 0.5 + (r.random() - 0.5) * 0.9) / n
        a = i * 2.39996323 + r.random() * 0.7
        c = math.sqrt(max(0.0, 1 - z * z))
        out.append(Vector((math.cos(a) * c, math.sin(a) * c, z)))
    r.shuffle(out)
    return out


# ---------------------------------------------------------------------------------------------------------------------
ORANGE = srgb("#f26a08")
OR = 0.04
ORANGE_GLOW = 0.08



FRUIT_SCALE = 1.22   # tree fruit is drawn a little larger than life (~10 cm) so single oranges read in the wides


def orange_unit(seg, rings, seed, irr=0.008):
    """an orange in its own frame: verts, faces (quads/tris), per-vertex (underside, top) shading factors; a clean,
    slightly squashed sphere with a shallow dimple at the stem end and a small navel at the bottom (no pores)"""
    ns = Vector((seed * 1.37, seed * 0.71, 3.3))
    verts, shade = [], []
    for i in range(rings + 1):
        th = math.pi * i / rings  # 0 top .. pi bottom
        for j in range(seg if 0 < i < rings else 1):
            ph = TAU * j / seg
            d = Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))
            dip = 0.075 * math.exp(-((th / 0.24) ** 2))
            nav = 0.045 * math.exp(-(((math.pi - th) / 0.2) ** 2))
            k = (1 + irr * 2.6 * fbm(d * 0.9 + ns, 2)) * (1 - dip - nav)
            verts.append(Vector((d.x * OR * k, d.y * OR * k, d.z * OR * 0.9 * k)))
            shade.append((sstep(0.3, -1.0, d.z), sstep(0.2, 1.0, d.z)))
    faces = []
    for j in range(seg):
        faces.append((0, 1 + j, 1 + (j + 1) % seg))
    for i in range(1, rings - 1):
        b0, b1 = 1 + (i - 1) * seg, 1 + i * seg
        for j in range(seg):
            faces.append((b0 + j, b1 + j, b1 + (j + 1) % seg, b0 + (j + 1) % seg))
    last = len(verts) - 1
    b0 = 1 + (rings - 2) * seg
    for j in range(seg):
        faces.append((b0 + j, last, b0 + (j + 1) % seg))
    return verts, faces, shade


def calyx_unit(scale=1.0):
    """five-point star calyx with a short stub stem, sitting in the dimple"""
    top = OR * 0.9 * (1 - 0.075) - 0.0004
    v, f = [Vector((0, 0, top + 0.0018))], []
    R, r0 = 0.0105 * scale, 0.0044 * scale
    for i in range(10):
        a = i / 10 * TAU + math.pi / 2
        rr = R if i % 2 == 0 else r0
        v.append(Vector((math.cos(a) * rr, math.sin(a) * rr, top + 0.0016 * (1 - (rr / R) ** 2) - 0.0003)))
    for i in range(10):
        f.append((0, 1 + i, 1 + (i + 1) % 10))
    b = len(v)
    for k, (h, rr) in enumerate(((top + 0.0005, 0.0026), (top + 0.0085, 0.0019))):
        for j in range(6):
            a = j / 6 * TAU
            v.append(Vector((math.cos(a) * rr, math.sin(a) * rr, h)))
    for j in range(6):
        f.append((b + j, b + (j + 1) % 6, b + 6 + (j + 1) % 6, b + 6 + j))
    f.append(tuple(b + 6 + j for j in range(6)))
    return v, f


def add_orange(mb, m, unit, cal, colmul, mi_peel=0, mi_cal=1):
    """append one orange (matrix m) + calyx into a mesh builder: painted shading in the corner colours (a warm
    yellow-orange top, a deeper red-orange underside)"""
    verts, faces, shade = unit
    base = len(mb.v)
    for p in verts:
        mb.add(m @ p)
    for fc in faces:
        cols = []
        for i in fc:
            b, t = shade[i]
            gs = max(0.0, (t - 0.86) / 0.14) ** 1.5          # yellow-green flush round the stem
            c = (ORANGE[0] * colmul[0] * (1 - 0.24 * b) * (1 + 0.04 * t), ORANGE[1] * colmul[1] * (1 - 0.5 * b) * (1 + 0.8 * t),
                 ORANGE[2] * colmul[2] * (1 - 0.3 * b))
            cols.append((c[0] * (1 - 0.45 * gs), c[1] * (1 + 0.15 * gs), c[2] + 0.004 * gs))
        mb.face([base + i for i in fc], cols=cols, mi=mi_peel)
    cv, cf = cal
    b2 = len(mb.v)
    for p in cv:
        mb.add(m @ p)
    for fc in cf:
        mb.face([b2 + i for i in fc], cols=[(0.05, 0.13, 0.03)] * len(fc), mi=mi_cal)


def shell_into(mb, keys, m, seg, rings, seed, thick):
    """an ice shell around an orange: basis just outside the peel, shape key = full thickness with a drip"""
    r = random.Random(seed)
    ns = Vector((seed * 0.37, 1.1, seed * 0.13))
    base = len(mb.v)
    pts = []
    for i in range(rings + 1):
        th = math.pi * i / rings
        for j in range(seg if 0 < i < rings else 1):
            ph = TAU * j / seg
            pts.append(Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th))))
    t = thick * (0.75 + 0.5 * r.random())
    drip = 0.006 + 0.012 * r.random()
    for d in pts:
        b = Vector((d.x * 0.0428, d.y * 0.0428, d.z * 0.0395))
        k = 1 + 0.25 * fbm(d * 2.0 + ns, 2)
        full = b + d * t * k
        full.z -= drip * max(-d.z, 0) ** 6
        mb.add(m @ b)
        keys.append(m @ full)
    faces = []
    for j in range(seg):
        faces.append((0, 1 + j, 1 + (j + 1) % seg))
    for i in range(1, rings - 1):
        b0, b1 = 1 + (i - 1) * seg, 1 + i * seg
        for j in range(seg):
            faces.append((b0 + j, b1 + j, b1 + (j + 1) % seg, b0 + (j + 1) % seg))
    last = len(pts) - 1
    b0 = 1 + (rings - 2) * seg
    for j in range(seg):
        faces.append((b0 + j, last, b0 + (j + 1) % seg))
    for fc in faces:
        mb.face([base + i for i in fc])


def icicle_into(mb, keys, root, length, rad, tilt, seg=6, rings=3):
    """an icicle: basis collapsed at the root (invisible), key = the full rippled cone"""
    base = len(mb.v)
    ax = Matrix.Rotation(tilt[0], 3, 'X') @ Matrix.Rotation(tilt[1], 3, 'Y')
    prof = []
    for i in range(rings + 1):
        t = i / rings
        rr = (1 - t) ** 1.15 * (1 + (0.07 if i % 2 else -0.05) * (0 < i < rings))
        prof.append((rr, -t))
    for i, (rr, z) in enumerate(prof[:-1]):
        for j in range(seg):
            a = j / seg * TAU
            mb.add(root)
            keys.append(root + ax @ Vector((math.cos(a) * rr * rad, math.sin(a) * rr * rad, z * length)))
    tip = len(mb.v)
    mb.add(root)
    keys.append(root + ax @ Vector((0, 0, -length)))
    for i in range(rings - 1):
        for j in range(seg):
            a, b = base + i * seg + j, base + i * seg + (j + 1) % seg
            mb.face((a, b, b + seg, a + seg))
    lr = base + (rings - 1) * seg
    for j in range(seg):
        mb.face((lr + j, lr + (j + 1) % seg, tip))


# =====================================================================================================================
HERO_BARE = 0.8     # hero trees: clumps this close to the hero orange have no body (twigs instead), see TreeParts
CLUMP_TILE = 0.9    # metres of painted leaf-mass texture per repeat on a clump body
CROWN_NOR = 0.28    # how much clump normals lean toward the whole crown's (0: every clump a ball, 1: one smooth dome)



BODY_COL = srgb("#3e6526")    # clump body (the dense shaded leaf mass between the leaves), x baked occlusion


LEAF_COLS = [srgb(h) for h in ("#6f9e2e", "#7aa834", "#668f2c", "#82ae3a", "#5f8a2e", "#76a032")]


LEAF_YOUNG = srgb("#a2c84c")  # an odd young, lighter leaf
_ICO = {}


def ico_unit(sub):
    if sub not in _ICO:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
        _ICO[sub] = ([v.co.normalized() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces])
        bm.free()
    return _ICO[sub]


def clump_point(c, rr, d, ns, sq=0.86):
    """the surface point of a clump body (centre c, radius rr) along unit direction d: rounded and gently lumpy, a
    little squashed and only slightly flatter underneath (Rick's clumps: round masses, not mushroom caps)"""
    k = 1 + 0.2 * fbm(d * 1.3 + ns, 2) + 0.05 * fbm(d * 3.6 + ns * 1.7, 1)
    z = d.z if d.z > -0.42 else -0.42 + (d.z + 0.42) * 0.6
    return c + Vector((d.x * rr * k, d.y * rr * k, z * rr * k * sq))



def leaf_into(mb, base, ax, fn, Ln, Wd, col, nor_fn, hexa=True, bend=0.12):
    """one flat stylised citrus leaf (a pointed oval: 6 corners, or a 4-corner kite far away), base at `base`, axis
    `ax` (base -> tip), face toward `fn`, the tip curling back a little; double-sided (own vertices per side), every
    corner's normal from nor_fn(point) (the clump's normal field, so a leaf shades exactly like its clump).
    uv: u across 0..1, v base 0 .. tip 1"""
    right = ax.cross(fn).normalized()
    st = ((0.3, 0.47), (0.66, 0.37)) if hexa else ((0.42, 0.5),)
    pts = [(base, 0.5, 0.0)]
    for s, w in st:
        pts.append((base + ax * (s * Ln) + right * (w * Wd) - fn * (bend * s * s * Ln), 0.5 + w, s))
    pts.append((base + ax * Ln - fn * (bend * Ln), 0.5, 1.0))
    for s, w in reversed(st):
        pts.append((base + ax * (s * Ln) - right * (w * Wd) - fn * (bend * s * s * Ln), 0.5 - w, s))
    uvs = [(u, v) for _, u, v in pts]
    nors = [nor_fn(p) for p, _, _ in pts]
    cols = [col] * len(pts)
    i0 = [mb.add(p) for p, _, _ in pts]
    mb.face(i0, uvs, cols, nors)
    i1 = [mb.add(p) for p, _, _ in pts[::-1]]
    mb.face(i1, uvs[::-1], cols, nors[::-1])
    return right


def crown_ao(p, n, clumps, skip, Ct):
    """baked occlusion at surface point p (outward normal n): the other clumps as occluding spheres, plus darker when
    facing into the crown or down. Gives Rick's dark gaps between clumps and dark undersides"""
    occ = 0.0
    for j, (c, rr, kind) in enumerate(clumps):
        if j == skip:
            continue
        v = c - p
        dd = v.length
        if dd < 1e-4:
            continue
        cv = n.dot(v) / dd
        if cv > 0:
            occ += cv * min(1.0, (rr * 0.95 / dd) ** 2) * (1.25 if kind == "fill" else 0.75)
    w = p - Ct
    if w.length > 1e-4:
        occ += 0.5 * max(0.0, -n.dot(w.normalized()))
    occ += 0.45 * sstep(0.15, -0.9, n.z)
    return max(0.28, math.exp(-1.05 * occ))


def clump_crown(r, clumps, Ct, n_base, size_base, size_pow, core_sub=2, card_list=None, keep_core=None, ref=0.9,
                ns_list=None, hexa=True):
    """Rick's leaf clumps: for each (centre, radius, kind) a solid rounded leaf-mass body (lumpy icosphere, dark leaf
    colour with baked occlusion in its corner colours: dark gaps between clumps, darker underneath) and modelled leaves
    rooted on it (flat pointed ovals lying along the surface and lifting out of it, so they break the clump outline;
    many on the top and the outer sides, few underneath; brighter and yellower where they face up). Bodies and leaves
    share one normal field per clump (radial from its centre, leaning a little toward the whole crown's), so a clump
    shades as one soft mass. "fill" clumps get a body only.
    Returns (body builder, leaf builder). keep_core(centre, radius) -> body scale (1 / True: full body, 0 / False: no
    body; a shrunk body pulls its leaves in with it, a body-less clump keeps only its outward-facing leaves).
    Leaves per clump scale as (rr / ref) ** (2 - 2 size_pow), leaf length as (rr / ref) ** size_pow. Leaves deep in
    the dark gaps are mostly left out (they barely show). card_list gets (leaf centre, first face, half-width vec,
    half-length vec) per leaf (two faces each: front, back)"""
    core_all, cards = MB(), MB()
    ico_v, ico_f = ico_unit(core_sub)
    for ci, (c, rr, kind) in enumerate(clumps):
        ns = ns_list[ci] if ns_list is not None else Vector((ci * 3.1 + r.random() * 9, r.random() * 9, 1.7))
        tile = CLUMP_TILE * max(1.0, rr / 0.6)
        uoff = (r.random(), r.random())
        tint = (0.94 + 0.12 * r.random(), 0.95 + 0.1 * r.random(), 0.9 + 0.16 * r.random())
        rb = rr * (0.86 if kind == "fill" else 0.9)
        ks = 1.0 if keep_core is None else float(keep_core(c, rr))

        def nfield(p, c=c):
            n1 = p - c
            n1 = n1.normalized() if n1.length > 1e-5 else UP
            w = p - Ct
            n2 = w.normalized() if w.length > 1e-5 else n1
            return tuple((n1 * (1 - CROWN_NOR) + n2 * CROWN_NOR + UP * 0.06).normalized())
        if ks > 0.0:
            base = len(core_all.v)
            pts = [clump_point(c, rb * ks, d, ns) for d in ico_v]
            for p in pts:
                core_all.add(p)
            vcol, vnor = [], []
            fk = 0.7 if kind == "fill" else 1.0
            for d, p in zip(ico_v, pts):
                vnor.append(nfield(p))
                a = crown_ao(p, d, clumps, ci, Ct)
                top = sstep(0.0, 0.9, d.z) * a
                vcol.append((BODY_COL[0] * fk * a * tint[0] * (1 + 0.12 * top), BODY_COL[1] * fk * a * tint[1] * (1 + 0.05 * top),
                             BODY_COL[2] * fk * a * tint[2] * (1 - 0.1 * top)))
            for f in ico_f:
                fc = ico_v[f[0]] + ico_v[f[1]] + ico_v[f[2]]
                ax = max(range(3), key=lambda i: abs(fc[i]))
                a1, a2 = ((1, 2), (0, 2), (0, 1))[ax]
                uvs = [((pts[i][a1] - c[a1]) / tile + uoff[0] + ax * 0.37, (pts[i][a2] - c[a2]) / tile + uoff[1] + ax * 0.21) for i in f]
                core_all.face([base + i for i in f], uvs, [vcol[i] for i in f], [vnor[i] for i in f])
        if kind == "fill":
            continue
        rel = rr / ref
        kc = max(ks, 0.5)
        n = int(n_base * rel ** (2 - 2 * size_pow) * (1.3 if kind == "hero" else 1.0) * kc * kc)
        cout = (c - Ct).normalized() if (c - Ct).length > 1e-4 else UP
        for d in fib_dirs(int(n * 1.45), int(r.random() * 1e6)):
            if r.random() > 0.18 + 0.82 * sstep(-0.6, 0.45, d.z):
                continue                                       # few leaves underneath
            if ks < 0.5 and d.dot(cout) < -0.2:
                continue                                       # no body to hide the inner half: no star of leaves
            p = clump_point(c, rb * kc, d, ns)
            ao0 = crown_ao(p, d, clumps, ci, Ct)
            if ao0 < 0.45 and r.random() < 0.8:
                continue                                       # deep in a dark gap
            size = size_base * (0.82 + r.random() * 0.36) * rel ** size_pow * (0.6 + 0.4 * kc)
            t1 = d.cross(UP if abs(d.z) < 0.95 else Vector((1, 0, 0))).normalized()
            t2 = d.cross(t1)
            a = r.random() * TAU
            tv = t1 * math.cos(a) + t2 * math.sin(a)
            phi = math.radians(14 + r.random() * 40)          # how far the leaf lifts out of the body surface
            ax = (tv * math.cos(phi) + d * math.sin(phi)).normalized()
            fn = (d - ax * d.dot(ax)).normalized()
            base_p = p - d * size * 0.1
            top = sstep(-0.15, 0.85, d.z)
            lit = (0.8 + 0.5 * top) * (0.55 + 0.45 * ao0) * (0.9 + 0.2 * r.random())
            lc = LEAF_YOUNG if r.random() < 0.08 else LEAF_COLS[r.randrange(len(LEAF_COLS))]
            col = (lc[0] * lit * tint[0] * (1 + 0.18 * top), lc[1] * lit * tint[1], lc[2] * lit * tint[2] * (1 - 0.25 * top))
            right = leaf_into(cards, base_p, ax, fn, size, size * 0.44, col, nfield, hexa)
            if card_list is not None:
                card_list.append((base_p + ax * size * 0.5, len(cards.f) - 2, right * size * 0.22, ax * size * 0.5))
    return core_all, cards


class TreeParts:
    """one citrus tree (tree-local, base at the origin), built like Rick's stylised trees: a grey-brown trunk with a
    few big grooves and a root flare, slightly leaning, forking low (0.6-0.85 m) into 3-5 long curving limbs that
    spread outward, thin branches to every clump; a rounded spreading crown of 13-16 big leaf clumps (each a soft
    rounded mass with leaves breaking its outline) over 2 inner fill clumps, with gaps where the limbs and the sky
    show; crown silhouette "round", "flat" (flat-topped, wider) or "lop" (lopsided); a few single oranges hanging
    just outside the clumps where they read. hi False: the far variant (fewer, bigger clumps, few big kite leaves)"""

    def __init__(self, seed, hi=True, height=None, width=None, hero=None, shape=None):
        r = random.Random(seed)
        self.r, self.hi, self.hero = r, hi, hero
        self.H = height or 3.35 + r.random() * 0.65
        self.W = width or 3.45 + r.random() * 0.7
        self.shape = shape or ("round", "flat", "lop")[seed % 3]
        self.layout()
        self.wood()
        self.crown()
        self.fruit()
        self.clear_cards_near([(f[0], OR * f[2] + 0.05) for f in self.fruits])

    # ---- where the clumps go ----
    def layout(self):
        r, H, W = self.r, self.H, self.W
        self.hf = 0.62 + r.random() * 0.22                      # clear trunk up to the fork
        zb = self.hf + 0.3                                      # lowest leaves
        Rz = (H - zb) / 2
        Rx = W / 2
        self.Ct = Ct = Vector((0, 0, zb + Rz))
        la = r.random() * TAU
        lop = Vector((math.cos(la), math.sin(la), 0))
        cl = []
        n_out = 15 if self.hi else 9
        k = W / 3.8
        for d in fib_dirs(n_out + 8, int(r.random() * 1e6)):
            if d.z < -0.6 or len(cl) >= n_out:
                continue
            rr = (0.44 + 0.3 * r.random() ** 1.3) * k * (1.0 if self.hi else 1.22)
            dz = d.z
            if self.shape == "flat" and dz > 0.25:
                dz = 0.25 + (dz - 0.25) * 0.4
            e = Vector((d.x * Rx * (1.14 if self.shape == "flat" else 1.06), d.y * Rx * (1.14 if self.shape == "flat" else 1.06), dz * Rz * 1.04))
            if self.shape == "lop":
                sd = d.x * lop.x + d.y * lop.y
                e += lop * 0.2 + Vector((0, 0, 0.3 * sd * max(0.0, d.z + 0.3)))
            el = max(e.length, 0.1)
            c = Ct + e * max(0.3, 1 - rr * 0.85 / el)
            c += Vector(((r.random() - 0.5) * 0.18, (r.random() - 0.5) * 0.18, (r.random() - 0.5) * 0.14))
            kind = "top" if d.z > 0.55 else ("low" if d.z < -0.12 else "mid")
            cl.append((c, rr, kind))
        # a few gaps (limbs and the dark inside show through), never on top
        if self.hero is None:
            sides = [i for i, c in enumerate(cl) if c[2] in ("mid", "low")]
            for i in sorted(r.sample(sides, min(len(sides), 2 if self.hi else 1)), reverse=True):
                cl.pop(i)
        # inner fill: big bodies so the crown is never see-through in the middle
        f0 = min(Rx, Rz)
        cl.append((Ct + Vector((0, 0, 0.12)), f0 * 0.62, "fill"))
        cl.append((Ct + Vector(((r.random() - 0.5) * 0.5, (r.random() - 0.5) * 0.5, -0.38)), f0 * 0.5, "fill"))
        if self.hero is not None:
            h = self.hero
            out = Vector((h.x, h.y, 0)).normalized()
            hc = h + Vector((0, 0, 0.14)) - out * 0.48
            cl = [c for c in cl if c[2] == "fill" or (c[0] - hc).length > c[1] + 0.22]
            cl.append((hc, 0.6, "hero"))
            cl.append((h - out * 0.95 + Vector((0, 0, 0.12)), 0.55, "mid"))    # leaf mass behind the hero orange
        self.clumps = cl
        self.ns = [Vector((i * 3.1 + r.random() * 9, r.random() * 9, 1.7 + r.random())) for i in range(len(cl))]

    # ---- trunk, limbs, branches ----
    def wood(self):
        r, hi = self.r, self.hi
        mb = MB()
        seg = 10 if hi else 6
        k = self.W / 3.8
        lean = Vector(((r.random() - 0.5) * 0.18, (r.random() - 0.5) * 0.18, 0))
        sp = Vector((0, 0, self.hf)) + lean
        R0 = 0.13 * k
        tdir = (Vector((0, 0, 1)) + lean * 0.6).normalized()
        tube(mb, [Vector((0, 0, -0.12)), Vector((0, 0, 0.06)), lean * 0.45 + Vector((0, 0, self.hf * 0.55)), sp, sp + tdir * 0.34],
             [R0 * 1.65, R0 * 1.18, R0, R0 * 0.92, R0 * 0.55], seg, 0.45, 2, cap=True)
        self.segs = []
        h = self.hero
        bare = lambda c, rr: h is not None and (c - h).length <= rr + HERO_BARE   # clumps left without a body
        outer = [c for c in self.clumps if c[2] != "fill"]
        # 3-5 main limbs to clumps spread round the crown (mid height preferred), one leader to the top
        nL = 3 + (r.random() < 0.6) + (hi and r.random() < 0.35)
        a0 = r.random() * TAU
        anchors = []
        for i in range(nL):
            a = a0 + i / nL * TAU
            want = Vector((math.cos(a), math.sin(a), 0))
            best = max((c for c in outer if c not in anchors and c[2] in ("mid", "low", "hero")),
                       key=lambda c: Vector((c[0].x, c[0].y, 0)).normalized().dot(want) - 0.25 * abs(c[0].z - self.Ct.z), default=None)
            if best is not None:
                anchors.append(best)
        tops = [c for c in outer if c[2] == "top" and c not in anchors]
        if tops:
            anchors.append(max(tops, key=lambda c: c[0].z))
        limbs = []
        # the limbs leave the trunk at staggered heights, lean out early and bow outward to their clump (Rick's long
        # curving, tapering, spreading limbs); the top one carries on as the leader
        anchors.sort(key=lambda c: c[0].z)
        for li, (c, rr, kind) in enumerate(anchors):
            st = sp + tdir * (li / max(1, len(anchors) - 1)) * (0.0 if kind == "top" else 0.24) - Vector((0, 0, 0.1))
            if kind == "top":
                st = sp - Vector((0, 0, 0.06))
            hdir = Vector((c.x - st.x, c.y - st.y, 0))
            hd = hdir.length
            hdir = hdir.normalized() if hd > 1e-3 else Vector((1, 0, 0))
            side = Vector((-hdir.y, hdir.x, 0)) * (r.random() - 0.5) * 0.3
            dz = c.z - st.z
            p1 = st + hdir * (0.12 + 0.12 * hd) + Vector((0, 0, 0.16 + dz * 0.12))
            p2 = st + hdir * hd * (0.55 + r.random() * 0.12) + side + Vector((0, 0, dz * (0.55 + r.random() * 0.12)))
            end = c + Vector((0, 0, -rr * (0.35 if bare(c, rr) else 0.15)))
            rk = 0.8 if kind == "top" else 1.0
            tube(mb, [st, p1, p2, end], [0.085 * k * rk, 0.062 * k * rk, 0.04 * k * rk, 0.016 if bare(c, rr) else 0.022],
                 seg - 1, 0.45, 3, cap=True)
            limbs.append((p1, p2, end))
            self.segs += [(p1, p2, 0.05 * k), (p2, end, 0.032 * k)]
        if not any(c[2] == "top" for c in anchors):
            # no top clump on a limb: a short leader up the middle into the crown
            tube(mb, [sp - Vector((0, 0, 0.06)), sp + tdir * 0.5, self.Ct + Vector((0, 0, 0.1))], [0.06 * k, 0.045 * k, 0.025], seg - 2, 0.45, 3, cap=True)
        for (c, rr, kind) in outer:
            if (c, rr, kind) in anchors:
                continue
            # a thin branch off the limb nearest in direction, from a point 30-70 % along it
            best = max(limbs, key=lambda Lm: (Lm[2] - sp).normalized().dot((c - sp).normalized()))
            b0 = best[0].lerp(best[1], 0.3 + r.random() * 0.4) if r.random() < 0.6 else best[1].lerp(best[2], 0.2 + r.random() * 0.4)
            end = c + Vector((0, 0, -rr * (0.4 if bare(c, rr) else 0.2)))
            m = b0.lerp(end, 0.5) + Vector((0, 0, 0.04 if kind == "low" else 0.1))
            rad0 = 0.026 * k
            tube(mb, [b0, m, end], [rad0, rad0 * 0.7, 0.01], seg - 3, 0.45, 3, cap=True)
            self.segs.append((b0, end, rad0 * 0.8))
        # a bare clump (round a hero orange) splits into twigs fanning up and out to its leaves
        for (c, rr, kind) in outer:
            if not bare(c, rr):
                continue
            for k2 in range(5):
                a = (k2 + 0.5) / 5 * TAU + r.random() * 0.6
                e = c + Vector((math.cos(a) * rr * 0.75, math.sin(a) * rr * 0.75, (r.random() - 0.2) * rr * 0.5))
                b0 = c + Vector((0, 0, -rr * 0.38))
                tube(mb, [b0, b0.lerp(e, 0.5) + Vector((0, 0, 0.04)), e], [0.014, 0.01, 0.005], 5, 0.45, 2, cap=True)
        self.mb_wood = mb

    # ---- clump bodies + leaves ----
    def keep_core_hero(self, c, rr):
        """hero trees: the clump bodies round the hero orange and on the line of sight from a camera in front of it
        shrink to clear it (returns the body scale, 0: no body), so the medium shots still see rounded clumps there,
        not bare stars of leaves"""
        h, f = self.hero, self.front
        t = max(0.0, min(1.6, (c - h).dot(f)))
        ext = rr * 0.95
        s = min(1.0, ((c - h).length - 0.3) / ext, ((c - (h + f * t)).length - 0.16) / ext)
        return s if s >= 0.4 else 0.0

    def crown(self):
        self.card_centres = []
        n, size = (64, 0.16) if self.hi else (30, 0.26)
        keep = None
        if self.hero is not None:
            self.front = (Vector((self.hero.x, self.hero.y, 0)).normalized() + Vector((0, 0, 0.05))).normalized()
            keep = self.keep_core_hero
        sub = 3 if self.hero is not None else (2 if self.hi else 1)
        self.mb_core, self.mb_cards = clump_crown(self.r, self.clumps, self.Ct, n, size, 0.5, sub, self.card_centres, keep,
                                                  ref=0.5, ns_list=self.ns, hexa=self.hi)

    # ---- a few single oranges hanging just outside the clumps, on the outer and lower sides where they read ----
    def fruit(self):
        r = self.r
        self.fruits = []
        want = (6 + int(r.random() * 4)) if self.hi else (5 + int(r.random() * 3))
        idx = [i for i, c in enumerate(self.clumps) if c[2] in ("mid", "low", "hero")]
        others = [c for c in self.clumps if c[2] != "fill"]
        tries = 0
        while len(self.fruits) < want and tries < 1500:
            tries += 1
            ci = idx[r.randrange(len(idx))]
            c, rr, kind = self.clumps[ci]
            z = -0.62 + r.random() * 0.8
            a = r.random() * TAU
            s = math.sqrt(1 - z * z)
            d = Vector((math.cos(a) * s, math.sin(a) * s, z))
            out = Vector((c.x, c.y, 0)).normalized()
            if Vector((d.x, d.y, 0)).dot(out) < 0.3:
                continue
            sc = FRUIT_SCALE * (1.0 + r.random() * 0.12)
            sp = clump_point(c, rr * 0.9, d, self.ns[ci])
            pos = sp + d * OR * sc * 0.45 - Vector((0, 0, OR * sc * 0.25))
            if any((pos - c2).length < rr2 * 0.9 for (c2, rr2, k2) in others if (c2 - c).length > 1e-6):
                continue           # buried in a neighbouring clump
            if pos.z < 0.9 or any((pos - f[0]).length < 0.8 for f in self.fruits):    # singles, never a pair
                continue
            if self.hero is not None and ((pos - self.hero).length < 0.6 or self.keep_core_hero(c, rr) < 1.0):
                continue
            axis = (UP - d * 0.3 + Vector(((r.random() - 0.5) * 0.2, (r.random() - 0.5) * 0.2, 0))).normalized()
            q = UP.rotation_difference(axis) @ Quaternion(UP, r.random() * TAU)
            colmul = ((1.0 + (r.random() - 0.5) * 0.06), (0.92 + r.random() * 0.18), (0.85 + r.random() * 0.3))
            self.fruits.append((pos, q, sc, colmul))

    def clear_cards_near(self, pts, hero=None, front=None):
        """drop leaves that cut through these points (fruit), and those between the hero orange and a camera looking
        at it from the `front` direction"""
        drop = set()
        axis = [hero + front * (0.05 * i) for i in range(-1, 22)] if hero is not None else []

        def quad_dist(p, cp, ex, ey):
            # distance from p to the leaf (a rectangle centred at cp with half-edges ex, ey)
            rel = p - cp
            a = max(-1.0, min(1.0, rel.dot(ex) / ex.length_squared))
            b = max(-1.0, min(1.0, rel.dot(ey) / ey.length_squared))
            return (rel - ex * a - ey * b).length
        for (cp, fi, ex, ey) in self.card_centres:
            for p, rr in pts:
                if quad_dist(p, cp, ex, ey) < rr:
                    drop.add(fi)
            if fi in drop or hero is None or (cp - hero).length > 2.0:
                continue
            for i, ap in enumerate(axis):
                t = (i - 1) * 0.05      # nothing on the line of sight from a close camera in front of the orange
                if quad_dist(ap, cp, ex, ey) < 0.1 + 0.28 * max(0.0, t):
                    drop.add(fi)
                    break
        if drop:
            mb = self.mb_cards
            dropf = drop | {fi + 1 for fi in drop}
            nf, nuv, ncol, nnor, off = [], [], [], [], 0
            for i, f in enumerate(mb.f):
                k = len(f)
                if i not in dropf:
                    nf.append(f)
                    nuv.extend(mb.uv[off:off + k]); ncol.extend(mb.col[off:off + k]); nnor.extend(mb.nor[off:off + k])
                off += k
            mb.f, mb.uv, mb.col, mb.nor, mb.mi = nf, nuv, ncol, nnor, [0] * len(nf)
            # face indices moved: re-index the remaining leaves
            keep_first = sorted(fi for (_, fi, _, _) in self.card_centres if fi not in drop)
            remap = {fi: 2 * n for n, fi in enumerate(keep_first)}
            self.card_centres = [(cp, remap[fi], ex, ey) for (cp, fi, ex, ey) in self.card_centres if fi not in drop]

    def ice_parts(self, hi, extra_roots=()):
        """shells around every orange + icicles (clump undersides and sides, branches, fruit), as basis + key builders"""
        r = self.r
        shells, skeys = MB(), []
        for i, (pos, q, sc, _) in enumerate(self.fruits):
            m = Matrix.LocRotScale(pos, q, Vector((sc, sc, sc)))
            shell_into(shells, skeys, m, 18 if hi else 10, 10 if hi else 6, i * 13 + 5, 0.009)
        groups = [(MB(), []) for _ in range(3)]
        roots = []

        def add(root, length, rad, g=None):
            if any((root - o).length < 0.07 for o in roots):
                return
            roots.append(root)
            mb, keys = groups[g if g is not None else r.randrange(3)]
            icicle_into(mb, keys, root, length, max(0.0035, rad), ((r.random() - 0.5) * 0.12, (r.random() - 0.5) * 0.12), 6 if hi else 4, 3 if hi else 2)
        for ci, (c, rr, kind) in enumerate(self.clumps):
            if kind == "fill":
                continue
            kb = max(0.5, self.keep_core_hero(c, rr)) if self.hero is not None else 1.0    # shrunk bodies (hero trees)
            nb = int((9 if hi else 4) * (rr / 0.75) ** 2)
            ns_ = int((5 if hi else 2) * (rr / 0.75) ** 2)
            for k in range(nb + ns_):
                bottom = k < nb
                z = -1 + r.random() * 0.55 if bottom else -0.45 + r.random() * 0.6
                a = r.random() * TAU
                s = math.sqrt(max(0.0, 1 - z * z))
                d = Vector((math.cos(a) * s, math.sin(a) * s, z))
                p = clump_point(c, rr * 0.88 * kb, d, self.ns[ci])
                if bottom:
                    L = 0.09 + r.random() ** 1.6 * 0.3
                    add(p, L, L * (0.06 + r.random() * 0.03))
                else:
                    L = 0.04 + r.random() ** 1.5 * 0.12
                    add(p, L, L * (0.07 + r.random() * 0.03))
        for (a, b, rr) in self.segs:
            for k in range(3 if hi else 1):
                p = a.lerp(b, 0.15 + r.random() * 0.7) - Vector((0, 0, rr * 0.8))
                L = 0.05 + r.random() * 0.16
                add(p, L, L * 0.08)
        for (pos, q, sc, _) in self.fruits:
            if r.random() < 0.85:
                add(pos - Vector((0, 0, OR * 0.9 * sc + 0.01)), 0.035 + r.random() * 0.06, 0.005 + r.random() * 0.003, 2)
        for (p, L, rad) in extra_roots:
            add(p, L, rad, r.randrange(3))
        return (shells, skeys), groups


def add_shape_key(o, name, coords):
    if o.data.shape_keys is None:
        o.shape_key_add(name="Basis", from_mix=False)
    k = o.shape_key_add(name=name, from_mix=False)
    k.data.foreach_set("co", [c for p in coords for c in p])
    k.value = 0.0
    return k


# =====================================================================================================================
def build(scene):
    t0 = time.time()
    random.seed(7)
    sc = scene
    sc.render.engine = 'BLENDER_EEVEE'
    G["ice"], G["frost"], G["gfrost"] = value_group("GroveIce", 0.0), value_group("GroveFrost", 0.0), value_group("GroveGroundFrost", 0.08)
    G["haze"] = haze_group()
    if "GroveNight" not in bpy.data.node_groups:      # the night grade value light.py sets per rig (terrain.py shares it)
        value_group("GroveNight", 1.0)
    G["night"] = bpy.data.node_groups["GroveNight"]
    root = bpy.data.collections.new("Grove")
    sc.collection.children.link(root)
    lib = bpy.data.collections.new("GroveLib")  # tree variants, not linked to the scene (instanced)
    M = {
        "bark": mat_bark("GroveBark"),
        "leafF": mat_leaf("GroveLeafF", "F"), "leafN": mat_leaf("GroveLeafN", "N"), "leafB": mat_leaf("GroveLeafB", "plain"),
        "coreF": mat_core("GroveCoreF", True), "coreN": mat_core("GroveCoreN", False), "coreB": mat_foliage("GroveCoreB", "plain", "mass"),
        "orF": mat_orange("GroveOrangeF", True), "orN": mat_orange("GroveOrangeN", False),
        "calyx": mat_plain("GroveCalyx", "#4f8a2a", 0.45),
        "ice": mat_ice("GroveIce"), "icicle": mat_ice("GroveIcicle", 0.95, (0.84, 0.91, 0.98), (0.55, 0.67, 0.8)),
    }
    shell_keys, icicle_keys, shrivel_keys = [], [], []

    def tree_geo(tp, side, hi, extra_roots=()):
        """one tree's geometry builders (tree-local): name -> (builder, shape-key coords or None)"""
        g = {"wood": (tp.mb_wood, None), "core": (tp.mb_core, None), "cards": (tp.mb_cards, None)}
        fm = MB()
        unit = UNIT_HI if hi else UNIT_LO
        for (pos, q, scl, colmul) in tp.fruits:
            add_orange(fm, Matrix.LocRotScale(pos, q, Vector((scl, scl, scl))), unit, CAL, colmul)
        keys = None
        if side == "N":  # frozen fruit shrivels a little: pull each vertex toward its fruit centre with soft lobes
            keys = []
            centres = [f[0] for f in tp.fruits]
            for v in fm.v:
                v = Vector(v)
                c = min(centres, key=lambda cc: (cc - v).length_squared)
                d = v - c
                dn = d.normalized()
                lob = math.sin(dn.dot(Vector((2.3, 1.7, -1.9))) * 2.6) * math.sin(dn.dot(Vector((-1.4, 2.1, 1.3))) * 2.2)
                keys.append(tuple(c + d * (1 - 0.07 - 0.03 * lob)))
        g["fruit"] = (fm, keys)
        if side == "F":
            (smb, skeys), groups = tp.ice_parts(hi, extra_roots)
            g["shells"] = (smb, skeys)
            for gi, (imb, ikeys) in enumerate(groups):
                g[f"icicles{gi}"] = (imb, ikeys)
        return g

    def tree_objects(placed, name, coll, side):
        """join the geometry of placed trees [(geo, matrix)] into one object per part"""
        out = []
        for part in ("wood", "core", "cards", "fruit", "shells", "icicles0", "icicles1", "icicles2"):
            if part not in placed[0][0]:
                continue
            acc, keys = MB(), []
            has_keys = placed[0][0][part][1] is not None
            for geo, Mx in placed:
                mb_append(acc, geo[part][0], Mx, keys if has_keys else None, geo[part][1])
            if not acc.f:
                continue
            me = acc.mesh(f"{name}_{part}", normals=part in ("cards", "core"), cols=part in ("core", "cards", "fruit"))
            mats = {"wood": [M["bark"]], "core": [M["core" + side]], "cards": [M["leaf" + side]], "fruit": [M["or" + side], M["calyx"]]}.get(part, [M["ice"] if part == "shells" else M["icicle"]])
            o = obj(f"{name}_{part}", me, coll, mats)
            out.append(o)
            if part == "fruit" and has_keys:
                shrivel_keys.append(add_shape_key(o, "shrivel", keys))
            elif part == "shells":
                shell_keys.append((add_shape_key(o, "ice", keys), o))
                o.hide_render = True
            elif part.startswith("icicles"):
                icicle_keys.append((add_shape_key(o, "grow", keys), (0.0, 0.18, 0.4)[int(part[-1])], o))
                o.hide_render = True
        return out

    global UNIT_HI, UNIT_LO, CAL
    UNIT_HI, UNIT_LO, CAL = orange_unit(20, 12, 3), orange_unit(10, 7, 5), calyx_unit(1.3)

    # ---- tree variants (collections), instanced over the rows: each tree culls on its own in close shots ----
    variants = {}
    for hi, nv in ((True, 6), (False, 4)):
        for k in range(nv):
            tp = TreeParts(1000 + k * 77 + (0 if hi else 500), hi, shape=("round", "flat", "lop")[k % 3])
            for side in ("F", "N"):
                c = bpy.data.collections.new(f"Tree{side}{'H' if hi else 'L'}{k}")
                lib.children.link(c)
                tree_objects([(tree_geo(tp, side, hi), Matrix.Identity(4))], c.name, c, side)
                variants.setdefault((side, hi), []).append(c)
    trees = []
    rr = random.Random(42)
    insts = bpy.data.collections.new("GroveTrees")
    root.children.link(insts)
    for side, rows in (("F", ROWS_F), ("N", ROWS_N)):
        for x in rows:
            for y in TREES_Y:
                trees.append(((x, y, 0.0), side == "F"))
                if (x, y) in ((HERO_TREE[0], HERO_TREE[1]), (NEIGH_TREE[0], NEIGH_TREE[1])):
                    continue
                hi = abs(x) <= 10 and y <= 20 or (abs(x) <= 22 and y <= -4)
                far = abs(x) >= 22 or y >= 26
                u = rr.random()
                if far and u < 0.05:
                    continue                                   # an odd gap in the far rows
                vs = variants[(side, hi)]
                e = bpy.data.objects.new(f"tree_{x}_{y}", None)
                e.instance_type = 'COLLECTION'
                e.instance_collection = vs[rr.randrange(len(vs))]
                # planted by hand, not by ruler: trunk +-0.3 m off the grid, size +-14 %, a slight lean, an odd young tree
                e.location = (x + (rr.random() - 0.5) * 0.6, y + (rr.random() - 0.5) * 0.6, 0)
                e.rotation_euler = ((rr.random() - 0.5) * 0.1, (rr.random() - 0.5) * 0.1, rr.random() * TAU)
                s_ = (0.62 + rr.random() * 0.14) if far and u > 0.92 else (0.88 + rr.random() * 0.26)
                e.scale = (s_ * (0.94 + rr.random() * 0.12), s_ * (0.94 + rr.random() * 0.12), s_ * (0.9 + rr.random() * 0.2))
                insts.objects.link(e)

    # ---- the two hero trees (unique) with modelled leaves round their hero oranges ----
    for side, tpos, opos, seed in (("F", HERO_TREE, HERO_ORANGE, 4242), ("N", NEIGH_TREE, NEIGH_ORANGE, 4343)):
        local = Vector(opos) - Vector(tpos)
        tp = TreeParts(seed, True, 3.9, 3.9, hero=local)
        front = Vector((local.x, local.y, 0)).normalized()
        tp.clear_cards_near([(local, 0.13)] + [(f[0], 0.1) for f in tp.fruits], local, (front + Vector((0, 0, 0.05))).normalized())
        hc = bpy.data.collections.new(f"HeroTree{side}")
        root.children.link(hc)
        leaves, extra = hero_leaves(local, front, seed)
        objs = tree_objects([(tree_geo(tp, side, True, extra if side == "F" else ()), Matrix.Identity(4))], f"HeroTree{side}", hc, side)
        lv = obj(f"HeroLeaves{side}", leaves.mesh(f"HeroLeaves{side}"), hc, [hero_leaf_mat(M, side)])
        objs.append(lv)
        for o in objs:
            o.location = tpos

    # ---- the hero oranges and the hero ice shell ----
    # tree fruit casts no shadow (cheap); the two hero oranges do
    for k in ("orF", "orN", "calyx"):
        M[k + "_hero"] = M[k].copy()
        M[k + "_hero"].name = M[k].name + "Hero"
        M[k].shadow_method = 'NONE'
    hero = hero_orange("HeroOrange", HERO_ORANGE, M["orF_hero"], M["calyx_hero"], root, 11)
    neigh = hero_orange("NeighOrange", NEIGH_ORANGE, M["orN_hero"], M["calyx_hero"], root, 12)
    neigh_keys = []
    hi_ice = hero_shell(HERO_ORANGE, M, root)

    import terrain
    terrain.build(sc, root)   # ground, grass tufts, horizon hills, fence line, sky (terrain.py)
    build_house(root, HOUSE_F, dict(siding=(0.95, 0.9, 0.8), roof=(0.78, 0.8, 0.8), door="#2f5a3c", ceil="#a8d4dc", seed=3))
    build_house(root, HOUSE_N, dict(siding=(0.95, 0.82, 0.5), roof=(0.72, 0.5, 0.4), door="#8a2f28", ceil="#b4dce4", seed=9))
    build_back(root, M)

    state = {"ice": 0.0, "crack": 0.0, "frost": 0.0}
    gval = lambda k: G[k].nodes["value"].outputs[0]

    def ground_frost():
        gval("gfrost").default_value = 0.08 + max(0.32 * state["frost"], 0.18 * state["ice"])

    def set_ice(u):
        u = clamp01(float(u))
        state["ice"] = u
        gval("ice").default_value = u
        show = u > 0.002
        for k, ob in shell_keys:
            k.value = u
            ob.hide_render = not show
        for k, on, ob in icicle_keys:
            k.value = sstep(on, on + 0.5, u)
            ob.hide_render = not (show and k.value > 0.001)
        hi_ice["apply"](state)
        ground_frost()

    def set_frost(u):
        u = clamp01(float(u))
        state["frost"] = u
        gval("frost").default_value = u
        for k in shrivel_keys:
            k.value = u
        ground_frost()

    def crack(u):
        state["crack"] = clamp01(float(u))
        hi_ice["apply"](state)

    set_ice(0.0)
    set_frost(0.0)
    crack(0.0)
    print(f"[grove] built in {time.time() - t0:.1f} s: {len(trees)} trees")
    return {"set_ice": set_ice, "set_frost": set_frost, "crack": crack, "hero": hero, "hero_ice": hi_ice["root"], "neigh_hero": neigh,
            "trees": trees, "root": root}


# =====================================================================================================================
def leaf_mesh_into(mb, L, W, p, d, up, fold, droop, col=(1, 1, 1)):
    """a modelled citrus leaf (uv: the single-leaf texture), base at p, axis d, upper face toward up"""
    z = d.normalized()
    y = (up - z * up.dot(z)).normalized()
    x = y.cross(z)
    nS, nT = 8, 4
    idx = []
    for i in range(nS + 1):
        s = i / nS
        w = W * 0.5 * math.sin(math.pi * s ** 0.8) ** 0.85
        row = []
        for j in range(nT + 1):
            t = j / nT * 2 - 1
            q = p + x * (t * w) + y * (fold * abs(t) * w - droop * s * s * L) + z * (s * L)
            row.append((mb.add(q), (t * 0.5 + 0.5, s), mb.add(q)))   # front and back sides get their own vertices
        idx.append(row)                                                # (shared ones cancel the smooth normals: foil)
    for i in range(nS):
        for j in range(nT):
            a, b, c, e = idx[i][j], idx[i][j + 1], idx[i + 1][j], idx[i + 1][j + 1]
            mb.face((a[0], b[0], e[0], c[0]), [a[1], b[1], e[1], c[1]], [col] * 4)
            mb.face((c[2], e[2], b[2], a[2]), [c[1], e[1], b[1], a[1]], [col] * 4)


def hero_leaves(local, front, seed):
    """the hero orange's own clean leaves: two at the stem cap (one each side, angled back and out, never in front of
    it) and a few along the twig behind it, plus icicle roots at the leaf tips; returns the mesh builder and the roots"""
    r = random.Random(seed)
    mb = MB()
    extra = []
    side = Vector((-front.y, front.x, 0))
    top = local + Vector((0, 0, OR * 0.9 * 1.06 + 0.012))
    back = -front
    specs = [(top + side * 0.008, (side * 0.85 + back * 0.35 + Vector((0, 0, 0.12))), 0.1),
             (top - side * 0.008 + back * 0.01, (-side * 0.8 + back * 0.5 + Vector((0, 0, 0.3))), 0.088)]
    # a few more along the twig (it rises up and back from the stem)
    tw = [top + Vector((0, 0, 0.05)) + back * 0.04, top + Vector((0, 0, 0.13)) + back * 0.12, top + Vector((0, 0, 0.2)) + back * 0.22]
    for i, p in enumerate(tw):
        for sgn in (1, -1):
            if r.random() < 0.25:
                continue
            specs.append((p, side * sgn * 0.8 + back * (0.3 + r.random() * 0.4) + Vector((0, 0, -0.1 + r.random() * 0.4)), 0.085 + r.random() * 0.025))
    for (p, d, Ln) in specs:
        d = d.normalized()
        upv = (Vector((0, 0, 1)) + front * 0.35).normalized()
        v = 0.85 + r.random() * 0.2
        leaf_mesh_into(mb, Ln, Ln * 0.44, p, d, upv, 0.18 + r.random() * 0.1, 0.16, (v, v, v))
        if d.z < 0.2 and r.random() < 0.7:
            extra.append((p + d * Ln * 0.95 - Vector((0, 0, 0.015)), 0.025 + r.random() * 0.05, 0.004))
    return mb, extra


def hero_leaf_mat(M, side):
    """the hero orange's leaves: one clean painted leaf (tex/leaf_soft_diff.png), matte, the foliage's night re-tint;
    glazed (clear coat) by GroveIce on the farmer's, frost-burnt and rimed by GroveFrost on the neighbour's"""
    m = bpy.data.materials.new(f"GroveHeroLeaf{side}")
    m.use_backface_culling = True
    m.shadow_method = 'NONE'   # keep the hero orange in the light
    nt = node_tree(m)
    uv = N(nt, "ShaderNodeUVMap", -1200, 0)
    d = N(nt, "ShaderNodeTexImage", -1000, 200)
    d.image = image(os.path.join(TEX, "leaf_soft_diff.png"))
    L(nt, uv.outputs[0], d.inputs[0])
    vc = N(nt, "ShaderNodeVertexColor", -1000, 450, layer_name="col")
    col = mixrgb(nt, 1.0, d.outputs[0], vc.outputs[0], 'MULTIPLY', -700, 300)
    col = mixrgb(nt, 1.0, col, (1.12, 1.12, 1.0, 1.0), 'MULTIPLY', -600, 300)
    up = world_up(nt)
    col = night_shift(nt, col, up, x=-500, y=1300)
    if side == "F":
        ice = grp(nt, "ice", -900, 650).outputs[0]
        icy = mixrgb(nt, 1.0, col, (0.12, 0.16, 0.22, 1.0), 'SCREEN', -450, 400)
        col = mixrgb(nt, math_n(nt, 'MULTIPLY', ice, 0.45, x=-450, y=650), col, icy, 'MIX', -250, 350)
        p = principled(nt, Base_Color=col, Roughness=0.75, Coat_Weight=math_n(nt, 'MULTIPLY', ice, 1.0, x=-250, y=-50), Coat_Roughness=0.06)
        p.inputs["Specular IOR Level"].default_value = 0.1
    else:
        fr = grp(nt, "frost", -900, 650).outputs[0]
        bw = N(nt, "ShaderNodeRGBToBW", -600, 500)
        L(nt, col, bw.inputs[0])
        dead = mixrgb(nt, 1.0, bw.outputs[0], (0.55, 0.46, 0.24, 1.0), 'MULTIPLY', -450, 500)
        c1 = mixrgb(nt, math_n(nt, 'MULTIPLY', fr, 0.8, x=-450, y=700), col, dead, 'MIX', -300, 400)
        rime = math_n(nt, 'MULTIPLY', fr, math_n(nt, 'MULTIPLY', N_sm(nt, 0.2, 0.9, up), 0.4, x=-450, y=850), x=-300, y=850)
        col = mixrgb(nt, rime, c1, (0.7, 0.75, 0.82, 1.0), 'MIX', -150, 400)
        p = principled(nt, Base_Color=col, Roughness=math_n(nt, 'MULTIPLY_ADD', fr, 0.2, 0.75, x=-250, y=100))
        p.inputs["Specular IOR Level"].default_value = 0.1
    L(nt, mixrgb(nt, 1.0, col, math_n(nt, 'MULTIPLY', grp(nt, "night", -400, -500).outputs[0], NIGHT_LIFT, x=-250, y=-500), 'MULTIPLY', -100, -450),
      p.inputs["Emission Color"])          # the foliage's night self-lift (see mat_foliage)
    p.inputs["Emission Strength"].default_value = 1.0
    finish(nt, p.outputs[0])
    return m


def hero_orange(name, pos, mat, cal_mat, coll, seed):
    """the hero orange (high resolution), origin at its centre: Rick's hero-prop orange (a clean squashed sphere, navel,
    green star cap) on a short green stalk that turns into a thin bark twig rising up and back into the crown"""
    mb = MB()
    unit = orange_unit(64, 40, seed, 0.006)
    tilt = UP.rotation_difference(Vector((-0.12, 0.1, 1)).normalized())
    add_orange(mb, Matrix.LocRotScale(Vector(), tilt, Vector((1.06, 1.06, 1.06))), unit, calyx_unit(1.45), (1.0, 1.0, 1.0))
    o = obj(name, mb.mesh(name), coll, [mat, cal_mat], pos)
    tw = MB()
    top = tilt @ Vector((0, 0, OR * 0.9 * 1.06 + 0.008))
    tx = HERO_TREE[0] if pos[0] < 0 else NEIGH_TREE[0]
    back = Vector((tx - pos[0], HERO_TREE[1] - pos[1], 0)).normalized()
    stalk = [top, top + Vector((0, 0, 0.012)) + back * 0.003, top + Vector((0, 0, 0.026)) + back * 0.01]
    tube(tw, stalk, [0.0034, 0.003, 0.0032], 8, 0.3, 3)
    twig = [stalk[-1], stalk[-1] + Vector((0, 0, 0.06)) + back * 0.05, stalk[-1] + Vector((0, 0, 0.14)) + back * 0.14,
            stalk[-1] + Vector((0, 0, 0.22)) + back * 0.26, stalk[-1] + Vector((0, 0, 0.27)) + back * 0.42]
    tb = MB()
    tube(tb, twig, [0.0034, 0.0045, 0.006, 0.008, 0.011], 8, 0.3, 4)
    twm = bpy.data.materials.get("GroveTwig") or mat_plain("GroveTwig", "#4d6b1e", 1.0, spec=0.1)
    obj(name + "_twig", tw.mesh(name + "_twig", cols=False), coll, [twm], pos)
    bark = bpy.data.materials.get("GroveBark") or twm
    obj(name + "_branch", tb.mesh(name + "_branch", cols=False), coll, [bark], pos)
    return o


def hero_shell(pos, M, coll):
    """the hero orange's ice shell: a smooth whole shell (crack = 0) and five curved shards with real thickness;
    a drip icicle under the fruit rides on the bottom shard"""
    HR, HT = 0.0448, 0.0085
    ns = Vector((5.0, 1.0, 2.0))

    def deform(d, rad):
        k = 1 + 0.1 * fbm(d * 2.3 + ns, 2) * (rad - HR) / HT
        p = Vector((d.x * rad * k, d.y * rad * k, d.z * rad * 0.93 * k))
        p.z -= 0.022 * max(-d.z, 0) ** 5 * (rad - HR) / HT
        return p
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
    dirs = [v.co.normalized() for v in bm.verts]
    tris = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    rootE = bpy.data.objects.new("HeroIce", None)
    rootE.location = pos
    coll.objects.link(rootE)
    outer = [deform(d, HR + HT) for d in dirs]
    inner = [deform(d, HR) for d in dirs]
    me = mk_mesh("HeroIceWhole", [tuple(p) for p in outer], tris)
    whole = obj("HeroIceWhole", me, coll, [M["ice"]])
    whole.parent = rootE
    # shards: nearest of 5 seed directions, warped by noise so the cracks wander
    r = random.Random(31)
    seeds = [Vector((0.15, 0.1, 1)).normalized()]
    for i in range(1, 5):
        a = i / 4 * TAU + r.random() * 0.4
        seeds.append(Vector((math.cos(a), math.sin(a), -0.28 + r.random() * 0.2)).normalized())
    reg = []
    for t in tris:
        c = (dirs[t[0]] + dirs[t[1]] + dirs[t[2]]).normalized()
        best = max(range(5), key=lambda k: c.dot(seeds[k]) + 0.3 * fbm(c * 3.1 + Vector((k * 7, 0, 0)), 2))
        reg.append(best)
    edges = {}
    for ti, t in enumerate(tris):
        for e in range(3):
            a, b = t[e], t[(e + 1) % 3]
            edges.setdefault((min(a, b), max(a, b)), []).append(ti)
    shards = []
    for k in range(5):
        v, f, sm = [], [], []
        vo, vi = {}, {}   # shared (smooth) outer and inner vertices of this shard

        def vid(mp, i, src):
            if i not in mp:
                mp[i] = len(v)
                v.append(src[i])
            return mp[i]
        for ti, t in enumerate(tris):
            if reg[ti] != k:
                continue
            f.append((vid(vo, t[0], outer), vid(vo, t[1], outer), vid(vo, t[2], outer)))
            f.append((vid(vi, t[0], inner), vid(vi, t[2], inner), vid(vi, t[1], inner)))
            sm += [True, True]
            for e in range(3):
                i0, i1 = t[e], t[(e + 1) % 3]
                other = [o for o in edges[(min(i0, i1), max(i0, i1))] if o != ti]
                if other and reg[other[0]] == k:
                    continue
                b = len(v)
                v += [outer[i0], inner[i0], inner[i1], outer[i1]]
                f.append((b, b + 1, b + 2, b + 3))
                sm.append(False)
        cen = sum(v, Vector()) / len(v)
        me = mk_mesh(f"HeroIceShard{k}", [tuple(p - cen) for p in v], f)
        me.polygons.foreach_set("use_smooth", sm)
        o = obj(f"HeroIceShard{k}", me, coll, [M["ice"]])
        o.parent = rootE
        shards.append((o, cen, r.random()))
    # the drip icicle under the fruit
    dmb, dkeys = MB(), []
    droot = deform(Vector((0, 0, -1)), HR + HT) + Vector((0, 0, 0.004))
    icicle_into(dmb, dkeys, Vector(), 0.085, 0.0068, (0.03, -0.02), 8, 5)
    drip = obj("HeroIceDrip", mk_mesh("HeroIceDrip", [tuple(p) for p in dkeys], dmb.f), coll, [M["icicle"]])
    drip.parent = rootE
    bottom = min(range(5), key=lambda k: shards[k][1].z)

    def apply(st):
        iu, cu = st["ice"], st["crack"]
        show = iu > 0.002
        s = (HR + HT * iu ** 0.75) / (HR + HT)
        whole.hide_render = not (show and cu <= 0.001)
        whole.scale = (s, s, s)
        gap = 0.0016 * sstep(0, 0.12, cu)
        for k, (o, cen, sd) in enumerate(shards):
            d = cen.normalized()
            delay = 0.0 if k == 0 else 0.03 + ((k * 0.37 + sd * 0.5) % 0.2)
            t = clamp01((cu - 0.14 - delay) / 0.62)
            te = 1 - (1 - t) * (1 - t)
            loc = cen * s + d * (gap + 0.035 * te)
            loc.z -= 0.5 * 9.8 * (t * 0.64) ** 2
            ax = UP.cross(d)
            ax = ax.normalized() if ax.length > 1e-6 else Vector((1, 0, 0))
            q = Quaternion(ax, (1.6 + sd) * t * t + 0.4 * te) @ Quaternion(UP, sd * 3 * t)
            o.location = loc
            o.rotation_mode = 'QUATERNION'
            o.rotation_quaternion = q
            o.scale = (s, s, s)
            o.hide_render = not (show and cu > 0.001 and pos[2] + loc.z > 0.04)
            if k == bottom:
                drip.rotation_mode = 'QUATERNION'
                drip.rotation_quaternion = q
                drip.location = loc + q @ ((droot - cen) * s)
                g = sstep(0.25, 1.0, iu)
                drip.scale = (s * max(g, 0.01), s * max(g, 0.01), s * max(g, 0.01))
                drip.hide_render = not (show and iu > 0.25 and (cu <= 0.001 or not o.hide_render))
    return {"root": rootE, "apply": apply, "whole": whole, "shards": shards, "drip": drip}


# =====================================================================================================================
def build_ground(root):
    """the near ground and the horizon ring (terrain.py)"""
    import terrain
    o = terrain.build_near_ground(root)
    terrain.build_horizon(root)
    return o


def build_fence(root):
    """the wire fence on x = 0 (terrain.py)"""
    import terrain
    return terrain.build_fence(root)


def box_into(mb, w, d, h, m, tile=1.0, mode="nat", col=(1, 1, 1), mi=0):
    """box (w along x, d along y, h along z, bottom at z = 0) transformed by matrix m; UVs in metres / tile.
    mode: "nat", "long" (v along the longest axis), "horiz" (v along each side face's horizontal axis)"""
    hx, hy = w / 2, d / 2
    P = [Vector((x, y, z)) for z in (0, h) for y in (-hy, hy) for x in (-hx, hx)]
    faces = [((0, 2, 3, 1), 'z'), ((4, 5, 7, 6), 'z'), ((0, 1, 5, 4), 'y'), ((2, 6, 7, 3), 'y'), ((0, 4, 6, 2), 'x'), ((1, 3, 7, 5), 'x')]
    long = 'x' if w >= d and w >= h else 'y' if d >= h else 'z'
    for idx, n in faces:
        uvs = []
        for i in idx:
            p = P[i]
            if n == 'z':
                a, b, ax = p.x, p.y, 'x'
            elif n == 'y':
                a, b, ax = p.x, p.z, 'x'
            else:
                a, b, ax = p.y, p.z, 'y'
            if mode == "long" and ax == long:
                a, b = b, a
            if mode == "horiz" and n != 'z':
                a, b = b, a
            uvs.append((a / tile, b / tile))
        vi = [mb.add(m @ P[i]) for i in idx]
        mb.face(vi, uvs, [col] * 4, mi=mi)


def build_house(root, at_, o):
    """a single-storey farmhouse facing the lane (+Y): board siding, tin gable roof, porch with posts and rail,
    lit windows, a porch lamp (warm point light), chimney, bench and pots"""
    x0, y0 = at_[0], at_[1]
    W, D, fy, wh, rise, ov = 11.5, 8.0, 0.6, 2.75, 2.1, 0.45
    siding = mat_photo(f"GroveSiding{o['seed']}", "white_planks_clean", o["siding"], 1.2, 0.6, nstr=0.7)
    roofm = mat_photo(f"GroveRoof{o['seed']}", "worn_corrugated_iron", o["roof"], 1.0, None, 0.35)
    deckm = mat_photo(f"GroveDeck{o['seed']}", "rough_wood", (0.72, 0.62, 0.52), 0.8)
    trim = mat_plain(f"GroveTrim{o['seed']}", "#f6f2ea", 0.55)
    dark = mat_plain(f"GroveSkirt{o['seed']}", "#3a3632", 0.9)
    T = lambda x, y, z, rz=0.0, rx=0.0: Matrix.Translation((x0 + x, y0 + y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')
    walls, trimb, deck, roof, skirt = MB(), MB(), MB(), MB(), MB()
    box_into(walls, W, 0.16, wh, T(0, D / 2 - 0.08, fy), 1.2, "horiz")
    box_into(walls, W, 0.16, wh, T(0, -D / 2 + 0.08, fy), 1.2, "horiz")
    box_into(walls, 0.16, D - 0.32, wh, T(-W / 2 + 0.08, 0, fy), 1.2, "horiz")
    box_into(walls, 0.16, D - 0.32, wh, T(W / 2 - 0.08, 0, fy), 1.2, "horiz")
    for s in (-1, 1):  # gable triangles
        b = len(walls.v)
        pts = [Vector((x0 + s * (W / 2 - 0.02), y0 + yy, fy + wh + zz)) for yy, zz in ((-D / 2, 0), (D / 2, 0), (0, rise))]
        for p in pts:
            walls.add(p)
        walls.face((b, b + 1, b + 2) if s > 0 else (b + 2, b + 1, b), [((p.z - fy - wh) / 1.2, (p.y - y0) / 1.2) for p in (pts if s > 0 else pts[::-1])])
    box_into(skirt, W - 0.1, D - 0.1, fy, T(0, 0, 0))
    ang = math.atan2(rise, D / 2)
    sl = (D / 2 + ov) / math.cos(ang)
    for s in (-1, 1):
        m = Matrix.Translation((x0, y0 + s * (D / 2 + ov) / 2, fy + wh + rise / 2 - ov * math.tan(ang) / 2 + 0.03)) @ Matrix.Rotation(-s * ang, 4, 'X')
        box_into(roof, W + 0.9, sl, 0.05, m @ Matrix.Translation((0, 0, -0.025)), 1.0)
    box_into(trimb, W + 0.95, 0.22, 0.12, T(0, 0, fy + wh + rise - 0.05))
    for s in (-1, 1):
        box_into(trimb, W + 0.9, 0.05, 0.16, T(0, s * (D / 2 + ov - 0.02), fy + wh - ov * math.tan(ang) - 0.12))
        for s2 in (-1, 1):
            box_into(trimb, 0.18, 0.18, wh, T(s * (W / 2 - 0.02), s2 * (D / 2 - 0.02), fy))
    # porch on the lane side (+Y)
    pd = 2.5
    fz = D / 2 + 0.005
    box_into(deck, W, pd, 0.12, T(0, D / 2 + pd / 2, fy - 0.12), 0.8, "long")
    for i in range(3):
        box_into(deck, 2.0, 0.34, 0.2, T(0, D / 2 + pd + 0.17 + (2 - i) * 0.3, (fy - 0.12) * i / 3), 0.8, "long")
    ph = 2.5
    for i in range(5):
        box_into(trimb, 0.14, 0.14, ph, T(-W / 2 + 0.25 + i * (W - 0.5) / 4, D / 2 + pd - 0.15, fy))
    pa = math.atan2(0.45, pd + 0.4)
    box_into(roof, W + 0.4, (pd + 0.4) / math.cos(pa), 0.05, T(0, D / 2 + (pd + 0.4) / 2 - 0.1, fy + ph + 0.27, 0, -pa), 1.0)
    ceil = MB()
    box_into(ceil, W, pd + 0.3, 0.03, T(0, D / 2 + pd / 2, fy + ph + 0.12))
    box_into(trimb, W, 0.12, 0.18, T(0, D / 2 + pd - 0.15, fy + ph - 0.05))
    for s in (-1, 1):
        xa, xb = s * 1.15, s * (W / 2 - 0.25)
        Lr, cx = abs(xb - xa), (xa + xb) / 2
        box_into(trimb, Lr, 0.09, 0.07, T(cx, D / 2 + pd - 0.15, fy + 0.86))
        box_into(trimb, Lr, 0.07, 0.06, T(cx, D / 2 + pd - 0.15, fy + 0.1))
        bb = 0.14
        while bb < Lr - 0.05:
            box_into(trimb, 0.045, 0.045, 0.72, T(xa + s * bb, D / 2 + pd - 0.15, fy + 0.14))
            bb += 0.16
    # door, lit windows
    box_into(trimb, 1.25, 0.06, 2.3, T(0, fz + 0.02, fy))
    door = MB()
    box_into(door, 0.98, 0.05, 2.1, T(0, fz + 0.05, fy))
    lit = bpy.data.materials.new(f"GroveWindow{o['seed']}")
    nt = node_tree(lit)
    wimg = window_image(o["seed"])
    ti = N(nt, "ShaderNodeTexImage", -400, 0)
    ti.image = wimg
    em = N(nt, "ShaderNodeEmission", -100, 0, i_Strength=2.2)
    L(nt, ti.outputs[0], em.inputs[0])
    finish(nt, em.outputs[0])
    glass = mat_plain(f"GroveGlass{o['seed']}", "#28323e", 0.06, 0.6)
    panes, dpanes = MB(), MB()
    wins = [(wx, fz, 0.0, True) for wx in (-3.9, -2.1, 2.1, 3.9)]
    for s in (-1, 1):
        for wy in (-1.6, 1.6):
            wins.append((s * (W / 2 + 0.005), wy, -s * math.pi / 2, wy > 0 or s < 0))
    for (wx, wy, rz, on) in wins:
        M4 = Matrix.Translation((x0 + wx, y0 + wy, fy + 0.85)) @ Matrix.Rotation(rz, 4, 'Z')
        mb = panes if on else dpanes
        b = len(mb.v)
        for p in ((-0.5, 0.012, 0), (0.5, 0.012, 0), (0.5, 0.012, 1.4), (-0.5, 0.012, 1.4)):
            mb.add(M4 @ Vector(p))
        mb.face((b, b + 1, b + 2, b + 3), [(0, 0), (1, 0), (1, 1), (0, 1)])
        for (dx, z, w, h) in ((0, -0.07, 1.18, 0.09), (0, 1.4, 1.18, 0.09), (-0.55, 0, 0.08, 1.4), (0.55, 0, 0.08, 1.4), (0, 0, 0.04, 1.4), (0, 0.68, 1.0, 0.04)):
            box_into(trimb, w, 0.06, h, M4 @ Matrix.Translation((dx, 0.03, z)))
        box_into(trimb, 1.3, 0.16, 0.06, M4 @ Matrix.Translation((0, 0.08, -0.09)))
    tran = MB()
    M4 = T(0, fz + 0.065, fy + 2.12)
    b = len(tran.v)
    for p in ((-0.45, 0, 0), (0.45, 0, 0), (0.45, 0, 0.2), (-0.45, 0, 0.2)):
        tran.add(M4 @ Vector(p))
    tran.face((b, b + 1, b + 2, b + 3), [(0, 0.4), (1, 0.4), (1, 0.6), (0, 0.6)])
    ch = MB()
    box_into(ch, 0.7, 0.7, 3.2, T(W / 2 - 1.6, -1.4, fy + wh + 0.2))
    box_into(ch, 0.82, 0.82, 0.12, T(W / 2 - 1.6, -1.4, fy + wh + 3.4))
    lampm = mat_plain(f"GroveLamp{o['seed']}", "#ffe2a8", 0.3, emit="#ffc070", estr=6.0)
    lamp = MB()
    box_into(lamp, 0.16, 0.16, 0.26, T(0.85, fz + 0.12, fy + 1.85))
    box_into(trimb, 0.2, 0.2, 0.05, T(0.85, fz + 0.12, fy + 2.11))
    bench = MB()
    box_into(bench, 1.6, 0.45, 0.06, T(-3.0, fz + 0.45, fy + 0.42), 0.8, "long")
    box_into(bench, 1.6, 0.06, 0.45, T(-3.0, fz + 0.22, fy + 0.45), 0.8, "long")
    for s in (-1, 1):
        box_into(bench, 0.06, 0.4, 0.42, T(-3.0 + s * 0.72, fz + 0.45, fy))
    pots = MB()
    for px in (-1.4, 1.4):
        box_into(pots, 0.34, 0.34, 0.36, T(px, D / 2 + pd - 0.45, fy))
    nm = f"House{o['seed']}"
    for mb, mat, sfx, sm in ((walls, siding, "walls", False), (trimb, trim, "trim", False), (deck, deckm, "deck", False), (roof, roofm, "roof", False),
                              (skirt, dark, "skirt", False), (ceil, mat_plain(f"GroveCeil{o['seed']}", o["ceil"], 0.7), "ceil", False),
                              (door, mat_plain(f"GroveDoor{o['seed']}", o["door"], 0.45), "door", False), (panes, lit, "lit", False), (dpanes, glass, "glass", False),
                              (tran, lit, "transom", False), (ch, mat_plain(f"GroveChimney{o['seed']}", "#8a4a36", 0.85), "chimney", False), (lamp, lampm, "lamp", False),
                              (bench, deckm, "bench", False), (pots, mat_plain(f"GrovePots{o['seed']}", "#a8563a", 0.8), "pots", False)):
        if mb.f:
            obj(f"{nm}_{sfx}", mb.mesh(f"{nm}_{sfx}", cols=False, smooth=sm), root, [mat])
    ld = bpy.data.lights.new(f"{nm}_porchlamp", 'POINT')
    ld.energy = 120.0
    ld.color = (1.0, 0.72, 0.42)
    ld.shadow_soft_size = 0.15
    ld.use_shadow = False
    ld.use_custom_distance = True
    ld.cutoff_distance = 18.0
    lo = bpy.data.objects.new(f"{nm}_porchlamp", ld)
    lo.location = (x0 + 0.85, y0 + fz + 0.6, fy + 1.95)
    root.objects.link(lo)


def window_image(seed):
    """a warm lit window interior: glow, a picture on the back wall, curtains (painted into a Blender image)"""
    W, H = 96, 128
    im = bpy.data.images.new(f"GroveWindowImg{seed}", W, H)
    r = random.Random(seed)
    px = [0.0] * (W * H * 4)
    cx = 0.5 + (r.random() - 0.5) * 0.3
    for j in range(H):
        v = j / (H - 1)
        for i in range(W):
            u = i / (W - 1)
            top = (1.0, 0.82, 0.5)
            bot = (0.85, 0.45, 0.18)
            c = [top[k] * v + bot[k] * (1 - v) for k in range(3)]
            g = math.exp(-(((u - cx) / 0.35) ** 2 + ((v - 0.65) / 0.3) ** 2))
            c = [min(1.0, c[k] + g * (0.35, 0.3, 0.2)[k]) for k in range(3)]
            if 0.35 < u < 0.62 and 0.58 < v < 0.78:
                c = [c[k] * 0.88 for k in range(3)]
            if u < 0.24 or u > 0.76:
                f = 0.75 + 0.25 * math.sin(u * 60)
                c = [0.75 * f, 0.26 * f, 0.15 * f]
            if v > 0.93:
                c = [0.7, 0.25, 0.15]
            k = (j * W + i) * 4
            px[k:k + 4] = [c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1.0]
    im.pixels = px
    im.pack()
    return im


def build_back(root, M):
    """windbreaks behind the groves, treelines at the sides and behind the houses, shade oaks, a barn, a water tower,
    utility poles along the lane: low-detail trees instanced from a few variants"""
    lib = bpy.data.collections.get("GroveLib")
    leafm = M["leafB"]
    for k in ("leafB", "coreB"):
        M[k].shadow_method = 'NONE'
    bvars = []
    for k, (kind, seed) in enumerate((("pine", 11), ("pine", 12), ("round", 13), ("round", 14), ("oak", 15), ("oak", 16))):
        r = random.Random(seed)
        clumps = []
        # clumps over a dome: "pine" = a tall narrow windbreak tree, "round" = a broadleaf, "oak" = a wide shade tree
        top = {"pine": 12 + r.random() * 2.5, "round": 9 + r.random() * 3, "oak": 10 + r.random() * 3}[kind]
        base = {"pine": 2.0, "round": 1.6, "oak": 2.8}[kind]
        Rh = {"pine": 3.7 + r.random() * 0.5, "round": 3.8 + r.random() * 0.8, "oak": 6.0 + r.random() * 1.2}[kind]
        n = {"pine": 12, "round": 10, "oak": 13}[kind]
        rs = {"pine": 1.05, "round": 1.0, "oak": 1.25}[kind]     # windbreak: a tall lumpy oval, not a stack of balls
        Hc = (top - base) / 2
        C = Vector((0, 0, base + Hc))
        for d in fib_dirs(n, seed):
            if d.z < -0.45:
                d = Vector((d.x, d.y, -d.z * 0.5))
            rr = (1.6 + r.random() * 0.5) * rs
            clumps.append((C + Vector((d.x * (Rh - rr * 0.8), d.y * (Rh - rr * 0.8), d.z * (Hc - rr * 0.7))), rr, "c"))
        clumps.append((C, min(Rh, Hc) * 0.6, "fill"))
        c = bpy.data.collections.new(f"BackTree{k}")
        lib.children.link(c)
        # (trees: many smaller leaf sprays, ~0.75 m, so the big crowns keep Rick's leafy clump edges, not giant leaves)
        core, cards = clump_crown(r, clumps, Vector((0, 0, (base + top) / 2)), 14, 0.9, 0.4, 2, hexa=False)
        obj(f"BackTree{k}_core", core.mesh(f"BackTree{k}_core", normals=True), c, [M["coreB"]])
        obj(f"BackTree{k}_cards", cards.mesh(f"BackTree{k}_cards", normals=True), c, [leafm])
        wd = MB()
        tw = 0.22 if kind == "pine" else 0.42 if kind == "oak" else 0.26
        tube(wd, [Vector((0, 0, -0.2)), Vector(((r.random() - 0.5) * 0.3, (r.random() - 0.5) * 0.3, base * 0.5)), Vector((0, 0, base + (top - base) * 0.45))], [tw * 1.2, tw, tw * 0.6], 7, 0.9, 1)
        for (cc, rr, kd) in clumps:
            if kd == "c" and cc.z < base + (top - base) * 0.7:
                st = Vector((0, 0, min(cc.z - rr * 0.3, base + (top - base) * 0.4)))
                tube(wd, [st, st.lerp(cc, 0.5) + Vector((0, 0, 0.3)), cc], [tw * 0.45, tw * 0.3, tw * 0.15], 5, 0.9, 1)
        obj(f"BackTree{k}_wood", wd.mesh(f"BackTree{k}_wood", cols=False), c, [M["bark"]])
        bvars.append((kind, c))
    bc = bpy.data.collections.new("GroveBackground")
    root.children.link(bc)
    r = random.Random(901)

    def put(x, y, kinds, s=1.0):
        cands = [c for kd, c in bvars if kd in kinds]
        e = bpy.data.objects.new("bg_tree", None)
        e.instance_type = 'COLLECTION'
        e.instance_collection = cands[r.randrange(len(cands))]
        e.location = (x, y, 0)
        e.rotation_euler = (0, 0, r.random() * TAU)
        e.scale = (s, s, s * (0.9 + r.random() * 0.2))
        bc.objects.link(e)
    x = -150.0
    while x <= 150:
        put(x + (r.random() - 0.5) * 2, 54 + (r.random() - 0.5) * 2.5, ("pine", "round"), 0.72 + r.random() * 0.14)
        x += 5.5 + r.random() * 1.5
    x = -146.0
    while x <= 150:
        put(x, 62 + (r.random() - 0.5) * 3, ("pine", "round"), 0.8 + r.random() * 0.15)
        x += 8 + r.random() * 3
    for sx in (-1, 1):
        y = -2.0
        while y <= 46:
            put(sx * (51 + r.random() * 3), y, ("round", "pine"), 0.85 + r.random() * 0.15)
            y += 6.5 + r.random() * 2
    x = -160.0
    while x <= 160:
        put(x, -66 - r.random() * 14, ("oak", "pine", "round"), 0.9 + r.random() * 0.3)
        x += 9 + r.random() * 4
    for (x, y, s) in ((-39, -29, 1.0), (-11, -35, 0.9), (38, -31, 1.0), (12, -36, 0.85), (-70, -14, 1.1), (72, -20, 1.0), (-58, -58, 1.1)):
        put(x, y, ("oak",), s)
    # barn near the farmer's house
    barn(root, -58, -34)
    tower(root, -38, 125)
    poles(root)


def barn(root, x, y):
    boards = mat_photo("GroveBarnBoards", "white_planks_clean", (0.72, 0.2, 0.13), 1.3, 0.7)
    roofm = mat_photo("GroveBarnRoof", "worn_corrugated_iron", (0.62, 0.64, 0.66), 1.0, None, 0.3)
    white = mat_plain("GroveBarnTrim", "#efe9dc", 0.6)
    M0 = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(0.15, 4, 'Z')
    W, D, h = 12.0, 16.0, 5.0
    w = MB()
    box_into(w, W, D, h, M0, 1.3)
    for s in (-1, 1):
        b = len(w.v)
        pts = [(-W / 2, 0), (W / 2, 0), (W / 4, 2.6), (0, 3.4), (-W / 4, 2.6)]
        for (px, pz) in pts:
            w.add(M0 @ Vector((px, s * D / 2, h + pz)))
        idx = tuple(b + i for i in range(5))
        w.face(idx if s < 0 else idx[::-1], [(p[0] / 1.3, p[1] / 1.3) for p in (pts if s < 0 else pts[::-1])])
    obj("Barn_walls", w.mesh("Barn_walls", cols=False, smooth=False), root, [boards])
    rf = MB()
    for s in (-1, 1):
        a1 = math.atan2(2.6, W / 4)
        box_into(rf, math.hypot(W / 4, 2.6) + 0.3, D + 0.6, 0.06, M0 @ Matrix.Translation((s * W * 0.375, 0, h + 1.27)) @ Matrix.Rotation(s * a1, 4, 'Y'))
        a2 = math.atan2(0.8, W / 4)
        box_into(rf, math.hypot(W / 4, 0.8) + 0.3, D + 0.6, 0.06, M0 @ Matrix.Translation((s * W * 0.125, 0, h + 2.97)) @ Matrix.Rotation(s * a2, 4, 'Y'))
    obj("Barn_roof", rf.mesh("Barn_roof", cols=False, smooth=False), root, [roofm])
    t = MB()
    for (dx, dz, ww, hh) in ((0, 3.95, 4.4, 0.16), (-2.1, 0, 0.16, 4.1), (2.1, 0, 0.16, 4.1), (0, 0, 0.16, 4.1)):
        box_into(t, ww, 0.1, hh, M0 @ Matrix.Translation((dx, -D / 2 - 0.06, dz)))
    for s in (-1, 1):
        box_into(t, 0.14, 0.08, math.hypot(2.0, 3.9), M0 @ Matrix.Translation((s * 1.05, -D / 2 - 0.08, 0.05)) @ Matrix.Rotation(-s * math.atan2(2.0, 3.9) * 0 + s * 0.47, 4, 'Y') @ Matrix.Translation((0, 0, 0)))
    obj("Barn_trim", t.mesh("Barn_trim", cols=False, smooth=False), root, [white])


def tower(root, x, y):
    steel = mat_plain("GroveTowerSteel", "#8f9ca6", 0.6, 0.15)
    mb = MB()
    H = 22.0
    for sx, sy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        tube(mb, [Vector((x + sx * 3.6, y + sy * 3.6, 0)), Vector((x + sx * 2.7, y + sy * 2.7, H))], [0.22, 0.17], 8, 1, 1)
    for z in (6, 12, 18):
        k = 3.6 - 0.9 * z / H
        cs = [(1, 1), (1, -1), (-1, -1), (-1, 1)]
        for i in range(4):
            a, b = cs[i], cs[(i + 1) % 4]
            tube(mb, [Vector((x + a[0] * k, y + a[1] * k, z)), Vector((x + b[0] * k, y + b[1] * k, z))], [0.07, 0.07], 5, 1, 1)
    # tank, cone roof, rounded bottom, catwalk ring
    seg = 32
    rings = [(0.0, 3.2, H - 1.2), (0.0, 4.2, H - 0.3), (0.0, 4.2, H), (0.0, 4.2, H + 6), (0.0, 4.4, H + 6.0), (0.0, 0.25, H + 8.4), (0.0, 0.0, H + 8.6)]
    base = len(mb.v)
    for (_, rr, z) in rings:
        for j in range(seg):
            a = j / seg * TAU
            mb.add((x + math.cos(a) * rr, y + math.sin(a) * rr, z))
    for i in range(len(rings) - 1):
        for j in range(seg):
            a, b = base + i * seg + j, base + i * seg + (j + 1) % seg
            mb.face((a, b, b + seg, a + seg))
    obj("WaterTower", mb.mesh("WaterTower", cols=False), root, [steel])
    tower_sign(root, x, y, H)


def tower_sign(root, x, y, H, face_deg=-75.0, span_deg=62.0, z0=0.7, z1=5.5, r=4.33):
    """the painted company name wrapped round the tank, facing the cameras (tex/sign_tower.png, from
    tex/make_sign_tex.py): Rick's sets carry readable words on their big items"""
    seg = 40
    v, f, uvs = [], [], []
    for i in range(seg + 1):
        a = math.radians(face_deg + span_deg - 2 * span_deg * i / seg)       # left to right as seen from outside
        for z in (H + z0, H + z1):
            v.append((x + math.cos(a) * r, y + math.sin(a) * r, z))
    for i in range(seg):
        f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        uvs.append(((1 - i / seg, 0), (1 - (i + 1) / seg, 0), (1 - (i + 1) / seg, 1), (1 - i / seg, 1)))
    me = bpy.data.meshes.new("TowerSign")
    me.from_pydata(v, [], f)
    uv = me.uv_layers.new()
    for poly, cs in zip(me.polygons, uvs):
        for li, co in zip(poly.loop_indices, cs):
            uv.data[li].uv = co
    m = bpy.data.materials.new("GroveTowerSign")
    m.blend_method = 'CLIP'
    m.shadow_method = 'NONE'
    m.alpha_threshold = 0.5
    nt = node_tree(m)
    t = N(nt, "ShaderNodeTexImage", -300, 0, image=image(os.path.join(TEX, "sign_tower.png")))
    t.interpolation = 'Cubic'
    p = principled(nt, Base_Color=t.outputs["Color"], Roughness=0.55)
    p.inputs["Specular IOR Level"].default_value = 0.35
    finish(nt, p.outputs[0], alpha=t.outputs["Alpha"])
    obj("TowerSign", me, root, [m])


def poles(root):
    wood = mat_plain("GrovePoleWood", "#5e4a3a", 0.9)
    wirem = bpy.data.materials.get("GroveWire") or mat_plain("GroveWire", "#8d9296", 0.35, 0.8)
    mb, wm = MB(), MB()
    xs = [-105, -75, -45, -15, 15, 45, 75, 105]
    yP, top = -13.6, 8.6
    for x in xs:
        tube(mb, [Vector((x, yP, -1.0)), Vector((x, yP, top + 0.3))], [0.15, 0.11], 8, 1, 1)
        box_into(mb, 0.1, 2.2, 0.1, Matrix.Translation((x, yP, top - 0.65)))
    for i in range(len(xs) - 1):
        for dy, dz in ((-0.95, -0.5), (0.95, -0.5), (0.0, 0.25)):
            a, b = Vector((xs[i], yP + dy, top + dz)), Vector((xs[i + 1], yP + dy, top + dz))
            pts = [a.lerp(b, t) - Vector((0, 0, 0.9 * 4 * t * (1 - t))) for t in [k / 12 for k in range(13)]]
            tube(wm, pts, [0.012, 0.012], 4, 1, 1)
    obj("Poles", mb.mesh("Poles", cols=False), root, [wood])
    obj("PoleWires", wm.mesh("PoleWires", cols=False), root, [wirem])
    for (x, col) in ((HOUSE_F[0] + 2.1, "#3a4a5a"), (HOUSE_N[0] + 2.2, "#b23a2c")):
        mm = MB()
        box_into(mm, 0.1, 0.1, 1.05, Matrix.Translation((x, -12.7, 0)))
        box_into(mm, 0.24, 0.5, 0.05, Matrix.Translation((x, -12.7, 1.05)))
        obj("MailboxPost", mm.mesh("MailboxPost", cols=False), root, [wood])
        mb2 = MB()
        box_into(mb2, 0.22, 0.48, 0.2, Matrix.Translation((x, -12.7, 1.1)))
        obj("Mailbox", mb2.mesh("Mailbox", cols=False), root, [mat_plain(f"GroveMailbox{x}", col, 0.4, 0.3)])


def sky_world(sc):
    """the sky dome (terrain.py; light.py sets its colours)"""
    import terrain
    return terrain.sky_world(sc)


# =====================================================================================================================
# preview: blender -b --python grove.py -- --preview <outdir> [--res WxH] [--views a,b] [--rig night]
VIEWS = {
    # name: (camera, look at, vertical fov deg, rig, ice, frost, crack)
    "wide": ((0.3, -17.5, 5.2), (0.0, 16.0, 0.4), 55, "night", 0.0, 0.0, 0.0),
    "wide_ice": ((0.3, -17.5, 5.2), (0.0, 16.0, 0.4), 55, "night", 1.0, 1.0, 0.0),
    "medium": ((-1.0, -10.2, 1.7), (-3.7, -4.3, 1.75), 46, "night", 0.0, 0.0, 0.0),
    "orange": ((-2.72, -5.36, 1.6), (-3.0, -5.0, 1.55), 40, "night", 0.0, 0.0, 0.0),
    "orange_ice": ((-2.72, -5.36, 1.6), (-3.0, -5.0, 1.55), 40, "night", 1.0, 0.0, 0.0),
    "crack": ((-2.62, -5.45, 1.62), (-3.0, -5.0, 1.5), 40, "sunrise", 1.0, 0.0, 0.5),
    "sunrise": ((0.3, -17.5, 5.2), (0.0, 16.0, 0.4), 55, "sunrise", 1.0, 1.0, 0.0),
    "neigh": ((6.0, -10.5, 1.6), (6.0, 0.0, 1.5), 46, "sunrise", 0.0, 1.0, 0.0),
    "neigh_orange": ((2.72, -5.36, 1.6), (3.0, -5.0, 1.55), 40, "sunrise", 1.0, 1.0, 0.0),
    "houses": ((-17.0, -9.0, 2.0), (-26.0, -20.0, 2.6), 50, "dusk", 0.0, 0.0, 0.0),
    "houseN": ((15.0, -9.5, 2.0), (24.0, -22.0, 2.6), 50, "dusk", 0.0, 0.0, 0.0),
    "glazed_tree": ((-1.2, -3.0, 1.7), (-4.0, 2.0, 1.9), 46, "night", 1.0, 0.0, 0.0),
    "frozen_tree": ((1.2, -3.0, 1.7), (4.0, 2.0, 1.9), 46, "sunrise", 0.0, 1.0, 0.0),
    "lane_low": ((1.0, -10.8, 0.45), (7.0, -9.2, 0.1), 50, "night", 0.0, 0.0, 0.0),
    "barn": ((-38.0, -18.0, 3.0), (-58.0, -34.0, 3.5), 50, "dusk", 0.0, 0.0, 0.0),
    "wide_dusk": ((0.3, -17.5, 5.2), (0.0, 16.0, 0.4), 55, "dusk", 0.0, 0.0, 0.0),
    "wide_late": ((0.3, -17.5, 5.2), (0.0, 16.0, 0.4), 55, "late", 0.6, 0.6, 0.0),
    "wide_explain": ((0.3, -17.5, 5.2), (0.0, 16.0, 0.4), 55, "explain", 0.0, 0.0, 0.0),
    "crane": ((6.0, -30.0, 26.0), (0.0, 10.0, 0.0), 45, "night", 1.0, 0.0, 0.0),
    "fence": ((0.6, -11.0, 1.6), (0.0, 20.0, 1.5), 45, "night", 1.0, 0.6, 0.0),
}


def preview(argv):
    out = argv[argv.index("--preview") + 1]
    os.makedirs(out, exist_ok=True)
    res = argv[argv.index("--res") + 1] if "--res" in argv else "1080x1920"
    views = argv[argv.index("--views") + 1].split(",") if "--views" in argv else ["wide", "medium", "orange", "orange_ice", "sunrise"]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    api = build(sc)
    import light
    cam_d = bpy.data.cameras.new("PreviewCam")
    cam = bpy.data.objects.new("PreviewCam", cam_d)
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = [int(v) for v in res.split("x")]
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    e = sc.eevee  # the same render settings film.py uses
    e.taa_render_samples = 8
    e.use_soft_shadows = True
    e.shadow_cube_size, e.shadow_cascade_size = '1024', '2048'
    e.use_gtao = "--no-ao" not in argv
    e.gtao_distance = 0.6
    times = {}
    for name in views:
        c, l, fov, rig, ice, frost, crk = VIEWS[name]
        light.apply(sc, rig)
        api["set_ice"](ice)
        api["set_frost"](frost)
        api["crack"](crk)
        cam.location = c
        d = Vector(l) - Vector(c)
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        cam_d.sensor_fit = 'VERTICAL'
        cam_d.angle_y = math.radians(fov)
        cam_d.clip_start = 0.02 if (Vector(l) - Vector(c)).length < 2 else 0.1
        cam_d.clip_end = 3000
        sc.render.filepath = os.path.join(out, f"{name}.png")
        if "--time" in argv:
            bpy.ops.render.render(write_still=False)  # compile shaders first, then time the second render
        t = time.time()
        bpy.ops.render.render(write_still=True)
        times[name] = time.time() - t
        print(f"[grove] {name}: {times[name]:.2f} s/frame", flush=True)
    print("[grove] TIMES " + " ".join(f"{k}={v:.2f}" for k, v in times.items()), flush=True)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "--preview" in argv:
        preview(argv)
