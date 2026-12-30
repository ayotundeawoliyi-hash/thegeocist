// station part: the three island platforms (see stn/common.ts for the shared layout). Concrete slabs (top y = 0,
// bottom y = -1.5) with the stair holes left open, a light stone coping over a dark recess on every track edge, the
// yellow tactile line, blue boarding marks painted on the floor, P0's back parapet with its glass wind screens, and a
// fence with a gate and a no-entry board at both platform ends.
import * as THREE from "three";
import { NOINK } from "../../whitedeath/ink";
import { STN, PLATS, P1_ZONES, DOORS_A, pbr, photo, rep, pbrTex, tiles, tactile, signTex, board, canvasTex, rng, JP } from "./common";

type V3 = [number, number, number];
type UV = [number, number];
const Z0 = STN.end, Z1 = STN.pend, PL = Z1 - Z0, ZC = (Z0 + Z1) / 2;
/** the slab stops this far short of a track edge (the coping overhangs the gap) */
const INSET = 0.35;
const COPE = { w: 0.38, h: 0.22 };
/** tactile strip: centre 1.0 m in from the edge, 0.3 wide */
const TAC = { a: 1.0, w: 0.3 };
/** stair holes (x0, x1, z0, z1), one per platform: the floor is left open there for the stairs part */
const HOLES: readonly (readonly [number, number, number, number])[] = [[-18.92, -15.52, 48.5, 55.5], P1_ZONES.stair, [10.96, 14.36, 48.5, 55.5]];
/** boarding marks: from a0 to a0 + D in from the edge, L long along it, centred on the door */
const MK = { a0: 1.3, D: 1.4, L: 2.8, px: 200, cars: 8 };

// ---------------- a small mesh builder: axis quads with world-metre UVs, one group per material ----------------
type Face = "px" | "nx" | "py" | "ny" | "pz" | "nz";
class Quads {
  private g: { p: number[]; n: number[]; t: number[]; i: number[] }[] = [];
  constructor(n: number) { for (let k = 0; k < n; k++) this.g.push({ p: [], n: [], t: [], i: [] }); }
  /** a quad: 4 corners in order around it, its outward normal, a uv per corner */
  quad(m: number, v: V3[], n: V3, uv: UV[]) {
    const G = this.g[m], b = G.p.length / 3;
    for (let k = 0; k < 4; k++) { G.p.push(v[k][0], v[k][1], v[k][2]); G.n.push(n[0], n[1], n[2]); G.t.push(uv[k][0], uv[k][1]); }
    const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0) G.i.push(b, b + 1, b + 2, b, b + 2, b + 3); else G.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  /** a flat floor quad (normal +y) with uv from a function of (x, z) */
  flat(m: number, x0: number, x1: number, z0: number, z1: number, y: number, uv: (x: number, z: number) => UV) {
    this.quad(m, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0], [uv(x0, z0), uv(x1, z0), uv(x1, z1), uv(x0, z1)]);
  }
  /** an axis-aligned box; f gives each face's material (faces left out are not built). UVs in metres:
   *  top / bottom (x - ox, z), x faces (z, y), z faces (x - ox, y) */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, f: Partial<Record<Face, number>>, ox = 0) {
    const u = (x: number) => x - ox;
    if (f.py !== undefined) this.quad(f.py, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], [[u(x0), z0], [u(x1), z0], [u(x1), z1], [u(x0), z1]]);
    if (f.ny !== undefined) this.quad(f.ny, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[u(x0), z0], [u(x1), z0], [u(x1), z1], [u(x0), z1]]);
    for (const [k, x, s] of [["px", x1, 1], ["nx", x0, -1]] as const) { const m = f[k]; if (m !== undefined) this.quad(m, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [s, 0, 0], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]); }
    for (const [k, z, s] of [["pz", z1, 1], ["nz", z0, -1]] as const) { const m = f[k]; if (m !== undefined) this.quad(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, s], [[u(x0), y0], [u(x1), y0], [u(x1), y1], [u(x0), y1]]); }
  }
  build() {
    const geo = new THREE.BufferGeometry(), P: number[] = [], N: number[] = [], T: number[] = [], I: number[] = [];
    this.g.forEach((G, m) => {
      const b = P.length / 3, s = I.length;
      for (const v of G.p) P.push(v); for (const v of G.n) N.push(v); for (const v of G.t) T.push(v); for (const i of G.i) I.push(i + b);
      if (G.i.length) geo.addGroup(s, G.i.length, m);
    });
    geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I); geo.computeBoundingSphere();
    return geo;
  }
  mesh(p: THREE.Object3D, m: THREE.Material | THREE.Material[], cast = true) {
    const o = new THREE.Mesh(this.build(), m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o;
  }
}
/** many boxes of one material in one draw call: each entry is centre (x, y, z) and size (w, h, d) */
function boxes(p: THREE.Object3D, m: THREE.Material, list: [number, number, number, number, number, number][]) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach(([x, y, z, w, h, d], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d))));
  im.castShadow = im.receiveShadow = true; p.add(im); return im;
}
/** a paint decal material (sits a few mm over the floor, never outlined, never writes depth) */
const decal = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 0.7, ...o });
const noInk = (o: THREE.Object3D) => { o.layers.set(NOINK); o.castShadow = false; o.receiveShadow = true; return o; };

