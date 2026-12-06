// WWI prop kit in the look of the Ricks Clips WWI short (fakeparis-short/ref/ricks_tree_*.jpg): brown rippled mud with
// glossy puddles that mirror the sky, fat burlap sandbags, barbed-wire posts and coils, cheval-de-frise X frames,
// shattered tree stumps with splintered tops, duckboards, crates, and the decoy city pieces (painted Paris facades
// on timber props, canvas factory sheds, light bulbs on poles).
import * as THREE from "three";
import { B, Bs, cyl, mesh, std, stdMap, lit, ctex, rng, panel, Batch, rbox, LAT } from "../drive/kit";

export type G = THREE.Object3D;
// ---------------- textures ----------------
export const mudTex = (base = "#7a5236", key = "") => ctex("fp_mud" + base + key, 1024, 1024, (g, r) => {
  // smooth painted mud (Ricks look): big soft light/dark patches, a few pebbles, no hard lines
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  const blob = (x: number, y: number, rad: number, c: string) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
  for (let i = 0; i < 140; i++) { const x = r() * 1024, y = r() * 1024, rad = 60 + r() * 200; for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) blob(x + dx, y + dy, rad, r() < 0.5 ? "rgba(70,42,26,0.16)" : "rgba(190,140,95,0.14)"); }
  for (let i = 0; i < 220; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,38,24,0.35)" : "rgba(200,160,115,0.3)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 2 + r() * 5, 1.5 + r() * 3, r() * 3, 0, 7); g.fill(); }
});
export const burlapTex = (base = "#c9a066") => ctex("fp_burlap" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) { g.fillStyle = `rgba(90,60,30,${0.08 + r() * 0.08})`; g.fillRect(0, y, 256, 2); }
  for (let x = 0; x < 256; x += 4) { g.fillStyle = `rgba(255,235,190,${0.05 + r() * 0.06})`; g.fillRect(x, 0, 2, 256); }
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(80,50,30,0.15)"; g.beginPath(); g.arc(r() * 256, r() * 256, 4 + r() * 12, 0, 7); g.fill(); }
});
export const plankTex = (base = "#b98a55", key = "") => ctex("fp_plank" + base + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { const y = i * 64; g.fillStyle = `rgba(${r() < 0.5 ? "70,45,25" : "255,230,190"},${0.06 + r() * 0.1})`; g.fillRect(0, y, 512, 64);
    g.fillStyle = "rgba(60,38,22,0.55)"; g.fillRect(0, y, 512, 3);
    for (let k = 0; k < 14; k++) { g.strokeStyle = "rgba(90,58,32,0.25)"; g.lineWidth = 1.5; g.beginPath(); const yy = y + 6 + r() * 52; g.moveTo(0, yy); g.bezierCurveTo(170, yy + r() * 8 - 4, 340, yy + r() * 8 - 4, 512, yy); g.stroke(); }
    g.fillStyle = "#4a3324"; for (const x of [40 + r() * 20, 450 + r() * 20]) { g.beginPath(); g.arc(x, y + 20, 3, 0, 7); g.arc(x, y + 44, 3, 0, 7); g.fill(); } }
});
export const canvasTex = (base = "#d8c9a6", key = "") => ctex("fp_canvas" + base + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 128) { g.fillStyle = "rgba(90,70,40,0.18)"; g.fillRect(x, 0, 4, 512); }
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(110,90,60,${r() * 0.12})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 40, 6 + r() * 14, r(), 0, 7); g.fill(); }
});

// ---------------- materials ----------------
export const puddleMat = () => { const m = new THREE.MeshStandardMaterial({ color: "#9aa8c6", roughness: 0.04, metalness: 0.95, envMapIntensity: 1.25 }); m.userData.noInk = true; return m; };

// ---------------- ground ----------------
/** a big rippled mud field (gentle bumps) with glossy sky-mirror puddles laid on top */
/** the mud field's height at set-local (x, z) (matches mudField with the same bump) */
export const mudH = (x: number, z: number, bump = 1) => { const y = -z, d = Math.hypot(x, y);
  return (0.18 * Math.sin(x * 0.35 + Math.sin(y * 0.21) * 2) * Math.cos(y * 0.27) + 0.08 * Math.sin(x * 1.3 + y * 0.9) + 0.6 * Math.sin(x * 0.05 + 1) * Math.cos(y * 0.04)) * bump * Math.min(1, d / 6); };
