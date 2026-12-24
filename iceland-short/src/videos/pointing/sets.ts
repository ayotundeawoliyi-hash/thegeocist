// Sets for "Why Japanese Train Drivers Point at Nothing": the driver's cab of a Tokyo commuter train (a roomy toon cab;
// the city, the track, the masts and the signals stream past outside as the cab moves along -z), a station platform
// with a three-car train that pulls in or overshoots, and a small research lab. Set-local metres; y = 0 is the cab
// floor / the platform top / the lab floor.
import * as THREE from "three";
import { pbr, box, cyl, plane, rng, Live, glowPanel, canvasTex } from "../barings/real";
import { FONT } from "../yahoo/logos";

const INK = "#16161c";
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, w: 900 | 800 = 900, align: CanvasTextAlign = "center") => {
  g.font = FONT(w, px); g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(s, x, y);
};
/** a sign: a canvas texture on a plane, tagged for the lettering checks */
const sign = (p: THREE.Object3D, name: string, w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, x: number, y: number, z: number, ry = 0, glow = 0.35) => {
  const t = canvasTex(px, Math.round((px * h) / w), (g) => draw(g, px, Math.round((px * h) / w)));
  const m = glowPanel(p, w, h, t, x, y, z, glow, ry); m.userData.text = name; return m;
};

// ---------------- the city beside the line ----------------
const WIN = (base: string, lit: number) => canvasTex(256, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 512); const r = rng(base.length * 31 + Math.round(lit * 100));
  for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) { const on = r() < lit; g.fillStyle = on ? (r() < 0.5 ? "#ffe7a8" : "#cfe8ff") : "#3d4a5c"; g.fillRect(14 + i * 40, 12 + j * 31, 28, 20); }
});
const SHOP = ["RAMEN", "CAFE", "KARAOKE", "SUSHI", "BOOKS", "PHONE", "GYOZA", "MANGA", "CURRY", "SOBA"];
/** a run of city blocks along z on one side: towers with window grids, rooftop tanks, shop signs at street level */
function cityRow(p: THREE.Object3D, x0: number, side: number, z0: number, z1: number, seed: number, yBase: number) {
  const r = rng(seed), cols = ["#d8d2c6", "#c4cdd6", "#e6dfcf", "#b8c2b0", "#d9c3b0", "#9fb0c4", "#e8e4dc"];
  for (let z = z0; z < z1;) {
    const w = 8 + r() * 10, h = 8 + r() * 34, d = 10 + r() * 8, col = cols[Math.floor(r() * cols.length)];
    const x = x0 + side * (d / 2 + r() * 4);
    const t = WIN(col, 0.25), mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 12)));
    box(p, d, h, w, [pbr(col), pbr(col), pbr(col), pbr(col), mat, mat], x, yBase, z + w / 2, 0, false);
    if (r() < 0.6) cyl(p, 1.2, 1.2, 2.2, pbr("#8a96a4", { metal: 0.4, rough: 0.5 }), x + (r() - 0.5) * d * 0.5, yBase + h, z + w / 2, 12, false);
    if (r() < 0.75) { const s = SHOP[Math.floor(r() * SHOP.length)], c = ["#d8343b", "#ffd23a", "#2f62c9", "#2fbf8a", "#ff8a3a"][Math.floor(r() * 5)];
      const sg = sign(p, `shop-${s}`, 2.2, 5.5, 128, (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12);
        g.save(); g.translate(W / 2, H / 2); g.rotate(Math.PI / 2); text(g, s, 0, 0, 70, c === "#ffd23a" ? INK : "#ffffff"); g.restore(); }, x - side * (d / 2 + 0.6), yBase + 4.5 + r() * 6, z + w / 2, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0.9);
      delete sg.userData.text; }
    z += w + 0.5 + r() * 3;
  }
}

