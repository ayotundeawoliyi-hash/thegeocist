// Detail pass: scrub, cacti, pebbles, tyre tracks, power lines, road signs, a chain-link fence, a pump house, ladders,
// lamp posts, buoy lines, plant catwalks/valves/vans/flags, suburbs with tiled roofs, a highway, billboards, a water
// tower and clouds. Mostly instanced so it stays fast.
import * as THREE from "three";
import { ctex, txt, mat, mesh, box, rng, TAU } from "../apple/lib";
import { clouds } from "../apple/sets";
import { RW, RD } from "./sets";

const inst = (p: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, list: { x: number; y: number; z: number; s: [number, number, number]; r?: number; c?: string }[], shadow = true) => {
  const im = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color();
  list.forEach((o, i) => { E.set(0, o.r ?? 0, 0); Q.setFromEuler(E); M.compose(new THREE.Vector3(o.x, o.y, o.z), Q, new THREE.Vector3(...o.s)); im.setMatrixAt(i, M); if (o.c) im.setColorAt(i, col.set(o.c)); });
  im.castShadow = shadow; im.receiveShadow = true; p.add(im); return im;
};
const inLake = (x: number, z: number, pad = 4) => (Math.abs(x) < RW / 2 + pad && Math.abs(z) < RD / 2 + pad) || (Math.abs(x - 140) < RW / 2 + pad && Math.abs(z) < RD / 2 + pad) || (x > 110 && x < 190 && z < -14 && z > -56) || (Math.abs(z - (RD / 2 + 22)) < 5);

