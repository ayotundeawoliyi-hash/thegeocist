// "Why He Dumped 96 Million Balls Into a Lake": one sunny desert world. The hero reservoir (origin) slowly covered by
// black balls tipped from dump trucks, the rival's shiny treatment plant + open lake (x = 140), a desert city skyline,
// dunes, rocks, a site office, the newspaper cartoon board and a hidden TheGeocist sign by the reservoir gate.
import * as THREE from "three";
import { ctex, txt, mat, mesh, box, rng, TAU, geoSign, glow } from "../apple/lib";
import { SKY } from "../apple/sets";

// ---------------- textures ----------------
const sandTex = () => { const t = ctex("bl_sand", 1024, 1024, (g, r) => {
  g.fillStyle = "#e0b27a"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 14) { g.strokeStyle = r() < 0.5 ? "rgba(160,100,50,0.14)" : "rgba(255,236,196,0.16)"; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + Math.sin(x * 0.018 + y * 0.7) * 4); g.stroke(); }
  for (let i = 0; i < 16000; i++) { g.fillStyle = r() < 0.5 ? "rgba(140,90,45,0.2)" : "rgba(255,240,200,0.22)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  for (let i = 0; i < 320; i++) { g.fillStyle = ["#5e4236", "#33292c", "#8a6a50", "#c9833a", "#a8a2a0"][i % 5]; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 2 + r() * 6, 1.5 + r() * 4, r() * 3, 0, TAU); g.fill(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); return t; };
const concTex = () => { const t = ctex("bl_conc", 512, 512, (g, r) => {
  g.fillStyle = "#cfc6b8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,80,70" : "255,255,250"},${r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 3, 3); }
  g.strokeStyle = "rgba(80,70,60,0.35)"; g.lineWidth = 3; for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const winTex = (c: string, seed: number) => ctex("bl_win" + c + seed, 128, 256, (g, r) => {
  g.fillStyle = c; g.fillRect(0, 0, 128, 256);
  for (let y = 12; y < 250; y += 22) for (let x = 10; x < 120; x += 20) { g.fillStyle = r() < 0.25 ? "#ffe7a8" : "#4c6a8a"; g.fillRect(x, y, 12, 14); }
});
export const signTex = (key: string, lines: string[], bg: string, fg: string, w = 1024, h = 384, accent = "#e1261c") => ctex("bl_sg_" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = "#1d1d24"; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = accent; g.fillRect(16, h - 46, w - 32, 30);
  lines.forEach((s, i) => txt(g, s, w / 2, (h - 40) * (i + 0.5) / lines.length + 6, Math.min(120, (h - 70) / lines.length * 0.78), fg, { w: 900 }));
});

// ---------------- props ----------------
const SAND = () => mat("#e0b27a", 0.95, 0, {}, "sand");
export const BALLR = 0.3;
const ballGeo = new THREE.SphereGeometry(BALLR, 14, 10);
export const ballMat = () => mat("#141418", 0.22, 0.1, {}, "ball");

const rock = (p: THREE.Object3D, x: number, z: number, s: number, seed: number) => {
  const r = rng(seed), g = new THREE.IcosahedronGeometry(1, 0); const c = ["#6b4c3c", "#3a3034", "#9a7a5e", "#b98a52"][seed % 4];
  const o = mesh(g, mat(c, 0.9, 0, { flatShading: true }, "flat"), x, s * 0.25, z, p); o.scale.set(s * (0.8 + r() * 0.6), s * 0.5, s * (0.7 + r() * 0.5)); o.rotation.set(r(), r() * 3, r()); return o;
};
const palm = (p: THREE.Object3D, x: number, z: number, s = 1) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  for (let i = 0; i < 6; i++) { const seg = mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.0, 8), mat("#8a6440", 0.85), 0.05 * i * i * 0.3, 0.5 + i * 0.95, 0, g); seg.rotation.z = -0.04 * i; }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, l = mesh(new THREE.ConeGeometry(0.35, 3.2, 4).rotateX(Math.PI / 2).translate(0, 0, 1.6), mat(i % 2 ? "#3f8a3a" : "#4fa043", 0.7, 0, { flatShading: true }, "flat"), 0.5, 6.1, 0, g); l.rotation.set(0.5, a, 0); l.scale.set(1, 0.25, 1); }
  return g;
};
const dune = (p: THREE.Object3D, x: number, z: number, sx: number, sy: number, sz: number, ry = 0) => { const o = mesh(new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2), SAND(), x, 0, z, p); o.scale.set(sx, sy, sz); o.rotation.y = ry; o.userData.noInk = true; return o; };

