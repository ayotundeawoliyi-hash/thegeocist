// set module "history": two places.
//  - medieval (knights @28.16, dusk): a dirt road running to a castle on a hill; two knights pass right-hand to right-hand,
//    each keeping LEFT (knight1 rides +x on z<0, knight2 rides -x on z>0), then a face-off close-up as their swords cross.
//  - prairie (wagon @34.00, golden): American prairie track; a Conestoga freight wagon with a 6-horse team, the wagoner
//    riding the rear-LEFT horse; a second wagon passes on the RIGHT-hand rule (each keeps right), hubs just clearing.
import * as THREE from "three";
import { SetModule, fz, cl, V3, Cam, lerp, lerp3 } from "../core";
import type { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, grassTex, rep, tree, bush, hills, Batch, rbox, lit, mesh, lumpy, TREE_COL, sticker, ctex, fit, LAT, rng, pick, metal } from "../kit";
import { trackTex, prairieTex, boardTex, castle, cottage, fence, haystack, sheep, torch, conestoga, rollWagon, Wagon, stoneTex, thatchTex, grassClump, grassMat, addFlower, ox, hen } from "./history_props";

// =====================================================================================
// shared bits
// =====================================================================================
/** a flat cartoon star burst (sword clang / whip crack), faces +z; scale it in update */
const burst = (col: string, n = 8) => {
  const s = new THREE.Shape(); for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 0.38 : 1; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.8), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  const inner = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(2.2), transparent: true, depthWrite: false, side: THREE.DoubleSide })); inner.scale.setScalar(0.5); inner.position.z = 0.01;
  outer.userData.noInk = inner.userData.noInk = true; outer.renderOrder = inner.renderOrder = 5; g.add(outer, inner); g.visible = false; return g;
};
/** Ricks-style camera: keys on absolute time; each key's `e` sets the easing of the segment that STARTS there:
 *  "b" = burst (whip out fast, settle with a little velocity left), "l" = linear creep (holds never freeze), "s" = smooth.
 *  pos / look may be functions of t (a key that follows a moving subject). */
type PK = V3 | ((t: number) => V3);
type CK = { t: number; p: PK; l: PK; fov: number; roll?: number; e?: "b" | "l" | "s" };
const ev = (v: PK, t: number) => (typeof v === "function" ? v(t) : v);
const burstE = (u: number) => { const k = cl(u); return 0.94 * (1 - Math.pow(1 - k, 3)) + 0.06 * k; };
const smE = (u: number) => { const k = cl(u); return k * k * (3 - 2 * k); };
const camKeys = (ks: CK[]) => (_u: number, t: number): Cam => {
  let i = 0; while (i < ks.length - 2 && t >= ks[i + 1].t) i++;
  const A = ks[i], Bk = ks[Math.min(i + 1, ks.length - 1)], u = Bk === A ? 0 : cl((t - A.t) / (Bk.t - A.t));
  const k = A.e === "b" ? burstE(u) : A.e === "s" ? smE(u) : u;
  return { pos: lerp3(ev(A.p, t), ev(Bk.p, t), k), look: lerp3(ev(A.l, t), ev(Bk.l, t), k), fov: lerp(A.fov, Bk.fov, k), roll: lerp(A.roll ?? 0, Bk.roll ?? 0, k) };
};
const near = (pts: [number, number][], x: number, z: number, r: number) => pts.some(([a, b]) => Math.hypot(x - a, z - b) < r);
const decal = (m: THREE.Mesh, o = -2) => { const mt = m.material as THREE.Material; mt.polygonOffset = true; mt.polygonOffsetFactor = o; mt.polygonOffsetUnits = o * 2; m.renderOrder = 1; return m; };
/** flush a batch of thin foliage (grass blades, flowers): receives shadows but casts none (no self-shadow speckle), no ink */
const flushSoft = (b: Batch, p: THREE.Object3D) => { const g = new THREE.Group(); p.add(g); b.flush(g, false); g.traverse((o) => { o.castShadow = false; }); };
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// =====================================================================================
// MEDIEVAL ROAD + CASTLE (knights)
// =====================================================================================
const KS = 1.2;                         // knight card scale
const TP = 32.35;                       // the moment they pass
const KV = 6.0;                         // gallop speed (m/s)
/** travelled distance from the pass point: gallop at KV, easing to ~1.2 m/s while they eye each other */
const kp = (t: number) => KV * (t - TP) - (KV - 1.2) * 0.7 * Math.tanh((t - TP) / 0.7);
const kA = (t: number) => kp(t) + 0.45;  // knight1: rides +x on the z<0 side (his left)
const kB = (t: number) => -kp(t) - 0.45; // knight2: rides -x on the z>0 side (his left)
const ZA = -1.3, ZB = 1.3;

