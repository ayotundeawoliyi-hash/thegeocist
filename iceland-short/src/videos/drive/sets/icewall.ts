// The ice-wall short (medieval): a golden winter afternoon outside a sandstone castle. Look matched to the user's
// reference frame: warm golden key light, soft contrast, no blown whites, packed sand floor, sandstone wall with an
// arched wooden gate, iron straps and ring, hanging banners, ornaments on pillars. The ice wall stands in front of it.
// Preview: ENTRY=src/videos/drive/dev/icewall.tsx PROPS='{}' node scripts/stills.mjs Dev <prefix> <frames> 1
import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { needTex, phMat } from "./winterTown";
import { needPH, ph } from "./phProps";
import { preloadActor, createActor, Actor, ACTOR_STYLE } from "./wactor";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { buildStages, Stages, BX, CX, DZ, shatter, showCrack } from "./icewall_stages";
import { MOUTH } from "./icewallMouth";
ACTOR_STYLE.flatBoots = true; ACTOR_STYLE.sideBoots = true; ACTOR_STYLE.bootScale = 0.86; ACTOR_STYLE.legW = 1.35; ACTOR_STYLE.stance = 1.2;   // 2D side-view boots, thicker leg lines (user notes)

needTex(["sandstone_blocks_08", "baseball_playground", "dark_wooden_planks", "snow_02"]);
needPH(["hatchet", "Barrel_01", "wooden_crate_01", "wooden_bucket_01", "rock_07", "stone_01", "wooden_lantern_01"]);
needTex(["roof_slates_02"]);
const FACES = ["rest", "blink", "talk", "m_angry", "m_smirk", "m_happy", "m_shock", "m_angry_talk", "m_smirk_talk", "m_happy_talk", "m_shock_talk"];
for (const w of ["brute", "soldier1", "soldier2", "lord", "peasant1", "peasant2", "captain"]) preloadActor(w, FACES);
preloadActor("hank", ["rest", "blink", "talk", "m_happy", "m_shock", "m_happy_talk", "m_shock_talk"]);

const A: Record<string, Actor> = {};
let axe: THREE.Object3D, axe2: THREE.Object3D, ST: Stages, MIRROR: THREE.Object3D, SHEEN: THREE.Object3D;
let flyer: THREE.Group | null = null;
let CL: THREE.Group | null = null;
/** cloth that moves in the wind: the mesh, its rest positions, how it is pinned (top edge or left edge) */
const WIND: { m: THREE.Mesh; rest: Float32Array; pin: "top" | "left"; w: number; h: number; ph: number }[] = [];
const FIRE: { mat: THREE.ShaderMaterial; light: THREE.PointLight; sparks: THREE.Sprite[]; base: THREE.Vector3; seed: number }[] = [];
const addWind = (m: THREE.Mesh, pin: "top" | "left", w: number, h: number, ph: number) => {
  WIND.push({ m, rest: Float32Array.from(m.geometry.attributes.position.array as Float32Array), pin, w, h, ph }); };

const FIRE_VS = `varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mv.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * mv; }`;
const FIRE_FS = `uniform float uT; uniform float uSeed; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  void main(){
    float x = (vUv.x - 0.5) * 2.0, y = vUv.y;
    float n = fbm(vec2(x * 2.2 + uSeed, y * 3.0 - uT * 3.4));
    float n2 = fbm(vec2(x * 5.0 - uSeed, y * 7.0 - uT * 6.0));
    float sway = (fbm(vec2(uSeed, uT * 1.3)) - 0.5) * 0.5 * y * y;
    float width = mix(0.62, 0.0, pow(y, 0.75));
    float body = width - abs(x - sway + (n - 0.5) * 0.7 * y) + (n2 - 0.5) * 0.28;
    float a = smoothstep(0.0, 0.18, body) * smoothstep(0.0, 0.06, y);
    float heat = clamp(body * 2.4 + (1.0 - y) * 0.35, 0.0, 1.0);
    vec3 col = mix(vec3(0.78, 0.13, 0.02), vec3(1.0, 0.5, 0.07), smoothstep(0.05, 0.45, heat));
    col = mix(col, vec3(1.0, 0.92, 0.62), smoothstep(0.5, 0.95, heat));
    if (a < 0.02) discard;
    gl_FragColor = vec4(col * 1.7, a);
  }`;
export function fireMat(seed: number) {
  return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uSeed: { value: seed } }, vertexShader: FIRE_VS, fragmentShader: FIRE_FS, transparent: true, depthWrite: false, fog: false });
}
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

/** our banner: deep red wool, double gold border with stitching, a proper heraldic tower (battlements, masonry,
 *  arched door, window), a crown above, diamonds below, swallowtail end. Alpha cuts the tail. */
function bannerTex() {
  return canvasTex(512, 1536, (g) => {
    const W = 512, H = 1536, TAIL = 1300;
    const outline = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(W / 2, TAIL); g.lineTo(0, H); g.closePath(); };
    g.clearRect(0, 0, W, H); outline(); g.save(); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#a81f27"); gr.addColorStop(1, "#8e1820"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.04)"; g.fillRect(r() * W, r() * H, 2, 1 + r() * 3); }   // wool weave
    g.restore();
    // double gold border + stitch line
    const GOLD = "#e3b23c", GOLDD = "#a87a1c";
    outline(); g.lineWidth = 34; g.strokeStyle = GOLD; g.stroke();
    g.save(); g.translate(W / 2, 0); g.scale(0.86, 0.95); g.translate(-W / 2, 40);
    outline(); g.lineWidth = 6; g.strokeStyle = GOLD; g.stroke(); g.restore();
    g.setLineDash([10, 8]); outline(); g.lineWidth = 2; g.strokeStyle = "rgba(255,230,160,0.8)"; g.save(); g.translate(W / 2, 0); g.scale(0.93, 0.975); g.translate(-W / 2, 18); g.stroke(); g.restore(); g.setLineDash([]);
    // crown
    const cx = W / 2; g.fillStyle = GOLD; g.strokeStyle = GOLDD; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx - 80, 250); g.lineTo(cx - 92, 170); g.lineTo(cx - 45, 210); g.lineTo(cx, 150); g.lineTo(cx + 45, 210); g.lineTo(cx + 92, 170); g.lineTo(cx + 80, 250); g.closePath(); g.fill(); g.stroke();
    g.fillRect(cx - 82, 250, 164, 26); g.strokeRect(cx - 82, 250, 164, 26);
    for (const [x, y] of [[cx - 92, 166], [cx, 144], [cx + 92, 166]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = "#2a5fb0"; g.beginPath(); g.arc(cx, 263, 8, 0, 7); g.fill();
    // tower: body, three merlons, masonry, arched door, window
    const tx = cx - 110, ty = 420, tw = 220, th = 330;
    g.fillStyle = GOLD; g.fillRect(tx, ty, tw, th);
    for (let k = 0; k < 3; k++) g.fillRect(tx + k * 85, ty - 60, 50, 62);
    g.fillRect(tx - 18, ty + th - 6, tw + 36, 24);
    g.strokeStyle = GOLDD; g.lineWidth = 4; g.strokeRect(tx, ty, tw, th); for (let k = 0; k < 3; k++) g.strokeRect(tx + k * 85, ty - 60, 50, 62);
    g.lineWidth = 2.5; for (let row = 1; row < 7; row++) { const y = ty + row * (th / 7); g.beginPath(); g.moveTo(tx, y); g.lineTo(tx + tw, y); g.stroke();
      for (let c = (row % 2) * 27; c < tw; c += 55) { g.beginPath(); g.moveTo(tx + c, y); g.lineTo(tx + c, y - th / 7); g.stroke(); } }
    g.fillStyle = "#8e1820"; g.beginPath(); g.moveTo(cx - 42, ty + th); g.lineTo(cx - 42, ty + th - 95); g.arc(cx, ty + th - 95, 42, Math.PI, 0); g.lineTo(cx + 42, ty + th); g.closePath(); g.fill();
    g.strokeStyle = GOLDD; g.lineWidth = 4; g.stroke();
    g.beginPath(); g.moveTo(cx - 16, ty + 120); g.lineTo(cx - 16, ty + 78); g.arc(cx, ty + 78, 16, Math.PI, 0); g.lineTo(cx + 16, ty + 120); g.closePath(); g.fill(); g.stroke();
    // diamonds
    for (const y of [900, 990, 1080]) { g.fillStyle = GOLD; g.beginPath(); g.moveTo(cx, y - 30); g.lineTo(cx + 22, y); g.lineTo(cx, y + 30); g.lineTo(cx - 22, y); g.closePath(); g.fill(); g.strokeStyle = GOLDD; g.lineWidth = 3; g.stroke(); }
  });
}

/** soft round glow for flames */
let _glow: THREE.Texture | null = null;
export function glowTex() { return _glow ??= canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }); }

/** clear blue ice with a few golden straw strands frozen inside */
function iceTex(seed: number) {
  return canvasTex(256, 128, (g) => {
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const gr = g.createLinearGradient(0, 0, 256, 128); gr.addColorStop(0, "#d6f1fb"); gr.addColorStop(1, "#9fd3ea"); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.globalAlpha = 0.5; g.strokeStyle = "#ffffff"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(r() * 256, r() * 128); g.lineTo(r() * 256, r() * 128); g.stroke(); }
    g.globalAlpha = 0.22; g.strokeStyle = "#d8b25a"; g.lineWidth = 1.6;
    for (let i = 0; i < 32; i++) { const x = r() * 256, y = r() * 128, a = r() * Math.PI, l = 10 + r() * 22; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.globalAlpha = 1;
  });
}

/** straw: warm yellow with dark strands (hay bales, the cart) */
export function strawTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#e3bf62"; g.fillRect(0, 0, 256, 256); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 420; i++) { const x = r() * 256, y = r() * 256, a = -0.4 + r() * 0.8, l = 12 + r() * 26; g.strokeStyle = r() < 0.5 ? "#b88a32" : "#f6dc8e"; g.lineWidth = 1.5 + r() * 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  });
}

