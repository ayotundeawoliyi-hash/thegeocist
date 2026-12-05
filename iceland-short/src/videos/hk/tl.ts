// Toon kit for the Hong Kong short: cel-shaded materials (3-step gradient + ink hull outlines), and the canvas painters
// for every printed / lit surface: Cantonese neon box signs, tower facades (day + lit-window night maps), shopfronts,
// street signs, road paint, banners, the paper doll, $50 note, wall clock, calendar, certificate, posters, stickers.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ctex, rng } from "../nato/paint";
export { ctex, rng };

export const CJK = '"WenQuanYi Zen Hei", "Noto Sans CJK TC", sans-serif';
export const LAT = 'Inter, "DejaVu Sans", Arial, sans-serif';
type G = CanvasRenderingContext2D;

// ---------------- toon materials ----------------
const grad = (() => { const d = new Uint8Array([105, 105, 105, 255, 178, 178, 178, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
const mats = new Map<string, THREE.Material>();
/** cached cel material */
export const toon = (c: THREE.ColorRepresentation, key = "") => {
  const k = new THREE.Color(c).getHexString() + key; let m = mats.get(k) as THREE.MeshToonMaterial | undefined;
  if (!m) { m = new THREE.MeshToonMaterial({ color: c, gradientMap: grad }); mats.set(k, m); } return m;
};
export const ttoon = (map: THREE.Texture, extra: Partial<THREE.MeshToonMaterialParameters> = {}) => new THREE.MeshToonMaterial({ map, gradientMap: grad, ...extra });
/** self-lit (neon, screens, lamps): colour above 1 blooms */
export const lit = (c: THREE.ColorRepresentation, k = 1.6) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }); m.userData.noInk = true; return m; };
export const litMap = (map: THREE.Texture, k = 1.3, transparent = false) => { const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), transparent, alphaTest: transparent ? 0.05 : 0 }); m.userData.noInk = true; return m; };

const rb = new Map<string, THREE.BufferGeometry>();
export const rbox = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.1) => {
  const k = [w, h, d, r].map((x) => x.toFixed(3)).join("|"); let g = rb.get(k);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, 2, Math.max(0.0005, Math.min(r, Math.min(w, h, d) / 2 - 1e-4))); rb.set(k, g); } return g;
};
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, p?: THREE.Object3D) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (p) p.add(o); return o;
};
/** rounded box, positioned by its centre */
export const B = (p: THREE.Object3D, w: number, h: number, d: number, c: THREE.ColorRepresentation | THREE.Material, x: number, y: number, z: number, r?: number) =>
  mesh(rbox(w, h, d, r), c instanceof THREE.Material ? c : toon(c), x, y, z, p);
/** rounded box standing on y (bottom at y) */
export const Bs = (p: THREE.Object3D, w: number, h: number, d: number, c: THREE.ColorRepresentation | THREE.Material, x: number, y: number, z: number, r?: number) => B(p, w, h, d, c, x, y + h / 2, z, r);
export const cyl = (p: THREE.Object3D, rt: number, rbm: number, h: number, c: THREE.ColorRepresentation | THREE.Material, x: number, y: number, z: number, seg = 16) =>
  mesh(new THREE.CylinderGeometry(rt, rbm, h, seg), c instanceof THREE.Material ? c : toon(c), x, y, z, p);
/** flat textured panel (a sign face / poster / screen), facing +z */
export const panel = (p: THREE.Object3D, w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o;
};

