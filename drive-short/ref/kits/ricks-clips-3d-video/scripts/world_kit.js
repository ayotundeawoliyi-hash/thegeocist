// world_kit.js — Ricks-Clips-style 3D world for three.js / Remotion.
// Usage:
//   import { initWorldKit, setSky, country, tree, treeLine, road, ground } from "./world_kit.js";
//   initWorldKit({ scene, world, renderer });   // world = a THREE.Group added to scene
//   country("london");                          // london | india | japan | australia | texas | samoa | medieval
//   or build your own: setSky("dusk"); ground(); road({ edge: "double-yellow-uk" }); treeLine(...)
// Road runs along z; the camera usually looks toward -z. Left-hand traffic heading away: x = -1.8.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
let scene, world, renderer;
export function initWorldKit(o) { scene = o.scene; world = o.world; renderer = o.renderer; }
const std = (o) => new THREE.MeshStandardMaterial(o);
function rb(w, h, d, r, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
function bx(w, h, d, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
const canvasTex = (w, h, draw, srgb = true, rep = [1, 1]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
};
let _seed = 11; const rnd = () => (_seed = (_seed * 16807) % 2147483647) / 2147483647;
// =====================================================================================
// WORLD KIT: stylized Ricks-Clips-style skies, trees, roads and country street sets.
//   setSky(preset)            "dusk" (violet -> pink), "day", "night", "golden"
//   tree(kind, x, z, s)       "broad", "pine", "cypress", "palm", "gum", "cherry"
//   country(name)             "london", "india", "japan", "australia", "texas", "samoa", "medieval"
// Road runs along z (camera usually looks toward -z). Left-hand traffic lane: x = -1.75 heading -z.
// =====================================================================================

const SKIES = {
  dusk:   { top: "#3f3bd1", mid: "#8a76e6", hor: "#f4b9cf", glow: "#ffd9c2", sun: "#ffc9a3", sunI: 2.2, hemiSky: "#a99cff", hemiGround: "#e0a48a", hemiI: 1.9, fog: "#d9a9d6", cloud: "#f6dcf0", cloudShade: "#b9a3e6", elev: 0.35, exposure: 1.0 },
  day:    { top: "#2f6fe0", mid: "#69a4ef", hor: "#cfe4f6", glow: "#ffffff", sun: "#fff1dc", sunI: 3.0, hemiSky: "#bcd8ff", hemiGround: "#8a7a62", hemiI: 1.5, fog: "#cfe0ef", cloud: "#ffffff", cloudShade: "#b8c9e2", elev: 0.7, exposure: 1.0 },
  golden: { top: "#4f7fd6", mid: "#9fb7e6", hor: "#ffd3a0", glow: "#ffe2b0", sun: "#ffc27a", sunI: 3.0, hemiSky: "#c4d2ff", hemiGround: "#b48a62", hemiI: 1.6, fog: "#f0d3b2", cloud: "#fff2e2", cloudShade: "#c9b2c9", elev: 0.4, exposure: 1.0 },
  night:  { top: "#070b2a", mid: "#16205a", hor: "#3d4a8f", glow: "#8ea0ff", sun: "#9fb2ff", sunI: 1.0, hemiSky: "#4659b8", hemiGround: "#1a1830", hemiI: 0.9, fog: "#26306a", cloud: "#5b67a8", cloudShade: "#232c66", elev: 0.5, exposure: 1.15 },
};
let SKY = SKIES.dusk, sunLight;

function setSky(name = "dusk") {
  SKY = SKIES[name];
  const geo = new THREE.SphereGeometry(900, 48, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(SKY.top) }, mid: { value: new THREE.Color(SKY.mid) }, hor: { value: new THREE.Color(SKY.hor) }, glow: { value: new THREE.Color(SKY.glow) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 glow; varying vec3 vP;
      void main(){ float h = clamp(vP.y, -0.1, 1.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.22, 0.75, h));
        float g = pow(max(0.0, dot(normalize(vec3(vP.x, 0.0, vP.z)), vec3(0.0, 0.0, -1.0))), 6.0) * (1.0 - smoothstep(0.0, 0.25, h));
        c = mix(c, glow, g * 0.55); if (vP.y < 0.0) c = hor;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(geo, mat); dome.renderOrder = -10; scene.add(dome);
  scene.fog = new THREE.Fog(SKY.fog, 40, 420);
  scene.add(new THREE.HemisphereLight(SKY.hemiSky, SKY.hemiGround, SKY.hemiI));
  sunLight = new THREE.DirectionalLight(SKY.sun, SKY.sunI);
  sunLight.position.set(-60, 80 * SKY.elev + 6, -25); sunLight.target.position.set(0, 0, 0); scene.add(sunLight, sunLight.target);
  sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunLight.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });
  sunLight.shadow.bias = -0.0005; sunLight.shadow.normalBias = 0.03; sunLight.shadow.radius = 4;
  renderer.toneMappingExposure = SKY.exposure;
  // environment for glossy materials: render the dome into a PMREM
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(geo, mat));
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(envScene, 0.02).texture; scene.environmentIntensity = 0.8;
  clouds();
  if (name === "night") stars();
}

