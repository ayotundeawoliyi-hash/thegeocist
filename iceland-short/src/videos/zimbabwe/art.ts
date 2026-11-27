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
export const pitchHD = () => ctex("pitchHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#5fae3e"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#509f35"; g.fillRect(0, 512, 1024, 512);
  for (let i = 0; i < 40; i++) {
    const x = r() * 1024, y = r() * 1024, rad = U(r, 40, 140);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const c = r() < 0.5 ? "130,190,80" : "70,135,40";
    gr.addColorStop(0, `rgba(${c},0.18)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineWidth = 1.6; g.lineCap = "round";
  for (let i = 0; i < 2600; i++) {
    const x = r() * 1024, y = r() * 1024, h = U(r, 4, 9), light = r() < 0.45;
    g.strokeStyle = light ? "rgba(170,225,110,0.35)" : "rgba(50,110,30,0.35)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -2, 2), y - h); g.stroke();
  }
});

/** generic grass/turf for the village (paint.ts grassHD is used too); dirt path */
export const dirtHD = () => ctex("dirtHD", 512, 512, (g, r) => {
  g.fillStyle = "#b99a72"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? "rgba(140,112,80,0.4)" : "rgba(220,200,165,0.4)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, U(r, 3, 9), U(r, 2, 6), r() * 3, 0, TAU); g.fill(); }
});

// ---------------- crowds ----------------
export type CrowdKind = "mix" | "ice" | "eng" | "fra" | "gre" | "por" | "cze";
const PAL: Record<CrowdKind, string[]> = {
  mix: ["#3f6fb5", "#d23b3b", "#f4f1ea", "#f2c230", "#2f8a4f", "#7b5ac9", "#f08a2c", "#2f5f6a"],
  ice: ["#2f62c9", "#2f62c9", "#2f62c9", "#f4f1ea", "#d8343b", "#2a4fa8"],
  eng: ["#f4f1ea", "#f4f1ea", "#d8343b", "#f4f1ea", "#1f2a55"],
  fra: ["#1d2d6b", "#f4f1ea", "#d8343b", "#1d2d6b"],
  gre: ["#1f5fb8", "#f4f1ea", "#1f5fb8", "#f4f1ea", "#2a7fd0"],
  por: ["#c8202f", "#c8202f", "#2c7a3a", "#c8202f", "#f2c230"],
  cze: ["#d42f2f", "#f4f1ea", "#1f3f8a", "#d42f2f"],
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
export type FlagCode = "ISL" | "ENG" | "POR" | "HUN" | "AUT" | "FRA" | "GRE" | "CZE" | "ESP" | "NEU" | "ZIM";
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
  } else if (code === "GRE") {
    for (let k = 0; k < 9; k++) band(k % 2 ? "#ffffff" : "#0d5eaf", k / 9, (k + 1) / 9);
    g.fillStyle = "#0d5eaf"; g.fillRect(x, y, w * 0.37, h * 5 / 9);
    g.fillStyle = "#ffffff"; g.fillRect(x + w * 0.37 * 0.4, y, w * 0.37 * 0.2, h * 5 / 9); g.fillRect(x, y + h * 2 / 9, w * 0.37, h / 9);
  } else if (code === "CZE") {
    band("#ffffff", 0, 0.5); band("#d7141a", 0.5, 1);
    g.fillStyle = "#11457e"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.5, y + h * 0.5); g.lineTo(x, y + h); g.closePath(); g.fill();
  } else if (code === "ESP") {
    band("#aa151b", 0, 0.25); band("#f1bf00", 0.25, 0.75); band("#aa151b", 0.75, 1);
  } else if (code === "ZIM") {
    const cs = ["#319208", "#ffd200", "#de2010", "#000000", "#de2010", "#ffd200", "#319208"];
    cs.forEach((c, k) => band(c, k / 7, (k + 1) / 7));
    g.fillStyle = "#ffffff"; g.strokeStyle = "#000000"; g.lineWidth = Math.max(2, h * 0.02);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.42, y + h / 2); g.lineTo(x, y + h); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#de2010"; g.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? h * 0.07 : h * 0.16, a = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(x + w * 0.14 + Math.cos(a) * r, y + h / 2 + Math.sin(a) * r); }
    g.closePath(); g.fill();
    g.fillStyle = "#ffd200"; g.beginPath(); g.ellipse(x + w * 0.14, y + h / 2, h * 0.05, h * 0.08, 0, 0, TAU); g.fill();
  } else if (code === "NEU") {
    band("#9aa0ae", 0, 1); g.fillStyle = "#c9ccd2"; g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.28, 0, TAU); g.fill();
  } else if (code === "HUN") {
    band("#ce2939", 0, 1 / 3); band("#ffffff", 1 / 3, 2 / 3); band("#477050", 2 / 3, 1);
  } else if (code === "AUT") {
    band("#ed2939", 0, 1 / 3); band("#ffffff", 1 / 3, 2 / 3); band("#ed2939", 2 / 3, 1);
  } else {
    band("#002654", 0, 1 / 3, true); band("#ffffff", 1 / 3, 2 / 3, true); band("#ed2939", 2 / 3, 1, true);
  }
  g.restore();
};
export const flagTex = (code: FlagCode) => ctex("flag" + code, 360, 240, (g) => {
  drawFlag(g, code, 0, 0, 360, 240);
  g.fillStyle = "rgba(0,0,0,0.08)"; for (let i = 0; i < 4; i++) g.fillRect(i * 90 + 60, 0, 22, 240); // soft folds
});

// ---------------- scoreboard ----------------
/** seven-segment digit (no lettering anywhere on the board) */
const SEG: Record<number, string> = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
export const digit = (g: G, n: number, x: number, y: number, w: number, h: number, col: string) => {
  const t = w * 0.2, on = SEG[n] ?? "";
  const seg: Record<string, [number, number, number, number]> = {
    a: [x + t, y, w - 2 * t, t], b: [x + w - t, y + t, t, h / 2 - 1.5 * t], c: [x + w - t, y + h / 2 + 0.5 * t, t, h / 2 - 1.5 * t],
    d: [x + t, y + h - t, w - 2 * t, t], e: [x, y + h / 2 + 0.5 * t, t, h / 2 - 1.5 * t], f: [x, y + t, t, h / 2 - 1.5 * t], g: [x + t, y + h / 2 - t / 2, w - 2 * t, t],
  };
  for (const k of "abcdefg") { const [a, b, c, d] = seg[k]; g.fillStyle = on.includes(k) ? col : "rgba(255,255,255,0.05)"; rr(g, a, b, c, d, t * 0.4); g.fill(); }
};
/** 1024 x 512: flag | digit : digit | flag (+ a match clock at 90+ when asked) */
export const drawBoard = (g: G, a: FlagCode, b: FlagCode, sa: number, sb: number, clock: number | false = false, flash = 0) => {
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
    const ds = String(clock).split("").map(Number);
    ds.forEach((d, k) => digit(g, d, 500 + k * 56, 405, 44, 72, "#7fd6ff"));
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
export { SKIN, rng };

/** the trophy: a silver cup with two handles on a dark plinth, 400 x 560 (held overhead on a card) */
export const fxTrophy = (p: Pen) => {
  p.poly([[130, 470], [270, 470], [290, 540], [110, 540]], "#2a2d3a", 8);
  p.poly([[170, 400], [230, 400], [250, 470], [150, 470]], "#c9ccd2", 7);
  p.poly([[120, 60], [280, 60], [262, 250], [228, 330], [214, 400], [186, 400], [172, 330], [138, 250]], "#dfe3ea", 9);
  for (const s of [-1, 1]) p.arc(200 + s * 105, 150, 50, 70, s > 0 ? -80 : 100, s > 0 ? 80 : 260, 16, "#c9ccd2");
  p.stroke([[150, 90], [160, 230]], 10, "#ffffff");
  p.ell(200, 60, 80, 14, "#b9bec8", 7);
};
/** bookmaker's odds card: the Greek flag and 150 : 1 in segment digits, 600 x 360 */
export const fxOdds = (p: Pen) => {
  const g = p.g;
  p.poly([[10, 10], [590, 10], [590, 350], [10, 350]], "#10131f", 10);
  drawFlag(g, "GRE", 40, 40, 150, 100); g.strokeStyle = "#f4f1ea"; g.lineWidth = 5; g.strokeRect(40, 40, 150, 100);
  const c = "#ffe27a";
  digit(g, 1, 60, 170, 70, 140, c); digit(g, 5, 150, 170, 70, 140, c); digit(g, 0, 240, 170, 70, 140, c);
  g.fillStyle = c; g.beginPath(); g.arc(350, 210, 11, 0, TAU); g.fill(); g.beginPath(); g.arc(350, 270, 11, 0, TAU); g.fill();
  digit(g, 1, 400, 170, 70, 140, c);
};
/** tactics board: green pitch, a row of X defenders and an arrow from a corner, 520 x 380 */
export const fxTactics = (p: Pen) => {
  p.poly([[10, 10], [510, 10], [510, 370], [10, 370]], "#3f9a4a", 9);
  p.poly([[40, 40], [480, 40], [480, 340], [40, 340]], null, 5);
  p.poly([[180, 40], [340, 40], [340, 110], [180, 110]], null, 5);
  for (let i = 0; i < 5; i++) { const x = 110 + i * 75, y = 170; p.stroke([[x - 16, y - 16], [x + 16, y + 16]], 9, "#ffffff"); p.stroke([[x + 16, y - 16], [x - 16, y + 16]], 9, "#ffffff"); }
  p.stroke([[470, 50], [400, 70], [300, 75]], 8, "#f2c230");
  p.poly([[300, 60], [278, 76], [302, 90]], "#f2c230", 0);
  p.ell(270, 76, 16, 16, null, 6);
};

/** dry savanna grass, 1024 px = 4 m */
export const savannaHD = () => ctex("savannaHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#a9b04c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 30; i++) {
    const x = r() * 1024, y = r() * 1024, rad = U(r, 80, 260), c = r() < 0.5 ? "196,180,90" : "120,150,60";
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${c},0.35)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineWidth = 2; g.lineCap = "round";
  for (let i = 0; i < 1600; i++) {
    const x = r() * 1024, y = r() * 1024, h = U(r, 7, 18);
    g.strokeStyle = r() < 0.5 ? "rgba(220,200,120,0.4)" : "rgba(110,130,50,0.4)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -4, 4), y - h); g.stroke();
  }
});
/** flat-topped hills and distant kopjes, warm hazy greens and ochres (360-degree, alpha above the ridge) */
export const savannaPano = () => {
  const t = ctex("savannaPano", 4096, 512, (g) => {
    g.clearRect(0, 0, 4096, 512);
    const layer = (base: number, amp: number, f: number, ph: number, col: string, shade: string) => {
      const ys: number[] = [];
      for (let x = 0; x <= 4096; x += 8) {
        const u = (x / 4096) * Math.PI * 2;
        const mesa = Math.max(0, Math.sin(u * f + ph)) ** 0.35;               // flat tops, steep sides
        ys.push(base - amp * mesa - 18 * Math.sin(u * 23 + ph));
      }
      g.beginPath(); g.moveTo(0, 512); ys.forEach((y, k) => g.lineTo(k * 8, y)); g.lineTo(4096, 512); g.closePath(); g.fillStyle = col; g.fill();
      g.save(); g.clip();
      for (let k = 0; k < ys.length - 1; k++) if (ys[k + 1] > ys[k] + 1) { g.fillStyle = shade; g.fillRect(k * 8, ys[k], 8, 512); }
      g.restore();
      g.strokeStyle = "rgba(60,40,30,0.35)"; g.lineWidth = 3; g.beginPath(); ys.forEach((y, k) => (k ? g.lineTo(k * 8, y) : g.moveTo(0, y))); g.stroke();
    };
    layer(420, 140, 5, 0.3, "#b9a98a", "rgba(120,90,110,0.25)");
    layer(460, 90, 7, 1.9, "#9a9a5a", "rgba(70,70,40,0.25)");
    layer(492, 40, 13, 0.7, "#7f9a45", "rgba(40,60,20,0.2)");
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(-1, 1); t.needsUpdate = true;
  return t;
};
/** the bank: deep green panels with gold bars and a bird-shaped emblem (no lettering) */
export const bankBackdrop = () => ctex("bankBackdrop", 1024, 1024, (g) => {
  g.fillStyle = "#1f5a3a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(i * 256 + 248, 0, 8, 1024); }
  g.fillStyle = "#d9b23a"; g.fillRect(0, 120, 1024, 18); g.fillRect(0, 886, 1024, 18);
  for (let i = 0; i < 2; i++) {
    const x = 256 + i * 512, y = 512;
    g.fillStyle = "#d9b23a"; g.beginPath(); g.arc(x, y, 120, 0, TAU); g.fill();
    g.fillStyle = "#1f5a3a"; g.beginPath(); g.moveTo(x - 30, y + 70); g.lineTo(x - 40, y - 40); g.quadraticCurveTo(x, y - 90, x + 30, y - 60); g.lineTo(x + 10, y - 40); g.lineTo(x + 25, y + 70); g.closePath(); g.fill();
  }
});

// ---------------- Zimbabwe props (drawn cards, ink style, no lettering) ----------------
const ZN = { pale: "#e9e2c4", ink: "#2a2418", green: "#6fa86a", rose: "#d98a78", gold: "#d9b23a" };
// ---- banknote engraving helpers (fine line work, rosettes, numerals; no words anywhere) ----
const guilloche = (g: G, x: number, y: number, w: number, h: number, col: string, waves = 6, lw = 1) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = col; g.lineWidth = lw;
  for (let k = 0; k < waves; k++) {
    g.beginPath();
    for (let px = 0; px <= w; px += 2) { const v = y + h / 2 + (h / 2.3) * Math.sin(px * 0.11 + k * (TAU / waves)) * Math.cos(px * 0.031 + k * 0.7); px ? g.lineTo(x + px, v) : g.moveTo(x, v); }
    g.stroke();
  }
  g.restore();
};
const rosette = (g: G, cx: number, cy: number, r: number, col: string, petals = 12, lw = 1) => {
  g.strokeStyle = col; g.lineWidth = lw;
  for (let k = 0; k < petals; k++) { g.beginPath(); for (let a = 0; a <= TAU + 0.01; a += 0.05) { const rr = r * (0.55 + 0.45 * Math.cos(petals * 0.5 * a + k)); const X = cx + Math.cos(a) * rr, Y = cy + Math.sin(a) * rr; a ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
};
const numeral = (g: G, txt: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = "center", outline?: string) => {
  g.font = `bold ${size}px "DejaVu Serif", "Liberation Serif", Georgia, serif`; g.textAlign = align; g.textBaseline = "middle";
  if (outline) { g.strokeStyle = outline; g.lineWidth = size * 0.08; g.strokeText(txt, x, y); }
  g.fillStyle = col; g.fillText(txt, x, y);
};
const hatchOval = (g: G, cx: number, cy: number, rx: number, ry: number, col: string) => {
  g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.clip(); g.strokeStyle = col; g.lineWidth = 0.8;
  for (let k = -rx * 2; k < rx * 2; k += 3) { g.beginPath(); g.moveTo(cx + k, cy - ry); g.lineTo(cx + k + ry, cy + ry); g.stroke(); }
  g.restore();
};

/** a US one-dollar bill (stylised, text-free): 400 x 180 design units */
export const fxUSD = (p: Pen) => {
  const g = p.g, ink = "#2c4a34", mid = "#5f8a68", paper = "#e3e8d4";
  g.fillStyle = paper; g.fillRect(4, 6, 392, 168);
  const pg = g.createRadialGradient(200, 90, 20, 200, 90, 220); pg.addColorStop(0, "rgba(255,255,240,0.5)"); pg.addColorStop(1, "rgba(120,150,110,0.25)");
  g.fillStyle = pg; g.fillRect(4, 6, 392, 168);
  // engraved border: two frames with a guilloche band between
  g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(10, 12, 380, 156); g.lineWidth = 1.2; g.strokeRect(22, 24, 356, 132);
  guilloche(g, 10, 12, 380, 12, mid, 5, 0.9); guilloche(g, 10, 156, 380, 12, mid, 5, 0.9);
  g.save(); g.translate(16, 18); g.rotate(Math.PI / 2); guilloche(g, 0, -6, 144, 12, mid, 5, 0.9); g.restore();
  g.save(); g.translate(396, 18); g.rotate(Math.PI / 2); guilloche(g, 0, 0, 144, 12, mid, 5, 0.9); g.restore();
  // corner rosettes with a 1
  for (const [x, y] of [[44, 44], [356, 44], [44, 136], [356, 136]]) { rosette(g, x, y, 20, mid, 10, 0.8); g.fillStyle = paper; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill(); numeral(g, "1", x, y + 1, 22, ink); }
  // central portrait oval: fine rings, an engraved bust
  for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? mid : ink; g.lineWidth = 1; g.beginPath(); g.ellipse(200, 90, 52 - k * 2.5, 62 - k * 2.5, 0, 0, TAU); g.stroke(); }
  g.fillStyle = "#cfd8c0"; g.beginPath(); g.ellipse(200, 90, 40, 50, 0, 0, TAU); g.fill();
  hatchOval(g, 200, 90, 40, 50, "rgba(60,90,60,0.35)");
  g.fillStyle = "#6f8f72"; g.beginPath(); g.ellipse(200, 132, 30, 18, 0, Math.PI, TAU); g.fill();          // shoulders
  g.fillStyle = "#e8ecdc"; g.beginPath(); g.ellipse(200, 82, 15, 19, 0, 0, TAU); g.fill();                  // face
  g.fillStyle = "#b9c6b0"; g.beginPath(); g.ellipse(200, 70, 19, 12, 0, Math.PI, TAU); g.fill();            // hair
  g.fillStyle = "#b9c6b0"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(200 + s * 16, 82, 6, 10, 0, 0, TAU); g.fill(); }
  g.strokeStyle = ink; g.lineWidth = 1.2; g.beginPath(); g.ellipse(200, 82, 15, 19, 0, 0, TAU); g.stroke();
  g.fillStyle = ink; for (const s of [-1, 1]) { g.beginPath(); g.arc(200 + s * 5.5, 80, 1.4, 0, TAU); g.fill(); }
  g.beginPath(); g.moveTo(196, 91); g.quadraticCurveTo(200, 94, 204, 91); g.stroke();
  // black seal (left) and green seal (right)
  g.fillStyle = "#2a2d2a"; g.beginPath(); for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU, r = k % 2 ? 17 : 20; g.lineTo(110 + Math.cos(a) * r, 92 + Math.sin(a) * r); } g.fill();
  g.fillStyle = paper; g.beginPath(); g.arc(110, 92, 11, 0, TAU); g.fill(); rosette(g, 110, 92, 9, "#2a2d2a", 6, 0.8);
  g.fillStyle = "#3f8a4a"; g.beginPath(); for (let k = 0; k < 48; k++) { const a = (k / 48) * TAU, r = k % 2 ? 18 : 21; g.lineTo(290, 92); g.lineTo(290 + Math.cos(a) * r, 92 + Math.sin(a) * r); } g.fill();
  g.fillStyle = paper; g.beginPath(); g.arc(290, 92, 12, 0, TAU); g.fill();
  g.strokeStyle = "#3f8a4a"; g.lineWidth = 2; g.beginPath(); g.moveTo(282, 94); g.lineTo(298, 94); g.moveTo(290, 84); g.lineTo(290, 100); g.stroke(); // key + scales motif
  // serial numbers (digits only) in green, a big 1 on each side of the portrait
  numeral(g, "B 07261934 A", 110, 50, 11, "#3f7a4a"); numeral(g, "B 07261934 A", 290, 132, 11, "#3f7a4a");
  numeral(g, "1", 150, 120, 26, mid); numeral(g, "1", 250, 60, 26, mid);
  for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(60,90,60,0.35)"; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(60, 150 - k * 2.5); g.lineTo(140, 150 - k * 2.5); g.stroke(); g.beginPath(); g.moveTo(260, 30 + k * 2.5); g.lineTo(340, 30 + k * 2.5); g.stroke(); }
  g.setLineDash([]);
};

/** a 2008-series Zimbabwe note (stylised, text-free): 256 x 128 design units. k picks the colourway */
const ZPAL = [["#f1d9c8", "#d9805e", "#8a3a2a"], ["#d4e2f0", "#5f8fc8", "#25476f"], ["#dde9cf", "#7fae5e", "#3a5f2a"]];
const rocksAt = (g: G, x: number, y: number, s: number, col: string, line: string) => {
  for (const [dx, dy, rx, ry] of [[0, 0, 26, 15], [4, -22, 18, 10], [-2, -37, 12, 7]] as const) {
    g.fillStyle = col; g.strokeStyle = line; g.lineWidth = 1.4 * s; g.beginPath(); g.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(x + dx * s - 3 * s, y + dy * s + 3 * s, rx * s * 0.6, ry * s * 0.4, 0, 0.3, 2.6); g.stroke();
  }
};
const birdAt = (g: G, x: number, y: number, s: number, col: string) => {
  g.fillStyle = col; g.beginPath();
  g.moveTo(x - 6 * s, y + 18 * s); g.lineTo(x - 8 * s, y - 4 * s); g.quadraticCurveTo(x - 6 * s, y - 16 * s, x + 4 * s, y - 18 * s); g.lineTo(x + 10 * s, y - 14 * s);
  g.lineTo(x + 4 * s, y - 11 * s); g.quadraticCurveTo(x + 8 * s, y, x + 2 * s, y + 18 * s); g.closePath(); g.fill();
  g.fillRect(x - 9 * s, y + 18 * s, 14 * s, 4 * s); g.fillRect(x - 7 * s, y + 22 * s, 10 * s, 10 * s);
};
export const fxZNote = (p: Pen, k = 0) => {
  const g = p.g, [paper, main, deep] = ZPAL[k % 3];
  g.fillStyle = paper; g.fillRect(3, 6, 250, 116);
  const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,255,0.4)"); gr.addColorStop(0.6, "rgba(255,255,255,0)"); gr.addColorStop(1, main + "55");
  g.fillStyle = gr; g.fillRect(3, 6, 250, 116);
  guilloche(g, 3, 6, 250, 8, main, 4, 0.7); guilloche(g, 3, 114, 250, 8, main, 4, 0.7);
  g.strokeStyle = deep; g.lineWidth = 1.6; g.strokeRect(8, 13, 240, 102);
  rosette(g, 128, 64, 34, main + "99", 14, 0.6);
  // watermark window with the Zimbabwe Bird (left), balancing rocks (right), a security thread
  g.fillStyle = "rgba(255,255,255,0.65)"; g.beginPath(); g.ellipse(44, 64, 24, 34, 0, 0, TAU); g.fill();
  birdAt(g, 44, 58, 1.05, deep + "cc");
  rocksAt(g, 196, 92, 1.0, "#cdbb9c", deep);
  g.strokeStyle = "#9aa0ae"; g.lineWidth = 2; g.setLineDash([5, 3]); g.beginPath(); g.moveTo(88, 13); g.lineTo(88, 115); g.stroke(); g.setLineDash([]);
  numeral(g, "100", 225, 34, 22, deep, "center", paper); numeral(g, "100", 120, 98, 14, main);
  numeral(g, "AA 4271935", 140, 26, 8, "#c8202f");
};
/** the 100 trillion note: 1600 x 660, a one and fourteen zeros, the Zimbabwe Bird, Chiremba balancing rocks */
export const fxBigNote = (p: Pen) => {
  const g = p.g, paper = "#dfe6dc", main = "#4f8fa8", deep = "#1f4a5f", warm = "#d98a5a";
  g.fillStyle = paper; g.fillRect(6, 6, 1588, 648);
  const gr = g.createLinearGradient(0, 0, 1600, 660); gr.addColorStop(0, "rgba(217,138,90,0.25)"); gr.addColorStop(0.5, "rgba(255,255,255,0.2)"); gr.addColorStop(1, "rgba(79,143,168,0.35)");
  g.fillStyle = gr; g.fillRect(6, 6, 1588, 648);
  guilloche(g, 6, 6, 1588, 34, main, 7, 1.4); guilloche(g, 6, 620, 1588, 34, main, 7, 1.4);
  g.strokeStyle = deep; g.lineWidth = 5; g.strokeRect(20, 20, 1560, 620); g.lineWidth = 2; g.strokeRect(46, 46, 1508, 568);
  for (const [x, y] of [[150, 200], [700, 330], [1050, 200]]) rosette(g, x, y, 120, main + "66", 16, 1.1);
  // watermark window + bird (left), the rocks (right), a security thread
  g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.ellipse(200, 330, 110, 190, 0, 0, TAU); g.fill();
  birdAt(g, 200, 300, 5.2, deep + "bb");
  rocksAt(g, 1330, 470, 4.2, "#d3c1a0", deep);
  g.fillStyle = "rgba(217,138,90,0.35)"; g.beginPath(); g.ellipse(1330, 330, 220, 260, 0, 0, TAU); g.fill();
  rocksAt(g, 1330, 470, 4.2, "#d3c1a0", deep);
  g.strokeStyle = "#8a92a0"; g.lineWidth = 8; g.setLineDash([22, 10]); g.beginPath(); g.moveTo(380, 46); g.lineTo(380, 614); g.stroke(); g.setLineDash([]);
  // the denomination: a one and fourteen zeros, in engraved numerals, plus a corner 100
  numeral(g, "100 000 000 000 000", 830, 330, 112, deep, "center", paper);
  numeral(g, "100", 1460, 110, 90, warm, "center", deep);
  numeral(g, "AA 0381264", 640, 120, 44, "#c8202f");
  for (let k = 0; k < 8; k++) { g.strokeStyle = "rgba(31,74,95,0.35)"; g.setLineDash([4, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(450, 470 + k * 9); g.lineTo(1100, 470 + k * 9); g.stroke(); }
  g.setLineDash([]);
};
/** wheelbarrow side-on with a pile of cash bricks (pile 0..1), 700 x 520 */
export const fxBarrow = (p: Pen, pile: number) => {
  p.stroke([[120, 300], [660, 230]], 14); p.stroke([[600, 240], [690, 200]], 18, "#8a5a34");
  p.poly([[90, 250], [520, 250], [470, 380], [170, 380]], "#4f8fbf", 9);
  p.ell(220, 440, 62, 62, "#3a3d47", 9); p.ell(220, 440, 22, 22, "#9aa0ae", 5);
  p.stroke([[420, 380], [440, 470]], 12);
  const rows = Math.round(1 + pile * 7);
  for (let r = 0; r < rows; r++) for (let c = 0; c < 5 - (r % 2); c++) {
    const x = 120 + c * 76 + (r % 2) * 38 + ((r * 7 + c) % 3) * 4, y = 222 - r * 30;
    p.poly([[x, y], [x + 70, y], [x + 70, y + 28], [x, y + 28]], ZN.pale, 4);
    p.poly([[x + 28, y], [x + 40, y], [x + 40, y + 28], [x + 28, y + 28]], ZN.rose, 0);
  }
};
/** balance scale: tilt -1 (left pan down) .. 1, 700 x 600; left pan holds a Zimbabwe note, right pan a US dollar */
export const fxScale = (p: Pen, tilt: number) => {
  p.poly([[300, 560], [400, 560], [380, 590], [320, 590]], "#7a5034", 6);
  p.stroke([[350, 560], [350, 140]], 18, "#b07a45"); p.stroke([[350, 560], [350, 140]], 6, "#d9a25a");
  const a = tilt * 0.32, ex = Math.cos(a) * 250, ey = Math.sin(a) * 250;
  p.stroke([[350 - ex, 140 - ey], [350 + ex, 140 + ey]], 14, "#d9b23a");
  p.dot(350, 140, 18, "#d9b23a");
  for (const s of [-1, 1]) {
    const hx = 350 + s * ex, hy = 140 + s * ey;
    p.stroke([[hx, hy], [hx - 70, hy + 170]], 4); p.stroke([[hx, hy], [hx + 70, hy + 170]], 4);
    p.ell(hx, hy + 175, 95, 22, "#d9b23a", 6, 0, 180);
    const nx = hx - 70, ny = hy + 120;
    if (s < 0) { p.poly([[nx, ny], [nx + 140, ny], [nx + 140, ny + 50], [nx, ny + 50]], ZN.pale, 5); p.poly([[nx + 75, ny], [nx + 135, ny], [nx + 135, ny + 50], [nx + 75, ny + 50]], ZN.rose, 0); }
    else { p.poly([[nx, ny], [nx + 140, ny], [nx + 140, ny + 50], [nx, ny + 50]], "#b9d8a8", 5); p.ell(nx + 70, ny + 25, 16, 18, "#8fb882", 3); }
  }
};
/** an empty safe with its door open, 520 x 560 */
export const fxSafe = (p: Pen) => {
  p.poly([[40, 40], [400, 40], [400, 520], [40, 520]], "#5d6476", 10);
  p.poly([[80, 80], [360, 80], [360, 480], [80, 480]], "#22242e", 6);
  p.stroke([[90, 280], [350, 280]], 6, "#3a3d47");
  p.poly([[400, 40], [500, 80], [500, 500], [400, 520]], "#7d848c", 9);
  p.ell(450, 280, 28, 40, "#c9ccd2", 5);
};
export const fxMoth = (p: Pen, flap: number) => {
  for (const s of [-1, 1]) p.ell(64 + s * 26, 60, 26, 18 + 10 * flap, "#c9b79c", 4, 0, 360, s * 30);
  p.ell(64, 64, 8, 18, "#6a5a4e", 3);
};
/** three loaves on a board, 520 x 240 */
export const fxLoaves = (p: Pen) => {
  p.poly([[20, 180], [500, 180], [490, 220], [30, 220]], "#8a5a34", 7);
  for (const x of [110, 260, 410]) { p.ell(x, 140, 70, 46, "#d9a25a", 7); for (const k of [-1, 0, 1]) p.stroke([[x + k * 24 - 8, 116], [x + k * 24 + 8, 104]], 6, "#a8724a"); }
};
/** chalk price board: a loaf icon and a number in segment digits (up to 4 digits), 600 x 420 */
export const fxPrice = (p: Pen, n: number) => {
  p.poly([[10, 10], [590, 10], [590, 410], [10, 410]], "#2f3a34", 12);
  p.ell(110, 120, 70, 42, "#d9a25a", 6);
  const ds = String(Math.round(n)).split("").map(Number), w = ds.length > 3 ? 78 : 100, x0 = 560 - ds.length * (w + 18);
  ds.forEach((d, k) => digit(p.g, d, x0 + k * (w + 18), 200, w, 170, "#f4f1ea"));
  p.g.fillStyle = "#f4f1ea"; p.g.fillRect(40, 300, 18, 70); p.g.fillRect(28, 330, 42, 12); // a plain "$"-free price mark: a tally
};
/** a savings jar, fill 0..1, 300 x 380 */
export const fxJar = (p: Pen, fill: number) => {
  const top = 360 - 260 * fill;
  if (fill > 0.02) { p.poly([[60, top], [240, top], [240, 350], [60, 350]], ZN.pale, 0); for (let y = top + 10; y < 350; y += 26) p.stroke([[70, y], [230, y]], 5, ZN.rose); }
  p.poly([[50, 90], [250, 90], [260, 360], [40, 360]], null, 9);
  p.poly([[70, 50], [230, 50], [230, 92], [70, 92]], "#a8724a", 8);
};
/** paper aeroplane folded from a Zimbabwe note, 400 x 220 */
export const fxPlane = (p: Pen) => {
  p.poly([[20, 120], [380, 40], [180, 200]], ZN.pale, 7);
  p.poly([[180, 200], [380, 40], [200, 130]], "#d9c8a8", 6);
  p.poly([[230, 100], [300, 80], [260, 120]], ZN.rose, 0);
};
/** heart, whole (k = 0) or cracked in two (k = 1), 300 x 280 */
export const fxHeart = (p: Pen, k: number) => {
  const d = 22 * k;
  const half = (s: number) => p.poly(s < 0
    ? [[150 - d, 250], [40 - d, 130], [40 - d, 70], [90 - d, 30], [150 - d, 70], [130 - d, 120], [160 - d, 160], [140 - d, 200]]
    : [[150 + d, 250], [140 + d, 200], [160 + d, 160], [130 + d, 120], [150 + d, 70], [210 + d, 30], [260 + d, 70], [260 + d, 130]], "#e8505a", 8);
  half(-1); half(1);
};
/** a laptop showing the 100 trillion note in a shop listing (stars, a buy button), 700 x 500 */
export const fxLaptop = (p: Pen) => {
  p.poly([[60, 20], [640, 20], [640, 380], [60, 380]], "#22242e", 10);
  p.poly([[90, 50], [610, 50], [610, 350], [90, 350]], "#f4f6fb", 0);
  p.poly([[120, 90], [440, 90], [440, 220], [120, 220]], "#e8ddb8", 5);
  for (let i = 0; i < 6; i++) p.ell(150 + i * 46, 155, 14, 22, null, 5);
  for (let i = 0; i < 5; i++) { const x = 140 + i * 50, y = 270, pts: [number, number][] = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 20, a = (k * Math.PI) / 5 - Math.PI / 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } p.poly(pts, "#f2c230", 3); }
  p.poly([[470, 250], [590, 250], [590, 310], [470, 310]], "#2f8a4f", 5);
  p.poly([[20, 380], [680, 380], [700, 440], [0, 440]], "#5d6476", 9);
};
/** a heap of banknotes (the official buried to the waist), 900 x 420 */
export const fxPile = (p: Pen) => {
  p.poly([[20, 410], [80, 220], [250, 120], [450, 80], [650, 120], [820, 220], [880, 410]], ZN.pale, 10);
  for (let i = 0; i < 60; i++) {
    const x = 90 + ((i * 137) % 720), y = 150 + ((i * 89) % 240), a = (i * 0.7) % 3;
    if (y < 410 - Math.abs(x - 450) * 0.1) p.poly([[x, y], [x + 60, y - 14 * a], [x + 66, y + 22 - 14 * a], [x + 6, y + 36]], i % 3 ? ZN.rose : "#8fb0d8", 3);
  }
};

// ---------------- government building ----------------
/** polished marble floor: cream and deep green squares with soft veins, 1024 px = 2.4 m */
export const marbleFloorHD = () => ctex("marbleFloorHD", 1024, 1024, (g, r) => {
  const n = 4, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const dark = (i + j) % 2 === 1;
    g.fillStyle = dark ? "#2f5a48" : "#ece4d2"; g.fillRect(i * s, j * s, s, s);
    for (let k = 0; k < 7; k++) {
      g.strokeStyle = dark ? "rgba(200,230,210,0.18)" : "rgba(150,130,110,0.22)"; g.lineWidth = U(r, 1, 3);
      g.beginPath(); let x = i * s + r() * s, y = j * s;
      g.moveTo(x, y); for (let q = 0; q < 8; q++) { x += U(r, -30, 30); y += s / 8; g.lineTo(x, y); } g.stroke();
    }
  }
  g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(60,50,40,0.5)"; g.lineWidth = 3;
  for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k * s); g.lineTo(1024, k * s); g.stroke(); }
});
/** the back wall: cream marble above a dado rail, polished wood panels below (1024 px = 3 m wide x 4 m tall) */
export const govWallHD = () => ctex("govWallHD", 1024, 1365, (g, r) => {
  const H = 1365, dado = H * (1 - 1.05 / 4);
  g.fillStyle = "#e9dfc8"; g.fillRect(0, 0, 1024, dado);
  for (let k = 0; k < 40; k++) { g.strokeStyle = "rgba(170,150,120,0.18)"; g.lineWidth = U(r, 1, 3); g.beginPath(); let x = r() * 1024, y = r() * dado; g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += U(r, -60, 60); y += U(r, 20, 60); g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = "rgba(120,100,80,0.35)"; g.lineWidth = 2; for (let y = 0; y < dado; y += 228) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (let x = 0; x < 1024; x += 512) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, dado); g.stroke(); }
  g.fillStyle = "#6a4426"; g.fillRect(0, dado, 1024, H - dado);
  for (let k = 0; k < 4; k++) { // raised panels
    const x = 20 + k * 256, y = dado + 30, w = 216, h = H - dado - 60;
    const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#8a5a34"); gr.addColorStop(1, "#5a361e");
    g.fillStyle = gr; g.fillRect(x, y, w, h); g.strokeStyle = "#3a2210"; g.lineWidth = 4; g.strokeRect(x, y, w, h);
    g.strokeStyle = "rgba(255,220,170,0.25)"; g.lineWidth = 2; g.strokeRect(x + 10, y + 10, w - 20, h - 20);
  }
  g.fillStyle = "#c9a24a"; g.fillRect(0, dado - 14, 1024, 14); g.fillStyle = "#8a6a2a"; g.fillRect(0, dado - 2, 1024, 4); // brass dado rail
});
/** the state emblem (stylised): a gold roundel with the Zimbabwe Bird over the balancing rocks */
export const fxEmblem = (p: Pen) => {
  const g = p.g;
  const gr = g.createRadialGradient(256, 230, 30, 256, 256, 250); gr.addColorStop(0, "#ffe9a0"); gr.addColorStop(1, "#b8862a");
  g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 240, 0, TAU); g.fill(); g.strokeStyle = "#6a4a12"; g.lineWidth = 12; g.stroke();
  g.strokeStyle = "#8a6420"; g.lineWidth = 4; g.beginPath(); g.arc(256, 256, 205, 0, TAU); g.stroke();
  for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; g.fillStyle = "#8a6420"; g.beginPath(); g.arc(256 + Math.cos(a) * 222, 256 + Math.sin(a) * 222, 6, 0, TAU); g.fill(); }
  g.fillStyle = "#319208"; g.beginPath(); g.moveTo(150, 170); g.lineTo(362, 170); g.lineTo(350, 300); g.quadraticCurveTo(256, 380, 162, 300); g.closePath(); g.fill(); // shield
  g.strokeStyle = "#6a4a12"; g.lineWidth = 6; g.stroke();
  for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? "#2a6ab8" : "#f4f6fb"; g.fillRect(166 + k * 30, 186, 15, 90); }
  rocksAt(g, 256, 352, 2.0, "#d3c1a0", "#6a4a12");
  birdAt(g, 256, 110, 2.4, "#6a4a12");
  g.fillStyle = "#de2010"; g.beginPath(); for (let k = 0; k < 10; k++) { const r2 = k % 2 ? 9 : 22, a = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(256 + Math.cos(a) * r2, 40 + Math.sin(a) * r2); } g.fill();
};
/** a framed oil painting of the Chiremba balancing rocks at sunset (wall art, no people) */
export const fxPainting = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#8a6420"; g.fillRect(0, 0, 640, 440); g.fillStyle = "#c9a24a"; g.fillRect(18, 18, 604, 404);
  const sky = g.createLinearGradient(0, 40, 0, 300); sky.addColorStop(0, "#f2a05a"); sky.addColorStop(1, "#ffd8a0");
  g.fillStyle = sky; g.fillRect(40, 40, 560, 360);
  g.fillStyle = "#b8a060"; g.fillRect(40, 300, 560, 100);
  rocksAt(g, 330, 300, 3.0, "#a8876a", "#3a2a20");
  g.fillStyle = "#5a4a2a"; for (const x of [110, 520]) { g.fillRect(x - 4, 240, 8, 70); g.beginPath(); g.ellipse(x, 232, 50, 16, 0, 0, TAU); g.fill(); }
};
/** office wall clock face (no numbers, tick marks only) */
export const fxClock = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#3a2a20"; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill();
  g.fillStyle = "#f6f1e4"; g.beginPath(); g.arc(128, 128, 108, 0, TAU); g.fill();
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.strokeStyle = "#22242e"; g.lineWidth = k % 3 ? 4 : 8; g.beginPath(); g.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); g.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); g.stroke(); }
  g.lineCap = "round"; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 66); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(180, 150); g.stroke();
};
/** stone facade of a government building: ashlar blocks with tall sash windows (1024 px = 6 m x 7 m) */
export const govFacadeHD = () => ctex("govFacadeHD", 1024, 1195, (g, r) => {
  g.fillStyle = "#e6dcc4"; g.fillRect(0, 0, 1024, 1195);
  for (let y = 0; y < 1195; y += 60) for (let x = (y / 60) % 2 ? -80 : 0; x < 1024; x += 160) { g.fillStyle = r() < 0.5 ? "rgba(180,160,130,0.18)" : "rgba(255,250,235,0.15)"; g.fillRect(x + 2, y + 2, 156, 56); }
  g.strokeStyle = "rgba(140,120,95,0.45)"; g.lineWidth = 2; for (let y = 0; y < 1195; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (const cx of [256, 768]) for (const y0 of [180, 720]) {
    g.fillStyle = "#cfc3a8"; g.fillRect(cx - 110, y0 - 30, 220, 26); // lintel
    g.fillStyle = "#3a4a5a"; g.fillRect(cx - 90, y0, 180, 360);
    g.fillStyle = "rgba(170,200,230,0.55)"; for (let k = 0; k < 6; k++) g.fillRect(cx - 82 + (k % 2) * 86, y0 + 8 + Math.floor(k / 2) * 118, 78, 108);
    g.fillStyle = "#e6dcc4"; g.fillRect(cx - 4, y0, 8, 360); g.fillRect(cx - 90, y0 + 120, 180, 8); g.fillRect(cx - 90, y0 + 240, 180, 8);
    g.fillStyle = "#cfc3a8"; g.fillRect(cx - 105, y0 + 360, 210, 20); // sill
  }
});
