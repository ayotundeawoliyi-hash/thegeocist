// THE NINJA SHORT · the bedroom's hand pieces, drawn as real cut shapes (extruded outlines with soft bevels), not boxes:
//   treasureChest: a karabitsu: legs cut with a cusped arch between splayed feet, a gold-dust lacquer body, a domed lid,
//     engraved brass corner plates with cut cloud edges and heart holes, a chrysanthemum lock plate with keyhole and hasp,
//     raised metal crests, drop handles on the ends, a red cord tied over the lid ending in a silk tassel.
//   swordStand: a katana-kake: an ogee base, uprights with hooked cradle arms, a long and a short sword with a real curve,
//     wrapped hilts, lobed iron guards, gold collars, lacquered scabbards and their hanging cords.
//   andon: a standing paper lamp: a slim frame, lattice over glowing paper, the front panel raised to show the oil dish and
//     flame, an arched carrying handle; the light inside casts the lattice's shadow.
import * as THREE from "three";
import { mesh, rng } from "../barings/real";
import * as P from "./paint";

const ext = (s: THREE.Shape | THREE.Shape[], depth: number, bev = 0.002, curve = 14) =>
  new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: curve });
const heart = (cx: number, cy: number, s: number) => { const p = new THREE.Path(); p.moveTo(cx, cy - s);
  p.bezierCurveTo(cx + s * 1.5, cy - s * 0.1, cx + s * 0.7, cy + s * 1.4, cx, cy + s * 0.55); p.bezierCurveTo(cx - s * 0.7, cy + s * 1.4, cx - s * 1.5, cy - s * 0.1, cx, cy - s); return p; };
const circ = (cx: number, cy: number, r: number) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, Math.PI * 2, false); return p; };
let ENG: THREE.MeshStandardMaterial | null = null;
/** engraved brass: fine punched-dot ground (nanako) with a scroll border */
function brass() {
  if (ENG) return ENG;
  const t = P.paint("nanako", 256, 256, (c, w, h, rr) => { c.fillStyle = "#c8963c"; c.fillRect(0, 0, w, h);
    for (let y = 2; y < h; y += 5) for (let x = (y % 10 ? 2 : 4.5); x < w; x += 5) { c.fillStyle = "rgba(255,230,150,0.5)"; c.fillRect(x, y, 2, 2); c.fillStyle = "rgba(90,58,18,0.45)"; c.fillRect(x + 1, y + 1.5, 2, 1); }
    c.strokeStyle = "rgba(80,50,14,0.6)"; c.lineWidth = 2; for (let k = 0; k < 18; k++) { const x = rr() * w, y = rr() * h; c.beginPath(); for (let a = 0; a < 7; a += 0.3) c.lineTo(x + Math.cos(a) * a * 2.2, y + Math.sin(a) * a * 2.2); c.stroke(); } }, 71);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9);
  ENG = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.85, color: "#ffffff" }); return ENG;
}
const clearLac = (color: THREE.ColorRepresentation, map?: THREE.Texture) => new THREE.MeshPhysicalMaterial({ color, map: map ?? null, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 });

/** a sixteen-petal chrysanthemum outline (lock plates, handle mounts) */
function kiku(r: number, holes: THREE.Path[] = []) { const s = new THREE.Shape(), n = 160;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = r * (0.84 + 0.16 * Math.abs(Math.cos(a * 8))); i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  s.holes.push(...holes); return s; }
/** the clan crest: a ring round three leaves */
function monShapes(r: number) { const ring = new THREE.Shape(); ring.absarc(0, 0, r, 0, Math.PI * 2, false); ring.holes.push(circ(0, 0, r * 0.85)); const out = [ring];
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), L = r * 0.68, W = r * 0.32, lf = new THREE.Shape();
    const T = (u: number, v: number) => [u * c - v * s, u * s + v * c] as [number, number];
    lf.moveTo(...T(r * 0.06, 0)); lf.bezierCurveTo(...T(L * 0.4, W), ...T(L * 0.85, W * 0.8), ...T(L, 0)); lf.bezierCurveTo(...T(L * 0.85, -W * 0.8), ...T(L * 0.4, -W), ...T(r * 0.06, 0)); out.push(lf); }
  return out; }

