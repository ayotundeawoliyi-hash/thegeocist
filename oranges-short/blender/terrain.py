"""Terrain, grass, horizon, fence line and sky of the orchard set (Blender 4.0, legacy EEVEE, metres, Z up).
grove.build(scene) calls build(scene, root) once; light.py sets the per-rig values (sky colours, moon / sun, clouds,
haze, the night grade).

Look target: Rick's Clips' stylised 3D (soft, saturated, simple, painterly), not photo-real: everything is painted
from noise and simple shapes by tex/make_terrain_tex.py (no photo-scanned dirt), and at night every surface moves to
saturated blue by a shared "GroveNight" value (0 day palette .. 1 night palette) that light.py sets per rig.

  ground     one near ground (x -80..80, y -40..80, flat at z 0 where the story stands): grass middles with a soft
             painted stroke texture and broad colour patches, bare earth strips under the rows (ragged edges with grass
             tongues), the dirt lane with two worn wheel tracks and a grassy hump, driveways; frost crust and the
             farmer's wet ground under ice (the shared GroveGroundFrost / GroveIce values, as before)
  grass      modelled blade tufts in the near zone (lane verges, the orchard aisles near the lane, tree bases, the
             fence base, the field across the lane): tapered blades, dark saturated base -> pale tip, kept short at
             the characters' marks and clear of the props
  horizon    a ring of gently rolling fields rising into three layered hill ridges (about 190, 315 and 470 m from
             the set, inside the film's 600 m clip), crests and slopes fringed with painted tree silhouette cards;
             distance haze layers them
  fence      the wire fence between the two groves (x = 0) from the lane verge into the orchard: leaning weathered
             posts, three sagging strands, tufts at every post
  sky        world: smooth gradient, a big blue-white moon (or the sun) with a tight halo, painted clouds (cumulus by
             day, wisps with moon-lit rims by night) from an equirect band texture; the lighting sees a separate
             sky / ground ambient
Trypophobia rules: no dots, pores, pebbles or bubbles; strokes, streaks and big soft lobes only; no star field."""
import array, bpy, math, os, random, time
from mathutils import Vector, Matrix, noise

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "tex")
from layout import (ROWS_F, ROWS_N, TREES_Y, FENCE_X, LANE_Y, HERO_TREE, NEIGH_TREE, VALVE, PUMP, BARRELS,  # noqa: E402
                    HOUSE_F, HOUSE_N, CHAIRS, TRUCK)

