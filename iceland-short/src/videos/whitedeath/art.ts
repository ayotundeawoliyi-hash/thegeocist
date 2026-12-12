// Painted canvases for the Iceland short: pitch stripes, crowds in the stands (arms down / up), ad boards, goal net,
// ball, national flags, the scoreboard face, clinic tiles and floor, the press-room backdrop, stage bulbs, office
// windows for the city, mountains, the village screen (a match on TV), the newspaper front page and wall pictures.
// Everything is text-free (no captions or labels): the scoreboard shows flags and digits only.
import * as THREE from "three";
import { ctex, rng } from "./paint";
import { Pen, INK, bodyFront, Outfit, SKIN } from "./toon";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const rr = (g: G, x: number, y: number, w: number, h: number, k: number) => {
  g.beginPath(); g.moveTo(x + k, y); g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k); g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k); g.closePath();
};

/** mowed pitch: 1024 px = 10.5 m, two stripes along z, soft blotches and fine tufts */
export const pitchHD = () => ctex("pitchHDreal", 2048, 2048, (g, r) => {
  // a real mown pitch: natural muted greens, two subtle mowing bands, dense fine blades, clover / wear mottling
  g.fillStyle = "#4b8536"; g.fillRect(0, 0, 2048, 1024);
  g.fillStyle = "#42792f"; g.fillRect(0, 1024, 2048, 1024);
  for (let i = 0; i < 90; i++) {
    const x = r() * 2048, y = r() * 2048, rad = U(r, 60, 260);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const c = r() < 0.5 ? "120,160,70" : "52,96,36";
    gr.addColorStop(0, `rgba(${c},0.14)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineCap = "round";
  for (let i = 0; i < 52000; i++) {
    const x = r() * 2048, y = r() * 2048, h = U(r, 3, 8), k = r();
    g.lineWidth = U(r, 0.8, 1.8);
    g.strokeStyle = k < 0.33 ? "rgba(150,195,95,0.32)" : k < 0.66 ? "rgba(38,84,28,0.32)" : "rgba(98,150,64,0.28)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -1.6, 1.6), y - h); g.stroke();
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(20,40,10,0.08)"; g.fillRect(r() * 2048, r() * 2048, 2, 2); }
});

/** generic grass/turf for the village (paint.ts grassHD is used too); dirt path */
export const dirtHD = () => ctex("dirtHD", 512, 512, (g, r) => {
  g.fillStyle = "#b99a72"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? "rgba(140,112,80,0.4)" : "rgba(220,200,165,0.4)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, U(r, 3, 9), U(r, 2, 6), r() * 3, 0, TAU); g.fill(); }
});

// ---------------- crowds ----------------
export type CrowdKind = "mix" | "ice" | "eng" | "fra";
const PAL: Record<CrowdKind, string[]> = {
  mix: ["#3f6fb5", "#d23b3b", "#f4f1ea", "#f2c230", "#2f8a4f", "#7b5ac9", "#f08a2c", "#2f5f6a"],
  ice: ["#2f62c9", "#2f62c9", "#2f62c9", "#f4f1ea", "#d8343b", "#2a4fa8"],
  eng: ["#f4f1ea", "#f4f1ea", "#d8343b", "#f4f1ea", "#1f2a55"],
  fra: ["#1d2d6b", "#f4f1ea", "#d8343b", "#1d2d6b"],
};
const SKINS = ["#ffe2c2", "#f5c9a0", "#ecd0b6", "#c99067", "#ffd8b8"];
const HAIR = ["#5a3b2a", "#2a201a", "#c98a3a", "#e8c36a", "#8a5a3c", "#3a2a20"];
/** 2048 x 1024 px = 12 m along the stand x 6 m up the slope (7 rows); up = arms in the air */
export const crowdHD = (kind: CrowdKind, up: boolean) => ctex(`crowd_${kind}_${up ? 1 : 0}`, 2048, 1024, (g, r) => {
  const pal = PAL[kind], rows = 7, rowH = 1024 / rows, per = 14, colW = 2048 / per;
  g.fillStyle = "#3a3f5c"; g.fillRect(0, 0, 2048, 1024);
  for (let row = 0; row < rows; row++) {
    const y0 = row * rowH;
    // seat row step: a lighter tread and a dark riser
    g.fillStyle = "#4a5070"; g.fillRect(0, y0 + rowH * 0.78, 2048, rowH * 0.22);
    g.fillStyle = "#2a2e45"; g.fillRect(0, y0 + rowH * 0.74, 2048, 6);
    for (let k = 0; k < per; k++) {
      if (r() < 0.06) continue;
      const cx = (k + 0.5) * colW + U(r, -18, 18), by = y0 + rowH * 0.8, col = pal[Math.floor(r() * pal.length)];
      const skin = SKINS[Math.floor(r() * SKINS.length)], hair = HAIR[Math.floor(r() * HAIR.length)];
      const bw = U(r, 46, 58), bh = rowH * 0.42, hr = U(r, 22, 27), hy = by - bh - hr * 0.8;
      const armsUp = up ? r() < 0.92 : r() < 0.08;
      g.lineWidth = 5; g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round";
      if (armsUp) for (const s of [-1, 1]) {
        const ex = cx + s * (bw * 0.55 + 10), ey = by - bh - 20, hx = cx + s * (bw * 0.5 + U(r, 4, 22)), hyy = hy - hr - U(r, 18, 34);
        g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.moveTo(cx + s * bw * 0.4, by - bh + 10); g.quadraticCurveTo(ex, ey, hx, hyy); g.stroke();
        g.strokeStyle = col; g.lineWidth = 9; g.beginPath(); g.moveTo(cx + s * bw * 0.4, by - bh + 10); g.quadraticCurveTo(ex, ey, hx, hyy); g.stroke();
        g.fillStyle = INK; g.beginPath(); g.arc(hx, hyy, 9, 0, TAU); g.fill();
      }
      // body
      rr(g, cx - bw / 2, by - bh, bw, bh + 8, 20); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
      if (kind === "ice" && r() < 0.35) { g.fillStyle = "#d8343b"; g.fillRect(cx - bw / 2 + 6, by - bh + 16, bw - 12, 7); }
      if (r() < 0.25) { g.fillStyle = r() < 0.5 ? "#d8343b" : "#f4f1ea"; rr(g, cx - bw * 0.4, by - bh - 4, bw * 0.8, 14, 6); g.fill(); g.lineWidth = 3; g.stroke(); } // scarf
      // head
      g.beginPath(); g.ellipse(cx, hy, hr, hr * 0.96, 0, 0, TAU); g.fillStyle = skin; g.fill(); g.lineWidth = 5; g.stroke();
      const hat = r();
      if (kind === "ice" && hat < 0.22) { // viking helmet
        g.fillStyle = "#f3e6c4";
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * hr * 0.7, hy - hr * 0.5); g.quadraticCurveTo(cx + s * hr * 1.6, hy - hr * 0.9, cx + s * hr * 1.4, hy - hr * 1.8); g.quadraticCurveTo(cx + s * hr * 1.2, hy - hr * 1.1, cx + s * hr * 0.4, hy - hr * 0.8); g.closePath(); g.fill(); g.lineWidth = 3.5; g.stroke(); }
        g.beginPath(); g.ellipse(cx, hy - hr * 0.25, hr * 1.04, hr * 0.8, 0, Math.PI, TAU); g.fillStyle = "#9aa3ad"; g.fill(); g.lineWidth = 4; g.stroke();
      } else if (hat < 0.55) {
        g.beginPath(); g.ellipse(cx, hy - hr * 0.3, hr * 1.02, hr * 0.75, 0, Math.PI, TAU); g.fillStyle = hair; g.fill(); g.lineWidth = 4; g.stroke();
      } else if (hat < 0.7) {
        g.beginPath(); g.ellipse(cx, hy - hr * 0.3, hr * 1.04, hr * 0.8, 0, Math.PI, TAU); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.stroke();
      }
      // face: two dots + a mouth (open when the arms are up)
      g.fillStyle = INK;
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * hr * 0.3, hy + 1, 3, 4.2, 0, 0, TAU); g.fill(); }
      if (armsUp || r() < 0.3) { g.beginPath(); g.ellipse(cx, hy + hr * 0.45, 6, 7, 0, 0, TAU); g.fillStyle = "#5a1e28"; g.fill(); }
      else { g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 6, hy + hr * 0.42); g.lineTo(cx + 6, hy + hr * 0.42); g.stroke(); }
    }
  }
});

/** advertising boards: abstract colour blocks and swooshes, no words */
export const adHD = () => ctex("adHD", 2048, 128, (g, r) => {
  const cols = ["#2f62c9", "#f2c230", "#d23b3b", "#2f8a4f", "#f4f1ea", "#1d2d6b", "#f08a2c"];
  let x = 0;
  while (x < 2048) {
    const w = U(r, 260, 420), c = cols[Math.floor(r() * cols.length)], c2 = cols[Math.floor(r() * cols.length)];
    g.fillStyle = c; g.fillRect(x, 0, w, 128);
    g.fillStyle = c2; g.beginPath(); g.ellipse(x + w * 0.5, 64, w * 0.3, 30, 0, 0, TAU); g.fill();
    g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.moveTo(x + w * 0.2, 90); g.quadraticCurveTo(x + w * 0.5, 20, x + w * 0.85, 70); g.lineTo(x + w * 0.85, 82); g.quadraticCurveTo(x + w * 0.5, 40, x + w * 0.2, 90); g.fill();
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x + w - 4, 0, 4, 128);
    x += w;
  }
});

/** goal net: white diamond mesh on transparent (alpha-tested), 512 px = 1.2 m */
export const netTex = () => {
  const t = ctex("net", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512); g.strokeStyle = "rgba(245,245,245,1)"; g.lineWidth = 7;
    for (let i = -8; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 512, 512); g.stroke(); g.beginPath(); g.moveTo(i * 64, 512); g.lineTo(i * 64 + 512, 0); g.stroke(); }
  });
  return t;
};

/** football: white with dark patches, on an equirect canvas */
export const ballTex = () => ctex("ball", 512, 256, (g) => {
  g.fillStyle = "#f7f7f2"; g.fillRect(0, 0, 512, 256);
  const pts: [number, number][] = [[0, 0], [72, 36], [144, 0], [216, 36], [288, 0], [360, 36], [432, 0], [0, 72], [144, 72], [288, 72], [432, 72], [72, -36], [216, -36], [360, -36]];
  g.fillStyle = "#20222b";
  for (const [lon, lat] of pts) {
    const x = (lon / 360) * 512, y = 128 - (lat / 90) * 128, sx = 30 / Math.max(0.35, Math.cos((lat * Math.PI) / 180));
    for (const ox of [-512, 0, 512]) {
      g.beginPath();
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - Math.PI / 2; g.lineTo(x + ox + Math.cos(a) * sx, y + Math.sin(a) * 30); }
      g.closePath(); g.fill();
    }
  }
  g.fillRect(0, 0, 512, 14); g.fillRect(0, 242, 512, 14);
});

// ---------------- flags ----------------
export type FlagCode = "ISL" | "ENG" | "POR" | "HUN" | "AUT" | "FRA" | "RSA" | "ESP" | "NED" | "BRA" | "GER" | "JPN" | "URU" | "MEX" | "UKR" | "TUR" | "UDI" | "FIN" | "URS";
export const drawFlag = (g: G, code: FlagCode, x: number, y: number, w: number, h: number) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const band = (c: string, a: number, b: number, vertical = false) => { g.fillStyle = c; if (vertical) g.fillRect(x + a * w, y, (b - a) * w, h); else g.fillRect(x, y + a * h, w, (b - a) * h); };
  if (code === "ISL") {
    band("#02529c", 0, 1);
    g.fillStyle = "#ffffff"; g.fillRect(x + w * 0.28, y, w * 0.16, h); g.fillRect(x, y + h * 0.39, w, h * 0.22);
    g.fillStyle = "#dc1e35"; g.fillRect(x + w * 0.31, y, w * 0.1, h); g.fillRect(x, y + h * 0.44, w, h * 0.12);
  } else if (code === "ENG") {
    band("#ffffff", 0, 1); g.fillStyle = "#ce1124"; g.fillRect(x + w * 0.44, y, w * 0.12, h); g.fillRect(x, y + h * 0.4, w, h * 0.2);
  } else if (code === "POR") {
    band("#046a38", 0, 0.4, true); band("#da291c", 0.4, 1, true);
    g.fillStyle = "#ffe900"; g.beginPath(); g.arc(x + 0.4 * w, y + 0.5 * h, h * 0.22, 0, TAU); g.fill();
    g.fillStyle = "#ffffff"; g.fillRect(x + 0.4 * w - h * 0.1, y + 0.5 * h - h * 0.12, h * 0.2, h * 0.24);
    g.fillStyle = "#da291c"; g.fillRect(x + 0.4 * w - h * 0.07, y + 0.5 * h - h * 0.09, h * 0.14, h * 0.18);
  } else if (code === "HUN") {
    band("#ce2939", 0, 1 / 3); band("#ffffff", 1 / 3, 2 / 3); band("#477050", 2 / 3, 1);
  } else if (code === "AUT") {
    band("#ed2939", 0, 1 / 3); band("#ffffff", 1 / 3, 2 / 3); band("#ed2939", 2 / 3, 1);
  } else if (code === "RSA") {
    band("#e03c31", 0, 0.5); band("#001489", 0.5, 1);
    const Y = (col: string, lw: number) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "butt"; g.lineJoin = "miter"; g.beginPath(); g.moveTo(x - 2, y - 2); g.lineTo(x + w * 0.42, y + h / 2); g.lineTo(x + w + 2, y + h / 2); g.moveTo(x - 2, y + h + 2); g.lineTo(x + w * 0.42, y + h / 2); g.stroke(); };
    Y("#ffffff", h * 0.34); Y("#007749", h * 0.2);
    g.fillStyle = "#ffb81c"; g.beginPath(); g.moveTo(x, y + h * 0.1); g.lineTo(x + w * 0.34, y + h / 2); g.lineTo(x, y + h * 0.9); g.closePath(); g.fill();
    g.fillStyle = "#000000"; g.beginPath(); g.moveTo(x, y + h * 0.2); g.lineTo(x + w * 0.25, y + h / 2); g.lineTo(x, y + h * 0.8); g.closePath(); g.fill();
  } else if (code === "ESP") {
    band("#aa151b", 0, 0.25); band("#f1bf00", 0.25, 0.75); band("#aa151b", 0.75, 1);
    g.fillStyle = "#aa151b"; rr(g, x + w * 0.24, y + h * 0.36, w * 0.1, h * 0.26, 3); g.fill();
    g.fillStyle = "#c8a74a"; g.fillRect(x + w * 0.22, y + h * 0.33, w * 0.14, h * 0.04);
  } else if (code === "NED") {
    band("#ae1c28", 0, 1 / 3); band("#ffffff", 1 / 3, 2 / 3); band("#21468b", 2 / 3, 1);
  } else if (code === "GER") {
    band("#000000", 0, 1 / 3); band("#dd0000", 1 / 3, 2 / 3); band("#ffce00", 2 / 3, 1);
  } else if (code === "JPN") {
    band("#ffffff", 0, 1); g.fillStyle = "#bc002d"; g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.3, 0, TAU); g.fill();
  } else if (code === "BRA") {
    band("#009c3b", 0, 1);
    g.fillStyle = "#ffdf00"; g.beginPath(); g.moveTo(x + w * 0.08, y + h / 2); g.lineTo(x + w / 2, y + h * 0.1); g.lineTo(x + w * 0.92, y + h / 2); g.lineTo(x + w / 2, y + h * 0.9); g.closePath(); g.fill();
    g.fillStyle = "#002776"; g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.24, 0, TAU); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = h * 0.04; g.beginPath(); g.arc(x + w / 2 + h * 0.1, y + h * 0.95, h * 0.5, Math.PI * 1.22, Math.PI * 1.62); g.stroke();
  } else if (code === "URU") {
    band("#ffffff", 0, 1); for (let i = 0; i < 4; i++) band("#0038a8", (2 * i + 1) / 9, (2 * i + 2) / 9);
    g.fillStyle = "#ffffff"; g.fillRect(x, y, w * 0.38, h * 5 / 9);
    g.fillStyle = "#fcd116"; g.beginPath(); g.arc(x + w * 0.19, y + h * 0.27, h * 0.14, 0, TAU); g.fill();
  } else if (code === "UKR") {
    band("#0057b7", 0, 0.5); band("#ffd700", 0.5, 1);
  } else if (code === "TUR") {
    band("#ffffff", 0, 1); for (let i = 0; i < 4; i++) band("#16161c", (2 * i + 0.5) / 8, (2 * i + 1.5) / 8, true);
  } else if (code === "UDI") {
    band("#16161c", 0, 1); for (let i = 0; i < 4; i++) band("#ffffff", (2 * i + 0.5) / 8, (2 * i + 1.5) / 8, true);
  } else if (code === "FIN") { // white, blue Nordic cross (18:11)
    band("#ffffff", 0, 1); g.fillStyle = "#002f6c"; g.fillRect(x + w * (5 / 18), y, w * (3 / 18), h); g.fillRect(x, y + h * (4 / 11), w, h * (3 / 11));
  } else if (code === "URS") { // Soviet flag: red, gold hammer and sickle, gold-bordered star in the upper hoist
    band("#cc0000", 0, 1);
    const k = h, cx = x + 0.17 * k, cy = y + 0.33 * k, gold = "#ffd700";
    // star (gold outline only)
    const sr = 0.075 * k, scx = x + 0.2 * k, scy = y + 0.12 * k;
    g.strokeStyle = gold; g.lineWidth = 0.012 * k; g.lineJoin = "miter"; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? sr * 0.38 : sr; g.lineTo(scx + Math.cos(a) * r, scy + Math.sin(a) * r); }
    g.closePath(); g.stroke();
    g.fillStyle = gold; g.strokeStyle = gold;
    // sickle: a thick crescent blade opening to the upper right, with a short handle at the lower left
    g.save(); g.translate(cx + 0.01 * k, cy); g.rotate(-0.25);
    g.beginPath(); g.arc(0, 0, 0.12 * k, Math.PI * 0.55, Math.PI * 1.95, false); g.arc(0.025 * k, -0.012 * k, 0.093 * k, Math.PI * 1.9, Math.PI * 0.62, true); g.closePath(); g.fill();
    g.restore();
    g.lineCap = "round"; g.lineWidth = 0.035 * k; g.beginPath(); g.moveTo(cx - 0.085 * k, cy + 0.07 * k); g.lineTo(cx - 0.13 * k, cy + 0.12 * k); g.stroke();
    // hammer: handle from lower right to upper left, head across the top
    g.save(); g.translate(cx, cy); g.rotate(-Math.PI / 4);
    g.fillRect(-0.016 * k, -0.11 * k, 0.032 * k, 0.24 * k);
    g.fillRect(-0.065 * k, -0.135 * k, 0.11 * k, 0.05 * k);
    g.restore();
  } else if (code === "MEX") {
    band("#006847", 0, 1 / 3, true); band("#ffffff", 1 / 3, 2 / 3, true); band("#ce1126", 2 / 3, 1, true);
    g.fillStyle = "#8a5a34"; g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.12, 0, TAU); g.fill();
  } else {
    band("#002654", 0, 1 / 3, true); band("#ffffff", 1 / 3, 2 / 3, true); band("#ed2939", 2 / 3, 1, true);
  }
  g.restore();
};
export const flagTex = (code: FlagCode) => ctex("flagHQ" + code, 720, 480, (g) => {
  drawFlag(g, code, 0, 0, 720, 480);
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let y = 0; y < 480; y += 4) g.fillRect(0, y, 720, 1); // fabric weave
  g.fillStyle = "rgba(0,0,0,0.05)"; for (let x = 0; x < 720; x += 4) g.fillRect(x, 0, 1, 480);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 0, 14, 480); // hem at the hoist
});

// ---------------- scoreboard ----------------
/** seven-segment digit (no lettering anywhere on the board) */
const SEG: Record<number, string> = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
const digit = (g: G, n: number, x: number, y: number, w: number, h: number, col: string) => {
  const t = w * 0.2, on = SEG[n] ?? "";
  const seg: Record<string, [number, number, number, number]> = {
    a: [x + t, y, w - 2 * t, t], b: [x + w - t, y + t, t, h / 2 - 1.5 * t], c: [x + w - t, y + h / 2 + 0.5 * t, t, h / 2 - 1.5 * t],
    d: [x + t, y + h - t, w - 2 * t, t], e: [x, y + h / 2 + 0.5 * t, t, h / 2 - 1.5 * t], f: [x, y + t, t, h / 2 - 1.5 * t], g: [x + t, y + h / 2 - t / 2, w - 2 * t, t],
  };
  for (const k of "abcdefg") { const [a, b, c, d] = seg[k]; g.fillStyle = on.includes(k) ? col : "rgba(255,255,255,0.05)"; rr(g, a, b, c, d, t * 0.4); g.fill(); }
};
/** 1024 x 512: flag | digit : digit | flag (+ a match clock at 90+ when asked) */
export const drawBoard = (g: G, a: FlagCode, b: FlagCode, sa: number, sb: number, clock = false, flash = 0) => {
  g.fillStyle = "#10131f"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#1a1f33"; for (let y = 0; y < 512; y += 8) g.fillRect(0, y, 1024, 3); // LED rows
  drawFlag(g, a, 50, 150, 230, 154); drawFlag(g, b, 744, 150, 230, 154);
  g.strokeStyle = "#f4f1ea"; g.lineWidth = 6; g.strokeRect(50, 150, 230, 154); g.strokeRect(744, 150, 230, 154);
  const col = flash > 0 ? `rgb(255,${Math.round(236 + 19 * flash)},${Math.round(150 + 105 * flash)})` : "#ffe27a";
  digit(g, sa, 330, 110, 130, 250, col); digit(g, sb, 564, 110, 130, 250, col);
  g.fillStyle = col; g.beginPath(); g.arc(512, 190, 16, 0, TAU); g.fill(); g.beginPath(); g.arc(512, 290, 16, 0, TAU); g.fill();
  if (clock) { // little clock face with the hand at the top + "90" in segments
    g.strokeStyle = "#7fd6ff"; g.lineWidth = 8; g.beginPath(); g.arc(430, 440, 34, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(430, 440); g.lineTo(430, 414); g.moveTo(430, 440); g.lineTo(450, 446); g.stroke();
    digit(g, 9, 500, 405, 44, 72, "#7fd6ff"); digit(g, 0, 556, 405, 44, 72, "#7fd6ff");
    g.fillStyle = "#7fd6ff"; g.fillRect(616, 434, 26, 9); g.fillRect(625, 425, 9, 26);
  }
};

// ---------------- interiors ----------------
/** clinic wall: pale mint tiles, 1024 px = 2 m */
export const tileHD = (key = "tileHD", base = "#cfe9e2", grout = "#9fbfb8") => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = grout; g.fillRect(0, 0, 1024, 1024);
  const n = 10, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const c = new THREE.Color(base).offsetHSL(0, 0, U(r, -0.03, 0.03));
    g.fillStyle = "#" + c.getHexString(); rr(g, i * s + 3, j * s + 3, s - 6, s - 6, 6); g.fill();
    g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(i * s + 10, j * s + 10, s * 0.3, 5);
  }
});
export const floorHD = () => ctex("floorHD", 1024, 1024, (g, r) => {
  const n = 4, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = (i + j) % 2 ? "#e9e2d2" : "#c9d4dc"; g.fillRect(i * s, j * s, s, s);
    for (let k = 0; k < 30; k++) { g.fillStyle = "rgba(120,110,100,0.06)"; g.beginPath(); g.arc(i * s + r() * s, j * s + r() * s, U(r, 4, 16), 0, TAU); g.fill(); }
  }
  g.strokeStyle = "rgba(90,90,100,0.35)"; g.lineWidth = 3;
  for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k * s); g.lineTo(1024, k * s); g.stroke(); }
});
/** wooden floor for the press room / stage wings */
export const boardsHD = (key: string, base: string) => ctex(key, 1024, 1024, (g, r) => {
  for (let i = 0; i < 8; i++) {
    const c = new THREE.Color(base).offsetHSL(U(r, -0.01, 0.01), 0, U(r, -0.04, 0.04));
    g.fillStyle = "#" + c.getHexString(); g.fillRect(0, i * 128, 1024, 128);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, i * 128, 1024, 4);
    const x = U(r, 100, 900); g.fillRect(x, i * 128, 4, 128);
  }
});
/** press-room backdrop: navy panels with a repeated abstract badge (circle + chevron), no lettering */
export const backdropHD = () => ctex("backdropHD", 1024, 1024, (g) => {
  g.fillStyle = "#24356e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 256 + 128 + (j % 2) * 0, y = j * 256 + 128;
    g.fillStyle = j % 2 === i % 2 ? "#e8e4da" : "#c8323a";
    g.beginPath(); g.arc(x, y, 46, 0, TAU); g.fill();
    g.fillStyle = "#24356e"; g.beginPath(); g.moveTo(x - 26, y + 10); g.lineTo(x, y - 18); g.lineTo(x + 26, y + 10); g.lineTo(x + 26, y + 22); g.lineTo(x, y - 4); g.lineTo(x - 26, y + 22); g.closePath(); g.fill();
  }
});
/** tablecloth */
export const clothHD = () => ctex("clothHD", 512, 256, (g) => {
  g.fillStyle = "#2c3f7c"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 20, 256);
  g.fillStyle = "#c8323a"; g.fillRect(0, 26, 512, 14);
});
/** stage floor: dark glossy panels with light seams */
export const stageFloorHD = () => ctex("stageFloorHD", 1024, 1024, (g) => {
  g.fillStyle = "#1c1a33"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const k = (i * 7 + j * 3) % 5;
    g.fillStyle = ["#2a2550", "#231f45", "#30295a", "#1f1c3e", "#3a2f6a"][k]; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
  }
  g.fillStyle = "rgba(255,210,255,0.25)"; for (let i = 0; i <= 8; i++) { g.fillRect(i * 128 - 1, 0, 2, 1024); g.fillRect(0, i * 128 - 1, 1024, 2); }
});

// ---------------- city ----------------
/** office tower facade: 512 px = 12 m wide x 24 m tall (6 floors x 4 bays per tile) */
export const officeHD = (key: string, wall: string, glass: string) => ctex(key, 512, 1024, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 512, 1024);
  for (let fl = 0; fl < 8; fl++) for (let b = 0; b < 4; b++) {
    const x = b * 128 + 16, y = fl * 128 + 22, lit = r() < 0.25;
    g.fillStyle = lit ? "#ffe9a8" : glass; g.fillRect(x, y, 96, 84);
    g.fillStyle = "rgba(255,255,255,0.3)"; g.beginPath(); g.moveTo(x + 10, y + 84); g.lineTo(x + 40, y); g.lineTo(x + 56, y); g.lineTo(x + 26, y + 84); g.fill();
  }
});

// ---------------- village ----------------
/** mountain skin by height (v = 0 foot .. 1 summit): green slopes, brown scree, grey rock, snow cap */
export const mountainHD = () => ctex("mountainHD", 1024, 1024, (g, r) => {
  // u = around the mountain (lit side toward u .25, shade toward u .75), v = foot .. summit
  const gr = g.createLinearGradient(0, 1024, 0, 0);
  gr.addColorStop(0, "#6aa84c"); gr.addColorStop(0.3, "#76a04e"); gr.addColorStop(0.45, "#958462"); gr.addColorStop(0.6, "#9c9792");
  gr.addColorStop(0.68, "#b4b2b6"); gr.addColorStop(0.72, "#f6f8fc"); gr.addColorStop(1, "#ffffff");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const y = U(r, 160, 800), x = r() * 1024;
    g.fillStyle = y < 290 ? "rgba(255,255,255,0.6)" : y < 520 ? "rgba(90,80,70,0.14)" : "rgba(40,90,30,0.12)";
    g.beginPath(); g.ellipse(x, y, U(r, 10, 34), U(r, 30, 90), 0, 0, TAU); g.fill();
  }
  // baked light: blue-violet shade on the far half, a soft warm lift on the near half
  for (let x = 0; x < 1024; x += 4) {
    const k = Math.sin((x / 1024) * TAU);
    g.fillStyle = k < 0 ? `rgba(60,70,140,${(-k * 0.38).toFixed(3)})` : `rgba(255,240,210,${(k * 0.12).toFixed(3)})`;
    g.fillRect(x, 0, 4, 1024);
  }
});

/** 360-degree mountain panorama for the village (4096 x 512 = the full circle x 520 m): two hazy far ranges with
 *  snow caps and a green near ridge; transparent above the ridges */
export const panoramaHD = () => {
  const t = ctex("panoramaHD", 4096, 512, (g, r) => {
    g.clearRect(0, 0, 4096, 512);
    const ridge = (base: number, amp: number, seeds: number[], x: number) =>
      base - amp * (0.55 * Math.abs(Math.sin(x * seeds[0] + seeds[1])) + 0.3 * Math.abs(Math.sin(x * seeds[2] + 1.3)) + 0.15 * Math.sin(x * seeds[3]));
    const layer = (base: number, amp: number, seeds: number[], body: string, shade: string, snow: string | null, snowAt: number) => {
      const ys: number[] = [];
      for (let x = 0; x <= 4096; x += 8) ys.push(ridge(base, amp, seeds, (x / 4096) * Math.PI * 2));
      const path = () => { g.beginPath(); g.moveTo(0, 512); ys.forEach((y, k) => g.lineTo(k * 8, y)); g.lineTo(4096, 512); g.closePath(); };
      path(); g.fillStyle = body; g.fill();
      g.save(); path(); g.clip();
      for (let k = 0; k < ys.length - 1; k++) { // shade the slopes that fall to the right
        if (ys[k + 1] > ys[k]) { g.fillStyle = shade; g.fillRect(k * 8, ys[k], 8, 512); }
      }
      if (snow) { g.fillStyle = snow; ys.forEach((y, k) => { if (y < snowAt) { g.fillRect(k * 8, y, 8, (snowAt - y) * 0.6 + 4); } }); }
      g.restore();
      g.strokeStyle = "rgba(40,40,70,0.35)"; g.lineWidth = 3; g.beginPath(); ys.forEach((y, k) => (k ? g.lineTo(k * 8, y) : g.moveTo(0, y))); g.stroke();
    };
    layer(330, 230, [3, 0.4, 7, 13], "#a9b6cf", "rgba(80,90,140,0.25)", "#f4f6fb", 210);
    layer(400, 170, [5, 1.7, 11, 17], "#8a9aa8", "rgba(60,70,120,0.28)", "#eef2f8", 290);
    layer(470, 70, [9, 2.3, 19, 23], "#6f9e55", "rgba(30,70,40,0.25)", null, 0);
    void r;
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(-1, 1); t.needsUpdate = true; // BackSide view: mirror so it reads left-to-right
  return t;
};

/** the village big screen: the England match on TV (pitch, tiny players, the ball) */
export const tvMatch = () => ctex("tvMatch", 1024, 576, (g, r) => {
  g.fillStyle = "#4ea338"; g.fillRect(0, 0, 1024, 576);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#469a32" : "#55ab3e"; g.fillRect(i * 128, 0, 128, 576); }
  g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 6;
  g.strokeRect(30, 40, 964, 500); g.beginPath(); g.moveTo(512, 40); g.lineTo(512, 540); g.stroke();
  g.beginPath(); g.arc(512, 290, 70, 0, TAU); g.stroke(); g.strokeRect(30, 180, 120, 220); g.strokeRect(874, 180, 120, 220);
  for (let i = 0; i < 18; i++) {
    const x = U(r, 120, 900), y = U(r, 120, 500), ice = i % 2 === 0;
    g.fillStyle = ice ? "#2f62c9" : "#f4f1ea"; g.strokeStyle = INK; g.lineWidth = 3;
    rr(g, x - 10, y - 12, 20, 26, 8); g.fill(); g.stroke();
    g.fillStyle = "#ffe2c2"; g.beginPath(); g.arc(x, y - 20, 9, 0, TAU); g.fill(); g.stroke();
  }
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(640, 300, 9, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  g.fillStyle = "rgba(10,14,30,0.75)"; rr(g, 40, 50, 230, 54, 10); g.fill();
  drawFlag(g, "ENG", 52, 60, 50, 34); drawFlag(g, "ISL", 208, 60, 50, 34);
  const d = (n: number, x: number) => digit(g, n, x, 58, 22, 38, "#ffe27a");
  d(1, 118); d(2, 170); g.fillStyle = "#ffe27a"; g.fillRect(151, 70, 6, 6); g.fillRect(151, 84, 6, 6);
});

// ---------------- the newspaper ----------------
/** 600 x 850 front page: masthead band, two heavy headline bars, the dentist photo with a sad lion, columns */
export const newspaperTex = () => ctex("newspaper", 900, 1275, (g, r) => {
  const W = 900, H = 1275;
  g.fillStyle = "#f2ede1"; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(120,100,70,0.08)"; for (let i = 0; i < 60; i++) g.fillRect(r() * W, r() * H, U(r, 20, 80), 2);
  // masthead: a heraldic lion silhouette badge + thick double rules (no letters)
  g.fillStyle = "#16161c"; g.fillRect(40, 40, W - 80, 120);
  g.fillStyle = "#f2ede1"; for (let i = 0; i < 9; i++) rr(g, 170 + i * 66, 78, 48, 44, 8), g.fill();
  g.fillStyle = "#c8323a"; g.beginPath(); g.arc(100, 100, 42, 0, TAU); g.fill();
  g.fillRect(40, 172, W - 80, 8); g.fillStyle = "#16161c"; g.fillRect(40, 186, W - 80, 3);
  // headline: two huge black bars made of chunky "word" blocks
  let y = 215;
  for (const ws of [[180, 120, 210, 150], [150, 230, 190]]) {
    let x = 50;
    for (const w of ws) { g.fillStyle = "#16161c"; rr(g, x, y, w, 92, 10); g.fill(); x += w + 26; }
    y += 116;
  }
  // photo: the dentist (white coat, head mirror, drill) cheering, a little sad lion beside him
  const px = 50, py = 470, pw = W - 100, ph = 470;
  g.fillStyle = "#9fc6e8"; g.fillRect(px, py, pw, ph);
  g.fillStyle = "#5fae3e"; g.fillRect(px, py + ph * 0.7, pw, ph * 0.3);
  g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
  const sub = (o: Outfit, x: number, yb: number, s: number, opts: Parameters<typeof bodyFront>[2]) => {
    g.save(); g.translate(x - 300 * s, yb - 975 * s); g.scale(s, s); bodyFront(new Pen(g), o, opts); g.restore();
  };
  sub({ jacket: "#f7f7f4", pants: "#24407e", boots: "#3a2a20", coat: true, hat: "headmirror", hair: "#8a5a3c", beard: "#8a5a3c" } as Outfit, px + pw * 0.38, py + ph + 40, 0.5,
    { mode: "stand", expr: "grin", prop: "drill", seed: 3 });
  // sad lion
  const lx = px + pw * 0.76, ly = py + ph * 0.62;
  const p = new Pen(g);
  p.ell(lx, ly + 40, 70, 60, "#e0a645", 6);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; p.ell(lx + Math.cos(a) * 62, ly - 30 + Math.sin(a) * 58, 26, 26, "#b8742e", 5); }
  p.ell(lx, ly - 30, 56, 52, "#f0bf5f", 6);
  p.dot(lx - 18, ly - 38, 6); p.dot(lx + 18, ly - 38, 6);
  p.arc(lx, ly - 2, 14, 8, 200, 340, 5);
  p.ell(lx + 26, ly - 22, 6, 10, "#9fd4ff", 3); // tear
  g.restore();
  g.strokeStyle = "#16161c"; g.lineWidth = 6; g.strokeRect(px, py, pw, ph);
  // columns of grey "type"
  for (let c = 0; c < 3; c++) for (let l = 0; l < 11; l++) {
    const x = 50 + c * 275, yy = 975 + l * 24, w = l === 10 ? U(r, 80, 180) : 245;
    g.fillStyle = "#77736c"; g.fillRect(x, yy, w, 9);
  }
});

/** clinic wall pictures: a smiling tooth poster, a framed team photo (blue shirts) */
export const toothPoster = () => ctex("toothPoster", 512, 680, (g) => {
  g.fillStyle = "#fdf7e8"; g.fillRect(0, 0, 512, 680);
  g.fillStyle = "#7fc7ea"; g.fillRect(0, 0, 512, 160);
  const p = new Pen(g);
  p.poly([[150, 230], [362, 230], [390, 330], [350, 540], [300, 560], [270, 440], [242, 440], [212, 560], [162, 540], [122, 330]], "#ffffff", 12);
  p.dot(215, 330, 14); p.dot(297, 330, 14);
  p.arc(256, 380, 40, 26, 20, 160, 10);
  g.fillStyle = "#f2c230"; for (const [x, y] of [[410, 230], [100, 450], [420, 470]]) { p.poly([[x, y - 30], [x + 9, y - 9], [x + 30, y], [x + 9, y + 9], [x, y + 30], [x - 9, y + 9], [x - 30, y], [x - 9, y - 9]], "#f2c230", 5); }
  g.lineWidth = 14; g.strokeStyle = INK; g.strokeRect(7, 7, 498, 666);
});
export const teamPhoto = () => ctex("teamPhoto", 640, 440, (g, r) => {
  g.fillStyle = "#8ab8e8"; g.fillRect(0, 0, 640, 440);
  g.fillStyle = "#5fae3e"; g.fillRect(0, 300, 640, 140);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
    const x = 70 + i * 100 + row * 50, y = 230 + row * 60, skin = ["#ffe2c2", "#f5c9a0", "#ecd0b6"][Math.floor(r() * 3)];
    g.fillStyle = "#2f62c9"; g.strokeStyle = INK; g.lineWidth = 4; rr(g, x - 26, y - 10, 52, 70, 18); g.fill(); g.stroke();
    g.fillStyle = skin; g.beginPath(); g.arc(x, y - 34, 24, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(x - 8, y - 36, 3, 0, TAU); g.arc(x + 8, y - 36, 3, 0, TAU); g.fill();
  }
  g.lineWidth = 22; g.strokeStyle = "#8a5a34"; g.strokeRect(11, 11, 618, 418);
});
/** stage backdrop: deep violet with a starburst; bulbs are separate emissive spheres */
export const stageBackHD = () => ctex("stageBackHD", 1024, 512, (g) => {
  const gr = g.createRadialGradient(512, 300, 20, 512, 300, 600);
  gr.addColorStop(0, "#6a3cb8"); gr.addColorStop(0.5, "#3a1f78"); gr.addColorStop(1, "#1a1240");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "rgba(255,200,255,0.18)";
  for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; g.beginPath(); g.moveTo(512, 300); g.lineTo(512 + Math.cos(a - 0.08) * 900, 300 + Math.sin(a - 0.08) * 900); g.lineTo(512 + Math.cos(a + 0.08) * 900, 300 + Math.sin(a + 0.08) * 900); g.closePath(); g.fill(); }
});
export { SKIN, rng, rr, digit };