// bursts land on the words: 30.34 "knights", 31.64 "so", 32.42 clang, 33.28 after "strangers"
const kCam: CK[] = [
  { t: 28.16, p: [-50, 8.8, 3.4], l: [12, 3.4, -1.0], fov: 50, roll: 0.0, e: "l" },
  { t: 30.34, p: [-46, 8.1, 3.8], l: [14, 3.1, -1.0], fov: 49, roll: 0.012, e: "b" },
  { t: 31.0, p: [-19, 6.5, 15.5], l: [-1, 0.5, 0], fov: 52, roll: 0.03, e: "l" },
  { t: 31.64, p: [-15.6, 5.4, 12.7], l: [-0.5, 0.6, 0], fov: 51, roll: 0.03, e: "b" },
  { t: 32.1, p: [-12, 2.7, 0.0], l: [0, 1.3, 0], fov: 50, roll: 0.02, e: "l" },
  { t: 32.42, p: [-11.5, 2.68, 0.0], l: [0, 1.32, 0], fov: 50, roll: 0.02, e: "b" },
  { t: 32.76, p: [-10.5, 2.62, -0.05], l: [0, 1.4, 0], fov: 49, roll: -0.02, e: "l" },
  { t: 33.28, p: [-10.2, 2.62, -0.1], l: [0, 1.45, 0], fov: 49, roll: -0.025, e: "b" },
  { t: 33.8, p: [-12, 7, 14], l: [0, 2, 0], fov: 54, roll: -0.03, e: "l" },
  { t: 34.0, p: [-12.3, 7.15, 14.3], l: [0, 2, 0], fov: 54, roll: -0.032 },
];
const kCamF = camKeys(kCam);
/** cameras' ground footprints (for clearing trees / grass around the lens) */
const kCamPts: [number, number][] = []; for (let t = 28.16; t <= 34; t += 0.05) { const c = kCamF(0, t); if (c.pos[1] < 9) kCamPts.push([c.pos[0], c.pos[2]]); }
/** the castle hill (half ellipsoid) and the path that climbs it to the gate */
const hillY = (x: number, z: number) => -1 + 17 * Math.sqrt(Math.max(0, 1 - ((x - 150) / 58) ** 2 - ((z + 6) / 46) ** 2));
const pathCurve = new THREE.CatmullRomCurve3([[86, 0, 0], [96, 0, 0.5], [106, 0, 3.5], [114, 0, -1.5], [121, 0, -6.5], [127, 0, -3], [133.4, 0, -6]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
const pathAt = (k: number) => { const p = pathCurve.getPointAt(cl(k)); return new THREE.Vector3(p.x, Math.max(0, hillY(p.x, p.z)), p.z); };

function buildMedieval(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch();
  // ground
  flat(R, 3000, 3000, stdMap(rep(grassTex("#74bf3e"), 730, 730)), 0, 0, 0);
  // the road (x from -110 to 96, where the castle hill starts), 4.4 m wide, ruts at the two keep-left lanes
  const roadTex = trackTex("med3", "#e6bd88", "#6fae3c", [0.12, 0.42, 0.58, 0.88], 0.12);
  const road = stdMap(rep(roadTex, 1, 206 / 14), { roughness: 0.95 });
  const ro = decal(flat(R, 4.4, 206, road, -7, 0.012, 0)); ro.rotation.z = Math.PI / 2;
  // the path: a ribbon laid on the hill surface from the road end up to the castle gate
  { const N = 120, P: number[] = [], U: number[] = [], I: number[] = []; let len = 0, prev = pathAt(0);
    for (let i = 0; i <= N; i++) { const k = i / N, c = pathAt(k), tg = pathCurve.getTangentAt(k); len += c.distanceTo(prev); prev = c;
      const nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz), w = 1.7 - 0.25 * k;
      for (const s of [-1, 1]) { const x = c.x + (nx / nl) * w * s, z = c.z + (nz / nl) * w * s; P.push(x, Math.max(0, hillY(x, z)) + 0.07, z); U.push(s < 0 ? 0 : 1, len / 14); } }
    for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); pg.setIndex(I); pg.computeVertexNormals();
    const pm = new THREE.Mesh(pg, stdMap(rep(roadTex, 1, 1), { roughness: 0.95, side: THREE.DoubleSide })); pm.receiveShadow = true; pm.userData.noInk = true; R.add(decal(pm, -3)); }
  // castle hill + castle at the far end of the road
  const hillG = new THREE.SphereGeometry(1, 56, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const hm = mesh(hillG, stdMap(rep(grassTex("#6cb83c"), 30, 30)), 150, -1, -6, R); hm.scale.set(58, 17, 46); hm.userData.noInk = true;
  const hm2 = mesh(hillG, std("#5aa83e", 0.95), 196, -1, 40, R); hm2.scale.set(60, 26, 50); hm2.userData.noInk = true;
  const hm3 = mesh(hillG, std("#56a23a", 0.95), 175, -1, -70, R); hm3.scale.set(70, 22, 40); hm3.userData.noInk = true;
  castle(R, 152, 15.2, -6, 1.15);
  // torches up the castle path, trees + rocks on the hill flanks
  const flames: THREE.Mesh[] = [];
  for (const [k, s] of [[0.2, 1], [0.38, -1], [0.55, 1], [0.7, -1], [0.84, 1], [0.95, -1]] as const) { const c = pathAt(k), tg = pathCurve.getTangentAt(k), x = c.x - tg.z * 2.1 * s, z = c.z + tg.x * 2.1 * s;
    const tg2 = new THREE.Group(); tg2.position.y = hillY(x, z); R.add(tg2); flames.push(torch(tg2, x, z)); }
  for (const [x, z, sc, kind] of [[100, -18, 1.6, "oak"], [108, 16, 1.5, "broad"], [118, -26, 1.7, "broad"], [124, 20, 1.5, "oak"], [104, 9, 1.2, "broad"], [134, 24, 1.4, "broad"], [112, -14, 1.3, "oak"], [140, -30, 1.6, "broad"], [97, -9, 1.1, "broad"], [128, 10, 1.25, "oak"], [116, 12, 1.2, "pine"]] as const)
    tree(R, kind, x, z, sc, x + z, Math.max(0, hillY(x, z)) - 0.2);
  const rockM = std("#a39b8e", 0.9);
  for (let i = 0; i < 14; i++) { const k = hash(i + 50), x = 98 + k * 36, z = (hash(i + 70) - 0.5) * 50; if (Math.abs(z - pathAt((x - 86) / 48).z) < 3) continue; bt.add(lumpy(0.5 + hash(i) * 0.6, i, 1), rockM, x, Math.max(0, hillY(x, z)) - 0.1, z, k * 6, 0.2, 0, 1); }
  // tree lines along the road, a pine wood behind them (cleared around the camera path)
  let n = 0;
  for (const s of [1, -1]) for (let x = -95; x < 92; x += 8 + (n % 3) * 2.5) { n++;
    const z = s * (9 + (n % 4) * 1.7 + (x > -24 && x < -6 && s > 0 ? 6 : 0));
    if (x > 8 && x < 28 && s < 0) continue; // field with haystacks + sheep
    if (!near(kCamPts, x, z, 5.5)) tree(R, n % 3 === 0 ? "oak" : "broad", x, z, 1.35 + (n % 5) * 0.16, n);
    if (n % 2 && !near(kCamPts, x + 3, s * 5.5, 3)) bush(R, x + 3, s * (5.2 + (n % 3) * 0.6), 0.9 + (n % 3) * 0.2, TREE_COL.broad[n % 3], n);
  }
  for (const s of [1, -1]) for (let x = -100; x < 92; x += 5.5) { const k = Math.floor(x * 7 + s * 3); const z = s * (24 + ((k % 5) + 5) % 5 * 3.2);
    if (!near(kCamPts, x, z, 5)) tree(R, "pine", x + (k % 3), z, 1.6 + (((k % 4) + 4) % 4) * 0.3, k + 99); }
  // far forest band (merged blobs)
  const fm = new THREE.MeshStandardMaterial({ color: "#3a8a32", roughness: 0.95, vertexColors: true });
  for (const s of [1, -1]) for (let x = -120; x < 140; x += 6) for (let k = 0; k < 2; k++) { const rr = 3.2 + (((x * 7 + k * 13) % 5) + 5) % 5 * 0.5; bt.add(lumpy(rr, x + k, 3), fm, x + k * 3, rr * 1.2 + k, s * (40 + k * 8 + (((x * 3) % 6) + 6) % 6), 0, 0, 0, 1); }
  // fences (post and rail) along both verges, with gaps
  const wood = std("#7a5634", 0.9);
  fence(bt, -80, 3.4, -20, 3.4, wood, 1); fence(bt, -11, 3.4, 60, 3.4, wood, 2);
  fence(bt, -80, -3.4, -4, -3.4, wood, 3); fence(bt, 4, -3.4, 60, -3.4, wood, 4);
  fence(bt, 4, -3.4, 4, -22, wood, 5); fence(bt, 34, -3.4, 34, -22, wood, 6);
  // verge: grass clumps (tapered blades, dark base -> light tip), 5-petal wildflowers on stems, stones
  const gb = new Batch(), gm = grassMat(), clumps = [0, 1, 2, 3, 4, 5].map((i) => grassClump(i + 1, i % 2 ? "#4f9a2c" : "#5aa832", i % 3 ? "#a6dc58" : "#c2e878"));
  const rr0 = rng(11);
  for (let i = 0; i < 2400; i++) { const x = -60 + rr0() * 130, s = rr0() < 0.5 ? -1 : 1, z = s * (2.15 + Math.pow(rr0(), 1.6) * 6), k = Math.floor(rr0() * 6), h = 0.25 + rr0() * 0.2, ry = rr0() * 6.3;
    if (near(kCamPts, x, z, 2.5)) continue; gb.add(clumps[k], gm, x, 0, z, ry, 0, 0, h); }
  const fmats = ["#ffffff", "#ffd23a", "#f06aa8", "#a98af5"].map((c) => std(c, 0.7)), fc = std("#ffc21a", 0.6), stem = std("#3f8a22");
  for (let i = 0; i < 520; i++) { const x = -60 + rr0() * 130, s = rr0() < 0.5 ? -1 : 1, z = s * (2.4 + rr0() * 7); if (near(kCamPts, x, z, 2.5)) continue;
    addFlower(gb, x, z, 0.16 + rr0() * 0.18, 0.06 + rr0() * 0.03, fmats[Math.floor(rr0() * 4)], fc, stem, (rr0() - 0.5) * 0.7, rr0() * 6); }
  const stone = std("#a8a194", 0.9);
  for (let i = 0; i < 40; i++) { const x = -60 + rr0() * 120, s = rr0() < 0.5 ? -1 : 1; bt.add(lumpy(0.22 + rr0() * 0.25, i, 1), stone, x, 0.05, s * (2.3 + rr0() * 1.2), rr0() * 3, 0, 0, 1); }
  // cottages, haystacks, sheep, hens
  const cot = [cottage(R, -5, 19, Math.PI, 1), cottage(R, 24, -12.5, 0.15, 0.95), cottage(R, 48, 12, Math.PI - 0.2, 0.9)];
  for (const [x, z, s] of [[12, -9, 1], [17, -14, 1.15], [27, -10, 0.9], [-30, -12, 1.1], [-36, -15, 0.9], [62, -10, 1]] as const) haystack(R, x, z, s, x);
  const flock: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) flock.push(sheep(R, 8 + hash(i) * 24, -6 - hash(i + 9) * 14, hash(i + 3) * 6, i));
  const hens: THREE.Object3D[] = [];
  for (const [x, z, ry, c] of [[-8.4, 4.4, 0.6, "#f3efe6"], [-7.3, 5.3, 2.4, "#b8642a"], [-5.2, 4.7, -0.8, "#f3efe6"], [-9.6, 5.6, 3.6, "#2a2420"], [-4.2, 5.6, 1.5, "#b8642a"], [22, -8.6, 1.0, "#f3efe6"], [25.5, -8.2, 2.6, "#b8642a"]] as const) hens.push(hen(R, x, z, ry, c));
  // ox cart parked on the verge (the ox swishes its tail)
  const cart = new THREE.Group(); cart.position.set(-22, 0, -5.4); cart.rotation.y = 0.15; R.add(cart);
  Bs(cart, 2.6, 0.5, 1.5, std("#8a5a2e"), 0, 0.75, 0, 0.04); const hp = mesh(lumpy(1.0, 4, 4), stdMap(rep(thatchTex(), 1, 1)), 0, 1.5, 0, cart); hp.scale.set(1.3, 0.6, 0.75); hp.userData.ink = 0.002;
  for (const sz of [-1, 1]) { mesh(new THREE.TorusGeometry(0.55, 0.07, 6, 24), std("#5a3b22"), 0, 0.6, sz * 0.85, cart); cyl(cart, 0.1, 0.1, 0.25, std("#5a3b22"), 0, 0.6, sz * 0.85, 10).rotation.x = Math.PI / 2;
    for (let k = 0; k < 8; k++) { const sp = B(cart, 0.05, 1.0, 0.05, std("#6b4a2c"), 0, 0.6, sz * 0.85, 0.01); sp.rotation.z = (k / 8) * Math.PI; } }
  B(cart, 2.4, 0.08, 0.08, std("#6b4a2c"), 2.3, 0.62, 0.35, 0.02).rotation.z = 0.08; B(cart, 2.4, 0.08, 0.08, std("#6b4a2c"), 2.3, 0.62, -0.35, 0.02).rotation.z = 0.08;
  const theOx = ox(cart, 4.1, 0, 0);
  // torches along the road near the meeting point
  for (const [x, z] of [[9, -2.7], [9, 2.7], [-16, 2.7], [-16, -2.7], [30, 2.7], [30, -2.7]] as const) flames.push(torch(R, x, z));
  // "KEEPE LEFTE" road sign (faces travellers riding +x) on the left verge
  const sg = new THREE.Group(); sg.position.set(-11, 0, -2.9); sg.rotation.y = -Math.PI / 2; R.add(sg);
  for (const px of [-0.7, 0.7]) Bs(sg, 0.14, 2.4, 0.14, std("#5a3b22"), px, 0, 0, 0.03);
  B(sg, 1.95, 0.8, 0.08, std("#6b4325"), 0, 1.9, -0.02, 0.03);
  panel(sg, 1.9, 0.72, new THREE.MeshStandardMaterial({ map: boardTex("keep", "KEEPE LEFTE", "by order of ye King", "#8a5a2e", "#fbe9c4", 1), roughness: 0.8 }), 0, 1.9, 0.03);
  // the inn sign (channel name) hanging from a bracket post on the right verge
  const inn = new THREE.Group(); inn.position.set(-6.5, 0, 3.15); inn.rotation.y = -Math.PI / 2; R.add(inn);
  Bs(inn, 0.18, 3.4, 0.18, std("#5a3b22"), 0, 0, 0, 0.03); B(inn, 1.5, 0.12, 0.12, std("#5a3b22"), -0.7, 3.1, 0, 0.02);
  const innBoard = new THREE.Group(); innBoard.position.set(-0.9, 3.04, 0); inn.add(innBoard);
  for (const cx of [-0.4, 0.4]) B(innBoard, 0.03, 0.3, 0.03, metal("#333"), cx, -0.15, 0, 0.01);
  B(innBoard, 1.35, 0.62, 0.07, std("#3b2412"), 0, -0.62, 0, 0.03);
  panel(innBoard, 1.28, 0.55, new THREE.MeshStandardMaterial({ map: boardTex("inn", "TheGeocist", "INN · ALE · STABLES", "#2f5fa8", "#ffe9a8"), roughness: 0.8 }), 0, -0.62, 0.04);
  panel(innBoard, 1.28, 0.55, new THREE.MeshStandardMaterial({ map: boardTex("inn", "TheGeocist", "INN · ALE · STABLES", "#2f5fa8", "#ffe9a8"), roughness: 0.8 }), 0, -0.62, -0.04, Math.PI);
  // the village notice board (with the hidden subscribe sticker) on the left verge, facing the establishing camera
  const nb = new THREE.Group(); nb.position.set(-16.5, 0, -3.0); nb.rotation.y = -Math.PI / 2 + 0.25; R.add(nb);
  for (const px of [-0.75, 0.75]) Bs(nb, 0.14, 2.3, 0.14, std("#5a3b22"), px, 0, 0, 0.03);
  B(nb, 1.8, 1.1, 0.08, std("#8a5a2e"), 0, 1.55, 0, 0.03);
  const roofNb = B(nb, 2.1, 0.08, 0.6, std("#6b3f1f"), 0, 2.28, 0.05, 0.02); roofNb.rotation.x = 0.25;
  const parch = std("#f1e2bd");
  for (const [px, py, rz] of [[-0.5, 1.75, 0.08], [0.15, 1.35, -0.05], [-0.45, 1.25, -0.1]] as const) { const p0 = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), parch); p0.position.set(px, py, 0.05); p0.rotation.z = rz; p0.userData.noInk = true; nb.add(p0); }
  sticker(nb, 0.5, 0.42, 1.68, 0.05);
  // chimney smoke puffs (rising from the real chimney tops)
  const smokeM = new THREE.MeshStandardMaterial({ color: "#e4dcea", roughness: 1, transparent: true, opacity: 0.5, depthWrite: false });
  const smoke: THREE.Mesh[] = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), smokeM.clone()); m.userData.noInk = true; R.add(m); smoke.push(m); }
  R.updateMatrixWorld(true);
  const chimTop = cot.map((c) => { const ch = c.userData.chimney as THREE.Object3D, w = new THREE.Vector3(); ch.updateMatrixWorld(true); ch.getWorldPosition(w); return R.worldToLocal(w).add(new THREE.Vector3(0, 1.55 * c.scale.y, 0)); });
  // birds over the castle (dusk)
  const birds: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) { const b = new THREE.Group(); for (const s of [-1, 1]) { const w = B(b, 0.9, 0.07, 0.25, std("#2a2230"), s * 0.42, 0, 0, 0.02); w.rotation.z = s * 0.35; } b.userData.noInk = true; R.add(b); birds.push(b); }
  // flags
  const flags: THREE.Object3D[] = []; R.traverse((o) => { if (o.userData.flag) flags.push(o); });
  // sword clang burst
  const clang = burst("#ffe680"); R.add(clang);
  bt.flush(R); flushSoft(gb, R);
  hills(R, { r: 420, h: 60, cols: ["#5aa83e", "#6fae52", "#8cb878"], n: 16, seed: 8 });

  return { root: R, update: ({ t, cam }: { t: number; cam: THREE.PerspectiveCamera }) => {
    flames.forEach((f, i) => { const k = 1 + 0.18 * Math.sin(t * 23 + i * 2) + 0.1 * Math.sin(t * 37 + i); f.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); });
    flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3.2 + i) * 0.35; });
    innBoard.rotation.x = Math.sin(t * 2.1) * 0.06;
    flock.forEach((s, i) => { s.position.y = Math.max(0, Math.sin(t * 2 + i * 1.7)) * 0.03; s.rotation.y = hash(i + 3) * 6 + 0.35 * Math.sin(t * 0.45 + i * 1.3); s.children[1].rotation.z = -0.25 * Math.max(0, Math.sin(t * 1.3 + i)); });
    hens.forEach((h, i) => { const ph = (t * 1.6 + hash(i) * 5) % 2.2; h.rotation.z = ph < 0.5 ? -0.75 * Math.sin((ph / 0.5) * Math.PI) : 0; h.position.x = Math.sin(t * 0.8 + i) * 0.03; });
    theOx.tail.rotation.x = 0.45 * Math.sin(t * 2.6) + 0.15 * Math.sin(t * 5.1); theOx.tail.rotation.z = 0.15 * Math.sin(t * 1.7); theOx.head.rotation.z = -0.08 + 0.06 * Math.sin(t * 0.9);
    smoke.forEach((m, i) => { const a = ((t * 0.3 + (i % 4) / 4) % 1), b = chimTop[i % 3];
      m.position.set(b.x + a * 1.4 + Math.sin(a * 5 + i) * 0.15, b.y + a * 4.2, b.z + a * 0.5); m.scale.setScalar(0.35 + a * 1.8); (m.material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - a) * Math.min(1, a * 8); });
    birds.forEach((b, i) => { const a = t * 0.12 + i * 0.6; b.position.set(120 + Math.cos(a) * (18 + i * 2), 34 + Math.sin(t * 0.7 + i) * 2 + i * 1.2, -6 + Math.sin(a) * (14 + i)); b.rotation.y = -a; b.children.forEach((w, s) => { w.rotation.z = (s ? 1 : -1) * (0.2 + 0.4 * Math.sin(t * 9 + i)); }); });
    // the clang: a white-gold star where the sword tips cross
    const d = t - 32.42; clang.visible = d > 0 && d < 0.3;
    if (clang.visible) { clang.position.set((kA(t) + kB(t)) / 2, 2.85, 0); clang.lookAt(cam.position); clang.scale.setScalar(0.25 + 0.5 * Math.sin(Math.min(1, d / 0.3) * Math.PI)); clang.rotation.z += d * 4; }
  } };
}

