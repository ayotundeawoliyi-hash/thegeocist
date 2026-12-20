// Detailed small-town buildings for the winter short: Poly Haven photo walls (CC0) with world-scaled UVs, recessed
// storefronts (glass in front of a lit interior), awnings with snow, sign bands, modelled upper windows (frame, sill,
// lintel, reflective glass), cornices, icicles, downpipes, blade signs and wall lamps.
import * as THREE from "three";
import { staticFile } from "remotion";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, fit, LAT } from "../kit";

const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const PH = ["asphalt_02", "asphalt_04", "red_brick_03", "brick_wall_02", "beige_wall_001", "painted_metal_shutter"];
const phBase = new Map<string, THREE.Texture>();
const texAsked = new Set<string>();
/** Queue Poly Haven textures (public/winter/ph/<name>_diff.jpg + _nor_gl.jpg, CC0) for phMat. Call at module load. */
export function needTex(names: string[]) {
  for (const n of names) { if (texAsked.has(n)) continue; texAsked.add(n);
    for (const k of ["diff", "nor_gl"]) PRE.push(new THREE.TextureLoader().loadAsync(staticFile(`winter/ph/${n}_${k}.jpg`)).then((t) => { phBase.set(`${n}_${k}`, t); }).catch(() => undefined)); }
}
needTex(PH);

/** A Poly Haven material; `tile` = metres covered by one texture repeat (use with wbox / world-UV geometry). */
export function phMat(name: string, tile: number, o: { color?: THREE.ColorRepresentation; bright?: number; rough?: number; nscale?: number; env?: number; rx?: number; ry?: number } = {}) {
  const mk = (k: string, srgb: boolean) => { const b = phBase.get(`${name}_${k}`); if (!b) return null; const t = b.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(o.rx ?? 1 / tile, o.ry ?? 1 / tile); t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
  const m = new THREE.MeshStandardMaterial({ map: mk("diff", true), normalMap: mk("nor_gl", false), roughness: o.rough ?? 0.9, envMapIntensity: o.env ?? 0.6 });
  m.color.set(o.color ?? "#ffffff"); if (o.bright) m.color.multiplyScalar(o.bright);
  const n = o.nscale ?? 1; m.normalScale.set(n, n); m.userData.noInk = true; return m;
}

/** Box whose UVs are in metres (so a texture repeat of 1/tile keeps bricks the same size on every face). */
export function wbox(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  return g;
}
const mesh = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, shadow = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o;
};
/** World-UV box with its base at y. */
export const WB = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => mesh(p, wbox(w, h, d), m, x, y + h / 2, z);
const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);

const matCache = new Map<string, THREE.Material>();
const cm = (key: string, f: () => THREE.Material) => { let m = matCache.get(key); if (!m) { m = f(); m.userData.noInk = true; matCache.set(key, m); } return m; };
const paintM = (c: string) => cm("p" + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, envMapIntensity: 0.7 }));
const stoneM = () => cm("stone", () => new THREE.MeshStandardMaterial({ color: "#cfc8bb", roughness: 0.85 }));
const snowM = () => cm("snow", () => new THREE.MeshStandardMaterial({ color: "#f7faff", roughness: 0.8 }));
const metalM = (c = "#6c7178") => cm("m" + c, () => new THREE.MeshStandardMaterial({ color: c, metalness: 0.7, roughness: 0.38 }));
const iceM = () => cm("ice", () => new THREE.MeshPhysicalMaterial({ color: "#e8f3ff", roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.85, envMapIntensity: 1.6 }));
/** Shop glass: dark tint, sky reflections, the lit interior shows through. */
const shopGlass = () => cm("sglass", () => new THREE.MeshPhysicalMaterial({ color: "#1b232b", roughness: 0.03, metalness: 0, transparent: true, opacity: 0.32, envMapIntensity: 2.4, clearcoat: 1, depthWrite: false }));

