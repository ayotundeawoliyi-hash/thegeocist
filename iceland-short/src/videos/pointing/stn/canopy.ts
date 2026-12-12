// station part: canopy (see stn/common.ts for the shared layout)
// Tokyo-style Shinkansen platform canopies over all three platforms, z = STN.canopy0 .. STN.canopy1: ONE row of
// painted steel columns on each platform's centre line (COLS_Z), a flared head + collar with two diagonal struts up
// to a tapered I-section cross beam (platform width + 1.0 m each side), two longitudinal I-girders, longitudinal
// purlins carrying the continuous fluorescent strip-light rows, a corrugated steel deck underside at STN.roof, a
// ribbed roof top, a white fascia with a thin blue line, closed end faces, a cable tray on trapeze hangers next to
// the columns, loudspeakers and CCTV cameras on some columns.
// Realistic look (the set's ink pass may be off): PBR painted steel with subtle wear, emissive tubes for bloom.
// Everything is merged per material (a handful of draw calls for all three canopies).
//
// Layout facts for the other parts (offsets from a platform's centre line c = (x0 + x1) / 2):
//   deck/fascia outer edge x0 - 1.0 .. x1 + 1.0; fascia y 4.28 .. 5.06; deck underside y 4.6; roof top y 5.0
//   cross beams at COLS_Z: bottom y 4.0 at the column, 4.3 at the tips; girders at c +/- 2.6 (bottom y 4.22)
//   purlins + strip-light rows at c +/- 1.25 and c +/- 3.95 (light tubes' bottom y 4.36)
//   cable tray at c + 0.62 (x +/- 0.16), y 3.78 .. 3.92, z 14 .. 150; trapeze hangers at COLS_Z + 2.5 / + 7.5
//   column r 0.22 + base ring r 0.29; struts from (c +/- 0.25, 3.06) to (c +/- 2.6, 4.14) in the plane z = COLS_Z
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../whitedeath/ink";
import { STN, PLATS, COLS_Z, pbr, canvasTex, rng, photo } from "./common";

const ROOF = STN.roof, Z0 = STN.canopy0, Z1 = STN.canopy1, LEN = Z1 - Z0, ZC = (Z0 + Z1) / 2;
const OVER = 1.0;                 // deck beyond each platform edge
const FA0 = 4.28, FA1 = 5.06;     // fascia bottom / top
const RTOP = 5.0;                 // roof top
const COL_R = 0.22, COL_H = 3.62; // shaft radius, shaft top (the flared head goes to the beam at 4.0)
const BEAM_D0 = 0.6, BEAM_D1 = 0.3;
const GIRD = 2.6, PURL = [1.25, 3.95], TRAY = 0.62;

// ---------------- merged batches ----------------
type Opt = { cast?: boolean; noink?: boolean; uv?: (g: THREE.BufferGeometry) => void };
class Batch {
  private g = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; o: Opt }>();
  add(geo: THREE.BufferGeometry, m: THREE.Material, mx: THREE.Matrix4, o: Opt = {}) {
    let e = this.g.get(m); if (!e) { e = { geos: [], o }; this.g.set(m, e); }
    const c = geo.index ? geo.toNonIndexed() : geo.clone(); c.applyMatrix4(mx);
    for (const k of Object.keys(c.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") c.deleteAttribute(k);
    c.clearGroups(); e.geos.push(c);
  }
  flush(R: THREE.Object3D) {
    for (const [m, e] of this.g) {
      const geo = mergeGeometries(e.geos, false); e.geos.forEach((x) => x.dispose());
      if (e.o.uv) e.o.uv(geo);
      const me = new THREE.Mesh(geo, m); me.castShadow = e.o.cast ?? true; me.receiveShadow = !e.o.noink;
      if (e.o.noink) me.layers.set(NOINK);
      R.add(me);
    }
  }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
/** box with its BOTTOM at y (before rotation about its centre) */
const bx = (b: Batch, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, o: Opt = {}, rx = 0, ry = 0, rz = 0) =>
  b.add(new THREE.BoxGeometry(w, h, d), m, M(x, y + h / 2, z, rx, ry, rz), o);
const cy = (b: Batch, m: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 20, o: Opt = {}, open = false) =>
  b.add(new THREE.CylinderGeometry(r0, r1, h, seg, 1, open), m, M(x, y + h / 2, z), o);
/** a round bar from a to b */
const bar = (b: Batch, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, r: number, o: Opt = {}, seg = 10) => {
  const d = c.clone().sub(a), L = d.length();
  b.add(new THREE.CylinderGeometry(r, r, L, seg), m, new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1)), o);
};

