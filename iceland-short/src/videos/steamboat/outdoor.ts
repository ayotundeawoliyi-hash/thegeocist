// Rick's outdoor look for the steamboat short: painted textures with real detail (grass with blades and patches,
// a muddy bank, wood grain on every plank) instead of flat colours, river water that mirrors the sky with ripples,
// sun glints and white foam (round the hull, along the shore, a wake), and a sky with a glowing sun disc and glare.
// Canvas-painted in code (tileable) and turned into colour + normal maps by barings/real.tex().
import * as THREE from "three";
import { tex, pbrTex, rng, mesh } from "../barings/real";

type G2 = CanvasRenderingContext2D;
/** draw f at (x, y) and its wrapped copies, so the canvas tiles */
const wrap = (w: number, h: number, x: number, y: number, m: number, f: (x: number, y: number) => void) => {
  for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) { const X = x + dx, Y = y + dy; if (X > -m && X < w + m && Y > -m && Y < h + m) f(X, Y); }
};

// ---------------- grass: a lush mid green, lighter and darker patches, short blade strokes ----------------
export const grassTex = () => tex("sb-grass", 512, 512, (g, w, h, r) => {
  g.fillStyle = "#64a845"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, rad = 40 + r() * 90, c = r() < 0.5 ? "rgba(120,190,80,0.35)" : "rgba(60,120,45,0.32)"; wrap(w, h, x, y, rad, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, rad); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(X - rad, Y - rad, rad * 2, rad * 2); }); }
  g.lineCap = "round";
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = r() * h, L = 6 + r() * 10, a = -Math.PI / 2 + (r() - 0.5) * 0.9, t = r();
    g.strokeStyle = t < 0.33 ? "#4d8f36" : t < 0.66 ? "#7cc254" : "#5aa03e"; g.lineWidth = 1.6 + r() * 1.4;
    wrap(w, h, x, y, 20, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * L * 0.5 + 2, Y + Math.sin(a) * L * 0.5, X + Math.cos(a) * L, Y + Math.sin(a) * L); g.stroke(); });
  }
}, (g, w, h, r) => {
  g.lineCap = "round";
  for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, L = 6 + r() * 10, a = -Math.PI / 2 + (r() - 0.5) * 0.9; g.strokeStyle = `rgba(255,255,255,${0.3 + r() * 0.4})`; g.lineWidth = 2; wrap(w, h, x, y, 20, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); g.stroke(); }); }
}, 3.0, 11);

// ---------------- the river bank: wet brown mud with streaks and a few flat stones ----------------
export const mudTex = () => tex("sb-mud", 512, 512, (g, w, h, r) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9a7a50"); gr.addColorStop(1, "#7a5c3a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h, L = 30 + r() * 80; g.strokeStyle = r() < 0.5 ? "rgba(70,50,30,0.35)" : "rgba(170,140,100,0.3)"; g.lineWidth = 2 + r() * 4; wrap(w, h, x, y, 90, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + L, Y + (r() - 0.5) * 6); g.stroke(); }); }
  for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h, a = 10 + r() * 14, b = a * (0.5 + r() * 0.3); wrap(w, h, x, y, 30, (X, Y) => { g.fillStyle = "#a99c8a"; g.beginPath(); g.ellipse(X, Y, a, b, r() * 3, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.25)"; g.beginPath(); g.ellipse(X - a * 0.25, Y - b * 0.3, a * 0.45, b * 0.3, 0, 0, 7); g.fill(); }); }
}, (g, w, h, r) => {
  for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h, a = 10 + r() * 14; wrap(w, h, x, y, 30, (X, Y) => { g.fillStyle = "#d8d8d8"; g.beginPath(); g.ellipse(X, Y, a, a * 0.6, 0, 0, 7); g.fill(); }); }
}, 2.0, 12);

