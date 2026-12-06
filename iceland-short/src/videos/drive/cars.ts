// @ts-nocheck
// Code-built cars (ported from the ricks-clips-3d-video skill's car_kit.js): makeCar(type, opts), addDashboard(car, opts).
// car_kit.js — code-built cars for three.js (works inside Remotion's <ThreeCanvas> or plain three.js)
// Exports: makeCar(type, opts), addDashboard(car, opts), CAR_TYPES
//   type: "sedan" | "suv" | "pickup" | "hatch"
//   opts: { color: "#c00d18", plate: "UPHILL", interior: false }
// Car space: +x = front, y = up, z = width. Driver sits at -z. 1 unit = 1 metre.
// Driver's-seat shot: const car = makeCar("suv", { color: "#eceef1", interior: true }); addDashboard(car, { mph: 0, rpm: 0.8, gear: "N" });
//   camera at car.localToWorld(car.userData.eye.clone()), looking forward (+x) and down ~20 degrees, fov ~90 for 9:16.
// Character in the driver seat: a 1.08 x 1.8 sprite card at car.userData.driverSeat + (0.08, -0.03, 0).
// Needs scene.environment (PMREM of a sky) for the glossy paint and glass to look real.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const std = (o) => new THREE.MeshStandardMaterial(o);
function rb(w, h, d, r, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
function bx(w, h, d, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
const canvasTex = (w, h, draw, srgb = true, rep = [1, 1]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
};
// =====================================================================================
// CAR KIT: makeCar(type, opts) -> THREE.Group
// types: "sedan" (modern EV fastback), "suv", "pickup", "hatch"
// Car space: +x = front, y = up, z = width (driver sits at -z). Units = metres.
// Needs from the host scene: THREE, RoundedBoxGeometry, std(), rb(), bx(), canvasTex().
// =====================================================================================

function profile(pts) {
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      if (x <= x1) { const t = (x - x0) / (x1 - x0), e = (1 - Math.cos(t * Math.PI)) / 2; return y0 + (y1 - y0) * e; }
    }
    return pts[pts.length - 1][1];
  };
}
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

// ---------- body specs (side profile, plan width, glasshouse, pillars, lights) ----------
const CAR_TYPES = {
  sedan: {
    LEN: 2.45, W: 0.93, WB: 1.45, WR: 0.37, ARCH: 0.45, TRACK: 0.8, plan: 6,
    top: [[-2.45, 0.60], [-2.38, 0.82], [-2.18, 0.95], [-1.85, 1.00], [-1.5, 1.01], [-0.6, 0.995], [0.4, 0.975], [1.0, 0.945], [1.6, 0.885], [2.1, 0.80], [2.36, 0.70], [2.45, 0.55]],
    bot: [[-2.45, 0.44], [-2.3, 0.31], [-2.0, 0.25], [2.0, 0.25], [2.3, 0.31], [2.45, 0.42]],
    roof: [[-1.66, 0.94], [-1.35, 1.12], [-0.95, 1.31], [-0.5, 1.41], [0.05, 1.435], [0.35, 1.395], [0.68, 1.2], [1.04, 0.92]],
    box: [0.42, 0.55], cab: [-1.66, 1.04], roofPanel: [-0.78, 0.18], bPillar: [-0.34, -0.22], cPillar: -0.78, tumble: 0.24,
    head: { style: "bar", y: 0.75, inner: 0.48, outer: 0.87, h: 0.12 }, grille: { top: 0.585, bot: 0.43, w: 0.66, chrome: false },
    tail: { style: "bar", y: 0.86 }, seat: [-0.12, 1.0, -0.38], eye: [-0.28, 1.22, -0.38],
  },
  suv: {
    LEN: 2.42, W: 0.97, WB: 1.45, WR: 0.43, ARCH: 0.52, TRACK: 0.84, plan: 7,
    top: [[-2.42, 0.80], [-2.36, 1.08], [-2.25, 1.18], [-1.6, 1.22], [0.0, 1.2], [1.05, 1.17], [1.7, 1.14], [2.2, 1.1], [2.38, 1.04], [2.42, 0.84]],
    bot: [[-2.42, 0.58], [-2.25, 0.42], [-1.9, 0.36], [1.9, 0.36], [2.25, 0.44], [2.42, 0.6]],
    roof: [[-2.3, 1.16], [-2.22, 1.62], [-2.05, 1.8], [-1.0, 1.84], [0.25, 1.84], [0.62, 1.74], [1.0, 1.42], [1.28, 1.14]],
    box: [0.26, 0.32], cab: [-2.3, 1.28], roofPanel: [-2.05, 0.55], bPillar: [-0.25, -0.12], cPillar: -1.45, tumble: 0.16,
    head: { style: "split", y: 0.96, inner: 0.40, outer: 0.92, h: 0.14 }, grille: { top: 0.95, bot: 0.62, w: 0.5, chrome: true },
    tail: { style: "vertical", y: 1.1 }, seat: [0.0, 1.25, -0.4], eye: [-0.36, 1.5, -0.4],
  },
  pickup: {
    LEN: 2.78, W: 0.98, WB: 1.85, WR: 0.44, ARCH: 0.53, TRACK: 0.86, plan: 8,
    top: [[-2.78, 0.9], [-2.74, 1.24], [-2.6, 1.28], [-0.6, 1.28], [0.6, 1.24], [1.4, 1.22], [2.2, 1.2], [2.6, 1.17], [2.75, 1.1], [2.78, 0.86]],
    bot: [[-2.78, 0.66], [-2.6, 0.46], [-2.3, 0.42], [2.3, 0.42], [2.6, 0.48], [2.78, 0.66]],
    roof: [[-0.72, 1.2], [-0.66, 1.7], [-0.55, 1.92], [0.55, 1.94], [0.9, 1.84], [1.25, 1.5], [1.55, 1.18]],
    box: [0.22, 0.28], cab: [-0.72, 1.55], roofPanel: [-0.55, 0.8], bPillar: [0.28, 0.42], cPillar: -0.4, tumble: 0.14,
    head: { style: "split", y: 1.0, inner: 0.48, outer: 0.94, h: 0.17 }, grille: { top: 1.05, bot: 0.66, w: 0.56, chrome: true },
    tail: { style: "vertical", y: 1.05 }, bed: true, seat: [0.6, 1.32, -0.42], eye: [0.42, 1.6, -0.42],
  },
  hatch: {
    LEN: 2.05, W: 0.89, WB: 1.28, WR: 0.34, ARCH: 0.42, TRACK: 0.77, plan: 5,
    top: [[-2.05, 0.7], [-2.0, 0.92], [-1.9, 0.98], [-1.2, 1.0], [0.3, 0.98], [0.9, 0.95], [1.45, 0.88], [1.85, 0.8], [2.0, 0.7], [2.05, 0.55]],
    bot: [[-2.05, 0.46], [-1.9, 0.3], [-1.6, 0.26], [1.6, 0.26], [1.9, 0.3], [2.05, 0.44]],
    roof: [[-1.95, 0.98], [-1.9, 1.3], [-1.75, 1.47], [-0.8, 1.52], [0.1, 1.52], [0.45, 1.42], [0.75, 1.18], [0.98, 0.94]],
    box: [0.34, 0.42], cab: [-1.95, 0.98], roofPanel: [-1.7, 0.15], bPillar: [-0.42, -0.3], cPillar: -1.3, tumble: 0.2,
    head: { style: "swept", y: 0.8, inner: 0.40, outer: 0.83, h: 0.15 }, grille: { top: 0.6, bot: 0.38, w: 0.55, chrome: false },
    tail: { style: "corner", y: 0.95 }, seat: [-0.25, 1.0, -0.36], eye: [-0.4, 1.24, -0.36],
  },
};

