// The back garden (set-local origin): a London terrace's long lawn with mowing stripes, close-board fences, borders,
// an apple tree, the shed at the far end (front z = +1, x -1.3..1.3, door left, window right), the house's brick rear
// at z = 15.5, neighbours' gardens either side (trampoline, washing line, sheds, trees), the next road's backs behind,
// a hazy skyline far off. Live parts: the shed's sign + address board (painted over), the appointment sign, the #1
// plaque, the telescopic ranking pole + split-flap board, fairy lights, the laptop, the phone, the microwave, the
// bistro table. buildInside(): the shed's inside, opened up for the camera.
import * as THREE from "three";
import { T, pbr, pbrTex, box, cyl, plane, put, canvasTex, glowPanel, windowUnit, rng, Live, GLASS, mesh } from "../barings/real";
import { FONT } from "../yahoo/logos";
import { TK, tree, shrub, fenceRun, Fairy, wheelieBin, bbq, sofa, bistroSet, chair, washingLine, trampoline, blob, TABLE_H } from "./kit";
import { M } from "./story";

export const tagT = <O extends THREE.Object3D>(o: O, name: string) => { o.userData.text = name; return o; };
export const SHED = { x0: -1.3, x1: 1.3, z0: -1.0, z1: 1.0, eave: 1.95, ridge: 2.45, base: 0.12 };
export const POLE = { x: 2.75, z: 0.4 };
const WOOD = "#b27a44";