const knightsCast = (t: number): Act[] => {
  const pa = Math.abs(kA(t)), pb = Math.abs(kB(t));
  const fA = fz(t, [[28, "suspicious"], [31.88, "smirk"]]), fB = fz(t, [[28, "smirk"], [31.88, "suspicious"]]);
  const ga = Math.floor(pa / 1.15) % 2 ? "b" : "a", gb = Math.floor((pb + 0.5) / 1.15) % 2 ? "b" : "a";
  const bobA = 0.07 * Math.abs(Math.sin((pa / 1.15) * Math.PI)), bobB = 0.07 * Math.abs(Math.sin(((pb + 0.5) / 1.15) * Math.PI));
  // a far rider walking his horse up the castle path
  const rk = 0.12 + (t - 28) * 0.012, rp = pathAt(rk), rg = Math.floor(t * 2.2) % 2 ? "b" : "a";
  return [
    { k: `knight1_ride_${ga}_${fA}`, x: kA(t), z: ZA, s: KS, hop: bobA },
    { k: `knight2_ride_${gb}_${fB}`, x: kB(t), z: ZB, s: KS, hop: bobB, flip: true },
    { k: `knight2_ride_${rg}_smirk`, x: rp.x, y: rp.y, z: rp.z, s: 1.1, hop: 0.04 * Math.abs(Math.sin(t * 7)), shadow: false },
  ];
};