/** the edges of every platform that face a track: x of the edge and the direction into the platform (+1 / -1) */
const trackEdges = () => PLATS.flatMap((p, i) => [
  ...(p.edges[0] ? [{ i, x: p.x0 as number, s: 1, no: p.nos[0] as number }] : []),
  ...(p.edges[1] ? [{ i, x: p.x1 as number, s: -1, no: p.nos[1] as number }] : []),
]);

// ---------------- the floor paint: an atlas of boarding marks, one cell per car number ----------------
/** canvas cell: x = distance in from the track end of the mark (left = toward the track), y = along the edge
 *  (the door at the middle). Two queue lanes with chevrons pointing at the track flank the door; the car number
 *  sits in a blue square between them, its text upright for someone standing on the platform facing the track. */
function marksAtlas() {
  const s = MK.px, cw = Math.round(MK.D * s), ch = Math.round(MK.L * s), n = MK.cars;
  return canvasTex(cw * n, ch, (g) => {
    const blue = "#2c5bb4", r = rng(23);
    for (let c = 0; c < n; c++) {
      g.save(); g.translate(c * cw, 0); g.fillStyle = blue; g.strokeStyle = blue; g.lineJoin = "miter"; g.lineCap = "butt";
      for (const sg of [-1, 1]) {
        const ya = ch / 2 + sg * 0.58 * s, yb = ch / 2 + sg * 1.28 * s, y0 = Math.min(ya, yb), y1 = Math.max(ya, yb), lw = 0.05 * s;
        g.fillRect(0.03 * s, y0, cw - 0.06 * s, lw); g.fillRect(0.03 * s, y1 - lw, cw - 0.06 * s, lw); g.fillRect(cw - 0.03 * s - lw, y0, lw, y1 - y0);
        const ym = (y0 + y1) / 2, hw = (y1 - y0) * 0.3;
        g.lineWidth = 0.07 * s;
        for (let k = 0; k < 3; k++) { const x = (0.16 + k * 0.36) * s; g.beginPath(); g.moveTo(x + 0.17 * s, ym - hw); g.lineTo(x, ym); g.lineTo(x + 0.17 * s, ym + hw); g.stroke(); }
      }
      // the car number: a blue square at the inner end, between the lanes
      const q = 0.62 * s, cx = cw - 0.08 * s - q / 2, cy = ch / 2;
      g.beginPath(); g.roundRect(cx - q / 2, cy - q / 2, q, q, 0.05 * s); g.fill();
      g.save(); g.translate(cx, cy); g.rotate(-Math.PI / 2); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `900 ${Math.round(0.4 * s)}px Montserrat, sans-serif`; g.fillText(`${c + 1}`, 0, -0.07 * s);
      g.font = `bold ${Math.round(0.13 * s)}px ${JP}`; g.fillText("号車", 0, 0.205 * s);
      g.restore();
      // a small "boarding" label at the track end, between the lanes
      g.save(); g.translate(0.2 * s, cy); g.rotate(-Math.PI / 2); g.fillStyle = blue; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `bold ${Math.round(0.12 * s)}px ${JP}`; g.fillText("乗車口", 0, 0); g.restore();
      g.restore();
    }
    // worn paint: small specks rubbed off
    g.globalCompositeOperation = "destination-out";
    for (let k = 0; k < 16000; k++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.6})`; const w = 1 + r() * 3; g.fillRect(r() * cw * n, r() * ch, w, w); }
    for (let k = 0; k < 160; k++) { const x = r() * cw * n, y = r() * ch, rad = 6 + r() * 22, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(0,0,0,${0.3 + r() * 0.4})`); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); }
    g.globalCompositeOperation = "source-over";
  });
}

