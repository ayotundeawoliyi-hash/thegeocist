# Convert Webots vehicle PROTOs (Apache-2.0, github.com/cyberbotics/webots) into GLB files for three.js.
# usage: python3 -I convert.py <webots_repo_root> <CarProto.proto> <out.glb>
# Body shapes (IndexedFaceSet + OBJ Mesh) are baked into one car frame: three.js axes, x = forward, y = up, z = right,
# origin at the middle of the wheelbase on the ground. Wheels are NOT included (procedural in Webots); their sizes and
# positions go to the GLB's scene extras so the page can build them.
import sys, os, re, json, math, struct
import numpy as np

ROOT, CAR, OUT = sys.argv[1], sys.argv[2], sys.argv[3]

# ---------------- tokenizer / parser ----------------
TOK = re.compile(r'"(?:[^"\\]|\\.)*"|[{}\[\]]|[^\s{}\[\]",]+')
def strip(text):
    text = re.sub(r'%<=.*?>%', '0', text, flags=re.S)
    text = re.sub(r'%<.*?>%', '', text, flags=re.S)
    out = []
    for line in text.split('\n'):
        s, q = [], False
        for ch in line:
            if ch == '"': q = not q
            if ch == '#' and not q: break
            s.append(ch)
        out.append(''.join(s))
    return '\n'.join(out)
NUM = re.compile(r'^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$')
class Node:
    def __init__(s, typ, fields, name=None): s.type, s.f, s.name = typ, fields, name
    def __repr__(s): return f'Node({s.type})'
class P:
    def __init__(s, toks): s.t, s.i = toks, 0
    def peek(s, k=0): return s.t[s.i + k] if s.i + k < len(s.t) else None
    def next(s): s.i += 1; return s.t[s.i - 1]
    def value(s):
        t = s.peek()
        if t == '[':
            s.next(); items = []
            while s.peek() != ']':
                items.append(s.value() if s.peek() in ('[',) or not NUM.match(s.peek() or '') else float(s.next()))
            s.next(); return items
        if t.startswith('"'): s.next(); return t[1:-1]
        if t in ('TRUE', 'FALSE'): s.next(); return t == 'TRUE'
        if t == 'NULL': s.next(); return None
        if t == 'IS': s.next(); return ('IS', s.next())
        if NUM.match(t):
            nums = []
            while s.peek() is not None and NUM.match(s.peek()): nums.append(float(s.next()))
            return nums if len(nums) > 1 else nums[0]
        return s.node()
    def node(s):
        t = s.next(); name = None
        if t == 'USE': return ('USE', s.next())
        if t == 'DEF': name = s.next(); t = s.next()
        typ = t; assert s.next() == '{', (typ, s.t[s.i - 5:s.i + 5])
        f = {}
        while s.peek() != '}':
            k = s.next()
            if k in ('field', 'hiddenField', 'vrmlField'): s.next(); k = s.next()   # inline field decls (rare)
            f[k] = s.value()
        s.next(); return Node(typ, f, name)

PROTOS = {}
def load_proto(path):
    if path in PROTOS: return PROTOS[path]
    toks = TOK.findall(strip(open(path, encoding='utf-8', errors='replace').read()))
    p = P(toks); header, body = {}, None
    while p.peek() is not None:
        t = p.next()
        if t == 'EXTERNPROTO': p.next(); continue
        if t == 'PROTO':
            name = p.next(); assert p.next() == '['
            while p.peek() != ']':
                kw = p.next()
                if kw in ('field', 'hiddenField', 'vrmlField', 'unconnectedField', 'deprecatedField'):
                    p.next(); fname = p.next()
                    if p.peek() == '{': p.next(); vals = []
                    header[fname] = p.value()
                # field type restrictions like {1, 2} are rare; ignored
            p.next(); assert p.next() == '{'
            body = []
            while p.peek() != '}': body.append(p.node())
            p.next()
    PROTOS[path] = (header, body); return PROTOS[path]

