// Frost on glass: a frosted-glass layer whose crystals can grow (crawl in from the edges or from seed points), be
// scraped away exactly along a swept card edge (a painted mask), and creep back into the scraped hole.
//
//   const fg = frostGlass({ w: 1.4, h: 0.8 })          // flat pane in its own frame: x right, y up, frost on the +z face
//   fg.group                                            // add to the scene (contains the glass and the frost layer)
//   fg.setGrow(k)       0 = clear glass, 1 = fully frosted (crystals arrive first along fern veins, then fill in)
//   fg.setRegrow(k)     0..1: frost creeps back in from the edges of anything scraped (shot 1's hole re-growing)
//   fg.paintScrape(segs)  clears frost along swept card-edge segments (see wprops_card.ts scrapeRig, which drives it)
//   frostOnMesh(glassMesh, o)  the same frost layer conformed to an existing glass mesh (a car's windshield)
//   lensFrost()         frost on the camera lens (shot 31): call .update(camera, grow) every frame
//
// Every call is a pure function of its inputs (no frame-to-frame state), so out-of-order rendering is safe.
import * as THREE from "three";
import { cnv, ctx2, canTex, fbm, normalCanvas, rnd } from "./wprops_util";

// ---------------------------------------------------------------- tileable frost crystal textures
type FrostTex = { map: THREE.Texture; normal: THREE.Texture; aux: THREE.Texture };
let FT: FrostTex | null = null;
const S = 1024;
function fern(g: CanvasRenderingContext2D, r: () => number, x: number, y: number, a: number, len: number, wd: number, depth: number) {
  // a dendrite: a gently curving stem with alternating side branches at ~60 deg that shorten toward the tip
  const steps = Math.max(4, Math.round(len / 9)); let px = x, py = y, ang = a; const curl = (r() - 0.5) * 0.05;
  const pts: [number, number][] = [[px, py]];
  for (let i = 1; i <= steps; i++) { ang += curl + (r() - 0.5) * 0.08; px += Math.cos(ang) * (len / steps); py += Math.sin(ang) * (len / steps); pts.push([px, py]); }
  g.lineWidth = wd; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke();
  if (depth <= 0) return;
  for (let i = 1; i < pts.length - 1; i++) {
    const f = i / pts.length, bl = len * (0.42 - 0.3 * f) * (0.6 + r() * 0.5); if (bl < 3) continue;
    const da = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
    const side = i % 2 ? 1 : -1;
    fern(g, r, pts[i][0], pts[i][1], da + side * (0.8 + (r() - 0.5) * 0.7), bl, wd * 0.6, depth - 1);
    if (r() < 0.45) fern(g, r, pts[i][0], pts[i][1], da - side * (0.8 + (r() - 0.5) * 0.7), bl * (0.5 + r() * 0.4), wd * 0.6, depth - 1);
  }
}
export function frostTextures(): FrostTex {
  if (FT) return FT;
  const r = rnd(31);
  // 1) fern dendrites (drawn with wrap-around so the tile repeats seamlessly)
  const fc = cnv(S, S), fg = ctx2(fc); fg.fillStyle = "#000"; fg.fillRect(0, 0, S, S); fg.lineCap = "round"; fg.lineJoin = "round";
  const ferns: [number, number, number, number, number, number, number][] = [];
  for (let i = 0; i < 46; i++) ferns.push([r() * S, r() * S, r() * Math.PI * 2, 120 + r() * 260, 2.6 + r() * 1.8, 0.55 + r() * 0.35, 2]);
  for (let i = 0; i < 260; i++) ferns.push([r() * S, r() * S, r() * Math.PI * 2, 18 + r() * 70, 1.3 + r() * 1.1, 0.35 + r() * 0.4, 1]);
  for (const [x, y, a, l, w, al, d] of ferns) {
    const seed = r() * 1e6;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox < -l || x + ox > S + l || y + oy < -l || y + oy > S + l) continue;
      fg.strokeStyle = `rgba(255,255,255,${al})`; fern(fg, rnd(seed), x + ox, y + oy, a, l, w, d);
    }
  }
  // needle crystals and small six-armed stars scattered between the ferns
  for (let i = 0; i < 1400; i++) { const x = r() * S, y = r() * S, a = r() * Math.PI, l = 4 + r() * 22; fg.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.45})`; fg.lineWidth = 0.8 + r() * 0.8;
    const n = r() < 0.25 ? 3 : 1; for (let k = 0; k < n; k++) { const b = a + (k * Math.PI) / 3; fg.beginPath(); fg.moveTo(x - Math.cos(b) * l / 2, y - Math.sin(b) * l / 2); fg.lineTo(x + Math.cos(b) * l / 2, y + Math.sin(b) * l / 2); fg.stroke(); } }
  const fernF = new Float32Array(S * S); { const d = fg.getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) fernF[i] = d[i * 4] / 255; }
  // 2) hoar-frost grain (cloudy granular base) and sparkle grains
  const hoar = fbm(S, S, 7, 6, 8), fine = fbm(S, S, 19, 3, 128);
  const spark = new Float32Array(S * S); for (let i = 0; i < 9000; i++) { const x = Math.floor(r() * S), y = Math.floor(r() * S); spark[y * S + x] = 0.5 + r() * 0.5; if (r() < 0.4) spark[y * S + ((x + 1) % S)] = 0.6; }
  const mapC = cnv(S, S), mg = ctx2(mapC), img = mg.createImageData(S, S), D = img.data;
  const auxC = cnv(S, S), ag = ctx2(auxC), aimg = ag.createImageData(S, S), A = aimg.data;
  const hf = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    const h = hoar[i], f = fernF[i], fi = fine[i];
    const dens = Math.min(1, 0.4 + 0.6 * (h - 0.3) + 0.5 * f + 0.22 * (fi - 0.4) + spark[i] * 0.25);
    const c = 232 + 23 * Math.min(1, f + spark[i]);   // denser veins are whiter, thin hoar keeps a faint blue
    D[i * 4] = c - 4 * (1 - f); D[i * 4 + 1] = c - 2 * (1 - f); D[i * 4 + 2] = Math.min(255, c + 2); D[i * 4 + 3] = Math.max(0, dens) * 255;
    A[i * 4] = f * 255; A[i * 4 + 1] = fi * 255; A[i * 4 + 2] = spark[i] * 255; A[i * 4 + 3] = 255;
    hf[i] = 0.55 * f + 0.25 * h + 0.2 * fi + spark[i] * 0.3;
  }
  mg.putImageData(img, 0, 0); ag.putImageData(aimg, 0, 0);
  const map = canTex(mapC, true, true), aux = canTex(auxC, false, true), normal = canTex(normalCanvas(hf, S, S, 5, true), false, true);
  FT = { map, normal, aux }; return FT;
}

// ---------------------------------------------------------------- arrival field (where frost forms first)
export type GrowFrom = "edges" | "uniform" | { points: [number, number][] };
function arrivalField(w: number, h: number, from: GrowFrom, seed = 3) {
  const N = 256, M = Math.round(N * Math.min(2, Math.max(0.5, h / w))), n = fbm(N, M, seed, 4, 4), f = new Float32Array(N * M);
  let mx = 1e-6;
  for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
    const u = x / (N - 1), v = 1 - y / (M - 1), px = u * w, py = v * h; let d: number;
    if (from === "edges") d = Math.min(px, w - px, py, h - py) / (Math.min(w, h) / 2);
    else if (from === "uniform") d = 0.3;
    else { d = 1e9; for (const [sx, sy] of from.points) d = Math.min(d, Math.hypot(px - sx, py - sy)); d /= Math.hypot(w, h) * 0.6; }
    const v2 = d * 0.78 + n[y * N + x] * 0.4; f[y * N + x] = v2; mx = Math.max(mx, v2);
  }
  const c = cnv(N, M), g = ctx2(c), img = g.createImageData(N, M);
  for (let i = 0; i < f.length; i++) { const v = (f[i] / mx) * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0); return canTex(c, false);
}

// ---------------------------------------------------------------- scrape mask
export type ScrapeSeg = { a0: [number, number]; b0: [number, number]; a1: [number, number]; b1: [number, number] };
export class ScrapeMask {
  crisp: HTMLCanvasElement; blur: HTMLCanvasElement; texC: THREE.CanvasTexture; texB: THREE.CanvasTexture; key = "";
  constructor(public rect: { x: number; y: number; w: number; h: number }, res = 1024) {
    const W = res, H = Math.max(16, Math.round(res * (rect.h / rect.w)));
    this.crisp = cnv(W, H); this.blur = cnv(W, H);
    for (const c of [this.crisp, this.blur]) { const g = ctx2(c); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
    this.texC = canTex(this.crisp, false); this.texB = canTex(this.blur, false);
    for (const t of [this.texC, this.texB]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  }
  /** glass-local metres -> mask pixels */
  px(p: [number, number]): [number, number] { const W = this.crisp.width, H = this.crisp.height; return [((p[0] - this.rect.x) / this.rect.w) * W, (1 - (p[1] - this.rect.y) / this.rect.h) * H]; }
  /** repaint from scratch: every swept quad is cleared; `nicks` (0..1 along the edge) leave thin residual frost lines */
  paint(segs: ScrapeSeg[], nicks: number[] = [0.13, 0.37, 0.71, 0.88], key = "") {
    if (key && key === this.key) return; this.key = key;
    const g = ctx2(this.crisp), W = this.crisp.width, H = this.crisp.height; g.globalCompositeOperation = "source-over"; g.filter = "none";
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.lineJoin = "round"; g.lineWidth = 1.2;
    for (const s of segs) { const A0 = this.px(s.a0), B0 = this.px(s.b0), A1 = this.px(s.a1), B1 = this.px(s.b1);
      g.beginPath(); g.moveTo(A0[0], A0[1]); g.lineTo(B0[0], B0[1]); g.lineTo(B1[0], B1[1]); g.lineTo(A1[0], A1[1]); g.closePath(); g.fill(); g.stroke(); }
    // residual streaks: nicks in the card edge leave hairlines of frost along the stroke direction
    g.strokeStyle = "rgb(120,120,120)"; g.lineCap = "round";
    for (const k of nicks) { g.lineWidth = 1.1 + (k * 7 % 1) * 1.1; g.beginPath(); let first = true;
      for (const s of segs) { const p0 = this.px([s.a0[0] + (s.b0[0] - s.a0[0]) * k, s.a0[1] + (s.b0[1] - s.a0[1]) * k]), p1 = this.px([s.a1[0] + (s.b1[0] - s.a1[0]) * k, s.a1[1] + (s.b1[1] - s.a1[1]) * k]);
        if (first) { g.moveTo(p0[0], p0[1]); first = false; } else g.lineTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); }
      if (!first) g.stroke(); }
    const b = ctx2(this.blur); b.filter = "none"; b.fillStyle = "#000"; b.fillRect(0, 0, W, H); b.filter = `blur(${Math.max(2, W / 110)}px)`; b.drawImage(this.crisp, 0, 0); b.filter = "none";
    // G = distance inside the cleared area (chamfer 3-4 transform, 0 at the edge, 1 at >= DMAX px): frost re-grows
    // inward from the edge by this distance, so re-growth always starts at the hole's rim
    const cd = g.getImageData(0, 0, W, H).data, bd = b.getImageData(0, 0, W, H), D = new Float32Array(W * H), BIG = 1e6, DMAX = 96 * (W / 1024);
    for (let i = 0; i < W * H; i++) D[i] = cd[i * 4] > 127 ? BIG : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!D[i]) continue; let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + 3); if (y > 0) { v = Math.min(v, D[i - W] + 3); if (x > 0) v = Math.min(v, D[i - W - 1] + 4); if (x < W - 1) v = Math.min(v, D[i - W + 1] + 4); } else v = Math.min(v, 3); if (x === 0) v = Math.min(v, 3); D[i] = v; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!D[i]) continue; let v = D[i];
      if (x < W - 1) v = Math.min(v, D[i + 1] + 3); else v = Math.min(v, 3); if (y < H - 1) { v = Math.min(v, D[i + W] + 3); if (x < W - 1) v = Math.min(v, D[i + W + 1] + 4); if (x > 0) v = Math.min(v, D[i + W - 1] + 4); } else v = Math.min(v, 3); D[i] = v; }
    for (let i = 0; i < W * H; i++) bd.data[i * 4 + 1] = Math.min(255, (D[i] / 3 / DMAX) * 255);
    b.putImageData(bd, 0, 0);
    this.texC.needsUpdate = true; this.texB.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the frost material
export type FrostOpts = { tile?: number; grow?: GrowFrom; thick?: number; ridge?: number; seed?: number; tint?: THREE.ColorRepresentation; opacity?: number };
type FrostU = { uMaskB: { value: THREE.Texture }; uMaskC: { value: THREE.Texture }; uArr: { value: THREE.Texture }; uAux: { value: THREE.Texture };
  uRect: { value: THREE.Vector4 }; uGrow: { value: number }; uRegrow: { value: number }; uThick: { value: number }; uRidge: { value: number }; uSize: { value: THREE.Vector2 }; uOpa: { value: number } };
const BLACK = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
/** The frost layer material. size = glass size in metres (UV 0..1 spans it). Returns the material and its uniforms. */
export function frostMaterial(size: THREE.Vector2, o: FrostOpts = {}) {
  const T = frostTextures(), tile = o.tile ?? 0.22;
  const rep = (t: THREE.Texture) => { const c = t.clone(); c.repeat.set(size.x / tile, size.y / tile); c.needsUpdate = true; return c; };
  const map = rep(T.map), nm = rep(T.normal), aux = rep(T.aux);
  const m = new THREE.MeshStandardMaterial({ color: o.tint ?? "#ffffff", map, normalMap: nm, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.78, metalness: 0,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const U: FrostU = { uMaskB: { value: BLACK }, uMaskC: { value: BLACK }, uArr: { value: arrivalField(size.x, size.y, o.grow ?? "edges", o.seed ?? 3) }, uAux: { value: aux },
    uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uGrow: { value: 1 }, uRegrow: { value: 0 }, uThick: { value: o.thick ?? 0.00035 }, uRidge: { value: o.ridge ?? 0.0012 }, uSize: { value: size.clone() }, uOpa: { value: o.opacity ?? 1 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    const common = `uniform sampler2D uMaskB; uniform sampler2D uArr; uniform vec4 uRect; uniform float uGrow; uniform float uRegrow; uniform float uThick; uniform float uRidge; uniform vec2 uSize;
      vec2 frMB2(vec2 uv){ vec2 mu = (uv - uRect.xy) / uRect.zw; if (mu.x < 0.0 || mu.y < 0.0 || mu.x > 1.0 || mu.y > 1.0) return vec2(0.0); return texture2D(uMaskB, mu).rg; }
      float frMB(vec2 uv){ return frMB2(uv).x; }
      float frClr(vec2 uv){ vec2 m = frMB2(uv); float c = smoothstep(0.43, 0.57, m.x); return uRegrow > 0.0 ? c * smoothstep(uRegrow * 0.85 - 0.04, uRegrow * 0.85, m.y) : c; }
      float frArr(vec2 uv){ return texture2D(uArr, uv).r; }`;
    sh.vertexShader = common + "\nvarying vec2 vRaw;\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        vRaw = uv;
        float frH0; { float mb = frMB(uv); float clr = frClr(uv); float rg = smoothstep(0.04, 0.42, mb) * (1.0 - smoothstep(0.43, 0.57, mb));
          float g = smoothstep(frArr(uv) - 0.05, frArr(uv) + 0.2, uGrow); frH0 = (uThick * (1.0 - clr) + uRidge * rg * rg) * g; }
        if (uRidge > 0.0) { vec2 e = vec2(0.004, 0.0);
          float hx, hy;
          { vec2 q = uv + e.xy; float mb = frMB(q); float clr = frClr(q); float rg = smoothstep(0.04, 0.42, mb) * (1.0 - smoothstep(0.43, 0.57, mb)); float g = smoothstep(frArr(q) - 0.05, frArr(q) + 0.2, uGrow); hx = (uThick * (1.0 - clr) + uRidge * rg * rg) * g; }
          { vec2 q = uv + e.yx; float mb = frMB(q); float clr = frClr(q); float rg = smoothstep(0.04, 0.42, mb) * (1.0 - smoothstep(0.43, 0.57, mb)); float g = smoothstep(frArr(q) - 0.05, frArr(q) + 0.2, uGrow); hy = (uThick * (1.0 - clr) + uRidge * rg * rg) * g; }
          vec3 dn = vec3(-(hx - frH0) / (e.x * uSize.x), -(hy - frH0) / (e.x * uSize.y), 1.0);
          objectNormal = normalize(objectNormal + vec3(dn.xy, 0.0)); }`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += normalize(normal) * frH0;");
    sh.fragmentShader = common + "\nuniform sampler2D uMaskC; uniform sampler2D uAux; uniform float uOpa; varying vec2 vRaw;\n" + sh.fragmentShader
      .replace("#include <map_fragment>", `
        vec4 f1 = texture2D(map, vMapUv); vec2 uv2 = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.41 + vec2(0.31, 0.17); vec4 f2 = texture2D(map, uv2);
        vec3 ax1 = texture2D(uAux, vMapUv).rgb, ax2 = texture2D(uAux, uv2).rgb;
        float fern = max(ax1.r, ax2.r * 0.85), grain = ax1.g, spark = max(ax1.b, ax2.b);
        diffuseColor.rgb *= mix(f1.rgb, f2.rgb, 0.4);
        float dens = clamp(f1.a * 0.72 + f2.a * 0.42, 0.0, 1.0);`)
      .replace("#include <alphamap_fragment>", `
        float mb = frMB(vRaw), mc = 0.0; { vec2 mu = (vRaw - uRect.xy) / uRect.zw; if (mu.x >= 0.0 && mu.y >= 0.0 && mu.x <= 1.0 && mu.y <= 1.0) mc = texture2D(uMaskC, mu).r; }
        float th = 0.5 + (grain - 0.5) * 0.16;
        float clr = smoothstep(th - 0.015, th + 0.015, mb);
        float ridge = smoothstep(0.04, 0.42, mb) * (1.0 - clr);
        if (uRegrow > 0.0) { float dIn = frMB2(vRaw).y, rg = uRegrow * (0.35 + 0.75 * fern + 0.25 * grain); clr *= smoothstep(rg - 0.02, rg, dIn); }
        float resid = (1.0 - smoothstep(0.5, 0.8, mc)) * smoothstep(0.85, 0.95, mb) * clr;
        float arr = frArr(vRaw) * 0.62 + (1.0 - fern) * 0.38;
        float gr = smoothstep(arr - 0.035, arr + 0.005, uGrow) * mix(0.5, 1.0, smoothstep(arr, arr + 0.22, uGrow));
        diffuseColor.a = clamp((dens * (1.0 - clr) + resid * 0.75 + ridge * 0.5) * gr, 0.0, 1.0) * uOpa;
        diffuseColor.rgb *= 1.0 + ridge * 0.12;`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.1, spark * 0.85);");
  };
  m.customProgramCacheKey = () => "wfrost";
  m.userData.noInk = true;
  return { mat: m, U };
}

