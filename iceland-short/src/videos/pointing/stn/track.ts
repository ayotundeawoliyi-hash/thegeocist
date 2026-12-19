// station part: track (see stn/common.ts for the shared layout). The track bed for the four tracks (ballast with
// shoulders, concrete sleepers, rails with a polished head, dark fastenings, cable troughs), the viaduct (deck strips,
// edge beams with a drip line, side walls, piers) and the catenary (H-beam masts with cantilever booms every 50 m,
// contact + messenger wires, droppers). Everything runs z = TZ0..TZ1 (the cab shots drive along track A from z +500
// to -600). Repeated parts are instanced in 100 m chunks so the frustum culls what the camera does not see; the steel
// of the catenary is merged into a few meshes.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../whitedeath/ink";
import { STN, TRACK_X, PLATS, pbr, box, cyl, photo, tex, rng, signal, signTex, board, canvasTex } from "./common";

/** the track, the catenary and the viaduct run z = TZ0..TZ1 */
export const TZ0 = -760, TZ1 = 640;
const L = TZ1 - TZ0, ZC = (TZ0 + TZ1) / 2;
/** segments along z for the full-length thin parts (rails, rail heads, wires): one 1400 m sliver triangle running under
 *  and far behind the cab camera rasterizes as stray dotted lines across the whole frame in SwiftShader; 20 m is clean */
const SEG = Math.ceil(L / 20);
/** half the gauge: rail centre lines at track x +- HG */
const HG = 0.7175;
/** the viaduct: outer faces of the deck edges (x0, x1), inner faces of the side walls, wall top, deck soffit, edge
 *  beam bottom */
export const VIA = { x0: -22.7, x1: 22.2, wall0: -22.2, wall1: 21.8, top: 0.05, soffit: -2.7, beam: -3.1 };
/** catenary: contact wire and messenger heights; mast lines (x) and mast stations (z) */
const YC = STN.rail + 4.85, YM = STN.rail + 5.75;
export const MASTS = { x: [-13.0, 4.08, 21.3], z: Array.from({ length: 28 }, (_, k) => -725 + 50 * k) };
/** pier rows (x) under the viaduct, every 10 m at z = 5 + 10 k */
export const PIERS = { x: [-21.7, -10.86, 4.08, 20.9], dz: 10 };
const CROWN = STN.bed + 0.05, SLEEPER_TOP = -1.42;
const inStation = (z: number) => z > STN.end - 0.5 && z < STN.pend + 0.5;

/** a box (bottom at y) with UVs in metres on every face, so photo textures keep their real scale */
function mbox(p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = true) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  const o = new THREE.Mesh(g, m); o.position.set(x, y + h / 2, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o;
}
/** merge every mesh under src into one mesh per material, added to dst */
function bake(src: THREE.Object3D, dst: THREE.Object3D, o: { cast?: boolean; noink?: boolean } = {}) {
  src.updateMatrixWorld(true);
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  src.traverse((q) => {
    const m = q as THREE.Mesh; if (!m.isMesh) return;
    let g = m.geometry.clone().applyMatrix4(m.matrixWorld); if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    const mat = m.material as THREE.Material; if (!by.has(mat)) by.set(mat, []); by.get(mat)!.push(g);
  });
  for (const [mat, gs] of by) {
    const mm = new THREE.Mesh(mergeGeometries(gs), mat); mm.castShadow = o.cast ?? true; mm.receiveShadow = true;
    if (o.noink) mm.layers.set(NOINK); dst.add(mm);
  }
}
/** a cylinder from a to b, into group g */
function bar(g: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, seg = 8) {
  const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m);
  c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c); return c;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** linear mean albedo of the photo textures (measured), so a material can be set to a real-world albedo */
const MEAN: Record<string, [number, number, number]> = { gravel_stones: [0.08, 0.079, 0.074], rocky_gravel: [0.155, 0.065, 0.025], concrete_floor_01: [0.192, 0.156, 0.106],
  gray_rocks: [0.198, 0.174, 0.137], wood_textured_concrete: [0.177, 0.143, 0.103], dirty_concrete: [0.255, 0.233, 0.193] };