// ---- canvas textures
function rnd(seed: number) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
const interiorTex = (kind: string, seed: number) => ctex("w_int" + kind + seed, 1024, 512, (g) => {
  const r = rnd(seed + 3), wall = ["#e9dcc4", "#d8e2e6", "#efe3cf", "#cfd6c6"][seed % 4];
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#fff6e4"); gr.addColorStop(0.25, wall); gr.addColorStop(1, "#8b7a66"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  // ceiling lamps
  for (let i = 0; i < 4; i++) { const x = 130 + i * 250; const lg = g.createRadialGradient(x, 30, 4, x, 30, 160); lg.addColorStop(0, "rgba(255,244,210,1)"); lg.addColorStop(1, "rgba(255,244,210,0)"); g.fillStyle = lg; g.fillRect(x - 160, 0, 320, 220); g.fillStyle = "#fffbe8"; g.fillRect(x - 40, 18, 80, 10); }
  // shelves with goods
  const goods = ["#c0392b", "#2c6fb0", "#e0b33a", "#3d8b4f", "#efefe8", "#7a4b8f", "#d9772b"];
  for (let s = 0; s < 4; s++) { const y = 140 + s * 80; g.fillStyle = "#6a4a32"; g.fillRect(40, y + 52, 944, 9);
    for (let x = 50; x < 970;) { const w = 18 + r() * 34, h = 24 + r() * 26; g.fillStyle = goods[Math.floor(r() * goods.length)]; g.fillRect(x, y + 52 - h, w, h); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 3, y + 52 - h + 3, 4, h - 6); x += w + 4 + r() * 8; } }
  if (kind === "DINER" || kind === "BAKERY") { g.fillStyle = "#7d2a22"; g.fillRect(0, 380, 1024, 132); g.fillStyle = "#c8c2b6"; g.fillRect(0, 370, 1024, 16); for (let i = 0; i < 6; i++) { g.fillStyle = "#b8b2a6"; g.fillRect(70 + i * 160, 300, 70, 70); } }
  else { g.fillStyle = "#5b4330"; g.fillRect(600, 330, 330, 182); g.fillStyle = "#806048"; g.fillRect(600, 322, 330, 14); }
  // a customer silhouette
  g.fillStyle = "rgba(40,36,34,0.55)"; const cx = 250 + r() * 400; g.beginPath(); g.arc(cx, 300, 30, 0, Math.PI * 2); g.fill(); g.fillRect(cx - 40, 330, 80, 182);
});
const upperTex = (seed: number) => ctex("w_up" + (seed % 8), 256, 384, (g) => {
  const r = rnd(seed * 7 + 1), lamp = seed % 3 === 0;
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, lamp ? "#5d4a36" : "#3b4550"); gr.addColorStop(1, lamp ? "#2b2119" : "#1a2027"); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
  if (lamp) { const lg = g.createRadialGradient(140, 170, 5, 140, 170, 150); lg.addColorStop(0, "rgba(255,214,150,0.9)"); lg.addColorStop(1, "rgba(255,214,150,0)"); g.fillStyle = lg; g.fillRect(0, 0, 256, 384); }
  const cur = ["#e8e0cf", "#b9443a", "#cfd8dc", "#d9c48a"][seed % 4];
  g.fillStyle = cur; g.fillRect(0, 0, 40 + r() * 30, 384); g.fillRect(256 - 40 - r() * 30, 0, 80, 384);
  if (seed % 2) { g.fillStyle = "#eeeae0"; g.fillRect(0, 0, 256, 60 + r() * 120); for (let y = 8; y < 170; y += 12) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, y, 256, 2); } }
});
const awningTex = (c: string) => ctex("w_awn" + c, 512, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f1ea" : c; g.fillRect(i * 64, 0, 64, 256); } const sh = g.createLinearGradient(0, 0, 0, 256); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.18)"); g.fillStyle = sh; g.fillRect(0, 0, 512, 256); });
const valanceTex = (c: string) => ctex("w_val" + c, 512, 64, (g) => { g.clearRect(0, 0, 512, 64); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f1ea" : c; g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 64, 40); g.arc(i * 64 + 32, 40, 32, 0, Math.PI); g.closePath(); g.fill(); } });
const signBandTex = (name: string, bg: string) => ctex("w_band" + name, 1024, 160, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 160); g.strokeStyle = "#e8d9a8"; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 140);
  g.fillStyle = "#f6efd8"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(0,0,0,0.45)"; g.shadowOffsetY = 4; fit(g, name, 512, 84, 104, 900, LAT, "900");
});
const bladeTex = (name: string, bg: string) => ctex("w_blade" + name, 256, 384, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 256, 384); g.strokeStyle = "#e8d9a8"; g.lineWidth = 10; g.strokeRect(8, 8, 240, 368);
  g.fillStyle = "#f6efd8"; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(128, 192); g.rotate(-Math.PI / 2); fit(g, name, 0, 0, 80, 330, LAT, "900"); g.restore(); });

export type ShopSpec = { name: string; wall: "red_brick_03" | "brick_wall_02" | "beige_wall_001"; wallTint?: string; trim: string; awn: string; band: string; floors: number; blade?: boolean };