/** set dressing: corner towers, a keep behind, arrow slits, torches, hay, a straw cart, buckets, ice moulds, rocks, snow patches */
function details(R: THREE.Group, stone: THREE.Material, trim: THREE.Material, snow: THREE.Material, WZ: number, IZ: number) {
  const wood = phMat("dark_wooden_planks", 1.0, { color: "#d49a62", rough: 0.8 });
  const iron = new THREE.MeshStandardMaterial({ color: "#2e2c30", roughness: 0.55, metalness: 0.6 });
  const towerMat = phMat("sandstone_blocks_08", 1, { color: "#ffffff", bright: 1.12, rx: 6.3, ry: 4.5 });
  const roof = phMat("roof_slates_02", 1, { color: "#b0423a", rx: 5, ry: 2 });
  for (const x of [-16.5, 16.5]) {   // round corner towers with cone roofs
    const t = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 9.5, 40), towerMat); t.position.set(x, 4.75, WZ - 0.5); t.castShadow = t.receiveShadow = true; R.add(t);
    const corbel = new THREE.Mesh(new THREE.CylinderGeometry(2.62, 2.5, 0.45, 40), trim); corbel.position.set(x, 9.7, WZ - 0.5); corbel.castShadow = true; R.add(corbel);
    for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2, cb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.2), trim); cb.position.set(x + Math.cos(a) * 2.5, 9.35, WZ - 0.5 + Math.sin(a) * 2.5); cb.rotation.y = -a; R.add(cb); }
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.95, 3.8, 40), roof); c.position.set(x, 9.92 + 1.9, WZ - 0.5); c.castShadow = true; R.add(c);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), iron); spire.position.set(x, 13.9, WZ - 0.5); R.add(spire);
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35, 8, 1), new THREE.MeshStandardMaterial({ color: "#b3262c", side: THREE.DoubleSide, roughness: 0.8 })); pen.position.set(x + 0.36, 14.15, WZ - 0.5); R.add(pen); addWind(pen, "left", 0.7, 0.35, x);
    for (const y of [3.2, 6.2]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.1), new THREE.MeshBasicMaterial({ color: "#2a1c14" })); sl.position.set(x - Math.sign(x) * 0.6, y, WZ + 1.75); R.add(sl); }
  }
  // the keep behind the wall, with a flag
  const keep = new THREE.Mesh(new THREE.BoxGeometry(7, 13, 6), phMat("sandstone_blocks_08", 2.2, { color: "#ffffff", bright: 1.05 })); keep.position.set(-5, 6.5, WZ - 9); keep.castShadow = keep.receiveShadow = true; R.add(keep);
  for (let x = -8.2; x < -1.6; x += 1.3) for (const z of [WZ - 6.2, WZ - 11.8]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.5), stone); m.position.set(x, 13.4, z); R.add(m); }
  for (const [x, y] of [[-6.6, 9.5], [-3.4, 9.5], [-5, 7]] as [number, number][]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 0.1), new THREE.MeshBasicMaterial({ color: "#2a1c14" })); w.position.set(x, y, WZ - 5.97); R.add(w); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), iron); pole.position.set(-5, 15.4, WZ - 9); R.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.0, 24, 8), new THREE.MeshStandardMaterial({ color: "#b3262c", side: THREE.DoubleSide, roughness: 0.8 }));
  { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * Math.sin(p.getX(i) * 3.4)); flag.geometry.computeVertexNormals(); }
  flag.position.set(-4.08, 16.4, WZ - 9); flag.name = "flag"; R.add(flag);
  addWind(flag, "left", 1.8, 1.0, 0.7);
  // a carved stone medallion with the lord's tower crest, above the gate
  { const M = new THREE.Group(); M.position.set(0, 5.25, WZ); R.add(M);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.12, 48), trim); disc.rotation.x = Math.PI / 2; disc.position.z = 0.06; M.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 10, 48), trim); rim.position.z = 0.13; M.add(rim);
    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 48), trim); rim2.position.z = 0.13; M.add(rim2);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), trim); b.position.set(Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0.13); M.add(b); }
    const t = new THREE.Shape(); const W = 0.17, H = 0.3;   // tower silhouette with three merlons and an arched door hole
    t.moveTo(-W, -H); t.lineTo(W, -H); t.lineTo(W, H * 0.55); for (const [a, b] of [[W, H], [W * 0.45, H], [W * 0.45, H * 0.55], [-W * 0.2, H * 0.55], [-W * 0.2, H], [-W * 0.55, H], [-W * 0.55, H * 0.55], [-W, H * 0.55]]) t.lineTo(a, b);
    t.closePath(); const dh = new THREE.Path(); dh.moveTo(-0.06, -H); dh.lineTo(0.06, -H); dh.lineTo(0.06, -H + 0.12); dh.absarc(0, -H + 0.12, 0.06, 0, Math.PI, false); dh.closePath(); t.holes.push(dh);
    const crest = new THREE.Mesh(new THREE.ExtrudeGeometry(t, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), trim); crest.position.z = 0.12; crest.castShadow = true; M.add(crest);
    M.traverse((o) => { (o as THREE.Mesh).castShadow = (o as THREE.Mesh).receiveShadow = true; }); }
  // arrow slits along the curtain wall
  for (let x = -14; x <= 14; x += 2.6) { if (Math.abs(x) < 4.6) continue; const sl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.04), new THREE.MeshBasicMaterial({ color: "#2a1c14" })); sl.position.set(x, 3.2, WZ + 0.02); R.add(sl); }
  // torches by the gate: iron bracket, wooden stick, a flame
  for (const x of [-1.75, 1.75]) {
    const T = new THREE.Group(); T.position.set(x, 2.45, WZ); R.add(T);   // origin on the wall face
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.03), iron); plate.position.set(0, 0, 0.015); T.add(plate);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.26), iron); arm.position.set(0, 0, 0.16); T.add(arm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 20), iron); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0, 0.3); T.add(ring);
    const stay = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.3, 0.025), iron); stay.position.set(0, -0.1, 0.15); stay.rotation.x = -0.95; T.add(stay);
    const tilt = 0.18, L = 0.6, st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, L, 10), wood);
    st.rotation.x = tilt; st.position.set(0, 0.08, 0.3 + Math.sin(tilt) * 0.08); T.add(st);
    const top = new THREE.Vector3(0, 0.08 + Math.cos(tilt) * L / 2, 0.3 + Math.sin(tilt) * (0.08 + L / 2));
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.1, 12), new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.95 })); head.position.copy(top); head.rotation.x = tilt; T.add(head);
    const seed = x > 0 ? 3.7 : 11.2, fire = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), fireMat(seed));
    fire.scale.set(0.34, 0.62, 1); fire.position.copy(top).add(new THREE.Vector3(0, 0.02, 0.02)); fire.renderOrder = 5; fire.frustumCulled = false; T.add(fire);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: "#ff9a40", transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.scale.set(0.8, 0.8, 1); glow.position.copy(top).add(new THREE.Vector3(0, 0.15, 0.05)); T.add(glow);
    const sparks: THREE.Sprite[] = [];
    for (let k = 0; k < 7; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: "#ffc060", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.scale.setScalar(0.035); T.add(sp); sparks.push(sp); }
    const pl = new THREE.PointLight("#ffb060", 1.2, 4, 2); pl.position.set(x, 3.0, WZ + 0.55); R.add(pl);
    FIRE.push({ mat: fire.material as THREE.ShaderMaterial, light: pl, sparks, base: top.clone().add(new THREE.Vector3(0, 0.12, 0.02)), seed });
  }
  // hay bales and a straw cart (the lord's secret, in plain sight)
  const straw = new THREE.MeshStandardMaterial({ map: strawTex(), roughness: 0.95 });
  for (const [x, z, ry] of [[3.6, -1.0, 0.3], [4.6, -1.3, -0.2], [4.1, -1.15, 0.1]] as V3[]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 24), straw); b.rotation.set(0, ry, Math.PI / 2); b.position.set(x, 0.42 + (x === 4.1 ? 0.72 : 0), z); b.castShadow = b.receiveShadow = true; R.add(b);
  }
  const cart = new THREE.Group(); cart.position.set(-5.6, 0, 0.2); cart.rotation.y = Math.PI + 0.35; R.add(cart);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.1), wood); bed.position.y = 0.62; cart.add(bed);
  for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 0.06), wood); side.position.set(0, 0.82, sx * 0.53); cart.add(side); }
  for (const sx of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 24), wood); wh.rotation.x = Math.PI / 2; wh.position.set(0.1, 0.45, sx * 0.62); cart.add(wh);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12), iron); hub.rotation.x = Math.PI / 2; hub.position.copy(wh.position); cart.add(hub); }
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.07), wood); shaft.position.set(1.5, 0.5, 0); shaft.rotation.z = 0.35; cart.add(shaft);
  const heap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 12), straw); heap.scale.set(1.15, 0.45, 0.65); heap.position.set(0, 0.85, 0); cart.add(heap);
  cart.traverse((o) => { (o as THREE.Mesh).castShadow = (o as THREE.Mesh).receiveShadow = true; });
  // wooden buckets and empty ice moulds by the ice wall
  ph(R, "wooden_bucket_01", -2.2, 0, -1.85, { s: 1.4 }); ph(R, "wooden_bucket_01", -1.85, 0, -1.6, { s: 1.4, ry: 1 });
  for (const [x, z] of [[-2.8, -1.5], [-3.3, -0.6]]) { const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = 0.4 * x; R.add(m);
    for (const [px, pz, w, d] of [[0, -0.32, 1.1, 0.06], [0, 0.32, 1.1, 0.06], [-0.52, 0, 0.06, 0.7], [0.52, 0, 0.06, 0.7]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), wood); b.position.set(px, 0.2, pz); b.castShadow = true; m.add(b); } }
  // lanterns, barrels, crates along the wall
  ph(R, "wooden_lantern_01", 2.9, 0, WZ + 0.6, { s: 1.0 }); ph(R, "Barrel_01", -7.2, 0, WZ + 0.8, { s: 0.85 }); ph(R, "Barrel_01", -6.4, 0, WZ + 0.7, { s: 0.85, ry: 1 });
  ph(R, "wooden_crate_01", 7.0, 0, WZ + 0.9, { s: 0.9 }); ph(R, "wooden_crate_01", 7.1, 0.62, WZ + 0.9, { s: 0.7, ry: 0.5 });
  // stones and pebbles on the sand
  for (let i = 0; i < 22; i++) { const x = -9 + ((i * 7.3) % 18), z = -5 + ((i * 3.7) % 7.5); ph(R, i % 3 ? "stone_01" : "rock_07", x, 0, z, { s: i % 3 ? 0.5 + (i % 4) * 0.15 : 0.18, ry: i }); }
}

