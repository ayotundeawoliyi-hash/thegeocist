"""Props and effects for the ice-oranges short (Blender 4.0, legacy EEVEE; metres, Z up; marks from layout.py).

build(scene) -> dict. Everything lives in the collection api["collection"] ("props"), with one sub-collection per
group in api["collections"] (sprinklers, fires, pump, valve, thermos, warmer, lane, truck). The callables are cheap
(object transforms, object colours read by the materials through Object Info, light energies and visibility,
one material value); none rebuilds geometry:
  sprinklers(farmer_on, neigh_on, t)   0..1 each; t = film seconds (spins the heads, scrolls the water). The spray
                                       is unlit; its tint follows the "GroveKey" sun (call it after light.apply)
  fires(lit_list, t)                   one 0..1 flame size per barrel (BARRELS order); flicker from t. Lights go to
                                       lit barrels whose surroundings are in frame, nearest the camera first (call
                                       it after the camera is placed); the others get a ground glow disc instead.
                                       No barrel lights when one of these props fills the frame within 1 m (macro)
  pump(choke, t)                       0..1: the engine stumbles and shakes, the exhaust puffs dark smoke, the gauge
                                       needle drops, the shed bulb flickers. t drives the flywheels
  valve(open)                          0..1: the red hand wheel turns 2.5 turns and backs out on its stem
  thermos(air_c, fruit_c)              degrees C (-10..10); un-hides both thermometers, returns (air_root, fruit_root)
  thermos_objs                         list of EVERY thermometer object (hide_render does not reach children)
  warmer(crystal)                      0..1: clear gel -> white crystal spreading from the disc, warm glow; un-hides
                                       it and returns its root
  warmer_objs                          list of every warmer object
  truck_lights(on)                     bool or 0..1: headlamp lenses and one spot light
Static: sprinkler risers and ground pipes, fire barrels, the farmer's pump shed (lean-to with engine, pump, fuel
tank, gauge, bulb), the valve, camp chairs, cooler, crisps bag, flask, crate table with a radio, crates, the
pickup truck. The houses, barn, tower, poles, fence and porch lamps come from grove.py, so they are not built here.
Water is streaked ribbon arcs + a fine mist sheet, never droplets (trypophobia: no dots, holes or bubbles anywhere).
Textures: tex_props/ (Poly Haven, CC0; CREDITS_props.md).
Env: PROPS_FIRE_LIGHTS (point lights shared by the barrels, default 2, each ~0.2 s/frame), PROPS_FIRE_SHADOW (1 =
soft shadows on those lights, slow), PROPS_FIRE_CUT (light reach in m, default 9: the first light fades out 12-17 m
from the camera, the others 8-11 m).
Preview (grove + light rigs, film render settings; prints CPU s/frame with and without props):
  xvfb-run -a -s "-screen 0 1280x1024x24" blender -b --python props.py -- --preview <outdir>
      [--views fire_barrel,sprinkler,pump,lane,valve,thermos,warmer] [--reps N] [--standins]
"""
import bpy, math, os, sys, time, random
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from layout import *  # noqa: E402,F401,F403

TEXDIR = os.path.join(HERE, "tex_props")
TAU = 2 * math.pi
FONT_BOLD = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"

# ------------------------------------------------------------------ small maths
def clamp01(x): return 0.0 if x < 0 else 1.0 if x > 1 else x
def sstep(a, b, x):
    t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t)
def fract(x): return x - math.floor(x)
def hsh(n):
    s = math.sin(n * 127.1 + 311.7) * 43758.5453; return s - math.floor(s)
def lin(h, a=1.0):
    """sRGB hex -> linear RGBA"""
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda x: x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4
    return (f(c[0]), f(c[1]), f(c[2]), a)
def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def R(x=0, y=0, z=0): return Euler((x, y, z)).to_matrix().to_4x4()
def S(x, y=None, z=None): return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))


# ------------------------------------------------------------------ mesh builder
class MB:
    """vertices + faces with per-corner UVs (metres), a material index per face and an optional per-vertex colour"""
    def __init__(s):
        s.v, s.c, s.f, s.uv, s.mi, s.sm = [], [], [], [], [], []
        s.col = (1.0, 1.0, 1.0, 1.0); s.has_col = False
    def vert(s, p):
        s.v.append(Vector(p)); s.c.append(s.col); return len(s.v) - 1
    def face(s, idx, uvs, mi=0, smooth=True):
        s.f.append(tuple(idx)); s.uv.append([tuple(u) for u in uvs]); s.mi.append(mi); s.sm.append(smooth)
    def xf(s, st, M):
        if M is not None:
            for i in range(st, len(s.v)): s.v[i] = M @ s.v[i]
        return s
    def color(s, c):
        s.col = tuple(c); s.has_col = True; return s

    def box(s, sx, sy, sz, c=(0, 0, 0), mi=0, M=None, z0=True):
        """axis box of size sx, sy, sz; c = centre (bottom centre if z0)"""
        st = len(s.v); x, y, z = c; z = z + sz / 2 if z0 else z
        P = [s.vert((x + a * sx / 2, y + b * sy / 2, z + d * sz / 2)) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
        def q(i0, i1, i2, i3, su, sv): s.face((P[i0], P[i1], P[i2], P[i3]), [(0, 0), (su, 0), (su, sv), (0, sv)], mi, False)
        q(0, 4, 5, 1, sx, sz); q(6, 2, 3, 7, sx, sz); q(2, 0, 1, 3, sy, sz); q(4, 6, 7, 5, sy, sz); q(1, 5, 7, 3, sx, sy); q(2, 6, 4, 0, sx, sy)
        return s.xf(st, M)

    def sweep(s, pts, radius, seg=12, closed=False, caps=True, mi=0, prof=None, smooth=True, M=None, up=None):
        """a tube along a polyline (radius: float or one per point); prof: closed 2D profile in the (N, B) frame"""
        pts = [Vector(p) for p in pts]; n = len(pts); st = len(s.v)
        rad = list(radius) if isinstance(radius, (list, tuple)) else [radius] * n
        Tg = []
        for i in range(n):
            d = (pts[(i + 1) % n] - pts[i - 1]) if closed else (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])
            Tg.append(d.normalized())
        a = Vector(up) if up is not None else (Vector((0, 0, 1)) if abs(Tg[0].z) < 0.9 else Vector((1, 0, 0)))
        Nn = [(a - Tg[0] * a.dot(Tg[0])).normalized()]
        for i in range(1, n):
            q = Tg[i - 1].rotation_difference(Tg[i]); v = q @ Nn[-1]; v = (v - Tg[i] * v.dot(Tg[i])).normalized(); Nn.append(v)
        Bn = [Tg[i].cross(Nn[i]) for i in range(n)]
        prof = prof or [(math.cos(TAU * k / seg), math.sin(TAU * k / seg)) for k in range(seg)]
        m = len(prof)
        Ls = [0.0]
        for i in range(1, n): Ls.append(Ls[-1] + (pts[i] - pts[i - 1]).length)
        for i in range(n):
            for (px, py) in prof: s.vert(pts[i] + (Nn[i] * px + Bn[i] * py) * rad[i])
        circ = TAU * max(rad)
        for i in range(n if closed else n - 1):
            j = (i + 1) % n; vj = Ls[i] + (pts[j] - pts[i]).length
            for k in range(m):
                k2 = (k + 1) % m
                s.face((st + i * m + k, st + i * m + k2, st + j * m + k2, st + j * m + k),
                       [(k / m * circ, Ls[i]), ((k + 1) / m * circ, Ls[i]), ((k + 1) / m * circ, vj), (k / m * circ, vj)], mi, smooth)
        if caps and not closed:
            r0, r1 = rad[0], rad[-1]
            s.face([st + k for k in range(m)][::-1], [(prof[k][0] * r0, prof[k][1] * r0) for k in range(m)][::-1], mi, False)
            e = st + (n - 1) * m
            s.face([e + k for k in range(m)], [(prof[k][0] * r1, prof[k][1] * r1) for k in range(m)], mi, False)
        return s.xf(st, M)

    def rod(s, a, b, r0, r1=None, seg=12, caps=True, mi=0, M=None):
        return s.sweep([a, b], [r0, r0 if r1 is None else r1], seg, caps=caps, mi=mi, M=M)

    def pipe(s, pts, r, bend=None, seg=12, caps=True, mi=0, M=None, steps=6):
        """polyline with rounded bends"""
        P = [Vector(p) for p in pts]; out = [P[0]]; bend = bend or r * 3
        for i in range(1, len(P) - 1):
            a, b, c = P[i - 1], P[i], P[i + 1]; bi = min(bend, (b - a).length / 2, (c - b).length / 2)
            e = b + (a - b).normalized() * bi; f = b + (c - b).normalized() * bi
            for k in range(steps + 1):
                t = k / steps; out.append(e * (1 - t) ** 2 + b * 2 * t * (1 - t) + f * t * t)
        out.append(P[-1])
        return s.sweep(out, r, seg, caps=caps, mi=mi, M=M)

    def ring(s, R_, r, seg=12, n=40, mi=0, M=None, prof=None):
        """torus in the XY plane"""
        pts = [(R_ * math.cos(TAU * k / n), R_ * math.sin(TAU * k / n), 0) for k in range(n)]
        return s.sweep(pts, r, seg, closed=True, mi=mi, M=M, prof=prof, up=(0, 0, 1))

    def lathe(s, prof, seg=24, mi=0, M=None, smooth=True):
        """surface of revolution around Z of [(r, z), ...] from bottom to top (outward normals)"""
        st = len(s.v); n = len(prof); rmax = max(p[0] for p in prof) or 1e-3
        for k in range(seg):
            a = TAU * k / seg
            for (r, z) in prof: s.vert((max(r, 1e-4) * math.cos(a), max(r, 1e-4) * math.sin(a), z))
        Ls = [0.0]
        for i in range(1, n): Ls.append(Ls[-1] + math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]))
        for k in range(seg):
            k2 = (k + 1) % seg; u0, u1 = k / seg * TAU * rmax, (k + 1) / seg * TAU * rmax
            for i in range(n - 1):
                s.face((st + k * n + i, st + k2 * n + i, st + k2 * n + i + 1, st + k * n + i + 1), [(u0, Ls[i]), (u1, Ls[i]), (u1, Ls[i + 1]), (u0, Ls[i + 1])], mi, smooth)
        return s.xf(st, M)

    def grid(s, fn, nu, nv, mi=0, uv=None, smooth=True, M=None, flip=False):
        st = len(s.v)
        for j in range(nv + 1):
            for i in range(nu + 1): s.vert(fn(i / nu, j / nv))
        U = (lambda a, b: uv(a, b)) if uv else (lambda a, b: (a, b))
        for j in range(nv):
            for i in range(nu):
                a = st + j * (nu + 1) + i; q = [a, a + 1, a + nu + 2, a + nu + 1]
                quv = [U(i / nu, j / nv), U((i + 1) / nu, j / nv), U((i + 1) / nu, (j + 1) / nv), U(i / nu, (j + 1) / nv)]
                if flip: q, quv = q[::-1], quv[::-1]
                s.face(q, quv, mi, smooth)
        return s.xf(st, M)

    def prism(s, poly, d, mi=0, M=None, smooth=True):
        """2D polygon in (x, z) extruded along y from -d/2 to d/2"""
        n = len(poly); st = len(s.v)
        area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
        if area < 0: poly = poly[::-1]
        for yy in (-d / 2, d / 2):
            for (a, b) in poly: s.vert((a, yy, b))
        s.face([st + i for i in range(n)], [(a, b) for (a, b) in poly], mi, False)
        s.face([st + n + i for i in range(n)][::-1], [(a, b) for (a, b) in poly][::-1], mi, False)
        per = 0.0
        for i in range(n):
            j = (i + 1) % n; l = math.hypot(poly[j][0] - poly[i][0], poly[j][1] - poly[i][1])
            s.face((st + i, st + n + i, st + n + j, st + j), [(per, 0), (per, d), (per + l, d), (per + l, 0)], mi, smooth)
            per += l
        return s.xf(st, M)


    def loft(s, rings, mi=0, caps=True, smooth=False, M=None):
        """closed rings of equal length (lists of points), joined in order; caps at both ends (normals fixed later)"""
        st = len(s.v); m = len(rings[0]); R_ = [[Vector(p) for p in r] for r in rings]
        for r in R_:
            for p in r: s.vert(p)
        vs = [0.0]
        for i in range(1, len(R_)): vs.append(vs[-1] + (sum(R_[i], Vector()) / m - sum(R_[i - 1], Vector()) / m).length)
        for i in range(len(R_) - 1):
            us = [0.0]
            for k in range(m): us.append(us[-1] + (R_[i][(k + 1) % m] - R_[i][k]).length)
            for k in range(m):
                k2 = (k + 1) % m
                s.face((st + i * m + k, st + i * m + k2, st + (i + 1) * m + k2, st + (i + 1) * m + k),
                       [(us[k], vs[i]), (us[k + 1], vs[i]), (us[k + 1], vs[i + 1]), (us[k], vs[i + 1])], mi, smooth)
        if caps:
            for i, rev in ((0, True), (len(R_) - 1, False)):
                idx = [st + i * m + k for k in range(m)]; uv = [(p.x, p.y + p.z) for p in R_[i]]
                if rev: idx, uv = idx[::-1], uv[::-1]
                s.face(idx, uv, mi, False)
        return s.xf(st, M)

COLL = {"root": None}
def make(name, mb, mats, coll=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=None, smooth_angle=35.0, fix=False):
    return obj(name, mesh_only(name, mb, mats, smooth_angle, fix), coll, parent, loc, rot, scale)