/** a whole row of terrace-house backs along x at z (facing +z when face = 1) */
function houseBacks(p: THREE.Object3D, z: number, x0: number, x1: number, seed: number, face: 1 | -1, ours = false) {
  const g = new THREE.Group(); g.position.z = z; g.rotation.y = face > 0 ? 0 : Math.PI; p.add(g); const r = rng(seed);
  for (let x = x0; x < x1; x += 9) {
    const cx = x + 4.5, col = ["#a8674a", "#9a5a3e", "#b8805a", "#8a4f3a", "#a07050"][Math.floor(r() * 5)], H = 6.4;
    box(g, 9, H, 9, pbrTex(T.brick(col), 9 / 3.2, H / 3.2, { rough: 0.9 }), cx, 0, -4.5);
    // slate roof (two pitches) + chimney stack on the party wall
    const roof = box(g, 9.05, 0.2, 5.4, pbrTex(TK.slate(), 9 / 2, 5.4 / 2, { rough: 0.7 }), cx, 0, 0, 0.02); roof.position.set(cx, H + 1.45, -2.2); roof.rotation.x = -0.6;
    const roof2 = box(g, 9.05, 0.2, 5.4, pbrTex(TK.slate(), 9 / 2, 5.4 / 2, { rough: 0.7 }), cx, 0, 0, 0.02); roof2.position.set(cx, H + 1.45, -6.8); roof2.rotation.x = 0.6;
    box(g, 1.0, 2.6, 0.7, pbrTex(T.brick(col), 0.4, 1, { rough: 0.9 }), x + 0.05, H + 1.0, -4.5, 0.02);
    for (let k = 0; k < 3; k++) cyl(g, 0.11, 0.13, 0.4, pbr("#b0603a", { rough: 0.8 }), x - 0.25 + k * 0.25, H + 3.6, -4.5, 10);
    // rear extension on one side (kitchen), French doors, sash windows upstairs, a drainpipe
    const ext = r() < 0.7; const ex = ext ? (r() < 0.5 ? -1 : 1) : 0;
    if (ext) { box(g, 4.2, 3.0, 3.0, pbrTex(T.brick(col), 4.2 / 3.2, 1, { rough: 0.9 }), cx + ex * 2.4, 0, 1.5); box(g, 4.4, 0.18, 3.2, pbr("#3a3a3e", { rough: 0.8 }), cx + ex * 2.4, 3.0, 1.5, 0.02);
      windowUnit(g, 2.6, 2.1, cx + ex * 2.4, 0.1, 3.01, { frame: "#f4f4f2", bars: [2, 0], sill: "" }); }
    windowUnit(g, 1.6, 2.1, cx - ex * 2.2, 0.1, 0.01, { frame: "#f4f4f2", bars: [1, 0], sill: "" });
    for (const s of [-1, 1]) windowUnit(g, 1.1, 1.6, cx + s * 2.1, 3.7, 0.01, { frame: "#f4f4f2", bars: [1, 1], sill: "#e8e2d6" });
    cyl(g, 0.05, 0.05, H, pbr("#1e1e22", { rough: 0.5 }), x + 8.6, 0, 0.12, 8); box(g, 9, 0.12, 0.16, pbr("#1e1e22", { rough: 0.5 }), cx, H - 0.1, 0.06);
    if (ours && x === -4.5) { /* our own back door step */ box(g, 1.8, 0.16, 0.5, pbr("#a9a49a", { rough: 0.8 }), cx - ex * 2.2, 0, 0.25, 0.02); }
  }
  return g;
}
/** a far skyline: flat painted silhouette (towers, a pointed glass spire) that takes the sky's haze colour */
function skyline(p: THREE.Object3D, z: number, seed: number, w: number, h: number, near: boolean) {
  const t = canvasTex(2048, 360, (c) => {
    c.clearRect(0, 0, 2048, 360); const r = rng(seed);
    for (let i = 0; i < (near ? 70 : 40); i++) { const x = r() * 2048, bw = 30 + r() * (near ? 70 : 110), bh = 40 + r() * (near ? 140 : 220);
      c.fillStyle = near ? "#8a8f9c" : "#a8b0c0"; c.fillRect(x, 360 - bh, bw, bh);
      c.fillStyle = near ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.12)"; for (let yy = 360 - bh + 8; yy < 355; yy += 12) c.fillRect(x + 4, yy, bw - 8, 3); }
    if (!near) { c.fillStyle = "#9aa6ba"; c.beginPath(); c.moveTo(1240, 360); c.lineTo(1300, 20); c.lineTo(1310, 0); c.lineTo(1318, 22); c.lineTo(1372, 360); c.fill();
      c.fillStyle = "#94a0b2"; c.fillRect(760, 150, 90, 210); c.beginPath(); c.ellipse(805, 150, 45, 24, 0, Math.PI, 0); c.fill(); c.fillRect(1520, 110, 70, 250); }
  });
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false, color: "#ffffff" });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); pl.position.set(0, h / 2 - 2, z); pl.renderOrder = -1; p.add(pl);
  return m;
}
/** soft painted cumulus far behind everything */
function clouds(p: THREE.Object3D, z: number, y: number) {
  const t = canvasTex(2048, 512, (c) => {
    c.clearRect(0, 0, 2048, 512); const r = rng(77);
    for (let k = 0; k < 9; k++) { const cx = 120 + k * 230 + r() * 80, cy = 220 + r() * 160, s = 70 + r() * 70;
      for (let i = 0; i < 26; i++) { const x = cx + (r() - 0.5) * s * 3, yy = cy - Math.abs(r() - 0.5) * s * 1.2, rad = s * (0.35 + r() * 0.5);
        const gr = c.createRadialGradient(x, yy - rad * 0.3, rad * 0.1, x, yy, rad); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.7, "rgba(238,242,250,0.75)"); gr.addColorStop(1, "rgba(220,228,242,0)");
        c.fillStyle = gr; c.beginPath(); c.arc(x, yy, rad, 0, 7); c.fill(); }
      const sh = c.createLinearGradient(0, cy - 20, 0, cy + 60); sh.addColorStop(0, "rgba(170,182,205,0)"); sh.addColorStop(1, "rgba(170,182,205,0.35)"); c.fillStyle = sh; c.fillRect(cx - s * 2, cy - 20, s * 4, 80); }
  });
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1600, 400), m); pl.position.set(0, y, z); pl.renderOrder = -2; p.add(pl);
  return m;
}
/** hand-painted sign boards */
const signBoard = (txt: string, sub: string) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#24402f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e8d9a6"; g.lineWidth = h * 0.05; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12);
  g.fillStyle = "#f1e4b8"; g.textAlign = "center"; g.textBaseline = "middle";
  const fit = (t: string, wt: 900 | 800, px: number) => { g.font = FONT(wt, px); const k = Math.min(1, (w * 0.82) / g.measureText(t).width); g.font = FONT(wt, px * k); };
  fit(txt, 900, h * (sub ? 0.4 : 0.56)); g.fillText(txt, w / 2, h * (sub ? 0.4 : 0.54));
  if (sub) { fit(sub, 800, h * 0.2); g.fillText(sub, w / 2, h * 0.76); }
};
export type Garden = {
  root: THREE.Group; fairy: Fairy; sky: { far: THREE.MeshBasicMaterial; near: THREE.MeshBasicMaterial; clouds: THREE.MeshBasicMaterial };
  addr: Live; addrPanel: THREE.Object3D; paint: THREE.Mesh; appt: THREE.Group; plaque: THREE.Group; door: THREE.Group;
  pole: THREE.Mesh[]; mast: THREE.Group; board: THREE.Group; boardLive: Live; crank: THREE.Object3D;
  laptop: THREE.Group; laptopLive: Live; phone: THREE.Group; phoneLive: Live; micro: THREE.Group; microLive: Live; microDoor: THREE.Object3D;
  trays: THREE.Group; tray: THREE.Group; table: THREE.Group; chairs: THREE.Group[]; side: THREE.Group; candle: THREE.Mesh; deckchair: THREE.Group; sofa: THREE.Group; revPhone: THREE.Group; revLive: Live;
  shedWin: THREE.MeshStandardMaterial; lights: { shed: THREE.PointLight; table: THREE.PointLight; fairyA: THREE.PointLight; fairyB: THREE.PointLight; micro: THREE.PointLight };
  winInside: THREE.Group; moon: THREE.Mesh;
};
export function buildGarden(): Garden {
  const R = new THREE.Group(), r = rng(3);
  // ---- ground: big grass field under everything, our striped lawn, borders, patio, stepping stones
  plane(R, 400, 400, pbrTex(TK.grass("#557f35"), 120, 120, { rough: 0.95, tint: "#c8d4b8" }), 0, -0.02, 0, 0, -Math.PI / 2);
  for (let i = 0; i < 16; i++) { const z0 = -2.0 + i * 0.9; plane(R, 7.4, 0.9, pbrTex(TK.grass(), 3, 0.4, { rough: 0.95, tint: i % 2 ? "#dfe9cf" : "#ffffff" }), 0, 0.0, z0 + 0.45, 0, -Math.PI / 2); }
  for (const s of [-1, 1]) { plane(R, 0.8, 15.5, pbrTex(TK.soil(), 0.5, 8, { rough: 1 }), s * 4.1, 0.005, 4.75, 0, -Math.PI / 2); box(R, 0.05, 0.08, 15.5, pbr("#9a948a"), s * 3.7, 0, 4.75); }
  plane(R, 9, 3, pbrTex(T.slabs(), 4, 1.4, { rough: 0.85 }), 0, 0.01, 14.0, 0, -Math.PI / 2);
  for (let i = 0; i < 6; i++) { const s = cyl(R, 0.24, 0.24, 0.03, pbr("#b4aea4", { rough: 0.85 }), -0.5 + Math.sin(i) * 0.2, 0, 2.2 + i * 1.75, 16); s.receiveShadow = true; }
  // ---- fences: ours, the neighbours', the back
  for (const x of [-4.5, 4.5, -13.5, 13.5, -22.5, 22.5]) fenceRun(R, [x, -3], [x, 15.5], 1.8, ["#8a5a36", "#7a5034", "#946640"][Math.abs(x) % 3 === 0 ? 0 : 1]);
  fenceRun(R, [-27, -3], [27, -3], 1.8, "#7e5434");
  // ---- house backs: ours + neighbours (facing the garden), the next road's backs behind the end fence
  houseBacks(R, 15.5, -31.5, 31.5, 12, -1, true);
  // behind the back fence: a belt of big trees (the shed sits against green and sky), far roofs low on the horizon
  for (let i = 0; i < 29; i++) shrub(R, -26 + i * 1.85 + (r() - 0.5) * 0.4, -5.6, 2.1 + r() * 0.35, 120 + i, i % 3 ? ["#355f24", "#6e9a3a"] : ["#3f6f2a", "#7aa63e"]);
  for (let i = 0; i < 22; i++) shrub(R, -26 + i * 2.45 + (r() - 0.5) * 0.5, -8.3, 3.0 + r() * 0.5, 160 + i, i % 2 ? ["#3a6526", "#729e3c"] : ["#44742c", "#82ac46"]);
  for (let i = 0; i < 15; i++) { const x = -21 + i * 3.0 + (r() - 0.5) * 1.2, z = -6.5 - (i % 3) * 2.6 - r() * 1.5; tree(R, x, z, 8.5 + r() * 4.5, 60 + i, i % 2 ? ["#3f6f2a", "#7aa63e"] : ["#4a7a2c", "#8fb24c"]); }
  // ---- trees, borders
  tree(R, -3.0, 6.2, 4.2, 5, ["#4f7d2c", "#8bb34a"], "#c8342a"); // the apple tree
  for (const [x, z, h, s] of [[-14, 2, 6, 11], [10, 9, 5, 12], [24, 3, 8, 14], [-26, -4, 9, 15]] as const) tree(R, x, z, h, s, s % 2 ? ["#3f6f2a", "#7aa63e"] : ["#4a7a2c", "#9ab84e"]);
  const fl = ["#e85d9e", "#ffd23a", "#f4f2ec", "#a45cff", "#ff8a3a"];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) shrub(R, s * (4.05 + (r() - 0.5) * 0.2), -1.5 + i * 1.6 + r() * 0.5, 0.55 + r() * 0.35, 40 + i * 2 + (s > 0 ? 1 : 0), ["#3f6f2a", "#78a040"], r() < 0.6 ? fl[Math.floor(r() * fl.length)] : undefined);
  // ---- neighbours' gardens
  trampoline(R, -9, 6.5);
  washingLine(R, new THREE.Vector3(6.2, 2.0, 4), new THREE.Vector3(12.2, 2.0, 8), 4);
  for (const [x, col] of [[-9.5, "#4a6a8a"], [9.5, "#8a8f94"], [-18.5, "#6a4a3a"], [18.5, "#5a7a5a"]] as [number, string][]) { const sg = new THREE.Group(); put(R, sg, x, 0, -1.4); box(sg, 2.2, 1.9, 1.7, pbrTex(TK.shiplap(col), 1.4, 1.2, { rough: 0.8 }), 0, 0, 0); const rf = box(sg, 2.5, 0.08, 2.0, pbrTex(TK.felt(), 1, 1), 0, 1.95, 0); rf.rotation.x = 0.12; }
  // a greenhouse next door right
  { const gh = new THREE.Group(); put(R, gh, 10.5, 0, 12.0); const al = pbr("#c9ccd0", { metal: 0.7, rough: 0.3 }); const gl = new THREE.MeshStandardMaterial({ color: "#d8e6e8", transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.2, depthWrite: false });
    box(gh, 2.4, 1.6, 1.8, gl, 0, 0.1, 0); for (const x of [-1.2, -0.4, 0.4, 1.2]) box(gh, 0.04, 1.6, 1.82, al, x, 0.1, 0); const rf = box(gh, 2.45, 0.04, 1.2, gl, 0, 1.95, -0.45); rf.rotation.x = -0.5; const rf2 = box(gh, 2.45, 0.04, 1.2, gl, 0, 1.95, 0.45); rf2.rotation.x = 0.5; }
  // ---- patio things: wheelie bins, barbecue, plant pots, our back door step
  wheelieBin(R, 3.6, 14.6, "#2a5a32", Math.PI); wheelieBin(R, 2.9, 14.6, "#1e1f22", Math.PI); bbq(R, -2.6, 13.4);
  for (let i = 0; i < 5; i++) { const x = -4.0 + i * 0.35; cyl(R, 0.16, 0.12, 0.28, pbr("#b86a3e", { rough: 0.8 }), x, 0, 12.8 + (i % 2) * 0.25, 14); shrub(R, x, 12.8 + (i % 2) * 0.25, 0.25, 90 + i, ["#3f6f2a", "#78a040"], i % 2 ? "#e85d5d" : undefined).position.y = 0.2; }
  // ---- the shed
  const SH = new THREE.Group(); R.add(SH);
  const clad = (w: number, h: number) => pbrTex(TK.shiplap(WOOD), w / 1.1, h / 1.1, { rough: 0.8 });
  const trim = pbr("#5f3e22", { rough: 0.7 });
  box(SH, 2.7, 0.12, 2.1, pbr("#6a5a48", { rough: 0.9 }), 0, 0, 0); // base
  box(SH, 2.6, SHED.eave, 0.04, clad(2.6, 2), 0, SHED.base, SHED.z0); // back
  for (const s of [-1, 1]) box(SH, 0.04, SHED.eave, 2.0, clad(2, 2), s * 1.3, SHED.base, 0); // sides
  // front wall around the door (x -0.9..-0.1) and the window (x 0.25..1.05, y 0.95..1.6)
  const fz = SHED.z1, fw = (x0: number, x1: number, y0: number, y1: number) => box(SH, x1 - x0, y1 - y0, 0.04, clad(x1 - x0, y1 - y0), (x0 + x1) / 2, SHED.base + y0, fz);
  fw(-1.3, -0.9, 0, SHED.eave); fw(-0.1, 0.25, 0, SHED.eave); fw(1.05, 1.3, 0, SHED.eave); fw(-0.9, -0.1, 1.72, SHED.eave); fw(0.25, 1.05, 0, 0.83); fw(0.25, 1.05, 1.48, SHED.eave);
  // gable triangle + roof pitches + barge boards
  const tri = new THREE.Shape([new THREE.Vector2(-1.3, 0), new THREE.Vector2(1.3, 0), new THREE.Vector2(0, SHED.ridge - SHED.eave)]);
  for (const z of [SHED.z0, SHED.z1]) { const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.04, bevelEnabled: false }); const tm = mesh(tg, clad(2.6, 0.6)); tm.position.set(0, SHED.base + SHED.eave, z - 0.02); SH.add(tm); }
  const pitch = Math.atan2(SHED.ridge - SHED.eave, 1.3), rl = Math.hypot(1.3, SHED.ridge - SHED.eave) + 0.18;
  for (const s of [-1, 1]) { const rf = box(SH, rl, 0.05, 2.4, pbrTex(TK.felt(), 1, 1.4, { rough: 0.95 }), 0, 0, 0, 0.01); rf.position.set(s * 0.62, SHED.base + SHED.eave + 0.27, 0); rf.rotation.z = -s * pitch;
    const bb = box(SH, rl, 0.14, 0.03, trim, 0, 0, 0, 0.01); bb.position.set(s * 0.62, SHED.base + SHED.eave + 0.2, SHED.z1 + 0.2); bb.rotation.z = -s * pitch; }
  for (const x of [-1.3, -0.9, -0.1, 0.25, 1.05, 1.3]) box(SH, 0.06, x === -1.3 || x === 1.3 ? SHED.eave : 1.72, 0.03, trim, x, SHED.base, fz + 0.03);
  // the door (opens at night), padlock hasp, black T-hinges, ledged + braced
  const door = new THREE.Group(); door.position.set(-0.9, SHED.base, fz + 0.02); SH.add(door);
  box(door, 0.8, 1.7, 0.035, clad(0.8, 1.7), 0.4, 0, 0); for (const y of [0.2, 0.8, 1.45]) box(door, 0.74, 0.1, 0.03, trim, 0.4, y, 0.03, 0.01);
  for (const s of [0, 1]) { const br = box(door, 0.08, 0.72, 0.03, trim, 0.4, 0, 0.03, 0.01); br.position.set(0.4, 0.25 + s * 0.65 + 0.3, 0.03); br.rotation.z = 0.95; }
  for (const y of [0.25, 1.5]) box(door, 0.32, 0.04, 0.01, pbr("#1a1a1a", { metal: 0.6, rough: 0.4 }), 0.16, y, 0.05);
  box(door, 0.04, 0.14, 0.02, pbr("#c0c0c0", { metal: 1, rough: 0.3 }), 0.72, 0.85, 0.05);
  // the shed's window (glows at night) + a little room behind it (seen in the "nobody has ever eaten there" drift)
  const shedWin = new THREE.MeshStandardMaterial({ color: "#2a3038", roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.35, emissive: "#ffb060", emissiveIntensity: 0, depthWrite: false });
  plane(SH, 0.8, 0.65, shedWin, 0.65, SHED.base + 0.83 + 0.325, fz + 0.005);
  for (const y of [0.83, 1.48]) box(SH, 0.86, 0.05, 0.08, pbr("#f2efe6"), 0.65, SHED.base + y - 0.02, fz + 0.03, 0.01);
  box(SH, 0.03, 0.65, 0.05, pbr("#f2efe6"), 0.65, SHED.base + 0.83, fz + 0.03); box(SH, 0.8, 0.03, 0.05, pbr("#f2efe6"), 0.65, SHED.base + 1.14, fz + 0.03);
  const winInside = new THREE.Group(); SH.add(winInside);
  plane(winInside, 2.5, 2.0, pbrTex(TK.osb(), 2, 2, { rough: 0.9 }), 0, 1.1, SHED.z0 + 0.04);
  plane(winInside, 2.5, 1.95, pbrTex(TK.osb(), 2, 2, { rough: 0.9 }), 0, SHED.base + 0.01, 0, 0, -Math.PI / 2);
  for (const s of [-1, 1]) plane(winInside, 1.95, 2.0, pbrTex(TK.osb(), 2, 2, { rough: 0.9 }), s * 1.26, 1.1, 0, -s * Math.PI / 2);
  plane(winInside, 2.5, 1.95, pbr("#3a2c20"), 0, SHED.eave + 0.1, 0, 0, Math.PI / 2);
  { const t = new THREE.Group(); put(winInside, t, 0.6, SHED.base, -0.2); cyl(t, 0.35, 0.35, 0.03, pbr("#f4f2ec", { rough: 0.7 }), 0, 0.72, 0, 24); cyl(t, 0.3, 0.36, 0.7, new THREE.MeshStandardMaterial({ color: "#f4f2ec", roughness: 0.9, transparent: true, opacity: 0.95 }), 0, 0.03, 0, 24, false);
    cyl(t, 0.12, 0.1, 0.02, pbr("#ffffff", { rough: 0.3 }), 0.05, 0.75, 0.05, 20); cyl(t, 0.03, 0.03, 0.18, pbr("#f2ead0"), -0.15, 0.75, -0.1, 10);
    const web = plane(t, 0.6, 0.5, new THREE.MeshBasicMaterial({ map: webTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0.05, 0.98, 0.0, 0.3); web.renderOrder = 4; }
  // sign on the gable + the address board under the window (painted over in shot 9)
  tagT(glowPanel(SH, 0.95, 0.25, canvasTex(640, 168, (g) => signBoard("THE SHED", "")(g, 640, 168)), 0, SHED.base + SHED.eave + 0.13, fz + 0.07, 0.05), "THE SHED");
  const addr = new Live(512, 160); addr.set("a", (g, w, h) => { g.fillStyle = "#f2ecd8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#3a2a1a"; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#2a2018"; g.font = FONT(900, 52); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("7 ACACIA ROAD", w / 2, h * 0.38); g.font = FONT(800, 30); g.fillText("LONDON", w / 2, h * 0.72); });
  const addrPanel = tagT(glowPanel(SH, 0.7, 0.22, addr.tex, 0.65, SHED.base + 0.62, fz + 0.04, 0.05), "ADDRESS");
  const paintM = new THREE.MeshStandardMaterial({ color: "#f6f3ea", roughness: 0.6, map: canvasTex(256, 64, (g) => { g.fillStyle = "#f6f3ea"; g.fillRect(0, 0, 256, 64); const rr = rng(8); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(200,195,180,${0.3 * rr()})`; g.fillRect(0, rr() * 64, 256, 1 + rr() * 2); } g.fillStyle = "#f6f3ea"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(250, i * 8, 10, 5, 0, 0, 7); g.fill(); } }) });
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), paintM); paint.position.set(0.3, SHED.base + 0.62, fz + 0.05); paint.scale.set(0.001, 0.24, 1); SH.add(paint);
  // BY APPOINTMENT ONLY board (hangs on the door) and the gold #1 plaque
  const appt = new THREE.Group(); appt.position.set(0.4, 1.55, 0.035); door.add(appt); // hangs on the door, swings open with it
  const at = canvasTex(512, 220, (g) => signBoard("BY APPOINTMENT", "ONLY")(g, 512, 220));
  tagT(box(appt, 0.62, 0.27, 0.02, new THREE.MeshStandardMaterial({ map: at, roughness: 0.6 }), 0, -0.3, 0.02), "APPOINTMENT"); for (const s of [-1, 1]) { const c = cyl(appt, 0.004, 0.004, 0.24, pbr("#222"), s * 0.18, -0.06, 0.02, 4); c.rotation.z = s * 0.6; }
  const plaque = new THREE.Group(); plaque.position.set(0.4, 1.0, 0.05); door.add(plaque);
  const pt = canvasTex(320, 320, (g) => { const gr = g.createLinearGradient(0, 0, 320, 320); gr.addColorStop(0, "#fff0b0"); gr.addColorStop(0.5, "#d9a93a"); gr.addColorStop(1, "#9a6e1a"); g.fillStyle = gr; g.fillRect(0, 0, 320, 320); g.strokeStyle = "#7a5410"; g.lineWidth = 12; g.strokeRect(14, 14, 292, 292);
    g.fillStyle = "#4a3008"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = FONT(900, 150); g.fillText("#1", 160, 140); g.font = FONT(900, 40); g.fillText("IN LONDON", 160, 245); });
  tagT(box(plaque, 0.3, 0.3, 0.02, new THREE.MeshStandardMaterial({ map: pt, metalness: 0.85, roughness: 0.25, color: "#ffffff" }), 0, -0.15, 0, 0.005), "PLAQUE");
  // water butt + a bike against the shed side, a gnome, a watering can
  cyl(R, 0.3, 0.28, 0.95, pbr("#2a4a2e", { rough: 0.5 }), 1.75, 0, -0.3, 20); cyl(R, 0.31, 0.31, 0.04, pbr("#1e3a22"), 1.75, 0.95, -0.3, 20);
  { const gn = new THREE.Group(); put(R, gn, -2.2, 0, 1.0); cyl(gn, 0.07, 0.09, 0.18, pbr("#2f62c9", { rough: 0.5 }), 0, 0, 0, 12); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), pbr("#f2d0b0")); hd.position.y = 0.24; gn.add(hd); const hat = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 12), pbr("#d8343b", { rough: 0.5 })); hat.position.y = 0.36; gn.add(hat); const bd = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 10), pbr("#f4f2ec")); bd.position.set(0, 0.18, 0.04); bd.rotation.x = Math.PI; gn.add(bd); }
  // ---- the ranking pole: a base sleeve + four telescopic sections + the split-flap board, a crank at the foot
  const pole: THREE.Mesh[] = [], steel = pbr("#5a5f68", { metal: 0.7, rough: 0.35 }), collarM = pbr("#f2c230", { rough: 0.45, metal: 0.2 }), dark = pbr("#2e3036", { rough: 0.6, metal: 0.4 });
  // everything on the mast lives in one group so a shot can hide it whole
  const mast = new THREE.Group(); R.add(mast);
  // base: a ballast plate, four short splayed outrigger legs with feet, a sleeve
  box(mast, 0.7, 0.08, 0.7, dark, POLE.x, 0, POLE.z, 0.02); cyl(mast, 0.2, 0.22, 0.5, dark, POLE.x, 0.08, POLE.z, 16);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, fx = POLE.x + Math.cos(a) * 0.5, fz = POLE.z + Math.sin(a) * 0.5;
    const leg = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8).translate(0, 0.4, 0), dark); leg.position.set(fx, 0.04, fz); leg.lookAt(POLE.x, 0.72, POLE.z); leg.rotateX(Math.PI / 2); mast.add(leg);
    box(mast, 0.16, 0.05, 0.16, collarM, fx, 0, fz, 0.01); }
  // five telescopic sections, each with a yellow clamp collar at its top
  for (let i = 0; i < 5; i++) { const rr = 0.15 - i * 0.022, g = new THREE.CylinderGeometry(rr, rr, 2.8, 16).translate(0, 1.4, 0); const m = mesh(g, steel);
    if (i < 4) { const c = mesh(new THREE.CylinderGeometry(rr + 0.012, rr + 0.012, 0.12, 16).translate(0, 2.74, 0), collarM); m.add(c); }
    m.position.set(POLE.x, 0.2, POLE.z); mast.add(m); pole.push(m); }
  const crank = new THREE.Group(); crank.position.set(POLE.x + 0.185, 1.0, POLE.z); mast.add(crank);
  box(crank, 0.12, 0.14, 0.1, pbr("#4a4a4e"), 0.02, -0.07, 0); const arm = box(crank, 0.03, 0.22, 0.03, pbr("#1a1a1a"), 0.09, 0, 0.06); arm.geometry.translate(0, -0.1, 0); box(crank, 0.05, 0.05, 0.1, pbr("#d8343b"), 0.09, -0.2, 0.1);
  // the board: black panel in a chunky gold frame, marquee bulbs top and bottom, bolted to the mast top on a bracket
  const board = new THREE.Group(); mast.add(board); const BW = 2.3, BH = 1.3, gold = pbr("#d9a93a", { metal: 0.85, rough: 0.3 });
  box(board, BW, BH, 0.12, pbr("#16171b", { rough: 0.4, metal: 0.3 }), 0, -BH / 2, 0, 0.03);
  box(board, BW + 0.16, 0.09, 0.18, gold, 0, BH / 2, 0, 0.02); box(board, BW + 0.16, 0.09, 0.18, gold, 0, -BH / 2 - 0.09, 0, 0.02);
  for (const sx of [-1, 1]) box(board, 0.09, BH + 0.18, 0.18, gold, sx * (BW / 2 + 0.035), -BH / 2 - 0.09, 0, 0.02);
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.1), toneMapped: false }), bulbG = new THREE.SphereGeometry(0.032, 10, 8);
  for (const y of [BH / 2 + 0.045, -BH / 2 - 0.045]) for (let i = 0; i < 15; i++) { const b = new THREE.Mesh(bulbG, bulbM); b.position.set(-BW / 2 + 0.05 + (i * (BW - 0.1)) / 14, y, 0.1); board.add(b); }
  cyl(board, 0.062, 0.062, 0.62, steel, 0, -1.22, -0.02, 16); box(board, 1.1, 0.1, 0.08, steel, 0, -0.3, -0.1, 0.01);
  const boardLive = new Live(1024, 576); tagT(glowPanel(board, BW - 0.1, BH - 0.1, boardLive.tex, 0, 0, 0.065, 0.5), "BOARD");
  // ---- fairy lights: shed eaves -> apple tree -> fence -> house; the bistro table, candle, microwave corner
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const fairy = new Fairy(R, [
    [V(-1.3, 2.05, 1.05), V(-3.0, 2.9, 6.0), 0.35], [V(1.3, 2.05, 1.05), V(4.45, 1.95, 4.5), 0.3], [V(-3.0, 2.9, 6.0), V(-4.45, 1.95, 10.5), 0.25],
    [V(4.45, 1.95, 4.5), V(4.45, 1.95, 10.0), 0.2], [V(-3.0, 2.9, 6.0), V(4.45, 2.25, 10.0), 0.3], [V(-0.05, 2.64, 1.2), V(-3.0, 2.9, 6.0), 0.18], [V(-4.45, 1.95, 10.5), V(-1.5, 3.0, 15.4), 0.35], [V(4.45, 1.95, 10.0), V(1.5, 3.0, 15.4), 0.35],
  ]);
  const table = bistroSet(R, M.table[0], M.table[1], "#24443a"); const chairs = [M.dinerL, M.dinerR].map((m) => chair(R, m[0], m[1] - 0.2, 0, "#24443a"));
  box(table, 1.27, 0.005, 0.64, new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(256, 256, (g) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? "#f4f2ec" : "#c8342a"; g.fillRect(i * 32, j * 32, 32, 32); } }) }), 0, TABLE_H, 0);
  const candle = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, 0.8), toneMapped: false })); candle.scale.y = 1.7; candle.position.set(0, TABLE_H + 0.15, 0.16); table.add(candle);
  cyl(table, 0.05, 0.05, 0.12, new THREE.MeshStandardMaterial({ color: "#e8f0f0", transparent: true, opacity: 0.35, roughness: 0.05 }), 0, TABLE_H, 0.16, 14, false);
  // two £1 microwave trays on the table (shot 18-19) and one in the guy's hands (shot 17)
  const mkTray = () => { const t = new THREE.Group(); box(t, 0.2, 0.035, 0.15, pbr("#151515", { rough: 0.3 }), 0, 0, 0, 0.01); box(t, 0.18, 0.012, 0.13, pbr("#8a4a22", { rough: 0.6 }), 0, 0.03, 0); for (let i = 0; i < 4; i++) { const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), pbr(["#e8c860", "#5a8a3a", "#c86a3a", "#e8d8a0"][i], { rough: 0.7 })); p2.position.set(-0.06 + i * 0.04, 0.045, (i % 2) * 0.03 - 0.015); t.add(p2); }
    glowPanel(t, 0.07, 0.07, canvasTex(96, 96, (g) => { g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill(); g.fillStyle = "#c8141c"; g.font = FONT(900, 44); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("£1", 48, 52); }), 0.06, 0.043, 0.0, 0.2).rotation.set(-Math.PI / 2, 0, 0, "YXZ"); return t; };
  const trays = new THREE.Group(); table.add(trays); for (const m of [M.dinerL, M.dinerR]) { const t = mkTray(); t.position.set(m[0] - M.table[0], TABLE_H + 0.02, -0.08); trays.add(t); }
  const tray = mkTray(); R.add(tray); tray.visible = false;
  // the microwave on a camping table by the shed door, an orange extension lead back into the shed
  const micro = new THREE.Group(); put(R, micro, M.micro[0], 0, M.micro[1], 0.2); box(micro, 0.6, 0.62, 0.45, pbr("#7a8a6a", { rough: 0.6 }), 0, 0, 0); for (const [x, z] of [[-0.26, -0.18], [0.26, -0.18], [-0.26, 0.18], [0.26, 0.18]]) box(micro, 0.03, 0.62, 0.03, pbr("#2a2a2e", { metal: 0.6 }), x, 0, z);
  box(micro, 0.5, 0.29, 0.36, pbr("#e8e6e0", { rough: 0.4 }), 0, 0.62, 0, 0.02);
  const microDoor = new THREE.Group(); microDoor.position.set(-0.25, 0.63, 0.181); micro.add(microDoor); box(microDoor, 0.36, 0.27, 0.02, pbr("#1e1f22", { rough: 0.2 }), 0.18, 0, 0, 0.01);
  const microLive = new Live(256, 128); glowPanel(micro, 0.1, 0.05, microLive.tex, 0.18, 0.84, 0.182, 1.6);
  const lead = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.95, 0.13, 1.0), V(-1.15, 0.01, 1.4), V(-1.6, 0.01, 1.9), V(-2.0, 0.01, 2.3), V(-2.05, 0.62, 2.4)]), 24, 0.008, 5), pbr("#ff7a1a", { rough: 0.5 })); R.add(lead);
  // the guy's garden chair + side table with the phone (shots 10, 12)
  const deckchair = chair(R, M.arm[0], M.arm[1], 0, "#b0743a");
  const side = new THREE.Group(); put(R, side, M.side[0], 0, M.side[1]); cyl(side, 0.22, 0.22, 0.03, pbr("#e8e4da", { rough: 0.5 }), 0, 0.42, 0, 20); cyl(side, 0.02, 0.02, 0.42, pbr("#8a8a8a", { metal: 0.7 }), 0, 0, 0, 8); cyl(side, 0.14, 0.16, 0.02, pbr("#8a8a8a", { metal: 0.7 }), 0, 0, 0, 14);
  const phone = new THREE.Group(); phone.position.set(M.side[0], 0.455, M.side[1]); phone.rotation.y = -0.25; R.add(phone);
  box(phone, 0.09, 0.012, 0.17, pbr("#141416", { rough: 0.2 }), 0, 0, 0, 0.008); const phoneLive = new Live(256, 480);
  const ps = glowPanel(phone, 0.08, 0.155, phoneLive.tex, 0, 0.0135, 0, 1.2); ps.rotation.set(-Math.PI / 2, 0, 0, "YXZ");
  // a glass of lemonade on the side table
  cyl(side, 0.035, 0.03, 0.12, new THREE.MeshStandardMaterial({ color: "#fff6c0", transparent: true, opacity: 0.6, roughness: 0.05 }), -0.1, 0.45, -0.08, 14, false);
  // the laptop on the guy's knees (shot 2)
  const laptop = new THREE.Group(); R.add(laptop); const lb = box(laptop, 0.34, 0.018, 0.23, pbr("#b8bcc4", { metal: 0.7, rough: 0.3 }), 0, 0, 0, 0.006); void lb;
  const lid = new THREE.Group(); lid.position.set(0, 0.018, -0.115); lid.rotation.x = -0.3; laptop.add(lid); box(lid, 0.34, 0.22, 0.012, pbr("#b8bcc4", { metal: 0.7, rough: 0.3 }), 0, 0, -0.006, 0.006);
  const laptopLive = new Live(800, 500); tagT(glowPanel(lid, 0.31, 0.19, laptopLive.tex, 0, 0.11, 0.002, 1.0), "LAPTOP");
  // the review phone (shot 15), held up close
  const revPhone = new THREE.Group(); R.add(revPhone); box(revPhone, 0.085, 0.17, 0.01, pbr("#141416", { rough: 0.2 }), 0, -0.085, 0, 0.008);
  const revLive = new Live(400, 800); tagT(glowPanel(revPhone, 0.077, 0.155, revLive.tex, 0, 0, 0.0055, 1.1), "REVIEWS");
  // the sofa for the friends
  const so = sofa(R, M.sofa[0], M.sofa[1], "#6a3a5a");
  // a pile of junk next to the shed: compost bags, a wheelbarrow
  box(R, 0.6, 0.25, 0.4, pbr("#2f6b3a", { rough: 0.6 }), -1.85, 0, -0.4, 0.06); box(R, 0.55, 0.22, 0.38, pbr("#3a7a42", { rough: 0.6 }), -1.82, 0.25, -0.35, 0.06);
  // ---- distant skyline + clouds + moon
  const far = skyline(R, -320, 9, 900, 120, false), near = skyline(R, -150, 10, 500, 34, true), cl = clouds(R, -600, 120);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.0), fog: false, toneMapped: false })); moon.position.set(-90, 120, -500); R.add(moon);
  // ---- practical lights (switched by the rig)
  const L = (col: string, x: number, y: number, z: number, d: number) => { const l = new THREE.PointLight(col, 0, d, 2); l.position.set(x, y, z); R.add(l); return l; };
  const lights = { shed: L("#ffb870", 0.5, 1.7, 0.2, 7), table: L("#ffc890", -0.55, 1.35, 3.75, 5), fairyA: L("#ffc078", -2.4, 2.4, 5.0, 9), fairyB: L("#ffc078", 2.6, 2.1, 6.5, 9), micro: L("#fff0d0", M.micro[0], 0.95, M.micro[1] + 0.3, 2) };
  return { root: R, fairy, sky: { far, near, clouds: cl }, addr, addrPanel, paint, appt, plaque, door, pole, mast, board, boardLive, crank: arm, laptop, laptopLive, phone, phoneLive, micro, microLive, microDoor,
    trays, tray, table, chairs, side, candle, deckchair, sofa: so, revPhone, revLive, shedWin, lights, winInside, moon };
}

/** a cobweb sprite */
let WEB: THREE.Texture | null = null;
export function webTex() {
  return WEB ?? (WEB = canvasTex(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512); g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 1.6; const c = [40, 40];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * (Math.PI / 2) * 1.05; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] + Math.cos(a) * 520, c[1] + Math.sin(a) * 520); g.stroke(); }
    for (let k = 1; k < 12; k++) { g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * (Math.PI / 2) * 1.05, rr = k * 40 + Math.sin(i * 3 + k) * 6; const x = c[0] + Math.cos(a) * rr, y = c[1] + Math.sin(a) * rr; if (i === 0) g.moveTo(x, y); else g.quadraticCurveTo(c[0] + Math.cos(a - 0.08) * (rr - 8), c[1] + Math.sin(a - 0.08) * (rr - 8), x, y); } g.stroke(); }
  }));
}

// ---------------- inside the shed (its own set: x -2.2..2.2, z -1.4..1.4, open toward +z) ----------------
export type Inside = { root: THREE.Group; crate: THREE.Group; easel: THREE.Group; tripod: THREE.Group; fridge: THREE.Group; foam: THREE.Group; sponge: THREE.Group; flash: THREE.Mesh; flashL: THREE.PointLight; chalk: Live; fridgeDoor: THREE.Group; bulb: THREE.PointLight; webs: THREE.Mesh[]; cards: THREE.Object3D[] };
export function buildInside(): Inside {
  const R = new THREE.Group(), W = 4.4, D = 2.8, H = 2.35, r = rng(5);
  const osb = (sx: number, sy: number) => pbrTex(TK.osb(), sx, sy, { rough: 0.85 });
  const DEEP = 9.4; // walls, ceiling and floor run from the back wall (z -1.4) to z 8
  plane(R, W, DEEP + 0.6, pbrTex(T.wood("#9a7048"), 3, 6, { rough: 0.7 }), 0, 0, -D / 2 + (DEEP + 0.6) / 2, 0, -Math.PI / 2);
  plane(R, W, D, osb(2, 2), 0, H / 2, -D / 2); // back wall
  for (const s of [-1, 1]) plane(R, DEEP, H, osb(6, 1.2), s * W / 2, H / 2, -D / 2 + DEEP / 2, -s * Math.PI / 2);
  plane(R, W, DEEP, pbr("#4a3a2c", { rough: 0.9 }), 0, H, -D / 2 + DEEP / 2, 0, Math.PI / 2);
  const stud = pbr("#d8b884", { rough: 0.8 });
  for (let i = 0; i <= 7; i++) box(R, 0.05, H, 0.07, stud, -W / 2 + 0.05 + i * (W - 0.1) / 7, 0, -D / 2 + 0.035);
  box(R, W, 0.07, 0.07, stud, 0, H - 0.07, -D / 2 + 0.035); box(R, W, 0.07, 0.07, stud, 0, 1.05, -D / 2 + 0.035);
  for (let i = 0; i < 5; i++) { const rf = box(R, 0.06, 0.12, DEEP, stud, -W / 2 + 0.4 + i * 0.9, H - 0.12, -D / 2 + DEEP / 2); rf.castShadow = false; }
  // window in the right wall: a bright garden view (sky, the hedge, a fence top) behind white glazing bars, in a wooden frame
  { const view = canvasTex(360, 248, (g) => { const sk = g.createLinearGradient(0, 0, 0, 150); sk.addColorStop(0, "#9cc8ee"); sk.addColorStop(1, "#e4f0f8"); g.fillStyle = sk; g.fillRect(0, 0, 360, 248);
      g.fillStyle = "rgba(255,255,255,0.85)"; for (const [x, y, rr] of [[70, 40, 22], [96, 34, 28], [124, 44, 20], [260, 60, 18], [282, 54, 24]] as const) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
      const rr = rng(21); for (let i = 0; i < 46; i++) { const x = (i / 45) * 380 - 10, y = 120 + rr() * 18; g.fillStyle = ["#3f6a2c", "#4d7a33", "#36602a"][i % 3]; g.beginPath(); g.arc(x, y, 18 + rr() * 10, 0, 7); g.fill(); }
      g.fillStyle = "#3a5e28"; g.fillRect(0, 136, 360, 60); g.fillStyle = "#8a6a48"; g.fillRect(0, 176, 360, 72); g.fillStyle = "#6e5236"; for (let x = 0; x < 360; x += 24) g.fillRect(x, 176, 3, 72); });
    plane(R, 0.9, 0.62, new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: false }), W / 2 - 0.012, 1.35, 0.1, -Math.PI / 2);
    const wf = pbr("#f2efe6", { rough: 0.5 }), wx = W / 2 - 0.03;
    box(R, 0.05, 0.05, 0.74, wf, wx, 1.35 + 0.31, 0.1); box(R, 0.05, 0.05, 0.74, wf, wx, 1.35 - 0.36, 0.1); box(R, 0.12, 0.03, 0.8, wf, wx - 0.03, 1.35 - 0.39, 0.1, 0.005);
    for (const dz of [-0.47, 0.47]) box(R, 0.05, 0.72, 0.05, wf, wx, 1.35 - 0.36, 0.1 + dz);
    box(R, 0.03, 0.62, 0.025, wf, wx + 0.005, 1.35 - 0.31, 0.1); box(R, 0.03, 0.025, 0.9, wf, wx + 0.005, 1.35 - 0.0125, 0.1); }
  // shelves along the back wall with paint tins, jars, pots, a radio, boxes
  const shelfM = pbrTex(T.wood("#b08050"), 2, 0.2, { rough: 0.7 });
  for (const y of [1.45, 1.85]) { box(R, W - 0.3, 0.03, 0.3, shelfM, 0, y, -D / 2 + 0.17, 0.005); for (let i = 0; i < 6; i++) box(R, 0.03, 0.18, 0.2, stud, -1.9 + i * 0.76, y - 0.18, -D / 2 + 0.1); }
  const tinCols = ["#d8343b", "#2f62c9", "#f2c230", "#2fa36b", "#f4f2ec", "#8a8a8a", "#ff8a3a"];
  for (const y of [1.48, 1.88]) for (let x = -1.95; x < 1.95; x += 0.14 + r() * 0.12) {
    const k = r();
    if (k < 0.45) { cyl(R, 0.06, 0.06, 0.13, pbr("#b8bcc4", { metal: 0.8, rough: 0.35 }), x, y, -D / 2 + 0.17, 14); cyl(R, 0.061, 0.061, 0.07, pbr(tinCols[Math.floor(r() * tinCols.length)], { rough: 0.5 }), x, y + 0.03, -D / 2 + 0.17, 14, false); }
    else if (k < 0.65) cyl(R, 0.04, 0.04, 0.14, new THREE.MeshStandardMaterial({ color: ["#c8a060", "#a8c8d0", "#e0d8b0"][Math.floor(r() * 3)], roughness: 0.15, transparent: true, opacity: 0.7 }), x, y, -D / 2 + 0.15, 12, false);
    else if (k < 0.8) { cyl(R, 0.07, 0.05, 0.1, pbr("#b86a3e", { rough: 0.8 }), x, y, -D / 2 + 0.17, 12); }
    else box(R, 0.18, 0.12 + r() * 0.08, 0.2, pbr(["#c8a070", "#a88a5a", "#d8c090"][Math.floor(r() * 3)], { rough: 0.9 }), x + 0.05, y, -D / 2 + 0.17, 0.01);
  }
  { const rd = box(R, 0.28, 0.16, 0.1, pbr("#8a3a2a", { rough: 0.5 }), 0.9, 1.88, -D / 2 + 0.17, 0.02); void rd; cyl(R, 0.004, 0.004, 0.25, pbr("#ccc", { metal: 1 }), 1.0, 2.04, -D / 2 + 0.17, 4); }
  // pegboard with tools between the shelves
  const peg = canvasTex(512, 256, (g) => { g.fillStyle = "#b89a70"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#6a5236"; for (let y = 8; y < 256; y += 16) for (let x = 8; x < 512; x += 16) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); } });
  plane(R, 1.4, 0.36, new THREE.MeshStandardMaterial({ map: peg, roughness: 0.8 }), -0.2, 1.24, -D / 2 + 0.06);
  const tool = pbr("#2a2a2e", { metal: 0.6, rough: 0.4 }), red = pbr("#c8342a", { rough: 0.5 });
  box(R, 0.04, 0.26, 0.02, red, -0.75, 1.1, -D / 2 + 0.08); box(R, 0.12, 0.04, 0.03, tool, -0.75, 1.33, -D / 2 + 0.08);
  box(R, 0.34, 0.1, 0.01, pbr("#c0c4cc", { metal: 0.9, rough: 0.3 }), -0.35, 1.2, -D / 2 + 0.08); box(R, 0.1, 0.06, 0.03, pbr("#6a4a2a"), -0.12, 1.22, -D / 2 + 0.08);
  for (let i = 0; i < 4; i++) box(R, 0.02, 0.2, 0.02, i % 2 ? red : pbr("#ffd23a", { rough: 0.5 }), 0.1 + i * 0.1, 1.12, -D / 2 + 0.08);
  const cards: THREE.Object3D[] = [];
  // 1) "no kitchen": the lawnmower under a cardboard KITCHEN sign with an arrow
  { const mw = new THREE.Group(); put(R, mw, -1.45, 0, -0.75, 0.3); box(mw, 0.5, 0.25, 0.5, pbr("#c8342a", { rough: 0.45 }), 0, 0.12, 0, 0.06); box(mw, 0.4, 0.22, 0.35, pbr("#2a2a2e", { rough: 0.6 }), 0, 0.12, -0.4, 0.05);
    cards.push(mw); // the KITCHEN gag belongs to shot 3 only
    for (const [x, z] of [[-0.25, 0.2], [0.25, 0.2], [-0.25, -0.2], [0.25, -0.2]]) { const w = cyl(mw, 0.09, 0.09, 0.05, pbr("#1a1a1a"), x, 0.09, z, 14); w.rotation.z = Math.PI / 2; w.position.y = 0.09; }
    for (const s of [-1, 1]) { const h = box(mw, 0.025, 0.9, 0.025, pbr("#b8bcc4", { metal: 0.8, rough: 0.3 }), s * 0.2, 0.3, -0.35); h.rotation.x = -0.6; }
    const bar = box(mw, 0.45, 0.03, 0.03, pbr("#1a1a1a"), 0, 1.02, -0.82); void bar;
    cyl(mw, 0.05, 0.05, 0.08, pbr("#2a2a2e"), 0.1, 0.37, 0.05, 12); }
  const card = (txt: string, sub?: string) => canvasTex(512, 300, (g) => { g.fillStyle = "#c8a070"; g.fillRect(0, 0, 512, 300); const rr = rng(txt.length); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,85,40,${0.15 * rr()})`; g.fillRect(rr() * 512, rr() * 300, 3, 3); }
    g.fillStyle = "#1a1612"; g.font = FONT(900, txt.length > 6 ? 96 : 120); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, sub ? 110 : 150); if (sub) { g.font = FONT(900, 120); g.fillText(sub, 256, 230); } });
  { const c = tagT(plane(R, 0.5, 0.3, new THREE.MeshStandardMaterial({ map: card("KITCHEN", "↓"), roughness: 0.9 }), -1.45, 0.95, -D / 2 + 0.11), "KITCHEN"); c.rotation.z = 0.06; const tape = box(R, 0.08, 0.03, 0.005, pbr("#e8e0c0"), -1.45, 1.08, -D / 2 + 0.115); cards.push(c, tape); }
  // 2) "no chef": an empty wooden chair with a CHEF sign taped on, cobwebbed to the wall
  { const ch = new THREE.Group(); put(R, ch, 0.0, 0, -0.85); const wm = pbrTex(T.wood("#8a5a34"), 1, 1, { rough: 0.6 });
    box(ch, 0.44, 0.04, 0.42, wm, 0, 0.45, 0, 0.01); for (const [x, z] of [[-0.19, 0.18], [0.19, 0.18], [-0.19, -0.18], [0.19, -0.18]]) box(ch, 0.035, 0.45, 0.035, wm, x, 0, z);
    for (const s of [-1, 1]) box(ch, 0.035, 0.5, 0.035, wm, s * 0.19, 0.49, -0.18); for (const y of [0.7, 0.88]) box(ch, 0.42, 0.06, 0.025, wm, 0, y, -0.18);
    const c = tagT(plane(ch, 0.36, 0.21, new THREE.MeshStandardMaterial({ map: card("CHEF"), roughness: 0.9 }), 0, 0.79, -0.16), "CHEF"); c.rotation.z = -0.04; cards.push(c); }
  const webs: THREE.Mesh[] = [];
  for (const [x, y, z, ry, s] of [[0.0, 0.62, -1.15, 0, 0.75], [-2.15, 2.15, -1.35, 0.8, 0.7], [2.15, 2.15, -1.35, -0.8, 0.6]] as const) { const w = plane(R, s, s, new THREE.MeshBasicMaterial({ map: webTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide }), x, y, z, ry); w.renderOrder = 4; webs.push(w); }
  // 3) "no food": a real mini fridge, door swung wide, interior light on, empty glass shelves and door racks, a cobweb inside
  const fridgeDoor = new THREE.Group(), fridge = new THREE.Group(); put(R, fridge, 1.45, 0, -0.95, -0.25);
  { const fr = fridge, wh = pbr("#eeeee8", { rough: 0.35 }), liner = new THREE.MeshStandardMaterial({ color: "#f4f8fa", emissive: "#dcecff", emissiveIntensity: 0.28, roughness: 0.5 }), grey = pbr("#9aa0a6", { rough: 0.5 });
    const FW = 0.56, FD = 0.56, FH = 0.86, T2 = 0.035;
    box(fr, FW, 0.04, FD, pbr("#2a2a2e", { rough: 0.7 }), 0, 0, 0); // plinth
    box(fr, FW, T2, FD, wh, 0, FH - T2, 0, 0.01); box(fr, FW, T2, FD, wh, 0, 0.04, 0, 0.005); for (const sx of [-1, 1]) box(fr, T2, FH - 0.04, FD, wh, sx * (FW / 2 - T2 / 2), 0.04, 0, 0.005); box(fr, FW, FH - 0.04, T2, wh, 0, 0.04, -FD / 2 + T2 / 2);
    // white liner inside (lit), a freezer box at the top with its flap, glass shelves, a crisper drawer
    plane(fr, FW - 2 * T2, FH - 0.12, liner, 0, 0.45, -FD / 2 + T2 + 0.002); for (const sx of [-1, 1]) plane(fr, FD - 0.05, FH - 0.12, liner, sx * (FW / 2 - T2 - 0.002), 0.45, 0.0, -sx * Math.PI / 2);
    plane(fr, FW - 2 * T2, FD - 0.05, liner, 0, FH - T2 - 0.003, 0.0, 0, Math.PI / 2); plane(fr, FW - 2 * T2, FD - 0.05, liner, 0, 0.04 + T2 + 0.002, 0.0, 0, -Math.PI / 2);
    box(fr, FW - 2 * T2, 0.13, FD - 0.12, pbr("#dfe5e8", { rough: 0.4 }), 0, FH - T2 - 0.13, -0.04, 0.01); box(fr, FW - 2 * T2 - 0.02, 0.11, 0.012, pbr("#cfd6da", { rough: 0.3 }), 0, FH - T2 - 0.135, FD / 2 - 0.1, 0.005);
    const glassM = new THREE.MeshStandardMaterial({ color: "#e4f2f6", transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false });
    for (const y of [0.33, 0.53]) { box(fr, FW - 2 * T2 - 0.01, 0.008, FD - 0.08, glassM, 0, y, -0.02, 0); box(fr, FW - 2 * T2 - 0.01, 0.012, 0.015, grey, 0, y - 0.002, FD / 2 - 0.06, 0); }
    box(fr, FW - 2 * T2 - 0.02, 0.13, FD - 0.1, new THREE.MeshStandardMaterial({ color: "#e8f4f8", transparent: true, opacity: 0.55, roughness: 0.1 }), 0, 0.04 + T2, -0.02, 0.01);
    const web = plane(fr, 0.24, 0.16, new THREE.MeshBasicMaterial({ map: webTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0.08, 0.68, -0.1); web.position.set(-0.1, 0.612, -0.2); web.renderOrder = 4;
    // the door: outer skin, inner liner with a gasket and two empty racks, a recessed grip
    fridgeDoor.position.set(FW / 2, 0.04, FD / 2); fr.add(fridgeDoor); fridgeDoor.rotation.y = 1.75;
    box(fridgeDoor, FW, FH - 0.04, 0.045, wh, -FW / 2, 0, 0.0225, 0.015);
    plane(fridgeDoor, FW - 0.06, FH - 0.12, new THREE.MeshStandardMaterial({ color: "#f2f6f8", roughness: 0.5 }), -FW / 2, (FH - 0.04) / 2, -0.001, Math.PI);
    for (const y of [0.2, 0.48]) { box(fridgeDoor, FW - 0.1, 0.012, 0.07, grey, -FW / 2, y, -0.036, 0.003); box(fridgeDoor, FW - 0.1, 0.05, 0.008, glassM, -FW / 2, y, -0.071, 0); }
    box(fridgeDoor, 0.03, 0.22, 0.03, grey, -FW + 0.04, 0.38, 0.055, 0.01);
    const fl = new THREE.PointLight("#e8f4ff", 0.9, 1.6, 2); fl.position.set(0, 0.62, 0.15); fr.add(fl); }
  // the photo set: a crate with a checked cloth, plates, a camera on a tripod, a desk lamp as the "studio light"
  const crate = new THREE.Group(); put(R, crate, -1.2, 0, 0.35); const cw = pbrTex(T.wood("#c09060"), 1, 1, { rough: 0.8 });
  for (let i = 0; i < 4; i++) box(crate, 0.55, 0.1, 0.42, cw, 0, i * 0.12, 0, 0.005);
  box(crate, 0.62, 0.01, 0.5, new THREE.MeshStandardMaterial({ roughness: 0.85, map: canvasTex(256, 256, (g) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? "#f4f2ec" : "#2f62c9"; g.fillRect(i * 32, j * 32, 32, 32); } }) }), 0, 0.47, 0);
  for (const s of [-1, 1]) box(crate, 0.01, 0.12, 0.5, pbr("#2f62c9", { rough: 0.85 }), s * 0.31, 0.36, 0);
  const plate = (x: number) => { cyl(crate, 0.12, 0.09, 0.02, pbr("#ffffff", { rough: 0.25 }), x, 0.48, 0.02, 28); };
  plate(-0.12); plate(0.15);
  // "dessert" 1: shaving foam piped into a tall soft-serve swirl on a plate, a cherry on top
  const foam = new THREE.Group(); foam.position.set(-0.12, 0.49, 0.02); foam.scale.setScalar(1.6); crate.add(foam); const fm = pbr("#fbfbf8", { rough: 0.6 });
  { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 220; i++) { const k = i / 220, a = k * Math.PI * 2 * 4.2, r0 = 0.085 * (1 - k) ** 0.8 + 0.004; pts.push(new THREE.Vector3(Math.cos(a) * r0, 0.022 + k * 0.17, Math.sin(a) * r0)); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 1, 12); const pp = tg.attributes.position as THREE.BufferAttribute, curve = new THREE.CatmullRomCurve3(pts), nrm = new THREE.Vector3(), c = new THREE.Vector3();
    // taper the tube: thick at the base, a soft point at the top
    for (let i = 0; i < pp.count; i++) { const seg = Math.floor(i / 13) / 400, rad = 0.034 * (1 - seg) ** 0.6 + 0.008; curve.getPointAt(Math.min(1, seg), c); nrm.set(pp.getX(i), pp.getY(i), pp.getZ(i)).sub(c); pp.setXYZ(i, c.x + nrm.x * rad, c.y + nrm.y * rad, c.z + nrm.z * rad); }
    tg.computeVertexNormals(); const sw = new THREE.Mesh(tg, fm); sw.castShadow = true; foam.add(sw);
    for (let i = 0; i < 7; i++) { const b = blob(0.03, 300 + i, fm, 0.6); b.position.set(Math.cos(i * 0.9) * 0.08, 0.025, Math.sin(i * 0.9) * 0.08); foam.add(b); } }
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), pbr("#d81a2a", { rough: 0.2 })); cherry.position.y = 0.205; foam.add(cherry);
  { const st = cyl(foam, 0.002, 0.002, 0.05, pbr("#3a6a2a"), 0.005, 0.215, 0, 4); st.rotation.z = -0.4; }
  // "dessert" 2: a layer cake of kitchen sponges (yellow sponge, green scourer) with shaving-foam filling and a strawberry
  const sponge = new THREE.Group(); sponge.position.set(0.15, 0.5, 0.02); sponge.scale.setScalar(1.5); crate.add(sponge);
  const spTex = canvasTex(256, 160, (g) => { g.fillStyle = "#e8c84a"; g.fillRect(0, 0, 256, 160); const rr = rng(4); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(160,120,20,${0.4 * rr()})`; g.beginPath(); g.arc(rr() * 256, rr() * 160, 1 + rr() * 3, 0, 7); g.fill(); } });
  const spM = new THREE.MeshStandardMaterial({ map: spTex, roughness: 0.95 }), scour = pbr("#2a8a3a", { rough: 0.85 });
  box(sponge, 0.16, 0.05, 0.11, spM, 0, 0.01, 0, 0.012); box(sponge, 0.165, 0.018, 0.115, pbr("#fbfbf8", { rough: 0.6 }), 0, 0.06, 0, 0.008);
  box(sponge, 0.16, 0.05, 0.11, spM, 0, 0.078, 0, 0.012); box(sponge, 0.16, 0.012, 0.11, scour, 0, 0.128, 0, 0.004);
  for (let i = 0; i < 5; i++) { const b = blob(0.016, 340 + i, pbr("#fbfbf8", { rough: 0.6 }), 0.6); b.position.set(-0.06 + i * 0.03, 0.145, 0.035); sponge.add(b); }
  { const sb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), pbr("#e02a3a", { rough: 0.3 })); sb.scale.set(1, 1.25, 1); sb.position.set(0, 0.17, 0); sponge.add(sb); const lf = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.014, 6), pbr("#3a9a3a")); lf.position.set(0, 0.198, 0); sponge.add(lf); }
  // camera on a tripod pointing at the crate, with a flash
  const tp = new THREE.Group(); put(R, tp, -1.95, 0, 0.85, 2.16); const blk = pbr("#1a1a1e", { rough: 0.4 });
  for (let i = 0; i < 3; i++) { const l = box(tp, 0.018, 1.0, 0.018, blk, Math.cos(i * 2.1) * 0.12, 0, Math.sin(i * 2.1) * 0.12); l.rotation.set(Math.sin(i * 2.1) * 0.12, 0, -Math.cos(i * 2.1) * 0.12); }
  box(tp, 0.16, 0.1, 0.08, blk, 0, 0.98, 0, 0.015); cyl(tp, 0.035, 0.035, 0.08, blk, 0, 1.03, 0.07, 16).rotation.x = Math.PI / 2;
  const flash = box(tp, 0.06, 0.03, 0.04, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), 0, 1.09, 0.02); flash.castShadow = false;
  const flashL = new THREE.PointLight("#ffffff", 0, 4, 2); flashL.position.set(-1.75, 1.2, 0.75); R.add(flashL);
  // the chalkboard menu on an easel
  const ea = new THREE.Group(); put(R, ea, 1.45, 0, 0.2, -0.35); const ew = pbr("#7a5030", { rough: 0.6 });
  for (const s of [-1, 1]) { const l = box(ea, 0.05, 1.75, 0.05, ew, s * 0.45, 0, 0); l.rotation.z = -s * 0.06; } const bl = box(ea, 0.05, 1.6, 0.05, ew, 0, 0, -0.35); bl.rotation.x = 0.22;
  box(ea, 1.06, 0.82, 0.04, ew, 0, 0.78, 0.03, 0.01); const chalk = new Live(820, 640); const cb = plane(ea, 0.98, 0.76, new THREE.MeshStandardMaterial({ map: chalk.tex, roughness: 0.95, emissive: "#ffffff", emissiveMap: chalk.tex, emissiveIntensity: 0.12 }), 0, 1.19, 0.055); tagT(cb, "MENU");
  box(ea, 1.0, 0.04, 0.08, ew, 0, 0.74, 0.07);
  // a bare bulb on its flex
  cyl(R, 0.004, 0.004, 0.5, pbr("#1a1a1a"), 0.3, H - 0.5, 0.2, 4);
  const bb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 2), toneMapped: false })); bb.position.set(0.3, H - 0.55, 0.2); R.add(bb);
  const bulb = new THREE.PointLight("#ffd0a0", 3.0, 6, 2); bulb.position.set(0.3, H - 0.62, 0.4); R.add(bulb);
  // floor clutter: a bucket, a bag of compost, a broom, a garden hose reel
  cyl(R, 0.15, 0.12, 0.3, pbr("#2a6ad0", { rough: 0.5 }), -0.6, 0, -0.5, 16); box(R, 0.5, 0.18, 0.32, pbr("#2f6b3a", { rough: 0.6 }), 0.65, 0, -0.95, 0.06);
  { const hr = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 8, 20), pbr("#2fa36b", { rough: 0.5 })); hr.position.set(-2.12, 1.05, -0.4); hr.rotation.y = Math.PI / 2; hr.castShadow = true; R.add(hr); }
  { const br = box(R, 0.025, 1.3, 0.025, pbr("#b08050"), 2.05, 0, -1.0); br.rotation.z = 0.15; box(R, 0.25, 0.12, 0.08, pbr("#3a3a3a"), 2.15, 0, -1.0); }
  return { root: R, crate, easel: ea, tripod: tp, fridge, foam, sponge, flash, flashL, chalk, fridgeDoor, bulb, webs, cards };
}
export { GLASS };