/** a photo material whose average colour is the given linear albedo; sat < 1 pulls the photo's own colour toward grey */
function real(name: string, alb: [number, number, number], tile: number, o: { nScale?: number; rough?: number; sat?: number } = {}) {
  const m = photo({ name, tile, nScale: o.nScale ?? 1, rough: o.rough ?? 1 }, 1, 1), mu = MEAN[name], sat = o.sat ?? 1;
  if (sat < 1) {
    // grey the photo (keep sat of its own colour), then tint it to the target albedo
    const lum = mu[0] * 0.2126 + mu[1] * 0.7152 + mu[2] * 0.0722, al = alb[0] * 0.2126 + alb[1] * 0.7152 + alb[2] * 0.0722;
    m.color.setRGB(al / lum, al / lum, al / lum);
    const t = alb.map((v) => (v / al).toFixed(4)).join(", ");
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
{ float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, ${sat.toFixed(3)}) * vec3(${t}); }`); };
    m.customProgramCacheKey = () => `real-${name}-${sat}-${t}`;
  } else m.color.setRGB(alb[0] / mu[0], alb[1] / mu[1], alb[2] / mu[2]);
  return m;
}
/** instanced copies of geo at the given matrices, split into 100 m chunks along z (frustum culling per chunk) */
function chunked(R: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], list: { z: number; m: THREE.Matrix4 }[], o: { cast?: boolean; noink?: boolean } = {}) {
  const CH = 100, n = Math.ceil(L / CH);
  for (let c = 0; c < n; c++) {
    const za = TZ0 + c * CH, zb = za + CH, items = list.filter((q) => q.z >= za && q.z < zb); if (!items.length) continue;
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((q, i) => im.setMatrixAt(i, q.m)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.castShadow = o.cast ?? true; im.receiveShadow = true; if (o.noink) im.layers.set(NOINK); R.add(im);
  }
}

// ---------------- textures ----------------
/** concrete sleeper skin: weathered grey with brown rust streaks at the rail seats and oil drips between the rails
 *  (u along the 2.4 m sleeper, v across) */
const sleeperTex = () => tex("trk-sleeper", 512, 64, (g, w, h, r) => {
  g.fillStyle = "#b9b6ae"; g.fillRect(0, 0, w, h);
  for (let n = 0; n < 4000; n++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(70,66,60,${0.08 + r() * 0.12})` : `rgba(240,238,232,${0.1 + r() * 0.15})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
  // brake dust / oil between the rails, rust bleeding from the fastenings
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "rgba(80,60,40,0)"); gr.addColorStop(0.3, "rgba(85,62,42,0.28)"); gr.addColorStop(0.5, "rgba(60,48,38,0.38)"); gr.addColorStop(0.7, "rgba(85,62,42,0.28)"); gr.addColorStop(1, "rgba(80,60,40,0)");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (const u of [0.5 - HG / 2.4, 0.5 + HG / 2.4]) { const rg = g.createRadialGradient(u * w, h / 2, 2, u * w, h / 2, 46); rg.addColorStop(0, "rgba(110,62,30,0.6)"); rg.addColorStop(1, "rgba(110,62,30,0)"); g.fillStyle = rg; g.fillRect(u * w - 50, 0, 100, h); }
  for (let n = 0; n < 30; n++) { g.fillStyle = `rgba(40,34,30,${0.1 + r() * 0.2})`; g.beginPath(); g.ellipse(w * (0.3 + r() * 0.4), r() * h, 3 + r() * 10, 2 + r() * 5, 0, 0, 7); g.fill(); }
}, (g, w, h, r) => { for (let n = 0; n < 2500; n++) { g.fillStyle = r() < 0.5 ? "#606060" : "#a0a0a0"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }, 1.5).map;
/** cable trough lids: precast concrete covers every 0.6 m (u along the trough: one lid per repeat) */
const troughTex = () => tex("trk-trough", 256, 128, (g, w, h, r) => {
  g.fillStyle = "#b4b0a7"; g.fillRect(0, 0, w, h);
  for (let n = 0; n < 2500; n++) { g.fillStyle = r() < 0.5 ? `rgba(60,56,50,${0.1 + r() * 0.12})` : `rgba(235,232,226,${0.1 + r() * 0.15})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  g.fillStyle = "rgba(40,36,32,0.75)"; g.fillRect(0, 0, 3, h);
  g.fillStyle = "rgba(90,70,50,0.25)"; g.fillRect(0, h * 0.75, w, h * 0.25);
}, (g, w, h) => { g.fillStyle = "#202020"; g.fillRect(0, 0, 3, h); }, 2).map;

// ---------------- the track bed ----------------
/** the ballast surface over x = xa..xb, z = za..zb: flat between the tracks at STN.bed, a crown with sloped shoulders
 *  under each track, browner (brake dust, oil) between the rails; vertex colours tint the photo gravel */
function ballastStrip(P: number[], C: number[], U: number[], xa: number, xb: number, za: number, zb: number) {
  const base = new THREE.Color("#f2eee6"), crown = new THREE.Color("#e8e2d8"), shoulder = new THREE.Color("#ddd6ca"), inner = new THREE.Color("#7a6e62");
  const pts: [number, number, THREE.Color][] = [[xa, STN.bed, base]];
  for (const t of TRACK_X) {
    if (t - 1.9 < xa || t + 1.9 > xb) continue;
    pts.push([t - 1.88, STN.bed, base], [t - 1.62, CROWN - 0.015, shoulder], [t - 1.38, CROWN, crown], [t - 0.9, CROWN, crown], [t - 0.55, CROWN, inner],
      [t + 0.55, CROWN, inner], [t + 0.9, CROWN, crown], [t + 1.38, CROWN, crown], [t + 1.62, CROWN - 0.015, shoulder], [t + 1.88, STN.bed, base]);
  }
  pts.push([xb, STN.bed, base]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0, c0] = pts[i], [x1, y1, c1] = pts[i + 1]; if (x1 - x0 < 1e-4) continue;
    const quad: [number, number, number, THREE.Color][] = [[x0, y0, za, c0], [x0, y0, zb, c0], [x1, y1, zb, c1], [x0, y0, za, c0], [x1, y1, zb, c1], [x1, y1, za, c1]];
    for (const [x, y, z, c] of quad) { P.push(x, y, z); C.push(c.r, c.g, c.b); U.push(x / 2.8, z / 2.8); }
  }
}

