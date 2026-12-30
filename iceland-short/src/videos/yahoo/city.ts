// The Yahoo city: our own skyline in the toy style (saturated Lambert colours, white trims, painted facades with lit
// windows, smooth round trees). Every landmark is its own design: the purple Yahoo HQ (glass atrium, roof letters,
// facade screen, a giant "!" in the plaza), the stacked four-colour Google tower, the four-pane Microsoft tower, the
// round blue Facebook tower, the rainbow GeoCities block, the little navy Tumblr shop, the white stock exchange with
// its LED ticker, a red-brick college dorm, a suburban garage. Filler blocks use painted facade textures (one mesh
// per block) so the whole city stays cheap to render.
import * as THREE from "three";
import { ctex, rng } from "../whitedeath/paint";
import { drawLogo, FONT, rr, LogoName } from "./logos";
import { lam, box, cyl, mesh, panel, TEX, shade, repTex, hipRoof, gableRoof, windowW, door, tree, lampPost, bench, house } from "./town";

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** a canvas texture you can redraw (screens, tickers, counters) */
export class LiveTex {
  cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; last = "";
  constructor(public w: number, public h: number, private draw: (g: CanvasRenderingContext2D, w: number, h: number, s: string) => void) {
    this.cv = document.createElement("canvas"); this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
  }
  set(state: string) { if (state === this.last) return; this.last = state; this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.w, this.h); this.draw(this.g, this.w, this.h, state); this.tex.needsUpdate = true; }
}

// ---------------- painted facades ----------------
export type FacadeStyle = { wall: string; win?: "grid" | "tall" | "ribbon" | "arch" | "square"; frame?: string; glass?: string; lit?: number; shutter?: string; brick?: boolean; balcony?: boolean; bays?: number };
const LITC = "#ffe39a", DARKG = "#2f3d52";
/** 4 bays x 4 floors of facade (each bay 3 m x 3 m), with a seeded mix of lit / dark windows */
/** painter shared by the facade and its glow map: glow = true paints only the lit windows (black elsewhere) while
 *  drawing the same random numbers, so the glow lands exactly on the warm windows of the colour map */
