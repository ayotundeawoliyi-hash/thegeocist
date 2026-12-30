// globe set props: the cartoon globe (shaded sphere + data-driven glowing countries, cloud shell, halo), a toy sailing
// ship, a glossy airliner with a see-through window seat, a satellite, and small war-room props.
import * as THREE from "three";
import { B, Bs, cyl, std, mesh, lit, metal, gloss, ctex, fit, LAT, rbox, Batch, sticker, channelTex, panel } from "../kit";
import { globeTex, globeMask, waveTex, cloudTex } from "./globe_paint";

export const GR = 6; // globe radius (m)
/** unit direction of (lon, lat) in globe space (three's SphereGeometry equirect mapping: lon 0 -> +x, 90E -> -z) */
export const ll = (lon: number, lat: number) => { const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180; return new THREE.Vector3(Math.cos(b) * Math.cos(a), Math.sin(b), -Math.cos(b) * Math.sin(a)); };

export type Globe = { g: THREE.Group; spin: THREE.Group; U: Record<string, { value: number | THREE.Texture }>; clouds: THREE.Mesh; halo: THREE.Mesh };
export function makeGlobe(): Globe {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const U: Globe["U"] = { uMask: { value: globeMask() }, uWave: { value: waveTex() }, uThird: { value: 0 }, uRuled: { value: -1 }, uGlow: { value: 1 }, uRim: { value: 0.5 } };
  const mat = new THREE.MeshStandardMaterial({ map: globeTex(), roughness: 0.42, metalness: 0.0, envMapIntensity: 0.9 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uMask; uniform sampler2D uWave; uniform float uThird; uniform float uRuled; uniform float uGlow; uniform float uRim;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec4 mk = texture2D(uMask, vMapUv);
        float isL = smoothstep(0.35, 0.75, mk.r) * smoothstep(0.3, 0.7, mk.a);
        float aT = uThird - mk.g, aR = uRuled - mk.b;
        float lT = isL * smoothstep(0.0, 0.03, aT);
        float lR = isL * step(mk.b, 0.97) * smoothstep(0.0, 0.03, aR);
        float lb = max(lT, lR);
        float fl = max(lT * exp(-max(aT, 0.0) * 9.0), lR * exp(-max(aR, 0.0) * 9.0));
        float ocean = 1.0 - smoothstep(0.2, 0.8, mk.a);
        float wv = texture2D(uWave, vMapUv * vec2(96.0, 48.0)).a;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.98, 1.0), wv * ocean * 0.38);
        vec2 px = vec2(1.6 / 2048.0, 1.6 / 1024.0); float nb = 1.0;
        for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(px.x, 0.0) : i == 1 ? vec2(-px.x, 0.0) : i == 2 ? vec2(0.0, px.y) : vec2(0.0, -px.y); vec4 q = texture2D(uMask, vMapUv + o); nb = min(nb, smoothstep(0.35, 0.75, q.r) * smoothstep(0.3, 0.7, q.a)); }
        float edge = lb * clamp((isL - nb) * 1.6, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.36, 1.0), lb * 0.95);
        vec3 gEm = (vec3(0.0, 0.22, 0.95) * (lb * 0.42 + fl * 1.5) + vec3(0.55, 0.9, 1.0) * edge * 1.4 + vec3(0.6, 0.85, 1.0) * fl * lb * 0.8) * uGlow;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
        totalEmissiveRadiance += gEm + vec3(0.35, 0.62, 1.0) * rim * uRim;`);
  };
  mat.customProgramCacheKey = () => "geoGlobe";
  const s = mesh(new THREE.SphereGeometry(GR, 128, 96), mat, 0, 0, 0, spin); s.userData.ink = 0.0022; s.castShadow = false;
  // cloud shell
  const cm = new THREE.MeshStandardMaterial({ map: cloudTex(), transparent: true, depthWrite: false, roughness: 1, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.18, emissiveMap: cloudTex() });
  const clouds = mesh(new THREE.SphereGeometry(GR * 1.012, 96, 64), cm, 0, 0, 0, spin); clouds.castShadow = false; clouds.receiveShadow = false;
  // halo: camera-facing additive ring glow (oriented in the set update)
  const ht = ctex("geo_halo", 512, 512, (c) => { const gr = c.createRadialGradient(256, 256, 0, 256, 256, 256); const k = 1 / 1.22;
    gr.addColorStop(0, "rgba(90,170,255,0)"); gr.addColorStop(k * 0.96, "rgba(110,190,255,0.0)"); gr.addColorStop(k * 0.995, "rgba(150,215,255,0.95)"); gr.addColorStop(k * 1.06, "rgba(90,170,255,0.35)"); gr.addColorStop(1, "rgba(60,120,255,0)");
    c.fillStyle = gr; c.fillRect(0, 0, 512, 512); });
  const hm = new THREE.MeshBasicMaterial({ map: ht, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.2, 1.2, 1.2) }); hm.userData.noInk = true;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(GR * 2.44, GR * 2.44), hm); halo.userData.noInk = true; halo.renderOrder = 1; g.add(halo);
  return { g, spin, U, clouds, halo };
}

// ---------------------------------------------------------------------------------------------------------------
// toy sailing ship (+x = bow, y up), ~1 unit long before scaling
// ---------------------------------------------------------------------------------------------------------------
const sailTex = () => ctex("geo_sail", 256, 256, (g) => {
  g.fillStyle = "#fbf3dc"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(150,120,80,0.35)"; g.lineWidth = 3; for (let x = 32; x < 256; x += 42) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.fillStyle = "rgba(170,130,80,0.25)"; g.fillRect(0, 0, 256, 14); g.fillRect(0, 242, 256, 14);
});
const sailEmb = () => ctex("geo_sailemb", 256, 256, (g) => {
  g.fillStyle = "#fbf3dc"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(150,120,80,0.35)"; g.lineWidth = 3; for (let x = 32; x < 256; x += 42) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.fillStyle = "#1d4fa8"; g.beginPath(); g.arc(128, 128, 62, 0, 7); g.fill(); g.strokeStyle = "#f2c531"; g.lineWidth = 8; g.stroke();
  g.fillStyle = "#f2c531"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 18 : 42; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill();
});
export const flagTex = () => ctex("geo_flag", 256, 160, (g) => {
  g.fillStyle = "#1d4fa8"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#f4f4f0"; g.fillRect(0, 62, 256, 36); g.fillStyle = "#f2c531"; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 14 : 32; g.lineTo(70 + Math.cos(a) * r, 80 + Math.sin(a) * r); } g.fill();
});
/** a billowing sail: a curved patch (part of a cylinder) facing +x */
const sail = (w: number, h: number, map: THREE.Texture) => { const gg = new THREE.CylinderGeometry(w * 0.9, w * 0.9, h, 12, 1, true, -0.55, 1.1); gg.rotateY(Math.PI / 2); gg.translate(-w * 0.9 * Math.cos(0) + w * 0.18, 0, 0);
  const m = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.9 })); m.castShadow = true; m.userData.noInk = true; return m; };
export function makeShip() {
  const S = new THREE.Group();
  // hull: side profile extruded across, then the bow is pinched and the keel narrowed
  const sh = new THREE.Shape(); sh.moveTo(-0.5, 0.06); sh.lineTo(-0.48, 0.3); sh.lineTo(-0.3, 0.3); sh.lineTo(-0.28, 0.21); sh.lineTo(0.3, 0.2); sh.quadraticCurveTo(0.48, 0.21, 0.56, 0.28); sh.lineTo(0.5, 0.1); sh.quadraticCurveTo(0.42, -0.02, 0.2, -0.04); sh.lineTo(-0.42, -0.04); sh.closePath();
  const hg = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 }); hg.translate(0, 0, -0.15);
  const p = hg.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const bow = THREE.MathUtils.clamp((v.x - 0.12) / 0.44, 0, 1), keel = THREE.MathUtils.clamp((v.y + 0.06) / 0.26, 0, 1);
    v.z *= (1 - bow * bow * 0.88) * (0.45 + 0.55 * Math.sqrt(keel)); p.setXYZ(i, v.x, v.y, v.z); }
  hg.computeVertexNormals();
  const hull = mesh(hg, std("#7a4a26", 0.7), 0, 0, 0, S); hull.userData.ink = 0.003;
  // wales, gunport stripe, cannons, deck, rails, stern castle with windows
  B(S, 0.82, 0.035, 0.335, std("#e0b448", 0.6), -0.02, 0.15, 0, 0.012); B(S, 0.74, 0.04, 0.3, std("#1d1a1a", 0.6), -0.04, 0.095, 0, 0.012);
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const c = cyl(S, 0.012, 0.014, 0.06, std("#222"), -0.3 + i * 0.13, 0.1, s * 0.16); c.rotation.x = Math.PI / 2; }
  Bs(S, 0.74, 0.02, 0.27, std("#c9945a", 0.8), -0.02, 0.2, 0);
  for (const s of [1, -1]) B(S, 0.6, 0.03, 0.015, std("#5a3418"), 0.02, 0.235, s * 0.13, 0.006);
  const sc = Bs(S, 0.2, 0.12, 0.28, std("#7a4a26", 0.7), -0.4, 0.2, 0, 0.02); sc.userData.ink = 0.003;
  B(S, 0.22, 0.025, 0.3, std("#e0b448", 0.6), -0.4, 0.33, 0, 0.008);
  for (let i = 0; i < 3; i++) B(S, 0.008, 0.045, 0.05, lit("#ffd27a", 1.6), -0.505, 0.26, -0.08 + i * 0.08, 0.004);
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) B(S, 0.05, 0.04, 0.008, lit("#ffd27a", 1.4), -0.44 + i * 0.08, 0.27, s * 0.142, 0.004);
  // bowsprit, masts, yards, sails, jib, crow's nest, flags, rigging
  const bs = cyl(S, 0.008, 0.012, 0.32, std("#5a3418"), 0.66, 0.31, 0); bs.rotation.z = -1.25;
  const masts: [number, number][] = [[0.24, 0.72], [-0.04, 0.86], [-0.3, 0.62]];
  const mast = std("#6b4224", 0.8), yard = std("#5a3418", 0.8);
  masts.forEach(([x, h], k) => { cyl(S, 0.01, 0.016, h, mast, x, 0.2 + h / 2, 0);
    const lv = k === 1 ? [[0.42, 0.34, 0.3], [0.68, 0.24, 0.2]] : [[0.38, 0.28, 0.26], [0.6, 0.2, 0.17]];
    lv.forEach(([fy, w, hh], j) => { const y = 0.2 + h * fy; const yd = cyl(S, 0.006, 0.006, w * 1.15, yard, x, y + hh / 2 + 0.01, 0); yd.rotation.x = Math.PI / 2;
      const sl = sail(w, hh, k === 1 && j === 0 ? sailEmb() : sailTex()); sl.position.set(x + 0.025, y, 0); S.add(sl); });
    const nest = cyl(S, 0.03, 0.022, 0.025, std("#5a3418"), x, 0.2 + h * 0.84, 0); nest.userData.ink = 0.002;
  });
  const jib = new THREE.Shape(); jib.moveTo(0, 0); jib.lineTo(0.3, -0.02); jib.lineTo(0.02, 0.42); jib.closePath();
  const jm = new THREE.Mesh(new THREE.ShapeGeometry(jib), new THREE.MeshStandardMaterial({ color: "#fbf3dc", side: THREE.DoubleSide, roughness: 0.9 })); jm.position.set(0.3, 0.3, 0); jm.userData.noInk = true; jm.castShadow = true; S.add(jm);
  // flags: a long pennant on the main mast + the ensign on the stern
  const pen = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.05, 8, 1), new THREE.MeshStandardMaterial({ color: "#1d4fa8", side: THREE.DoubleSide, roughness: 0.8 })); pen.position.set(-0.04 - 0.11, 0.2 + 0.86 + 0.02, 0); pen.userData.noInk = true; S.add(pen);
  const ens = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1, 8, 1), new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.8 })); ens.position.set(-0.6, 0.44, 0); ens.userData.noInk = true; S.add(ens);
  cyl(S, 0.005, 0.005, 0.18, std("#5a3418"), -0.51, 0.4, 0).rotation.z = 0.35;
  const rope = std("#3a2a1a", 0.9), rp = (a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a), m = cyl(S, 0.0022, 0.0022, d.length(), rope, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 4); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.userData.noInk = true; m.castShadow = false; };
  rp(new THREE.Vector3(0.24, 0.92, 0), new THREE.Vector3(0.78, 0.37, 0)); rp(new THREE.Vector3(-0.04, 1.06, 0), new THREE.Vector3(0.24, 0.92, 0)); rp(new THREE.Vector3(-0.04, 1.06, 0), new THREE.Vector3(-0.3, 0.82, 0)); rp(new THREE.Vector3(-0.3, 0.82, 0), new THREE.Vector3(-0.5, 0.33, 0));
  for (const [x, h] of masts) for (const s of [1, -1]) rp(new THREE.Vector3(x, 0.2 + h * 0.8, 0), new THREE.Vector3(x - 0.06, 0.24, s * 0.15));
  S.userData.flags = [pen, ens];
  return S;
}
/** wave the flags (call per frame) */
export const waveFlags = (S: THREE.Object3D, t: number) => { for (const f of S.userData.flags as THREE.Mesh[]) { const p = (f.geometry as THREE.PlaneGeometry).attributes.position as THREE.BufferAttribute;
  if (!f.userData.base) f.userData.base = Float32Array.from(p.array as Float32Array); const b = f.userData.base as Float32Array;
  for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 40 - t * 12) * 0.012 * (x + 0.12) * 6); } p.needsUpdate = true; } };

// ---------------------------------------------------------------------------------------------------------------
// satellite (gold foil body, blue solar wings, dish) with the channel name + a subscribe sticker on a wing
// ---------------------------------------------------------------------------------------------------------------
const solarTex = () => ctex("geo_solar", 256, 128, (g) => { g.fillStyle = "#16307a"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#7fa6ff"; g.lineWidth = 3; for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } for (let y = 0; y <= 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  const gr = g.createLinearGradient(0, 0, 256, 128); gr.addColorStop(0, "rgba(255,255,255,0.25)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); });
export function makeSatellite() {
  const S = new THREE.Group();
  const body = B(S, 0.9, 0.9, 0.9, metal("#d9a93a", 0.35), 0, 0, 0, 0.06); body.userData.ink = 0.004;
  panel(S, 0.8, 0.3, new THREE.MeshBasicMaterial({ map: channelTex("#1d5fbf", "#ffffff") }), 0, 0.1, 0.456);
  for (const s of [1, -1]) { cyl(S, 0.03, 0.03, 0.5, metal("#c9ced6"), s * 0.7, 0, 0).rotation.z = Math.PI / 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 0.85), [std("#9aa3b5"), std("#9aa3b5"), new THREE.MeshStandardMaterial({ map: solarTex(), roughness: 0.35, metalness: 0.3 }), std("#9aa3b5"), new THREE.MeshStandardMaterial({ map: solarTex(), roughness: 0.35, metalness: 0.3 }), std("#9aa3b5")]);
    w.position.set(s * 2.05, 0, 0); w.rotation.x = Math.PI / 2; w.castShadow = true; S.add(w); }
  sticker(S, 0.5, 2.05, 0.0, 0.44);
  const dish = mesh(new THREE.SphereGeometry(0.42, 24, 12, 0, Math.PI * 2, 0, 1.0), std("#f2f2f2", 0.4), 0, 0.62, 0, S); dish.rotation.x = Math.PI; dish.position.y = 0.95; (dish.material as THREE.Material).side = THREE.DoubleSide; dish.userData.noInk = true;
  cyl(S, 0.03, 0.03, 0.4, metal("#c9ced6"), 0, 0.6, 0); mesh(new THREE.SphereGeometry(0.06, 10, 8), lit("#ff3b3b", 2), 0, 0.78, 0, S);
  return S;
}

// ---------------------------------------------------------------------------------------------------------------
// airliner: +x = nose, y up, +z = the plane's right; the camera sees the LEFT side (-z). Fuselage r = 2, length 34.
// One window on the left side (at x = WINX) is a real opening with a cabin + seat behind it for the tourist card.
// ---------------------------------------------------------------------------------------------------------------
export const WINX = 4.4, WINY = 0.62, FR = 2.0;
const PROF: [number, number][] = [[-17, 0.2], [-16.4, 0.55], [-15.2, 0.95], [-13.6, 1.35], [-11.8, 1.7], [-10, 1.92], [-8.5, 2.0]];
for (let x = -7.5; x <= 11.5; x += 1) PROF.push([x, 2.0]);
PROF.push([12.6, 1.98], [13.6, 1.9], [14.5, 1.74], [15.3, 1.5], [16, 1.16], [16.5, 0.78], [16.85, 0.4], [17.0, 0.0]);
const vOf = (x: number) => { for (let i = 1; i < PROF.length; i++) if (x <= PROF[i][0]) { const k = (x - PROF[i - 1][0]) / (PROF[i][0] - PROF[i - 1][0]); return (i - 1 + k) / (PROF.length - 1); } return 1; };
const CW = 1024, CH = 2048;
const uOfY = (y: number, side = -1) => { const a = Math.asin(Math.max(-1, Math.min(1, -y / FR))); const phi = side < 0 ? Math.PI - a : (a + 2 * Math.PI) % (2 * Math.PI); return phi / (Math.PI * 2); };
const liveryTex = (alpha: boolean) => ctex("geo_livery" + (alpha ? "A" : ""), CW, CH, (g) => {
  const X = (u: number) => u * CW, Y = (x: number) => (1 - vOf(x)) * CH;
  g.fillStyle = alpha ? "#ffffff" : "#f7f8fb"; g.fillRect(0, 0, CW, CH);
  if (alpha) { const wy = uOfY(WINY), x0 = X(wy), half = (0.36 / (2 * Math.PI * FR)) * CW; g.fillStyle = "#000"; g.beginPath(); g.roundRect(x0 - half, Y(WINX + 0.25), half * 2, Y(WINX - 0.25) - Y(WINX + 0.25), 30); g.fill(); return; }
  // belly + cheatlines (both sides)
  g.fillStyle = "#16336f"; g.fillRect(X(0.25 - 0.13), 0, X(0.26), CH);
  const band = (y0: number, y1: number, side: number, col: string) => { let a = uOfY(y0, side), b = uOfY(y1, side); if (Math.abs(a - b) > 0.5) { if (a > 0.5) a -= 1; if (b > 0.5) b -= 1; }
    g.fillStyle = col; for (const k of [0, 1]) g.fillRect(X(Math.min(a, b) + k), 0, X(Math.abs(b - a)) + 2, CH); };
  for (const side of [-1, 1]) { band(-0.35, -0.05, side, "#16336f"); band(-0.05, 0.03, side, "#ff8a1f"); }
  // windows
  for (const side of [-1, 1]) { const u = X(uOfY(WINY, side)), half = (0.3 / (2 * Math.PI * FR)) * CW;
    for (let x = -9.6; x <= 11.2; x += 1.1) { if (Math.abs(x - WINX) < 0.3) continue; const y0 = Y(x + 0.22), y1 = Y(x - 0.22);
      g.fillStyle = "#c9ced6"; g.beginPath(); g.roundRect(u - half - 5, y0 - 5, half * 2 + 10, y1 - y0 + 10, 22); g.fill();
      const gr = g.createLinearGradient(u - half, 0, u + half, 0); gr.addColorStop(0, "#1b2a4a"); gr.addColorStop(0.6, "#2f4f86"); gr.addColorStop(1, "#7fa6d8"); g.fillStyle = gr; g.beginPath(); g.roundRect(u - half, y0, half * 2, y1 - y0, 18); g.fill(); } }
  // cockpit windows
  for (const side of [-1, 1]) { const u0 = X(uOfY(0.55, side)), u1 = X(uOfY(1.15, side)); for (const [xa, xb] of [[14.2, 15.0], [15.1, 15.75]]) { g.fillStyle = "#18233d"; g.beginPath(); g.roundRect(Math.min(u0, u1), Y(xb), Math.abs(u1 - u0), Y(xa) - Y(xb), 14); g.fill(); } }
  // doors
  g.strokeStyle = "rgba(60,70,90,0.6)"; g.lineWidth = 4; for (const side of [-1, 1]) for (const x of [12.1, -9.9]) { const u0 = X(uOfY(-0.6, side)), u1 = X(uOfY(1.25, side)); g.beginPath(); g.roundRect(Math.min(u0, u1), Y(x + 0.5), Math.abs(u1 - u0), Y(x - 0.5) - Y(x + 0.5), 20); g.stroke(); }
  // channel name along the crown on the camera side (reads nose -> tail = left -> right on screen)
  { const u = X(uOfY(1.34, -1)); g.save(); g.translate(u, Y(-1.5)); g.rotate(Math.PI / 2); g.fillStyle = "#16336f"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 0, 0, 58, 520, LAT, "900"); g.restore(); }
  { const u = X(uOfY(1.34, 1)); g.save(); g.translate(u, Y(-1.5)); g.rotate(-Math.PI / 2); g.fillStyle = "#16336f"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 0, 0, 58, 520, LAT, "900"); g.restore(); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = "rgba(120,130,150,0.04)"; g.fillRect(Math.random() * 0 + ((i * 97) % CW), (i * 131) % CH, 3, 3); }
});
const logoTex = () => ctex("geo_tail", 512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(256, 256, 170, 0, 7); g.fill(); g.fillStyle = "#2c7be5"; g.beginPath(); g.arc(256, 256, 150, 0, 7); g.fill();
  g.fillStyle = "#5fc24a"; for (const [x, y, rx, ry] of [[200, 200, 70, 50], [300, 300, 60, 70], [320, 180, 40, 30], [190, 320, 35, 25]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.5, 0, 7); g.fill(); }
  g.strokeStyle = "#ff8a1f"; g.lineWidth = 22; g.beginPath(); g.ellipse(256, 256, 230, 80, -0.4, 0, 7); g.stroke(); });
export type Plane = { g: THREE.Group; fans: THREE.Object3D[]; beacons: THREE.Mesh[]; trails: THREE.Mesh[] };
export function makePlane(): Plane {
  const P = new THREE.Group();
  const lg = new THREE.LatheGeometry(PROF.map(([x, r]) => new THREE.Vector2(r, x)), 64); lg.rotateZ(-Math.PI / 2);
  // tail upsweep
  const p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < -8.5) { const k = (-8.5 - x) / 8.5; p.setY(i, p.getY(i) + Math.pow(k, 1.6) * 1.35); } } lg.computeVertexNormals();
  const fm = new THREE.MeshPhysicalMaterial({ map: liveryTex(false), alphaMap: liveryTex(true), alphaTest: 0.5, roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 });
  const fus = mesh(lg, fm, 0, 0, 0, P); fus.userData.ink = 0.0016;
  // cabin behind the open window: back-facing cabin wall, a seat, overhead bins, warm cabin light
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 8, 32, 1, true), new THREE.MeshBasicMaterial({ color: "#e9e2d2", side: THREE.BackSide })); cab.rotation.z = Math.PI / 2; cab.position.x = WINX; cab.userData.noInk = true; P.add(cab);
  const capm = new THREE.MeshBasicMaterial({ color: "#d8d0bf" }); capm.userData.noInk = true; for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), capm); c.position.x = WINX + s * 4; c.rotation.y = -s * Math.PI / 2; P.add(c); }
  const seatM = new THREE.MeshBasicMaterial({ color: "#2b56b8" }); seatM.userData.noInk = true;
  const sb = new THREE.Mesh(rbox(0.25, 1.25, 0.75, 0.1), seatM); sb.position.set(WINX - 0.42, 0.05, -0.95); P.add(sb);
  const hr = new THREE.Mesh(rbox(0.22, 0.3, 0.6, 0.08), new THREE.MeshBasicMaterial({ color: "#f1f1f1" })); hr.position.set(WINX - 0.36, 0.72, -0.95); hr.material.userData.noInk = true; P.add(hr);
  const bin = new THREE.Mesh(rbox(6, 0.5, 0.8, 0.08), new THREE.MeshBasicMaterial({ color: "#f4f1ea" })); bin.position.set(WINX, 1.45, -1.25); (bin.material as THREE.Material).userData.noInk = true; P.add(bin);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(6, 0.05, 0.12), lit("#fff3d6", 1.6)); lamp.position.set(WINX, 1.18, -1.0); P.add(lamp);
  // window frame (grey rounded ring) around the opening
  const fr = new THREE.Shape(); const rr = (s: THREE.Shape | THREE.Path, w: number, h: number, r: number) => { s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); };
  rr(fr, 0.66, 0.86, 0.22); const hole = new THREE.Path(); rr(hole, 0.5, 0.7, 0.16); fr.holes.push(hole);
  const frm = mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), std("#b9c0cc", 0.35), WINX, WINY, -Math.sqrt(FR * FR - WINY * WINY) - 0.02, P);
  frm.rotation.set(0, Math.PI, 0); frm.rotation.x = -Math.asin(WINY / FR) * 0; frm.userData.ink = 0.0015;
  { // tilt the frame to sit on the curved hull
    const n = new THREE.Vector3(0, WINY, -Math.sqrt(FR * FR - WINY * WINY)).normalize(); frm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); frm.position.copy(n.clone().multiplyScalar(FR - 0.03)).setX(WINX); }
  sticker(P, 0.5, WINX - 1.35, 0.15, -1.995, Math.PI);
  // wings (low, swept, dihedral), winglets, engines
  const wing = (s: number) => { const sh = new THREE.Shape(); sh.moveTo(4.2, 0); sh.lineTo(-4.4, 14.6 * s); sh.lineTo(-6.2, 14.6 * s); sh.lineTo(-2.6, 2.2 * s); sh.lineTo(-3.4, 0); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 4 }); g.rotateX(Math.PI / 2); g.translate(0, 0.15, 0);
    const w = mesh(g, gloss("#e9edf3", 0.3), 0, -1.05, 0, P); w.rotation.x = -s * 0.07 * -1; w.userData.ink = 0.0016;
    const wl = new THREE.Shape(); wl.moveTo(0, 0); wl.lineTo(1.3, 0); wl.lineTo(1.9, 2.2); wl.lineTo(1.2, 2.2); wl.closePath();
    const wg = new THREE.ExtrudeGeometry(wl, { depth: 0.12, bevelEnabled: false }); const wm = mesh(wg, gloss("#16336f", 0.3), -6.1, -1.05 + 14.6 * 0.07 + 0.1, 14.5 * s, P); wm.rotation.y = 0; wm.scale.x = -1; wm.position.x = -4.4;
    // nav light
    mesh(new THREE.SphereGeometry(0.16, 12, 8), lit(s < 0 ? "#ff2a2a" : "#22ff6a", 2.6), -5.3, -1.05 + 14.6 * 0.07, 14.75 * s, P);
    // engine
    const ex = 2.2, ez = 5.6 * s, ey = -2.25; const nac = new THREE.LatheGeometry([new THREE.Vector2(0.86, 0), new THREE.Vector2(0.98, 0.4), new THREE.Vector2(1.0, 1.4), new THREE.Vector2(0.9, 2.8), new THREE.Vector2(0.62, 3.6)].map((v) => v), 40); nac.rotateZ(Math.PI / 2);
    const n = mesh(nac, gloss("#dfe4ec", 0.25), ex + 1.6, ey, ez, P); n.userData.ink = 0.0016;
    const lip = mesh(new THREE.TorusGeometry(0.9, 0.09, 10, 40), metal("#d6dbe3", 0.25), ex + 1.62, ey, ez, P); lip.rotation.y = Math.PI / 2;
    const dk = mesh(new THREE.CircleGeometry(0.86, 32), std("#1b1f2a", 0.6), ex + 1.25, ey, ez, P); dk.rotation.y = Math.PI / 2;
    const fan = new THREE.Group(); fan.position.set(ex + 1.3, ey, ez); P.add(fan);
    for (let i = 0; i < 14; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.74, 0.16), metal("#8a93a3", 0.3)); bl.position.set(0, Math.cos((i / 14) * Math.PI * 2) * 0.44, Math.sin((i / 14) * Math.PI * 2) * 0.44); bl.rotation.x = -(i / 14) * Math.PI * 2; bl.rotation.y = 0.5; bl.userData.noInk = true; fan.add(bl); }
    const sp = mesh(new THREE.ConeGeometry(0.26, 0.5, 20), std("#f2f2f2", 0.3), 0.18, 0, 0, fan); sp.rotation.z = -Math.PI / 2; sp.userData.noInk = true;
    const ec = mesh(new THREE.ConeGeometry(0.45, 1.1, 20), metal("#7d8593", 0.35), ex - 2.4, ey, ez, P); ec.rotation.z = Math.PI / 2;
    Bs(P, 2.4, 0.9, 0.22, gloss("#e9edf3", 0.3), ex - 0.3, ey + 0.55, ez, 0.08);
    return fan; };
  const fans = [wing(-1), wing(1)];
  // tail: fin + logo, stabilisers
  const fin = new THREE.Shape(); fin.moveTo(-11.2, 0); fin.lineTo(-15.6, 7.2); fin.lineTo(-17.6, 7.2); fin.lineTo(-17.0, 0); fin.closePath();
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.36, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); fg.translate(0, 0, -0.18);
  const fn = mesh(fg, gloss("#16336f", 0.25), 0, 1.15, 0, P); fn.userData.ink = 0.0016;
  for (const s of [1, -1]) { const lm = new THREE.MeshStandardMaterial({ map: logoTex(), transparent: true, roughness: 0.3 }); const lo = panel(P, 3.6, 3.6, lm, -15.0, 4.6, s * 0.3, s < 0 ? Math.PI : 0); lo.renderOrder = 1; }
  const stab = (s: number) => { const sh = new THREE.Shape(); sh.moveTo(-12.6, 0); sh.lineTo(-15.8, 5.6 * s); sh.lineTo(-17.0, 5.6 * s); sh.lineTo(-16.4, 0); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 2 }); g.rotateX(Math.PI / 2); const m = mesh(g, gloss("#e9edf3", 0.3), 0, 1.5, 0, P); m.userData.ink = 0.0016; };
  stab(1); stab(-1);
  // belly fairing, beacons, strobes
  const bf = mesh(new THREE.SphereGeometry(1, 24, 12), gloss("#16336f", 0.3), 0.4, -1.55, 0, P); bf.scale.set(6.2, 0.7, 1.6);
  const beacons = [mesh(new THREE.SphereGeometry(0.16, 10, 8), lit("#ff2020", 3), 1, 2.02, 0, P), mesh(new THREE.SphereGeometry(0.16, 10, 8), lit("#ff2020", 3), -2, -2.2, 0, P)];
  mesh(new THREE.SphereGeometry(0.12, 10, 8), lit("#ffffff", 3), -17.0, 1.55, 0, P);
  // contrails (fading tubes behind each engine)
  const trails: THREE.Mesh[] = [];
  for (const s of [1, -1]) { const L = 90, tg = new THREE.CylinderGeometry(0.75, 0.32, L, 16, 12, true); tg.rotateZ(Math.PI / 2); tg.translate(-L / 2 - 1.6, 0, 0);
    const cols: number[] = []; const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const k = THREE.MathUtils.clamp(-(tp.getX(i) + 1.6) / L, 0, 1); cols.push(1, 1, 1, 0.55 * Math.pow(1 - k, 1.4) * Math.min(1, k * 10)); }
    tg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 4));
    const tm = new THREE.MeshBasicMaterial({ color: "#fff4ee", vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }); tm.userData.noInk = true;
    const tr = new THREE.Mesh(tg, tm); tr.position.set(0.6, -2.25, 5.6 * s); tr.userData.noInk = true; P.add(tr); trails.push(tr); }
  return { g: P, fans, beacons, trails };
}

// ---------------------------------------------------------------------------------------------------------------
// war-room props
// ---------------------------------------------------------------------------------------------------------------
export const BRASS = () => metal("#d4a64a", 0.32);
/** a candle on a brass holder; returns the flame for flicker */
export function candle(p: THREE.Object3D, x: number, y: number, z: number, h = 0.2) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
  const hd = new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.095, 0.012], [0.05, 0.03], [0.03, 0.08], [0.045, 0.1], [0.05, 0.11], [0, 0.11]].map(([a, b]) => new THREE.Vector2(a, b)), 24);
  mesh(hd, BRASS(), 0, 0, 0, g);
  cyl(g, 0.028, 0.03, h, std("#f6ecd2", 0.6), 0, 0.11 + h / 2, 0);
  for (let i = 0; i < 4; i++) { const d = mesh(new THREE.SphereGeometry(0.009, 8, 6), std("#f6ecd2", 0.6), Math.cos(i * 1.7) * 0.028, 0.11 + h - 0.02 - i * 0.025, Math.sin(i * 1.7) * 0.028, g); d.scale.y = 2.2; d.userData.noInk = true; }
  cyl(g, 0.002, 0.002, 0.02, std("#222"), 0, 0.11 + h + 0.01, 0).userData.noInk = true;
  const fl = mesh(new THREE.SphereGeometry(0.018, 12, 10), lit("#ffcf6a", 3.2), 0, 0.11 + h + 0.035, 0, g); fl.scale.set(1, 2.2, 1); fl.castShadow = false;
  const core = mesh(new THREE.SphereGeometry(0.008, 8, 6), lit("#ffffff", 3.5), 0, 0.11 + h + 0.025, 0, g); core.castShadow = false;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: ctex("geo_glow", 128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,200,110,0.9)"); gr.addColorStop(0.3, "rgba(255,170,80,0.35)"); gr.addColorStop(1, "rgba(255,150,60,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(0, 0.11 + h + 0.035, 0); glow.userData.noInk = true; glow.userData.bill = true; g.add(glow);
  return { fl, glow, g };
}
/** toy soldier batch: little lead figures (coat colour, white belts, shako) on round bases */
export function soldiers(bt: Batch, list: [number, number, number][], coat: string, y: number, hat = "#1b1b22", s = 1) {
  const cm = std(coat, 0.45), wm = std("#f4f1e8", 0.5), sk = std("#f2d7bd", 0.6), hm = std(hat, 0.4), bm = std("#3e6a2e", 0.6), lm = std("#2a2a33", 0.5), gm = metal("#d4a64a", 0.3);
  for (const [x, z, ry] of list) { const k = s;
    bt.add(new THREE.CylinderGeometry(0.03 * k, 0.03 * k, 0.008 * k, 16), bm, x, y + 0.004 * k, z);
    bt.add(new THREE.CylinderGeometry(0.008 * k, 0.009 * k, 0.04 * k, 8), lm, x - 0.009 * k, y + 0.028 * k, z); bt.add(new THREE.CylinderGeometry(0.008 * k, 0.009 * k, 0.04 * k, 8), lm, x + 0.009 * k, y + 0.028 * k, z);
    bt.add(rbox(0.04 * k, 0.05 * k, 0.026 * k, 0.008 * k), cm, x, y + 0.072 * k, z, ry);
    bt.add(new THREE.BoxGeometry(0.008 * k, 0.05 * k, 0.028 * k), wm, x, y + 0.072 * k, z, ry, 0.6); bt.add(new THREE.BoxGeometry(0.008 * k, 0.05 * k, 0.028 * k), wm, x, y + 0.072 * k, z, ry, -0.6);
    bt.add(new THREE.SphereGeometry(0.017 * k, 12, 8), sk, x, y + 0.112 * k, z);
    bt.add(new THREE.CylinderGeometry(0.016 * k, 0.014 * k, 0.03 * k, 12), hm, x, y + 0.138 * k, z); bt.add(new THREE.SphereGeometry(0.005 * k, 6, 4), gm, x, y + 0.156 * k, z);
    bt.add(new THREE.CylinderGeometry(0.003 * k, 0.003 * k, 0.09 * k, 5), lm, x + 0.026 * k, y + 0.1 * k, z, 0, 0.1); }
}
/** a flat arrow token (red lacquer with a gold rim), points +x */
export function arrowToken(col: string) {
  const s = new THREE.Shape(); s.moveTo(-0.11, -0.022); s.lineTo(0.03, -0.022); s.lineTo(0.03, -0.05); s.lineTo(0.11, 0); s.lineTo(0.03, 0.05); s.lineTo(0.03, 0.022); s.lineTo(-0.11, 0.022); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 2 }); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, gloss(col, 0.25)); m.castShadow = true; m.receiveShadow = true; m.userData.ink = 0.0025; return m;
}
export function toyCannon(p: THREE.Object3D, x: number, y: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  const br = cyl(g, 0.012, 0.018, 0.12, metal("#2c2c30", 0.4), 0.02, 0.035, 0); br.rotation.z = Math.PI / 2 - 0.15;
  for (const s of [1, -1]) { const w = cyl(g, 0.026, 0.026, 0.01, std("#6b3d1e"), -0.01, 0.026, s * 0.024, 12); w.rotation.x = Math.PI / 2; }
  Bs(g, 0.08, 0.02, 0.035, std("#7a4a26"), -0.01, 0.012, 0, 0.005);
  return g;
}
export const crateTex = () => ctex("geo_crate", 256, 256, (g) => { g.fillStyle = "#a8743f"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 64) { g.fillStyle = "rgba(60,35,15,0.6)"; g.fillRect(0, y, 256, 3); }
  g.strokeStyle = "#5a3a1e"; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242); g.fillStyle = "rgba(40,25,10,0.85)"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 128, 110, 44, 210, LAT, "900"); fit(g, "MAPS · FRAGILE", 128, 160, 24, 200, LAT, "800"); });
