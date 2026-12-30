"""Renders the ice-oranges short in Blender 4.0 (EEVEE) from plan.json (see plan.py / story.py).
usage: xvfb-run -a -s "-screen 0 1280x1024x24" blender -b --python film.py -- <plan_dir> <out_dir>
          [--frames a:b] [--stills f1,f2,...] [--pct 100] [--samples 8] [--main-only]
The flat character cards are unlit (emission) planes that turn to face the camera, like Rick's figures: flat
drawings standing in a lit 3D set. Captions and dissolves are added afterwards by post.py (no watermark, like Rick)."""
import bpy, json, math, os, sys, time
from mathutils import Vector, Matrix, Euler
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PLAN, OUT = argv[0], argv[1]
opt = {}
i = 2
while i < len(argv):
    if argv[i] == "--main-only": opt["main_only"] = True; i += 1
    else: opt[argv[i][2:]] = argv[i + 1]; i += 2
os.makedirs(OUT, exist_ok=True)
D = json.load(open(f"{PLAN}/plan.json")); META = D["meta"]
jobs = D["jobs"]
if "frames" in opt:
    a, b = map(int, opt["frames"].split(":")); jobs = [j for j in jobs if a <= j["f"] < b]
if "stills" in opt:
    want = set(int(x) for x in opt["stills"].split(",")); jobs = [j for j in jobs if j["f"] in want and j["tag"] == "m"]
if opt.get("main_only"): jobs = [j for j in jobs if j["tag"] == "m"]

# ---------------- scene ----------------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.resolution_percentage = int(opt.get("pct", 100))
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"
sc.eevee.taa_render_samples = int(opt.get("samples", 8))
sc.eevee.use_soft_shadows = True
sc.eevee.shadow_cube_size = "1024"; sc.eevee.shadow_cascade_size = "2048"
sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 0.6
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.view_settings.exposure = 0.0; sc.view_settings.gamma = 1.0
sc.render.fps = META["fps"]

G = P = LIGHT = None
if opt.get("placeholder"): sys.modules["grove"] = sys.modules["props"] = sys.modules["light"] = None
try:
    import grove as G
except Exception as e:
    print("no grove.py yet:", e)
try:
    import props as P
except Exception as e:
    print("no props.py yet:", e)
try:
    import light as LIGHT
except Exception as e:
    print("no light.py yet:", e)
GROVE = G.build(sc) if G else None
PROPS = P.build(sc) if P else None
if not GROVE:   # placeholder set: a ground and a sky, so cards and cameras can be tested
    bpy.ops.mesh.primitive_plane_add(size=200)
    m = bpy.data.materials.new("ground"); m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.25, 0.2, 0.15, 1)
    bpy.context.object.data.materials.append(m)
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.08, 0.12, 0.3, 1)
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sc.collection.objects.link(sun)
    sun.rotation_euler = (0.8, 0.2, 0.5); sun.data.energy = 2.0
sc.eevee.use_bloom = True; sc.eevee.bloom_threshold = 1.05; sc.eevee.bloom_intensity = 0.05; sc.eevee.bloom_radius = 5.0

# ---------------- camera ----------------
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit = "VERTICAL"; cam.data.clip_start = 0.05; cam.data.clip_end = 600
def set_cam(c):
    pos, look = Vector(c["pos"]), Vector(c["look"])
    q = (look - pos).to_track_quat("-Z", "Y")
    m = q.to_matrix().to_4x4()
    if c.get("roll"): m = m @ Matrix.Rotation(math.radians(c["roll"]), 4, "Z")
    cam.matrix_world = Matrix.Translation(pos) @ m
    cam.data.angle = math.radians(c["fov"])