/** soft cartoon clouds far away: puffy white tops, a flat lavender-shaded underside; they drift to screen-right */
function cloudTex(seed: number) {
  return canvasTex(512, 256, (g) => { let sd = seed * 7919 + 13; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const puffs: [number, number, number][] = []; const n = 5 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { const u = k / (n - 1); puffs.push([90 + u * 330 + (r() - 0.5) * 30, 175 - Math.sin(u * Math.PI) * (40 + r() * 35), 46 + Math.sin(u * Math.PI) * 42 + r() * 16]); }
    g.save(); g.beginPath(); g.rect(0, 0, 512, 196); g.clip();   // flat bottom
    for (const [x, y, rr] of puffs) { const gr = g.createRadialGradient(x - rr * 0.25, y - rr * 0.45, rr * 0.1, x, y, rr);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.6, "#fff8f0"); gr.addColorStop(0.92, "#f3e2e6"); gr.addColorStop(1, "rgba(243,226,230,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); }
    const sh = g.createLinearGradient(0, 120, 0, 196); sh.addColorStop(0, "rgba(206,182,214,0)"); sh.addColorStop(1, "rgba(206,182,214,0.75)");
    g.globalCompositeOperation = "source-atop"; g.fillStyle = sh; g.fillRect(0, 0, 512, 196); g.restore();
  });
}
let SKY: THREE.Mesh | null = null;
const SKY_U = { hor: { value: new THREE.Color("#ffd9a2") }, mid: { value: new THREE.Color("#a6cbf2") }, top: { value: new THREE.Color("#5b98e2") }, sunD: { value: new THREE.Vector3(0, 0.1, -1) }, glow: { value: new THREE.Color("#fff0c8") } };
/** this film's own sky: warm cream at the horizon (= the fog colour, so the far sand melts into it), turning blue fast,
 *  so the narrow vertical frame shows blue sky above the castle instead of a pale band; a soft sun glow low in front */
function skyDome(R: THREE.Group) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY_U,
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 hor; uniform vec3 mid; uniform vec3 top; uniform vec3 glow; uniform vec3 sunD; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float y = d.y;
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.16, y)); c = mix(c, top, smoothstep(0.12, 0.7, y)); if (y < 0.0) c = hor;
        float s = max(0.0, dot(d, normalize(sunD))); c = mix(c, glow, pow(s, 6.0) * 0.45);
        gl_FragColor = vec4(c, 1.0); }` }));
  m.renderOrder = -9; m.frustumCulled = false; m.userData.noInk = true; R.add(m); SKY = m;
}
function clouds(R: THREE.Group) {
  const G = new THREE.Group(); R.add(G); const texs = [0, 1, 2, 3].map(cloudTex);
  for (let i = 0; i < 44; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: texs[i % 4], transparent: true, depthWrite: false, fog: false, opacity: 0.96 }));
    const a = (i / 44) * Math.PI * 2 + (i % 3) * 0.05, d = 300 + (i % 4) * 45, el = 0.045 + ((i * 7) % 5) * 0.03 + (i % 2) * 0.012, s = 38 + ((i * 5) % 4) * 16;
    m.scale.set(s, s, 1); m.position.set(Math.sin(a) * d * Math.cos(el), d * Math.sin(el), Math.cos(a) * d * Math.cos(el)); m.userData.base = m.position.clone(); m.renderOrder = -8; G.add(m);
  }
  return G;
}
const _r = new THREE.Vector3();
/** banners and flags ripple in a gusty breeze; torch fire flickers, sways and throws sparks */
function windAndFire(t: number) {
  const gust = 0.6 + 0.4 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1.3);
  for (const W of WIND) {
    const p = W.m.geometry.attributes.position as THREE.BufferAttribute, R0 = W.rest;
    for (let i = 0; i < p.count; i++) {
      const x = R0[i * 3], y = R0[i * 3 + 1], z = R0[i * 3 + 2];
      if (W.pin === "top") {   // hangs from its rod: free bottom swings, ripples run down the cloth
        const v = 0.5 - y / W.h, u = x / W.w + 0.5, f = v * v;
        const wave = Math.sin(v * 7 - t * 4.2 + W.ph + u * 1.5) * 0.05 * v + Math.sin(u * 9 + v * 4 - t * 5.3 + W.ph) * 0.015 * v;
        p.setXYZ(i, x + Math.sin(t * 1.6 + W.ph) * 0.07 * f * gust, y + Math.abs(Math.sin(t * 1.6 + W.ph)) * 0.02 * f, z + (wave + 0.09 * f) * gust);
      } else {                  // flag on a pole: waves travel out from the pole edge
        const u = x / W.w + 0.5;
        p.setXYZ(i, x - 0.04 * u * u, y + Math.sin(u * 5 - t * 7 + W.ph) * 0.03 * u, Math.sin(u * 6 - t * 8 + W.ph) * 0.16 * u * gust + Math.sin(u * 13 - t * 11 + y * 3) * 0.03 * u);
      }
    }
    p.needsUpdate = true; W.m.geometry.computeVertexNormals();
  }
  for (const F of FIRE) {
    F.mat.uniforms.uT.value = t;
    F.light.intensity = 1.25 * (0.8 + 0.12 * Math.sin(t * 17 + F.seed) + 0.08 * Math.sin(t * 29.3 + F.seed * 2));
    F.sparks.forEach((sp, k) => { const life = 1.1, ph = ((t + k * 0.157 + F.seed) % life) / life;
      const sx = Math.sin(k * 12.9 + F.seed) * 0.05 + Math.sin(t * 3 + k) * 0.03 * ph;
      sp.position.set(F.base.x + sx, F.base.y + 0.1 + ph * 0.6, F.base.z + Math.cos(k * 7.1) * 0.03);
      (sp.material as THREE.SpriteMaterial).opacity = Math.sin(ph * Math.PI) * 0.9; sp.scale.setScalar(0.04 * (1 - ph * 0.6)); });
  }
}
function driftClouds(t: number, cam: THREE.Camera) {
  if (SKY) { cam.getWorldPosition(SKY.position); SKY.parent?.worldToLocal(SKY.position); }
  if (!CL) return; _r.setFromMatrixColumn(cam.matrixWorld, 0); _r.y = 0; _r.normalize();   // the camera's right
  for (const c of CL.children) { c.position.copy(c.userData.base as THREE.Vector3).addScaledVector(_r, t * 6); c.quaternion.copy(cam.quaternion); }
}

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const stone = phMat("sandstone_blocks_08", 2.2, { color: "#ffffff", bright: 1.25, rough: 0.55, env: 0.5 });
  const stoneTrim = phMat("sandstone_blocks_08", 1.2, { color: "#ffffff", bright: 1.35, rough: 0.5, env: 0.5 });
  // floor: packed arena sand
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), sandMat());
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; R.add(floor);
  { const fm = sandMat(); (fm.map as THREE.Texture).repeat.set(14 * 1400 / 120, 14 * 1400 / 120); const far = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), fm);
    far.rotation.x = -Math.PI / 2; far.position.y = -0.015; R.add(far); }
  // pebbles and grit scattered on the sand (a tiled decal of small dots)
  const grit = canvasTex(1024, 1024, (g) => { let sd = 21; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let c = 0; c < 9; c++) { const cx = r() * 1024, cy = r() * 1024, n = 3 + Math.floor(r() * 6);
      for (let i = 0; i < n; i++) { const x = cx + (r() - 0.5) * 160, y = cy + (r() - 0.5) * 50, rr = 2 + r() * 2.5;
        g.fillStyle = "rgba(120,70,26,0.35)"; g.beginPath(); g.ellipse(x + 2, y + 3, rr * 1.3, rr * 0.7, 0, 0, 7); g.fill();
        g.fillStyle = "#b06a2a"; g.beginPath(); g.ellipse(x, y, rr * 1.1, rr * 0.9, r() * 3, 0, 7); g.fill();
        g.fillStyle = "rgba(240,180,110,0.55)"; g.beginPath(); g.ellipse(x - rr * 0.25, y - rr * 0.3, rr * 0.4, rr * 0.25, 0, 0, 7); g.fill(); } } });
  grit.wrapS = grit.wrapT = THREE.RepeatWrapping; grit.repeat.set(14, 14);
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: grit, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
  gp.rotation.x = -Math.PI / 2; gp.position.y = 0.002; gp.receiveShadow = true; R.add(gp);
  // glossy sheen on the sand: broad soft warm highlights (additive), like polished arena sand catching the sun
  const sheenT = canvasTex(512, 512, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512);
    for (const [x, y, r, k] of [[256, 300, 230, 0.9], [150, 220, 140, 0.55], [380, 380, 160, 0.6], [300, 140, 120, 0.4]] as const) {
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,236,196,${k})`); gr.addColorStop(0.55, `rgba(255,220,160,${k * 0.35})`); gr.addColorStop(1, "rgba(255,210,150,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 512, 512); } });
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshBasicMaterial({ map: sheenT, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 }));
  sheen.rotation.x = -Math.PI / 2; sheen.position.set(0, 0.003, 0.5); R.add(sheen);
  // polished sand: a soft, low-resolution mirror of the scene laid over the sand at low opacity, so men, wall and
  // torches show as a gentle glossy reflection (fades out toward the wall)
  const RS = { ...Reflector.ReflectorShader, fragmentShader: Reflector.ReflectorShader.fragmentShader
    .replace("gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );", "float fade = smoothstep(0.0, 0.55, vUv.w > 0.0 ? 1.0 - vUv.y / vUv.w : 0.0) * 0.6 + 0.4; gl_FragColor = vec4( base.rgb * vec3(1.0, 0.82, 0.6), 0.12 * fade );") };
  const mirror = new Reflector(new THREE.PlaneGeometry(40, 40), { textureWidth: 300, textureHeight: 540, color: 0xffffff, shader: RS });
  (mirror.material as THREE.ShaderMaterial).transparent = true; (mirror.material as THREE.ShaderMaterial).depthWrite = false;
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, 0.0035, 0); mirror.renderOrder = 2; R.add(mirror); MIRROR = mirror; SHEEN = sheen;
  // castle wall with an arched gate (opening 2 m wide, 3 m tall), 1 m thick, front face at z = -6
  const WZ = -6, GW = 1.0, GH = 2.0;
  const sh = new THREE.Shape(); sh.moveTo(-16, 0); sh.lineTo(16, 0); sh.lineTo(16, 6.2); sh.lineTo(-16, 6.2); sh.closePath();
  const hole = new THREE.Path(); hole.moveTo(-GW, 0.01); hole.lineTo(-GW, GH); hole.absarc(0, GH, GW, Math.PI, 0, true); hole.lineTo(GW, 0.01); hole.closePath(); sh.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 24 }), stone);
  wall.position.z = WZ - 1; wall.castShadow = wall.receiveShadow = true; R.add(wall);
  // the arch band (voussoirs) standing proud of the wall
  const ring = new THREE.Shape(); ring.moveTo(-GW - 0.32, 0); ring.lineTo(-GW - 0.32, GH); ring.absarc(0, GH, GW + 0.32, Math.PI, 0, true); ring.lineTo(GW + 0.32, 0); ring.lineTo(GW, 0);
  ring.lineTo(GW, GH); ring.absarc(0, GH, GW, 0, Math.PI, false); ring.lineTo(-GW, 0); ring.closePath();
  const band = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 24 }), stoneTrim);
  band.position.z = WZ; band.castShadow = band.receiveShadow = true; R.add(band);
  // battlements and a string course
  for (let x = -15.6; x < 16; x += 1.3) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.8, 1.0), stone); m.position.set(x, 6.6, WZ - 0.5); m.castShadow = true; R.add(m); }
  const course = new THREE.Mesh(new THREE.BoxGeometry(32, 0.22, 0.18), stoneTrim); course.position.set(0, 4.3, WZ + 0.05); R.add(course);
  // a machicolated parapet: the battlements sit on a corbelled ledge that juts out, with dark drop-holes between corbels
  { const ledge = new THREE.Mesh(new THREE.BoxGeometry(32, 0.28, 0.5), stoneTrim); ledge.position.set(0, 6.06, WZ + 0.05); ledge.castShadow = ledge.receiveShadow = true; R.add(ledge);
    const holeM = new THREE.MeshBasicMaterial({ color: "#2a1c16" });
    for (let x = -15.6; x < 16; x += 0.65) { const cb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.42), stoneTrim); cb.position.set(x, 5.75, WZ + 0.06); cb.castShadow = true; R.add(cb);
      const hl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), holeM); hl.position.set(x + 0.325, 5.84, WZ + 0.002); R.add(hl); } }
  // grime: rain streaks under the ledge and a dusty band of sand splashed up along the foot of the wall
  { const gT = canvasTex(1024, 256, (g) => { let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      const foot = g.createLinearGradient(0, 256, 0, 150); foot.addColorStop(0, "rgba(150,92,40,0.55)"); foot.addColorStop(1, "rgba(150,92,40,0)"); g.fillStyle = foot; g.fillRect(0, 0, 1024, 256);
      for (let i = 0; i < 26; i++) { const x = r() * 1024, w = 6 + r() * 18, h = 30 + r() * 90; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(70,50,40,0.28)"); gr.addColorStop(1, "rgba(70,50,40,0)");
        g.fillStyle = gr; g.fillRect(x, 0, w, h); } });
    const foot = new THREE.Mesh(new THREE.PlaneGeometry(32, 1.4), new THREE.MeshStandardMaterial({ map: gT, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    (foot.material as THREE.MeshStandardMaterial).map!.repeat.set(1, 1); foot.position.set(0, 0.7, WZ + 0.004); foot.receiveShadow = true; R.add(foot);
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(32, 2.2), new THREE.MeshStandardMaterial({ map: gT, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    (streak.material as THREE.MeshStandardMaterial).map = gT.clone(); const st = (streak.material as THREE.MeshStandardMaterial).map!; st.repeat.set(1, -0.55); st.offset.set(0.3, 0.55); st.wrapT = THREE.RepeatWrapping; st.needsUpdate = true;
    streak.position.set(0, 4.5, WZ + 0.004); R.add(streak); }
  // painted heraldic shields hung along the wall between the banners and the towers
  { const shT = canvasTex(256, 300, (g) => { const path = () => { g.beginPath(); g.moveTo(20, 20); g.lineTo(236, 20); g.lineTo(236, 140); g.quadraticCurveTo(230, 240, 128, 285); g.quadraticCurveTo(26, 240, 20, 140); g.closePath(); };
      g.save(); path(); g.clip(); g.fillStyle = "#2f4f8f"; g.fillRect(0, 0, 256, 300); g.fillStyle = "#e9c15a"; g.fillRect(108, 0, 40, 300); g.fillRect(0, 110, 256, 40);
      const sh = g.createLinearGradient(0, 0, 256, 300); sh.addColorStop(0, "rgba(255,255,255,0.25)"); sh.addColorStop(1, "rgba(0,0,0,0.3)"); g.fillStyle = sh; g.fillRect(0, 0, 256, 300); g.restore();
      g.lineWidth = 14; g.strokeStyle = "#c9a04a"; path(); g.stroke(); g.lineWidth = 4; g.strokeStyle = "#1d1823"; path(); g.stroke(); });
    for (const x of [-6.6, -9.8, 6.6, 9.8]) { const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.0), new THREE.MeshStandardMaterial({ map: shT, alphaTest: 0.5, roughness: 0.5, metalness: 0.1 }));
      s2.position.set(x, 3.4, WZ + 0.05); s2.castShadow = true; R.add(s2); } }
  // the gate: two plank leaves, iron straps with rivets, a brass ring
  const planks = phMat("dark_wooden_planks", 1.0, { color: "#c78a55", rough: 0.85 });
  const iron = new THREE.MeshStandardMaterial({ color: "#2e2c30", roughness: 0.55, metalness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: "#d9a53a", roughness: 0.35, metalness: 0.9 });
  const ds = new THREE.Shape(); ds.moveTo(-GW, 0); ds.lineTo(GW, 0); ds.lineTo(GW, GH); ds.absarc(0, GH, GW, 0, Math.PI, false); ds.closePath();
  const door = new THREE.Mesh(new THREE.ExtrudeGeometry(ds, { depth: 0.1, bevelEnabled: false, curveSegments: 24 }), planks);
  door.position.z = WZ - 0.5; door.receiveShadow = true; R.add(door);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.04, GH + GW - 0.05, 0.02), iron); seam.position.set(0, (GH + GW) / 2, WZ - 0.39); R.add(seam);
  for (const y of [0.45, 1.4, 2.35]) for (const s of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.03), iron); strap.position.set(s * 0.5, y, WZ - 0.38); strap.castShadow = true; R.add(strap);
    const hinge = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 20), iron); hinge.position.set(s * 0.93, y, WZ - 0.37); R.add(hinge);
    for (let k = 0; k < 4; k++) { const rv = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), iron); rv.position.set(s * (0.16 + k * 0.2), y, WZ - 0.36); R.add(rv); }
  }
  const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 10, 28), brass); knocker.position.set(0.3, 1.1, WZ - 0.35); R.add(knocker);
  // banners either side of the gate, on iron poles
  const bt = bannerTex();
  const gold = new THREE.MeshStandardMaterial({ color: "#d9a53a", roughness: 0.35, metalness: 0.85 });
  for (const x of [-3.6, 3.6]) {
    const BWd = 1.15, BHt = 3.45, BZ = WZ + 0.26;   // in front of the string course (front face at WZ + 0.14)
    const geo = new THREE.PlaneGeometry(BWd, BHt, 24, 40), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / BWd + 0.5, v = 0.5 - p.getY(i) / BHt;   // v: 0 top -> 1 bottom
      p.setZ(i, 0.035 * Math.sin(u * Math.PI * 5 + x) * (0.3 + v) + 0.05 * v * v * Math.sin(x)); }   // soft vertical folds, growing toward the hem
    geo.computeVertexNormals();
    const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bt, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.88 }));
    b.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bt, alphaTest: 0.5 });
    b.position.set(x, 5.55 - BHt / 2, BZ); b.castShadow = true; R.add(b);
    addWind(b, "top", BWd, BHt, x);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 12), iron); rod.rotation.z = Math.PI / 2; rod.position.set(x, 5.58, BZ + 0.01); rod.castShadow = true; R.add(rod);
    for (const sx of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), gold); fin.position.set(x + sx * 0.72, 5.58, BZ + 0.01); R.add(fin);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 10), gold); tip.rotation.z = -sx * Math.PI / 2; tip.position.set(x + sx * 0.8, 5.58, BZ + 0.01); R.add(tip);
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), iron); br.position.set(x + sx * 0.5, 5.58, WZ + 0.13); br.castShadow = true; R.add(br);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.02), iron); plate.position.set(x + sx * 0.5, 5.58, WZ + 0.01); R.add(plate);
    }
    // gold tassels at the two tail points
    for (const sx of [-1, 1]) { const tx = x + sx * (BWd / 2 - 0.02), ty = 5.55 - BHt - 0.02;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6), gold); cord.position.set(tx, ty - 0.02, BZ + 0.03); R.add(cord);
      const ts = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 12), gold); ts.position.set(tx, ty - 0.13, BZ + 0.03); ts.castShadow = true; R.add(ts);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), gold); knot.position.set(tx, ty - 0.06, BZ + 0.03); R.add(knot); }
  }
  // pillars with urns flanking the gate
  for (const x of [-2.1, 2.1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.7, 0.62), stoneTrim); pil.position.set(x, 0.85, WZ + 0.45); pil.castShadow = pil.receiveShadow = true; R.add(pil);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.78), stoneTrim); cap.position.set(x, 1.77, WZ + 0.45); cap.castShadow = true; R.add(cap);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.12, 24), stoneTrim); plinth.position.set(x, 1.9, WZ + 0.45); plinth.castShadow = true; R.add(plinth);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.14, 20), stoneTrim); neck.position.set(x, 2.03, WZ + 0.45); R.add(neck);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 18), stoneTrim); ball.position.set(x, 2.27, WZ + 0.45); ball.castShadow = true; R.add(ball);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), stoneTrim); knob.position.set(x, 2.5, WZ + 0.45); R.add(knob);
  }
  ph(R, "Barrel_01", -5.4, 0, WZ + 0.7, { s: 0.85 }); ph(R, "wooden_crate_01", 5.2, 0, WZ + 0.8, { s: 0.9, ry: 0.4 });
  // snow drifts along the foot of the wall and caps on the battlements: winter, warmed by the low sun
  const snow = phMat("snow_02", 2.0, { color: "#fff4e4", rough: 0.95 });
  for (let i = 0; i < 9; i++) { const x = -14 + i * 3.4 + (i % 2) * 0.7; if (Math.abs(x) < 1.6) continue;
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), snow); d.scale.set(1.4 + (i % 3) * 0.4, 0.22, 0.6); d.position.set(x, 0, WZ + 0.35); d.receiveShadow = true; R.add(d); }
  for (let x = -15.6; x < 16; x += 1.3) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 1.04), snow); c.position.set(x, 7.03, WZ - 0.5); R.add(c); }
  // the ice wall: stacked blocks of blue ice with straw frozen inside, a snow lip on top
  const ice = [0, 1, 2].map((k) => new THREE.MeshPhysicalMaterial({ map: iceTex(17 + k * 31), roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.8,
    emissive: new THREE.Color("#4a9ccc"), emissiveIntensity: 0.12 }));
  const IZ = -2.6, BW = 1.05, BH = 0.42;
  for (let row = 0; row < 4; row++) for (let i = -9; i <= 9; i++) {
    const x = i * BW + (row % 2) * BW / 2 + Math.sin(i * 3.1 + row) * 0.03;
    const blk = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.04, BH - 0.03, 0.7), ice[(i + row + 9) % 3]);
    blk.position.set(x, BH / 2 + row * BH, IZ + Math.sin(i * 1.7 + row * 2) * 0.02); blk.rotation.y = Math.sin(i * 2.3 + row) * 0.012; blk.castShadow = blk.receiveShadow = true; R.add(blk);
  }
  const lip = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.06, 0.74), snow); lip.position.set(0, 4 * BH + 0.03, IZ); R.add(lip);
  // a hidden step behind the ice wall for the lord and the peasant to stand on
  const step = new THREE.Mesh(new THREE.BoxGeometry(6, 1.3, 1.2), new THREE.MeshStandardMaterial({ color: "#8a6a48" })); step.position.set(0, 0.65, IZ - 1.1); R.add(step);
  details(R, stone, stoneTrim, snow, WZ, IZ);
  CL = clouds(R); skyDome(R);
  // cast
  for (const w of ["brute", "soldier1", "soldier2", "lord", "peasant1", "peasant2", "captain", "hank"]) A[w] = createActor(w);
  ST = buildStages(R, ice);
  for (const a of Object.values(A)) R.add(a);
  axe = ph(new THREE.Group(), "hatchet", 0, 0, 0, { s: 2.0, rx: Math.PI }); A.brute.socket("left").add(axe);
  axe2 = ph(new THREE.Group(), "hatchet", 0, 0, 0, { s: 2.0, rx: Math.PI }); A.soldier2.socket("right").add(axe2);
  return R;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// ---- story timeline (s), from the voice take (icewall-short/voice): one entry per shot, in order ----
