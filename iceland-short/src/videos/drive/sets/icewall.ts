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
ACTOR_STYLE.flatBoots = true;   // 2D boots (user note)

needTex(["sandstone_blocks_08", "baseball_playground", "dark_wooden_planks", "snow_02"]);
needPH(["hatchet", "Barrel_01", "wooden_crate_01", "wooden_bucket_01", "rock_07", "stone_01", "wooden_lantern_01"]);
needTex(["roof_slates_02"]);
const FACES = ["rest", "blink", "m_angry", "m_smirk", "m_happy"];
for (const w of ["brute", "soldier1", "lord", "peasant1"]) preloadActor(w, FACES);

const A: Record<string, Actor> = {};
let axe: THREE.Object3D;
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
function fireMat(seed: number) {
  return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uSeed: { value: seed } }, vertexShader: FIRE_VS, fragmentShader: FIRE_FS, transparent: true, depthWrite: false, fog: false });
}
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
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
function glowTex() { return _glow ??= canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }); }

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
function strawTex() {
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

/** soft cartoon clouds far away; they drift to screen-right in every shot */
function cloudTex() {
  return canvasTex(512, 256, (g) => {
    for (const [x, y, r] of [[150, 160, 80], [250, 130, 105], [360, 160, 78], [210, 175, 70], [310, 180, 72]]) {
      const gr = g.createRadialGradient(x, y - r * 0.3, r * 0.2, x, y, r); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.75, "rgba(250,244,236,0.95)"); gr.addColorStop(1, "rgba(250,244,236,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  });
}
function clouds(R: THREE.Group) {
  const G = new THREE.Group(); R.add(G); const t = cloudTex();
  for (let i = 0; i < 32; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity: 0.92 }));
    const a = (i / 32) * Math.PI * 2 + (i % 3) * 0.06, d = 240 + (i % 4) * 30, el = 0.35 + (i % 4) * 0.05, s = 55 + (i % 3) * 20;
    m.scale.set(s, s, 1); m.position.set(Math.sin(a) * d * Math.cos(el), d * Math.sin(el), Math.cos(a) * d * Math.cos(el)); m.userData.base = m.position.clone(); m.renderOrder = -10; G.add(m);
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
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, 0.0035, 0); mirror.renderOrder = 2; R.add(mirror);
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
  const step = new THREE.Mesh(new THREE.BoxGeometry(6, 1.0, 1.2), new THREE.MeshStandardMaterial({ color: "#8a6a48" })); step.position.set(0, 0.5, IZ - 1.1); R.add(step);
  details(R, stone, stoneTrim, snow, WZ, IZ);
  CL = clouds(R);
  // cast
  A.brute = createActor("brute"); A.soldier1 = createActor("soldier1"); A.lord = createActor("lord"); A.peasant1 = createActor("peasant1");
  for (const a of Object.values(A)) R.add(a);
  axe = ph(new THREE.Group(), "hatchet", 0, 0, 0, { s: 2.0, rx: Math.PI }); A.brute.socket("left").add(axe);
  return R;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function animate(t: number, cam: THREE.Camera) {
  for (const a of Object.values(A)) { a.pose = {}; a.clearWalk(); }
  // rivals: the brute rests the hatchet on his shoulder and glares; the farmer leans back, hand out, unbothered
  A.brute.position.set(0.44, 0, 0.3); A.brute.pose = { heading: -0.85, face: "m_angry", crouch: 0.1, bend: -0.04,
    left: { at: v(0.5, 0.86, 0.6), hand: { grip: 0.016 }, aim: v(-0.5, -0.7, 0.45) }, right: { at: v(0.22, 0.52, 0.42), hand: "fist" } };
  A.soldier1.position.set(-3.6, 0, -1.2); A.soldier1.pose = { heading: 0.6, face: "rest" };
  if (axe.parent !== A.brute.socket("left")) A.brute.socket("left").add(axe);
  A.lord.position.set(-1.2, 1.0, -3.15); A.lord.pose = { heading: 1.2, face: "m_smirk", lookAt: v(0.2, 1.3, -1.5) };
  A.peasant1.position.set(-0.46, 0, 0.3); A.peasant1.pose = { heading: 0.85, face: "m_smirk", crouch: 0.2, bend: -0.12,
    right: { at: v(-0.17, 0.9, 0.42), hand: "open", palm: v(0.75, 0, 0.66), aim: v(0.2, 1, 0) } };
  if (t < 2) {
    // opening side shot at the ice wall: the brute winds up and THROWS the hatchet at the ice like a dagger at a target
    // (release 0.3 s, hits the ice at 0.7 s, bounces off and drops to the sand by 1.15 s)
    const thrown = t >= 0.3;
    A.brute.position.set(-1.05, 0, 0.0); A.brute.pose = { heading: 1.75, face: "m_angry", crouch: 0.15, bend: thrown ? 0.16 : -0.1,
      right: thrown ? { at: v(-0.72, 1.15, -0.2), hand: "open" } : { at: v(-1.22, 1.2, 0.1), hand: { grip: 0.016 }, aim: v(-0.2, -1, 0.3) },
      left: { at: v(-0.95, 0.5, -0.18), hand: "fist" } };
    if (!thrown) { if (axe.parent !== A.brute.socket("right")) A.brute.socket("right").add(axe); }
    else {
      if (!flyer) { flyer = new THREE.Group(); A.brute.parent!.add(flyer); }
      if (axe.parent !== flyer) { flyer.add(axe); axe.position.set(0, 0, 0); }
      const P0 = v(-0.62, 1.25, -0.3), P1 = v(0.05, 1.4, -2.2), P2 = v(-0.2, 0.03, -1.7);
      const view = v(-0.7, 0, -0.71);
      if (t < 0.7) { const u = (t - 0.3) / 0.4; flyer.position.copy(P0).lerp(P1, u); flyer.position.y += Math.sin(u * Math.PI) * 0.08;
        flyer.quaternion.setFromAxisAngle(view, -1.96 + Math.sin(u * Math.PI) * 0.15); }   // blade-first at the ice, like a thrown knife
      else { const u = Math.min(1, (t - 0.7) / 0.45); flyer.position.copy(P1).lerp(P2, u); flyer.position.y = P1.y + (P2.y - P1.y) * u * u + Math.sin(u * Math.PI) * 0.15;
        flyer.quaternion.setFromAxisAngle(view, -1.96 + u * Math.PI * 2.5); if (u >= 1) flyer.quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.6)); }
    }
    // the rival: the lord's farmer stands apart, arms down, smirking at the useless throw
    A.peasant1.position.set(0.9, 0, -1.5); A.peasant1.pose = { heading: 0.15, face: "m_smirk" };
    A.soldier1.position.set(-6, 0, 3);
    A.lord.position.set(-0.9, 1.0, -3.15); A.lord.pose = { heading: 0.6, face: "m_smirk" };
  }
  for (const a of Object.values(A)) a.update(t, cam);
}

