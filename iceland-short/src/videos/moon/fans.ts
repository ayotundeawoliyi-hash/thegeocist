// The crowd as thousands of separate people: a drawn atlas of full-body cartoon fans (5 crowds x arms down / up x 8
// people), one instanced card per seat standing on stepped terraces, leaning back a little, lit by the sun with
// bent normals (so the stands read as bright rows of people, with the roof shadow falling across the top rows).
// The vertex shader picks each card's cell (the stand's crowd + whether this fan is cheering), bobs the cheering
// fans up and down, sways the rest, and hides a pocket of seats where the close-up fans of shot 3 stand.
import * as THREE from "three";
import { ctex, rng } from "./paint";
import { twoTone } from "./shade";
import { INK } from "./toon";
import { drawFlag, FlagCode, rr } from "./art";
import { Crowd10 } from "./art2010";
import { NOINK } from "./ink";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
export const KINDS: Crowd10[] = ["rsa", "mix", "esp", "ned", "bra", "astro"];
const NV = 8, CW = 96, CH = 336; // people per crowd, cell size (px) = 0.6 m x 2.1 m
export const CARD_W = 0.6, CARD_H = 2.1;
const PAL: Record<Crowd10, string[]> = {
  rsa: ["#f5c518", "#f5c518", "#0a7a3d", "#f5c518", "#0a7a3d", "#ffffff", "#e03c31", "#f5c518"],
  mix: ["#f5c518", "#0a7a3d", "#3f6fb5", "#d23b3b", "#f4f1ea", "#f08a2c", "#7b5ac9", "#1b2a5c"],
  esp: ["#aa151b", "#aa151b", "#f1bf00", "#aa151b", "#1b2a5c", "#aa151b", "#f4f1ea", "#aa151b"],
  ned: ["#f36c21", "#f36c21", "#f36c21", "#ffffff", "#21468b", "#f36c21", "#f36c21", "#1d1d24"],
  bra: ["#ffdf00", "#ffdf00", "#009c3b", "#002776", "#ffdf00", "#009c3b", "#ffdf00", "#ffffff"],
  astro: ["#f5c518", "#0a7a3d", "#d23b3b", "#2f62c9", "#f08a2c", "#7b5ac9", "#1fb5b5", "#ffdf00"],
};
const FLAGS: Record<Crowd10, FlagCode[]> = { rsa: ["RSA"], mix: ["RSA", "ESP", "NED", "BRA", "MEX", "JPN"], esp: ["ESP"], ned: ["NED"], bra: ["BRA"], astro: ["RSA", "BRA", "ESP", "NED", "JPN", "MEX", "GER", "URU"] };
const SKINS = ["#8a5a3c", "#6e4630", "#a8714a", "#c99067", "#f5c9a0", "#ffe2c2", "#5a3a28", "#7a4e34"];
const HAIRS = ["#1d1512", "#2a201a", "#3a2a20", "#5a3b2a", "#c98a3a"];
const HORNS = ["#f5c518", "#0a7a3d", "#e03c31", "#2f62c9", "#f08a2c", "#ffffff", "#ff5fa2"];
const PANTS = ["#2a3444", "#3b4a6a", "#1d1d24", "#5a4a3a", "#3b4a6a", "#f4f1ea"];

