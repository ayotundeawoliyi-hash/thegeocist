// The ice-wall short, the other places of the story, all built into the same golden world as the castle (sets/icewall.ts):
//   B  the frozen river and the lord's barn full of straw (x = 40)
//   C  the baron's camp with his own wall, frozen from plain river water: clear, slippery, no straw (x = -40)
//   D  a 1940s workshop where the same trick was tested with sawdust (z = 45)
//   plus the props the story needs at the castle: the battering ram, a torch, framed ice panels on sledges that the
//   baron marches up to the gate (they shatter like windows), the rock, and two demo blocks for the cracks.
import * as THREE from "three";
import { phMat } from "./winterTown";
import { ph } from "./phProps";
import { canvasTex, strawTex, fireMat, glowTex } from "./icewall";

export const BX = 40, CX = -40, DZ = 45;
const rnd = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const shadow = (o: THREE.Object3D) => { o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

/** clear river ice: no straw, a few white streaks and bubbles, very glossy */
function clearIceTex(seed: number) {
  return canvasTex(256, 128, (g) => {
    const r = rnd(seed); const gr = g.createLinearGradient(0, 0, 256, 128); gr.addColorStop(0, "#e4f7fd"); gr.addColorStop(1, "#b7e3f3"); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.globalAlpha = 0.6; g.strokeStyle = "#ffffff"; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); const y = r() * 128; g.moveTo(0, y); g.bezierCurveTo(80, y + (r() - 0.5) * 40, 170, y + (r() - 0.5) * 40, 256, y + (r() - 0.5) * 30); g.stroke(); }
    g.globalAlpha = 0.5; g.fillStyle = "#ffffff"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(r() * 256, r() * 128, 1 + r() * 2.5, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  });
}
export const clearIceMat = (seed: number, opacity = 0.82) => new THREE.MeshPhysicalMaterial({ map: clearIceTex(seed), roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
  envMapIntensity: 2.2, emissive: new THREE.Color("#5fb4dc"), emissiveIntensity: 0.1, transparent: opacity < 1, opacity });

/** the frozen river: long glossy ice with snowy banks */
function riverTex() {
  return canvasTex(1024, 256, (g) => {
    const r = rnd(41); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#bfe6f4"); gr.addColorStop(0.5, "#dff4fb"); gr.addColorStop(1, "#a9d9ee"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = r() * 1024, y = r() * 256, l = 40 + r() * 160; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 20); g.stroke(); }
    g.strokeStyle = "rgba(90,150,190,0.35)"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { let x = r() * 1024, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += 20 + r() * 40; y += (r() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
  });
}

function snowMat() { return new THREE.MeshStandardMaterial({ color: "#fff6ec", roughness: 0.85, emissive: new THREE.Color("#ffe8cc"), emissiveIntensity: 0.08 }); }

/** a snowy pine: stacked cones, snow caps */
function pine(R: THREE.Group, x: number, z: number, h: number, snow: THREE.Material, green: THREE.Material, trunk: THREE.Material) {
  const T = new THREE.Group(); T.position.set(x, 0, z); R.add(T);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * h / 4, 0.16 * h / 4, h * 0.25, 8), trunk); tr.position.y = h * 0.12; T.add(tr);
  for (let k = 0; k < 3; k++) { const rr = (1.3 - k * 0.32) * h / 4, hh = h * 0.42, y = h * (0.25 + k * 0.22);
    const c = new THREE.Mesh(new THREE.ConeGeometry(rr, hh, 16), green); c.position.y = y + hh / 2; T.add(c);
    const s = new THREE.Mesh(new THREE.ConeGeometry(rr * 0.72, hh * 0.45, 16), snow); s.position.y = y + hh * 0.78; T.add(s); }
  return shadow(T);
}

/** stencil text on a wooden crate face or sign */
function signTex(text: string, sub: string, bg: string, fg: string) {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 256); const r = rnd(text.length * 13);
    for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.04)"; g.fillRect(r() * 512, r() * 256, 3, 1); }
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 96px Inter, 'DejaVu Sans', sans-serif"; g.fillText(text, 256, sub ? 104 : 128);
    if (sub) { g.font = "700 44px Inter, 'DejaVu Sans', sans-serif"; g.fillText(sub, 256, 192); }
  });
}