function makeCar(type = "sedan", opts = {}) {
  const T = CAR_TYPES[type];
  const color = opts.color ?? "#c00d18";
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.25, side: opts.interior ? THREE.DoubleSide : THREE.FrontSide });
  const plastic = std({ color: "#111114", roughness: 0.6, metalness: 0.1 });
  const gloss = new THREE.MeshPhysicalMaterial({ color: "#0b0b0e", roughness: 0.18, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
  const chrome = new THREE.MeshPhysicalMaterial({ color: "#d9dde2", metalness: 1, roughness: 0.12, clearcoat: 1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#0d1217", roughness: 0.03, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 3.0, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
  const windshield = glass.clone(); windshield.opacity = opts.interior ? 0.12 : 0.5;
  const { LEN, WB, WR, ARCH, TRACK } = T;

  const topY = profile(T.top), botBase = profile(T.bot), roofY = profile(T.roof);
  const arch = (x) => { let y = 0; for (const wx of [-WB, WB]) { const d = x - wx; if (Math.abs(d) < ARCH) y = Math.max(y, WR + Math.sqrt(ARCH * ARCH - d * d) * 0.93); } return y; };
  const botY = (x) => Math.max(botBase(x), arch(x));
  const halfW = (x) => T.W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / LEN, T.plan)), 1 / T.plan);

  function loft(stations, ringFn, M, pick, mats) {
    const pos = [], rings = stations.length;
    for (const x of stations) for (let j = 0; j <= M; j++) { const [y, z] = ringFn(x, j / M); pos.push(x, y, z); }
    const buckets = mats.map(() => []);
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j, b = a + 1, c = a + (M + 1), d = c + 1;
      const xm = (stations[i] + stations[i + 1]) / 2, ym = (pos[a * 3 + 1] + pos[d * 3 + 1]) / 2, zm = (pos[a * 3 + 2] + pos[d * 3 + 2]) / 2;
      buckets[pick(xm, ym, zm, (j + 0.5) / M)].push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const idx = []; let start = 0;
    buckets.forEach((bk, m) => { idx.push(...bk); geo.addGroup(start, bk.length, m); start += bk.length; });
    geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mats); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
  }
  const stations = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)));

  // ---- lower body ----
  const rocker = botBase(0) + 0.095;
  const body = loft(stations(-LEN, LEN, 160), (x, t) => {
    const th = t * Math.PI * 2 - Math.PI / 2;
    const yb = botY(x), yt = topY(x), yc = (yb + yt) / 2, hb = (yt - yb) / 2, w = halfW(x);
    const s = Math.sin(th), c = Math.cos(th);
    return [yc + hb * spow(s, s > 0 ? 0.34 : 0.6), w * spow(c, 0.28)];
  }, 100, (x, y, z) => {
    if (opts.interior && x > T.cab[0] + 0.1 && x < T.cab[1] - 0.12 && y > topY(x) - 0.14 && Math.abs(z) < halfW(x) - 0.1) return 2;   // open the cabin from above
    return y < rocker ? 1 : 0;
  }, [paint, plastic, new THREE.MeshBasicMaterial({ visible: false })]);
  g.add(body);

  // ---- glasshouse ----
  const [CAB0, CAB1] = T.cab;
  const beltY = (x) => topY(x) - 0.06;
  const cab = loft(stations(CAB0, CAB1, 120), (x, t) => {
    const th = t * Math.PI, s = Math.sin(th), c = Math.cos(th);
    const yb = beltY(x), yr = Math.max(yb, roofY(x)), u = Math.pow(Math.abs(s), T.box[1]);
    const wb = halfW(x) - 0.07, wr = wb - T.tumble;
    return [yb + (yr - yb) * u, -spow(c, T.box[0]) * (wb + (wr - wb) * u)];
  }, 72, (x, y, z, f) => {
    const side = Math.min(f, 1 - f);
    const [r0, r1] = T.roofPanel, [b0, b1] = T.bPillar;
    if (side < 0.035) return 2;                                  // black window seal
    if (x > r0 && x < r1 && side > 0.30) return 0;               // roof panel
    if (x >= r1 && side > 0.16 && side < 0.255) return 0;        // A-pillars
    if (x <= T.cPillar && x > r0 - 0.35 && side < 0.30) return 0; // C/D-pillar
    if (x <= r0 - 0.35 && side < 0.22) return 0;
    if (x > b0 && x < b1 && side < 0.30) return 2;               // B-pillar
    return x > r1 ? 3 : 1;                                       // windshield / other glass
  }, [paint, glass, gloss, windshield]);
  g.add(cab);
  const tub = new THREE.Mesh(new THREE.BoxGeometry(WB * 1.3, 0.2, TRACK * 1.6), plastic); tub.position.set(0, botBase(0) + 0.17, 0); g.add(tub);

  // ---- surface helpers ----
  const rc = new THREE.Raycaster();
  const hit = (origin, dir) => { rc.set(origin, dir); return rc.intersectObject(body, false)[0]; };
  const surf = (origin, dir) => { const h = hit(origin, dir); return h ? h.point.clone().addScaledVector(dir, -0.018) : null; };
  const front = (y, z) => { const p = surf(new THREE.Vector3(9, y, z), new THREE.Vector3(-1, 0, 0)); return p && p.x > LEN - 0.55 ? p : null; };
  const rear = (y, z) => { const p = surf(new THREE.Vector3(-9, y, z), new THREE.Vector3(1, 0, 0)); return p && p.x < -LEN + 0.55 ? p : null; };
  const sideP = (x, y, s) => surf(new THREE.Vector3(x, y, s * 3), new THREE.Vector3(0, 0, -s));
  const frontN = (y, z) => { const h = hit(new THREE.Vector3(9, y, z), new THREE.Vector3(-1, 0, 0)); return h && h.point.x > LEN - 0.55 ? { p: h.point.clone(), n: h.face.normal.clone() } : null; };
  const tube = (pts, r, mat) => { if (pts.length < 2) return; const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 4), r, 8, false), mat); g.add(m); return m; };
  const ribbon = (T1, B1, mat) => {
    const pos = []; T1.forEach((p, i) => pos.push(p.x, p.y, p.z, B1[i].x, B1[i].y, B1[i].z));
    const idx = []; for (let i = 0; i < T1.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); g.add(m); return m;
  };
  const pairRibbon = (ft, fb, a, b, n, mat) => { const A = [], B = []; for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n, t = ft(v), bb = fb(v); if (t && bb) { A.push(t); B.push(bb); } } if (A.length > 1) ribbon(A, B, mat); };
  const along = (fn, a, b, n) => Array.from({ length: n + 1 }, (_, i) => fn(a + (b - a) * i / n)).filter(Boolean);

  // ---- light materials ----
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.8, 2.7), toneMapped: false });
  const lensCore = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.25, 2.4), toneMapped: false });
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.0, 0.1), toneMapped: false });
  const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.08, 0.06), toneMapped: false });
  const redDim = new THREE.MeshPhysicalMaterial({ color: "#6a0a0e", roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.9 });
  const reflector = new THREE.MeshPhysicalMaterial({ color: "#c3cad2", metalness: 1, roughness: 0.12 });
  const smoked = new THREE.MeshPhysicalMaterial({ color: "#1a2029", metalness: 0.75, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide });

  // ---- HEADLIGHTS: gloss housing, chrome reflector bowl, 2 projector lenses, LED DRL outline, amber indicator ----
  const H = T.head;
  for (const s of [-1, 1]) {
    const yT = H.y + H.h / 2, yB = H.y - H.h / 2;
    const zi = s * H.inner, zo = s * H.outer;
    const sweep = H.style === "swept" ? 0.05 : 0;
    pairRibbon((z) => front(yT + sweep * Math.abs(z - zi) / Math.abs(zo - zi), z), (z) => front(yB, z), zi, zo, 14, smoked);
    tube([...along((z) => front(yT + 0.006 + sweep * Math.abs(z - zi) / Math.abs(zo - zi), z), zi, zo, 14), ...along((y) => front(y, zo), yT + sweep, yB - 0.006, 4), ...along((z) => front(yB - 0.006, z), zo, zi, 14), ...along((y) => front(y, zi), yB, yT, 4)], 0.006, reflector);
    // projector lenses
    for (const k of [0.3, 0.68]) {
      const zz = zi + (zo - zi) * k, f = frontN(H.y - 0.005, zz); if (!f) continue;
      const r = Math.min(0.058, H.h * 0.42);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.22, 10, 28), reflector);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 28), new THREE.MeshPhysicalMaterial({ color: "#0d1622", roughness: 0.02, metalness: 0.4, clearcoat: 1, envMapIntensity: 2.5 }));
      const core = new THREE.Mesh(new THREE.CircleGeometry(r * 0.42, 20), lensCore);
      for (const [m, off] of [[ring, 0.024], [lens, 0.026], [core, 0.028]]) { m.position.copy(f.p).addScaledVector(f.n, off); m.lookAt(m.position.clone().add(f.n)); g.add(m); }
    }
    // DRL: top edge + outer drop (an "L" / swept signature)
    const drl = along((z) => front(yT - 0.012 + sweep * Math.abs(z - zi) / Math.abs(zo - zi), z), zi, zo, 14);
    if (H.style !== "bar") drl.push(...along((y) => front(y, zo - s * 0.02), yT - 0.02, yB - 0.03, 5));
    tube(drl, 0.009, led);
    // amber indicator under the outer end
    tube(along((z) => front(yB - 0.025, z), zo - s * 0.16, zo - s * 0.02, 6), 0.008, amber);
  }
  if (H.style === "bar") tube(along((z) => front(H.y + H.h / 2 - 0.03 - 0.02 * Math.cos(z / H.inner * Math.PI / 2), z), -H.inner, H.inner, 30), 0.01, led);   // full-width light bar

  // ---- GRILLE ----
  const G = T.grille;
  pairRibbon((z) => front(G.top - 0.03 * (z / G.w) ** 4, z), (z) => front(G.bot + 0.02 * (z / G.w) ** 2, z), -G.w, G.w, 30, gloss);
  if (G.chrome) {
    const frame = [...along((z) => front(G.top + 0.01, z), -G.w, G.w, 24), ...along((y) => front(y, G.w + 0.01), G.top, G.bot, 6), ...along((z) => front(G.bot - 0.01, z), G.w, -G.w, 24), ...along((y) => front(y, -G.w - 0.01), G.bot, G.top, 6)];
    tube(frame, 0.016, chrome);
    for (let k = 1; k < 4; k++) tube(along((z) => front(G.bot + (G.top - G.bot) * k / 4, z), -G.w + 0.03, G.w - 0.03, 20), 0.012, chrome);   // horizontal bars
  } else {
    for (let k = 1; k < 4; k++) tube(along((z) => front(G.bot + (G.top - G.bot) * k / 4, z), -G.w + 0.04, G.w - 0.04, 16), 0.004, plastic);
  }
  // plate
  const plateTex = canvasTex(512, 170, (c2, w2, h2) => { c2.fillStyle = "#f4f1e6"; c2.fillRect(0, 0, w2, h2); c2.strokeStyle = "#2a4f8a"; c2.lineWidth = 10; c2.strokeRect(5, 5, w2 - 10, h2 - 10); c2.fillStyle = "#1b2a44"; c2.font = "800 92px DejaVu Sans"; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText(opts.plate ?? "UPHILL", w2 / 2, h2 / 2 + 6); });
  const pf = frontN(G.bot - 0.09, 0);
  if (pf) { const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.14), std({ map: plateTex, roughness: 0.5 })); plate.position.copy(pf.p).addScaledVector(pf.n, 0.03); plate.lookAt(plate.position.clone().add(pf.n)); g.add(plate); }
  // fog lights low in the bumper (trucks / SUVs)
  if (G.chrome) for (const s of [-1, 1]) { const f = frontN(G.bot - 0.08, s * 0.72); if (f) { const fl = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), lensCore); fl.position.copy(f.p).addScaledVector(f.n, 0.025); fl.lookAt(fl.position.clone().add(f.n)); g.add(fl); } }

  // ---- TAIL LIGHTS ----
  const TL = T.tail;
  if (TL.style === "bar") { tube(along((z) => rear(TL.y, z), -0.84, 0.84, 40), 0.014, red); for (const s of [-1, 1]) pairRibbon((z) => rear(TL.y + 0.04, z), (z) => rear(TL.y - 0.06, z), s * 0.55, s * 0.86, 8, redDim); }
  if (TL.style === "vertical") for (const s of [-1, 1]) { pairRibbon((y) => rear(y, s * 0.92 * T.W), (y) => rear(y, s * 0.74 * T.W), TL.y - 0.25, TL.y + 0.2, 10, redDim); tube(along((y) => rear(y, s * 0.86 * T.W), TL.y - 0.22, TL.y + 0.17, 8), 0.012, red); }
  if (TL.style === "corner") for (const s of [-1, 1]) { pairRibbon((z) => rear(TL.y + 0.05, z), (z) => rear(TL.y - 0.07, z), s * 0.5, s * 0.84, 8, redDim); tube(along((z) => rear(TL.y, z), s * 0.52, s * 0.82, 8), 0.012, red); }
  pairRibbon((z) => rear(botBase(-LEN + 0.2) + 0.16, z), (z) => rear(botBase(-LEN + 0.2) + 0.04, z), -0.75, 0.75, 20, plastic);

  // ---- pickup bed: dark liner on top + tailgate shut line + handle ----
  if (T.bed) {
    const y0 = topY(-1.6) + 0.005;
    const liner = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.02, 1.62), std({ color: "#1c1c20", roughness: 0.95 })); liner.position.set(-1.72, y0 - 0.01, 0); g.add(liner);
    for (const s of [-1, 1]) bx(1.95, 0.05, 0.08, plastic, -1.72, y0 + 0.012, s * 0.85, g);   // bed rails
    tube(along((z) => rear(topY(-2.7) - 0.05, z), -0.85, 0.85, 16), 0.005, plastic);
    const th = rear(topY(-2.7) - 0.16, 0); if (th) bx(0.03, 0.05, 0.22, plastic, th.x, th.y, 0, g);
  }

  // ---- side details ----
  const seam = std({ color: new THREE.Color(color).multiplyScalar(0.25), roughness: 0.6 });
  const doors = T.bed ? [1.55, 0.35, -0.7] : [CAB1 - 0.02, (T.bPillar[0] + T.bPillar[1]) / 2, CAB0 + 0.3];
  for (const s of [-1, 1]) {
    for (const sx of doors) tube(along((y) => sideP(sx + (y - 0.6) * 0.04, y, s), rocker + 0.02, beltY(sx) - 0.01, 14), 0.0045, seam);
    for (let i = 0; i < doors.length - 1; i++) { const hx = doors[i] - 0.32; const p = sideP(hx, beltY(hx) - 0.12, s); if (p) { const h = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.035, 0.03, 3, 0.012), T.bed || type === "suv" ? chrome : gloss); h.position.copy(p); g.add(h); } }
    const mx = CAB1 - 0.18, mp = sideP(mx, beltY(mx) + 0.04, s);
    if (mp) {
      bx(0.12, 0.05, 0.12, gloss, mp.x, mp.y, mp.z + s * 0.04, g);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), type === "pickup" ? chrome : paint); cap.scale.set(0.9, 0.7, 1.4); cap.position.set(mp.x + 0.02, mp.y + 0.07, mp.z + s * 0.16); cap.castShadow = true; g.add(cap);
      tube(along((x) => { const p = sideP(x, mp.y + 0.03, s); return p ? new THREE.Vector3(mp.x + 0.08, mp.y + 0.02, mp.z + s * 0.2 + (x - mx) * 0) : null; }, mx, mx + 0.01, 1), 0.004, amber);
    }
  }

  // ---- wheels ----
  const rubber = std({ color: "#121214", roughness: 0.85 });
  const alloy = new THREE.MeshPhysicalMaterial({ color: type === "pickup" ? "#b9bdc3" : "#16161a", roughness: 0.25, metalness: 0.8, clearcoat: 1 });
  const disc = std({ color: "#8d9096", metalness: 0.9, roughness: 0.35 }), caliper = std({ color: type === "sedan" ? "#c8202a" : "#2a2a30", roughness: 0.4 });
  const tw = type === "pickup" || type === "suv" ? 0.11 : 0.075;
  const tyreGeo = new THREE.TorusGeometry(WR - tw, tw, 18, 48), tread = new THREE.CylinderGeometry(WR - 0.005, WR - 0.005, 0.26, 48, 1, true);
  for (const wx of [WB, -WB]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(wx, WR, s * TRACK); g.add(w);
    const t1 = new THREE.Mesh(tyreGeo, rubber); t1.scale.z = 1.6; t1.castShadow = true; w.add(t1);
    const t2 = new THREE.Mesh(tread, rubber); t2.rotation.x = Math.PI / 2; w.add(t2);
    if (type === "pickup" || type === "suv") for (let k = 0; k < 36; k++) { const lug = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.26), rubber); const a = k / 36 * Math.PI * 2; lug.position.set(Math.cos(a) * (WR - 0.005), Math.sin(a) * (WR - 0.005), 0); lug.rotation.z = a; w.add(lug); }   // chunky tread blocks
    const d = new THREE.Mesh(new THREE.CylinderGeometry(WR * 0.55, WR * 0.55, 0.03, 32), disc); d.rotation.x = Math.PI / 2; d.position.z = s * 0.02; w.add(d);
    rb(0.12, 0.1, 0.06, 0.02, caliper, 0.12, 0.12, s * 0.05, w);
    const rimR = WR - tw * 1.6;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, 0.04, 40, 1, true), alloy); barrel.rotation.x = Math.PI / 2; barrel.position.z = s * 0.095; w.add(barrel);
    const nsp = type === "pickup" ? 6 : 10;
    for (let k = 0; k < nsp; k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(type === "pickup" ? 0.07 : 0.03, rimR - 0.05, 0.03), alloy);
      sp.geometry.translate(0, (rimR - 0.05) / 2 + 0.05, 0); sp.rotation.z = k * Math.PI * 2 / nsp + (k % 2 ? 0.08 : -0.08); sp.position.z = s * 0.1; w.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.05, 24), alloy); hub.rotation.x = Math.PI / 2; hub.position.z = s * 0.11; w.add(hub);
    for (let k = 0; k < 5; k++) { const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8), chrome); const a = k / 5 * Math.PI * 2; nut.rotation.x = Math.PI / 2; nut.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, s * 0.135); w.add(nut); }
    // black plastic arch cladding on SUV / pickup
    if (type !== "sedan" && type !== "hatch") {
      const cl = along((x) => { const d = x - wx, yy = WR + Math.sqrt(Math.max(0, ARCH * ARCH - d * d)) * 0.93; return sideP(x, yy + 0.01, s); }, wx - ARCH + 0.02, wx + ARCH - 0.02, 20);
      tube(cl, 0.035, plastic);
    }
  }

  // ---- interior (simple from outside; the POV scene adds the detailed dashboard) ----
  const trim = std({ color: "#1b1b20", roughness: 0.8 });
  const [sx, sy, sz] = T.seat;
  if (!opts.interior) for (const s of [-1, 1]) { rb(0.18, 0.62, 0.5, 0.06, trim, sx - 0.23, sy - 0.05, s * Math.abs(sz), g); rb(0.16, 0.18, 0.28, 0.05, trim, sx - 0.24, sy + 0.32, s * Math.abs(sz), g); }
  if (!opts.interior) { bx(0.38, 0.12, 1.4, trim, CAB1 - 0.55, beltY(CAB1 - 0.55) - 0.1, 0, g); const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 32), gloss); sw.position.set(sx + 0.62, sy - 0.14, sz); sw.rotation.y = Math.PI / 2; sw.rotation.x = -0.35; g.add(sw); }

  const cs = new THREE.Mesh(new THREE.PlaneGeometry(LEN * 2.15, 2.4), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.38, depthWrite: false }));
  cs.rotation.x = -Math.PI / 2; cs.position.y = 0.012; g.add(cs);
  g.userData = { driverSeat: new THREE.Vector3(...T.seat), eye: new THREE.Vector3(...T.eye), roofY, beltY, halfW, CAB1, type };
  return g;
}
// =====================================================================================
// DRIVER-SEAT INTERIOR: addDashboard(car, opts) adds a detailed cockpit to a makeCar(..., {interior:true}) car.
// Glowing gauge cluster, steering wheel with backlit buttons, vents with blue ambient LEDs,
// infotainment screen, climate knobs, headliner, A-pillars, mirror, wipers.
// =====================================================================================
function glowCanvas(w, h, draw) { const t = canvasTex(w, h, draw); t.anisotropy = 16; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true }); }