// ---------------- textures ----------------
/** painted steel with faint wear: a light grey base, soft blotches, a few streaks (realistic, not cartoon) */
const wearTex = (() => { let t: THREE.Texture | null = null; return () => t ?? (t = (() => {
  const c = canvasTex(512, 512, (g) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
    const r = rng(5);
    for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512, s = 8 + r() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, s); const a = 0.03 + r() * 0.04; gr.addColorStop(0, `rgba(120,118,112,${a})`); gr.addColorStop(1, "rgba(120,118,112,0)"); g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 40; i++) { const x = r() * 512, y = r() * 512; g.fillStyle = "rgba(110,100,90,0.05)"; g.fillRect(x, y, 2 + r() * 3, 30 + r() * 120); }
    // weathering: grime blotches, chipped paint and rust touches with short runs below them
    for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, s = 6 + r() * 26, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(96,90,80,${0.06 + r() * 0.07})`); gr.addColorStop(1, "rgba(96,90,80,0)"); g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
    for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, s = 1 + r() * 3.5; g.fillStyle = `rgba(150,140,128,${0.3 + r() * 0.3})`; g.beginPath(); g.ellipse(x, y, s * 1.6, s, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * 512, s = 1.5 + r() * 3;
      const gr = g.createLinearGradient(0, y, 0, y + 20 + r() * 50); gr.addColorStop(0, "rgba(138,78,38,0.32)"); gr.addColorStop(1, "rgba(138,78,38,0)"); g.fillStyle = gr; g.fillRect(x - s * 0.4, y, s * 0.8, 70);
      g.fillStyle = `rgba(122,66,30,${0.45 + r() * 0.3})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
    }
  });
  c.wrapS = c.wrapT = THREE.RepeatWrapping; return c;
})()); })();
/** painted steel: colour, roughness, with the wear map at `tile` repeats per unit uv */
const paint = (col: string, rough = 0.5, rep = 1) => {
  const t = wearTex().clone(); t.repeat.set(rep, rep); t.needsUpdate = true;
  // a little emissive stands in for the light bounced up from the sunlit platform onto the shaded underside
  return new THREE.MeshStandardMaterial({ color: col, map: t, roughness: rough, metalness: 0.2, envMapIntensity: 0.9, emissive: "#8f949a", emissiveIntensity: 0.1 });
};

/** the column skin (u around from +z, v up over 0 .. COL_H): paint, a red/white diagonal safety band 0.1 .. 0.9 m,
 *  a dark base, and blue track-number plates on the -z and +z faces */
