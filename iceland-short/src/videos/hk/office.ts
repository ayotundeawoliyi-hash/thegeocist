// The open-plan office (blue carpet, green tiled wall, orange desk partitions, window wall onto the towers) with the pantry:
// a hollow fridge whose door swings open (camera can sit inside it), wall clock, a flip calendar, notes on the fridge door.
// Built in its own frame at OFFICE (far from the street). Local axes: window wall at z -8, pantry wall at x +10.
import * as THREE from "three";
import { B, Bs, cyl, panel, toon, ttoon, lit, litMap, mesh, rbox, card, subTex, ctex, CJK, LAT, fit, clockFace, calPage } from "./tl";

export const OFFICE = new THREE.Vector3(400, 0, 0);
export const TONY_DESK = { x: -2.6, z: 1.5 }, GARY_DESK = { x: 1.6, z: -3.2 };
export const FRIDGE = { x: 9.3, z: 0.6 };
export type Office = { root: THREE.Group; door: THREE.Group; inLight: THREE.MeshBasicMaterial; hourH: THREE.Object3D; minH: THREE.Object3D; pages: THREE.Object3D[]; screens: THREE.MeshBasicMaterial[];
  drops: THREE.Mesh[]; cup: THREE.Group; sunPatch: THREE.Mesh; lunch: THREE.Group };

