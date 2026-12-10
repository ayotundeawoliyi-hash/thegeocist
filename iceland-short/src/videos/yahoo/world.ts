// The whole Yahoo world in one scene: the city (HQ plaza, Google, the exchange, GeoCities, Tumblr, the avenues, the
// skyline), the college campus, the suburb garage and the boardroom. update(id, f, cam) poses everything for shot
// `id` at frame f (a pure function of id + f): camera, light, live screens, props that change, the cast and effects.
import * as THREE from "three";
import { Pen, fxBurst, fxPuff, fxStars, fxSparkle, fxMoney, fxShout } from "./toon";
import { drawLogo, drawBannerLogo, FONT, rr } from "./logos";
import { TEX, patch, skyDome, cloud, planter, house, stringLights, signMat, repTex, shade as shadeHex } from "./town";
import {
  canvasTex, LiveTex, block, glassTower, roundTower, stepTower, yahooHQ, bang, googleHQ, msTower, fbTower, geoBuilding, tumblrShop, exchange, dorm,
  garageHouse, car, road, crosswalk, tree, lampPost, bench, box, cyl, lam, mesh, panel, PURPLE,
  hydrant, bin, newsBox, mailbox, trafficLight, cart, cafeSet, busStop, fountain, flowerBed, roofBill, bus,
} from "./city";
import { CardPool, Put, Act, EXTRAS, CAST2, Expr } from "./cast2d";
import { NOINK } from "../whitedeath/ink";
import {
  FPS, SHOTS, EV, V3, camAt, smooth, clamp01, easeOut, HQ, GOOG, EXCH, BILL, GEO, TUMB, GANTRY, DORM, GARAGE, ROOM, add, Light,
} from "./story";

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 12) => Math.round(v * n) / n;
const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const put = (p: THREE.Object3D, o: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); p.add(o); return o; };
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

// ---------------- effects: camera-facing sprites from cached canvases ----------------
type FxReq = { key: string; w: number; h: number; draw: (p: Pen) => void; p: V3; sw: number; sh: number; rot?: number };
class FxPool {
  root = new THREE.Group(); private cache = new Map<string, THREE.CanvasTexture>(); private meshes: THREE.Mesh[] = [];
  private tex(r: FxReq) {
    let t = this.cache.get(r.key);
    if (!t) { const c = document.createElement("canvas"); c.width = r.w; c.height = r.h; r.draw(new Pen(c.getContext("2d")!)); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.cache.set(r.key, t); if (this.cache.size > 300) { const k0 = this.cache.keys().next().value as string; this.cache.get(k0)!.dispose(); this.cache.delete(k0); } }
    return t;
  }
  sync(reqs: FxReq[], cam: THREE.Camera) {
    let i = 0;
    for (const r of reqs) {
      if (i >= this.meshes.length) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.Texture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.layers.set(NOINK); m.renderOrder = 2; m.frustumCulled = false; this.root.add(m); this.meshes.push(m); }
      const m = this.meshes[i++]; m.visible = true; (m.material as THREE.MeshBasicMaterial).map = this.tex(r);
      m.position.set(...r.p); m.scale.set(r.sw, r.sh, 1); m.quaternion.copy(cam.quaternion); if (r.rot) m.rotateZ(r.rot);
    }
    for (; i < this.meshes.length; i++) this.meshes[i].visible = false;
  }
}
const puff = (out: FxReq[], t: number, t0: number, p: V3, s = 1.2, dur = 0.6) => { const u = (t - t0) / dur; if (u < 0 || u >= 1) return; const k = q(u, 16); out.push({ key: `puff${k}`, w: 300, h: 300, draw: (pp) => fxPuff(pp, k), p, sw: s, sh: s }); };
const sparkle = (out: FxReq[], t: number, t0: number, p: V3, s = 0.5, col = "#fff6c0", dur = 0.5) => { const u = (t - t0) / dur; if (u < 0 || u >= 1) return; const k = q(u, 16); out.push({ key: `sp${k}${col}`, w: 256, h: 256, draw: (pp) => fxSparkle(pp, k, col), p, sw: s, sh: s }); };
const burst = (out: FxReq[], t: number, t0: number, p: V3, s = 1.4, col = "#fff3b0", dur = 0.3) => { const u = (t - t0) / dur; if (u < 0 || u >= 1) return; const k = q(u, 16); out.push({ key: `bu${k}${col}`, w: 500, h: 500, draw: (pp) => fxBurst(pp, k, col), p, sw: s, sh: s }); };
const stars = (out: FxReq[], t: number, p: V3, s = 0.8) => { const k = q((t * 0.8) % 1, 24); out.push({ key: `st${k}`, w: 420, h: 210, draw: (pp) => fxStars(pp, k), p, sw: s, sh: s / 2 }); };
const shout = (out: FxReq[], t: number, t0: number, p: V3, s = 0.9, dur = 0.3) => { const u = (t - t0) / dur; if (u < 0 || u >= 1) return; const k = q(t, 10); out.push({ key: `sh${k}`, w: 512, h: 512, draw: (pp) => fxShout(pp, k), p, sw: s, sh: s }); };
const glyph = (out: FxReq[], ch: string, col: string, p: V3, s: number, pop = 1, rot = 0) => out.push({ key: `gl${ch}${col}`, w: 256, h: 256, draw: (pp) => { const g = pp.g; g.font = FONT(900, 200); g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 22; g.strokeStyle = "#16161c"; g.lineJoin = "round"; g.strokeText(ch, 128, 140); g.fillStyle = col; g.fillText(ch, 128, 140); }, p, sw: s * pop, sh: s * pop, rot });
const money = (out: FxReq[], t: number, t0: number, c: V3, n = 8) => { if (t < t0) return; for (let i = 0; i < n; i++) { const per = 1.6 + hh(i, 2), u = ((t - t0) / per + hh(i, 3)) % 1; out.push({ key: "money", w: 256, h: 128, draw: (pp) => fxMoney(pp), p: [c[0] + (hh(i, 4) - 0.5) * 3 + 0.3 * Math.sin(t * 2 + i), c[1] + 3.2 * (1 - u), c[2] + (hh(i, 5) - 0.5) * 2], sw: 0.42, sh: 0.21, rot: t * (1.5 + hh(i, 6) * 3) + i }); } };
const heart = (out: FxReq[], p: V3, s: number) => out.push({ key: "heart", w: 256, h: 256, draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(128, 222); g.bezierCurveTo(20, 150, 10, 60, 72, 44); g.bezierCurveTo(108, 36, 124, 60, 128, 80); g.bezierCurveTo(132, 60, 148, 36, 184, 44); g.bezierCurveTo(246, 60, 236, 150, 128, 222); g.closePath(); g.fillStyle = "#ff4f7a"; g.fill(); g.lineWidth = 14; g.strokeStyle = "#16161c"; g.stroke(); }, p, sw: s, sh: s });

// ---------------- the world ----------------
type Car = { o: THREE.Object3D; lane: number; x0: number; v: number; alongX: boolean; c: number };
/** a passer-by: walks a -> b (wrapping lanes, or back and forth), or stands at a */
type Amb = { who: string; a: [number, number]; b?: [number, number]; v?: number; ph: number; wrap?: boolean; look?: number; expr?: Expr };
const strHash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
// shop names (our own dot-com era storefronts) + rooftop ads
const SHOPS: [string, string, string][] = [["BYTE BURGER", "#e23d3d", "#ffffff"], ["DIAL-UP DINER", "#ffd23a", "#16161c"], ["MODEM MART", "#2f5fb3", "#ffffff"], ["PIXEL PIZZA", "#ff8a3a", "#ffffff"],
  ["FLOPPY FIX", "#2fbf8a", "#ffffff"], ["CD-ROM CITY", "#a45cff", "#ffffff"], ["PAGER PLUS", "#16161c", "#ffd23a"], ["NET CAFE", "#6a4a3a", "#fff3d6"], ["CYBER SUSHI", "#ff5f7a", "#ffffff"],
  ["BOOT-UP BOOKS", "#3f6f9d", "#ffffff"], ["CLICK CUTS", "#ffffff", "#e23d3d"], ["RAM RECORDS", "#16161c", "#ff5fa2"], ["BEEPER BAGELS", "#ffd6a5", "#8a4a2a"], ["404 TACOS", "#3ad06b", "#16161c"], ["JPEG PHOTO", "#ffffff", "#2f5fb3"], ["LOG-ON LAUNDRY", "#7fc4d9", "#16161c"]];
const ADS: [string, string, string, string][] = [["GET ONLINE!", "NEW 56K MODEMS", "#6a1fd6", "#ffffff"], ["PAGERS", "NOW 50% OFF", "#ffd23a", "#16161c"], ["BUY A .COM", "DOMAINS FROM $70", "#2fbf8a", "#ffffff"],
  ["BROADBAND!", "NO MORE DIAL TONE", "#e23d3d", "#ffffff"], ["BYTE BURGER", "NOW WITH WI-FI", "#ff8a3a", "#ffffff"], ["CD-ROM CITY", "1000s OF DISCS", "#2f5fb3", "#ffffff"]];