/**
 * A two- or three-storey shop. Origin = middle of the street facade at the ground, facade faces local +z,
 * the building runs back to -z. Width w runs along local x.
 */
export function shop(spec: ShopSpec, w: number, d: number, seed: number) {
  const G = new THREE.Group(), r = rnd(seed + 11);
  const GF = 3.7, FL = 3.1, h = GF + FL * (spec.floors - 1) + 0.6;
  const tile = spec.wall === "beige_wall_001" ? 3 : spec.wall === "red_brick_03" ? 1.6 : 2;
  const wall = phMat(spec.wall, tile, { color: spec.wallTint ?? "#ffffff", bright: spec.wall === "beige_wall_001" ? 1.45 : 1, nscale: 1.2 });
  const trim = paintM(spec.trim), dark = paintM("#20262c"), stone = stoneM(), snow = snowM();
  // body: upper storeys flush with the street; ground floor set back 0.45 so the shopfront is a real recess
  WB(G, w, h - GF, d, wall, 0, GF, -d / 2);
  WB(G, w, GF, d - 0.45, wall, 0, 0, -d / 2 - 0.225);
  // ---- shopfront
  const pil = 0.42, door = 1.15, win = (w - 3 * pil - door) / 2;
  for (const x of [-w / 2 + pil / 2, w / 2 - pil / 2]) { box(G, pil, GF, 0.5, trim, x, GF / 2, -0.2); box(G, pil + 0.08, 0.35, 0.56, stone, x, 0.175, -0.2); }
  box(G, pil, GF - 0.9, 0.46, trim, -w / 2 + pil + win + pil / 2 + door + 0.0 + (w - 2 * pil - door - 2 * win - pil) * 0, (GF - 0.9) / 2, -0.22);
  // interior (lit, 0.45 behind the glass) + glass + frames, two windows and a door between them
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * pil, GF - 0.9), new THREE.MeshBasicMaterial({ map: interiorTex(spec.name, seed), color: "#e8e2d6" }));
  inner.position.set(0, (GF - 0.9) / 2 + 0.05, -0.44); inner.userData.noInk = true; G.add(inner);
  const x0 = -w / 2 + pil, wins: [number, number][] = [[x0 + win / 2, win], [w / 2 - pil - win / 2, win]];
  const doorX = x0 + win + door / 2 + pil * 0.0;
  for (const [cx, ww] of wins) {
    box(G, ww, 0.62, 0.3, trim, cx, 0.31, -0.15);                       // stall riser
    box(G, ww, 0.06, 0.36, stone, cx, 0.64, -0.12);                       // sill
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, GF - 1.6), shopGlass()); gl.position.set(cx, 0.67 + (GF - 1.6) / 2, -0.16); gl.renderOrder = 2; gl.userData.noInk = true; G.add(gl);
    for (const s of [-1, 1]) box(G, 0.07, GF - 1.6, 0.12, dark, cx + s * (ww / 2 - 0.035), 0.67 + (GF - 1.6) / 2, -0.15);
    box(G, ww, 0.07, 0.12, dark, cx, GF - 0.93, -0.15); box(G, 0.05, GF - 1.6, 0.08, dark, cx, 0.67 + (GF - 1.6) / 2, -0.15);
    box(G, ww, 0.05, 0.1, dark, cx, GF - 1.35, -0.15);                    // transom bar
  }
  // door: frame, glass panel, kick plate, push bar, step
  const dz = -0.3;
  for (const s of [-1, 1]) box(G, 0.08, 2.45, 0.14, dark, doorX + s * (door / 2 - 0.04), 1.225, dz);
  box(G, door, 0.1, 0.14, dark, doorX, 2.45, dz);
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(door - 0.16, 1.7), shopGlass()); dg.position.set(doorX, 1.45, dz - 0.01); dg.renderOrder = 2; G.add(dg);
  box(G, door - 0.16, 0.5, 0.04, dark, doorX, 0.35, dz); box(G, 0.6, 0.04, 0.04, metalM("#c9b27a"), doorX, 1.05, dz + 0.06);
  box(G, door + 0.3, 0.12, 0.5, stone, doorX, 0.06, -0.1);
  const doorIn = new THREE.Mesh(new THREE.PlaneGeometry(door - 0.16, 2.3), new THREE.MeshBasicMaterial({ color: "#a98d6a" })); doorIn.position.set(doorX, 1.2, -0.44); G.add(doorIn);
  // sign band (fascia) + cornice over the shopfront
  box(G, w, 0.8, 0.22, trim, 0, GF - 0.4 + 0.02, 0.06);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.0, 0.62), new THREE.MeshStandardMaterial({ map: signBandTex(spec.name, spec.band), roughness: 0.5 })); band.position.set(0, GF - 0.38, 0.175); band.userData.noInk = true; G.add(band);
  box(G, w + 0.1, 0.1, 0.36, trim, 0, GF + 0.04, 0.1);
  // awning over the windows, tilted out, with a valance and a snow layer
  const aw = w - 2 * pil - 0.2, aD = 1.35, tilt = 0.42;
  const awn = new THREE.Group(); awn.position.set(0, GF - 0.85, 0.02); awn.rotation.x = tilt; G.add(awn);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(aw, aD), new THREE.MeshStandardMaterial({ map: awningTex(spec.awn), roughness: 0.85, side: THREE.DoubleSide }));
  cloth.rotation.x = -Math.PI / 2; cloth.position.z = aD / 2; cloth.castShadow = true; cloth.receiveShadow = true; cloth.userData.noInk = true; awn.add(cloth);
  const sn = new THREE.Mesh(new THREE.BoxGeometry(aw - 0.1, 0.05, aD * 0.82), snow); sn.position.set(0, 0.03, aD * 0.45); sn.castShadow = true; awn.add(sn);
  const val = new THREE.Mesh(new THREE.PlaneGeometry(aw, 0.28), new THREE.MeshStandardMaterial({ map: valanceTex(spec.awn), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 }));
  val.position.set(0, -0.14, aD); val.rotation.x = -tilt; val.userData.noInk = true; awn.add(val);
  for (const s of [-1, 1]) { const arm = box(awn, 0.03, 0.03, aD, metalM("#3a3d42"), s * aw / 2, -0.02, aD / 2); arm.castShadow = false; }
  // ---- upper storeys: modelled windows
  const nWin = Math.max(2, Math.round(w / 2.7)), ww = 1.05, wh = 1.65, gap = w / nWin;
  for (let f = 1; f < spec.floors; f++) for (let i = 0; i < nWin; i++) {
    const cx = -w / 2 + gap * (i + 0.5), cy = GF + FL * (f - 1) + 0.95 + wh / 2;
    const gm = new THREE.MeshPhysicalMaterial({ map: upperTex(seed * 5 + f * 3 + i), roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.3 });
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), gm); gl.position.set(cx, cy, 0.01); gl.userData.noInk = true; G.add(gl);
    const fd = 0.09, ft = 0.075;
    for (const s of [-1, 1]) box(G, ft, wh + ft, fd, trim, cx + s * (ww / 2 + ft / 2 - 0.01), cy, fd / 2);
    box(G, ww + 2 * ft, ft, fd, trim, cx, cy + wh / 2, fd / 2);
    box(G, 0.04, wh, 0.05, trim, cx, cy, 0.03); box(G, ww, 0.04, 0.05, trim, cx, cy + wh * 0.12, 0.03);   // sash bars
    box(G, ww + 0.36, 0.08, 0.2, stone, cx, cy - wh / 2 - 0.05, 0.1);                                    // sill
    box(G, ww + 0.26, 0.06, 0.15, snow, cx, cy - wh / 2 + 0.02, 0.09);                                  // snow on the sill
    box(G, ww + 0.34, 0.24, 0.07, stone, cx, cy + wh / 2 + 0.17, 0.035);                                 // lintel
    if ((seed + i + f) % 5 === 0) { box(G, 0.62, 0.42, 0.38, paintM("#d7d9db"), cx, cy - wh / 2 + 0.28, 0.24); for (let k = 0; k < 4; k++) box(G, 0.56, 0.015, 0.02, dark, cx, cy - wh / 2 + 0.14 + k * 0.08, 0.44); }   // AC unit
  }
  // string course between storeys
  for (let f = 2; f < spec.floors; f++) box(G, w, 0.14, 0.1, stone, 0, GF + FL * (f - 1) + 0.05, 0.05);
  // cornice (stepped) + parapet + snow cap with a soft overhang
  box(G, w + 0.36, 0.16, 0.42, trim, 0, h - 0.48, 0.15); box(G, w + 0.5, 0.22, 0.56, trim, 0, h - 0.3, 0.2);
  for (let i = 0; i < Math.round(w / 0.7); i++) box(G, 0.12, 0.14, 0.16, trim, -w / 2 + 0.35 + i * 0.7, h - 0.62, 0.06);   // dentils
  box(G, w + 0.56, 0.24, 0.62, snow, 0, h - 0.08, 0.2); WB(G, w, 0.3, d, snow, 0, h - 0.05, -d / 2);
  // icicles under the cornice
  for (let i = 0; i < 40; i++) { const L = 0.08 + Math.pow(r(), 2.2) * 0.55; const ic = new THREE.Mesh(new THREE.ConeGeometry(0.018 + L * 0.03, L, 6), iceM()); ic.rotation.x = Math.PI; ic.position.set(-w / 2 + r() * w, h - 0.41 - L / 2, 0.45 + (r() - 0.5) * 0.04); ic.userData.noInk = true; G.add(ic); }
  for (let i = 0; i < 18; i++) { const L = 0.05 + Math.pow(r(), 2) * 0.3; const ic = new THREE.Mesh(new THREE.ConeGeometry(0.014 + L * 0.03, L, 6), iceM()); ic.rotation.x = Math.PI; ic.position.set(-aw / 2 + r() * aw, GF - 0.85 - Math.sin(tilt) * aD - 0.28 - L / 2, Math.cos(tilt) * aD + 0.02); ic.userData.noInk = true; G.add(ic); }
  // downpipe with brackets at one corner
  const px = (seed % 2 ? 1 : -1) * (w / 2 - 0.12), pipe = metalM("#7d8288");
  mesh(G, new THREE.CylinderGeometry(0.05, 0.05, h - 0.5, 12), pipe, px, (h - 0.5) / 2, 0.12);
  for (let y = 0.8; y < h - 0.6; y += 1.6) box(G, 0.14, 0.04, 0.1, pipe, px, y, 0.08);
  box(G, 0.18, 0.12, 0.42, pipe, px, h - 0.55, 0.3);
  // gooseneck lamps over the sign band
  for (const s of [-0.3, 0.3]) { const lx = s * w; mesh(G, new THREE.CylinderGeometry(0.015, 0.015, 0.5, 8), metalM("#2b2e33"), lx, GF + 0.3, 0.25).rotation.x = 1.1;
    const shade = mesh(G, new THREE.ConeGeometry(0.13, 0.12, 16, 1, true), metalM("#2b2e33"), lx, GF + 0.42, 0.5); shade.rotation.x = 0.3; }
  // blade sign
  if (spec.blade) { const bx = (seed % 2 ? -1 : 1) * (w / 2 - 0.6); box(G, 0.04, 0.04, 0.9, metalM("#2b2e33"), bx, GF + 1.7, 0.45);
    const bl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.95), new THREE.MeshStandardMaterial({ map: bladeTex(spec.name, spec.band), side: THREE.DoubleSide, roughness: 0.5 })); bl.rotation.y = Math.PI / 2; bl.position.set(bx, GF + 1.2, 0.62); bl.castShadow = true; bl.userData.noInk = true; G.add(bl); }
  G.userData.h = h; return mergeByMaterial(G);
}