export const T = { throw: 0, push: 1.85, swing: 3.15, ram: 4.95, fire: 6.4, lord: 7.95, river: 10.4, spy: 12.95, baron: 15.0, build: 17.7, whoa: 21.95, slide: 23.1,
  night: 25.0, block: 26.1, hit: 26.85, farmer: 28.0, farmtalk: 32.6, march: 35.7, dare: 40.4, toss: 42.3, smash: 43.55, why: 45.6, plain: 48.9, straw: 52.1, lab: 54.2, end: 58.6 };
export const ICEWALL_END = 61.4;
const TALK: Record<string, [number, number][]> = { captain: [[15.1, 17.6], [40.65, 42.21]], soldier1: [[22.06, 23.03]], peasant1: [[33.07, 35.67]] };
const ORDER = Object.entries(T).sort((a, b) => a[1] - b[1]);
export const shotAt = (t: number) => { let k = ORDER[0][0]; for (const [n, a] of ORDER) if (t >= a) k = n; return k as keyof typeof T; };
/** a point in an actor's own frame: r to his right, up, f in front (heading h: facing = (sin h, 0, cos h)) */
const L = (a: THREE.Object3D, h: number, r: number, up: number, f: number) => v(a.position.x - Math.cos(h) * r + Math.sin(h) * f, a.position.y + up, a.position.z + Math.sin(h) * r + Math.cos(h) * f);
const cl01 = (x: number) => Math.min(1, Math.max(0, x));
const sst = (a: number, b: number, x: number) => { const k = cl01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const park = (a: Actor) => { a.position.set(0, 0, 900); a.pose = {}; };   // far beyond the fog (y stays 0: a walk keeps the y it starts from)
/** the walk's distance along a straight route at time t (same trapezoid profile as Actor.walk) */
function walkS(len: number, v0: number, ramp: number, tau: number) {
  const Tt = len / v0 + ramp; tau = Math.min(Math.max(tau, 0), Tt);
  if (len / v0 < ramp) { const k = tau / Tt; return len * k * k * (3 - 2 * k); }
  if (tau < ramp) return (v0 / (2 * ramp)) * tau * tau;
  if (tau > Tt - ramp) { const d = Tt - tau; return len - (v0 / (2 * ramp)) * d * d; }
  return v0 * (tau - ramp / 2);
}
const hold = (obj: THREE.Object3D, a: Actor, side: "left" | "right") => { if (obj.parent !== a.socket(side)) { a.socket(side).add(obj); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); } };