/** a yellow dump truck with a tipping bed full of black balls; returns the bed hinge */
const truck = (p: THREE.Object3D, x: number, z: number, ry: number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const Y = mat("#f2b51c", 0.4), D = mat("#2a2a30", 0.6), Gl = mat("#9fd2f0", 0.1, 0.2);
  box(g, 2.6, 0.5, 7.2, D, 0, 0.9, 0, 0.08);
  box(g, 2.5, 2.0, 2.0, Y, 0, 2.1, 2.6, 0.25); box(g, 2.2, 0.8, 0.1, Gl, 0, 2.5, 3.62, 0.04);
  for (const sx of [-1.2, 1.2]) for (const sz of [2.4, -1.2, -2.6]) { const w = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 18).rotateZ(Math.PI / 2), D, sx, 0.62, sz, g); w.userData.noInk = false; mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.52, 12).rotateZ(Math.PI / 2), mat("#c8c8cc", 0.3, 0.6), sx, 0.62, sz, g); }
  const hinge = new THREE.Group(); hinge.position.set(0, 1.25, -3.4); g.add(hinge);
  const bed = new THREE.Group(); bed.position.set(0, 0, 2.5); hinge.add(bed);
  box(bed, 2.7, 0.2, 5.0, Y, 0, 0.1, 0, 0.05); box(bed, 0.18, 1.6, 5.0, Y, -1.26, 0.9, 0, 0.05); box(bed, 0.18, 1.6, 5.0, Y, 1.26, 0.9, 0, 0.05); box(bed, 2.7, 1.9, 0.2, Y, 0, 1.0, 2.45, 0.05);
  const n = 90, im = new THREE.InstancedMesh(ballGeo, ballMat(), n), M = new THREE.Matrix4(), r = rng(7);
  for (let i = 0; i < n; i++) { M.makeTranslation((r() - 0.5) * 2.2, 0.5 + r() * 1.3, (r() - 0.5) * 4.4); im.setMatrixAt(i, M); }
  bed.add(im);
  return { g, hinge };
};