function clusterTex(o = {}) {
  const mph = o.mph ?? 38, rpm = o.rpm ?? 2.2, gear = o.gear ?? "D";
  return glowCanvas(1400, 520, (c, w, h) => {
    c.fillStyle = "#06080c"; c.fillRect(0, 0, w, h);
    const gauge = (cx, cy, r, max, step, label, val, red) => {
      // outer glowing ring
      c.save(); c.shadowColor = "#2f8cff"; c.shadowBlur = 40; c.strokeStyle = "#3a9bff"; c.lineWidth = 12; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); c.restore();
      c.strokeStyle = "#9fd0ff"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r - 9, 0, Math.PI * 2); c.stroke();
      const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, ang = (v) => a0 + (a1 - a0) * v / max;
      if (red) { c.strokeStyle = "#ff2a2a"; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, r - 30, ang(red), a1); c.stroke(); }
      for (let v = 0; v <= max + 1e-6; v += step / 2) {
        const a = ang(v), major = Math.abs(v / step - Math.round(v / step)) < 1e-6, r1 = r - 24, r2 = r1 - (major ? 26 : 14);
        c.strokeStyle = red && v >= red ? "#ff4040" : "#f2f6ff"; c.lineWidth = major ? 5 : 3;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
        if (major) { c.fillStyle = red && v >= red ? "#ff4a4a" : "#ffffff"; c.font = "700 38px DejaVu Sans"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(Math.round(v)), cx + Math.cos(a) * (r2 - 34), cy + Math.sin(a) * (r2 - 34)); }
      }
      c.fillStyle = "#9fb3cc"; c.font = "600 26px DejaVu Sans"; c.textAlign = "center"; c.fillText(label, cx, cy + r * 0.42);
      // needle
      const a = ang(val); c.save(); c.shadowColor = "#ff7a1a"; c.shadowBlur = 18; c.strokeStyle = "#ff8a2a"; c.lineWidth = 9; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx - Math.cos(a) * 24, cy - Math.sin(a) * 24); c.lineTo(cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46)); c.stroke(); c.restore();
      c.fillStyle = "#20242c"; c.beginPath(); c.arc(cx, cy, 30, 0, 7); c.fill(); c.strokeStyle = "#5a6372"; c.lineWidth = 4; c.stroke();
    };
    gauge(280, 260, 225, 8, 1, "RPM x1000", rpm, 6.5);
    gauge(w - 280, 260, 225, 140, 20, "MPH", mph);
    // centre display
    const x0 = w / 2 - 190, y0 = 70, cw = 380, ch = 380;
    c.fillStyle = "#0b1018"; c.strokeStyle = "#24364f"; c.lineWidth = 4; c.beginPath(); c.roundRect(x0, y0, cw, ch, 22); c.fill(); c.stroke();
    c.font = "700 46px DejaVu Sans"; c.textAlign = "center"; c.textBaseline = "middle";
    "PRND".split("").forEach((L, i) => { const x = x0 + 70 + i * 80; c.fillStyle = L === gear ? "#ffffff" : "#56657a"; c.fillText(L, x, y0 + 52); if (L === gear) { c.fillStyle = "#3a9bff"; c.fillRect(x - 20, y0 + 82, 40, 6); } });
    c.fillStyle = "#123a6a"; c.beginPath(); c.roundRect(x0 + 24, y0 + 115, cw - 48, 120, 14); c.fill();
    c.fillStyle = "#ffffff"; c.font = "700 34px DejaVu Sans"; c.fillText(o.msg1 ?? "GRAVITY ROAD", w / 2, y0 + 155); c.font = "600 28px DejaVu Sans"; c.fillStyle = "#bfe0ff"; c.fillText(o.msg2 ?? "NEUTRAL ENGAGED", w / 2, y0 + 200);
    c.fillStyle = "#cfd8e6"; c.font = "600 30px DejaVu Sans"; c.textAlign = "left"; c.fillText("74°F", x0 + 30, y0 + 285); c.textAlign = "right"; c.fillText("48,213 mi", x0 + cw - 30, y0 + 285);
    // warning icons row
    const icons = [["#ffb21a", "●"], ["#3dd16b", "◀"], ["#3dd16b", "▶"], ["#3a9bff", "≡"], ["#ff3b3b", "!"]];
    icons.forEach(([col, g2], i) => { c.fillStyle = col; c.font = "700 30px DejaVu Sans"; c.textAlign = "center"; c.fillText(g2, x0 + 60 + i * 65, y0 + 345); });
  });
}