/** an overhead axe chop at a target, looping with period P from t0: wind up, strike, bounce back off the ice.
 *  The axe swings in the actor's facing plane: handle angle th from the facing direction up (rad); the head sits AX
 *  along the handle from the fist and the blade edge leads the swing (perpendicular to the handle, in the swing plane).
 *  Hatchet in the socket: head opposite the fingers (aim), blade opposite the palm, so aim = -handle, palm = -edge. */
function chop(a: Actor, h: number, tgt: THREE.Vector3, lt: number, P: number, side: "right" | "left" = "right") {
  const ph = ((lt % P) + P) % P / P, AX = 0.42;
  const f = v(Math.sin(h), 0, Math.cos(h)), up = v(0, 1, 0), rt = v(-Math.cos(h), 0, Math.sin(h)).multiplyScalar(side === "right" ? 1 : -1);
  const H = (th: number) => f.clone().multiplyScalar(Math.cos(th)).addScaledVector(up, Math.sin(th));
  const E = (th: number) => f.clone().multiplyScalar(Math.sin(th)).addScaledVector(up, -Math.cos(th));
  const b = a.position, TH_UP = 2.35, TH_BACK = 2.75, TH_HIT = 0.62, TH_BOUNCE = 1.55;
  const hUp = b.clone().addScaledVector(up, 1.18).addScaledVector(f, 0.02).addScaledVector(rt, 0.13);
  const hBack = b.clone().addScaledVector(up, 1.1).addScaledVector(f, -0.1).addScaledVector(rt, 0.15);
  const hHit = tgt.clone().addScaledVector(H(TH_HIT), -AX), hBounce = hHit.clone().lerp(hBack, 0.45).addScaledVector(up, 0.08);
  let p: THREE.Vector3, th: number, bend = 0, face = "m_angry";
  if (ph < 0.45) { const k = sst(0.2, 0.45, ph); p = hUp.clone().lerp(hBack, k); th = TH_UP + (TH_BACK - TH_UP) * k; bend = -0.06 - 0.08 * k; }
  else if (ph < 0.58) { const k = sst(0.45, 0.58, ph); p = hBack.clone().lerp(hHit, k); th = TH_BACK + (TH_HIT - TH_BACK) * k; bend = -0.14 + 0.36 * k; }
  else if (ph < 0.78) { const k = sst(0.58, 0.78, ph); p = hHit.clone().lerp(hBounce, k); th = TH_HIT + (TH_BOUNCE - TH_HIT) * k; bend = 0.22 - 0.3 * k; face = "m_shock"; }
  else { const k = sst(0.78, 1, ph); p = hBounce.clone().lerp(hUp, k); th = TH_BOUNCE + (TH_UP - TH_BOUNCE) * k; bend = -0.08 + 0.02 * k; face = ph < 0.9 ? "m_shock" : "m_angry"; }
  return { goal: { at: p, hand: { grip: 0.016 } as const, aim: H(th).negate(), palm: E(th).negate() }, bend, face, hit: ph >= 0.56 && ph < 0.6 };
}

