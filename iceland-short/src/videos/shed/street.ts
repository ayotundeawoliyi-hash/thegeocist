// A London high street (set-local; shopfronts at z = 0 facing +z, pavement z 0..6, road z 6..13, far pavement and the
// opposite terrace at z 16). Two restaurants side by side: GOOD FOOD (x -7..-1, empty, one bored waiter) and SOCIAL
// PROOF (x 1..7, packed, a doorman, rope posts, a queue down the street), each with a lit room behind real glass.
// Live parts: the neon SOCIAL PROOF sign (flicks on), the waiting list unrolling along the pavement, a passing bus.
import * as THREE from "three";
import { T, pbr, pbrTex, box, cyl, plane, put, canvasTex, glowPanel, windowUnit, rng, GLASS } from "../barings/real";
import { terrace, lampPost, phoneBox, pillarBox, bus } from "../barings/london";
import { FONT } from "../yahoo/logos";
import { tree } from "./kit";
import { tagT } from "./garden";

export type Street = { root: THREE.Group; neon: THREE.MeshStandardMaterial; neonGlow: THREE.Mesh; list: THREE.Mesh; listMat: THREE.MeshStandardMaterial; bus: THREE.Group;
  lamps: THREE.Mesh[]; rooms: THREE.PointLight[]; windowsGlow: THREE.MeshStandardMaterial[] };
const clearGlass = () => new THREE.MeshStandardMaterial({ color: "#c8d8e0", transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.3, depthWrite: false, envMapIntensity: 1.4 });