// ---------------- track ----------------
/** ballast, sleepers and two rails along z from z0 to z1 at x, rail tops at y */
function track(p: THREE.Object3D, x: number, y: number, z0: number, z1: number) {
  const L = z1 - z0, zc = (z0 + z1) / 2;
  box(p, 3.6, 0.35, L, pbr("#8a8478", { rough: 0.95 }), x, y - 0.55, zc, 0, false);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.14, 0.22), pbr("#6a6258", { rough: 0.9 }), Math.ceil(L / 0.62));
  for (let i = 0; i < sl.count; i++) { const m = new THREE.Matrix4().makeTranslation(x, y - 0.17, z0 + i * 0.62); sl.setMatrixAt(i, m); }
  sl.receiveShadow = true; p.add(sl);
  for (const s of [-1, 1]) box(p, 0.08, 0.14, L, pbr("#b8bcc2", { metal: 0.8, rough: 0.3 }), x + s * 0.53, y - 0.14, zc, 0, false);
}
/** catenary masts every `step` m on one side with a cross-arm over the track, and the contact wire */
function catenary(p: THREE.Object3D, x: number, xTrack: number, y: number, z0: number, z1: number, step = 45) {
  const m = pbr("#7d868e", { metal: 0.5, rough: 0.5 });
  for (let z = z0; z < z1; z += step) { cyl(p, 0.12, 0.15, 7.2, m, x, y - 0.6, z, 10, false); box(p, Math.abs(xTrack - x) + 1.4, 0.14, 0.14, m, (x + xTrack) / 2, y + 6.0, z, 0, false); }
  box(p, 0.03, 0.03, z1 - z0, pbr("#3a3d42"), xTrack, y + 5.3, (z0 + z1) / 2, 0, false);
}
/** a three-lamp signal on a mast; returns the lamp meshes (top red, mid yellow, bottom green) */
function signal(p: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
  cyl(g, 0.09, 0.11, 4.2, pbr("#5a6068", { metal: 0.4 }), 0, 0, 0, 10, false);
  box(g, 0.62, 1.55, 0.32, pbr("#1b1d22", { rough: 0.6 }), 0, 3.9, 0, 0.06, false);
  box(g, 0.9, 1.9, 0.04, pbr("#101114"), 0, 3.72, -0.18, 0, false); // back plate
  const lamps: THREE.MeshStandardMaterial[] = [];
  ["#ff3b2f", "#ffc22e", "#2dff7a"].forEach((c, i) => {
    const mm = new THREE.MeshStandardMaterial({ color: "#20242a", emissive: c, emissiveIntensity: 0, roughness: 0.3 });
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), mm); l.position.set(0, 5.18 - i * 0.46, 0.17); g.add(l); lamps.push(mm);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 18, 1, true, -Math.PI / 2, Math.PI), pbr("#15161a", { side: THREE.DoubleSide }));
    hood.rotation.x = Math.PI / 2; hood.position.set(0, 5.22 - i * 0.46, 0.25); g.add(hood);
  });
  return { g, lamps };
}

// ---------------- the driver's cab ----------------
export const CAB = { w: 3.0, front: -1.45, back: 1.7, h: 2.35, deskTop: 0.62, railY: -1.25 };
export type Cab = { root: THREE.Group; inner: THREE.Group; world: THREE.Group; signals: { z: number; lamps: THREE.MeshStandardMaterial[] }[];
  dial: Live; watch: Live; lever: THREE.Object3D; lamp: THREE.PointLight; glowLamp: THREE.MeshStandardMaterial; platformZ: number; sideWin: THREE.Object3D };