# ---------------- math ----------------
def rot(ax, ay, az, a):
    n = math.sqrt(ax * ax + ay * ay + az * az) or 1; x, y, z = ax / n, ay / n, az / n; c, s, C = math.cos(a), math.sin(a), 1 - math.cos(a)
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s, 0], [y * x * C + z * s, c + y * y * C, y * z * C - x * s, 0], [z * x * C - y * s, z * y * C + x * s, c + z * z * C, 0], [0, 0, 0, 1]])
def trs(f, ctx):
    M = np.eye(4)
    t = res(f.get('translation'), ctx); r = res(f.get('rotation'), ctx); sc = res(f.get('scale'), ctx)
    if isinstance(t, list): T = np.eye(4); T[:3, 3] = t; M = M @ T
    if isinstance(r, list): M = M @ rot(*r)
    if isinstance(sc, list): M = M @ np.diag([*sc, 1])
    return M

# ---------------- scene walk ----------------
SHAPES = []   # (material dict, positions Nx3 (car frame), uvs Nx2 or None, crease)
CARINFO = {}
APP_PROTOS = {
    'GlossyPaint': dict(kind='paint', rough=0.2, metal=0.0), 'MattePaint': dict(kind='paint', rough=0.7, metal=0.0),
    'Leather': dict(color=[0.16, 0.13, 0.11], rough=0.6, metal=0), 'ShinyLeather': dict(color=[0.12, 0.1, 0.09], rough=0.4, metal=0),
    'RoughPolymer': dict(color=[0.08, 0.08, 0.085], rough=0.85, metal=0), 'PerforatedMetal': dict(color=[0.6, 0.6, 0.62], rough=0.4, metal=1),
    'CarpetFibers': dict(color=[0.1, 0.1, 0.1], rough=0.95, metal=0),
}
SKIP = {'boundingObject', 'physics', 'wheelFrontLeft', 'wheelFrontRight', 'wheelRearLeft', 'wheelRearRight', 'logoSlot', 'sensorsSlotFront',
        'sensorsSlotRear', 'sensorsSlotTop', 'sensorsSlotCenter', 'device'}
SKIPTYPES = {'SpotLight', 'PointLight', 'DirectionalLight', 'Camera', 'Lidar', 'Radar', 'Speaker', 'Emitter', 'Receiver', 'LED', 'Display', 'Accelerometer', 'Gyro', 'Compass', 'GPS', 'InertialUnit', 'TouchSensor', 'DistanceSensor'}

def res(v, ctx):
    while isinstance(v, tuple) and v[0] == 'IS': v = ctx['fields'].get(v[1]); ctx = ctx['parent'] if ctx.get('parent') and isinstance(v, tuple) else ctx
    return v
def deref(v, ctx):
    v = res(v, ctx)
    if isinstance(v, tuple) and v[0] == 'USE': return ctx['defs'].get(v[1])
    return v
def url_path(u, ctx):
    if u.startswith('webots://'): return os.path.join(ROOT, u[len('webots://'):])
    return os.path.normpath(os.path.join(ctx['dir'], u))
def first_url(tex, ctx):
    tex = deref(tex, ctx)
    if not isinstance(tex, Node): return None
    u = res(tex.f.get('url'), ctx)
    if isinstance(u, list): u = u[0] if u else None
    if isinstance(u, str): p = url_path(u, ctx); return p if os.path.exists(p) else None
    return None

def material(app, ctx):
    app = deref(app, ctx)
    if not isinstance(app, Node): return dict(color=[0.5, 0.5, 0.5], rough=0.6, metal=0)
    if app.name: ctx['defs'][app.name] = app
    f = app.f
    if app.type in APP_PROTOS:
        m = dict(APP_PROTOS[app.type]); c = res(f.get('baseColor'), ctx)
        if m.get('kind') == 'paint': m['color'] = c if isinstance(c, list) else [0.6, 0.1, 0.1]
        return m
    if app.type in ('PBRAppearance', 'Appearance'):
        if app.type == 'Appearance':
            mat = deref(f.get('material'), ctx); c = res(mat.f.get('diffuseColor'), ctx) if isinstance(mat, Node) else None
            return dict(color=c if isinstance(c, list) else [0.6] * 3, rough=0.6, metal=0, map=first_url(f.get('texture'), ctx))
        c = res(f.get('baseColor'), ctx); r = res(f.get('roughness'), ctx); mt = res(f.get('metalness'), ctx); tr = res(f.get('transparency'), ctx)
        e = res(f.get('emissiveColor'), ctx)
        return dict(color=c if isinstance(c, list) else [1, 1, 1], rough=r if isinstance(r, float) else 0.0, metal=mt if isinstance(mt, float) else 1.0,
                    alpha=1 - tr if isinstance(tr, float) else 1.0, emissive=e if isinstance(e, list) else None,
                    map=first_url(f.get('baseColorMap'), ctx), normal=first_url(f.get('normalMap'), ctx),
                    rmap=first_url(f.get('roughnessMap'), ctx), mmap=first_url(f.get('metalnessMap'), ctx), ao=first_url(f.get('occlusionMap'), ctx),
                    nscale=res(f.get('normalMapFactor'), ctx))
    return dict(color=[0.5, 0.5, 0.5], rough=0.6, metal=0, note=app.type)