export type Shards = { g: THREE.Group; parts: { m: THREE.Mesh; p0: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3 }[] };
/** a framed ice panel on a sledge: the frame and sledge stay, the clear pane is swapped for flying shards when it breaks */
function panel(R: THREE.Group, x: number, z: number, seed: number, wood: THREE.Material) {
  const P = new THREE.Group(); P.position.set(x, 0, z); R.add(P);
  const W = 1.2, H = 1.05, FW = 0.08, Y0 = 0.22;
  const sled = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.1, 0.9), wood); sled.position.y = 0.12; P.add(sled);
  for (const sx of [-1, 1]) { const run = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.1), wood); run.position.set(sx * (W / 2 + 0.05), 0.04, 0); P.add(run); }
  for (const [w, h, px, py] of [[W + FW * 2, FW, 0, Y0 + H + FW / 2], [W + FW * 2, FW, 0, Y0 - FW / 2 + 0.06], [FW, H, -W / 2 - FW / 2, Y0 + H / 2], [FW, H, W / 2 + FW / 2, Y0 + H / 2]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), wood); b.position.set(px, py, 0); P.add(b); }
  for (const sx of [-1, 1]) { const brace = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.75), wood); brace.position.set(sx * (W / 2 + 0.04), 0.5, 0.3); brace.rotation.x = -0.75; P.add(brace); }
  const mat = clearIceMat(seed, 0.72);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.12), mat); pane.position.y = Y0 + H / 2; P.add(pane);
  // shards: a jittered grid of triangles over the pane, each a thin prism
  const r = rnd(seed * 7 + 3), S: Shards = { g: new THREE.Group(), parts: [] }; S.g.visible = false; P.add(S.g);
  const NX = 5, NY = 5, pts: THREE.Vector2[][] = [];
  for (let j = 0; j <= NY; j++) { pts.push([]); for (let i = 0; i <= NX; i++) { const ex = i === 0 || i === NX, ey = j === 0 || j === NY;
    pts[j].push(new THREE.Vector2(-W / 2 + (i / NX) * W + (ex ? 0 : (r() - 0.5) * 0.18), (j / NY) * H + (ey ? 0 : (r() - 0.5) * 0.18))); } }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
    for (const tri of (r() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]])) {
      const cx = (tri[0].x + tri[1].x + tri[2].x) / 3, cy = (tri[0].y + tri[1].y + tri[2].y) / 3;
      const sh = new THREE.Shape(tri.map((p) => new THREE.Vector2(p.x - cx, p.y - cy)));
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04), mat); m.castShadow = true;
      const p0 = new THREE.Vector3(cx, Y0 + cy, 0); m.position.copy(p0); S.g.add(m);
      const out = new THREE.Vector3(cx * 1.6, (cy - H / 2) * 0.8 + 1.2, 2.2 + r() * 1.6).multiplyScalar(0.9 + r() * 0.6);
      S.parts.push({ m, p0, v: out, w: new THREE.Vector3((r() - 0.5) * 16, (r() - 0.5) * 16, (r() - 0.5) * 16) }); } }
  shadow(P); pane.castShadow = true;
  return { P, pane, S };
}
/** shards fly out from the pane and bounce to rest on the sand (u = seconds since the hit) */
export function shatter(S: Shards, pane: THREE.Mesh, u: number) {
  if (u < 0) { S.g.visible = false; pane.visible = true; return; }
  S.g.visible = true; pane.visible = false;
  for (const p of S.parts) {
    const t = Math.min(u, 1.4), y = p.p0.y + p.v.y * t - 4.9 * t * t, land = y < 0.03;
    const tl = land ? (p.v.y + Math.sqrt(p.v.y * p.v.y + 19.6 * p.p0.y)) / 9.8 : t, slide = land ? Math.min(0.3, (t - tl) * 0.4) : 0;
    p.m.position.set(p.p0.x + p.v.x * (tl + slide), land ? 0.03 : y, p.p0.z + p.v.z * (tl + slide));
    const k = land ? tl : t; p.m.rotation.set(p.w.x * k, p.w.y * k, p.w.z * k); if (land) p.m.rotation.x = Math.PI / 2 + p.w.x * 0.02;
  }
}