// ---------------------------------------------------------------- frosted glass pane
export type FrostGlass = {
  group: THREE.Group; glass: THREE.Mesh; frost: THREE.Mesh; size: THREE.Vector2; mask: ScrapeMask;
  setGrow: (k: number) => void; setRegrow: (k: number) => void; paintScrape: (segs: ScrapeSeg[], key?: string) => void; U: FrostU;
};
/** A flat frosted pane: w x h metres, frost on the +z face. maskRect (glass-local metres, origin bottom-left) is the area
 *  the scrape mask covers (smaller = sharper edges for a macro); segs = frost-layer subdivisions (relief needs ~1 mm). */
export function frostGlass(o: FrostOpts & { w: number; h: number; maskRect?: { x: number; y: number; w: number; h: number }; maskRes?: number; segs?: number; glass?: boolean } ) {
  const g = new THREE.Group(), size = new THREE.Vector2(o.w, o.h);
  const glassM = new THREE.MeshPhysicalMaterial({ color: "#dfe8ea", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
  glassM.userData.noInk = true;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), glassM); glass.position.set(o.w / 2, o.h / 2, 0); glass.renderOrder = 2; glass.userData.noInk = true; glass.visible = o.glass !== false; g.add(glass);
  const { mat, U } = frostMaterial(size, o);
  const sg = o.segs ?? 64, fr = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h, sg, Math.max(1, Math.round(sg * (o.h / o.w)))), mat);
  fr.position.set(o.w / 2, o.h / 2, 0.0002); fr.renderOrder = 3; fr.receiveShadow = true; fr.userData.noInk = true; g.add(fr);
  const rect = o.maskRect ?? { x: 0, y: 0, w: o.w, h: o.h }, mask = new ScrapeMask(rect, o.maskRes ?? 1024);
  U.uMaskB.value = mask.texB; U.uMaskC.value = mask.texC; U.uRect.value.set(rect.x / o.w, rect.y / o.h, rect.w / o.w, rect.h / o.h);
  return { group: g, glass, frost: fr, size, mask, U,
    setGrow: (k: number) => { U.uGrow.value = k; }, setRegrow: (k: number) => { U.uRegrow.value = k; },
    paintScrape: (segs: ScrapeSeg[], key = "") => mask.paint(segs, undefined, key) } as FrostGlass;
}