def ifs(g, ctx, M):
    f = g.f; co = deref(f.get('coord'), ctx)
    if not isinstance(co, Node): return None
    if co.name: ctx['defs'][co.name] = co
    pts = np.array(res(co.f.get('point'), ctx) or [], dtype=np.float64).reshape(-1, 3)
    ci = [int(x) for x in (res(f.get('coordIndex'), ctx) or [])]
    tc = deref(f.get('texCoord'), ctx); uvp = None
    if isinstance(tc, Node):
        if tc.name: ctx['defs'][tc.name] = tc
        uvp = np.array(res(tc.f.get('point'), ctx) or [], dtype=np.float64).reshape(-1, 2)
    ti = [int(x) for x in (res(f.get('texCoordIndex'), ctx) or [])] or ci
    ccw = res(f.get('ccw'), ctx); ccw = True if ccw is None else ccw
    P, U = [], []; poly, tpoly = [], []
    for k, (a, b) in enumerate(zip(ci, ti + [0] * (len(ci) - len(ti)))):
        if a < 0:
            for j in range(1, len(poly) - 1):
                tri = [0, j, j + 1] if ccw else [0, j + 1, j]
                for q in tri:
                    P.append(pts[poly[q]])
                    if uvp is not None and len(uvp): U.append(uvp[tpoly[q]] if tpoly[q] < len(uvp) else (0, 0))
            poly, tpoly = [], []
        else: poly.append(a); tpoly.append(b)
    if poly:
        for j in range(1, len(poly) - 1):
            for q in [0, j, j + 1]: P.append(pts[poly[q]]); U.append(uvp[tpoly[q]]) if uvp is not None and len(uvp) else None
    if not P: return None
    P = np.array(P); P = (M @ np.c_[P, np.ones(len(P))].T).T[:, :3]
    if np.linalg.det(M[:3, :3]) < 0: P = P.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3)
    cr = res(f.get('creaseAngle'), ctx)
    return P, (np.array(U) if U and len(U) == len(P) else None), (cr if isinstance(cr, float) else 0.0)

def obj(path, M):
    V, T, P, U = [], [], [], []
    for line in open(path, encoding='utf-8', errors='replace'):
        s = line.split()
        if not s: continue
        if s[0] == 'v': V.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': T.append([float(x) for x in s[1:3]])
        elif s[0] == 'f':
            idx = [w.split('/') for w in s[1:]]
            for j in range(1, len(idx) - 1):
                for q in (0, j, j + 1):
                    vi = int(idx[q][0]); P.append(V[vi - 1 if vi > 0 else vi])
                    ti = idx[q][1] if len(idx[q]) > 1 and idx[q][1] else None; U.append(T[int(ti) - 1] if ti else (0, 0))
    if not P: return None
    P = np.array(P); P = (M @ np.c_[P, np.ones(len(P))].T).T[:, :3]
    return P, (np.array(U) if T else None), 0.5