// soft, flat-bottomed stylized clouds (clusters of squashed spheres, lit from below by the low sun)
function clouds(n = 30) {
  const mat = new THREE.MeshStandardMaterial({ color: SKY.cloud, roughness: 1, emissive: new THREE.Color(SKY.cloud).multiplyScalar(0.35), fog: false, flatShading: false });
  const shade = new THREE.MeshStandardMaterial({ color: SKY.cloudShade, roughness: 1, emissive: new THREE.Color(SKY.cloudShade).multiplyScalar(0.25), fog: false });
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), a = -Math.PI * 0.9 + rnd() * Math.PI * 1.8, r = 420 + rnd() * 260;
    const w = 30 + rnd() * 60, puffs = 4 + Math.floor(rnd() * 5);
    for (let k = 0; k < puffs; k++) {
      const pr = w * (0.18 + rnd() * 0.22), px = (k / (puffs - 1) - 0.5) * w * 1.2, py = Math.sin(k / (puffs - 1) * Math.PI) * w * 0.12;
      const p = new THREE.Mesh(new THREE.SphereGeometry(pr, 20, 12), mat); p.position.set(px, py + pr * 0.2, (rnd() - 0.5) * w * 0.3); p.scale.y = 0.72; g.add(p);
    }
    g.position.set(Math.sin(a) * r, 30 + rnd() * 90, -Math.cos(a) * r); g.lookAt(0, g.position.y, 0); scene.add(g);
  }
}
function stars() {
  const pos = []; for (let i = 0; i < 1500; i++) { const a = rnd() * Math.PI * 2, e = 0.08 + rnd() * 0.9; pos.push(Math.cos(a) * Math.cos(e) * 850, Math.sin(e) * 850, Math.sin(a) * Math.cos(e) * 850); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 1.6, sizeAttenuation: false, fog: false })));
}

// ---------- painterly trees: lumpy foliage clumps with a light top / dark underside ----------
function lumpy(r, seed, detail = 3) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3(), col = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const bump = 1 + 0.14 * Math.sin(n.x * 7 + seed) * Math.sin(n.y * 6 + seed * 2) * Math.sin(n.z * 8 + seed * 3);
    v.multiplyScalar(bump); if (v.y < -r * 0.35) v.y = -r * 0.35 + (v.y + r * 0.35) * 0.3;   // flatter bottom
    p.setXYZ(i, v.x, v.y, v.z);
    const t = THREE.MathUtils.clamp((v.y / r + 0.4) / 1.3, 0, 1); col.push(0.55 + 0.45 * t, 0.6 + 0.4 * t, 0.55 + 0.45 * t);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
const TREE_COL = { broad: ["#5f9e3c", "#78b84a", "#4c8a35"], gum: ["#8aa86a", "#a4bd80", "#738f57"], cherry: ["#f3a9c9", "#f7c3da", "#e58db5"], pine: ["#2f6b4a", "#3c7d55"], palm: ["#5da84a", "#4b9140"] };
function tree(kind = "broad", x = 0, z = 0, s = 1, y = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); world.add(g);
  const bark = std({ color: kind === "gum" ? "#d9d2c4" : "#5b4434", roughness: 1 });
  const leaf = (c) => std({ color: c, roughness: 1, vertexColors: true });
  if (kind === "broad" || kind === "gum" || kind === "cherry") {
    const h = kind === "gum" ? 5.5 : 3.2;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, h, 8), bark); trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk);
    if (kind === "gum") for (const a of [0.5, -0.6]) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.2, 6), bark); br.position.set(Math.sin(a) * 0.6, h - 0.6, 0); br.rotation.z = -a; g.add(br); }
    const cols = TREE_COL[kind], n = kind === "gum" ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const r = (kind === "gum" ? 1.0 : 1.35) * (0.7 + rnd() * 0.5), a = i / n * Math.PI * 2 + rnd();
      const m = new THREE.Mesh(lumpy(r, i * 3.1 + x), leaf(cols[i % cols.length]));
      m.position.set(Math.cos(a) * 0.9 * (i ? 1 : 0), h + 0.4 + (i ? rnd() * 1.1 : 1.2), Math.sin(a) * 0.9 * (i ? 1 : 0)); if (kind === "gum") m.scale.y = 0.6;
      m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
  } else if (kind === "pine" || kind === "cypress") {
    const h = kind === "cypress" ? 8 : 6;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.6, 6), bark); trunk.position.y = 0.8; g.add(trunk);
    const tiers = kind === "cypress" ? 1 : 4;
    for (let i = 0; i < tiers; i++) {
      const r = kind === "cypress" ? 0.9 : 1.6 - i * 0.3, hh = kind === "cypress" ? h : 2.2;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, hh, 10, 3), std({ color: TREE_COL.pine[i % 2], roughness: 1, flatShading: true }));
      cone.position.y = kind === "cypress" ? h / 2 + 0.8 : 1.8 + i * 1.15; cone.castShadow = true; g.add(cone);
    }
  } else if (kind === "palm") {
    const pts = []; for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(Math.sin(i / 10 * 1.2) * 1.2, i * 0.7, 0));
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.16, 8), std({ color: "#8b6b4a", roughness: 1 })); trunk.castShadow = true; g.add(trunk);
    const top = pts[pts.length - 1];
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2, frond = new THREE.Group(); frond.position.copy(top); frond.rotation.y = a; g.add(frond);
      const fp = []; for (let i = 0; i <= 8; i++) fp.push(new THREE.Vector3(i * 0.35, Math.sin(i / 8 * Math.PI * 0.8) * 0.7 - i * i * 0.025, 0));
      const leafM = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fp), 16, 0.05, 4), std({ color: "#3f7a33" })); frond.add(leafM);
      for (let i = 1; i < 8; i++) for (const sgn of [-1, 1]) { const bl = new THREE.Mesh(new THREE.PlaneGeometry(0.7 - i * 0.05, 0.12), std({ color: TREE_COL.palm[i % 2], side: THREE.DoubleSide, roughness: 1 })); bl.position.copy(fp[i]).add(new THREE.Vector3(0, -0.05, sgn * 0.3)); bl.rotation.set(sgn * 0.6, Math.PI / 2, 0); bl.castShadow = true; frond.add(bl); }
    }
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), std({ color: "#5c4a2a" })); c.position.copy(top).add(new THREE.Vector3(Math.cos(k * 2) * 0.18, -0.2, Math.sin(k * 2) * 0.18)); g.add(c); }
  }
  return g;
}
// far tree line: rows of soft hazy trees like the reference background
function treeLine(z0, z1, xs, kinds = ["broad", "broad", "pine", "cypress"], density = 1) {
  for (const xSide of xs) for (let z = z0; z > z1; z -= 4 / density) {
    const k = kinds[Math.floor(rnd() * kinds.length)];
    tree(k, xSide + (rnd() - 0.5) * 6 * Math.sign(xSide || 1), z + (rnd() - 0.5) * 3, 0.8 + rnd() * 0.9);
  }
}

