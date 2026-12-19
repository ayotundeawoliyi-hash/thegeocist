// The other sets: the LED studio (tax-rate screens, the million-euro stack, the profit crash), the EU building with the
// stamp desk, the paper "head office" floating in the sky, and the Court of Justice. Each has an update(id, t).
import * as THREE from "three";
import { ctex, txt, mat, tmat, mesh, box, appleMesh, geoSign, euFlag, flagPole, waveFlag, rng, TAU, V, GOLD, noteTex, coinGeo, coinMats, drawApple, star } from "./lib";
import { SKY, clouds, tree, lawnTex } from "./sets";
import { SHOTS } from "./story";

const at = (id: number) => SHOTS[id - 1].a;
const cl = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
const ease = (x: number) => 1 - Math.pow(1 - cl(x), 3);

// ================= LED studio =================
const tileTex = (c: string, key: string) => ctex("ap_tile" + key, 512, 512, (g, r) => {
  g.fillStyle = "#0d1430"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = 0.85 + r() * 0.3; const cc = new THREE.Color(c).multiplyScalar(l); g.fillStyle = "#" + cc.getHexString(); g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 6); }
});
export type Stage = { g: THREE.Group; hall: THREE.Group; update: (id: number, t: number) => void };
export const buildStage = (root: THREE.Object3D): Stage => {
  const g = new THREE.Group(); root.add(g);
  const ft = tileTex("#2f62d8", "f").clone(); ft.repeat.set(10, 10); ft.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), tmat(ft, 0.25, { metalness: 0.1 })); floor.receiveShadow = true; g.add(floor);
  const wt = tileTex("#3a6ee8", "w").clone(); wt.repeat.set(10, 4); wt.needsUpdate = true;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), tmat(wt, 0.5)); wall.position.set(0, 12, -8); wall.receiveShadow = true; g.add(wall);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), tmat(wt, 0.5)); sw.position.set(s * 16, 12, 6); sw.rotation.y = -s * Math.PI / 2; g.add(sw); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(Math.PI / 2), mat("#141a33", 0.8)); ceil.position.y = 16; g.add(ceil);
  for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.6, 0.15, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.4) }), -10 + i * 4, 15.9, 0, g);
  // the big LED screen
  const cv = document.createElement("canvas"); cv.width = 1280; cv.height = 800; const sg = cv.getContext("2d")!;
  const stex = new THREE.CanvasTexture(cv); stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = 8;
  box(g, 9.0, 5.9, 0.5, mat("#1a1d26", 0.3, 0.6), 0, 6.2, -7.6, 0.15);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 5.25), new THREE.MeshBasicMaterial({ map: stex, toneMapped: false })); scr.position.set(0, 6.2, -7.3); g.add(scr);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshStandardMaterial({ map: geoSign() })); s.position.set(3.6, 3.0, -7.3); g.add(s); } // hidden sign under the screen
  // side screens with sparkles, neon rings
  const side = ctex("ap_sideScr", 512, 768, (gg, r) => { gg.fillStyle = "#2a0b45"; gg.fillRect(0, 0, 512, 768); for (let i = 0; i < 140; i++) { gg.fillStyle = ["#ff7ad9", "#7fe7ff", "#ffffff", "#ffd36b"][i % 4]; gg.globalAlpha = 0.4 + r() * 0.6; gg.beginPath(); gg.arc(r() * 512, r() * 768, 3 + r() * 12, 0, TAU); gg.fill(); } gg.globalAlpha = 1; drawApple(gg, 256, 384, 220, "rgba(255,255,255,0.85)"); });
  for (const s of [-1, 1]) { box(g, 3.4, 5.0, 0.4, mat("#1a1d26", 0.3, 0.6), s * 6.8, 5.2, -7.2, 0.12); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 4.65), new THREE.MeshBasicMaterial({ map: side, toneMapped: false })); m.position.set(s * 6.8, 5.2, -6.98); g.add(m); }
  const rings: THREE.Mesh[] = [];
  for (const [c, r] of [["#ff5fd2", 10.4], ["#5fe6ff", 11.1]] as [string, number][]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 8, 96, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2) })); ring.position.set(0, 0, -7.95); g.add(ring); rings.push(ring); }
  // ---- the server hall (shot 18): two rows of racks, cold strip lights, the quarter's chart on the end wall, a red alarm
  const hall = new THREE.Group(); root.add(hall); hall.visible = false;
  const alarms: THREE.PointLight[] = [], beacons: THREE.Mesh[] = [];
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 44).rotateX(-Math.PI / 2), mat("#1b2030", 0.22, 0.4, {}, "hallfloor")); fl.position.z = -6; fl.receiveShadow = true; hall.add(fl);
    const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color("#5fe6ff").multiplyScalar(1.5) }), strip = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.6) });
    for (const x of [-1.35, 1.35]) mesh(new THREE.PlaneGeometry(0.08, 40).rotateX(-Math.PI / 2), cyan, x, 0.012, -6, hall);
    const wallM = mat("#151a28", 0.7, 0, {}, "hallwall");
    const back = mesh(new THREE.PlaneGeometry(14, 7), wallM, 0, 3.5, -18, hall); back.castShadow = false;
    for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(44, 7), wallM, sx * 6.5, 3.5, -6, hall); w.rotation.y = -sx * Math.PI / 2; w.castShadow = false; }
    const ce = mesh(new THREE.PlaneGeometry(14, 44).rotateX(Math.PI / 2), mat("#0e1220", 0.8, 0, {}, "hallceil"), 0, 6, -6, hall); ce.castShadow = false;
    for (const x of [-0.9, 0.9]) mesh(new THREE.BoxGeometry(0.18, 0.06, 36), strip, x, 5.95, -5, hall).castShadow = false;
    const led = ctex("ap_rackLed", 256, 512, (gg, r) => { gg.fillStyle = "#0b0e16"; gg.fillRect(0, 0, 256, 512);
      for (let y = 0; y < 24; y++) { gg.fillStyle = y % 6 === 0 ? "#3a4252" : "#262c3a"; gg.fillRect(10, y * 21 + 3, 236, 17); for (let k = 0; k < 6; k++) if (r() < 0.7) { gg.fillStyle = r() < 0.75 ? "#49f08a" : r() < 0.5 ? "#5fb8ff" : "#ffb347"; gg.fillRect(22 + k * 12, y * 21 + 9, 6, 5); } gg.fillStyle = "#11151f"; for (let k = 0; k < 9; k++) gg.fillRect(110 + k * 14, y * 21 + 6, 8, 11); } });
    const face = new THREE.MeshStandardMaterial({ map: led, emissiveMap: led, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.3 }), body = mat("#232835", 0.35, 0.5, {}, "rackbody");
    for (const sx of [-1, 1]) for (let i = 0; i < 10; i++) { const ms = [body, body, body, body, body, body]; ms[sx < 0 ? 0 : 1] = face; const rk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.7, 0.92), ms); rk.position.set(sx * 2.0, 1.35, 4 - i * 1.96); rk.castShadow = rk.receiveShadow = true; hall.add(rk); }
    box(hall, 6.5, 4.2, 0.2, mat("#1a1d26", 0.3, 0.6), 0, 3.1, -17.85, 0.08);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 3.81), new THREE.MeshBasicMaterial({ map: stex, toneMapped: false })); sc.position.set(0, 3.1, -17.73); hall.add(sc);
    { const sgn = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshStandardMaterial({ map: geoSign() })); sgn.position.set(1.44, 2.86, -9.8); sgn.rotation.y = -Math.PI / 2; hall.add(sgn); } // hidden sign on a rack end
    for (const z of [2, -8]) { const pl = new THREE.PointLight("#ff2a2a", 0, 14, 1.6); pl.position.set(0, 5.4, z); hall.add(pl); alarms.push(pl);
      const bc = mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: "#ff3030" }), 0, 5.8, z, hall); bc.castShadow = false; beacons.push(bc); }
    const fill = new THREE.PointLight("#7fb0ff", 6, 16, 1.6); fill.position.set(0, 4.5, 3); hall.add(fill); }
  // a podium
  const podium = new THREE.Group(); g.add(podium); box(podium, 3.0, 0.5, 2.6, mat("#23283a", 0.35, 0.3), 0, 0.25, 1.5, 0.12);
  for (const z of [0.18, 2.82]) mesh(new THREE.BoxGeometry(3.02, 0.06, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7fe7ff").multiplyScalar(1.8) }), 0, 0.42, z, podium);
  // the million-euro stack and the lone fifty (shot 8)
  const money = new THREE.Group(); money.position.set(-1.3, 0, -1); money.scale.setScalar(0.75); g.add(money);
  { const nt = noteTex("100"); const top = tmat(nt, 0.6), sideM = mat("#9fd3a8", 0.8); const geo = new THREE.BoxGeometry(0.9, 0.5, 0.45);
    const n = 10 * 6 * 8, inst = new THREE.InstancedMesh(geo, [sideM, sideM, top, sideM, sideM, sideM], n), M = new THREE.Matrix4(); let i = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) for (let z = 0; z < 10; z++) { M.makeTranslation(-2.4 + x * 0.95, 0.25 + y * 0.5, -2.2 + z * 0.48); inst.setMatrixAt(i++, M); }
    inst.castShadow = inst.receiveShadow = true; money.add(inst);
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.2), new THREE.MeshStandardMaterial({ map: ctex("ap_million", 640, 140, (gg) => { gg.fillStyle = "#ffffff"; gg.beginPath(); gg.roundRect(4, 4, 632, 132, 30); gg.fill(); txt(gg, "€1,000,000", 320, 74, 100, "#1d6b3a", { w: 900 }); }), transparent: true })); lb.position.set(0, 4.7, 2.5); money.add(lb); }
  const fifty = new THREE.Group(); fifty.position.set(2.0, 0, 1.8); g.add(fifty);
  { box(fifty, 1.4, 1.0, 1.4, mat("#f4f4f6", 0.3), 0, 0.5, 0, 0.1); const n = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.55), [mat("#f0a35a"), mat("#f0a35a"), tmat(noteTex("50"), 0.6), mat("#f0a35a"), mat("#f0a35a"), mat("#f0a35a")]); n.position.y = 1.03; n.rotation.y = 0.2; n.castShadow = true; fifty.add(n);
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.8), new THREE.MeshStandardMaterial({ map: ctex("ap_fiftyl", 320, 106, (gg) => { gg.fillStyle = "#ffffff"; gg.beginPath(); gg.roundRect(4, 4, 312, 98, 30); gg.fill(); txt(gg, "TAX: €50", 160, 56, 60, "#c0392b", { w: 900 }); }), transparent: true })); lb.position.set(0, 1.9, 0.3); fifty.add(lb); }
  // falling coins (shot 18)
  const coins = new THREE.InstancedMesh(coinGeo(), coinMats(), 60); coins.castShadow = true; g.add(coins);
  const r = rng(9), cs = Array.from({ length: 60 }, () => [(r() - 0.5) * 8, r() * 6, (r() - 0.5) * 4, r() * 6, r() * 6] as number[]);
  const draw = (id: number, t: number) => {
    const u = t - at(id), W = 1280, H = 800;
    sg.fillStyle = "#081032"; sg.fillRect(0, 0, W, H);
    const grd = sg.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 700); grd.addColorStop(0, "rgba(80,120,255,0.35)"); grd.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = grd; sg.fillRect(0, 0, W, H);
    sg.strokeStyle = "rgba(120,160,255,0.12)"; sg.lineWidth = 2; for (let x = 0; x < W; x += 64) { sg.beginPath(); sg.moveTo(x, 0); sg.lineTo(x, H); sg.stroke(); } for (let y = 0; y < H; y += 64) { sg.beginPath(); sg.moveTo(0, y); sg.lineTo(W, y); sg.stroke(); }
    const bar = (x: number, y: number, w: number, h: number, k: number, c: string) => { sg.fillStyle = "rgba(255,255,255,0.08)"; sg.fillRect(x, y, w, h); sg.fillStyle = c; sg.fillRect(x, y + h * (1 - k), w, h * k); };
    if (id === 4 || id === 5) {
      txt(sg, "IRELAND · COMPANY TAX", W / 2, 90, 64, "#ffffff", { w: 900, spacing: 3 });
      const k1 = ease(u / 1.2); bar(300, 200, 240, 460, k1 * 0.5, "#2fcf6a"); txt(sg, (12.5 * k1).toFixed(1) + "%", 420, 160 + 460 * (1 - k1 * 0.5), 84, "#ffffff", { w: 900 }); txt(sg, "IRELAND", 420, 710, 46, "#9fe8b8", { w: 900 });
      if (id === 5) { const k2 = 0.5 * (1 - ease((u - 1.6) / 1.4)); bar(740, 200, 240, 460, k2, "#d9dbe0"); drawApple(sg, 860, 710, 56, "#ffffff"); txt(sg, u > 2.6 ? "?!" : "", 860, 140 + 460 * (1 - k2), 96, "#ff6a6a", { w: 900 }); }
    } else if (id === 7) {
      txt(sg, "APPLE'S TAX RATE · 2014", W / 2, 90, 60, "#ffffff", { w: 900, spacing: 3 });
      const k = ease(u / 0.8); txt(sg, "0.005%", W / 2, 360, 250 * (0.6 + 0.4 * k), "#ff5a5a", { w: 900 }); drawApple(sg, W / 2, 610, 110, "#ffffff");
      txt(sg, "ON EUROPEAN PROFITS", W / 2, 730, 44, "#c9d4ff", { w: 800, spacing: 3 });
    } else if (id === 8) {
      txt(sg, "€50", 330, 360, 220, "#ffb15a", { w: 900 }); txt(sg, "PER", W / 2, 360, 80, "#ffffff", { w: 900 }); txt(sg, "€1M", 950, 360, 220, "#5ee08a", { w: 900 });
      txt(sg, "OF PROFIT", W / 2, 600, 70, "#c9d4ff", { w: 900, spacing: 4 });
    } else if (id === 18) {
      txt(sg, "APPLE · ONE QUARTER", W / 2, 80, 58, "#ffffff", { w: 900, spacing: 3 });
      sg.strokeStyle = "#ff4d5e"; sg.lineWidth = 14; sg.lineJoin = "round"; sg.beginPath();
      const pts = [[120, 420], [260, 380], [380, 400], [520, 330], [640, 350], [760, 300]], k = cl(u / 1.4);
      pts.forEach(([x, y], i) => (i ? sg.lineTo(x, y) : sg.moveTo(x, y)));
      const dx = 760 + 360 * k, dy = 300 + 360 * ease(k); sg.lineTo(dx, dy); sg.stroke();
      sg.fillStyle = "#ff4d5e"; sg.beginPath(); sg.arc(dx, dy, 20, 0, TAU); sg.fill();
      if (u > 0.6) txt(sg, "−$10 BILLION", W / 2, 640, 120, "#ff4d5e", { w: 900, ol: 10, olc: "#081032" });
      txt(sg, "ONE-TIME TAX CHARGE", W / 2, 740, 40, "#c9d4ff", { w: 800, spacing: 4 });
    }
    sg.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < H; y += 4) sg.fillRect(0, y, W, 1); // LED rows
    stex.needsUpdate = true;
  };
  const update = (id: number, t: number) => {
    if (![4, 5, 7, 8, 18].includes(id)) return;
    draw(id, t);
    if (id === 18) { const on = t > 61.7, k = on ? 0.5 + 0.5 * Math.sin(t * 9) : 0; alarms.forEach((a) => (a.intensity = 140 * k)); beacons.forEach((b) => ((b.material as THREE.MeshBasicMaterial).color.setRGB(on ? 1.2 + 1.8 * k : 0.4, on ? 0.15 : 0.05, on ? 0.15 : 0.05))); }
    money.visible = fifty.visible = false; podium.visible = id === 7 || id === 8 || id === 18;
    rings.forEach((rg, i) => (rg.rotation.z = Math.sin(t * 0.6 + i) * 0.08));
    coins.visible = false; const u = t - at(18), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    if (false as boolean) cs.forEach((c, i) => { const tt = Math.max(0, u - c[3] * 0.25); const y = 9 + c[1] - tt * tt * 6; e.set(tt * c[4], tt * 3, 0); q.setFromEuler(e); M.compose(V(c[0], Math.max(0.05, y), c[2] + 1.5), q, V(1, 1, 1)); coins.setMatrixAt(i, M); });
    coins.instanceMatrix.needsUpdate = true;
  };
  return { g, hall, update };
};