export function buildOffice(root: THREE.Group): Office {
  const R = new THREE.Group(); R.name = "office"; R.position.copy(OFFICE); root.add(R);
  const tex = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
  // floor, ceiling, walls
  const carpet = ctex("of_carpet", 256, 256, (g, r) => { g.fillStyle = "#2f58d0"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1800; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,40,0.12)" : "rgba(255,255,255,0.06)"; g.fillRect(r() * 256, r() * 256, 2, 2); }
    g.strokeStyle = "rgba(10,20,80,0.35)"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), ttoon(tex(carpet, 10, 8))); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; fl.userData.noInk = true; R.add(fl);
  const ceil = ctex("of_ceil", 256, 256, (g) => { g.fillStyle = "#f4f4f2"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#c8c8cc"; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); });
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), ttoon(tex(ceil, 16, 13))); ce.rotation.x = Math.PI / 2; ce.position.y = 3.2; ce.userData.noInk = true; R.add(ce);
  for (let x = -8; x <= 8; x += 4) for (let z = -6; z <= 6; z += 3) { const p = panel(R, 1.2, 0.6, lit("#ffffff", 1.25), x, 3.19, z); p.rotation.x = Math.PI / 2; }
  const tiles = ctex("of_tile", 256, 256, (g) => { g.fillStyle = "#7fc29a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#5c9f78"; g.lineWidth = 6; for (let y = 0; y <= 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    for (let y = 0; y < 256; y += 64) for (let x = (y / 64) % 2 ? 64 : 0; x < 256; x += 128) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, 0, 256, 20); });
  const wallG = ttoon(tex(tiles, 8, 1.6)), wallW = toon("#f2f0ea");
  panel(R, 16, 3.2, wallG, -10, 1.6, 0, Math.PI / 2); panel(R, 16, 3.2, wallW, 10, 1.6, 0, -Math.PI / 2); panel(R, 20, 3.2, wallG, 0, 1.6, 8, Math.PI);
  // window wall onto the towers
  const view = ctex("of_view", 2048, 512, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#7fb6ea"); gr.addColorStop(1, "#d8ecf8"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
    for (let layer = 0; layer < 3; layer++) { let x = -20; while (x < 2048) { const w = 60 + r() * 120, h = 120 + layer * 80 + r() * 200, c = ["#b9c8d8", "#9fb2c8", "#c9d6e2"][layer]; g.fillStyle = c; g.fillRect(x, 512 - h, w, h);
      for (let y = 512 - h + 12; y < 500; y += 16) for (let xx = x + 6; xx < x + w - 8; xx += 13) { g.fillStyle = "rgba(60,90,130,0.35)"; g.fillRect(xx, y, 7, 8); } x += w + 6; } } });
  const vm = litMap(view, 1.05); panel(R, 20, 2.6, vm, 0, 1.5, -8.02);
  B(R, 20, 0.35, 0.2, "#e8e8e4", 0, 0.17, -7.95, 0.03); B(R, 20, 0.4, 0.2, "#e8e8e4", 0, 3.0, -7.95, 0.03); for (let x = -10; x <= 10; x += 2.5) B(R, 0.12, 3.2, 0.2, "#d0d4da", x, 1.6, -7.95, 0.02);
  for (let x = -9; x <= 9; x += 2.5) { B(R, 1.1, 0.02, 0.02, "#e0e0e0", x, 2.6, -7.86, 0.005); for (let i = 0; i < 16; i++) B(R, 2.3, 0.05, 0.02, "#e8e6e0", x + 0.25, 2.7 - i * 0.09, -7.84, 0.005); } // half-drawn blinds
  const sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshBasicMaterial({ color: "#fff2b0", transparent: true, opacity: 0.0, depthWrite: false })); sunPatch.rotation.x = -Math.PI / 2; sunPatch.position.set(-1, 0.01, -3.5); sunPatch.userData.noInk = true; R.add(sunPatch);

  // desks: two rows of three, orange partitions, monitors (lit), keyboards, mugs, plants, files, nameplates, chairs
  const screens: THREE.MeshBasicMaterial[] = [];
  const sheet = ctex("of_sheet", 512, 320, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 320); g.fillStyle = "#1f8a50"; g.fillRect(0, 0, 512, 34); g.strokeStyle = "#cfd6de"; g.lineWidth = 2;
    for (let y = 34; y < 320; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } for (let x = 0; x < 512; x += 80) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x, 320); g.stroke(); }
    g.fillStyle = "#2f5fb0"; for (let i = 0; i < 6; i++) g.fillRect(330 + i * 26, 300 - 30 - i * 30, 18, 30 + i * 30); });
  const mail = ctex("of_mail", 512, 320, (g) => { g.fillStyle = "#eef2f8"; g.fillRect(0, 0, 512, 320); g.fillStyle = "#2f5fb0"; g.fillRect(0, 0, 512, 34); g.fillStyle = "#fff"; g.textAlign = "left"; g.textBaseline = "middle"; g.font = `800 20px ${LAT}`; g.fillText("Inbox", 14, 18);
    const L = ["RE: who took my lunch", "FW: fridge rules!!", "Team lunch? (no)", "TheGeocist weekly", "Q3 numbers", "RE: RE: label your food"]; L.forEach((t, i) => { g.fillStyle = i < 2 ? "#15121a" : "#555"; g.font = `${i < 2 ? 800 : 500} 22px ${LAT}`; g.fillText(t, 20, 64 + i * 42); g.fillStyle = "#cfd6de"; g.fillRect(0, 84 + i * 42, 512, 2); }); });
  const desk = (x: number, z: number, name: string, k: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); R.add(g);
    B(g, 1.6, 0.06, 0.82, "#f4f4f2", 0, 0.75, 0, 0.02); for (const sx of [-0.74, 0.74]) B(g, 0.06, 0.72, 0.74, "#b8bcc4", sx, 0.36, 0, 0.02); Bs(g, 0.42, 0.62, 0.7, "#c8ccd4", 0.5, 0.03, 0, 0.03);
    for (let i = 0; i < 3; i++) B(g, 0.36, 0.015, 0.02, "#888", 0.5, 0.2 + i * 0.2, 0.36, 0.005);
    Bs(g, 1.66, 0.5, 0.06, "#e0662a", 0, 0.78, -0.44, 0.03); B(g, 1.7, 0.05, 0.08, "#9a4a1e", 0, 1.3, -0.44, 0.02);
    Bs(g, 0.07, 0.24, 0.07, "#2a2a30", -0.15, 0.78, -0.2, 0.01); Bs(g, 0.26, 0.02, 0.18, "#2a2a30", -0.15, 0.78, -0.2, 0.01); B(g, 0.78, 0.48, 0.05, "#2a2a30", -0.15, 1.24, -0.2, 0.02);
    const sm = litMap(k % 2 ? mail : sheet, 1.05); screens.push(sm); panel(g, 0.7, 0.42, sm, -0.15, 1.24, -0.172);
    B(g, 0.5, 0.02, 0.16, "#d8d8dc", -0.15, 0.79, 0.12, 0.005); B(g, 0.06, 0.02, 0.1, "#d8d8dc", 0.22, 0.79, 0.14, 0.01);
    cyl(g, 0.045, 0.04, 0.1, ["#e04b4b", "#ffffff", "#f2c230", "#3f8fd6"][k % 4], 0.45, 0.83, 0.1, 12);
    if (k % 2 === 0) { cyl(g, 0.08, 0.06, 0.14, "#c8643a", -0.62, 0.85, -0.25, 10); for (let i = 0; i < 6; i++) { const lf = mesh(new THREE.SphereGeometry(0.07, 8, 6), toon("#3f9a4a"), -0.62 + Math.sin(i) * 0.06, 0.98 + (i % 3) * 0.05, -0.25 + Math.cos(i) * 0.06, g); lf.scale.set(0.6, 1.3, 0.6); } }
    for (let i = 0; i < 3; i++) Bs(g, 0.07, 0.3, 0.24, ["#3f8fd6", "#e04b4b", "#f2c230"][i], 0.4 + i * 0.08, 0.78, -0.28, 0.01);
    for (let i = 0; i < 4; i++) { const p = B(g, 0.22, 0.004, 0.3, "#ffffff", 0.0 + i * 0.01, 0.785 + i * 0.004, 0.18, 0.001); p.rotation.y = i * 0.15; }
    const np = ttoon(card("np" + name, 256, 80, "#2a2a30", [[name, 40, "#ffffff", 50]], "#e2b23a")); Bs(g, 0.3, 0.09, 0.05, "#2a2a30", 0.62, 0.78, 0.3, 0.01); panel(g, 0.28, 0.08, np, 0.62, 0.825, 0.327);
    // chair (in front, +z)
    const c = new THREE.Group(); c.position.set(-0.1, 0, 0.75); g.add(c); B(c, 0.5, 0.08, 0.48, "#2f5fb0", 0, 0.5, 0, 0.04); B(c, 0.48, 0.55, 0.07, "#2f5fb0", 0, 0.86, 0.24, 0.04);
    cyl(c, 0.03, 0.03, 0.4, "#2a2a30", 0, 0.28, 0, 8); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const l = B(c, 0.3, 0.03, 0.04, "#2a2a30", Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, 0.01); l.rotation.y = -a; }
    return g; };
  const NAMES = ["MAY", "KEN", "GARY", "TONY", "JOE", "SAM"];
  [[-6.4, -3.2], [-2.6, -3.2], [1.6, -3.2], [-2.6, 1.5], [-6.4, 1.5], [1.6, 1.5]].forEach(([x, z], i) => desk(x, z, NAMES[i], i));
  // Gary's desk: Tony's lunch box sitting open
  const lunch = new THREE.Group(); lunch.position.set(GARY_DESK.x + 0.2, 0.78, GARY_DESK.z + 0.15); R.add(lunch);
  Bs(lunch, 0.28, 0.08, 0.2, "#f4f2ea", 0, 0, 0, 0.02); B(lunch, 0.26, 0.012, 0.18, "#fffdf6", 0, 0.072, 0, 0.004); for (let i = 0; i < 4; i++) Bs(lunch, 0.08, 0.025, 0.05, "#b8432f", -0.08 + i * 0.05, 0.075, -0.02 + (i % 2) * 0.05, 0.01);
  Bs(lunch, 0.06, 0.03, 0.06, "#4f9a3a", 0.08, 0.075, 0.05, 0.01); const lid = B(lunch, 0.28, 0.02, 0.2, "#f4f2ea", 0, 0.03, -0.24, 0.006); lid.rotation.x = -0.3;
  panel(lunch, 0.12, 0.04, ttoon(card("lt", 192, 64, "#ffffff", [["TONY", 32, "#c4161c", 46]], "#c4161c")), 0, 0.04, 0.102);

  // left wall: whiteboard, company sign, calendar, posters, hidden subscribe
  B(R, 0.05, 1.1, 2.0, "#f8f8f6", -9.96, 1.65, -4.4, 0.02); B(R, 0.08, 1.2, 2.1, "#b8bcc4", -9.98, 1.65, -4.4, 0.02);
  const wb = ttoon(ctex("of_wb", 512, 280, (g) => { g.fillStyle = "#fbfbf9"; g.fillRect(0, 0, 512, 280); g.strokeStyle = "#2f5fb0"; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 230); g.lineTo(150, 160); g.lineTo(260, 190); g.lineTo(460, 50); g.stroke();
    g.fillStyle = "#c4161c"; g.font = `800 34px ${LAT}`; g.fillText("LUNCH THEFTS: 7", 40, 60); g.fillStyle = "#15121a"; g.font = `500 26px ${LAT}`; g.fillText("suspects: ???", 60, 110); }));
  panel(R, 1.95, 1.05, wb, -9.93, 1.65, -4.4, Math.PI / 2);
  const geo = ttoon(card("of_geo", 768, 180, "#15121a", [["TheGeocist Ltd.", 70, "#ffffff", 96], ["地理冷知識有限公司", 145, "#e2b23a", 54]], "#e2b23a")); panel(R, 2.6, 0.61, geo, -9.94, 2.55, 0.5, Math.PI / 2);
  panel(R, 0.42, 0.16, litMap(subTex(), 1.0), -9.93, 1.05, 3.6, Math.PI / 2);
  const pages: THREE.Object3D[] = [];
  { const cal = new THREE.Group(); cal.position.set(-9.93, 1.75, 2.6); cal.rotation.y = Math.PI / 2; R.add(cal); B(cal, 0.7, 0.92, 0.03, "#8a5a3a", 0, -0.42, -0.02, 0.01);
    const P: [string, string, string, string, string][] = [["MARCH", "驚蟄", "6", "Insects Awaken · busiest day", "#d8262d"], ["FEBRUARY", "立春", "4", "", "#2f5fb0"], ["JANUARY", "小寒", "5", "", "#1f8a50"]];
    P.forEach((p, i) => { const pv = new THREE.Group(); pv.position.set(0, 0, 0.004 + i * 0.004); cal.add(pv); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.8), ttoon(calPage(p[0], p[0], p[1], p[2], p[3], p[4]), { side: THREE.DoubleSide }));
      pl.position.y = -0.42; pl.userData.noInk = true; pv.add(pl); pages.push(pv); }); cyl(cal, 0.015, 0.015, 0.68, "#888", 0, -0.02, 0.02, 6).rotation.z = Math.PI / 2; }

  // pantry: counter, cabinets, sink, microwave, kettle, water dispenser, notice board, the clock, the fridge
  const P0 = new THREE.Group(); P0.position.set(9.3, 0, -4.2); R.add(P0);
  Bs(P0, 1.2, 0.88, 3.8, "#e8e4da", 0, 0, 0, 0.03); B(P0, 1.26, 0.06, 3.86, "#3a3f47", 0, 0.91, 0, 0.02); for (let i = 0; i < 4; i++) B(P0, 0.02, 0.8, 0.9, "#d6d0c4", -0.6, 0.44, -1.4 + i * 0.95, 0.01);
  for (let i = 0; i < 3; i++) Bs(P0, 0.5, 0.8, 1.2, "#e8e4da", 0.35, 1.9, -1.25 + i * 1.25, 0.03);
  B(P0, 0.5, 0.06, 0.6, "#b8bcc4", -0.1, 0.94, 1.2, 0.02); cyl(P0, 0.02, 0.02, 0.35, "#b8bcc4", 0.2, 1.1, 1.2, 8);
  { const mw = new THREE.Group(); mw.position.set(0.1, 0.94, -1.0); P0.add(mw); Bs(mw, 0.45, 0.32, 0.6, "#2a2a30", 0, 0, 0, 0.03); panel(mw, 0.36, 0.22, toon("#3a4a5a"), -0.226, 0.16, -0.05, -Math.PI / 2); panel(mw, 0.12, 0.05, lit("#40ff80", 1.4), -0.226, 0.24, 0.22, -Math.PI / 2); }
  { cyl(P0, 0.09, 0.1, 0.24, "#e8e8e8", 0.1, 1.06, 0.1, 14); cyl(P0, 0.04, 0.05, 0.06, "#2a2a30", 0.1, 1.2, 0.1, 10); }
  { Bs(P0, 0.4, 1.1, 0.4, "#f4f4f2", -0.2, 0.0, 2.3, 0.04); cyl(P0, 0.14, 0.14, 0.42, "#a8d8f8", -0.2, 1.31, 2.3, 16).material = new THREE.MeshToonMaterial({ color: "#a8d8f8", transparent: true, opacity: 0.7 }); B(P0, 0.04, 0.06, 0.06, "#2f6fd0", -0.42, 0.8, 2.22, 0.01); B(P0, 0.04, 0.06, 0.06, "#d8262d", -0.42, 0.8, 2.38, 0.01); }
  B(R, 0.04, 0.8, 1.3, "#b8864a", 9.96, 1.7, 2.6, 0.02);
  const NOTES: [string, string, string][] = [["LABEL\nYOUR FOOD!", "#fff176", "#c4161c"], ["請勿偷食", "#ffcc80", "#15121a"], ["WHO ATE\nMY LUNCH??", "#80deea", "#15121a"], ["CLEAN\nFRIDAY", "#ffffff", "#2f5fb0"]];
  NOTES.forEach(([t, bg, fg], i) => { const tx = ctex("of_n" + i, 256, 256, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; const L = t.split("\n"); L.forEach((l, j) => fit(g, l, 128, 128 + (j - (L.length - 1) / 2) * 74, 70, 220, /[一-鿿]/.test(l) ? CJK : LAT, "900")); });
    const p = panel(R, 0.28, 0.28, ttoon(tx), 9.93, 1.95 - Math.floor(i / 2) * 0.34, 2.3 + (i % 2) * 0.4, -Math.PI / 2); p.rotation.z = (i % 2 ? 0.08 : -0.06); });
  // wall clock above the pantry
  const clock = new THREE.Group(); clock.position.set(9.9, 2.45, -2.0); clock.rotation.y = -Math.PI / 2; R.add(clock);
  const rim = cyl(clock, 0.36, 0.36, 0.08, "#c4161c", 0, 0, 0, 32); rim.rotation.x = Math.PI / 2; panel(clock, 0.64, 0.64, ttoon(clockFace()), 0, 0, 0.045);
  const hourH = new THREE.Group(); hourH.position.z = 0.05; clock.add(hourH); B(hourH, 0.035, 0.18, 0.012, "#15121a", 0, 0.08, 0, 0.005);
  const minH = new THREE.Group(); minH.position.z = 0.058; clock.add(minH); B(minH, 0.022, 0.27, 0.01, "#15121a", 0, 0.12, 0, 0.004); mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), toon("#15121a"), 0, 0, 0.065, clock).rotation.x = Math.PI / 2;
  // the fridge: hollow body, shelves, food, the empty spot labelled TONY, interior light, swinging door with magnets + notes
  const F = new THREE.Group(); F.position.set(FRIDGE.x, 0, FRIDGE.z); F.rotation.y = -Math.PI / 2; R.add(F);
  const fw = toon("#e8ecef"), fin = toon("#f6f8fa");
  B(F, 0.8, 0.05, 0.72, fw, 0, 0.05, -0.36, 0.01); B(F, 0.8, 0.06, 0.72, fw, 0, 1.85, -0.36, 0.01); B(F, 0.05, 1.86, 0.72, fw, -0.375, 0.93, -0.36, 0.01); B(F, 0.05, 1.86, 0.72, fw, 0.375, 0.93, -0.36, 0.01); B(F, 0.8, 1.86, 0.05, fin, 0, 0.93, -0.7, 0.01);
  B(F, 0.7, 0.04, 0.62, fin, 0, 1.32, -0.36, 0.01); const inLight = lit("#e8f4ff", 1.4); panel(F, 0.3, 0.06, inLight, 0, 1.79, -0.4).rotation.x = Math.PI / 2;
  const shelf = new THREE.MeshToonMaterial({ color: "#d8f0ff", transparent: true, opacity: 0.6 }); for (const y of [0.45, 0.88]) { const s = new THREE.Mesh(rbox(0.68, 0.02, 0.6), shelf); s.position.set(0, y, -0.38); F.add(s); }
  const food = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, label = "") => { Bs(F, w, h, d, c, x, y, z, Math.min(w, d) * 0.15); if (label) panel(F, w * 0.8, Math.min(0.06, h * 0.5), ttoon(card("fl" + label, 192, 64, "#ffffff", [[label, 32, "#15121a", 44]], "")), x, y + h * 0.5, z + d / 2 + 0.002); };
  food(-0.22, 0.47, -0.4, 0.2, 0.1, 0.16, "#f4f2ea", "MAY"); food(0.2, 0.47, -0.42, 0.18, 0.28, 0.12, "#ffffff", "MILK 牛奶"); food(0.24, 0.9, -0.4, 0.16, 0.12, 0.16, "#e8b04a", "KEN");
  for (let i = 0; i < 3; i++) cyl(F, 0.033, 0.033, 0.12, ["#d8262d", "#2f6fd0", "#f2c230"][i], -0.25 + i * 0.075, 0.08 + 0.06, -0.3, 12);
  food(0.18, 0.08, -0.38, 0.22, 0.16, 0.2, "#7fc29a", "SAM"); food(-0.2, 1.34, -0.42, 0.3, 0.12, 0.2, "#d8d8e8", "");
  // the empty spot: a clean rectangle + masking-tape label "TONY"
  B(F, 0.24, 0.005, 0.18, "#f8fafc", -0.12, 0.902, -0.36, 0.002);
  const tape = panel(F, 0.2, 0.05, ttoon(card("tape", 256, 64, "#f2e2b0", [["TONY", 32, "#c4161c", 46]], "")), -0.12, 0.92, -0.06); tape.rotation.x = -0.1;
  { const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.065), ttoon(card("tape2", 256, 84, "#f2e2b0", [["TONY", 42, "#c4161c", 60]], ""))); lab.rotation.set(-Math.PI / 2, 0, Math.PI); lab.position.set(-0.12, 0.906, -0.28); lab.userData.noInk = true; F.add(lab); }
  const door = new THREE.Group(); door.position.set(0.4, 0, 0.0); F.add(door);
  B(door, 0.8, 1.86, 0.06, fw, -0.4, 0.93, 0.03, 0.02); B(door, 0.04, 0.5, 0.05, "#b8bcc4", -0.72, 1.15, 0.09, 0.01);
  for (const y of [0.35, 0.8]) { B(door, 0.66, 0.1, 0.12, toon("#dfe6ec"), -0.4, y, -0.06, 0.02); }
  for (let i = 0; i < 3; i++) cyl(door, 0.03, 0.03, 0.16, ["#2fa36a", "#f2c230", "#ffffff"][i], -0.6 + i * 0.1, 0.48, -0.06, 10);
  ["LABEL\nYOUR FOOD!", "請勿偷食", "WHO ATE\nMY LUNCH??"].forEach((t, i) => { const p = panel(door, 0.22, 0.22, ttoon(ctex("of_n" + i, 256, 256, () => {})), -0.25 - (i % 2) * 0.3, 1.45 - i * 0.28, 0.064); p.rotation.z = i % 2 ? 0.1 : -0.08;
    mesh(new THREE.SphereGeometry(0.02, 8, 6), toon(["#e04b4b", "#2f6fd0", "#f2c230"][i]), -0.25 - (i % 2) * 0.3, 1.55 - i * 0.28, 0.075, door); });
  panel(door, 0.24, 0.09, litMap(subTex(), 1.0), -0.6, 0.55, 0.064);
  // Gary's coffee cup (3D, used in the spill shots) + droplets
  const cup = new THREE.Group(); R.add(cup); cyl(cup, 0.05, 0.04, 0.13, "#fbfaf6", 0, 0.065, 0, 14); cyl(cup, 0.055, 0.055, 0.02, "#3a2a22", 0, 0.135, 0, 14); cyl(cup, 0.052, 0.046, 0.04, "#a8693a", 0, 0.07, 0, 14);
  const drops: THREE.Mesh[] = []; const dm = toon("#7a4a22"); for (let i = 0; i < 26; i++) { const d = mesh(new THREE.SphereGeometry(0.03 + (i % 3) * 0.012, 8, 6), dm, 0, -50, 0, root); drops.push(d); }
  // plants, coat rack, door, water cooler at the front wall
  for (const [x, z] of [[-9.2, 7.2], [8.8, 7.0], [-9.2, -7.2]]) { cyl(R, 0.25, 0.2, 0.5, "#e8e4da", x, 0.25, z, 14); for (let i = 0; i < 9; i++) { const lf = mesh(new THREE.SphereGeometry(0.22, 8, 6), toon(i % 2 ? "#3f9a4a" : "#2f7a3a"), x + Math.sin(i * 2.1) * 0.22, 0.75 + (i % 4) * 0.22, z + Math.cos(i * 2.1) * 0.22, R); lf.scale.set(0.6, 1.4, 0.6); } }
  B(R, 1.1, 2.2, 0.08, "#8a5a3a", 4, 1.1, 7.95, 0.02); panel(R, 0.5, 0.2, ttoon(card("exit", 256, 100, "#1f8a50", [["出口 EXIT", 50, "#ffffff", 60]], "")), 4, 2.5, 7.92, Math.PI);
  // bookshelves of colourful binders along the left wall, cork board with notes, printer, boxes, water cooler
  for (const z of [-6.8, -1.6, 5.6]) { const g = new THREE.Group(); g.position.set(-9.75, 0, z); R.add(g); Bs(g, 0.45, 2.0, 1.6, "#e8e4da", 0, 0, 0, 0.03);
    for (let sh2 = 0; sh2 < 4; sh2++) { B(g, 0.46, 0.04, 1.56, "#d8d2c4", 0.0, 0.42 + sh2 * 0.46, 0, 0.01);
      for (let i = 0; i < 9; i++) { const c = ["#e04b4b", "#3f8fd6", "#f2c230", "#43a86b", "#8e5bd0", "#ef8a2e", "#2fb3b0"][(i * 3 + sh2 * 2 + Math.round(z)) % 7]; const h = 0.3 + ((i + sh2) % 3) * 0.04;
        B(g, 0.3, h, 0.12, c, 0.06, 0.44 + sh2 * 0.46 + h / 2, -0.66 + i * 0.165, 0.01); } } }
  { const cb = ttoon(ctex("of_cork", 512, 320, (g, r) => { g.fillStyle = "#c8945a"; g.fillRect(0, 0, 512, 320); for (let i = 0; i < 600; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,50,20,0.25)" : "rgba(255,220,170,0.2)"; g.fillRect(r() * 512, r() * 320, 3, 3); }
      const N = [["DEADLINE FRI", "#fff176"], ["TEAM BBQ?", "#80deea"], ["TheGeocist", "#ffffff"], ["KPI ↑", "#ffcc80"], ["打卡 9:00", "#f8bbd0"], ["NO STEALING", "#fff176"]];
      N.forEach(([t, c], i) => { g.save(); g.translate(60 + (i % 3) * 160, 70 + Math.floor(i / 3) * 150); g.rotate((r() - 0.5) * 0.2); g.fillStyle = c; g.fillRect(-60, -50, 120, 100); g.fillStyle = "#15121a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, 0, 0, 26, 108, /[\u4e00-\u9fff]/.test(t) ? CJK : LAT, "800"); g.fillStyle = "#d8262d"; g.beginPath(); g.arc(0, -40, 7, 0, 6.3); g.fill(); g.restore(); });
      g.strokeStyle = "#7a4a22"; g.lineWidth = 14; g.strokeRect(0, 0, 512, 320); }));
    panel(R, 1.6, 1.0, cb, -4.6, 1.85, 7.96, Math.PI); }
  { const pr = new THREE.Group(); pr.position.set(6.6, 0, 7.2); R.add(pr); Bs(pr, 0.9, 0.75, 0.6, "#d8d8dc", 0, 0, 0, 0.04); Bs(pr, 0.8, 0.3, 0.55, "#ececee", 0, 0.75, 0, 0.05); B(pr, 0.6, 0.02, 0.3, "#ffffff", 0, 1.06, -0.1, 0.005); panel(pr, 0.12, 0.06, lit("#40ff80", 1.3), 0.3, 0.95, -0.282, Math.PI); }
  for (const [x, z, n] of [[8.6, 6.4, 3], [-8.8, 3.2, 2], [5.2, -7.3, 2]] as [number, number, number][]) for (let i = 0; i < n; i++) Bs(R, 0.55, 0.4, 0.45, i % 2 ? "#c9a46a" : "#d8b880", x + (i % 2) * 0.1, i * 0.4, z, 0.02);
  return { root: R, door, inLight, hourH, minH, pages, screens, drops, cup, sunPatch, lunch };
}