function buttonPadTex(left) {
  return glowCanvas(256, 160, (c, w, h) => {
    c.fillStyle = "#121419"; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill();
    c.strokeStyle = "#2f8cff"; c.lineWidth = 4; c.shadowColor = "#2f8cff"; c.shadowBlur = 12; c.stroke();
    c.fillStyle = "#8fc8ff"; c.strokeStyle = "#8fc8ff"; c.lineWidth = 5; c.font = "700 34px DejaVu Sans"; c.textAlign = "center"; c.textBaseline = "middle";
    if (left) { c.fillText("◁", 70, 60); c.fillText("▷", 186, 60); c.fillText("−", 70, 112); c.fillText("+", 186, 112); c.beginPath(); c.arc(128, 86, 20, 0, 7); c.stroke(); }
    else { c.font = "600 24px DejaVu Sans"; c.fillText("RES+", 70, 58); c.fillText("SET−", 186, 58); c.fillText("CANCEL", 128, 112); c.beginPath(); c.arc(128, 70, 14, 0, 7); c.stroke(); }
  });
}

function infotainmentTex() {
  return glowCanvas(800, 480, (c, w, h) => {
    c.fillStyle = "#0a0e16"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff"; c.font = "700 34px DejaVu Sans"; c.textAlign = "center"; c.fillText("FM 98.7", w / 2, 52);
    const gr = c.createLinearGradient(40, 90, 230, 280); gr.addColorStop(0, "#3a9bff"); gr.addColorStop(1, "#1452b8"); c.fillStyle = gr; c.beginPath(); c.roundRect(40, 90, 190, 190, 16); c.fill();
    c.fillStyle = "#ffffff"; c.font = "700 70px DejaVu Sans"; c.fillText("♪", 135, 210);
    c.textAlign = "left"; c.fillStyle = "#ffffff"; c.font = "700 46px DejaVu Sans"; c.fillText("Uphill Radio", 265, 155);
    c.fillStyle = "#9fb3cc"; c.font = "500 32px DejaVu Sans"; c.fillText("Gravity FM 98.7", 265, 205);
    c.fillStyle = "#2a3446"; c.fillRect(265, 245, 480, 8); c.fillStyle = "#3a9bff"; c.fillRect(265, 245, 210, 8);
    c.fillStyle = "#141b28"; c.fillRect(0, h - 90, w, 90);
    ["HOME", "AUDIO", "MAP", "PHONE"].forEach((t, i) => { c.fillStyle = i === 1 ? "#3a9bff" : "#d6dee9"; c.font = "700 28px DejaVu Sans"; c.textAlign = "center"; c.fillText(t, 100 + i * 200, h - 36); });
  });
}