def mesh_only(name, mb, mats, smooth_angle=35.0, fix=False):
    """a mesh datablock from a builder (shared by linked duplicates)"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in mb.v], [], mb.f)
    uvl = me.uv_layers.new(name="UVMap")
    uvl.data.foreach_set("uv", [c for face in mb.uv for u in face for c in u])
    me.polygons.foreach_set("material_index", mb.mi); me.polygons.foreach_set("use_smooth", mb.sm)
    if mb.has_col:
        ca = me.color_attributes.new("amp", "FLOAT_COLOR", "POINT")
        ca.data.foreach_set("color", [x for c in mb.c for x in c])
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(smooth_angle)
    if fix:   # closed solids: point every face outward
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]): me.materials.append(m)
    me.update()
    return me

def obj(name, data, coll=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=None):
    ob = bpy.data.objects.new(name, data); (coll or COLL["root"]).objects.link(ob)
    if parent is not None: ob.parent = parent
    ob.location = loc; ob.rotation_euler = rot
    if scale is not None: ob.scale = scale
    return ob

def empty(name, coll=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    return obj(name, None, coll, parent, loc, rot)


# ------------------------------------------------------------------ materials
IMGS = {}
def img(fn, cs):
    k = (fn, cs)
    if k not in IMGS:
        im = bpy.data.images.load(os.path.join(TEXDIR, fn), check_existing=True); im.colorspace_settings.name = cs; IMGS[k] = im
    return IMGS[k]

def mat_new(name, blend=None, shadow=None, cull=False, backface=True):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    if blend: m.blend_method = blend
    if shadow: m.shadow_method = shadow
    m.use_backface_culling = cull; m.show_transparent_back = backface
    return m, nt

def nd(nt, typ, **kw):
    n = nt.nodes.new(typ)
    for k, v in kw.items():
        if k in n.inputs: n.inputs[k].default_value = v
        else: setattr(n, k, v)
    return n

def ln(nt, a, b): nt.links.new(a, b)

def math_(nt, op, a, b=None, clamp=False):
    """math node; a/b are sockets or numbers"""
    n = nt.nodes.new("ShaderNodeMath"); n.operation = op; n.use_clamp = clamp
    for i, x in enumerate((a, b)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: nt.links.new(x, n.inputs[i])
    return n.outputs[0]

def mrange(nt, x, a, b, c=0.0, d=1.0, smooth=True):
    n = nt.nodes.new("ShaderNodeMapRange"); n.interpolation_type = "SMOOTHSTEP" if smooth else "LINEAR"; n.clamp = True
    nt.links.new(x, n.inputs["Value"]); n.inputs["From Min"].default_value = a; n.inputs["From Max"].default_value = b
    n.inputs["To Min"].default_value = c; n.inputs["To Max"].default_value = d
    return n.outputs[0]

def ramp(nt, x, stops):
    n = nt.nodes.new("ShaderNodeValToRGB"); el = n.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], stops[0][1]; el[1].position, el[1].color = stops[-1][0], stops[-1][1]
    for p, c in stops[1:-1]:
        e = el.new(p); e.color = c
    nt.links.new(x, n.inputs[0]); return n.outputs[0]

def principled(nt, **kw):
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    for k, v in kw.items(): b.inputs[k].default_value = v
    return b

def out(nt, sh):
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(sh, o.inputs[0]); return o

def photo(name, tex, tile, tint=None, rough=1.0, metal=0.0, nrm=1.0, sat=1.15, val=1.0, coat=0.0, spec=0.5):
    """a Poly Haven material (diffuse / GL normal / roughness), UVs in metres, tile = metres per repeat"""
    m, nt = mat_new(name)
    bs = principled(nt, Metallic=metal); bs.inputs["Specular IOR Level"].default_value = spec
    if coat: bs.inputs["Coat Weight"].default_value = coat
    out(nt, bs.outputs[0])
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nd(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1)
    ln(nt, tc.outputs["UV"], mp.inputs["Vector"])
    def im(suffix, cs):
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = img(f"{tex}_{suffix}.jpg", cs); ln(nt, mp.outputs[0], n.inputs[0]); return n
    col = im("diff", "sRGB").outputs["Color"]
    hs = nd(nt, "ShaderNodeHueSaturation", Saturation=sat, Value=val); ln(nt, col, hs.inputs["Color"]); col = hs.outputs[0]
    if tint:
        mx = nd(nt, "ShaderNodeMixRGB", blend_type="MULTIPLY"); mx.inputs[0].default_value = 1; mx.inputs[2].default_value = lin(tint)
        ln(nt, col, mx.inputs[1]); col = mx.outputs[0]
    ln(nt, col, bs.inputs["Base Color"])
    ln(nt, math_(nt, "MULTIPLY", im("rough", "Non-Color").outputs[0], rough), bs.inputs["Roughness"])
    nm = nd(nt, "ShaderNodeNormalMap", Strength=nrm); ln(nt, im("nor", "Non-Color").outputs[0], nm.inputs["Color"]); ln(nt, nm.outputs[0], bs.inputs["Normal"])
    m["bsdf"] = bs.name
    return m

def plain(name, color, rough=0.5, metal=0.0, emit=None, estr=0.0, coat=0.0, spec=0.5, alpha=None):
    m, nt = mat_new(name)
    bs = principled(nt, **{"Base Color": lin(color) if isinstance(color, str) else color, "Roughness": rough, "Metallic": metal, "Specular IOR Level": spec})
    if coat: bs.inputs["Coat Weight"].default_value = coat
    if emit:
        bs.inputs["Emission Color"].default_value = lin(emit) if isinstance(emit, str) else emit; bs.inputs["Emission Strength"].default_value = estr
    if alpha is not None:
        bs.inputs["Alpha"].default_value = alpha; m.blend_method = "BLEND"; m.shadow_method = "NONE"
    out(nt, bs.outputs[0]); m["bsdf"] = bs.name
    return m

def emission_mat(name, color, strength):
    m, nt = mat_new(name, shadow="NONE")
    e = nd(nt, "ShaderNodeEmission", Color=lin(color) if isinstance(color, str) else color, Strength=strength); out(nt, e.outputs[0])
    m["emit"] = e.name
    return m


class Mats:
    """the shared material library (built once per build())"""
    def __init__(s):
        s.galv = photo("p_galv", "rusty_metal_sheet", 0.8, tint="#eef2f5", rough=0.75, metal=0.55, sat=0.9)
        s.rust = photo("p_rust", "rusty_metal_05", 1.0, rough=1.0, metal=0.35, sat=1.2)
        s.rustred = photo("p_rustred", "rusty_painted_metal", 1.0, rough=1.0, metal=0.25, sat=1.15)
        s.green = photo("p_green", "green_metal_rust", 0.9, rough=0.85, metal=0.3, sat=1.25)
        s.redpaint = photo("p_redpaint", "rusty_painted_metal", 0.45, rough=0.75, metal=0.2, sat=1.25)
        s.planks = photo("p_planks", "weathered_planks", 1.6, tint="#fff0dc", rough=1.0, sat=1.1)
        s.planks_dark = photo("p_planks_dark", "weathered_planks", 1.2, tint="#c9a888", rough=1.0, sat=1.1)
        s.roof = photo("p_roof", "rusty_corrugated_iron", 3.66, rough=0.9, metal=0.45, sat=1.15)
        s.ply = photo("p_ply", "plywood", 1.2, tint="#ffe2b8", rough=0.95, sat=1.1)
        s.concrete = photo("p_concrete", "dirty_concrete", 1.5, tint="#e6dfd6", rough=1.0)
        s.brass = plain("m_brass", "#c99a3c", rough=0.3, metal=0.85)
        s.steel = plain("m_steel", "#9aa1a8", rough=0.35, metal=0.85)
        s.chrome = plain("m_chrome", "#eceef0", rough=0.08, metal=1.0)
        s.iron = plain("m_iron", "#2c2c2e", rough=0.55, metal=0.6)
        s.rubber = plain("m_rubber", "#1c1b1b", rough=0.85, spec=0.3)
        s.wood = plain("m_wood", "#7c5a3a", rough=0.85)
        s.char = plain("m_char", "#24170f", rough=0.95, spec=0.2)
        s.dark = plain("m_dark", "#141210", rough=0.8)
        s.black = plain("m_black", "#0e0e10", rough=0.45)


# ------------------------------------------------------------------ effect materials (driven per object through Object Info)
def spray_mat(name, sheet):
    """streaked clear water (tubes) or a fine mist fan (sheet), unlit and tinted by the key light. Object colour R = on;
    vertex colour amp: R strength, B pulse"""
    m, nt = mat_new(name, blend="BLEND", shadow="NONE", cull=not sheet, backface=True)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["UV"], sp.inputs[0])
    s_, v_ = sp.outputs[0], sp.outputs[1]
    at = nd(nt, "ShaderNodeAttribute", attribute_name="amp"); ac = nd(nt, "ShaderNodeSeparateColor"); ln(nt, at.outputs["Color"], ac.inputs[0])
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    tm = nd(nt, "ShaderNodeValue"); tm.name = "time"; tm.label = "time"
    rnd = oi.outputs["Random"]
    on = math_(nt, "MULTIPLY", oc.outputs[0], ac.outputs[0])
    if not sheet:
        u = math_(nt, "ADD", math_(nt, "SUBTRACT", math_(nt, "MULTIPLY", s_, 2.6), math_(nt, "MULTIPLY", tm.outputs[0], 1.35)), math_(nt, "MULTIPLY", rnd, 9.0))
        cv = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, u, cv.inputs[0]); ln(nt, math_(nt, "MULTIPLY", v_, 7.0), cv.inputs[1]); ln(nt, math_(nt, "MULTIPLY", rnd, 3.0), cv.inputs[2])
        nz = nd(nt, "ShaderNodeTexNoise", Scale=2.4, Detail=1.0, Roughness=0.6, Distortion=0.3); ln(nt, cv.outputs[0], nz.inputs["Vector"])
        streak = mrange(nt, nz.outputs["Fac"], 0.35, 0.7)
        lw = nd(nt, "ShaderNodeLayerWeight", Blend=0.5)
        core = math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, lw.outputs["Facing"]), 1.6)
        env = math_(nt, "MULTIPLY", mrange(nt, s_, 0.0, 0.03), mrange(nt, s_, 0.5, 1.0, 1.0, 0.0))
        near = mrange(nt, s_, 0.02, 0.28, 1.0, 0.0)
        a1 = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", env, core), math_(nt, "ADD", 0.15, math_(nt, "MULTIPLY", streak, 0.85)))
        a2 = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", near, core), 0.9)
        a = math_(nt, "MAXIMUM", a1, a2)
        # the impact arm chops the side fan: pulses
        pl = mrange(nt, math_(nt, "SINE", math_(nt, "ADD", math_(nt, "MULTIPLY", tm.outputs[0], 11.3), math_(nt, "MULTIPLY", rnd, 40.0))), 0.2, 1.0)
        pm = math_(nt, "ADD", math_(nt, "SUBTRACT", 1.0, ac.outputs[2]), math_(nt, "MULTIPLY", ac.outputs[2], pl))
        alpha = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", a, on), pm, clamp=True)
        # unlit (a lit transparent shader costs ~1 s/frame here): the colour of the key light (set per frame in "tint"),
        # brighter at grazing angles and along thin glinting streaks, so the water reads glossy and clear
        tint = nt.nodes.new("ShaderNodeRGB"); tint.name = "tint"; tint.outputs[0].default_value = SPRAY_TINT
        lw2 = nd(nt, "ShaderNodeLayerWeight", Blend=0.3)
        glint = mrange(nt, nz.outputs["Fac"], 0.6, 0.74)
        k = math_(nt, "ADD", math_(nt, "ADD", 0.9, math_(nt, "MULTIPLY", lw2.outputs["Fresnel"], 1.5)), math_(nt, "MULTIPLY", glint, 2.6))
        em = nt.nodes.new("ShaderNodeEmission"); ln(nt, tint.outputs[0], em.inputs["Color"]); ln(nt, k, em.inputs["Strength"])
        tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
        ln(nt, alpha, mx.inputs[0]); ln(nt, tr.outputs[0], mx.inputs[1]); ln(nt, em.outputs[0], mx.inputs[2]); out(nt, mx.outputs[0])
    else:
        u = math_(nt, "ADD", math_(nt, "SUBTRACT", math_(nt, "MULTIPLY", s_, 2.0), math_(nt, "MULTIPLY", tm.outputs[0], 0.9)), math_(nt, "MULTIPLY", rnd, 9.0))
        cv = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, u, cv.inputs[0]); ln(nt, math_(nt, "MULTIPLY", v_, 9.0), cv.inputs[1])
        nz = nd(nt, "ShaderNodeTexNoise", Scale=2.2, Detail=1.0, Roughness=0.6, Distortion=0.2); ln(nt, cv.outputs[0], nz.inputs["Vector"])
        streak = mrange(nt, nz.outputs["Fac"], 0.35, 0.72)
        env = math_(nt, "MULTIPLY", mrange(nt, s_, 0.08, 0.3), mrange(nt, s_, 0.7, 1.0, 1.0, 0.0))
        env = math_(nt, "MULTIPLY", env, math_(nt, "MULTIPLY", math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, v_), 1.4), mrange(nt, v_, 0.0, 0.08)))
        alpha = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", env, math_(nt, "ADD", 0.14, math_(nt, "MULTIPLY", streak, 0.4))), on, clamp=True)
        tint = nt.nodes.new("ShaderNodeRGB"); tint.name = "tint"; tint.outputs[0].default_value = SPRAY_TINT
        em = nd(nt, "ShaderNodeEmission", Strength=1.7); ln(nt, tint.outputs[0], em.inputs["Color"]); tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mx = nt.nodes.new("ShaderNodeMixShader"); ln(nt, alpha, mx.inputs[0]); ln(nt, tr.outputs[0], mx.inputs[1]); ln(nt, em.outputs[0], mx.inputs[2]); out(nt, mx.outputs[0])
    return m

def flame_mat(name, core):
    """additive flame tongues: rising noise carves each tongue into licks of uneven height, soft at the silhouette.
    Vertex colour amp: R = height along its own tongue (0..1), G = the tongue's seed. Object colour R = strength (0 = out)"""
    m, nt = mat_new(name, blend="BLEND", shadow="NONE", cull=True, backface=True)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["Object"], sp.inputs[0])
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    at = nd(nt, "ShaderNodeAttribute", attribute_name="amp"); ac = nd(nt, "ShaderNodeSeparateColor"); ln(nt, at.outputs["Color"], ac.inputs[0])
    q, seed = ac.outputs[0], ac.outputs[1]
    tm = nd(nt, "ShaderNodeValue"); tm.name = "time"; tm.label = "time"; rnd = oi.outputs["Random"]
    x, y, z = sp.outputs[0], sp.outputs[1], sp.outputs[2]
    def nz(sx, sz, speed, scale, detail, rough, off):
        cv = nd(nt, "ShaderNodeCombineXYZ")
        ln(nt, math_(nt, "ADD", math_(nt, "MULTIPLY", x, sx), math_(nt, "ADD", math_(nt, "MULTIPLY", rnd, 17.0 + off), math_(nt, "MULTIPLY", seed, 11.0))), cv.inputs[0])
        ln(nt, math_(nt, "ADD", math_(nt, "MULTIPLY", y, sx), math_(nt, "MULTIPLY", seed, 7.0 + off)), cv.inputs[1])
        ln(nt, math_(nt, "SUBTRACT", math_(nt, "MULTIPLY", z, sz), math_(nt, "MULTIPLY", tm.outputs[0], speed)), cv.inputs[2])
        n = nd(nt, "ShaderNodeTexNoise", Scale=scale, Detail=detail, Roughness=rough); ln(nt, cv.outputs[0], n.inputs["Vector"])
        return n.outputs["Fac"]
    fine = nz(3.6, 2.1, 3.4, 1.7, 2.0, 0.55, 0.0)        # turbulence that eats the edges
    tongue = nz(1.9, 1.1, 2.2, 1.4, 1.0, 0.5, 5.0)       # big licks: uneven heights
    top = mrange(nt, math_(nt, "ADD", q, math_(nt, "MULTIPLY", math_(nt, "SUBTRACT", tongue, 0.5), 1.4)), 0.2, 0.95, 1.0, 0.0)
    bot = mrange(nt, q, 0.0, 0.14)
    lw = nd(nt, "ShaderNodeLayerWeight", Blend=0.5)
    edge = math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, lw.outputs["Facing"]), 1.3)
    heat = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", edge, top), bot), 1.8)
    heat = math_(nt, "SUBTRACT", heat, math_(nt, "MULTIPLY", math_(nt, "SUBTRACT", fine, 0.45), 1.0 if core else 1.7))
    heat = math_(nt, "SUBTRACT", heat, math_(nt, "MULTIPLY", q, 0.3))
    mask = mrange(nt, heat, 0.0, 0.42)
    if core:
        col = ramp(nt, heat, [(0.0, (1.0, 0.34, 0.03, 1)), (0.5, (1.0, 0.62, 0.14, 1)), (1.0, (1.0, 0.86, 0.52, 1))]); k = 1.3
    else:
        col = ramp(nt, heat, [(0.0, (0.5, 0.03, 0.0, 1)), (0.2, (0.95, 0.13, 0.01, 1)), (0.45, (1.0, 0.32, 0.02, 1)), (0.8, (1.0, 0.55, 0.1, 1)), (1.0, (1.0, 0.75, 0.32, 1))]); k = 1.25
    strength = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", mask, oc.outputs[0]), k)
    em = nt.nodes.new("ShaderNodeEmission"); ln(nt, col, em.inputs["Color"]); ln(nt, strength, em.inputs["Strength"])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    ln(nt, em.outputs[0], ad.inputs[0]); ln(nt, tr.outputs[0], ad.inputs[1]); out(nt, ad.outputs[0])
    return m

def glow_disc_mat(name, color, k):
    """additive pool of light on the ground: UV.x = distance from the centre (0..1); Object colour R = strength"""
    m, nt = mat_new(name, blend="BLEND", shadow="NONE", cull=True, backface=False)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["UV"], sp.inputs[0])
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    fall = math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, sp.outputs[0], clamp=True), 2.4)
    em = nd(nt, "ShaderNodeEmission", Color=color); ln(nt, math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", fall, oc.outputs[0]), k), em.inputs["Strength"])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    ln(nt, em.outputs[0], ad.inputs[0]); ln(nt, tr.outputs[0], ad.inputs[1]); out(nt, ad.outputs[0])
    return m

def smoke_mat(name):
    """soft smoke puff (unlit, cheap): Object colour R = alpha, G = lightness (0 sooty .. 1 pale), B = warm underglow"""
    m, nt = mat_new(name, blend="BLEND", shadow="NONE", cull=True, backface=False)
    tc = nt.nodes.new("ShaderNodeTexCoord"); oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    tm = nd(nt, "ShaderNodeValue"); tm.name = "time"; tm.label = "time"
    va = nd(nt, "ShaderNodeVectorMath", operation="ADD"); ln(nt, tc.outputs["Object"], va.inputs[0])
    cvr = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, math_(nt, "MULTIPLY", oi.outputs["Random"], 13.0), cvr.inputs[0]); ln(nt, math_(nt, "MULTIPLY", tm.outputs[0], -0.25), cvr.inputs[2])
    ln(nt, cvr.outputs[0], va.inputs[1])
    nz = nd(nt, "ShaderNodeTexNoise", Scale=1.6, Detail=3.0, Roughness=0.55, Distortion=0.4); ln(nt, va.outputs[0], nz.inputs["Vector"])
    lw = nd(nt, "ShaderNodeLayerWeight", Blend=0.5)
    core = math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, lw.outputs["Facing"]), 1.8)
    a = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", core, mrange(nt, nz.outputs["Fac"], 0.3, 0.68, 0.15, 1.0)), oc.outputs[0], clamp=True)
    mixc = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, oc.outputs[1], mixc.inputs[0])
    mixc.inputs[1].default_value = (0.006, 0.006, 0.0065, 1); mixc.inputs[2].default_value = (0.075, 0.082, 0.095, 1)
    df = nd(nt, "ShaderNodeEmission", Strength=1.0); ln(nt, mixc.outputs[0], df.inputs["Color"])      # unlit: no light loop
    sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["Object"], sp.inputs[0])
    warm = math_(nt, "MULTIPLY", oc.outputs[2], mrange(nt, sp.outputs[2], -0.6, 0.4, 1.0, 0.0))
    em = nd(nt, "ShaderNodeEmission", Color=(1.0, 0.36, 0.08, 1)); ln(nt, math_(nt, "MULTIPLY", warm, 0.9), em.inputs["Strength"])
    ad = nt.nodes.new("ShaderNodeAddShader"); ln(nt, df.outputs[0], ad.inputs[0]); ln(nt, em.outputs[0], ad.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    ln(nt, a, mx.inputs[0]); ln(nt, tr.outputs[0], mx.inputs[1]); ln(nt, ad.outputs[0], mx.inputs[2]); out(nt, mx.outputs[0])
    return m

def glow_photo(base, name, color, kmax, zlo=None, zhi=None):
    """a copy of a photo material whose emission follows Object colour R (fire light inside the barrel, the coals)"""
    m = base.copy(); m.name = name; nt = m.node_tree; bs = nt.nodes[m["bsdf"]]
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    k = math_(nt, "MULTIPLY", oc.outputs[0], kmax)
    if zlo is not None:
        tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["Object"], sp.inputs[0])
        k = math_(nt, "MULTIPLY", k, mrange(nt, sp.outputs[2], zlo, zhi))
    bs.inputs["Emission Color"].default_value = color; ln(nt, k, bs.inputs["Emission Strength"])
    return m

