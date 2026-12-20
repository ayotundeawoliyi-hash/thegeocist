# Snow height map for a converted car GLB: the top-most surface seen from above, kept only where it is
# flat-ish body (roof, hood, trunk) and NOT glass, so windshields and windows stay see-through.
# usage: python3 -I snowmap.py car.glb out.json
import json, struct, sys
import numpy as np

src, out = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); binoff = 20 + n + 8
pts, ny_, glass_ = [], [], []
rng = np.random.default_rng(1)
for node in j['nodes']:
    prim = j['meshes'][node['mesh']]['primitives'][0]; acc = j['accessors'][prim['attributes']['POSITION']]; bv = j['bufferViews'][acc['bufferView']]
    P = np.frombuffer(b, np.float32, acc['count'] * 3, binoff + bv['byteOffset']).reshape(-1, 3, 3)
    mat = j['materials'][prim['material']]; alpha = mat['pbrMetallicRoughness']['baseColorFactor'][3]
    names = ','.join(mat['extras']['names']).upper()
    glass = alpha < 0.95 or 'WINDOW' in names or 'GLASS' in names
    if 'HIDER' in names: continue
    nrm = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); area = np.linalg.norm(nrm, axis=1) / 2; nyy = np.abs(nrm[:, 1]) / np.maximum(area * 2, 1e-12)
    k = np.clip(np.ceil(area / 0.0006), 1, 400).astype(int)          # ~one sample per 6 cm^2
    idx = np.repeat(np.arange(len(P)), k); r1 = rng.random(len(idx)); r2 = rng.random(len(idx)); s = np.sqrt(r1)
    w0, w1, w2 = 1 - s, s * (1 - r2), s * r2
    S = P[idx, 0] * w0[:, None] + P[idx, 1] * w1[:, None] + P[idx, 2] * w2[:, None]
    S = np.concatenate([S, P.reshape(-1, 3)]); NY = np.concatenate([nyy[idx], np.repeat(nyy, 3)])
    pts.append(S); ny_.append(NY); glass_.append(np.full(len(S), glass))
S = np.concatenate(pts); NY = np.concatenate(ny_); G = np.concatenate(glass_)
cell = 0.04
x0, z0 = S[:, 0].min(), S[:, 2].min(); nx = int((S[:, 0].max() - x0) / cell) + 1; nz = int((S[:, 2].max() - z0) / cell) + 1
ix = ((S[:, 0] - x0) / cell).astype(int); iz = ((S[:, 2] - z0) / cell).astype(int); cid = ix * nz + iz
order = np.lexsort((S[:, 1], cid)); last = np.r_[cid[order][1:] != cid[order][:-1], True]; top = order[last]
H = np.full(nx * nz, np.nan); OK = np.zeros(nx * nz, bool); NYc = np.zeros(nx * nz)
H[cid[top]] = S[top, 1]; NYc[cid[top]] = NY[top]; OK[cid[top]] = ((~G[top]) & (NY[top] > 0.5)) | (G[top] & (NY[top] > 0.93))
H = H.reshape(nx, nz); OK = OK.reshape(nx, nz)
ymax = np.nanmax(H); OK &= H > 0.55 * ymax                                  # only the upper body (no sills, bumpers)
GT = np.zeros(nx * nz, bool); GT[cid[top]] = G[top]; GT = GT.reshape(nx, nz); OK &= ~GT | (H > 0.93 * ymax)   # glass only on the flat roof top
# drop cells whose neighbours jump in height (edges of the roof, mirror tops), then erode once
def nb(a, f):
    p = np.pad(a, 1, constant_values=f); return [p[1 + dx:1 + dx + a.shape[0], 1 + dz:1 + dz + a.shape[1]] for dx in (-1, 0, 1) for dz in (-1, 0, 1) if dx or dz]
for _ in range(2):
    cnt = sum(q.astype(int) for q in nb(OK, False)); OK |= (cnt >= 6) & ~np.isnan(H)
Hf = np.where(np.isnan(H), -9, H)
for q in nb(Hf, -9): OK &= np.abs(q - Hf) < 0.06
for _ in range(1):
    E = OK.copy()
    for q in nb(OK, False): E &= q
    OK = E
# remove tiny islands (< 40 cells) by flood fill
lab = np.zeros(OK.shape, int); cur = 0
for i in range(nx):
    for k in range(nz):
        if OK[i, k] and not lab[i, k]:
            cur += 1; st = [(i, k)]; lab[i, k] = cur; cells = []
            while st:
                a, c = st.pop(); cells.append((a, c))
                for da, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    u, v = a + da, c + dc
                    if 0 <= u < nx and 0 <= v < nz and OK[u, v] and not lab[u, v]: lab[u, v] = cur; st.append((u, v))
            if len(cells) < 220:
                for a, c in cells: OK[a, c] = False
# thickness grows away from the edge (distance in cells, chamfer) -> a soft pillow, max ~7 cm
D = np.where(OK, 99.0, 0.0)
for _ in range(2):
    for i in range(nx):
        for k in range(1, nz): D[i, k] = min(D[i, k], D[i, k - 1] + 1)
        for k in range(nz - 2, -1, -1): D[i, k] = min(D[i, k], D[i, k + 1] + 1)
    for k in range(nz):
        for i in range(1, nx): D[i, k] = min(D[i, k], D[i - 1, k] + 1)
        for i in range(nx - 2, -1, -1): D[i, k] = min(D[i, k], D[i + 1, k] + 1)
T = np.where(OK, 0.012 + 0.06 * np.clip(D / 6, 0, 1) ** 0.6, 0)
out_h = np.where(OK, np.round(H + T, 3), -1)
json.dump(dict(x0=round(float(x0), 4), z0=round(float(z0), 4), cell=cell, nx=nx, nz=nz, h=out_h.ravel().tolist()), open(out, 'w'))
print(out, nx, nz, 'snow cells', int(OK.sum()))