const paintFacade = (g: CanvasRenderingContext2D, s: FacadeStyle, seed: number, glow: boolean) => {
  const r = rng(seed * 13 + 5);
  g.fillStyle = glow ? "#000000" : s.wall; g.fillRect(0, 0, 512, 512);
  if (s.brick) { for (let j = 0; j < 64; j++) for (let i = -1; i < 17; i++) { const c = r() < 0.5 ? shade(s.wall, 0.92) : shade(s.wall, 1.04); if (!glow) { g.fillStyle = c; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 8 + 1, 30, 6); } } }
  else { for (let k = 0; k < 900; k++) { const c = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)", x = r() * 512, y = r() * 512; if (!glow) { g.fillStyle = c; g.fillRect(x, y, 3, 3); } } }
  const fr = s.frame ?? "#ffffff", B = 128;
  for (let fy = 0; fy < 4; fy++) {
    if (!glow) { g.fillStyle = shade(s.wall, 0.86); g.fillRect(0, fy * B + B - 6, 512, 6); } // floor line
    for (let bx = 0; bx < 4; bx++) {
      const x0 = bx * B, y0 = fy * B, lit = r() < (s.lit ?? 0.35), gl = lit ? LITC : (s.glass ?? DARKG);
      const kind = s.win ?? "grid";
      if (glow) { // warm light behind the lit panes, the mullions stay dark
        if (!lit) continue;
        const wc = ["#ffcf7a", "#ffd98f", "#ffc36a", "#fff0c0"][(bx * 3 + fy * 5 + seed) % 4];
        g.fillStyle = wc;
        if (kind === "ribbon") { g.fillRect(x0, y0 + 36, B - 4, 54); continue; }
        const ww = kind === "tall" ? 46 : kind === "square" ? 62 : 56, wh = kind === "tall" ? 88 : kind === "square" ? 62 : 70;
        const wx = x0 + (B - ww) / 2, wy = y0 + (kind === "tall" ? 18 : 26);
        if (kind === "arch") { g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + 20); g.arc(wx + ww / 2, wy + 20, ww / 2, Math.PI, 0); g.lineTo(wx + ww, wy + wh); g.fill(); }
        else g.fillRect(wx, wy, ww, wh);
        g.fillStyle = "#000000"; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); if (kind !== "tall") g.fillRect(wx, wy + wh * 0.45, ww, 4);
        continue;
      }
      if (kind === "ribbon") { g.fillStyle = gl; g.fillRect(x0, y0 + 34, B, 58); g.fillStyle = fr; g.fillRect(x0, y0 + 30, B, 6); g.fillRect(x0, y0 + 90, B, 6); g.fillRect(x0 + B - 4, y0 + 34, 4, 58); continue; }
      const ww = kind === "tall" ? 46 : kind === "square" ? 62 : 56, wh = kind === "tall" ? 88 : kind === "square" ? 62 : 70;
      const wx = x0 + (B - ww) / 2, wy = y0 + (kind === "tall" ? 18 : 26);
      if (s.shutter) { g.fillStyle = s.shutter; g.fillRect(wx - 22, wy, 18, wh); g.fillRect(wx + ww + 4, wy, 18, wh); g.fillStyle = shade(s.shutter, 0.8); for (let k = 0; k < 8; k++) { g.fillRect(wx - 20, wy + 5 + k * (wh / 8), 14, 3); g.fillRect(wx + ww + 6, wy + 5 + k * (wh / 8), 14, 3); } }
      g.fillStyle = fr;
      if (kind === "arch") { g.beginPath(); g.moveTo(wx - 5, wy + wh + 5); g.lineTo(wx - 5, wy + 20); g.arc(wx + ww / 2, wy + 20, ww / 2 + 5, Math.PI, 0); g.lineTo(wx + ww + 5, wy + wh + 5); g.fill(); g.fillStyle = gl; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + 20); g.arc(wx + ww / 2, wy + 20, ww / 2, Math.PI, 0); g.lineTo(wx + ww, wy + wh); g.fill(); }
      else { g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10); g.fillStyle = gl; g.fillRect(wx, wy, ww, wh); }
      g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(wx + 4, wy + 4, ww * 0.35, 6);
      g.fillStyle = fr; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); if (kind !== "tall") g.fillRect(wx, wy + wh * 0.45, ww, 4);
      g.fillStyle = shade(fr, 0.9); g.fillRect(wx - 9, wy + wh + 4, ww + 18, 8); // sill
      if (s.balcony && fy % 2 === 1 && bx % 2 === 0) { g.fillStyle = "#3a3236"; g.fillRect(x0 + 6, wy + wh - 26, B - 12, 4); for (let k = 0; k < 10; k++) g.fillRect(x0 + 8 + k * 12, wy + wh - 26, 3, 32); g.fillRect(x0 + 6, wy + wh + 4, B - 12, 5); }
    }
  }
};
export const facadeTex = (s: FacadeStyle, seed = 1) => ctex(`fac|${JSON.stringify(s)}|${seed}`, 512, 512, (g) => paintFacade(g, s, seed, false));
export const facadeGlow = (s: FacadeStyle, seed = 1) => ctex(`facglow|${JSON.stringify(s)}|${seed}`, 512, 512, (g) => paintFacade(g, s, seed, true));
/** a lit-at-dusk material: colour map + a glow map whose strength the world sets per shot (userData.glow = base) */
export const glowMat = (map: THREE.Texture, glowMap: THREE.Texture, base = 1, color = "#ffffff") => {
  const m = new THREE.MeshLambertMaterial({ map, emissive: color, emissiveMap: glowMap, emissiveIntensity: 0 }); m.userData.glow = base; return m;
};
/** neon / sign material: emissive strength set per shot (userData.neon = [day, dusk, night]) */
export const neon = (m: THREE.MeshLambertMaterial, day: number, dusk: number, night: number) => { m.userData.neon = [day, dusk, night]; return m; };
const NEONS = new Map<string, THREE.MeshLambertMaterial>();
/** a neon tube colour: dull by day, blazing at dusk / night (bloom picks it up) */
export const neonMat = (col: string, day = 0.25, dusk = 2.2, night = 2.6) => {
  const k = `${col}|${day}|${dusk}|${night}`; let m = NEONS.get(k);
  if (!m) { m = neon(new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: day }), day, dusk, night); NEONS.set(k, m); }
  return m;
};
const BULB_GEO = new THREE.SphereGeometry(0.055, 8, 6);
/** a row of marquee bulbs from (x0, y) to (x1, y) at depth z, as one instanced mesh */
export function bulbs(p: THREE.Object3D, x0: number, x1: number, y: number, z: number, gap = 0.3, col = "#ffe7a0") {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / gap) + 1), im = new THREE.InstancedMesh(BULB_GEO, neonMat(col, 0.5, 2.4, 2.8), n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { o.position.set(x0 + ((x1 - x0) * i) / (n - 1), y, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.castShadow = false; im.receiveShadow = false; im.layers.set(3); p.add(im); return im;
}
export const NEON_COLS = ["#ff4fd8", "#3ae0ff", "#ffd23a", "#8a5cff", "#4dff9a", "#ff6a3a"];
/** ground-floor shopfronts: big windows, a door, a coloured awning band */
export const storeTex = (wall: string, awn: string, seed = 1) => ctex(`store|${wall}|${awn}|${seed}`, 512, 128, (g) => {
  const r = rng(seed * 7 + 3);
  g.fillStyle = shade(wall, 0.9); g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 4; i++) {
    const x0 = i * 128;
    if (r() < 0.3) { g.fillStyle = "#f4f1ea"; g.fillRect(x0 + 44, 44, 40, 84); g.fillStyle = shade(awn, 0.7); g.fillRect(x0 + 48, 48, 32, 80); }
    else { g.fillStyle = "#f4f1ea"; g.fillRect(x0 + 10, 40, 108, 80); g.fillStyle = r() < 0.6 ? "#ffe8a8" : "#9fd2f2"; g.fillRect(x0 + 16, 46, 96, 68); g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(x0 + 20, 50, 30, 6); }
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : awn; g.fillRect(x0 + k * 16, 8, 16, 26); }
  }
  g.fillStyle = shade(awn, 0.75); g.fillRect(0, 32, 512, 4);
});
/** the shop windows' glow (same random draws as storeTex); the awning band glows faintly too */
export const storeGlow = (wall: string, awn: string, seed = 1) => ctex(`storeglow|${wall}|${awn}|${seed}`, 512, 128, (g) => {
  const r = rng(seed * 7 + 3);
  g.fillStyle = "#000000"; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 4; i++) {
    const x0 = i * 128;
    if (r() < 0.3) { g.fillStyle = "#6a4a20"; g.fillRect(x0 + 48, 48, 32, 80); }
    else { g.fillStyle = r() < 0.6 ? "#ffe2a0" : "#bfe6ff"; g.fillRect(x0 + 16, 46, 96, 68); }
  }
});
/** lit office floors behind a glass curtain wall: seeded panes in warm white */
export const glassGlow = (tint: string, seed = 1) => ctex(`glassglow|${tint}|${seed}`, 512, 512, (g) => {
  const r = rng(seed * 31 + 7);
  g.fillStyle = "#000000"; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (r() < 0.5) { g.fillStyle = r() < 0.75 ? "#ffe6b0" : "#d8ecff"; g.fillRect(i * 128 + 5, j * 128 + 4, 118, 120); }
});
export const glassTex = (tint: string, frame = "#eef3f6") => ctex(`glass|${tint}|${frame}`, 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, shade(tint, 1.35)); gr.addColorStop(1, tint);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = frame; for (let i = 0; i <= 4; i++) g.fillRect(i * 128 - 5, 0, 10, 512); for (let j = 0; j <= 4; j++) g.fillRect(0, j * 128 - 4, 512, 8);
  g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.moveTo(60, 0); g.lineTo(180, 0); g.lineTo(0, 330); g.lineTo(0, 140); g.closePath(); g.fill();
});