def walk(n, ctx, M):
    n = deref(n, ctx)
    if isinstance(n, list):
        for c in n: walk(c, ctx, M)
        return
    if not isinstance(n, Node): return
    if n.name: ctx['defs'][n.name] = n
    if n.type in SKIPTYPES: return
    if n.type == 'Car':
        for k in ('wheelbase', 'trackFront', 'trackRear'): CARINFO[k] = res(n.f.get(k), ctx)
        wfl = deref(n.f.get('wheelFrontLeft'), ctx)
        if isinstance(wfl, Node): CARINFO['wheelProto'] = wfl.type
        walk(n.f.get('extensionSlot'), ctx, M); return
    if n.type == 'Shape':
        g = deref(n.f.get('geometry'), ctx); m = material(n.f.get('appearance'), ctx)
        if isinstance(g, Node):
            if g.name: ctx['defs'][g.name] = g
            r = None
            if g.type == 'IndexedFaceSet': r = ifs(g, ctx, M)
            elif g.type == 'Mesh':
                u = res(g.f.get('url'), ctx); u = u[0] if isinstance(u, list) and u else u
                if isinstance(u, str) and u.lower().endswith('.obj'): r = obj(url_path(u, ctx), M)
            if r: SHAPES.append((m, r[0], r[1], r[2], n.name or ''))
        return
    local = os.path.join(ctx['dir'], n.type + '.proto')
    if os.path.exists(local) and n.type not in ('Car',):
        header, body = load_proto(local)
        fields = {k: (n.f[k] if k in n.f else v) for k, v in header.items()}
        sub = dict(fields=fields, parent=ctx, defs={}, dir=os.path.dirname(local))
        # resolve IS bindings of the instance against the caller now
        for k, v in list(fields.items()):
            if k in n.f: fields[k] = res(v, ctx) if isinstance(v, tuple) and v[0] == 'IS' else v
        for b in body: walk(b, sub, M)
        return
    M2 = M @ trs(n.f, ctx) if n.type in ('Pose', 'Transform', 'Solid', 'Robot') else M
    for k, v in n.f.items():
        if k in SKIP: continue
        if k == 'children' or isinstance(deref(v, ctx), (Node, list)):
            vv = deref(v, ctx)
            if isinstance(vv, list) and vv and not isinstance(vv[0], (Node, tuple)): continue
            walk(vv, ctx, M2)

header, body = load_proto(CAR)
ctx = dict(fields=dict(header), parent=None, defs={}, dir=os.path.dirname(CAR))
for b in body: walk(b, ctx, np.eye(4))
# wheel parameters
wp = CARINFO.get('wheelProto'); wheel = {}
if wp and os.path.exists(os.path.join(os.path.dirname(CAR), wp + '.proto')):
    wh, wb = load_proto(os.path.join(os.path.dirname(CAR), wp + '.proto'))
    for b in wb:
        if isinstance(b, Node):
            for k, v in b.f.items():
                if isinstance(v, (float, int)): wheel[k] = v
                elif isinstance(v, tuple) and v[0] == 'IS' and isinstance(wh.get(v[1]), (float, int)): wheel[k] = wh[v[1]]
R = float(wheel.get('tireRadius', 0.35)); WB = float(CARINFO.get('wheelbase') or 2.7)
print('car', os.path.basename(CAR), 'shapes', len(SHAPES), 'info', CARINFO, 'wheel', {k: wheel[k] for k in list(wheel)[:8]})

# ---------------- write GLB (car frame -> three axes) ----------------
def conv(P): return np.c_[P[:, 0] - WB / 2, P[:, 2] + R, -P[:, 1]].astype(np.float32)
groups = {}
for m, Pp, U, cr, nm in SHAPES:
    key = json.dumps({k: m.get(k) for k in sorted(m)}, sort_keys=True) + f'|{round(cr, 2)}|{U is not None}'
    g = groups.setdefault(key, dict(m=m, P=[], U=[], cr=cr, names=set()))
    g['P'].append(conv(Pp)); g['U'].append(U if U is not None else None); g['names'].add(nm)
bin_ = bytearray(); views, accs, meshes, nodes, mats, texs, imgs = [], [], [], [], [], [], []
def add_view(data, target=None):
    while len(bin_) % 4: bin_.append(0)
    off = len(bin_); bin_.extend(data); v = dict(buffer=0, byteOffset=off, byteLength=len(data))
    if target: v['target'] = target
    views.append(v); return len(views) - 1
imgmap = {}
def image(path):
    if path in imgmap: return imgmap[path]
    data = open(path, 'rb').read(); mime = 'image/png' if path.lower().endswith('.png') else 'image/jpeg'
    imgs.append(dict(bufferView=add_view(data), mimeType=mime)); texs.append(dict(source=len(imgs) - 1, sampler=0)); imgmap[path] = len(texs) - 1; return imgmap[path]