/** wear on the floor, 8.3 m per repeat (out of step with the 2.4 m tile grid): soft blotches, scuffs, gum spots */
function grimeTex() {
  const W = 1024, s = W / 8.3, r = rng(57);
  const t = canvasTex(W, W, (g) => {
    g.clearRect(0, 0, W, W);
    const blot = (x: number, y: number, rad: number, a: number, c = "62,57,50") => {
      for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, 2 * rad, 2 * rad); }
    };
    for (let k = 0; k < 90; k++) blot(r() * W, r() * W, (0.4 + r() * 1.6) * s, 0.1 + r() * 0.14);
    for (let k = 0; k < 40; k++) blot(r() * W, r() * W, (0.1 + r() * 0.3) * s, 0.08 + r() * 0.1, "70,62,52");
    // scuffs: short dark arcs from shoes and cases
    g.lineCap = "round";
    for (let k = 0; k < 220; k++) { const x = r() * W, y = r() * W, l = (0.05 + r() * 0.25) * s, an = r() * 7; g.strokeStyle = `rgba(35,33,30,${0.14 + r() * 0.24})`; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(an) * l * 0.6 + (r() - 0.5) * 6, y + Math.sin(an) * l * 0.6 + (r() - 0.5) * 6, x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
    // gum spots: flat dark discs (old ones pale grey)
    for (let k = 0; k < 260; k++) { const x = r() * W, y = r() * W, rad = (0.008 + r() * 0.016) * s, old = r() < 0.35; g.fillStyle = old ? `rgba(150,146,138,${0.5 + r() * 0.3})` : `rgba(40,38,36,${0.45 + r() * 0.35})`; g.beginPath(); g.ellipse(x, y, rad, rad * (0.7 + r() * 0.3), r() * 3, 0, 7); g.fill(); }
    // fine dust speckle
    for (let k = 0; k < 6000; k++) { g.fillStyle = `rgba(60,55,48,${0.08 + r() * 0.15})`; g.fillRect(r() * W, r() * W, 1 + r() * 2, 1 + r() * 2); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** brake dust and grime along a track edge: u = 0 at the edge -> 1 at 0.7 m in, v along the edge (3 m per repeat) */
function edgeDirtTex() {
  const W = 128, H = 512, r = rng(91);
  const t = canvasTex(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    for (let y = 0; y < H; y++) { const k = 0.7 + r() * 0.6; for (let x = 0; x < W; x += 2) { const u = x / W, a = (0.55 * Math.pow(1 - u, 1.8) + (u < 0.1 ? 0.18 : 0)) * k * (0.8 + r() * 0.4); g.fillStyle = `rgba(74,64,52,${a.toFixed(3)})`; g.fillRect(x, y, 2, 1); } }
    for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(55,48,40,${0.15 + r() * 0.25})`; const y = r() * H; g.fillRect(r() * W * 0.5, y, 2 + r() * 10, 1 + r() * 3); }
  });
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; return t;
}

/** worn paint alpha (white = paint), uv in metres, 4 m per repeat */
function wornAlpha() {
  const r = rng(77), t = canvasTex(64, 512, (g) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 512);
    for (let k = 0; k < 1400; k++) { const v = Math.floor(r() * 160); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 64, r() * 512, 1 + r() * 4, 1 + r() * 6); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.06, 1 / 4); t.colorSpace = THREE.NoColorSpace; return t;
}

/** platform safety fences: line FN.a in from each track edge; gate openings FN.gate wide at every boarding mark */
const FN = { a: 0.45, gate: 2.6, gp: 0.25, post: 2.0, top: 1.1, mid: 0.7, low: 0.3 };
/** on P1's track-A edge the fence leaves the cast's stage open: no fence between these z */
const STAGE_A = [-16, 10] as const;
/** the car-number face (white, a navy band, a big number + 号車 / Car No., a row of coloured class chips); 8 cells */
function carSignAtlas() {
  const cw = 260, ch = 190, n = MK.cars;
  return canvasTex(cw * n, ch, (g) => {
    for (let c = 0; c < n; c++) {
      g.save(); g.translate(c * cw, 0);
      g.fillStyle = "#f7f8f6"; g.fillRect(0, 0, cw, ch);
      g.fillStyle = "#1f3f8a"; g.fillRect(0, 0, cw, 14); g.fillRect(0, 0, 6, ch); g.fillRect(cw - 6, 0, 6, ch);
      g.fillStyle = "#1a2d5e"; g.textBaseline = "alphabetic"; g.textAlign = "right";
      g.font = `900 112px Montserrat, sans-serif`; g.fillText(`${c + 1}`, 128, 128);
      g.textAlign = "left"; g.font = `bold 46px ${JP}`; g.fillText("号車", 136, 98);
      g.font = `600 22px sans-serif`; g.fillStyle = "#3b4a6b"; g.fillText("Car No.", 138, 128);
      const chips: [string, string][] = [["#e07a1f", "指定席"], ["#2f7d4f", "自由席"], ["#6a7fa8", "禁煙"]];
      chips.forEach(([col, t], i) => { const x = 14 + i * 80; g.fillStyle = col; g.fillRect(x, 146, 74, 32); g.fillStyle = "#fff"; g.font = `bold 20px ${JP}`; g.textAlign = "center"; g.fillText(t, x + 37, 170); g.textAlign = "left"; });
      g.restore();
    }
    const r = rng(5); for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(90,90,80,${0.04 + r() * 0.08})`; g.fillRect(r() * cw * n, r() * ch, 1 + r() * 2, 1 + r() * 2); }
  });
}
type Edge = { i: number; x: number; s: number; no: number };
function safetyFences(R: THREE.Object3D, edges: Edge[], gates: { e: Edge; zc: number; k: number }[]) {
  const stain = new THREE.MeshStandardMaterial({ color: "#e2e5e8", metalness: 0.6, roughness: 0.26, envMapIntensity: 1.6 });
  const alu = new THREE.MeshStandardMaterial({ color: "#e6e9ec", metalness: 0.3, roughness: 0.38, envMapIntensity: 1.3 });
  const dark = pbr("#4a4f57", { rough: 0.5, metal: 0.3 });
  const cyls: THREE.Matrix4[] = [], plates: [number, number, number, number, number, number][] = [], gp: [number, number, number, number, number, number][] = [];
  const caps: [number, number, number, number, number, number][] = [];
  const up = new THREE.Quaternion(), along = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const vcyl = (x: number, y0: number, y1: number, z: number, r: number) => cyls.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (y0 + y1) / 2, z), up, new THREE.Vector3(r, y1 - y0, r)));
  const zcyl = (x: number, y: number, z0: number, z1: number, r: number) => cyls.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, (z0 + z1) / 2), along, new THREE.Vector3(r, z1 - z0, r)));
  const half = FN.gate / 2 + FN.gp;
  for (const e of edges) {
    const x = e.x + e.s * FN.a;
    // the runs between the gates (and the stage gap on P1's track-A edge)
    const cuts: [number, number, boolean][] = gates.filter((g) => g.e === e).map((g) => [g.zc - half, g.zc + half, true]);
    if (e.i === 1 && e.s < 0) cuts.push([STAGE_A[0], STAGE_A[1], false]);
    cuts.sort((a, b) => a[0] - b[0]);
    let z = Z0 + 0.35, prevGate = false;
    const runs: [number, number, boolean, boolean][] = [];
    for (const [c0, c1, g] of cuts) { if (c0 > z + 0.3) runs.push([z, c0, prevGate, g]); z = Math.max(z, c1); prevGate = g; }
    if (Z1 - 0.35 > z + 0.3) runs.push([z, Z1 - 0.35, prevGate, false]);
    for (const [a, b, ga, gb] of runs) {
      const n = Math.max(1, Math.ceil((b - a) / FN.post));
      for (let k = 0; k <= n; k++) {
        if ((k === 0 && ga) || (k === n && gb)) continue; // the gate post stands there
        const zz = a + ((b - a) * k) / n; vcyl(x, 0, FN.top, zz, 0.024); plates.push([x, 0.006, zz, 0.13, 0.012, 0.13]);
      }
      zcyl(x, FN.top, a, b, 0.026); zcyl(x, FN.mid, a, b, 0.019); zcyl(x, FN.low, a, b, 0.019);
    }
  }
  // gates: a chunky aluminium post each side, a small car-number plate on it, a slanted stand sign beside the gate
  const faces = new Quads(1), atlas = carSignAtlas();
  const face = (c: THREE.Vector3, nrm: THREE.Vector3, upv: THREE.Vector3, rightv: THREE.Vector3, w: number, h: number, k: number) => {
    const P = (sx: number, sy: number) => c.clone().addScaledVector(rightv, sx * w / 2).addScaledVector(upv, sy * h / 2).toArray() as V3;
    const u0 = k / MK.cars, u1 = (k + 1) / MK.cars;
    faces.quad(0, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], nrm.toArray() as V3, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]);
  };
  const bodies: THREE.Matrix4[] = [];
  for (const { e, zc, k } of gates) {
    const x = e.x + e.s * FN.a, inN = new THREE.Vector3(e.s, 0, 0), right = new THREE.Vector3(0, 0, -e.s), Y = new THREE.Vector3(0, 1, 0);
    for (const sg of [-1, 1]) {
      const zp = zc + sg * (FN.gate / 2 + FN.gp / 2);
      gp.push([x, 0.6, zp, 0.16, 1.2, FN.gp]); caps.push([x, 1.2, zp, 0.17, 0.03, FN.gp + 0.01]);
      face(new THREE.Vector3(x + e.s * 0.083, 0.98, zp), inN, Y, right, 0.2, 0.146, k);
    }
    // the stand sign: base, short pole, a slanted face looking into the platform and up
    const zs = zc + FN.gate / 2 + FN.gp + 0.42, xs = e.x + e.s * 0.66, tilt = (35 * Math.PI) / 180;
    plates.push([xs, 0.01, zs, 0.26, 0.02, 0.3]); vcyl(xs, 0, 0.86, zs, 0.03);
    const nrm = new THREE.Vector3(e.s * Math.cos(tilt), Math.sin(tilt), 0), upv = new THREE.Vector3(-e.s * Math.sin(tilt), Math.cos(tilt), 0);
    const W = 0.52, H = 0.38, cy = 1.1 - (H / 2) * Math.cos(tilt), ctr = new THREE.Vector3(xs + e.s * 0.03, cy, zs);
    bodies.push(new THREE.Matrix4().makeBasis(nrm, upv, new THREE.Vector3(0, 0, e.s)).setPosition(ctr).multiply(new THREE.Matrix4().makeScale(0.05, H + 0.04, W + 0.04)));
    face(ctr.clone().addScaledVector(nrm, 0.027), nrm, upv, right, W, H, k);
  }
  const cg = new THREE.CylinderGeometry(1, 1, 1, 14), ci = new THREE.InstancedMesh(cg, stain, cyls.length);
  cyls.forEach((m, i) => ci.setMatrixAt(i, m)); ci.castShadow = ci.receiveShadow = true; R.add(ci);
  boxes(R, stain, plates); boxes(R, alu, gp); boxes(R, dark, caps);
  const bi = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), alu, bodies.length);
  bodies.forEach((m, i) => bi.setMatrixAt(i, m)); bi.castShadow = bi.receiveShadow = true; R.add(bi);
  const fm = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.45, emissive: "#ffffff", emissiveMap: atlas, emissiveIntensity: 0.06, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  faces.mesh(R, fm, false);
}