function animate(t: number, cam: THREE.Camera) {
  for (const a of Object.values(A)) { a.pose = {}; a.clearWalk(); park(a); }
  const S = shotAt(t), lt = t - T[S];
  // extra blinks on top of the rig's own (every ~3.3 s): true forces the eyes shut, undefined leaves the rig's auto blink on
  const blink = (seed: number) => (((t * 0.83 + seed * 1.37) % 2.9) < 0.12 ? true : undefined) as boolean | undefined;
  // while a man's line plays, his mouth follows the loudness of the voice track (0 shut, 1 half, 2 open)
  const talk = (who: string): number | false => (TALK[who] ?? []).some(([a, b]) => t >= a && t < b) ? Number(MOUTH[Math.round(t * 30)] ?? 0) : false;
  // defaults: props at rest
  ST.halves.forEach((hh) => { hh.position.set(0, 0, 0); hh.rotation.set(0, 0, 0); }); ST.ram.position.set(0, -40, 400);
  ST.torch.position.set(0, -40, 400); ST.drip.position.set(0, -40, 400); ST.rock.position.set(0, -40, 400); ST.moon.visible = S === "night";
  ST.hammer.parent?.remove(ST.hammer); ST.handStraw.parent?.remove(ST.handStraw);
  showCrack(ST.bigCrack, 0); showCrack(ST.bigCrack2, 0); showCrack(ST.plainCrack, 0); showCrack(ST.strawCrack, 0);
  ST.bigBlock.position.set(4.6, 0.65, 0.6);
  // the panels: out in the field until the march, then at the gate; they break at the rock
  const HIT = 43.58, march = cl01((t - 35.75) / 3.1), mz = 1.0 + (1 - sst(0, 1, march)) * 7.5;
  ST.PANELS.forEach((P, k) => { P.P.position.z = t < T.march ? 40 : mz; shatter(P.S, P.pane, t - (HIT + [0.07, 0, 0.13][k])); });
  ST.BUCKETS.forEach((G, i) => { (G.userData.tuft as THREE.Object3D).visible = t >= 28.6 + i * 1.1 || t >= T.farmtalk; });
  if (S !== "throw" && S !== "push") hold(axe, A.brute, "right");
  hold(axe2, A.soldier2, "right"); axe2.visible = S === "swing";
  // the lord's people on top of the ice wall (the hidden step behind it)
  const onTop = () => {
    A.lord.position.set(-0.9, 1.3, -3.3); A.lord.pose = { heading: 0.15, face: t > HIT ? "m_happy" : "m_smirk", blink: blink(1) };
    A.peasant2.position.set(0.45, 1.3, -3.3); A.peasant2.pose = { heading: -0.1, face: "m_smirk", blink: blink(2) };
    A.peasant1.position.set(1.5, 1.3, -3.35); A.peasant1.pose = { heading: -0.25, face: "m_smirk", blink: blink(3) };
  };

  switch (S) {
  case "throw": case "push": {
    // the brute winds up and THROWS the hatchet at the ice like a dagger at a target (release 0.3 s, hits 0.7 s, drops by 1.15 s)
    const thrown = t >= 0.3;
    if (S === "throw") {
      A.brute.position.set(-1.05, 0, 0.0); A.brute.pose = { heading: 1.75, face: thrown && t > 0.75 ? "m_shock" : "m_angry", crouch: 0.15, bend: thrown ? 0.16 : -0.1, blink: blink(4),
        right: thrown ? { at: v(-0.72, 1.15, -0.2), hand: "open" } : { at: v(-1.22, 1.2, 0.1), hand: { grip: 0.016 }, aim: v(-0.2, -1, 0.3) },
        left: { at: v(-0.95, 0.5, -0.18), hand: "fist" } };
      A.peasant1.position.set(0.9, 0, -1.5); A.peasant1.pose = { heading: 0.15, face: "m_smirk", blink: blink(3) };
      A.lord.position.set(-0.9, 1.0, -3.15); A.lord.pose = { heading: 0.6, face: "m_smirk", blink: blink(1) };
    } else { A.lord.position.set(-0.2, 1.3, -3.3); A.lord.pose = { heading: 0.1, face: "m_smirk" }; }
    if (!thrown) hold(axe, A.brute, "right");
    else {
      if (!flyer) { flyer = new THREE.Group(); A.brute.parent!.add(flyer); }
      if (axe.parent !== flyer) { flyer.add(axe); axe.position.set(0, 0, 0); axe.rotation.set(0, 0, 0); }
      const P0 = v(-0.62, 1.25, -0.3), P1 = v(0.05, 1.4, -2.2), P2 = v(-0.2, 0.03, -1.7), view = v(-0.7, 0, -0.71);
      if (t < 0.7) { const u = (t - 0.3) / 0.4; flyer.position.copy(P0).lerp(P1, u); flyer.position.y += Math.sin(u * Math.PI) * 0.08; flyer.quaternion.setFromAxisAngle(view, -1.96 + Math.sin(u * Math.PI) * 0.15); }
      else { const u = Math.min(1, (t - 0.7) / 0.45); flyer.position.copy(P1).lerp(P2, u); flyer.position.y = P1.y + (P2.y - P1.y) * u * u + Math.sin(u * Math.PI) * 0.15;
        flyer.quaternion.setFromAxisAngle(view, -1.96 + u * Math.PI * 2.5); if (u >= 1) flyer.quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.6)); }
    }
    break; }
  case "swing": {
    // pull out of the ice: two of the baron's men hack at the wall; the axes bounce straight back
    // both face the wall, turned 3/4 to the camera, and swing with the near (right) hand: the blade hits the ice first
    const h1 = 2.3, h2 = 2.3, wz = -2.2 + 0.04, f1 = v(Math.sin(h1), 0, Math.cos(h1));
    A.brute.position.set(-0.85, 0, -1.72); const r1 = (wz - (-1.72)) / f1.z, t1 = A.brute.position.clone().addScaledVector(f1, r1).setY(0.95);
    const c1 = chop(A.brute, h1, t1, lt - 0.1, 0.95, "right");
    A.brute.pose = { heading: h1, face: c1.face, bend: c1.bend, crouch: 0.1, stance: 1.6, stagger: 0.12, blink: blink(4), right: c1.goal, left: { at: L(A.brute, h1, -0.24, 0.48, 0.12), hand: "fist" } };
    A.soldier2.position.set(0.85, 0, -1.75); const r2 = (wz - (-1.75)) / f1.z, t2 = A.soldier2.position.clone().addScaledVector(f1, r2).setY(1.0);
    const c2 = chop(A.soldier2, h2, t2, lt + 0.35, 0.95, "right");
    A.soldier2.pose = { heading: h2, face: c2.face, bend: c2.bend, crouch: 0.1, stance: 1.6, stagger: 0.12, blink: blink(5), right: c2.goal, left: { at: L(A.soldier2, h2, -0.24, 0.48, 0.12), hand: "fist" } };
    A.lord.position.set(-0.1, 1.3, -3.3); A.lord.pose = { heading: 0.2, face: "m_smirk", blink: blink(1) };
    break; }
  case "ram": {
    // two men charge the wall with a log; it snaps in half on the ice
    const p0 = v(-3.0, 0, 2.6), p1 = v(-0.75, 0, -1.55), d = p1.clone().sub(p0), len = d.length(); d.normalize();
    const h = Math.atan2(d.x, d.z), right = v(-Math.cos(h), 0, Math.sin(h)), sp = 3.4, t0 = T.ram - 0.75;
    const s = walkS(len, sp, 0.2, t - t0), hit = s >= len - 0.01, tHit = t0 + len / sp + 0.2, after = Math.max(0, t - tHit);
    const recoil = hit ? Math.sin(Math.min(1, after / 0.35) * Math.PI) * 0.35 + Math.min(1, after / 0.35) * 0.25 : 0;
    const c = p0.clone().addScaledVector(d, s - recoil);
    for (const [a, off, lag] of [[A.soldier1, -0.36, 0.25], [A.soldier2, 0.36, 0.95]] as [Actor, number, number][]) {
      const pa = c.clone().addScaledVector(right, off).addScaledVector(d, -lag); a.walk([[p0.x + right.x * off - d.x * lag, 0, p0.z + right.z * off - d.z * lag], [p1.x + right.x * off - d.x * lag, 0, p1.z + right.z * off - d.z * lag]], t0, sp, 0.2);
      a.pose = { heading: h, face: hit ? "m_shock" : "m_angry", bend: hit ? -0.25 : 0.12, crouch: hit ? 0.25 : 0.1, blink: false,
        right: hit && after > 0.15 ? { at: L(a, h, 0.3, 0.85, 0.1), hand: "open" } : { at: pa.clone().addScaledVector(right, -off * 0.6).setY(0.58), hand: { grip: 0.02 } },
        left: hit && after > 0.15 ? { at: L(a, h, -0.3, 0.85, 0.1), hand: "open" } : { at: pa.clone().addScaledVector(right, -off * 0.6).addScaledVector(d, 0.25).setY(0.58), hand: { grip: 0.02 } } };
      if (hit) a.position.copy(pa);
    }
    ST.ram.position.copy(c).setY(0.58).addScaledVector(d, 0.2); ST.ram.rotation.set(0, Math.atan2(-d.z, d.x) + Math.PI, 0);
    if (hit) { const k = Math.min(1, after / 0.5); ST.halves[0].rotation.set(0, 0, -k * 0.5); ST.halves[0].position.set(0.1 * k, -0.45 * k * k, 0.15 * k);
      ST.halves[1].rotation.set(0.2 * k, 0, k * 0.9); ST.halves[1].position.set(-0.15 * k, -0.4 * k * k, -0.2 * k); }
    A.lord.position.set(-0.6, 1.3, -3.3); A.lord.pose = { heading: 0.35, face: hit ? "m_happy" : "m_smirk" };
    break; }
  case "fire": {
    // a soldier holds a torch to the ice: one drip
    const h = 2.75; A.soldier1.position.set(0.15, 0, -1.5);
    A.soldier1.pose = { heading: h, face: lt > 1.05 ? "m_shock" : "rest", crouch: 0.15, bend: 0.12, blink: blink(5),
      right: { at: v(0.42, 0.95, -2.02), hand: { grip: 0.02 }, aim: v(0, -1, 0) }, left: { at: L(A.soldier1, h, -0.25, 0.48, 0.12), hand: "fist" } };
    hold(ST.torch, A.soldier1, "right"); ST.torch.rotation.set(0, 0, Math.PI / 2);
    const k = (lt - 0.5) / 0.42; ST.drip.position.set(0.5, k < 0 ? 0.88 : Math.max(0.03, 0.88 - 0.85 * k * k), -2.24); ST.drip.scale.set(1, k < 0 ? 0.6 + lt * 0.5 : 1.5, 1);
    ST.torchFire.material && ((ST.torchFire.material as THREE.ShaderMaterial).uniforms.uT.value = t);
    break; }
  case "lord": {
    // the small lord on top of his wall: no stone, no gold (empty hands, a shrug), just a smirk
    const h = 0.1; A.lord.position.set(0.0, 1.3, -3.3);
    const shrug = sst(0.6, 1.0, lt) - sst(2.0, 2.3, lt) * 0.3;
    A.lord.pose = { heading: h, face: "m_smirk", blink: blink(1), squash: -0.03 * shrug, right: { at: L(A.lord, h, 0.36, 0.62 + 0.3 * shrug, 0.25), hand: "open", palm: v(0, 1, 0.3) },
      left: { at: L(A.lord, h, -0.36, 0.62 + 0.3 * shrug, 0.25), hand: "open", palm: v(0, 1, 0.3) } };
    A.peasant1.position.set(1.3, 1.3, -3.4); A.peasant1.pose = { heading: -0.3, face: "m_smirk" };
    break; }
  case "river": {
    // whip to the frozen river and the barn; the farmer walks a bucket to the hole in the ice
    A.peasant1.walk([[BX + 1.5, 0, -3.1], [BX + 0.4, 0, -2.2], [BX - 0.4, 0, -1.6]], T.river + 0.2, 0.7);   // starts out on the snow in front of the fence, in view
    A.peasant1.pose = { face: "m_happy", blink: blink(3) };
    break; }
  case "spy": case "baron": {
    // the baron and a soldier peek over a snowy hedge at the river
    const up = S === "baron" ? sst(0, 0.35, lt) : 0, hb = Math.PI + 0.1;
    A.captain.position.set(BX - 6.0, 0.34 * up, 2.3); A.soldier2.position.set(BX - 6.75, 0, 2.35);   // he climbs onto the hedge root to shout (feet hidden by the hedge)
    A.captain.pose = { heading: hb, face: S === "spy" ? "m_angry" : "m_angry", talk: talk("captain"), crouch: 0.12 * (1 - up), blink: blink(6),
      right: S === "baron" && lt > 0.3 ? { at: L(A.captain, hb, 0.44, 0.92 + (t > 16.2 && t < 16.6 ? 0.06 : 0), 0.18), hand: "point", aim: v(0.85, 0.28, -0.45) }   /* points out to the side (toward the river), not into the lens */ : { at: L(A.captain, hb, 0.2, 0.62, 0.3), hand: "relaxed" },
      left: { at: L(A.captain, hb, -0.25, S === "baron" ? 0.48 : 0.62, S === "baron" ? 0.12 : 0.3), hand: S === "baron" ? "fist" : "relaxed" } };
    A.soldier2.pose = { heading: hb + 0.15, face: S === "baron" ? "m_shock" : "rest", crouch: 0.15, blink: blink(7), left: { at: L(A.soldier2, hb, -0.2, 0.62, 0.3), hand: "relaxed" } };
    A.peasant1.position.set(BX - 0.4, 0, -1.6); A.peasant1.pose = { heading: Math.PI * 0.85, face: "m_happy" };
    break; }
  case "build": case "whoa": case "slide": {
    // the baron's camp: a wall twice as thick from the same river water; clear, glassy, slippery
    const top = ST.cTop;
    A.captain.position.set(CX + 2.3, 0, -0.9); const hc = -0.5;
    A.captain.pose = { heading: hc, face: S === "slide" ? "m_shock" : "m_smirk", blink: blink(6), right: { at: L(A.captain, hc, 0.3, 0.46, 0.0), hand: "fist" }, left: { at: L(A.captain, hc, -0.3, 0.46, 0.0), hand: "fist" } };
    if (S === "build") {
      A.soldier2.walk([[CX - 4.5, 0, 0.8], [CX - 1.6, 0, -1.6]], T.build, 0.8); A.soldier2.pose = { face: "m_happy", blink: blink(7), right: null };
      const slip = sst(20.8 - T.build, 21.9 - T.build, lt);
      A.soldier1.position.set(CX + 0.4 + slip * 0.25, top, -3.0); A.soldier1.pose = { heading: 0.3, face: slip > 0.2 ? "m_shock" : "m_happy", lean: slip * 0.25, bend: -0.1 * slip,
        right: { at: L(A.soldier1, 0.3, 0.35, 0.7 + slip * 0.35, 0.05), hand: "open" }, left: { at: L(A.soldier1, 0.3, -0.35, 0.7 + slip * 0.3, 0.05), hand: "open" } };
    } else if (S === "whoa") {
      const x = CX + 0.65 + lt * 0.55, fl = Math.sin(lt * 18);
      A.soldier1.position.set(x, top, -3.0 + lt * 0.15); A.soldier1.pose = { heading: 0.4 + fl * 0.1, face: "m_shock", talk: talk("soldier1"), lean: 0.3 + fl * 0.12, bend: -0.15, crouch: 0.2,
        right: { at: L(A.soldier1, 0.4, 0.38, 1.0 + fl * 0.15, 0.0), hand: "open" }, left: { at: L(A.soldier1, 0.4, -0.38, 1.0 - fl * 0.15, 0.0), hand: "open" } };
    } else {
      for (const [a, x0, d0, h] of [[A.soldier1, CX + 0.7, 0.0, 0.3], [A.soldier2, CX - 0.55, 0.35, -0.25]] as [Actor, number, number, number][]) {
        const u = Math.max(0, lt - d0); const fall = cl01(u / 0.55), land = u > 0.55;
        const y = land ? 0 : top * (1 - fall * fall), z = land ? -2.15 + Math.min(0.5, (u - 0.55) * 1.2) : -2.7 + fall * 0.55;
        a.position.set(x0, Math.max(0, y), z);
        const sq = land ? Math.max(0, 0.3 - (u - 0.55) * 0.8) : 0;
        a.pose = { heading: h, face: "m_shock", crouch: land ? 0.5 : 0.25, squash: sq, legs: land ? "sit" : "crouch", sit: land ? { height: 0.0 } : undefined, blink: false,
          right: { at: L(a, h, 0.35, land ? 0.55 : 1.05, 0.05), hand: "open" }, left: { at: L(a, h, -0.35, land ? 0.55 : 1.05, 0.05), hand: "open" } };
      }
    }
    break; }
  case "night": {
    // colder nights: the baron shivers by his wall under the moon
    A.captain.position.set(CX + 0.4, 0, -1.2); const jit = Math.sin(t * 60) * 0.012;
    A.captain.pose = { heading: 0.25, face: "m_angry", squash: 0.02 + jit, crouch: 0.12, right: { at: L(A.captain, 0.25, -0.12, 0.62, 0.2), hand: "fist" }, left: { at: L(A.captain, 0.25, 0.12, 0.6, 0.2), hand: "fist" } };
    A.soldier2.position.set(CX - 1.0, 0, -1.4); A.soldier2.pose = { heading: 0.4, face: "rest", squash: 0.02 - jit, right: { at: L(A.soldier2, 0.4, -0.1, 0.6, 0.2), hand: "fist" }, left: { at: L(A.soldier2, 0.4, 0.1, 0.6, 0.2), hand: "fist" } };
    break; }
  case "block": case "hit": {
    // bigger blocks: two men shove a giant block into place; the brute hits it once and it cracks right through
    if (S === "block") { const k = sst(0, 0.7, lt); ST.bigBlock.position.x = 3.0 + k * 1.6;
      for (const [a, dz] of [[A.soldier1, 0.25], [A.soldier2, 0.95]] as [Actor, number][]) { a.position.set(CX + ST.bigBlock.position.x - 1.25, 0, dz);
        a.pose = { heading: Math.PI / 2, face: "m_angry", bend: 0.3, crouch: 0.25, right: { at: v(CX + ST.bigBlock.position.x - 0.9, 0.75, dz + 0.15), hand: "open" }, left: { at: v(CX + ST.bigBlock.position.x - 0.9, 0.7, dz - 0.15), hand: "open" } }; }
      A.captain.position.set(CX + 6.4, 0, 1.8); A.captain.pose = { heading: -2.3, face: "m_happy", right: { at: L(A.captain, -2.3, 0.3, 0.46, 0), hand: "fist" }, left: { at: L(A.captain, -2.3, -0.3, 0.46, 0), hand: "fist" } };
    } else {
      const h = 2.2; A.brute.position.set(CX + 3.15, 0, 1.75);
      const c = chop(A.brute, h, v(CX + 3.85, 0.95, 1.3), lt + 0.65, 1.6, "right");
      A.brute.pose = { heading: h, face: lt > 0.3 ? "m_shock" : "m_angry", bend: c.bend, crouch: 0.12, stance: 1.6, stagger: 0.12, right: c.goal, left: { at: L(A.brute, h, -0.25, 0.5, 0.15), hand: "fist" } };
      const k = sst(0.24, 0.5, lt); showCrack(ST.bigCrack, k); showCrack(ST.bigCrack2, sst(0.3, 0.6, lt));
      A.captain.position.set(CX + 6.4, 0, 1.8); A.captain.pose = { heading: -2.3, face: lt > 0.35 ? "m_shock" : "m_happy" };
    }
    break; }
  case "farmer": case "farmtalk": {
    // meanwhile, by the river: the lord's farmer quietly stuffs straw into every bucket of water
    const h = 0.0; A.peasant1.position.set(BX + 0.0, 0, -0.95);
    ST.heap.position.set(BX + 1.05 - BX, 0, -1.05);
    if (S === "farmer") {
      const cyc = (lt % 1.1) / 1.1, bi = Math.min(4, Math.floor(lt / 1.1)), bx = BX - 1.4 + bi * 0.62;
      const grab = v(BX + 0.75, 0.25, -0.9), put = v(bx, 0.36, -0.35);
      const p = cyc < 0.4 ? grab.clone().lerp(put, sst(0, 0.4, cyc)) : cyc < 0.7 ? put.clone().add(v(0, -0.06 * Math.sin((cyc - 0.4) / 0.3 * Math.PI * 2), 0)) : put.clone().lerp(grab, sst(0.7, 1, cyc));
      A.peasant1.position.x = BX - 0.6 + bi * 0.35;
      A.peasant1.pose = { heading: h, face: "m_happy", crouch: 0.45, bend: 0.3, blink: blink(3), right: { at: p, hand: "pinch" }, left: { at: L(A.peasant1, h, -0.3, 0.42, 0.25), hand: "relaxed" } };
      if (cyc < 0.62) hold(ST.handStraw, A.peasant1, "right");
    } else {
      A.peasant1.position.set(BX + 0.05, 0, -0.85);
      A.peasant1.pose = { heading: 0.05, face: "m_happy", talk: talk("peasant1"), blink: t > 34.75 && t < 34.95, crouch: 0.1,
        right: { at: L(A.peasant1, 0.05, 0.22, 0.82, 0.3), hand: "pinch" }, left: { at: L(A.peasant1, 0.05, -0.3, 0.45, 0.15), hand: "relaxed" } };
      hold(ST.handStraw, A.peasant1, "right");
    }
    break; }
  case "march": case "dare": case "toss": case "smash": {
    // the baron marches his new clear wall up to the lord's gate and hides behind it; one rock; it shatters like a window
    onTop();
    const zs = [mz + 0.75, mz + 0.85, mz + 0.8], hide = sst(39.1, 39.6, t) * (t < HIT + 0.05 ? 1 : 1 - sst(HIT + 0.1, HIT + 0.5, t));
    const men: [Actor, number, number][] = [[A.soldier1, -1.75, zs[0]], [A.captain, 0.05, zs[1]], [A.brute, 1.75, zs[2]]];
    men.forEach(([a, x, z], i) => { const moving = t > 35.75 && march < 1;
      if (moving) a.walk([[x, 0, 8.25 + (z - mz)], [x, 0, 1.0 + (z - mz)]], 35.75, 7.5 / 3.1, 0.4);
      else a.position.set(x, 0, z);
      const h = Math.PI, broke = t > HIT + 0.05;
      a.pose = { heading: h, face: broke ? "m_shock" : a === A.captain ? (S === "dare" ? "m_smirk" : "m_happy") : "m_angry", crouch: 0.45 * hide + (broke ? 0.1 : 0), blink: blink(8 + i),
        talk: a === A.captain && talk("captain"),
        right: moving ? { at: v(x + 0.32, 0.8, z - 0.55), hand: "open" } : broke ? { at: L(a, h, 0.35, 0.95, 0.1), hand: "open" } : null,
        left: moving ? { at: v(x - 0.32, 0.8, z - 0.55), hand: "open" } : broke ? { at: L(a, h, -0.35, 0.95, 0.1), hand: "open" } : null };
    });
    if (S === "dare") {   // the baron leans out past the edge of his pane and shouts at the lord
      const k = sst(0, 0.3, lt); A.captain.position.set(0.05 + 0.72 * k, 0, zs[1] - 0.15); A.captain.pose = { ...A.captain.pose, heading: Math.PI - 0.2, crouch: 0.1, lean: -0.25 * k,
        right: { at: L(A.captain, Math.PI - 0.2, 0.44, 1.18 + Math.abs(Math.sin(lt * 9)) * 0.05 * k, 0.12), hand: "fist", aim: v(0.3, 1, 0) } };   /* shakes a fist up beside his helmet, clear of his face */
    }
    if (S === "toss" || (S === "smash" && t < HIT)) {   // the lord's man lobs one rock
      const rel = 42.9; const u = (t - rel) / (HIT - rel);
      A.peasant2.pose = { heading: -0.1, face: "m_smirk", right: t < rel ? { at: L(A.peasant2, -0.1, 0.3, 0.35 + sst(42.4, rel, t) * 0.5, -0.15 + sst(42.4, rel, t) * 0.35), hand: { grip: 0.03 } } : { at: L(A.peasant2, -0.1, 0.3, 1.0, 0.4), hand: "open" } };
      if (t < rel) ST.rock.position.copy(L(A.peasant2, -0.1, 0.32, 0.35 + sst(42.4, rel, t) * 0.5, -0.12 + sst(42.4, rel, t) * 0.35));
      else { const P0 = v(0.75, 1.95, -2.95), P1 = v(0.05, 0.75, 1.0); ST.rock.position.copy(P0).lerp(P1, u); ST.rock.position.y += Math.sin(u * Math.PI) * 0.9; ST.rock.rotation.set(u * 9, u * 5, 0); }
    }
    break; }
  case "why": {
    onTop(); A.lord.pose = { heading: 0.15, face: "m_smirk" };
    for (const [a, x] of [[A.captain, 0.05], [A.soldier1, -1.75], [A.brute, 1.75]] as [Actor, number][]) { a.position.set(x, 0, 1.85); a.pose = { heading: Math.PI, face: "m_shock" }; }
    break; }
  case "plain": case "straw": {
    const k = S === "plain" ? sst(50.8, 51.75, t) : 1; showCrack(ST.plainCrack, k);
    if (S === "straw") { showCrack(ST.strawCrack, sst(52.35, 53.2, t)); const g = sst(53.2, 53.5, t); (ST.stopper.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + g * (1.4 + Math.sin(t * 9) * 0.3); }
    break; }
  case "lab": {
    // 1943: an engineer tests ice mixed with sawdust; the hammer just bounces off
    const h = -Math.PI / 2 + 0.65; A.hank.position.set(1.35, 0, DZ - 0.42);   // turned 3/4 toward the camera so his face shows
    const sw = (tt: number) => { const ph = tt - 55.55; if (ph < 0) return 0; if (ph < 0.18) return ph / 0.18; if (ph < 0.5) return 1 - (ph - 0.18) / 0.32 * 1.6; return Math.max(-0.6, -0.6 + (ph - 0.5) * 0.8); };
    const k = sw(t), k2 = t > 56.5 ? sw(t - 0.95) : 0, kk = t > 56.5 ? k2 : k;
    const hand = v(1.05 - 0.2 * Math.max(0, kk), 1.3 + 0.25 * (1 - Math.min(1, Math.max(0, kk))) - (kk > 0.9 ? 0.05 : 0), DZ - 0.9);
    A.hank.pose = { heading: h, face: kk < -0.2 ? "m_shock" : t > 57.3 ? "m_happy" : "rest", talk: false, bend: 0.1 * kk, blink: blink(9),
      right: { at: hand, hand: { grip: 0.02 }, aim: v(-0.3, 1, 0) }, left: { at: L(A.hank, h, -0.25, 0.5, 0.15), hand: "relaxed" } };
    hold(ST.hammer, A.hank, "right"); ST.hammer.rotation.set(0, 0, -Math.PI / 2);
    break; }
  case "end": {
    // the baron looks through the empty frame where his wall used to be: a very cold window
    A.captain.position.set(0.05, 0, 1.55); A.captain.pose = { heading: Math.PI, face: t > 60.0 ? "m_angry" : "m_shock", blink: blink(6) || (t > 59.6 && t < 59.75) || undefined,
      right: t > 59.3 ? { at: v(0.05 + 0.5, 0.86 + Math.sin(t * 5) * 0.03, 1.2), hand: "open", palm: v(0, 0, -1) } : null };   /* feels the empty air out to his side, not over his chest */
    A.soldier1.position.set(-1.75, 0, 1.85); A.soldier1.pose = { heading: Math.PI, face: "m_shock" };
    A.brute.position.set(1.75, 0, 1.85); A.brute.pose = { heading: Math.PI, face: "m_shock" };
    onTop();
    break; }
  }
  for (const [k, a] of Object.entries(A)) { if (TALK[k] && a.pose.talk === undefined) a.pose.talk = talk(k); a.update(t, cam); }
  // the mirror and the sheen follow the stage in use
  const stg = ["river", "spy", "baron", "farmer", "farmtalk"].includes(S) ? BX : ["build", "whoa", "slide", "night", "block", "hit"].includes(S) ? CX : 0;
  MIRROR.position.x = stg; MIRROR.visible = S !== "lab"; SHEEN.position.x = stg;
  ST.torchFire && ((ST.torchFire.material as THREE.ShaderMaterial).uniforms.uT.value = t);
}