def ember_mat(name):
    m, nt = mat_new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord"); oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    tm = nd(nt, "ShaderNodeValue"); tm.name = "time"; tm.label = "time"
    va = nd(nt, "ShaderNodeVectorMath", operation="ADD"); ln(nt, tc.outputs["Object"], va.inputs[0])
    cvt = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, math_(nt, "MULTIPLY", tm.outputs[0], 0.15), cvt.inputs[2]); ln(nt, cvt.outputs[0], va.inputs[1])
    nz = nd(nt, "ShaderNodeTexNoise", Scale=7.0, Detail=3.0, Roughness=0.6, Distortion=1.2); ln(nt, va.outputs[0], nz.inputs["Vector"])
    hot = mrange(nt, nz.outputs["Fac"], 0.38, 0.68)
    col = ramp(nt, hot, [(0.0, (0.25, 0.02, 0.0, 1)), (0.5, (1.0, 0.25, 0.02, 1)), (1.0, (1.0, 0.7, 0.25, 1))])
    bs = principled(nt, **{"Base Color": (0.02, 0.015, 0.012, 1), "Roughness": 0.95})
    ln(nt, col, bs.inputs["Emission Color"]); ln(nt, math_(nt, "MULTIPLY", math_(nt, "ADD", math_(nt, "MULTIPLY", hot, 1.6), 0.25), oc.outputs[0]), bs.inputs["Emission Strength"])
    out(nt, bs.outputs[0])
    return m


def set_time(mats, t):
    for m in mats:
        n = m.node_tree.nodes.get("time")
        if n is not None and abs(n.outputs[0].default_value - t) > 1e-6: n.outputs[0].default_value = t


# ------------------------------------------------------------------ sprinklers
SPRAY_TINT = (0.15, 0.18, 0.245, 1.0)          # the water's colour before the light rig is known (night)
def spray_tint():
    """the water takes the colour and strength of the rig's key light (light.py's GroveKey sun) plus a little sky"""
    k = bpy.data.objects.get("GroveKey")
    if k is None or k.type != "LIGHT": return SPRAY_TINT
    c, e = k.data.color, k.data.energy
    return (c[0] * e * 0.075 + 0.03, c[1] * e * 0.075 + 0.035, c[2] * e * 0.075 + 0.05, 1.0)
RISER = 4.3                                    # heads just above the ~4 m canopies (over-tree frost sprinklers)
HEAD_S = 1.35
SPR_ROWS_F = ROWS_F[:3]
SPR_ROWS_N = ROWS_N[:3]
SPR_Y = [y + 3.0 for y in TREES_Y[:4]]      # between the trees of the front rows
SPR_OFF = 0.9                                  # off the row centre so the riser clears the canopy
NOZ = math.radians(24)
HEADER_Y = VALVE[1] + 0.85                     # the farmer's header pipe runs along the grove edge

def spray_mesh(tip, X=6.2, drop=3.9):
    """one head's water in local coords (nozzle along +X): the live jet, two older jets (the head turns), the arm's
    side fan and a fine mist sheet trailing the rotation. UV.x = s along the throw; vertex colour amp R = strength,
    B = pulse; tubes and sheet go to separate material slots"""
    mb = MB()
    def traj(s, X_, al, dr, yaw):
        ta = math.tan(al); k2 = (ta * X_ + dr) / (X_ * X_); x = s * X_
        p = Vector((tip.x + x, 0.0, tip.z + ta * x - k2 * x * x))
        return Matrix.Rotation(yaw, 3, "Z") @ p
    def jet(amp, X_, al, dr, yaw, w0, w1, n=20, pulse=0.0):
        mb.color((amp, 0.0, pulse, 1.0))
        pts, rad = [], []
        for i in range(n + 1):
            s = (i / n) ** 1.3; pts.append(traj(s, X_, al, dr, yaw)); rad.append(w0 + (w1 - w0) * s ** 1.5)
        st = len(mb.f); mb.sweep(pts, rad, seg=8, caps=False, mi=0)
        # UV.x = s (0..1 along), UV.y = around (0..1)
        k = 0
        for i in range(n):
            for j in range(8):
                f = st + k; s0, s1 = (i / n) ** 1.3, ((i + 1) / n) ** 1.3
                mb.uv[f] = [(s0, j / 8), (s0, (j + 1) / 8), (s1, (j + 1) / 8), (s1, j / 8)]; k += 1
    def sheet(amp, X_, al, dr, yaw0, yaw1, ns=14, na=9):
        mb.color((amp, 1.0, 0.0, 1.0))
        mb.grid(lambda u, v: traj(0.1 + 0.9 * u, X_, al, dr * (1 + 0.12 * v), yaw0 + (yaw1 - yaw0) * v), ns, na, mi=1,
                uv=lambda u, v: (0.1 + 0.9 * u, v))
    jet(1.0, X, NOZ, drop, 0.0, 0.010, 0.2)
    jet(0.5, X, NOZ, drop, -0.16, 0.02, 0.28)
    jet(0.8, 2.3, math.radians(5), 1.2, 0.5, 0.012, 0.18, n=12, pulse=1.0)
    sheet(1.0, X, NOZ, drop, -0.04, -0.7, na=7)
    return mb

def build_sprinklers(M, coll):
    jm, sm = spray_mat("fx_spray_jet", False), spray_mat("fx_spray_mist", True)
    # shared meshes
    rb = MB()
    rb.rod((0, 0, 0.035), (0, 0, RISER - 0.05), 0.021, seg=10)
    rb.rod((0, 0, RISER - 0.06), (0, 0, RISER), 0.028, seg=10)
    rb.rod((0, 0, 2.1), (0, 0, 2.17), 0.027, seg=10)
    rb.rod((0, -0.07, 0.035), (0, 0.07, 0.035), 0.045, seg=10)
    rb.rod((0, 0, 0.035), (0, 0, 0.12), 0.03, 0.026, seg=10)
    rb.box(0.045, 0.045, 2.6, (0.075, 0, 0), mi=1)
    rb.box(0.11, 0.06, 0.025, (0.04, 0, 1.3), mi=2); rb.box(0.11, 0.06, 0.025, (0.04, 0, 2.45), mi=2)
    riser_me = mesh_only("spr_riser_proto", rb, [M.galv, M.wood, M.black])
    ca, sa = math.cos(NOZ), math.sin(NOZ)
    hb = MB()
    hb.lathe([(0.0, 0.0), (0.018, 0.0), (0.018, 0.04), (0.017, 0.042), (0.014, 0.075), (0.0, 0.076)], seg=14)
    hb.rod((0, 0, 0.062), (0.11 * ca, 0, 0.062 + 0.11 * sa), 0.011, 0.0065, seg=10)
    hb.rod((0, 0, 0.075), (0, 0, 0.155), 0.0045, seg=6)
    hb.rod((0, 0.0, 0.15), (0.075, 0.0, 0.15), 0.004, seg=6)          # the bridge holding the arm pin
    hb.xf(0, S(HEAD_S))
    head_me = mesh_only("spr_head_proto", hb, [M.brass])
    ab = MB()
    ab.box(0.17, 0.014, 0.008, (0.025, 0, 0.112))
    ab.box(0.012, 0.02, 0.045, (0.105, 0.012, 0.062))
    ab.box(0.032, 0.022, 0.024, (-0.055, 0, 0.094))
    ab.ring(0.01, 0.0028, seg=6, n=14, M=T(0, 0, 0.142))
    ab.xf(0, S(HEAD_S))
    arm_me = mesh_only("spr_arm_proto", ab, [M.brass])
    tip = Vector((0.11 * ca, 0, 0.062 + 0.11 * sa)) * HEAD_S
    spray_me = mesh_only("spr_spray_proto", spray_mesh(tip), [jm, sm])

    heads = []
    for grp, rows in ((0, SPR_ROWS_F), (1, SPR_ROWS_N)):
        for ri, row in enumerate(rows):
            for y in SPR_Y:
                x = row + SPR_OFF; i = len(heads)
                r = obj(f"spr_riser_{i}", riser_me, coll, loc=(x, y, 0))
                h = obj(f"spr_head_{i}", head_me, coll, loc=(x, y, RISER))
                a = obj(f"spr_arm_{i}", arm_me, coll, parent=h)
                sp = obj(f"spr_spray_{i}", spray_me, coll, parent=h)
                sp.color = (0, 0, 0, 1)
                heads.append(dict(grp=grp, head=h, arm=a, spray=sp, ph=hsh(i * 7.31 + 2.2), part=(ri == 0), cen=(math.pi if grp == 0 else 0.0)))
    # ground pipes: laterals along each row (+Y) and a header along the grove edge
    gb = MB()
    for rows in (SPR_ROWS_F, SPR_ROWS_N):
        for row in rows:
            x = row + SPR_OFF
            gb.rod((x, HEADER_Y, 0.035), (x, SPR_Y[-1] + 2.5, 0.035), 0.035, seg=10)
            gb.rod((x, HEADER_Y - 0.08, 0.05), (x, HEADER_Y + 0.08, 0.05), 0.058, seg=10)   # the tee on the header
    gb.rod((VALVE[0] - 0.3, HEADER_Y, 0.05), (min(SPR_ROWS_F) + SPR_OFF - 0.25, HEADER_Y, 0.05), 0.05, seg=12)
    gb.rod((2.6, HEADER_Y, 0.05), (max(SPR_ROWS_N) + SPR_OFF + 0.25, HEADER_Y, 0.05), 0.05, seg=12)
    gb.pipe([(2.6, HEADER_Y, 0.05), (2.2, HEADER_Y, 0.05), (2.2, HEADER_Y, -0.3)], 0.05, seg=12)
    gb.lathe([(0.0, -0.02), (0.16, -0.02), (0.15, 0.05), (0.0, 0.06)], seg=16, mi=1, M=T(2.2, HEADER_Y, 0))
    make("spr_ground_pipes", gb, [M.galv, M.concrete], coll)

    def update(farmer_on, neigh_on, t):
        set_time((jm, sm), t)
        tc = spray_tint()
        for m in (jm, sm): m.node_tree.nodes["tint"].outputs[0].default_value = tc
        for h in heads:
            on = clamp01(neigh_on if h["grp"] else farmer_on); run = on > 0.001
            if h["part"]:
                ph = (t * 0.21 if run else 0.0) + h["ph"] * TAU
                th = h["cen"] + 1.2 * math.sin(ph); rev = math.cos(ph) < 0
            else:
                th = h["ph"] * TAU + (t * (0.2 + 0.1 * h["ph"]) if run else 0.0); rev = False
            sw = (max(0.0, math.sin(t * 11.3 + h["ph"] * 40.0)) ** 3) * 0.9 * min(1.0, on * 2) if run else 0.0
            h["head"].rotation_euler.z = th
            h["arm"].rotation_euler.z = -sw
            k = 0.55 + 0.45 * on
            sp = h["spray"]; sp.scale = (k, -k if rev else k, 1.0); sp.color = (on, 0.0, 0.0, 1.0)
            sp.hide_render = not run
    return update


# ------------------------------------------------------------------ helpers for the props below
def bevel(ob, w, seg=3, angle=30.0):
    """rounded edges (a static modifier, evaluated once)"""
    md = ob.modifiers.new("bevel", "BEVEL"); md.width = w; md.segments = seg
    md.limit_method = "ANGLE"; md.angle_limit = math.radians(angle); md.use_clamp_overlap = True
    return ob

def catmull(pts, n=8):
    """a smooth curve through the points (Catmull-Rom), n steps per span"""
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; res = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            res.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    res.append(P[-2]); return res

def objcol(nt):
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    return oi, oc

def paint_mat(name, color, rust=0.5, rough=0.4, coat=0.35, tile=0.9, zr=(0.3, 0.8), fade=0.12):
    """painted steel with a clear coat, a little sun-faded; rust creeps up from the lower edges in ragged patches
    (rusty_metal_05, box-projected in object space)"""
    m, nt = mat_new(name)
    bs = principled(nt, **{"Specular IOR Level": 0.5}); out(nt, bs.outputs[0])
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nd(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1 / tile); ln(nt, tc.outputs["Object"], mp.inputs["Vector"])
    def im(sfx, cs):
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = img(f"rusty_metal_05_{sfx}.jpg", cs); n.projection = "BOX"; n.projection_blend = 0.35
        ln(nt, mp.outputs[0], n.inputs[0]); return n.outputs[0]
    rc, rr, rn = im("diff", "sRGB"), im("rough", "Non-Color"), im("nor", "Non-Color")
    sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["Object"], sp.inputs[0])
    nz = nd(nt, "ShaderNodeTexNoise", Scale=2.4, Detail=6.0, Roughness=0.62); ln(nt, tc.outputs["Object"], nz.inputs["Vector"])
    nz2 = nd(nt, "ShaderNodeTexNoise", Scale=0.7, Detail=2.0, Roughness=0.5); ln(nt, tc.outputs["Object"], nz2.inputs["Vector"])
    low = mrange(nt, sp.outputs[2], zr[1], zr[0])
    msk = math_(nt, "ADD", math_(nt, "MULTIPLY", low, 0.55), math_(nt, "MULTIPLY", nz.outputs["Fac"], 0.75))
    mask = mrange(nt, msk, 1.0 - 0.32 * rust, 1.06 - 0.32 * rust)
    pc = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, nz2.outputs["Fac"], pc.inputs[0])
    c = lin(color) if isinstance(color, str) else color
    pc.inputs[1].default_value = c; pc.inputs[2].default_value = tuple(min(1.0, x * (1 + fade * 2.5) + fade * 0.08) for x in c[:3]) + (1,)
    dirt = nd(nt, "ShaderNodeMixRGB", blend_type="MULTIPLY"); ln(nt, math_(nt, "MULTIPLY", low, 0.45), dirt.inputs[0])
    ln(nt, pc.outputs[0], dirt.inputs[1]); dirt.inputs[2].default_value = (0.45, 0.38, 0.3, 1)
    bc = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, mask, bc.inputs[0]); ln(nt, dirt.outputs[0], bc.inputs[1]); ln(nt, rc, bc.inputs[2])
    ln(nt, bc.outputs[0], bs.inputs["Base Color"])
    rg = nd(nt, "ShaderNodeMapRange", clamp=True); ln(nt, mask, rg.inputs["Value"]); rg.inputs["To Min"].default_value = rough; ln(nt, rr, rg.inputs["To Max"])
    ln(nt, rg.outputs[0], bs.inputs["Roughness"])
    ln(nt, math_(nt, "MULTIPLY", math_(nt, "SUBTRACT", 1.0, mask), coat), bs.inputs["Coat Weight"])
    nm = nd(nt, "ShaderNodeNormalMap"); ln(nt, rn, nm.inputs["Color"]); ln(nt, math_(nt, "ADD", 0.08, math_(nt, "MULTIPLY", mask, 0.9)), nm.inputs["Strength"])
    ln(nt, nm.outputs[0], bs.inputs["Normal"])
    return m

