// Painted canvases for the 2010 short: LED ad boards with fictional sponsors, the stadium scoreboard (team names,
// flip digits, match clock, tournament banner), 2010 crowds with vuvuzelas, makarapa hard hats and flags, the
// highveld panorama, the studio backdrop, the supermarket (shelves, products, price cards), the wind-tunnel lab
// (posters, signage, monitors) and small effect cards (speed dial, altitude ruler, blueprint).
import { ctex } from "./paint";
import { INK } from "./toon";
import { drawFlag, FlagCode, rr } from "./art";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const FONT = (w: number | string, px: number, fam = 'Inter, "DejaVu Sans", Arial, sans-serif') => `${w} ${px}px ${fam}`;
export const txt = (g: G, s: string, x: number, y: number, px: number, fill: string, o: { w?: number | string; align?: CanvasTextAlign; ol?: number; olc?: string; italic?: boolean; spacing?: number; fam?: string } = {}) => {
  g.save();
  g.font = (o.italic ? "italic " : "") + FONT(o.w ?? 900, px, o.fam);
  g.textAlign = o.align ?? "center"; g.textBaseline = "middle";
  if (o.spacing) (g as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing}px`;
  if (o.ol) { g.lineJoin = "round"; g.lineWidth = o.ol; g.strokeStyle = o.olc ?? INK; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
  g.restore();
};

// ---------------- LED ad boards ----------------
type Brand = { w: number; draw: (g: G, x: number, w: number, h: number) => void };
export const BRANDS: Brand[] = [
  { w: 720, draw: (g, x, w, h) => { // ZEBRA COLA: red, white script-ish caps, zebra swoosh
    g.fillStyle = "#d4161c"; g.fillRect(x, 0, w, h);
    g.fillStyle = "#ffffff"; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + 40 + i * 22, h); g.quadraticCurveTo(x + 70 + i * 22, h * 0.5, x + 52 + i * 22, 0); g.lineTo(x + 62 + i * 22, 0); g.quadraticCurveTo(x + 82 + i * 22, h * 0.5, x + 52 + i * 22, h); g.fill(); }
    txt(g, "ZEBRA COLA", x + w * 0.6, h * 0.46, 118, "#ffffff", { italic: true });
    g.fillStyle = "#ffffff"; g.fillRect(x + w * 0.27, h * 0.8, w * 0.66, 8);
  } },
  { w: 700, draw: (g, x, w, h) => { // BAOBAB BANK: teal, tree badge
    g.fillStyle = "#0f7c80"; g.fillRect(x, 0, w, h);
    g.fillStyle = "#f2c230"; g.beginPath(); g.arc(x + 95, h / 2, 82, 0, TAU); g.fill();
    g.fillStyle = "#0f7c80"; g.fillRect(x + 82, h / 2 - 10, 26, 70); g.beginPath(); g.ellipse(x + 95, h / 2 - 22, 58, 30, 0, 0, TAU); g.fill();
    for (const k of [-1, 1]) { g.fillRect(x + 95 + k * 22 - 5, h / 2 - 30, 10, 36); }
    txt(g, "BAOBAB BANK", x + w * 0.6, h / 2, 104, "#ffffff");
  } },
  { w: 760, draw: (g, x, w, h) => { // KUDU AIRWAYS: navy, horns, tagline
    g.fillStyle = "#132a63"; g.fillRect(x, 0, w, h);
    g.strokeStyle = "#e8c45a"; g.lineWidth = 14; g.lineCap = "round";
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x + 100 + k * 14, h * 0.82); g.bezierCurveTo(x + 100 + k * 70, h * 0.6, x + 100 - k * 40, h * 0.35, x + 100 + k * 50, h * 0.1); g.stroke(); }
    txt(g, "KUDU AIRWAYS", x + w * 0.58, h * 0.4, 96, "#ffffff");
    txt(g, "fly the highveld", x + w * 0.58, h * 0.78, 46, "#e8c45a", { w: 600 });
  } },
  { w: 900, draw: (g, x, w, h) => { // hidden: SUBSCRIBE TO THEGEOCIST (globe badge)
    g.fillStyle = "#16161c"; g.fillRect(x, 0, w, h);
    g.strokeStyle = "#ffd23a"; g.lineWidth = 10; g.beginPath(); g.arc(x + 110, h / 2, 70, 0, TAU); g.stroke();
    g.beginPath(); g.ellipse(x + 110, h / 2, 30, 70, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x + 40, h / 2); g.lineTo(x + 180, h / 2); g.stroke();
    txt(g, "SUBSCRIBE TO", x + w * 0.6, h * 0.3, 54, "#ffffff");
    txt(g, "THEGEOCIST", x + w * 0.6, h * 0.66, 112, "#ffd23a");
  } },
  { w: 740, draw: (g, x, w, h) => { // SAVANNA MOBILE: orange, signal arcs
    g.fillStyle = "#f07a1a"; g.fillRect(x, 0, w, h);
    g.strokeStyle = "#ffffff"; g.lineWidth = 12; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x + 70, h * 0.72, i * 34, -Math.PI * 0.5, 0); g.stroke(); }
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + 70, h * 0.72, 12, 0, TAU); g.fill();
    txt(g, "SAVANNA", x + w * 0.58, h * 0.36, 104, "#ffffff"); txt(g, "MOBILE", x + w * 0.58, h * 0.76, 62, "#2a1a10", { w: 800, spacing: 18 });
  } },
  { w: 680, draw: (g, x, w, h) => { // SUNBIRD JUICE: yellow, bird + sun
    g.fillStyle = "#ffd23a"; g.fillRect(x, 0, w, h);
    g.fillStyle = "#f2731a"; g.beginPath(); g.arc(x + 92, h / 2, 64, 0, TAU); g.fill();
    g.fillStyle = "#1f8a4a"; g.beginPath(); g.moveTo(x + 50, h * 0.62); g.quadraticCurveTo(x + 92, h * 0.2, x + 150, h * 0.36); g.quadraticCurveTo(x + 110, h * 0.5, x + 175, h * 0.48); g.quadraticCurveTo(x + 100, h * 0.7, x + 50, h * 0.62); g.fill();
    txt(g, "SUNBIRD", x + w * 0.62, h * 0.38, 100, "#1f8a4a"); txt(g, "100% JUICE", x + w * 0.62, h * 0.78, 54, "#c0392b", { w: 800 });
  } },
  { w: 720, draw: (g, x, w, h) => { // IMPALA MOTORS: black, chrome
    g.fillStyle = "#141518"; g.fillRect(x, 0, w, h);
    const gr = g.createLinearGradient(0, h * 0.2, 0, h * 0.8); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, "#9aa3ad"); gr.addColorStop(1, "#e8ecf0");
    txt(g, "IMPALA", x + w * 0.5, h * 0.42, 120, gr as unknown as string, { spacing: 10 });
    txt(g, "M O T O R S", x + w * 0.5, h * 0.82, 40, "#d23b3b", { w: 700 });
  } },
];
/** 4096 x 256 tile = 12 m of LED board (repeated along the runs); a faint LED dot grid over everything */
export const adLED = () => ctex("adLED", 4096, 256, (g) => {
  let x = 0, i = 0;
  while (x < 4096) {
    const b = BRANDS[i % BRANDS.length], w = Math.min(b.w, 4096 - x);
    g.save(); g.beginPath(); g.rect(x, 0, w, 256); g.clip(); b.draw(g, x, b.w, 256); g.restore();
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x + w - 3, 0, 3, 256);
    x += w; i++;
  }
  g.fillStyle = "rgba(0,0,0,0.16)"; for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 4096, 1);
  for (let xx = 0; xx < 4096; xx += 4) g.fillRect(xx, 0, 1, 256);
});

// ---------------- scoreboard ----------------
export const TEAM: Record<string, string> = { RSA: "SOUTH AFRICA", MEX: "MEXICO", ESP: "SPAIN", NED: "NETHERLANDS", BRA: "BRAZIL", GER: "GERMANY", JPN: "JAPAN", URU: "URUGUAY", UKR: "UKRAINE", POR: "PORTUGAL", TUR: "JUVENTUS", UDI: "UDINESE" };
export type BoardState = { a: FlagCode; b: FlagCode; sa: number; sb: number; clock: string; venue: string; flash?: number; banner?: string };
/** 1024 x 512: venue banner, team names over flag stripes, flip digit boxes, the match clock, the tournament banner */
export const drawBoard2010 = (g: G, s: BoardState) => {
  g.fillStyle = "#0c3b2e"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "rgba(255,255,255,0.03)"; for (let y = 0; y < 512; y += 6) g.fillRect(0, y, 1024, 2);
  g.fillStyle = "#1b3f9e"; g.fillRect(14, 12, 996, 62); g.strokeStyle = "#e8ecf0"; g.lineWidth = 4; g.strokeRect(14, 12, 996, 62);
  txt(g, `★ ${s.venue} ★`, 512, 45, 44, "#ffd23a");
  g.fillStyle = "#e8ecf0"; g.fillRect(511, 86, 3, 104);
  const team = (c: FlagCode, x: number) => {
    const n = TEAM[c] ?? c, px = n.length > 9 ? 50 : 62;
    txt(g, n, x, 124, px, "#f4f6f8");
    drawFlag(g, c, x - 60, 162, 120, 16);
  };
  team(s.a, 262); team(s.b, 762);
  const box = (n: number, x: number) => {
    g.fillStyle = "#06090e"; rr(g, x, 196, 190, 214, 10); g.fill(); g.strokeStyle = "#d8dde4"; g.lineWidth = 5; g.stroke();
    g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(x + 6, 300, 178, 4);
    const fl = s.flash ?? 0;
    txt(g, String(n), x + 95, 306, 190, fl > 0 ? `rgb(255,${Math.round(230 + 25 * fl)},${Math.round(120 + 135 * fl)})` : "#f8f8f2");
  };
  box(s.sa, 168); box(s.sb, 666);
  g.fillStyle = "#e8ecf0"; rr(g, 470, 240, 84, 22, 6); g.fill();
  g.fillStyle = "#06090e"; rr(g, 404, 322, 216, 76, 6); g.fill(); g.strokeStyle = "#ffd23a"; g.lineWidth = 5; g.stroke();
  txt(g, s.clock, 512, 362, s.clock.length > 5 ? 34 : 64, "#ffd23a", { fam: '"DejaVu Sans Mono", monospace', w: 700 });
  g.fillStyle = "#1b3f9e"; g.fillRect(14, 430, 996, 66); g.strokeStyle = "#e8ecf0"; g.lineWidth = 4; g.strokeRect(14, 430, 996, 66);
  txt(g, s.banner ?? "WORLD CUP 2010  ·  SOUTH AFRICA", 512, 465, 42, "#ffd23a");
};

// ---------------- crowds ----------------
export type Crowd10 = "rsa" | "mix" | "ukr" | "bw" | "bra" | "astro";
const PAL10: Record<Crowd10, string[]> = {
  rsa: ["#f5c518", "#f5c518", "#0a7a3d", "#f5c518", "#0a7a3d", "#ffffff", "#e03c31"],
  mix: ["#f5c518", "#0a7a3d", "#3f6fb5", "#d23b3b", "#f4f1ea", "#f08a2c", "#7b5ac9", "#1b2a5c"],
  ukr: ["#ffd700", "#ffd700", "#0057b7", "#ffd700", "#0057b7"],
  bw: ["#16161c", "#f4f4f0", "#16161c", "#f4f4f0", "#3a3d47"],
  bra: ["#ffdf00", "#ffdf00", "#009c3b", "#002776"],
  astro: ["#eef0f4"],
};
const FLAGS10: Record<Crowd10, FlagCode[]> = { rsa: ["RSA"], mix: ["RSA", "ESP", "NED", "BRA", "MEX", "JPN"], ukr: ["UKR"], bw: ["TUR"], bra: ["BRA"], astro: ["RSA"] };
const SKINS10 = ["#8a5a3c", "#6e4630", "#a8714a", "#c99067", "#f5c9a0", "#ffe2c2", "#5a3a28"];
const HAIR10 = ["#1d1512", "#2a201a", "#3a2a20", "#5a3b2a", "#c98a3a"];
const HORNS = ["#f5c518", "#0a7a3d", "#e03c31", "#2f62c9", "#f08a2c", "#ffffff", "#ff5fa2"];
/** 2048 x 1024 = 12 m along the stand x 6 m up the slope (7 rows); up = arms in the air */
export const crowd2010 = (kind: Crowd10, up: boolean) => ctex(`crowd10_${kind}_${up ? 1 : 0}`, 2048, 1024, (g, r) => {
  const pal = PAL10[kind], rows = 7, rowH = 1024 / rows, per = 14, colW = 2048 / per;
  g.fillStyle = "#3a3f5c"; g.fillRect(0, 0, 2048, 1024);
  for (let row = 0; row < rows; row++) {
    const y0 = row * rowH;
    g.fillStyle = "#4a5070"; g.fillRect(0, y0 + rowH * 0.78, 2048, rowH * 0.22);
    g.fillStyle = "#2a2e45"; g.fillRect(0, y0 + rowH * 0.74, 2048, 6);
    g.fillStyle = "#5c6386"; for (let k = 0; k < per * 2; k++) rr(g, k * colW / 2 + 8, y0 + rowH * 0.8, colW / 2 - 16, 10, 4), g.fill(); // seat backs
    for (let k = 0; k < per; k++) {
      if (r() < 0.05) continue;
      const cx = (k + 0.5) * colW + U(r, -18, 18), by = y0 + rowH * 0.8, col = pal[Math.floor(r() * pal.length)];
      const skin = SKINS10[Math.floor(r() * SKINS10.length)], hair = HAIR10[Math.floor(r() * HAIR10.length)];
      const bw = U(r, 46, 58), bh = rowH * 0.4, hr = U(r, 25, 30), hy = by - bh - hr * 0.8;
      const armsUp = up ? r() < 0.9 : r() < 0.08, horn = r() < (kind === "rsa" ? 0.38 : 0.26), flag = !horn && r() < 0.14;
      g.lineJoin = "round"; g.lineCap = "round";
      const arm = (s: number, hx: number, hyy: number) => {
        g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.moveTo(cx + s * bw * 0.4, by - bh + 10); g.quadraticCurveTo(cx + s * (bw * 0.55 + 10), by - bh - 20, hx, hyy); g.stroke();
        g.strokeStyle = col; g.lineWidth = 9; g.beginPath(); g.moveTo(cx + s * bw * 0.4, by - bh + 10); g.quadraticCurveTo(cx + s * (bw * 0.55 + 10), by - bh - 20, hx, hyy); g.stroke();
        g.fillStyle = INK; g.beginPath(); g.arc(hx, hyy, 9, 0, TAU); g.fill();
      };
      if (armsUp && !horn) for (const s of [-1, 1]) arm(s, cx + s * (bw * 0.5 + U(r, 4, 22)), hy - hr - U(r, 18, 34));
      rr(g, cx - bw / 2, by - bh, bw, bh + 8, 20); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
      if (r() < 0.3) { g.fillStyle = col === "#0a7a3d" ? "#f5c518" : "#0a7a3d"; g.fillRect(cx - bw / 2 + 6, by - bh + 14, bw - 12, 6); }
      if (r() < 0.2) { g.fillStyle = r() < 0.5 ? "#0a7a3d" : "#f5c518"; rr(g, cx - bw * 0.4, by - bh - 4, bw * 0.8, 14, 6); g.fill(); g.lineWidth = 3; g.stroke(); }
      g.beginPath(); g.ellipse(cx, hy, hr, hr * 0.96, 0, 0, TAU); g.fillStyle = skin; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
      const hat = r();
      if (kind === "rsa" && hat < 0.22) { // makarapa
        const hc = pal[Math.floor(r() * 3)];
        g.fillStyle = hc === "#0a7a3d" ? "#f5c518" : "#0a7a3d";
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * hr * 0.4, hy - hr * 0.7); g.lineTo(cx + s * hr * 1.4, hy - hr * 1.9); g.lineTo(cx + s * hr * 0.9, hy - hr * 0.6); g.closePath(); g.fill(); g.lineWidth = 3; g.stroke(); }
        g.beginPath(); g.ellipse(cx, hy - hr * 0.25, hr * 1.08, hr * 0.85, 0, Math.PI, TAU); g.fillStyle = hc; g.fill(); g.lineWidth = 4; g.stroke();
        g.fillRect(cx - hr * 1.25, hy - hr * 0.3, hr * 2.5, 7); g.strokeRect(cx - hr * 1.25, hy - hr * 0.3, hr * 2.5, 7);
      } else if (hat < 0.5) { g.beginPath(); g.ellipse(cx, hy - hr * 0.3, hr * 1.02, hr * 0.75, 0, Math.PI, TAU); g.fillStyle = hair; g.fill(); g.lineWidth = 4; g.stroke(); }
      else if (hat < 0.66) { g.beginPath(); g.ellipse(cx, hy - hr * 0.3, hr * 1.04, hr * 0.8, 0, Math.PI, TAU); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.stroke(); g.fillRect(cx, hy - hr * 0.35, hr * 1.3, 6); }
      // face: eyebrows, two eyes, mouth
      g.fillStyle = "#1d1512";
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * hr * 0.32, hy + 1, 3.4, 4.6, 0, 0, TAU); g.fill(); g.fillRect(cx + s * hr * 0.32 - 6, hy - 10 - (armsUp ? 3 : 0), 12, 3); }
      if (horn) { // vuvuzela: from the mouth up and out, a flared bell
        const s = r() < 0.5 ? -1 : 1, hc2 = HORNS[Math.floor(r() * HORNS.length)], ang = U(r, 0.5, 1.1), L = U(r, 70, 95);
        const mx = cx, my = hy + hr * 0.45, ex = mx + s * Math.sin(ang) * L, ey = my - Math.cos(ang) * L;
        g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.stroke();
        g.strokeStyle = hc2; g.lineWidth = 7; g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.stroke();
        g.save(); g.translate(ex, ey); g.rotate(s * ang); g.fillStyle = hc2; g.beginPath(); g.ellipse(0, 0, 15, 7, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.restore();
        arm(s, mx + s * Math.sin(ang) * L * 0.45, my - Math.cos(ang) * L * 0.45);
      } else if (armsUp || r() < 0.3) { g.beginPath(); g.ellipse(cx, hy + hr * 0.45, 6, 7, 0, 0, TAU); g.fillStyle = "#5a1e28"; g.fill(); }
      else { g.strokeStyle = "#1d1512"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 6, hy + hr * 0.42); g.lineTo(cx + 6, hy + hr * 0.42); g.stroke(); }
      if (flag) { // a small flag on a stick over the head
        const fl = FLAGS10[kind][Math.floor(r() * FLAGS10[kind].length)], s = r() < 0.5 ? -1 : 1, fx = cx + s * 30, fy = hy - hr - 60;
        g.strokeStyle = "#d8d8d8"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + s * 26, by - bh + 4); g.lineTo(fx, fy - 30); g.stroke();
        drawFlag(g, fl, fx - (s < 0 ? 60 : 0), fy - 30, 60, 40); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(fx - (s < 0 ? 60 : 0), fy - 30, 60, 40);
        arm(s, cx + s * 26, by - bh - 4);
      }
    }
  }
});

// ---------------- surroundings ----------------
/** 360-degree highveld panorama (4096 x 512): far blue ridge, a city skyline with towers, mine dumps, savanna trees */
export const highveldPano = () => ctex("highveldPano", 4096, 512, (g, r) => {
  g.clearRect(0, 0, 4096, 512);
  g.fillStyle = "#9fb3cf"; g.beginPath(); g.moveTo(0, 512);
  for (let x = 0; x <= 4096; x += 16) g.lineTo(x, 380 - 40 * Math.abs(Math.sin(x * 0.0021)) - 18 * Math.sin(x * 0.009));
  g.lineTo(4096, 512); g.fill();
  // skyline (one arc of the circle): towers with lit windows
  for (let i = 0; i < 70; i++) {
    const x = 900 + i * 26 + U(r, -6, 6), w = U(r, 16, 34), h = U(r, 40, 150) * (1 - Math.abs(i - 35) / 50);
    g.fillStyle = ["#7d8aa3", "#6e7b95", "#8f9bb0", "#a2adbf"][i % 4]; g.fillRect(x, 400 - h, w, h + 20);
    g.fillStyle = "rgba(255,240,190,0.55)"; for (let y = 400 - h + 6; y < 396; y += 9) for (let xx = x + 3; xx < x + w - 3; xx += 6) if (r() < 0.3) g.fillRect(xx, y, 3, 4);
  }
  g.fillStyle = "#7d8aa3"; g.fillRect(1820, 230, 8, 170); g.beginPath(); g.ellipse(1824, 250, 22, 10, 0, 0, TAU); g.fill(); // TV tower
  // mine dumps (flat-topped yellow hills)
  for (const x0 of [300, 2600, 3300]) { g.fillStyle = "#cdbd8a"; g.beginPath(); g.moveTo(x0, 412); g.lineTo(x0 + 70, 380); g.lineTo(x0 + 230, 380); g.lineTo(x0 + 300, 412); g.fill(); }
  // the rest of the city, far off in the haze, all the way round
  for (let x = 0; x < 4096; x += 7) {
    const h = U(r, 4, 22) * (0.6 + 0.4 * Math.abs(Math.sin(x * 0.003))), w = U(r, 6, 14);
    g.fillStyle = ["#a3adbd", "#9aa5b6", "#acb5c3", "#95a0b2"][Math.floor(r() * 4)]; g.fillRect(x, 410 - h, w, h + 4);
  }
  g.fillStyle = "#a9b3c1"; g.fillRect(0, 408, 4096, 104);
  g.fillStyle = "rgba(150,160,175,0.6)"; for (let i = 0; i < 900; i++) g.fillRect(r() * 4096, 410 + r() * 100, U(r, 3, 9), U(r, 2, 5));
});
/** dry highveld grass ground (512 px = 8 m) */
export const veldHD = () => ctex("veldHD", 512, 512, (g, r) => {
  g.fillStyle = "#a9a464"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) { g.strokeStyle = r() < 0.5 ? "rgba(200,190,120,0.5)" : "rgba(110,120,60,0.45)"; g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -3, 3), y - U(r, 5, 12)); g.stroke(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(140,110,70,0.25)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, U(r, 10, 40), U(r, 6, 20), 0, 0, TAU); g.fill(); }
});
/** concourse / car-park asphalt around the stadium */
export const asphaltHD = () => ctex("asphaltHD", 512, 512, (g, r) => {
  g.fillStyle = "#6c6f78"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.fillStyle = "rgba(245,245,240,0.8)"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 6, 200);
});

// ---------------- studio ----------------
/** cyclorama: deep navy to black radial with a soft floor glow and faint hex pattern */
export const studioBack = () => ctex("studioBack", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 600, 40, 512, 600, 760);
  gr.addColorStop(0, "#2f4a8a"); gr.addColorStop(0.45, "#1a2a55"); gr.addColorStop(1, "#070a16");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(140,180,255,0.07)"; g.lineWidth = 2;
  for (let y = 0; y < 1024; y += 52) for (let x = (y / 52) % 2 ? 30 : 0; x < 1024; x += 60) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); } g.closePath(); g.stroke(); }
});
/** the "on paper" blueprint: a ball drawing, dimension lines, three green ticks */
export const blueprint = () => ctex("blueprint", 1024, 720, (g) => {
  g.fillStyle = "#1d5fae"; g.fillRect(0, 0, 1024, 720);
  g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1; for (let x = 0; x < 1024; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 720); g.stroke(); } for (let y = 0; y < 720; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.beginPath(); g.arc(330, 360, 200, 0, TAU); g.stroke();
  for (const a of [0.3, 1.9, 3.5, 5.1]) { g.beginPath(); g.arc(330 + Math.cos(a) * 60, 360 + Math.sin(a) * 60, 150, a + 2.2, a + 3.6); g.stroke(); }
  g.setLineDash([12, 8]); g.beginPath(); g.moveTo(110, 360); g.lineTo(550, 360); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(130, 600); g.lineTo(530, 600); g.stroke(); for (const x of [130, 530]) { g.beginPath(); g.moveTo(x, 585); g.lineTo(x, 615); g.stroke(); }
  txt(g, "CIRCUMFERENCE 69 cm", 330, 640, 30, "#ffffff", { w: 700 });
  txt(g, "8 PANELS", 330, 120, 38, "#ffffff", { w: 800, spacing: 6 });
  const rows = ["ROUNDER", "SMOOTHER", "PERFECT"];
  rows.forEach((t, i) => {
    const y = 230 + i * 130;
    g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.strokeRect(620, y - 34, 68, 68);
    txt(g, t, 860, y, 50, "#ffffff", { w: 800 });
  });
  g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 3; g.strokeRect(14, 14, 996, 692);
  txt(g, "DESIGN SHEET  JB-2010  REV. 8", 860, 680, 22, "rgba(255,255,255,0.8)", { w: 600 });
});
/** a green tick (blueprint check boxes) */
export const tickTex = () => ctex("tick", 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128); g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = INK; g.lineWidth = 30; g.beginPath(); g.moveTo(18, 66); g.lineTo(50, 98); g.lineTo(110, 24); g.stroke();
  g.strokeStyle = "#3ddc6a"; g.lineWidth = 18; g.beginPath(); g.moveTo(18, 66); g.lineTo(50, 98); g.lineTo(110, 24); g.stroke();
});

// ---------------- supermarket ----------------
const PRODUCT_COLS = ["#d23b3b", "#2f62c9", "#f2c230", "#2f8a4f", "#f08a2c", "#7b5ac9", "#f4f1ea", "#1fb5b5", "#ff7aa8"];
/** a 2 m x 2 m shelf face: four shelves of boxes, cans and bottles with little labels */
export const shelfHD = (key: string, seed: number) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = "#e9e6de"; g.fillRect(0, 0, 1024, 1024);
  for (let s = 0; s < 4; s++) {
    const y1 = 230 + s * 250;
    let x = 10;
    const kind = (s + seed) % 3;
    while (x < 1000) {
      const c = PRODUCT_COLS[Math.floor(r() * PRODUCT_COLS.length)];
      if (kind === 0) { const w = U(r, 70, 110), h = U(r, 130, 190); g.fillStyle = c; g.fillRect(x, y1 - h, w, h); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, y1 - h, w, h); g.fillStyle = "#ffffff"; g.fillRect(x + 8, y1 - h * 0.7, w - 16, h * 0.3); g.fillStyle = c; g.fillRect(x + 14, y1 - h * 0.62, w - 28, 8); x += w + 4; }
      else if (kind === 1) { const w = 56; for (let k = 0; k < 2; k++) { const yy = y1 - (k + 1) * 92; g.fillStyle = c; rr(g, x, yy, w, 88, 10); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(x + 6, yy + 30, w - 12, 18); } x += w + 6; }
      else { const w = 50, h = U(r, 160, 200); g.fillStyle = c; rr(g, x + 8, y1 - h, w - 16, h * 0.35, 8); g.fill(); rr(g, x, y1 - h * 0.7, w, h * 0.7, 14); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fillStyle = "#ffffff"; g.fillRect(x + 4, y1 - h * 0.45, w - 8, 26); x += w + 8; }
    }
    g.fillStyle = "#b9bcc4"; g.fillRect(0, y1, 1024, 22); g.fillStyle = "#8a8f99"; g.fillRect(0, y1 + 22, 1024, 6);
    for (let k = 0; k < 4; k++) { const px = 60 + k * 250; g.fillStyle = "#ffd23a"; g.fillRect(px, y1 + 2, 74, 20); txt(g, `R${(9 + ((k * 7 + s * 3 + seed) % 40)).toString()}.99`, px + 37, y1 + 12, 15, "#16161c", { w: 800 }); }
  }
  g.fillStyle = "#9aa0aa"; g.fillRect(0, 0, 1024, 16); g.fillRect(0, 0, 14, 1024); g.fillRect(1010, 0, 14, 1024);
});
/** the bargain-bin price card */
export const priceCard = () => ctex("priceCard", 512, 384, (g) => {
  g.fillStyle = "#ffd23a"; g.fillRect(0, 0, 512, 384); g.strokeStyle = "#d4161c"; g.lineWidth = 18; g.strokeRect(9, 9, 494, 366);
  txt(g, "SPECIAL!", 256, 78, 70, "#d4161c");
  txt(g, "FOOTBALLS", 256, 150, 52, "#16161c", { w: 800 });
  txt(g, "R29", 236, 270, 150, "#d4161c"); txt(g, ".99", 400, 228, 60, "#d4161c");
});
/** aisle sign hanging from the ceiling */
export const aisleSign = () => ctex("aisleSign", 1024, 256, (g) => {
  g.fillStyle = "#0f7c80"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#ffffff"; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 246);
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(120, 128, 70, 0, TAU); g.fill(); txt(g, "7", 120, 132, 100, "#0f7c80");
  txt(g, "SPORTS · TOYS", 600, 128, 84, "#ffffff");
});
/** cheap supermarket ball: white with blue stars */
export const cheapBallTex = () => ctex("cheapBall", 1024, 512, (g) => {
  g.fillStyle = "#f6f6f2"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9; i++) {
    const x = (i * 128 + 64) % 1024, y = 140 + (i % 3) * 120, r0 = 46;
    g.fillStyle = i % 2 ? "#2f62c9" : "#d23b3b";
    g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr0 = k % 2 ? r0 * 0.45 : r0; g.lineTo(x + Math.cos(a) * rr0 * 1.6, y + Math.sin(a) * rr0); } g.closePath(); g.fill();
  }
  g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 4; for (let x = 0; x < 1024; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
});
/** supermarket floor: big glossy cream tiles */
export const marketFloor = () => ctex("marketFloor", 1024, 1024, (g, r) => {
  const n = 4, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = (i + j) % 2 ? "#ece6d8" : "#e2dccd"; g.fillRect(i * s, j * s, s, s);
    for (let k = 0; k < 20; k++) { g.fillStyle = "rgba(120,110,100,0.05)"; g.beginPath(); g.arc(i * s + r() * s, j * s + r() * s, U(r, 4, 16), 0, TAU); g.fill(); }
  }
  g.strokeStyle = "rgba(90,90,100,0.3)"; g.lineWidth = 3;
  for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k * s); g.lineTo(1024, k * s); g.stroke(); }
});

// ---------------- the wind-tunnel lab ----------------
/** lab wall: pale grey panels with rivets and a yellow-black hazard stripe at the bottom */
export const labWall = () => ctex("labWall", 1024, 1024, (g, r) => {
  g.fillStyle = "#c9cfd8"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.06})`; g.fillRect(i * 256 + 4, j * 256 + 4, 248, 248);
    g.fillStyle = "#9aa3ad"; for (const [x, y] of [[14, 14], [242, 14], [14, 242], [242, 242]]) { g.beginPath(); g.arc(i * 256 + x, j * 256 + y, 5, 0, TAU); g.fill(); }
  }
  g.strokeStyle = "#a9b0bb"; g.lineWidth = 4; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 256, 0); g.lineTo(k * 256, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k * 256); g.lineTo(1024, k * 256); g.stroke(); }
  for (let x = -100; x < 1100; x += 80) { g.fillStyle = "#f2c230"; g.beginPath(); g.moveTo(x, 1024); g.lineTo(x + 40, 1024); g.lineTo(x + 100, 944); g.lineTo(x + 60, 944); g.fill(); }
  g.fillStyle = "#16161c"; for (let x = -60; x < 1100; x += 80) { g.beginPath(); g.moveTo(x, 1024); g.lineTo(x + 40, 1024); g.lineTo(x + 100, 944); g.lineTo(x + 60, 944); g.fill(); }
});
export const labSign = () => ctex("labSign", 1024, 256, (g) => {
  g.fillStyle = "#16161c"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#f2c230"; g.lineWidth = 8; g.strokeRect(8, 8, 1008, 240);
  txt(g, "AERODYNAMICS LAB", 512, 92, 80, "#ffffff");
  txt(g, "WIND TUNNEL 2  ·  TEST IN PROGRESS", 512, 182, 44, "#f2c230", { w: 700 });
});
/** rocket poster on the lab wall */
export const rocketPoster = () => ctex("rocketPoster", 512, 720, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, "#0b1030"); gr.addColorStop(1, "#2a3a8a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 720);
  g.fillStyle = "#ffffff"; for (let i = 0; i < 60; i++) g.fillRect((i * 137) % 512, (i * 211) % 560, 3, 3);
  g.fillStyle = "#f4f1ea"; g.beginPath(); g.moveTo(256, 120); g.quadraticCurveTo(320, 250, 300, 460); g.lineTo(212, 460); g.quadraticCurveTo(192, 250, 256, 120); g.fill();
  g.fillStyle = "#d23b3b"; g.beginPath(); g.moveTo(212, 400); g.lineTo(160, 500); g.lineTo(214, 470); g.fill(); g.beginPath(); g.moveTo(300, 400); g.lineTo(352, 500); g.lineTo(298, 470); g.fill();
  g.fillStyle = "#3fb8d6"; g.beginPath(); g.arc(256, 260, 24, 0, TAU); g.fill();
  g.fillStyle = "#f2a23a"; g.beginPath(); g.moveTo(222, 470); g.quadraticCurveTo(256, 600, 290, 470); g.fill();
  txt(g, "REACH FOR", 256, 600, 52, "#ffffff"); txt(g, "THE STARS", 256, 660, 52, "#f2c230");
});
/** control-desk monitor: a live drag graph and a smoke readout */
export const monitorTex = (k: number) => ctex("monitor" + k, 512, 320, (g, r) => {
  g.fillStyle = "#0b1a14"; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = "rgba(80,255,160,0.18)"; g.lineWidth = 1; for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 320); g.stroke(); } for (let y = 0; y < 320; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = k ? "#ffb84a" : "#5cff9a"; g.lineWidth = 4; g.beginPath();
  for (let x = 0; x < 512; x += 4) { const v = k ? 160 + 70 * Math.sin(x * 0.05) * Math.sin(x * 0.013 + r()) : 230 - 140 / (1 + Math.exp(-(x - 300) / 30)); g.lineTo(x, v); }
  g.stroke();
  txt(g, k ? "LATERAL FORCE" : "DRAG vs SPEED", 140, 26, 24, "#c8ffe0", { w: 700 });
});
/** speed dial (km/h), the needle drawn separately; 0..140 over 240 degrees */
export const speedDial = () => ctex("speedDial", 768, 768, (g) => {
  g.clearRect(0, 0, 768, 768);
  g.fillStyle = "#101522"; g.beginPath(); g.arc(384, 384, 360, 0, TAU); g.fill(); g.strokeStyle = "#e8ecf0"; g.lineWidth = 16; g.stroke();
  const ang = (v: number) => (-210 + (v / 140) * 240) * (Math.PI / 180);
  g.strokeStyle = "rgba(255,80,60,0.85)"; g.lineWidth = 46; g.beginPath(); g.arc(384, 384, 290, ang(70), ang(80)); g.stroke();
  for (let v = 0; v <= 140; v += 10) {
    const a = ang(v), big = v % 20 === 0;
    g.strokeStyle = "#e8ecf0"; g.lineWidth = big ? 8 : 4; g.beginPath(); g.moveTo(384 + Math.cos(a) * 320, 384 + Math.sin(a) * 320); g.lineTo(384 + Math.cos(a) * (big ? 270 : 292), 384 + Math.sin(a) * (big ? 270 : 292)); g.stroke();
    if (big) txt(g, String(v), 384 + Math.cos(a) * 228, 384 + Math.sin(a) * 228, 44, "#e8ecf0", { w: 800 });
  }
  txt(g, "km/h", 384, 560, 56, "#ffd23a");
});
/** altitude ruler: sea level to 2,000 m with Johannesburg marked */
export const altRuler = () => ctex("altRuler", 512, 1536, (g) => {
  g.clearRect(0, 0, 512, 1536);
  g.fillStyle = "rgba(16,21,34,0.88)"; rr(g, 20, 20, 472, 1496, 30); g.fill(); g.strokeStyle = "#e8ecf0"; g.lineWidth = 8; g.stroke();
  const y = (m: number) => 1420 - (m / 2000) * 1300;
  g.strokeStyle = "#e8ecf0"; g.lineWidth = 6; g.beginPath(); g.moveTo(150, y(0)); g.lineTo(150, y(2000)); g.stroke();
  for (let m = 0; m <= 2000; m += 250) { g.lineWidth = m % 500 ? 3 : 6; g.beginPath(); g.moveTo(150, y(m)); g.lineTo(m % 500 ? 180 : 200, y(m)); g.stroke(); if (m % 500 === 0) txt(g, `${m} m`, 290, y(m), 44, "#e8ecf0", { w: 800 }); }
  g.fillStyle = "#3fb8d6"; g.fillRect(40, y(0), 432, 1420 + 40 - y(0) - 40); txt(g, "SEA LEVEL", 256, y(0) + 46, 40, "#ffffff");
  g.fillStyle = "#ffd23a"; g.beginPath(); g.moveTo(150, y(1753)); g.lineTo(110, y(1753) - 26); g.lineTo(110, y(1753) + 26); g.fill();
  g.strokeStyle = "#ffd23a"; g.lineWidth = 8; g.beginPath(); g.moveTo(150, y(1753)); g.lineTo(470, y(1753)); g.stroke();
  txt(g, "1,753 m", 330, y(1753) - 52, 64, "#ffd23a"); txt(g, "JOHANNESBURG", 300, y(1753) + 50, 40, "#ffd23a", { w: 800 });
});