# ---------------- cards ----------------
K = META["k_mpp"]; CW, CHH = META["canvas"]; FX, FY = META["foot"]
def card_mesh():
    x0, x1 = -FX * K, (CW - FX) * K; z0, z1 = -(CHH - FY) * K, FY * K
    me = bpy.data.meshes.new("card")
    me.from_pydata([(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new();
    for li, co in zip(range(4), [(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[li].uv = co
    return me
MESH = card_mesh()
POOL = []
CARD_K = 1.0     # card emission = 2**-exposure: the drawings keep their colours whatever the rig's exposure
# Rick's figure shadows (research P071 d, and his frames): the flat figure throws a hard, dark, blue-violet silhouette
# of itself (head, body, both legs, what it holds) that starts AT the feet, about one body long, plus a tight dark
# contact pool under the soles, so the legs stand on the floor. Blender's own sun shadow of the card is too long at
# a low sun and lands away from the feet, so the silhouette is laid on the ground as a decal: the card projected along
# the rig's key direction with its elevation held to 40-62 deg (one body long), coloured and faded per rig.
CARD_SHADOW = "NONE"
SHADOW_K = {"dusk": 0.62, "sunrise": 0.6, "night": 0.5, "late": 0.46, "explain": 0.5}
SUN_L = Vector((0.6, -0.3, -0.75)).normalized()      # direction the light travels (set per rig)
def set_sun(rig):
    global SUN_L
    frm = Vector(LIGHT.RIGS[rig]["key"][0]).normalized() if LIGHT and rig in LIGHT.RIGS else Vector((-0.5, -0.6, 0.6)).normalized()
    h = Vector((frm.x, frm.y)); h = h.normalized() if h.length > 1e-6 else Vector((0.0, -1.0))
    e = min(max(math.asin(max(-1.0, min(1.0, frm.z))), math.radians(45)), math.radians(62))
    SUN_L = -Vector((h.x * math.cos(e), h.y * math.cos(e), math.sin(e)))
def shadow_mat(n):
    m = bpy.data.materials.new(f"cshadow{n}"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    tex = nt.nodes.new("ShaderNodeTexImage"); tex.interpolation = "Linear"; tex.extension = "CLIP"
    k = nt.nodes.new("ShaderNodeMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = 0.6; k.name = "shadow_k"
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (0.02, 0.018, 0.06, 1); em.inputs["Strength"].default_value = 1.0
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader"); out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(tex.outputs["Alpha"], k.inputs[0]); nt.links.new(k.outputs[0], mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    m.blend_method = "BLEND"; m.shadow_method = "NONE"; m.use_backface_culling = False; m.show_transparent_back = False
    return m, tex
SHADOWS = []
GN = 10
def shadow_obj(i):
    while len(SHADOWS) <= i:
        n = len(SHADOWS)
        me = bpy.data.meshes.new(f"cshadow{n}")              # a GN x GN grid, so it can lie on the uneven ground
        me.from_pydata([(i / GN, j / GN, 0) for j in range(GN + 1) for i in range(GN + 1)], [],
                       [(j * (GN + 1) + i, j * (GN + 1) + i + 1, (j + 1) * (GN + 1) + i + 1, (j + 1) * (GN + 1) + i) for j in range(GN) for i in range(GN)])
        uv = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (co.x, co.y)
        m, tex = shadow_mat(n); me.materials.append(m); m.node_tree.nodes["shadow_k"].inputs[1].default_value = SHADOW_K.get(rig or "", 0.55)
        o = bpy.data.objects.new(f"cshadow{n}", me); sc.collection.objects.link(o); SHADOWS.append((o, tex, m))
    return SHADOWS[i]
GROUND = {}
def ground_z(x, y):
    key = (round(x, 2), round(y, 2))
    if key not in GROUND:
        dg = bpy.context.evaluated_depsgraph_get(); o = Vector((x, y, 4.0)); z = 0.0
        for _ in range(12):
            hit, loc, _n, _i, ob, _m = sc.ray_cast(dg, o, Vector((0, 0, -1)))
            if not hit: break
            if ob.name.startswith("GroveGround"): z = loc.z; break
            o = loc - Vector((0, 0, 0.002))
        GROUND[key] = z
    return GROUND[key]
SOLE = {}
def sole_px(key, im):
    """rows of empty canvas between the drawn soles and the foot anchor (the card is lowered by this much)"""
    if key not in SOLE:
        import array
        w, h = im.size; a = array.array("f", bytes(4 * w * h * 4)); im.pixels.foreach_get(a)
        r0 = h                                              # Blender rows run bottom-up: first row with ink
        for r in range(h):
            if max(a[(r * w) * 4 + 3:((r + 1) * w) * 4:4]) > 0.08: r0 = r; break
        bot_from_top = h - 1 - r0 if r0 < h else FY
        SOLE[key] = max(0.0, FY - bot_from_top)
    return SOLE[key]
def pool_mat():
    m = bpy.data.materials.new("contact_pool"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord"); gr = nt.nodes.new("ShaderNodeTexGradient"); gr.gradient_type = "SPHERICAL"
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 0.8
    k = nt.nodes.new("ShaderNodeMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = 0.55; k.name = "pool_k"
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (0.012, 0.016, 0.05, 1); em.inputs["Strength"].default_value = 1.0
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader"); out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(tc.outputs["Object"], gr.inputs[0]); nt.links.new(gr.outputs["Fac"], pw.inputs[0]); nt.links.new(pw.outputs[0], k.inputs[0])
    nt.links.new(k.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    m.blend_method = "BLEND"; m.shadow_method = "NONE"; m.use_backface_culling = False
    return m
POOL_MAT = pool_mat()
POOL_ME = bpy.data.meshes.new("pool"); POOL_ME.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
POOL_ME.materials.append(POOL_MAT)
POOLS = []
def pool_obj(i):
    while len(POOLS) <= i:
        o = bpy.data.objects.new(f"pool{len(POOLS)}", POOL_ME); sc.collection.objects.link(o); POOLS.append(o)
    return POOLS[i]
def card_obj(i):
    while len(POOL) <= i:
        n = len(POOL)
        mat = bpy.data.materials.new(f"card{n}"); mat.use_nodes = True
        nt = mat.node_tree; nt.nodes.clear()
        tex = nt.nodes.new("ShaderNodeTexImage"); tex.interpolation = "Cubic"; tex.extension = "CLIP"
        em = nt.nodes.new("ShaderNodeEmission"); tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader"); out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(tex.outputs["Color"], em.inputs["Color"]); nt.links.new(tex.outputs["Alpha"], mix.inputs[0])
        nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs[0])
        mat.blend_method = "BLEND"; mat.shadow_method = CARD_SHADOW; mat.alpha_threshold = 0.5
        mat.use_backface_culling = False; mat.show_transparent_back = False
        ob = bpy.data.objects.new(f"card{n}", MESH.copy()); ob.data.materials.append(mat); sc.collection.objects.link(ob)
        em.inputs["Strength"].default_value = CARD_K
        POOL.append((ob, tex))
    return POOL[i]
IMGS = {}
def img(key):
    if key not in IMGS:
        im = bpy.data.images.load(f"{PLAN}/cards/{key}.png"); im.alpha_mode = "STRAIGHT"; IMGS[key] = im
    return IMGS[key]
def place_cards(cards):
    cpos = cam.matrix_world.translation
    for i, cd in enumerate(cards):
        ob, tex = card_obj(i)
        tex.image = img(cd["img"])
        g = ground_z(cd["x"], cd["y"])
        p = Vector((cd["x"], cd["y"], g + cd["dz"] - (sole_px(cd["img"], tex.image) * K - 0.006) * cd.get("sy", 1.0)))
        to = Vector((cpos.x - p.x, cpos.y - p.y, 0.0))
        if to.length > 1e-6 and cd.get("push"): p += to.normalized() * cd["push"]
        yaw = math.atan2(to.x, -to.y)
        ob.location = p
        ob.rotation_euler = (0.0, math.radians(cd.get("tilt", 0.0)), yaw)
        ob.scale = (cd.get("sx", 1.0), 1.0, cd.get("sy", 1.0))
        ob.hide_render = False
        po = pool_obj(i)                                   # the tight dark contact pool under the soles
        po.location = (p.x, p.y, g + 0.012)
        po.rotation_euler = (0.0, 0.0, yaw); po.scale = (0.28 * cd.get("sx", 1.0), 0.12, 1.0)
        po.hide_render = bool(cd.get("noshadow"))
        so, stex, _sm = shadow_obj(i); stex.image = tex.image  # the silhouette, projected from the card onto the ground
        mw = Matrix.LocRotScale(p, Euler((0.0, math.radians(cd.get("tilt", 0.0)), yaw)), (cd.get("sx", 1.0), 1.0, cd.get("sy", 1.0)))
        x0, x1 = -FX * K, (CW - FX) * K; z0, z1 = -(CHH - FY) * K, FY * K
        gz = g + 0.008
        # the full silhouette whatever the angle: the shadow is cast as if the card turned to face the light (a flat
        # card side-on to the sun would throw only a line); its width keeps the side the camera sees
        hs = Vector((SUN_L.x, SUN_L.y)); run = hs.length; hs = hs / run; slope = run / -SUN_L.z
        ax = Vector((-hs.y, hs.x))
        if ax.dot(Vector((math.cos(yaw), math.sin(yaw)))) < 0: ax = -ax
        sx_, sy_, lift = cd.get("sx", 1.0), cd.get("sy", 1.0), p.z - g
        cn = []
        for lx, lz in ((x0, z0), (x1, z0), (x1, z1), (x0, z1)):
            hh = lift + lz * sy_
            q = Vector((p.x, p.y)) + ax * lx * sx_ + hs * hh * slope
            cn.append(Vector((q.x, q.y, gz)))
        for vi, v in enumerate(so.data.vertices):         # bilinear over the projected corners, then onto the ground
            u, w = (vi % (GN + 1)) / GN, (vi // (GN + 1)) / GN
            q = cn[0] * (1 - u) * (1 - w) + cn[1] * u * (1 - w) + cn[2] * u * w + cn[3] * (1 - u) * w
            q.z = max(ground_z(q.x, q.y), g - 0.05) + 0.012
            v.co = q
        so.data.update(); so.hide_render = bool(cd.get("noshadow"))
    for ob, _ in POOL[len(cards):]: ob.hide_render = True
    for po in POOLS[len(cards):]: po.hide_render = True
    for so, _t, _m in SHADOWS[len(cards):]: so.hide_render = True

# ---------------- film-side effects ----------------
glow_l = bpy.data.objects.new("heatglow", bpy.data.lights.new("heatglow", "POINT")); sc.collection.objects.link(glow_l)
glow_l.data.color = (1.0, 0.55, 0.2); glow_l.data.shadow_soft_size = 0.15
import layout as LY
def set_glow(u, at):
    glow_l.location = at; glow_l.data.energy = 60.0 * u; glow_l.hide_render = u <= 0.001

def apply_set(S, sid):
    g, p = GROVE or {}, PROPS or {}
    if "set_ice" in g: g["set_ice"](S["ice"])
    if "set_frost" in g: g["set_frost"](S["frost"])
    if "crack" in g: g["crack"](S["crack"])
    if "sprinklers" in p: p["sprinklers"](S["farmer_on"], S["neigh_on"], T)
    if "fires" in p: p["fires"](S["fires"], T)
    if "pump" in p: p["pump"](S["choke"], T)
    if "valve" in p: p["valve"](S["valve"])
    if "truck_lights" in p: p["truck_lights"](S["truck"] > 0.5)
    if "thermos" in p:
        on = S["thermos"] is not None
        if on: p["thermos"](*S["thermos"])
        for ob in p.get("thermos_objs", []): ob.hide_render = not on
    if "warmer" in p:
        on = S["warmer"] is not None
        if on: p["warmer"](S["warmer"])
        for ob in p.get("warmer_objs", []): ob.hide_render = not on
    set_glow(S.get("glow", 0.0) if sid in (13, 14, 17) else 0.0, LY.HERO_ORANGE)
    if sid == 16 and p.get("warmer_objs"):
        set_glow(1.2 * (S["warmer"] or 0.0), Vector(META["warmer_at"]) + Vector((0, 0, 0.12)))

rig = None; T = 0.0
t_all = time.time()
for n, j in enumerate(jobs):
    T = j["f"] / META["fps"]
    if LIGHT and j["rig"] != rig:
        LIGHT.apply(sc, j["rig"]); rig = j["rig"]
        CARD_K = 2.0 ** -sc.view_settings.exposure
        set_sun(rig)
        POOL_MAT.node_tree.nodes["pool_k"].inputs[1].default_value = 0.8
        for _so, _t, sm in SHADOWS: sm.node_tree.nodes["shadow_k"].inputs[1].default_value = SHADOW_K.get(rig, 0.55)
        for ob, _t in POOL:
            for nd_ in ob.active_material.node_tree.nodes:
                if nd_.type == "EMISSION": nd_.inputs["Strength"].default_value = CARD_K
    sc.eevee.bloom_threshold = 1.05
    set_cam(j["cam"])
    apply_set(j["set"], j["shot"])
    place_cards(j["cards"])
    sc.frame_set(j["f"])
    sc.render.filepath = f"{OUT}/{j['f']:05d}{'' if j['tag'] == 'm' else 'd'}.png"
    if os.environ.get("FILM_DEBUG"):
        for ob, _t in POOL: print("DBG card", ob.name, ob.hide_render, ob.location[:], ob.active_material.shadow_method, ob.active_material.blend_method, ob.visible_shadow)
        for po in POOLS: print("DBG pool", po.name, po.hide_render, po.location[:], po.scale[:])
        for so, _t, sm in SHADOWS:
            vs = so.data.vertices; print("DBG shadow", so.hide_render, [tuple(round(c, 2) for c in vs[k].co) for k in (0, GN, len(vs) - 1 - GN, len(vs) - 1)], sm.node_tree.nodes["shadow_k"].inputs[1].default_value, tuple(SUN_L), _t.image.name if _t.image else None)
        dg = bpy.context.evaluated_depsgraph_get()
        for po in POOLS:
            hit = sc.ray_cast(dg, Vector((po.location.x, po.location.y, 5.0)), Vector((0, 0, -1)))
            print("DBG ground", hit[0], hit[1][:] if hit[0] else None, hit[4].name if hit[0] else None)
        for l in [o for o in sc.objects if o.type == "LIGHT"]: print("DBG light", l.name, l.data.type, l.data.energy, getattr(l.data, "use_shadow", None), l.hide_render)
    t0 = time.time(); bpy.ops.render.render(write_still=True)
    print(f"render {n + 1}/{len(jobs)} f{j['f']} shot{j['shot']} {j['tag']} {time.time() - t0:.1f}s", flush=True)
print(f"done {len(jobs)} renders in {time.time() - t_all:.0f}s", flush=True)