export function buildCab(): Cab {
  const root = new THREE.Group(), inner = new THREE.Group(), world = new THREE.Group(); root.add(world, inner);
  const W = CAB.w, F = CAB.front, B = CAB.back, H = CAB.h, wall = pbr("#c9d5cc", { rough: 0.7 }), trim = pbr("#3e464c", { rough: 0.5 });
  // floor, ceiling, back wall with a door window, right wall, left wall with the side window
  box(inner, W, 0.06, B - F, pbr("#565b60", { rough: 0.9 }), 0, -0.06, (F + B) / 2);
  box(inner, W, 0.08, B - F, pbr("#e6ece6", { rough: 0.6 }), 0, H, (F + B) / 2, 0, false);
  box(inner, W, H, 0.08, wall, 0, 0, B); box(inner, 0.7, 1.2, 0.02, pbr("#2a3440", { rough: 0.2, metal: 0.4 }), 0.6, 0.95, B - 0.05, 0, false);
  box(inner, 0.08, H, B - F, wall, W / 2, 0, (F + B) / 2);
  // left wall: below the window, above it, and a pillar each side (open window, no glass)
  box(inner, 0.08, 0.9, B - F, wall, -W / 2, 0, (F + B) / 2); box(inner, 0.08, 0.5, B - F, wall, -W / 2, 1.85, (F + B) / 2);
  box(inner, 0.08, 0.95, 1.0, wall, -W / 2, 0.9, B - 0.5); box(inner, 0.1, 1.0, 0.06, trim, -W / 2, 0.88, F + 0.08);
  const sideWin = box(inner, 0.1, 0.05, 2.05, trim, -W / 2, 0.86, F + 1.1);
  // the front: a dash under the windshield, a black frame, two panes split by a pillar (open, no glass)
  box(inner, W, 0.85, 0.1, pbr("#444c52"), 0, 0, F); box(inner, W, 0.42, 0.1, trim, 0, H - 0.42, F, 0, false);
  for (const x of [-W / 2 + 0.06, 0, W / 2 - 0.06]) box(inner, x === 0 ? 0.12 : 0.12, H - 1.27, 0.12, trim, x, 0.85, F, 0, false);
  // the desk: a sloped instrument panel, the one-handle master controller, the pocket-watch holder, the timetable
  const desk = new THREE.Group(); desk.position.set(-0.5, 0, F + 0.4); inner.add(desk);
  box(desk, 1.9, CAB.deskTop, 0.75, pbr("#4b5359", { rough: 0.6 }), 0, 0, 0, 0.03);
  const panel = box(desk, 1.9, 0.08, 0.5, pbr("#2c3236", { rough: 0.5 }), 0, CAB.deskTop + 0.04, -0.2, 0.02); panel.rotation.x = 0.55;
  const dial = new Live(512, 512), watch = new Live(256, 256);
  const dm = new THREE.Mesh(new THREE.CircleGeometry(0.17, 48), new THREE.MeshStandardMaterial({ map: dial.tex, emissive: "#ffffff", emissiveMap: dial.tex, emissiveIntensity: 0.45, roughness: 0.35 }));
  dm.position.set(-0.15, CAB.deskTop + 0.2, -0.27); dm.rotation.x = -0.55 + Math.PI * 0; dm.rotation.x = -0.6; desk.add(dm); dm.userData.text = "dial";
  const bez = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 10, 48), pbr("#b8bcc2", { metal: 0.85, rough: 0.25 })); bez.position.copy(dm.position); bez.rotation.copy(dm.rotation); desk.add(bez);
  for (const [x, c] of [[0.3, "#2dff7a"], [0.42, "#ffc22e"], [0.54, "#ff6a3b"]] as const) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), new THREE.MeshStandardMaterial({ color: "#222", emissive: c, emissiveIntensity: x === 0.3 ? 2.2 : 0.25 })); l.position.set(x, CAB.deskTop + 0.18, -0.25); l.rotation.x = -0.6; desk.add(l); }
  // pocket watch in its holder, standing on the desk facing the seat
  const holder = new THREE.Group(); holder.position.set(0.38, CAB.deskTop, 0.12); holder.rotation.x = -0.35; desk.add(holder);
  box(holder, 0.2, 0.22, 0.04, pbr("#2a2e33"), 0, 0, 0, 0.01);
  const wm = new THREE.Mesh(new THREE.CircleGeometry(0.075, 40), new THREE.MeshStandardMaterial({ map: watch.tex, emissive: "#ffffff", emissiveMap: watch.tex, emissiveIntensity: 0.35, roughness: 0.3 }));
  wm.position.set(0, 0.12, 0.026); holder.add(wm); wm.userData.text = "watch";
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 10, 40), pbr("#d9b85a", { metal: 0.9, rough: 0.25 })); ring.position.set(0, 0.12, 0.026); holder.add(ring);
  cyl(holder, 0.014, 0.014, 0.03, pbr("#d9b85a", { metal: 0.9, rough: 0.25 }), 0, 0.2, 0.026, 10);
  // the master controller: a T-handle on a quadrant
  const lever = new THREE.Group(); lever.position.set(-0.55, CAB.deskTop + 0.02, 0.1); desk.add(lever);
  box(desk, 0.26, 0.05, 0.4, pbr("#1d2125"), -0.55, CAB.deskTop, 0.08, 0.02);
  cyl(lever, 0.025, 0.025, 0.3, pbr("#c8ccd2", { metal: 0.8, rough: 0.3 }), 0, 0, 0, 10);
  const th = box(lever, 0.3, 0.05, 0.06, pbr("#e8e2d0", { rough: 0.4 }), 0, 0.3, 0, 0.02); void th;
  // timetable card on a clip
  sign(desk, "timetable", 0.28, 0.36, 256, (g, w, h) => { g.fillStyle = "#f6f2e4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a8590"; g.lineWidth = 2;
    for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(8, i * h / 10); g.lineTo(w - 8, i * h / 10); g.stroke(); }
    g.fillStyle = "#3a4050"; for (let i = 1; i < 10; i++) { g.fillRect(14, i * h / 10 - 22, 70, 12); g.fillRect(110, i * h / 10 - 22, 50, 12); } }, -0.95, CAB.deskTop + 0.2, -0.22, 0, 0.2).rotation.x = -0.6;
  // driver's seat (high-backed) and a grab bar
  const seat = new THREE.Group(); seat.position.set(-0.55, 0, F + 1.25); inner.add(seat);
  cyl(seat, 0.05, 0.08, 0.26, pbr("#2a2e33", { metal: 0.4 }), 0, 0, 0, 10); box(seat, 0.55, 0.08, 0.5, pbr("#2f5a8a", { rough: 0.8 }), 0, 0.26, 0, 0.04);
  box(seat, 0.55, 0.7, 0.1, pbr("#2f5a8a", { rough: 0.8 }), 0, 0.34, 0.27, 0.04);
  box(inner, 0.05, 0.05, 1.6, pbr("#b8bcc2", { metal: 0.8, rough: 0.3 }), W / 2 - 0.12, 1.45, 0.2, 0, false);
  // ceiling lamp (on at night)
  const glowLamp = new THREE.MeshStandardMaterial({ color: "#fff6dc", emissive: "#ffd9a0", emissiveIntensity: 0.2 });
  const lm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.22), glowLamp); lm.position.set(0, H - 0.03, 0.3); inner.add(lm);
  const lamp = new THREE.PointLight("#ffc98a", 0, 6, 1.6); lamp.position.set(-0.2, H - 0.3, 0.1); inner.add(lamp);

  // ---- outside: fixed in the world, the cab moves along -z ----
  const R = CAB.railY;
  box(world, 400, 0.2, 900, pbr("#7a7466", { rough: 1 }), 0, R - 0.9, -350, 0, false);
  track(world, 0, R, -800, 100); track(world, 4.2, R, -800, 100);
  catenary(world, -2.6, 2.1, R, -800, 100);
  const signals: Cab["signals"] = [];
  for (const z of [-70, -230, -420, -600]) { const s = signal(world, -2.3, R - 0.5, z); s.g.rotation.y = 0; signals.push({ z, lamps: s.lamps }); }
  // a low wall and fence each side, then the city
  for (const s of [-1, 1]) { box(world, 0.3, 1.1, 900, pbr("#b9b4a8"), s * 6.4, R - 0.8, -350, 0, false); }
  cityRow(world, -9, -1, -800, 100, 11, R - 0.8); cityRow(world, 13, 1, -800, 100, 12, R - 0.8);
  // an empty platform on the left ahead of the cab (shot 10/11)
  const platformZ = -340;
  box(world, 4.0, 1.25, 90, pbr("#c9c4b8", { rough: 0.9 }), -3.9, R - 0.2, platformZ - 45, 0, false);
  box(world, 0.32, 0.02, 90, pbr("#ffd23a"), -2.35, R + 1.06, platformZ - 45, 0, false);
  for (let z = platformZ - 4; z > platformZ - 90; z -= 12) { cyl(world, 0.12, 0.12, 3.2, pbr("#d0d4d8", { metal: 0.3 }), -4.6, R + 1.05, z, 10, false); }
  box(world, 4.6, 0.18, 90, pbr("#e8ecef"), -4.2, R + 4.2, platformZ - 45, 0, false);
  return { root, inner, world, signals, dial, watch, lever, lamp, glowLamp, platformZ, sideWin };
}