export function mudField(p: G, size = 220, opt: { seed?: number; puddles?: [number, number, number, number][]; col?: string; bump?: number } = {}) {
  const r = rng(opt.seed ?? 3), seg = 160, g = new THREE.PlaneGeometry(size, size, seg, seg), pos = g.attributes.position, bump = opt.bump ?? 1;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), d = Math.hypot(x, y);
    const h = (0.18 * Math.sin(x * 0.35 + Math.sin(y * 0.21) * 2) * Math.cos(y * 0.27) + 0.08 * Math.sin(x * 1.3 + y * 0.9) + 0.6 * Math.sin(x * 0.05 + 1) * Math.cos(y * 0.04)) * bump;
    pos.setZ(i, h * Math.min(1, d / 6)); }
  g.computeVertexNormals();
  const t = mudTex(opt.col ?? "#7a5236"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / 9, size / 9);
  const m = mesh(g, stdMap(t, { roughness: 0.62, color: "#ffffff", envMapIntensity: 0.8 }), 0, 0, 0, p); m.rotation.x = -Math.PI / 2; m.castShadow = false; m.userData.noInk = true;
  const pm = puddleMat();
  for (const [x, z, w, d] of opt.puddles ?? []) {
    const sh = new THREE.Shape(); const n = 18, ph = r() * 6;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, k = 1 + 0.18 * Math.sin(a * 3 + ph) + 0.08 * Math.sin(a * 5 + ph * 2); const px = Math.cos(a) * w * 0.5 * k, py = Math.sin(a) * d * 0.5 * k; if (i === 0) sh.moveTo(px, py); else sh.lineTo(px, py); }
    const pu = new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), pm); pu.rotation.x = -Math.PI / 2; pu.position.set(x, 0.62 * Math.sin(x * 0.05 + 1) * Math.cos(-z * 0.04) * bump + 0.07, z); pu.receiveShadow = true; pu.userData.noInk = true; p.add(pu);
  }
  return m;
}

// ---------------- sandbags ----------------
const bagGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => {
  if (g) return g; g = new THREE.SphereGeometry(0.5, 24, 14); const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const sx = Math.sign(v.x) * Math.pow(Math.abs(v.x / 0.5), 0.55) * 0.5; v.x = sx * 1.0; v.y *= v.y < 0 ? 0.55 : 0.8; v.z *= 0.95; p.setXYZ(i, v.x * 0.72, v.y * 0.42, v.z * 0.5); }
  g.computeVertexNormals(); return g; }; })();
/** a sandbag wall: rows of fat pillow bags along a polyline (x,z points), staggered, slightly jittered */
export function sandbagWall(p: G, pts: [number, number][], rows = 3, seed = 1, col = "#c9a066", y0 = 0) {
  const r = rng(seed), bt = new Batch(), m = stdMap(burlapTex(col), { roughness: 0.92 }), m2 = stdMap(burlapTex("#b48c58"), { roughness: 0.92 });
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax);
    for (let row = 0; row < rows; row++) {
      const n = Math.max(1, Math.round(L / 0.7)); for (let i = 0; i < n; i++) {
        const u = (i + (row % 2) * 0.5 + 0.25) / n; if (u > 1) continue;
        bt.add(bagGeo(), r() < 0.35 ? m2 : m, ax + (bx - ax) * u + (r() - 0.5) * 0.06, y0 + 0.17 + row * 0.3, az + (bz - az) * u + (r() - 0.5) * 0.08, ry + (r() - 0.5) * 0.15, (r() - 0.5) * 0.08, 0, 0.98 + r() * 0.1);
      }
    }
  }
  bt.flush(p);
}