function trackBed(R: THREE.Object3D) {
  // ballast: the full width outside the station, only the track zones (0.6 m under each platform edge) inside it,
  // so stairwells cut into the platforms find nothing of ours below
  const P: number[] = [], C: number[] = [], U: number[] = [];
  const open: [number, number][] = [[VIA.wall0, PLATS[0].x0 + 0.6], [PLATS[0].x1 - 0.6, PLATS[1].x0 + 0.6], [PLATS[1].x1 - 0.6, PLATS[2].x0 + 0.6], [PLATS[2].x1 - 0.6, VIA.wall1]];
  ballastStrip(P, C, U, VIA.wall0, VIA.wall1, TZ0, STN.end); ballastStrip(P, C, U, VIA.wall0, VIA.wall1, STN.pend, TZ1);
  for (const [a, b] of open) ballastStrip(P, C, U, a, b, STN.end, STN.pend);
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); bg.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); bg.computeVertexNormals();
  const bm = real("gray_rocks", [0.3, 0.29, 0.275], 0.9, { nScale: 2.4, sat: 0.55 }); bm.vertexColors = true;
  const ballast = new THREE.Mesh(bg, bm); ballast.receiveShadow = true; R.add(ballast);

  // concrete sleepers every 0.62 m: a tapered prism, rust and oil on top
  const sg = new THREE.BoxGeometry(2.4, 0.2, 0.3), sp = sg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) if (sp.getY(i) > 0) sp.setZ(i, sp.getZ(i) * 0.78);
  sg.computeVertexNormals(); sg.translate(0, SLEEPER_TOP - 0.1, 0);
  // the concrete skin: photo concrete relief + roughness under the painted rust / oil map
  const sm = photo({ name: "dirty_concrete", tile: 0.6, nScale: 1.5, rough: 1 }, 2.4, 0.3); sm.map = sleeperTex(); sm.color.set("#ffffff");
  // fastenings: a dark tie plate with the two spring clips, straddling the rail foot
  const fg = mergeGeometries([new THREE.BoxGeometry(0.34, 0.022, 0.18).translate(0, SLEEPER_TOP + 0.011, 0),
    new THREE.BoxGeometry(0.08, 0.05, 0.11).translate(-0.095, SLEEPER_TOP + 0.03, 0), new THREE.BoxGeometry(0.08, 0.05, 0.11).translate(0.095, SLEEPER_TOP + 0.03, 0)].map((g) => g.toNonIndexed()));
  const fm = pbr("#3a3632", { rough: 0.62, metal: 0.35 });
  const sl: { z: number; m: THREE.Matrix4 }[] = [], fl: { z: number; m: THREE.Matrix4 }[] = [];
  const r = rng(71), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  for (const tx of TRACK_X) for (let z = TZ0 + 0.31; z < TZ1; z += 0.62) {
    e.set(0, (r() - 0.5) * 0.012, 0); q.setFromEuler(e);
    sl.push({ z, m: new THREE.Matrix4().compose(V(tx + (r() - 0.5) * 0.02, (r() - 0.5) * 0.008, z), q, one) });
    for (const s of [-HG, HG]) fl.push({ z, m: new THREE.Matrix4().makeTranslation(tx + s, 0, z) });
  }
  chunked(R, sg, sm, sl);
  chunked(R, fg, fm, fl, { cast: false });
  stationSlab(R);
  stones(R);

  // rails: a 60 kg profile (scaled to 150 mm), rusty web and foot, the polished running band on the head
  const sh = new THREE.Shape([[-0.066, 0], [0.066, 0], [0.066, 0.009], [0.011, 0.027], [0.009, 0.098], [0.032, 0.107], [0.033, 0.146], [0.029, 0.15], [-0.029, 0.15], [-0.033, 0.146], [-0.032, 0.107], [-0.009, 0.098], [-0.011, 0.027], [-0.066, 0.009]].map(([x, y]) => new THREE.Vector2(x, y)));
  const rails: THREE.BufferGeometry[] = [], heads: THREE.BufferGeometry[] = [];
  for (const tx of TRACK_X) for (const s of [-HG, HG]) {
    rails.push(new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, steps: SEG }).translate(tx + s, STN.rail - 0.15, TZ0));
    heads.push(new THREE.BoxGeometry(0.046, 0.003, L, 1, 1, SEG).toNonIndexed().translate(tx + s, STN.rail + 0.0012, ZC));
  }
  for (const g of rails) g.clearGroups();
  const railM = photo({ name: "rusty_metal_02", tile: 0.5, nScale: 1.2, rough: 1, metal: 0.3 }, 1, 1); railM.color.setRGB(0.36, 0.27, 0.26);
  const headM = pbr("#dfe4ea", { rough: 0.16, metal: 1.0, env: 1.6 });
  const rm1 = new THREE.Mesh(mergeGeometries(rails), railM); rm1.castShadow = rm1.receiveShadow = true; R.add(rm1);
  const rm2 = new THREE.Mesh(mergeGeometries(heads), headM); rm2.receiveShadow = true; R.add(rm2);

  // cable troughs: between A and C (C's side of the masts) and beyond D, lids just above the ballast
  const tm = new THREE.MeshStandardMaterial({ map: troughTex(), roughness: 0.9 }); tm.map!.repeat.set(1 / 0.6, 1 / 0.35);
  for (const x of [4.62, 20.95]) mbox(R, 0.34, 0.2, L, tm, x, STN.bed - 0.08, ZC, false);
}