/** one fan, feet at (cx, by); all their looks are rolled first so the arms-up twin is the same person */
const drawFan = (g: G, cx: number, by: number, kind: Crowd10, up: boolean, seed: number) => {
  const r = rng(seed), pal = PAL[kind];
  const shirt = pal[Math.floor(r() * pal.length)], skin = SKINS[Math.floor(r() * SKINS.length)], hair = HAIRS[Math.floor(r() * HAIRS.length)];
  const pants = PANTS[Math.floor(r() * PANTS.length)], bw = U(r, 54, 64), hr = U(r, 29, 34), lean = U(r, -4, 4);
  const horn = kind !== "astro" && r() < (kind === "rsa" ? 0.4 : 0.25), flag = !horn && r() < (kind === "astro" ? 0.3 : 0.22), scarf = r() < 0.3, stripe = r() < 0.35, hatR = r();
  const hornCol = HORNS[Math.floor(r() * HORNS.length)], hornSide = r() < 0.5 ? -1 : 1, hornAng = U(r, 0.45, 0.95), hornL = U(r, 72, 92);
  const flagCode = FLAGS[kind][Math.floor(r() * FLAGS[kind].length)], flagSide = r() < 0.5 ? -1 : 1;
  const armA = U(r, 6, 24), armH = U(r, 16, 34), mouthOpen = r() < 0.5, num = Math.floor(U(r, 2, 23));
  const astro = kind === "astro", team = shirt;
  const suit = "#eef0f4", top = astro ? suit : shirt, legs = astro ? "#e2e5ea" : pants;
  const hipY = by - 96, shY = hipY - 84, hy = shY - hr * 0.78;
  g.lineJoin = "round"; g.lineCap = "round";
  const stroke = (w: number, c: string, f: () => void) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(); g.stroke(); };
  // legs + shoes
  for (const s of [-1, 1]) {
    const lx = cx + s * 12 + lean * 0.3;
    stroke(24, INK, () => { g.moveTo(lx, hipY); g.lineTo(lx + s * 2, by - 10); });
    stroke(16, legs, () => { g.moveTo(lx, hipY); g.lineTo(lx + s * 2, by - 10); });
    g.fillStyle = "#1d1d24"; g.beginPath(); g.ellipse(lx + s * 6, by - 7, 13, 7, 0, 0, TAU); g.fill();
  }
  // arms (behind the body when down)
  const arm = (s: number, hx: number, hyy: number) => {
    const sx = cx + lean + s * bw * 0.42, sy = shY + 12;
    stroke(17, INK, () => { g.moveTo(sx, sy); g.quadraticCurveTo(sx + s * 14, (sy + hyy) / 2, hx, hyy); });
    stroke(10, top, () => { g.moveTo(sx, sy); g.quadraticCurveTo(sx + s * 14, (sy + hyy) / 2, hx, hyy); });
    g.fillStyle = skin; g.beginPath(); g.arc(hx, hyy, 8, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  };
  const busy = (s: number) => (horn && s === hornSide) || (flag && s === flagSide);
  if (!up) for (const s of [-1, 1]) if (!busy(s)) arm(s, cx + lean + s * (bw * 0.5 + 6), hipY + 8);
  // torso
  if (astro) { g.fillStyle = "#c9ced6"; rr(g, cx + lean - bw * 0.42, shY - 14, bw * 0.84, 40, 8); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); } // life-support pack
  rr(g, cx + lean - bw / 2, shY, bw, hipY - shY + 10, 18); g.fillStyle = top; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  if (astro) { g.fillStyle = team; g.fillRect(cx + lean - bw / 2 + 4, shY + 30, bw - 8, 12); g.fillStyle = "#8a929e"; rr(g, cx + lean - 12, shY + 50, 24, 16, 4); g.fill(); }
  if (astro) { /* no shirt print on a suit */ } else if (stripe) { g.fillStyle = shirt === "#0a7a3d" ? "#f5c518" : shirt === "#f5c518" ? "#0a7a3d" : "#f4f1ea"; g.fillRect(cx + lean - bw / 2 + 5, shY + 18, bw - 10, 7); }
  else { g.fillStyle = "rgba(0,0,0,0.25)"; g.font = "900 26px Inter, DejaVu Sans, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(num), cx + lean, shY + 46); }
  if (scarf && !astro) { g.fillStyle = shirt === "#0a7a3d" ? "#f5c518" : "#0a7a3d"; rr(g, cx + lean - bw * 0.42, shY - 6, bw * 0.84, 15, 7); g.fill(); g.lineWidth = 3; g.stroke(); g.fillRect(cx + lean + bw * 0.12, shY + 4, 11, 34); }
  if (up) for (const s of [-1, 1]) if (!busy(s)) arm(s, cx + lean + s * (bw * 0.5 + armA), hy - hr - armH);
  // head, hair / hats
  const hx = cx + lean;
  g.beginPath(); g.ellipse(hx, hy, hr, hr * 0.97, 0, 0, TAU); g.fillStyle = skin; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  if (astro) { /* bare head under the helmet */ g.beginPath(); g.ellipse(hx, hy - hr * 0.42, hr * 0.9, hr * 0.5, 0, Math.PI, TAU); g.fillStyle = hair; g.fill(); }
  else if (kind === "rsa" && hatR < 0.3) { // makarapa hard hat with cut-out horns
    const hc = pal[Math.floor(hatR * 10) % 3], hc2 = hc === "#0a7a3d" ? "#f5c518" : "#0a7a3d";
    g.fillStyle = hc2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(hx + s * hr * 0.4, hy - hr * 0.7); g.lineTo(hx + s * hr * 1.45, hy - hr * 2.0); g.lineTo(hx + s * hr * 0.9, hy - hr * 0.6); g.closePath(); g.fill(); g.lineWidth = 3; g.stroke(); }
    g.beginPath(); g.ellipse(hx, hy - hr * 0.25, hr * 1.1, hr * 0.86, 0, Math.PI, TAU); g.fillStyle = hc; g.fill(); g.lineWidth = 4; g.stroke();
    g.fillRect(hx - hr * 1.28, hy - hr * 0.3, hr * 2.56, 8); g.strokeRect(hx - hr * 1.28, hy - hr * 0.3, hr * 2.56, 8);
    g.fillStyle = "#e03c31"; g.beginPath(); g.arc(hx, hy - hr * 0.75, 5, 0, TAU); g.fill();
  } else if (hatR < 0.55) { g.beginPath(); g.ellipse(hx, hy - hr * 0.32, hr * 1.03, hr * 0.74, 0, Math.PI, TAU); g.fillStyle = hair; g.fill(); g.lineWidth = 4; g.stroke(); }
  else if (hatR < 0.72) { g.beginPath(); g.ellipse(hx, hy - hr * 0.3, hr * 1.05, hr * 0.8, 0, Math.PI, TAU); g.fillStyle = shirt; g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = shirt; rr(g, hx - 2, hy - hr * 0.42, hr * 1.35, 9, 4); g.fill(); g.stroke(); }
  else if (hatR < 0.82) { // big curly wig in the team colour
    g.fillStyle = shirt; for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI; g.beginPath(); g.arc(hx + Math.cos(a) * hr * 0.95, hy - hr * 0.15 + Math.sin(a) * hr * 0.95, hr * 0.42, 0, TAU); g.fill(); g.lineWidth = 3; g.stroke(); }
  } else { g.beginPath(); g.ellipse(hx, hy - hr * 0.55, hr * 0.8, hr * 0.42, 0, Math.PI, TAU); g.fillStyle = hair; g.fill(); }
  // face: brows, eyes, mouth, face paint stripe on some
  g.fillStyle = "#1d1512";
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * hr * 0.33, hy + 1, 3.8, 5, 0, 0, TAU); g.fill(); g.fillRect(hx + s * hr * 0.33 - 7, hy - 12 - (up ? 4 : 0), 14, 3.5); }
  if (stripe && !scarf) { g.fillStyle = "#0a7a3d"; g.fillRect(hx - hr * 0.62, hy + 9, 9, 5); g.fillStyle = "#f5c518"; g.fillRect(hx + hr * 0.45, hy + 9, 9, 5); }
  if (horn) { // vuvuzela from the mouth, up and out
    const mx = hx, my = hy + hr * 0.45, ex = mx + hornSide * Math.sin(hornAng) * hornL, ey = my - Math.cos(hornAng) * hornL;
    stroke(14, INK, () => { g.moveTo(mx, my); g.lineTo(ex, ey); }); stroke(8, hornCol, () => { g.moveTo(mx, my); g.lineTo(ex, ey); });
    g.save(); g.translate(ex, ey); g.rotate(hornSide * hornAng); g.fillStyle = hornCol; g.beginPath(); g.ellipse(0, 0, 16, 7, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.restore();
    arm(hornSide, mx + hornSide * Math.sin(hornAng) * hornL * 0.45, my - Math.cos(hornAng) * hornL * 0.45);
  } else if (up || mouthOpen) { g.beginPath(); g.ellipse(hx, hy + hr * 0.46, 7, up ? 9 : 6, 0, 0, TAU); g.fillStyle = "#5a1e28"; g.fill(); }
  else stroke(3.5, "#1d1512", () => { g.moveTo(hx - 7, hy + hr * 0.42); g.quadraticCurveTo(hx, hy + hr * 0.55, hx + 7, hy + hr * 0.42); });
  if (astro) { // the bubble helmet + collar
    const R = hr * 1.32;
    g.fillStyle = team; rr(g, hx - R * 0.72, hy + R * 0.72, R * 1.44, 14, 6); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(hx, hy - 2, R, R, 0, 0, TAU); g.fillStyle = "rgba(196,228,255,0.22)"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(hx - R * 0.42, hy - R * 0.5, R * 0.26, R * 0.11, -0.66, 0, TAU); g.fillStyle = "rgba(255,255,255,0.8)"; g.fill();
  }
  if (flag) { // a flag on a stick, waved high when cheering
    const fx = hx + flagSide * 26, top = up ? 18 : hy - hr - 40, hand = up ? top + 60 : shY + 30;
    stroke(4, "#d8d8d8", () => { g.moveTo(fx, hand + 10); g.lineTo(fx, top); });
    const fw = 52, fh = 36, x0 = flagSide < 0 ? fx - fw : fx;
    drawFlag(g, flagCode, x0, top, fw, fh); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x0, top, fw, fh);
    arm(flagSide, fx, hand);
  }
};
/** 8 x 10 cells: row = kind * 2 + up */
export const fanAtlas = () => ctex("fanAtlas", NV * CW, KINDS.length * 2 * CH, (g) => {
  g.clearRect(0, 0, NV * CW, KINDS.length * 2 * CH);
  KINDS.forEach((kind, ki) => { for (const up of [0, 1]) for (let v = 0; v < NV; v++) {
    const row = ki * 2 + up;
    g.save(); g.beginPath(); g.rect(v * CW, row * CH, CW, CH); g.clip();
    drawFan(g, v * CW + CW / 2, row * CH + CH - 4, kind, !!up, 977 + ki * 131 + v * 17);
    g.restore();
  } });
});