// ---------------- wire, posts, frames ----------------
const wireMat = () => std("#3a3236", 0.6);
/** barbed wire on wooden posts: three strands plus little barbs, posts every ~2.6 m */
export function wireFence(p: G, a: [number, number], b: [number, number], h = 1.3, seed = 2) {
  const r = rng(seed), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.6)), post = std("#7a5a3c", 0.9), bt = new Batch(), wm = wireMat();
  const P: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, tilt = (r() - 0.5) * 0.15;
    bt.add(new THREE.CylinderGeometry(0.05, 0.07, h + 0.2, 7), post, x, (h + 0.2) / 2 - 0.1, z, 0, tilt); P.push(new THREE.Vector3(x + Math.sin(tilt) * -0.5, 0, z)); }
  for (const yy of [h * 0.35, h * 0.65, h * 0.95]) for (let i = 0; i < P.length - 1; i++) {
    const A = P[i].clone().setY(yy), Bv = P[i + 1].clone().setY(yy), mid = A.clone().lerp(Bv, 0.5); mid.y -= 0.12;
    const cur = new THREE.QuadraticBezierCurve3(A, mid, Bv); bt.add(new THREE.TubeGeometry(cur, 12, 0.012, 4), wm, 0, 0, 0);
    for (let k = 1; k < 6; k++) { const q = cur.getPoint(k / 6); bt.add(new THREE.BoxGeometry(0.09, 0.012, 0.012), wm, q.x, q.y, q.z, r() * 3, 0.8); bt.add(new THREE.BoxGeometry(0.09, 0.012, 0.012), wm, q.x, q.y, q.z, r() * 3, -0.8); }
  }
  bt.flush(p);
}
/** a loose coil of concertina wire along a line */
export function wireCoil(p: G, a: [number, number], b: [number, number], rad = 0.45, seed = 5) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), turns = Math.round(L / 0.35), pts: THREE.Vector3[] = [], ry = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i <= turns * 12; i++) { const u = i / (turns * 12), ang = u * turns * Math.PI * 2, rr = rad * (0.9 + 0.1 * Math.sin(i * 0.7 + seed));
    const lx = u * L, ly = rad + Math.sin(ang) * rr, lz = Math.cos(ang) * rr; pts.push(new THREE.Vector3(a[0] + Math.cos(ry) * lx - Math.sin(ry) * lz, ly, a[1] + Math.sin(ry) * lx + Math.cos(ry) * lz)); }
  const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, 0.011, 4), wireMat(), 0, 0, 0, p); m.userData.noInk = true;
}
/** cheval de frise: an X-trestle of timber with wire strung between */
export function cheval(p: G, x: number, z: number, ry = 0, len = 3) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const w = std("#8a6440", 0.9);
  cyl(g, 0.07, 0.07, len, w, 0, 0.62, 0).rotation.z = Math.PI / 2;
  for (const u of [-0.42, 0, 0.42]) for (const s of [1, -1]) { const c = cyl(g, 0.05, 0.05, 1.7, w, u * len, 0.62, 0); c.rotation.x = s * 0.78; }
  const wm = wireMat();
  for (const s of [1, -1]) for (const hh of [0.15, 1.1]) { const m = mesh(new THREE.CylinderGeometry(0.01, 0.01, len, 3), wm, 0, hh, s * 0.48 * (hh > 0.5 ? 1 : 1), g); m.rotation.z = Math.PI / 2; m.userData.noInk = true; }
  return g;
}
/** a shell-shattered tree: a tall bare trunk with a jagged splintered top and a couple of snapped branches */
export function deadTree(p: G, x: number, z: number, h = 7, seed = 1, col = "#8a6a4e") {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6; p.add(g); const m = std(col, 0.9), m2 = std("#e6d2b0", 0.8);
  const tr = cyl(g, 0.16, 0.32, h, m, 0, h / 2, 0, 9); tr.rotation.z = (r() - 0.5) * 0.08;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, sh = 0.4 + r() * 0.9, s = mesh(new THREE.ConeGeometry(0.06, sh, 4), m2, Math.cos(a) * 0.1, h + sh / 2 - 0.1, Math.sin(a) * 0.1, g); s.rotation.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); }
  for (let i = 0; i < 2 + Math.floor(r() * 2); i++) { const y = h * (0.45 + r() * 0.4), L = 0.8 + r() * 1.6, a = r() * 6, b = cyl(g, 0.04, 0.09, L, m, Math.cos(a) * L * 0.4, y + L * 0.3, Math.sin(a) * L * 0.4, 6); b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
    const tip = mesh(new THREE.ConeGeometry(0.04, 0.25, 4), m2, Math.cos(a) * L * 0.8, y + L * 0.6, Math.sin(a) * L * 0.8, g); tip.rotation.copy(b.rotation); }
  return g;
}
export function crate(p: G, x: number, z: number, s = 1, ry = 0, y = 0) {
  const c = Bs(p, 0.8 * s, 0.6 * s, 0.6 * s, stdMap(plankTex("#a57846", "cr")), x, y, z, 0.03); c.rotation.y = ry;
  B(c, 0.84 * s, 0.07 * s, 0.64 * s, "#6e4c2c", 0, 0.22 * s, 0, 0.02); B(c, 0.84 * s, 0.07 * s, 0.64 * s, "#6e4c2c", 0, -0.22 * s, 0, 0.02); return c;
}
export function duckboard(p: G, x: number, z: number, len = 4, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0.05, z); g.rotation.y = ry; p.add(g); const m = std("#9a7048", 0.9);
  for (const s of [-0.3, 0.3]) B(g, len, 0.06, 0.07, "#6e4c2c", 0, 0.03, s, 0.02);
  for (let i = 0; i < len / 0.22; i++) B(g, 0.14, 0.04, 0.8, m, -len / 2 + 0.1 + i * 0.22, 0.08, 0, 0.015);
  return g;
}