TAU = math.tau
GX0, GX1, GY0, GY1 = -80.0, 80.0, -40.0, 80.0          # the near ground (and terrain_mask.png) extent
CX, CY = 0.0, 10.0                                      # centre of the horizon ring


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def sstep(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------------------------------------------------------------
# node helpers (self-contained: grove.py runs as __main__, so this module never imports it)
def N(nt, kind, x=0, y=0, **kw):
    n = nt.nodes.new(kind)
    n.location = (x, y)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def L(nt, a, b):
    nt.links.new(a, b)


def setin(nt, sock, v):
    if isinstance(v, (int, float)):
        sock.default_value = v
    elif isinstance(v, tuple):
        sock.default_value = v + (1.0,) if (len(v) == 3 and sock.type == 'RGBA') else v
    else:
        L(nt, v, sock)


def mth(nt, op, a, b=None, c=None, x=0, y=0, clamp=False):
    n = N(nt, "ShaderNodeMath", x, y, operation=op, use_clamp=clamp)
    for i, v in enumerate((a, b, c)):
        if v is not None:
            setin(nt, n.inputs[i], v)
    return n.outputs[0]


def mix(nt, fac, a, b, blend='MIX', x=0, y=0, clamp=False):
    n = N(nt, "ShaderNodeMixRGB", x, y, blend_type=blend, use_clamp=clamp)
    for sock, v in ((n.inputs[0], fac), (n.inputs[1], a), (n.inputs[2], b)):
        setin(nt, sock, v)
    return n.outputs[0]


def vmath(nt, op, a, b=None, x=0, y=0, scale=None):
    n = N(nt, "ShaderNodeVectorMath", x, y, operation=op)
    setin(nt, n.inputs[0], a)
    if b is not None:
        setin(nt, n.inputs[1], b)
    if scale is not None:
        setin(nt, n.inputs["Scale"], scale)
    return n.outputs["Vector"] if op != 'DOT_PRODUCT' else n.outputs["Value"]


def maprange(nt, v, a, b, c=0.0, d=1.0, x=0, y=0, smooth=True):
    n = N(nt, "ShaderNodeMapRange", x, y, interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR')
    setin(nt, n.inputs[0], v)
    n.inputs[1].default_value, n.inputs[2].default_value = a, b
    n.inputs[3].default_value, n.inputs[4].default_value = c, d
    return n.outputs[0]


def rgb_node(nt, name, col, x=0, y=0):
    n = N(nt, "ShaderNodeRGB", x, y)
    n.name = n.label = name
    n.outputs[0].default_value = tuple(col) + (1.0,)
    return n.outputs[0]


def val_node(nt, name, v, x=0, y=0):
    n = N(nt, "ShaderNodeValue", x, y)
    n.name = n.label = name
    n.outputs[0].default_value = v
    return n.outputs[0]


def image(name, noncolor=False):
    im = bpy.data.images.load(os.path.join(TEX, name), check_existing=True)
    if noncolor:
        im.colorspace_settings.name = 'Non-Color'
    return im


def teximg(nt, name, vec, x=0, y=0, noncolor=True, ext='REPEAT', interp='Linear'):
    n = N(nt, "ShaderNodeTexImage", x, y)
    n.image = image(name, noncolor)
    n.extension = ext
    n.interpolation = interp
    L(nt, vec, n.inputs[0])
    return n


def value_group(name, default):
    """a node group holding one shared Value (light.py / grove.py set it; every material that uses it reads it)"""
    ng = bpy.data.node_groups.get(name)
    if ng is not None and "value" in ng.nodes:
        return ng
    ng = ng or bpy.data.node_groups.new(name, 'ShaderNodeTree')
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


def group_out(nt, gname, x=0, y=0, default=0.0):
    g = bpy.data.node_groups.get(gname) or value_group(gname, default)
    n = N(nt, "ShaderNodeGroup", x, y)
    n.node_tree = g
    return n.outputs[0]


def night_value(nt, x=0, y=0):
    return group_out(nt, "GroveNight", x, y, 1.0)


def finish(nt, shader, x=800, alpha=None):
    """distance haze (the shared GroveHaze group, if grove made it), optional alpha, output"""
    out_sh = shader
    hz = bpy.data.node_groups.get("GroveHaze")
    if hz is not None:
        g = N(nt, "ShaderNodeGroup", x, 0)
        g.node_tree = hz
        L(nt, shader, g.inputs[0])
        out_sh = g.outputs[0]
    if alpha is not None:
        tr = N(nt, "ShaderNodeBsdfTransparent", x, -200)
        mx = N(nt, "ShaderNodeMixShader", x + 200, 0)
        L(nt, alpha, mx.inputs[0]); L(nt, tr.outputs[0], mx.inputs[1]); L(nt, out_sh, mx.inputs[2])
        out_sh = mx.outputs[0]
    o = N(nt, "ShaderNodeOutputMaterial", x + 400, 0)
    L(nt, out_sh, o.inputs[0])


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return m, nt


def night_grade(nt, col, tint, gain, x=0, y=0, keep=0.12):
    """day colour -> its night colour: the luminance carried on a saturated blue tint (plus a little of the day
    hue), mixed in by the shared GroveNight value"""
    bw = N(nt, "ShaderNodeRGBToBW", x, y)
    L(nt, col, bw.inputs[0])
    nc = vmath(nt, 'SCALE', tint, x=x + 180, y=y, scale=mth(nt, 'MULTIPLY', bw.outputs[0], gain, x=x + 180, y=y - 150))
    nc = mix(nt, keep, nc, vmath(nt, 'SCALE', col, x=x + 180, y=y + 150, scale=gain * 0.6), x=x + 360, y=y)
    return mix(nt, night_value(nt, x + 360, y - 200), col, nc, x=x + 540, y=y)


def principled(nt, col, rough=0.9, spec=0.3, x=600, y=0, normal=None):
    p = N(nt, "ShaderNodeBsdfPrincipled", x, y)
    setin(nt, p.inputs["Base Color"], col)
    setin(nt, p.inputs["Roughness"], rough)
    p.inputs["Specular IOR Level"].default_value = spec
    if normal is not None:
        setin(nt, p.inputs["Normal"], normal)
    return p.outputs[0]


def up_normal(nt, x=0, y=0):
    c = N(nt, "ShaderNodeCombineXYZ", x, y)
    c.inputs[2].default_value = 1.0
    return c.outputs[0]


# ---------------------------------------------------------------------------------------------------------------------
# palettes (sRGB hex, day albedo); the night colours come from night_grade tints
# Rick's day ground: clean yellow-green grass, warm clean tan dirt, big soft colour areas (no grime, no scan noise)
PAL = dict(
    grass_dark="#5f9e2a", grass_mid="#84bf38", grass_light="#a2d24a", grass_warm="#b2c444", grass_dry="#c8b878",
    grass_lush="#4f9126",
    earth_a="#b88c5c", earth_b="#d0a874", lane_a="#c49c6c", lane_b="#dcbc8c", track="#94704a",
    blade_base="#3f7c1c", blade_mid="#7cb834", blade_tip="#c2e05e",
)
T_GRASS = (0.2, 0.42, 0.9)       # night tint of grass (blue with a hint of teal, hue ~210, darker than the lane)
T_EARTH = (0.76, 0.64, 1.0)      # bare earth / lane at night (soft violet blue-grey, lighter than the grass)
T_HILL = (0.36, 0.52, 1.0)


def C(k):
    return srgb(PAL[k])


# ---------------------------------------------------------------------------------------------------------------------
def mat_ground():
    """the near ground: masks (terrain_mask.png) + palette colours in big soft areas. Rick's ground is clean painted
    colour: the only texture is a very faint stroke hint in the grass; variation comes from broad 5-15 m patches"""
    m, nt = new_mat("GroveGround")
    m.shadow_method = 'NONE'
    tc = N(nt, "ShaderNodeTexCoord", -2600, 0)
    obc = tc.outputs["Object"]
    mm = N(nt, "ShaderNodeMapping", -2400, 400)
    mm.inputs["Location"].default_value = (-GX0 / (GX1 - GX0), -GY0 / (GY1 - GY0), 0)
    mm.inputs["Scale"].default_value = (1 / (GX1 - GX0), 1 / (GY1 - GY0), 1)
    L(nt, obc, mm.inputs[0])
    mk = teximg(nt, "terrain_mask.png", mm.outputs[0], -2200, 400, ext='EXTEND')
    mk.image.alpha_mode = 'CHANNEL_PACKED'
    sm = N(nt, "ShaderNodeSeparateColor", -1950, 400)
    L(nt, mk.outputs["Color"], sm.inputs[0])
    soil, lane, track, broad = sm.outputs[0], sm.outputs[1], sm.outputs[2], mk.outputs["Alpha"]
    mp = N(nt, "ShaderNodeMapping", -2400, -200)
    mp.inputs["Scale"].default_value = (1 / 1.6, 1 / 1.6, 1)
    L(nt, obc, mp.inputs[0])
    pt = teximg(nt, "terrain_paint.png", mp.outputs[0], -2200, -200)
    sp = N(nt, "ShaderNodeSeparateColor", -1950, -200)
    L(nt, pt.outputs["Color"], sp.inputs[0])
    pG = sp.outputs[0]
    # a slow colour wobble (about 15 m) so the grass is never one flat green
    nz = N(nt, "ShaderNodeTexNoise", -2200, -600)
    nz.inputs["Scale"].default_value = 0.06
    nz.inputs["Detail"].default_value = 0.0
    L(nt, obc, nz.inputs["Vector"])
    hue = maprange(nt, nz.outputs["Fac"], 0.38, 0.62, x=-1950, y=-600)
    sep = N(nt, "ShaderNodeSeparateXYZ", -2200, -900)
    L(nt, obc, sep.inputs[0])
    X, Y = sep.outputs[0], sep.outputs[1]
    # grass: broad patches between dark / mid / light, a warm yellow-green wobble, a faint stroke hint
    gv = mth(nt, 'MULTIPLY_ADD', broad, 0.8, mth(nt, 'MULTIPLY', hue, 0.35, x=-1700, y=-400), x=-1500, y=-200)
    gv = mth(nt, 'MULTIPLY_ADD', mth(nt, 'SUBTRACT', pG, 0.5, x=-1700, y=-150), 0.12, gv, x=-1350, y=-200)
    g1 = mix(nt, maprange(nt, gv, 0.2, 0.6, x=-1200, y=-400), C("grass_dark"), C("grass_mid"), x=-1050, y=-300)
    grass = mix(nt, maprange(nt, gv, 0.6, 1.05, x=-1050, y=-500), g1, C("grass_light"), x=-900, y=-300)
    grass = mix(nt, mth(nt, 'MULTIPLY', hue, 0.4, x=-900, y=-500), grass, C("grass_warm"), x=-750, y=-300)
    # the strip along the fence (x = 0, from the lane into the orchard): lusher, darker grass, so the fence reads
    # as a field boundary with its own grass verge rather than a lone line of posts
    fz = mth(nt, 'MULTIPLY', maprange(nt, mth(nt, 'ABSOLUTE', mth(nt, 'SUBTRACT', X, FENCE_X, x=-1900, y=-900), x=-1750, y=-900), 0.45, 1.1, 1.0, 0.0, x=-1600, y=-900),
             maprange(nt, Y, -7.9, -7.2, x=-1600, y=-1050), x=-1450, y=-950)
    fence_strip = mth(nt, 'MULTIPLY', fz, maprange(nt, Y, 40.0, 42.0, 1.0, 0.0, x=-1450, y=-1150), x=-1300, y=-1000)
    grass = mix(nt, mth(nt, 'MULTIPLY', fence_strip, 0.75, x=-750, y=-700), grass, C("grass_lush"), x=-600, y=-300)
    # bare earth strips: clean warm tan, two tones in broad patches
    earth = mix(nt, maprange(nt, mth(nt, 'MULTIPLY_ADD', broad, 0.7, mth(nt, 'MULTIPLY', hue, 0.3, x=-1500, y=150), x=-1350, y=100), 0.3, 0.8, x=-1200, y=100),
                C("earth_a"), C("earth_b"), x=-1050, y=100)
    # the lane: clean tan, lighter on the hump and in long soft patches along its length, the two worn wheel
    # tracks a little darker (no streaks, no blotches)
    lz = N(nt, "ShaderNodeTexNoise", -1700, 750)
    lz.inputs["Scale"].default_value = 0.12
    lz.inputs["Detail"].default_value = 0.0
    L(nt, obc, lz.inputs["Vector"])
    lz2 = N(nt, "ShaderNodeTexNoise", -1700, 950)
    lz2.inputs["Scale"].default_value = 0.55
    lz2.inputs["Detail"].default_value = 0.0
    L(nt, obc, lz2.inputs["Vector"])
    lv = mth(nt, 'MULTIPLY_ADD', maprange(nt, lz.outputs["Fac"], 0.35, 0.65, x=-1500, y=700), 0.5, mth(nt, 'MULTIPLY', broad, 0.5, x=-1500, y=500), x=-1350, y=550)
    lv = mth(nt, 'MULTIPLY_ADD', maprange(nt, lz2.outputs["Fac"], 0.3, 0.7, -0.5, 0.5, x=-1500, y=900), 0.3, lv, x=-1250, y=650)
    lanec = mix(nt, maprange(nt, lv, 0.15, 0.85, x=-1200, y=450), C("lane_a"), C("lane_b"), x=-1050, y=450)
    lanec = mix(nt, mth(nt, 'MULTIPLY', track, 0.85, x=-1050, y=650), lanec, C("track"), x=-900, y=450)
    col = mix(nt, soil, grass, earth, x=-600, y=0)
    col = mix(nt, lane, col, lanec, x=-450, y=100)
    # night: grass to blue (a hint of teal), earth and lane to a lighter soft violet blue-grey
    grassness = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', 1.0, soil, x=-450, y=-500), mth(nt, 'SUBTRACT', 1.0, lane, x=-450, y=-650), x=-300, y=-550)
    tint = mix(nt, grassness, vmath(nt, 'SCALE', T_EARTH, x=-450, y=-350, scale=0.5), vmath(nt, 'SCALE', T_GRASS, x=-450, y=-250, scale=0.5), x=-300, y=-350)
    col = night_grade(nt, col, tint, 1.0, x=-250, y=0, keep=0.06)
    # frost crust (mostly on the grass), from the shared ground-frost value
    gf = group_out(nt, "GroveGroundFrost", 300, 900, 0.08)
    where = mth(nt, 'MULTIPLY_ADD', grassness, 0.65, 0.15, x=300, y=750)
    frg = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', gf, mth(nt, 'MULTIPLY_ADD', broad, 0.6, 0.5, x=300, y=1050), x=450, y=950), where, x=600, y=900, clamp=True)
    bw = N(nt, "ShaderNodeRGBToBW", 450, 600)
    L(nt, col, bw.inputs[0])
    frost_col = mix(nt, 1.0, (0.62, 0.7, 0.85), mth(nt, 'MULTIPLY_ADD', bw.outputs[0], 1.6, 0.35, x=600, y=650), 'MULTIPLY', x=750, y=650)
    col = mix(nt, mth(nt, 'MULTIPLY', frg, 0.5, x=750, y=850), col, frost_col, x=900, y=500)
    # the farmer's ground goes dark and glossy under ice (x < -1 inside the grove rows' y range)
    ice = group_out(nt, "GroveIce", 300, 1400, 0.0)
    farm = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', maprange(nt, X, -1.6, -0.9, 1.0, 0.0, x=300, y=1650), maprange(nt, X, -37.0, -36.0, x=300, y=1800), x=450, y=1700),
               mth(nt, 'MULTIPLY', maprange(nt, Y, -6.6, -5.7, x=300, y=1950), maprange(nt, Y, 41.2, 42.6, 1.0, 0.0, x=300, y=2100), x=450, y=1950), x=600, y=1800)
    wet = mth(nt, 'MULTIPLY', ice, farm, x=750, y=1500)
    col = mix(nt, mth(nt, 'MULTIPLY', wet, 0.45, x=900, y=1500), col, (0.6, 0.7, 0.85), 'MULTIPLY', x=1050, y=500)
    rough = mth(nt, 'MULTIPLY_ADD', wet, -0.7, 0.95, x=1050, y=200)
    sh = principled(nt, col, rough, 0.0, x=1250, y=300)      # matte (grazing specular greys the ground out) unless wet
    setin(nt, sh.node.inputs["Specular IOR Level"], mth(nt, 'MULTIPLY', wet, 0.5, x=1050, y=0))
    finish(nt, sh, x=1500)
    return m


def mat_far():
    """fields and hills: big clean painted patches (greens, a wheat field here and there), night grade; the haze
    does the layering (no texture: far ground is simple colour in Rick's frames)"""
    m, nt = new_mat("GroveFarGround")
    m.shadow_method = 'NONE'
    tc = N(nt, "ShaderNodeTexCoord", -1800, 0)
    obc = tc.outputs["Object"]
    n1 = N(nt, "ShaderNodeTexNoise", -1500, 200)
    n1.inputs["Scale"].default_value = 0.012
    n1.inputs["Detail"].default_value = 1.0
    L(nt, obc, n1.inputs["Vector"])
    n2 = N(nt, "ShaderNodeTexNoise", -1500, -100)
    n2.inputs["Scale"].default_value = 0.035
    n2.inputs["Detail"].default_value = 0.0
    L(nt, obc, n2.inputs["Vector"])
    a = maprange(nt, n1.outputs["Fac"], 0.38, 0.62, x=-1200, y=200)
    b = maprange(nt, n2.outputs["Fac"], 0.3, 0.7, x=-1200, y=-100)
    c1 = mix(nt, a, C("grass_mid"), C("grass_dark"), x=-1000, y=200)
    c1 = mix(nt, mth(nt, 'MULTIPLY', b, 0.6, x=-1000, y=0), c1, C("grass_light"), x=-850, y=150)
    straw = maprange(nt, n1.outputs["Fac"], 0.62, 0.65, x=-1000, y=-150)
    c1 = mix(nt, mth(nt, 'MULTIPLY', straw, 0.85, x=-850, y=-100), c1, C("grass_dry"), x=-700, y=150)
    col = night_grade(nt, c1, T_HILL, 0.55, x=-400, y=0, keep=0.06)
    gf = group_out(nt, "GroveGroundFrost", -100, 400, 0.08)
    col = mix(nt, mth(nt, 'MULTIPLY', gf, 0.6, x=100, y=400), col, (0.42, 0.47, 0.58), x=250, y=100)
    sh = principled(nt, col, 0.95, 0.0, x=450, y=0)
    finish(nt, sh, x=700)
    return m


def mat_blades():
    """grass blades: vertex attribute gb = (height fraction t, per-tuft random, kind); dark saturated base to a pale
    yellow-green tip; lit with an up normal so the tufts shade like the ground under them"""
    m, nt = new_mat("GroveGrassBlades")
    m.shadow_method = 'NONE'
    m.use_backface_culling = False
    at = N(nt, "ShaderNodeAttribute", -1400, 0)
    at.attribute_name = "gb"
    sp = N(nt, "ShaderNodeSeparateColor", -1200, 0)
    L(nt, at.outputs["Color"], sp.inputs[0])
    t, rnd, kind = sp.outputs[0], sp.outputs[1], sp.outputs[2]
    c = mix(nt, maprange(nt, t, 0.0, 0.55, smooth=False, x=-1000, y=200), C("blade_base"), C("blade_mid"), x=-850, y=100)
    c = mix(nt, maprange(nt, t, 0.45, 1.0, smooth=False, x=-850, y=300), c, C("blade_tip"), x=-700, y=100)
    c = mix(nt, mth(nt, 'MULTIPLY', rnd, 0.5, x=-700, y=-100), c, C("grass_warm"), x=-550, y=100)
    c = vmath(nt, 'SCALE', c, x=-400, y=-50, scale=mth(nt, 'MULTIPLY_ADD', rnd, 0.3, 0.85, x=-550, y=-250))
    col = night_grade(nt, c, (0.24, 0.5, 1.0), 0.5, x=-250, y=0, keep=0.05)     # night: dark tufts on the moonlit ground
    gf = group_out(nt, "GroveGroundFrost", 100, 400, 0.08)
    fr = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', gf, 1.1, x=250, y=400), maprange(nt, t, 0.4, 1.0, x=250, y=250), x=400, y=350, clamp=True)
    col = mix(nt, fr, col, (0.62, 0.7, 0.82), x=550, y=100)
    sh = principled(nt, col, 0.8, 0.0, x=750, y=0, normal=up_normal(nt, 550, -250))
    finish(nt, sh, x=1000)
    return m


def mat_hill_trees():
    """the painted tree silhouette cards on the hills (hill_trees.png): canopy shading + trunk, alpha clip"""
    m, nt = new_mat("GroveHillTrees")
    m.shadow_method = 'NONE'
    m.blend_method = 'CLIP'
    m.alpha_threshold = 0.5
    m.use_backface_culling = False
    tc = N(nt, "ShaderNodeTexCoord", -1400, 0)
    ti = teximg(nt, "hill_trees.png", tc.outputs["UV"], -1200, 0, ext='EXTEND')
    ti.image.alpha_mode = 'CHANNEL_PACKED'
    sp = N(nt, "ShaderNodeSeparateColor", -1000, 0)
    L(nt, ti.outputs["Color"], sp.inputs[0])
    at = N(nt, "ShaderNodeAttribute", -1200, -300)
    at.attribute_name = "tv"
    lit = mth(nt, 'POWER', sp.outputs[0], 1.2, x=-800, y=100)
    cc = mix(nt, lit, srgb("#1f3d14"), srgb("#7fae3e"), x=-650, y=100)
    cc = mix(nt, mth(nt, 'MULTIPLY', at.outputs["Fac"], 0.5, x=-800, y=-200), cc, srgb("#9aa648"), 'MIX', x=-500, y=100)
    cc = mix(nt, sp.outputs[1], cc, srgb("#5a4a3c"), x=-350, y=100)
    col = night_grade(nt, cc, (0.22, 0.32, 0.8), 0.55, x=-200, y=0, keep=0.04)
    sh = principled(nt, col, 0.9, 0.0, x=450, y=0, normal=up_normal(nt, 250, -250))
    finish(nt, sh, x=700, alpha=ti.outputs["Alpha"])
    return m


def mat_post():
    """fence-post wood, Rick style: one clean grey-brown with a soft lighter top and a darker foot (no grain noise)"""
    m, nt = new_mat("GroveFenceWood")
    tc = N(nt, "ShaderNodeTexCoord", -1400, 0)
    sep = N(nt, "ShaderNodeSeparateXYZ", -1000, -300)
    L(nt, tc.outputs["Object"], sep.inputs[0])
    z = sep.outputs[2]
    c = mix(nt, maprange(nt, z, 0.3, -0.05, 0.0, 0.6, x=-800, y=-300), srgb("#7a6650"), srgb("#4a3e33"), x=-450, y=0)
    c = mix(nt, maprange(nt, z, 1.0, 1.45, 0.0, 0.4, x=-800, y=-500), c, srgb("#a08a70"), x=-300, y=0)
    col = night_grade(nt, c, (0.5, 0.56, 1.0), 1.0, x=-150, y=0, keep=0.12)
    sh = principled(nt, col, 0.75, 0.25, x=450, y=0)
    finish(nt, sh, x=700)
    return m


# ---------------------------------------------------------------------------------------------------------------------
def load_mask():
    """terrain_mask.png as a flat float array (rows from y min), for placing the tufts where the shader puts grass"""
    im = image("terrain_mask.png", True)
    w, h = im.size
    a = array.array('f', bytes(4 * w * h * 4))
    im.pixels.foreach_get(a)
    return (a, w, h)


def mask_at(M, x, y):
    a, w, h = M
    i = min(w - 1, max(0, int((x - GX0) / (GX1 - GX0) * w)))
    j = min(h - 1, max(0, int((y - GY0) / (GY1 - GY0) * h)))
    k = (j * w + i) * 4
    return a[k], a[k + 1], a[k + 2], a[k + 3]


MARKS = [(-0.72, -7.1), (0.72, -7.1), (-1.4, -6.9), (1.4, -6.9), (-2.6, -7.9), (-3.85, -5.75), (3.85, -5.75),
         (-4.35, -6.55), (4.8, -7.6), (5.4, -8.4), (3.5, -6.45), (-3.2, -5.9), (-3.4, -5.4), (VALVE[0] - 0.72, VALVE[1] - 0.05),
         (BARRELS[0][0] + 0.95, BARRELS[0][1] - 0.55), (PUMP[0] - 1.2, PUMP[1] + 1.15), (12.2, -10.9), (13.0, -11.3), (13.8, -10.8)]
KEEP_OUT = [(b[0], b[1], 0.75) for b in BARRELS] + [(c[0], c[1], 0.7) for c in CHAIRS] + [(VALVE[0], VALVE[1], 0.5), (PUMP[0], PUMP[1], 2.2)]


def build_grass(root, M):
    """modelled blade tufts in the near zone; one mesh, no shadows (receives them)"""
    rng = random.Random(17)
    U = rng.uniform
    la, lb = LANE_Y
    trees = [(x, y) for x in ROWS_F + ROWS_N for y in TREES_Y if y <= 14]
    mxy = MARKS
    tufts = []
    # candidate points: the orchard band beside the lane and the field across it
    # Rick's grass at this scale: a few chunky tufts, not a carpet of fine blades
    zones = ((-44, 44, -8.4, -5.6, 7.0),       # the north verge (between the lane and the first trees)
             (-44, 44, -5.6, 4.0, 2.6),        # the aisles near the lane
             (-44, 44, 4.0, 17.0, 1.2),        # the aisles further in (fading out)
             (-44, 44, -10.4, -8.6, 6.0),      # the lane's grassy hump
             (-44, 44, -13.8, -11.2, 8.0),     # the south verge
             (-44, 44, -24.0, -13.8, 3.2),     # the field across the lane
             (FENCE_X - 0.55, FENCE_X + 0.55, 17.0, 40.5, 4.0))   # the fence's grass strip further in
    for (x0, x1, y0, y1, dens) in zones:
        for _ in range(int((x1 - x0) * (y1 - y0) * dens * 0.55)):      # thinned: fewer, clearer tufts
            X, Y = U(x0, x1), U(y0, y1)
            soil, lane, track, _b = mask_at(M, X, Y)
            grass = max(0.0, 1 - soil * 1.15) * max(0.0, 1 - lane * 1.2)
            d_edge = min(abs(Y - lb), abs(Y - la))
            verge = 1 - min(1.0, max(0.0, (d_edge - 0.3) / 1.4))
            in_lane = la + 0.4 < Y < lb - 0.4
            far = 1 - min(1.0, max(0.0, (Y - 2.0) / 15.0)) if Y > lb else 1 - min(1.0, max(0.0, (la - 9.0 - Y) / 5.0))
            soil_edge = max(0.0, 1 - abs(soil - 0.45) / 0.35)
            p = grass * (0.38 + 0.62 * verge) * far + 0.55 * soil_edge * far
            if in_lane:
                p = (1 - lane) * (1 - track) * 0.95
            if d_edge < 0.7 and lane < 0.85:
                p = max(p, 0.7 * (1 - lane))          # tufts hanging over the lane's ragged edges
            if abs(X) > 40:
                p *= max(0.0, (44 - abs(X)) / 4)
            dt = min(math.hypot(X - tx, Y - ty) for tx, ty in trees)
            if 0.22 < dt < 0.85:
                p = max(p, 0.75 * far)
            if dt < 0.2:
                p = 0.0
            fence = abs(X - FENCE_X) < 0.45 and -7.6 < Y < 40.5
            if fence:
                p = max(p, 0.85 if Y < 17 else 0.6)
            if any(math.hypot(X - kx, Y - ky) < kr for kx, ky, kr in KEEP_OUT):
                p = 0.0
            if abs(X - TRUCK[0]) < 3.0 and abs(Y - TRUCK[1]) < 1.4:
                p = 0.0
            if rng.random() >= p:
                continue
            # tuft height: mowed aisles short; verges, tree bases and the fence tall; short at the characters' marks
            H = U(0.11, 0.2) + max(0.0, verge * (0 if in_lane else 1)) * U(0.12, 0.34)
            if dt < 0.9 or fence:
                H = U(0.22, 0.42)
            if in_lane:
                H = U(0.12, 0.26)
            if Y < la - 1.2:
                H = U(0.2, 0.5)
            if soil > 0.35:
                H *= 0.8
            dm = min(math.hypot(X - mx, Y - my) for mx, my in mxy)
            if dm < 0.9:
                H = min(H, 0.06 + 0.12 * min(1.0, max(0.0, (dm - 0.35) / 0.55)))
            H *= U(0.85, 1.15)
            tufts.append((X, Y, H))
    verts, cols = [], []
    tv = (0.0, 0.0, 0.5, 0.5, 1.0)
    for (X, Y, H) in tufts:
        nb = min(9, max(4, int(4 + H * 12 + U(-1, 1.5))))
        rad = 0.04 + H * 0.22
        rt = rng.random()
        for _ in range(nb):
            ang = U(0, TAU)
            f = math.sqrt(rng.random())
            bx, by = X + math.cos(ang) * f * rad, Y + math.sin(ang) * f * rad
            ld = ang + rng.gauss(0, 0.5)
            hb = H * U(0.55, 1.15)
            th1 = math.radians(U(4, 22)) * (0.4 + f)
            th2 = th1 + math.radians(U(8, 38))
            w0 = min(0.05, max(0.02, hb * 0.12)) * U(0.85, 1.2)          # chunky blades
            dx, dy = math.cos(ld), math.sin(ld)
            tw = ld + math.pi / 2 + rng.gauss(0, 0.35)
            sx, sy = math.cos(tw) * w0 * 0.5, math.sin(tw) * w0 * 0.5
            mx_, my_, mz_ = bx + dx * math.sin(th1) * hb * 0.5, by + dy * math.sin(th1) * hb * 0.5, -0.01 + math.cos(th1) * hb * 0.5
            tx_, ty_, tz_ = mx_ + dx * math.sin(th2) * hb * 0.5, my_ + dy * math.sin(th2) * hb * 0.5, mz_ + math.cos(th2) * hb * 0.5
            verts.extend((bx - sx, by - sy, -0.01, bx + sx, by + sy, -0.01, mx_ - sx * 0.64, my_ - sy * 0.64, mz_,
                          mx_ + sx * 0.64, my_ + sy * 0.64, mz_, tx_, ty_, tz_))
            r2 = rt * 0.7 + rng.random() * 0.3
            for t in tv:
                cols.extend((t, r2, 0.0, 1.0))
    nB = len(verts) // 15
    tris = array.array('i')
    for b in range(nB):
        o = b * 5
        tris.extend((o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4))
    nt_ = len(tris) // 3
    me = bpy.data.meshes.new("GroveGrass")
    me.vertices.add(nB * 5)
    me.vertices.foreach_set("co", array.array('f', verts))
    me.loops.add(len(tris))
    me.loops.foreach_set("vertex_index", tris)
    me.polygons.add(nt_)
    me.polygons.foreach_set("loop_start", array.array('i', range(0, len(tris), 3)))
    me.polygons.foreach_set("loop_total", array.array('i', [3]) * nt_)
    me.update(calc_edges=True)
    ca = me.color_attributes.new("gb", 'FLOAT_COLOR', 'POINT')
    ca.data.foreach_set("color", array.array('f', cols))
    me.materials.append(mat_blades())
    ob = bpy.data.objects.new("GroveGrass", me)
    root.objects.link(ob)
    print(f"[terrain] grass: {len(tufts)} tufts, {nB} blades, {nt_} tris")
    return ob


# ---------------------------------------------------------------------------------------------------------------------
def build_near_ground(root):
    """flat at z 0 where the story stands; the lane's two wheel tracks pressed in, a low hump between them"""
    la, lb = LANE_Y
    m_ = (la + lb) / 2

    def rut(x, y):
        yr = y - 0.12 * math.sin(x * 0.09 + 1.0)
        g = math.exp(-((yr - (m_ - 0.82)) ** 2) / 0.03) + math.exp(-((yr - (m_ + 0.82)) ** 2) / 0.03)
        g *= min(1.0, max(0.0, (y - (la + 0.3)) / 0.5)) * min(1.0, max(0.0, ((lb - 0.3) - y) / 0.5))
        hump = max(0.0, 1 - abs(yr - m_) / 0.5) * min(1.0, max(0.0, (y - (la + 1.5)))) * min(1.0, max(0.0, ((lb - 1.5) - y)))
        return -0.045 * g + 0.025 * hump

    V, F = [], []

    def grid(x0, x1, y0, y1, nx, ny, f=None):
        b = len(V)
        for j in range(ny + 1):
            for i in range(nx + 1):
                x, y = x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny
                V.append((x, y, f(x, y) if f else 0.0))
        for j in range(ny):
            for i in range(nx):
                a = b + j * (nx + 1) + i
                F.append((a, a + 1, a + nx + 2, a + nx + 1))

    grid(GX0, GX1, -6.0, GY1, 64, 43)
    grid(GX0, GX1, GY0, -13.0, 64, 9)
    for i in range(4):
        grid(GX0 + i * 40, GX0 + (i + 1) * 40, -13.0, -6.0, 40, 70, rut)
    me = bpy.data.meshes.new("GroveGroundNear")
    me.from_pydata(V, [], F)
    me.polygons.foreach_set("use_smooth", [True] * len(F))
    me.update()
    me.materials.append(mat_ground())
    ob = bpy.data.objects.new("GroveGroundNear", me)
    root.objects.link(ob)
    return ob


# ---- the horizon ring: rolling fields rising into three layered ridges -----------------------------------------------
RIDGES = [  # radius, radius wander, height min, height max, half width (front), back-slope factor, seed
    (188.0, 16.0, 5.0, 15.0, 42.0, 1.7, 11),
    (318.0, 22.0, 13.0, 34.0, 62.0, 1.6, 23),
    (468.0, 18.0, 26.0, 58.0, 75.0, 1.0, 37),
]
R_IN, R_OUT = 50.0, 548.0


def n_theta(th, seed, k=2.0, o=3):
    """periodic smooth noise of the azimuth (about -0.7..0.7)"""
    v = Vector((math.cos(th) * k + seed * 7.3, math.sin(th) * k - seed * 3.1, seed * 1.7))
    s, a, f, nn = 0.0, 0.5, 1.0, 0.0
    for _ in range(o):
        s += a * noise.noise(v * f)
        nn += a
        a *= 0.5
        f *= 2.1
    return s / nn


def ridge_params(th):
    out = []
    for (R0, dR, h0, h1, W, back, sd) in RIDGES:
        R = R0 + dR * 1.6 * n_theta(th, sd, 1.6)
        H = h0 + (h1 - h0) * min(1.0, max(0.0, 0.5 + 1.2 * n_theta(th, sd + 50, 2.6)))
        out.append((R, H, W, back))
    return out


def outside_near(x, y):
    """distance outside the near ground rectangle (0 inside)"""
    dx = max(GX0 - x, x - GX1, 0.0)
    dy = max(GY0 - y, y - GY1, 0.0)
    return math.hypot(dx, dy), (GX0 < x < GX1 and GY0 < y < GY1)


def height_at(r, th, rp=None):
    x, y = CX + r * math.cos(th), CY + r * math.sin(th)
    dout, inside = outside_near(x, y)
    if inside:
        return -0.35
    rp = rp or ridge_params(th)
    z = sstep(0.0, 60.0, dout) * (1.2 + 2.5 * (0.5 + noise.noise(Vector((x * 0.013, y * 0.013, 4.2)))))
    last = len(rp) - 1
    for i, (R, H, W, back) in enumerate(rp):
        t = (r - R) / (W if r < R else W * back)
        if i == last and r > R:
            z += H * (1.0 - 0.25 * sstep(0.0, 1.0, t))      # the last ridge levels off (the mesh edge stays hidden)
        elif abs(t) < 1.0:
            z += H * (1 - t * t) ** 2
    return z * sstep(0.0, 25.0, dout)


def build_horizon(root):
    nth = 900
    rs = [R_IN + 5.0 * i for i in range(20)] + [150.0 + 5.5 * i for i in range(int((R_OUT - 150.0) / 5.5) + 1)]
    nr = len(rs)
    V = []
    params = []
    for j in range(nth):
        th = j / nth * TAU
        rp = ridge_params(th)
        params.append(rp)
        for r in rs:
            V.append((CX + r * math.cos(th), CY + r * math.sin(th), height_at(r, th, rp)))
    F = []
    for j in range(nth):
        j2 = (j + 1) % nth
        for i in range(nr - 1):
            a, b = j * nr + i, j * nr + i + 1
            c, d = j2 * nr + i + 1, j2 * nr + i
            F.append((a, b, c, d))
    me = bpy.data.meshes.new("GroveGroundFar")
    me.from_pydata(V, [], F)
    me.polygons.foreach_set("use_smooth", [True] * len(F))
    me.update()
    me.materials.append(mat_far())
    ob = bpy.data.objects.new("GroveGroundFar", me)
    root.objects.link(ob)
    build_hill_trees(root, params, nth)
    return ob


def build_hill_trees(root, params, nth):
    """copses of painted tree cards along each ridge's crest and front slope, plus hedgerows across the near fields;
    each card faces the set"""
    r_ = random.Random(5)
    verts, faces, uvs, tv = [], [], [], []

    def card(x, y, h, kind, tone):
        z = height_at(math.hypot(x - CX, y - CY), math.atan2(y - CY, x - CX))
        to = Vector((-x, -y, 0)).normalized()
        side = Vector((-to.y, to.x, 0)) * (h * 0.25)
        b = len(verts)
        z0 = z - h * 0.04
        verts.extend([(x - side.x, y - side.y, z0), (x + side.x, y + side.y, z0),
                      (x + side.x, y + side.y, z0 + h), (x - side.x, y - side.y, z0 + h)])
        faces.append((b, b + 1, b + 2, b + 3))
        u0, u1 = kind / 8 + 0.002, (kind + 1) / 8 - 0.002
        uvs.extend([(u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0)])
        tv.extend([tone] * 4)

    weights = [3, 3, 1.4, 1.2, 1.2, 2, 3, 1.6]
    for li, (R0, dR, h0, h1, W, back, sd) in enumerate(RIDGES):
        th = r_.uniform(0, 0.1)
        hscale = (9.0, 12.0, 16.0)[li]
        while th < TAU:
            j = int(th / TAU * nth) % nth
            R, H, Wd, bk = params[j][li]
            m = r_.choice((1, 2, 2, 3, 3, 4, 5, 6))
            spread = r_.uniform(0.004, 0.012) * (1 + m * 0.3)
            front = r_.uniform(0.0, 0.55)
            for k in range(m):
                t2 = th + r_.uniform(-spread, spread)
                rr = R - front * Wd * r_.uniform(0.6, 1.0) + r_.uniform(-3, 3)
                kind = r_.choices(range(8), weights)[0]
                h = hscale * r_.uniform(0.7, 1.3) * (0.6 if kind == 7 else 1.0)
                card(CX + rr * math.cos(t2), CY + rr * math.sin(t2), h, kind, r_.random())
            th += r_.uniform(0.02, 0.075) * (1.3 if li == 2 else 1.0)
    # hedgerows across the near fields (between the set and the first ridge)
    for k in range(16):
        th0 = r_.uniform(0, TAU)
        r0 = r_.uniform(95, 165)
        ln = r_.uniform(30, 90)
        dirn = th0 + math.pi / 2 + r_.uniform(-0.5, 0.5)
        x0, y0 = CX + r0 * math.cos(th0), CY + r0 * math.sin(th0)
        s = 0.0
        while s < ln:
            x, y = x0 + math.cos(dirn) * (s - ln / 2), y0 + math.sin(dirn) * (s - ln / 2)
            if outside_near(x, y)[0] > 12:
                kind = r_.choices(range(8), [3, 3, 1.5, 0.8, 0.6, 2, 3, 2.5])[0]
                card(x, y, r_.uniform(6.5, 11.0) * (0.6 if kind == 7 else 1.0), kind, r_.random())
            s += r_.uniform(4.5, 11.0)
    me = bpy.data.meshes.new("GroveHillTrees")
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    uv.data.foreach_set("uv", [c for p in uvs for c in p])
    ca = me.color_attributes.new("tv", 'FLOAT_COLOR', 'CORNER')
    ca.data.foreach_set("color", [c for t in tv for c in (t, t, t, 1.0)])
    me.update()
    me.materials.append(mat_hill_trees())
    ob = bpy.data.objects.new("GroveHillTrees", me)
    root.objects.link(ob)
    print(f"[terrain] hill trees: {len(faces)} cards")
    return ob


# ---------------------------------------------------------------------------------------------------------------------
def tube(verts, faces, pts, rads, seg=7):
    """a simple tapered tube through pts (Vectors), capped at the top"""
    rings = []
    for i, c in enumerate(pts):
        T = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        nrm = T.cross(Vector((0, 0, 1)) if abs(T.z) < 0.9 else Vector((1, 0, 0))).normalized()
        B = T.cross(nrm)
        ring = []
        for j in range(seg):
            a = j / seg * TAU
            ring.append(len(verts))
            verts.append(tuple(c + (nrm * math.cos(a) + B * math.sin(a)) * rads[i]))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for j in range(seg):
            faces.append((rings[i][j], rings[i][(j + 1) % seg], rings[i + 1][(j + 1) % seg], rings[i + 1][j]))
    top = len(verts)
    verts.append(tuple(pts[-1] + (pts[-1] - pts[-2]).normalized() * rads[-1] * 0.6))
    for j in range(seg):
        faces.append((rings[-1][j], rings[-1][(j + 1) % seg], top))


def build_fence(root):
    """the wire fence between the two groves (x = 0): from the lane verge into the orchard; leaning weathered posts
    every 3 m with height variation, three sagging plain strands (no barbs)"""
    r = random.Random(77)
    ys = [-7.4 + 3.0 * i for i in range(17)]
    pv, pf, tops = [], [], []
    for y in ys:
        lean = Vector((math.radians(r.uniform(-3, 3)), math.radians(r.uniform(-3, 3)), 1)).normalized()
        h = 1.42 * r.uniform(0.95, 1.05)
        b = Vector((FENCE_X + r.uniform(-0.03, 0.03), y + r.uniform(-0.1, 0.1), -0.15))
        rad = r.uniform(0.065, 0.08)
        tube(pv, pf, [b, b + lean * (h * 0.5), b + lean * (h + 0.15)], [rad * 1.05, rad, rad * 0.92])
        tops.append((b, lean, h))
    me = bpy.data.meshes.new("GroveFencePosts")
    me.from_pydata(pv, [], pf)
    me.polygons.foreach_set("use_smooth", [True] * len(pf))
    me.update()
    me.materials.append(mat_post())
    o = bpy.data.objects.new("GroveFencePosts", me)
    root.objects.link(o)
    wv, wf = [], []
    for hz in (0.45, 0.82, 1.18):
        for i in range(len(ys) - 1):
            (b0, l0, h0), (b1, l1, h1) = tops[i], tops[i + 1]
            a = b0 + l0 * (hz + 0.15) + Vector((0.07, 0, 0))
            c = b1 + l1 * (hz + 0.15) + Vector((0.07, 0, 0))
            sag = 0.035 + r.uniform(0, 0.025)
            pts = [a.lerp(c, t) - Vector((0, 0, sag * 4 * t * (1 - t))) for t in (0, 0.25, 0.5, 0.75, 1)]
            tube(wv, wf, pts, [0.008] * 5, seg=4)
    me = bpy.data.meshes.new("GroveFenceWire")
    me.from_pydata(wv, [], wf)
    me.update()
    wire = bpy.data.materials.get("GroveWire")
    if wire is None:
        wire, nt = new_mat("GroveWire")
        sh = principled(nt, srgb("#7d848c"), 0.4, 0.5, x=0)
        sh.node.inputs["Metallic"].default_value = 0.7
        finish(nt, sh, x=300)
    wire.shadow_method = 'NONE'     # thin wires alias into lines across the ground (poles() reuses this material)
    me.materials.append(wire)
    w = bpy.data.objects.new("GroveFenceWire", me)
    root.objects.link(w)
    return o


# ---------------------------------------------------------------------------------------------------------------------
def sky_world(sc):
    """the sky dome. Camera rays see: a gradient (horizon / mid / zenith, sky_ramp), a big disc (moon or sun) with
    a soft limb, a two-part halo (tight bright + wide soft), and painted clouds from an equirect band (day cumulus or
    night wisps, cloud_mode) coloured by cloud_lit / cloud_shadow and rimmed toward the disc. Everything else sees a
    flat sky / ground ambient. light.py sets every named node."""
    w = bpy.data.worlds.get("GroveSky") or bpy.data.worlds.new("GroveSky")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = N(nt, "ShaderNodeTexCoord", -2600, 0)
    dirv = vmath(nt, 'NORMALIZE', tc.outputs["Generated"], x=-2400, y=0)
    sep = N(nt, "ShaderNodeSeparateXYZ", -2200, 0)
    L(nt, dirv, sep.inputs[0])
    dx, dy, dz = sep.outputs[0], sep.outputs[1], sep.outputs[2]
    # gradient
    ramp = N(nt, "ShaderNodeValToRGB", -1700, 600)
    ramp.name = "sky_ramp"
    el = ramp.color_ramp.elements
    el[0].position, el[1].position = 0.0, 1.0
    el.new(0.12)
    el[0].color, el[1].color, el[2].color = (0.02, 0.06, 0.3, 1), (0.024, 0.056, 0.26, 1), (0.015, 0.026, 0.12, 1)
    L(nt, maprange(nt, dz, -0.05, 1.0, smooth=False, x=-1900, y=600), ramp.inputs[0])
    sky = ramp.outputs[0]
    # disc direction and the angle to it (degrees)
    sd = N(nt, "ShaderNodeCombineXYZ", -2400, -400)
    sd.name = "sun_dir"
    sd.inputs[0].default_value, sd.inputs[1].default_value, sd.inputs[2].default_value = 0.12, 0.97, 0.23
    sdn = vmath(nt, 'NORMALIZE', sd.outputs[0], x=-2200, y=-400)
    cosd = vmath(nt, 'DOT_PRODUCT', dirv, sdn, x=-2000, y=-400)
    ang = mth(nt, 'MULTIPLY', mth(nt, 'ARCCOSINE', mth(nt, 'MINIMUM', cosd, 1.0, x=-1850, y=-400), x=-1700, y=-400), 180 / math.pi, x=-1550, y=-400)
    # halo: a1 exp(-ang / w1) + a2 exp(-ang / w2), tinted by glow_color
    def hexp(aname, a, wname, wv, y):
        k = mth(nt, 'DIVIDE', ang, val_node(nt, wname, wv, -1550, y - 120), x=-1350, y=y)
        e = mth(nt, 'EXPONENT', mth(nt, 'MULTIPLY', k, -1.0, x=-1200, y=y), x=-1050, y=y)
        return mth(nt, 'MULTIPLY', e, val_node(nt, aname, a, -1050, y - 120), x=-900, y=y)
    halo = mth(nt, 'ADD', hexp("halo_a1", 0.2, "halo_w1", 1.5, -700), hexp("halo_a2", 0.145, "halo_w2", 5.5, -950), x=-750, y=-800)
    gcol = rgb_node(nt, "glow_color", (0.55, 0.68, 1.0), -900, -1150)
    halo_c = vmath(nt, 'SCALE', gcol, x=-600, y=-900, scale=halo)
    # disc: radius in degrees, soft limb, faint large soft markings (never spots)
    dsz = val_node(nt, "disc_size", 1.9, -1550, -1350)
    edge = mth(nt, 'SUBTRACT', dsz, ang, x=-1350, y=-1300)
    disc = maprange(nt, edge, -0.04, 0.1, x=-1200, y=-1300)
    limb = maprange(nt, mth(nt, 'DIVIDE', ang, dsz, x=-1350, y=-1500), 0.4, 1.0, 1.0, 0.82, x=-1200, y=-1500)
    mz = N(nt, "ShaderNodeTexNoise", -1350, -1700)
    mz.inputs["Scale"].default_value = 26.0
    mz.inputs["Detail"].default_value = 1.0
    L(nt, dirv, mz.inputs["Vector"])
    marks = maprange(nt, mz.outputs["Fac"], 0.4, 0.62, 1.0, 0.84, x=-1200, y=-1700)
    dcol = rgb_node(nt, "disc_color", (0.5, 0.58, 0.8), -1050, -1550)
    dval = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', disc, limb, x=-1050, y=-1300), marks, x=-900, y=-1350)
    disc_c = vmath(nt, 'SCALE', dcol, x=-700, y=-1400, scale=dval)
    # clouds: equirect band, u = azimuth, v = elevation / 48 deg
    az = mth(nt, 'DIVIDE', mth(nt, 'ARCTAN2', dy, dx, x=-2000, y=200), TAU, x=-1850, y=200)
    u = mth(nt, 'FRACT', mth(nt, 'ADD', az, 0.25, x=-1700, y=200), x=-1550, y=200)
    elev = mth(nt, 'MULTIPLY', mth(nt, 'ARCSINE', dz, x=-2000, y=50), 180 / math.pi, x=-1850, y=50)
    v = mth(nt, 'DIVIDE', elev, 48.0, x=-1700, y=50)
    uvv = N(nt, "ShaderNodeCombineXYZ", -1400, 150)
    L(nt, u, uvv.inputs[0]); L(nt, v, uvv.inputs[1])
    cd = teximg(nt, "clouds_day.png", uvv.outputs[0], -1200, 350, ext='EXTEND', interp='Cubic')
    cn = teximg(nt, "clouds_night.png", uvv.outputs[0], -1200, 50, ext='EXTEND', interp='Cubic')
    for t_ in (cd, cn):
        t_.image.alpha_mode = 'CHANNEL_PACKED'
    mode = val_node(nt, "cloud_mode", 1.0, -1200, -150)
    ccol = mix(nt, mode, cd.outputs["Color"], cn.outputs["Color"], x=-950, y=300)
    calpha = mth(nt, 'ADD', mth(nt, 'MULTIPLY', cd.outputs["Alpha"], mth(nt, 'SUBTRACT', 1.0, mode, x=-1050, y=500), x=-900, y=500),
                 mth(nt, 'MULTIPLY', cn.outputs["Alpha"], mode, x=-900, y=0), x=-750, y=450)
    band = mth(nt, 'MULTIPLY', maprange(nt, v, 0.0, 0.03, x=-950, y=700), maprange(nt, v, 0.93, 1.0, 1.0, 0.0, x=-950, y=850), x=-750, y=700)
    calpha = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', calpha, band, x=-600, y=550), val_node(nt, "cloud_amount", 0.9, -750, 300), x=-450, y=500)
    clear = maprange(nt, mth(nt, 'DIVIDE', ang, mth(nt, 'MAXIMUM', dsz, 0.5, x=-600, y=850), x=-450, y=850), 1.25, 3.2, 0.1, 1.0, x=-300, y=850)
    calpha = mth(nt, 'MULTIPLY', calpha, clear, x=-300, y=500)        # the moon (or sun) stays clear of cloud
    cs = N(nt, "ShaderNodeSeparateColor", -750, 150)
    L(nt, ccol, cs.inputs[0])
    lit, und, rim = cs.outputs[0], cs.outputs[1], cs.outputs[2]
    c_lit = rgb_node(nt, "cloud_lit", (0.05, 0.09, 0.32), -750, -50)
    c_sh = rgb_node(nt, "cloud_shadow", (0.016, 0.03, 0.12), -750, -200)
    c_rim = rgb_node(nt, "cloud_rim", (0.25, 0.36, 0.75), -750, -350)
    cc = mix(nt, lit, c_sh, c_lit, x=-550, y=100)
    cc = mix(nt, mth(nt, 'MULTIPLY', und, 0.45, x=-550, y=-50), cc, c_sh, x=-400, y=100)
    near = mth(nt, 'ADD', mth(nt, 'EXPONENT', mth(nt, 'DIVIDE', ang, -22.0, x=-550, y=-450), x=-400, y=-450), val_node(nt, "rim_base", 0.25, -550, -600), x=-250, y=-450)
    rimc = vmath(nt, 'SCALE', c_rim, x=-250, y=-250, scale=mth(nt, 'MULTIPLY', rim, near, x=-400, y=-300))
    cc = vmath(nt, 'ADD', cc, rimc, x=-100, y=50)
    cc = vmath(nt, 'ADD', cc, vmath(nt, 'SCALE', halo_c, x=-250, y=-650, scale=0.6), x=50, y=50)
    # compose: sky + halo, clouds over it, disc over all but the densest cloud
    s1 = vmath(nt, 'ADD', sky, halo_c, x=-300, y=600)
    s2 = mix(nt, calpha, s1, cc, x=200, y=400)
    dmask = mth(nt, 'SUBTRACT', 1.0, mth(nt, 'MULTIPLY', calpha, 0.85, x=50, y=-1100), x=200, y=-1100)
    s3 = vmath(nt, 'ADD', s2, vmath(nt, 'SCALE', disc_c, x=300, y=-1200, scale=dmask), x=400, y=300)
    bg_sky = N(nt, "ShaderNodeBackground", 600, 300)
    L(nt, s3, bg_sky.inputs[0])
    amb = rgb_node(nt, "ambient", (0.07, 0.12, 0.36), 300, -300)
    amb_g = rgb_node(nt, "ambient_ground", (0.03, 0.04, 0.08), 300, -450)
    upf = maprange(nt, dz, -0.4, 0.5, x=300, y=-600)
    amix = mix(nt, upf, amb_g, amb, x=500, y=-400)
    bg_amb = N(nt, "ShaderNodeBackground", 700, -300)
    L(nt, amix, bg_amb.inputs[0])
    lp = N(nt, "ShaderNodeLightPath", 600, 600)
    mx = N(nt, "ShaderNodeMixShader", 900, 0)
    L(nt, lp.outputs["Is Camera Ray"], mx.inputs[0]); L(nt, bg_amb.outputs[0], mx.inputs[1]); L(nt, bg_sky.outputs[0], mx.inputs[2])
    o = N(nt, "ShaderNodeOutputWorld", 1100, 0)
    L(nt, mx.outputs[0], o.inputs[0])
    return w


# ---------------------------------------------------------------------------------------------------------------------
def build(scene, root):
    """everything above, once; returns the main objects"""
    t0 = time.time()
    value_group("GroveNight", 1.0)
    M = load_mask()
    ground = build_near_ground(root)
    far = build_horizon(root)
    grass = build_grass(root, M)
    fence = build_fence(root)
    world = sky_world(scene)
    print(f"[terrain] built in {time.time() - t0:.1f} s")
    return {"ground": ground, "far": far, "grass": grass, "fence": fence, "world": world}