// golden winter light, warm fill, soft contrast (reference: warm, range ~68 %, no blown whites); the night shot is moonlit blue
let sc: THREE.Scene | null = null;
function look(scene: THREE.Scene, t: number) {
  const night = shotAt(t) === "night", lab = shotAt(t) === "lab";
  scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight;
    if (h.isHemisphereLight) { h.color.set(night ? "#8fa8ff" : "#ffeedd"); h.groundColor.set(night ? "#3a4a7a" : lab ? "#8a6a4a" : "#d9a060"); h.intensity = night ? 0.7 : lab ? 1.9 : 1.2; }
    if (d.isDirectionalLight) { d.color.set(night ? "#b8c8ff" : "#ffd6a0"); d.intensity = night ? 1.4 : 3.8; if (d.shadow) { d.shadow.radius = 4; d.shadow.bias = -0.0003; } } });
  (scene as unknown as { environmentIntensity: number }).environmentIntensity = night ? 0.25 : 0.45;
  scene.fog = new THREE.Fog(night ? "#26355e" : "#f4cf94", 22, 260);
  SKY_U.hor.value.set(night ? "#26355e" : "#f4cf94"); if (CL) for (const c of CL.children) ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(night ? "#5a6898" : "#ffffff"); SKY_U.mid.value.set(night ? "#1c2c5c" : "#a6cbf2"); SKY_U.top.value.set(night ? "#0e1838" : "#5b98e2"); SKY_U.glow.value.set(night ? "#3a4c88" : "#fff0c8");
}