def fabric_mat(name, rough=0.92):
    """woven fabric; colour from the object colour (one material for every chair)"""
    m, nt = mat_new(name)
    oi, oc = objcol(nt)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nd(nt, "ShaderNodeTexNoise", Scale=9.0, Detail=4.0, Roughness=0.6); ln(nt, tc.outputs["Object"], nz.inputs["Vector"])
    mx = nd(nt, "ShaderNodeMixRGB", blend_type="MULTIPLY"); mx.inputs[0].default_value = 1.0
    ln(nt, oi.outputs["Color"], mx.inputs[1]); ln(nt, mrange(nt, nz.outputs["Fac"], 0.3, 0.7, 0.82, 1.08, False), mx.inputs[2])
    wv = nd(nt, "ShaderNodeTexWave", wave_type="BANDS", bands_direction="X", Scale=900.0, Distortion=0.0); ln(nt, tc.outputs["Object"], wv.inputs["Vector"])
    wv2 = nd(nt, "ShaderNodeTexWave", wave_type="BANDS", bands_direction="Y", Scale=900.0, Distortion=0.0); ln(nt, tc.outputs["Object"], wv2.inputs["Vector"])
    bp = nd(nt, "ShaderNodeBump", Strength=0.12, Distance=0.0005); ln(nt, math_(nt, "MAXIMUM", wv.outputs["Fac"], wv2.outputs["Fac"]), bp.inputs["Height"])
    bs = principled(nt, **{"Roughness": rough, "Sheen Weight": 0.6, "Specular IOR Level": 0.3})
    ln(nt, mx.outputs[0], bs.inputs["Base Color"]); ln(nt, bp.outputs[0], bs.inputs["Normal"]); out(nt, bs.outputs[0])
    return m

def lens_mat(name, base, emit, k, rough=0.06):
    """glass lens over a reflector; glows with Object colour R (x k)"""
    m = plain(name, base, rough=rough, coat=1.0, spec=1.0); nt = m.node_tree; bs = nt.nodes[m["bsdf"]]
    oi, oc = objcol(nt)
    bs.inputs["Emission Color"].default_value = lin(emit) if isinstance(emit, str) else emit
    ln(nt, math_(nt, "MULTIPLY", oc.outputs[0], k), bs.inputs["Emission Strength"])
    return m

FONTS = {}
def text(name, body, size, path, mat, coll, parent=None, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), align="CENTER", extrude=0.0006):
    """a text object (Inter); default orientation reads from -Y"""
    if path not in FONTS: FONTS[path] = bpy.data.fonts.load(path, check_existing=True)
    cu = bpy.data.curves.new(name, "FONT"); cu.body = body; cu.font = FONTS[path]; cu.size = size
    cu.align_x = align; cu.align_y = "CENTER"; cu.extrude = extrude; cu.materials.append(mat)
    return obj(name, cu, coll, parent, loc, rot)

def cam_info():
    """(position, forward) of the scene camera, or None: lights switch off when they cannot be seen"""
    cam = bpy.context.scene.camera
    if cam is None: return None
    mw = cam.matrix_world; return mw.translation.copy(), -Vector(mw.col[2][:3]).normalized()

def cam_macro(dist=1.0):
    """True when one of these props (not a fire barrel) fills the middle of the frame within dist m of the camera,
    e.g. the hand-warmer macro: far barrel lights are then not worth their cost (their ground discs stand in)"""
    sc = bpy.context.scene; cam = sc.camera
    if cam is None: return False
    try:
        mw = cam.matrix_world; o = mw.translation; fw = -Vector(mw.col[2][:3]).normalized()
        hit, _, _, _, ob, _ = sc.ray_cast(bpy.context.evaluated_depsgraph_get(), o, fw, distance=dist)
        if not hit or ob is None: return False
        ob = ob.original if hasattr(ob, "original") else ob
        props = COLL.get("root")
        return bool(props and ob.name in props.all_objects and not ob.name.startswith("fire_"))
    except Exception:
        return False

def in_view(p, r):
    """does a sphere (centre p, radius r) reach into the scene camera's frustum? True when there is no camera"""
    sc = bpy.context.scene; cam = sc.camera
    if cam is None or cam.type != "CAMERA": return True
    q = cam.matrix_world.inverted() @ Vector(p); d = -q.z
    if d < -r: return False
    rx, ry = sc.render.resolution_x * sc.render.pixel_aspect_x, sc.render.resolution_y * sc.render.pixel_aspect_y
    cd = cam.data; fit = cd.sensor_fit
    if fit == "AUTO": fit = "HORIZONTAL" if rx >= ry else "VERTICAL"
    t = math.tan(cd.angle * 0.5)
    th, tv = (t, t * ry / rx) if fit == "HORIZONTAL" else (t * rx / ry, t)
    for tt, u in ((th, q.x), (tv, q.y)):
        if (abs(u) - d * tt) / math.sqrt(1 + tt * tt) > r: return False
    return True


# ------------------------------------------------------------------ fire barrels
BAR_R, BAR_H = 0.29, 0.88
FIRE_LIGHTS = int(os.environ.get("PROPS_FIRE_LIGHTS", "2"))        # point lights shared by the barrels: the ones nearest the camera (each ~0.2 s/frame)
FIRE_SHADOW = os.environ.get("PROPS_FIRE_SHADOW", "0") == "1"      # soft shadows from them: very costly in EEVEE (cube maps per sample)
FIRE_CUT = float(os.environ.get("PROPS_FIRE_CUT", "9"))            # light reach (m)
FIRE_W = 130.0
FIRE_SEEN = 4.0                                                    # a barrel gets a light only if this much of its surroundings is in frame
TONGUES = [  # dx, dy, height, base radius, lean about x, lean about y (each leans outward)
    (0.0, 0.0, 1.15, 0.23, 0.0, 0.0), (0.09, 0.05, 0.85, 0.19, -0.08, 0.15), (-0.1, 0.04, 0.95, 0.19, -0.07, -0.16),
    (0.03, -0.1, 0.75, 0.2, 0.16, 0.04), (-0.04, 0.1, 0.7, 0.18, -0.15, -0.03), (0.1, -0.07, 0.55, 0.17, 0.12, 0.18)]

def build_fires(M, coll):
    fo, fc, smk, emb = flame_mat("fx_flame", False), flame_mat("fx_flame_core", True), smoke_mat("fx_smoke"), ember_mat("fx_embers")
    gdm = glow_disc_mat("fx_fire_pool", (1.0, 0.42, 0.13, 1), 0.3)
    soot = glow_photo(photo("p_soot", "rusty_metal_05", 0.9, tint="#5a4436", rough=1.0, metal=0.2), "p_soot_glow", (1.0, 0.36, 0.08, 1), 1.4, 0.45, 0.85)
    # barrel shell (rust outside, sooty glowing inside), the coals
    bb = MB()
    bb.lathe([(BAR_R, 0.0), (BAR_R, BAR_H)], seg=36)
    bb.ring(BAR_R, 0.012, seg=8, n=40, M=T(0, 0, BAR_H))
    for z in (0.015, BAR_H * 0.34, BAR_H * 0.67): bb.ring(BAR_R + 0.002, 0.008, seg=6, n=40, M=T(0, 0, z))
    bb.lathe([(BAR_R - 0.006, BAR_H - 0.004), (BAR_R - 0.006, 0.3)], seg=36, mi=1)
    bb.lathe([(0.0, 0.70), (BAR_R - 0.007, 0.70)][::-1], seg=36, mi=2)
    barrel_me = mesh_only("fire_barrel_proto", bb, [M.rust, soot, emb])
    # flame: several tongues of uneven height leaning outward + a short hot core in the mouth
    def shell(h, r, n):
        return [(r * (math.sin(min(1.0, (i / n) / 0.3) * math.pi / 2) ** 0.5) * (1 - i / n) ** 0.65, h * i / n) for i in range(n + 1)]
    flb = MB(); flb.has_col = True
    def tongue(dx, dy, h, r, ax, ay, mi, seed, seg, n=14):
        st = len(flb.v)
        flb.lathe(shell(h, r, n), seg=seg, mi=mi, M=T(dx, dy, 0) @ R(ax, ay, 0))
        for k in range(seg):
            for i in range(n + 1): flb.c[st + k * (n + 1) + i] = (i / n, seed, 0.0, 1.0)
    for k, tg in enumerate(TONGUES): tongue(*tg, 0, hsh(k * 3.7 + 1.3), 14)
    tongue(0.0, 0.0, 0.5, 0.26, 0.0, 0.0, 1, 0.37, 18)
    flame_me = mesh_only("fire_flame_proto", flb, [fo, fc])
    pb = MB(); pb.lathe([(math.sin(math.pi * i / 8) * 0.5, -0.5 * math.cos(math.pi * i / 8)) for i in range(9)], seg=12)
    puff_me = mesh_only("fx_puff_proto", pb, [smk])
    gd = MB(); gd.grid(lambda u, v: Vector((1.9 * u * math.cos(TAU * v), 1.9 * u * math.sin(TAU * v), 0.0)), 5, 24, uv=lambda u, v: (u, v))
    pool_me = mesh_only("fx_pool_proto", gd, [gdm])

    bars = []
    for i, (x, y, z) in enumerate(BARRELS):
        b = obj(f"fire_barrel_{i}", barrel_me, coll, loc=(x, y, z), rot=(0.012 * math.sin(i * 3.1), 0.01 * math.cos(i * 2.3), (hsh(i + 0.3) - 0.5) * 0.6))
        if i % 3 == 1:
            b.material_slots[0].link = "OBJECT"; b.material_slots[0].material = M.rustred
        b.color = (0, 0, 0, 1)
        f = obj(f"fire_flame_{i}", flame_me, coll, parent=b, loc=(0, 0, 0.76), rot=(0, 0, hsh(i * 2.9) * TAU)); f.color = (0, 0, 0, 1)
        pool = obj(f"fire_pool_{i}", pool_me, coll, loc=(x, y, z + 0.035)); pool.color = (0, 0, 0, 1)
        puffs = []
        for j in range(4):
            p = obj(f"fire_smoke_{i}_{j}", puff_me, coll, loc=(x, y, 2.0)); p.color = (0, 0, 0, 1); puffs.append(p)
        bars.append(dict(b=b, f=f, pool=pool, puffs=puffs, s=hsh(i * 1.7 + 0.4), x=x, y=y, z=z))
    lights = []
    for k in range(max(0, min(FIRE_LIGHTS, len(BARRELS)))):
        ld = bpy.data.lights.new(f"fire_light_{k}", "POINT"); ld.color = (1.0, 0.5, 0.18); ld.energy = 0.0
        ld.shadow_soft_size = 0.2; ld.use_shadow = FIRE_SHADOW; ld.use_custom_distance = True; ld.cutoff_distance = FIRE_CUT
        lo = obj(f"fire_light_{k}", ld, coll, loc=(0, 0, -50)); lo.hide_render = True; lights.append(lo)

    def update(lit_list, t):
        set_time((fo, fc, smk, emb), t)
        cand = []
        for i, B in enumerate(bars):
            L = clamp01(lit_list[i] if i < len(lit_list) else 0.0); s = B["s"]
            fl = 1 + 0.1 * math.sin(11.3 * t + s * 17) + 0.06 * math.sin(23.1 * t + s * 5) + 0.04 * math.sin(37.7 * t + s * 3)
            amt = sstep(0.0, 0.2, L)
            hk = (0.35 + 0.65 * L) * (0.93 + 0.07 * math.sin(5.3 * t + s * 9))
            f = B["f"]; f.hide_render = amt <= 0.001
            f.scale = (0.75 + 0.25 * L, 0.75 + 0.25 * L, hk); f.color = (amt * fl, 0, 0, 1)
            B["b"].color = (L * fl, 0, 0, 1)
            B["pool"].hide_render = L <= 0.001
            for j, p in enumerate(B["puffs"]):
                age = fract(t * 0.21 + j / 4 + s)
                p.hide_render = L <= 0.001
                p.location = (B["x"] + 0.55 * age + 0.06 * math.sin(t * 0.7 + j), B["y"] + 0.25 * age, B["z"] + 1.3 + 0.6 * L + 2.6 * age)
                sc = (0.32 + 1.05 * age) * (0.7 + 0.3 * L); p.scale = (sc, sc, sc * 0.85)
                p.color = (0.28 * L * math.sin(math.pi * age) ** 1.2, 0.12, L * (1 - age) * 0.6, 1)
            if L > 0.001: cand.append((i, Vector((B["x"], B["y"], B["z"] + 1.45)), FIRE_W * L * fl))
        # the lights: one per barrel, or (fewer lights) the barrels nearest the camera get them. A light fades out
        # when the camera is far from it (its ground glow disc carries the look there); the disc is stronger without it
        ci = cam_info()
        if ci and len(lights) < len(bars):
            cp, fw = ci          # only barrels whose lit surroundings (FIRE_SEEN m) reach into the frame; nearest first
            cand = [] if cam_macro() else [c for c in cand if in_view(c[1] - Vector((0, 0, 1.2)), FIRE_SEEN)]
            cand.sort(key=lambda c: (c[1] - cp).length)
        lf = [0.0] * len(bars)
        for k, lo in enumerate(lights):
            if k >= len(cand): lo.hide_render = True; continue
            i, p, e = cand[k]
            near, far = (FIRE_CUT + 3.0, FIRE_CUT + 8.0) if k == 0 else (FIRE_CUT - 1.0, FIRE_CUT + 2.0)   # extra lights only up close
            fade = 1.0 - sstep(near, far, (p - ci[0]).length) if ci else 1.0
            lf[i] = fade
            lo.location = p; lo.data.energy = e * fade; lo.hide_render = fade <= 0.001
        for i, B in enumerate(bars):     # a barrel with its own light needs no fake pool
            k = B["b"].color[0] * (1.0 - lf[i]); B["pool"].color = (k, 0, 0, 1); B["pool"].hide_render = k <= 0.01
    return update


# ------------------------------------------------------------------ the farmer's pump shed
ROOF_F, ROOF_B, ROOF_Y0, ROOF_Y1 = 2.5, 2.12, -1.2, 1.45       # skillion roof: high at the open front, low at the back
def roof_z(y): return ROOF_F + (ROOF_B - ROOF_F) * (y - ROOF_Y0) / (ROOF_Y1 - ROOF_Y0)
CORR = 3.66 / 61                                                 # corrugation pitch of the roof texture (61 per tile)

PX = 0.62                                                      # the pump's x in the shed (engine at -0.35)