export const addDetail = (g: THREE.Group) => {
  const r = rng(77);
  const spot = (R0: number, R1: number, cx = 70, cz = 0) => { for (;;) { const a = r() * TAU, d = R0 + r() * (R1 - R0), x = cx + Math.cos(a) * d * 1.3, z = cz + Math.sin(a) * d; if (!inLake(x, z)) return [x, z]; } };
  // scrub bushes, pebbles, small sand mounds
  const bushes = Array.from({ length: 420 }, () => { const [x, z] = spot(10, 190); const s = 0.4 + r() * 0.9; return { x, y: s * 0.3, z, s: [s * 1.3, s * 0.7, s * 1.2] as [number, number, number], r: r() * 6, c: ["#7d8a3a", "#8f9a4a", "#6a7432", "#a39a58"][Math.floor(r() * 4)] }; });
  inst(g, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), bushes);
  const peb = Array.from({ length: 2600 }, () => { const [x, z] = spot(2, 150); const s = 0.06 + r() * 0.22; return { x, y: s * 0.3, z, s: [s * 1.4, s * 0.6, s] as [number, number, number], r: r() * 6, c: ["#5e4236", "#33292c", "#8a6a50", "#c9833a", "#a8a2a0", "#e8c89a"][Math.floor(r() * 6)] }; });
  inst(g, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), peb, false);
  const mounds = Array.from({ length: 90 }, () => { const [x, z] = spot(30, 200); const s = 3 + r() * 7; return { x, y: 0, z, s: [s * 1.6, s * 0.22, s] as [number, number, number], r: r() * 6, c: "#e3b37a" }; });
  inst(g, new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.95 }), mounds, false);
  // saguaro cacti
  const cm = mat("#4f8a3e", 0.7);
  for (let i = 0; i < 36; i++) { const [x, z] = spot(26, 170), h = 2.6 + r() * 2.4, c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = r() * 6; g.add(c);
    mesh(new THREE.CapsuleGeometry(0.32, h, 4, 10), cm, 0, h / 2 + 0.3, 0, c);
    for (const s of [-1, 1]) if (r() < 0.8) { const ah = 0.8 + r() * 1.2, y = h * (0.35 + r() * 0.3); mesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 8).rotateZ(Math.PI / 2), cm, s * 0.55, y, 0, c); mesh(new THREE.CapsuleGeometry(0.22, ah, 4, 8), cm, s * 0.9, y + ah / 2, 0, c); } }
  // tyre tracks from the trucks
  const tm = new THREE.MeshStandardMaterial({ color: "#a87a4a", roughness: 1, transparent: true, opacity: 0.45, depthWrite: false });
  for (const x0 of [-12, 0, 12]) for (const s of [-1.2, 1.2]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 16).rotateX(-Math.PI / 2), tm); pl.position.set(x0 + s, 0.015, 29); pl.rotation.y = (x0 / 12) * 0.25; g.add(pl); }
  // power line along the road
  const pz = RD / 2 + 36, poleM = mat("#7a5a3a", 0.8);
  for (let x = -110; x <= 250; x += 30) { mesh(new THREE.CylinderGeometry(0.16, 0.2, 10, 8), poleM, x, 5, pz, g); box(g, 3.2, 0.2, 0.2, poleM, x, 9.4, pz, 0.04); }
  const wm = mat("#2a2a30", 0.6);
  for (let x = -110; x < 250; x += 30) for (const dz of [-1.3, 0, 1.3]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 9.5, pz + dz), new THREE.Vector3(x + 15, 7.6, pz + dz), new THREE.Vector3(x + 30, 9.5, pz + dz)); mesh(new THREE.TubeGeometry(c, 12, 0.03, 4), wm, 0, 0, 0, g).castShadow = false; }
  // road signs
  const signT = (k: string, a: string, b: string, bg: string) => ctex("bl_rs" + k, 512, 256, (gg) => { gg.fillStyle = bg; gg.fillRect(0, 0, 512, 256); gg.strokeStyle = "#ffffff"; gg.lineWidth = 10; gg.strokeRect(10, 10, 492, 236); txt(gg, a, 256, 90, 64, "#ffffff", { w: 900 }); txt(gg, b, 256, 180, 56, "#ffffff", { w: 800 }); });
  const rsign = (x: number, z: number, tex: THREE.Texture, ry: number) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); for (const d of [-1.1, 1.1]) mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 6), mat("#b8bcc2", 0.3, 0.7), d, 1.7, 0, s); const pl = new THREE.Mesh(new THREE.BoxGeometry(3, 1.5, 0.08), [mat("#b8bcc2"), mat("#b8bcc2"), mat("#b8bcc2"), mat("#b8bcc2"), new THREE.MeshStandardMaterial({ map: tex }), mat("#b8bcc2")]); pl.position.y = 3.2; pl.castShadow = true; s.add(pl); };
  rsign(48, pz - 3.5, signT("city", "DESERT CITY", "12 km", "#1e6a3a"), 0.3); rsign(-30, pz - 3.5, signT("res", "RESERVOIR", "NO SWIMMING", "#2f5fa8"), -0.2); rsign(110, pz - 3.5, signT("plant", "TREATMENT PLANT", "NEXT LEFT", "#1e6a3a"), 0.1);
  // chain-link fence around the hero reservoir site
  const ft = ctex("bl_fence", 128, 128, (gg) => { gg.clearRect(0, 0, 128, 128); gg.strokeStyle = "rgba(200,205,210,0.95)"; gg.lineWidth = 3; for (let i = -128; i < 256; i += 16) { gg.beginPath(); gg.moveTo(i, 0); gg.lineTo(i + 128, 128); gg.stroke(); gg.beginPath(); gg.moveTo(i + 128, 0); gg.lineTo(i, 128); gg.stroke(); } });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  const fW = RW + 30, fD = RD + 26, fz = 0, fm = mat("#9aa0a6", 0.4, 0.6);
  const fence = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), t = ft.clone(); t.needsUpdate = true; t.repeat.set(L / 2, 1); const pl = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.2), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 })); pl.position.set((x0 + x1) / 2, 1.1, (z0 + z1) / 2); pl.rotation.y = -Math.atan2(z1 - z0, x1 - x0); pl.castShadow = true; g.add(pl); for (let k = 0; k <= L; k += 3) mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), fm, x0 + (x1 - x0) * k / L, 1.15, z0 + (z1 - z0) * k / L, g); };
  fence(-fW / 2, fz - fD / 2, fW / 2, fz - fD / 2); fence(-fW / 2, fz - fD / 2, -fW / 2, fz + fD / 2 - 2); fence(fW / 2, fz - fD / 2, fW / 2, fz + fD / 2 - 2);
  // pump house + intake pipes, ladders, lamp posts, buoy line on the hero reservoir
  const ph = new THREE.Group(); ph.position.set(-RW / 2 - 6, 0, -6); g.add(ph);
  box(ph, 5, 3.4, 5, mat("#e8dcc8", 0.7), 0, 1.7, 0, 0.1); box(ph, 5.6, 0.4, 5.6, mat("#8a3a2a", 0.6), 0, 3.6, 0, 0.1); box(ph, 1.2, 2.2, 0.1, mat("#3a6aa8", 0.5), 0, 1.1, 2.52, 0.03);
  const pm = mat("#2f6fd0", 0.3, 0.5);
  for (const dz of [-1.2, 1.2]) { mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(2.5, 1.2, dz), new THREE.Vector3(5, 1.2, dz), new THREE.Vector3(6.6, 1.4, dz), new THREE.Vector3(8, 0.2, dz)]), 24, 0.35, 10), pm, 0, 0, 0, ph); mesh(new THREE.TorusGeometry(0.38, 0.08, 6, 16).rotateY(Math.PI / 2), mat("#f2c230", 0.4), 4, 1.2, dz, ph); mesh(new THREE.TorusGeometry(0.4, 0.1, 6, 16), mat("#c8201c", 0.4), 3.6, 2.0, dz, ph); }
  const lad = (x: number, z: number, ry: number) => { const l = new THREE.Group(); l.position.set(x, 0, z); l.rotation.y = ry; g.add(l); const m = mat("#dfe3e8", 0.3, 0.7); for (const d of [-0.3, 0.3]) mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 6), m, d, 0.9, 0, l); for (let y = 0.1; y < 1.9; y += 0.3) mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6).rotateZ(Math.PI / 2), m, 0, y, 0, l); };
  lad(-8, RD / 2 - 0.05, 0); lad(8, RD / 2 - 0.05, 0); lad(140 - 6, RD / 2 - 0.05, 0); lad(140 + 8, RD / 2 - 0.05, 0);
  const lampP = (x: number, z: number) => { mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 8), mat("#5a6068", 0.4, 0.6), x, 3, z, g); box(g, 1.2, 0.18, 0.4, mat("#5a6068", 0.4, 0.6), x + 0.5, 6, z, 0.05); box(g, 0.8, 0.06, 0.3, new THREE.MeshBasicMaterial({ color: "#fff6dd" }), x + 0.7, 5.9, z, 0.02); };
  for (const [x, z] of [[-24, 19], [24, 19], [-24, -19], [24, -19], [116, 19], [164, 19], [116, -19], [164, -19]]) lampP(x, z);
  const buoys: { x: number; y: number; z: number; s: [number, number, number]; c: string }[] = [];
  for (let x = 140 - RW / 2 + 1; x < 140 + RW / 2; x += 1.4) buoys.push({ x, y: 0.62, z: -6, s: [0.28, 0.28, 0.28], c: (Math.round(x) % 2) ? "#e2453c" : "#f4f1ea" });
  inst(g, new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), buoys);
  // the rival plant: catwalks, ladders and valve wheels on the tanks, vans, flags, a control room
  const P = new THREE.Group(); P.position.set(140, 0, -RD / 2 - 26); g.add(P);
  const grate = mat("#9aa3ad", 0.4, 0.6), rail = mat("#f2c230", 0.4);
  box(P, 40, 0.15, 1.6, grate, 0, 9.3, 4.6, 0.02); for (let x = -20; x <= 20; x += 2) mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), rail, x, 9.9, 5.35, P); mesh(new THREE.CylinderGeometry(0.05, 0.05, 40, 6).rotateZ(Math.PI / 2), rail, 0, 10.45, 5.35, P);
  for (let i = 0; i < 4; i++) { const x = -18 + i * 12; const l = new THREE.Group(); l.position.set(x + 2.6, 0, 3.2); l.rotation.y = -0.6; P.add(l); const m = mat("#dfe3e8", 0.3, 0.7); for (const d of [-0.3, 0.3]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 9.3, 6), m, d, 4.65, 0, l); for (let y = 0.3; y < 9.2; y += 0.4) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6).rotateZ(Math.PI / 2), m, 0, y, 0, l);
    mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 18), mat("#c8201c", 0.4), x - 1.5, 1.6, 4.1, P); txtPlate(P, "T-" + (i + 1), x, 6.4, 4.05); }
  for (let i = 0; i < 3; i++) { const v = new THREE.Group(); v.position.set(52 + i * 4, 0, 18); v.rotation.y = 0.2; P.add(v); box(v, 2.2, 2.0, 5, mat("#f6f6f4", 0.4), 0, 1.4, 0, 0.3); box(v, 2.24, 0.7, 1.4, mat("#1c2a3a", 0.1, 0.5), 0, 1.9, 2.0, 0.1); box(v, 2.26, 0.3, 4.6, mat("#2f6fd0", 0.4), 0, 1.0, 0, 0.05); for (const sx of [-1, 1]) for (const sz of [-1.6, 1.6]) mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16).rotateZ(Math.PI / 2), mat("#18181c", 0.7), sx * 1.1, 0.42, sz, v); }
  for (const [x, c] of [[-26, "#2f6fd0"], [-29, "#f4f1ea"], [-32, "#c8201c"]] as const) { mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 8), mat("#dfe3e8", 0.3, 0.7), x, 4.5, 20, P); const f = mesh(new THREE.PlaneGeometry(2.4, 1.4), mat(c, 0.7, 0, { side: THREE.DoubleSide }, "ds"), x + 1.2, 8.2, 20, P); f.rotation.y = 0.3; }
  const cr = new THREE.Group(); cr.position.set(-30, 0, 8); P.add(cr); box(cr, 8, 4, 6, mat("#f6f6f4", 0.4), 0, 2, 0, 0.2); box(cr, 7.2, 1.4, 0.1, mat("#9fd2f0", 0.08, 0.3), 0, 2.6, 3.02, 0.03); box(cr, 8.4, 0.3, 6.4, mat("#2f6fd0", 0.4), 0, 4.1, 0, 0.05); mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), mat("#606068", 0.4, 0.6), 2.5, 5.6, 0, cr); mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff3a2a" }), 2.5, 7.1, 0, cr);
  // suburbs between the reservoirs and the city: houses with terracotta roofs, walls, palms
  const houses: { x: number; y: number; z: number; s: [number, number, number]; r: number; c: string }[] = [], roofs: typeof houses = [];
  for (let i = 0; i < 260; i++) { const x = -260 + (i % 52) * 10 + r() * 3, z = -150 - Math.floor(i / 52) * 26 - r() * 6, w = 5 + r() * 3, d = 5 + r() * 2, ry = (r() - 0.5) * 0.2; houses.push({ x, y: 1.6, z, s: [w, 3.2, d], r: ry, c: ["#f2e4cc", "#ead2b0", "#f6eee2", "#e2c9a8", "#d8e2e8"][i % 5] }); roofs.push({ x, y: 3.9, z, s: [w * 0.62, 1.2, d * 0.62], r: ry + Math.PI / 4, c: ["#c4643a", "#b8563a", "#d07a4a"][i % 3] }); }
  inst(g, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), houses);
  inst(g, new THREE.ConeGeometry(1, 1, 4), new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), roofs);
  const palms: { x: number; y: number; z: number; s: [number, number, number]; r: number; c: string }[] = [];
  for (let i = 0; i < 120; i++) { const x = -260 + r() * 520, z = -145 - r() * 120; palms.push({ x, y: 4.2, z, s: [1.6, 0.6, 1.6], r: r() * 6, c: "#4f9a3e" }); }
  inst(g, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true }), palms);
  inst(g, new THREE.CylinderGeometry(0.12, 0.16, 4, 6), new THREE.MeshStandardMaterial({ color: "#8a6440", roughness: 0.8 }), palms.map((p) => ({ ...p, y: 2, s: [1, 1, 1] as [number, number, number], c: "#8a6440" })));
  // highway on pillars in front of the city, with billboards and a water tower
  const hz = -280; box(g, 900, 1.2, 12, mat("#bfb8ae", 0.7), 0, 9, hz, 0.1); box(g, 900, 1.1, 0.4, mat("#e9e6df", 0.6), 0, 10.1, hz + 6, 0.05);
  for (let x = -440; x <= 440; x += 30) box(g, 2.2, 9, 2.2, mat("#cfc8bc", 0.7), x, 4.5, hz, 0.1);
  const bb = (x: number, a: string, b: string, c: string) => { mesh(new THREE.CylinderGeometry(0.4, 0.4, 14, 8), mat("#7a7f86", 0.4, 0.6), x, 7, hz + 14, g); const pl = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 0.4), [mat("#7a7f86"), mat("#7a7f86"), mat("#7a7f86"), mat("#7a7f86"), new THREE.MeshStandardMaterial({ map: ctex("bl_bb" + a, 1024, 384, (gg) => { gg.fillStyle = c; gg.fillRect(0, 0, 1024, 384); txt(gg, a, 512, 140, 120, "#ffffff", { w: 900 }); txt(gg, b, 512, 280, 70, "#ffffff", { w: 800 }); }) }), mat("#7a7f86")]); pl.position.set(x, 16, hz + 14); g.add(pl); };
  bb(-120, "SAVE WATER", "EVERY DROP COUNTS", "#2f6fd0"); bb(60, "COLD ICE TEA", "IT'S 41°C OUT", "#e2453c"); bb(220, "DESERT AIR", "FLY DIRECT", "#f08a2c");
  const wt = new THREE.Group(); wt.position.set(-170, 0, -190); g.add(wt); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; mesh(new THREE.CylinderGeometry(0.4, 0.5, 26, 8), mat("#cfd4da", 0.4, 0.5), Math.cos(a) * 4, 13, Math.sin(a) * 4, wt); }
  mesh(new THREE.SphereGeometry(8, 24, 16), mat("#e8eef4", 0.3, 0.3), 0, 31, 0, wt); const wtx = new THREE.Mesh(new THREE.CylinderGeometry(8.02, 8.02, 3, 32, 1, true), new THREE.MeshStandardMaterial({ map: ctex("bl_wt", 1024, 128, (gg) => { gg.fillStyle = "#e8eef4"; gg.fillRect(0, 0, 1024, 128); txt(gg, "DESERT CITY", 256, 64, 80, "#2f6fd0", { w: 900 }); txt(gg, "DESERT CITY", 768, 64, 80, "#2f6fd0", { w: 900 }); }) })); wtx.position.y = 31; wt.add(wtx);
  // clouds
  clouds(g, 14, 9, 60, -200, 380, 90, 150, 6);
};
const txtPlate = (p: THREE.Object3D, s: string, x: number, y: number, z: number) => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.0), new THREE.MeshStandardMaterial({ map: ctex("bl_tp" + s, 256, 108, (g) => { g.fillStyle = "#2f6fd0"; g.fillRect(0, 0, 256, 108); txt(g, s, 128, 56, 72, "#ffffff", { w: 900 }); }) })); pl.position.set(x, y, z); p.add(pl); };
