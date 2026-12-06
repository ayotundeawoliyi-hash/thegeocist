// set module "hq": the army's dugout HQ (plank walls, sandbags, log roof, a hanging lamp) with a big map of the Seine on
// a trestle table. The general points at the map, a pointer runs down the river from the Paris loop to the next loop,
// and a red pencil circle draws round it: "PARIS II". Later the poilus ask "why would this even work?".
import * as THREE from "three";
import { SetModule, pp, ck, cl, lerp, V3 } from "../core";
import type { Act } from "../cast";
import { sandbagWall, crate, glow, plankTex, B, Bs, cyl, mesh, std, stdMap, lit, ctex, rng, panel, Batch, LAT } from "../wwkit";
import { sticker, channelTex } from "../../drive/kit";
import { river, riverPts, PARIS, DECOY, RAILS, TOWNS, UV } from "../river";

const MW = 2.4, MD = 1.6, TY = 0.95, TZ = -0.6;     // map size (m), table top height, table centre z
/** map (u, v) -> set-local world point on the table top */
const mp = (u: number, v: number, dy = 0): V3 => [(u - 0.5) * MW, TY + 0.016 + dy, TZ + (v - 0.5) * MD];

const mapTex = () => ctex("fp_hqmap", 2048, 1366, (g, r) => {
  const W = 2048, H = 1366, X = (u: number) => u * W, Y = (v: number) => v * H;
  g.fillStyle = "#eadcba"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(150,110,60,${0.03 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * W, r() * H, 40 + r() * 200, 30 + r() * 120, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(120,100,70,0.22)"; g.lineWidth = 2; for (let x = 0; x < W; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // fields + forests
  for (let i = 0; i < 160; i++) { g.fillStyle = ["rgba(170,180,110,0.25)", "rgba(200,170,110,0.22)", "rgba(150,170,100,0.2)"][i % 3]; g.save(); g.translate(r() * W, r() * H); g.rotate(r() * 3); g.fillRect(-60, -40, 80 + r() * 90, 50 + r() * 60); g.restore(); }
  for (let i = 0; i < 26; i++) { const cx = r() * W, cy = r() * H, n = 14 + Math.floor(r() * 16); g.fillStyle = "rgba(90,120,70,0.5)";
    for (let k = 0; k < n; k++) { g.beginPath(); g.arc(cx + (r() - 0.5) * 220, cy + (r() - 0.5) * 140, 12 + r() * 16, 0, 7); g.fill(); } }
  // roads
  g.strokeStyle = "rgba(140,90,50,0.55)"; g.lineWidth = 5; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(r() * W, r() * H); g.quadraticCurveTo(r() * W, r() * H, r() * W, r() * H); g.stroke(); }
  // the river
  const pts = riverPts(900);
  const line = (w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.beginPath(); pts.forEach(([u, v], i) => (i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v)))); g.stroke(); };
  line(40, "#2f4f7a"); line(30, "#6f9ed0"); line(8, "#a9c8ea");
  // towns
  for (const [u, v, s] of TOWNS) { g.fillStyle = "#b07a6a"; for (let k = 0; k < 9; k++) { g.fillRect(X(u) + (r() - 0.5) * s * W, Y(v) + (r() - 0.5) * s * H, 10 + r() * 14, 10 + r() * 14); } }
  // Paris: a hatched city blob + label
  { const [u, v] = PARIS; g.fillStyle = "rgba(170,90,80,0.55)"; g.beginPath(); for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2, rr = 0.06 * (1 + 0.15 * Math.sin(a * 3)); g.lineTo(X(u + Math.cos(a) * rr), Y(v + Math.sin(a) * rr * 1.3)); } g.fill();
    g.strokeStyle = "rgba(110,50,45,0.6)"; g.lineWidth = 3; for (let k = -12; k < 12; k++) { g.beginPath(); g.moveTo(X(u - 0.06) + k * 12, Y(v - 0.08)); g.lineTo(X(u - 0.06) + k * 12 + 120, Y(v + 0.08)); g.stroke(); }
    g.fillStyle = "#2a2226"; g.font = `900 76px ${LAT}`; g.textAlign = "center"; g.fillText("PARIS", X(u), Y(v) + 26); }
  // rails: black line with ticks
  for (const rl of RAILS) { g.strokeStyle = "#1e1a1c"; g.lineWidth = 6; g.beginPath(); rl.forEach(([u, v], i) => (i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v)))); g.stroke();
    for (let i = 0; i < rl.length - 1; i++) { const [a, b] = [rl[i], rl[i + 1]], L = Math.hypot(X(b[0]) - X(a[0]), Y(b[1]) - Y(a[1])), n = Math.floor(L / 26), nx = -(Y(b[1]) - Y(a[1])) / L, ny = (X(b[0]) - X(a[0])) / L;
      for (let k = 0; k < n; k++) { const x = X(a[0]) + (X(b[0]) - X(a[0])) * (k / n), y = Y(a[1]) + (Y(b[1]) - Y(a[1])) * (k / n); g.beginPath(); g.moveTo(x - nx * 11, y - ny * 11); g.lineTo(x + nx * 11, y + ny * 11); g.lineWidth = 4; g.stroke(); } } }
  // compass + cartouche + scale
  g.save(); g.translate(170, 190); g.fillStyle = "#2a2226"; g.beginPath(); g.moveTo(0, -110); g.lineTo(22, 0); g.lineTo(0, 110); g.lineTo(-22, 0); g.fill(); g.beginPath(); g.moveTo(-110, 0); g.lineTo(0, 18); g.lineTo(110, 0); g.lineTo(0, -18); g.fill();
  g.font = `900 46px ${LAT}`; g.textAlign = "center"; g.fillText("N", 0, -124); g.restore();
  g.fillStyle = "rgba(245,236,212,0.9)"; g.fillRect(W - 640, H - 200, 600, 160); g.strokeStyle = "#2a2226"; g.lineWidth = 6; g.strokeRect(W - 640, H - 200, 600, 160);
  g.fillStyle = "#2a2226"; g.font = `900 56px ${LAT}`; g.textAlign = "center"; g.fillText("LA SEINE  ·  1918", W - 340, H - 128); g.font = `700 36px ${LAT}`; g.fillText("ÉTAT-MAJOR — SECRET", W - 340, H - 74);
  g.strokeStyle = "rgba(60,40,30,0.5)"; g.lineWidth = 10; g.strokeRect(10, 10, W - 20, H - 20);
});
const labelTex = () => ctex("fp_paris2", 512, 160, (g) => { g.clearRect(0, 0, 512, 160); g.fillStyle = "#c81e1e"; g.font = `italic 900 104px ${LAT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PARIS II", 256, 84); });
const flagTex = () => ctex("fp_flag", 256, 170, (g) => { ["#2a4fa0", "#f4f0e6", "#d0303a"].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 85.4, 0, 86, 170); }); });

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const r = rng(5);
  const plank = stdMap(plankTex("#9a7048", "hqw")), floor = stdMap(plankTex("#7e5a3a", "hqf")), beam = std("#5e3f28", 0.9);
  // floor, walls, beams, log roof
  const fl = mesh(new THREE.PlaneGeometry(9, 8), floor, 0, 0, -0.5, R); fl.rotation.x = -Math.PI / 2; fl.userData.noInk = true;
  B(R, 9, 3.2, 0.2, plank, 0, 1.6, -3.4); B(R, 0.2, 3.2, 7, plank, -4.5, 1.6, -0.4); B(R, 0.2, 3.2, 7, plank, 4.5, 1.6, -0.4);
  for (const x of [-4.3, -2.2, 0, 2.2, 4.3]) Bs(R, 0.22, 3.0, 0.22, beam, x, 0, -3.2, 0.03);
  for (const z of [-3.1, -1.0, 1.1]) for (const sx of [-4.3, 4.3]) Bs(R, 0.22, 3.0, 0.22, beam, sx, 0, z, 0.03);
  const lb = new Batch(); for (let i = 0; i < 11; i++) lb.add(new THREE.CylinderGeometry(0.17, 0.17, 9.4, 10), std(i % 2 ? "#6e4c32" : "#7a573a", 0.95), 0, 3.12, -3.3 + i * 0.36, 0, Math.PI / 2); lb.flush(R);
  sandbagWall(R, [[-4.2, -3.1], [-4.2, 1.2]], 3, 3); sandbagWall(R, [[4.2, 1.2], [4.2, -3.1]], 3, 4); sandbagWall(R, [[-4.2, -3.15], [4.2, -3.15]], 2, 5);
  // the table + map
  const tw = std("#6e4c2c", 0.85); Bs(R, MW + 0.2, 0.08, MD + 0.2, stdMap(plankTex("#8a6440", "tbl")), 0, TY - 0.08, TZ, 0.02);
  for (const sx of [-1, 1]) { const a = cyl(R, 0.05, 0.05, 1.1, tw, sx * 1.0, TY * 0.48, TZ + 0.55, 6); a.rotation.x = 0.45; const b = cyl(R, 0.05, 0.05, 1.1, tw, sx * 1.0, TY * 0.48, TZ - 0.55, 6); b.rotation.x = -0.45; }
  const map = mesh(new THREE.PlaneGeometry(MW, MD), new THREE.MeshStandardMaterial({ map: mapTex(), roughness: 1, color: "#e2d8c4" }), 0, TY + 0.005, TZ, R); map.rotation.x = -Math.PI / 2; map.userData.noInk = true;
  // map clutter: compass dividers, a mug, a phone, a candle, little flags pinned in Paris
  cyl(R, 0.05, 0.045, 0.1, std("#d8d2c0", 0.4), 0.95, TY + 0.05, TZ + 0.6, 12); cyl(R, 0.04, 0.04, 0.005, std("#3a2214", 0.3), 0.95, TY + 0.098, TZ + 0.6, 12);
  Bs(R, 0.22, 0.12, 0.16, std("#1e1e22", 0.4), -1.0, TY, TZ - 0.62, 0.02); const hs = cyl(R, 0.025, 0.025, 0.24, std("#1e1e22", 0.4), -1.0, TY + 0.15, TZ - 0.62, 8); hs.rotation.z = Math.PI / 2;
  cyl(R, 0.025, 0.025, 0.12, std("#f4ecd8", 0.6), -0.95, TY + 0.06, TZ + 0.62, 8); const cg = glow(R, -0.95, TY + 0.16, TZ + 0.62, 0.25, "#ffb860", 0.8); cg.renderOrder = 4;
  { const [x, y, z] = mp(PARIS[0], PARIS[1]); for (let k = 0; k < 3; k++) { cyl(R, 0.004, 0.004, 0.1, std("#555"), x - 0.07 + k * 0.05, y + 0.05, z - 0.05 - k * 0.02, 4); panel(R, 0.05, 0.035, new THREE.MeshBasicMaterial({ map: flagTex() }), x - 0.045 + k * 0.05, y + 0.085, z - 0.05 - k * 0.02); } }
  // the pointer stick (moves in shot hq2)
  const stick = new THREE.Group(); R.add(stick); const st = cyl(stick, 0.008, 0.016, 1.1, std("#8a5a30", 0.6), 0, 0, -0.55, 8); st.rotation.x = Math.PI / 2; cyl(stick, 0.009, 0.009, 0.04, std("#e8e0d0"), 0, 0, -0.01, 8).rotation.x = Math.PI / 2;
  // the red pencil circle + label
  const [dx, dy, dz] = mp(DECOY[0], DECOY[1], 0.004);
  const ringGeo = new THREE.RingGeometry(0.15, 0.172, 96, 1, Math.PI * 0.6, Math.PI * 2.08), ring = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: "#c81e1e", side: THREE.DoubleSide }), dx, dy, dz, R);
  ring.rotation.x = -Math.PI / 2; ring.scale.set(1.25, 1, 1); ring.userData.noInk = true;
  const lab = panel(R, 0.34, 0.106, new THREE.MeshBasicMaterial({ map: labelTex(), transparent: true, depthWrite: false }), dx + 0.08, dy + 0.002, dz - 0.25); lab.rotation.x = -Math.PI / 2; lab.userData.noInk = true;
  // the hanging lamp
  cyl(R, 0.008, 0.008, 0.9, std("#222"), 0.2, 2.6, TZ, 4); const shade = cyl(R, 0.06, 0.26, 0.18, std("#3e5a48", 0.5), 0.2, 2.12, TZ, 18); shade.userData.ink = 0.002;
  mesh(new THREE.SphereGeometry(0.07, 12, 10), lit("#fff1c8", 2.6), 0.2, 2.02, TZ, R).userData.noInk = true; glow(R, 0.2, 2.0, TZ, 0.9, "#ffcf7a", 0.75);
  const lamp = new THREE.PointLight("#ffd9a0", 6, 9, 1.4); lamp.position.set(0.2, 1.95, TZ); lamp.castShadow = false; R.add(lamp);
  // walls: flag, the channel plaque, a rifle rack, a clock, crates with a subscribe sticker
  panel(R, 1.2, 0.8, new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.9, side: THREE.DoubleSide }), -1.6, 2.2, -3.28);
  { const g = new THREE.Group(); g.position.set(1.9, 2.15, -3.28); R.add(g); B(g, 1.32, 0.56, 0.05, std("#4a3020"), 0, 0, -0.02, 0.02); panel(g, 1.2, 0.45, new THREE.MeshStandardMaterial({ map: channelTex("#2e3a5a", "#f3ead8", "QG · 1918"), roughness: 0.8 }), 0, 0, 0.02); }
  for (let k = 0; k < 4; k++) { const rf = Bs(R, 0.05, 1.3, 0.05, std("#3a2a1c"), -3.8 + k * 0.22, 0.3, -3.1, 0.01); rf.rotation.z = 0.08; }
  cyl(R, 0.2, 0.2, 0.05, std("#f3ecd8"), 0.4, 2.55, -3.27, 20).rotation.x = Math.PI / 2;
  crate(R, 3.4, -2.4, 1, 0.2); crate(R, 3.5, -1.6, 0.9, -0.1); crate(R, 3.42, -2.3, 0.8, 0.3, 0.6);
  sticker(R, 0.36, 3.3, 0.32, -1.27, -0.1);
  void r;
  return { root: R, update: ({ t }: { t: number }) => {
    // pointer: rides down the river from the Paris loop to the next loop
    const s = lerp(0.26, 0.6, cl((t - 14.7) / 1.15)), [u, v] = river(s), tip = mp(u, v, 0.01);
    stick.position.set(...tip); stick.lookAt(tip[0] + 0.25, tip[1] + 0.55, tip[2] - 1.0); stick.visible = t >= 14.5 && t < 16.4;
    // red circle draws on, then the label
    const k = cl((t - 16.0) / 0.55); ringGeo.setDrawRange(0, Math.floor(96 * k) * 6); ring.visible = t >= 16.0;
    (lab.material as THREE.MeshBasicMaterial).opacity = cl((t - 16.55) / 0.15); lab.visible = t >= 16.55;
    lamp.intensity = 6 + 0.4 * Math.sin(t * 13);
  } };
}

const C = (id: string, pose: Parameters<typeof pp>[1], face: Parameters<typeof pp>[2], t: number, seed: number, x: number, z: number, o: Partial<Act> = {}): Act => ({ ...pp(id, pose, face, t, seed), x, z, ...o });
const GEN = (t: number, pose: Parameters<typeof pp>[1], face: Parameters<typeof pp>[2]) => C("general", pose, face, t, 4, 0.25, -1.85);
const SHOTS: SetModule["shots"] = [
  // "So the army finds..." — across the table to the general jabbing at the map
  { key: "hq1", a: 12.98, tod: "golden", sunAz: 3.0, sunEl: 16, dof: 0.9, near: 0.03, shadowR: 6, fog: [40, 300], moon: false,
    cam: ck([{ t: 12.98, p: [-1.3, 1.25, 2.2], l: [0.1, 1.55, -1.6], fov: 42, roll: 0.03, e: "b" }, { t: 14.6, p: [-0.75, 1.42, 1.15], l: [0.2, 1.6, -1.7], fov: 42 }]),
    focus: [0.25, 1.6, -1.85], cast: (t) => [GEN(t, [[12.98, "rest"], [13.8, "point"]], [[12.98, "content"], [13.8, "smirk"]]), C("poilu1", "rest", [[12.98, "oh"], [14.0, "content"]], t, 1, 1.75, -1.25, { flip: true })] },
  // "...another loop of the same river" — over the map, the pointer runs down the Seine
  { key: "hq2", a: 14.6, tod: "golden", sunAz: 3.0, sunEl: 16, near: 0.02, dof: 1.3, shadowR: 4, moon: false,
    cam: (_u, t) => { const s = lerp(0.26, 0.6, cl((t - 14.7) / 1.15)), [u, v] = river(s), p = mp(u, v); const k = cl((t - 14.6) / 1.36);
      return { pos: [p[0] + 0.18, TY + 0.95 - 0.12 * k, p[2] + 0.55], look: [p[0], TY, p[2] - 0.05], fov: 40, roll: 0.02 }; },
    focus: (t) => { const s = lerp(0.26, 0.6, cl((t - 14.7) / 1.15)), [u, v] = river(s); return mp(u, v); } },
  // "...and plans a second Paris." — the red circle draws on, pull back up to the general's grin
  { key: "hq3", a: 15.96, tod: "golden", sunAz: 3.0, sunEl: 16, near: 0.02, dof: 0.9, shadowR: 6, moon: false,
    cam: ck([{ t: 15.96, p: [mp(DECOY[0], DECOY[1])[0] + 0.1, TY + 0.85, mp(DECOY[0], DECOY[1])[2] + 0.45], l: mp(DECOY[0], DECOY[1]), fov: 40, e: "s" },
      { t: 16.75, p: [mp(DECOY[0], DECOY[1])[0] + 0.15, TY + 0.95, mp(DECOY[0], DECOY[1])[2] + 0.6], l: mp(DECOY[0], DECOY[1]), fov: 40, e: "b" },
      { t: 17.5, p: [-0.2, 1.55, 1.7], l: [0.1, 1.35, -1.2], fov: 42 }]),
    focus: (t) => (t < 16.8 ? mp(DECOY[0], DECOY[1]) : [0.25, 1.6, -1.85]),
    cast: (t) => [GEN(t, [[15.96, "point"], [16.8, "hips"]], [[15.96, "smirk"], [16.8, "grin"]]), C("poilu2", "rest", [[15.96, "content"], [16.9, "wow"]], t, 2, -1.6, -1.5)] },
  // "So why would this even work?" — the poilu isn't buying it
  { key: "hq4", a: 35.34, tod: "golden", sunAz: 3.0, sunEl: 16, dof: 1.2, near: 0.03, shadowR: 6, moon: false,
    cam: ck([{ t: 35.34, p: [0.4, 1.55, 1.6], l: [1.7, 1.75, -1.25], fov: 36, roll: -0.03, e: "b" }, { t: 36.98, p: [0.9, 1.68, 0.6], l: [1.75, 1.8, -1.25], fov: 36 }]),
    focus: [1.75, 1.75, -1.25], cast: (t) => [C("poilu1", [[35.34, "rest"], [35.7, "shrug"]], [[35.34, "suspicious"], [36.4, "unimpressed"]], t, 1, 1.75, -1.25, { flip: true }), GEN(t, "rest", "content")] },
  // "Well," — the general, hands on hips, knows something
  { key: "hq5", a: 36.98, tod: "golden", sunAz: 3.0, sunEl: 16, dof: 1.2, near: 0.03, shadowR: 6, moon: false,
    cam: ck([{ t: 36.98, p: [-0.4, 1.6, 1.4], l: [0.25, 1.85, -1.85], fov: 36, roll: 0.02, e: "b" }, { t: 38.06, p: [-0.1, 1.72, 0.4], l: [0.25, 1.9, -1.85], fov: 36 }]),
    focus: [0.25, 1.85, -1.85], cast: (t) => [GEN(t, [[36.98, "hips"]], [[36.98, "smirk"], [37.6, "grin"]])] },
];
export const SETS: SetModule[] = [{ name: "hq", build, shots: SHOTS }];
