// Canvas textures for the luxury short: brand storefront logos (drawn wordmarks), Haussmann facades, cobbles, signs,
// the world map, newspaper, price tags. All cached by key.
import * as THREE from "three";

type G = CanvasRenderingContext2D;
const cache = new Map<string, THREE.CanvasTexture>();
export const tex = (key: string, w: number, h: number, draw: (g: G) => void, rep?: [number, number]) => {
  let t = cache.get(key);
  if (t) return t;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d")!; draw(g);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  cache.set(key, t); return t;
};
let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const text = (g: G, s: string, x: number, y: number, px: number, fill: string, o: { font?: string; w?: number; weight?: string; spacing?: number; stroke?: string; sw?: number } = {}) => {
  g.save(); g.font = `${o.weight ?? "700"} ${px}px ${o.font ?? "'DejaVu Sans', sans-serif"}`; g.textAlign = "center"; g.textBaseline = "middle";
  if (o.spacing) (g as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing}px`;
  const mw = g.measureText(s).width; const k = o.w && mw > o.w ? o.w / mw : 1; g.translate(x, y); g.scale(k, 1);
  if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.sw ?? 8; g.lineJoin = "round"; g.strokeText(s, 0, 0); }
  g.fillStyle = fill; g.fillText(s, 0, 0); g.restore();
};
const SERIF = "'DejaVu Serif', serif", SANS = "'DejaVu Sans', sans-serif";

/** a drawn monogram tile pattern (LV-style letters + quatrefoil flowers) */
const monogram = (g: G, w: number, h: number, bg: string, fg: string) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h + 80; y += 80) for (let x = 0; x < w + 80; x += 80) {
    const ox = (y / 80) % 2 ? 40 : 0;
    text(g, "LV", x + ox, y, 30, fg, { font: SERIF, weight: "400" });
    g.fillStyle = fg; const fx = x + ox + 40, fy = y + 40; g.beginPath();
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; g.ellipse(fx + Math.cos(a) * 7, fy + Math.sin(a) * 7, 7, 4, a, 0, Math.PI * 2); }
    g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(fx, fy, 3, 0, Math.PI * 2); g.fill();
  }
};

export type Brand = { key: string; name: string; face: string; sign: (g: G, w: number, h: number) => void; awning?: string };
/** the brands: storefront base colour + a sign drawer that paints the brand's wordmark */
export const BRANDS: Record<string, Brand> = {
  lv: { key: "lv", name: "LOUIS VUITTON", face: "#4a3424", awning: "#2a1c12", sign: (g, w, h) => { monogram(g, w, h, "#5a3e26", "#c9a66b"); g.fillStyle = "rgba(30,20,12,0.85)"; g.fillRect(0, h * 0.22, w, h * 0.56); text(g, "LOUIS VUITTON", w / 2, h / 2 + 4, h * 0.34, "#f0e2c0", { font: SERIF, weight: "400", w: w * 0.92, spacing: 6 }); } },
  dior: { key: "dior", name: "DIOR", face: "#d9d3c8", awning: "#b8b0a2", sign: (g, w, h) => { g.fillStyle = "#e9e5dc"; g.fillRect(0, 0, w, h); text(g, "DIOR", w / 2, h / 2 + 6, h * 0.72, "#1a1a1c", { font: SERIF, weight: "700", w: w * 0.7, spacing: 10 }); } },
  tiffany: { key: "tiffany", name: "TIFFANY & CO.", face: "#81d8d0", awning: "#5ec4ba", sign: (g, w, h) => { g.fillStyle = "#81d8d0"; g.fillRect(0, 0, w, h); text(g, "TIFFANY & CO.", w / 2, h / 2 + 4, h * 0.42, "#1b2b2a", { font: SERIF, weight: "400", w: w * 0.9, spacing: 4 }); } },
  sephora: { key: "sephora", name: "SEPHORA", face: "#111111", awning: "#ffffff", sign: (g, w, h) => { for (let x = 0; x < w; x += 24) { g.fillStyle = (x / 24) % 2 ? "#ffffff" : "#111111"; g.fillRect(x, 0, 24, h); } g.fillStyle = "#111"; g.fillRect(w * 0.12, h * 0.2, w * 0.76, h * 0.6); text(g, "SEPHORA", w / 2, h / 2 + 4, h * 0.42, "#ffffff", { font: SANS, weight: "700", w: w * 0.7, spacing: 8 }); } },
  moet: { key: "moet", name: "MOËT & CHANDON", face: "#5a1a22", awning: "#3a0e14", sign: (g, w, h) => { g.fillStyle = "#1c1c20"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c9a24a"; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); text(g, "MOËT & CHANDON", w / 2, h / 2 + 4, h * 0.36, "#e8cf8a", { font: SERIF, weight: "700", w: w * 0.86, spacing: 3 }); } },
  hennessy: { key: "hennessy", name: "Hennessy", face: "#2a2a30", awning: "#1a1a1e", sign: (g, w, h) => { g.fillStyle = "#0e0e10"; g.fillRect(0, 0, w, h); text(g, "Hennessy", w / 2, h / 2 + 4, h * 0.56, "#e2c47a", { font: SERIF, weight: "400", w: w * 0.8 }); } },
  bulgari: { key: "bulgari", name: "BVLGARI", face: "#1c1c22", awning: "#111114", sign: (g, w, h) => { g.fillStyle = "#151518"; g.fillRect(0, 0, w, h); text(g, "BVLGARI", w / 2, h / 2 + 4, h * 0.5, "#f0ece2", { font: SERIF, weight: "400", w: w * 0.8, spacing: 14 }); } },
  fendi: { key: "fendi", name: "FENDI", face: "#c9a66b", awning: "#7a5a2c", sign: (g, w, h) => { g.fillStyle = "#e8d9b8"; g.fillRect(0, 0, w, h); text(g, "FENDI", w / 2, h / 2 + 6, h * 0.62, "#1a1a1c", { font: SANS, weight: "700", w: w * 0.6, spacing: 8 }); } },
  givenchy: { key: "givenchy", name: "GIVENCHY", face: "#f2f2f0", awning: "#1a1a1c", sign: (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); text(g, "GIVENCHY", w / 2, h / 2 + 4, h * 0.46, "#111", { font: SANS, weight: "700", w: w * 0.84, spacing: 8 }); } },
  gucci: { key: "gucci", name: "GUCCI", face: "#2a4a2c", awning: "#a8202a", sign: (g, w, h) => { g.fillStyle = "#1d3a22"; g.fillRect(0, 0, w, h); for (const [c, y] of [["#2a6a32", 0.04], ["#c8202c", 0.12], ["#2a6a32", 0.2]] as const) { g.fillStyle = c; g.fillRect(0, h * y, w, h * 0.06); g.fillRect(0, h * (0.74 + y * 0.5), w, h * 0.04); } text(g, "GUCCI", w / 2, h / 2 + 8, h * 0.44, "#e8cf8a", { font: SERIF, weight: "700", w: w * 0.6, spacing: 10 }); } },
  hermes: { key: "hermes", name: "HERMÈS", face: "#e8742c", awning: "#c85a1a", sign: (g, w, h) => { g.fillStyle = "#f07f2a"; g.fillRect(0, 0, w, h); text(g, "HERMÈS", w / 2, h * 0.44, h * 0.42, "#4a2410", { font: SERIF, weight: "700", w: w * 0.7, spacing: 6 }); text(g, "PARIS", w / 2, h * 0.8, h * 0.16, "#4a2410", { font: SERIF, weight: "400", spacing: 10 }); } },
  lvmh: { key: "lvmh", name: "LVMH", face: "#1c1c22", sign: (g, w, h) => { g.fillStyle = "#141418"; g.fillRect(0, 0, w, h); text(g, "LVMH", w / 2, h / 2 + 6, h * 0.62, "#e8cf8a", { font: SERIF, weight: "400", w: w * 0.7, spacing: 18 }); } },
};
export const brandSign = (k: string) => tex("sign_" + k, 1024, 256, (g) => BRANDS[k].sign(g, 1024, 256));

/** Haussmann upper facade: cream stone, rows of tall windows with iron balconies (lit or dark) */
export const facadeTex = (lit: number, key: string) => tex("fac_" + key, 512, 512, (g) => {
  g.fillStyle = "#d9ccb2"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) { g.fillStyle = "rgba(120,100,70,0.12)"; g.fillRect(0, y, 512, 2); }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = 34 + c * 122, y = 30 + r * 166, on = rnd() < lit;
    g.fillStyle = "#b9aa8c"; g.fillRect(x - 8, y - 10, 76, 132);
    g.fillStyle = on ? "#ffd58a" : "#2a3048"; g.fillRect(x, y, 60, 110);
    if (on) { g.fillStyle = "rgba(255,240,200,0.6)"; g.fillRect(x + 4, y + 4, 24, 102); }
    g.strokeStyle = "#e8dcc4"; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 30, y); g.lineTo(x + 30, y + 110); g.moveTo(x, y + 40); g.lineTo(x + 60, y + 40); g.stroke();
    // iron balcony
    g.strokeStyle = "#1c1c22"; g.lineWidth = 3; g.strokeRect(x - 10, y + 86, 80, 26);
    for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x - 10 + k * 10, y + 86); g.lineTo(x - 10 + k * 10, y + 112); g.stroke(); }
    g.beginPath(); for (let k = 0; k < 8; k++) g.arc(x - 5 + k * 10, y + 99, 4, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = "#c9bb9e"; g.fillRect(0, 0, 512, 10); g.fillRect(0, 168, 512, 8); g.fillRect(0, 334, 512, 8);
});
export const roofTex = () => tex("roof", 256, 256, (g) => { g.fillStyle = "#5e6878"; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 16) { g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x, 0, 3, 256); } }, [3, 1]);
export const cobbleTex = (key: string, base: string, rep: number) => tex("cob_" + key, 512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 40) {
    const ox = (y / 32) % 2 ? 20 : 0, c = new THREE.Color(base).multiplyScalar(0.82 + rnd() * 0.36);
    g.fillStyle = "#" + c.getHexString(); g.beginPath(); g.roundRect(x + ox + 2, y + 2, 36, 28, 8); g.fill();
  }
}, [rep, rep]);
export const brickTex = (key: string, base: string, rep: [number, number]) => tex("brk_" + key, 512, 512, (g) => {
  g.fillStyle = "#6a5a52"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 24) for (let x = 0; x < 512; x += 56) {
    const ox = (y / 24) % 2 ? 28 : 0, c = new THREE.Color(base).multiplyScalar(0.8 + rnd() * 0.35);
    g.fillStyle = "#" + c.getHexString(); g.fillRect(x + ox + 2, y + 2, 52, 20);
  }
}, rep);
/** street-sign style plate */
export const plate = (key: string, s: string, bg: string, fg: string, o: { w?: number; h?: number; border?: string; font?: string; sub?: string } = {}) => tex("pl_" + key, o.w ?? 1024, o.h ?? 256, (g) => {
  const w = o.w ?? 1024, h = o.h ?? 256; g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = h * 0.07; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); }
  text(g, s, w / 2, o.sub ? h * 0.42 : h / 2 + 4, h * (o.sub ? 0.4 : 0.52), fg, { font: o.font ?? SANS, w: w * 0.86 });
  if (o.sub) text(g, o.sub, w / 2, h * 0.78, h * 0.2, fg, { font: o.font ?? SANS, w: w * 0.86, weight: "400" });
});

// ---- world map (equirectangular, simplified continents) ----
const CONT: [number, number][][] = [
  [[-168, 66], [-140, 70], [-95, 72], [-80, 64], [-60, 58], [-55, 50], [-66, 44], [-76, 35], [-81, 25], [-97, 26], [-105, 20], [-95, 16], [-83, 9], [-78, 8], [-88, 15], [-106, 23], [-117, 32], [-124, 40], [-124, 48], [-135, 58], [-152, 60], [-165, 62]],
  [[-80, 10], [-72, 12], [-60, 10], [-50, 0], [-35, -6], [-40, -22], [-48, -27], [-58, -38], [-65, -55], [-72, -50], [-73, -35], [-71, -18], [-80, -5]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 57], [5, 62], [14, 68], [25, 71], [40, 68], [60, 70], [80, 73], [110, 76], [140, 72], [170, 68], [178, 64], [160, 58], [142, 52], [135, 43], [128, 38], [121, 31], [120, 23], [108, 21], [105, 10], [100, 14], [98, 8], [92, 22], [80, 15], [77, 8], [72, 20], [66, 25], [57, 25], [56, 27], [50, 30], [48, 28], [52, 24], [59, 22], [55, 17], [44, 12], [39, 20], [34, 28], [36, 36], [27, 37], [26, 41], [23, 37], [16, 40], [12, 44], [8, 44], [3, 43], [-1, 37]],
  [[-17, 21], [-6, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 11], [40, -15], [35, -24], [20, -35], [15, -27], [12, -6], [9, 4], [-8, 4], [-17, 14]],
  [[114, -22], [122, -18], [131, -12], [137, -12], [142, -11], [146, -19], [153, -26], [151, -34], [144, -38], [135, -35], [128, -32], [116, -35], [114, -26]],
  [[-5, 50], [-3, 55], [-6, 58], [-2, 58.6], [0, 53], [1.5, 51]],
  [[130, 31], [134, 34], [140, 36], [142, 40], [141, 45], [139, 41], [136, 36], [131, 33]],
];
export const LONLAT = (lon: number, lat: number, W: number, H: number): [number, number] => [(lon / 180) * (W / 2), (-lat / 90) * (H / 2)];
export const mapTex = () => tex("worldmap", 2048, 1024, (g) => {
  const grd = g.createLinearGradient(0, 0, 0, 1024); grd.addColorStop(0, "#1a3a5a"); grd.addColorStop(1, "#12304e"); g.fillStyle = grd; g.fillRect(0, 0, 2048, 1024);
  g.strokeStyle = "rgba(255,255,255,0.06)"; g.lineWidth = 2; for (let x = 0; x < 2048; x += 2048 / 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); } for (let y = 0; y < 1024; y += 1024 / 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); }
  for (const poly of CONT) {
    g.beginPath(); poly.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * 2048, y = (90 - la) / 180 * 1024; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
    g.fillStyle = "#d8c89a"; g.fill(); g.strokeStyle = "#8a7a52"; g.lineWidth = 5; g.stroke();
  }
});

export const paperTex = () => tex("paper", 1024, 1400, (g) => {
  g.fillStyle = "#f1ecdd"; g.fillRect(0, 0, 1024, 1400);
  text(g, "LE JOURNAL DE PARIS", 512, 80, 64, "#1d1d24", { font: SERIF, w: 900 });
  g.fillStyle = "#1d1d24"; g.fillRect(40, 130, 944, 8); g.fillRect(40, 146, 944, 3);
  text(g, "GET LOST,", 512, 250, 130, "#1d1d24", { font: SERIF, w: 920, weight: "800" });
  text(g, "RICH IDIOT!", 512, 390, 130, "#c8201c", { font: SERIF, w: 920, weight: "800" });
  // photo block (the face is a 3D head in front of it)
  g.fillStyle = "#cfc8b4"; g.fillRect(170, 470, 684, 560); g.strokeStyle = "#1d1d24"; g.lineWidth = 6; g.strokeRect(170, 470, 684, 560);
  for (let c = 0; c < 3; c++) for (let l = 0; l < 9; l++) { g.fillStyle = "rgba(40,40,50,0.35)"; g.fillRect(70 + c * 300, 1080 + l * 30, 250 - (l % 4 === 3 ? 90 : rnd() * 40), 10); }
  text(g, "subscribe", 930, 1370, 18, "rgba(40,40,50,0.45)", { weight: "400" });
});

export const tagTex = (key: string, s: string, bg = "#f4efe2", fg = "#1a1a1c") => tex("tag_" + key, 512, 256, (g) => {
  g.fillStyle = bg; g.beginPath(); g.moveTo(60, 0); g.lineTo(512, 0); g.lineTo(512, 256); g.lineTo(60, 256); g.lineTo(0, 128); g.closePath(); g.fill();
  g.fillStyle = "#555"; g.beginPath(); g.arc(50, 128, 14, 0, Math.PI * 2); g.fill();
  text(g, s, 290, 134, 120, fg, { font: SERIF, weight: "800", w: 400 });
});
export const chartTex = (k: number) => {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 640; const g = cv.getContext("2d")!;
  g.fillStyle = "#0c1018"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 2; for (let y = 80; y < 640; y += 80) { g.beginPath(); g.moveTo(40, y); g.lineTo(1000, y); g.stroke(); }
  text(g, "LVMH", 140, 50, 48, "#e8cf8a", { font: SERIF });
  const pts: [number, number][] = []; for (let i = 0; i <= 60; i++) { const x = 60 + i * 15, up = i < 24 ? i / 24 : 1 - (i - 24) / 36 * 1.15; pts.push([x, 520 - up * 380 + Math.sin(i * 1.7) * 14]); }
  const n = Math.max(2, Math.floor(pts.length * k)); g.lineWidth = 10; g.lineJoin = "round";
  g.strokeStyle = "#2ad07a"; g.beginPath(); pts.slice(0, Math.min(n, 25)).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  if (n > 24) { g.strokeStyle = "#ff3b3b"; g.beginPath(); pts.slice(24, n).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); const [lx, ly] = pts[n - 1]; g.fillStyle = "#ff3b3b"; g.beginPath(); g.moveTo(lx - 26, ly - 20); g.lineTo(lx + 22, ly + 26); g.lineTo(lx - 30, ly + 30); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