/** Soft blurred dark blob (contact shadow), lying flat; w along x, d along z. */
const blobTex = () => ctex("w_blob", 256, 256, (g) => { g.clearRect(0, 0, 256, 256); const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.55, "rgba(0,0,0,0.75)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
export function blob(w: number, d: number, opacity: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex(), color: "#000", transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; m.userData.noInk = true; return m;
}

/** Collapse a static group into one mesh per material (a shop has ~250 parts). */
export function mergeByMaterial(G: THREE.Group) {
  G.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.matrixWorld).invert(), by = new Map<THREE.Material, THREE.Mesh[]>();
  G.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !Array.isArray(m.material)) { const a = by.get(m.material) ?? []; a.push(m); by.set(m.material, a); } });
  const out = new THREE.Group(); out.userData = G.userData;
  for (const [mat, list] of by) {
    const geos = list.map((m) => { let g = m.geometry.clone(); if (!g.index) g = g; g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k); return g.index ? g : g; });
    const allIdx = geos.every((g) => g.index), merged = mergeGeometries(allIdx ? geos : geos.map((g) => (g.index ? g.toNonIndexed() : g)));
    if (!merged) { list.forEach((m) => out.add(m)); continue; }
    const o = new THREE.Mesh(merged, mat); o.castShadow = list.some((m) => m.castShadow); o.receiveShadow = true; o.renderOrder = Math.max(...list.map((m) => m.renderOrder)); o.userData.noInk = true; out.add(o);
  }
  return out;
}