/** a block with facade textures on 4 sides (repeat by metres), flat roof with parapet + rooftop clutter */
export function block(o: { w: number; d: number; h: number; style: FacadeStyle; store?: [string, string]; roof?: "flat" | "hip" | "garden" | "none"; roofCol?: string; seed?: number; sign?: [string, string, string] }) {
  const g = new THREE.Group(), s = o.seed ?? 1, sh = o.store ? 3.2 : 0;
  const mat = (len: number, hh: number) => glowMat(repTex(facadeTex(o.style, s), len / 12, hh / 12), repTex(facadeGlow(o.style, s), len / 12, hh / 12));
  const top = lam(shade(o.style.wall, 0.82));
  const hh = o.h - sh;
  const m = mesh(new THREE.BoxGeometry(o.w, hh, o.d), [mat(o.d, hh), mat(o.d, hh), top, top, mat(o.w, hh), mat(o.w, hh)]);
  m.position.y = sh + hh / 2; g.add(m);
  if (o.store) {
    const st = (len: number) => glowMat(repTex(storeTex(o.store![0], o.store![1], s), len / 12, 1), repTex(storeGlow(o.store![0], o.store![1], s), len / 12, 1), 1.2);
    const sm = mesh(new THREE.BoxGeometry(o.w, sh, o.d), [st(o.d), st(o.d), top, top, st(o.w), st(o.w)]); sm.position.y = sh / 2; g.add(sm);
    box(g, o.w + 0.2, 0.2, o.d + 0.2, "#f4f1ea", 0, sh, 0);
    if (o.sign) { const sw = Math.min(o.w * 0.72, 1.4 + o.sign[0].length * 0.42); const b = signBoard(o.sign[0], o.sign[1], o.sign[2], sw, 0.95); b.position.set(0, sh + 0.3, o.d / 2 + 0.12); g.add(b); }
  }
  const roof = o.roof ?? "flat", r = rng(s * 3 + 1);
  if (roof === "hip") { const hr = hipRoof(o.w, o.d, Math.min(3, o.w * 0.3), o.roofCol ?? "#c9343c"); hr.position.y = o.h; g.add(hr); }
  else if (roof !== "none") {
    box(g, o.w + 0.3, 0.45, o.d + 0.3, "#f4f1ea", 0, o.h, 0); box(g, o.w - 0.3, 0.1, o.d - 0.3, roof === "garden" ? "#5cb04a" : "#b9b4ad", 0, o.h + 0.05, 0, false);
    const rn = rng(s * 17 + 11); // neon trim along the parapet (front + sides) on about half the blocks
    if (rn() < 0.55) { const nm = neonMat(NEON_COLS[Math.floor(rn() * NEON_COLS.length)]); box(g, o.w + 0.36, 0.09, 0.09, nm, 0, o.h + 0.18, o.d / 2 + 0.19, false); for (const sx of [-1, 1]) box(g, 0.09, 0.09, o.d + 0.36, nm, sx * (o.w / 2 + 0.19), o.h + 0.18, 0, false);
      if (rn() < 0.5) for (const sx of [-1, 1]) box(g, 0.09, o.h - sh - 0.4, 0.09, nm, sx * (o.w / 2 + 0.06), sh + 0.2, o.d / 2 + 0.06, false); }
    if (roof === "garden") { for (let i = 0; i < 3; i++) { const t = tree(s * 5 + i, 0.6); t.position.set((r() - 0.5) * o.w * 0.6, o.h + 0.1, (r() - 0.5) * o.d * 0.6); g.add(t); } }
    else {
      for (let i = 0; i < 2; i++) box(g, 1.4, 0.9, 1.0, "#d9dde2", (r() - 0.5) * (o.w - 2), o.h + 0.1, (r() - 0.5) * (o.d - 2));
      if (r() < 0.45) { const wt = new THREE.Group(); cyl(wt, 0.9, 0.9, 1.6, "#8a5a3a", 0, 1.3); for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(wt, 0.1, 1.3, 0.1, "#5a3a2a", x, 0, z); const c = mesh(new THREE.ConeGeometry(1.0, 0.6, 16), "#6a4430"); c.position.y = 3.2; wt.add(c); wt.position.set(o.w * 0.25, o.h + 0.1, -o.d * 0.2); g.add(wt); }
      if (r() < 0.35) cyl(g, 0.05, 0.05, 3.5, "#d9dde2", -o.w * 0.3, o.h + 0.1, o.d * 0.2, 6);
    }
  }
  return g;
}
/** glass tower (tint), optional setbacks, crown, logo sign */
export function glassTower(o: { w: number; d: number; h: number; tint: string; base?: string; logo?: LogoName; tiers?: number; spire?: boolean; signW?: number }) {
  const g = new THREE.Group(), base = o.base ?? "#e9e6df", n = o.tiers ?? 1;
  box(g, o.w + 0.6, 1.2, o.d + 0.6, base, 0, 0, 0);
  let y = 1.2, w = o.w, d = o.d;
  for (let i = 0; i < n; i++) {
    const hh = (o.h / n) * (i === 0 ? 1.15 : 0.85 - i * 0.05), gm = (len: number) => glowMat(repTex(glassTex(o.tint), len / 5, hh / 5), repTex(glassGlow(o.tint, i + Math.round(o.h)), len / 5, hh / 5), 0.9);
    const top = lam(base);
    const m = mesh(new THREE.BoxGeometry(w, hh, d), [gm(d), gm(d), top, top, gm(w), gm(w)]); m.position.y = y + hh / 2; g.add(m);
    y += hh; box(g, w + 0.25, 0.35, d + 0.25, base, 0, y, 0); y += 0.35;
    w *= 0.78; d *= 0.78;
  }
  if (o.spire) { cyl(g, 0.12, 0.3, 6, "#d9dde2", 0, y, 0, 8); const b = mesh(new THREE.SphereGeometry(0.25, 12, 8), lam("#ff5a5a", { emissive: "#ff3a3a", ei: 1.2 }), false); b.position.y = y + 6.1; g.add(b); }
  if (o.logo) {
    const sw = o.signW ?? o.w * 0.9, shh = sw * 0.3;
    box(g, sw + 0.3, shh + 0.3, 0.25, "#ffffff", 0, y + 0.3, 0);
    panel(g, sw, shh, canvasTex(1600, Math.round(1600 * 0.3), (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1600, 480); drawLogo(c, o.logo!, 80, 50, 1440, 380); }), 0, y + 0.45 + shh / 2, 0.14, 0.55);
    for (const s of [-1, 1]) box(g, 0.15, 0.4, 0.15, "#7a7f86", s * sw * 0.35, y, 0);
  }
  return g;
}
/** round tower: a cylinder of facade + a dome or a flat crown */
export function roundTower(o: { r: number; h: number; style: FacadeStyle; dome?: string; seed?: number }) {
  const g = new THREE.Group();
  const t = repTex(facadeTex(o.style, o.seed ?? 1), (2 * Math.PI * o.r) / 12, o.h / 12);
  const m = mesh(new THREE.CylinderGeometry(o.r, o.r, o.h, 32, 1, true), glowMat(t, repTex(facadeGlow(o.style, o.seed ?? 1), (2 * Math.PI * o.r) / 12, o.h / 12))); m.position.y = o.h / 2; g.add(m);
  cyl(g, o.r + 0.3, o.r + 0.3, 0.4, "#f4f1ea", 0, o.h, 0, 32);
  if (o.dome) { const d = mesh(new THREE.SphereGeometry(o.r * 0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), o.dome); d.position.y = o.h + 0.4; g.add(d); cyl(g, 0.08, 0.08, 2.0, "#e8c04a", 0, o.h + 0.4 + o.r * 0.9, 0, 6); }
  else cyl(g, o.r, o.r, 0.1, "#b9b4ad", 0, o.h + 0.4, 0, 32);
  return g;
}
/** art-deco wedding-cake tower with a spire */
export function stepTower(o: { w: number; h: number; wall: string; seed?: number }) {
  const g = new THREE.Group(); let y = 0, w = o.w;
  for (let i = 0; i < 4; i++) {
    const hh = o.h * [0.42, 0.26, 0.18, 0.14][i];
    const b = block({ w, d: w, h: hh, style: { wall: o.wall, win: "tall", frame: "#f4ecd8", lit: 0.3 }, roof: "none", seed: (o.seed ?? 1) + i });
    b.position.y = y; g.add(b); y += hh; box(g, w + 0.4, 0.4, w + 0.4, "#f4ecd8", 0, y, 0); y += 0.4; w *= 0.72;
  }
  cyl(g, 0.05, 0.5, 5, "#e8c04a", 0, y, 0, 8);
  return g;
}