// ---------------- the decoy city ----------------
/** a painted Paris facade (cream stone, tall shuttered windows, iron balconies, slate mansard) on a canvas texture;
 *  night=true paints warm lit windows into a second (emissive) map */
export const facadeTex = (seed: number, cols: number, floors: number, kind: "stone" | "station" | "shop" = "stone", night = false) => ctex(`fp_fac${seed}_${cols}_${floors}_${kind}_${night}`, 512, 640, (g, r) => {
  const W = 512, H = 640;
  if (night) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
  else { g.fillStyle = kind === "station" ? "#e6d6b4" : ["#ead9b9", "#e2cfad", "#efe2c8", "#dcc6a2"][seed % 4]; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 22) { g.fillStyle = "rgba(120,90,60,0.12)"; g.fillRect(0, y, W, 2); }
    g.fillStyle = "#4d5a6e"; g.fillRect(0, 0, W, H * 0.13); for (let x = 0; x < W; x += 18) { g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x, 0, 2, H * 0.13); } }
  const mx = 30, top = H * 0.17, bot = H * 0.92, cw = (W - 2 * mx) / cols, fh = (bot - top) / floors;
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const x = mx + c * cw + cw * 0.22, y = top + f * fh + fh * 0.16, w = cw * 0.56, h = fh * (f === floors - 1 && kind !== "stone" ? 0.78 : 0.66);
    const on = r() < 0.72;
    if (kind === "station" && f === 0) continue;
    if (night) { if (on) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#ffd27a"); gr.addColorStop(1, "#ff9a3a"); g.fillStyle = gr; g.fillRect(x, y, w, h); } continue; }
    g.fillStyle = "#2c3446"; g.fillRect(x, y, w, h); g.fillStyle = "rgba(150,180,220,0.35)"; g.fillRect(x + 3, y + 3, w * 0.4, h * 0.45);
    g.strokeStyle = "#f5ecd8"; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * 0.45); g.lineTo(x + w, y + h * 0.45); g.stroke();
    g.fillStyle = "#6b8aa8"; g.fillRect(x - w * 0.3, y, w * 0.26, h); g.fillRect(x + w * 1.04, y, w * 0.26, h);            // open shutters
    if (f === 1 || f === floors - 2) { g.strokeStyle = "#1e1e24"; g.lineWidth = 3; g.strokeRect(x - 6, y + h - 4, w + 12, 14); for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x - 6 + k * (w + 12) / 5, y + h - 4); g.lineTo(x - 6 + k * (w + 12) / 5, y + h + 10); g.stroke(); } }
    g.fillStyle = "rgba(255,250,235,0.6)"; g.fillRect(x - 4, y - 8, w + 8, 6);
  }
  if (!night && kind === "station") { const fy = top, fb = top + fh;   // the first floor is a sign band: clock + big name
    g.fillStyle = "#f3e9d2"; g.fillRect(mx, fy, W - 2 * mx, fb - fy); g.strokeStyle = "#8a7454"; g.lineWidth = 4; g.strokeRect(mx, fy, W - 2 * mx, fb - fy);
    const cy = fy + (fb - fy) * 0.3, cr = (fb - fy) * 0.22; g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(W / 2, cy, cr, 0, 7); g.fill(); g.strokeStyle = "#2a2a30"; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.moveTo(W / 2, cy); g.lineTo(W / 2, cy - cr * 0.7); g.moveTo(W / 2, cy); g.lineTo(W / 2 + cr * 0.5, cy + cr * 0.15); g.stroke();
    g.fillStyle = "#2a2a30"; g.font = `900 ${Math.round((fb - fy) * 0.3)}px ${LAT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("GARE DE L'EST", W / 2, fy + (fb - fy) * 0.74); g.textBaseline = "alphabetic"; }
  if (night && kind === "station") { const fy = top, fb = top + fh; g.fillStyle = "#fff0c0"; g.beginPath(); g.arc(W / 2, fy + (fb - fy) * 0.3, (fb - fy) * 0.2, 0, 7); g.fill();
    g.fillStyle = "#ffd88a"; g.font = `900 ${Math.round((fb - fy) * 0.3)}px ${LAT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("GARE DE L'EST", W / 2, fy + (fb - fy) * 0.74); g.textBaseline = "alphabetic"; }
  if (!night && kind === "shop") { g.fillStyle = ["#3f6f4a", "#7a2a2e", "#2e4a7a"][seed % 3]; g.fillRect(0, H * 0.8, W, H * 0.2); g.fillStyle = "#f6efe0"; g.font = `900 40px ${LAT}`; g.textAlign = "center";
    g.fillText(["BOULANGERIE", "CAFÉ", "TABAC"][seed % 3], W / 2, H * 0.88); }
});
/** a flat decoy facade (front panel + timber props behind it, so a side angle gives the trick away) */
export function decoyFacade(p: G, x: number, z: number, w: number, h: number, seed: number, kind: "stone" | "station" | "shop" = "stone", ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const cols = Math.max(2, Math.round(w / 2.6)), floors = Math.max(2, Math.round(h / 3.2));
  const day = facadeTex(seed, cols, floors, kind, false), night = facadeTex(seed, cols, floors, kind, true);
  const m = new THREE.MeshStandardMaterial({ map: day, emissiveMap: night, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0, roughness: 0.85 });
  const f = mesh(new THREE.BoxGeometry(w, h, 0.08), [std("#c8b48e"), std("#c8b48e"), std("#c8b48e"), std("#c8b48e"), m, std("#a58a62")], 0, h / 2, 0, g);
  f.userData.ink = 0.002;
  const wood = std("#9a7048", 0.9);
  for (let i = 0; i <= Math.round(w / 3); i++) { const px = -w / 2 + 0.3 + i * ((w - 0.6) / Math.max(1, Math.round(w / 3)));
    const s = cyl(g, 0.06, 0.06, h * 0.95, wood, px, h * 0.42, -h * 0.28, 6); s.rotation.x = -0.58;
    B(g, 0.12, h * 0.98, 0.12, wood, px, h * 0.49, -0.12, 0.02); }
  B(g, w, 0.12, 0.12, wood, 0, h * 0.5, -0.14, 0.02); B(g, w, 0.12, 0.12, wood, 0, h * 0.85, -0.14, 0.02);
  g.userData.glow = m; return g;
}
/** a canvas-roofed decoy factory shed: timber frame, sagging canvas roof, two tall chimneys; the roof can glow from
 *  below (furnace light) through userData.roof (emissive) */