/** a karabitsu treasure chest; group origin on the floor at its centre, front facing +z */
export function treasureChest(p: THREE.Object3D, x: number, z: number, ry: number, night: boolean) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const r = rng(77), B = brass();
  const W = 0.95, H = 0.46, D = 0.58, LH = 0.15, bev = 0.008, TOP = LH + H;
  // the body: gold-dust lacquer with autumn grasses and a moon, soft lacquered edges
  const makie = P.paint("makie2", 1024, 512, (c, w, h, rr) => { c.fillStyle = "#110a0c"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 30000; i++) { const y = h * (0.5 + 0.5 * Math.sqrt(rr())), a = 0.15 + 0.7 * ((y / h - 0.5) / 0.5); c.fillStyle = `rgba(${215 + rr() * 35},${165 + rr() * 45},${60 + rr() * 30},${a * rr()})`; c.fillRect(rr() * w, y, 1.5, 1.5); }
    for (let k = 0; k < 80; k++) { const x0 = rr() * w, len = 80 + rr() * 200, bend = (rr() - 0.5) * 140; c.strokeStyle = rr() < 0.3 ? "#c89a40" : "#e6b452"; c.lineWidth = 1.5 + rr() * 2.5;
      c.beginPath(); c.moveTo(x0, h); c.quadraticCurveTo(x0 + bend * 0.3, h - len * 0.6, x0 + bend, h - len); c.stroke();
      if (rr() < 0.45) { c.fillStyle = "#f0c860"; for (let j = 0; j < 6; j++) { c.beginPath(); c.ellipse(x0 + bend * (0.55 + j * 0.08), h - len * (0.7 + j * 0.05), 4, 2, 0.6, 0, 7); c.fill(); } } }
    for (let i = 0; i < 300; i++) { c.fillStyle = "rgba(225,230,240,0.85)"; c.beginPath(); c.arc(rr() * w, h * (0.3 + rr() * 0.7), 1 + rr() * 1.6, 0, 7); c.fill(); } }, 72);
  makie.repeat.set(1 / W, 1 / H); makie.offset.set(0.5, -LH / H);
  const bodyS = new THREE.Shape(); bodyS.moveTo(-W / 2 + bev, LH + bev); bodyS.lineTo(W / 2 - bev, LH + bev); bodyS.lineTo(W / 2 - bev, TOP - bev); bodyS.lineTo(-W / 2 + bev, TOP - bev); bodyS.closePath();
  const body = mesh(new THREE.ExtrudeGeometry(bodyS, { depth: D - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3 }), clearLac("#ffffff", makie)); body.position.z = -D / 2 + bev; g.add(body);
  // the legs: four boards, each cut with a cusped arch between splayed feet
  const LAC = clearLac("#160d10");
  const legShape = (half: number) => { const s = new THREE.Shape(), f = 0.075;
    s.moveTo(-half - 0.015, 0); s.lineTo(-half + f, 0); s.bezierCurveTo(-half + f + 0.012, 0.06, -half + f + 0.06, 0.095, -half + f + 0.12, 0.1);
    s.lineTo(-0.07, 0.1); s.quadraticCurveTo(-0.012, 0.1, 0, 0.068); s.quadraticCurveTo(0.012, 0.1, 0.07, 0.1); s.lineTo(half - f - 0.12, 0.1);
    s.bezierCurveTo(half - f - 0.06, 0.095, half - f - 0.012, 0.06, half - f, 0); s.lineTo(half + 0.015, 0); s.quadraticCurveTo(half - 0.004, 0.08, half, LH + 0.01); s.lineTo(-half, LH + 0.01); s.quadraticCurveTo(-half + 0.004, 0.08, -half - 0.015, 0); return s; };
  for (const [half, off, rot] of [[W / 2, D / 2, 0], [W / 2, D / 2, Math.PI], [D / 2 - 0.03, W / 2, Math.PI / 2], [D / 2 - 0.03, W / 2, -Math.PI / 2]] as number[][]) {
    const fg = new THREE.Group(); fg.rotation.y = rot; g.add(fg); const lg = mesh(ext(legShape(half), 0.022, 0.004), LAC); lg.position.z = off - 0.03; fg.add(lg); }
  // the lid: domed, overhanging, black lacquer dusted with gold at the edges
  const lidT = P.paint("lidmakie", 512, 256, (c, w, h, rr) => { c.fillStyle = "#140c0e"; c.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { const e = Math.min(rr(), rr()); c.fillStyle = `rgba(230,180,80,${0.5 * rr()})`; c.fillRect(rr() < 0.5 ? e * w * 0.3 : w - e * w * 0.3, rr() * h, 1.5, 1.5); }
    for (let k = 0; k < 9; k++) { const x0 = w * (0.2 + rr() * 0.6), y0 = h * (0.2 + rr() * 0.6); c.fillStyle = "rgba(236,190,90,0.9)"; for (let p2 = 0; p2 < 5; p2++) { const a = p2 * 1.2566; c.beginPath(); c.ellipse(x0 + Math.cos(a) * 7, y0 + Math.sin(a) * 7, 6, 3.5, a, 0, 7); c.fill(); } } }, 73);
  lidT.wrapS = lidT.wrapT = THREE.RepeatWrapping; lidT.repeat.set(1.6, 1.6);
  const Dl = D + 0.035, Wl = W + 0.035, lidS = new THREE.Shape(); lidS.moveTo(-Dl / 2, 0); lidS.lineTo(Dl / 2, 0); lidS.lineTo(Dl / 2, 0.05); lidS.quadraticCurveTo(Dl / 2 - 0.01, 0.092, 0, 0.098); lidS.quadraticCurveTo(-Dl / 2 + 0.01, 0.092, -Dl / 2, 0.05); lidS.closePath();
  const lid = mesh(new THREE.ExtrudeGeometry(lidS, { depth: Wl - 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 16 }), clearLac("#ffffff", lidT));
  lid.rotation.y = Math.PI / 2; lid.position.set(-(Wl - 0.012) / 2, TOP, 0); g.add(lid);
  // the four faces as frames, for the metalwork
  const faces = [{ ry: 0, half: W / 2, off: D / 2 }, { ry: Math.PI, half: W / 2, off: D / 2 }, { ry: Math.PI / 2, half: D / 2, off: W / 2 }, { ry: -Math.PI / 2, half: D / 2, off: W / 2 }];
  const corner = (sx: number, sy: number) => { const s = new THREE.Shape(), T = (u: number, v: number) => [u * sx, v * sy] as [number, number];
    s.moveTo(...T(0, 0)); s.lineTo(...T(0.11, 0)); s.lineTo(...T(0.11, 0.026)); s.quadraticCurveTo(...T(0.088, 0.03), ...T(0.084, 0.052)); s.quadraticCurveTo(...T(0.066, 0.056), ...T(0.062, 0.078));
    s.quadraticCurveTo(...T(0.03, 0.082), ...T(0.026, 0.11)); s.lineTo(...T(0, 0.11)); s.closePath(); const [hx, hy] = T(0.038, 0.04); s.holes.push(heart(hx, hy * 1, 0.011 * sy)); return s; };
  for (const f of faces) { const fg = new THREE.Group(); fg.rotation.y = f.ry; g.add(fg);
    for (const cx of [-f.half, f.half]) for (const [y0, sy] of [[LH, 1], [TOP, -1]] as number[][]) { const sx = -Math.sign(cx), m = mesh(ext(corner(sx, sy), 0.003, 0.0015), B, false); m.position.set(cx, y0, f.off); fg.add(m);
      for (const [u, v] of [[0.012, 0.09], [0.09, 0.012]]) { const rv = mesh(new THREE.SphereGeometry(0.0065, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), B, false); rv.rotation.x = Math.PI / 2; rv.position.set(cx + sx * u, y0 + sy * v, f.off + 0.004); fg.add(rv); } }
    if (f.ry !== 0) { // crest on the back and the ends
      const mn = mesh(ext(monShapes(0.06), 0.004, 0.0015), B, false); mn.position.set(0, LH + H * 0.55, f.off); fg.add(mn); }
    if (Math.abs(f.ry) === Math.PI / 2) { // drop handles on the ends
      const hy = LH + H * 0.72, mount = mesh(ext(kiku(0.045, [circ(0, 0, 0.012)]), 0.004, 0.0015), B, false); mount.position.set(0, hy, f.off); fg.add(mount);
      for (const sx of [-1, 1]) { const eye = mesh(new THREE.TorusGeometry(0.009, 0.003, 6, 12), B, false); eye.position.set(sx * 0.055, hy - 0.005, f.off + 0.01); eye.rotation.y = Math.PI / 2; fg.add(eye); }
      const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.055, hy - 0.005, f.off + 0.012), new THREE.Vector3(-0.058, hy - 0.06, f.off + 0.022), new THREE.Vector3(0, hy - 0.085, f.off + 0.026), new THREE.Vector3(0.058, hy - 0.06, f.off + 0.022), new THREE.Vector3(0.055, hy - 0.005, f.off + 0.012)]);
      fg.add(mesh(new THREE.TubeGeometry(hc, 30, 0.0055, 8, false), B)); } }
  // front: the chrysanthemum lock plate with keyhole, the hasp hanging from the lid through a staple, a crest below
  { const fg = new THREE.Group(); g.add(fg); const ly = TOP - 0.115;
    const key = new THREE.Path(); key.absarc(0, 0.004, 0.009, 0, Math.PI * 2, false); const slot = new THREE.Path(); slot.moveTo(-0.004, 0.0); slot.lineTo(0.004, 0); slot.lineTo(0.006, -0.03); slot.lineTo(-0.006, -0.03); slot.closePath();
    const lp = mesh(ext(kiku(0.08, [key, slot]), 0.005, 0.002), B, false); lp.position.set(0, ly, D / 2); fg.add(lp);
    const kh = mesh(new THREE.CircleGeometry(0.0085, 16), "#050304"); kh.position.set(0, ly + 0.004, D / 2 + 0.001); fg.add(kh);
    const hs = new THREE.Shape(), b = ly + 0.03, t0 = TOP + 0.05; hs.moveTo(-0.026, t0); hs.lineTo(0.026, t0); hs.lineTo(0.026, b + 0.026); hs.quadraticCurveTo(0.026, b, 0, b - 0.004); hs.quadraticCurveTo(-0.026, b, -0.026, b + 0.026); hs.closePath(); hs.holes.push(heart(0, t0 - 0.03, 0.009));
    const hp = mesh(ext(hs, 0.004, 0.0015), B, false); hp.position.z = D / 2 + 0.022; fg.add(hp);
    const st = mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 14, Math.PI), B, false); st.position.set(0, b + 0.02, D / 2 + 0.008); st.rotation.x = -Math.PI / 2; fg.add(st);
    const mn = mesh(ext(monShapes(0.05), 0.004, 0.0015), B, false); mn.position.set(0, LH + 0.12, D / 2); fg.add(mn); }
  // a red silk cord tied over the lid, ending in a tassel at the front
  const cord = new THREE.MeshStandardMaterial({ color: night ? "#c02a1c" : "#a8201a", roughness: 0.6 });
  for (const cx of [-0.27, 0.27]) {
    const ky = TOP - 0.03, c3 = new THREE.CatmullRomCurve3([[ky, D / 2 + 0.01], [TOP + 0.005, Dl / 2 + 0.009], [TOP + 0.05, Dl / 2 + 0.009], [TOP + 0.088, Dl / 4], [TOP + 0.105, 0], [TOP + 0.088, -Dl / 4], [TOP + 0.05, -Dl / 2 - 0.009], [TOP + 0.005, -Dl / 2 - 0.009], [ky, -D / 2 - 0.01]].map(([y, zz]) => new THREE.Vector3(cx, y, zz)));
    g.add(mesh(new THREE.TubeGeometry(c3, 60, 0.006, 6, false), cord));
    const kn = mesh(new THREE.SphereGeometry(0.016, 12, 10), cord); kn.position.set(cx, ky - 0.005, D / 2 + 0.016); kn.scale.set(1, 1.25, 1); g.add(kn);
    const hang = new THREE.CatmullRomCurve3([new THREE.Vector3(cx, ky - 0.015, D / 2 + 0.018), new THREE.Vector3(cx + 0.004, ky - 0.05, D / 2 + 0.024), new THREE.Vector3(cx + 0.006, ky - 0.08, D / 2 + 0.026)]);
    g.add(mesh(new THREE.TubeGeometry(hang, 10, 0.005, 6, false), cord));
    const col = mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.018, 12), B); col.position.set(cx + 0.006, ky - 0.088, D / 2 + 0.026); g.add(col);
    for (let k = 0; k < 40; k++) { const an = (k / 40) * Math.PI * 2, rr = 0.004 + 0.007 * r(), L = 0.11 + r() * 0.03, th = mesh(new THREE.CylinderGeometry(0.0018, 0.0022, L, 3), cord, false);
      th.position.set(cx + 0.006 + Math.cos(an) * (rr + 0.006), ky - 0.097 - L / 2, D / 2 + 0.026 + Math.sin(an) * (rr + 0.004)); th.rotation.set(Math.sin(an) * 0.09, 0, -Math.cos(an) * 0.09); g.add(th); } }
  return g;
}