// ---------------- the landmarks ----------------
const PURPLE = "#6a1fd6", PURPLE2 = "#7d34e0", CREAM = "#f6f1e6";
/** the Yahoo HQ: a purple 3-floor base with white ribbon bands, a curved glass atrium, a 7-floor tower behind,
 *  big roof letters and a facade screen (returned so world.ts can draw on it) */
export function yahooHQ() {
  const g = new THREE.Group();
  const baseStyle: FacadeStyle = { wall: PURPLE, win: "ribbon", frame: "#f3ecff", glass: "#3a2a66", lit: 0.55 };
  const b = block({ w: 22, d: 10, h: 9.5, style: baseStyle, roof: "flat", seed: 21 }); g.add(b);
  const tw = block({ w: 12, d: 8, h: 24, style: { wall: PURPLE2, win: "square", frame: "#f3ecff", glass: "#3a2a66", lit: 0.5 }, roof: "flat", seed: 23 }); tw.position.set(4, 0, -7); g.add(tw);
  // curved glass atrium at the front centre
  const at = mesh(new THREE.CylinderGeometry(3.4, 3.4, 8, 32, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshLambertMaterial({ map: repTex(glassTex("#7fb8e8"), 3, 2), side: THREE.DoubleSide, emissive: "#9fd2f2", emissiveIntensity: 0.15 }));
  at.position.set(-3, 4, 5); g.add(at);
  cyl(g, 3.6, 3.6, 0.4, "#f3ecff", -3, 8, 5, 32).scale.z = 1;
  const atTop = mesh(new THREE.CircleGeometry(3.6, 32, 0, Math.PI), "#f3ecff"); atTop.rotation.x = -Math.PI / 2; atTop.position.set(-3, 8.41, 5); g.add(atTop);
  const dr = door(2.0, 2.8, "#ffd84a", "#f3ecff"); dr.position.set(-3, 0, 8.42); g.add(dr);
  for (let k = 0; k < 3; k++) box(g, 6.6 - k * 0.5, 0.15, 1.6 - k * 0.4, "#e4e0d8", -3, k * 0.15, 9.2 - k * 0.2);
  // roof letters on the tower
  const lw = 13, lh = lw / 3.58;
  for (const s of [-1, 1]) box(g, 0.2, 1.4, 0.2, "#7a7f86", 4 + s * 4, 24.4, -4.5);
  box(g, lw + 0.4, 0.25, 0.3, "#7a7f86", 4, 25.6, -4.5);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), new THREE.MeshLambertMaterial({ map: canvasTex(1432, 400, (c) => drawLogo(c, "yahoo", 10, 10, 1412, 380)), transparent: true, alphaTest: 0.3, emissive: "#ffffff", emissiveMap: null, emissiveIntensity: 0, side: THREE.DoubleSide }));
  sign.position.set(4, 25.8 + lh / 2, -4.4); g.add(sign);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(lw * 1.02, lh * 1.04), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 }));
  glow.position.set(4, 25.8 + lh / 2, -4.5); g.add(glow);
  // facade screen (right side of the base)
  box(g, 7.4, 4.4, 0.3, "#2a2340", 6.5, 3.6, 5.05);
  const scr = new LiveTex(1480, 840, () => undefined);
  panel(g, 7, 4, scr.tex, 6.5, 5.8, 5.22, 0.95);
  // canopy over the atrium door
  box(g, 5, 0.25, 2.2, "#ffd84a", -3, 3.3, 8.9);
  return { g, screen: scr };
}
/** the giant purple "!" in the plaza */
export function bang(h = 4.5, col = PURPLE) {
  const g = new THREE.Group();
  const bar = mesh(new THREE.CylinderGeometry(0.55, 0.32, h * 0.7, 20), lam(col, { emissive: col, ei: 0.1 })); bar.position.y = h * 0.3 + h * 0.35; g.add(bar);
  const dot = mesh(new THREE.SphereGeometry(0.5, 20, 14), lam(col, { emissive: col, ei: 0.1 })); dot.position.y = h * 0.12 + 0.5; g.add(dot);
  cyl(g, 1.3, 1.5, 0.4, "#f4f1ea", 0, 0, 0, 24);
  return g;
}
/** Google: four rounded colour blocks stacked and turned, logo sign on top */
export function googleHQ() {
  const g = new THREE.Group(), cols = ["#4285f4", "#ea4335", "#fbbc05", "#34a853"]; let y = 0;
  for (let i = 0; i < 4; i++) {
    const w = 13 - i * 1.6, h = 7.5 - i * 0.6, s: FacadeStyle = { wall: cols[i], win: i % 2 ? "ribbon" : "square", frame: "#ffffff", glass: "#24324a", lit: 0.5 };
    const b = block({ w, d: w * 0.8, h, style: s, roof: i === 3 ? "garden" : "none", seed: 40 + i }); b.position.y = y; b.rotation.y = (i % 2 ? 1 : -1) * 0.12; g.add(b);
    y += h; if (i < 3) { box(g, w * 0.98, 0.3, w * 0.8 * 0.98, "#ffffff", 0, y, 0); y += 0.3; }
  }
  const sw = 10, sh = sw * 0.33;
  box(g, sw + 0.3, sh + 0.3, 0.25, "#ffffff", 0, y + 0.2, 2);
  panel(g, sw, sh, canvasTex(1500, 495, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1500, 495); drawLogo(c, "google", 70, 50, 1360, 395); }), 0, y + 0.35 + sh / 2, 2.14, 0.6);
  // a lawn with coloured bikes is too much detail; a big "G" sculpture instead
  return { g, top: y };
}
export function msTower() {
  const g = new THREE.Group(), cols = ["#f25022", "#7fba00", "#00a4ef", "#ffb900"], W = 9, H = 34;
  box(g, 2 * W + 1, 1.2, 2 * W + 1, "#e9e6df", 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const x = (i % 2 ? 1 : -1) * (W / 2 + 0.1), z = (i < 2 ? -1 : 1) * (W / 2 + 0.1), hh = H - (i === 1 ? 4 : i === 2 ? 2 : 0);
    const gm = glowMat(repTex(glassTex(cols[i]), W / 5, hh / 5), repTex(glassGlow(cols[i], 40 + i), W / 5, hh / 5), 0.9);
    const m = mesh(new THREE.BoxGeometry(W, hh, W), gm); m.position.set(x, 1.2 + hh / 2, z); g.add(m);
  }
  box(g, 2 * W + 0.6, 0.5, 2 * W + 0.6, "#ffffff", 0, H + 1.2, 0);
  const sw = 14, sh = sw * 0.22;
  panel(g, sw, sh, canvasTex(1600, 352, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1600, 352); drawLogo(c, "microsoft", 60, 40, 1480, 272); }), 0, H + 1.9 + sh / 2, W + 0.35, 0.6);
  box(g, sw + 0.3, sh + 0.3, 0.2, "#ffffff", 0, H + 1.75, W + 0.15);
  return g;
}
export function fbTower() {
  const g = new THREE.Group(), r = 7, H = 30;
  const m = mesh(new THREE.CylinderGeometry(r, r, H, 40, 1, true), glowMat(repTex(glassTex("#1877f2"), (2 * Math.PI * r) / 5, H / 5), repTex(glassGlow("#1877f2", 77), (2 * Math.PI * r) / 5, H / 5), 0.9));
  m.position.y = 1.2 + H / 2; g.add(m); cyl(g, r + 0.8, r + 0.8, 1.2, "#e9e6df", 0, 0, 0, 40);
  cyl(g, r + 0.3, r + 0.3, 0.5, "#ffffff", 0, H + 1.2, 0, 40);
  const lg = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshLambertMaterial({ map: canvasTex(512, 512, (c) => drawLogo(c, "facebook", 0, 0, 512, 512)), transparent: true, alphaTest: 0.3, emissive: "#ffffff", emissiveIntensity: 0.3 }));
  lg.position.set(0, H - 3, r + 0.05); g.add(lg);
  return g;
}
/** GeoCities: a rainbow of floors, stars, a spinning globe on the roof, an "UNDER CONSTRUCTION" sign, a hit counter */
export function geoBuilding() {
  const g = new THREE.Group(), cols = ["#ff5fa2", "#ffb703", "#3ad06b", "#3aa0ff", "#a45cff"]; let y = 0;
  for (let i = 0; i < 5; i++) {
    const b = block({ w: 14, d: 9, h: 3.2, style: { wall: cols[i], win: i % 2 ? "arch" : "square", frame: "#ffffff", lit: 0.6 }, roof: "none", seed: 60 + i });
    b.position.y = y; g.add(b); y += 3.2; box(g, 14.3, 0.18, 9.3, "#ffffff", 0, y - 0.09, 0);
  }
  box(g, 14.4, 0.4, 9.4, "#ffffff", 0, y, 0);
  const globe = mesh(new THREE.SphereGeometry(1.6, 24, 16), new THREE.MeshLambertMaterial({ map: canvasTex(512, 256, (c) => { c.fillStyle = "#2f8fe0"; c.fillRect(0, 0, 512, 256); c.fillStyle = "#47c45a"; for (const [x, yy, w, h] of [[40, 60, 90, 70], [160, 40, 70, 120], [300, 70, 130, 60], [380, 150, 60, 50], [80, 170, 50, 40]]) { c.beginPath(); c.ellipse(x + w / 2, yy + h / 2, w / 2, h / 2, 0, 0, 7); c.fill(); } }) }));
  globe.position.set(0, y + 2.2, 0); g.add(globe); cyl(g, 0.12, 0.12, 0.8, "#d9dde2", 0, y + 0.4, 0, 8);
  // sign over the front
  const sw = 9, sh = 1.8;
  box(g, sw + 0.3, sh + 0.3, 0.25, "#ffffff", 0, 9.8, 4.6);
  panel(g, sw, sh, canvasTex(1500, 300, (c) => { c.fillStyle = "#fffbe8"; c.fillRect(0, 0, 1500, 300); drawLogo(c, "geocities", 40, 20, 1420, 260); }), 0, 9.95 + sh / 2, 4.74, 0.6);
  // stars on the walls
  const star = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr0 = k % 2 ? 0.28 : 0.65; const p = [Math.cos(a) * rr0, -Math.sin(a) * rr0]; if (k) star.lineTo(p[0], p[1]); else star.moveTo(p[0], p[1]); }
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.12, bevelEnabled: false });
  for (const [x, yy, c] of [[-6, 13.5, "#ffe14a"], [6.2, 12.2, "#ffffff"], [-6.4, 6.0, "#ffffff"], [6.3, 4.5, "#ffe14a"]] as [number, number, string][]) { const s = mesh(sg, lam(c, { emissive: c, ei: 0.3 })); s.position.set(x, yy, 4.55); g.add(s); }
  // under construction sign + cones at the door
  const uc = new THREE.Group();
  box(uc, 3.2, 1.1, 0.12, "#16161c", 0, 1.0, 0);
  panel(uc, 3.0, 0.95, canvasTex(960, 304, (c) => { for (let i = -2; i < 14; i++) { c.fillStyle = i % 2 ? "#16161c" : "#ffd23a"; c.beginPath(); c.moveTo(i * 80, 0); c.lineTo(i * 80 + 80, 0); c.lineTo(i * 80 + 30, 304); c.lineTo(i * 80 - 50, 304); c.fill(); } c.fillStyle = "#ffd23a"; c.fillRect(40, 70, 880, 164); c.font = FONT(900, 82); c.fillStyle = "#16161c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("UNDER CONSTRUCTION", 480, 154); }), 0, 1.55, 0.07, 0.5);
  for (const s of [-1, 1]) box(uc, 0.1, 1.0, 0.1, "#16161c", s * 1.3, 0, 0);
  uc.position.set(3.5, 0, 6.2); g.add(uc);
  for (const x of [-1.8, -0.9, 5.6]) { const c = new THREE.Group(); const k = mesh(new THREE.ConeGeometry(0.28, 0.75, 16), lam("#ff7a1a")); k.position.y = 0.42; c.add(k); box(c, 0.6, 0.06, 0.6, "#ff7a1a", 0, 0, 0); const st = mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.12, 16), "#ffffff"); st.position.y = 0.45; c.add(st); c.position.set(x, 0, 6.4); g.add(c); }
  const dr = door(1.6, 2.6, "#ff5fa2"); dr.position.set(-1.4, 0, 4.52); g.add(dr);
  return g;
}
/** the little Tumblr shop: navy walls, light-blue awning, logo sign */
export function tumblrShop() {
  const g = new THREE.Group();
  const b = block({ w: 8, d: 7, h: 6.4, style: { wall: "#36465d", win: "square", frame: "#e9eef5", lit: 0.6 }, store: ["#36465d", "#7fb6e8"], roof: "flat", seed: 70 }); g.add(b);
  const sw = 5.6, sh = 1.25;
  box(g, sw + 0.25, sh + 0.25, 0.2, "#ffffff", 0, 3.45, 3.6);
  panel(g, sw, sh, canvasTex(1344, 300, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1344, 300); drawLogo(c, "tumblr", 80, 40, 1184, 220); }), 0, 3.57 + sh / 2, 3.71, 0.6);
  const dr = door(1.2, 2.4, "#7fb6e8"); dr.position.set(0, 0, 3.52); g.add(dr);
  return g;
}
/** the stock exchange: white columns, a pediment, a ticker band and a big chart screen (both live) */
export function exchange() {
  const g = new THREE.Group(), W = 20, D = 10, H = 11;
  box(g, W + 1, 0.6, D + 2, "#e4e0d8", 0, 0, 0);
  const wall = block({ w: W, d: D, h: H, style: { wall: "#efe9dc", win: "tall", frame: "#ffffff", lit: 0.4 }, roof: "flat", seed: 80 }); wall.position.y = 0.6; g.add(wall);
  for (let i = 0; i < 7; i++) { const c = cyl(g, 0.42, 0.48, 7.2, "#ffffff", -W / 2 + 1.6 + i * ((W - 3.2) / 6), 0.6, D / 2 + 1.2, 20); void c; }
  box(g, W - 1.6, 0.5, 2.2, "#ffffff", 0, 7.8, D / 2 + 0.9);
  const ped = new THREE.Shape([new THREE.Vector2(-W / 2 + 0.6, 0), new THREE.Vector2(W / 2 - 0.6, 0), new THREE.Vector2(0, 2.4)]);
  const pm = mesh(new THREE.ExtrudeGeometry(ped, { depth: 2.2, bevelEnabled: false }), "#ffffff"); pm.position.set(0, 8.3, D / 2 - 0.2); g.add(pm);
  const tick = new LiveTex(2048, 128, () => undefined), chart = new LiveTex(1200, 700, () => undefined);
  box(g, W - 1.4, 1.1, 0.2, "#16161c", 0, 6.45, D / 2 + 2.05);
  panel(g, W - 1.6, 0.9, tick.tex, 0, 7.0, D / 2 + 2.16, 1.0);
  box(g, 9.4, 5.6, 0.3, "#16161c", 0, 11.6 + 0.2, D / 2 - 0.4);
  panel(g, 9, 5.25, chart.tex, 0, 14.6, D / 2 - 0.23, 1.0);
  const dr = door(2.2, 3.2, "#3a4a6a"); dr.position.set(0, 0.6, D / 2 + 0.01); g.add(dr);
  return { g, tick, chart };
}
/** red-brick college dorm with white trim, a cupola, steps, a banner hanging from a window */
export function dorm() {
  const g = new THREE.Group();
  const b = block({ w: 18, d: 9, h: 10, style: { wall: "#b5473a", win: "tall", frame: "#ffffff", brick: true, lit: 0.4 }, roof: "hip", roofCol: "#3c4a5a", seed: 90 }); g.add(b);
  box(g, 18.2, 0.3, 9.2, "#ffffff", 0, 3.2, 0);
  const cup = new THREE.Group(); box(cup, 2.2, 2.4, 2.2, "#ffffff", 0, 0, 0); const cr = mesh(new THREE.ConeGeometry(1.7, 2.2, 4), "#3c4a5a"); cr.rotation.y = Math.PI / 4; cr.position.y = 3.5; cup.add(cr); cyl(cup, 0.05, 0.05, 1.2, "#e8c04a", 0, 4.6, 0, 6); cup.position.set(0, 12.6, 0); g.add(cup);
  for (let k = 0; k < 4; k++) box(g, 4 - k * 0.3, 0.18, 1.6 - k * 0.3, "#e4e0d8", 0, k * 0.18, 5.2 - k * 0.15);
  const dr = door(1.6, 2.8, "#2f5a3a"); dr.position.set(0, 0.7, 4.52); g.add(dr);
  box(g, 3, 0.25, 1.6, "#ffffff", 0, 3.6, 5.2);
  for (const s of [-1, 1]) cyl(g, 0.12, 0.12, 2.9, "#ffffff", s * 1.3, 0.7, 5.8, 12);
  // the "thefacebook" banner
  const ban = panel(g, 5.2, 1.6, canvasTex(1040, 320, (c) => { c.fillStyle = "#3b5998"; c.fillRect(0, 0, 1040, 320); c.font = FONT(900, 118); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("thefacebook", 520, 168); c.strokeStyle = "#ffffff"; c.lineWidth = 10; c.strokeRect(14, 14, 1012, 292); }), -5, 7.0, 4.65, 0.4);
  ban.rotation.z = 0.02;
  return g;
}
/** suburban house with an open garage: desk, a chunky computer showing the search page, a lamp */
export function garageHouse() {
  const g = new THREE.Group();
  const h = house({ wall: "#f3ead8", roof: "#7a8a96", shutter: "#4a7fb5", door: "#4a7fb5", w: 8, d: 6, floors: 1 }, 31); h.position.set(-4.5, 0, 0); g.add(h);
  const G = new THREE.Group(); G.position.set(3.6, 0, 0.5); g.add(G);
  const inside = lam("#f3ead8", { emissive: "#c9b48a", ei: 0.55 });
  box(G, 7, 3.2, 0.25, inside, 0, 0, -3.0); for (const s of [-1, 1]) box(G, 0.25, 3.2, 6, inside, s * 3.5, 0, 0);
  box(G, 7.4, 0.3, 6.4, "#ffffff", 0, 3.2, 0); const gr = gableRoof(7.2, 6.2, 1.6, "#7a8a96"); gr.position.y = 3.5; G.add(gr);
  box(G, 7, 0.06, 6, lam("#9a9690", { emissive: "#6a6050", ei: 0.5 }), 0, 0, 0, false);
  box(G, 7, 0.7, 0.22, "#f3ead8", 0, 2.5, 2.9); // header over the open door
  box(G, 6.6, 0.5, 0.15, "#e4ddd0", 0, 2.6, 2.6); // rolled-up door
  // inside: workbench desk, computer, lamp, boxes
  box(G, 2.6, 0.08, 1.0, "#a06c3c", -0.6, 0.85, -1.8); for (const x of [-1.8, 0.6]) box(G, 0.08, 0.85, 0.9, "#6a4a2a", x, 0, -1.8);
  box(G, 0.9, 0.75, 0.75, "#e9e2cf", -0.6, 0.93, -1.9);
  const scr = panel(G, 0.66, 0.5, canvasTex(330, 250, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 330, 250); drawLogo(c, "google", 40, 60, 250, 80); c.strokeStyle = "#9aa0a6"; c.lineWidth = 4; rr(c, 50, 160, 230, 30, 14); c.stroke(); }), -0.6, 1.32, -1.51, 1.1);
  void scr;
  box(G, 0.7, 0.04, 0.3, "#d8d2c0", -0.6, 0.93, -1.3);
  for (const [x, y, z, s] of [[2.2, 0, -2.2, 0.8], [2.4, 0.8, -2.3, 0.6], [1.6, 0, -2.4, 0.6]] as [number, number, number, number][]) box(G, s, s, s, "#c49a62", x, y, z);
  const lampL = mesh(new THREE.SphereGeometry(0.16, 12, 8), lam("#fff3c0", { emissive: "#ffd36b", ei: 1.6 }), false); lampL.position.set(0, 3.0, 0); G.add(lampL);
  // a hand-painted sign over the garage
  const sw = 3.4, sh = 0.8;
  panel(G, sw, sh, canvasTex(850, 200, (c) => { c.fillStyle = "#fffdf4"; c.fillRect(0, 0, 850, 200); drawLogo(c, "google", 120, 30, 610, 140); }), 0, 2.85, 3.03, 0.5);
  return g;
}
/** a tiny toy car (body, cabin, 4 wheels) */
export function car(col: string) {
  const g = new THREE.Group();
  box(g, 1.9, 0.55, 0.95, col, 0, 0.25, 0); box(g, 1.05, 0.45, 0.85, shade(col, 1.15), -0.1, 0.8, 0);
  box(g, 1.0, 0.36, 0.87, "#bfe3f7", -0.1, 0.84, 0, false);
  const wg = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14);
  for (const [x, z] of [[-0.6, 0.45], [0.6, 0.45], [-0.6, -0.45], [0.6, -0.45]]) { const w = mesh(wg, "#22242e"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.22, z); g.add(w); }
  for (const z of [-0.3, 0.3]) { const l = mesh(new THREE.SphereGeometry(0.07, 8, 6), lam("#fff6c0", { emissive: "#ffe58a", ei: 0.8 }), false); l.position.set(0.96, 0.5, z); g.add(l); }
  return g;
}
/** road with sidewalks + dashed centre line, along x (rot = 0) or z (rot = pi/2) */
export function road(p: THREE.Object3D, cx: number, cz: number, len: number, alongX: boolean, wid = 8) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); if (!alongX) g.rotation.y = Math.PI / 2; p.add(g);
  const pl = (t: THREE.Texture, w: number, d: number, z: number, y: number, tile: number, col = "#ffffff") => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: col, map: repTex(t, w / tile, d / tile) })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; g.add(m); };
  pl(TEX.asphalt(), len, wid, 0, 0.012, 6);
  for (const s of [-1, 1]) { pl(TEX.slabs(), len, 2.6, s * (wid / 2 + 1.3), 0.03, 3); box(g, len, 0.14, 0.18, "#cfcac0", 0, 0, s * wid / 2, false); }
  const dash = new THREE.PlaneGeometry(1.6, 0.16), dm = lam("#f4f1ea");
  for (let x = -len / 2 + 1; x < len / 2; x += 3.6) { const d = new THREE.Mesh(dash, dm); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.02, 0); g.add(d); }
  return g;
}
export function crosswalk(p: THREE.Object3D, x: number, z: number, alongX: boolean, wid = 8) {
  const m = lam("#f4f1ea"), bar = new THREE.PlaneGeometry(0.6, 3);
  for (let i = 0; i < Math.floor(wid / 1.1); i++) { const b = new THREE.Mesh(bar, m); b.rotation.x = -Math.PI / 2; if (!alongX) b.rotation.z = Math.PI / 2; const o = -wid / 2 + 0.6 + i * 1.1; b.position.set(alongX ? x : x + o, 0.022, alongX ? z + o : z); p.add(b); }
}
// ---------------- street life ----------------
/** a framed, lit sign board with one line of bold text (shop fascias, carts, rooftop ads) */
export function signBoard(txt: string, bg: string, fg: string, w: number, h: number, sub?: string) {
  const g = new THREE.Group(), W = 1024, H = Math.max(128, Math.round((W * h) / w));
  box(g, w + 0.14, h + 0.14, 0.1, "#16161c", 0, -0.07, -0.06, false);
  const t = canvasTex(W, H, (c) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = Math.max(6, H * 0.05); rr(c, H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14, H * 0.12); c.stroke();
    c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle"; let fs = Math.min(H * (sub ? 0.46 : 0.6), (W * 0.86) / Math.max(3, txt.length * 0.62)); c.font = FONT(900, fs);
    c.fillText(txt, W / 2, H * (sub ? 0.4 : 0.53)); if (sub) { fs = Math.min(H * 0.22, (W * 0.8) / Math.max(4, sub.length * 0.6)); c.font = FONT(800, fs); c.fillText(sub, W / 2, H * 0.76); } });
  const pm = panel(g, w, h, t, 0, h / 2, 0.0, 0.55); neon(pm.material as THREE.MeshLambertMaterial, 0.55, 0.95, 1.05);
  bulbs(g, -w / 2 - 0.02, w / 2 + 0.02, h + 0.07, 0.03, 0.3); bulbs(g, -w / 2 - 0.02, w / 2 + 0.02, -0.07, 0.03, 0.3);
  return g;
}
export function hydrant() { const g = new THREE.Group(); cyl(g, 0.12, 0.15, 0.55, "#e23d3d", 0, 0, 0, 12); const c = mesh(new THREE.SphereGeometry(0.13, 12, 8), "#e23d3d"); c.position.y = 0.55; g.add(c); box(g, 0.42, 0.09, 0.09, "#c42f2f", 0, 0.34, 0); return g; }
export function bin(col = "#2f7a4a") { const g = new THREE.Group(); cyl(g, 0.24, 0.2, 0.82, col, 0, 0, 0, 14); cyl(g, 0.27, 0.27, 0.07, shade(col, 0.8), 0, 0.82, 0, 14); return g; }
export function newsBox(col: string) { const g = new THREE.Group(); box(g, 0.46, 0.8, 0.42, col, 0, 0.14, 0); box(g, 0.36, 0.26, 0.02, "#f4f1ea", 0, 0.62, 0.22, false); for (const x of [-0.17, 0.17]) box(g, 0.05, 0.14, 0.05, "#3a3a3a", x, 0, 0); return g; }
export function mailbox() { const g = new THREE.Group(); box(g, 0.5, 0.8, 0.5, "#2f5fb3", 0, 0.15, 0); const c = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 14, 1, false, 0, Math.PI), "#2f5fb3"); c.rotation.z = Math.PI / 2; c.rotation.y = Math.PI / 2; c.position.y = 0.95; g.add(c); for (const x of [-0.2, 0.2]) box(g, 0.06, 0.15, 0.4, "#1f3f7a", x, 0, 0); return g; }
export function trafficLight() {
  const g = new THREE.Group(); cyl(g, 0.07, 0.08, 4.2, "#3a4048", 0, 0, 0, 8); box(g, 2.6, 0.1, 0.1, "#3a4048", 1.3, 4.0, 0);
  box(g, 0.36, 1.0, 0.32, "#2a2e34", 2.3, 3.1, 0);
  for (const [i, col] of ["#ff4a3a", "#ffc23a", "#3ad06b"].entries()) { const l = mesh(new THREE.SphereGeometry(0.11, 10, 8), lam(col, { emissive: col, ei: i === 2 ? 1.4 : 0.15 }), false); l.position.set(2.3, 3.92 - i * 0.3, 0.17); g.add(l); }
  return g;
}
const stripeTex = (a: string, b: string) => canvasTex(256, 32, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(i * 32, 0, 32, 32); } });
export function umbrella(a: string, b = "#ffffff", r = 1.2, h = 2.2) {
  const g = new THREE.Group(); cyl(g, 0.03, 0.03, h, "#d9dde2", 0, 0, 0, 6);
  const c = mesh(new THREE.ConeGeometry(r, 0.5, 16, 1, true), new THREE.MeshLambertMaterial({ map: stripeTex(a, b), side: THREE.DoubleSide })); c.position.y = h + 0.1; g.add(c); return g;
}
export function cart(label: string, col: string, a: string) {
  const g = new THREE.Group(); box(g, 1.7, 0.9, 0.85, col, 0, 0.35, 0); box(g, 1.8, 0.08, 0.95, "#f4f1ea", 0, 1.25, 0);
  for (const x of [-0.55, 0.55]) { const w = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 14), "#2a2e34"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.28, 0.46); g.add(w); }
  const sb = signBoard(label, "#fffbe8", "#d8343b", 1.5, 0.5); sb.position.set(0, 0.55, 0.44); g.add(sb);
  g.add(umbrella(a, "#ffffff", 1.15, 2.3)); box(g, 0.5, 0.35, 0.4, "#d9dde2", 0.45, 1.3, 0); return g;
}
export function cafeSet(col: string) {
  const g = new THREE.Group(); cyl(g, 0.04, 0.04, 0.72, "#3a3a3a", 0, 0, 0, 6); cyl(g, 0.4, 0.4, 0.05, "#f4f1ea", 0, 0.72, 0, 16);
  for (const s of [-1, 1]) { const ch = new THREE.Group(); box(ch, 0.4, 0.05, 0.4, col, 0, 0.45, 0); box(ch, 0.4, 0.45, 0.05, col, 0, 0.45, -0.18); for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(ch, 0.04, 0.45, 0.04, "#3a3a3a", x, 0, z); ch.position.set(s * 0.7, 0, 0); ch.rotation.y = -s * Math.PI / 2; g.add(ch); }
  const u = umbrella(col, "#ffffff", 1.1, 2.1); g.add(u); return g;
}
export function busStop(ad: string, sub: string, bg: string, fg: string) {
  const g = new THREE.Group(); for (const x of [-1.6, 1.6]) box(g, 0.1, 2.5, 0.1, "#3a4048", x, 0, -0.5);
  box(g, 3.6, 0.12, 1.5, "#3a4048", 0, 2.5, -0.1); box(g, 3.3, 2.0, 0.04, lam("#bfe3f7", { emissive: "#bfe3f7", ei: 0.15 }), 0, 0.35, -0.55, false);
  const a = signBoard(ad, bg, fg, 1.3, 1.9, sub); a.rotation.y = Math.PI / 2; a.position.set(1.72, 0.4, 0.1); g.add(a);
  box(g, 2.4, 0.08, 0.45, "#a06c3c", -0.3, 0.45, -0.25); box(g, 0.8, 0.3, 0.06, "#ffd84a", -1.0, 2.6, 0.6); return g;
}
export function fountain() {
  const g = new THREE.Group(); cyl(g, 3.0, 3.1, 0.55, "#f4f1ea", 0, 0, 0, 32);
  const w = mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.05, 32), lam("#7fd0f0", { emissive: "#5ab8e8", ei: 0.35 }), false); w.position.y = 0.5; g.add(w);
  cyl(g, 0.35, 0.45, 1.6, "#f4f1ea", 0, 0.5, 0, 16); cyl(g, 1.2, 0.6, 0.3, "#f4f1ea", 0, 2.0, 0, 20);
  const w2 = mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.04, 20), lam("#7fd0f0", { emissive: "#5ab8e8", ei: 0.35 }), false); w2.position.y = 2.29; g.add(w2);
  const jet = mesh(new THREE.ConeGeometry(0.5, 1.4, 14, 1, true), new THREE.MeshLambertMaterial({ color: "#bfeaff", emissive: "#9fdcff", emissiveIntensity: 0.4, transparent: true, opacity: 0.75, side: THREE.DoubleSide }), false); jet.position.y = 2.95; jet.rotation.x = Math.PI; g.add(jet);
  return g;
}
export function flowerBed(w: number, d: number, seed = 1) {
  const g = new THREE.Group(); box(g, w, 0.4, d, "#f4f1ea", 0, 0, 0); box(g, w - 0.2, 0.06, d - 0.2, "#4f9a3f", 0, 0.38, 0, false);
  const r = rng(seed * 5 + 2), cols = ["#ff5f7a", "#ffd23a", "#ffffff", "#a45cff", "#ff8a3a"], sg = new THREE.SphereGeometry(0.12, 8, 6);
  for (let i = 0; i < Math.round(w * d * 3); i++) { const m = mesh(sg, cols[Math.floor(r() * 5)], false); m.position.set((r() - 0.5) * (w - 0.4), 0.5, (r() - 0.5) * (d - 0.4)); g.add(m); }
  for (let i = 0; i < Math.round(w * d * 0.6); i++) { const b = mesh(new THREE.SphereGeometry(0.28, 10, 8), "#5cb04a"); b.position.set((r() - 0.5) * (w - 0.6), 0.45, (r() - 0.5) * (d - 0.6)); b.scale.y = 0.7; g.add(b); }
  return g;
}
export function roofBill(txt: string, sub: string, bg: string, fg: string, w = 7, h = 3) {
  const g = new THREE.Group(); for (const x of [-w * 0.3, w * 0.3]) { box(g, 0.16, 1.4, 0.16, "#5a6470", x, 0, 0); box(g, 0.1, 1.2, 0.1, "#5a6470", x, 0, -0.9); }
  const b = signBoard(txt, bg, fg, w, h, sub); b.position.y = 1.4; g.add(b); return g;
}
export function bus(col: string) {
  const g = new THREE.Group(); box(g, 6.2, 1.9, 1.5, col, 0, 0.35, 0); box(g, 6.0, 0.55, 1.52, lam("#bfe3f7", { emissive: "#bfe3f7", ei: 0.1 }), 0, 1.3, 0, false);
  box(g, 6.25, 0.12, 1.55, "#f4f1ea", 0, 2.2, 0); box(g, 0.05, 0.6, 1.2, lam("#16161c"), 3.11, 1.3, 0, false);
  const wg = new THREE.CylinderGeometry(0.36, 0.36, 0.2, 14); for (const [x, z] of [[-2.1, 0.7], [2.1, 0.7], [-2.1, -0.7], [2.1, -0.7]]) { const w = mesh(wg, "#22242e"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.36, z); g.add(w); }
  return g;
}
export { tree, lampPost, bench, box, cyl, lam, mesh, panel, PURPLE };