// ================= the EU building + stamp desk =================
export type EU = { g: THREE.Group; update: (id: number, t: number) => void };
export const buildEU = (root: THREE.Object3D): EU => {
  const g = new THREE.Group(); root.add(g); SKY(g, 900, "night");
  const lt = lawnTex().clone(); lt.repeat.set(10, 10); lt.needsUpdate = true;
  mesh(new THREE.CircleGeometry(300, 48).rotateX(-Math.PI / 2), tmat(lt, 0.9), 0, 0, 0, g);
  const pav = ctex("ap_euPav", 512, 512, (gg, r) => { gg.fillStyle = "#d8d8dc"; gg.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { gg.fillStyle = `hsl(220,6%,${78 + r() * 10}%)`; gg.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } }).clone(); pav.repeat.set(8, 6); pav.needsUpdate = true;
  mesh(new THREE.BoxGeometry(60, 0.1, 40), tmat(pav, 0.7), 0, 0.05, -6, g);
  // a curved glass HQ with white fins
  const glass = mat("#3c5f94", 0.08, 0.5, { emissive: new THREE.Color("#ffc070"), emissiveIntensity: 0.3, side: THREE.DoubleSide }, "euglass"), white = mat("#f2f2f4", 0.45);
  const hq = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 24, 64, 1, true, -0.75, 1.5), glass); hq.position.set(0, 12, 0); g.add(hq);
  // (open cylinder: the visible face is the arc toward +z) -> push it back
  hq.position.z = -40;
  for (let i = 0; i <= 14; i++) { const a = -0.75 + (i / 14) * 1.5; const fin = mesh(new THREE.BoxGeometry(0.22, 24, 0.6), white, Math.sin(a) * 22.3, 12, -40 + Math.cos(a) * 22.3, g); fin.rotation.y = a; }
  for (let f = 0; f < 8; f++) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(22.5, 22.5, 0.3, 64, 1, true, -0.75, 1.5), mat("#f2f2f4", 0.45, 0, { side: THREE.DoubleSide }, "ds2")); ring.position.set(0, 1 + f * 3, -40); g.add(ring); }
  box(g, 34, 1.2, 12, white, 0, 24.6, -26, 0.2);
  const em = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshStandardMaterial({ map: euFlag(), roughness: 0.5 })); em.position.set(0, 20, -17.8); g.add(em);
  const flags: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) flags.push(flagPole(g, euFlag(), -12 + i * 3, -12, 8, 2.2));
  for (const x of [-22, 22, -28, 28]) tree(g, x, -8, 1.6, x + 99);
  // Brussels skyline at night: towers with lit windows
  { const wt = ctex("ap_nightWin", 128, 256, (gg, r) => { gg.fillStyle = "#121a30"; gg.fillRect(0, 0, 128, 256); for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) { gg.fillStyle = r() < 0.55 ? `hsl(${38 + r() * 10},90%,${62 + r() * 18}%)` : "#1c2540"; gg.fillRect(6 + x * 20, 6 + y * 16, 12, 9); } });
    const tm = new THREE.MeshStandardMaterial({ map: wt, emissiveMap: wt, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.1, roughness: 0.6 }); tm.userData.noInk = true;
    const r = rng(31); for (let i = 0; i < 26; i++) { const a = -1.25 + (i / 25) * 2.5, d = 85 + r() * 40, h = 14 + r() * 34, w = 7 + r() * 8; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), tm); b.position.set(Math.sin(a) * d, h / 2, -Math.cos(a) * d); b.rotation.y = -a; b.userData.noInk = true; g.add(b); } }
  // the desk with the case file and the stamp mark
  const desk = new THREE.Group(); desk.position.set(0, 0, 2); g.add(desk);
  box(desk, 4.2, 0.2, 2.2, mat("#8a5a34", 0.45), 0, 1.15, 0, 0.06); for (const [x, z] of [[-1.9, -0.9], [1.9, -0.9], [-1.9, 0.9], [1.9, 0.9]]) box(desk, 0.16, 1.1, 0.16, mat("#6b4428", 0.5), x, 0.55, z, 0.04);
  const doc = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ctex("ap_doc", 390, 510, (gg) => { gg.fillStyle = "#fbfaf4"; gg.fillRect(0, 0, 390, 510); txt(gg, "CASE FILE", 195, 50, 34, "#1f3a8a", { w: 900, spacing: 3 }); txt(gg, "APPLE / IRELAND", 195, 100, 30, "#2b2b33", { w: 800 }); for (let i = 0; i < 12; i++) { gg.fillStyle = "rgba(40,40,50,0.35)"; gg.fillRect(40, 150 + i * 26, 230 + ((i * 37) % 80), 8); } txt(gg, "subscribe · TheGeocist", 195, 490, 14, "rgba(40,40,50,0.4)", { w: 600 }); }), roughness: 0.8 }));
  doc.position.set(0.25, 1.26, -0.6); doc.rotation.y = 0.08; desk.add(doc);
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ctex("ap_illegal", 480, 200, (gg) => { gg.clearRect(0, 0, 480, 200); gg.strokeStyle = "#d8262e"; gg.lineWidth = 14; gg.strokeRect(14, 14, 452, 172); txt(gg, "ILLEGAL", 240, 104, 110, "#d8262e", { w: 900, spacing: 4 }); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  mark.position.set(0.25, 1.275, -0.5); mark.rotation.y = -0.15; desk.add(mark);
  const update = (id: number, t: number) => { if (id !== 6 && id !== 11) return; for (const f of flags) waveFlag(f, t); desk.visible = id === 11; mark.visible = id === 11 && t > STAMP_T; const k = cl((t - STAMP_T) * 8); mark.scale.setScalar(1.25 - 0.25 * k); };
  return { g, update };
};
export const STAMP_T = 37.35; // "illegal" in the voice

// ================= the paper head office in the sky =================
const paperTex = () => ctex("ap_paperHQ", 512, 768, (g, r) => {
  g.fillStyle = "#fbf8ef"; g.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 30; i++) { g.strokeStyle = "rgba(120,160,220,0.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 40 + i * 26); g.lineTo(512, 40 + i * 26); g.stroke(); }
  g.strokeStyle = "#3b3b46"; g.lineWidth = 5; g.lineCap = "round";
  const wob = (x0: number, y0: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0 + (r() - 0.5) * 4, y0 + (r() - 0.5) * 4); g.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * 8, (y0 + y1) / 2 + (r() - 0.5) * 8, x1, y1); g.stroke(); };
  for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { const X = 70 + x * 140, Y = 200 + y * 120; wob(X, Y, X + 90, Y); wob(X + 90, Y, X + 90, Y + 80); wob(X + 90, Y + 80, X, Y + 80); wob(X, Y + 80, X, Y); }
  wob(200, 700, 200, 768); wob(310, 700, 310, 768); wob(200, 700, 310, 700);
  txt(g, "HEAD OFFICE", 256, 90, 64, "#3b3b46", { w: 800, italic: true });
  g.save(); g.globalAlpha = 0.9; g.strokeStyle = "#3b3b46"; g.lineWidth = 5; g.translate(256, 150); g.scale(60, -60); g.beginPath(); // the apple, as a doodle
  g.restore(); drawApple(g, 430, 150, 54, "rgba(59,59,70,0.85)");
});
export type Paper = { g: THREE.Group; update: (id: number, t: number) => void };
export const buildPaper = (root: THREE.Object3D): Paper => {
  const g = new THREE.Group(); root.add(g); SKY(g);
  clouds(g, 40, 51, 0, 0, 70, -12, -6, 3.6); clouds(g, 10, 52, 0, -40, 90, 10, 40, 3);
  const base = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), (() => { const m = mat("#ffffff", 0.9, 0, { emissive: new THREE.Color("#c9dcf0"), emissiveIntensity: 0.55 }, "cloud"); m.userData.noInk = true; return m; })()); base.scale.set(7, 1.6, 5); base.position.y = -0.6; g.add(base);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 3), base.material); p.position.set(Math.cos(a) * 5.2, -0.2, Math.sin(a) * 3.4); p.scale.set(1.3, 0.9, 1.1); g.add(p); }
  const hinge = new THREE.Group(); hinge.position.set(0, 1.08, 0.0); g.add(hinge);
  const pm = new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.9, side: THREE.DoubleSide });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6.3, 0.04), [mat("#efeadc"), mat("#efeadc"), mat("#efeadc"), mat("#efeadc"), pm, pm]); sheet.position.y = 3.15; sheet.castShadow = true; hinge.add(sheet);
  for (const s of [-1, 1]) { const tab = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), mat("#efeadc", 0.9, 0, { side: THREE.DoubleSide }, "ds")); tab.position.set(s * 1.4, 0.45, -0.45); tab.rotation.x = -Math.PI / 2 + 0.3; hinge.add(tab); } // the fold-out stand
  const chair = new THREE.Group(); chair.position.set(-2.3, 0.7, 2.8); g.add(chair);
  { const m = mat("#2b2d33", 0.35, 0.3); box(chair, 1, 0.16, 1, m, 0, 1.0, 0, 0.06); box(chair, 1, 1.1, 0.14, m, 0, 1.6, -0.45, 0.06); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), mat("#9aa0aa", 0.3, 0.7), 0, 0.5, 0, chair); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6).rotateZ(Math.PI / 2), mat("#9aa0aa", 0.3, 0.7), Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3, chair).rotation.y = -a; } }
  const flagG = new THREE.Group(); flagG.position.set(1.9, 0.7, 2.6); g.add(flagG);
  const blank = flagPole(flagG, ctex("ap_blank", 64, 32, (gg) => { gg.fillStyle = "#ffffff"; gg.fillRect(0, 0, 64, 32); }), 0, 0, 5, 2.2);
  const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("ap_q", 128, 128, (gg) => { gg.clearRect(0, 0, 128, 128); txt(gg, "?", 64, 70, 110, "#ffffff", { w: 900, ol: 12, olc: "#2b2b33" }); }), depthWrite: false })); q.scale.set(1.6, 1.6, 1); g.add(q);
  // profits flowing in: coins arcing from the left
  const coins = new THREE.InstancedMesh(coinGeo(), coinMats(), 30); g.add(coins);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), new THREE.MeshStandardMaterial({ map: geoSign(), side: THREE.DoubleSide })); sign.position.set(-1.1, 6.6, -0.6); sign.rotation.z = 0.1; g.add(sign); // tiny secret sign stuck on the back
  const M = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler();
  const update = (id: number, t: number) => {
    if (id !== 9 && id !== 10) return;
    const fall = id === 10 ? ease((t - 32.86) / 0.6) : 0;
    hinge.rotation.x = -fall * (Math.PI / 2 - 0.05) + (1 - fall) * 0.04 * Math.sin(t * 2.4);
    hinge.rotation.z = (1 - fall) * 0.03 * Math.sin(t * 1.7);
    chair.visible = id === 10; chair.scale.setScalar(Math.max(0.001, ease((t - 31.6) * 4))); chair.rotation.y = t * 0.6;
    flagG.visible = id === 10; flagG.scale.setScalar(Math.max(0.001, ease((t - 33.84) * 4))); waveFlag(blank, t, 0.16);
    q.visible = id === 10 && t > 31.6; q.position.set(-2.3, 4.0 + 0.2 * Math.sin(t * 4), 2.8);
    coins.visible = id === 9;
    for (let i = 0; i < 30; i++) { const u = ((t * 0.55 + i / 30) % 1); const x = -14 + u * 13.6, y = 1.5 + 7 * Math.sin(u * Math.PI) * 0.7 + u * 1.5, z = 1.2 + Math.sin(i * 7) * 0.8; e.set(t * 3 + i, i, 0); qq.setFromEuler(e); const s = u > 0.95 ? (1 - u) * 20 : 1; M.compose(V(x, y, z), qq, V(s, s, s)); coins.setMatrixAt(i, M); }
    coins.instanceMatrix.needsUpdate = true;
  };
  void star;
  return { g, update };
};

