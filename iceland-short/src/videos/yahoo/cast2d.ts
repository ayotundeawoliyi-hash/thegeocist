// Our own flat 2D cast (the Kosovo short's toon painter, copied to ./toon) dressed like the reference: open coloured
// vests over white shirts, full-colour hoodies with drawstrings + front pocket, a round logo badge on the chest, a big
// chest print; standing in the 3D town as lit camera-facing cards with a thick dark rim and a real silhouette shadow.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, FrontOpts, INK, BADGE } from "./toon";
import { drawLogo, FONT, rr, LogoName } from "./logos";
import { NOINK } from "../whitedeath/ink";

export type Who = { o: Outfit; expr: Expr; seed: number };
const LEG = "#4a2c22", SHIRT = "#f4f2ec"; // thin dark-brown legs like the reference; white shirt under the vests
export const CAST2: Record<string, Who> = {
  boss: { o: { jacket: "#6a1fd6", hoodie: true, logo: "yahoo", pants: LEG, boots: "#7b2ff0", hat: "hair", hair: "#7a4a2a", glasses: "sun" }, expr: "grin", seed: 3 },
  board1: { o: { jacket: SHIRT, vest: "#6a1fd6", logo: "yahoo", pants: LEG, boots: "#4a1a8a", hat: "hair", hair: "#b9b6bb", glasses: "round" }, expr: "smile", seed: 5 },
  board2: { o: { jacket: SHIRT, vest: "#8a3fe8", logo: "yahoo", pants: LEG, boots: "#4a1a8a", hat: "hair", hair: "#2b2426" }, expr: "bored", seed: 2 },
  board3: { o: { jacket: "#4b1a8c", hoodie: true, logo: "yahoo", pants: LEG, boots: "#222222", hat: "hair", hair: "#5a3624" }, expr: "grin", seed: 7 },
  google1: { o: { jacket: SHIRT, vest: "#4285f4", logo: "google-icon", pants: LEG, boots: "#34a853", hat: "hair", hair: "#7a4a2a" }, expr: "smile", seed: 4 },
  google2: { o: { jacket: "#4285f4", hoodie: true, logo: "google-icon", pants: LEG, boots: "#fbbc05", hat: "hair", hair: "#4a2e1e" }, expr: "smile_closed", seed: 6 },
  fb: { o: { jacket: "#1877f2", hoodie: true, logo: "facebook", pants: LEG, boots: "#1877f2", hat: "hair", hair: "#5a3a26" }, expr: "bored", seed: 8 },
  ms: { o: { jacket: SHIRT, vest: "#00a4ef", logo: "microsoft-icon", pants: LEG, boots: "#7fba00", hat: "bald", glasses: "round" }, expr: "smile", seed: 1 },
  vz: { o: { jacket: "#d0121a", logo: "verizon", pants: LEG, boots: "#222222", hat: "hair", hair: "#2b2426" }, expr: "stern", seed: 9 },
  geo: { o: { jacket: "#ff8a1f", hoodie: true, logo: "geocities", pants: LEG, boots: "#ffffff", hat: "hair", hair: "#3d2a22", build: "kid" }, expr: "laugh", seed: 10 },
  y1: { o: { jacket: SHIRT, vest: "#6a1fd6", logo: "yahoo", pants: LEG, boots: "#7b2ff0", hat: "hair", hair: "#7a4a2a" }, expr: "smile", seed: 11 },
  y2: { o: { jacket: "#8a3fe8", hoodie: true, logo: "yahoo", pants: LEG, boots: "#ffcc00", hat: "hair", hair: "#5a3624" }, expr: "laugh", seed: 12 },
  y3: { o: { jacket: SHIRT, print: "Y!", printCol: "#6a1fd6", pants: LEG, boots: "#4a1a8a", hat: "hair", hair: "#3b2a20" }, expr: "bored", seed: 13 },
};
BADGE.draw = (g, key, x, y, r) => drawLogo(g, key as LogoName, x - r, y - r, r * 2, r * 2);