// ---------------- plank wood: grain lines along the board (texture v), a knot or two ----------------
export const woodTex = () => tex("sb-wood", 128, 1024, (g, w, h, r) => {
  g.fillStyle = "#d2a26a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const x = r() * w, c = r() < 0.5 ? "rgba(140,90,45,0.35)" : "rgba(235,195,140,0.35)"; g.strokeStyle = c; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y * 0.01 + i) * 3, y); g.stroke(); }
  for (let k = 0; k < 2; k++) { const x = 20 + r() * (w - 40), y = 100 + r() * (h - 200); g.fillStyle = "rgba(110,65,30,0.6)"; g.beginPath(); g.ellipse(x, y, 7, 16, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(110,65,30,0.4)"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 14, 34, 0, 0, 7); g.stroke(); }
}, (g, w, h, r) => {
  for (let i = 0; i < 30; i++) { const x = r() * w; g.strokeStyle = `rgba(0,0,0,${0.15 + r() * 0.2})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 2, h); g.stroke(); }
}, 1.5, 13);
const PLANK_TINTS = ["#ffffff", "#f2e2cc", "#e8d4b8", "#fff1dd", "#e2c9a8"];
const plankMats: THREE.Material[] = [];
export const plankMat = (i: number) => {
  if (!plankMats.length) for (const t of PLANK_TINTS) plankMats.push(pbrTex(woodTex(), 1, 1, { tint: t, rough: 0.7, nScale: 0.6 }));
  return plankMats[i % plankMats.length];
};

// ---------------- water: sky mirror with ripples and sun glints ----------------
export const rippleTex = () => tex("sb-ripple", 512, 512, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); }, (g, w, h, r) => {
  g.filter = "blur(2px)";
  for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, a = 10 + r() * 34, b = 2 + r() * 3; g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`; wrap(w, h, x, y, 50, (X, Y) => { g.beginPath(); g.ellipse(X, Y, a, b, (r() - 0.5) * 0.25, 0, 7); g.fill(); }); }
  for (let i = 0; i < 300; i++) { const x = r() * w, y = r() * h, a = 8 + r() * 24, b = 1.5 + r() * 2; g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.3})`; wrap(w, h, x, y, 40, (X, Y) => { g.beginPath(); g.ellipse(X, Y, a, b, (r() - 0.5) * 0.25, 0, 7); g.fill(); }); }
  g.filter = "none";
}, 4.0, 14);
export function water(size = 900) {
  const t = rippleTex();
  const m = new THREE.MeshStandardMaterial({ color: "#2f86a6", roughness: 0.1, metalness: 0.15, normalMap: t.normal ? (() => { const n = t.normal!.clone(); n.repeat.set(size / 7, size / 7); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.needsUpdate = true; return n; })() : null, normalScale: new THREE.Vector2(0.7, 0.7), envMapIntensity: 1.25 });
  const o = mesh(new THREE.PlaneGeometry(size, size, 1, 1), m, false, true); o.rotation.x = -Math.PI / 2; return o;
}
/** foam: soft white streaks with ragged edges on a transparent canvas (shore lines, the hull's ring, the wake) */
export const foamTex = (seed = 1, streaks = 140) => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d")!; const r = rng(seed);
  g.filter = "blur(1.5px)";
  for (let i = 0; i < streaks; i++) { const x = r() * 512, y = 64 + (r() - 0.5) * 70 * r(), a = 10 + r() * 46, b = 2 + r() * 5; g.fillStyle = `rgba(255,255,255,${0.45 + r() * 0.5})`; wrap(512, 128, x, y, 60, (X, Y) => { g.beginPath(); g.ellipse(X, Y, a, b, (r() - 0.5) * 0.3, 0, 7); g.fill(); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
export const foamMat = (t: THREE.Texture, rep = 1, opacity = 0.95) => { const tt = t.clone(); tt.repeat.set(rep, 1); tt.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: tt, transparent: true, opacity, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -1 }); };
/** a strip of foam following a polyline on the water (y fixed), width w */
export function foamStrip(pts: THREE.Vector3[], w: number, m: THREE.Material) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = b.clone().sub(a).setY(0).normalize(), n = new THREE.Vector3(-d.z, 0, d.x);
    if (i > 0) s += pts[i].distanceTo(pts[i - 1]);
    const p0 = pts[i].clone().addScaledVector(n, -w / 2), p1 = pts[i].clone().addScaledVector(n, w / 2);
    pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); uv.push(s / (w * 4), 0, s / (w * 4), 1);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const o = new THREE.Mesh(geo, m); o.renderOrder = 1; return o;
}

// ---------------- sky: gradient + a glowing sun disc with glare (values above 1 feed the bloom) ----------------
export function sunSky(top = "#2f78d2", mid = "#6eaee8", hor = "#d8e8f2", sunCol = "#fff2d0") {
  const m = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, hor: { value: new THREE.Color(hor) }, sunDir: { value: new THREE.Vector3(0, 0.5, -1).normalize() }, sunCol: { value: new THREE.Color(sunCol) }, glare: { value: 1.0 } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 top, mid, hor, sunDir, sunCol; uniform float glare; varying vec3 vP;
      void main(){ vec3 d = normalize(vP); float e = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, e)); c = mix(c, top, smoothstep(0.2, 0.75, e));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        c = mix(c, sunCol, pow(s, 10.0) * 0.28 * glare);            // the warm haze round the sun
        c += sunCol * (pow(s, 90.0) * 0.8 + pow(s, 900.0) * 3.0) * glare;   // the glare
        c += vec3(6.0, 5.6, 4.8) * smoothstep(0.9988, 0.9992, s) * glare;   // the disc
        gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), m); o.renderOrder = -1; o.frustumCulled = false; o.layers.set(3);
  return o;
}
export { pbrTex };
