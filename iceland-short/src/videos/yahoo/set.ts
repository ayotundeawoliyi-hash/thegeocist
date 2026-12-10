// The Yahoo town for the look test: HQ plaza (aerial + street views), the billboard street, the boardroom interior.
import * as THREE from "three";
import { drawLogo, drawBannerLogo, FONT, rr, LogoName } from "./logos";
import { Pose3 } from "./chars3d";
import { card, Act } from "./cast2d";
import { Look } from "./people";
import {
  TEX, patch, box, townHall, house, shop, tower, lampPost, tree, bench, planter, fountain, stringLights, billboard, signBoard, flag,
  lawnChair, skyDome, cloud, lam, panel, shade, windowW, cyl,
} from "./town";

export const CAST: Record<string, Look> = {
  // like the reference: everyone wears the acorn-cap hair; bodies are cream beans with a coloured vest panel,
  // or a full-colour hoodie (pocket + badge); the logo badge sits high on the left of the chest
  boss: { hair: "cap", eyes: "shades", mouth: "teeth", top: { kind: "hoodie", col: "#6a1fd6", badge: "yahoo" }, shoes: "#7b2ff0", antenna: "#b46bff" },
  board1: { hair: "grey", eyes: "round", mouth: "smirk", top: { kind: "vest", col: "#6a1fd6", col2: "#ffcc00", badge: "yahoo" }, shoes: "#4a1a8a", antenna: "#ffcc00" },
  board2: { hair: "bob", eyes: "lidded", mouth: "smile", top: { kind: "vest", col: "#8a3fe8", badge: "yahoo" }, shoes: "#4a1a8a", antenna: "#ff6fb0" },
  board3: { hair: "cap", hairCol: "#5a3624", eyes: "lidded", mouth: "smirk", top: { kind: "tee", col: "#f1eee6", badge: "yahoo" }, shoes: "#7b2ff0", antenna: "#b46bff" },
  google1: { hair: "cap", eyes: "happy", mouth: "smile", top: { kind: "vest", col: "#4285f4", badge: "google-icon" }, shoes: "#34a853", antenna: "#ea4335" },
  google2: { hair: "bob", eyes: "lidded", mouth: "smile", top: { kind: "tee", col: "#f1eee6", print: "google" }, shoes: "#fbbc05", antenna: "#34a853" },
  fb: { hair: "cap", hairCol: "#5a3a26", eyes: "lidded", mouth: "flat", top: { kind: "hoodie", col: "#1f6fe0", badge: "facebook" }, shoes: "#1877f2", antenna: "#1877f2" },
  ms: { hair: "bald", eyes: "dot", mouth: "smile", top: { kind: "vest", col: "#3aa34a", badge: "microsoft-icon" }, shoes: "#00a4ef", antenna: "#7fba00" },
  vz: { hair: "bob", eyes: "angry", mouth: "frown", top: { kind: "hoodie", col: "#d0121a", badge: "verizon" }, shoes: "#222222", antenna: "#ee0000" },
  geo: { hair: "bun", hairCol: "#3d2a22", eyes: "happy", mouth: "laugh", top: { kind: "hoodie", col: "#ff8a1f", badge: "geocities" }, shoes: "#ffffff", antenna: "#ff8a1f" },
  y1: { hair: "cap", eyes: "lidded", mouth: "smile", top: { kind: "vest", col: "#6a1fd6", badge: "yahoo" }, shoes: "#7b2ff0", antenna: "#ffd84a" },
  y2: { hair: "bob", eyes: "happy", mouth: "smile", top: { kind: "hoodie", col: "#8a3fe8", badge: "yahoo" }, shoes: "#ffcc00", antenna: "#b46bff" },
  y3: { hair: "cap", hairCol: "#3b2a20", eyes: "lidded", mouth: "smirk", top: { kind: "tee", col: "#f1eee6", badge: "yahoo" }, shoes: "#4a1a8a", antenna: "#5fe08a" },
};
const PURPLE = "#6a1fc9";
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const put = (root: THREE.Object3D, o: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); root.add(o); return o; };
// our flat 2D cast (Kosovo-short painter) as camera-facing cards; the 3D-model poses map onto the 2D arm poses
export const person = (root: THREE.Object3D, look: Look, pose: Pose3, x: number, z: number, _ry = 0, y = 0) => {
  const key = Object.keys(CAST).find((k) => CAST[k] === look) ?? "y1";
  const a: Act = {};
  if (pose.arms === "up" || pose.arms === "fist") a.arms = "up"; else if (pose.arms === "shrug") a.arms = "shrug"; else if (pose.arms === "wave") a.wave = true;
  if (pose.prop === "check") a.cheque = pose.propText ?? "$44.6B"; else if (pose.prop === "phone") a.prop = "clipboard";
  if (pose.headYaw) a.look = Math.sign(pose.headYaw);
  const c = card(key, a); c.position.set(x, y, z); root.add(c); return c;
};