// ---------------- the station ----------------
export const ST = { edge: -1.55, railY: -1.1, stopZ: -8, carL: 20 };
export type Station = { root: THREE.Group; train: THREE.Group; nameLive: Live; stopSign: THREE.Object3D; board: Live; trainLights: THREE.MeshStandardMaterial[] };
function trainCar(p: THREE.Object3D, z0: number, front: boolean, stripe: string) {
  const g = new THREE.Group(); g.position.z = z0; p.add(g);
  const L = ST.carL, silver = pbr("#cfd3d8", { metal: 0.65, rough: 0.32 }), dark = pbr("#20242a", { rough: 0.4 }), y0 = -0.95, top = 2.75;
  // two long walls (platform side at x = -1.45 has openings for windows), floor, roof
  const wx = -1.45, win = [1.0, 1.85];
  box(g, 0.08, win[0] - y0, L, silver, wx, y0, L / 2); box(g, 0.08, top - win[1], L, silver, wx, win[1], L / 2);
  box(g, 0.06, 0.16, L, pbr(stripe, { rough: 0.5 }), wx - 0.02, 0.6, L / 2, 0, false); box(g, 0.06, 0.1, L, pbr(stripe, { rough: 0.5 }), wx - 0.02, 2.2, L / 2, 0, false);
  for (let i = 0; i <= 8; i++) box(g, 0.08, win[1] - win[0], 0.35, silver, wx, win[0], 0.2 + i * (L - 0.4) / 8);
  box(g, 0.08, top - y0, L, silver, 1.45, y0, L / 2, 0, false);
  box(g, 2.9, 0.08, L, pbr("#8c939a", { metal: 0.5, rough: 0.4 }), 0, top, L / 2); box(g, 2.8, 0.06, L, pbr("#b8a990"), 0, 0.0, L / 2, 0, false);
  box(g, 2.86, 0.05, L, pbr("#f2f0ea", { emissive: "#fff3d8", ei: 0.25 }), 0, top - 0.05, L / 2, 0, false); // ceiling light
  // inside: seats along the far wall, grab poles
  box(g, 0.5, 0.45, L - 2, pbr("#3a6a9a", { rough: 0.85 }), 1.1, 0, L / 2, 0, false);
  for (let i = 1; i < 6; i++) cyl(g, 0.02, 0.02, 2.7, pbr("#d0d4d8", { metal: 0.8, rough: 0.3 }), 0.4, 0, i * L / 6, 8, false);
  box(g, 3.0, 0.5, L - 1, dark, 0, y0 - 0.5, L / 2, 0, false); // under-frame
  if (front) { // the cab end: dark windshield band, headlights, destination LED
    box(g, 2.9, top - y0, 0.12, silver, 0, y0, -0.02);
    const glass = new THREE.MeshStandardMaterial({ color: "#1a2430", roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.35 });
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), glass); gl.position.set(0, 1.45, -0.1); gl.rotation.y = Math.PI; g.add(gl);
    box(g, 2.9, 0.2, 0.14, pbr(stripe), 0, 0.62, -0.05, 0, false);
    sign(g, "dest", 1.3, 0.26, 512, (c, w, h) => { c.fillStyle = "#0a0a0a"; c.fillRect(0, 0, w, h); text(c, "LOCAL  SAKURA", w / 2, h / 2, 64, "#ffb03a"); }, 0, 2.42, -0.1, Math.PI, 1.2);
  }
  return g;
}
export function buildStation(): Station {
  const root = new THREE.Group(), R = ST.railY, E = ST.edge;
  // the platform slab, edge, tactile strip, white line, canopy on pillars
  box(root, 6.0, 1.1 + 0.02, 140, pbr("#cfcac0", { rough: 0.85 }), E - 3.0, R - 0.02, 0, 0.0);
  const tile = canvasTex(256, 256, (g) => { g.fillStyle = "#f2c516"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#d9ae0a"; for (let i = 0; i < 4; i++) g.fillRect(20 + i * 60, 0, 22, 256); });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(1, 140 / 0.3);
  plane(root, 0.3, 140, new THREE.MeshStandardMaterial({ map: tile, roughness: 0.7 }), E - 0.75, 0.005, 0, 0, -Math.PI / 2);
  box(root, 0.06, 0.006, 140, pbr("#ffffff"), E - 0.25, 0, 0, 0, false);
  box(root, 0.12, 0.1, 140, pbr("#f4f1ea"), E - 0.06, -0.08, 0, 0, false);
  const pil = pbr("#dfe3e6", { metal: 0.2, rough: 0.5 });
  for (let z = -60; z <= 60; z += 10) { cyl(root, 0.14, 0.14, 3.6, pil, E - 3.2, 0, z, 12); }
  box(root, 5.2, 0.16, 140, pbr("#e9ecee", { rough: 0.6 }), E - 2.4, 3.6, 0, 0, false); box(root, 5.4, 0.08, 140, pbr("#6c7880"), E - 2.4, 3.76, 0, 0, false);
  for (let z = -55; z <= 55; z += 10) box(root, 0.6, 0.05, 2.2, pbr("#ffffff", { emissive: "#fff4dc", ei: 1.1 }), E - 1.6, 3.55, z, 0, false);
  // the far side: a wall with posters, then the city
  box(root, 0.3, 4.2, 140, pbr("#b9c4cc"), E - 6.0, 0, 0, 0, false);
  cityRow(root, 8, 1, -70, 70, 21, R - 0.6); cityRow(root, -12, -1, -70, 70, 22, R - 0.6);
  track(root, 0, R, -70, 70); track(root, 4.3, R, -70, 70);
  box(root, 60, 0.2, 140, pbr("#7a7466", { rough: 1 }), 4, R - 0.9, 0, 0, false);
  catenary(root, 7.0, 2.2, R, -60, 70, 30);
  // station name sign (hanging), a timetable board, vending machines, benches
  const nameLive = new Live(1024, 256);
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: nameLive.tex, emissive: "#ffffff", emissiveMap: nameLive.tex, emissiveIntensity: 0.55 }));
  nm.position.set(E - 1.9, 2.75, 4); nm.rotation.y = Math.PI / 2; nm.userData.text = "stationName"; root.add(nm);
  for (const dz of [-1.0, 1.0]) box(root, 0.03, 0.55, 0.03, pbr("#6c7880"), E - 1.9, 3.05, 4 + dz, 0, false);
  const board = new Live(512, 256);
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshStandardMaterial({ map: board.tex, emissive: "#ffffff", emissiveMap: board.tex, emissiveIntensity: 0.8 }));
  bm.position.set(E - 1.9, 2.75, -14); bm.rotation.y = Math.PI / 2; root.add(bm);
  for (const [z, c] of [[12, "#d8343b"], [13.05, "#2f62c9"]] as const) {
    box(root, 0.75, 1.85, 1.0, pbr(c, { rough: 0.4 }), E - 5.4, 0, z, 0.04);
    sign(root, `vend${z}`, 0.8, 1.1, 256, (g, w, h) => { g.fillStyle = "#eef4f8"; g.fillRect(0, 0, w, h); const cs = ["#d8343b", "#2fbf8a", "#ffd23a", "#2f62c9", "#ff8a3a", "#8a5a36"];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { g.fillStyle = cs[(i + j * 2) % 6]; g.beginPath(); g.roundRect(14 + i * 48, 20 + j * 82, 34, 58, 8); g.fill(); g.fillStyle = "#16161c"; g.fillRect(16 + i * 48, 84 + j * 82, 30, 6); } }, E - 4.99, 0.95, z, Math.PI / 2, 0.9);
  }
  for (const z of [-22, 20]) { box(root, 0.5, 0.42, 2.2, pbr("#2f62c9", { rough: 0.6 }), E - 5.3, 0, z, 0.03); }
  // the stop-position marker at the edge: a yellow board with the car count
  const stopSign = new THREE.Group(); stopSign.position.set(E - 0.35, 0, ST.stopZ); root.add(stopSign);
  cyl(stopSign, 0.03, 0.03, 1.45, pbr("#d0d4d8", { metal: 0.5 }), 0, 0, 0, 8);
  sign(stopSign, "stopMarker", 0.42, 0.42, 256, (g, w, h) => { g.fillStyle = "#ffd23a"; g.fillRect(0, 0, w, h); g.lineWidth = 14; g.strokeStyle = INK; g.strokeRect(7, 7, w - 14, h - 14); text(g, "8", w / 2, h * 0.55, 200, INK); }, 0, 1.65, 0, Math.PI / 2, 0.5);
  box(root, 0.5, 0.008, 0.1, pbr("#ffffff"), E - 0.4, 0.004, ST.stopZ, 0, false);
  // the train: three cars, the cab end leading toward -z
  const train = new THREE.Group(); root.add(train);
  const lightsM: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) trainCar(train, i * (ST.carL + 0.6), i === 0, "#2fae5a");
  for (const x of [-0.95, 0.95]) { const m = new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff6e0", emissiveIntensity: 2.5 }); lightsM.push(m); const l = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), m); l.position.set(x, 0.25, -0.1); l.rotation.y = Math.PI; train.add(l); }
  return { root, train, nameLive, stopSign, board, trainLights: lightsM };
}