// golden winter light, warm fill, soft contrast (reference: warm, range ~68 %, no blown whites)
let sc: THREE.Scene | null = null;
function look(scene: THREE.Scene) {
  scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight;
    if (h.isHemisphereLight) { h.color.set("#ffeedd"); h.groundColor.set("#d9a060"); h.intensity = 1.2; }
    if (d.isDirectionalLight) { d.color.set("#ffd6a0"); d.intensity = 3.8; if (d.shadow) { d.shadow.radius = 4; d.shadow.bias = -0.0003; } } });
  (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.45;
  scene.fog = new THREE.Fog("#f4cf94", 22, 160);
}

const shot = (key: string, a: number, p0: V3, p1: V3, l0: V3, l1: V3, fov: number, o: { sunAz?: number; sunEl?: number; dof?: number; focus?: V3 } = {}) => ({ key, a, tod: "golden" as const,
  sunEl: o.sunEl ?? 30, sunAz: o.sunAz ?? -2.7, shadowR: 12, dof: o.dof ?? 0, ...(o.focus ? { focus: o.focus } : {}),
  cam: (u: number): Cam => { const k = u * u * (3 - 2 * u); return { pos: [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k], look: [l0[0] + (l1[0] - l0[0]) * k, l0[1] + (l1[1] - l0[1]) * k, l0[2] + (l1[2] - l0[2]) * k], fov }; } });
const SHOTS = [
  // side shot along the castle: the ice wall runs across the frame, the brute chops it in profile
  shot("iw_chop", 0, [5.4, 1.55, 3.6], [5.2, 1.55, 3.4], [-0.25, 1.25, -1.1], [-0.25, 1.25, -1.1], 42, { sunAz: 0.9, sunEl: 22, dof: 1.2, focus: [0.0, 0.9, -1.2] }),
  // low medium two-shot: sun low behind the action (sheen on the sand), castle soft behind
  shot("iw_duel", 2, [0.1, 1.0, 4.55], [0.06, 1.0, 4.3], [0, 1.0, 0.3], [0, 1.0, 0.3], 38, { sunAz: 0.75, sunEl: 20, dof: 4.2, focus: [0, 1.0, 0.35] }),
];

export const SETS: SetModule[] = [{ name: "icewall", ink: 0.0001, grade: { sat: 0.24, con: 0.04, bright: 0.08, vig: 0.16, bloom: 0.9, bloomT: 0.32, ao: 1.6, aoColor: "#3a2418", film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } look(sc); animate(ctx.t, ctx.cam); driftClouds(ctx.t, ctx.cam); windAndFire(ctx.t); } }; },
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