// ---------------- ink hulls ----------------
const outlineMats = new Map<number, THREE.MeshBasicMaterial>();
export const outlineMat = (k: number) => {
  let m = outlineMats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: "#15121a", side: THREE.BackSide });
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
        vec3 nv = normalize( normalMatrix * vec3( normal ) ); mvPosition.xyz += nv * ${k.toFixed(5)} * min( -mvPosition.z, 40.0 ); gl_Position = projectionMatrix * mvPosition;`); };
    m.customProgramCacheKey = () => "hkInk" + k; outlineMats.set(k, m); }
  return m;
};
export const inkAll = (root: THREE.Object3D, k = 0.0042) => {
  const list: THREE.Mesh[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.userData.outline || m.userData.noInk) return;
    const mt = m.material as THREE.Material;
    if (Array.isArray(m.material)) { if ((m.material as THREE.Material[]).some((x) => x.transparent)) return; }
    else if (!mt || mt.transparent || mt.side !== THREE.FrontSide || mt.userData.noInk) return;
    if (m.geometry instanceof THREE.PlaneGeometry || m.geometry instanceof THREE.CircleGeometry) return; list.push(m); });
  for (const m of list) { const o = new THREE.Mesh(m.geometry, outlineMat(m.userData.ink ?? k)); o.userData.outline = true; o.castShadow = o.receiveShadow = false; m.add(o); }
};

// ---------------- painters ----------------
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const shade = (c: string, k: number) => { const o = new THREE.Color(c); o.multiplyScalar(k); return "#" + o.getHexString(); };
export const fit = (g: G, text: string, x: number, y: number, px: number, boxW: number, fam = LAT, w = "900") => {
  let s = px; g.font = `${w} ${s}px ${fam}`; while (s > 6 && g.measureText(text).width > boxW) { s = Math.floor(s * 0.95); g.font = `${w} ${s}px ${fam}`; } g.fillText(text, x, y); return s;
};
/** a Cantonese neon box sign: dark box, glowing tube characters (vertical or horizontal), tube border */
export const neonTex = (key: string, text: string, col: string, vertical: boolean, sub = "", bg = "#14101e") => {
  const W = vertical ? 256 : 1024, H = vertical ? 256 * Math.max(2, text.length) + (sub ? 120 : 0) : 256;
  return ctex("neon_" + key, W, H, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = shade(col, 0.35); g.lineWidth = 3; for (let y = 24; y < H; y += 26) { g.beginPath(); g.moveTo(10, y); g.lineTo(W - 10, y); g.stroke(); }
    const tube = (draw: () => void, lw: number) => { g.save(); g.shadowColor = col; g.shadowBlur = 26; g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "round"; draw(); g.restore(); g.save(); g.strokeStyle = "#ffffff"; g.lineWidth = lw * 0.35; draw(); g.restore(); };
    tube(() => { g.strokeRect(14, 14, W - 28, H - 28); }, 9);
    g.textAlign = "center"; g.textBaseline = "middle";
    if (vertical) { const n = text.length, cell = (H - (sub ? 120 : 0) - 40) / n;
      for (let i = 0; i < n; i++) { const ch = text[i], y = 20 + cell * (i + 0.5); g.font = `bold ${Math.min(190, cell * 0.86)}px ${CJK}`;
        g.save(); g.shadowColor = col; g.shadowBlur = 30; g.fillStyle = col; g.fillText(ch, W / 2, y); g.restore(); g.lineWidth = 3; g.strokeStyle = "#ffffff"; g.strokeText(ch, W / 2, y); }
      if (sub) { g.save(); g.shadowColor = col; g.shadowBlur = 18; g.fillStyle = "#ffffff"; fit(g, sub, W / 2, H - 70, 54, W - 40); g.restore(); }
    } else { g.save(); g.shadowColor = col; g.shadowBlur = 30; g.fillStyle = col; const s = fit(g, text, W / 2, sub ? H * 0.42 : H / 2, 170, W - 70, /[一-鿿]/.test(text) ? CJK : LAT, "bold"); g.restore();
      g.lineWidth = 3; g.strokeStyle = "#ffffff"; g.font = `bold ${s}px ${/[一-鿿]/.test(text) ? CJK : LAT}`; g.strokeText(text, W / 2, sub ? H * 0.42 : H / 2);
      if (sub) { g.fillStyle = "#ffffff"; fit(g, sub, W / 2, H * 0.8, 50, W - 80, LAT, "800"); } }
  });
};
/** tower facade: wall, window grid, AC boxes, metal window cages, laundry poles; and a night map of lit windows */
export const facadeTex = (key: string, wall: string, floors: number, cols: number, seed: number) => {
  const W = 512, H = Math.round(512 * floors / cols * 0.85), fh = H / floors, cw = W / cols, r = rng(seed);
  const lit: boolean[] = []; for (let i = 0; i < floors * cols; i++) lit.push(r() < 0.45);
  const day = ctex("fac_" + key, W, H, (g) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * W, r() * H, 3 + r() * 14, 2 + r() * 6); }
    for (let x = 0; x < W; x += cw) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x, 0, 3, H); }
    for (let f = 0; f < floors; f++) { const y0 = f * fh; g.fillStyle = shade(wall, 0.8); g.fillRect(0, y0 + fh - 6, W, 6);
      for (let c = 0; c < cols; c++) { const x0 = c * cw, wx = x0 + cw * 0.16, wy = y0 + fh * 0.2, ww = cw * 0.68, wh = fh * 0.58;
        g.fillStyle = "#1d2433"; g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6); g.fillStyle = pick(r, ["#5c7d9c", "#6f93b3", "#4b6a88", "#7fa4c4"]); g.fillRect(wx, wy, ww, wh);
        g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.moveTo(wx, wy + wh * 0.6); g.lineTo(wx + ww * 0.4, wy); g.lineTo(wx + ww * 0.55, wy); g.lineTo(wx, wy + wh * 0.85); g.fill();
        g.fillStyle = "#e9ecef"; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); if (r() < 0.4) { g.fillStyle = pick(r, ["#f2d8a8", "#d8e6f2", "#f2b8b8", "#e8e8e8"]); g.fillRect(wx, wy, ww * (0.3 + r() * 0.4), wh); }
        const k = r();
        if (k < 0.28) { g.fillStyle = "#d9dde2"; g.fillRect(wx + ww * 0.1, wy + wh + 2, ww * 0.62, fh * 0.17); g.strokeStyle = "#555"; g.lineWidth = 2; g.strokeRect(wx + ww * 0.1, wy + wh + 2, ww * 0.62, fh * 0.17);
          g.beginPath(); g.arc(wx + ww * 0.3, wy + wh + 2 + fh * 0.085, fh * 0.06, 0, 6.3); g.stroke(); }
        else if (k < 0.5) { g.strokeStyle = "#3a3f47"; g.lineWidth = 3; g.strokeRect(wx - 6, wy - 4, ww + 12, wh + 10); for (let x = wx - 6; x < wx + ww + 6; x += 9) { g.beginPath(); g.moveTo(x, wy - 4); g.lineTo(x, wy + wh + 6); g.stroke(); } }
        else if (k < 0.62) { g.strokeStyle = "#7a5a3a"; g.lineWidth = 3; g.beginPath(); g.moveTo(wx - 4, wy + wh * 0.3); g.lineTo(wx + ww + 8, wy + wh * 0.3); g.stroke();
          for (let j = 0; j < 4; j++) { g.fillStyle = pick(r, ["#e04b4b", "#3f8fd6", "#f2c230", "#ffffff", "#43a86b", "#ea6fa4"]); g.fillRect(wx + j * ww * 0.27, wy + wh * 0.3, ww * 0.2, wh * (0.3 + r() * 0.3)); } }
      } }
  });
  const night = ctex("facN_" + key, W, H, (g) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) { if (!lit[f * cols + c]) continue; const x0 = c * cw, y0 = f * fh;
      g.fillStyle = pick(r, ["#ffd890", "#fff0c8", "#bfe0ff", "#ffc070", "#e8f4ff"]); g.fillRect(x0 + cw * 0.16, y0 + fh * 0.2, cw * 0.68, fh * 0.58); }
  });
  return { day, night };
};
/** street-level shopfront: lit interior, shutter box, signboard with Chinese + English */
export const shopTex = (key: string, zh: string, en: string, col: string, seed: number) => ctex("shop_" + key, 512, 256, (g) => {
  const r = rng(seed);
  g.fillStyle = "#2a2730"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = col; g.fillRect(0, 0, 512, 78); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 70, 512, 8);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, zh, 180, 40, 58, 300, CJK, "bold"); g.fillStyle = "#fff4c8"; fit(g, en, 410, 40, 30, 180, LAT, "900");
  g.fillStyle = "#f4ead2"; g.fillRect(20, 92, 472, 164);
  g.fillStyle = "#cfc6b0"; for (let y = 104; y < 256; y += 30) g.fillRect(20, y, 472, 4);
  for (let i = 0; i < 26; i++) { g.fillStyle = pick(r, ["#e04b4b", "#3f8fd6", "#f2c230", "#43a86b", "#8e5bd0", "#ef8a2e", "#ffffff"]); g.fillRect(30 + r() * 440, 108 + Math.floor(r() * 5) * 30, 14 + r() * 26, 18 + r() * 8); }
  g.fillStyle = "#6a6a72"; g.fillRect(20, 92, 472, 10); for (let x = 20; x < 492; x += 6) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, 92, 2, 10); }
  g.strokeStyle = "#15121a"; g.lineWidth = 6; g.strokeRect(3, 3, 506, 250);
});
/** bilingual HK street name plate */
export const streetSign = (key: string, zh: string, en: string) => ctex("ss_" + key, 512, 200, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 200); g.strokeStyle = "#111"; g.lineWidth = 10; g.strokeRect(10, 10, 492, 180);
  g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, zh, 256, 72, 76, 440, CJK, "bold"); fit(g, en, 256, 146, 48, 440, LAT, "800");
});
/** red cloth banner with gold characters (vertical) */
export const banner = (key: string, text: string, sub = "", bg = "#c4161c", fg = "#ffd34a") => ctex("bn_" + key, 256, 128 + 200 * text.length, (g) => {
  const H = 128 + 200 * text.length; g.fillStyle = bg; g.fillRect(0, 0, 256, H);
  g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(14, 14, 228, H - 28); g.lineWidth = 3; g.strokeRect(26, 26, 204, H - 52);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i < text.length; i++) { g.font = `bold 168px ${CJK}`; g.fillText(text[i], 128, 120 + i * 200); }
  if (sub) fit(g, sub, 128, H - 50, 60, 200, LAT, "900");
});
/** generic printed card: background + lines of text */
export const card = (key: string, w: number, h: number, bg: string, lines: [string, number, string, number, string?][], border = "#15121a") => ctex("cd_" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = Math.max(4, w * 0.012); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const [t, y, col, px, fam] of lines) { g.fillStyle = col; fit(g, t, w / 2, y, px, w * 0.88, fam ?? (/[一-鿿]/.test(t) ? CJK : LAT), "900"); }
});
/** hidden subscribe sticker */
export const subTex = () => ctex("hk_sub", 256, 96, (g) => {
  g.fillStyle = "#e62117"; g.beginPath(); g.roundRect(4, 4, 248, 88, 18); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(30, 28); g.lineTo(30, 68); g.lineTo(62, 48); g.fill();
  g.textAlign = "left"; g.textBaseline = "middle"; fit(g, "SUBSCRIBE", 76, 50, 36, 166, LAT, "900");
});
/** pavement tiles with the yellow tactile strip handled separately */
export const paveTex = () => ctex("hk_pave", 512, 512, (g, r) => {
  g.fillStyle = "#a9a6a0"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) { const k = 0.9 + r() * 0.16; g.fillStyle = shade("#b6b2aa", k); g.fillRect(x + 2, y + 2, 60, 60); }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(40,35,40,${0.04 + r() * 0.08})`; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 10, 0, 6.3); g.fill(); }
});
export const tactileTex = () => ctex("hk_tact", 256, 256, (g) => {
  g.fillStyle = "#f2c230"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#d9a91a"; for (let x = 16; x < 256; x += 32) g.fillRect(x - 6, 0, 12, 256);
  g.strokeStyle = "#8a6a10"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256);
});
export const asphaltTex = () => ctex("hk_asph", 512, 512, (g, r) => {
  g.fillStyle = "#4a4a52"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.07)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 7; i++) { g.strokeStyle = "rgba(20,20,26,0.4)"; g.lineWidth = 2; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
});
export const concreteTex = (key: string, base: string) => ctex("hk_con_" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.6 ? "rgba(30,25,30,0.07)" : "rgba(255,255,255,0.06)"; g.beginPath(); g.arc(r() * 512, r() * 512, 4 + r() * 26, 0, 6.3); g.fill(); }
  for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(40,35,30,0.12)"; const x = r() * 512; g.fillRect(x, 0, 3 + r() * 6, 512); }
  g.fillStyle = "rgba(0,0,0,0.1)"; for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 3);
});
/** the paper doll (villain): white cut-out with a face and a name written on it; `name` may be partly revealed */
export const drawDoll = (g: G, name: string, reveal = 1, ink = "#c4161c") => {
  const W = g.canvas.width, H = g.canvas.height; g.clearRect(0, 0, W, H);
  const s = W / 256; g.save(); g.scale(s, s);
  const p = [[100, 70], [156, 70], [214, 96], [214, 124], [166, 122], [174, 200], [196, 300], [160, 306], [128, 236], [96, 306], [60, 300], [82, 200], [90, 122], [42, 124], [42, 96]];
  g.fillStyle = "#fbf6e8"; g.strokeStyle = "#15121a"; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.arc(128, 44, 34, 0, 6.3); g.fill(); g.stroke();
  g.strokeStyle = ink; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(110, 32); g.lineTo(122, 40); g.moveTo(146, 32); g.lineTo(134, 40); g.stroke();
  g.fillStyle = ink; g.beginPath(); g.arc(116, 46, 4, 0, 6.3); g.arc(140, 46, 4, 0, 6.3); g.fill(); g.beginPath(); g.arc(128, 66, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  g.fillStyle = "rgba(0,0,0,0.06)"; g.fillRect(60, 130, 140, 8);
  if (reveal > 0 && name) { g.save(); g.beginPath(); g.rect(60, 120, 136 * reveal, 120); g.clip(); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; g.translate(128, 170); g.rotate(-0.06);
    fit(g, name, 0, 0, 52, 112, '"Comic Sans MS", "DejaVu Sans", sans-serif', "900"); g.restore(); }
  g.restore();
};
/** HK$50 note (generic design, not a real bank's) */
export const noteTex = () => ctex("hk_note50", 512, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, "#8a6ad0"); gr.addColorStop(1, "#5a3fa8"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#e8e0ff"; g.lineWidth = 6; g.strokeRect(12, 12, 488, 232); g.lineWidth = 2; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(150, 128, 20 + i * 6, 0, 6.3); g.stroke(); }
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 110px ${LAT}`; g.fillText("50", 380, 118); g.font = `900 34px ${LAT}`; g.fillText("50", 50, 44); g.fillText("50", 462, 214);
  g.font = `bold 40px ${CJK}`; g.fillText("伍拾圓", 380, 196); g.font = `800 22px ${LAT}`; g.fillText("HONG KONG DOLLARS", 150, 220);
});
export const clockFace = () => ctex("hk_clock", 512, 512, (g) => {
  g.fillStyle = "#fffdf6"; g.beginPath(); g.arc(256, 256, 250, 0, 6.3); g.fill();
  g.fillStyle = "#15121a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 64px ${LAT}`;
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillText(String(i), 256 + Math.sin(a) * 188, 256 - Math.cos(a) * 188); }
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, l = i % 5 ? 12 : 26; g.lineWidth = i % 5 ? 3 : 7; g.beginPath(); g.moveTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236); g.lineTo(256 + Math.sin(a) * (236 - l), 256 - Math.cos(a) * (236 - l)); g.stroke(); }
});
export const calPage = (key: string, mon: string, zh: string, day: string, sub: string, top = "#d8262d") => ctex("cal_" + key, 512, 640, (g) => {
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 512, 640); g.fillStyle = top; g.fillRect(0, 0, 512, 150);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, mon, 256, 78, 96, 460, LAT, "900");
  g.fillStyle = "#15121a"; fit(g, day, 256, 330, 240, 440, LAT, "900"); g.fillStyle = top; fit(g, zh, 256, 500, 90, 440, CJK, "bold"); g.fillStyle = "#555"; fit(g, sub, 256, 586, 40, 460, LAT, "800");
  for (let i = 0; i < 9; i++) { g.fillStyle = "#888"; g.beginPath(); g.arc(40 + i * 54, 14, 7, 0, 6.3); g.fill(); }
});
export const certTex = () => ctex("hk_cert", 1024, 720, (g) => {
  g.fillStyle = "#fbf3dc"; g.fillRect(0, 0, 1024, 720); g.strokeStyle = "#b8862a"; g.lineWidth = 18; g.strokeRect(24, 24, 976, 672); g.lineWidth = 4; g.strokeRect(52, 52, 920, 616);
  for (let i = 0; i < 4; i++) { const x = i % 2 ? 940 : 84, y = i > 1 ? 636 : 84; g.fillStyle = "#c4161c"; g.beginPath(); g.arc(x, y, 18, 0, 6.3); g.fill(); }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#8a1a14"; fit(g, "非物質文化遺產", 512, 150, 104, 820, CJK, "bold");
  g.fillStyle = "#3a2a1a"; fit(g, "INTANGIBLE CULTURAL HERITAGE", 512, 250, 58, 840, '"DejaVu Serif", Georgia, serif', "800");
  g.fillStyle = "#b8862a"; g.fillRect(262, 300, 500, 4); g.fillStyle = "#c4161c"; fit(g, "打小人", 512, 400, 130, 600, CJK, "bold");
  g.fillStyle = "#3a2a1a"; fit(g, "VILLAIN HITTING  ·  HONG KONG", 512, 500, 46, 760, LAT, "800"); g.fillStyle = "#7a6a50"; fit(g, "Inventory of Intangible Cultural Heritage", 512, 570, 30, 700, '"DejaVu Serif", serif', "600");
});
export const sealTex = () => ctex("hk_seal", 256, 256, (g) => {
  g.fillStyle = "rgba(196,22,28,0.92)"; g.beginPath(); g.roundRect(14, 14, 228, 228, 22); g.fill(); g.strokeStyle = "#fbf3dc"; g.lineWidth = 8; g.strokeRect(36, 36, 184, 184);
  g.fillStyle = "#fbf3dc"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold 84px ${CJK}`; g.fillText("認", 90, 92); g.fillText("證", 166, 92); g.fillText("遺", 90, 168); g.fillText("產", 166, 168);
});
/** the paper tiger offered at the ritual (cut-out card) */
export const tigerTex = () => ctex("hk_tiger", 512, 320, (g) => {
  g.clearRect(0, 0, 512, 320); g.fillStyle = "#f2b51e"; g.strokeStyle = "#15121a"; g.lineWidth = 6; g.lineJoin = "round";
  g.beginPath(); g.ellipse(250, 190, 170, 70, 0, 0, 6.3); g.fill(); g.stroke(); g.beginPath(); g.arc(410, 140, 62, 0, 6.3); g.fill(); g.stroke();
  for (const x of [130, 190, 300, 360]) { g.fillRect(x - 14, 230, 28, 70); g.strokeRect(x - 14, 230, 28, 70); }
  g.beginPath(); g.moveTo(84, 170); g.quadraticCurveTo(20, 110, 40, 60); g.lineWidth = 16; g.strokeStyle = "#f2b51e"; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#15121a";
  g.fillStyle = "#15121a"; for (let i = 0; i < 7; i++) { const x = 130 + i * 38; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 14, 170, x - 2, 210); g.lineTo(x + 8, 210); g.quadraticCurveTo(x + 22, 170, x + 10, 128); g.fill(); }
  g.beginPath(); g.arc(392, 126, 9, 0, 6.3); g.arc(432, 126, 9, 0, 6.3); g.fill(); g.font = `bold 46px ${CJK}`; g.textAlign = "center"; g.fillText("王", 412, 100);
  g.fillStyle = "#e22"; g.beginPath(); g.ellipse(412, 172, 22, 12, 0, 0, Math.PI); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.moveTo(398, 172); g.lineTo(404, 184); g.moveTo(426, 172); g.lineTo(420, 184); g.stroke();
});
/** soft round puff (smoke / dust) */
export const puffTex = () => ctex("hk_puff", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,0.85)"); gr.addColorStop(0.5, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
/** distant skyline band: dense towers silhouettes (transparent sky), with a lit-window map */
export const skylineTex = (night: boolean) => ctex("hk_sky_" + (night ? "n" : "d"), 2048, 512, (g, r) => {
  g.clearRect(0, 0, 2048, 512);
  for (let layer = 0; layer < 2; layer++) { let x = 0;
    while (x < 2048) { const w = 40 + r() * 90, h = (layer ? 160 : 240) + r() * (layer ? 200 : 260); const col = night ? (layer ? "#1c2140" : "#2a2f55") : (layer ? "#9fb2c8" : "#b9c8d8");
      g.fillStyle = col; g.fillRect(x, 512 - h, w, h); if (r() < 0.3) g.fillRect(x + w * 0.4, 512 - h - 30, 4, 30);
      for (let y = 512 - h + 10; y < 506; y += 12) for (let xx = x + 5; xx < x + w - 6; xx += 10) if (r() < (night ? 0.35 : 0.5)) { g.fillStyle = night ? pick(r, ["#ffd890", "#bfe0ff", "#fff0c8"]) : "rgba(60,80,110,0.35)"; g.fillRect(xx, y, 5, 6); }
      x += w + (layer ? 2 : 10) + r() * 8; } }
});