// ================= the Court of Justice =================
const woodTex = (c: string, key: string) => ctex("ap_wood" + key, 512, 512, (g, r) => {
  g.fillStyle = c; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; g.fillRect(0, i * 32, 512, 2); for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(60,30,10,${0.05 + r() * 0.06})`; g.lineWidth = 2; g.beginPath(); const y = i * 32 + 4 + r() * 24; g.moveTo(0, y); g.bezierCurveTo(170, y + (r() - 0.5) * 10, 340, y + (r() - 0.5) * 10, 512, y); g.stroke(); } }
});
export type Court = { g: THREE.Group; update: (id: number, t: number) => void };
export const buildCourt = (root: THREE.Object3D): Court => {
  const g = new THREE.Group(); root.add(g);
  const fl = woodTex("#8a5632", "floor").clone(); fl.repeat.set(6, 6); fl.needsUpdate = true;
  mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), tmat(fl, 0.45), 0, 0, 0, g).receiveShadow = true;
  const carpet = mesh(new THREE.BoxGeometry(5, 0.03, 18), mat("#8e1f2c", 0.9), 0, 0.015, 2, g); void carpet;
  const wallM = mat("#efe6d2", 0.85), panel = tmat(woodTex("#9a6238", "panel"), 0.5);
  mesh(new THREE.PlaneGeometry(40, 16), wallM, 0, 8, -9, g).castShadow = false; mesh(new THREE.BoxGeometry(40, 3.2, 0.2), panel, 0, 1.6, -8.9, g);
  for (const s of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(30, 16), wallM, s * 14, 8, 5, g); w.rotation.y = -s * Math.PI / 2; w.castShadow = false; const p = mesh(new THREE.BoxGeometry(0.2, 3.2, 30), panel, s * 13.9, 1.6, 5, g); void p; }
  mesh(new THREE.PlaneGeometry(40, 40).rotateX(Math.PI / 2), mat("#f4efe2", 0.9), 0, 12, 0, g).castShadow = false;
  { const fw = mesh(new THREE.PlaneGeometry(30, 16), wallM, 0, 8, 17, g); fw.rotation.y = Math.PI; fw.castShadow = false; mesh(new THREE.BoxGeometry(30, 3.2, 0.2), panel, 0, 1.6, 16.9, g).castShadow = false;
    for (const x of [-3, 3]) { box(g, 2.4, 5, 0.3, panel, x, 2.5, 16.8, 0.05); mesh(new THREE.SphereGeometry(0.1, 10, 8), GOLD(), x + (x < 0 ? 0.9 : -0.9), 2.5, 16.6, g); }
    const clock = mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.15, 32).rotateX(Math.PI / 2), mat("#ffffff", 0.4), 0, 8.5, 16.85, g); void clock; }
  for (const x of [-10, -5, 5, 10]) { mesh(new THREE.CylinderGeometry(0.55, 0.6, 12, 20), mat("#f4efe4", 0.6), x, 6, -8.2, g); box(g, 1.6, 0.5, 1.6, mat("#e9e2d2", 0.6), x, 0.25, -8.2, 0.05); }
  // the judges' bench (high), emblem, EU flag, name plate
  box(g, 14, 2.6, 2.2, panel, 0, 1.3, -5.6, 0.1); box(g, 14.4, 0.25, 2.6, mat("#6b3f22", 0.4), 0, 2.7, -5.6, 0.06); box(g, 15, 0.8, 4, panel, 0, 0.4, -6.2, 0.06);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.9), new THREE.MeshStandardMaterial({ map: ctex("ap_cjeu", 768, 116, (gg) => { gg.fillStyle = "#c9a24a"; gg.fillRect(0, 0, 768, 116); txt(gg, "COURT OF JUSTICE · EU", 384, 62, 60, "#3a2a14", { w: 900, spacing: 4 }); }), roughness: 0.3, metalness: 0.4 }));
  plate.position.set(0, 1.6, -4.48); g.add(plate);
  const emb = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshStandardMaterial({ map: euFlag(), roughness: 0.5 })); emb.position.set(0, 8.2, -8.85); g.add(emb);
  mesh(new THREE.TorusGeometry(2.3, 0.14, 10, 64), GOLD(), 0, 8.2, -8.8, g);
  const ef = flagPole(g, euFlag(), 8.5, -7.4, 7, 2.4); const fe = new THREE.Group(); void fe;
  box(g, 0.5, 0.25, 0.35, mat("#6b3f22", 0.4), 2.2, 2.95, -5.3, 0.05); // sound block
  // two counsel tables facing the bench
  for (const s of [-1, 1]) { const tb = new THREE.Group(); tb.position.set(s * 4.6, 0, 1); g.add(tb); box(tb, 5, 0.18, 1.8, mat("#7a4a28", 0.45), 0, 1.15, 0, 0.05); box(tb, 4.8, 1.0, 0.1, panel, 0, 0.6, 0.8, 0.03); for (let k = 0; k < 3; k++) box(tb, 0.9, 0.04, 1.2, mat("#fbfaf4", 0.8), -1.6 + k * 1.5, 1.26, -0.1, 0.01);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshStandardMaterial({ map: s < 0 ? ctex("ap_tagA", 360, 90, (gg) => { gg.fillStyle = "#ffffff"; gg.fillRect(0, 0, 360, 90); txt(gg, "APPLE + IRELAND", 180, 48, 36, "#2b2b33", { w: 900 }); }) : ctex("ap_tagB", 360, 90, (gg) => { gg.fillStyle = "#1f3a8a"; gg.fillRect(0, 0, 360, 90); txt(gg, "EUROPEAN COMMISSION", 180, 48, 28, "#ffcc00", { w: 900 }); }) }));
    tag.position.set(0, 0.85, 0.86); tb.add(tag); }
  // gallery benches + a hidden plaque
  for (let row = 0; row < 3; row++) for (const s of [-1, 1]) box(g, 7, 0.9, 0.7, panel, s * 5.5, 0.45, 6 + row * 2, 0.06);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.62), new THREE.MeshStandardMaterial({ map: geoSign() })); s.position.set(-13.8, 5.4, -2); s.rotation.y = Math.PI / 2; g.add(s); }
  // windows with light
  for (const z of [-2, 4, 10]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff6dc").multiplyScalar(1.3) })); w.position.set(s * 13.85, 7, z); w.rotation.y = -s * Math.PI / 2; g.add(w); }
  // confetti (shot 16)
  const N = 260, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.24), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), N); g.add(conf);
  const r = rng(61), cf = Array.from({ length: N }, () => [(r() - 0.5) * 14, r() * 10, (r() - 0.5) * 8, r() * TAU, 0.6 + r()] as number[]); const col = new THREE.Color();
  cf.forEach((_, i) => conf.setColorAt(i, col.set(["#ff5f6d", "#ffd23a", "#4fd6ff", "#7cf07a", "#ff8cf0", "#ffffff"][i % 6])));
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const update = (id: number, t: number) => {
    if (![14, 16, 17].includes(id)) return;
    waveFlag(ef, t, 0.06);
    conf.visible = id === 16; const u = t - at(16);
    if (id === 16) { cf.forEach((c, i) => { const y = 11 - ((u * c[4] * 2.2 + c[1]) % 11); e.set(u * 4 + c[3], u * 3 + i, 0); q.setFromEuler(e); M.compose(V(c[0] + Math.sin(u * 2 + i) * 0.4, y, c[2] + 1), q, V(1, 1, 1)); conf.setMatrixAt(i, M); }); conf.instanceMatrix.needsUpdate = true; }
  };
  void sm; void appleMesh; void mesh;
  return { g, update };
};
