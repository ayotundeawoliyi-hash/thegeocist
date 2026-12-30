"""Cuts the cab off the Webots Mercedes-Benz Sprinter (Apache License 2.0) for the vodka short's box truck.
python3 -I truck_cab.py <w_mercedesbenzsprinter.glb from winter-short/tools/convert.py> <out.glb> [cut x]
Keeps everything ahead of the cut (exact triangle clipping), drops the maker's logos."""
import json, struct, sys
import numpy as np
b = open(sys.argv[1], "rb").read(); cut = float(sys.argv[3]) if len(sys.argv) > 3 else 0.72
n = struct.unpack("<I", b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[20 + n + 8:]
DT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}; NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
def acc(i):
    a = J["accessors"][i]; v = J["bufferViews"][a["bufferView"]]; o = v.get("byteOffset", 0) + a.get("byteOffset", 0); c = NC[a["type"]]
    return np.frombuffer(B, DT[a["componentType"]], a["count"] * c, o).reshape(-1, c)
out, blob, views, accs, meshes, nodes = {}, b"", [], [], [], []
def put(arr, typ, ct, mm=False):
    global blob
    views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": arr.nbytes}); blob += arr.tobytes(); blob += b"\0" * (-len(blob) % 4)
    a = {"bufferView": len(views) - 1, "componentType": ct, "count": len(arr), "type": typ}
    if mm: a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
for q in J["nodes"]:
    if "mesh" not in q or "LOGO" in (q.get("name") or ""): continue
    for p in J["meshes"][q["mesh"]]["primitives"]:
        P = acc(p["attributes"]["POSITION"]); N = acc(p["attributes"]["NORMAL"]) if "NORMAL" in p["attributes"] else None
        I = acc(p["indices"]).ravel().astype(int) if "indices" in p else np.arange(len(P))
        X = np.hstack([P, N if N is not None else np.zeros_like(P)]).astype(np.float64)[I].reshape(-1, 3, 6)
        if q.get("translation"): X[..., :3] += q["translation"]
        inn = X[..., 0] >= cut; k = inn.sum(1); T = [X[k == 3]]; extra = []
        for t, m in zip(X[(k > 0) & (k < 3)], inn[(k > 0) & (k < 3)]):
            poly = []
            for i in range(3):
                a, c = t[i], t[(i + 1) % 3]
                if m[i]: poly.append(a)
                if m[i] != m[(i + 1) % 3]: u = (cut - a[0]) / (c[0] - a[0]); poly.append(a + (c - a) * u)
            for i in range(1, len(poly) - 1): extra.append([poly[0], poly[i], poly[i + 1]])
        if extra: T.append(np.array(extra))
        T = np.concatenate(T).reshape(-1, 6).astype(np.float32)
        if not len(T): continue
        at = {"POSITION": put(T[:, :3], "VEC3", 5126, True)}
        if N is not None: at["NORMAL"] = put(T[:, 3:], "VEC3", 5126)
        meshes.append({"primitives": [{"attributes": at, "material": p["material"]}]}); nodes.append({"mesh": len(meshes) - 1, "name": q.get("name") or "part"})
        print(q.get("name"), J["materials"][p["material"]].get("name"), len(T) // 3, T[:, :3].min(0).round(2), T[:, :3].max(0).round(2))
mats = [{k: v for k, v in m.items() if k in ("name", "doubleSided", "alphaMode")} | {"pbrMetallicRoughness": {k: v for k, v in m.get("pbrMetallicRoughness", {}).items() if "Texture" not in k}} for m in J["materials"]]
G = {"asset": {"version": "2.0", "copyright": "Mercedes-Benz Sprinter: Cyberbotics / Webots, Apache License 2.0; cab cut out, logos removed"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": meshes, "materials": mats, "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
js = json.dumps(G).encode(); js += b" " * (-len(js) % 4)
open(sys.argv[2], "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(blob)) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