export function build(R: THREE.Object3D) {
  // ---------------- slabs: floor tiles on top, a dark recess on the track faces, plain concrete elsewhere ----------------
  const floor = photo({ name: "concrete_floor_01", tile: 2.4, nScale: 0.7, rough: 0.9 }, 1, 1); floor.map = rep(tiles(), 1 / 2.4, 1 / 2.4); floor.color.set("#f6ecdc");
  {
    // real concrete grain and stains under the tile paint: the dirty_concrete photo multiplied in (3.4 m per repeat)
    const det = photo({ name: "dirty_concrete", tile: 1 }, 1, 1).map!;
    floor.onBeforeCompile = (sh) => {
      sh.uniforms.detailMap = { value: det };
      sh.fragmentShader = "uniform sampler2D detailMap;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
{ vec3 d = texture2D(detailMap, vMapUv * 0.7).rgb / vec3(0.255, 0.233, 0.193); diffuseColor.rgb *= mix(vec3(1.0), d, 0.55); }`);
    };
    floor.customProgramCacheKey = () => "jp-floor-detail";
  }
  const recess = photo({ name: "dirty_concrete", tint: "#7c7d7c", tile: 1.6, nScale: 1.0, rough: 0.95 }, 1, 1);
  const conc = photo({ name: "concrete_floor_01", tint: "#cdc8bf", tile: 2.0, nScale: 0.6 }, 1, 1);
  const SL = new Quads(3), GR = new Quads(1), gu = (x: number, z: number): UV => [x / 8.3, z / 8.3];
  PLATS.forEach((p, i) => {
    const sx0 = p.edges[0] ? p.x0 + INSET : p.x0, sx1 = p.edges[1] ? p.x1 - INSET : p.x1;
    const side0 = p.edges[0] ? 1 : 2, side1 = p.edges[1] ? 1 : 2, ox = p.x1; // tile grid lines meet the x1 edge
    const [hx0, hx1, hz0, hz1] = HOLES[i];
    SL.box(sx0, sx1, -1.5, 0, Z0, hz0, { py: 0, nx: side0, px: side1, nz: 2, pz: 2 }, ox);
    SL.box(sx0, hx0, -1.5, 0, hz0, hz1, { py: 0, nx: side0, px: 2 }, ox);
    SL.box(hx1, sx1, -1.5, 0, hz0, hz1, { py: 0, nx: 2, px: side1 }, ox);
    SL.box(sx0, sx1, -1.5, 0, hz1, Z1, { py: 0, nx: side0, px: side1, nz: 2, pz: 2 }, ox);
    for (const [a, b, c, d] of [[p.x0, p.x1, Z0, hz0], [p.x0, hx0, hz0, hz1], [hx1, p.x1, hz0, hz1], [p.x0, p.x1, hz1, Z1]]) GR.flat(0, a, b, c, d, 0.002, gu);
  });
  SL.mesh(R, [floor, recess, conc]);
  noInk(GR.mesh(R, decal({ map: grimeTex(), roughness: 0.95, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), false));

  // ---------------- every track edge: stone coping, tactile line, a white line, boarding marks ----------------
  const cope = photo({ name: "dirty_concrete", tint: "#d2cfc8", tile: 1.4, nScale: 1.3 }, 1, 1);
  cope.polygonOffset = true; cope.polygonOffsetFactor = -1; cope.polygonOffsetUnits = -1; // it overlaps the slab top by 3 cm
  const CP = new Quads(1), TC = new Quads(1), WL = new Quads(1), MKQ = new Quads(1), ED = new Quads(1);
  const edges = trackEdges(), gates: { e: (typeof edges)[number]; zc: number; k: number }[] = [];
  for (const e of edges) {
    const xa = (a: number) => e.x + e.s * a, lo = (a0: number, a1: number) => [Math.min(xa(a0), xa(a1)), Math.max(xa(a0), xa(a1))] as const;
    const [cx0, cx1] = lo(0, COPE.w);
    CP.box(cx0, cx1, -COPE.h, 0, Z0, Z1, { py: 0, ny: 0, nz: 0, pz: 0, [e.s > 0 ? "nx" : "px"]: 0 });
    const [tx0, tx1] = lo(TAC.a - TAC.w / 2, TAC.a + TAC.w / 2);
    TC.flat(0, tx0, tx1, Z0, Z1, 0.004, (x, z) => [Math.abs(x - xa(TAC.a - TAC.w / 2)) / TAC.w, z / TAC.w]);
    ED.flat(0, Math.min(e.x, xa(0.7)), Math.max(e.x, xa(0.7)), Z0, Z1, 0.005, (x, z) => [Math.abs(x - e.x) / 0.7, z / 3]);
    const [wx0, wx1] = lo(1.19, 1.25);
    WL.flat(0, wx0, wx1, Z0, Z1, 0.003, (x, z) => [x, z]);
    // boarding marks: P1's track A side at the story train's doors, every other edge every 25 m
    const marks = e.i === 1 && e.s < 0 ? DOORS_A.map((z, k) => [z, k] as const) : Array.from({ length: 8 }, (_, k) => [10 + 25 * (k - 2), k] as const);
    for (const [zc, k] of marks) {
      const [mx0, mx1] = lo(MK.a0, MK.a0 + MK.D);
      const uv = (x: number, z: number): UV => {
        const a = (x - e.x) * e.s - MK.a0, along = e.s < 0 ? z - (zc - MK.L / 2) : zc + MK.L / 2 - z;
        return [(k + a / MK.D) / MK.cars, along / MK.L];
      };
      MKQ.flat(0, mx0, mx1, zc - MK.L / 2, zc + MK.L / 2, 0.003, uv);
      if (!(e.i === 1 && e.s < 0 && zc > STAGE_A[0] && zc < STAGE_A[1])) gates.push({ e, zc, k });
    }
  }
  CP.mesh(R, cope);
  TC.mesh(R, pbrTex(tactile(), 1, 1, { rough: 0.62, nScale: 3.2, tint: "#f2e2b0", side: THREE.FrontSide }), false);
  const tm = (R.children[R.children.length - 1] as THREE.Mesh).material as THREE.MeshStandardMaterial;
  tm.polygonOffset = true; tm.polygonOffsetFactor = -2; tm.polygonOffsetUnits = -2;
  noInk(WL.mesh(R, decal({ color: "#ebe9e2", opacity: 0.8, alphaMap: wornAlpha() }), false));
  noInk(ED.mesh(R, decal({ map: edgeDirtTex(), roughness: 0.95, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), false));
  noInk(MKQ.mesh(R, decal({ map: marksAtlas(), opacity: 0.88, roughness: 0.6 }), false));
  safetyFences(R, edges, gates);

  // ---------------- P0's outer side: a tiled parapet, a steel handrail, glass wind screens above ----------------
  {
    const x0 = PLATS[0].x0, wx = x0 + 0.125, steel = pbr("#c3c8ce", { rough: 0.35, metal: 0.7 }), frame = pbr("#9ea6ae", { rough: 0.4, metal: 0.6 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.15, PL), photo({ name: "concrete_floor_01", tint: "#e9e5dd", tile: 2.0, nScale: 0.7 }, PL, 1.15));
    wall.position.set(wx, 0.575, ZC); wall.castShadow = wall.receiveShadow = true; R.add(wall);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, PL, 12), steel); rail.rotation.x = Math.PI / 2; rail.position.set(x0 + 0.25 + 0.09, 0.98, ZC);
    rail.castShadow = rail.receiveShadow = true; R.add(rail);
    const L: [number, number, number, number, number, number][] = [
      [wx, 1.175, ZC, 0.32, 0.05, PL], // cap
      [wx, 1.235, ZC, 0.1, 0.07, PL], // the glazing channel
      [wx, 3.1, ZC, 0.1, 0.1, PL], // top rail
    ];
    const posts: [number, number, number, number, number, number][] = [];
    for (let z = Z0 + 0.6; z < Z1; z += 2.4) { posts.push([wx, 2.17, z, 0.07, 1.86, 0.1]); posts.push([x0 + 0.25 + 0.05, 0.98, z, 0.1, 0.04, 0.04]); }
    boxes(R, steel, L); boxes(R, frame, posts);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(PL, 1.84), new THREE.MeshStandardMaterial({ color: "#d4e6ee", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 }));
    glass.rotation.y = Math.PI / 2; glass.position.set(wx, 2.19, ZC); noInk(glass); R.add(glass);
  }

  // ---------------- both ends: a steel fence with a gate and the no-entry board ----------------
  {
    const steel = pbr("#c9cdd2", { rough: 0.4, metal: 0.5 }), bars: [number, number, number, number, number, number][] = [];
    const fill = new Quads(1);
    const ne = signTex(1.2, 0.5, "#ffffff", [{ t: "立入禁止", x: 0.5, y: 0.42, size: 0.5, col: "#d0201a" }, { t: "NO ENTRY", x: 0.5, y: 0.82, size: 0.2, col: "#d0201a", font: "sans-serif" }], [{ y: 0, h: 0.06, col: "#d0201a" }, { y: 0.94, h: 0.06, col: "#d0201a" }]);
    PLATS.forEach((p, i) => {
      const fx0 = p.x0 + (p.edges[0] ? 0.45 : 0.3), fx1 = p.x1 - (p.edges[1] ? 0.45 : 0.3), gx = (p.x0 + p.x1) / 2 + 1.6, gw = 1.1;
      for (const [zf, dir] of [[Z0 + 0.3, 1], [Z1 - 0.3, -1]] as const) {
        const H = 1.2, rails = (a: number, b: number) => { bars.push([(a + b) / 2, H - 0.03, zf, b - a, 0.06, 0.06]); bars.push([(a + b) / 2, 0.12, zf, b - a, 0.05, 0.05]); };
        // posts, rails and the infill on both sides of the gate
        for (const [a, b] of [[fx0, gx - gw / 2 - 0.06], [gx + gw / 2 + 0.06, fx1]] as const) {
          const n = Math.max(1, Math.round((b - a) / 1.6));
          for (let k = 0; k <= n; k++) bars.push([a + ((b - a) * k) / n, H / 2, zf, 0.07, H, 0.07]);
          rails(a, b);
          fill.quad(0, [[a, 0.145, zf], [b, 0.145, zf], [b, H - 0.06, zf], [a, H - 0.06, zf]], [0, 0, dir], [[a / 0.12, 0], [b / 0.12, 0], [b / 0.12, 1], [a / 0.12, 1]]);
        }
        // the gate: heavier posts, a framed leaf, the board on it
        for (const s of [-1, 1]) bars.push([gx + s * (gw / 2 + 0.03), (H + 0.1) / 2, zf, 0.09, H + 0.1, 0.09]);
        const lz = zf + dir * 0.02, l0 = gx - gw / 2 + 0.02, l1 = gx + gw / 2 - 0.02;
        bars.push([gx, H - 0.05, lz, l1 - l0, 0.05, 0.04], [gx, 0.14, lz, l1 - l0, 0.05, 0.04], [l0 + 0.025, H / 2 + 0.045, lz, 0.05, H - 0.19, 0.04], [l1 - 0.025, H / 2 + 0.045, lz, 0.05, H - 0.19, 0.04]);
        fill.quad(0, [[l0, 0.165, lz], [l1, 0.165, lz], [l1, H - 0.075, lz], [l0, H - 0.075, lz]], [0, 0, dir], [[l0 / 0.12, 0], [l1 / 0.12, 0], [l1 / 0.12, 1], [l0 / 0.12, 1]]);
        const b = board(R, 1.2, 0.5, ne); b.position.set(gx, 0.42, lz + dir * 0.06); b.rotation.y = dir > 0 ? 0 : Math.PI;
        void i;
      }
    });
    boxes(R, steel, bars);
    // the infill: vertical bars painted on a cut-out panel (reads as a bar fence without a forest of inked sticks)
    const bt = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = "#c9cdd2"; g.fillRect(24, 0, 16, 64); g.fillStyle = "#e4e7ea"; g.fillRect(27, 0, 5, 64); });
    bt.wrapS = THREE.RepeatWrapping; bt.wrapT = THREE.ClampToEdgeWrapping;
    const fm = new THREE.MeshStandardMaterial({ map: bt, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.4 });
    const fmesh = fill.mesh(R, fm); noInk(fmesh); fmesh.castShadow = true;
  }
}