export type Seat = { m: THREE.Matrix4; v: number; ph: number; lx: number; ld: number };
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1);
/** a card standing at p (stand-local frame m), facing direction yaw (0 = +z), leaning back */
export const seatAt = (out: Seat[], m: THREE.Matrix4, x: number, y: number, z: number, yaw: number, r: () => number, lx: number, ld: number) => {
  const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(-0.16, yaw, 0, "YXZ")), _s.set(1, 1 + (r() - 0.5) * 0.12, 1));
  out.push({ m: new THREE.Matrix4().multiplyMatrices(m, local), v: Math.floor(r() * NV), ph: r(), lx, ld });
};

export class FanStand {
  mesh: THREE.InstancedMesh;
  private u = { uRow: { value: 0 }, uUp: { value: 0 }, uTime: { value: 0 }, uHole: { value: 0 } };
  constructor(parent: THREE.Object3D, seats: Seat[]) {
    const geo = new THREE.PlaneGeometry(CARD_W, CARD_H).translate(0, CARD_H / 2, 0);
    const n = geo.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.62, 0.78);
    const iv = new Float32Array(seats.length * 4);
    seats.forEach((s, i) => { iv[i * 4] = s.v; iv[i * 4 + 1] = s.ph; iv[i * 4 + 2] = s.lx; iv[i * 4 + 3] = s.ld; });
    geo.setAttribute("aFan", new THREE.InstancedBufferAttribute(iv, 4));
    const tex = fanAtlas(); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.anisotropy = 8; tex.needsUpdate = true;
    const mat = twoTone(new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), 1.15);
    const base = mat.onBeforeCompile, U0 = this.u;
    mat.onBeforeCompile = (sh, rd) => {
      base.call(mat, sh, rd);
      Object.assign(sh.uniforms, U0);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 aFan; uniform float uRow; uniform float uUp; uniform float uTime; uniform float uHole; varying float vCheer;")
        .replace("#include <uv_vertex>", `#include <uv_vertex>
          float ph = aFan.y;
          float cheer = uUp > 0.5 ? step(0.12, fract(ph * 7.31)) * step(-0.55, sin(uTime * 2.3 + ph * 31.0)) : step(fract(ph * 7.31), 0.05);
          vCheer = cheer;
          float row = uRow * 2.0 + cheer;
          vMapUv = vec2((aFan.x + uv.x) / ${NV.toFixed(1)}, 1.0 - (row + 1.0 - uv.y) / ${(KINDS.length * 2).toFixed(1)});`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          transformed.y += vCheer * uUp * 0.16 * max(0.0, sin(uTime * 8.0 + ph * 40.0));
          transformed.x += 0.03 * sin(uTime * 1.7 + ph * 29.0) * (position.y / ${CARD_H.toFixed(2)});
          if (uHole > 0.5 && aFan.w < 0.0) transformed *= 0.0;`);
    };
    mat.customProgramCacheKey = () => "fans1";
    this.mesh = new THREE.InstancedMesh(geo, mat, seats.length);
    seats.forEach((s, i) => this.mesh.setMatrixAt(i, s.m));
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  set(kind: Crowd10, up: boolean, t: number, hole = false) {
    this.u.uRow.value = Math.max(0, KINDS.indexOf(kind)); this.u.uUp.value = up ? 1 : 0; this.u.uTime.value = t; this.u.uHole.value = hole ? 1 : 0;
  }
}

/** seat rows texture for the terrace treads (1 m = 2 seats) */
export const seatTex = () => ctex("seatRows", 256, 128, (g) => {
  g.fillStyle = "#8a8f9c"; g.fillRect(0, 0, 256, 128);
  for (const x of [8, 136]) {
    g.fillStyle = "#c8502a"; rr(g, x, 46, 112, 60, 10); g.fill();
    g.fillStyle = "#a23e22"; rr(g, x + 4, 14, 104, 40, 10); g.fill();
    g.strokeStyle = "rgba(30,20,20,0.5)"; g.lineWidth = 3; rr(g, x, 46, 112, 60, 10); g.stroke();
  }
});