function restaurant(p: THREE.Object3D, x0: number, x1: number, busy: boolean, rooms: THREE.PointLight[]) {
  const g = new THREE.Group(); g.position.x = (x0 + x1) / 2; p.add(g); const w = x1 - x0, r = rng(busy ? 2 : 1);
  const front = busy ? "#1d2a3a" : "#2f4a3a";
  // upper floors (brick, two rows of sashes) + cornice
  box(g, w, 7.2, 8, pbrTex(T.brick(busy ? "#9a5a3e" : "#a8674a"), w / 3.2, 7.2 / 3.2, { rough: 0.9 }), 0, 4.0, -4);
  for (let f = 0; f < 2; f++) for (const s of [-1, 0, 1]) windowUnit(g, 1.0, 1.8, s * (w / 3), 4.8 + f * 3.1, 0.01, { frame: "#f4f1ea", bars: [1, 2], sill: "#e6dfd1" });
  box(g, w + 0.2, 0.35, 0.45, pbr("#e6dfd1", { rough: 0.8 }), 0, 11.0, 0.1, 0.03);
  // the room behind the glass
  const room = new THREE.Group(); g.add(room);
  plane(room, w - 0.2, 5.5, pbrTex(T.wood(busy ? "#7a4a2c" : "#8a5a3a"), 3, 3, { rough: 0.5 }), 0, 0.02, -2.8, 0, -Math.PI / 2);
  plane(room, w - 0.2, 4, pbrTex(T.plaster(busy ? "#c8503a" : "#e8dcc4"), 2, 1.5, { rough: 0.9 }), 0, 2, -5.5);
  for (const s of [-1, 1]) plane(room, 5.5, 4, pbrTex(T.plaster(busy ? "#b8483a" : "#e2d6be"), 2, 1.5, { rough: 0.9 }), s * (w / 2 - 0.1), 2, -2.8, -s * Math.PI / 2);
  plane(room, w - 0.2, 5.5, pbr("#f2ece0", { rough: 0.9 }), 0, 3.9, -2.8, 0, Math.PI / 2);
  // framed pictures, a bar counter with bottles at the back
  for (let i = 0; i < 3; i++) { box(room, 0.7, 0.5, 0.04, pbr("#c9a24a", { metal: 0.8, rough: 0.3 }), -1.6 + i * 1.6, 2.2, -5.46); plane(room, 0.6, 0.4, pbr(["#4a7ab0", "#d8a040", "#6a9a5a"][i], { rough: 0.7 }), -1.6 + i * 1.6, 2.45, -5.43); }
  box(room, w - 1.5, 1.05, 0.6, pbrTex(T.wood("#4a2a1a"), 3, 1, { rough: 0.35 }), 0, 0, -4.9, 0.03);
  for (let i = 0; i < 16; i++) cyl(room, 0.04, 0.045, 0.3, new THREE.MeshStandardMaterial({ color: ["#2a6a3a", "#7a2a2a", "#c8a050", "#e8e0d0"][i % 4], roughness: 0.1, metalness: 0.2 }), -w / 2 + 1 + i * (w - 2) / 15, 1.05, -5.1, 10);
  // tables: white cloths, candles; pendant lamps
  const cloth = pbr("#f6f4ee", { rough: 0.8 });
  for (const [tx, tz] of [[-1.6, -1.4], [0.2, -1.2], [1.8, -1.5], [-0.8, -3.2], [1.2, -3.3]]) { cyl(room, 0.42, 0.45, 0.76, cloth, tx, 0, tz, 24); const c = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.5, 1), toneMapped: false })); c.position.set(tx, 0.86, tz); room.add(c); cyl(room, 0.012, 0.012, 0.08, pbr("#f4efe0"), tx, 0.76, tz, 6); }
  for (const [lx, lz] of [[-1.5, -1.6], [1.5, -1.6], [0, -3.4]]) { cyl(room, 0.004, 0.004, 1.2, pbr("#1a1a1a"), lx, 2.7, lz, 4); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 18, 1, true), pbr("#1e1e22", { rough: 0.5, side: THREE.DoubleSide })); sh.position.set(lx, 2.6, lz); room.add(sh);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 1.6), toneMapped: false })); b.position.set(lx, 2.5, lz); room.add(b); }
  const L = new THREE.PointLight("#ffc890", 0, 9, 1.6); L.position.set(0, 2.6, -2.2); room.add(L); rooms.push(L);
  // shopfront: pilasters, fascia, stall riser, big panes of real glass, the door, mullions
  const fm = pbr(front, { rough: 0.4 });
  for (const s of [-1, 1]) box(g, 0.35, 3.9, 0.3, fm, s * (w / 2 - 0.175), 0, 0.1, 0.02);
  box(g, w, 0.9, 0.35, fm, 0, 3.4, 0.12, 0.03); box(g, w - 0.7, 0.45, 0.12, fm, 0, 0, 0.06, 0.02);
  plane(g, w - 0.7, 2.9, clearGlass(), 0, 1.9, 0.05);
  for (const xx of [-w / 4, w / 4]) box(g, 0.06, 2.9, 0.08, fm, xx, 0.45, 0.06);
  box(g, w - 0.7, 0.06, 0.1, fm, 0, 2.6, 0.06);
  const dx = busy ? w / 2 - 1.0 : -w / 2 + 1.0;
  box(g, 0.9, 2.3, 0.06, pbr(busy ? "#b02c3a" : "#2a3a2e", { rough: 0.4 }), dx, 0.0, 0.0, 0.02); // the busy door a bright red: the navy-coated doorman reads against it
  box(g, 0.08, 0.02, 0.06, pbr("#c9a24a", { metal: 1, rough: 0.3 }), dx + 0.3, 1.1, 0.06);
  void r; return g;
}
export function buildHighStreet(): Street {
  const R = new THREE.Group(), rooms: THREE.PointLight[] = [];
  const pav = pbrTex(T.slabs(), 30, 2.5, { rough: 0.85 }); plane(R, 180, 6, pav, 0, 0.0, 3, 0, -Math.PI / 2);
  plane(R, 180, 3, pbrTex(T.slabs(), 30, 1.2, { rough: 0.85 }), 0, 0.0, 14.5, 0, -Math.PI / 2);
  const kerb = pbr("#9a9890", { rough: 0.7 }); box(R, 180, 0.15, 0.3, kerb, 0, -0.15, 6.0); box(R, 180, 0.15, 0.3, kerb, 0, -0.15, 13.0);
  plane(R, 180, 7, pbrTex(T.asphalt(), 36, 1.6, { rough: 0.9 }), 0, -0.14, 9.5, 0, -Math.PI / 2);
  const mk = canvasTex(1024, 64, (c) => { c.clearRect(0, 0, 1024, 64); c.fillStyle = "#f2efe6"; for (let i = 0; i < 8; i++) c.fillRect(i * 128, 26, 72, 12); });
  mk.wrapS = THREE.RepeatWrapping; mk.repeat.set(18, 1); plane(R, 180, 0.4, new THREE.MeshStandardMaterial({ map: mk, transparent: true, roughness: 0.8 }), 0, -0.13, 9.5, 0, -Math.PI / 2);
  const yl = pbr("#e8b81f", { rough: 0.8 }); for (const z of [6.35, 6.5]) plane(R, 180, 0.08, yl, 0, -0.135, z, 0, -Math.PI / 2);
  // the two restaurants
  restaurant(R, -7, -1, false, rooms); restaurant(R, 1, 7, true, rooms);
  box(R, 2, 11.2, 8, pbrTex(T.brick("#8a4f3a"), 0.6, 3.5, { rough: 0.9 }), 0, 0, -4); box(R, 1.0, 2.3, 0.06, pbr("#1e1e22", { rough: 0.4 }), 0, 0, 0.01);
  // GOOD FOOD: classy gilt letters on a green fascia + a chalk A-board "TABLES AVAILABLE"
  tagT(glowPanel(R, 5.2, 0.7, canvasTex(1040, 140, (c) => { c.fillStyle = "#2f4a3a"; c.fillRect(0, 0, 1040, 140); c.font = FONT(900, 92); c.textAlign = "center"; c.textBaseline = "middle"; const gr = c.createLinearGradient(0, 20, 0, 120); gr.addColorStop(0, "#fff0b0"); gr.addColorStop(1, "#c9a24a"); c.fillStyle = gr; c.fillText("GOOD FOOD", 520, 76); }), -4, 3.85, 0.31, 0.25), "GOOD FOOD");
  { const ab = new THREE.Group(); put(R, ab, -2.2, 0, 1.6, 0.25); const tb = canvasTex(400, 560, (c) => { c.fillStyle = "#1e2420"; c.fillRect(0, 0, 400, 560); c.strokeStyle = "#8a6a40"; c.lineWidth = 20; c.strokeRect(0, 0, 400, 560); c.fillStyle = "#f4f2ec"; c.font = FONT(800, 58); c.textAlign = "center"; c.fillText("TABLES", 200, 180); c.fillText("AVAILABLE", 200, 260); c.font = FONT(800, 40); c.fillText("walk-ins", 200, 360); c.fillText("welcome", 200, 410); c.fillText(":)", 200, 480); });
    for (const s of [-1, 1]) { const b = tagT(box(ab, 0.6, 0.85, 0.03, new THREE.MeshStandardMaterial({ map: tb, roughness: 0.9, emissive: "#ffffff", emissiveMap: tb, emissiveIntensity: 0.45 }), 0, 0, s * 0.18), "A-BOARD"); b.rotation.x = -s * 0.2; } } // the two boards lean in and meet at the top
  // SOCIAL PROOF: neon script on a dark fascia + a striped awning
  glowPanel(R, 5.2, 0.7, canvasTex(1040, 140, (c) => { c.fillStyle = "#1d2a3a"; c.fillRect(0, 0, 1040, 140); }), 4, 3.85, 0.31, 0.05);
  const nt = canvasTex(1040, 200, (c) => { c.clearRect(0, 0, 1040, 200); c.font = FONT(900, 112); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = "#ff4fa8"; c.lineWidth = 16; c.strokeText("SOCIAL PROOF", 520, 104); c.fillStyle = "#fff0fa"; c.fillText("SOCIAL PROOF", 520, 104); });
  const neon = new THREE.MeshStandardMaterial({ map: nt, transparent: true, emissive: "#ffffff", emissiveMap: nt, emissiveIntensity: 0.2, roughness: 0.4, depthWrite: false });
  const np = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.96), neon); np.position.set(4, 4.3, 0.34); R.add(np); tagT(np, "SOCIAL PROOF");
  const glowT = canvasTex(256, 64, (c) => { const gr = c.createRadialGradient(128, 32, 4, 128, 32, 128); gr.addColorStop(0, "rgba(255,90,170,0.55)"); gr.addColorStop(1, "rgba(255,90,170,0)"); c.fillStyle = gr; c.fillRect(0, 0, 256, 64); });
  const neonGlow = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.6), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false })); neonGlow.position.set(4, 4.25, 0.4); R.add(neonGlow);
  { const aw = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, map: canvasTex(560, 64, (c) => { for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? "#f4f2ec" : "#1d2a3a"; c.fillRect(i * 40, 0, 40, 64); } }) })); aw.position.set(4, 3.0, 0.75); aw.rotation.x = -1.0; aw.castShadow = true; R.add(aw); }
  // rope posts + lectern by the busy door
  const brass = pbr("#c9a24a", { metal: 1, rough: 0.25 });
  for (let i = 0; i < 4; i++) { cyl(R, 0.03, 0.03, 0.95, brass, 6.2 + i * 1.2, 0, 1.1, 8); cyl(R, 0.12, 0.14, 0.04, brass, 6.2 + i * 1.2, 0, 1.1, 14); const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), brass); b.position.set(6.2 + i * 1.2, 0.98, 1.1); R.add(b);
    if (i < 3) { const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(6.2 + i * 1.2, 0.9, 1.1), new THREE.Vector3(6.8 + i * 1.2, 0.7, 1.1), new THREE.Vector3(7.4 + i * 1.2, 0.9, 1.1)]), 10, 0.02, 6), pbr("#a01a2a", { rough: 0.6 })); R.add(rope); } }
  { const lec = new THREE.Group(); put(R, lec, 5.4, 0, 1.2, -0.3); box(lec, 0.4, 1.05, 0.3, pbr("#2a1a14", { rough: 0.4 }), 0, 0, 0, 0.02); const tp = box(lec, 0.5, 0.04, 0.4, pbr("#2a1a14", { rough: 0.4 }), 0, 1.05, 0.05, 0.01); tp.rotation.x = 0.3; }
  // the waiting list: a long paper strip that unrolls along the pavement (scale.x = length)
  const lt = canvasTex(2048, 128, (c) => { c.fillStyle = "#fbf8ef"; c.fillRect(0, 0, 2048, 128); c.fillStyle = "#c8c0b0"; c.fillRect(0, 6, 2048, 3); c.fillRect(0, 119, 2048, 3); c.font = FONT(800, 34); c.fillStyle = "#2a2a3a"; c.textBaseline = "middle";
    const names = ["Table for 2", "Party of 4", "Table for 2", "Birthday x6", "Table for 2", "Anniversary", "Table for 3", "Table for 2"]; for (let i = 0; i < 8; i++) { c.fillText(`${i + 1 + 40}. ${names[i]}`, 18 + i * 256, 64); c.fillStyle = "#c8c0b0"; c.fillRect(250 + i * 256, 16, 2, 96); c.fillStyle = "#2a2a3a"; } });
  lt.wrapS = THREE.RepeatWrapping; lt.repeat.set(1, 1);
  const listMat = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.85, side: THREE.DoubleSide });
  const lg = new THREE.PlaneGeometry(1, 0.38, 60, 1).translate(0.5, 0, 0); { const pp = lg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pp.count; i++) pp.setZ(i, 0.015 * Math.sin(pp.getX(i) * 40)); lg.computeVertexNormals(); }
  const list = new THREE.Mesh(lg, listMat); list.rotation.x = -Math.PI / 2; list.position.set(5.5, 0.012, 1.9); list.scale.set(0.01, 1, 1); list.receiveShadow = true; R.add(list);
  // the rest of the street: terraces both sides, lamps, phone box, pillar box, bins, a tree pit
  let s = 31;
  const windowsGlow: THREE.MeshStandardMaterial[] = [];
  for (const [a, b] of [[-70, -56], [-56, -43], [-43, -30], [-30, -19], [-19, -7], [7, 19], [19, 31], [31, 44], [44, 58], [58, 70]]) { shopInside(R, a, b, s, windowsGlow); terrace(R, a, b, 0, s++); }
  for (const [a, b] of [[-70, -55], [-55, -41], [-41, -27], [-27, -13], [-13, 1], [1, 15], [15, 29], [29, 43], [43, 70]]) terrace(R, a, b, 16, s++, -1);
  const lamps: THREE.Mesh[] = []; for (const x of [-24, -10, 10, 24, 38, -38]) lamps.push(lampPost(R, x, 5.5)); for (const x of [-17, -3, 11, 25, 39, -31]) lamps.push(lampPost(R, x, 13.6));
  phoneBox(R, -14.5, 4.6); pillarBox(R, -8.0, 5.2);
  tree(R, 17.5, 4.8, 7, 21, ["#4a7a2c", "#86ad46"]); tree(R, -20, 4.8, 7, 22, ["#3f6f2a", "#7aa63e"]);
  const bz = bus(R); bz.visible = false; bz.position.set(-40, 0, 11.2);
  dressWindows(R, windowsGlow);
  // the shop fascias light up at blue hour (the truck ends on the BOOKSHOP)
  R.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && SHOP_NAMES.includes(o.userData.text as string)) { m.emissiveIntensity = 0.7; } });
  return { root: R, neon, neonGlow, list, listMat, bus: bz, lamps, rooms, windowsGlow };
}