function climateTex() {
  return glowCanvas(640, 160, (c, w, h) => {
    c.fillStyle = "#0e1015"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#cfe6ff"; c.font = "700 44px DejaVu Sans"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("72", 90, 95); c.fillText("72", w - 90, 95);
    c.font = "600 22px DejaVu Sans"; c.fillStyle = "#8fa6c2";
    ["A/C", "MAX", "AUTO", "REAR"].forEach((t, i) => c.fillText(t, 200 + i * 80, 40));
  });
}

function addDashboard(car, opts = {}) {
  const T = CAR_TYPES[car.userData.type], ud = car.userData; ud.noDriver = true;
  const eyeReal = ud.eye, eye = ud.eye.clone().add(new THREE.Vector3(0.16, -0.1, 0)), dz = eye.z;   // eye = layout reference (cockpit sits ahead of the real eye)
  const X1 = ud.CAB1, beltX = (x) => ud.beltY(x);
  const soft = std({ color: "#46484e", roughness: 0.95 }), softL = std({ color: "#c4c6ca", roughness: 0.9 }), dark = std({ color: "#25262a", roughness: 1 });
  const blackGloss = new THREE.MeshPhysicalMaterial({ color: "#0c0d10", roughness: 0.15, clearcoat: 1 });
  const leather = std({ color: "#17181c", roughness: 0.55 });
  const head = std({ color: "#bdbab3", roughness: 0.95 });
  const chromeK = std({ color: "#cfd4da", metalness: 1, roughness: 0.2 });
  const blue = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.1, 2.6), toneMapped: false });
  const d = new THREE.Group(); car.add(d);

  // dashboard body: top pad runs up under the windshield, face toward the driver
  const dashTop = beltX(X1 - 0.4) - 0.04, dashX0 = eye.x + 0.75, dashX1 = X1 - 0.05;
  rb(dashX1 - dashX0, 0.34, 1.78, 0.08, soft, (dashX0 + dashX1) / 2, dashTop - 0.17, 0, d);
  rb(dashX1 - dashX0 + 0.04, 0.06, 1.8, 0.03, softL, (dashX0 + dashX1) / 2, dashTop - 0.01, 0, d);
  // lower dash / knee area
  rb(0.25, 0.32, 1.7, 0.06, dark, dashX0 + 0.08, dashTop - 0.5, 0, d);
  // ambient LED strip across the dash face
  bx(0.006, 0.0035, 1.6, blue, dashX0 - 0.005, dashTop - 0.2, 0, d);

  // instrument binnacle + cluster
  const cx = dashX0 - 0.03, cy = dashTop + 0.03;
  rb(0.14, 0.24, 0.54, 0.05, blackGloss, cx + 0.05, cy - 0.02, dz, d);
  rb(0.2, 0.04, 0.58, 0.02, soft, cx + 0.03, cy + 0.11, dz, d);                 // hood over the gauges
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.175), clusterTex(opts)); cl.position.set(cx - 0.031, cy - 0.005, dz); cl.rotation.y = -Math.PI / 2; cl.rotateX(-0.12); d.add(cl);

  // steering wheel: thick leather rim, 3 spokes, airbag hub, backlit button pads
  const sw = new THREE.Group(); sw.position.set(eye.x + 0.5, eye.y - 0.49, dz); d.add(sw);
  sw.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(eyeReal.clone().add(new THREE.Vector3(0, -0.22, 0)), sw.position, new THREE.Vector3(0, 1, 0)));   // face the driver
  const R = 0.185, rimPts = [];
  for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; let x = Math.cos(a) * R, y = Math.sin(a) * R; if (y < -0.78 * R) { y = -0.78 * R; x *= 1.0; } rimPts.push(new THREE.Vector3(x, y, 0)); }
  const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
  sw.add(new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 200, 0.031, 16, true), leather));
  const stitchMat = std({ color: "#8d939e", roughness: 0.6 });
  for (const t0 of [0.17, 0.27]) { const pts = []; for (let i = 0; i <= 20; i++) pts.push(rimCurve.getPoint(t0 + i / 20 * 0.07).multiplyScalar(1.0).add(new THREE.Vector3(0, 0, 0.029))); sw.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0025, 6), stitchMat)); }
  for (const s of [-1, 1]) { const sp = rb(0.13, 0.06, 0.035, 0.02, leather, s * 0.115, -0.01, 0, sw); }        // chunky side spokes (carry the button pads)
  rb(0.07, 0.12, 0.035, 0.02, leather, 0, -0.1, 0, sw);                                                          // lower spoke
  rb(0.12, 0.1, 0.07, 0.035, leather, 0, -0.005, 0.012, sw);                         // airbag hub
  rb(0.07, 0.035, 0.01, 0.01, std({ color: "#5b616d", metalness: 0.8, roughness: 0.3 }), 0, -0.005, 0.045, sw);
  for (const s of [-1, 1]) { const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.053), buttonPadTex(s < 0)); pad.position.set(s * 0.105, -0.005, 0.025); sw.add(pad); }

  // vents (outer + centre) with slats and blue LED outline
  const vent = (x, y, z, w, h) => {
    rb(0.03, h, w, 0.01, std({ color: "#0d0e12", roughness: 0.6 }), x, y, z, d);
    for (let k = 1; k < 5; k++) bx(0.02, 0.006, w * 0.9, std({ color: "#2b2e36" }), x - 0.012, y - h / 2 + h * k / 5, z, d);
    const rimM = std({ color: "#b9bec6", metalness: 1, roughness: 0.25 });
    bx(0.012, 0.006, w + 0.012, rimM, x - 0.016, y + h / 2, z, d); bx(0.012, 0.006, w + 0.012, rimM, x - 0.016, y - h / 2, z, d);
    bx(0.004, 0.0025, w, blue, x - 0.02, y - h / 2 - 0.009, z, d);
  };
  vent(dashX0 - 0.02, dashTop - 0.12, -0.82, 0.16, 0.06); vent(dashX0 - 0.02, dashTop - 0.12, 0.82, 0.16, 0.06);
  vent(dashX0 - 0.02, dashTop - 0.12, -0.06, 0.14, 0.06); vent(dashX0 - 0.02, dashTop - 0.12, 0.12, 0.14, 0.06);

  // infotainment tablet on top of the dash, toward the centre
  const tab = new THREE.Group(); tab.position.set(dashX0 + 0.02, dashTop + 0.12, 0.08); d.add(tab);
  rb(0.025, 0.2, 0.32, 0.015, blackGloss, 0, 0, 0, tab);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), infotainmentTex()); scr.position.x = -0.0135; scr.rotation.y = -Math.PI / 2; tab.add(scr);
  tab.rotation.z = 0.08;

  // climate panel + chrome knobs
  const clim = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075), climateTex()); clim.position.set(dashX0 - 0.033, dashTop - 0.27, 0.03); clim.rotation.y = -Math.PI / 2; d.add(clim);
  for (const kz of [-0.09, 0.03, 0.15]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.03, 24), chromeK); k.rotation.z = Math.PI / 2; k.position.set(dashX0 - 0.05, dashTop - 0.33, kz); d.add(k); }

  // headliner, A-pillar trims, rear-view mirror, sun visors
  const roofTop = ud.roofY(eye.x + 0.2);
  bx(2.2, 0.03, 1.6, head, eye.x - 0.3, roofTop - 0.05, 0, d);
  for (const s of [-1, 1]) {
    const x0 = X1 - 0.08, y0 = beltX(X1) + 0.02, x1 = eye.x + 0.62, y1 = roofTop - 0.06;
    const len = Math.hypot(x1 - x0, y1 - y0), ap = rb(len, 0.07, 0.09, 0.02, soft, (x0 + x1) / 2, (y0 + y1) / 2, s * (ud.halfW(x0) - 0.2), d);
    ap.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    const visor = rb(0.04, 0.16, 0.5, 0.02, head, eye.x + 0.5, roofTop - 0.12, s * 0.42, d); visor.rotation.z = -0.25;
  }
  const mir = rb(0.03, 0.07, 0.24, 0.02, blackGloss, eye.x + 0.62, roofTop - 0.15, 0.02, d);
  // wipers resting at the base of the windshield (outside)
  for (const wz of [-0.55, 0.1]) { const wp = bx(0.02, 0.012, 0.62, blackGloss, X1 + 0.05, beltX(X1) + 0.035, wz, car); wp.rotation.x = 0.12; }
  bx(2.4, 0.04, 1.7, std({ color: "#1a1b20", roughness: 1 }), eye.x - 0.3, eye.y - 1.0, 0, d);   // floor carpet
  const seatM = std({ color: "#d9d6cf", roughness: 0.9 });
  rb(0.5, 0.14, 0.52, 0.06, seatM, eye.x + 0.05, eye.y - 0.72, dz, d);                         // driver cushion (front edge shows at the bottom)
  for (const s of [-1, 1]) rb(0.5, 0.2, 0.1, 0.05, seatM, eye.x + 0.05, eye.y - 0.64, dz + s * 0.27, d);   // side bolsters
  rb(0.12, 0.18, 0.2, 0.04, dark, eye.x + 0.35, eye.y - 0.62, 0.02, d);                          // centre console / armrest
  // driver door trim + a hint of the seat
  for (const s of [-1, 1]) { rb(1.6, 0.95, 0.06, 0.03, soft, eye.x - 0.05, beltX(eye.x) - 0.48, s * (ud.halfW(eye.x) - 0.1), d); rb(1.2, 0.05, 0.12, 0.02, softL, eye.x - 0.05, beltX(eye.x) - 0.02, s * (ud.halfW(eye.x) - 0.14), d); }   // door cards + armrest ledge
  return d;
}