export function canvasFactory(p: G, x: number, z: number, w = 10, d = 6, h = 3.2, ry = 0, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const wood = std("#8a6440", 0.9);
  for (const sx of [-1, 1]) for (let i = 0; i <= 4; i++) cyl(g, 0.08, 0.08, h, wood, sx * w / 2, h / 2, -d / 2 + i * d / 4, 6);
  for (let i = 0; i <= 4; i++) B(g, w, 0.12, 0.12, wood, 0, h, -d / 2 + i * d / 4, 0.02);
  const rg = new THREE.PlaneGeometry(w + 0.6, d + 0.6, 24, 12); const pp = rg.attributes.position;
  for (let i = 0; i < pp.count; i++) { const X = pp.getX(i), Y = pp.getY(i); pp.setZ(i, 0.9 * (1 - Math.pow(X / (w / 2 + 0.3), 2)) + 0.12 * Math.sin(Y * 2.2) - 0.18 * Math.abs(Math.sin(X * 0.9))); }
  rg.computeVertexNormals();
  const ct = canvasTex("#d8c9a6", "f" + seed);
  const rm = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color("#ff5a1e"), emissiveIntensity: 0 });
  const roof = mesh(rg, rm, 0, h + 0.05, 0, g); roof.rotation.x = -Math.PI / 2; roof.rotation.z = Math.PI / 2 * 0; roof.userData.noInk = true;
  // canvas walls on three sides
  const wm = new THREE.MeshStandardMaterial({ map: canvasTex("#cbb894", "w" + seed), roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color("#ff6a2a"), emissiveIntensity: 0 });
  const back = mesh(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, -d / 2, g); back.userData.noInk = true;
  for (const sx of [-1, 1]) { const s = mesh(new THREE.PlaneGeometry(d, h), wm, sx * w / 2, h / 2, 0, g); s.rotation.y = Math.PI / 2; s.userData.noInk = true; }
  for (const cx2 of [-w * 0.28, w * 0.22]) { cyl(g, 0.38, 0.5, h * 2.6, std("#8c5a44", 0.9), cx2, h * 1.3, -d * 0.2, 12); cyl(g, 0.44, 0.44, 0.3, std("#5a3a2c"), cx2, h * 2.6, -d * 0.2, 12); }
  const fur = new THREE.PointLight("#ff6a2a", 0, 18, 1.6); fur.position.set(0, h * 0.4, 0); g.add(fur);
  g.userData.roof = rm; g.userData.walls = wm; g.userData.light = fur; return g;
}
/** a light bulb on a little pole (lamp-post height h); returns the bulb mesh (its material can be switched on/off) */
export function bulbPole(p: G, x: number, z: number, h = 2.2, col = "#ffe7a6") {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); cyl(g, 0.04, 0.05, h, std("#6e4c2c", 0.9), 0, h / 2, 0, 6);
  B(g, 0.3, 0.05, 0.05, "#6e4c2c", 0.1, h - 0.05, 0, 0.01);
  const on = lit(col, 3.2), off = std("#d8d2c0", 0.35);
  const b = mesh(new THREE.SphereGeometry(0.11, 12, 10), off, 0.24, h - 0.2, 0, g); b.userData.noInk = true; cyl(g, 0.05, 0.05, 0.08, std("#9a948a"), 0.24, h - 0.08, 0, 8);
  b.userData.on = on; b.userData.off = off; return b;
}
export const setBulb = (b: THREE.Object3D, on: boolean) => { const m = b as THREE.Mesh; const want = on ? m.userData.on : m.userData.off; if (m.material !== want) m.material = want; };
/** a soft additive glow sprite (for lamps, furnace glow, explosions, distant city lights) */
const glowT = (() => { const c = new Map<string, THREE.Texture>(); return (col: string) => { let t = c.get(col); if (t) return t;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  const C = new THREE.Color(col); const rgb = `${Math.round(C.r * 255)},${Math.round(C.g * 255)},${Math.round(C.b * 255)}`;
  gr.addColorStop(0, `rgba(255,255,255,1)`); gr.addColorStop(0.15, `rgba(${rgb},0.9)`); gr.addColorStop(0.5, `rgba(${rgb},0.25)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; c.set(col, t); return t; }; })();
export function glow(p: G, x: number, y: number, z: number, s: number, col = "#ffcf7a", o = 1) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT(col), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o, fog: false }));
  sp.position.set(x, y, z); sp.scale.set(s, s, 1); sp.userData.noInk = true; p.add(sp); return sp;
}
export { B, Bs, cyl, mesh, std, stdMap, lit, ctex, rng, panel, Batch, rbox, LAT };