for key, g in groups.items():
    P = np.concatenate(g['P']); m = g['m']
    pv = add_view(P.tobytes(), 34962); accs.append(dict(bufferView=pv, componentType=5126, count=len(P), type='VEC3', min=P.min(0).tolist(), max=P.max(0).tolist()))
    attrs = dict(POSITION=len(accs) - 1)
    if all(u is not None for u in g['U']):
        U = np.concatenate(g['U']).astype(np.float32); U[:, 1] = 1 - U[:, 1]
        uv = add_view(U.tobytes(), 34962); accs.append(dict(bufferView=uv, componentType=5126, count=len(U), type='VEC2')); attrs['TEXCOORD_0'] = len(accs) - 1
    c = [float(x) for x in (m.get('color') or [1, 1, 1])][:3]
    mat = dict(name=m.get('kind', '') or ','.join(sorted(g['names']))[:60], doubleSided=True,
               pbrMetallicRoughness=dict(baseColorFactor=c + [float(m.get('alpha', 1.0))], metallicFactor=float(m.get('metal', 0)), roughnessFactor=float(m.get('rough', 0.5))))
    if m.get('alpha', 1.0) < 0.999: mat['alphaMode'] = 'BLEND'
    if m.get('emissive') and any(x > 0 for x in m['emissive']): mat['emissiveFactor'] = [float(x) for x in m['emissive']]
    if m.get('map') and 'TEXCOORD_0' in attrs: mat['pbrMetallicRoughness']['baseColorTexture'] = dict(index=image(m['map']))
    if m.get('normal') and 'TEXCOORD_0' in attrs:
        mat['normalTexture'] = dict(index=image(m['normal']))
        if isinstance(m.get('nscale'), float): mat['normalTexture']['scale'] = m['nscale']
    if (m.get('rmap') or m.get('mmap')) and 'TEXCOORD_0' in attrs:
        key = f"mr|{m.get('rmap')}|{m.get('mmap')}"
        if key not in imgmap:   # glTF wants roughness in G and metalness in B of one image
            from PIL import Image as _I; import io as _io
            R = _I.open(m['rmap']).convert('L') if m.get('rmap') else None; Mt = _I.open(m['mmap']).convert('L') if m.get('mmap') else None
            size = (R or Mt).size; R = (R or _I.new('L', size, int(255 * float(m.get('rough', 0.5))))).resize(size); Mt = (Mt or _I.new('L', size, 0)).resize(size)
            buf = _io.BytesIO(); _I.merge('RGB', (_I.new('L', size, 255), R, Mt)).save(buf, 'JPEG', quality=90)
            imgs.append(dict(bufferView=add_view(buf.getvalue()), mimeType='image/jpeg')); texs.append(dict(source=len(imgs) - 1, sampler=0)); imgmap[key] = len(texs) - 1
        mat['pbrMetallicRoughness']['metallicRoughnessTexture'] = dict(index=imgmap[key]); mat['pbrMetallicRoughness']['metallicFactor'] = 1.0; mat['pbrMetallicRoughness']['roughnessFactor'] = 1.0
    if m.get('ao') and 'TEXCOORD_0' in attrs: mat['occlusionTexture'] = dict(index=image(m['ao']))
    mat['extras'] = dict(paint=m.get('kind') == 'paint', crease=float(g['cr']), names=sorted(g['names']))
    mats.append(mat)
    meshes.append(dict(primitives=[dict(attributes=attrs, material=len(mats) - 1)], extras=dict(crease=float(g['cr']), paint=m.get('kind') == 'paint')))
    nodes.append(dict(mesh=len(meshes) - 1, name=(m.get('kind') or sorted(g['names'])[0] or f'part{len(nodes)}')[:40]))
extras = dict(wheelbase=WB, trackFront=CARINFO.get('trackFront'), trackRear=CARINFO.get('trackRear'), wheel=wheel, source='cyberbotics/webots (Apache-2.0)')
gltf = dict(asset=dict(version='2.0', generator='webots-proto-convert'), scene=0, scenes=[dict(nodes=list(range(len(nodes))), extras=extras)], nodes=nodes, meshes=meshes,
            materials=mats, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(bin_))], samplers=[dict(wrapS=10497, wrapT=10497)])
if texs: gltf['textures'] = texs; gltf['images'] = imgs
js = json.dumps(gltf).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
while len(bin_) % 4: bin_.append(0)
with open(OUT, 'wb') as fo:
    fo.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
    fo.write(struct.pack('<II', len(js), 0x4E4F534A)); fo.write(js)
    fo.write(struct.pack('<II', len(bin_), 0x004E4942)); fo.write(bin_)
P = np.concatenate([np.concatenate(g['P']) for g in groups.values()])
print('wrote', OUT, round((12 + len(js) + len(bin_)) / 1e6, 2), 'MB; bbox', P.min(0).round(2).tolist(), P.max(0).round(2).tolist(), 'materials', len(mats))