// ---------------- loose ballast stones ----------------
/** instanced low-poly stones (faceted, flecked with the photo rock, tinted per stone) on the ballast: dense on the
 *  shoulders of tracks B, A and C along the station (z -60..170), sparse further out (between the rails too outside
 *  the slab); never on the sleepers, rail feet, slab or cable troughs. No shadows, no ink (cheap); 20 m chunks */
function stones(R: THREE.Object3D) {
  const ico = new THREE.IcosahedronGeometry(1, 0); ico.deleteAttribute("normal"); ico.deleteAttribute("uv");
  const g = mergeVertices(ico), gp = g.attributes.position as THREE.BufferAttribute, rr = rng(311), uv: number[] = [];
  for (let i = 0; i < gp.count; i++) { const k = 0.72 + rr() * 0.4; gp.setXYZ(i, gp.getX(i) * k, gp.getY(i) * k, gp.getZ(i) * k); uv.push(gp.getX(i) * 0.5 + 0.5, gp.getZ(i) * 0.5 + 0.5); }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const map = photo({ name: "gray_rocks", tile: 1 }, 0.3, 0.3).map!;
  const mat = new THREE.MeshStandardMaterial({ map, flatShading: true, roughness: 0.92, color: "#ffffff" });
  const surf = (dx: number) => dx <= 1.38 ? CROWN : dx <= 1.62 ? CROWN - 0.015 * (dx - 1.38) / 0.24 : dx <= 1.88 ? CROWN - 0.015 + (STN.bed - CROWN + 0.015) * (dx - 1.62) / 0.26 : STN.bed;
  const open = (x: number, z: number, tx: number) => {
    const dx = Math.abs(x - tx);
    if (Math.abs(dx - HG) < 0.1) return false; // rail foot
    if (dx < 1.24) { const zl = ((z - TZ0 - 0.31) % 0.62 + 0.62) % 0.62; if (zl < 0.2 || zl > 0.42) return false; } // sleepers
    if (Math.abs(x - 4.62) < 0.22 || Math.abs(x - 20.95) < 0.22) return false; // cable troughs
    if (z > STN.end - 0.5 && z < STN.pend + 0.5) {
      if (dx < 0.66) return false; // the slab
      if ((x > PLATS[0].x1 - 0.6 && x < PLATS[1].x0 + 0.6) || (x > PLATS[1].x1 - 0.6 && x < PLATS[2].x0 + 0.6) || (x > PLATS[2].x1 - 0.6 && x < VIA.wall1) || x < PLATS[0].x0 + 0.6) return true;
      return false;
    }
    return x > VIA.wall0 + 0.1 && x < VIA.wall1 - 0.1;
  };
  // [track index, near density, far density] per m^2 (TRACK_X = B, A, C, D)
  const dens: [number, number, number][] = [[0, 22, 1.5], [1, 42, 5], [2, 26, 1.5], [3, 0, 1]];
  const list: { z: number; m: THREE.Matrix4; c: THREE.Color }[] = [], r = rng(97), q = new THREE.Quaternion(), e = new THREE.Euler();
  const NZ0 = -60, NZ1 = 170;
  for (const [ti, dn, df] of dens) {
    const tx = TRACK_X[ti];
    for (const [za, zb, d] of [[TZ0, NZ0, df], [NZ0, NZ1, dn], [NZ1, TZ1, df]] as const) {
      const W = 2.2, n = Math.round(d * 2 * W * (zb - za));
      for (let k = 0; k < n; k++) {
        const z = za + r() * (zb - za), off = (r() * 2 - 1) * W, x = tx + off;
        const inStn = z > STN.end - 0.5 && z < STN.pend + 0.5;
        if (Math.abs(off) < 0.64 && (inStn || r() < 0.5)) continue;
        if (!open(x, z, tx)) continue;
        const s = 0.026 + Math.pow(r(), 1.6) * 0.034;
        e.set((r() - 0.5) * 0.7, r() * 6.3, (r() - 0.5) * 0.7); q.setFromEuler(e);
        const y = surf(Math.abs(off)) + s * (0.15 + r() * 0.2);
        const L = 0.09 + r() * 0.13, warm = r(), between = Math.abs(off) < 0.62;
        const c = new THREE.Color().setRGB(L * (1.02 + warm * 0.12), L * (1.0 + warm * 0.04), L * (0.98 - warm * 0.06));
        if (between && r() < 0.6) c.multiplyScalar(0.45 + r() * 0.25); // oil and brake dust between the rails
        else if (r() < 0.07) c.setRGB(L * 1.35, L * 0.85, L * 0.55); // rust-stained
        c.multiplyScalar(1 / 0.17); // the photo fleck map averages ~0.17
        list.push({ z, m: new THREE.Matrix4().compose(V(x, y, z), q, V(s * (0.9 + r() * 0.4), s * (0.55 + r() * 0.3), s * (0.9 + r() * 0.4))), c });
      }
    }
  }
  const CH = 20;
  for (let za = TZ0; za < TZ1; za += CH) {
    const items = list.filter((o) => o.z >= za && o.z < za + CH); if (!items.length) continue;
    const im = new THREE.InstancedMesh(g, mat, items.length);
    items.forEach((o, i) => { im.setMatrixAt(i, o.m); im.setColorAt(i, o.c); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; im.computeBoundingSphere();
    im.castShadow = false; im.receiveShadow = true; im.layers.set(NOINK); im.userData.noqa = true; R.add(im);
  }
}

/** inside the station the bed between the rails is a dark, oil-stained concrete slab with a drainage channel down the
 *  middle (ballast stays outside the rails); one texture repeat = 2.4 m along the track, u across the 1.24 m slab */
const slabTex = () => tex("trk-slab", 256, 512, (g, w, h, r) => {
  g.fillStyle = "#77736c"; g.fillRect(0, 0, w, h);
  for (let n = 0; n < 9000; n++) { g.fillStyle = r() < 0.55 ? `rgba(40,37,33,${0.08 + r() * 0.14})` : `rgba(190,186,178,${0.06 + r() * 0.12})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  for (let n = 0; n < 26; n++) { const x = w * (0.2 + r() * 0.6), y = r() * h, rg = g.createRadialGradient(x, y, 1, x, y, 10 + r() * 40); rg.addColorStop(0, "rgba(28,24,20,0.45)"); rg.addColorStop(1, "rgba(28,24,20,0)"); g.fillStyle = rg; g.fillRect(x - 60, y - 60, 120, 120); }
  const c0 = w * (0.5 - 0.075), c1 = w * (0.5 + 0.075);
  g.fillStyle = "#3d3a36"; g.fillRect(c0, 0, c1 - c0, h);
  const gr = g.createLinearGradient(c0, 0, c1, 0); gr.addColorStop(0, "rgba(10,9,8,0.7)"); gr.addColorStop(0.5, "rgba(60,58,52,0.2)"); gr.addColorStop(1, "rgba(10,9,8,0.7)"); g.fillStyle = gr; g.fillRect(c0, 0, c1 - c0, h);
  g.fillStyle = "rgba(150,146,138,0.8)"; g.fillRect(c0 - 4, 0, 4, h); g.fillRect(c1, 0, 4, h);
  g.fillStyle = "rgba(20,18,16,0.6)"; g.fillRect(0, h - 3, w, 3);
}, (g, w, h) => { g.fillStyle = "#202020"; g.fillRect(w * 0.425, 0, w * 0.15, h); g.fillStyle = "#c0c0c0"; g.fillRect(w * 0.425 - 4, 0, 4, h); g.fillRect(w * 0.575, 0, 4, h); g.fillStyle = "#606060"; g.fillRect(0, h - 3, w, 3); }, 3).map;
function stationSlab(R: THREE.Object3D) {
  const len = STN.pend - STN.end, W = 1.24;
  const gs = TRACK_X.map((t) => new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2).translate(t, CROWN + 0.006, (STN.end + STN.pend) / 2));
  const m = new THREE.MeshStandardMaterial({ map: slabTex(), roughness: 0.85 }); m.map!.repeat.set(1, len / 2.4);
  const n = tex("trk-slab", 256, 512, () => undefined).normal; if (n) { m.normalMap = n.clone(); m.normalMap.repeat.set(1, len / 2.4); m.normalMap.needsUpdate = true; }
  const o = new THREE.Mesh(mergeGeometries(gs), m); o.receiveShadow = true; R.add(o);
  // the slab's raised edges along the rails
  const eg = TRACK_X.flatMap((t) => [-1, 1].map((s) => new THREE.BoxGeometry(0.05, 0.03, len).translate(t + s * (W / 2 - 0.025), CROWN + 0.015, (STN.end + STN.pend) / 2)));
  const e = new THREE.Mesh(mergeGeometries(eg), pbr("#8d8981", { rough: 0.9 })); e.receiveShadow = true; R.add(e);
}

// ---------------- safety fence between tracks A and C ----------------
/** a 1.2 m galvanised fence on the bed between A and C along the platforms: posts every 2.5 m (instanced), top and
 *  bottom rails, welded-mesh infill (alpha-cut texture, one repeat per bay) */
function fence(R: THREE.Object3D) {
  const x = 4.08, z0 = STN.end + 0.5, z1 = STN.pend - 0.5, len = z1 - z0, zc = (z0 + z1) / 2, H = 1.2, y0 = STN.bed;
  const galv = pbr("#b9bec2", { rough: 0.45, metal: 0.6 });
  const pg = new THREE.BoxGeometry(0.06, H, 0.06).translate(0, y0 + H / 2, 0), pl: { z: number; m: THREE.Matrix4 }[] = [];
  for (let z = z0; z <= z1 + 0.01; z += 2.5) if (!MASTS.z.some((mz) => Math.abs(mz - z) < 0.4)) pl.push({ z, m: new THREE.Matrix4().makeTranslation(x, 0, z) });
  chunked(R, pg, galv, pl);
  const rails = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(0.045, 0.045, len).translate(x, y0 + H - 0.02, zc), new THREE.BoxGeometry(0.04, 0.04, len).translate(x, y0 + 0.12, zc)]), galv);
  rails.castShadow = rails.receiveShadow = true; R.add(rails);
  const t = canvasTex(256, 128, (g) => {
    g.clearRect(0, 0, 256, 128); g.strokeStyle = "#ffffff"; g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 6.4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); }
    for (let j = 0; j <= 128; j += 12.8) { g.beginPath(); g.moveTo(0, j); g.lineTo(256, j); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 2.5, 1);
  const mm = new THREE.MeshStandardMaterial({ color: "#c3c7ca", map: t, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, H - 0.16).rotateY(Math.PI / 2).translate(x, y0 + 0.12 + (H - 0.16) / 2, zc), mm);
  mesh.receiveShadow = true; R.add(mesh);
}

// ---------------- the viaduct ----------------
function viaduct(R: THREE.Object3D) {
  const conc = real("wood_textured_concrete", [0.36, 0.35, 0.33], 2.2, { nScale: 1.0, sat: 0.35 });
  const wallM = real("wood_textured_concrete", [0.4, 0.39, 0.37], 2.0, { nScale: 1.0, sat: 0.35 });
  const soffit = real("dirty_concrete", [0.3, 0.29, 0.28], 2.5, { nScale: 0.8, sat: 0.4 });
  const dark = pbr("#55524d", { rough: 0.95 });
  const T = new THREE.Group();
  // deck slab (-2.7 .. -1.55: the ballast covers its top): full width outside the station, strips under the tracks
  // inside it (the platforms, built by another part, sit on the stretches between)
  const slab = (xa: number, xb: number, za: number, zb: number) => mbox(T, xb - xa, VIA.soffit * -1 - 1.55, zb - za, soffit, (xa + xb) / 2, VIA.soffit, (za + zb) / 2, false);
  slab(VIA.x0, VIA.x1, TZ0, STN.end); slab(VIA.x0, VIA.x1, STN.pend, TZ1);
  for (const [a, b] of [[VIA.x0, PLATS[0].x0 + 0.6], [PLATS[0].x1 - 0.6, PLATS[1].x0 + 0.6], [PLATS[1].x1 - 0.6, PLATS[2].x0 + 0.6], [PLATS[2].x1 - 0.6, VIA.x1]]) slab(a, b, STN.end, STN.pend);
  // edge beams + side walls on both edges, the outer face flush: beam -3.1..-1.6, a 4 cm shadow reveal, wall to the
  // coping; a drip groove under the beam's outer edge
  for (const [xo, xi, s] of [[VIA.x0, VIA.wall0, -1], [VIA.x1, VIA.wall1, 1]] as const) {
    const t = Math.abs(xo - xi);
    mbox(T, 0.6, -1.6 - VIA.beam, L, conc, xo - s * 0.3, VIA.beam, ZC);
    mbox(T, t - 0.04, 0.1, L, dark, xo - s * (t / 2 + 0.02), -1.6, ZC, false);
    mbox(T, t, VIA.top - 0.08 + 1.5, L, wallM, (xo + xi) / 2, -1.5, ZC);
    mbox(T, t + 0.1, 0.08, L, wallM, (xo + xi) / 2 + s * 0.01, VIA.top - 0.08, ZC);
    mbox(T, 0.03, 0.03, L, dark, xo - s * 0.1, VIA.beam - 0.03, ZC, false);
  }
  // inside the station: a lidded cable duct fills the slot between P0's back edge and the wall
  mbox(T, PLATS[0].x0 - VIA.wall0, 1.49, STN.pend - STN.end, wallM, (PLATS[0].x0 + VIA.wall0) / 2, -1.5, (STN.end + STN.pend) / 2, false);
  bake(T, R);
  // expansion joints down the outer faces every 10 m (dark lines), weathering streaks under the coping
  const jg = new THREE.BoxGeometry(0.04, VIA.top - VIA.beam, 0.05), jl: { z: number; m: THREE.Matrix4 }[] = [];
  for (let z = TZ0 + 10; z < TZ1; z += 10) for (const x of [VIA.x0 - 0.01, VIA.x1 + 0.01]) jl.push({ z, m: new THREE.Matrix4().makeTranslation(x, (VIA.top + VIA.beam) / 2, z) });
  chunked(R, jg, pbr("#77736b", { rough: 1 }), jl, { cast: false });
  // piers: square columns on caps from the street up to the soffit
  const H = VIA.soffit - 0.6 - STN.street, cg = new THREE.BoxGeometry(1.0, H, 1.0).translate(0, STN.street + H / 2, 0), kg = new THREE.BoxGeometry(1.7, 0.6, 1.4).translate(0, VIA.soffit - 0.3, 0);
  const pl: { z: number; m: THREE.Matrix4 }[] = [];
  for (let z = TZ0 + 5; z < TZ1; z += PIERS.dz) for (const x of PIERS.x) pl.push({ z, m: new THREE.Matrix4().makeTranslation(x, 0, z) });
  const pm = real("wood_textured_concrete", [0.34, 0.33, 0.315], 1.8, { nScale: 1.0, sat: 0.35 });
  chunked(R, cg, pm, pl); chunked(R, kg, pm, pl);
}

// ---------------- the catenary ----------------
function catenary(R: THREE.Object3D) {
  const steel = pbr("#a3a7aa", { rough: 0.6, metal: 0.3 }), dkSteel = pbr("#6f7377", { rough: 0.55, metal: 0.4 });
  const ins = pbr("#5f9c8c", { rough: 0.22, env: 1.3 }), conc = pbr("#a8a49c", { rough: 0.95 });
  const galv = pbr("#cfd3d5", { rough: 0.4, metal: 0.55 });
  /** a sea-green porcelain insulator: a core with sheds, centred at y */
  const insulator = (x: number, y: number, z: number, h: number) => { cyl(F, 0.028, 0.028, h, ins, x, y - h / 2, z, 8); for (let k = 0; k < 4; k++) cyl(F, 0.062, 0.062, 0.022, ins, x, y - h / 2 + (k + 0.5) * (h / 4) - 0.011, z, 12); };
  const T = new THREE.Group(), F = new THREE.Group();
  const YB = YM + 0.62, TOP = YM + 1.3;
  /** an H-beam mast (flanges facing +-x) on a footing */
  const mast = (x: number, y0: number, z: number) => {
    const h = TOP - y0;
    box(T, 0.022, h, 0.3, steel, x - 0.14, y0, z); box(T, 0.022, h, 0.3, steel, x + 0.14, y0, z); box(T, 0.26, h, 0.014, steel, x, y0, z);
    box(T, 0.36, 0.03, 0.36, steel, x, y0, z); box(T, 0.34, 0.02, 0.34, steel, x, TOP, z);
    if (y0 < -1) box(T, 0.6, 0.22, 0.6, conc, x, y0 - 0.06, z);
  };
  /** a cantilever from the mast face at xm to track xt: boom, diagonal brace, messenger hanger with insulator, and
   *  the registration drop with its steady arm holding the contact wire */
  const arm = (xm: number, xt: number, z: number) => {
    const s = Math.sign(xt - xm), d = Math.abs(xt - xm), xe = xt + s * 0.35;
    box(T, Math.abs(xe - xm), 0.12, 0.12, steel, (xe + xm) / 2, YB, z);
    bar(T, V(xm + s * 0.15, YB - 0.95, z), V(xm + s * (0.15 + 0.55 * d), YB, z), 0.035, steel);
    bar(F, V(xt, YB, z), V(xt, YM, z), 0.014, dkSteel, 6); insulator(xt, YM + 0.2, z, 0.3);
    const xr = xt - s * 1.0;
    bar(F, V(xr, YB, z), V(xr, YC + 0.24, z), 0.026, galv, 8); insulator(xr, YB - 0.3, z, 0.34);
    bar(F, V(xr - s * 0.05, YC + 0.3, z), V(xt, YC + 0.02, z), 0.02, galv, 8); bar(F, V(xr, YC + 0.24, z), V(xr + s * 0.45, YC + 0.17, z), 0.024, galv, 8);
  };
  const [xB, xA, xC, xD] = TRACK_X;
  for (const z of MASTS.z) {
    mast(4.08, STN.bed, z); arm(4.08 - 0.15, xA, z); arm(4.08 + 0.15, xC, z);
    mast(21.3, STN.bed, z); arm(21.3 - 0.15, xD, z);
    const canopy = z > STN.canopy0 && z < STN.canopy1, onP0 = z > STN.end && z < STN.pend;
    if (!canopy) { mast(-13.0, onP0 ? 0 : STN.bed, z); arm(-13.0 + 0.15, xB, z); }
    else {
      // under the canopies: a cross beam between the P0 and P1 canopy edges carries track B's wires
      box(T, PLATS[1].x0 + 1 - (PLATS[0].x1 - 1), 0.16, 0.16, steel, xB, STN.roof + 0.02, z);
      insulator(xB, YM + 0.06, z, 0.12);
      const xr = xB - 0.6; bar(F, V(xr, STN.roof + 0.02, z), V(xr, YC + 0.24, z), 0.026, galv, 8); insulator(xr, STN.roof - 0.25, z, 0.3);
      bar(F, V(xr - 0.05, YC + 0.3, z), V(xB, YC + 0.02, z), 0.02, galv, 8);
    }
  }
  bake(T, R); bake(F, R, { cast: false });
  // contact wires and messengers over each track, the length of the line
  const W: THREE.BufferGeometry[] = [];
  for (const tx of TRACK_X) for (const [y, r] of [[YC, 0.0075], [YM, 0.0095]] as const) W.push(new THREE.CylinderGeometry(r, r, L, 6, SEG, true).rotateX(Math.PI / 2).translate(tx, y, ZC));
  const wm = new THREE.Mesh(mergeGeometries(W), pbr("#4a4038", { rough: 0.45, metal: 0.6 })); wm.castShadow = false; R.add(wm);
  // droppers every 5 m (thin, no ink)
  const dg = new THREE.CylinderGeometry(0.004, 0.004, YM - YC, 4).translate(0, (YM + YC) / 2, 0), dl: { z: number; m: THREE.Matrix4 }[] = [];
  for (const tx of TRACK_X) for (let z = TZ0 + 2.5; z < TZ1; z += 5) dl.push({ z, m: new THREE.Matrix4().makeTranslation(tx, 0, z) });
  chunked(R, dg, pbr("#5a524a", { rough: 0.5, metal: 0.5 }), dl, { cast: false, noink: true });
}

// ---------------- small trackside things ----------------
function trackside(R: THREE.Object3D) {
  // the red signal for track C (track A's green one is placed by station.ts), with its white cable box
  signal(R, 9.0, STN.bed, STN.end - 22, 5.6, 2);
  const white = pbr("#e4e3de", { rough: 0.6 }), grey = pbr("#8d9196", { rough: 0.5, metal: 0.4 }), yellow = pbr("#d9b22a", { rough: 0.55 });
  const T = new THREE.Group();
  box(T, 0.5, 0.6, 0.35, white, 9.0, STN.bed, STN.end - 20.6, 0.02);
  // impedance bonds between the rails near the platform ends, transponder boxes (yellow) at the stop positions
  for (const tx of TRACK_X) {
    for (const z of [STN.end - 70, STN.pend + 40]) { box(T, 0.62, 0.2, 0.42, grey, tx, SLEEPER_TOP - 0.02, z + 0.31, 0.02); }
    for (const z of [STN.end + 18, STN.end + 4]) box(T, 0.42, 0.07, 0.3, yellow, tx, SLEEPER_TOP, z + 0.31, 0.015);
  }
  // white cable boxes beside the troughs every 100 m
  for (let z = TZ0 + 60; z < TZ1; z += 100) { box(T, 0.4, 0.45, 0.3, white, 20.95, STN.bed, z, 0.02); }
  bake(T, R);
  // kilometre posts (white, black numerals) on the mast line between A and C, every 100 m
  for (let z = -700, k = 0; z < TZ1; z += 100, k++) {
    const g = new THREE.Group(); g.position.set(3.72, STN.bed, z); R.add(g);
    box(g, 0.1, 0.62, 0.1, white, 0, 0, 0);
    const b = board(g, 0.22, 0.3, signTex(0.22, 0.3, "#f4f3ef", [{ t: `${28 + Math.floor(k / 2)}`, x: 0.5, y: 0.34, size: 0.36, font: "sans-serif" }, { t: k % 2 ? "5" : "0", x: 0.5, y: 0.76, size: 0.3, font: "sans-serif" }]), "#2a2a2a");
    b.position.set(0, 0.48, 0);
  }
}

export function build(R: THREE.Object3D) {
  trackBed(R);
  fence(R);
  viaduct(R);
  catenary(R);
  trackside(R);
}