export type Act = { arms?: "up" | "shrug" | "clap" | "fists" | "cross"; wave?: boolean; prop?: "mic" | "clipboard" | "megaphone" | "thumb"; cheque?: string; look?: number; expr?: Expr };

const CW = 600, CH = 1000, RES = 2; // design canvas 600 x 1000 units, drawn at 2x
/** draw one character (design space) + logo badge + optional big cheque, then a thick dark rim round the silhouette */
export function drawWho(key: string, a: Act = {}) {
  const w = CAST2[key], cv = document.createElement("canvas"); cv.width = CW * RES; cv.height = CH * RES;
  const g = cv.getContext("2d")!; g.setTransform(RES, 0, 0, RES, 0, 0);
  const opts: FrontOpts = { mode: "stand", expr: a.expr ?? w.expr, seed: w.seed, look: a.look ?? 0, prop: a.prop ?? null };
  if (a.arms) opts.arms = { kind: a.arms, k: 1 };
  if (a.wave) opts.wave = 1;
  bodyFront(new Pen(g), w.o, opts);
  const top = topRow(cv) / RES;
  if (a.cheque) { // big novelty cheque held across the chest
    const hw = (975 - top) * 0.36, cw = hw * 1.05, ch = cw * 0.42, x = 300 - cw / 2, y = top + (975 - top) * 0.42;
    rr(g, x, y, cw, ch, 8); g.fillStyle = "#f7f3df"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    g.fillStyle = "#3b8a4c"; g.fillRect(x + 10, y + 10, cw - 20, ch * 0.16);
    g.font = FONT(900, ch * 0.42); g.fillStyle = "#1b1b1b"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(a.cheque, 300, y + ch * 0.6);
    for (const s of [-1, 1]) { g.beginPath(); g.arc(300 + s * cw * 0.42, y + ch * 0.78, 13, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }
  }
  rim(cv, RES);
  return { cv, tall: 975 - top };
}
function topRow(cv: HTMLCanvasElement) {
  const d = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x += 2) if (d[(y * cv.width + x) * 4 + 3] > 128) return y;
  return 0;
}
// a thick dark rim around the silhouette (like our earlier shorts) so the flat cast stands out from the 3D world
function rim(cv: HTMLCanvasElement, k: number) {
  const s = document.createElement("canvas"); s.width = cv.width; s.height = cv.height; s.getContext("2d")!.drawImage(cv, 0, 0);
  const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const R = 4.5 * k; g.save(); g.filter = "brightness(0)";
  for (let i = 0; i < 16; i++) g.drawImage(s, Math.cos((i / 16) * Math.PI * 2) * R, Math.sin((i / 16) * Math.PI * 2) * R);
  g.restore(); g.drawImage(s, 0, 0);
}

const HEIGHT = 1.15; // metres from the soles to the crown (the 3D town was laid out for ~1.1 m characters)
/** a lit camera-facing card; call faceCards(root, camPos) after placing the camera */
export function card(key: string, a: Act = {}) {
  const { cv, tall } = drawWho(key, a);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const su = HEIGHT / tall, geo = new THREE.PlaneGeometry(CW * su, CH * su); geo.translate(0, (975 - CH / 2) * su, 0); // soles (design y 975) on the ground
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.55, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide });
  m.castShadow = true; m.receiveShadow = false; m.layers.set(NOINK); m.renderOrder = 1; m.userData.card = true;
  return m;
}
/** turn every card under root to face the camera (yaw only, so they stay upright) */
export function faceCards(root: THREE.Object3D, cam: THREE.Vector3) {
  const p = new THREE.Vector3();
  root.traverse((o) => { if (!o.userData.card) return; o.getWorldPosition(p); const par = o.parent!, inv = new THREE.Quaternion(); par.getWorldQuaternion(inv);
    const yaw = Math.atan2(cam.x - p.x, cam.z - p.z); o.quaternion.copy(inv.invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0))); });
}