export class World {
  root = new THREE.Group();
  cards = new CardPool(); fx = new FxPool();
  sky: THREE.Mesh; hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; fog: THREE.Fog;
  clouds = new THREE.Group(); cars: Car[] = [];
  hqScreen: LiveTex; tick: LiveTex; chart: LiveTex; bill: LiveTex; roomScreen: LiveTex;
  geoB: THREE.Object3D; rubble: THREE.Object3D; soldBanner: THREE.Object3D; sticker: THREE.Object3D; yard: THREE.Object3D;
  pedestals: THREE.Object3D; tagG: THREE.Object3D; tagY: THREE.Object3D; slide: THREE.Object3D; kiosk: THREE.Object3D; gantry: THREE.Object3D;
  lamps: THREE.Mesh[] = []; slidePts: V3[] = []; amb: Amb[] = [];
  glows: THREE.MeshLambertMaterial[] = []; neons: THREE.MeshLambertMaterial[] = []; pools = new THREE.Group();
  constructor() {
    const R = this.root;
    this.sky = skyDome("#5d9ce2", "#92c4ef", "#d3e9f7"); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#e3f0ff", "#b8a888", 1.45); R.add(this.hemi);
    this.sun = new THREE.DirectionalLight("#fff1dc", 2.5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; R.add(this.sun, this.sun.target);
    this.fog = new THREE.Fog("#d3e9f7", 90, 520);
    R.add(this.cards.root, this.fx.root, this.clouds);
    patch(R, TEX.grass(), 0, 40, 900, 900, 3, -0.03, "#c4dcb4");
    this.buildCity(R); this.buildStreetLife(R); this.buildAmbient();
    const hq = this.buildHQ(R); this.hqScreen = hq;
    const ex = exchange(); put(R, ex.g, EXCH[0], 0, EXCH[2]); this.tick = ex.tick; this.chart = ex.chart;
    this.bill = this.buildBillboard(R);
    this.geoB = put(R, geoBuilding(), GEO[0], 0, GEO[2]);
    this.rubble = this.buildRubble(R);
    put(R, tumblrShop(), TUMB[0], 0, TUMB[2]);
    this.yard = this.buildYard(R);
    this.buildCampus(R); this.buildSuburb(R);
    this.roomScreen = this.buildRoom(R);
    this.gantry = this.buildGantry(R);
    this.soldBanner = this.buildSold(R); this.sticker = this.buildSticker(R);
    this.pedestals = this.buildPedestals(R); this.tagG = this.buildTag(R, "CHEAP", "#ffffff", [1.4, 0, 4.2]); this.tagY = this.buildTag(R, "PRICELESS", "#ffd23a", [-1.4, 0, 4.2]);
    this.slide = this.buildSlide(R); this.kiosk = this.buildKiosk(R);
    let cs = 1;
    for (const [x, y, z, w] of [[-60, 40, -150, 46], [10, 52, -190, 60], [70, 38, -140, 40], [-130, 46, -120, 50], [140, 50, -170, 56], [-20, 34, -110, 34], [40, 44, 60, 40], [-80, 40, 40, 40], [120, 40, 60, 44]] as [number, number, number, number][]) {
      const c = cloud(cs++, w); c.position.set(x, y, z); c.lookAt(0, y, 200); this.clouds.add(c);
    }
    R.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.MeshLambertMaterial).emissiveIntensity === 1.6 && !this.lamps.some((x) => x.material === m.material)) this.lamps.push(m); });
    // dusk / night: lit windows (userData.glow) and neon (userData.neon) are driven per shot from light()
    const gs = new Set<THREE.MeshLambertMaterial>(), ns = new Set<THREE.MeshLambertMaterial>();
    R.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const mt of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshLambertMaterial[]) { if (mt.userData.glow !== undefined) gs.add(mt); if (mt.userData.neon) ns.add(mt); } });
    this.glows = [...gs]; this.neons = [...ns];
    // warm pools of light on the pavement under the avenue lamps
    const pt = canvasTex(256, 256, (c) => { const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,214,150,0.85)"); gr.addColorStop(0.45, "rgba(255,190,120,0.35)"); gr.addColorStop(1, "rgba(255,170,100,0)"); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); });
    const pm = new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pg = new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2);
    for (const [x, z] of this.lampSpots) { const m = new THREE.Mesh(pg, pm); m.position.set(x, 0.03, z); m.layers.set(NOINK); m.renderOrder = 1; this.pools.add(m); }
    R.add(this.pools);
  }
  private lampSpots: [number, number][] = [];

  // ---------------- city ----------------
  private buildCity(R: THREE.Object3D) {
    // ground: paved blocks between the roads
    for (const [x, z, w, d, col] of [[0, -11, 52, 50, "#efe6d8"], [48, -11, 28, 50, "#e8e2d8"], [85, -11, 30, 50, "#e8e2d8"], [-48, -11, 28, 50, "#ece4dc"], [-85, -11, 30, 50, "#e8e2d8"],
      [0, 35, 200, 26, "#e4ded4"], [0, -58, 200, 48, "#e4ded4"]] as [number, number, number, number, string][]) patch(R, TEX.slabs(), x, z, w, d, 3, 0.004, col);
    patch(R, TEX.ornate(), 0, 0, 40, 17, 5, 0.012, "#ffffff"); // the HQ plaza: decorative paving
    for (const [x, z] of [[-16, 2], [16, 2]] as [number, number][]) patch(R, TEX.grass(), x, z, 9, 10, 3, 0.014, "#d8f0c4");
    road(R, 0, 15, 240, true); road(R, 0, -30, 240, true);
    for (const x of [-30, 30, -66, 66]) { road(R, x, -7.5, 37, false); road(R, x, 36, 34, false); road(R, x, -60, 52, false); }
    for (const x of [-30, 30, -66, 66]) for (const z of [15, -30]) { crosswalk(R, x - 6, z, true); crosswalk(R, x + 6, z, true); }
    // avenue trees + lamps
    for (let x = -105; x <= 105; x += 15) { if ([-30, 30, -66, 66].some((c) => Math.abs(x - c) < 7)) continue; if (Math.abs(x) > 26) put(R, tree(Math.round(x * 3 + 7), 1.25), x, 0, 9.4); put(R, tree(Math.round(x * 5 + 3), 1.2), x + 7, 0, 20.6); }
    for (let x = -100; x <= 100; x += 20) { if ([-30, 30, -66, 66].some((c) => Math.abs(x - c) < 6)) continue; const l = lampPost(); if (Math.abs(x + 3.5) > 24) { put(R, l, x + 3.5, 0, 9.2); this.lampSpots.push([x + 3.5, 9.6]); } const l2 = lampPost(); put(R, l2, x - 4, 0, 20.8); this.lampSpots.push([x - 4, 20.4]); }
    // the skyline: our own mix of blocks and towers (seeded), avoiding the landmark plots
    const F: [number, number, number, number, number, string][] = [ // x, z, w, d, h, kind
      [-14, -52, 12, 12, 30, "step"], [16, -50, 7, 0, 26, "round"], [52, -52, 0, 0, 0, "ms"], [-50, -52, 0, 0, 0, "fb"], [84, -50, 12, 12, 40, "glass"], [-84, -50, 12, 12, 34, "glassg"],
      [-14, -72, 14, 10, 18, "brick"], [16, -72, 14, 10, 22, "office"], [84, -72, 14, 10, 16, "office2"], [-84, -72, 14, 10, 20, "brick"], [40, -74, 12, 10, 24, "glassp"], [-40, -74, 12, 10, 14, "office"],
      [12, -40, 10, 6, 9, "shop"], [-14, -40, 12, 6, 8, "shop2"], [44, -40, 10, 6, 10, "shop3"], [-44, -40, 10, 6, 7, "shop"], [96, -38, 8, 6, 12, "office2"], [-97, -38, 8, 6, 10, "brick"],
      [-90, 30, 14, 10, 10, "brick"], [-60, 30, 14, 10, 7, "shop2"], [-40, 30, 12, 10, 6, "shop"], [-14, 30, 14, 10, 4.6, "shop3"], [0, 30, 12, 10, 7, "brick"], [14, 30, 14, 10, 4.6, "shop3"], [40, 30, 12, 10, 7, "brick"], [60, 30, 14, 10, 6, "shop2"], [90, 30, 14, 10, 9, "office"],
      [-90, 50, 16, 12, 14, "office2"], [-50, 52, 16, 12, 18, "glassp"], [0, 54, 18, 12, 12, "brick"], [50, 52, 16, 12, 16, "office"], [90, 50, 16, 12, 22, "glassg"],
      [-20, -17, 8, 10, 15, "office"], [20, -17, 8, 10, 18, "brick"], [62, -14, 8, 8, 14, "round2"], [-62, -16, 6, 0, 16, "round3"], [-100, -14, 8, 10, 11, "brick"], [104, -12, 8, 10, 18, "office"],
      [-130, -40, 16, 14, 26, "glass"], [130, -40, 16, 14, 30, "step2"], [-130, 10, 14, 14, 12, "brick"], [130, 10, 14, 14, 14, "office2"], [-130, 60, 16, 14, 16, "office"], [130, 60, 16, 14, 18, "glassp"],
      [-60, -95, 20, 14, 30, "glassg"], [0, -100, 20, 14, 44, "glass"], [60, -96, 20, 14, 34, "step"], [-110, -90, 18, 14, 22, "brick"], [110, -92, 18, 14, 26, "office"],
    ];
    const STY: Record<string, () => THREE.Object3D> = {};
    let s = 100;
    for (const [x, z, w, d, h, k] of F) {
      s++; let b: THREE.Object3D;
      const rnd = hh(s, 1), sg = SHOPS[s % SHOPS.length];
      if (k === "ms") b = msTower(); else if (k === "fb") b = fbTower();
      else if (k === "step") b = stepTower({ w, h, wall: "#e9d6b8", seed: s }); else if (k === "step2") b = stepTower({ w, h, wall: "#cfe0ea", seed: s });
      else if (k === "round") b = roundTower({ r: w, h, style: { wall: "#f2c94c", win: "ribbon", frame: "#ffffff", lit: 0.4 }, dome: "#2fbf8a", seed: s });
      else if (k === "round2") b = roundTower({ r: w / 2, h, style: { wall: "#ff8a6a", win: "square", frame: "#ffffff", lit: 0.4 }, seed: s });
      else if (k === "round3") b = roundTower({ r: w, h, style: { wall: "#9fd2f2", win: "ribbon", frame: "#ffffff", glass: "#2c4a6a", lit: 0.4 }, dome: "#f25a5a", seed: s });
      else if (k === "glass") b = glassTower({ w, d, h, tint: "#4d8fc4", tiers: 3, spire: true });
      else if (k === "glassg") b = glassTower({ w, d, h, tint: "#3aa38a", tiers: 2 });
      else if (k === "glassp") b = glassTower({ w, d, h, tint: "#c46aa8", tiers: 2 });
      else if (k === "brick") b = block({ w, d, h, style: { wall: "#c2553f", win: "tall", frame: "#f4ecd8", brick: true, balcony: rnd < 0.5, lit: 0.35 }, store: rnd < 0.6 ? ["#c2553f", "#2fbf8a"] : undefined, roof: rnd < 0.3 ? "garden" : "flat", seed: s, sign: sg });
      else if (k === "office") b = block({ w, d, h, style: { wall: "#f1ead8", win: "grid", frame: "#ffffff", glass: "#3a5a7a", lit: 0.35 }, store: ["#f1ead8", "#ff6f61"], seed: s, sign: sg });
      else if (k === "office2") b = block({ w, d, h, style: { wall: "#7fc4d9", win: "ribbon", frame: "#ffffff", glass: "#2c4a6a", lit: 0.35 }, seed: s });
      else if (k === "shop") b = block({ w, d, h, style: { wall: "#ffd6a5", win: "arch", frame: "#ffffff", shutter: "#3f9d4f", lit: 0.5 }, store: ["#ffd6a5", "#e8505b"], roof: rnd < 0.5 ? "hip" : "flat", roofCol: "#c9343c", seed: s, sign: sg });
      else if (k === "shop2") b = block({ w, d, h, style: { wall: "#b8e0c8", win: "square", frame: "#ffffff", shutter: "#4a7fb5", lit: 0.5 }, store: ["#b8e0c8", "#5ab8ff"], roof: "hip", roofCol: "#4a7fb5", seed: s, sign: sg });
      else b = block({ w, d, h, style: { wall: "#f7c6d9", win: "grid", frame: "#ffffff", lit: 0.5 }, store: ["#f7c6d9", "#a45cff"], roof: "flat", seed: s, sign: sg });
      // face the nearest avenue
      const ry = z > 15 ? Math.PI : 0;
      put(R, b, x, 0, z, ry);
      if (["brick", "office", "office2"].includes(k) && h <= 12 && hh(s, 7) < 0.6) { const ad = ADS[s % ADS.length]; put(R, roofBill(ad[0], ad[1], ad[2], ad[3], Math.min(8, w * 0.6), 2.8), x, h + 0.45, z + (ry ? 1 : -1) * d * 0.1, ry); }
      void STY;
    }
    // the Google HQ on its lawn
    patch(R, TEX.grass(), GOOG[0], GOOG[2] + 8, 22, 12, 3, 0.016, "#d8f0c4");
    put(R, googleHQ().g, GOOG[0], 0, GOOG[2]);
    for (const [dx, dz] of [[-9, 6], [9, 6], [-9, 12], [9, 12]]) put(R, tree(dx * 7 + dz, 1.2), GOOG[0] + dx, 0, GOOG[2] + dz);
    // trees + benches round the GeoCities and Tumblr plots
    for (const [x, z] of [[GEO[0] - 10, GEO[2] + 9], [GEO[0] + 10, GEO[2] + 9], [TUMB[0] - 8, TUMB[2] + 9], [TUMB[0] + 8, TUMB[2] + 10], [EXCH[0] + 12, EXCH[2] + 12]]) put(R, tree(Math.round(x + z), 1.3), x, 0, z);
    // traffic
    const cols = ["#e8505b", "#ffd84a", "#4a7fb5", "#ffffff", "#3fbf7a", "#ff8a3a", "#a45cff"];
    for (let i = 0; i < 18; i++) { const c = i % 9 === 4 ? bus(["#ffd23a", "#e23d3d"][i % 2]) : car(cols[i % cols.length]); R.add(c); this.cars.push({ o: c, lane: i % 2 ? 13.1 : 16.9, x0: -110 + i * 13 + hh(i, 1) * 6, v: (i % 2 ? -1 : 1) * (5 + hh(i, 2) * 3), alongX: true, c: i }); }
    for (let i = 0; i < 6; i++) { const c = car(cols[(i + 3) % cols.length]); R.add(c); this.cars.push({ o: c, lane: i % 2 ? -31.9 : -28.1, x0: -90 + i * 37, v: (i % 2 ? -1 : 1) * 5, alongX: true, c: i + 20 }); }
  }
  private buildStreetLife(R: THREE.Object3D) {
    // kerbside clutter along the avenues
    const kinds = [() => hydrant(), () => bin(), () => newsBox("#e23d3d"), () => newsBox("#2f5fb3"), () => mailbox(), () => bin("#3a4a6a")];
    let n = 0;
    for (const [z, ry] of [[10.75, 0], [19.25, Math.PI], [-24.75, Math.PI], [-35.25, 0]] as [number, number][])
      for (let x = -104; x <= 104; x += 6.5) {
        n++; if ([-30, 30, -66, 66].some((c) => Math.abs(x - c) < 7) || (z === 10.75 && Math.abs(x) < 22) || hh(n, 3) < 0.3) continue;
        put(R, kinds[Math.floor(hh(n, 4) * kinds.length)](), x + (hh(n, 5) - 0.5) * 2, 0, z, ry);
      }
    // traffic lights at the crossings
    for (const x of [-30, 30, -66, 66]) { put(R, trafficLight(), x + 5.3, 0, 10.4, -Math.PI / 2); put(R, trafficLight(), x - 5.3, 0, 19.6, Math.PI / 2); put(R, trafficLight(), x + 5.3, 0, -35.6, -Math.PI / 2); put(R, trafficLight(), x - 5.3, 0, -24.4, Math.PI / 2); }
    // bus stops with our own ads
    put(R, busStop("DIAL-UP DINER", "OPEN 24/7", "#ffd23a", "#16161c"), -22, 0, 10.1, 0);
    put(R, busStop("NEW! 56K", "MODEMS IN STOCK", "#6a1fd6", "#ffffff"), 44, 0, 19.9, Math.PI);
    put(R, busStop("PAGER PLUS", "BEEP ME!", "#2fbf8a", "#ffffff"), -80, 0, 19.9, Math.PI);
    put(R, busStop("GET ONLINE", "IT'S THE FUTURE", "#ff6f61", "#ffffff"), 78, 0, -35.2, 0);
    // carts, cafe tables, flower beds, a fountain
    put(R, cart("HOT DOGS", "#e8e2d8", "#e23d3d"), -13.5, 0, 3.2, 0.3);
    put(R, cart("COFFEE", "#6a4a3a", "#2fbf8a"), GOOG[0] - 8, 0, GOOG[2] + 9.5, 0.4);
    put(R, cart("PRETZELS", "#ffd23a", "#4a7fb5"), EXCH[0] + 9, 0, EXCH[2] + 11, -0.4);
    put(R, cart("ICE CREAM", "#ffd6e8", "#ff5fa2"), DORM[0] - 6.5, 0, DORM[2] + 13.5, 0.3);
    put(R, cart("TACOS", "#3ad06b", "#ffd23a"), 36, 0, 20.6, Math.PI);
    put(R, fountain(), 9.5, 0, -2.5);
    put(R, flowerBed(4, 1.6, 3), -8.2, 0, -6.8); put(R, flowerBed(4, 1.6, 4), 6.5, 0, -6.8);
    for (const [i, x] of [-44, -36, 10, 18, 56, 64].entries()) put(R, cafeSet(["#e23d3d", "#2f5fb3", "#2fbf8a", "#ff8a3a", "#a45cff", "#ffd23a"][i]), x, 0, 23.4, hh(i, 8));
    for (const [i, x] of [-52, -40, 40, 52].entries()) put(R, cafeSet(["#ff5f7a", "#3f9d4f", "#4a7fb5", "#ff8a3a"][i]), x, 0, -37.6 + 0.0, hh(i, 9));
  }
  private buildAmbient() {
    const pool = [...EXTRAS, "c1", "c2", "c3", "c4", "c6"]; let n = 0;
    const who = () => pool[(n++ * 7) % pool.length];
    const lane = (z: number, cnt: number, sg: number, x0 = -110, x1 = 110, v0 = 1.0) => { for (let i = 0; i < cnt; i++) { const zz = z + (hh(n, 2) - 0.5) * 0.5; this.amb.push({ who: who(), a: [sg > 0 ? x0 : x1, zz], b: [sg > 0 ? x1 : x0, zz], v: v0 + hh(n, 4) * 0.5, ph: i / cnt + hh(n, 5) * 0.03, wrap: true }); } };
    // busy sidewalks round the HQ block (where most cameras look), thinner further out
    lane(10.3, 12, 1, -46, 46); lane(9.0, 12, -1, -46, 46); lane(19.7, 12, -1, -46, 46); lane(21.0, 12, 1, -46, 46); lane(22.3, 8, -1, -46, 46, 0.8);
    lane(10.0, 8, 1); lane(20.4, 8, -1); lane(-24.9, 8, 1); lane(-35.6, 8, -1);
    lane(6.4, 6, 1, -21, 21, 0.9); lane(7.7, 6, -1, -21, 21, 0.9);
    const pp = (a: [number, number], b: [number, number], v = 1.1) => this.amb.push({ who: who(), a, b, v, ph: hh(n, 6) * 2 });
    const st = (x: number, z: number, look = 0, expr?: Expr) => this.amb.push({ who: who(), a: [x, z], ph: 0, look, expr });
    // the HQ plaza
    pp([-18, 7.4], [18, 7.6]); pp([17, 6.2], [-17, 6.0], 1.3); pp([-17, -6.5], [-7, 6.5]); pp([16, -7], [6, 7], 0.9); pp([-19, 2], [-8, 8]); pp([3, 8], [15, -6], 1.0);
    // waiting at the bus stop, by the cafes, at shop windows across the avenue
    st(-21.2, 10.5, -1, "bored"); st(-23.0, 10.6, 1, "smile"); st(-22.2, 9.4, 0, "whistle");
    for (const [x, z, l, e] of [[10.7, 23.8, -1, "laugh"], [9.3, 23.6, 1, "grin"], [17.3, 23.0, 0, "smile"], [-36.7, 23.6, -1, "smile_closed"], [-44.7, 23.2, 1, "laugh"], [56.7, 23.4, -1, "grin"],
      [-8, 22.6, 0, "smile"], [5, 22.8, 1, "grin"], [-3, 22.4, -1, "laugh"], [1.2, 22.6, 1, "smile_closed"], [-12.5, 23.0, 0, "bored"], [25, 22.6, -1, "smile"], [-27, 22.8, 1, "grin"],
      [3.4, 11.2, 1, "laugh"], [4.4, 11.4, -1, "grin"], [-5.6, 11.0, 0, "smile"], [14.5, 11.3, 0, "bored"], [-15.5, 11.4, 1, "smile"]] as [number, number, number, Expr][]) st(x, z, l, e);
    st(-15.4, 0.6, 1, "laugh"); st(-14.4, 0.9, -1, "grin"); st(-12.6, 4.7, 0, "smile"); st(-12.1, 5.6, 0, "bored"); st(12.6, 6.4, 1); st(13.6, 6.7, -1, "laugh"); st(-6.4, 6.4, 0, "smile_closed"); st(7.6, 1.6, 1, "whistle"); st(8.3, 1.4, -1, "smile");
    // Google lawn
    pp([GOOG[0] - 10, GOOG[2] + 14.5], [GOOG[0] + 10, GOOG[2] + 14.5]); pp([GOOG[0] + 9, GOOG[2] + 13], [GOOG[0] - 9, GOOG[2] + 13.3], 1.2); pp([GOOG[0] - 9, GOOG[2] + 3], [GOOG[0] - 4, GOOG[2] + 12], 0.9); pp([GOOG[0] - 9, GOOG[2] + 7.4], [GOOG[0] + 9, GOOG[2] + 7.6], 1.0); st(GOOG[0] + 3.6, GOOG[2] + 7.8, -1, "laugh"); st(GOOG[0] - 3.4, GOOG[2] + 8.2, 1, "smile");
    st(GOOG[0] - 7, GOOG[2] + 10.8, 1, "grin"); st(GOOG[0] - 6.2, GOOG[2] + 10.6, -1, "laugh"); st(GOOG[0] + 7, GOOG[2] + 8, 0, "smile"); st(GOOG[0] + 7.8, GOOG[2] + 8.3, -1, "grin");
    // the exchange
    pp([EXCH[0] - 10, EXCH[2] + 12.5], [EXCH[0] + 10, EXCH[2] + 12.5]); pp([EXCH[0] + 9, EXCH[2] + 11], [EXCH[0] - 9, EXCH[2] + 11.2], 1.3);
    st(EXCH[0] - 5, EXCH[2] + 9.8, 1, "shock"); st(EXCH[0] - 4.2, EXCH[2] + 9.6, -1, "nervous"); st(EXCH[0] + 5, EXCH[2] + 10, 0, "bored"); st(EXCH[0] + 8.2, EXCH[2] + 12.2, 0, "smile");
    // GeoCities + Tumblr
    pp([GEO[0] - 10, GEO[2] + 12.5], [GEO[0] + 10, GEO[2] + 12.5]); pp([GEO[0] + 9, GEO[2] + 14], [GEO[0] - 9, GEO[2] + 14], 1.3); pp([GEO[0] - 9, GEO[2] + 6.6], [GEO[0] + 9, GEO[2] + 6.4], 1.0); st(GEO[0] - 3.2, GEO[2] + 6.2, 1, "grin");
    st(GEO[0] - 6, GEO[2] + 9.6, 1, "grin"); st(GEO[0] + 5.5, GEO[2] + 10, -1, "laugh"); st(GEO[0] + 6.4, GEO[2] + 10.2, -1, "smile");
    pp([TUMB[0] - 8, TUMB[2] + 11], [TUMB[0] + 8, TUMB[2] + 11]); st(TUMB[0] + 5.2, TUMB[2] + 8.6, -1, "smile_closed"); st(TUMB[0] - 5, TUMB[2] + 9, 1, "bored");
    // the campus + the suburb
    pp([DORM[0] - 20, DORM[2] + 11.2], [DORM[0] + 20, DORM[2] + 11]); pp([DORM[0] + 18, DORM[2] + 10.6], [DORM[0] - 18, DORM[2] + 10.8], 1.3); pp([DORM[0] + 0.8, DORM[2] + 24], [DORM[0] + 0.8, DORM[2] + 12], 0.9);
    pp([DORM[0] - 16, DORM[2] + 15], [DORM[0] + 16, DORM[2] + 15.5], 1.0); pp([DORM[0] - 12, DORM[2] + 7.0], [DORM[0] + 12, DORM[2] + 7.2], 0.9); pp([DORM[0] + 11, DORM[2] + 6.4], [DORM[0] - 11, DORM[2] + 6.2], 1.2);
    st(DORM[0] - 1.6, DORM[2] + 5.4, 1, "laugh"); st(DORM[0] + 1.9, DORM[2] + 5.6, -1, "grin"); st(DORM[0] - 3.2, DORM[2] + 6.0, 1, "laugh"); st(DORM[0] - 2.4, DORM[2] + 6.2, -1, "grin"); st(DORM[0] + 3.4, DORM[2] + 5.8, 0, "bored"); st(DORM[0] + 4.3, DORM[2] + 5.6, -1, "smile");
    st(DORM[0] - 8.5, DORM[2] + 8.6, 1, "laugh"); st(DORM[0] - 7.6, DORM[2] + 8.4, -1, "grin"); st(DORM[0] + 8, DORM[2] + 9.2, 0, "bored"); st(DORM[0] + 5.2, DORM[2] + 6.6, 0, "smile"); st(DORM[0] - 5.8, DORM[2] + 12.6, 1, "smile");
    pp([GARAGE[0] - 14, GARAGE[2] + 12.5], [GARAGE[0] + 14, GARAGE[2] + 12.5], 0.9);
  }
  /** pick the passers-by this camera can see (behind the cast, never between the camera and the cast) */
  private ambient(t: number, cam: THREE.PerspectiveCamera, look: THREE.Vector3, P: Put[]) {
    cam.updateMatrixWorld();
    const cp = cam.position, fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, fwd);
    const th = Math.tan((cam.fov * Math.PI) / 360), tanH = th * (9 / 16) * 1.15;
    const focus = cp.distanceTo(look), high = cp.y > 6, far = high ? 160 : 75;
    const main = P.map((u) => u.p), cand: [number, Put][] = [];
    for (const [i, m] of this.amb.entries()) {
      let x = m.a[0], z = m.a[1], dir: [number, number] | undefined, ph = -1;
      if (m.b) {
        const dx = m.b[0] - m.a[0], dz = m.b[1] - m.a[1], L = Math.hypot(dx, dz), s = (t * (m.v ?? 1.1)) / L + m.ph;
        let u: number, sg = 1;
        if (m.wrap) u = s - Math.floor(s); else { const w = s - 2 * Math.floor(s / 2); u = w < 1 ? w : 2 - w; sg = w < 1 ? 1 : -1; }
        x = m.a[0] + dx * u; z = m.a[1] + dz * u; dir = [dx * sg, dz * sg]; ph = (t * 1.6 * (m.v ?? 1.1) + i * 0.37) % 1;
      }
      const rx = x - cp.x, ry = 0.6 - cp.y, rz = z - cp.z, d = rx * fwd.x + ry * fwd.y + rz * fwd.z;
      if (d < 1.5 || d > far) continue;
      if (Math.abs(rx * right.x + rz * right.z) > d * tanH + 0.7) continue;
      if (Math.abs(rx * up.x + ry * up.y + rz * up.z) > d * th * 1.1 + 1.2) continue;
      if (!high && d < focus - 0.4) continue;
      if (main.some((q0) => Math.hypot(q0[0] - x, q0[2] - z) < 1.1)) continue;
      const a: Act = ph >= 0 ? { side: { phase: q(ph, 10) }, expr: m.expr } : { expr: m.expr, look: m.look };
      cand.push([d, { who: m.who, a, p: [x, 0, z], dir }]);
    }
    cand.sort((A, B) => A[0] - B[0]);
    for (const [, u] of cand.slice(0, 44)) P.push(u);
  }
  /** never a frozen pose: breathing, sway, excited hops, hand gestures, glances, waving hands */
  private life(u: Put, t: number) {
    if (u.a.side || u.a.stroll !== undefined) return;
    const sd = strHash(u.who) + Math.round(u.p[0] * 2) * 1.3 + Math.round(u.p[2] * 2) * 0.7;
    const ex = u.a.expr ?? CAST2[u.who].expr;
    const hype = ["laugh", "grin", "yell", "aah", "shock"].includes(ex) ? 1.7 : ["bored", "sad", "cool", "stern"].includes(ex) ? 0.6 : 1;
    u.sq = (u.sq ?? 1) * (1 + 0.02 * hype * Math.sin(t * 3.2 + sd));
    u.roll = (u.roll ?? 0) + 0.035 * hype * Math.sin(t * 1.8 + sd * 1.3);
    if (hype > 1.5) u.p = [u.p[0], u.p[1] + Math.max(0, Math.sin(t * 7 + sd)) * 0.05, u.p[2]];
    if (u.a.wave) u.a.wave = 0.2 + 0.8 * q(0.5 + 0.5 * Math.sin(t * 10 + sd), 4);
    if (!u.a.arms && !u.a.cheque && !u.a.prop && !u.a.wave && !u.a.sticker) {
      const per = 2.3 + hh(sd, 2) * 1.6, s = t / per + hh(sd, 3), k = s - Math.floor(s);
      if (k < 0.42) {
        const kinds: NonNullable<Act["arms"]>[] = hype > 1.5 ? ["up", "fists", "clap", "shrug"] : ["shrug", "fists", "clap", "shrug", "cross"];
        u.a.arms = kinds[Math.floor(hh(Math.floor(s) + sd, 5) * kinds.length)]; u.a.armK = Math.max(0.25, q(Math.sin((Math.PI * k) / 0.42), 4));
      }
    }
    if (u.a.look === undefined) { const g = Math.floor(t / 2.1 + hh(sd, 6)); u.a.look = [0, -1, 0, 1, 0][Math.floor(hh(g + sd, 7) * 5)]; }
  }
  private buildHQ(R: THREE.Object3D) {
    const { g, screen } = yahooHQ(); put(R, g, HQ[0], 0, HQ[2]);
    put(R, bang(4.6), -10, 0, -1.5);
    for (const [x, z] of [[-14, 6.5], [14, 6.5], [-14, -4], [14, -4]] as [number, number][]) put(R, planter(PURPLE, true, Math.round(x + z * 3)), x, 0, z);
    put(R, bench(), -6, 0, 5.4, 0.2); put(R, bench(), 11, 0, 5.4, -0.2);
    for (const [x, z] of [[-18, 0], [18, 0], [-17, 7], [17, 7]] as [number, number][]) put(R, tree(Math.round(x * 2 + z), 1.35), x, 0, z);
    R.add(stringLights([-12, 3.6, -8.6], [-12, 3.6, 6], 0.6, 14, 3), stringLights([12, 3.6, -8.6], [12, 3.6, 6], 0.6, 14, 4));
    for (const x of [-12, 12]) for (const z of [-8.6, 6]) { cyl(R, 0.06, 0.06, 3.6, "#26332d", x, 0, z, 6); }
    return screen;
  }
  private buildBillboard(R: THREE.Object3D) {
    const g = new THREE.Group(), w = 5.6, h = 3.2, py = 2.0, k = "#3b2f2b";
    for (const s of [-1, 1]) box(g, 0.22, py + 0.3, 0.22, k, s * w * 0.32, 0, -0.05);
    box(g, w + 0.3, h + 0.3, 0.25, "#26232b", 0, py, -0.1);
    const lt = new LiveTex(1600, Math.round(1600 * h / w), () => undefined);
    panel(g, w, h, lt.tex, 0, py + h / 2, 0.04, 0.55);
    const bw = w * 0.46, bh = bw / 3.4;
    for (const s of [-1, 1]) box(g, 0.08, 0.5, 0.08, k, s * bw * 0.3, py + h + 0.1, -0.05);
    box(g, bw + 0.12, bh + 0.12, 0.12, "#f4f1f6", 0, py + h + 0.45, -0.05);
    panel(g, bw, bh, canvasTex(1360, 400, (c) => drawBannerLogo(c, 0, 0, 1360, 400)), 0, py + h + 0.51 + bh / 2, 0.02, 0.5);
    put(R, g, BILL[0], 0, BILL[2]);
    return lt;
  }
  private buildRubble(R: THREE.Object3D) {
    const g = new THREE.Group(), cols = ["#ff5fa2", "#ffb703", "#3ad06b", "#3aa0ff", "#a45cff", "#ffffff"];
    for (let i = 0; i < 26; i++) { const s = 0.6 + hh(i, 1) * 1.6, b = box(g, s, s * 0.6, s, cols[i % 6], (hh(i, 2) - 0.5) * 13, 0, (hh(i, 3) - 0.5) * 8); b.rotation.set(hh(i, 4) * 0.6, hh(i, 5) * 3, hh(i, 6) * 0.6); }
    const mound = mesh(new THREE.SphereGeometry(5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#b8aa98"); mound.scale.set(1.4, 0.35, 0.9); g.add(mound);
    put(R, g, GEO[0], 0, GEO[2]); g.visible = false; return g;
  }
  private buildYard(R: THREE.Object3D) {
    const g = new THREE.Group();
    box(g, 0.1, 1.3, 0.1, "#6a4a2a", 0, 0, 0);
    box(g, 1.7, 0.95, 0.08, "#ffffff", 0, 1.05, 0.06);
    panel(g, 1.6, 0.86, canvasTex(640, 344, (c) => { c.fillStyle = "#e23d3d"; c.fillRect(0, 0, 640, 344); c.fillStyle = "#ffffff"; c.fillRect(16, 16, 608, 312); c.font = FONT(900, 120); c.fillStyle = "#e23d3d"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SOLD", 320, 120); c.font = FONT(900, 92); c.fillStyle = "#16161c"; c.fillText("$3M", 320, 250); }), 0, 1.53, 0.11, 0.5);
    put(R, g, TUMB[0] + 3.3, 0, TUMB[2] + 6.4, -0.25); g.visible = false; return g;
  }
  private buildCampus(R: THREE.Object3D) {
    patch(R, TEX.grass(), DORM[0], DORM[2] + 6, 90, 50, 3, 0.01, "#cfe8bc");
    patch(R, TEX.slabs(), DORM[0], DORM[2] + 14, 4, 20, 2, 0.02, "#efe6d8"); patch(R, TEX.slabs(), DORM[0], DORM[2] + 11, 50, 3, 2, 0.02, "#efe6d8");
    put(R, dorm(), DORM[0], 0, DORM[2]);
    put(R, block({ w: 14, d: 9, h: 9, style: { wall: "#a8463a", win: "arch", frame: "#ffffff", brick: true, lit: 0.3 }, roof: "hip", roofCol: "#3c4a5a", seed: 91 }), DORM[0] - 24, 0, DORM[2] + 2, 0.5);
    put(R, block({ w: 14, d: 9, h: 11, style: { wall: "#b85a44", win: "tall", frame: "#ffffff", brick: true, lit: 0.3 }, roof: "hip", roofCol: "#3c4a5a", seed: 92 }), DORM[0] + 24, 0, DORM[2] + 2, -0.5);
    for (let i = 0; i < 10; i++) { const x = (i % 2 ? 1 : -1) * (7 + (i >> 1) * 4.5), z = DORM[2] + 8 + hh(i, 3) * 10; if (Math.abs(x) < 4) continue; put(R, tree(i + 300, 1.2 + hh(i, 4) * 0.4, i % 3 ? "#5cb04a" : "#e08a3a"), DORM[0] + x, 0, z); }
    for (const x of [-6, 6]) { put(R, lampPost(), DORM[0] + x, 0, DORM[2] + 12); put(R, bench(), DORM[0] + x * 1.6, 0, DORM[2] + 9.6); }
  }
  private buildSuburb(R: THREE.Object3D) {
    patch(R, TEX.grass(), GARAGE[0], GARAGE[2] + 6, 80, 40, 3, 0.01, "#cfe8bc");
    patch(R, TEX.asphalt(), GARAGE[0] + 3.6, GARAGE[2] + 7, 6, 8, 4, 0.02);
    patch(R, TEX.asphalt(), GARAGE[0], GARAGE[2] + 14, 90, 6, 5, 0.015);
    put(R, garageHouse(), GARAGE[0], 0, GARAGE[2]);
    put(R, house({ wall: "#cfe7f2", roof: "#c9343c", shutter: "#ffffff", door: "#c9343c", w: 8, d: 6, floors: 2, chimney: true }, 41), GARAGE[0] - 17, 0, GARAGE[2] - 1);
    put(R, house({ wall: "#fbe3c8", roof: "#3f6f9d", shutter: "#3f6f9d", door: "#3f9d4f", w: 9, d: 6, floors: 2, balcony: true }, 43), GARAGE[0] + 17, 0, GARAGE[2] - 1);
    for (const [dx, dz] of [[-9, 6], [12, 7], [-22, 7], [22, 6], [-3, -9], [8, -10]]) put(R, tree(dx * 3 + dz, 1.3), GARAGE[0] + dx, 0, GARAGE[2] + dz);
    // a white picket fence
    for (let i = 0; i < 26; i++) { const x = GARAGE[0] - 12 + i * 0.55; if (x > GARAGE[0] + 0.5 && x < GARAGE[0] + 6.8) continue; box(R, 0.1, 0.8, 0.06, "#ffffff", x, 0, GARAGE[2] + 10.5); }
    box(R, 7, 0.08, 0.05, "#ffffff", GARAGE[0] - 9, 0.55, GARAGE[2] + 10.5);
  }
  private buildRoom(R: THREE.Object3D) {
    const C = new THREE.Group(); C.position.set(...ROOM); R.add(C);
    const RH = 3.6;
    box(C, 12, 0.1, 14, "#5a1820", 0, -0.1, 0);
    patch(C, TEX.carpet(), 0, 0, 12, 14, 2.4, 0.002, "#ffffff");
    // wallpapered walls over dark wood wainscot with a gold rail
    const pap = (len: number) => new THREE.MeshLambertMaterial({ map: repTex(TEX.paper(), len / 1.4, RH / 1.4) });
    box(C, 12, RH, 0.2, pap(12), 0, 0, -5); box(C, 12, 1.1, 0.08, "#4a2618", 0, 0, -4.86); box(C, 12, 0.08, 0.12, "#d9a441", 0, 1.1, -4.84); box(C, 12, 0.12, 0.1, "#d9a441", 0, RH - 0.3, -4.85);
    for (const s of [-1, 1]) { box(C, 0.2, RH, 14, pap(14), s * 5.2, 0, 0); box(C, 0.08, 1.1, 14, "#4a2618", s * 5.06, 0, 0); box(C, 0.12, 0.08, 14, "#d9a441", s * 5.04, 1.1, 0); }
    // coffered ceiling: gold frames + rosettes on deep green
    const ceil = canvasTex(512, 512, (c) => { c.fillStyle = "#1d4a36"; c.fillRect(0, 0, 512, 512); c.fillStyle = "#c9962e"; c.fillRect(0, 0, 512, 34); c.fillRect(0, 0, 34, 512); c.fillStyle = "#e9be5a"; c.fillRect(0, 34, 512, 8); c.fillRect(34, 0, 8, 512);
      c.strokeStyle = "#d9a441"; c.lineWidth = 10; c.strokeRect(90, 90, 366, 366); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; c.fillStyle = k % 2 ? "#c98a2e" : "#f0c860"; c.beginPath(); c.ellipse(273 + Math.cos(a) * 46, 273 + Math.sin(a) * 46, 44, 18, a, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = "#7c1f2c"; c.beginPath(); c.arc(273, 273, 26, 0, Math.PI * 2); c.fill(); c.fillStyle = "#f3d27a"; c.beginPath(); c.arc(273, 273, 10, 0, Math.PI * 2); c.fill(); });
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(12, 14), new THREE.MeshLambertMaterial({ map: repTex(ceil, 12 / 2.2, 14 / 2.2), emissive: "#ffffff", emissiveMap: repTex(ceil, 12 / 2.2, 14 / 2.2), emissiveIntensity: 0.25 }));
    cm.rotation.x = Math.PI / 2; cm.position.set(0, RH - 0.01, 0); C.add(cm); box(C, 12, 0.12, 14, "#1d4a36", 0, RH, 0);
    // two crystal chandeliers over the table + wall sconces
    const bulbM = lam("#fff6d8", { emissive: "#ffd98a", ei: 2.6 }), gold = lam("#d9a441", { emissive: "#6a4a10", ei: 0.3 }), bg = new THREE.SphereGeometry(0.06, 8, 6), dg = new THREE.ConeGeometry(0.035, 0.16, 5);
    for (const [x, z] of [[0, -1.9], [-1.7, 0.4], [1.7, 0.4]] as [number, number][]) {
      const ch = new THREE.Group(); ch.position.set(x, RH - 0.5, z); C.add(ch);
      cyl(ch, 0.015, 0.015, 0.5, gold, 0, 0, 0, 6);
      for (const [rr2, y, n] of [[0.55, 0, 10], [0.34, 0.28, 7]] as [number, number, number][]) {
        const tr = mesh(new THREE.TorusGeometry(rr2, 0.025, 6, 32), gold, false); tr.rotation.x = Math.PI / 2; tr.position.y = y; ch.add(tr);
        for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, b = mesh(bg, bulbM, false); b.position.set(Math.cos(a) * rr2, y + 0.07, Math.sin(a) * rr2); ch.add(b); const d = mesh(dg, lam("#f4f8ff", { emissive: "#bcd8ff", ei: 0.6 }), false); d.rotation.x = Math.PI; d.position.set(Math.cos(a + 0.3) * rr2, y - 0.1, Math.sin(a + 0.3) * rr2); ch.add(d); }
      }
    }
    for (const x of [-4, -2.4, 2.4, 4]) { box(C, 0.16, 0.3, 0.1, gold, x, 2.25, -4.86, false); const b = mesh(new THREE.SphereGeometry(0.1, 10, 8), bulbM, false); b.position.set(x, 2.62, -4.78); C.add(b); }
    // a city window on the right wall (dusk skyline, lit windows)
    panel(C, 6, 2.2, canvasTex(1500, 550, (c) => { const gr = c.createLinearGradient(0, 0, 0, 550); gr.addColorStop(0, "#2a1f64"); gr.addColorStop(0.6, "#8a4a96"); gr.addColorStop(1, "#ff9a78"); c.fillStyle = gr; c.fillRect(0, 0, 1500, 550); const r = (s: number) => hh(s, 9);
      for (let i = 0; i < 26; i++) { const w = 40 + r(i) * 70, h = 120 + r(i + 50) * 330, x = i * 60 - 20; c.fillStyle = ["#2e2650", "#3a2e5e", "#262046", "#42345e"][i % 4]; c.fillRect(x, 550 - h, w, h); c.fillStyle = "rgba(255,214,140,0.95)"; for (let k = 0; k < h / 26; k++) for (let m = 0; m < w / 18; m++) if (r(i * 100 + k * 7 + m) < 0.4) c.fillRect(x + 4 + m * 18, 550 - h + 8 + k * 26, 8, 12); }
      c.fillStyle = "#ffffff"; for (let i = 1; i < 4; i++) c.fillRect(i * 375 - 6, 0, 12, 550); c.fillRect(0, 0, 1500, 14); c.fillRect(0, 536, 1500, 14); }), 5.08, 1.9, -0.5, 0.9, -Math.PI / 2);
    // the screen on the back wall
    const SW = 3.6, SH = 2.1;
    box(C, SW + 0.2, SH + 0.2, 0.12, "#2a2340", 0, 1.55 - 0.1, -4.86);
    const lt = new LiveTex(1440, 840, () => undefined);
    panel(C, SW, SH, lt.tex, 0, 1.55 + SH / 2, -4.78, 0.95);
    // the long table + purple chairs
    box(C, 2.4, 0.72, 4.0, "#ffffff", 0, 0, 0.6); box(C, 2.6, 0.08, 4.2, "#6a5a8a", 0, 0.72, 0.6);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const ch = new THREE.Group(); box(ch, 0.6, 0.5, 0.6, "#7d34e0", 0, 0, 0); box(ch, 0.6, 0.9, 0.12, "#6a1fd6", 0, 0.5, s * 0.25); put(C, ch, s * 1.7, 0, -0.6 + i * 1.3, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
    for (let i = 0; i < 3; i++) { const cup = cyl(C, 0.06, 0.05, 0.12, "#ffffff", -0.6 + i * 0.6, 0.8, -0.6 + i * 0.9, 12); void cup; }
    C.traverse((o) => { o.castShadow = false; });
    return lt;
  }
  private buildGantry(R: THREE.Object3D) {
    const g = new THREE.Group(), k = "#5a6470";
    for (const s of [-1, 1]) box(g, 0.3, 6.6, 0.3, k, 0, 0, s * 5.6);
    box(g, 0.3, 0.3, 11.5, k, 0, 6.3, 0); box(g, 0.3, 0.2, 11.5, k, 0, 5.4, 0);
    box(g, 0.15, 2.4, 6.4, "#ffffff", 0.12, 4.9, 0);
    const t = canvasTex(1600, 600, (c) => { c.fillStyle = "#127a3e"; c.fillRect(0, 0, 1600, 600); c.strokeStyle = "#ffffff"; c.lineWidth = 16; rr(c, 22, 22, 1556, 556, 40); c.stroke();
      c.font = FONT(900, 170); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ENDOWMENT", 800, 210); c.fillText("EFFECT", 690, 400);
      c.beginPath(); c.moveTo(1200, 340); c.lineTo(1330, 340); c.lineTo(1330, 300); c.lineTo(1420, 400); c.lineTo(1330, 500); c.lineTo(1330, 460); c.lineTo(1200, 460); c.closePath(); c.fill(); });
    const p = panel(g, 6.2, 2.3, t, 0.22, 6.05, 0, 0.6, Math.PI / 2); void p;
    put(R, g, GANTRY[0], 0, GANTRY[2]); return g;
  }
  private buildSold(R: THREE.Object3D) {
    const g = new THREE.Group();
    const t = canvasTex(1600, 300, (c) => { c.fillStyle = "#e23d3d"; c.fillRect(0, 0, 1600, 300); c.fillStyle = "#ffffff"; c.fillRect(0, 18, 1600, 10); c.fillRect(0, 272, 1600, 10); c.font = FONT(900, 210); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SOLD", 800, 160); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.4), signMat(t, 0.4)); m.rotation.z = 0.22; g.add(m);
    put(R, g, HQ[0] + 4, 27.6, HQ[2] - 4.0); g.visible = false; return g;
  }
  private buildSticker(R: THREE.Object3D) {
    const t = canvasTex(1024, 1024, (c) => { c.translate(512, 512); c.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = i % 2 ? 430 : 500; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = "#ffd23a"; c.fill(); c.lineWidth = 26; c.strokeStyle = "#16161c"; c.stroke();
      c.font = FONT(900, 190); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#e23d3d"; c.fillText("SALE", 0, -120); c.font = FONT(900, 160); c.fillStyle = "#16161c"; c.fillText("-$350M", 0, 90); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.4, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.4 }));
    m.rotation.z = -0.15; const g = new THREE.Group(); g.add(m); put(R, g, -5.4, 5.3, -5.4); g.visible = false; return g;
  }
  private buildPedestals(R: THREE.Object3D) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { cyl(g, 0.55, 0.65, 0.9, "#ffffff", s * 1.4, 0, 4.2, 24); cyl(g, 0.7, 0.7, 0.08, "#e8c04a", s * 1.4, 0.9, 4.2, 24); }
    const mY = yahooHQ().g; mY.scale.setScalar(0.035); mY.position.set(-1.4 + 0.04, 0.98, 4.2 - 0.25); mY.rotation.y = Math.PI; g.add(mY);
    const mG = googleHQ().g; mG.scale.setScalar(0.035); mG.position.set(1.4, 0.98, 4.2 - 0.1); mG.rotation.y = Math.PI; g.add(mG);
    // velvet ropes round the Yahoo model
    for (const a of [0, 1, 2, 3]) { const x = -1.4 + Math.cos(a * Math.PI / 2 + 0.78) * 0.95, z = 4.2 + Math.sin(a * Math.PI / 2 + 0.78) * 0.95; cyl(g, 0.04, 0.05, 0.8, "#e8c04a", x, 0, z, 8); }
    put(R, g, 0, 0, 0); g.visible = false; return g;
  }
  private buildTag(R: THREE.Object3D, txt: string, col: string, at: V3) {
    const g = new THREE.Group();
    const t = canvasTex(640, 300, (c) => { c.beginPath(); c.moveTo(80, 10); c.lineTo(630, 10); c.lineTo(630, 290); c.lineTo(80, 290); c.lineTo(10, 150); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 14; c.strokeStyle = "#16161c"; c.stroke(); c.beginPath(); c.arc(80, 150, 18, 0, 7); c.fillStyle = "#16161c"; c.fill();
      c.font = FONT(900, txt.length > 6 ? 92 : 130); c.fillStyle = "#16161c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 350, 158); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.52), signMat(t, 0.45)); m.material.side = THREE.DoubleSide; m.position.set(0.45, 0, 0); g.add(m);
    const str = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), "#16161c", false); str.position.set(-0.1, 0.22, 0); str.rotation.z = 0.6; g.add(str);
    put(R, g, at[0] + 0.45, 2.4, at[2] - 0.75, Math.PI); g.visible = false; return g;
  }
  private buildSlide(R: THREE.Object3D) {
    const g = new THREE.Group(), pts: V3[] = [[-7.5, 8.0, -2], [-5, 5.6, -1.4], [-3.4, 6.5, -1], [-1, 3.8, -0.2], [0.8, 4.6, 0.3], [3.2, 2.0, 1.1], [7.5, 0.35, 2.2]];
    this.slidePts = pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), L = a.distanceTo(b);
      const m = mesh(new THREE.BoxGeometry(L + 0.45, 0.42, 0.7), lam("#e23d3d", { emissive: "#e23d3d", ei: 0.12 })); m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); m.rotateY(Math.PI / 2); g.add(m);
      const j = mesh(new THREE.SphereGeometry(0.3, 14, 10), "#e23d3d"); j.position.copy(b); g.add(j);
      if (i < pts.length - 2 || true) { const leg = cyl(g, 0.08, 0.08, pts[i][1], "#9aa3ad", pts[i][0], 0, pts[i][2], 8); void leg; }
    }
    const tip = mesh(new THREE.ConeGeometry(0.9, 1.6, 4), lam("#e23d3d", { emissive: "#e23d3d", ei: 0.12 })); tip.position.set(8.2, 0.9, 2.5); tip.rotation.z = -Math.PI / 2 - 0.35; g.add(tip);
    put(R, g, 0, 0, 0); g.visible = false; return g;
  }
  private buildKiosk(R: THREE.Object3D) {
    const g = new THREE.Group();
    box(g, 1.8, 2.3, 0.8, "#ffffff", 0, 0, 0); box(g, 1.9, 0.12, 0.9, "#6a1fd6", 0, 2.3, 0);
    panel(g, 1.5, 0.95, canvasTex(600, 380, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 600, 380); drawLogo(c, "yahoo", 150, 40, 300, 84); c.strokeStyle = "#6a1fd6"; c.lineWidth = 8; rr(c, 60, 170, 480, 70, 35); c.stroke(); c.font = FONT(800, 36); c.fillStyle = "#8a8f98"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("Search the web…", 95, 206); c.fillStyle = "#6a1fd6"; rr(c, 200, 270, 200, 64, 14); c.fill(); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.font = FONT(900, 34); c.fillText("SEARCH", 300, 303); }), 0, 1.55, 0.41, 0.8);
    put(R, g, 8, 0, 2.6); g.visible = false; return g;
  }

  // ---------------- light per shot ----------------
  private light(L: Light, focus: V3, R: number) {
    const sky = this.sky.material as THREE.ShaderMaterial, U = sky.uniforms;
    const set = (top: string, mid: string, hor: string, hs: string, hg: string, hi: number, sc: string, si: number, dir: V3, fogc: string, fn: number, ff: number) => {
      U.top.value.set(top); U.mid.value.set(mid); U.hor.value.set(hor);
      this.hemi.color.set(hs); this.hemi.groundColor.set(hg); this.hemi.intensity = hi; this.sun.color.set(sc); this.sun.intensity = si;
      const F = new THREE.Vector3(...focus), d = new THREE.Vector3(...dir).normalize();
      this.sun.position.copy(F).addScaledVector(d, 120); this.sun.target.position.copy(F);
      Object.assign(this.sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 20, far: 260 }); this.sun.shadow.camera.updateProjectionMatrix();
      this.fog.color.set(fogc); this.fog.near = fn; this.fog.far = ff;
    };
    if (L === "day") set("#5d9ce2", "#92c4ef", "#d3e9f7", "#e3f0ff", "#b8a888", 1.45, "#fff1dc", 2.5, [0.45, 1, 0.75], "#d3e9f7", 110, 560);
    else if (L === "dusk") set("#221a5a", "#7a4596", "#ff9e78", "#eadcf2", "#a07a5c", 1.5, "#ffc28c", 2.5, [-0.75, 0.5, 0.65], "#9a6a90", 70, 430);
    else if (L === "golden") set("#3e2f82", "#d8708c", "#ffb46e", "#ffd6c0", "#8a5a62", 1.2, "#ffa45a", 3.0, [-0.9, 0.42, 0.55], "#e0907e", 80, 460);
    else if (L === "night") set("#0e0c30", "#2c2266", "#6a4286", "#b0ace8", "#6a5060", 1.2, "#d0d6ff", 1.0, [0.4, 1, 0.6], "#2a2054", 50, 320);
    else set("#5d9ce2", "#92c4ef", "#d3e9f7", "#ffe8cc", "#8a5a4a", 1.55, "#ffd9a8", 0.7, [0.3, 1, 0.8], "#efe9df", 200, 900);
    this.clouds.visible = L !== "night" && L !== "room";
    for (const m of this.lamps) (m.material as THREE.MeshLambertMaterial).emissiveIntensity = L === "night" ? 2.8 : L === "dusk" ? 2.6 : L === "golden" ? 2.0 : 1.6;
    const gk = L === "dusk" ? 1.0 : L === "night" ? 1.3 : L === "golden" ? 0.45 : 0;
    for (const m of this.glows) m.emissiveIntensity = (m.userData.glow as number) * gk;
    for (const m of this.neons) { const v = m.userData.neon as number[]; m.emissiveIntensity = L === "night" ? v[2] : L === "dusk" ? v[1] : L === "golden" ? v[1] * 0.8 : v[0]; }
    this.pools.visible = L === "dusk" || L === "night";
    (this.pools.children[0] as THREE.Mesh | undefined)?.material && (((this.pools.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = L === "night" ? 0.9 : 0.6);
    this.cards.glow = L === "night" ? 0.8 : L === "dusk" ? 0.64 : 0.55;
  }

  // ---------------- per frame ----------------
  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); if (c.roll) cam.rotateZ(c.roll);
    if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    if (cam.far < 2000) { cam.far = 2000; cam.updateProjectionMatrix(); }
    scene.fog = s.light === "room" ? null : this.fog;
    this.light(s.light, s.focus, s.R);
    // traffic
    for (const k of this.cars) { const span = 240, x = ((k.x0 + k.v * t + 120) % span + span) % span - 120; k.o.position.set(x, 0, k.lane); k.o.rotation.y = k.v > 0 ? 0 : Math.PI; }
    this.props(id, t);
    this.screens(id, t);
    const puts: Put[] = [], fx: FxReq[] = [];
    this.stage(id, t, puts, fx);
    if (s.light !== "room") this.ambient(t, cam, new THREE.Vector3(...c.look), puts);
    // blink everybody, and keep everybody alive
    for (const [i, u] of puts.entries()) { if (u.a.blink === undefined && !u.a.side) u.a.blink = lid(t, i + u.who.length * 7); this.life(u, t); }
    cam.updateMatrixWorld();
    this.cards.sync(puts, cam, 0);
    this.fx.sync(fx, cam);
    return new THREE.Vector3(...c.look);
  }

  private props(id: number, t: number) {
    // GeoCities: standing, then shut down (sinks into a dust cloud), rubble afterwards
    const k = clamp01((t - EV.shut - 0.15) / 0.7);
    this.geoB.visible = k < 1; this.geoB.scale.set(1, Math.max(0.02, 1 - easeOut(k) * 0.98), 1); this.geoB.position.x = GEO[0] + (k > 0 && k < 1 ? Math.sin(t * 70) * 0.12 : 0);
    this.rubble.visible = t > EV.shut + 0.55;
    this.yard.visible = t > EV.sold3 - 0.05 && id === 28; { const u = clamp01((t - EV.sold3 + 0.05) / 0.25); this.yard.scale.set(1, easeOut(u), 1); }
    this.soldBanner.visible = t > EV.finallySold; { const u = clamp01((t - EV.finallySold) / 0.3); this.soldBanner.scale.setScalar(0.4 + 0.6 * easeOut(u)); }
    this.sticker.visible = t > EV.d350 - 0.1; { const u = clamp01((t - EV.d350 + 0.1) / 0.2); this.sticker.scale.setScalar(2.2 - 1.2 * easeOut(u)); }
    this.pedestals.visible = id === 25 || id === 26;
    this.tagG.visible = id === 26 && t > EV.cheap - 0.1; this.tagY.visible = id === 26 && t > EV.priceless - 0.1;
    for (const [g, t0] of [[this.tagG, EV.cheap], [this.tagY, EV.priceless]] as [THREE.Object3D, number][]) g.rotation.z = 0.25 * Math.sin((t - t0) * 6) * Math.exp(-(t - t0) * 1.5);
    this.slide.visible = id === 27;
    this.kiosk.visible = id === 10;
    this.gantry.visible = true;
  }

  private screens(id: number, t: number) {
    // HQ facade screen
    const hq = id === 4 ? "1998" : id === 29 ? `cnt${Math.floor(clamp01((t - EV.all3 + 0.3) / 1.6) * 60)}` : t > EV.finallySold ? "sold" : "logo";
    this.hqScreen.set(hq);
    if (!this.hqScreen.cv.dataset.init) { this.hqScreen.cv.dataset.init = "1"; }
    const g0 = this.hqScreen.g, W = 1480, H = 840;
    if (this.hqScreen.last === hq && g0.canvas.dataset.drawn !== hq) {
      g0.canvas.dataset.drawn = hq; g0.fillStyle = "#1a1230"; g0.fillRect(0, 0, W, H);
      g0.textAlign = "center"; g0.textBaseline = "middle";
      if (hq === "1998") { g0.font = FONT(900, 300); g0.fillStyle = "#ffd84a"; g0.fillText("1998", W / 2, H * 0.4); g0.font = FONT(900, 120); g0.fillStyle = "#ffffff"; g0.fillText("#1 WEBSITE", W / 2, H * 0.78); }
      else if (hq.startsWith("cnt")) { const n = Number(hq.slice(3)) / 60, v = 3e9 * (n >= 1 ? 1 : 1 - (1 - n) ** 3); g0.fillStyle = "#2a0a0a"; g0.fillRect(0, 0, W, H); g0.font = FONT(900, 92); g0.fillStyle = "#ff5a5a"; g0.fillText("ACCOUNTS HACKED", W / 2, H * 0.22); g0.font = FONT(900, 168); g0.fillStyle = "#ffffff"; g0.fillText(fmt(v), W / 2, H * 0.58); g0.font = FONT(800, 70); g0.fillStyle = "#ffb0b0"; g0.fillText("⚠ ALL OF THEM", W / 2, H * 0.86); }
      else if (hq === "sold") { drawLogo(g0, "yahoo", W * 0.18, H * 0.12, W * 0.64, H * 0.4); g0.font = FONT(900, 150); g0.fillStyle = "#ff5a5a"; g0.fillText("SOLD", W / 2, H * 0.74); }
      else { g0.fillStyle = "#ffffff"; g0.fillRect(0, 0, W, H); drawLogo(g0, "yahoo", W * 0.12, H * 0.18, W * 0.76, H * 0.5); g0.font = FONT(900, 90); g0.fillStyle = "#6a1fd6"; g0.fillText("Do You Yahoo!?", W / 2, H * 0.82); }
      this.hqScreen.tex.needsUpdate = true;
    }
    // the exchange ticker (scrolls) + the chart screen
    const red = id === 16 || id === 17, off = Math.floor((t * 220) % 2048);
    this.tick.set(`${red ? "r" : "g"}${off}`);
    { const g = this.tick.g; if (g.canvas.dataset.d !== this.tick.last) { g.canvas.dataset.d = this.tick.last; g.fillStyle = "#0b0b10"; g.fillRect(0, 0, 2048, 128); g.font = FONT(900, 84); g.textBaseline = "middle";
      const items = red ? ["YHOO ▼ 12.4%", "MSFT ▲ 0.8%", "GOOG ▲ 1.2%", "YHOO ▼ 12.4%", "AAPL ▲ 0.3%"] : ["YHOO ▲ 2.1%", "MSFT ▲ 0.8%", "GOOG ▲ 1.2%", "AMZN ▲ 0.6%", "AAPL ▲ 0.3%"];
      let x = -off; for (let r = 0; r < 3; r++) for (const it of items) { g.fillStyle = it.includes("▼") ? "#ff4a4a" : "#3fe07a"; g.fillText(it, x, 66); x += g.measureText(it).width + 90; }
      this.tick.tex.needsUpdate = true; } }
    const cs = id === 16 ? `drop${Math.floor(clamp01((t - 58.9) / 1.2) * 30)}` : id === 20 ? `bars${Math.floor(clamp01((t - 73.0) / 1.0) * 20)}${t > EV.way ? "w" : ""}` : "idle";
    this.chart.set(cs);
    { const g = this.chart.g, W2 = 1200, H2 = 700; if (g.canvas.dataset.d !== cs) { g.canvas.dataset.d = cs; g.fillStyle = "#0e1a2a"; g.fillRect(0, 0, W2, H2);
      g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * H2 / 6); g.lineTo(W2, i * H2 / 6); g.stroke(); }
      g.textAlign = "left"; g.textBaseline = "middle";
      if (cs.startsWith("drop") || cs === "idle") {
        const n = cs === "idle" ? 0 : Number(cs.slice(4)) / 30, pts: [number, number][] = [];
        for (let i = 0; i <= 40; i++) { const u = i / 40, base = 0.3 + 0.08 * Math.sin(u * 17) + 0.05 * Math.sin(u * 41); const drop = u > 0.55 ? (u - 0.55) / 0.45 * 0.5 * n : 0; pts.push([60 + u * 1080, H2 * (base + drop)]); }
        g.strokeStyle = n > 0 ? "#ff4a4a" : "#3fe07a"; g.lineWidth = 14; g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
        g.font = FONT(900, 80); g.fillStyle = "#ffffff"; g.fillText("YHOO", 60, 70); g.fillStyle = n > 0 ? "#ff4a4a" : "#3fe07a"; g.fillText(n > 0 ? "▼ STOCK DROPS" : "▲", 330, 70);
      } else {
        const n = Number(cs.slice(4).replace("w", "")) / 20, way = cs.endsWith("w");
        const bar = (x: number, v: number, col: string, lab: string, val: string) => { const h = (H2 - 230) * v * easeOut(n); g.fillStyle = col; g.fillRect(x, H2 - 110 - h, 300, h); g.font = FONT(900, 56); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText(lab, x + 150, H2 - 60); g.font = FONT(900, 76); g.fillText(val, x + 150, H2 - 150 - h); };
        bar(160, 0.6, "#7d34e0", "YAHOO WORTH", "$29B"); bar(740, 0.92, "#00a4ef", "MICROSOFT", "$44.6B");
        if (way) { g.font = FONT(900, 64); g.fillStyle = "#ffd84a"; g.textAlign = "center"; g.fillText("WAY MORE!", 600, 70); }
      }
      this.chart.tex.needsUpdate = true; } }
    // the billboard
    const bs = t >= EV.sell - 0.1 ? "sold" : "no";
    this.bill.set(bs);
    { const g = this.bill.g, W3 = 1600, H3 = this.bill.h; if (g.canvas.dataset.d !== bs) { g.canvas.dataset.d = bs; g.fillStyle = "#1c1a22"; g.fillRect(0, 0, W3, H3); g.lineWidth = 20; g.strokeStyle = "#ffcf2e"; g.strokeRect(10, 10, W3 - 20, H3 - 20);
      g.textAlign = "center"; g.textBaseline = "middle";
      if (bs === "no") {
        g.font = FONT(900, H3 * 0.09); g.fillStyle = "#ffd84a"; g.fillText("YAHOO SAID NO TO…", W3 / 2, H3 * 0.13);
        const cd = (logo: "google" | "facebook" | "microsoft", x: number, y: number) => { rr(g, x, y, W3 * 0.27, H3 * 0.27, 14); g.fillStyle = "#f7f7f7"; g.fill(); drawLogo(g, logo, x + W3 * 0.025, y + H3 * 0.04, W3 * 0.22, H3 * 0.19); };
        cd("google", W3 * 0.05, H3 * 0.27); cd("facebook", W3 * 0.365, H3 * 0.27); cd("microsoft", W3 * 0.68, H3 * 0.27);
        g.font = FONT(900, H3 * 0.25); g.fillStyle = "#ffffff"; g.fillText("$ ???", W3 / 2, H3 * 0.77);
      } else {
        g.font = FONT(900, H3 * 0.1); g.fillStyle = "#ffd84a"; g.fillText("…AND FINALLY SOLD FOR", W3 / 2, H3 * 0.2);
        rr(g, W3 * 0.3, H3 * 0.34, W3 * 0.4, H3 * 0.2, 14); g.fillStyle = "#f7f7f7"; g.fill(); drawLogo(g, "yahoo", W3 * 0.32, H3 * 0.36, W3 * 0.36, H3 * 0.16);
        g.font = FONT(900, H3 * 0.25); g.fillStyle = "#ff5a5a"; g.fillText("$ ???", W3 / 2, H3 * 0.77);
      }
      this.bill.tex.needsUpdate = true; } }
    // the boardroom screen
    const rs = t >= EV.low - 0.05 ? "low" : "offer";
    this.roomScreen.set(rs);
    { const g = this.roomScreen.g, W4 = 1440, H4 = 840; if (g.canvas.dataset.d !== rs) { g.canvas.dataset.d = rs; g.fillStyle = "#1e1636"; g.fillRect(0, 0, W4, H4);
      rr(g, W4 * 0.08, H4 * 0.12, W4 * 0.42, H4 * 0.3, 16); g.fillStyle = "#ffffff"; g.fill(); drawLogo(g, "microsoft", W4 * 0.1, H4 * 0.16, W4 * 0.38, H4 * 0.22);
      g.font = FONT(900, 150); g.fillStyle = "#ffd84a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("$44.6B", W4 * 0.74, H4 * 0.27); g.font = FONT(800, 64); g.fillStyle = "#ffffff"; g.fillText("OFFER", W4 * 0.74, H4 * 0.42);
      if (rs === "low") { g.save(); g.translate(W4 / 2, H4 * 0.7); g.rotate(-0.12); g.strokeStyle = "#ff4a4a"; g.lineWidth = 22; rr(g, -430, -120, 860, 240, 30); g.stroke(); g.font = FONT(900, 170); g.fillStyle = "#ff4a4a"; g.fillText("TOO LOW", 0, 10); g.restore(); }
      this.roomScreen.tex.needsUpdate = true; } }
  }

  // ---------------- the cast + effects per shot ----------------
  private stage(id: number, t: number, P: Put[], X: FxReq[]) {
    // on the HQ door steps the cast stands a step up
    const lift = (x: number, z: number) => (Math.abs(x + 3) < 3.2 && z > -5.6 && z < -4.0 ? (z < -4.4 ? 0.3 : 0.15) : 0);
    const p = (who: string, a: Act, x: number, z: number, y = 0, ex: Partial<Put> = {}) => P.push({ who, a, p: [x, y || lift(x, z), z], ...ex });
    const after = (t0: number) => t >= t0 - 0.06;
    /** stand at `from` (act a) until t0, walk to `to` over dur, then stand there (act aTo ?? a) */
    const walk = (who: string, a: Act, from: [number, number], to: [number, number], t0: number, dur: number, aTo?: Act) => {
      const u = (t - t0) / dur;
      if (u < 0) { p(who, a, from[0], from[1]); return; }
      if (u >= 1) { p(who, aTo ?? a, to[0], to[1]); return; }
      p(who, { expr: (aTo ?? a).expr, side: { phase: q((t * 2.1) % 1, 10) } }, from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, 0, { dir: [to[0] - from[0], to[1] - from[1]] });
    };
    const stroll = (t0: number, dur: number) => (t < t0 + dur ? q((t * 2) % 1, 10) : undefined);
    const D = HQ_DOOR_P;
    switch (id) {
      case 1: {
        for (const [i, [x, z]] of ([[-4, 2], [3, 4], [6, 1], [-7, 5], [1, 6.5], [9, 5.5], [-11, 3]] as [number, number][]).entries()) p(["y1", "y2", "y3", "c1", "c2", "c4", "c6"][i], { stroll: (t * 2 + i * 0.3) % 1 }, x + Math.sin(t + i) * 0.3, z);
        break;
      }
      case 2: {
        p("google1", { cheque: "FOR SALE", board: "sign", expr: "smile" }, 2.9, 3.6); p("google2", { wave: after(EV.google) ? 1 : 0, expr: "grin" }, 2.05, 3.9);
        walk("fb", { cheque: "FOR SALE", board: "sign", expr: "bored" }, [-1.4, 5.2], [0.5, 4.1], 1.25, 0.8);
        walk("ms", { cheque: "$44.6B", expr: after(EV.b44) ? "grin" : "smile" }, [-4.6, 5.0], [-2.0, 4.0], 2.85, 1.0);
        sparkle(X, t, EV.b44, [-1.7, 1.05, 4.1], 0.45); sparkle(X, t, EV.b44 + 0.15, [-2.35, 0.8, 4.1], 0.35);
        break;
      }
      case 3: {
        const no = after(EV.no3);
        const sb = stroll(7.0, 0.55);
        p("boss", sb !== undefined ? { stroll: sb, expr: "smile" } : { arms: no ? "cross" : undefined, expr: no ? "cool" : "smile", look: 0 }, 0, 1.3 + 1.1 * clamp01((t - 7.0) / 0.55));
        p("google1", { cheque: "FOR SALE", board: "sign", expr: no ? "shock" : "smile" }, -2.5, 0.6); p("google2", { expr: no ? "aah" : "grin" }, -1.5, 0.4);
        p("fb", { cheque: "FOR SALE", board: "sign", expr: no ? "shock" : "bored" }, 1.3, 0.5); p("ms", { cheque: "$44.6B", expr: no ? "shock" : "smile" }, 2.5, 0.7);
        burst(X, t, EV.no3, [0, 1.05, 2.5], 1.2, "#ffffff");
        break;
      }
      case 4: {
        const cheer = (i: number) => (Math.sin(t * 7 + i * 1.7) > 0 ? "up" : "fists") as Act["arms"];
        for (const [i, [x, z]] of ([[-2.4, 4.6], [-0.8, 5.2], [0.9, 4.8], [2.5, 5.4], [-3.4, 2.8], [-1.6, 2.4], [0.2, 2.8], [1.9, 2.2], [3.6, 3.0]] as [number, number][]).entries())
          p(["y1", "y2", "c1", "y3", "c3", "c2", "boss", "c4", "c6"][i], { arms: cheer(i), expr: i % 2 ? "laugh" : "grin" }, x, z, Math.max(0, Math.sin(t * 7 + i * 1.7)) * 0.12);
        if (t > 9.5) for (let i = 0; i < 2; i++) sparkle(X, t, 9.6 + i * 0.5 + Math.floor((t - 9.6) / 1.0), [-2 + i * 4, 3.4, 2], 0.6, "#ffd84a", 0.6);
        break;
      }
      case 5: {
        p("boss", { arms: "up", expr: "laugh" }, D[0], D[2] + 0.6);
        const Q: [string, Act][] = [["c5", { cheque: "DEAL?", board: "sign" }], ["c2", { prop: "clipboard" }], ["c3", { cheque: "$$$", board: "sign" }], ["y3", { prop: "megaphone" }], ["c6", { prop: "clipboard" }], ["c1", { cheque: "PLEASE!", board: "sign" }], ["c4", {}], ["y1", { prop: "clipboard" }]];
        for (const [i, [w, a]] of Q.entries()) { const x = D[0] + 1.3 + i * 1.15, z = D[2] + 1.0 + i * 0.12; p(w, { ...a, expr: i % 3 ? "smile" : "grin", look: -1 }, x + Math.sin(t * 3 + i) * 0.04, z, Math.max(0, Math.sin(t * 6 + i * 1.3)) * 0.07); }
        walk("x5", { expr: "smile", look: -1 }, [D[0] + 16, D[2] + 3.4], [D[0] + 1.3 + 8 * 1.15, D[2] + 1.0 + 8 * 0.12], 13.2, 3.2);
        walk("x11", { expr: "grin", look: -1 }, [D[0] + 19, D[2] + 3.6], [D[0] + 1.3 + 9 * 1.15, D[2] + 1.0 + 9 * 0.12], 14.6, 3.0);
        break;
      }
      case 6: {
        const sell = after(EV.sell);
        for (const [i, [w, x]] of ([["c1", -1.6], ["y2", -0.5], ["c3", 0.6], ["c4", 1.6]] as [string, number][]).entries()) p(w, { expr: sell ? "aah" : i % 2 ? "shock" : "nervous", arms: i === 1 && !sell ? "shrug" : undefined }, BILL[0] + x, BILL[2] + 4.6 + (i % 2) * 0.4);
        for (let i = 0; i < 3; i++) glyph(X, "?", "#ffd84a", [BILL[0] - 2 + i * 2, 6.6 + 0.15 * Math.sin(t * 4 + i), BILL[2] + 0.3], 0.9, 1, 0.2 * Math.sin(t * 3 + i));
        break;
      }
      case 7: {
        const G0 = GARAGE;
        p("google1", { prop: "clipboard", expr: "smile", look: 1 }, G0[0] + 3.1, G0[2] + 5.0); p("google2", { arms: after(EV.students) ? "fists" : undefined, expr: "grin" }, G0[0] + 4.3, G0[2] + 4.8);
        if (t > 24.6) sparkle(X, t, 24.6 + ((t - 24.6) % 0.8 < 0.5 ? Math.floor((t - 24.6) / 0.8) * 0.8 : 99), [G0[0] + 3.0, 1.55, G0[2] - 0.8], 0.4);
        break;
      }
      case 8: {
        p("boss", { expr: after(EV.m1) ? "bored" : "smile", arms: undefined }, D[0], D[2]);
        walk("google1", { cheque: "$1M", expr: "smile" }, [D[0] - 4.2, D[2] + 2.6], [D[0] - 0.85, D[2] + 1.6], 26.65, 1.1); walk("google2", { expr: "grin", wave: 1 }, [D[0] - 3.0, D[2] + 2.8], [D[0] + 0.85, D[2] + 1.6], 26.65, 1.3);
        sparkle(X, t, EV.m1, [D[0] - 0.6, 1.0, D[2] + 1.7], 0.4);
        break;
      }
      case 9: {
        p("boss", { arms: "cross", expr: after(EV.saidno) ? "stern" : "bored" }, D[0], D[2]);
        walk("google1", { cheque: "$1M", expr: after(EV.saidno + 0.2) ? "sad" : "smile" }, [D[0] - 0.95, D[2] + 1.3], [D[0] - 5.5, D[2] + 2.6], EV.saidno + 0.6, 2.2, { expr: "sad" }); walk("google2", { expr: after(EV.saidno + 0.2) ? "sad" : "grin" }, [D[0] + 0.95, D[2] + 1.2], [D[0] - 4.5, D[2] + 3.2], EV.saidno + 0.75, 2.4, { expr: "sad" });
        break;
      }
      case 10: {
        const K: V3 = [8, 0, 2.6];
        p("boss", { expr: after(EV.left) ? "sad" : "neutral", arms: after(EV.left + 0.2) ? "shrug" : undefined, look: 1 }, 5.9, 1.4);
        // visitor 1 types, finds it (sparkle), then walks off to the right
        const w1 = clamp01((t - EV.found - 0.5) / 2.0);
        if (w1 <= 0) p("c1", { expr: after(EV.found) ? "grin" : "neutral", look: -1 }, K[0] - 0.2, K[2] + 1.0);
        else p("c1", { side: { phase: q((t * 2) % 1, 10) }, expr: "grin" }, K[0] - 0.2 + w1 * 6, K[2] + 1.0 + w1 * 1.5, 0, { dir: [1, 0.25] });
        sparkle(X, t, EV.found, [K[0] - 0.2, 1.5, K[2] + 1.1], 0.55);
        // visitor 2 already leaving, visitor 3 arrives
        const w2 = clamp01((t - 31.6) / 3.2); p("c3", { side: { phase: q((t * 2 + 0.4) % 1, 10) }, expr: "smile_closed" }, K[0] - 1.5 - w2 * 6, K[2] + 2.4 + w2 * 0.6, 0, { dir: [-1, 0.1] });
        const w3 = clamp01((t - 33.2) / 1.8); p("c6", w3 < 1 ? { side: { phase: q((t * 2 + 0.7) % 1, 10) }, expr: "smile" } : { expr: "smile", look: -1 }, K[0] + 4 - w3 * 3.2, K[2] + 2.0, 0, { dir: [-1, 0] });
        break;
      }
      case 11: {
        p("google1", { arms: "up", expr: "laugh" }, GOOG[0] - 1.1, GOOG[2] + 10); p("google2", { arms: "fists", expr: "grin" }, GOOG[0] + 1.0, GOOG[2] + 10.4);
        sparkle(X, t, EV.wasGoogle, [GOOG[0] - 3, 18, GOOG[2] + 3], 2.4); sparkle(X, t, EV.wasGoogle + 0.2, [GOOG[0] + 4, 24, GOOG[2] + 3], 2.0);
        break;
      }
      case 12: {
        const gx = GEO[0], gz = GEO[2], down = after(EV.shut + 0.2);
        p("geo", { expr: down ? "shock" : after(EV.b36) ? "laugh" : "grin", arms: down ? "up" : after(EV.geocities) ? "fists" : undefined }, gx + 0.65, gz + 8.8);
        walk("boss", { cheque: after(EV.b36) && !down ? "$3.6B" : undefined, expr: down ? "aah" : "grin" }, [gx - 4.2, gz + 9.8], [gx - 0.65, gz + 9.2], 38.5, 1.0);
        money(X, t, EV.b36 + 0.1, [gx, 0, gz + 9]);
        const k = t - EV.shut - 0.15;
        if (k > 0 && k < 1.6) for (let i = 0; i < 7; i++) puff(X, t, EV.shut + 0.15 + i * 0.12, [gx - 6 + i * 2, 1.2 + (i % 3) * 1.2, gz + 4.8], 3.2 + (i % 2), 0.9);
        if (down) stars(X, t, [gx - 0.65, 1.45, gz + 9.25], 0.7);
        break;
      }
      case 13: {
        const gx = GOOG[0], gz = GOOG[2], back = clamp01((t - EV.back + 0.6) / 1.4);
        if (back < 1) p("boss", { side: { phase: q((t * 2) % 1, 10) }, expr: "smile" }, gx - 4.2 + back * 3.2, gz + 11.6, 0, { dir: [1, 0] });
        else p("boss", { expr: after(EV.b5) ? "shock" : "smile", look: 1 }, gx - 1.0, gz + 11.6);
        p("google1", { cheque: after(EV.b5) ? "$5B" : "PRICE?", board: "sign", expr: "cool" }, gx + 1.0, gz + 11.4); p("google2", { arms: "cross", expr: "smile" }, gx + 1.9, gz + 11.0);
        burst(X, t, EV.b5, [gx + 1.0, 1.0, gz + 10.9], 1.6, "#ffd84a");
        break;
      }
      case 14: {
        const gx = GOOG[0], gz = GOOG[2];
        p("boss", { arms: after(EV.again) ? "cross" : undefined, expr: after(EV.tooExp) ? "yell" : after(EV.again) ? "stern" : "shock" }, gx - 1.0, gz + 11.6);
        if (after(EV.tooExp)) shout(X, t, EV.tooExp, [gx - 1.0, 1.0, gz + 11.7], 0.9, 0.5);
        break;
      }
      case 15: {
        p("fb", { expr: "bored", prop: null }, DORM[0] + 0.6, DORM[2] + 8.6);
        walk("boss", { cheque: after(EV.b1 + 0.4) ? "$1B" : undefined, expr: "grin" }, [DORM[0] - 4.2, DORM[2] + 9.6], [DORM[0] - 0.6, DORM[2] + 8.8], EV.b1 - 0.6, 1.0);
        sparkle(X, t, EV.b1 + 0.4, [DORM[0] - 0.4, 0.95, DORM[2] + 8.9], 0.4);
        if (t < EV.b1 - 0.2) for (let i = 0; i < 3; i++) { const x = -6 + i * 5; p(["c1", "c4", "c2"][i], { side: { phase: q((t * 2 + i * 0.3) % 1, 10) }, expr: "smile" }, DORM[0] + x + ((t * 1.2 + i * 4) % 10) - 5, DORM[2] + 12 + i * 0.6, 0, { dir: [1, 0] }); }
        break;
      }
      case 16: {
        p("c5", { expr: "shock", arms: "up" }, EXCH[0] - 1.5, EXCH[2] + 9); p("y1", { expr: "aah" }, EXCH[0] + 1.2, EXCH[2] + 9.4);
        break;
      }
      case 17: {
        const low = after(EV.lowered), walk = clamp01((t - EV.walked) / 3.0);
        p("boss", { cheque: low ? "$850M" : "$1B", expr: after(EV.rejected) ? "shock" : low ? "smile" : "grin", arms: after(EV.kid) ? "shrug" : undefined }, DORM[0] - 0.6, DORM[2] + 8.8);
        puff(X, t, EV.lowered, [DORM[0] - 0.4, 0.95, DORM[2] + 9.0], 0.8, 0.4);
        if (walk <= 0) p("fb", { expr: after(EV.founder) ? "cool" : "bored" }, DORM[0] + 0.6, DORM[2] + 8.6);
        else p("fb", { side: { phase: q((t * 2.2) % 1, 10) }, expr: "cool" }, DORM[0] + 0.6 + walk * 4, DORM[2] + 8.6 - walk * 4.5, 0, { dir: [1, -1] });
        break;
      }
      case 18: {
        p("boss", { cheque: "$850M", expr: "dazed", tilt: 0.06 }, DORM[0] - 0.6, DORM[2] + 8.6);
        stars(X, t, [DORM[0] - 0.6, 1.42, DORM[2] + 8.65], 0.6);
        break;
      }
      case 19: {
        const arrive = clamp01((t - 68.4) / 1.6);
        p("boss", { expr: after(EV.b44b) ? "aah" : after(EV.knocked) ? "neutral" : "smile" }, D[0], D[2]);
        if (arrive < 1) p("ms", { side: { phase: q((t * 2) % 1, 10) }, cheque: undefined, expr: "smile" }, D[0] + 6 - arrive * 4.6, D[2] + 2.4 - arrive * 1.6, 0, { dir: [-1, -0.3] });
        else p("ms", { cheque: after(EV.b44b) ? "$44.6B" : undefined, expr: "grin", wave: after(EV.knocked) && t < EV.b44b ? 1 : 0, look: -1 }, D[0] + 1.4, D[2] + 0.8);
        for (const k of [0, 0.25, 0.5]) shout(X, t, EV.knocked + k, [D[0] + 0.7, 1.2, D[2] - 0.1], 0.6, 0.2);
        sparkle(X, t, EV.b44b, [D[0] + 1.6, 1.0, D[2] + 0.9], 0.45);
        break;
      }
      case 20: {
        p("ms", { cheque: "$44.6B", expr: "grin" }, EXCH[0] - 0.75, EXCH[2] + 9.2); p("c5", { expr: after(EV.way) ? "shock" : "neutral" }, EXCH[0] + 0.75, EXCH[2] + 9.5);
        break;
      }
      case 21: {
        const low = after(EV.low), R0 = ROOM;
        for (const [i, [w, x, z]] of ([["board1", -1.2, -3.05], ["board3", -0.4, -3.2], ["boss", 0.4, -3.2], ["board2", 1.2, -3.05]] as [string, number, number][]).entries())
          p(w, { expr: low ? (i % 2 ? "yell" : "stern") : i === 2 ? "smile" : "bored", arms: low ? (i === 2 ? "cross" : i === 1 ? "fists" : "cross") : undefined, look: x < 0 ? 1 : -1 }, R0[0] + x, R0[2] + z);
        if (low) shout(X, t, EV.low, [R0[0] - 0.4, 1.05, R0[2] - 3.1], 0.7, 0.4);
        break;
      }
      case 22: {
        p("boss", { expr: "bored" }, D[0], D[2]);
        p("ms", { cheque: after(EV.raised) ? "$47.5B" : "$44.6B", expr: "grin", look: 1 }, D[0] + 1.4, D[2] + 2.8);
        sparkle(X, t, EV.raised, [D[0] + 1.1, 1.05, D[2] + 2.7], 0.5); sparkle(X, t, EV.raised + 0.2, [D[0] + 1.7, 0.8, D[2] + 2.7], 0.35);
        break;
      }
      case 23: {
        const more = after(EV.more), go = clamp01((t - EV.msLeft) / 1.6);
        p("boss", { arms: more ? "shrug" : "cross", expr: more ? "cool" : "bored" }, D[0], D[2]);
        if (go <= 0) p("ms", { cheque: "$47.5B", expr: after(EV.more + 0.3) ? "stern" : "smile", look: -1 }, D[0] + 1.4, D[2] + 0.8);
        else p("ms", { side: { phase: q((t * 2) % 1, 10) }, expr: "stern" }, D[0] + 1.4 + go * 5, D[2] + 0.8 + go * 2, 0, { dir: [1, 0.4] });
        break;
      }
      case 24: {
        for (let i = 0; i < 3; i++) { const u = ((t * 0.2 + i * 0.33) % 1); p(["c2", "c6", "y3"][i], { side: { phase: q((t * 2 + i * 0.4) % 1, 10) }, expr: "smile" }, GANTRY[0] + 22 - u * 18, 9.6 + (i % 2) * 0.5, 0, { dir: [-1, 0] }); }
        break;
      }
      case 25: {
        const own = after(EV.own), dont = after(EV.dont);
        walk("boss", { expr: dont ? "bored" : own ? "smile_closed" : "smile", arms: own && !dont ? "clap" : undefined, look: dont ? 1 : -1 }, [-1.8, 2.6], [0, 3.0], 88.45, 1.2);
        if (own && !dont) for (let i = 0; i < 3; i++) heart(X, [-1.9 + i * 0.5, 1.7 + ((t * 0.8 + i * 0.3) % 1) * 0.8, 3.9], 0.28);
        break;
      }
      case 26: {
        const pr = after(EV.priceless);
        p("boss", { expr: pr ? "relief" : "cool", look: pr ? 1 : -1, arms: pr ? "clap" : undefined }, 0, 3.0);
        sparkle(X, t, EV.priceless, [-1.4, 2.5, 3.9], 0.6, "#ffd84a"); sparkle(X, t, EV.priceless + 0.25, [-1.0, 1.6, 3.9], 0.45, "#ffd84a"); sparkle(X, t, EV.was, [-1.8, 1.8, 3.9], 0.5, "#ffd84a");
        burst(X, t, EV.cheap, [1.4, 2.45, 3.7], 0.8, "#ffffff");
        break;
      }
      case 27: {
        const u = clamp01((t - 97.8) / 1.9), pts = this.slidePts, n = pts.length - 1, sx = u * n, i = Math.min(n - 1, Math.floor(sx)), fr = sx - i;
        const a = pts[i], b = pts[i + 1], pos: V3 = [a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr + 0.25, a[2] + (b[2] - a[2]) * fr + 0.1];
        p("boss", { expr: "shock", arms: "up" }, pos[0], pos[2], pos[1], { roll: Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.6, noShadow: true });
        break;
      }
      case 28: {
        const sold = after(EV.sold3);
        p("tumblr", { expr: sold ? "smile_closed" : "grin", wave: sold ? 1 : 0 }, TUMB[0] + 1.5, TUMB[2] + 6.6);
        walk("boss", { cheque: after(EV.b11) ? (sold ? "$3M" : "$1.1B") : undefined, board: sold ? "strike" : "cheque", boardNew: undefined, expr: sold ? "sad" : "grin" }, [TUMB[0] - 4.4, TUMB[2] + 7.6], [TUMB[0] - 0.6, TUMB[2] + 7.0], 99.8, 1.0);
        puff(X, t, EV.sold3, [TUMB[0] + 3.3, 0.8, TUMB[2] + 6.6], 1.4, 0.5); money(X, t, EV.b11 + 0.1, [TUMB[0] + 0.4, 0, TUMB[2] + 6.8], 6);
        break;
      }
      case 29: {
        const h1 = clamp01((t - EV.hackers + 0.4) / 3.0), h2 = clamp01((t - EV.hackers - 0.4) / 3.0);
        p("hack1", { side: { phase: q((t * 1.6) % 1, 10), mode: "march" }, expr: "cool", prop: "sack" }, D[0] + 0.5 + h1 * 7, D[2] + 1.2 + h1 * 2.5, 0, { dir: [1, 0.3] });
        p("hack2", { side: { phase: q((t * 1.6 + 0.5) % 1, 10) }, expr: "whistle" }, D[0] - 0.3 + h2 * 7, D[2] + 2.2 + h2 * 2.4, 0, { dir: [1, 0.3] });
        if (after(EV.broken)) { const u = clamp01((t - EV.broken) / 0.7); p("bossNight", u < 1 ? { stroll: q((t * 2) % 1, 10), prop: "candle", expr: "shock" } : { prop: "candle", expr: after(EV.all3) ? "aah" : "shock" }, D[0] - 0.4, D[2] - 0.5 + 0.7 * u); }
        break;
      }
      case 30: {
        p("boss", { expr: after(EV.verizon) ? "nervous" : "sad" }, D[0], D[2]);
        walk("vz", { cheque: after(EV.b45) ? "$4.8B" : undefined, expr: "grin", look: -1 }, [D[0] + 5.2, D[2] + 2.4], [D[0] + 1.4, D[2] + 0.9], EV.verizon - 1.0, 1.2);
        burst(X, t, EV.finallySold, [4, 27.5, -18], 7, "#ffffff", 0.4);
        break;
      }
      case 31: {
        p("vz", { cheque: "$4.8B", expr: after(EV.d350) ? "laugh" : "grin" }, -2.6, -2.6); p("boss", { expr: after(EV.d350) ? "shock" : "nervous" }, -4.2, -3.4);
        burst(X, t, EV.d350, [-5.4, 5.3, -5.2], 5, "#ffd23a", 0.35);
        break;
      }
      case 32: {
        p("boss", { sticker: "-$350M", expr: after(EV.itself - 0.6) ? "bored" : "nervous" }, -0.6, 3.0);
        break;
      }
      case 33: {
        const sb = stroll(125.55, 0.8);
        p("boss", sb !== undefined ? { stroll: sb, expr: "smile" } : { cheque: after(EV.b44c - 0.1) ? "$44.6B" : undefined, expr: after(EV.wrong) ? "cool" : "smile", arms: after(EV.b44c - 0.1) ? undefined : "cross" }, 0, 4.2 - 0.9 * clamp01((t - 125.55) / 0.8));
        break;
      }
      case 34: {
        const off = after(EV.off);
        p("boss", { cheque: "$44.6B", board: off ? "strike" : "cheque", boardNew: after(EV.b40) ? "$4.5B" : undefined, expr: off ? "aah" : "cool" }, 0, 3.3);
        burst(X, t, EV.b40, [-0.3, 1.3, 3.2], 0.7, "#ffd23a");
        break;
      }
      case 35: {
        const sh = (t0: number, at: V3, s: number) => { const u = clamp01((t - t0) / 0.35); if (u > 0) glyph(X, "?", "#ffd84a", [at[0], at[1] + 0.4 * Math.sin(t * 3 + at[0]), at[2]], s, easeOut(u) * (1 + 0.15 * Math.sin((t - t0) * 9) * Math.exp(-(t - t0) * 3))); };
        sh(EV.question, [-30, 46, -60], 9); sh(EV.giant, [28, 50, -70], 10); sh(EV.giant + 0.4, [0, 60, -100], 11); sh(EV.pull, [0, 34, -20], 11);
        break;
      }
    }
  }
}
// the atrium door (the boss stands on the top step)
const HQ_DOOR_P: V3 = [-3, 0, -4.3];

// ---------------- life: blinks ----------------
const LID = [0.5, 1, 1, 0.5];
function lid(t: number, i: number) {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 600; n++) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; s += Math.round(30 + 60 * hh(i * 31 + n, 13)); }
  return 0;
}
void shadeHex; void add;