// ---------- ground + road ----------
function ground(color = "#7fae55", size = 900) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1), std({ color, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; world.add(m); return m;
}
function road(opts = {}) {
  const len = opts.len ?? 400, w = opts.width ?? 7.4, side = opts.side ?? "left";
  const tex = canvasTex(512, 4096, (c, cw, ch) => {
    c.fillStyle = opts.asphalt ?? "#4a4a52"; c.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 26000; i++) { c.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.08)"; c.fillRect(rnd() * cw, rnd() * ch, 2, 2); }
    const mid = cw / 2;
    if (opts.centre === "double-yellow") { c.fillStyle = "#f2c230"; c.fillRect(mid - 14, 0, 9, ch); c.fillRect(mid + 5, 0, 9, ch); }
    else if (opts.centre !== "none") { c.fillStyle = "#f1efe8"; for (let y = 0; y < ch; y += 260) c.fillRect(mid - 5, y, 10, 150); }
    if (opts.edge === "double-yellow-uk") { c.fillStyle = "#f2c230"; for (const x of [18, 30, cw - 39, cw - 27]) c.fillRect(x, 0, 7, ch); }
    else if (opts.edge !== "none") { c.fillStyle = "#f1efe8"; c.fillRect(14, 0, 9, ch); c.fillRect(cw - 23, 0, 9, ch); }
  }, true, [1, len / 60]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), std({ map: tex, roughness: 0.92 }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, -len / 2 + 30); m.receiveShadow = true; world.add(m); return m;
}
function sidewalk(x, len = 200, w = 3, color = "#b9b4ab") {
  const tex = canvasTex(256, 256, (c, cw, ch) => { c.fillStyle = color; c.fillRect(0, 0, cw, ch); c.strokeStyle = "rgba(0,0,0,0.15)"; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(0, i * 128); c.lineTo(cw, i * 128); c.stroke(); c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, ch); c.stroke(); } }, true, [w / 1.2, len / 1.2]);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, len), std({ map: tex, roughness: 1 })); m.position.set(x, 0.08, -len / 2 + 30); m.receiveShadow = true; world.add(m);
  const kerb = bx(0.18, 0.18, len, std({ color: "#9d978d" }), x - Math.sign(x) * w / 2, 0.09, -len / 2 + 30, world); return m;
}
function textDecal(text, x, z, w, h, color = "#f4f2ea", rotY = 0, font = 900) {
  const t = canvasTex(1024, 256, (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = color; c.font = `${font} 170px DejaVu Sans`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, cw / 2, ch / 2 + 8); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rotY; m.position.set(x, 0.035, z); world.add(m); return m;
}

// ---------- buildings ----------
function facadeTex(o) {
  return canvasTex(512, 1024, (c, w, h) => {
    c.fillStyle = o.wall; c.fillRect(0, 0, w, h);
    if (o.brick) for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { c.fillStyle = new THREE.Color(o.wall).offsetHSL(0, 0, (rnd() - 0.5) * 0.08).getStyle(); c.fillRect(x + 1, y + 1, 30, 14); }
    const floors = o.floors, fh = h / floors;
    for (let f = 0; f < floors; f++) for (let k = 0; k < o.cols; k++) {
      const ww = w / o.cols, x = k * ww + ww * 0.2, y = f * fh + fh * 0.22, wd = ww * 0.6, ht = fh * 0.55;
      if (f === floors - 1 && o.door && k === Math.floor(o.cols / 2)) { c.fillStyle = o.door; c.fillRect(x, y, wd, fh * 0.78); c.fillStyle = "#d8b45a"; c.fillRect(x + wd * 0.75, y + fh * 0.4, 6, 6); continue; }
      c.fillStyle = o.frame ?? "#f2efe6"; c.fillRect(x - 6, y - 6, wd + 12, ht + 12);
      const lit = rnd() < (o.lit ?? 0.35); const gr = c.createLinearGradient(x, y, x + wd, y + ht); gr.addColorStop(0, lit ? "#ffe6a8" : "#2a3550"); gr.addColorStop(1, lit ? "#f6b768" : "#55658a"); c.fillStyle = gr; c.fillRect(x, y, wd, ht);
      c.fillStyle = o.frame ?? "#f2efe6"; c.fillRect(x + wd / 2 - 2, y, 4, ht); c.fillRect(x, y + ht / 2 - 2, wd, 4);
      if (o.balcony) { c.fillStyle = o.balcony; c.fillRect(x - 10, y + ht + 4, wd + 20, 10); for (let b = 0; b < 6; b++) c.fillRect(x - 8 + b * (wd + 16) / 5, y + ht - 20, 3, 26); }
      if (o.sign && f === floors - 1 && k !== Math.floor(o.cols / 2) && rnd() < 0.6) { c.fillStyle = o.sign[Math.floor(rnd() * o.sign.length)]; c.fillRect(x - 10, y - fh * 0.18, wd + 20, fh * 0.14); }
    }
  });
}
function building(x, z, w, d, h, o, rotY = 0) {
  const tex = facadeTex(o), side = std({ color: o.wall, roughness: 1 }), front = std({ map: tex, roughness: 0.95 });
  const mats = [side, side, std({ color: o.roof ?? "#4b3f3a" }), side, front, front];
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); m.position.set(x, h / 2, z); m.rotation.y = rotY; m.castShadow = m.receiveShadow = true; world.add(m);
  if (o.pitched) { const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, d * 0.72, w + 0.3, 4, 1), std({ color: o.roof ?? "#5a3d34", roughness: 0.9 })); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.55); roof.position.set(x, h + d * 0.2, z); world.add(roof); }
  if (o.cornice) bx(w + 0.3, 0.25, d + 0.3, std({ color: o.cornice }), x, h + 0.12, z, world);
  return m;
}
function street(xs, z0, z1, pick) { for (const xSide of xs) { let z = z0; while (z > z1) { const w = 5 + rnd() * 4; const o = pick(); const h = o.h ?? 8 + rnd() * 6; building(xSide, z - w / 2, 6, w, h, o, xSide < 0 ? Math.PI / 2 : -Math.PI / 2); z -= w + 0.1; } } }