type SO = { sunAz?: number; sunEl?: number; dof?: number; focus?: V3; ease?: "b" | "s" | "l"; whipIn?: number; whipOut?: number; exposure?: number; shake?: [number, number]; roll?: number };
const ez = (k: string, u: number) => k === "l" ? u : k === "s" ? u * u * (3 - 2 * u) : 0.72 * (1 - Math.pow(1 - Math.min(1, u * 3), 3)) + 0.28 * u;
const WHIP = 0.22;   // s, the fast pan at a whip cut (blurred in post)
/** camera move p0->p1, look l0->l1; whipOut/whipIn swing the view sideways by that many radians in the last/first WHIP s */
const shot = (key: keyof typeof T, p0: V3, p1: V3, l0: V3, l1: V3, fov: number, o: SO = {}) => {
  const a = T[key], i = ORDER.findIndex(([n]) => n === key), b = i + 1 < ORDER.length ? ORDER[i + 1][1] : ICEWALL_END;
  return { key, a, tod: "golden" as const, sunEl: o.sunEl ?? 24, sunAz: o.sunAz ?? 0.8, shadowR: 12, dof: o.dof ?? 0, exposure: o.exposure ?? 1, ...(o.focus ? { focus: o.focus } : {}),
    ...(o.shake ? { shake: (t: number) => { const d = t - o.shake![0]; return d < 0 || d > 0.35 ? 0 : o.shake![1] * (1 - d / 0.35); } } : {}),
    cam: (u: number, t: number): Cam => {
      const k = ez(o.ease ?? "b", u), pos: V3 = [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k];
      let look: V3 = [l0[0] + (l1[0] - l0[0]) * k, l0[1] + (l1[1] - l0[1]) * k, l0[2] + (l1[2] - l0[2]) * k];
      let yaw = 0;
      if (o.whipOut) { const w = (t - (b - WHIP)) / WHIP; if (w > 0) yaw += o.whipOut * w * w; }
      if (o.whipIn) { const w = (t - a) / WHIP; if (w < 1) yaw -= o.whipIn * (1 - w) * (1 - w); }
      if (yaw) { const dx = look[0] - pos[0], dz = look[2] - pos[2], c = Math.cos(yaw), s = Math.sin(yaw); look = [pos[0] + dx * c + dz * s, look[1], pos[2] - dx * s + dz * c]; }
      return { pos, look, fov, roll: o.roll ?? 0 };
    } };
};
export const WHIPS = [T.river, T.build, T.farmer, T.lab].map((x) => [x - WHIP, x + WHIP]);
const SHOTS = [
  shot("throw", [5.4, 1.55, 3.6], [5.15, 1.55, 3.35], [-0.25, 1.25, -1.1], [-0.25, 1.22, -1.1], 42, { sunAz: 0.9, sunEl: 22, dof: 1.2, focus: [0.0, 0.9, -1.2], ease: "l" }),
  shot("push", [1.6, 1.3, 1.6], [0.3, 0.86, -1.45], [-0.1, 1.0, -2.2], [0.25, 0.84, -2.25], 40, { sunAz: 0.9, sunEl: 22, ease: "s", dof: 1.0, focus: [0.25, 0.84, -2.25] }),
  shot("swing", [-0.2, 0.9, -1.55], [3.6, 1.35, 2.4], [-0.2, 0.86, -2.25], [0.1, 0.92, -1.85], 42, { sunAz: 0.85, dof: 1.0, focus: [-0.1, 0.9, -1.6] }),
  shot("ram", [3.9, 1.6, 2.4], [3.6, 1.45, 1.8], [-1.0, 0.75, -0.4], [-0.85, 0.75, -1.0], 44, { sunAz: 0.9, ease: "l", shake: [5.8, 0.05], dof: 0.6, focus: [-0.8, 0.7, -1.2] }),
  shot("fire", [2.3, 1.05, -0.35], [2.05, 1.0, -0.55], [0.3, 0.85, -1.9], [0.35, 0.85, -1.95], 36, { sunAz: 1.1, dof: 2.0, focus: [0.45, 0.92, -2.18], ease: "l" }),
  shot("lord", [0.45, 0.55, 0.9], [0.3, 0.75, -0.3], [0.0, 1.95, -3.2], [0.0, 1.85, -3.2], 40, { sunAz: 0.7, sunEl: 26, dof: 1.6, focus: [0, 1.7, -3.2], whipOut: 1.3 }),
  shot("river", [BX - 6.5, 2.5, 4.6], [BX - 2.2, 2.3, 3.6], [BX + 0.2, 0.35, -3.4], [BX + 2.2, 1.5, -7.0], 44, { sunAz: 0.75, whipIn: 1.3, ease: "s" }),
  shot("spy", [BX - 5.3, 1.25, -1.0], [BX - 5.5, 1.2, -0.5], [BX - 6.3, 0.85, 2.2], [BX - 6.35, 0.85, 2.2], 38, { sunAz: -2.4, sunEl: 22, dof: 2.2, focus: [BX - 6.2, 0.85, 2.25], ease: "l" }),
  shot("baron", [BX - 5.6, 1.55, 0.2], [BX - 5.7, 1.5, 0.45], [BX - 5.96, 1.14, 2.3], [BX - 5.98, 1.14, 2.3], 36, { sunAz: -2.4, sunEl: 22, dof: 2.6, focus: [BX - 5.97, 0.95, 2.3], ease: "l" }),
  shot("build", [CX + 3.2, 0.55, 4.6], [CX + 3.6, 2.4, 5.6], [CX - 0.4, 0.9, -2.6], [CX + 0.2, 2.45, -2.9], 44, { sunAz: 0.8, sunEl: 24, whipIn: -1.3, ease: "s", dof: 0.5, focus: [CX + 0.4, 1.8, -2.8] }),
  shot("whoa", [CX + 2.6, 3.1, 0.2], [CX + 2.8, 3.1, 0.35], [CX + 0.9, 2.95, -3.0], [CX + 1.25, 2.95, -3.0], 38, { sunAz: 0.6, dof: 1.8, focus: [CX + 1.0, 3.0, -3.0], ease: "l", roll: 0.07 }),
  shot("slide", [CX + 0.3, 1.25, 3.9], [CX + 0.3, 1.1, 3.4], [CX + 0.1, 1.4, -2.4], [CX + 0.1, 0.9, -2.2], 46, { sunAz: 0.8, ease: "l", shake: [T.slide + 0.6, 0.03] }),
  shot("night", [CX - 0.6, 1.15, 3.2], [CX - 0.5, 1.2, 2.7], [CX - 0.1, 1.6, -2.5], [CX - 0.1, 1.55, -2.5], 44, { sunAz: 1.6, sunEl: 35, exposure: 0.75, ease: "l" }),
  shot("block", [CX + 2.4, 1.35, 4.9], [CX + 2.7, 1.25, 4.4], [CX + 3.4, 0.7, 0.6], [CX + 3.8, 0.7, 0.6], 44, { sunAz: 1.0, dof: 0.8, focus: [CX + 4.4, 0.7, 0.8] }),
  shot("hit", [CX + 6.6, 1.35, 5.6], [CX + 6.4, 1.3, 5.3], [CX + 3.45, 0.8, 1.4], [CX + 3.5, 0.8, 1.4], 42, { sunAz: 1.0, dof: 1.4, focus: [CX + 4.0, 0.85, 1.2], ease: "l", shake: [T.hit + 0.27, 0.04] }),
  shot("farmer", [BX - 0.2, 1.15, 2.9], [BX + 0.55, 1.0, 1.9], [BX - 0.45, 0.42, -0.5], [BX + 0.5, 0.42, -0.6], 40, { sunAz: 0.75, whipIn: 1.3, ease: "l", dof: 1.4, focus: [BX - 0.1, 0.4, -0.6] }),
  shot("farmtalk", [BX + 0.25, 0.88, 0.75], [BX + 0.2, 0.86, 0.55], [BX + 0.05, 0.8, -0.85], [BX + 0.05, 0.8, -0.85], 32, { sunAz: 0.7, dof: 2.4, focus: [BX + 0.05, 0.8, -0.85], ease: "l" }),
  shot("march", [5.2, 3.4, 9.6], [3.6, 2.5, 7.6], [0, 0.9, 2.0], [0, 0.95, 0.6], 44, { sunAz: 0.8, sunEl: 26, ease: "s" }),
  shot("dare", [0.95, 1.15, -1.75], [0.9, 1.12, -1.55], [0.55, 0.9, 1.6], [0.6, 0.92, 1.6], 38, { sunAz: -2.6, sunEl: 24, dof: 1.2, focus: [0.7, 0.9, 1.7], ease: "l" }),
  shot("toss", [1.3, 1.45, -0.2], [1.15, 1.35, 0.35], [0.5, 1.95, -3.2], [0.45, 1.75, -2.6], 40, { sunAz: 0.8, sunEl: 26, ease: "l", dof: 1.2, focus: [0.45, 1.9, -3.3] }),
  shot("smash", [0.35, 0.95, -1.25], [0.35, 1.0, -1.65], [0.05, 0.85, 1.2], [0.05, 0.9, 1.2], 44, { sunAz: -2.6, sunEl: 24, shake: [43.58, 0.06], ease: "l" }),
  shot("why", [1.6, 1.15, 0.6], [0.55, 0.82, -1.38], [0.3, 1.0, -2.2], [0.5, 0.76, -2.25], 40, { sunAz: 0.9, ease: "s", dof: 1.0, focus: [0.5, 0.76, -2.25] }),
  shot("plain", [10.0, 1.35, 11.0], [9.2, 0.95, 7.3], [10.0, 0.75, 5.0], [9.15, 0.8, 5.35], 46, { sunAz: 0.8, ease: "b" }),
  shot("straw", [10.4, 1.15, 8.3], [10.85, 0.95, 6.9], [9.9, 0.8, 5.35], [10.85, 0.8, 5.35], 40, { sunAz: 0.8, dof: 1.2, focus: [10.85, 0.81, 5.35], ease: "s" }),
  shot("lab", [0.7, 1.7, DZ + 3.2], [0.95, 1.5, DZ + 2.5], [0.95, 1.15, DZ - 1.15], [1.0, 1.1, DZ - 1.15], 42, { sunAz: 0.5, sunEl: 40, whipIn: 1.3, ease: "b", exposure: 1.2 }),
  shot("end", [0.08, 0.92, -0.55], [0.06, 0.9, -0.2], [0.05, 0.82, 1.4], [0.05, 0.82, 1.4], 40, { sunAz: -2.6, sunEl: 22, dof: 1.4, focus: [0.05, 0.82, 1.5], ease: "l" }),
];

export const SETS: SetModule[] = [{ name: "icewall", ink: 0.0001, grade: { sat: 0.24, con: 0.04, bright: 0.08, vig: 0.16, bloom: 0.9, bloomT: 0.32, ao: 1.6, aoColor: "#3a2418", film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } look(sc, ctx.t); animate(ctx.t, ctx.cam); driftClouds(ctx.t, ctx.cam); windAndFire(ctx.t); } }; },
  shots: SHOTS }];

// painted arena sand (reference look): warm gold, broad soft wind streaks lighter and darker, smooth and a little glossy
function sandMat() {
  const t = canvasTex(1024, 1024, (g) => { let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    g.fillStyle = "#f0a04a"; g.fillRect(0, 0, 1024, 1024);
    const OFF = [-1024, 0, 1024];
    for (let i = 0; i < 46; i++) { const x = r() * 1024, y = r() * 1024, w = 120 + r() * 260, h = 60 + r() * 120, a = r() * Math.PI, lite = r() < 0.55;
      const c = lite ? "255,212,140" : "205,124,50", k = lite ? 0.3 + r() * 0.3 : 0.2 + r() * 0.25;
      for (const ox of OFF) for (const oy of OFF) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.scale(w, h);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${c},${k})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.anisotropy = 8;
  return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.3, metalness: 0, envMapIntensity: 0.8, clearcoat: 0.55, clearcoatRoughness: 0.2 });
}
