"""Light rigs for the orchard set (Blender 4.0, legacy EEVEE). apply(scene, rig) with rig one of
"dusk", "night", "late", "sunrise", "explain".

Look target: Rick's Clips' stylised 3D. Night is a bright, saturated blue world (sky hue ~225, ground and trees hue
205-225), not black: a big blue-white moon with a tight halo, wisps with moon-lit rims, one cool key with soft
shadows plus a coloured ambient (P074: lit / shadow 1.4-2.5), haze that layers the depth (near rows dark and
saturated, far hills almost sky colour). Warm light only from fires, lamps and the oranges (P069). Day / sunrise:
warm key, blue shadows (P073), cumulus with warm rims, saturated yellow-green grass, soft haze.

Each rig sets the sky (gradient, halo round the moon or sun, the disc, the clouds), the ambient light (sky above,
ground bounce below), one dominant key (a sun lamp with soft shadows), a fill without shadows, the distance haze,
the night grade (the shared GroveNight value terrain.py's materials read: 1 = night palette, 0 = day) and the porch
lamps. Colour management is Standard / no look / exposure 0 / gamma 1 / sRGB with a light EEVEE bloom.
"""
import bpy, math
from mathutils import Vector


def _c(h):
    """'#rrggbb' (display) -> linear RGB"""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


RIGS = {
    # sky: horizon, mid, zenith (linear); mid_pos; glow: dir toward the moon or sun, halo colour, (a1, w1 deg, a2, w2 deg)
    # disc: colour, angular radius (deg); clouds: mode (0 cumulus, 1 wisps), amount, lit, shadow, rim, rim_base
    # key: direction the light comes FROM, colour, strength, angle (deg); fill: from, colour, strength
    # ambient: sky, ground; haze: colour, start, distance, amount; night: grade 0..1; lamps: porch lamp scale
    "night": dict(
        sky=(_c("#355ac4"), _c("#2846a6"), _c("#1c2d85")), mid_pos=0.22,
        glow=((0.12, 0.97, 0.235), (0.55, 0.7, 1.0), (0.4, 1.7, 0.2, 6.5)), disc=(_c("#d2dcf2"), 1.9),
        clouds=(1.0, 1.0, _c("#3a56aa"), _c("#1e2c6c"), (0.42, 0.56, 1.25), 0.5),
        key=((-0.3, -0.78, 0.56), (0.55, 0.68, 1.0), 3.4, 4.0),
        fill=((0.45, 0.8, 0.35), (0.25, 0.42, 0.95), 0.7),
        ambient=((0.05, 0.09, 0.3), (0.02, 0.035, 0.09)),
        haze=(_c("#3050a6"), 8.0, 150.0, 0.8), night=1.0, lamps=1.0),
    "late": dict(
        sky=(_c("#243f8c"), _c("#233a7a"), _c("#1a2556")), mid_pos=0.2,
        glow=((-0.35, 0.92, 0.19), (0.5, 0.64, 1.0), (0.18, 1.5, 0.12, 5.5)), disc=(_c("#b8c4e2"), 1.8),
        clouds=(1.0, 0.95, _c("#263c84"), _c("#141f4a"), (0.22, 0.31, 0.7), 0.26),
        key=((-0.4, -0.72, 0.5), (0.52, 0.65, 1.0), 3.0, 4.0),
        fill=((0.5, 0.75, 0.3), (0.24, 0.4, 0.9), 0.75),
        ambient=((0.065, 0.11, 0.36), (0.026, 0.042, 0.11)),
        haze=(_c("#28407f"), 8.0, 140.0, 0.82), night=1.0, lamps=0.8),
    "dusk": dict(
        sky=((0.85, 0.38, 0.2), (0.2, 0.14, 0.4), (0.02, 0.04, 0.17)), mid_pos=0.14,
        glow=((-0.62, 0.78, -0.02), (0.95, 0.42, 0.16), (0.25, 3.0, 0.35, 14.0)), disc=((0.0, 0.0, 0.0), 0.0),
        clouds=(0.0, 0.85, (0.7, 0.36, 0.3), (0.12, 0.11, 0.28), (0.95, 0.45, 0.2), 0.12),
        key=((-0.8, 0.35, 0.45), (1.0, 0.56, 0.3), 3.0, 3.0),     # behind-left: shadows come forward-right, full shape on screen
        fill=((0.4, -0.7, 0.6), (0.3, 0.42, 0.95), 1.1),
        ambient=((0.1, 0.13, 0.36), (0.06, 0.045, 0.06)),
        haze=((0.36, 0.24, 0.42), 12.0, 170.0, 0.7), night=0.2, lamps=0.9),
    "sunrise": dict(
        sky=((1.0, 0.6, 0.3), (0.7, 0.5, 0.52), (0.22, 0.32, 0.62)), mid_pos=0.24,
        glow=((0.78, 0.6, 0.05), (1.0, 0.6, 0.3), (0.6, 2.0, 0.5, 12.0)), disc=((9.0, 6.0, 3.2), 1.4),
        clouds=(0.0, 0.9, (1.0, 0.86, 0.72), (0.5, 0.45, 0.62), (1.0, 0.62, 0.3), 0.15),
        key=((0.78, 0.6, 0.35), (1.0, 0.8, 0.55), 6.0, 2.5),
        fill=((-0.5, -0.6, 0.6), (0.45, 0.42, 1.0), 0.9),
        ambient=((0.3, 0.3, 0.68), (0.2, 0.17, 0.1)),
        haze=((0.9, 0.7, 0.6), 18.0, 240.0, 0.5), night=0.0, lamps=0.3),
    "explain": dict(
        sky=(_c("#2f55b4"), _c("#2e4a9c"), _c("#22316e")), mid_pos=0.2,
        glow=((0.16, 0.95, 0.27), (0.55, 0.7, 1.0), (0.22, 1.5, 0.16, 5.5)), disc=(_c("#c8d2ec"), 1.9),
        clouds=(1.0, 0.9, _c("#2e4a9c"), _c("#1a2858"), (0.28, 0.38, 0.84), 0.3),
        key=((-0.3, -0.75, 0.6), (0.58, 0.7, 1.0), 3.6, 3.0),
        fill=((0.5, 0.75, 0.3), (0.28, 0.45, 0.95), 0.95),
        ambient=((0.085, 0.15, 0.46), (0.035, 0.055, 0.14)),
        haze=(_c("#3150a0"), 10.0, 170.0, 0.78), night=1.0, lamps=1.0),
}