/** Frost layer on an existing glass mesh (a windshield): its geometry is cloned, pushed 0.3 mm out along the normals and
 *  given planar UVs across its widest plane. Added as a child of the mesh. Grow with .setGrow(k). */
export function frostOnMesh(glassMesh: THREE.Mesh, o: FrostOpts = {}) {
  const geo = glassMesh.geometry.clone(); geo.computeBoundingBox(); if (!geo.attributes.normal) geo.computeVertexNormals();
  const bb = geo.boundingBox!, sz = bb.getSize(new THREE.Vector3());
  // project along the thinnest axis
  const ax = sz.x < sz.y && sz.x < sz.z ? 0 : sz.y < sz.z ? 1 : 2, uA = ax === 0 ? 2 : 0, vA = ax === 1 ? 2 : 1;
  const p = geo.attributes.position as THREE.BufferAttribute, n = geo.attributes.normal as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
  const mn = [bb.min.x, bb.min.y, bb.min.z], ex = [sz.x, sz.y, sz.z];
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; uv[i * 2] = (v[uA] - mn[uA]) / ex[uA]; uv[i * 2 + 1] = (v[vA] - mn[vA]) / ex[vA];
    p.setXYZ(i, v[0] + n.getX(i) * 0.0003, v[1] + n.getY(i) * 0.0003, v[2] + n.getZ(i) * 0.0003); }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const size = new THREE.Vector2(ex[uA], ex[vA]), { mat, U } = frostMaterial(size, { ...o, ridge: 0, thick: 0 });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; m.userData.noInk = true; m.receiveShadow = true; glassMesh.add(m);
  return { mesh: m, U, setGrow: (k: number) => { U.uGrow.value = k; } };
}