// =====================================================================================
// PRAIRIE (wagon)
// =====================================================================================
const TW = 38.0;                         // the two wagons are side by side here
const VA = 2.6, VB = 4.4;                // B's lead horse reaches A's wagoner at 36.32 ("and"); hubs pass 37.51 / 38.0 / 38.49
const LA = -1.25, LB = 1.25;             // keep right: A rides -x on z<0, B rides +x on z>0
const wA = (t: number) => 6 - VA * (t - TW);
const wB = (t: number) => 6 + VB * (t - TW);
const HS = 1.05;                         // horse card scale
const rel = (dx: number, y: number, z: number) => (t: number): V3 => [wA(t) + dx, y, z];
const hubMid = (t: number) => (wA(t) + wB(t)) / 2;
const HUB_T = [37.51, 38.0, 38.49];

// bursts land on 35.08 "rode", 36.32 "and", 37.34 "to"
const wCam: CK[] = [
  { t: 34.0, p: rel(-11.5, 2.0, 6.6), l: rel(-2.2, 1.35, -1.0), fov: 46, roll: 0.035, e: "l" },
  { t: 35.08, p: rel(-11, 2.1, 6.3), l: rel(-2.4, 1.4, -1.0), fov: 46, roll: 0.035, e: "b" },
  { t: 35.5, p: rel(-6.6, 1.55, 5.6), l: rel(-3.8, 1.05, -0.6), fov: 42, roll: 0.025, e: "l" },
  { t: 36.32, p: rel(-6.9, 1.6, 5.3), l: rel(-3.9, 1.1, -0.6), fov: 42, roll: 0.02, e: "b" },
  { t: 36.8, p: [5.5, 6.8, 13.5], l: [5, 1.1, 0], fov: 48, roll: 0, e: "l" },
  { t: 37.34, p: [5.6, 6.6, 13.0], l: [5.1, 1.1, 0], fov: 47, roll: 0, e: "b" },
  { t: 37.72, p: [17.5, 11.0, 0.9], l: [5.5, 0.6, 0], fov: 46, roll: 0, e: "l" },
  { t: 38.3, p: [16.2, 10.4, 0.85], l: [5.5, 0.6, 0], fov: 46, roll: 0.01, e: "l" },
  { t: 39.0, p: [15.5, 10.0, 0.8], l: [5.3, 0.6, 0], fov: 45, roll: 0.012 },
];
const camAt = camKeys(wCam);
const wCamPts: [number, number][] = []; for (let t = 34; t <= 39; t += 0.05) { const c = camAt(0, t); if (c.pos[1] < 4) wCamPts.push([c.pos[0], c.pos[2]]); }