function columnTex(nos: readonly number[]) {
  const W = 512, H = 1344, pxm = H / COL_H, Y = (m: number) => H - m * pxm;
  return canvasTex(W, H, (g) => {
    g.fillStyle = "#e6e8e8"; g.fillRect(0, 0, W, H);
    const r = rng(17 + nos[1]);
    for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H, s = 10 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, "rgba(110,108,100,0.05)"); gr.addColorStop(1, "rgba(110,108,100,0)"); g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
    for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
    // grime toward the foot
    const gf = g.createLinearGradient(0, Y(1.4), 0, Y(0)); gf.addColorStop(0, "rgba(90,84,74,0)"); gf.addColorStop(1, "rgba(90,84,74,0.26)"); g.fillStyle = gf; g.fillRect(0, Y(1.4), W, Y(0) - Y(1.4));
    // scuffs from bags and shoes low down, a few rust touches with runs
    for (let i = 0; i < 120; i++) { const x = r() * W, y = Y(0.15 + r() * 1.3); g.fillStyle = `rgba(70,66,60,${0.08 + r() * 0.14})`; g.fillRect(x, y, 4 + r() * 22, 1 + r() * 3); }
    for (let i = 0; i < 18; i++) { const x = r() * W, y = r() * H * 0.8, s = 2 + r() * 3, gr = g.createLinearGradient(0, y, 0, y + 30 + r() * 60); gr.addColorStop(0, "rgba(138,78,38,0.3)"); gr.addColorStop(1, "rgba(138,78,38,0)"); g.fillStyle = gr; g.fillRect(x - s * 0.4, y, s * 0.8, 90); g.fillStyle = "rgba(122,66,30,0.55)"; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    // safety band
    const b0 = Y(0.9), b1 = Y(0.1), bh = b1 - b0, P = W / 7;
    g.fillStyle = "#efefec"; g.fillRect(0, b0, W, bh);
    g.save(); g.beginPath(); g.rect(0, b0, W, bh); g.clip(); g.fillStyle = "#c8232a";
    for (let i = -10; i < 16; i++) { const x = i * P; g.beginPath(); g.moveTo(x, b1); g.lineTo(x + P / 2, b1); g.lineTo(x + P / 2 + bh, b0); g.lineTo(x + bh, b0); g.closePath(); g.fill(); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.6 ? "rgba(40,30,20,0.06)" : "rgba(255,255,255,0.06)"; g.fillRect(r() * W, b0 + r() * bh, 1 + r() * 3, 1 + r() * 2); }
    g.restore();
    g.fillStyle = "#30333a"; g.fillRect(0, Y(0.12), W, Y(0) - Y(0.12));
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, b0 - 2, W, 3);
    // track-number plates (0.30 x 0.22 m) at 2.06 m: on the -z face (u 0.5) +x is on the left; on the +z face (u 0) -x is
    const pw = 0.38 * W / (2 * Math.PI * COL_R), ph = 0.22 * pxm, py = Y(2.17);
    const plate = (cx: number, left: number, right: number) => {
      g.fillStyle = "#1c4a9c"; g.beginPath(); g.roundRect(cx - pw / 2, py, pw, ph, 6); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 2; g.beginPath(); g.roundRect(cx - pw / 2 + 4, py + 4, pw - 8, ph - 8, 4); g.stroke();
      g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold ${Math.round(ph * 0.5)}px "DejaVu Sans", Arial, sans-serif`;
      const nums = [left, right].filter((n) => n > 0);
      if (nums.length === 2) { g.fillText(String(left), cx - pw * 0.25, py + ph * 0.54); g.fillText(String(right), cx + pw * 0.25, py + ph * 0.54); g.fillRect(cx - 2, py + ph * 0.18, 4, ph * 0.64); }
      else g.fillText(String(nums[0] ?? ""), cx, py + ph * 0.54);
    };
    plate(W / 2, nos[1], nos[0]);
    plate(0, nos[0], nos[1]); plate(W, nos[0], nos[1]);
  });
}
/** fascia skin: v = 1 m of height from y 4.25, u = 2 m along: white panels, aluminium bottom trim, the blue line,
 *  faint panel joints */
const fasciaTex = () => {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = "#f1f2f0"; g.fillRect(0, 0, 256, 256);
    const r = rng(23); for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.025)" : "rgba(255,255,255,0.04)"; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
    const Y = (y: number) => 256 - (y - 4.25) * 256;
    g.fillStyle = "#a7adb3"; g.fillRect(0, Y(4.315), 256, Y(4.28) - Y(4.315));
    g.fillStyle = "#1a4ea8"; g.fillRect(0, Y(4.47), 256, Y(4.40) - Y(4.47));
    g.fillStyle = "rgba(60,64,70,0.35)"; g.fillRect(0, 0, 2, 256);
    const gr = g.createLinearGradient(0, Y(5.06), 0, Y(4.85)); gr.addColorStop(0, "rgba(90,86,80,0.12)"); gr.addColorStop(1, "rgba(90,86,80,0)"); g.fillStyle = gr; g.fillRect(0, Y(5.06), 256, Y(4.85) - Y(5.06));
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
/** uv from world position: v = metres above 4.25, u = metres along the face / 2 */
const fasciaUV = (g: THREE.BufferGeometry) => {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i));
    uv[2 * i] = (ax > az ? p.getZ(i) : p.getX(i) + (az > 0.5 ? 0 : p.getZ(i))) / 2; uv[2 * i + 1] = p.getY(i) - 4.25;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
};

// ---------------- pieces ----------------
/** tapered I-section cross beam across the canopy, centred at x = 0 (local), half span hw */
function crossBeam(hw: number) {
  const ft = 0.025, fw = 0.26, tw = 0.018, gs: THREE.BufferGeometry[] = [];
  const top = new THREE.BoxGeometry(2 * hw, ft, fw); top.translate(0, ROOF - ft / 2, 0); gs.push(top);
  const s = new THREE.Shape(); s.moveTo(-hw, ROOF - BEAM_D1); s.lineTo(0, ROOF - BEAM_D0); s.lineTo(hw, ROOF - BEAM_D1); s.lineTo(hw, ROOF - ft); s.lineTo(-hw, ROOF - ft); s.closePath();
  const web = new THREE.ExtrudeGeometry(s, { depth: tw, bevelEnabled: false }); web.translate(0, 0, -tw / 2); gs.push(web);
  const a = Math.atan2(BEAM_D0 - BEAM_D1, hw), L = Math.hypot(hw, BEAM_D0 - BEAM_D1);
  for (const sg of [-1, 1]) { const f = new THREE.BoxGeometry(L, ft, fw); f.rotateZ(sg * a); f.translate(sg * hw / 2, ROOF - (BEAM_D0 + BEAM_D1) / 2 - ft / 2, 0); gs.push(f); }
  // web stiffeners at the column and the strut nodes
  for (const x of [-GIRD, 0, GIRD]) { const d = BEAM_D0 - (BEAM_D0 - BEAM_D1) * Math.abs(x) / hw; const st = new THREE.BoxGeometry(0.012, d - 2 * ft, fw - 0.02); st.translate(x, ROOF - d / 2, 0); gs.push(st); }
  return mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k); return g; }), false);
}
/** I-section profile extruded along z (girders): depth d, flange width fw, top at y = ROOF */
function iGirder(d: number, fw: number, len: number) {
  const ft = 0.022, tw = 0.014, s = new THREE.Shape();
  s.moveTo(-fw / 2, -d); s.lineTo(fw / 2, -d); s.lineTo(fw / 2, -d + ft); s.lineTo(tw / 2, -d + ft); s.lineTo(tw / 2, -ft); s.lineTo(fw / 2, -ft); s.lineTo(fw / 2, 0);
  s.lineTo(-fw / 2, 0); s.lineTo(-fw / 2, -ft); s.lineTo(-tw / 2, -ft); s.lineTo(-tw / 2, -d + ft); s.lineTo(-fw / 2, -d + ft); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, ROOF, -len / 2); return g;
}

export function build(R: THREE.Object3D) {
  const G = new THREE.Group(); G.name = "canopy"; R.add(G);
  const b = new Batch();
  const steel = paint("#dfe2e4", 0.5, 1), colHead = paint("#e4e6e7", 0.5, 1), darkSteel = paint("#3a3e44", 0.55, 1);
  const galv = new THREE.MeshStandardMaterial({ color: "#a9aeb3", roughness: 0.45, metalness: 0.7, map: wearTex() });
  const housing = new THREE.MeshStandardMaterial({ color: "#eceeee", roughness: 0.4, metalness: 0.2, emissive: "#9aa0a5", emissiveIntensity: 0.15 });
  const tube = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff7ea", emissiveIntensity: 2.6, roughness: 0.3 });
  const cable = pbr("#2a2c30", { rough: 0.7 }), speaker = paint("#d9dcdf", 0.45, 1), grille = pbr("#3b3f46", { rough: 0.8 });
  const camBody = pbr("#f0f1f1", { rough: 0.35, metal: 0.1 }), lens = pbr("#101216", { rough: 0.15, metal: 0.5 });
  const fasT = fasciaTex();
  const fascia = new THREE.MeshStandardMaterial({ map: fasT, color: "#ffffff", roughness: 0.42, metalness: 0.15 });
  const noCast: Opt = { cast: false };
  // the deck underside: corrugated steel, ribs across the platform (spanning the longitudinal purlins)
  const W = (PLATS[1].x1 - PLATS[1].x0) + 2 * OVER, Wi = W - 0.12, Li = LEN - 0.12;
  const deckM = photo({ name: "corrugated_iron", tint: "#fff3ef", tile: 2.4, rough: 0.6, metal: 0.1, nScale: 1.2, env: 0.9 }, Li, Wi);
  deckM.emissive.set("#b0aaa6"); deckM.emissiveIntensity = 0.22; deckM.emissiveMap = deckM.map;
  const roofM = photo({ name: "corrugated_iron", tint: "#d6dadc", tile: 3.0, rough: 0.55, metal: 0.15, nScale: 1.4 }, Li, Wi);
  const deckG = new THREE.PlaneGeometry(Li, Wi); deckG.rotateZ(Math.PI / 2); deckG.rotateX(Math.PI / 2);
  const roofG = new THREE.PlaneGeometry(Li, Wi); roofG.rotateZ(Math.PI / 2); roofG.rotateX(-Math.PI / 2);
  const beamG = crossBeam(W / 2 - 0.06);

  PLATS.forEach((P, pi) => {
    const c = (P.x0 + P.x1) / 2, xa = P.x0 - OVER, xb = P.x1 + OVER, hw = (xb - xa) / 2;
    // ---- deck, roof top, ridge cap ----
    b.add(deckG, deckM, M(c, ROOF, ZC), { cast: true });
    b.add(roofG, roofM, M(c, RTOP, ZC), { cast: false });
    bx(b, steel, 0.42, 0.07, Li, c, RTOP, ZC, noCast);
    // ---- fascia: long sides and closed ends (outer faces exactly at xa / xb and Z0 / Z1) ----
    const fo: Opt = { uv: fasciaUV };
    for (const x of [xa + 0.03, xb - 0.03]) bx(b, fascia, 0.06, FA1 - FA0, LEN, x, FA0, ZC, fo);
    for (const z of [Z0 + 0.03, Z1 - 0.03]) bx(b, fascia, W - 0.12, FA1 - FA0, 0.06, c, FA0, z, fo);
    // edge beams behind the fascia (seen from below as the fascia's inner lip)
    for (const x of [xa + 0.12, xb - 0.12]) bx(b, steel, 0.12, 0.3, LEN - 0.12, x, ROOF - 0.3, ZC, noCast);
    for (const z of [Z0 + 0.12, Z1 - 0.12]) bx(b, steel, W - 0.36, 0.3, 0.12, c, ROOF - 0.3, z, noCast);
    // ---- girders and purlins (longitudinal, full length) ----
    for (const s of [-1, 1]) {
      b.add(iGirder(0.38, 0.2, Li - 0.2), steel, M(c + s * GIRD, 0, ZC), noCast);
      for (const o of PURL) bx(b, steel, 0.075, 0.14, Li - 0.2, c + s * o, ROOF - 0.14, ZC, noCast);
    }
    // ---- columns, heads, struts, cross beams ----
    const colM = new THREE.MeshStandardMaterial({ map: columnTex(P.nos), roughness: 0.45, metalness: 0.15 });
    COLS_Z.forEach((z, k) => {
      b.add(new THREE.CylinderGeometry(COL_R, COL_R, COL_H, 28, 1, true), colM, M(c, COL_H / 2, z));
      cy(b, darkSteel, 0.27, 0.29, 0.12, c, 0, z, 28);                              // base ring
      cy(b, darkSteel, 0.235, 0.235, 0.025, c, 0.12, z, 28, noCast);
      cy(b, colHead, 0.34, COL_R, 4.0 - COL_H, c, COL_H, z, 28);                   // flared head
      bx(b, colHead, 0.6, 0.035, 0.42, c, 3.985, z);                               // cap plate under the beam
      cy(b, colHead, 0.255, 0.255, 0.16, c, 2.98, z, 28);                          // strut collar
      for (const s of [-1, 1]) {
        const yb = ROOF - (BEAM_D0 - (BEAM_D0 - BEAM_D1) * GIRD / hw) - 0.02;
        bar(b, colHead, new THREE.Vector3(c + s * 0.24, 3.06, z), new THREE.Vector3(c + s * GIRD, yb, z), 0.075, {}, 14);
        bx(b, colHead, 0.3, 0.02, 0.24, c + s * GIRD, yb - 0.005, z, noCast);       // strut end plate
      }
      b.add(beamG, steel, M(c, 0, z));
      // loudspeakers (back to back, facing along the platform) on every other column; CCTV on some others
      if (k % 2 === 1) for (const s of [-1, 1]) {
        bx(b, darkSteel, 0.05, 0.1, 0.12, c, 3.32, z + s * 0.27, noCast);
        const sp = new THREE.Group(); sp.position.set(c, 3.38, z + s * 0.42); sp.rotation.set(s * 0.22, s < 0 ? Math.PI : 0, 0); sp.updateMatrix();
        b.add(new THREE.BoxGeometry(0.26, 0.34, 0.18), speaker, sp.matrix.clone().multiply(M(0, 0, 0)));
        b.add(new THREE.BoxGeometry(0.21, 0.28, 0.01), grille, sp.matrix.clone().multiply(M(0, 0, 0.09)), noCast);
      }
      if (k % 4 === 2) for (const s of [-1, 1]) {
        if (s === -1 && pi === 0) continue; // P0 has no track on its x0 side
        const ax = c + s * (COL_R + 0.18);
        bx(b, darkSteel, 0.36, 0.04, 0.04, c + s * (COL_R + 0.13), 3.5, z, noCast);
        const cm = new THREE.Group(); cm.position.set(ax + s * 0.05, 3.42, z); cm.rotation.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0); cm.rotateX(0.35); cm.rotateY(-0.35 * s); cm.updateMatrix();
        b.add(new THREE.BoxGeometry(0.11, 0.1, 0.26), camBody, cm.matrix.clone(), noCast);
        b.add(new THREE.BoxGeometry(0.14, 0.015, 0.3), camBody, cm.matrix.clone().multiply(M(0, 0.06, 0.02)), noCast);
        b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 14), lens, cm.matrix.clone().multiply(M(0, 0, 0.13, Math.PI / 2)), noCast);
      }
    });
    // ---- strip lights: continuous trunking per bay under the purlins, 1.2 m lit tubes ----
    const bays: [number, number][] = [[Z0 + 0.2, COLS_Z[0] - 0.16]];
    for (let k = 0; k + 1 < COLS_Z.length; k++) bays.push([COLS_Z[k] + 0.16, COLS_Z[k + 1] - 0.16]);
    bays.push([COLS_Z[COLS_Z.length - 1] + 0.16, Z1 - 0.2]);
    for (const [za, zb] of bays) for (const s of [-1, 1]) for (const o of PURL) {
      const x = c + s * o, L = zb - za;
      bx(b, housing, 0.17, 0.07, L, x, ROOF - 0.14 - 0.07, (za + zb) / 2, noCast);
      const n = Math.max(1, Math.floor((L - 0.1) / 1.3)), z0 = (za + zb) / 2 - (n * 1.3 - 0.1) / 2;
      for (let i = 0; i < n; i++) bx(b, tube, 0.085, 0.03, 1.2, x, ROOF - 0.14 - 0.07 - 0.03, z0 + i * 1.3 + 0.6, { cast: false, noink: true });
    }
    // ---- cable tray beside the columns on trapeze hangers ----
    const tx = c + TRAY, ty = 3.78;
    bx(b, galv, 0.32, 0.012, LEN - 0.3, tx, ty + 0.03, ZC, noCast);
    for (const s of [-1, 1]) bx(b, galv, 0.012, 0.11, LEN - 0.3, tx + s * 0.16, ty + 0.03, ZC, noCast);
    for (const [dx, r] of [[-0.08, 0.035], [0.0, 0.03], [0.07, 0.04], [-0.03, 0.025]] as const) {
      const cg = new THREE.CylinderGeometry(r, r, LEN - 0.4, 8); cg.rotateX(Math.PI / 2); b.add(cg, cable, M(tx + dx, ty + 0.042 + r + (dx === -0.03 ? 0.05 : 0), ZC), noCast);
    }
    for (const z0 of COLS_Z) for (const dz of [2.5, 7.5]) {
      const z = z0 + dz; if (z > Z1 - 0.5) continue;
      bx(b, galv, 0.46, 0.04, 0.04, tx, ty - 0.01, z, noCast);
      for (const s of [-1, 1]) bar(b, galv, new THREE.Vector3(tx + s * 0.21, ty - 0.01, z), new THREE.Vector3(tx + s * 0.21, ROOF, z), 0.011, noCast, 6);
    }
    for (const dz of [-0.5]) { const z = Z0 + 3 + dz; bx(b, galv, 0.46, 0.04, 0.04, tx, ty - 0.01, z, noCast); for (const s of [-1, 1]) bar(b, galv, new THREE.Vector3(tx + s * 0.21, ty - 0.01, z), new THREE.Vector3(tx + s * 0.21, ROOF, z), 0.011, noCast, 6); }
  });
  b.flush(G);
}