/** Frost on the camera lens: a pane 2 cm in front of the camera, sized to the view, growing in from the frame edges
 *  (seeded at the corners so it crawls like hoar frost). Add .mesh to the set root; call update(cam, grow) each frame. */
export function lensFrost(o: { seed?: number } = {}) {
  const W = 0.16, H = 0.16 * 16 / 9;
  const { mat, U } = frostMaterial(new THREE.Vector2(W, H), { tile: 0.05, grow: { points: [[0, 0], [W, 0], [0, H * 0.55], [W, H], [W * 0.3, H]] }, seed: o.seed ?? 9, ridge: 0, thick: 0 });
  mat.depthTest = false; mat.fog = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); m.renderOrder = 50; m.frustumCulled = false; m.userData.noInk = true;
  const dir = new THREE.Vector3(), q = new THREE.Quaternion(), pw = new THREE.Vector3();
  return { mesh: m, U, update: (cam: THREE.PerspectiveCamera, grow: number) => {
    const d = Math.max(cam.near * 1.5, 0.03), h = 2 * d * Math.tan((cam.fov * Math.PI) / 360), w = h * cam.aspect;
    cam.getWorldDirection(dir); pw.copy(cam.position).addScaledVector(dir, d); cam.getWorldQuaternion(q);
    const par = m.parent; if (par) { par.updateMatrixWorld(); par.worldToLocal(pw); const pq = par.getWorldQuaternion(new THREE.Quaternion()).invert(); q.premultiply(pq); }
    m.position.copy(pw); m.quaternion.copy(q); m.scale.set((w / W) * 1.02, (h / H) * 1.02, 1); U.uGrow.value = grow; } };
}