function buildPrairie(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch();
  flat(R, 3000, 3000, stdMap(rep(prairieTex(), 660, 660)), 0, 0, 0);
  const road = stdMap(rep(trackTex("pr2", "#dcae6e", "#a9b04a", [0.05, 0.45, 0.55, 0.95], 0.12), 1, 300 / 16), { roughness: 0.95 });
  const ro = decal(flat(R, 5.2, 300, road, 0, 0.012, 0)); ro.rotation.z = Math.PI / 2;
  // a creek with cottonwoods across the field (z ~ -55)
  { const N = 80, P: number[] = [], I: number[] = [], cz = (x: number) => -55 + 5 * Math.sin(x * 0.04) + 2 * Math.sin(x * 0.11);
    for (let i = 0; i <= N; i++) { const x = -160 + (i / N) * 320; for (const s of [-1, 1]) P.push(x, 0.03, cz(x) + s * (1.6 + 0.4 * Math.sin(x * 0.3))); }
    for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); cg.setIndex(I); cg.computeVertexNormals();
    const cm = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: "#5fa8d8", roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide })); cm.receiveShadow = true; cm.userData.noInk = true; R.add(decal(cm, -3));
    for (let i = 0; i < 10; i++) { const x = -70 + i * 15 + hash(i) * 8, z = cz(x) + (hash(i + 5) < 0.5 ? -1 : 1) * (3.5 + hash(i + 9) * 3); tree(R, i % 3 ? "broad" : "oak", x, z, 1.9 + hash(i + 2) * 0.7, i + 300); } }
  // prairie grass clumps (tapered, bent blades) + 5-petal flowers on stems; clear around the low camera path
  const gb = new Batch(), gm = grassMat(), clumps = [0, 1, 2, 3, 4, 5].map((i) => grassClump(i + 21, i % 2 ? "#8f9a34" : "#a2a83c", i % 3 ? "#f0dc88" : "#f8eaa8"));
  const r0 = rng(21);
  for (let i = 0; i < 3200; i++) { const x = -50 + r0() * 100, s = r0() < 0.5 ? -1 : 1, z = s * (2.75 + Math.pow(r0(), 1.4) * 14), k = Math.floor(r0() * 6), h = 0.3 + r0() * 0.2, ry = r0() * 6.3;
    if (near(wCamPts, x, z, 2.5)) continue; gb.add(clumps[k], gm, x, 0, z, ry, 0, 0, h); }
  const fmats = ["#ffd23a", "#a98af5", "#ffffff", "#f08a3a"].map((c) => std(c, 0.7)), fc = std("#ffc21a", 0.6), stem = std("#5f7a22");
  for (let i = 0; i < 700; i++) { const x = -50 + r0() * 100, s = r0() < 0.5 ? -1 : 1, z = s * (2.9 + r0() * 14); if (near(wCamPts, x, z, 2.5)) continue;
    addFlower(gb, x, z, 0.25 + r0() * 0.15, 0.06 + r0() * 0.035, fmats[Math.floor(r0() * 4)], fc, stem, (r0() - 0.5) * 0.7, r0() * 6); }
  const stone = std("#b1a796", 0.9);
  for (let i = 0; i < 30; i++) { const x = -50 + r0() * 100, s = r0() < 0.5 ? -1 : 1, z = s * (2.9 + r0() * 3); if (near(wCamPts, x, z, 2.5)) continue; bt.add(lumpy(0.22 + r0() * 0.3, i, 1), stone, x, 0.05, z, r0() * 3, 0, 0, 1); }
  // lone trees + bushes
  for (const [x, z, s, k] of [[-14, -16, 1.7, 1], [22, -22, 2.0, 2], [40, 18, 1.8, 3], [-30, 20, 1.6, 4], [8, 30, 1.5, 5], [60, -30, 2.2, 6], [-55, -28, 1.9, 7]] as const) tree(R, k % 2 ? "oak" : "broad", x, z, s, k + 40);
  for (let i = 0; i < 14; i++) { const x = -40 + hash(i) * 90, z = (hash(i + 4) < 0.5 ? -1 : 1) * (8 + hash(i + 7) * 20); if (!near(wCamPts, x, z, 3)) bush(R, x, z, 0.8 + hash(i + 2) * 0.6, pick(rng(i + 3), ["#7f9a3a", "#6b8f32", "#97a548"]), i); }
  // homestead: log cabin + red barn + windmill + haystacks, worm fence
  const logM = std("#8a6038", 0.9), cab = new THREE.Group(); cab.position.set(-16, 0, -24); cab.rotation.y = 0.2; R.add(cab);
  for (let i = 0; i < 9; i++) { for (const sz of [-1, 1]) { const l = cyl(cab, 0.17, 0.17, 7.2, logM, 0, 0.17 + i * 0.32, sz * 2.3, 10); l.rotation.z = Math.PI / 2; const l2 = cyl(cab, 0.17, 0.17, 5.0, logM, sz * 3.3, 0.33 + i * 0.32, 0, 10); l2.rotation.x = Math.PI / 2; } }
  const rf = new THREE.Shape([new THREE.Vector2(-2.9, 0), new THREE.Vector2(0, 1.9), new THREE.Vector2(2.9, 0)]);
  const rfm = new THREE.Mesh(new THREE.ExtrudeGeometry(rf, { depth: 7.8, bevelEnabled: false }), std("#6e4a2c", 0.9)); rfm.rotation.y = Math.PI / 2; rfm.position.set(-3.9, 2.95, 0); rfm.castShadow = rfm.receiveShadow = true; cab.add(rfm);
  Bs(cab, 0.9, 5.6, 0.9, stdMap(rep(stoneTex("#a99c86", "ch"), 1, 3)), 3.6, 0, 0, 0.06);
  Bs(cab, 1.0, 1.9, 0.1, std("#5a3b22"), -0.8, 0, 2.48, 0.03); B(cab, 0.9, 0.8, 0.08, lit("#ffcf7a", 1.2), 1.4, 1.6, 2.48, 0.02); B(cab, 1.05, 0.1, 0.16, std("#5a3b22"), 1.4, 1.15, 2.52, 0.02);
  Bs(cab, 7.4, 0.15, 1.6, std("#9a7048"), 0, 0.3, 3.3, 0.03); for (const px of [-3.4, -1.2, 1.2, 3.4]) cyl(cab, 0.07, 0.07, 2.3, logM, px, 1.4, 4.0, 8);
  const porchRoof = B(cab, 7.6, 0.1, 1.9, std("#6e4a2c"), 0, 2.6, 3.4, 0.02); porchRoof.rotation.x = 0.2;
  const barn = new THREE.Group(); barn.position.set(-34, 0, -34); barn.rotation.y = 0.35; R.add(barn);
  Bs(barn, 9, 5, 7, std("#b5352a", 0.85), 0, 0, 0, 0.08);
  const br = new THREE.Shape([new THREE.Vector2(-3.9, 0), new THREE.Vector2(-2.6, 2.2), new THREE.Vector2(0, 3.4), new THREE.Vector2(2.6, 2.2), new THREE.Vector2(3.9, 0)]);
  const brm = new THREE.Mesh(new THREE.ExtrudeGeometry(br, { depth: 9.6, bevelEnabled: false }), std("#5a4a44", 0.8)); brm.rotation.y = Math.PI / 2; brm.position.set(-4.8, 5, 0); brm.castShadow = brm.receiveShadow = true; barn.add(brm);
  Bs(barn, 3, 3.4, 0.12, std("#f2ece0"), 0, 0, 3.52, 0.04); for (const d of [1, -1]) { const x1 = B(barn, 0.16, 4.2, 0.06, std("#f2ece0"), 0, 1.7, 3.6, 0.02); x1.rotation.z = d * 0.72; }
  const wm = new THREE.Group(); wm.position.set(-4, 0, -36); R.add(wm);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lg = cyl(wm, 0.06, 0.06, 10.2, std("#8a6a48"), lx * 0.7, 5, lz * 0.7, 6); lg.rotation.set(lz * 0.07, 0, -lx * 0.07); }
  const rotor = new THREE.Group(); rotor.position.set(0, 10.2, 0.6); wm.add(rotor);
  for (let i = 0; i < 12; i++) { const bl = B(rotor, 0.3, 1.6, 0.04, std("#e8e2d4"), 0, 1.0, 0, 0.01); const piv = new THREE.Group(); piv.rotation.z = (i / 12) * Math.PI * 2; piv.add(bl); rotor.add(piv); }
  B(wm, 0.3, 0.5, 1.2, std("#8a6a48"), 0, 10.2, 0, 0.03); const tail = B(wm, 0.06, 1.0, 1.6, std("#e8e2d4"), 0, 10.3, -1.4, 0.02); void tail;
  for (const [x, z, s] of [[-24, -30, 1.1], [-27, -27, 0.9], [-42, -26, 1]] as const) haystack(R, x, z, s, x);
  const wood = std("#8a6a48", 0.9);
  fence(bt, -45, -5.2, -6, -5.2, wood, 7); fence(bt, -6, -5.2, -6, -20, wood, 8);
  // bison grazing far away (golden haze)
  const bis = new THREE.MeshStandardMaterial({ color: "#5a3a24", roughness: 1, vertexColors: true });
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(-20 + hash(i) * 70, 0, 55 + hash(i + 2) * 30); g.rotation.y = hash(i + 5) * 6; R.add(g);
    const b0 = mesh(lumpy(1.0, i, 3), bis, 0, 1.25, 0, g); b0.scale.set(1.4, 0.95, 0.85); const hmp = mesh(lumpy(0.8, i + 3, 3), bis, 0.6, 1.6, 0, g); hmp.scale.set(0.9, 1.0, 0.8);
    mesh(new THREE.SphereGeometry(0.42, 10, 8), std("#3a2618"), 1.45, 1.05, 0, g); for (const [lx, lz] of [[0.7, 0.3], [0.7, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) cyl(g, 0.1, 0.09, 0.8, std("#3a2618"), lx, 0.4, lz, 6); }
  hills(R, { r: 240, h: 30, cols: ["#8fae46", "#a9b865", "#c8c48e"], n: 18, seed: 12 });
  // a far line of flat-topped mesas and buttes (inked), all round the horizon
  { const mm = new THREE.MeshStandardMaterial({ color: "#d99a68", roughness: 0.95, vertexColors: true, fog: false });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + hash(i + 80) * 0.3, rr = 430 + hash(i + 81) * 60, w = 22 + hash(i + 82) * 40, h = 48 + hash(i + 83) * 34;
      const g = new THREE.CylinderGeometry(w * 0.72, w, h, 9, 3); const p = g.attributes.position, col: number[] = [];
      for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h + 0.5, band = 0.86 + 0.14 * Math.round(Math.sin(y * 14 + i) * 0.5 + 0.5); col.push(band * (0.82 + 0.18 * y), band * (0.8 + 0.2 * y), band * (0.85 + 0.15 * y)); }
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      const m = mesh(g, mm, Math.sin(a) * rr, h / 2 - 2, -Math.cos(a) * rr, R); m.scale.set(1, 1, 0.55 + hash(i + 84) * 0.4); m.rotation.y = a; m.castShadow = false; m.userData.ink = 0.0016;
      const cap = mesh(new THREE.CylinderGeometry(w * 0.74, w * 0.74, 1.2, 9), new THREE.MeshStandardMaterial({ color: "#b9ad62", roughness: 0.95, fog: false }), Math.sin(a) * rr, h - 1.6, -Math.cos(a) * rr, R); cap.scale.copy(m.scale); cap.rotation.y = a; cap.castShadow = false; cap.userData.noInk = true; } }
  // trading-post sign (channel name) on the far verge, a plank nailed between its posts carries the subscribe sticker
  const sg = new THREE.Group(); sg.position.set(0.6, 0, -7.6); sg.rotation.y = 0.25; R.add(sg);
  for (const px of [-1.0, 1.0]) Bs(sg, 0.16, 2.9, 0.16, std("#6b4a2c"), px, 0, 0, 0.03);
  B(sg, 2.5, 0.95, 0.08, std("#5a3b22"), 0, 2.35, -0.03, 0.03);
  panel(sg, 2.4, 0.88, new THREE.MeshStandardMaterial({ map: boardTex("trade", "TheGeocist", "TRADING POST  3 MI  →", "#9a6a38", "#fff3d6"), roughness: 0.8 }), 0, 2.35, 0.02);
  panel(sg, 2.4, 0.88, new THREE.MeshStandardMaterial({ map: boardTex("trade2", "TheGeocist", "← TRADING POST  3 MI", "#9a6a38", "#fff3d6"), roughness: 0.8 }), 0, 2.35, -0.08, Math.PI);
  B(sg, 2.2, 0.26, 0.05, std("#8a6a48"), 0, 1.6, 0.11, 0.015); for (const nx of [-0.98, 0.98]) mesh(new THREE.SphereGeometry(0.02, 6, 5), metal("#333"), nx, 1.6, 0.14, sg);
  sticker(sg, 0.5, 0.45, 1.6, 0.14);
  // a milestone stone on the A side
  Bs(R, 0.5, 0.9, 0.3, stdMap(rep(stoneTex("#c9c0ae", "m"), 0.3, 0.3)), -3, 0, -3.4, 0.12);
  // the wagons (A carries a second sticker on its toolbox, facing the hero camera)
  const A = conestoga(1); A.rotation.y = Math.PI; R.add(A); sticker(A, 0.5, 0.2, 1.38, -1.02, Math.PI);
  const Bw = conestoga(2, "#2f8a4e"); R.add(Bw);
  // a third wagon far off on a crossing trail (golden haze), two riders beside it
  const Cw = conestoga(3, "#b0442e"); Cw.position.set(-2, 0, -42); Cw.rotation.y = 0.15; R.add(Cw);
  const trail = decal(flat(R, 3.2, 160, stdMap(rep(trackTex("pr3", "#d6a868", "#a9b04a", [0.2, 0.8], 0.1), 1, 10), { roughness: 0.95 }), -2, 0.015, -42, 0.15 - Math.PI / 2), -2); void trail;
  // dust puffs
  const dustM = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, transparent: true, opacity: 0.5, depthWrite: false });
  const puffG = lumpy(0.5, 2, 3); const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(puffG, dustM(i % 2 ? "#f0dcaa" : "#e2c48a")); m.userData.noInk = true; m.castShadow = false; m.renderOrder = 3; R.add(m); puffs.push(m); }
  const crack = burst("#fff2b0", 7); R.add(crack);
  const sparks = [0, 1, 2, 3].map(() => { const s = burst("#ffffff", 6); R.add(s); return s; });
  bt.flush(R); flushSoft(gb, R);

  return { root: R, update: ({ t, cam }: { t: number; cam: THREE.PerspectiveCamera }) => {
    const xa = wA(t), xb = wB(t);
    A.position.set(xa, 0, LA); Bw.position.set(xb, 0, LB);
    rollWagon(A, VA * t); rollWagon(Bw, VB * t);
    A.position.y = 0.015 * Math.abs(Math.sin(t * 7)); Bw.position.y = 0.015 * Math.abs(Math.sin(t * 8 + 1));
    for (const [w, k] of [[A, 0], [Bw, 1], [Cw, 2]] as const) { const ln = w.userData.lantern as THREE.Object3D | undefined; if (ln) ln.rotation.x = 0.18 * Math.sin(t * 4.2 + k); }
    rotor.rotation.z = t * 1.4;
    // dust: emitters (rear wheels + hooves) spawn a puff every 0.1 s; each lives 1.3 s
    const em: [number, number, number, number][] = []; // [convoy 0/1, local dx (along travel), z, size]
    for (const c of [0, 1]) { const lane = c ? LB : LA; em.push([c, -1.7, lane - 1.0, 1], [c, -1.7, lane + 1.0, 1], [c, 4.4, lane, 1.2], [c, 7.1, lane, 1.1]); }
    let k = 0; const life = 1.3, dt = 0.1;
    for (let e = 0; e < em.length && k < puffs.length; e++) { const [c, dx, z, sz] = em[e];
      const n0 = Math.floor(t / dt);
      for (let j = 0; j < 11 && k < puffs.length; j++) { const n = n0 - j, ts = n * dt, age = t - ts; if (age > life || age < 0) continue;
        const h = hash(n * 13 + e * 7), xc = c ? wB(ts) + dx : wA(ts) - dx;
        const m = puffs[k++]; m.visible = true;
        m.position.set(xc + (h - 0.5) * 0.6 + (c ? -1 : 1) * age * 0.3, 0.2 + age * 0.55 + h * 0.2, z + (hash(n + e) - 0.5) * 0.8);
        m.scale.setScalar(sz * (0.35 + age * 0.9)); (m.material as THREE.MeshStandardMaterial).opacity = 0.5 * Math.pow(1 - age / life, 1.4) * Math.min(1, age * 10); } }
    for (; k < puffs.length; k++) puffs[k].visible = false;
    // whip crack (34.5): a star at the wagoner's whip tip
    const d = t - 34.48; crack.visible = d > 0 && d < 0.26;
    if (crack.visible) { const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), c = new THREE.Vector3(xa - 4.5, 0, LA + 0.56);
      const flip = cam.position.z > LA; c.addScaledVector(right, (flip ? -1 : 1) * 0.75 * HS).add(new THREE.Vector3(0, 2.35 * HS, 0));
      crack.position.copy(c); crack.lookAt(cam.position); crack.scale.setScalar(0.2 + 0.32 * Math.sin(Math.min(1, d / 0.26) * Math.PI)); }
    // hub sparks: front/front, front/rear + rear/front, rear/rear
    const pass: [number, number][] = [[HUB_T[0], wA(HUB_T[0]) - 1.7], [HUB_T[1], wA(HUB_T[1]) - 1.7], [HUB_T[1], wA(HUB_T[1]) + 1.7], [HUB_T[2], wA(HUB_T[2]) + 1.7]];
    sparks.forEach((s, i) => { const [tp, x] = pass[i], e = t - tp; s.visible = e > -0.02 && e < 0.2; if (!s.visible) return;
      s.position.set(x, 0.66, 0); s.lookAt(cam.position); s.rotation.z += e * 6; s.scale.setScalar(0.12 + 0.2 * Math.sin(cl((e + 0.02) / 0.22) * Math.PI)); });
  } };
}