/** an animated crack across a block face: a jagged polyline of thin white-blue quads, revealed tip by tip */
export type Crack = { g: THREE.Group; segs: THREE.Mesh[] };
function crack(parent: THREE.Object3D, pts: [number, number][], z: number, w = 0.014) {
  const g = new THREE.Group(); parent.add(g); const segs: THREE.Mesh[] = [];
  const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, depthWrite: false }), dark = new THREE.MeshBasicMaterial({ color: "#3f6f8e", transparent: true, opacity: 0.6, depthWrite: false });
  for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    const s = new THREE.Group(); s.position.set(x0, y0, z); s.rotation.z = a; g.add(s);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(L, w).translate(L / 2, 0, 0.001), mat); s.add(q);
    const q2 = new THREE.Mesh(new THREE.PlaneGeometry(L, w * 2.6).translate(L / 2, -w * 0.6, 0), dark); s.add(q2);
    segs.push(s as unknown as THREE.Mesh); }
  return { g, segs };
}
export function showCrack(C: Crack, k: number) { const n = C.segs.length * Math.max(0, Math.min(1, k)); C.segs.forEach((s, i) => { s.visible = i < n; s.scale.x = i < n ? Math.min(1, n - i) : 0.0001; }); }
const jag = (x0: number, y0: number, x1: number, y1: number, n: number, amp: number, seed: number): [number, number][] => {
  const r = rnd(seed), o: [number, number][] = []; for (let i = 0; i <= n; i++) { const k = i / n; o.push([x0 + (x1 - x0) * k + (i && i < n ? (r() - 0.5) * amp : 0), y0 + (y1 - y0) * k + (i && i < n ? (r() - 0.5) * amp : 0)]); } return o; };