// ---------- props ----------
function lampPost(x, z, style = "victorian") {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  const iron = std({ color: style === "victorian" ? "#1c2420" : "#7a7f86", metalness: 0.6, roughness: 0.4 });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.2, 10), iron); p.position.y = 2.1; g.add(p);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.45, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.1), toneMapped: false })); lamp.position.y = 4.4; g.add(lamp);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.25, 6), iron); cap.position.y = 4.75; g.add(cap);
  return g;
}
function belisha(x, z) {   // UK zebra-crossing beacon
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  const stripes = canvasTex(64, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#111" : "#f4f4f0"; c.fillRect(0, i * h / 8, w, h / 8); } });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 12), std({ map: stripes })); p.position.y = 1.3; g.add(p);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.3, 0.2), toneMapped: false })); globe.position.y = 2.8; g.add(globe);
}
function zebra(z, w = 7.4, len = 3.2, lookRight = true) {
  for (let i = 0; i < 8; i++) bx(len, 0.012, 0.5, std({ color: "#f3f1ea", roughness: 0.8 }), 0, 0.03, z, world).position.x = -w / 2 + 0.45 + i * (w - 0.9) / 7.5;
  world.children.slice(-8).forEach((m) => { m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(0.5, 0.012, len); });
  if (lookRight) { textDecal("LOOK RIGHT →", -1.9, z + len / 2 + 0.6, 3.2, 0.8); textDecal("← LOOK LEFT", 1.9, z - len / 2 - 0.6, 3.2, 0.8, "#f4f2ea", Math.PI); }
  belisha(-w / 2 - 0.5, z); belisha(w / 2 + 0.5, z);
}
function phoneBox(x, z, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
  const red = std({ color: "#c8161d", roughness: 0.45 });
  rb(1.0, 2.5, 1.0, 0.04, red, 0, 1.25, 0, g); rb(1.08, 0.2, 1.08, 0.05, red, 0, 2.6, 0, g);
  const glassT = canvasTex(128, 256, (c, w, h) => { c.fillStyle = "#c8161d"; c.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let k = 0; k < 3; k++) { c.fillStyle = "#3d4c62"; c.fillRect(10 + k * 38, 40 + r * 34, 32, 28); } c.fillStyle = "#111"; c.fillRect(8, 6, w - 16, 24); c.fillStyle = "#fff"; c.font = "700 18px DejaVu Sans"; c.textAlign = "center"; c.fillText("TELEPHONE", w / 2, 24); });
  for (let k = 0; k < 4; k++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 2.2), std({ map: glassT, roughness: 0.4 })); pl.position.set(Math.sin(k * Math.PI / 2) * 0.51, 1.3, Math.cos(k * Math.PI / 2) * 0.51); pl.rotation.y = k * Math.PI / 2; g.add(pl); }
}
function doubleDecker(x, z, yaw = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; world.add(g);
  const red = new THREE.MeshPhysicalMaterial({ color: "#d0141b", roughness: 0.3, clearcoat: 1 });
  rb(2.5, 4.1, 10.5, 0.25, red, 0, 2.35, 0, g);
  const win = new THREE.MeshPhysicalMaterial({ color: "#1b2533", roughness: 0.05, clearcoat: 1, envMapIntensity: 2 });
  for (const y of [1.9, 3.5]) for (const s of [-1, 1]) bx(0.02, 0.85, 8.8, win, s * 1.26, y, -0.3, g);
  bx(2.3, 0.9, 0.02, win, 0, 3.5, -5.26, g); bx(2.3, 1.1, 0.02, win, 0, 2.0, -5.26, g);
  for (const s of [-1, 1]) bx(0.03, 0.12, 9.5, std({ color: "#f2efe6" }), s * 1.27, 2.75, 0, g);
  const dest = canvasTex(512, 96, (c, w, h) => { c.fillStyle = "#111"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffd23a"; c.font = "700 56px DejaVu Sans"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("88  CLAPHAM", w / 2, h / 2); });
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.3), new THREE.MeshBasicMaterial({ map: dest })); dm.position.set(0, 2.75, -5.27); dm.rotation.y = Math.PI; g.add(dm);
  const rubber = std({ color: "#111", roughness: 0.9 });
  for (const wz of [-3.4, 3.2]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 24), rubber); w.rotation.z = Math.PI / 2; w.position.set(s * 1.1, 0.5, wz); g.add(w); }
  for (const s of [-1, 1]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 2), toneMapped: false })); hl.position.set(s * 0.85, 0.75, -5.27); hl.rotation.y = Math.PI; g.add(hl); }
  return g;
}
function rickshaw(x, z, yaw = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; world.add(g);
  const green = new THREE.MeshPhysicalMaterial({ color: "#1f8a3b", roughness: 0.4, clearcoat: 0.6 }), yellow = new THREE.MeshPhysicalMaterial({ color: "#f2c418", roughness: 0.4, clearcoat: 0.6 }), black = std({ color: "#151515" });
  rb(1.3, 0.75, 2.4, 0.2, green, 0, 0.75, 0, g);                         // body tub
  rb(1.35, 0.12, 2.0, 0.06, yellow, 0, 1.85, 0.2, g);                      // canopy top
  for (const s of [-1, 1]) { bx(0.05, 0.9, 0.05, black, s * 0.62, 1.35, -0.7, g); bx(0.05, 0.9, 0.05, black, s * 0.62, 1.35, 1.1, g); }
  rb(1.25, 0.55, 0.08, 0.05, std({ color: "#2b3440", roughness: 0.1 }), 0, 1.4, -0.9, g);   // windscreen
  rb(0.5, 0.9, 0.5, 0.12, green, 0, 0.6, -1.25, g);                         // nose
  const hl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 2), toneMapped: false })); hl.position.set(0, 0.9, -1.51); hl.rotation.y = Math.PI; g.add(hl);
  for (const [wx, wz] of [[0, -1.25], [-0.6, 0.8], [0.6, 0.8]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.15, 18), black); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.26, wz); g.add(w); }
  return g;
}
function decoTruck(x, z, yaw = 0) {   // Indian goods truck with painted "HORN OK PLEASE" tailgate
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; world.add(g);
  const cab = new THREE.MeshPhysicalMaterial({ color: "#e8622b", roughness: 0.4, clearcoat: 0.5 });
  rb(2.3, 2.0, 1.8, 0.15, cab, 0, 1.6, -3.0, g);
  const bodyT = canvasTex(512, 256, (c, w, h) => { const cols = ["#f2c418", "#1f8a3b", "#d32f6a", "#2a6fd6"]; for (let i = 0; i < 8; i++) { c.fillStyle = cols[i % 4]; c.fillRect(0, i * h / 8, w, h / 8); } c.fillStyle = "#fff8e1"; c.fillRect(30, 70, w - 60, 120); c.fillStyle = "#c0122c"; c.font = "800 44px DejaVu Sans"; c.textAlign = "center"; c.fillText("HORN OK", w / 2, 122); c.fillText("PLEASE", w / 2, 172); });
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 4.5), [std({ color: "#1f8a3b" }), std({ color: "#1f8a3b" }), std({ color: "#f2c418" }), std({ color: "#333" }), std({ map: bodyT }), std({ color: "#d32f6a" })]);
  box.position.set(0, 1.9, 0.4); box.castShadow = true; g.add(box);
  const rubber = std({ color: "#111" }); for (const wz of [-3, 1.6]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 20), rubber); w.rotation.z = Math.PI / 2; w.position.set(s * 1.05, 0.5, wz); g.add(w); }
  return g;
}
function vendingMachine(x, z, rot = 0, col = "#e9eef3") {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
  rb(1.0, 1.9, 0.75, 0.04, std({ color: col, roughness: 0.4 }), 0, 0.95, 0, g);
  const face = canvasTex(256, 512, (c, w, h) => { c.fillStyle = "#f8fbff"; c.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { c.fillStyle = ["#e53935", "#1e88e5", "#43a047", "#fdd835", "#fb8c00"][(r + k) % 5]; c.fillRect(14 + k * 46, 30 + r * 70, 30, 52); c.fillStyle = "#333"; c.fillRect(14 + k * 46, 86 + r * 70, 30, 6); } c.fillStyle = "#222"; c.fillRect(20, 340, w - 40, 90); });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.5), new THREE.MeshBasicMaterial({ map: face, toneMapped: false, color: new THREE.Color(1.15, 1.15, 1.15) })); f.position.set(0, 1.05, 0.38); g.add(f);
}
function utilityPole(x, z) { const p = bx(0.22, 9, 0.22, std({ color: "#8d8a83" }), x, 4.5, z, world); bx(1.8, 0.12, 0.12, std({ color: "#5c5a55" }), x, 8.3, z, world); for (const o of [-0.7, 0.7]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 12), std({ color: "#6c6a64" })); t.position.set(x + o * 0.4, 7.6, z); world.add(t); } }
function wires(xa, xb, zs, y = 8.2) {
  const mat = new THREE.LineBasicMaterial({ color: "#222" });
  for (let i = 0; i < zs.length - 1; i++) for (const dx of [-0.7, -0.2, 0.3, 0.8]) for (const x of [xa, xb]) {
    const a = new THREE.Vector3(x + dx, y, zs[i]), b = new THREE.Vector3(x + dx, y, zs[i + 1]), m = a.clone().lerp(b, 0.5); m.y -= 0.6;
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(a, m, b).getPoints(16)), mat));
  }
}
function mountFuji(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(6, 60, 40, 48, 4), std({ color: "#5d6a9a", roughness: 1, fog: true })); cone.position.y = 20; g.add(cone);
  const snow = new THREE.Mesh(new THREE.CylinderGeometry(6, 19, 12, 48, 1), std({ color: "#f4f1fb", roughness: 1 })); snow.position.y = 34.2; g.add(snow);
}
function mesa(x, z, s = 1, col = "#c45a32") { const m = new THREE.Mesh(new THREE.CylinderGeometry(14, 18, 10, 9, 2), std({ color: col, roughness: 1, flatShading: true })); m.position.set(x, 5 * s, z); m.scale.set(s * 2.2, s, s); world.add(m); return m; }
function roadSign(x, z, kind, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
  bx(0.08, 2.6, 0.08, std({ color: "#9aa1a8", metalness: 0.7 }), 0, 1.3, 0, g);
  const t = canvasTex(256, 256, (c, w, h) => {
    if (kind === "kangaroo") { c.fillStyle = "#111"; c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); c.fillRect(-92, -92, 184, 184); c.fillStyle = "#f2c418"; c.fillRect(-84, -84, 168, 168); c.restore(); c.fillStyle = "#111"; c.beginPath(); c.ellipse(120, 140, 40, 26, -0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(160, 100, 14, 10, -0.3, 0, 7); c.fill(); c.fillRect(150, 70, 6, 24); c.beginPath(); c.moveTo(90, 150); c.lineTo(50, 190); c.lineTo(60, 196); c.lineTo(100, 160); c.fill(); c.fillRect(110, 160, 10, 40); c.fillRect(130, 158, 10, 40); }
    else if (kind === "keepleft") { c.fillStyle = "#1d5fbf"; c.beginPath(); c.arc(w / 2, h / 2, 120, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 8; c.stroke(); c.fillStyle = "#fff"; c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI * 0.75); c.fillRect(-14, -50, 28, 90); c.beginPath(); c.moveTo(-40, -50); c.lineTo(40, -50); c.lineTo(0, -95); c.fill(); c.restore(); }
    else { c.fillStyle = "#1f6b3a"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "700 40px DejaVu Sans"; c.textAlign = "center"; c.fillText(kind, w / 2, h / 2 + 14); }
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide })); face.position.y = 2.55; g.add(face);
}
function waterTower(x, z, text = "") {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  const steel = std({ color: "#c9ccd1", metalness: 0.5, roughness: 0.5 });
  for (let k = 0; k < 4; k++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 14, 8), steel); const a = k / 4 * Math.PI * 2 + Math.PI / 4; leg.position.set(Math.cos(a) * 2.2, 7, Math.sin(a) * 2.2); g.add(leg); }
  const tank = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 20), steel); tank.scale.y = 0.75; tank.position.y = 16; g.add(tank);
  if (text) { const t = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = "#c9ccd1"; c.fillRect(0, 0, w, h); c.fillStyle = "#1d3f8a"; c.font = "900 150px DejaVu Sans"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h / 2); }); const band = new THREE.Mesh(new THREE.CylinderGeometry(4.02, 4.02, 2.2, 48, 1, true, -Math.PI / 3, Math.PI * 0.9), std({ map: t })); band.position.y = 16; g.add(band); }
}
function fale(x, z, s = 1) {   // Samoan open-sided house
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  const wood = std({ color: "#8b6a46" });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 8), wood); p.position.set(Math.cos(a) * 3, 1.2, Math.sin(a) * 2.2); g.add(p); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.8, 24), std({ color: "#b58a52", roughness: 1 })); roof.scale.z = 0.75; roof.position.y = 3.6; roof.castShadow = true; g.add(roof);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.4, 0.4, 24), std({ color: "#9a9187" })); floor.scale.z = 0.75; floor.position.y = 0.2; g.add(floor);
}
function samoanBus(x, z, yaw = 0) {   // colourful wooden "aiga" bus
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; world.add(g);
  const t = canvasTex(1024, 256, (c, w, h) => { const cols = ["#ff3d7f", "#ffd23a", "#2ec4b6", "#3a86ff"]; for (let i = 0; i < 4; i++) { c.fillStyle = cols[i]; c.fillRect(0, i * h / 4, w, h / 4); } for (let k = 0; k < 8; k++) { c.fillStyle = "#1b2533"; c.fillRect(30 + k * 122, 40, 90, 80); } c.fillStyle = "#fff"; c.font = "800 46px DejaVu Sans"; c.fillText("APIA EXPRESS", 340, 220); });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 8), [std({ map: t }), std({ map: t }), std({ color: "#f4f1e6" }), std({ color: "#222" }), std({ color: "#ff3d7f" }), std({ color: "#2ec4b6" })]);
  body.position.y = 1.8; body.castShadow = true; g.add(body);
  const rubber = std({ color: "#111" }); for (const wz of [-2.8, 2.6]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 20), rubber); w.rotation.z = Math.PI / 2; w.position.set(s * 1.05, 0.48, wz); g.add(w); }
}
function ocean(z = -120, color = "#3fb6c6") { const m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 900), new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, metalness: 0.1, clearcoat: 1, envMapIntensity: 1.5 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.01, z - 450); world.add(m); return m; }
function clockTower(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  const stone = std({ color: "#c9b48a", roughness: 0.9 });
  bx(8, 60, 8, stone, 0, 30, 0, g); bx(9, 12, 9, stone, 0, 66, 0, g);
  const face = canvasTex(256, 256, (c, w, h) => { c.fillStyle = "#e9dfc6"; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.strokeStyle = "#2b2b2b"; c.lineWidth = 8; c.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; c.fillStyle = "#2b2b2b"; c.fillRect(128 + Math.cos(a) * 95 - 4, 128 + Math.sin(a) * 95 - 4, 8, 8); } c.lineWidth = 10; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 50); c.moveTo(128, 128); c.lineTo(180, 128); c.stroke(); });
  for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.CircleGeometry(3.5, 32), new THREE.MeshBasicMaterial({ map: face })); f.position.set(Math.sin(k * Math.PI / 2) * 4.55, 66, Math.cos(k * Math.PI / 2) * 4.55); f.rotation.y = k * Math.PI / 2; g.add(f); }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(6, 22, 4), std({ color: "#3d4a5c" })); spire.rotation.y = Math.PI / 4; spire.position.y = 83; g.add(spire);
}
function castle(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  const stone = std({ color: "#9d968c", roughness: 1 });
  bx(30, 12, 4, stone, 0, 6, 0, g);
  for (const tx of [-15, 15, 0]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, tx === 0 ? 26 : 18, 16), stone); t.position.set(tx, tx === 0 ? 13 : 9, 0); g.add(t); const roof = new THREE.Mesh(new THREE.ConeGeometry(5, 8, 16), std({ color: "#5a4a7a" })); roof.position.set(tx, (tx === 0 ? 26 : 18) + 4, 0); g.add(roof); }
  for (let k = -6; k <= 6; k++) bx(1.4, 1.6, 4.2, stone, k * 2.2, 12.8, 0, g);
}