const wagonCast = (t: number): Act[] => {
  const c = camAt(0, t), cz = c.pos[2], out: Act[] = [];
  const steep = (x: number, z: number) => Math.atan2(c.pos[1] - 1.3, Math.hypot(x - c.pos[0], z - cz)) > 0.9; // seen from > ~52 deg above: a squashed card, leave it out
  const xa = wA(t), xb = wB(t), fA = fz(t, [[34, "content"], [37.7, "smirk"]]), fB = fz(t, [[34, "content"], [37.84, "smirk"]]);
  // convoy A: 3 pairs ahead of the wagon (front = -x); the wagoner rides the rear-LEFT (z > lane) horse
  const flipA = cz > LA;
  for (let p = 0; p < 3; p++) for (const side of [1, -1]) {
    const x = xa - 4.5 - p * 2.75, z = LA + side * 0.56, ph = (VA * t + p * 0.7 + (side > 0 ? 0 : 0.35)) / 0.95, fr = Math.floor(ph) % 2 ? "b" : "a";
    if (steep(x, z)) continue;
    const k = p === 0 && side > 0 ? `wagoner_ride_${fr}_${fA}` : `horse_${fr}`;
    out.push({ k, x, z, s: HS, flip: flipA, hop: 0.035 * Math.abs(Math.sin(ph * Math.PI)) });
  }
  // convoy B: 2 pairs ahead (front = +x); its left is z < lane
  const flipB = cz < LB;
  for (let p = 0; p < 2; p++) for (const side of [-1, 1]) {
    const x = xb + 4.5 + p * 2.75, z = LB + side * 0.56, ph = (VB * t + p * 0.6 + (side < 0 ? 0 : 0.4)) / 1.0, fr = Math.floor(ph) % 2 ? "b" : "a";
    if (steep(x, z)) continue;
    const k = p === 0 && side < 0 ? `wagoner_ride_${fr}_${fB}` : `horse_${fr}`;
    out.push({ k, x, z, s: HS, flip: flipB, hop: 0.04 * Math.abs(Math.sin(ph * Math.PI)) });
  }
  // the far wagon C (standing) with its team, and two riders on the crossing trail
  const cdx = Math.cos(0.15), cdz = -Math.sin(0.15);
  for (let p = 0; p < 2; p++) for (const side of [-1, 1]) out.push({ k: `horse_${(p + side) % 2 ? "a" : "b"}`, x: -2 + cdx * (4.5 + p * 2.75) - cdz * side * 0.56, z: -42 + cdz * (4.5 + p * 2.75) + cdx * side * 0.56, s: HS, flip: c.pos[2] < -42, shadow: false });
  for (let i = 0; i < 2; i++) { const s = (t - 34) * 2.2 + i * 5; out.push({ k: `wagoner_ride_${Math.floor(t * 3 + i) % 2 ? "a" : "b"}_content`, x: -14 + cdx * s - i * 2.2, z: -41 + cdz * s + i * 1.6, s: HS, flip: c.pos[2] < -42, shadow: false, hop: 0.04 * Math.abs(Math.sin(t * 6 + i)) }); }
  return out;
};