const SHOP_NAMES = ["COFFEE HOUSE", "NEWSAGENT", "TAILORS", "BOOKSHOP", "PHARMACY", "SANDWICH BAR", "WINE MERCHANT", "BUREAU DE CHANGE"];
/** a lit shop interior right behind a terrace's shop glass (same seed as terrace(): same shop), so the glass is never a black hole */
function shopInside(R: THREE.Object3D, x0: number, x1: number, seed: number, glow: THREE.MeshStandardMaterial[]) {
  const r = rng(seed); r(); r(); r(); r(); const nm = SHOP_NAMES[Math.floor(r() * SHOP_NAMES.length)], w = x1 - x0, h = rng(seed * 7);
  const tex = canvasTex(768, 220, (c) => {
    const wall = nm === "BOOKSHOP" ? "#6a4a32" : nm === "COFFEE HOUSE" ? "#8a5a3a" : nm === "SANDWICH BAR" ? "#e8e2d4" : nm === "PHARMACY" ? "#e4eef0" : nm === "WINE MERCHANT" ? "#5a2a2a" : "#d8ccb4";
    const gr = c.createLinearGradient(0, 0, 0, 220); gr.addColorStop(0, "#fff0cc"); gr.addColorStop(0.25, wall); gr.addColorStop(1, "#3a2a20"); c.fillStyle = gr; c.fillRect(0, 0, 768, 220);
    if (nm === "SANDWICH BAR" || nm === "PHARMACY") { c.strokeStyle = "rgba(0,0,0,0.08)"; for (let x = 0; x < 768; x += 24) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x, 150); c.stroke(); } for (let y = 40; y < 150; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(768, y); c.stroke(); } }
    for (const y of [70, 110, 150]) { c.fillStyle = "rgba(60,40,25,0.9)"; c.fillRect(20, y, 728, 6);
      for (let x = 26; x < 740; ) { const bw = nm === "BOOKSHOP" ? 7 + h() * 8 : 14 + h() * 18, bh = nm === "BOOKSHOP" ? 22 + h() * 12 : 14 + h() * 16; c.fillStyle = ["#c8342a", "#2f62c9", "#f2c230", "#2fa36b", "#f4f2ec", "#8a5ac8", "#ff8a3a"][Math.floor(h() * 7)]; c.fillRect(x, y - bh, bw, bh); x += bw + (nm === "BOOKSHOP" ? 1 : 6 + h() * 8); } }
    c.fillStyle = "#2a1e16"; c.fillRect(0, 168, 768, 52); c.fillStyle = "rgba(255,230,180,0.25)"; c.fillRect(0, 168, 768, 4);
    for (let i = 0; i < 3; i++) { const lx = 128 + i * 256, lg = c.createRadialGradient(lx, 10, 2, lx, 10, 90); lg.addColorStop(0, "rgba(255,240,200,0.9)"); lg.addColorStop(1, "rgba(255,240,200,0)"); c.fillStyle = lg; c.fillRect(lx - 90, 0, 180, 100); } });
  const m = new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.4, roughness: 0.3 }); glow.push(m);
  plane(R, w - 1.4, 2.0, m, (x0 + x1) / 2, 1.5, 0.172);
  // a faint sheen on the glass in front of it
  const sh = canvasTex(256, 64, (c) => { const g2 = c.createLinearGradient(0, 0, 256, 64); g2.addColorStop(0, "rgba(255,255,255,0)"); g2.addColorStop(0.45, "rgba(255,255,255,0.16)"); g2.addColorStop(0.55, "rgba(255,255,255,0)"); c.fillStyle = g2; c.fillRect(0, 0, 256, 64); });
  plane(R, w - 1.4, 2.0, new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false }), (x0 + x1) / 2, 1.5, 0.176);
}
/** windowUnit puts its glass and glazing bars behind the wall face (inside the wall box): bring them to the face, and light some rooms */
function dressWindows(R: THREE.Object3D, glow: THREE.MeshStandardMaterial[]) {
  const roomT = canvasTex(128, 128, (c) => { const g2 = c.createLinearGradient(0, 0, 0, 128); g2.addColorStop(0, "#ffe2a8"); g2.addColorStop(1, "#c27a3c"); c.fillStyle = g2; c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#8a2a2a"; c.fillRect(0, 0, 18, 128); c.fillRect(110, 0, 18, 128); const lg = c.createRadialGradient(64, 30, 2, 64, 30, 50); lg.addColorStop(0, "rgba(255,250,230,0.9)"); lg.addColorStop(1, "rgba(255,250,230,0)"); c.fillStyle = lg; c.fillRect(0, 0, 128, 128); });
  const lit = new THREE.MeshStandardMaterial({ map: roomT, emissive: "#ffffff", emissiveMap: roomT, emissiveIntensity: 0.3, roughness: 0.2 }); glow.push(lit);
  const glass = GLASS(), wins: THREE.Mesh[] = [];
  R.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === glass && m.position.z < -0.1 && (m.geometry as THREE.PlaneGeometry).type === "PlaneGeometry") wins.push(m); });
  wins.forEach((m, i) => { m.position.z = -0.004; if (hh2(i) < 0.4) m.material = lit;
    for (const sib of m.parent!.children) { const b = sib as THREE.Mesh; const p2 = (b.geometry as THREE.BoxGeometry)?.parameters; if (b.isMesh && p2 && (p2.width === 0.035 || p2.height === 0.035)) b.position.z = 0.004; } });
}
const hh2 = (i: number) => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