// ---------- country presets ----------
function country(name) {
  const C = {};
  if (name === "london") {
    setSky("dusk"); ground("#6f8f5a"); road({ centre: "dashes", edge: "double-yellow-uk", asphalt: "#3f3f46" });
    sidewalk(-5.2); sidewalk(5.2);
    street([-10.5, 10.5], 25, -140, () => ({ wall: ["#9a4a32", "#a85a3c", "#8a3f2c", "#e9e1cf"][Math.floor(rnd() * 4)], brick: rnd() < 0.75, floors: 4, cols: 3, door: ["#111", "#1d3f8a", "#7a1020", "#1f5f3a"][Math.floor(rnd() * 4)], cornice: "#efe9dc", h: 11 + rnd() * 3, lit: 0.45 }));
    zebra(-14); phoneBox(-4.4, -6, Math.PI / 2); for (let z = 10; z > -120; z -= 14) { lampPost(-4.2, z); lampPost(4.2, z - 7); }
    doubleDecker(1.8, -38, 0); clockTower(-14, -230, 1.0);
    treeLine(-60, -200, [-22, 22], ["broad", "broad", "cypress"]);
    C.left = true;
  } else if (name === "india") {
    setSky("golden"); ground("#b99868"); road({ centre: "dashes", edge: "none", asphalt: "#5a5551" });
    sidewalk(-5.2, 200, 3, "#c9b08a"); sidewalk(5.2, 200, 3, "#c9b08a");
    street([-10.5, 10.5], 25, -140, () => ({ wall: ["#f2a7b6", "#5fc6c0", "#f6d35a", "#9ad06e", "#f29a5a", "#b7a6ea"][Math.floor(rnd() * 6)], floors: 4, cols: 3, balcony: "#2f3a40", sign: ["#d32f2f", "#1976d2", "#388e3c", "#fbc02d"], door: "#6d4c41", h: 10 + rnd() * 5, lit: 0.5 }));
    for (let z = 5; z > -100; z -= 9) utilityPole(-4.6, z); wires(-4.6, 4.6, Array.from({ length: 12 }, (_, i) => 5 - i * 9));
    rickshaw(-1.8, -9, Math.PI); rickshaw(1.9, -16, 0); rickshaw(-1.7, -24, Math.PI); decoTruck(-1.9, -36, Math.PI);
    treeLine(-40, -200, [-22, 22], ["broad", "broad", "palm"]);
    C.left = true;
  } else if (name === "japan") {
    setSky("dusk"); ground("#7c9a68"); road({ centre: "none", edge: "solid", asphalt: "#474a52", width: 6 });
    sidewalk(-4.4, 200, 1.6, "#bdb8b0"); sidewalk(4.4, 200, 1.6, "#bdb8b0");
    street([-8.4, 8.4], 25, -140, () => ({ wall: ["#e8e2d6", "#d9cfc0", "#cfd6db", "#efe9e0"][Math.floor(rnd() * 4)], floors: 3, cols: 2, sign: ["#d32f2f", "#1976d2", "#f5f5f5"], door: "#5a4a3a", pitched: rnd() < 0.5, roof: "#3c4656", h: 7 + rnd() * 4, lit: 0.55 }));
    for (let z = 8; z > -100; z -= 11) utilityPole(-3.8, z); wires(-3.8, -3.8, Array.from({ length: 11 }, (_, i) => 8 - i * 11), 8.2);
    vendingMachine(-4.6, -5, Math.PI / 2, "#e53935"); vendingMachine(-4.6, -6.1, Math.PI / 2, "#eef2f6"); vendingMachine(4.6, -18, -Math.PI / 2, "#1e88e5");
    mountFuji(10, -380, 1.3); treeLine(-50, -200, [-20, 20], ["cherry", "broad", "pine"]);
    C.left = true;
  } else if (name === "australia") {
    setSky("golden"); ground("#c8703e"); road({ centre: "dashes", edge: "solid", asphalt: "#4b4646" });
    roadSign(-4.8, -10, "kangaroo", Math.PI * 0.1); mesa(40, -260, 1.6); mesa(-70, -320, 1.1, "#b3502c");
    for (let i = 0; i < 26; i++) tree("gum", (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * 40), -rnd() * 220, 0.8 + rnd() * 0.6);
    for (let i = 0; i < 60; i++) { const b = new THREE.Mesh(lumpy(0.6 + rnd() * 0.5, i), std({ color: "#9a9a5a", vertexColors: true, roughness: 1 })); b.position.set((rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 50), 0.3, -rnd() * 200); b.scale.y = 0.6; world.add(b); }   // spinifex
    C.left = true;
  } else if (name === "texas") {
    setSky("day"); ground("#c9b07a"); road({ centre: "double-yellow", edge: "solid", asphalt: "#3d3d42" });
    waterTower(-24, -70, "TEXAS"); for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(lumpy(0.5 + rnd() * 0.6, i), std({ color: "#7d8b4a", vertexColors: true, roughness: 1 })); b.position.set((rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 60), 0.3, -rnd() * 220); b.scale.y = 0.55; world.add(b); }
    mesa(-60, -300, 1.2, "#b98a5a"); for (let z = 0; z > -200; z -= 25) { const p = bx(0.2, 8, 0.2, std({ color: "#6b5a46" }), 6, 4, z, world); }
    C.left = false;
  } else if (name === "samoa") {
    setSky("golden"); ground("#76a94f"); road({ centre: "dashes", edge: "none", asphalt: "#4d4d50", width: 6.5 });
    ocean(-60); fale(14, -20, 1.2); fale(-16, -34, 1);
    for (let i = 0; i < 22; i++) tree("palm", (rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 18), 5 - rnd() * 60, 0.9 + rnd() * 0.5);
    samoanBus(-1.6, -14, Math.PI); C.left = true;
  } else if (name === "medieval") {
    setSky("dusk"); ground("#6f9a4a"); road({ centre: "none", edge: "none", asphalt: "#8a6f4e", width: 4 });
    castle(0, -160, 1.4); treeLine(10, -140, [-14, 14], ["broad", "pine", "cypress"], 1.2);
    C.left = true;
  }
  return C;
}

export { SKIES, setSky, clouds, stars, lumpy, tree, treeLine, ground, road, sidewalk, textDecal, building, street, lampPost, belisha, zebra, phoneBox, doubleDecker, rickshaw, decoTruck, vendingMachine, utilityPole, wires, mountFuji, mesa, roadSign, waterTower, fale, samoanBus, ocean, clockTower, castle, country };