export function buildLook(root: THREE.Object3D) {
  root.add(skyDome("#5d9ce2", "#92c4ef", "#d3e9f7"));
  // ---------- global ground ----------
  patch(root, TEX.grass(), 0, 0, 600, 600, 3, -0.03, "#c4dcb4");
  // ================= A) the Yahoo HQ plaza (origin) =================
  const A = new THREE.Group(); root.add(A);
  patch(A, TEX.tiles(), 0, 1.5, 24, 21, 8, 0.0);
  patch(A, TEX.slabs(), 0, 12.8, 70, 1.6, 4, 0.01);
  patch(A, TEX.cobble(), -2.5, 16.5, 9, 6.5, 2.2, 0.02); patch(A, TEX.grass(), 4.5, 16.5, 9, 6.5, 3, 0.02, "#d8f0c4"); patch(A, TEX.asphalt(), 0, 15.2, 90, 3.6, 6, 0.0);
  patch(A, TEX.slabs(), 0, 17.8, 70, 1.6, 4, 0.01);
  box(A, 70, 0.16, 0.25, "#cfcac0", 0, 0, 13.5); box(A, 70, 0.16, 0.25, "#cfcac0", 0, 0, 17.0);
  put(A, townHall({ wall: "#f2ddb0", roof: PURPLE, door: "#3b8f4a", logo: "yahoo", rank: "#1" }), 0, 0, -9);
  put(A, shop({ w: 8, d: 7, h: 8.6, wall: "#7b2fd0", awning: ["#ffd84a", "#ffffff"] }, 3), -12.5, 0, -5, Math.PI / 2);
  put(A, shop({ w: 8, d: 7, h: 6.8, wall: "#b0368f", awning: ["#ff5a5a", "#ffffff"], lit: true }, 5), -12.5, 0, 5, Math.PI / 2);
  put(A, shop({ w: 8, d: 7, h: 9.2, wall: "#8a3fd8", awning: ["#5ab8ff", "#ffffff"] }, 7), 12.5, 0, -5, -Math.PI / 2);
  put(A, shop({ w: 8, d: 7, h: 6.6, wall: "#efe6f7", awning: ["#b06bff", "#ffffff"], lit: true }, 9), 12.5, 0, 5, -Math.PI / 2);
  // across the road (foreground of the aerial, blurred)
  put(A, shop({ w: 9, d: 7, h: 6.5, wall: "#f1eadf", awning: ["#ff8a3a", "#ffffff"] }, 11), -10, 0, 22.5, Math.PI);
  put(A, shop({ w: 9, d: 7, h: 7.5, wall: "#8a3fd8" }, 13), 1, 0, 22.5, Math.PI);
  put(A, house({ wall: "#f4f0e6", roof: "#3f9d4f", shutter: "#3f9d4f", door: "#3f9d4f", w: 8 }, 4), 12, 0, 22.5, Math.PI);
  // plaza furniture
  for (const [x, z] of [[-6, 2], [6, 2], [-6, 8], [6, 8]] as [number, number][]) put(A, planter("#7b2fd0", true, x * 3 + z), x, 0, z);
  put(A, bench(), -3.2, 0, 0.5, 0.4); put(A, bench(), 3.2, 0, 0.5, -0.4);
  
  for (const [x, z] of [[-8.5, 11], [8.5, 11], [-8.5, -1], [8.5, -1]] as [number, number][]) put(A, lampPost(), x, 0, z);
  A.add(stringLights([-2.1, 3.9, -2.4], [-8.5, 3.4, -1], 0.5, 12, 1));
  A.add(stringLights([2.1, 3.9, -2.4], [8.5, 3.4, -1], 0.5, 12, 2));
  A.add(stringLights([-8.5, 3.4, -1], [-8.5, 3.4, 11], 0.7, 14, 3));
  A.add(stringLights([8.5, 3.4, -1], [8.5, 3.4, 11], 0.7, 14, 4));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, rr0 = 32 + (i % 3) * 5; put(A, tree(i + 40, 1.4 + (i % 2) * 0.3), Math.cos(a) * rr0, 0, Math.sin(a) * rr0 - 6); }
  for (const [x, z] of [[-11, -14], [11, -14], [-12, -9], [12, -10]] as [number, number][]) put(A, tree(x + z, 1.2), x, 0, z);
  put(A, fountain(), 0, 0, 4.2);
  put(A, signBoard(1.9, 0.62, [{ t: "#1 WEBSITE", col: "#7dff9a", size: 0.46 }], 1.5), 0.2, 0, 6.4, 0);
  // the crowd right in front of the camera (reference: a loose group at different depths, edge ones cut off)
  person(A, CAST.boss, { arms: "wave", legs: "stand", headYaw: 0.2 }, -1.2, 13.4, 0.3);
  person(A, CAST.y2, { arms: "shrug", legs: "stand" }, -0.1, 12.5, 0.05);
  person(A, CAST.board2, { arms: "front", legs: "stand", headYaw: -0.15 }, 0.95, 13.0, -0.15);
  person(A, CAST.y3, { arms: "down", legs: "stand", headYaw: -0.3 }, 1.75, 14.1, -0.3);
  person(A, CAST.y1, { arms: "front", legs: "stand" }, -2.0, 14.6, 0.35);
  person(A, CAST.board3, { arms: "hips", legs: "stand" }, 0.5, 10.7, -0.1);
  person(A, CAST.y1, { arms: "down", legs: "stand", headYaw: 0.3 }, -1.0, 10.3, 0.2);
  person(A, CAST.geo, { arms: "front", legs: "stand" }, 2.3, 11.2, -0.35);
  // people in the plaza
  person(A, CAST.y1, { arms: "down", legs: "walkA" }, -1.6, 4.2, 0.4);
  person(A, CAST.y2, { arms: "wave", legs: "stand" }, 1.4, 3.0, -0.3);
  person(A, CAST.y3, { arms: "hips", legs: "stand" }, 0.2, 6.4, 0.1);
  person(A, CAST.boss, { arms: "hips", legs: "stand", headYaw: 0.25 }, 2.6, 6.0, -0.4);
  person(A, CAST.board2, { arms: "front", legs: "walkB" }, -4.2, 6.8, 0.6);

  // ================= B) the billboard street (x = 60) =================
  const B = new THREE.Group(); B.position.set(60, 0, 0); root.add(B);
  patch(B, TEX.tiles(), 0, 3, 30, 22, 8, 0.0);
  patch(B, TEX.cobble(), 0, 18, 40, 8, 3, 0.005);
  put(B, house({ wall: "#f4efe4", roof: "#c9343c", shutter: "#3f9d4f", door: "#c9343c", w: 9, d: 7, chimney: true }, 2), 0, 0, -10, Math.PI / 2);
  put(B, house({ wall: "#f5f1e4", roof: "#3f9d4f", shutter: "#3f9d4f", door: "#3f9d4f", w: 7, balcony: true }, 6), 10.5, 0, -7.5, -0.35);
  put(B, house({ wall: "#f3ecde", roof: "#b8323a", shutter: "#c9343c", door: "#3f9d4f", w: 7 }, 8), -10.5, 0, -7.5, 0.35);
  put(B, tree(3, 1.3), -3.5, 0, -5.5); put(B, tree(4, 1.1), 4.0, 0, -5.2); put(B, tree(5, 1.5), -12, 0, -4); put(B, tree(9, 1.4), 12, 0, -4.5);
  put(B, lampPost(), -5.2, 0, 1.5); put(B, lampPost(), 5.2, 0, 1.5);
  const bb = billboard(5.6, 3.2, (g, W, H) => {
    g.font = FONT(900, H * 0.075); g.fillStyle = "#ffd84a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("YAHOO SAID NO TO…", W / 2, H * 0.12);
    const card = (logo: LogoName, x: number, y: number) => { rr(g, x, y, W * 0.3, H * 0.27, 14); g.fillStyle = "#f7f7f7"; g.fill(); drawLogo(g, logo, x + W * 0.03, y + H * 0.04, W * 0.24, H * 0.19); };
    card("google", W * 0.05, H * 0.25); card("facebook", W * 0.05, H * 0.6); card("microsoft", W * 0.65, H * 0.25);
    rr(g, W * 0.65, H * 0.6, W * 0.3, H * 0.27, 14); g.fillStyle = "#f7f7f7"; g.fill(); g.font = FONT(900, H * 0.13); g.fillStyle = "#1b1b1b"; g.fillText("$???", W * 0.8, H * 0.735);
    g.font = FONT(900, H * 0.42); g.fillStyle = "#ffd84a"; g.fillText("?", W / 2, H * 0.58);
  });
  put(B, bb, 0, 0, -1.2);
  put(B, flag("yahoo"), -9, 0, -1); put(B, flag("google"), 9, 0, -1.5);
  B.add(stringLights([-5.2, 3.5, 1.5], [-11, 3.9, -6], 0.5, 12, 9)); B.add(stringLights([5.2, 3.5, 1.5], [11, 3.9, -6], 0.5, 12, 10));
  person(B, CAST.google1, { arms: "front", legs: "stand", headYaw: 0.2 }, -1.55, 5.0, 0.15);
  person(B, CAST.fb, { arms: "down", legs: "stand", prop: "phone" }, -0.5, 5.3, 0.05);
  person(B, CAST.boss, { arms: "hips", legs: "stand", headYaw: -0.2 }, 0.55, 5.2, -0.05);
  person(B, CAST.ms, { arms: "hold", legs: "stand", prop: "check", propText: "$44.6B" }, 1.6, 5.0, -0.2);

  // ================= C) the boardroom (z = -200): white walls, dark-green screen, green wainscot + pink stripe, green desk =================
  const C = new THREE.Group(); C.position.set(0, 0, -200); root.add(C);
  const Cs = new THREE.Group(); C.add(Cs);
  const wallM = "#f3f2ee", RH = 3.5;
  box(Cs, 10, 0.1, 10, "#cfc8bc", 0, -0.1, 0);
  box(Cs, 10, RH, 0.2, wallM, 0, 0, -3.6);
  box(Cs, 10, 0.72, 0.06, "#4fae68", 0, 0, -3.48); box(Cs, 10, 0.07, 0.08, "#e8505b", 0, 0.72, -3.47);
  for (const s of [-1, 1]) box(Cs, 0.2, RH, 10, wallM, s * 4.2, 0, 1);
  box(Cs, 10, 0.12, 10, "#e9e8e4", 0, RH, 1);
  for (const [x, z] of [[-1.6, -2.2], [1.6, -2.2], [-1.6, 0.4], [1.6, 0.4]] as [number, number][]) box(Cs, 1.5, 0.04, 0.8, lam("#ffffff", { emissive: "#fffbea", ei: 0.9 }), x, RH - 0.04, z, false);
  // the big screen (grey bezel, dark-green face)
  const SW = 3.05, SH = 2.45, SB = 0.86;
  box(Cs, SW + 0.16, SH + 0.16, 0.12, "#6f7375", 0, SB - 0.08, -3.48);
  const screen = canvasTex(1500, 1205, (g) => {
    const W = 1500, H = 1205; g.fillStyle = "#1e4a33"; g.fillRect(0, 0, W, H);
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.9); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.22)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
    drawBannerLogo(g, W * 0.29, H * 0.05, W * 0.42, W * 0.42 / 3.4);
    rr(g, W * 0.07, H * 0.3, W * 0.4, H * 0.22, 10); g.fillStyle = "#fbfbfb"; g.fill(); g.lineWidth = 16; g.strokeStyle = "#5fe08a"; g.stroke();
    drawLogo(g, "microsoft", W * 0.09, H * 0.33, W * 0.36, H * 0.16);
    g.font = FONT(900, H * 0.1); g.fillStyle = "#ffd84a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("$44.6B", W * 0.74, H * 0.39);
    g.font = FONT(800, H * 0.045); g.fillStyle = "#ffffff"; g.fillText("OFFER", W * 0.74, H * 0.47);
    g.fillStyle = "rgba(0,0,0,0.5)"; for (const [x, y] of [[0.65, 0.18], [0.3, 0.64], [0.78, 0.62]]) { g.beginPath(); g.arc(W * x, H * y, 4, 0, 7); g.fill(); }
    g.fillStyle = "#5fe08a"; g.fillRect(W * 0.03, H * 0.9, W * 0.94, H * 0.035);
  });
  panel(Cs, SW, SH, screen, 0, SB + SH / 2, -3.41, 0.95);
  // board members stand in a pit behind the desk so only their heads + shoulders show (like the reference)
  person(C, CAST.board1, { arms: "front", legs: "stand", headYaw: 0.25 }, -0.95, -2.1, 0.2, -0.1);
  person(C, CAST.boss, { arms: "up", legs: "stand" }, 0.1, -2.0, 0, -0.08);
  person(C, CAST.board2, { arms: "front", legs: "stand", headYaw: -0.25 }, 1.05, -2.15, -0.2, -0.1);
  // the control desk: dark-green top, pale-green panels, coloured buttons, pink edge stripe, white front
  box(Cs, 6, 0.76, 0.8, "#f1efea", 0, 0, -0.2); box(Cs, 6.1, 0.06, 0.95, "#2f6b45", 0, 0.76, -0.2);
  box(Cs, 6.1, 0.07, 0.03, "#e8505b", 0, 0.66, 0.29, false);
  const btn = new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14), bc = ["#ff4a4a", "#ffd84a", "#5fe08a"];
  for (let i = 0; i < 4; i++) {
    const x0 = -2.1 + i * 1.4;
    box(Cs, 0.85, 0.012, 0.32, lam("#cdeed6", { emissive: "#bff0cf", ei: 0.3 }), x0, 0.82, -0.36, false);
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(btn, lam(bc[k], { emissive: bc[k], ei: 0.6 })); b.position.set(x0 - 0.2 + k * 0.2, 0.83, -0.02); Cs.add(b); }
  }
  Cs.traverse((o) => { o.castShadow = false; });

  // ================= E) the aerial town (x = -80): compact plaza, road, purple blocks, near roofs for the blurred foreground =================
  const E = new THREE.Group(); E.position.set(-80, 0, 0); root.add(E);
  patch(E, TEX.tiles(), 0, 0, 16, 10, 6, 0.0, "#f3d9c9");
  patch(E, TEX.slabs(), 0, 5.6, 40, 1.2, 4, 0.01); patch(E, TEX.asphalt(), 0, 8.1, 60, 3.8, 6, 0.0); patch(E, TEX.slabs(), 0, 10.6, 40, 1.2, 4, 0.01);
  box(E, 40, 0.14, 0.2, "#cfcac0", 0, 0, 6.2); box(E, 40, 0.14, 0.2, "#cfcac0", 0, 0, 10.0);
  put(E, townHall({ wall: "#f2ddb0", roof: PURPLE, door: "#3b8f4a", logo: "yahoo", rank: "#1" }), 0, 0, -9.6);
  put(E, shop({ w: 7, d: 8, h: 10.5, wall: "#7b2fd0", awning: ["#ffd84a", "#e8505b"] }, 3), 11.2, 0, -5.5, -Math.PI / 2);
  put(E, shop({ w: 6, d: 7, h: 8.2, wall: "#8a3fd8", awning: ["#ffd84a", "#ffffff"] }, 7), 10.8, 0, 2.2, -Math.PI / 2);
  put(E, shop({ w: 7, d: 6, h: 5.4, wall: "#c33b8a", awning: ["#ffd84a", "#e8505b"], lit: true }, 5), -10.6, 0, 1.6, Math.PI / 2);
  put(E, shop({ w: 7, d: 6, h: 6.2, wall: "#f1eadf", awning: ["#5ab8ff", "#ffffff"] }, 9), -10.8, 0, -6.5, Math.PI / 2);
  const wt = new THREE.Group(); cyl(wt, 0.9, 0.9, 1.4, "#8a5a3a", 0, 1.2); for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(wt, 0.1, 1.2, 0.1, "#5a3a2a", x, 0, z); put(E, wt, 12, 10.7, -7.5);
  // across the road: flat white roofs right under the camera (blurred), an alley between them
  put(E, shop({ w: 8, d: 12, h: 5.2, wall: "#7b2fd0", trim: "#f5e08a" }, 11), -5.2, 0, 17.5, Math.PI);
  put(E, shop({ w: 8, d: 12, h: 4.6, wall: "#8a3fd8", trim: "#f5e08a" }, 13), 4.6, 0, 17.5, Math.PI);
  // plaza furniture + trees in purple planters by the portico
  put(E, bench(), -4.2, 0, 0.2, 0.25); put(E, planter("#7b2fd0", false, 3), 3.2, 0, 3.0);
  put(E, planter("#7b2fd0", true, 5), -5.8, 0, -3.6); put(E, planter("#7b2fd0", true, 6), 5.8, 0, -3.6);
  for (const [x, z, sc] of [[-8.5, -4.5, 1.3], [-9, -13, 1.6], [8.6, -14, 1.5], [-3, -16, 1.4], [4, -17, 1.6], [-14, -2, 1.4], [15, 4, 1.3]] as [number, number, number][]) put(E, tree(Math.round(x * 3 + z), sc), x, 0, z);
  person(E, CAST.y1, { arms: "down", legs: "stand" }, -3.6, 0.9, 0.2); person(E, CAST.y2, { arms: "front", legs: "stand" }, -0.6, 0.1, -0.2); person(E, CAST.y3, { arms: "down", legs: "walkA" }, -2.2, 4.2, 0.1);

  // ---------- clouds: big thick ones high over each area (cameras mostly look toward -z) ----------
  let cs = 1;
  for (const cx of [0, 60]) for (const [dx, y, dz, w] of [[-34, 26, -70, 30], [10, 34, -92, 40], [46, 24, -64, 26], [-70, 30, -95, 36], [80, 36, -110, 38], [-10, 20, -120, 30]] as [number, number, number, number][]) {
    const c = cloud(cs++, w); c.position.set(cx + dx, y, dz); c.lookAt(cx, y, 40); root.add(c);
  }
  void house; void tower; void signBoard; void lawnChair; void shade; void windowW; void fountain;
}

/** camera views for the look test: [position, target, fov, lens cInf, focus point, caption] */
export const VIEWS: Record<string, { pos: [number, number, number]; look: [number, number, number]; fov: number; cInf: number; focus: [number, number, number]; cap: string; interior?: boolean }> = {
  aerial: { pos: [-77.5, 24.5, 28.5], look: [-80, 0, -1.5], fov: 50, cInf: 32, focus: [-80, 0, 0], cap: "said no," },
  plaza: { pos: [0.9, 1.45, 18.6], look: [0, 1.5, 0], fov: 46, cInf: 5, focus: [0, 1, 13], cap: "was the internet." },
  billboard: { pos: [60, 1.0, 12.6], look: [60, 3.7, 0], fov: 52, cInf: 5, focus: [60, 1, 5.1], cap: "So how much" },
  board: { pos: [0, 1.3, -198.6], look: [0, 1.81, -203.5], fov: 60, cInf: 3, focus: [0, 2.0, -203.4], cap: "Microsoft,", interior: true },
};