export const SETS: SetModule[] = [
  { name: "medieval", build: buildMedieval, shots: [
    // the establishing + "keep left" side wide stay sharp; the face-off gets a little depth of field
    { key: "knights", a: 28.16, tod: "dusk", cam: kCamF, cast: knightsCast, dof: 0, shadowR: 30, sunAz: 3.1, sunEl: 32, exposure: 1.06 },
    { key: "knights_close", a: 31.64, tod: "dusk", cam: kCamF, cast: knightsCast, dof: 0.8, shadowR: 22, sunAz: 3.1, sunEl: 32, exposure: 1.06,
      focus: (t: number) => [(kA(t) + kB(t)) / 2, 2.2, 0] },
  ] },
  { name: "prairie", build: buildPrairie, shots: [
    { key: "wagon", a: 34.0, tod: "golden", cam: camAt, cast: wagonCast, dof: 0.7, shadowR: 24, sunAz: 2.4,
      focus: (t: number) => [wA(t) - 4.5, 1.9, LA + 0.56] },
    { key: "wagon_wide", a: 36.32, tod: "golden", cam: camAt, cast: wagonCast, dof: 0, shadowR: 24, sunAz: 2.4 },
  ] },
];
void Bs; void lit; void ctex; void fit; void LAT; void panel; void rbox;