def build_pump(M, coll):
    """an open lean-to over a pad: back and east walls of weathered boards, a rusty corrugated roof, a hanging bulb;
    a green hit-and-miss engine belted to a red centrifugal pump (suction down the well, discharge out the east wall,
    a pressure gauge); the exhaust stack pokes out under the front eave"""
    root = empty("pump_root", coll, loc=PUMP)
    exh = smoke_mat("fx_exhaust")
    bulbm = lens_mat("m_shed_bulb", "#fff4dc", (1.0, 0.78, 0.48, 1), 9.0, rough=0.2)
    enamel = plain("m_enamel_green", "#2d5a3c", rough=0.3, coat=0.4); enamel_w = plain("m_enamel_white", "#efece2", rough=0.35)
    water = plain("m_water_dark", "#0a1418", rough=0.04, spec=0.9)
    gface = plain("m_gauge_face", "#f1eee6", rough=0.4); ink = plain("m_ink", "#18181c", rough=0.5); red = plain("m_needle", "#c8231c", rough=0.4)
    # ---- shed (static): 0 planks, 1 concrete, 2 roof, 3 dark timber, 4 iron, 5 red paint, 6 enamel green, 7 enamel white, 8 galv
    sb = MB()
    sb.box(3.8, 2.65, 0.1, (0, 0.17, -0.04), mi=1)
    sb.box(3.62, 0.04, roof_z(1.32) - 0.08, (0, 1.32, 0.06), mi=0)
    ze = lambda y: roof_z(y) - 0.05
    sb.prism([(-0.95, 0.06), (1.34, 0.06), (1.34, ze(1.34)), (-0.95, ze(-0.95))], 0.04, mi=0, M=T(1.78, 0, 0) @ R(0, 0, math.pi / 2))
    for (x, y) in ((-1.75, -0.95), (1.73, -0.95), (-1.75, 1.28)):
        sb.box(0.1, 0.1, ze(y) - 0.06, (x, y, 0.06), mi=3)
    sb.box(3.7, 0.1, 0.14, (0, -0.95, roof_z(-0.95) - 0.155), mi=3)
    a = math.atan2(roof_z(1.3) - roof_z(-0.95), 2.25)
    sb.box(0.1, 2.36, 0.14, (0, 0, 0), mi=3, M=T(-1.75, 0.175, (roof_z(-0.95) + roof_z(1.3)) / 2 - 0.085) @ R(a, 0, 0), z0=False)
    ph = -0.3576
    sb.grid(lambda u, v: Vector((-2.0 + 4.0 * u, ROOF_Y0 + (ROOF_Y1 - ROOF_Y0) * v, roof_z(ROOF_Y0 + (ROOF_Y1 - ROOF_Y0) * v) + 0.012 * math.sin(TAU * (-2.0 + 4.0 * u) / CORR + ph))),
            int(4.0 / CORR * 6), 2, mi=2, uv=lambda u, v: (-2.0 + 4.0 * u, v * (ROOF_Y1 - ROOF_Y0) * 1.01))
    sb.box(4.0, 0.025, 0.12, (0, ROOF_Y0 + 0.012, roof_z(ROOF_Y0) - 0.13), mi=3)
    # shelf with two oil cans and a box; a fuel tank on brackets over the engine with its line
    sb.box(1.0, 0.24, 0.03, (-1.0, 1.18, 1.25), mi=3)
    sb.lathe([(0.055, 1.28), (0.055, 1.43), (0.03, 1.47), (0.012, 1.5), (0.0, 1.5)], seg=14, mi=5, M=T(-1.3, 1.17, 0))
    sb.lathe([(0.045, 1.28), (0.045, 1.4), (0.0, 1.41)], seg=14, mi=6, M=T(-1.12, 1.2, 0))
    sb.box(0.22, 0.16, 0.14, (-0.75, 1.18, 1.28), mi=3)
    sb.lathe([(0.0, -0.24), (0.11, -0.24), (0.12, -0.22), (0.12, 0.22), (0.11, 0.24), (0.0, 0.24)], seg=18, mi=6, M=T(-0.35, 1.16, 1.62) @ R(0, math.pi / 2, 0))
    for dx in (-0.15, 0.15): sb.box(0.04, 0.16, 0.12, (-0.35 + dx, 1.22, 1.46), mi=4)
    sb.pipe([(-0.35, 1.1, 1.5), (-0.35, 1.0, 1.4), (-0.3, 0.72, 0.95), (-0.25, 0.66, 0.78)], 0.006, bend=0.06, seg=6, mi=4)
    # the pump: base, volute (axis along Y), bearing, suction down the well, discharge up and out of the east wall
    sb.box(0.36, 0.4, 0.12, (PX, 0.6, 0.06), mi=4)
    sb.lathe([(0.0, -0.07), (0.15, -0.07), (0.17, -0.05), (0.17, 0.05), (0.15, 0.07), (0.0, 0.07)], seg=24, mi=5, M=T(PX, 0.6, 0.38) @ R(-math.pi / 2, 0, 0))
    sb.rod((PX, 0.53, 0.38), (PX, 0.14, 0.38), 0.028, seg=10, mi=4)
    sb.box(0.1, 0.12, 0.2, (PX, 0.33, 0.18), mi=4)
    sb.pipe([(PX, 0.67, 0.38), (PX, 1.0, 0.38), (PX, 1.0, -0.3)], 0.045, bend=0.12, seg=12, mi=8)
    sb.lathe([(0.0, 0.04), (0.17, 0.04), (0.16, 0.12), (0.0, 0.13)], seg=18, mi=1, M=T(PX, 1.0, 0))
    sb.pipe([(PX, 0.6, 0.53), (PX, 0.6, 1.02), (1.95, 0.6, 1.02), (1.95, 0.6, -0.2)], 0.045, bend=0.14, seg=12, mi=8)
    sb.rod((PX, 0.6, 0.86), (PX, 0.47, 0.86), 0.012, seg=8, mi=4)
    sb.lathe([(0.0, -0.022), (0.072, -0.022), (0.075, -0.015), (0.075, 0.012), (0.066, 0.016), (0.0, 0.016)], seg=28, mi=4, M=T(PX, 0.445, 0.86) @ R(math.pi / 2, 0, 0))
    # the bulb: cord, enamel shade
    bx, by = 0.15, 0.1; bz = roof_z(by) - 0.32
    sb.rod((bx, by, roof_z(by)), (bx, by, bz + 0.005), 0.004, seg=6, mi=4)
    sh = [(0.135, -0.095), (0.13, -0.09), (0.05, -0.02), (0.02, 0.0), (0.0, 0.006)]
    sb.lathe(sh, seg=20, mi=6, M=T(bx, by, bz)); sb.lathe([(r * 0.97, z - 0.003) for (r, z) in sh][::-1], seg=20, mi=7, M=T(bx, by, bz))
    make("pump_shed", sb, [M.planks, M.concrete, M.roof, M.planks_dark, M.iron, M.redpaint, enamel, enamel_w, M.galv], coll, parent=root)
    bm = MB(); bm.lathe([(math.sin(math.pi * i / 8) * 0.032 + (0.008 if i > 5 else 0), -0.03 - 0.032 * math.cos(math.pi * i / 8)) for i in range(9)], seg=14)
    bulb = make("pump_bulb", bm, [bulbm], coll, parent=root, loc=(bx, by, bz - 0.02)); bulb.color = (1, 0, 0, 1)
    ld = bpy.data.lights.new("pump_bulb_light", "POINT"); ld.color = (1.0, 0.74, 0.46); ld.energy = 40.0
    ld.shadow_soft_size = 0.05; ld.use_shadow = False; ld.use_custom_distance = True; ld.cutoff_distance = 6.5
    blo = obj("pump_bulb_light", ld, coll, parent=root, loc=(bx, by, bz - 0.12))
    # the gauge face (static) and its needle
    gb = MB(); gb.lathe([(0.064, 0.0), (0.0, 0.0)], seg=28, M=T(PX, 0.4225, 0.86) @ R(math.pi / 2, 0, 0))
    gt = MB()
    for k in range(9):
        th = math.radians(-135 + 270 * k / 8); L_ = 0.014 if k % 2 == 0 else 0.009
        c, s_ = math.sin(th), math.cos(th)
        gt.box(0.0025, 0.002, L_, (0, 0, 0), M=T(PX + c * (0.055 - L_ / 2), 0.4215, 0.86 + s_ * (0.055 - L_ / 2)) @ R(0, th, 0), z0=False)
    make("pump_gauge_face", gb, [gface], coll, parent=root); make("pump_gauge_ticks", gt, [ink], coll, parent=root)
    nb = MB(); nb.box(0.004, 0.002, 0.05, (0, 0, -0.006)); nb.lathe([(0.0, -0.002), (0.007, -0.002), (0.007, 0.003), (0.0, 0.004)], seg=12, M=R(math.pi / 2, 0, 0))
    needle = make("pump_gauge_needle", nb, [red], coll, parent=root, loc=(PX, 0.418, 0.86))
    # ---- the engine (one object that shakes) with its flywheels, pulleys and belt as children
    E0 = Vector((-0.35, 0.6, 0.06))
    eng = empty("pump_engine", coll, parent=root, loc=E0)
    eb = MB()   # 0 green, 1 iron, 2 wood, 3 brass, 4 steel, 5 rust, 6 water
    for x in (-0.22, 0.22): eb.box(0.12, 1.0, 0.1, (x, 0, 0), mi=2)
    eb.box(0.66, 0.56, 0.06, (0.12, 0, 0.1), mi=1)
    eb.box(0.36, 0.42, 0.24, (0, 0, 0.16), mi=0)
    eb.lathe([(0.0, -0.21), (0.17, -0.21), (0.2, -0.18), (0.2, 0.18), (0.17, 0.21), (0.0, 0.21)], seg=24, mi=0, M=T(0, 0, 0.45) @ R(-math.pi / 2, 0, 0))
    eb.rod((0.15, 0, 0.42), (0.55, 0, 0.42), 0.14, seg=20, mi=0)
    eb.rod((0.55, 0, 0.42), (0.6, 0, 0.42), 0.12, 0.11, seg=20, mi=1)
    for (sx, sy, cx, cy) in ((0.34, 0.025, 0.36, 0.1375), (0.34, 0.025, 0.36, -0.1375), (0.025, 0.3, 0.5275, 0.0), (0.025, 0.3, 0.1925, 0.0)):
        eb.box(sx, sy, 0.26, (cx, cy, 0.5), mi=0)
    eb.box(0.3, 0.26, 0.004, (0.36, 0, 0.71), mi=6)
    eb.rod((0, -0.56, 0.45), (0, 0.5, 0.45), 0.03, seg=10, mi=4)
    eb.lathe([(0.03, 0.0), (0.03, 0.05), (0.022, 0.07), (0.026, 0.09), (0.0, 0.1)], seg=12, mi=3, M=T(0.0, 0.0, 0.64))
    eb.rod((0.2, 0.12, 0.62), (0.2, 0.25, 0.62), 0.018, seg=8, mi=3)
    eb.pipe([(0.58, 0, 0.5), (0.58, 0, 1.15), (0.58, -1.45, 1.15), (0.58, -1.45, 1.38)], 0.035, bend=0.14, seg=12, mi=5)
    eb.lathe([(0.0, 0.74), (0.06, 0.74), (0.075, 0.77), (0.075, 0.99), (0.06, 1.02), (0.0, 1.02)], seg=16, mi=5, M=T(0.58, 0, 0))
    make("pump_engine_body", eb, [M.green, M.iron, M.wood, M.brass, M.steel, M.rust, water], coll, parent=eng)
    fb = MB()
    fb.ring(0.4, 1.0, seg=4, n=56, prof=[(-0.035, -0.024), (0.035, -0.024), (0.035, 0.024), (-0.035, 0.024)])
    fb.lathe([(0.075, -0.05), (0.075, 0.05)], seg=16, mi=0)
    fb.lathe([(0.0, -0.05), (0.075, -0.05)][::-1], seg=16, mi=0); fb.lathe([(0.0, 0.05), (0.075, 0.05)], seg=16, mi=0)
    for k in range(6):
        th = TAU * k / 6
        fb.rod((0.07 * math.cos(th), 0.07 * math.sin(th), 0), (0.38 * math.cos(th), 0.38 * math.sin(th), 0), 0.024, 0.016, seg=8, mi=0)
    fb.xf(0, R(-math.pi / 2, 0, 0))
    fly_me = mesh_only("pump_flywheel_proto", fb, [M.green])
    flys = [obj(f"pump_flywheel_{k}", fly_me, coll, parent=eng, loc=(0, y, 0.45)) for k, y in enumerate((-0.31, 0.31))]
    def pulley(r, w):
        pb_ = MB(); pb_.lathe([(0.0, -w / 2), (r, -w / 2), (r * 0.92, -w / 2 + 0.01), (r * 0.92, w / 2 - 0.01), (r, w / 2), (0.0, w / 2)], seg=28, M=R(-math.pi / 2, 0, 0))
        for k in range(4): pb_.box(0.01, 0.002, r * 1.6, (0, -w / 2 - 0.001, 0), M=R(0, math.pi / 4 * k, 0), z0=False)
        return pb_
    pe = make("pump_pulley_engine", pulley(0.11, 0.07), [M.iron], coll, parent=eng, loc=(0, -0.52, 0.45))
    pp = make("pump_pulley_pump", pulley(0.075, 0.06), [M.iron], coll, parent=root, loc=(PX, 0.08, 0.38))
    # belt (in engine space) around both pulleys
    Ec, Pc = Vector((0.0, 0.45)), Vector((PX - E0.x, 0.38 - E0.z)); rE, rP = 0.112, 0.077
    dv = Pc - Ec; D = dv.length; phi = math.atan2(dv.y, dv.x); beta = math.asin((rE - rP) / D)
    pts = []
    for k in range(17):
        a_ = phi + math.pi / 2 + beta + (math.pi - 2 * beta) * k / 16; pts.append((Ec.x + rE * math.cos(a_), -0.52, Ec.y + rE * math.sin(a_)))
    for k in range(13):
        a_ = phi - math.pi / 2 - beta + (math.pi + 2 * beta) * k / 12; pts.append((Pc.x + rP * math.cos(a_), -0.52, Pc.y + rP * math.sin(a_)))
    bl = MB(); bl.sweep(pts, 1.0, closed=True, prof=[(-0.028, -0.004), (0.028, -0.004), (0.028, 0.004), (-0.028, 0.004)], up=(0, 1, 0))
    make("pump_belt", bl, [M.rubber], coll, parent=eng)
    # exhaust puffs
    pf = MB(); pf.lathe([(math.sin(math.pi * i / 8) * 0.5, -0.5 * math.cos(math.pi * i / 8)) for i in range(9)], seg=12)
    pf_me = mesh_only("pump_puff_proto", pf, [exh])
    STACK = Vector(PUMP) + E0 + Vector((0.58, -1.45, 1.42))
    puffs = []
    for j in range(6):
        p = obj(f"pump_puff_{j}", pf_me, coll, loc=STACK); p.color = (0, 0, 0, 1); puffs.append(p)
    st = {"t": None, "a": 0.0}
    shed_c = Vector(PUMP) + Vector((0, 0.2, 1.2))

    def update(choke, t):
        c = clamp01(choke)
        set_time((exh,), t)
        sput = 0.5 + 0.5 * math.sin(t * 9.1 + 2.0 * math.sin(t * 3.3))
        w = TAU * (1.5 * (1 - 0.5 * c) - 0.45 * c * sput)
        if st["t"] is not None and 0.0 < t - st["t"] < 0.5: st["a"] += w * (t - st["t"])
        else: st["a"] = w * t
        st["t"] = t; ang = st["a"]
        for f in flys: f.rotation_euler.y = ang
        pe.rotation_euler.y = ang; pp.rotation_euler.y = ang * rE / rP
        beat = math.exp(-fract(t / 1.1) * 9.0)          # the hit-and-miss beat: a kick every ~1.1 s
        j0 = 0.0012 + 0.011 * c
        eng.location = E0 + Vector((j0 * (math.sin(t * 37.0) * (0.4 + beat) + 0.9 * c * math.sin(t * 13.1 + math.sin(t * 5.7))),
                                    j0 * 0.5 * math.sin(t * 41.3 + 1.0), j0 * 0.6 * abs(math.sin(t * 29.0)) * (0.5 + beat + c)))
        eng.rotation_euler.y = (0.002 * beat + 0.018 * c * sput) * math.sin(t * 17.0 + math.sin(t * 4.1))
        pr = (1 - 0.8 * c) * (0.93 + 0.07 * beat) + 0.04 * c * math.sin(t * 7.7)
        needle.rotation_euler.y = math.radians(-135 + 270 * 0.72 * pr)
        for j, p in enumerate(puffs):
            u = t / 2.4 + j / len(puffs); age = fract(u); cyc = math.floor(u)
            miss = hsh(cyc * 3.1 + j * 1.7) < 0.3 * c
            dens = 0.0 if miss else (0.2 + 0.62 * c)
            p.location = STACK + Vector((0.1 * age * math.sin(cyc + j) + 0.05 * math.sin(t * 1.3 + j), -0.45 * age, 1.25 * age ** 0.85))
            sc = 0.07 + (0.32 + 0.4 * c) * age; p.scale = (sc, sc, sc * 0.9)
            p.color = (dens * math.sin(math.pi * age) ** 1.3, 0.6 * (1 - c) + 0.05, 0.0, 1)
            p.hide_render = dens <= 0.001
        fk = 1.0 - c * 0.35 * (0.5 + 0.5 * math.sin(t * 23.0 + 3.0 * math.sin(t * 6.1)))
        bulb.color = (fk, 0, 0, 1); ld.energy = 40.0 * fk
        ci = cam_info(); blo.hide_render = bool(ci and ((ci[0] - shed_c).length > 9.0 or ci[1].dot(shed_c - ci[0]) < 0.0))   # only in the shed's own shots
    return update


# ------------------------------------------------------------------ the farmer's valve
def build_valve(M, coll):
    """a gate valve on the main where it rises by the fence corner; a gooseneck over to the header. The red hand wheel
    faces the lane (-Y) at ~0.9 m and its stem rises as it opens"""
    dy = HEADER_Y - VALVE[1]
    vb = MB()
    vb.lathe([(0.0, -0.02), (0.17, -0.02), (0.16, 0.06), (0.0, 0.07)], seg=18, mi=2)
    vb.rod((0, 0, -0.1), (0, 0, 0.79), 0.05, seg=14, mi=0)
    vb.lathe([(0.0, 0.77), (0.095, 0.77), (0.095, 0.8), (0.065, 0.81), (0.082, 0.85), (0.086, 0.95), (0.07, 0.99), (0.095, 1.0), (0.095, 1.03), (0.0, 1.03)], seg=24, mi=1)
    vb.rod((0, -0.04, 0.9), (0, -0.2, 0.9), 0.055, 0.04, seg=16, mi=1)
    vb.rod((0, -0.2, 0.9), (0, -0.25, 0.9), 0.03, seg=12, mi=1)
    vb.pipe([(0, 0, 1.02), (0, 0, 1.2), (0, dy, 1.2), (0, dy, 0.05), (-0.32, dy, 0.05)], 0.05, bend=0.18, seg=14, mi=0)
    root = make("valve_body", vb, [M.galv, M.iron, M.concrete], coll, loc=VALVE)
    sm = MB(); sm.rod((0, 0.04, 0), (0, -0.1, 0), 0.011, seg=8)
    stem = make("valve_stem", sm, [M.steel], coll, parent=root, loc=(0, -0.24, 0.9))
    wb = MB()
    wb.ring(0.15, 0.016, seg=10, n=48)
    wb.lathe([(0.032, -0.025), (0.032, 0.025)], seg=14); wb.lathe([(0.0, 0.025), (0.032, 0.025)], seg=14); wb.lathe([(0.0, -0.025), (0.032, -0.025)][::-1], seg=14)
    for k in range(4):
        th = TAU * k / 4 + 0.4
        wb.rod((0.03 * math.cos(th), 0.03 * math.sin(th), 0), (0.145 * math.cos(th), 0.145 * math.sin(th), 0.0), 0.012, 0.01, seg=8)
    wb.xf(0, R(-math.pi / 2, 0, 0))
    wheel = make("valve_wheel", wb, [M.redpaint], coll, parent=root, loc=(0, -0.3, 0.9))
    def update(open_):
        o = clamp01(open_)
        wheel.rotation_euler.y = -o * 2.5 * TAU
        wheel.location.y = -0.3 - 0.05 * o; stem.location.y = -0.24 - 0.05 * o
    return update