# Rick's frames are BRIGHT (measured on 14 of his frames: mean luma 0.40-0.56, the brightest tenth 0.76-0.98,
# saturation 0.26-0.60); the rigs above came out at mean 0.22-0.33 with highlights at 0.32-0.50. LIFT raises the key
# (the sunlit / moonlit sides: his strong lit-vs-shadow read), the ambient (shadows stay readable, never black) and
# the sky, per rig; exp = the set's exposure in stops (film.py divides the flat character cards by 2**exp, so the
# drawings keep their true colours while the world brightens round them)
LIFT = {
    "night":   dict(key=1.9, fill=1.3, amb=1.6, sky=1.35, exp=0.75),
    "late":    dict(key=1.9, fill=1.3, amb=1.6, sky=1.35, exp=0.7),
    "explain": dict(key=1.8, fill=1.3, amb=1.5, sky=1.3, exp=0.7),
    "dusk":    dict(key=2.0, fill=1.4, amb=1.6, sky=1.3, exp=0.6),
    "sunrise": dict(key=1.3, fill=1.2, amb=1.25, sky=1.1, exp=0.2),
}


def render_setup(scene):
    """colour management and bloom shared by every rig (samples, shadows and AO are left to the caller)"""
    scene.render.engine = 'BLENDER_EEVEE'
    e = scene.eevee
    e.use_bloom = True
    e.bloom_threshold = 0.9
    e.bloom_intensity = 0.05
    e.bloom_radius = 6.0
    e.bloom_knee = 0.5
    vs = scene.view_settings
    scene.display_settings.display_device = 'sRGB'
    vs.view_transform = 'Standard'
    vs.look = 'None'
    vs.exposure = 0.0
    vs.gamma = 1.0