// =====================================================================================
// COMPAT API (temporary): the upgraded kit (cars_next.ts) replaces this whole file with the same API.
// makeCar(type: sedan|suv|pickup|hatch|cab|kei|classic|van, {color, color2?, plate?, plateStyle?, rhd?, interior?, lights?})
// spinWheels(car, metres) | openDoor(car, "fl"|"fr"|"rl"|"rr", k) | setWipers(car, rad) | setIndicator(car, "l"|"r", on)
// setLights(car, on) | crumple(car, k) | setStalk(car, k) | setClusterArrow(car, on)
// doubleDecker(opts) | rickshaw(opts) | decoTruck(opts) | samoaBus(opts)
// car.userData.{driverSeat, passengerSeat, eye, hubcap, steam}. Car space: +x front, y up, +z = the car's RIGHT side.
// =====================================================================================
const TYPE_MAP = { sedan: "sedan", suv: "suv", pickup: "pickup", hatch: "hatch", cab: "sedan", kei: "hatch", classic: "sedan", van: "suv" };
function makeCarCompat(type = "sedan", opts = {}) {
  const g = makeCar(TYPE_MAP[type] || "sedan", opts);
  const ud = g.userData, T = CAR_TYPES[ud.type];
  ud.kind = type;
  if (opts.driver !== undefined) ud.driver = opts.driver;
  if (opts.rhd) { ud.driverSeat.z = Math.abs(ud.driverSeat.z); ud.eye.z = Math.abs(ud.eye.z); }
  ud.passengerSeat = ud.driverSeat.clone().setZ(-ud.driverSeat.z);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(T.WR * 0.62, T.WR * 0.62, 0.04, 24), std({ color: "#d9dde3", metalness: 0.9, roughness: 0.25 }));
  hub.rotation.x = Math.PI / 2; hub.position.set(T.WB, T.WR, T.W + 0.04); hub.userData.noInk = true; g.add(hub); ud.hubcap = hub;
  ud.steam = new THREE.Vector3(T.LEN * 0.75, 1.0, 0);
  return g;
}
function spinWheels(car, metres) {}
function openDoor(car, which, k) { if (k > 0.01) car.userData.noDriver = true; }
function setWipers(car, ang) {}
function setIndicator(car, side, on) {}
function setLights(car, on) {}
function crumple(car, k) { if (k > 0.01) car.userData.noDriver = true; car.scale.x = 1 - 0.12 * Math.min(1, Math.max(0, k)); }
function setStalk(car, k) {}
function setClusterArrow(car, on) {}
function boxVehicle(len, h, w, col, col2, wheelR) {
  const g = new THREE.Group(), paint = std({ color: col, roughness: 0.4 }), trim = std({ color: col2 || "#f2f2f2", roughness: 0.5 }), glass = std({ color: "#1d2733", roughness: 0.15, metalness: 0.3 });
  rb(len, h * 0.82, w, 0.12, paint, 0, wheelR + h * 0.41, 0, g); rb(len * 0.98, h * 0.08, w * 1.01, 0.03, trim, 0, wheelR + h * 0.3, 0, g);
  rb(len * 0.9, h * 0.22, w * 1.01, 0.05, glass, -len * 0.02, wheelR + h * 0.62, 0, g); rb(0.05, h * 0.3, w * 0.86, 0.02, glass, len / 2, wheelR + h * 0.6, 0, g);
  const tyre = std({ color: "#18181b", roughness: 0.9 });
  for (const x of [len * 0.32, -len * 0.32]) for (const z of [1, -1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.3, 20), tyre); t.rotation.x = Math.PI / 2; t.position.set(x, wheelR, z * (w / 2 - 0.12)); t.castShadow = true; g.add(t); }
  g.userData = { driverSeat: new THREE.Vector3(len * 0.38, wheelR + h * 0.45, 0.4), passengerSeat: new THREE.Vector3(len * 0.38, wheelR + h * 0.45, -0.4), eye: new THREE.Vector3(len * 0.36, wheelR + h * 0.7, 0.4), steam: new THREE.Vector3(len * 0.45, wheelR + h, 0), kind: "box" };
  return g;
}
function doubleDecker(opts = {}) { const g = boxVehicle(10.2, 4.0, 2.5, opts.color || "#d4121e", "#f4f0e6", 0.5); const up = rb(10.0, 1.6, 2.48, 0.15, std({ color: opts.color || "#d4121e", roughness: 0.4 }), 0, 4.3, 0, g); return g; }
function rickshaw(opts = {}) { const g = boxVehicle(2.6, 1.5, 1.3, opts.color || "#1e9b4a", opts.color2 || "#f2c418", 0.3); g.userData.kind = "rickshaw"; return g; }
function decoTruck(opts = {}) { return boxVehicle(6.5, 2.6, 2.3, opts.color || "#e0562a", opts.color2 || "#2a8fd0", 0.5); }
function samoaBus(opts = {}) { const g = boxVehicle(8.5, 2.6, 2.4, opts.color || "#f2b21b", opts.color2 || "#1f8fd6", 0.5); g.userData.kind = "samoaBus"; return g; }

export { makeCarCompat as makeCar, addDashboard, CAR_TYPES, spinWheels, openDoor, setWipers, setIndicator, setLights, crumple, setStalk, setClusterArrow, doubleDecker, rickshaw, decoTruck, samoaBus };