// ---------------- the lab ----------------
export type Lab = { root: THREE.Group; chart: Live; lamps: THREE.MeshStandardMaterial[] };
export function buildLab(): Lab {
  const root = new THREE.Group();
  box(root, 9, 0.06, 8, pbr("#c9d3dc", { rough: 0.6 }), 0, -0.06, 0);
  box(root, 9, 3.4, 0.1, pbr("#e6eef2"), 0, 0, -3.5); box(root, 0.1, 3.4, 8, pbr("#dde7ec"), -4.5, 0, 0); box(root, 0.1, 3.4, 8, pbr("#dde7ec"), 4.5, 0, 0);
  box(root, 9, 0.1, 8, pbr("#f4f6f8"), 0, 3.4, 0, 0, false);
  for (const x of [-2, 0, 2]) box(root, 1.2, 0.04, 0.3, pbr("#ffffff", { emissive: "#ffffff", ei: 1.4 }), x, 3.36, -0.5, 0, false);
  const chart = new Live(1024, 768);
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.95), new THREE.MeshStandardMaterial({ map: chart.tex, emissive: "#ffffff", emissiveMap: chart.tex, emissiveIntensity: 0.5 }));
  cm.position.set(0.6, 1.85, -3.43); cm.userData.text = "chart"; root.add(cm);
  box(root, 2.75, 2.1, 0.06, pbr("#3a4450"), 0.6, 0.8, -3.47, 0, false);
  // a test bench: a desk with a panel of lamps and buttons
  box(root, 1.8, 0.75, 0.8, pbr("#8a6a4a", { rough: 0.6 }), -1.6, 0, -1.6, 0.03);
  box(root, 1.2, 0.5, 0.08, pbr("#2c3236"), -1.6, 0.75, -1.85, 0.02);
  const lamps: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.MeshStandardMaterial({ color: "#222", emissive: ["#2dff7a", "#ffc22e", "#ff3b2f", "#2dbaff"][i], emissiveIntensity: 0.3 }); lamps.push(m);
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), m); l.position.set(-2.0 + i * 0.27, 1.05, -1.8); root.add(l); }
  // shelves with binders, a plant
  for (let j = 0; j < 3; j++) { box(root, 1.6, 0.04, 0.35, pbr("#d8d2c6"), 3.4, 0.6 + j * 0.7, -3.25, 0, false);
    for (let i = 0; i < 9; i++) box(root, 0.12, 0.45, 0.28, pbr(["#d8343b", "#2f62c9", "#2fbf8a", "#ffd23a"][(i + j) % 4]), 2.75 + i * 0.16, 0.64 + j * 0.7, -3.25, 0, false); }
  cyl(root, 0.22, 0.18, 0.45, pbr("#c96a3a"), -3.7, 0, -3.0, 16); const lf = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), pbr("#4a8a3a", { rough: 0.9 })); lf.position.set(-3.7, 0.85, -3.0); lf.castShadow = true; root.add(lf);
  return { root, chart, lamps };
}