def sun(scene, name, frm, col, strength, angle_deg, shadow):
    ob = bpy.data.objects.get(name)
    if ob is None:
        ld = bpy.data.lights.new(name, 'SUN')
        ob = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(ob)
    ld = ob.data
    d = -Vector(frm).normalized()
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    ld.color = col
    ld.energy = strength
    ld.angle = math.radians(angle_deg)
    ld.use_shadow = shadow
    ld.use_contact_shadow = False
    ld.shadow_cascade_count = 4
    ld.shadow_cascade_max_distance = 70.0
    ld.shadow_cascade_exponent = 0.75
    ld.shadow_cascade_fade = 0.1
    ld.shadow_buffer_bias = 0.6
    ld.specular_factor = 1.0
    return ob


def _set(nt, name, v):
    """set a named node's value / colour if the world has it (older worlds may lack some)"""
    n = nt.nodes.get(name)
    if n is None:
        return
    if n.type == 'RGB':
        n.outputs[0].default_value = tuple(v) + (1.0,)
    elif n.type == 'VALUE':
        n.outputs[0].default_value = v
    elif n.type == 'COMBXYZ':
        for i in range(3):
            n.inputs[i].default_value = v[i]


def apply(scene, rig):
    R = RIGS[rig]
    K = LIFT.get(rig, {})
    render_setup(scene)
    scene.view_settings.exposure = K.get("exp", 0.0)
    w = scene.world
    nt = w.node_tree
    hz, md, zn = R["sky"]
    ramp = nt.nodes.get("sky_ramp")
    if ramp is not None:
        el = ramp.color_ramp.elements
        sk = K.get("sky", 1.0)
        el[0].color, el[1].color, el[2].color = (tuple(c*sk for c in hz) + (1,), tuple(c*sk for c in md) + (1,),
                                                 tuple(c*sk for c in zn) + (1,))
        el[1].position = R.get("mid_pos", 0.12)
    gd, gc, (a1, w1, a2, w2) = R["glow"]
    _set(nt, "sun_dir", gd)
    _set(nt, "glow_color", gc)
    for k, v in (("halo_a1", a1), ("halo_w1", w1), ("halo_a2", a2), ("halo_w2", w2)):
        _set(nt, k, v)
    dc, ds = R["disc"]
    _set(nt, "disc_color", dc)
    _set(nt, "disc_size", ds)
    mode, amount, clit, csh, crim, rb = R["clouds"]
    for k, v in (("cloud_mode", mode), ("cloud_amount", amount), ("cloud_lit", clit), ("cloud_shadow", csh),
                 ("cloud_rim", crim), ("rim_base", rb)):
        _set(nt, k, v)
    amb, gnd = R["ambient"]
    _set(nt, "ambient", tuple(c*K.get("amb", 1.0) for c in amb))
    _set(nt, "ambient_ground", tuple(c*K.get("amb", 1.0) for c in gnd))
    kf, kc, ks, ka = R["key"]
    sun(scene, "GroveKey", kf, kc, ks*K.get("key", 1.0), ka, True)
    ff, fc, fs = R["fill"]
    sun(scene, "GroveFill", ff, fc, fs*K.get("fill", 1.0), 10.0, False)
    hc, h0, hd, ha = R["haze"]
    ng = bpy.data.node_groups.get("GroveHaze")
    if ng is not None:
        ng.nodes["color"].outputs[0].default_value = hc + (1,)
        ng.nodes["start"].outputs[0].default_value = h0
        ng.nodes["distance"].outputs[0].default_value = hd
        ng.nodes["amount"].outputs[0].default_value = ha
    gn = bpy.data.node_groups.get("GroveNight")
    if gn is not None and "value" in gn.nodes:
        gn.nodes["value"].outputs[0].default_value = R["night"]
    for ob in scene.objects:
        if ob.type == 'LIGHT' and ob.name.endswith("_porchlamp"):
            ob.data.energy = 120.0 * R["lamps"]
    for m in bpy.data.materials:
        if m.name.startswith("GroveLamp") and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    n.inputs["Emission Strength"].default_value = 6.0 * R["lamps"]