// ---------------- the hero reservoir (centre 0,0,0) ----------------
export const RW = 44, RD = 32, WL = -0.35; // width (x), depth (z), water level
export type World0 = {
  g: THREE.Group; water: THREE.Mesh; waterM: THREE.MeshStandardMaterial; balls: THREE.InstancedMesh; order: Float32Array; pos: Float32Array;
  trucks: { g: THREE.Group; hinge: THREE.Group }[]; stream: THREE.InstancedMesh; rival: { water: THREE.MeshStandardMaterial; ribbon: THREE.Mesh; sign: THREE.Mesh };
  car: THREE.Group; board: THREE.Mesh; drawBoard: (day: number, fails: number) => void;
};
export const buildWorld = (root: THREE.Object3D): World0 => {
  const g = new THREE.Group(); root.add(g); SKY(g, 1400, "day");
  const ground = mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: sandTex(), roughness: 0.95 }), 0, 0, 0, g); ground.castShadow = false;
  // hole for the reservoir: the ground is a plane, so the basin walls sit above it like a raised tank (toy look)
  const ct = concTex(); const CM = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.85 });
  const wallH = 0.9, ww = 1.2;
  box(g, RW + 2 * ww, wallH, ww, CM, 0, wallH / 2, RD / 2 + ww / 2, 0.08); box(g, RW + 2 * ww, wallH, ww, CM, 0, wallH / 2, -RD / 2 - ww / 2, 0.08);
  box(g, ww, wallH, RD, CM, RW / 2 + ww / 2, wallH / 2, 0, 0.08); box(g, ww, wallH, RD, CM, -RW / 2 - ww / 2, wallH / 2, 0, 0.08);
  const waterM = new THREE.MeshStandardMaterial({ color: "#2f9fc0", roughness: 0.08, metalness: 0.1, emissive: new THREE.Color("#0a3a50"), emissiveIntensity: 0.4 });
  const water = mesh(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), waterM, 0, wallH + WL, 0, g); water.castShadow = false;
  // railing on the near wall
  const rail = mat("#e8e8ec", 0.3, 0.6);
  for (let x = -RW / 2; x <= RW / 2; x += 2.2) mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), rail, x, wallH + 0.55, RD / 2 + ww * 0.8, g);
  mesh(new THREE.CylinderGeometry(0.06, 0.06, RW, 8).rotateZ(Math.PI / 2), rail, 0, wallH + 1.1, RD / 2 + ww * 0.8, g);
  // balls: hex packing on the water; order = when each one lands (spreading out from the trucks on the near side)
  const pts: number[] = [], ord: number[] = [], r = rng(11), dumps = [-12, 0, 12];
  for (let j = 0, z = -RD / 2 + BALLR; z < RD / 2 - BALLR; j++, z += BALLR * 1.73) for (let x = -RW / 2 + BALLR + (j % 2) * BALLR; x < RW / 2 - BALLR; x += BALLR * 2) {
    pts.push(x, wallH + WL + BALLR * 0.55, z); const d = Math.min(...dumps.map((dx) => Math.hypot(x - dx, (z - RD / 2) * 1.2))); ord.push(d + r() * 3.5);
  }
  const N = ord.length, idx = [...ord.keys()].sort((a, b) => ord[a] - ord[b]), order = new Float32Array(N); idx.forEach((k, i) => (order[k] = i / N));
  const balls = new THREE.InstancedMesh(ballGeo, ballMat(), N); balls.receiveShadow = true; balls.castShadow = false; balls.userData.noInk = true; g.add(balls);
  const pos = new Float32Array(pts);
  // trucks on the near side, backed up to the wall
  const trucks = dumps.map((x) => truck(g, x, RD / 2 + ww + 4.2, 0));
  const stream = new THREE.InstancedMesh(ballGeo, ballMat(), 180); stream.castShadow = true; g.add(stream);
  // gate, site office, hidden sign
  const off = new THREE.Group(); off.position.set(RW / 2 + 9, 0, RD / 2 + 4); off.rotation.y = -0.5; g.add(off);
  box(off, 7, 3, 3.2, mat("#f4f1ea", 0.6), 0, 1.6, 0, 0.1); box(off, 7.4, 0.25, 3.6, mat("#3a6aa8", 0.5), 0, 3.2, 0, 0.05);
  for (const x of [-2, 0.6]) box(off, 1.4, 1, 0.1, mat("#9fd2f0", 0.1, 0.2), x, 2, 1.62, 0.03);
  box(off, 1, 2.1, 0.1, mat("#3a6aa8", 0.5), 2.4, 1.15, 1.62, 0.03);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), new THREE.MeshStandardMaterial({ map: signTex("office", ["DESERT CITY WATER"], "#ffffff", "#1d3a6a", 1024, 256, "#2f9fc0") })); plate.position.set(-0.6, 2.75, 1.66); off.add(plate);
  const gs = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshStandardMaterial({ map: geoSign() })); gs.position.set(3.25, 1.9, 1.0); gs.rotation.y = Math.PI / 2; off.add(gs);
  // a day counter board by the reservoir: DAY / FAILED TESTS
  const cv = document.createElement("canvas"); cv.width = 768; cv.height = 512; const btex = new THREE.CanvasTexture(cv); btex.colorSpace = THREE.SRGBColorSpace;
  const bg = new THREE.Group(); bg.position.set(-RW / 2 - 5, 0, RD / 2 + 3); bg.rotation.y = 0.5; g.add(bg);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 8), mat("#1e6a5a", 0.5), -1.6, 2.2, 0, bg); mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 8), mat("#1e6a5a", 0.5), 1.6, 2.2, 0, bg);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.6), new THREE.MeshStandardMaterial({ map: btex, roughness: 0.6 })); board.position.set(0, 3.4, 0.14); bg.add(board);
  box(bg, 4.1, 2.8, 0.2, mat("#1e6a5a", 0.5), 0, 3.4, 0, 0.06);
  const drawBoard = (day: number, fails: number) => {
    const c = cv.getContext("2d")!; c.fillStyle = "#1e7a64"; c.fillRect(0, 0, 768, 512); c.strokeStyle = "#0f3a30"; c.lineWidth = 14; c.strokeRect(7, 7, 754, 498);
    txt(c, "DAY", 200, 80, 70, "#f6e7b8", { w: 900 }); txt(c, "FAILED", 560, 80, 70, "#f6e7b8", { w: 900 });
    const dg = String(day).padStart(2, "0");
    for (let i = 0; i < 2; i++) { c.fillStyle = "#1a1a1e"; c.fillRect(90 + i * 115, 150, 105, 180); txt(c, dg[i], 142 + i * 115, 246, 150, "#f6e7b8", { w: 900 }); }
    c.fillStyle = "#1a1a1e"; c.fillRect(505, 150, 110, 180); txt(c, String(fails), 560, 246, 150, fails ? "#ff5a4a" : "#f6e7b8", { w: 900 });
    txt(c, "BALL PIT RESERVOIR", 384, 430, 54, "#f6e7b8", { w: 900 }); btex.needsUpdate = true;
  };
  drawBoard(0, 0);
  // ---------------- the rival's plant + open lake (x = 140) ----------------
  const R = new THREE.Group(); R.position.set(140, 0, 0); g.add(R);
  for (const [w, d, x, z] of [[RW + 2.4, 1.2, 0, RD / 2 + 0.6], [RW + 2.4, 1.2, 0, -RD / 2 - 0.6], [1.2, RD, RW / 2 + 0.6, 0], [1.2, RD, -RW / 2 - 0.6, 0]]) box(R, w, wallH, d, CM, x, wallH / 2, z, 0.08);
  const rw = new THREE.MeshStandardMaterial({ color: "#3fc0d8", roughness: 0.05, metalness: 0.1, emissive: new THREE.Color("#0c5060"), emissiveIntensity: 0.45 });
  mesh(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), rw, 0, wallH + WL, 0, R).castShadow = false;
  const chrome = mat("#dfe6ee", 0.16, 0.85), white = mat("#f6f6f4", 0.3, 0.2);
  const P = new THREE.Group(); P.position.set(0, 0, -RD / 2 - 26); R.add(P);
  for (let i = 0; i < 4; i++) { const x = -18 + i * 12; mesh(new THREE.CylinderGeometry(4, 4, 9, 36), white, x, 4.5, 0, P); mesh(new THREE.SphereGeometry(4, 36, 12, 0, TAU, 0, Math.PI / 2), chrome, x, 9, 0, P); for (const y of [2.5, 6]) mesh(new THREE.TorusGeometry(4.02, 0.12, 8, 40).rotateX(Math.PI / 2), mat("#2f6fd0", 0.3, 0.4), x, y, 0, P); }
  const pipeP = (pts: [number, number, number][], rr = 0.5) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, "catmullrom", 0.05), 64, rr, 14), chrome, 0, 0, 0, P);
  pipeP([[-18, 7, 4], [-18, 7, 6], [-6, 7, 6], [-6, 7, 4]]); pipeP([[-6, 3, 4], [-6, 3, 7], [6, 3, 7], [6, 3, 4]]); pipeP([[6, 7, 4], [6, 7, 6], [18, 7, 6], [18, 7, 4]]);
  pipeP([[-24, 1, 4], [-24, 1, 12], [-10, 1, 13], [-10, 1, RD / 2 + 12]], 0.7); pipeP([[24, 1.6, 4], [24, 1.6, 14], [10, 1.6, 14], [10, 1.6, RD / 2 + 12]], 0.7);
  const bld = box(P, 22, 8, 8, white, 36, 4, 8, 0.3); void bld; box(P, 22.6, 0.6, 8.6, mat("#2f6fd0", 0.4, 0.3), 36, 8.2, 8, 0.1);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), new THREE.MeshStandardMaterial({ map: signTex("rival", ["MORE CHLORINE,", "MORE CLEAN"], "#ffffff", "#c8201c", 1024, 384, "#2f6fd0") })); sign.position.set(36, 5.2, 12.05); P.add(sign);
  for (let i = 0; i < 8; i++) { const d = mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 18), mat("#f2c230", 0.4), 26 + (i % 4) * 1.3 + (i > 3 ? 15 : 0), 0.7, 14 + (i % 2) * 1.2, P); d.userData.noInk = false; }
  // the ribbon in front of the plant
  const posts = mat("#d8b13a", 0.3, 0.7); mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.4, 10), posts, -3, 0.7, 22, P); mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.4, 10), posts, 3, 0.7, 22, P);
  const ribbon = mesh(new THREE.BoxGeometry(6, 0.3, 0.03), mat("#e2261c", 0.4), 0, 1.2, 22, P);
  mesh(new THREE.TorusGeometry(0.35, 0.12, 8, 20), mat("#e2261c", 0.4), 0, 1.2, 22.05, P);
  // ---------------- the road, a car, the city, dunes, rocks, palms ----------------
  mesh(new THREE.PlaneGeometry(400, 7).rotateX(-Math.PI / 2), mat("#3a3a40", 0.9), 70, 0.02, RD / 2 + 22, g).castShadow = false;
  for (let x = -120; x < 260; x += 6) mesh(new THREE.PlaneGeometry(2.6, 0.25).rotateX(-Math.PI / 2), mat("#f2e7c2", 0.8), x, 0.03, RD / 2 + 22, g).castShadow = false;
  const car = new THREE.Group(); g.add(car);
  { // a red sedan: extruded side profile with bevels, glass, chrome trim, rims, lights
    const sh = new THREE.Shape(); const pts: [number, number][] = [[-2.3, 0.35], [2.3, 0.35], [2.35, 0.72], [2.2, 0.95], [1.1, 1.05], [0.55, 1.55], [-0.95, 1.58], [-1.65, 1.08], [-2.3, 1.0], [-2.38, 0.6]];
    sh.moveTo(...pts[0]); for (const q of pts.slice(1)) sh.lineTo(...q); sh.closePath();
    for (const cx of [-1.45, 1.45]) { const h = new THREE.Path(); h.absarc(cx, 0.35, 0.5, 0, Math.PI, false); sh.holes.push(h); }
    const body = new THREE.ExtrudeGeometry(sh, { depth: 1.7, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 4, curveSegments: 18 }); body.translate(0, 0, -0.85);
    mesh(body, mat("#c8201c", 0.18, 0.35), 0, 0, 0, car);
    const glass = mat("#1c2a3a", 0.05, 0.6);
    const ws = new THREE.Shape(); ws.moveTo(1.0, 1.08); ws.lineTo(0.52, 1.5); ws.lineTo(-0.9, 1.53); ws.lineTo(-1.52, 1.1); ws.closePath();
    const win = new THREE.ExtrudeGeometry(ws, { depth: 2.04, bevelEnabled: false }); win.scale(1.04, 1.02, 1); win.translate(0, 0.0, -1.02); mesh(win, glass, 0, 0, 0, car);
    for (const cx of [-1.45, 1.45]) for (const sz of [-0.86, 0.86]) { const w = mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.32, 24).rotateX(Math.PI / 2), mat("#18181c", 0.7), cx, 0.44, sz, car); w.userData.noInk = false; mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 18).rotateX(Math.PI / 2), mat("#d8dde3", 0.15, 0.9), cx, 0.44, sz, car); }
    for (const sz of [-0.6, 0.6]) { mesh(new THREE.BoxGeometry(0.06, 0.16, 0.42), glow("#fff6d8", 2.0), 2.47, 0.82, sz, car); mesh(new THREE.BoxGeometry(0.06, 0.14, 0.4), glow("#ff2a1a", 1.6), -2.5, 0.85, sz, car); }
    mesh(new THREE.BoxGeometry(0.1, 0.12, 1.6), mat("#d8dde3", 0.15, 0.9), 2.46, 0.5, 0, car); mesh(new THREE.BoxGeometry(0.1, 0.12, 1.6), mat("#d8dde3", 0.15, 0.9), -2.48, 0.5, 0, car);
    car.rotation.order = "YXZ";
  }

  const r2 = rng(5);
  // the desert city: glass towers with setbacks + spires, beige mid-rises with balconies, rooftop tanks and antennas
  const glassTex = (c: string, seed: number) => ctex("bl_glass" + c + seed, 128, 512, (gg, rr) => { gg.fillStyle = c; gg.fillRect(0, 0, 128, 512); for (let y = 0; y < 512; y += 8) { gg.fillStyle = `rgba(255,255,255,${0.05 + rr() * 0.12})`; gg.fillRect(0, y, 128, 6); } for (let x = 0; x < 128; x += 16) { gg.fillStyle = "rgba(20,30,50,0.35)"; gg.fillRect(x, 0, 2, 512); } const gr = gg.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "rgba(255,255,255,0.25)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 512); });
  const tower = (x: number, z: number, w: number, h: number, i: number) => {
    const glassy = i % 3 !== 1, c = glassy ? ["#4f86b8", "#6aa2c8", "#3e6f9a", "#7fb3cf"][i % 4] : ["#e8d2b0", "#d9b48a", "#f0e4d0", "#c9a882"][i % 4];
    const tex = glassy ? glassTex(c, i % 3) : winTex(c, i % 4); const m = new THREE.MeshStandardMaterial({ map: tex, roughness: glassy ? 0.12 : 0.6, metalness: glassy ? 0.5 : 0 });
    let y = 0, ww = w, hh = h * 0.6;
    for (let k = 0; k < (glassy ? 3 : 2); k++) { box(g, ww, hh, ww * (0.8 + (i % 2) * 0.2), m, x, y + hh / 2, z, 0.3); box(g, ww + 0.6, 0.5, ww * (0.8 + (i % 2) * 0.2) + 0.6, mat("#e9e6df", 0.5), x, y + hh, z, 0.1); y += hh; ww *= 0.72; hh = h * (k ? 0.15 : 0.25); }
    if (glassy && i % 2 === 0) { mesh(new THREE.CylinderGeometry(0.15, 0.6, h * 0.25, 8), mat("#dfe6ee", 0.2, 0.8), x, y + h * 0.125, z, g); }
    else { mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 14), mat("#a8a2a0", 0.6), x - ww * 0.2, y + 1.1, z, g); mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 6), mat("#606068", 0.4, 0.6), x + ww * 0.25, y + 3, z, g); }
  };
  for (let i = 0; i < 44; i++) { const x = -430 + i * 21 + r2() * 8, mid = 1 - Math.min(1, Math.abs(x - 80) / 380), h = 16 + r2() * 30 + mid * mid * 110 * r2(), w = 9 + r2() * 10; tower(x, -320 - r2() * 90, w, h, i); }
  for (let i = 0; i < 40; i++) { const x = -400 + i * 22 + r2() * 10; box(g, 10 + r2() * 8, 6 + r2() * 8, 10, new THREE.MeshStandardMaterial({ map: winTex(["#f0e4d0", "#e2c9a0", "#d8b88e"][i % 3], i % 4), roughness: 0.7 }), x, 4, -290 - r2() * 20, 0.6); if (i % 3 === 0) palm(g, x + 7, -282, 1.4); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, d = 140 + r2() * 160; dune(g, 70 + Math.cos(a) * d, Math.sin(a) * d * 0.9 + (Math.sin(a) < 0 ? -40 : 30), 30 + r2() * 40, 5 + r2() * 9, 16 + r2() * 20, r2() * 3); }
  for (let i = 0; i < 10; i++) { const m = mesh(new THREE.ConeGeometry(60 + r2() * 50, 40 + r2() * 40, 6), mat("#c48d62", 0.95, 0, { flatShading: true }, "flat"), -500 + i * 130, 18, -620 - r2() * 80, g); m.userData.noInk = true; }
  for (let i = 0; i < 160; i++) { const a = r2() * TAU, d = 30 + r2() * 120; rock(g, 70 + Math.cos(a) * d * 1.4, Math.sin(a) * d, 0.3 + r2() * 1.2, i); }
  for (const [x, z, s] of [[-34, 22, 1], [-30, 26, 0.8], [34, -24, 1.1], [100, 26, 0.9], [176, 26, 1], [-40, -20, 0.9]] as const) palm(g, x, z, s);
  return { g, water, waterM, balls, order, pos, trucks, stream, rival: { water: rw, ribbon, sign }, car, board, drawBoard };
};