export type Stages = ReturnType<typeof buildStages>;
export function buildStages(R: THREE.Group, iceMats: THREE.Material[]) {
  const wood = phMat("dark_wooden_planks", 1.0, { color: "#d49a62", rough: 0.8 });
  const darkWood = phMat("dark_wooden_planks", 1.0, { color: "#9a6a42", rough: 0.85 });
  const iron = new THREE.MeshStandardMaterial({ color: "#2e2c30", roughness: 0.55, metalness: 0.6 });
  const straw = new THREE.MeshStandardMaterial({ map: strawTex(), roughness: 0.9 });
  const snow = snowMat(), green = new THREE.MeshStandardMaterial({ color: "#3f6b45", roughness: 0.9 }), trunk = new THREE.MeshStandardMaterial({ color: "#6b4426", roughness: 0.9 });
  const water = new THREE.MeshPhysicalMaterial({ color: "#3d86b3", roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5 });

  // ---------------- B: the frozen river and the barn ----------------
  const B = new THREE.Group(); B.position.set(BX, 0, 0); R.add(B);
  { const rt = riverTex(); rt.wrapS = THREE.RepeatWrapping; rt.repeat.set(3, 1);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(44, 3.2), new THREE.MeshPhysicalMaterial({ map: rt, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2 }));
    river.rotation.x = -Math.PI / 2; river.position.set(0, 0.012, -2.6); river.receiveShadow = true; B.add(river);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), water); hole.rotation.x = -Math.PI / 2; hole.position.set(-0.8, 0.016, -1.7); B.add(hole);
    const holeRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.05, 8, 32), snow); holeRim.rotation.x = -Math.PI / 2; holeRim.position.set(-0.8, 0.02, -1.7); B.add(holeRim);
    for (let i = 0; i < 30; i++) for (const side of [-1, 1]) { const x = -22 + i * 1.5 + Math.sin(i * 3.7) * 0.3, s = 0.9 + Math.sin(i * 1.9 + side) * 0.3;
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), snow); m.scale.set(s, 0.07, 0.4); m.position.set(x, 0, -2.6 + side * 1.7); m.receiveShadow = true; B.add(m); } }
  // barn: red plank walls, gable roof, big door, hay loft spilling straw
  const barn = new THREE.Group(); barn.position.set(3.2, 0, -8.5); B.add(barn);
  { const red = phMat("dark_wooden_planks", 1.0, { color: "#ff5a48", bright: 1.6, rough: 0.8, rx: 3, ry: 2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(5, 3.2, 4), red); body.position.y = 1.6; barn.add(body);
    const gab = new THREE.Shape(); gab.moveTo(-2.5, 0); gab.lineTo(2.5, 0); gab.lineTo(0, 1.8); gab.closePath();
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gab, { depth: 4, bevelEnabled: false }), red); gable.position.set(0, 3.2, -2); barn.add(gable);
    const roofM = phMat("roof_slates_02", 1, { color: "#7a4a36", rx: 3, ry: 2 });
    for (const s of [-1, 1]) { const rf = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 4.5), roofM); rf.position.set(s * 1.3, 4.1, 0); rf.rotation.z = -s * 0.62; barn.add(rf);
      const sn = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 4.5), snow); sn.position.set(s * 1.33, 4.2, 0); sn.rotation.z = -s * 0.62; barn.add(sn); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.06), darkWood); door.position.set(0, 1.1, 2.02); barn.add(door);
    for (const [a, b] of [[0.62, 0.62], [-0.62, 0.62]]) { const x = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 0.04), new THREE.MeshStandardMaterial({ color: "#f2e6cf" })); x.position.set(0, 1.1, 2.06); x.rotation.z = a * b; barn.add(x); }
    const loft = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.06), new THREE.MeshBasicMaterial({ color: "#2a1a10" })); loft.position.set(0, 3.7, 2.02); barn.add(loft);
    const spill = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8), straw); spill.scale.set(1.0, 0.35, 0.4); spill.position.set(0, 3.38, 2.1); barn.add(spill);
    shadow(barn); }
  // straw bales stacked by the barn, a straw heap and a pitchfork by the buckets
  for (const [x, y, z, ry] of [[-0.9, 0.3, -6.6, 0.1], [0.3, 0.3, -6.4, -0.08], [-0.3, 0.9, -6.5, 0.05], [6.4, 0.3, -7.2, 0.3], [6.2, 0.9, -7.3, 0.2], [-1.8, 0.3, -7.6, 0.4]] as [number, number, number, number][]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.62), straw); b.position.set(x, y, z); b.rotation.y = ry; shadow(b); B.add(b);
    for (const s of [-0.28, 0.28]) { const tw = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.64), new THREE.MeshStandardMaterial({ color: "#8a6a3a" })); tw.position.set(x + s * Math.cos(ry), y, z - s * Math.sin(ry)); tw.rotation.y = ry; B.add(tw); } }
  const heap = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 12), straw); heap.scale.set(1.1, 0.5, 0.8); heap.position.set(1.7, 0, 0.1); shadow(heap); B.add(heap);
  // the bucket line on the near bank (the farmer stuffs straw into each one); water inside, straw sticking out of the filled ones
  const BUCKETS: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) { const G = new THREE.Group(); G.position.set(-1.4 + i * 0.62, 0, -0.35 + Math.sin(i * 2.1) * 0.06); B.add(G);
    ph(G, "wooden_bucket_01", 0, 0, 0, { s: 1.5, ry: i * 1.3 });
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), water); w.rotation.x = -Math.PI / 2; w.position.y = 0.3; G.add(w);
    const tuft = new THREE.Group(); G.add(tuft); const r = rnd(i + 5);
    for (let k = 0; k < 9; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), new THREE.MeshStandardMaterial({ color: k % 2 ? "#e8c66a" : "#c9a04a" }));
      s.position.set((r() - 0.5) * 0.16, 0.36, (r() - 0.5) * 0.16); s.rotation.set((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9); tuft.add(s); }
    G.userData.tuft = tuft; BUCKETS.push(G); }
  // a handful of straw in the farmer's hand
  const handStraw = new THREE.Group(); { const r = rnd(77); for (let k = 0; k < 14; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.26, 4), new THREE.MeshStandardMaterial({ color: k % 2 ? "#ecc96c" : "#c79c46" }));
    s.rotation.set((r() - 0.5) * 0.6, 0, Math.PI / 2 + (r() - 0.5) * 0.7); s.position.set((r() - 0.5) * 0.04, (r() - 0.5) * 0.04, (r() - 0.5) * 0.04); handStraw.add(s); } }
  // pines, a fence, the snowy hedge the spies hide behind
  for (let i = 0; i < 18; i++) { const x = -18 + i * 2.2 + Math.sin(i * 5.1) * 0.8, z = -11 - (i % 3) * 2.2 - Math.sin(i * 2.3) * 1.2; if (Math.abs(x - 3.2) < 3.6 && z > -13) continue; pine(B, x, z, 3.6 + (i % 4) * 0.7, snow, green, trunk); }
  for (const [x, z, h] of [[-9, 2.5, 3.4], [-11, -0.5, 4.2], [9.5, 1.8, 3.8], [11.5, -1, 4.6]] as [number, number, number][]) pine(B, x, z, h, snow, green, trunk);
  for (let i = 0; i < 9; i++) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), wood); post.position.set(-6 + i * 1.3, 0.45, -5.2); shadow(post); B.add(post); }
  for (const y of [0.4, 0.75]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.06, 0.05), wood); rail.position.set(-0.8, y, -5.2); shadow(rail); B.add(rail); }
  const hedge = new THREE.Group(); hedge.position.set(-6.2, 0, 1.6); B.add(hedge);
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), green); m.position.set(-1 + k * 0.5, 0.45 + Math.sin(k * 2) * 0.08, Math.sin(k * 3) * 0.12); m.scale.set(1, 0.85, 0.8); hedge.add(m);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), snow); s.position.set(-1 + k * 0.5, 0.82 + Math.sin(k * 2) * 0.08, Math.sin(k * 3) * 0.12); s.scale.set(1, 0.4, 0.8); hedge.add(s); }
  shadow(hedge);

  // ---------------- C: the baron's camp and his slippery wall ----------------
  const C = new THREE.Group(); C.position.set(CX, 0, 0); R.add(C);
  const cMats = [0, 1, 2].map((k) => clearIceMat(91 + k * 17, 0.86));
  const CW = 1.05, CH = 0.42, CROWS = 6;
  for (let row = 0; row < CROWS; row++) for (let i = -4; i <= 4; i++) { const x = i * CW + (row % 2) * CW / 2;
    const blk = new THREE.Mesh(new THREE.BoxGeometry(CW - 0.03, CH - 0.02, 1.4), cMats[(i + row + 9) % 3]); blk.position.set(x, CH / 2 + row * CH, -3); blk.castShadow = blk.receiveShadow = true; C.add(blk); }
  const cTop = CROWS * CH; // 2.52
  const ladder = new THREE.Group(); ladder.position.set(3.2, 0, -2.0); ladder.rotation.x = -0.32; C.add(ladder);
  for (const sx of [-0.25, 0.25]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.9, 0.06), wood); rail.position.set(sx, 1.45, 0); ladder.add(rail); }
  for (let k = 0; k < 8; k++) { const rung = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.05), wood); rung.position.set(0, 0.25 + k * 0.34, 0); ladder.add(rung); }
  shadow(ladder);
  // striped tents with pennants
  const stripe = canvasTex(512, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#efe2c4" : "#b3262c"; g.fillRect(i * 64, 0, 64, 128); } });
  stripe.wrapS = THREE.RepeatWrapping; const tentM = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.85, side: THREE.DoubleSide });
  for (const [x, z, s] of [[-4.5, -8.5, 1.2], [0.5, -10, 1.4], [5.5, -8, 1.1]] as [number, number, number][]) {
    const T = new THREE.Group(); T.position.set(x, 0, z); T.scale.setScalar(s); C.add(T);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.4, 24, 1, true), tentM); wall.position.y = 0.7; T.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.5, 24), tentM); roof.position.y = 2.15; T.add(roof);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), iron); pole.position.y = 3.2; T.add(pole);
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshStandardMaterial({ color: "#b3262c", side: THREE.DoubleSide })); pen.position.set(0.3, 3.4, 0); T.add(pen);
    const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.1), new THREE.MeshBasicMaterial({ color: "#2a1410" })); flap.position.set(0, 0.55, 1.41); T.add(flap);
    shadow(T); }
  for (let i = 0; i < 10; i++) { const a = i * 0.7; pine(C, -14 + i * 3.1 + Math.sin(a) * 0.7, -14 - (i % 3) * 1.8, 3.8 + (i % 3) * 0.8, snow, green, trunk); }
  for (const [x, z, h] of [[-9, 1, 4], [9.5, -0.5, 4.4]] as [number, number, number][]) pine(C, x, z, h, snow, green, trunk);
  for (let i = 0; i < 3; i++) ph(C, "wooden_bucket_01", -2.6 + i * 0.5, 0, -1.6 + (i % 2) * 0.3, { s: 1.4, ry: i });
  ph(C, "Barrel_01", -3.6, 0, -1.9, { s: 0.85 });
  // the giant block that cracks on the first hit
  const bigBlock = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.3), clearIceMat(133, 0.9)); bigBlock.position.set(4.6, 0.65, 0.6); bigBlock.castShadow = bigBlock.receiveShadow = true; C.add(bigBlock);
  const bigCrack = crack(bigBlock, jag(-0.75, 0.55, 0.8, -0.6, 9, 0.22, 5), 0.652, 0.02);
  const bigCrack2 = crack(bigBlock, jag(-0.1, 0.62, 0.25, -0.62, 7, 0.2, 9), 0.652, 0.016);
  // a moon for the colder night (only seen in the night shot)
  const moon = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), new THREE.MeshBasicMaterial({ color: "#fff4d8", fog: false })); moon.position.set(-6, 9, -30); moon.visible = false; C.add(moon);

  // ---------------- D: the 1940s workshop ----------------
  const D = new THREE.Group(); D.position.set(0, 0, DZ); R.add(D);
  { const plank = phMat("dark_wooden_planks", 1.0, { color: "#b9a58a", rough: 0.85, rx: 4, ry: 2 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), phMat("dark_wooden_planks", 1.0, { color: "#8a6a4a", rx: 4, ry: 4 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.006; floor.receiveShadow = true; D.add(floor);
    const back = new THREE.Mesh(new THREE.BoxGeometry(8, 3.4, 0.15), plank); back.position.set(0, 1.7, -3); D.add(back);
    for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.4, 6), plank); side.position.set(sx * 4, 1.7, 0); D.add(side); }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ color: "#cfe3f0" })); win.position.set(-2.2, 2.0, -2.92); D.add(win);
    for (const [w, h, x, y] of [[1.7, 0.07, -2.2, 2.5], [1.7, 0.07, -2.2, 1.5], [0.07, 1.0, -3.04, 2.0], [0.07, 1.0, -1.36, 2.0], [0.05, 1.0, -2.2, 2.0]] as [number, number, number, number][]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), darkWood); f.position.set(x, y, -2.9); D.add(f); }
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshStandardMaterial({ map: signTex("1943", "TOP SECRET", "#e8dcc0", "#7a1c1c") })); poster.position.set(1.4, 2.15, -2.91); D.add(poster);
    const bench = new THREE.Group(); bench.position.set(0.2, 0, -1.2); D.add(bench);
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 1.0), darkWood); top.position.y = 0.9; bench.add(top);
    for (const [x, z] of [[-1.35, -0.4], [1.35, -0.4], [-1.35, 0.4], [1.35, 0.4]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), darkWood); leg.position.set(x, 0.45, z); bench.add(leg); }
    const lampC = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.25, 20, 1, true), new THREE.MeshStandardMaterial({ color: "#2f4a3a", side: THREE.DoubleSide, metalness: 0.3, roughness: 0.5 })); lampC.position.set(0.2, 2.6, -1.2); D.add(lampC);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff2c0" })); bulb.position.set(0.2, 2.5, -1.2); D.add(bulb);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 4), iron); cord.position.set(0.2, 3.1, -1.2); D.add(cord);
    const pl = new THREE.PointLight("#ffd9a0", 6, 8, 1.6); pl.position.set(0.2, 2.35, -1.2); D.add(pl);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.7), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: signTex("PYKRETE", "ICE + SAWDUST", "#c9a26a", "#2a1c12") }), wood]);
    crate.position.set(2.5, 0.35, -1.6); D.add(crate);
    const sacks = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 10), new THREE.MeshStandardMaterial({ color: "#cdb48a", roughness: 0.95 })); sacks.scale.set(1, 1.2, 0.8); sacks.position.set(-2.6, 0.4, -2.2); D.add(sacks);
    const sackT = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: signTex("SAWDUST", "", "#cdb48a", "#3a2a1a"), transparent: true })); sackT.position.set(-2.6, 0.45, -1.91); D.add(sackT);
    shadow(D); win.castShadow = false; }
  const pykMat = new THREE.MeshPhysicalMaterial({ map: canvasTex(256, 256, (g) => { const r = rnd(61); g.fillStyle = "#d8dccd"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "#b08a52" : "#c9a46c"; g.globalAlpha = 0.55; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2); } g.globalAlpha = 1; }),
    roughness: 0.25, clearcoat: 0.8, envMapIntensity: 1.2 });
  const pyk = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.5), pykMat); pyk.position.set(0.4, 1.2, -1.15); pyk.castShadow = true; D.add(pyk);
  // the engineer's hammer
  const hammer = new THREE.Group();
  { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 8), wood); h.position.y = 0.0; hammer.add(h);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), iron); hd.position.y = 0.21; hammer.add(hd); shadow(hammer); }

  // ---------------- props at the castle (stage A) ----------------
  const A = new THREE.Group(); R.add(A);
  // the battering ram: a bark log with iron bands; two halves that split apart
  const ram = new THREE.Group(); A.add(ram);
  // painted bark: warm brown with long dark fissures along the log, light ridges, a few knots (u = round, v = along)
  const barkT = canvasTex(512, 512, (g) => { let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    g.fillStyle = "#9c6a3c"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) { const x = r() * 512, w = 2 + r() * 6, dark = r() < 0.6; g.strokeStyle = dark ? `rgba(60,34,18,${0.35 + r() * 0.4})` : `rgba(214,160,104,${0.25 + r() * 0.3})`; g.lineWidth = w;
      g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * 0.02 + i) * 6 + (r() - 0.5) * 4, y); g.stroke(); }
    for (let i = 0; i < 6; i++) { const x = r() * 512, y = r() * 512; g.fillStyle = "rgba(58,32,16,0.8)"; g.beginPath(); g.ellipse(x, y, 10 + r() * 8, 16 + r() * 8, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(220,170,110,0.5)"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 16, 24, 0, 0, 7); g.stroke(); } });
  barkT.wrapS = barkT.wrapT = THREE.RepeatWrapping; barkT.repeat.set(1, 2);
  const ringsT = canvasTex(256, 256, (g) => { g.fillStyle = "#e2b47a"; g.fillRect(0, 0, 256, 256);
    for (let k = 1; k < 12; k++) { g.strokeStyle = `rgba(150,96,50,${0.35 + (k % 3) * 0.15})`; g.lineWidth = 2 + (k % 2) * 2; g.beginPath(); g.arc(128 + Math.sin(k) * 3, 128, k * 10.5, 0, 7); g.stroke(); }
    g.strokeStyle = "#5a3518"; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.stroke(); });
  const bark = new THREE.MeshStandardMaterial({ map: barkT, roughness: 0.85, metalness: 0 }), rings = new THREE.MeshStandardMaterial({ map: ringsT, roughness: 0.8 });
  const rope = new THREE.MeshStandardMaterial({ color: "#c9a56a", roughness: 0.9 }), rivet = new THREE.MeshStandardMaterial({ color: "#2c2c30", roughness: 0.4, metalness: 0.8 });
  const halves = [0, 1].map((k) => { const H = new THREE.Group(); ram.add(H); const L = 1.3;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.165, L, 20), [bark, rings, rings]); log.rotation.z = Math.PI / 2; log.position.x = (k ? 1 : -1) * L / 2; H.add(log);
    for (const bx of k ? [L - 0.18, L - 0.5] : [-(L - 0.22), -0.5]) {   // iron bands with rivets
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.06, 20), iron); band.rotation.z = Math.PI / 2; band.position.x = bx; H.add(band);
      for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2, rv = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), rivet); rv.position.set(bx, Math.cos(a) * 0.175, Math.sin(a) * 0.175); H.add(rv); } }
    const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.1, 8), [bark, rings, rings]); stub.position.set((k ? 1 : -1) * 0.75, 0.17, -0.04); stub.rotation.z = (k ? -1 : 1) * 0.3; H.add(stub);   // branch stub
    const jagT = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 9), rings); jagT.rotation.z = k ? Math.PI / 2 : -Math.PI / 2; jagT.position.x = (k ? 1 : -1) * 0.02; H.add(jagT);
    if (!k) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.175, 0.16, 20), iron); cap.rotation.z = Math.PI / 2; cap.position.x = -L - 0.08; H.add(cap);   // iron ram head
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), iron); nose.position.x = -L - 0.16; H.add(nose); }
    return shadow(H) as THREE.Group; });
  for (const gx of [-0.75, -0.45, 0.55, 0.85]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 18), rope); loop.position.set(gx, -0.13, 0.1); loop.rotation.y = Math.PI / 2; loop.rotation.x = 0.5; halves[gx < 0 ? 0 : 1].add(loop); shadow(loop); }   // rope handles
  const ramGrips = [0, 1, 2, 3].map(() => { const o = new THREE.Object3D(); ram.add(o); return o; });
  ramGrips[0].position.set(-0.75, 0, 0.17); ramGrips[1].position.set(-0.45, 0, 0.17); ramGrips[2].position.set(0.55, 0, 0.17); ramGrips[3].position.set(0.85, 0, 0.17);
  // a hand torch
  const torch = new THREE.Group(); A.add(torch);
  const torchFire = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), fireMat(5.5));
  { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.55, 8), wood); st.position.y = -0.1; torch.add(st);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.1, 12), new THREE.MeshStandardMaterial({ color: "#3a2416" })); hd.position.y = 0.2; torch.add(hd);
    torchFire.scale.set(0.16, 0.3, 1); torchFire.position.y = 0.22; torchFire.renderOrder = 5; torchFire.frustumCulled = false; torch.add(torchFire);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: "#ff9a40", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.scale.set(0.45, 0.45, 1); glow.position.y = 0.32; glow.material.opacity = 0.3; torch.add(glow);
    const pl = new THREE.PointLight("#ffb060", 1.4, 3, 2); pl.position.y = 0.45; torch.add(pl); shadow(torch); }
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshPhysicalMaterial({ color: "#d8f2ff", roughness: 0.02, clearcoat: 1, transmission: 0, envMapIntensity: 2 })); drip.scale.set(1, 1.4, 1); A.add(drip);
  // the framed ice panels on sledges (built in front of the lord's wall; animation moves them in from the field)
  const PANELS = [-1.75, 0, 1.75].map((x, k) => panel(A, x, 1.0, 201 + k * 13, wood));
  const rock = new THREE.Group(); A.add(rock); ph(rock, "stone_01", 0, 0, 0, { s: 0.55 });
  // demo blocks for the explanation: plain ice and straw ice, side by side on a plank, away to the right of the castle
  const demo = new THREE.Group(); demo.position.set(10, 0, 5); A.add(demo);
  const plk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.2), wood); plk.position.y = 0.3; demo.add(plk);
  for (const x of [-1.5, 1.5]) for (const z of [-0.45, 0.45]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), wood); l.position.set(x, 0.15, z); demo.add(l); }
  const plainB = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.7), clearIceMat(301, 0.9)); plainB.position.set(-0.85, 0.81, 0); demo.add(plainB);
  const strawB = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.7), iceMats[1]); strawB.position.set(0.85, 0.81, 0); demo.add(strawB);
  shadow(demo);
  const plainCrack = crack(plainB, jag(-0.58, 0.4, 0.6, -0.42, 10, 0.12, 21), 0.352, 0.012);
  const strawCrack = crack(strawB, jag(-0.58, 0.32, -0.05, 0.02, 6, 0.08, 33), 0.352, 0.012);
  // the straw strand that stops it, standing out bold where the crack ends
  const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), new THREE.MeshStandardMaterial({ color: "#f2c14a", emissive: new THREE.Color("#a87a1c"), emissiveIntensity: 0.4 }));
  stopper.position.set(0.0, 0.0, 0.354); stopper.rotation.z = 0.5; strawB.add(stopper);

  return { B, C, D, A, BUCKETS, handStraw, cTop, ladder, bigBlock, bigCrack, bigCrack2, moon, pyk, hammer, ram, halves, ramGrips, torch, torchFire, drip,
    PANELS, rock, demo, plainB, strawB, plainCrack, strawCrack, stopper, heap, hedge };
}