# ------------------------------------------------------------------ the two thermometers (explanation shots)
THERMO_AIR = (-3.62, -6.1, 1.0)           # on its own stake in the open, left of the hero tree
THERMO_FRUIT = (-3.33, -5.42, 1.42)       # hanging from a branch beside the hero orange, probe cable into the orange
THERMO_S = 1.3                            # board 0.31 x 0.88 m
THERMO_CAM = (-2.70, -8.75)               # shot 14's camera (story.py); both faces turn toward it
MINUS = "−"

def build_thermos(M, coll):
    face = plain("m_thermo_face", "#f3f0e8", rough=0.35, coat=0.35); ink = plain("m_thermo_ink", "#1b1c22", rough=0.5)
    blue = plain("m_thermo_zero", "#1f63c8", rough=0.4); white = plain("m_thermo_white", "#fbfbf8", rough=0.4)
    band = {"AIR": plain("m_band_air", "#2f78c8", rough=0.35, coat=0.3), "ORANGE": plain("m_band_orange", "#ee7d16", rough=0.35, coat=0.3)}
    liquid = plain("m_thermo_red", "#d0201a", rough=0.15, coat=0.6, spec=0.8)
    glass = plain("m_thermo_glass", "#eef6ff", rough=0.03, spec=1.0, coat=1.0, alpha=0.22)
    cable = plain("m_cable", "#141414", rough=0.55)
    FONT_SEMI = FONT_BOLD.replace("ExtraBold", "SemiBold")
    z_of = lambda c: -0.19 + (c + 10.0) * 0.019
    TX = 0.04
    objs, roots, cols = [], [], []
    for label, (x, y, z) in (("AIR", THERMO_AIR), ("ORANGE", THERMO_FRUIT)):
        yaw = math.atan2(THERMO_CAM[0] - x, -(THERMO_CAM[1] - y))
        rt = empty(f"thermo_{label.lower()}", coll, loc=(x, y, z), rot=(0, 0, yaw)); rt.scale = (THERMO_S,) * 3; roots.append(rt); objs.append(rt)
        tb = MB()   # 0 wood, 1 face, 2 band, 3 ink, 4 blue
        tb.box(0.24, 0.025, 0.68, (0, 0.0125, 0), z0=False)
        tb.box(0.21, 0.006, 0.64, (0, -0.003, 0), mi=1, z0=False)
        tb.box(0.21, 0.004, 0.09, (0, -0.0075, 0.265), mi=2, z0=False)
        for c in range(-10, 11):
            L_ = 0.032 if c % 5 == 0 else 0.016; w = 0.003 if c % 5 == 0 else 0.0017
            tb.box(L_, 0.002, w, (TX - 0.017 - L_ / 2, -0.0068, z_of(c)), mi=3, z0=False)
            tb.box(L_ * 0.6, 0.002, w, (TX + 0.017 + L_ * 0.3, -0.0068, z_of(c)), mi=3, z0=False)
        tb.box(0.17, 0.0022, 0.0035, (0.0, -0.0072, z_of(0)), mi=4, z0=False)
        if label == "AIR":
            tb.box(0.05, 0.05, (z + 0.42) / THERMO_S, (0, 0.05, -z / THERMO_S), mi=0)
        else:
            tb.rod((0, 0.005, 0.34), (0, 0.03, 0.85), 0.0015, seg=5, mi=3)
            for sx in (-0.1, 0.1): tb.rod((sx, 0.005, 0.338), (0, 0.006, 0.42), 0.0015, seg=5, mi=3)
        objs.append(make(f"thermo_{label.lower()}_board", tb, [M.planks_dark, face, band[label], ink, blue], coll, parent=rt))
        gl = MB(); gl.rod((TX, -0.019, -0.255), (TX, -0.019, 0.215), 0.009, seg=14)
        gl.lathe([(math.sin(math.pi * i / 10) * 0.021, -0.021 * math.cos(math.pi * i / 10)) for i in range(11)], seg=16, M=T(TX, -0.019, -0.27))
        objs.append(make(f"thermo_{label.lower()}_glass", gl, [glass], coll, parent=rt))
        bulb = MB(); bulb.lathe([(math.sin(math.pi * i / 10) * 0.016, -0.016 * math.cos(math.pi * i / 10)) for i in range(11)], seg=14, M=T(TX, -0.019, -0.27))
        bulb.rod((TX, -0.019, -0.27), (TX, -0.019, -0.25), 0.0052, seg=10)
        objs.append(make(f"thermo_{label.lower()}_bulb", bulb, [liquid], coll, parent=rt))
        col = MB(); col.rod((0, 0, 0), (0, 0, 1.0), 0.0052, seg=10)
        co = make(f"thermo_{label.lower()}_column", col, [liquid], coll, parent=rt, loc=(TX, -0.019, -0.25)); objs.append(co); cols.append(co)
        for c in (-10, -5, 0, 5, 10):
            body = (MINUS + str(-c)) if c < 0 else str(c)
            objs.append(text(f"thermo_{label.lower()}_n{c}", body, 0.044 if c == 0 else 0.034, FONT_BOLD if c == 0 else FONT_SEMI,
                             blue if c == 0 else ink, coll, parent=rt, loc=(TX - 0.056, -0.0072, z_of(c)), align="RIGHT"))
        objs.append(text(f"thermo_{label.lower()}_unit", "°C", 0.034, FONT_BOLD, ink, coll, parent=rt, loc=(-0.04, -0.0072, -0.25)))
        objs.append(text(f"thermo_{label.lower()}_label", label, 0.052 if label == "AIR" else 0.04, FONT_BOLD, white, coll, parent=rt, loc=(0, -0.0099, 0.263)))
    # the probe: from the bottom of the ORANGE board, sagging, into the hero orange
    bpy.context.view_layer.update()
    rt = roots[1]; a = rt.matrix_world @ Vector((TX, -0.012, -0.33)); o = Vector(HERO_ORANGE)
    d = (a - o); d.z = 0; d = d.normalized() if d.length > 1e-6 else Vector((0, -1, 0))
    tip = o + d * 0.044
    mid = (a + tip) / 2; mid.z = min(a.z, tip.z) - 0.16
    pts = catmull([a, a + Vector((0, 0, -0.08)), mid, tip + d * 0.1 + Vector((0, 0, -0.03)), tip + d * 0.012], 6)
    cb = MB(); cb.sweep(pts, 0.003, seg=6)
    cb.rod(tip + d * 0.03, tip - d * 0.02, 0.0018, seg=6, mi=1)
    cb.rod(tip + d * 0.035, tip + d * 0.012, 0.0042, seg=8, mi=0)
    objs.append(make("thermo_probe", cb, [cable, M.steel], coll))
    for ob in objs: ob.hide_render = True

    def update(air_c, fruit_c):
        for co, cdeg in zip(cols, (air_c, fruit_c)):
            cdeg = max(-11.5, min(11.5, float(cdeg)))
            co.scale = (1.0, 1.0, max(0.005, z_of(cdeg) + 0.25))
        for ob in objs: ob.hide_render = False
        return roots[0], roots[1]
    return update, objs


# ------------------------------------------------------------------ the click hand warmer (macro, shot 16)
WARMER_AT = (CHAIRS[1][0] + 0.45, CHAIRS[1][1] - 0.6, 0.55)     # = story.WARMER_AT: on the cooler lid by the middle chair
COOLER_TOP = 0.545
POUCH_W, POUCH_H, DISC_Y = 0.072, 0.1, 0.07
WARMER_TILT, WARMER_YAW = math.radians(30), math.radians(-20)  # leaning back against the crisps bag, facing the macro camera
# (a steeper lean mirrors the night key, which sits behind the macro camera, straight into the lens)