/** a curved sword lying along x (hilt toward -x), centre at the origin of p; returns the group */
function katana(p: THREE.Object3D, L: number, Lt: number, y: number, z: number, sayaColor: string, seed: number) {
  const g = new THREE.Group(); g.position.set(0, y, z); p.add(g); const sori = L * 0.022, B = brass();
  const at = (x: number) => new THREE.Vector3(x, sori * (2 * x / L) ** 2 - sori * 0.3, 0);
  const seg = (x0: number, x1: number, n = 24) => new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => at(x0 + (x1 - x0) * (i / n))));
  // the hilt: white rayskin under crossed dark silk, diamond windows
  const wrap = P.paint("tsukamaki", 128, 64, (c, w, h, rr) => { c.fillStyle = "#ece6d6"; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = "rgba(190,180,160,0.7)"; c.beginPath(); c.arc(rr() * w, rr() * h, 1 + rr() * 1.5, 0, 7); c.fill(); }
    c.strokeStyle = "#141420"; c.lineWidth = 15; c.beginPath(); c.moveTo(-10, -10); c.lineTo(w + 10, h + 10); c.moveTo(-10, h + 10); c.lineTo(w + 10, -10); c.stroke(); c.strokeStyle = "rgba(90,90,130,0.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -4); c.lineTo(w + 10, h + 16); c.stroke(); }, seed);
  wrap.wrapS = wrap.wrapT = THREE.RepeatWrapping; wrap.repeat.set(Math.round(Lt / 0.028), 2);
  const x0 = -L / 2, xg = x0 + Lt;
  g.add(mesh(new THREE.TubeGeometry(seg(x0 + 0.012, xg - 0.01, 12), 24, 0.0155, 12, false), new THREE.MeshStandardMaterial({ map: wrap, roughness: 0.7 })));
  const kash = mesh(new THREE.SphereGeometry(0.017, 14, 10), B); kash.scale.set(0.9, 1, 1); kash.position.copy(at(x0 + 0.01)); g.add(kash);
  const fuchi = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.014, 14), B); fuchi.rotation.z = Math.PI / 2; fuchi.position.copy(at(xg - 0.006)); g.add(fuchi);
  // the guard: four-lobed iron with gold rim and two small openings
  const ts = new THREE.Shape(), R = 0.04; for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2, rr = R * (0.88 + 0.12 * Math.abs(Math.cos(a * 2))); i ? ts.lineTo(Math.cos(a) * rr * 0.9, Math.sin(a) * rr) : ts.moveTo(Math.cos(a) * rr * 0.9, Math.sin(a) * rr); }
  ts.holes.push(heart(0, 0.024, 0.006), heart(0, -0.026, -0.006));
  const tsuba = mesh(ext(ts, 0.005, 0.0015), new THREE.MeshStandardMaterial({ color: "#2a2422", roughness: 0.5, metalness: 0.6 })); tsuba.rotation.y = Math.PI / 2; tsuba.position.copy(at(xg + 0.002)); tsuba.position.x += 0.0025; g.add(tsuba);
  const rim = mesh(new THREE.TorusGeometry(0.037, 0.0022, 6, 40), B); rim.rotation.y = Math.PI / 2; rim.scale.set(1, 1, 0.9); rim.position.copy(at(xg)); g.add(rim);
  const hab = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 12), B); hab.rotation.z = Math.PI / 2; hab.position.copy(at(xg + 0.014)); g.add(hab);
  // the scabbard: deep lacquer with a fine stone grain, a horn mouth, the cord knob and an end cap
  const ish = P.paint("ishime|" + sayaColor, 256, 32, (c, w, h, rr) => { c.fillStyle = sayaColor; c.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${rr() < 0.5 ? "255,255,255" : "0,0,0"},0.07)`; c.fillRect(rr() * w, rr() * h, 2, 2); } }, seed + 1);
  ish.wrapS = ish.wrapT = THREE.RepeatWrapping; ish.repeat.set(4, 1);
  g.add(mesh(new THREE.TubeGeometry(seg(xg + 0.024, L / 2 - 0.02), 48, 0.0165, 12, false), clearLac("#ffffff", ish)));
  const koi = mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.012, 14), "#1a1210"); koi.rotation.z = Math.PI / 2; koi.position.copy(at(xg + 0.028)); g.add(koi);
  const koj = mesh(new THREE.SphereGeometry(0.0172, 12, 8), B); koj.scale.set(1.6, 1, 1); koj.position.copy(at(L / 2 - 0.02)); g.add(koj);
  const kuri = at(xg + 0.09); const kn = mesh(new THREE.BoxGeometry(0.022, 0.012, 0.012), "#1a1210"); kn.position.copy(kuri).add(new THREE.Vector3(0, 0, 0.018)); g.add(kn);
  const cordM = new THREE.MeshStandardMaterial({ color: seed % 2 ? "#3a2a7a" : "#7a2a3a", roughness: 0.7 });
  const sg = new THREE.CatmullRomCurve3([kuri.clone().add(new THREE.Vector3(0, 0, 0.022)), kuri.clone().add(new THREE.Vector3(0.04, -0.05, 0.035)), kuri.clone().add(new THREE.Vector3(0.12, -0.08, 0.03)), kuri.clone().add(new THREE.Vector3(0.2, -0.04, 0.02)), kuri.clone().add(new THREE.Vector3(0.26, -0.005, 0.018))]);
  g.add(mesh(new THREE.TubeGeometry(sg, 30, 0.004, 6, false), cordM));
  return g;
}

/** a lacquer sword stand with a long and a short sword; origin on the floor, swords along local x */
export function swordStand(p: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const LAC = clearLac("#150c0e"), B = brass();
  const base = new THREE.Shape(); base.moveTo(-0.33, 0); base.lineTo(0.33, 0); base.quadraticCurveTo(0.36, 0.018, 0.335, 0.036); base.lineTo(-0.335, 0.036); base.quadraticCurveTo(-0.36, 0.018, -0.33, 0);
  const bm = mesh(ext(base, 0.2, 0.006), LAC); bm.position.z = -0.1; g.add(bm);
  const up = new THREE.Shape(), arms = [0.27, 0.45];
  up.moveTo(-0.025, 0.09); up.lineTo(-0.019, 0.585); up.quadraticCurveTo(-0.02, 0.625, 0.004, 0.627); up.quadraticCurveTo(0.026, 0.625, 0.022, 0.59);
  for (const a of [...arms].reverse()) { up.lineTo(0.022, a + 0.042); up.lineTo(0.036, a + 0.042); up.absarc(0.058, a + 0.042, 0.022, Math.PI, 2 * Math.PI, false);
    up.lineTo(0.088, a + 0.066); up.quadraticCurveTo(0.1, a + 0.074, 0.105, a + 0.056); up.quadraticCurveTo(0.108, a + 0.02, 0.07, a + 0.006); up.quadraticCurveTo(0.03, a - 0.004, 0.022, a - 0.03); }
  up.lineTo(0.022, 0.09); up.quadraticCurveTo(0.026, 0.045, 0.1, 0.036); up.lineTo(0.1, 0.0); up.lineTo(-0.1, 0.0); up.lineTo(-0.1, 0.036); up.quadraticCurveTo(-0.026, 0.045, -0.025, 0.09);
  for (const sx of [-0.25, 0.25]) { const um = mesh(ext(up, 0.03, 0.004, 16), LAC); um.rotation.y = -Math.PI / 2; um.position.set(sx + 0.015, 0.036, 0); g.add(um);
    const mn = mesh(ext(monShapes(0.018), 0.002, 0.0008), B, false); mn.rotation.y = Math.PI / 2; mn.position.set(sx + 0.02, 0.2, 0); mn.scale.set(1, 1, 1); g.add(mn); }
  // swords sit in the cradles: the long one on the lower arm, the short above, hilts to the left
  katana(g, 1.0, 0.25, arms[0] + 0.036 + 0.036, 0.058, "#1a1012", 81);
  katana(g, 0.68, 0.18, arms[1] + 0.036 + 0.036, 0.058, "#4a1418", 82);
  return g;
}

/** a standing paper lamp; returns { g, light } */
export function andon(p: THREE.Object3D, x: number, z: number, ry: number, night: boolean) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const LAC = clearLac("#1a1012"), B = brass(), S = 0.17, Y0 = 0.22, Y1 = 0.78;
  const bar = (w: number, h: number, d: number, bx: number, by: number, bz: number, m: THREE.Material = LAC) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(bx, by, bz); g.add(b); return b; };
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const lg = bar(0.022, Y1 + 0.02, 0.022, dx * S, (Y1 + 0.02) / 2, dz * S); lg.rotation.set(dz * 0.025, 0, -dx * 0.025);
    const ft = mesh(new THREE.SphereGeometry(0.016, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), LAC); ft.scale.y = 0.6; ft.position.set(dx * (S + 0.01), 0, dz * (S + 0.01)); g.add(ft);
    const cap = mesh(new THREE.BoxGeometry(0.03, 0.02, 0.03), B); cap.position.set(dx * S, Y1 + 0.03, dz * S); g.add(cap); }
  for (const y of [0.1, Y0, Y1]) for (const s of [-1, 1]) { bar(2 * S + 0.02, 0.018, 0.02, 0, y, s * S); bar(0.02, 0.018, 2 * S + 0.02, s * S, y, 0); }
  const shelf = bar(2 * S - 0.02, 0.012, 2 * S - 0.02, 0, 0.1, 0, new THREE.MeshStandardMaterial({ color: "#3a2618", roughness: 0.8 }));
  void shelf;
  // inside: an earthenware oil dish on a little stand, the wick flame
  const dish = mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.05, 0.004), new THREE.Vector2(0.058, 0.016), new THREE.Vector2(0.052, 0.018), new THREE.Vector2(0, 0.01)], 20), new THREE.MeshStandardMaterial({ color: "#8a5a3a", roughness: 0.7 }));
  dish.position.y = 0.17; g.add(dish); const stn = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.06, 10), new THREE.MeshStandardMaterial({ color: "#3a2618", roughness: 0.8 })); stn.position.y = 0.14; g.add(stn);
  const fl = mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffd890" }), false); fl.scale.set(0.7, 2, 0.7); fl.position.set(0.03, 0.205, 0); g.add(fl);
  // paper: warm glow strongest at the flame's height, fibres, faint lattice shadow from inside; the front panel slid up
  const paperT = P.paint("andonPaper", 128, 256, (c, w, h, rr) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#f6e2b8"); gr.addColorStop(0.7, "#fff6dc"); gr.addColorStop(1, "#ffe8b0"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(170,140,100,0.3)"; for (let i = 0; i < 90; i++) { const xx = rr() * w, yy = rr() * h; c.beginPath(); c.moveTo(xx, yy); c.quadraticCurveTo(xx + 6 * rr(), yy + 5, xx + 10 * (rr() - 0.5), yy + 10 * rr()); c.stroke(); }
    c.fillStyle = "rgba(60,40,20,0.18)"; for (let k = 1; k < 4; k++) c.fillRect(0, (h * k) / 4 - 2, w, 4); c.fillRect(w / 2 - 2, 0, 4, h); }, 74);
  const pm = new THREE.MeshStandardMaterial({ map: paperT, emissive: "#ffb860", emissiveMap: paperT, emissiveIntensity: night ? 1.5 : 0.35, roughness: 0.9, side: THREE.DoubleSide });
  const ph = Y1 - Y0 - 0.02;
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, lift = k === 0 ? 0.09 : 0, pan = new THREE.Group(); pan.rotation.y = a; g.add(pan);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2 * S - 0.02, ph), pm); pl.position.set(0, Y0 + 0.01 + ph / 2 + lift, S + 0.004 + (k === 0 ? 0.012 : 0)); pan.add(pl);
    for (let j = 1; j < 4; j++) { const hb = mesh(new THREE.BoxGeometry(2 * S - 0.02, 0.008, 0.008), LAC); hb.position.set(0, Y0 + 0.01 + (ph * j) / 4 + lift, S + 0.01 + (k === 0 ? 0.012 : 0)); pan.add(hb); }
    const vb = mesh(new THREE.BoxGeometry(0.008, ph, 0.008), LAC); vb.position.set(0, Y0 + 0.01 + ph / 2 + lift, S + 0.01 + (k === 0 ? 0.012 : 0)); pan.add(vb);
    if (k === 0) for (const y of [Y0 + 0.01 + lift, Y1 - 0.01 + lift]) { const fr = mesh(new THREE.BoxGeometry(2 * S, 0.014, 0.012), LAC); fr.position.set(0, y, S + 0.016); pan.add(fr); } }
  // the carrying handle: two short posts and an arched bar
  for (const s of [-1, 1]) bar(0.016, 0.12, 0.016, s * S, Y1 + 0.07, 0);
  const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(-S, Y1 + 0.13, 0), new THREE.Vector3(-S * 0.5, Y1 + 0.165, 0), new THREE.Vector3(0, Y1 + 0.175, 0), new THREE.Vector3(S * 0.5, Y1 + 0.165, 0), new THREE.Vector3(S, Y1 + 0.13, 0)]);
  g.add(mesh(new THREE.TubeGeometry(hc, 24, 0.009, 8, false), LAC));
  let light: THREE.PointLight | null = null;
  if (night) { light = new THREE.PointLight("#ffbe6a", 4, 5, 1.2); light.position.set(0.0, 0.42, 0); light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.002; light.shadow.radius = 4; g.add(light); }
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material === pm)) { m.castShadow = false; } });
  return { g, light };
}