/** show the first k (0..1) of the balls; ones landing now pop in with a small drop */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pp = new THREE.Vector3();
export const setFill = (W: World0, k: number) => {
  const N = W.order.length;
  for (let i = 0; i < N; i++) { const o = W.order[i], v = o < k ? Math.min(1, (k - o) * 60) : 0; Pp.set(W.pos[i * 3], W.pos[i * 3 + 1] + (1 - v) * 0.6, W.pos[i * 3 + 2]); S.setScalar(Math.max(0.0001, v)); Q.setFromAxisAngle(Pp.clone().normalize(), i); M.compose(Pp, Q, S); W.balls.setMatrixAt(i, M); }
  W.balls.instanceMatrix.needsUpdate = true; W.balls.count = N;
};
/** trucks tipping (tilt 0..1) and the ball stream pouring from each bed */
export const setTrucks = (W: World0, tilt: number, t: number, on: boolean) => {
  W.trucks.forEach((tr) => (tr.hinge.rotation.x = -tilt * 0.75));
  W.stream.visible = on && tilt > 0.6;
  if (!W.stream.visible) return;
  const per = 60;
  W.trucks.forEach((tr, j) => {
    const x0 = tr.g.position.x, z0 = tr.g.position.z - 3.6;
    for (let i = 0; i < per; i++) { const u = (t * 0.9 + i / per + j * 0.13) % 1, a = i * 2.39; const x = x0 + Math.sin(a) * 0.9 + Math.sin(a * 3) * 0.3 * u, z = z0 - u * 3.6, y = 2.8 - u * u * 2.6 + Math.cos(a) * 0.2;
      Pp.set(x, y, z); S.setScalar(1); M.compose(Pp, Q.identity(), S); W.stream.setMatrixAt(j * per + i, M); }
  });
  W.stream.instanceMatrix.needsUpdate = true;
};