def warmer_mat(name):
    """the pouch: honey-clear gel that turns to white radial crystal spreading from the steel disc. Object colour
    R = crystal (0..1). Opaque on purpose (a lit blend cost ~0.5 s/frame at macro size): the gel is shaded as the
    pale lid seen through it, deeper where the pouch is thick, glossy on top; the disc shows through as steel"""
    m, nt = mat_new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["Object"], sp.inputs[0])
    oi, oc = objcol(nt); c = oc.outputs[0]
    x, y = sp.outputs[0], sp.outputs[1]
    dx, dy = x, math_(nt, "SUBTRACT", y, DISC_Y)
    r = math_(nt, "SQRT", math_(nt, "ADD", math_(nt, "MULTIPLY", dx, dx), math_(nt, "MULTIPLY", dy, dy)))
    ang = math_(nt, "ARCTAN2", dy, dx)
    cv = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, math_(nt, "MULTIPLY", math_(nt, "COSINE", ang), 2.2), cv.inputs[0])
    ln(nt, math_(nt, "MULTIPLY", math_(nt, "SINE", ang), 2.2), cv.inputs[1]); ln(nt, math_(nt, "MULTIPLY", c, 1.5), cv.inputs[2])
    spk = nd(nt, "ShaderNodeTexNoise", Scale=1.6, Detail=3.0, Roughness=0.7); ln(nt, cv.outputs[0], spk.inputs["Vector"])
    front = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", c, 0.125), math_(nt, "ADD", 0.55, math_(nt, "MULTIPLY", spk.outputs["Fac"], 0.9)))
    cry = mrange(nt, math_(nt, "SUBTRACT", r, front), -0.003, 0.0015, 1.0, 0.0)
    ax, ay = math_(nt, "ABSOLUTE", x), y
    seal = math_(nt, "MAXIMUM", mrange(nt, ax, POUCH_W / 2 - 0.0055, POUCH_W / 2 - 0.0035), math_(nt, "MAXIMUM", mrange(nt, ay, 0.0055, 0.0035), mrange(nt, ay, POUCH_H - 0.0055, POUCH_H - 0.0035)))
    cry = math_(nt, "MULTIPLY", cry, math_(nt, "SUBTRACT", 1.0, seal))
    cv2 = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, math_(nt, "MULTIPLY", math_(nt, "COSINE", ang), 16.0), cv2.inputs[0])
    ln(nt, math_(nt, "MULTIPLY", math_(nt, "SINE", ang), 16.0), cv2.inputs[1]); ln(nt, math_(nt, "MULTIPLY", r, 14.0), cv2.inputs[2])
    ndl = nd(nt, "ShaderNodeTexNoise", Scale=1.0, Detail=3.0, Roughness=0.6); ln(nt, cv2.outputs[0], ndl.inputs["Vector"])
    needles = mrange(nt, ndl.outputs["Fac"], 0.3, 0.72)
    wc = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, needles, wc.inputs[0]); wc.inputs[1].default_value = (0.27, 0.262, 0.245, 1); wc.inputs[2].default_value = (0.4, 0.395, 0.375, 1)
    # the gel: the lid seen through it, honey-tinted where it is thick
    thick = mrange(nt, math_(nt, "ABSOLUTE", sp.outputs[2]), 0.0005, 0.0072)
    gel = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, thick, gel.inputs[0])
    gel.inputs[1].default_value = (0.42, 0.41, 0.37, 1); gel.inputs[2].default_value = (0.3, 0.235, 0.095, 1)
    # the steel disc under the film, with one pressed ring
    dm = mrange(nt, r, 0.0119, 0.0109)
    groove = mrange(nt, math_(nt, "ABSOLUTE", math_(nt, "SUBTRACT", r, 0.0078)), 0.0011, 0.0004)
    dcol = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, groove, dcol.inputs[0])
    dcol.inputs[1].default_value = (0.66, 0.65, 0.62, 1); dcol.inputs[2].default_value = (0.3, 0.29, 0.27, 1)
    liq = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, dm, liq.inputs[0]); ln(nt, gel.outputs[0], liq.inputs[1]); ln(nt, dcol.outputs[0], liq.inputs[2])
    bc = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, cry, bc.inputs[0]); ln(nt, liq.outputs[0], bc.inputs[1]); ln(nt, wc.outputs[0], bc.inputs[2])
    bs = principled(nt, **{"Specular IOR Level": 0.8, "Emission Color": (1.0, 0.58, 0.28, 1)})
    ln(nt, bc.outputs[0], bs.inputs["Base Color"])
    ncry = math_(nt, "SUBTRACT", 1.0, cry)
    ln(nt, math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", dm, ncry), 0.75), bs.inputs["Metallic"])
    ln(nt, math_(nt, "ADD", mrange(nt, cry, 0.0, 1.0, 0.05, 0.5, False), math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", dm, ncry), 0.2)), bs.inputs["Roughness"])
    ln(nt, math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", cry, c), 0.22), bs.inputs["Emission Strength"])
    out(nt, bs.outputs[0])
    return m

def build_warmer(M, coll):
    wm = warmer_mat("fx_warmer")
    root = empty("warmer_root", coll, loc=(WARMER_AT[0], WARMER_AT[1], COOLER_TOP + 0.002), rot=(WARMER_TILT, 0, WARMER_YAW))
    def puff(u, v):
        x, y = (u - 0.5) * POUCH_W, v * POUCH_H
        ex, ey = abs(x) / (POUCH_W / 2 - 0.004), abs(y - POUCH_H / 2) / (POUCH_H / 2 - 0.004)
        if ex >= 1 or ey >= 1: return 0.0
        return 0.0075 * ((1 - ex ** 4) * (1 - ey ** 4)) ** 0.55
    pb = MB()
    pb.grid(lambda u, v: Vector(((u - 0.5) * POUCH_W, v * POUCH_H, puff(u, v))), 18, 26)
    pb.grid(lambda u, v: Vector(((u - 0.5) * POUCH_W, v * POUCH_H, -puff(u, v))), 18, 26, flip=True)
    pouch = make("warmer_pouch", pb, [wm], coll, parent=root, smooth_angle=80.0); pouch.color = (0, 0, 0, 1)
    objs = [root, pouch]          # the steel disc is painted into the pouch material
    for ob in objs: ob.hide_render = True
    def update(crystal):
        pouch.color = (clamp01(crystal), 0, 0, 1)
        for ob in objs: ob.hide_render = False
        return root
    return update, objs


# ------------------------------------------------------------------ the friends' camp: chairs, cooler, crisps, flask, crate + radio
CHAIR_YAW = math.radians(-60)          # the chairs face the farmer's grove (-X), turned a little toward the lane
CHAIR_COLORS = ["#2b4f92", "#2f6e3c", "#b23628"]
COOLER_AT = (WARMER_AT[0] + 0.04, WARMER_AT[1] + 0.02)
CRATE_AT = (CHAIRS[0][0] + 0.7, CHAIRS[0][1] - 0.85)

def crate_mesh(M, name):
    """an orange-picking crate of plywood slats (open top), 0.5 x 0.34 x 0.3"""
    cb = MB(); W, D, H = 0.5, 0.34, 0.3
    for z in (0.02, 0.12, 0.22):
        for s_ in (-1, 1):
            cb.box(W, 0.012, 0.075, (0, s_ * (D / 2 - 0.006), z))
            cb.box(0.012, D - 0.024, 0.075, (s_ * (W / 2 - 0.006), 0, z))
    for sx in (-1, 1):
        for sy in (-1, 1): cb.box(0.035, 0.035, H, (sx * (W / 2 - 0.03), sy * (D / 2 - 0.03), 0), mi=1)
    for k in range(4): cb.box(W - 0.03, 0.07, 0.012, (0, -D / 2 + 0.05 + k * 0.08, 0.008))
    return mesh_only(name, cb, [M.ply, M.planks_dark])

def build_lane(M, coll):
    steel = plain("m_chair_tube", "#3b3f45", rough=0.38, metal=0.75); fab = fabric_mat("m_chair_fabric")
    black = plain("m_plastic_black", "#1a1a1c", rough=0.5)
    # ---- chair (local: seat centre at the origin, facing -Y)
    ch = MB(); tr = 0.011
    for sx in (-1, 1):
        x = sx * 0.25
        ch.rod((x, -0.22, 0.0), (x, -0.22, 0.645), tr, seg=8)
        ch.rod((x, 0.22, 0.0), (x, 0.22, 0.42), tr, seg=8); ch.rod((x, 0.22, 0.42), (sx * 0.24, 0.34, 1.0), tr, seg=8)
        ch.rod((x, -0.22, 0.05), (x, 0.22, 0.42), tr, seg=8); ch.rod((x, 0.22, 0.05), (x, -0.22, 0.42), tr, seg=8)
        ch.rod((x, -0.22, 0.645), (sx * 0.245, 0.3, 0.66), 0.008, seg=6)
        ch.box(0.065, 0.56, 0.014, (x + sx * 0.012, 0.03, 0.645), mi=2)
    for y in (-0.22, 0.22):
        ch.rod((-0.25, y, 0.05), (0.25, y, 0.42), tr, seg=8); ch.rod((0.25, y, 0.05), (-0.25, y, 0.42), tr, seg=8)
    ch.rod((-0.25, -0.22, 0.44), (0.25, -0.22, 0.44), 0.016, seg=8, mi=1); ch.rod((-0.25, 0.22, 0.42), (0.25, 0.22, 0.42), 0.016, seg=8, mi=1)
    ch.grid(lambda u, v: Vector(((u - 0.5) * 0.49, -0.22 + 0.44 * v, 0.44 - 0.02 * v - 0.06 * math.sin(math.pi * u) * math.sin(math.pi * v) ** 0.8)), 10, 8, mi=1,
            uv=lambda u, v: (u * 0.49, v * 0.44))
    b0, b1 = Vector((0, 0.22, 0.5)), Vector((0, 0.335, 0.99))
    ch.grid(lambda u, v: Vector(((u - 0.5) * 0.47, 0, 0)) + b0.lerp(b1, v) + Vector((0, 0.035 * math.sin(math.pi * u) * math.sin(math.pi * v) ** 0.5, 0)), 10, 8, mi=1,
            uv=lambda u, v: (u * 0.47, v * 0.5))
    ch.ring(0.04, 0.007, seg=6, n=24, M=T(0.3, -0.15, 0.655), mi=2)
    ch.lathe([(0.038, 0.655), (0.036, 0.57), (0.0, 0.565)][::-1], seg=16, mi=1, M=T(0.3, -0.15, 0))
    chair_me = mesh_only("lane_chair_proto", ch, [steel, fab, black])
    for i, (x, y, z) in enumerate(CHAIRS):
        c = obj(f"lane_chair_{i}", chair_me, coll, loc=(x, y, z), rot=(0, 0, CHAIR_YAW + (hsh(i * 5.1) - 0.5) * 0.3))
        c.color = lin(CHAIR_COLORS[i % 3])
    # ---- cooler: red body, white lid, side handles (the warmer's macro sits on its lid)
    red = plain("m_cooler_red", "#b3302a", rough=0.5); white = plain("m_cooler_white", "#b4b2ab", rough=0.55)
    for m_ in (red, white):     # moulded plastic: a faint stretched grain
        nt_ = m_.node_tree; bs_ = nt_.nodes[m_["bsdf"]]
        nz = nd(nt_, "ShaderNodeTexNoise", Scale=140.0, Detail=1.0); bp_ = nd(nt_, "ShaderNodeBump", Strength=0.06, Distance=0.0003)
        ln(nt_, nz.outputs["Fac"], bp_.inputs["Height"]); ln(nt_, bp_.outputs[0], bs_.inputs["Normal"])
        # scuffs and grime: a soft, large-scale shift in colour and gloss
        tc_ = nt_.nodes.new("ShaderNodeTexCoord"); sc_ = nd(nt_, "ShaderNodeTexNoise", Scale=5.0, Detail=2.0, Roughness=0.5)
        ln(nt_, tc_.outputs["Object"], sc_.inputs["Vector"]); g_ = mrange(nt_, sc_.outputs["Fac"], 0.42, 0.68)
        c0 = bs_.inputs["Base Color"].default_value[:]; mx_ = nd(nt_, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt_, g_, mx_.inputs[0])
        mx_.inputs[1].default_value = c0; mx_.inputs[2].default_value = (c0[0] * 0.82, c0[1] * 0.8, c0[2] * 0.74, 1); ln(nt_, mx_.outputs[0], bs_.inputs["Base Color"])
        ln(nt_, mrange(nt_, g_, 0.0, 1.0, 0.45, 0.68, False), bs_.inputs["Roughness"])
    cb = MB(); cb.box(0.6, 0.4, COOLER_TOP - 0.075, (0, 0, 0))
    co = make("lane_cooler", cb, [red], coll, loc=(COOLER_AT[0], COOLER_AT[1], 0), rot=(0, 0, 0.06)); bevel(co, 0.04, 3)
    lb = MB(); lb.box(0.62, 0.42, 0.072, (0, 0, COOLER_TOP - 0.073))
    lo = make("lane_cooler_lid", lb, [white], coll, parent=co); bevel(lo, 0.03, 3)
    hb = MB()
    for sx in (-1, 1):
        hb.pipe([(sx * 0.3, -0.1, 0.36), (sx * 0.335, -0.1, 0.36), (sx * 0.335, 0.1, 0.36), (sx * 0.3, 0.1, 0.36)], 0.011, bend=0.03, seg=8)
    hb.box(0.07, 0.02, 0.05, (0, -0.21, COOLER_TOP - 0.11))
    make("lane_cooler_handles", hb, [white], coll, parent=co)
    # ---- crisps bag on the lid (behind the warmer), plain two-tone foil, no print
    foil, nt = mat_new("m_crisps_foil")
    bs = principled(nt, **{"Metallic": 0.5, "Roughness": 0.34, "Coat Weight": 0.25, "Coat Roughness": 0.12}); out(nt, bs.outputs[0])
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["UV"], sp.inputs[0])
    mpc = nd(nt, "ShaderNodeMapping"); mpc.inputs["Scale"].default_value = (5.0, 1.4, 1.0); mpc.inputs["Rotation"].default_value = (0, 0, 0.5)
    ln(nt, tc.outputs["UV"], mpc.inputs["Vector"])
    crn = nd(nt, "ShaderNodeTexNoise", Scale=6.0, Detail=2.0, Roughness=0.55); ln(nt, mpc.outputs[0], crn.inputs["Vector"])
    bpc = nd(nt, "ShaderNodeBump", Strength=0.35, Distance=0.002); ln(nt, crn.outputs["Fac"], bpc.inputs["Height"]); ln(nt, bpc.outputs[0], bs.inputs["Normal"])
    ln(nt, ramp(nt, sp.outputs[1], [(0.0, lin("#d9aa26")), (0.38, lin("#d9aa26")), (0.4, lin("#c23424")), (0.6, lin("#c23424")), (0.62, lin("#d9aa26")), (1.0, lin("#d9aa26"))]), bs.inputs["Base Color"])
    def bag(W, H, th):
        def f(u, v, sgn):
            x, y = (u - 0.5) * W, (v - 0.5) * H
            ex, ey = abs(x) / (W / 2), abs(y) / (H / 2 - 0.02)
            pz = 0.0 if ey >= 1 else th * (1 - ex ** 3) ** 0.6 * (1 - ey ** 4) ** 0.5
            crimp = 0.002 * math.sin(v * H * 900) if ey >= 1 else 0.0
            return Vector((x, y, sgn * pz + crimp))
        b = MB()
        b.grid(lambda u, v: f(u, v, 1), 14, 20, uv=lambda u, v: (u, v)); b.grid(lambda u, v: f(u, v, -1), 14, 20, uv=lambda u, v: (u, v), flip=True)
        return b
    back = Vector((-math.sin(WARMER_YAW), math.cos(WARMER_YAW), 0))
    bp = Vector(WARMER_AT) + back * 0.15; bp.z = COOLER_TOP + 0.028
    make("lane_crisps", bag(0.19, 0.27, 0.03), [foil], coll, loc=bp, rot=(0.12, 0.05, WARMER_YAW + 1.45))
    # ---- flask by the first chair
    fl = MB()
    fl.lathe([(0.0, 0.0), (0.042, 0.0), (0.045, 0.01), (0.045, 0.24), (0.035, 0.27), (0.03, 0.28)], seg=20)
    fl.lathe([(0.0, 0.27), (0.05, 0.27), (0.052, 0.285), (0.05, 0.35), (0.0, 0.355)], seg=20, mi=1)
    make("lane_flask", fl, [M.steel, red], coll, loc=(CHAIRS[0][0] - 0.25, CHAIRS[0][1] - 0.55, 0))
    # ---- an upturned crate as a table with the radio on it, and a stack by the truck's tailgate
    cm = crate_mesh(M, "lane_crate_proto")
    tbl = obj("lane_crate_table", cm, coll, loc=(CRATE_AT[0], CRATE_AT[1], 0.3), rot=(math.pi, 0, 0.35))
    rb = MB(); cream = plain("m_radio_cream", "#e9dcc0", rough=0.4, coat=0.3)
    rb.box(0.28, 0.1, 0.17, (0, 0, 0))
    rad = make("lane_radio", rb, [cream], coll, loc=(CRATE_AT[0], CRATE_AT[1], 0.3), rot=(0, 0, 0.35 - 0.5)); bevel(rad, 0.018, 3)
    rd = MB()   # 0 dark grille panel, 1 chrome slats/handle, 2 dial face, 3 red pointer, 4 steel antenna
    rd.box(0.15, 0.004, 0.12, (-0.05, -0.051, 0.025), mi=0)
    for k in range(6): rd.box(0.14, 0.006, 0.006, (-0.05, -0.054, 0.035 + k * 0.019), mi=1)
    rd.lathe([(0.0, 0.0), (0.04, 0.0), (0.042, 0.006), (0.0, 0.008)], seg=24, mi=2, M=T(0.085, -0.05, 0.09) @ R(math.pi / 2, 0, 0))
    rd.box(0.003, 0.003, 0.03, (0.085, -0.059, 0.085), mi=3)
    rd.pipe([(-0.1, 0, 0.17), (-0.1, 0, 0.23), (0.1, 0, 0.23), (0.1, 0, 0.17)], 0.007, bend=0.03, seg=8, mi=1)
    rd.rod((0.12, 0.02, 0.17), (0.2, 0.06, 0.52), 0.0028, 0.0018, seg=6, mi=4)
    make("lane_radio_parts", rd, [black, M.chrome, plain("m_dial", "#f4efe0", rough=0.3, coat=0.5), plain("m_dial_ptr", "#c62a1e", rough=0.4), M.steel], coll, parent=rad)
    tx, ty = TRUCK_AT[0], TRUCK_AT[1]
    back_dir = Vector((math.cos(TRUCK_YAW), math.sin(TRUCK_YAW), 0))
    side = Vector((-back_dir.y, back_dir.x, 0))
    base = Vector((tx, ty, 0)) - back_dir * 2.95 - side * 0.35
    for k, (dx, dz, yr) in enumerate(((0.0, 0.0, 0.1), (0.42, 0.0, -0.05), (0.2, 0.3, 0.25))):
        p = base + side * dx; obj(f"lane_crate_{k}", cm, coll, loc=(p.x, p.y, dz), rot=(0, 0, TRUCK_YAW + yr))


# ------------------------------------------------------------------ the neighbour's friends' pickup
TRUCK_AT = (TRUCK[0] + 0.3, TRUCK[1] + 1.0, -0.02)   # moved 1 m off the lane's south half: story.py walks the friends out from (12.2..13.8, -10.8..-11.3)
TRUCK_YAW = math.radians(165)                         # nose toward the farmer's grove (-X), turned 15 deg so the beams clear the chairs

def build_truck(M, coll):
    """an old rounded step-side pickup (no badges): faded teal paint rusting at the bottom edges, chrome grille,
    bumpers and hubcaps, pontoon fenders, a plank-floored bed, glass, and headlights that light up (2 spot lights)"""
    root = empty("truck_root", coll, loc=TRUCK_AT, rot=(0, 0, TRUCK_YAW))
    paint = paint_mat("p_truck_paint", "#3d8a8c", rust=0.55, rough=0.36, coat=0.45)
    glass = plain("m_glass_dark", "#0a0e13", rough=0.03, spec=1.0, coat=1.0)
    tire = plain("m_tire", "#1b1a19", rough=0.78, spec=0.35); rimc = plain("m_rim", "#e4dccb", rough=0.32, coat=0.4)
    head = lens_mat("m_headlamp", "#dfe3e6", (1.0, 0.93, 0.8, 1), 14.0); tail = lens_mat("m_taillamp", "#8a0f0c", (1.0, 0.1, 0.05, 1), 4.0, rough=0.1)
    # cab (beltline straight, greenhouse tapered, windshield raked) and hood: rounded by bevels
    cb = MB()
    cab = [(0.55, -0.72, 0.42, 0.82), (1.25, -0.72, 0.42, 0.82), (1.9, -0.68, 0.2, 0.7)]
    cb.loft([[(x0, -w, z), (x1, -w, z), (x1, w, z), (x0, w, z)] for (z, x0, x1, w) in cab], smooth=True)
    bevel(make("truck_cab", cb, [paint], coll, parent=root, fix=True), 0.12, 4)
    hb = MB()
    hood = [(0.42, 0.5, 0.48, 1.27), (1.3, 0.48, 0.46, 1.24), (2.0, 0.46, 0.44, 1.14)]
    hb.loft([[(x, -wb, 0.62), (x, wb, 0.62), (x, wt, zt), (x, -wt, zt)] for (x, wb, wt, zt) in hood], smooth=True)
    hb.box(1.7, 0.9, 0.36, (1.2, 0, 0.3), mi=1)
    bevel(make("truck_hood", hb, [paint, M.iron], coll, parent=root, fix=True), 0.08, 4)
    # fenders (pontoons over the front wheels, smaller ones on the bed sides)
    fb = MB()
    def fender(path, yc, sec, n=8):
        P = catmull([(x, 0, z) for (x, z) in path], n); st = len(fb.v); m = len(sec)
        for i, p in enumerate(P):
            tg = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); nr = Vector((tg.z, 0, -tg.x))
            for (w, h) in sec: fb.vert(p + nr * h + Vector((0, yc + w, 0)))
        for i in range(len(P) - 1):
            for j in range(m - 1):
                a_ = st + i * m + j; fb.face((a_, a_ + 1, a_ + m + 1, a_ + m), [(j * 0.05, i * 0.05), ((j + 1) * 0.05, i * 0.05), ((j + 1) * 0.05, (i + 1) * 0.05), (j * 0.05, (i + 1) * 0.05)], 0, True)
    secF = [(-0.19, -0.18), (-0.19, -0.04), (-0.17, 0.03), (-0.11, 0.065), (0.0, 0.08), (0.11, 0.065), (0.17, 0.03), (0.19, -0.04), (0.19, -0.24)]
    secR = [(-0.16, -0.14), (-0.16, -0.03), (-0.14, 0.03), (-0.09, 0.058), (0.0, 0.07), (0.09, 0.058), (0.14, 0.03), (0.16, -0.03), (0.16, -0.2)]
    pF = [(2.17, 0.42), (2.2, 0.6), (2.12, 0.77), (1.92, 0.88), (1.6, 0.92), (1.3, 0.92), (1.0, 0.88), (0.76, 0.76), (0.6, 0.6), (0.5, 0.47)]
    pR = [(-0.98, 0.42), (-1.02, 0.62), (-1.18, 0.8), (-1.4, 0.9), (-1.6, 0.92), (-1.8, 0.9), (-2.02, 0.8), (-2.18, 0.62), (-2.22, 0.42)]
    mir = lambda sec: [(-w, h) for (w, h) in sec[::-1]]
    fender(pF, 0.72, secF); fender(pF, -0.72, mir(secF)); fender(pR, 0.8, secR); fender(pR, -0.8, mir(secR))
    make("truck_fenders", fb, [paint], coll, parent=root, smooth_angle=60.0)
    # bed, frame, running boards, bumpers, grille, door lines and handles, mirror
    bb = MB()   # 0 paint, 1 planks, 2 iron, 3 rubber/black, 4 chrome, 5 dark recess
    bb.box(1.6, 1.26, 0.03, (-1.58, 0, 0.7), mi=1)
    for s_ in (-1, 1):
        bb.box(1.6, 0.03, 0.42, (-1.58, s_ * 0.645, 0.72)); bb.rod((-2.38, s_ * 0.645, 1.15), (-0.78, s_ * 0.645, 1.15), 0.022, seg=10)
        bb.box(4.4, 0.1, 0.14, (-0.1, s_ * 0.42, 0.3), mi=2)
        bb.box(1.42, 0.2, 0.03, (-0.24, s_ * 0.86, 0.4), mi=3)
        bb.box(0.006, 0.004, 0.6, (0.28, s_ * 0.821, 0.62), mi=3); bb.box(0.006, 0.004, 0.6, (-0.54, s_ * 0.821, 0.62), mi=3)
        bb.box(0.1, 0.02, 0.022, (-0.42, s_ * 0.832, 1.15), mi=4)
    bb.box(0.03, 1.32, 0.48, (-0.78, 0, 0.72)); bb.box(0.03, 1.26, 0.42, (-2.38, 0, 0.72))
    bb.box(1.0, 1.3, 0.1, (-1.58, 0, 0.6), mi=2)
    bmp = [(-1, -0.4), (1, -0.4), (1, 0.4), (-1, 0.4)]
    bb.sweep(catmull([(2.2, -1.0, 0.46), (2.3, -0.88, 0.46), (2.31, 0.0, 0.46), (2.3, 0.88, 0.46), (2.2, 1.0, 0.46)], 6), 0.065, prof=bmp, mi=4)
    bb.sweep(catmull([(-2.42, -0.98, 0.5), (-2.5, -0.88, 0.5), (-2.51, 0.0, 0.5), (-2.5, 0.88, 0.5), (-2.42, 0.98, 0.5)], 6), 0.06, prof=bmp, mi=4)
    for s_ in (-1, 1):
        bb.box(0.3, 0.06, 0.06, (2.1, s_ * 0.6, 0.43), mi=2); bb.box(0.3, 0.06, 0.06, (-2.35, s_ * 0.55, 0.47), mi=2)
    bb.box(0.006, 0.74, 0.38, (2.005, 0, 0.68), mi=5)
    for k in range(5): bb.rod((2.03, -0.36, 0.72 + k * 0.078), (2.03, 0.36, 0.72 + k * 0.078), 0.013, seg=10, mi=4)
    gr = []
    for (cy, cz, a0) in ((0.33, 1.02, 0), (-0.33, 1.02, 90), (-0.33, 0.72, 180), (0.33, 0.72, 270)):
        for k in range(5):
            a_ = math.radians(a0 + 22.5 * k); gr.append((2.03, cy + 0.06 * math.cos(a_), cz + 0.06 * math.sin(a_)))
    bb.sweep(gr, 0.016, seg=8, closed=True, mi=4)
    bb.rod((0.3, 0.82, 1.28), (0.34, 1.0, 1.44), 0.008, seg=6, mi=4)
    bb.lathe([(0.0, -0.012), (0.06, -0.012), (0.065, 0.0), (0.06, 0.012), (0.0, 0.012)], seg=20, mi=4, M=T(0.34, 1.02, 1.46) @ R(0, math.pi / 2, 0))
    make("truck_body", bb, [paint, M.planks_dark, M.iron, M.rubber, M.chrome, M.dark], coll, parent=root)
    # glass on the raked windshield, the tapered side windows and the back
    gb = MB()
    xz = lambda z: 0.42 - (z - 1.25) * (0.22 / 0.65)
    yz = lambda z: 0.82 - (z - 1.25) * (0.12 / 0.65)
    nW = Vector((0.65, 0, 0.22)).normalized() * 0.004
    q = [(1.31, -1), (1.31, 1), (1.8, 1), (1.8, -1)]
    gb.face([gb.vert(Vector((xz(z), s_ * (yz(z) - 0.13), z)) + nW) for (z, s_) in q], [(0, 0), (1, 0), (1, 1), (0, 1)])
    for s_ in (-1, 1):
        nS = Vector((0, s_ * 0.65, 0.12)).normalized() * 0.004
        pts = [(-0.55, 1.32), (xz(1.32) - 0.15, 1.32), (xz(1.76) - 0.15, 1.76), (-0.55, 1.76)]
        idx = [gb.vert(Vector((x, s_ * yz(z), z)) + nS) for (x, z) in pts]
        gb.face(idx[::-1] if s_ > 0 else idx, [(0, 0), (1, 0), (1, 1), (0, 1)])
    xb = lambda z: -0.72 + (z - 1.25) * (0.04 / 0.65)
    gb.face([gb.vert((xb(z) - 0.004, y, z)) for (y, z) in ((0.42, 1.36), (-0.42, 1.36), (-0.42, 1.72), (0.42, 1.72))], [(0, 0), (1, 0), (1, 1), (0, 1)])
    make("truck_glass", gb, [glass], coll, parent=root)
    # wheels: tyre, painted disc, chrome hubcap
    wb = MB()
    tyre = [(0.25, -0.1), (0.33, -0.105), (0.362, -0.085), (0.372, -0.03), (0.372, 0.03), (0.362, 0.085), (0.33, 0.105), (0.25, 0.1)]
    disc = [(0.255, 0.095), (0.24, 0.08), (0.2, 0.075), (0.17, 0.06), (0.0, 0.065)]
    cap = [(0.11, 0.075), (0.1, 0.1), (0.07, 0.12), (0.0, 0.13)]
    for (x, y) in ((1.3, 0.76), (1.3, -0.76), (-1.6, 0.76), (-1.6, -0.76)):
        Mw = T(x, y, 0.37) @ R(-math.pi / 2 if y > 0 else math.pi / 2, 0, 0)
        wb.lathe(tyre, seg=36, mi=0, M=Mw); wb.lathe(disc, seg=28, mi=1, M=Mw); wb.lathe(cap, seg=24, mi=2, M=Mw)
    make("truck_wheels", wb, [tire, rimc, M.chrome], coll, parent=root)
    # headlights (in the fender noses) and tail lights: bezel + bucket static, lenses glow
    lb, lensb, tlb = MB(), MB(), MB()
    for s_ in (-1, 1):
        Mh = T(2.17, s_ * 0.72, 0.72) @ R(0, math.pi / 2, 0)
        lb.ring(0.096, 0.012, seg=8, n=32, M=Mh, mi=0); lb.lathe([(0.104, -0.12), (0.104, -0.005)], seg=24, mi=1, M=Mh)
        lensb.lathe([(0.09, 0.0), (0.085, 0.014), (0.06, 0.028), (0.0, 0.036)], seg=24, M=Mh)
        Mt = T(-2.17, s_ * 0.8, 0.72) @ R(0, -math.pi / 2, 0)
        lb.ring(0.046, 0.008, seg=6, n=24, M=Mt, mi=0); tlb.lathe([(0.042, 0.0), (0.04, 0.01), (0.0, 0.018)], seg=18, M=Mt)
    make("truck_lamp_bezels", lb, [M.chrome, paint], coll, parent=root)
    lens = make("truck_headlamps", lensb, [head], coll, parent=root); lens.color = (0, 0, 0, 1)
    tls = make("truck_taillamps", tlb, [tail], coll, parent=root); tls.color = (0, 0, 0, 1)
    spots = []
    ld = bpy.data.lights.new("truck_beams", "SPOT"); ld.color = (1.0, 0.9, 0.74); ld.energy = 0.0          # both beams in one light
    ld.spot_size = math.radians(62); ld.spot_blend = 0.5; ld.shadow_soft_size = 0.5; ld.use_shadow = False
    ld.use_custom_distance = True; ld.cutoff_distance = 30.0
    so = obj("truck_beams", ld, coll, parent=root, loc=(2.26, 0.0, 0.72), rot=(0, math.radians(-86), 0)); so.hide_render = True; spots.append(so)
    def update(on):
        k = 1.0 if (on is True or (not isinstance(on, bool) and float(on) > 0.5)) else 0.0
        lens.color = (k, 0, 0, 1); tls.color = (k, 0, 0, 1)
        for so in spots: so.data.energy = 1300.0 * k; so.hide_render = k <= 0.0
    return update


# ------------------------------------------------------------------ build
def build(scene):
    root = bpy.data.collections.new("props"); scene.collection.children.link(root); COLL["root"] = root
    cols = {}
    def sub(n):
        c = bpy.data.collections.new("props_" + n); root.children.link(c); cols[n] = c; return c
    M = Mats()
    api = {"collection": root, "collections": cols}
    api["sprinklers"] = build_sprinklers(M, sub("sprinklers"))
    api["fires"] = build_fires(M, sub("fires"))
    api["pump"] = build_pump(M, sub("pump"))
    api["valve"] = build_valve(M, sub("valve"))
    api["thermos"], api["thermos_objs"] = build_thermos(M, sub("thermos"))
    api["warmer"], api["warmer_objs"] = build_warmer(M, sub("warmer"))
    build_lane(M, sub("lane"))
    api["truck_lights"] = build_truck(M, sub("truck"))
    # neutral start (thermometers and warmer hidden until called)
    api["sprinklers"](0.0, 0.0, 0.0); api["fires"]([0.0] * len(BARRELS), 0.0); api["pump"](0.0, 0.0); api["valve"](0.0); api["truck_lights"](False)
    return api


# ------------------------------------------------------------------ preview
def _preview_set(scene):
    """stand-ins for the orchard when grove.py is not used: ground, lane, tree blobs, fence, hero orange, night"""
    c = bpy.data.collections.new("preview_set"); scene.collection.children.link(c)
    gm = plain("pv_ground", "#5a4632", rough=0.95); lm = plain("pv_lane", "#7a6248", rough=0.95)
    leaf = plain("pv_leaf", "#1f5a26", rough=0.8); bark = plain("pv_bark", "#4a3424", rough=0.9); orng = plain("pv_orange", "#f07a12", rough=0.4)
    g = MB(); g.box(160, 160, 0.1, (0, 0, -0.1)); make("pv_ground", g, [gm], c)
    l = MB(); l.box(160, 5.0, 0.02, (0, -9.5, -0.01)); make("pv_lane", l, [lm], c)
    tb = MB(); tb.lathe([(math.sin(math.pi * i / 10) * 1.75, 2.3 - 1.7 * math.cos(math.pi * i / 10)) for i in range(11)], seg=18)
    tb.rod((0, 0, 0), (0, 0, 1.0), 0.12, 0.09, seg=8, mi=1)
    tme = mesh_only("pv_tree_proto", tb, [leaf, bark])
    for row in ROWS_F[:4] + ROWS_N[:4]:
        for y in TREES_Y[:5]: obj("pv_tree", tme, c, loc=(row, y, 0), rot=(0, 0, hsh(row * 3 + y)))
    ob = MB(); ob.lathe([(math.sin(math.pi * i / 10) * 0.042, -0.042 * math.cos(math.pi * i / 10)) for i in range(11)], seg=16)
    make("pv_orange", ob, [orng], c, loc=HERO_ORANGE)
    w = bpy.data.worlds.new("pv_night"); w.use_nodes = True; bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = lin("#24346e"); bg.inputs["Strength"].default_value = 0.55; scene.world = w
    sd = bpy.data.lights.new("pv_moon", "SUN"); sd.color = (0.72, 0.8, 1.0); sd.energy = 1.1; sd.angle = math.radians(3)
    so = obj("pv_moon", sd, c); so.rotation_euler = Euler((math.radians(50), 0, math.radians(-145)))
    return c

def _camera(scene, loc, look, fov):
    cd = bpy.data.cameras.get("pv_cam") or bpy.data.cameras.new("pv_cam")
    co = bpy.data.objects.get("pv_cam") or obj("pv_cam", cd, scene.collection)
    cd.sensor_fit = "VERTICAL"; cd.angle = math.radians(fov); cd.clip_start = 0.02 if (Vector(look) - Vector(loc)).length < 2 else 0.05; cd.clip_end = 600
    co.location = loc; d = Vector(look) - Vector(loc); co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    scene.camera = co; bpy.context.view_layer.update()

def _render_settings(scene, w=1080, h=1920):
    """film.py / light.py settings: EEVEE, TAA 8, soft shadows, GTAO, Standard view, bloom threshold 1.05"""
    r = scene.render; r.engine = "BLENDER_EEVEE"; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    e = scene.eevee; e.taa_render_samples = 8; e.use_bloom = True; e.bloom_threshold = 1.05; e.bloom_intensity = 0.05; e.bloom_radius = 6.0; e.bloom_knee = 0.5
    e.use_gtao = True; e.gtao_distance = 0.8; e.use_soft_shadows = True; e.shadow_cube_size = "512"; e.shadow_cascade_size = "2048"
    scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"; scene.view_settings.exposure = 0.0
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"

# name: camera (pos, look, vertical fov), light rig, set state
VIEWS = {
    "fire_barrel": (((4.6, -8.1, 1.35), (3.0, -6.2, 0.95), 40), "night", dict(fires=1.0, spr=1.0)),
    "sprinkler": (((-0.5, -6.0, 3.2), (-3.1, -1.0, 4.4), 48), "night", dict(spr=1.0, fires=1.0)),
    "pump": (((-10.43, -13.08, 1.19), (-11.0, -10.4, 0.8), 44), "late", dict(choke=0.7, fires=0.5, spr=0.5)),
    "lane": (((5.4, -15.2, 1.75), (10.6, -9.7, 0.85), 46), "night", dict(fires=1.0, truck=True, spr=1.0)),
    "valve": (((-1.25, -9.35, 1.35), (-2.2, -7.55, 0.85), 40), "dusk", dict(valve=0.5, fires=1.0)),
    "thermos": (((-2.70, -8.75, 1.35), (-3.2, -5.9, 1.04), 44), "explain", dict(thermos=(-6.0, 0.0), spr=1.0, ice=1.0)),
    "warmer": (((8.687, -10.947, 0.705), (8.85, -10.5, 0.575), 40), "night", dict(warmer=0.35, fires=0.8)),
}

NCPU = os.cpu_count() or 4
def _cpu():
    import resource
    r = resource.getrusage(resource.RUSAGE_SELF); return r.ru_utime + r.ru_stime

def _preview(outdir, which, standins=False, t=3.2, reps=2):
    os.makedirs(outdir, exist_ok=True)
    G = LIGHT = None
    if not standins:
        try:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            import grove, light
            t0 = time.time(); G = grove.build(bpy.context.scene); LIGHT = light; print(f"[props] grove built in {time.time() - t0:.1f}s")
        except Exception as ex:
            print("[props] grove.py/light.py unavailable, using stand-ins:", ex); G = None
    scene = bpy.context.scene
    if G is None:
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        _preview_set(scene)
    _render_settings(scene)
    t0 = time.time(); api = build(scene); print(f"[props] build {time.time() - t0:.1f}s")
    tris = 0
    for o in api["collection"].all_objects:
        if o.type == "MESH": tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    print(f"[props] objects {len(api['collection'].all_objects)}  triangles {tris}")
    glow = obj("pv_heatglow", bpy.data.lights.new("pv_heatglow", "POINT"), scene.collection); glow.data.color = (1.0, 0.55, 0.2); glow.hide_render = True
    res = {}
    for name in which:
        (cam, rig, st) = VIEWS[name]
        if LIGHT: LIGHT.apply(scene, rig)
        _render_settings(scene)
        if G:
            G["set_ice"](st.get("ice", 0.0)); G["set_frost"](0.0); G["crack"](0.0)
        _camera(scene, *cam)
        api["sprinklers"](st.get("spr", 0.0), st.get("sprn", 0.0), t)
        api["fires"]([st.get("fires", 0.0)] * len(BARRELS), t)
        api["pump"](st.get("choke", 0.0), t); api["valve"](st.get("valve", 1.0)); api["truck_lights"](st.get("truck", False))
        th = st.get("thermos")
        if th: api["thermos"](*th)
        for o in api["thermos_objs"]: o.hide_render = th is None
        wv = st.get("warmer")
        if wv is not None: api["warmer"](wv)
        for o in api["warmer_objs"]: o.hide_render = wv is None
        glow.hide_render = wv is None
        if wv is not None: glow.location = Vector(WARMER_AT) + Vector((0, 0, 0.12)); glow.data.energy = 0.3 * wv     # film.py uses 60 * 1.2 * warmer W here: far too bright at 12 cm
        scene.render.filepath = os.path.join(outdir, name + ".png")
        bpy.ops.render.render(write_still=True)          # compiles the shaders, writes the still
        w, c = [], []
        for k in range(reps):                             # alternate with / without props; keep the best of each
            for hide in (False, True):
                api["collection"].hide_render = hide
                a, b = time.time(), _cpu(); bpy.ops.render.render(write_still=False)
                (w if not hide else c).append((time.time() - a, (_cpu() - b) / NCPU))
        api["collection"].hide_render = False
        wp, wn = min(x[0] for x in w), min(x[0] for x in c); cp, cn = min(x[1] for x in w), min(x[1] for x in c)
        res[name] = (cp, cn)
        print(f"[props] {name}: with props {cp:.2f}s, without {cn:.2f}s -> props add {cp - cn:.2f}s per frame "
              f"(CPU time / {NCPU} cores; wall clock on this shared machine {wp:.2f} / {wn:.2f})", flush=True)
    print("[props] SUMMARY s/frame with/without props: " + "  ".join(f"{k} {a:.2f}/{b:.2f} (+{a - b:.2f})" for k, (a, b) in res.items()), flush=True)

if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "--preview" in argv:
        od = argv[argv.index("--preview") + 1]
        which = list(VIEWS.keys()) if "--views" not in argv else argv[argv.index("--views") + 1].split(",")
        _preview(od, which, standins="--standins" in argv, reps=int(argv[argv.index("--reps") + 1]) if "--reps" in argv else 2)
