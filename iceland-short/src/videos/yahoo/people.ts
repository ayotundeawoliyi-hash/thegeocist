// The cast, drawn like the reference: a big white ball head with soft grey shading and a dark-brown ink outline,
// an acorn-cap of hair (brown / black bob / grey / bald), a little antenna with a coloured ball, dot / lidded / happy
// eyes or shades, a small egg torso in a brand-coloured jacket with a round logo badge, thin dark stick arms with
// ball hands and thin stick legs ending in coloured shoes. Everything is in units of u = H / 100 on a W x H card.
import { drawLogo, LogoName, FONT, rr } from "./logos";

type G = CanvasRenderingContext2D;
export const INK = "#2a1c1a", LEG = "#3a2521";

export type Hair = "cap" | "bob" | "grey" | "bald" | "spiky" | "bun";
export type Eyes = "dot" | "lidded" | "happy" | "wide" | "shades" | "round" | "angry" | "closed";
export type Mouth = "smile" | "grin" | "o" | "flat" | "smirk" | "frown" | "teeth" | "laugh";
export type Top = { kind: "jacket" | "vest" | "suit" | "hoodie" | "tee" | "polo"; col: string; col2?: string; badge?: LogoName; print?: LogoName };
export type Look = { hair: Hair; hairCol?: string; eyes: Eyes; mouth: Mouth; top: Top; shoes: string; antenna?: string | null; brows?: boolean; blush?: boolean };
export type Arms = "down" | "hips" | "front" | "up" | "wave" | "point" | "hold" | "shrug" | "chin" | "type" | "fist";
export type Legs = "stand" | "walkA" | "walkB" | "sit" | "wide";
export type PropK = null | "check" | "bag" | "phone" | "briefcase" | "mug" | "mic" | "paper" | "laptop";
export type Pose = { arms: Arms; legs: Legs; face?: -1 | 0 | 1; prop?: PropK; propText?: string };

const shadeHex = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k >= 1 ? c + (255 - c) * (k - 1) : c * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2); };
const line = (g: G, pts: [number, number][], w: number, col: string) => {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 3) g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  else for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.lineWidth = w; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round"; g.stroke();
};

/** draw one character on a W x H canvas (feet at 96 % of H, antenna ball near the top) */
export function drawPerson(g: G, W: number, H: number, L: Look, P: Pose) {
  const u = H / 100, cx = W / 2, d = P.face ?? 0, ow = 1.05 * u;
  g.save(); g.clearRect(0, 0, W, H);
  const sit = P.legs === "sit";
  const torsoY = sit ? 57 * u : 51 * u, headY = torsoY - 26.5 * u;
  const hx = cx + d * 0.8 * u, fx = hx + d * 3.2 * u; // head centre, face centre

  // ---- antenna stalk (behind the head) ----
  if (L.antenna) line(g, [[hx - d * 1.5 * u, headY - 12 * u], [hx - d * 2.6 * u, headY - 22 * u]], 0.6 * u, INK);

  // ---- legs + shoes ----
  const hipY = torsoY + 11 * u, fy = 95.5 * u;
  type Leg = { hip: [number, number]; knee?: [number, number]; foot: [number, number] };
  let legs: Leg[];
  if (P.legs === "sit") legs = [-1, 1].map((s) => ({ hip: [cx + s * 4.5 * u, hipY], knee: [cx + s * 6 * u, hipY + 9 * u], foot: [cx + s * 6.5 * u, fy - 3 * u] }));
  else if (P.legs === "walkA") legs = [{ hip: [cx - 4 * u, hipY], knee: [cx - 7 * u, hipY + 16 * u], foot: [cx - 10 * u, fy] }, { hip: [cx + 4 * u, hipY], knee: [cx + 6.5 * u, hipY + 15 * u], foot: [cx + 8 * u, fy - 1.5 * u] }];
  else if (P.legs === "walkB") legs = [{ hip: [cx - 4 * u, hipY], knee: [cx - 4.5 * u, hipY + 16 * u], foot: [cx - 4 * u, fy - 1 * u] }, { hip: [cx + 4 * u, hipY], knee: [cx + 4.5 * u, hipY + 16 * u], foot: [cx + 5 * u, fy] }];
  else if (P.legs === "wide") legs = [-1, 1].map((s) => ({ hip: [cx + s * 4.5 * u, hipY], knee: [cx + s * 8 * u, hipY + 15 * u], foot: [cx + s * 10 * u, fy] }));
  else legs = [-1, 1].map((s) => ({ hip: [cx + s * 4.3 * u, hipY], knee: [cx + s * 4.9 * u, hipY + 15 * u], foot: [cx + s * 5.2 * u, fy] }));
  for (const lg of legs) line(g, lg.knee ? [lg.hip, lg.knee, lg.foot] : [lg.hip, lg.foot], 1.35 * u, LEG);
  for (const lg of legs) {
    const [x, y] = lg.foot;
    ell(g, x + d * 0.9 * u, y + 0.2 * u, 2.5 * u, 1.45 * u); g.fillStyle = L.shoes; g.fill(); g.lineWidth = 0.6 * u; g.strokeStyle = INK; g.stroke();
    ell(g, x + d * 0.9 * u - 0.6 * u, y - 0.4 * u, 1.1 * u, 0.45 * u); g.fillStyle = "rgba(255,255,255,0.25)"; g.fill();
  }

  // ---- arms (pose table: elbow, hand per side, s = -1 left / +1 right of the picture) ----
  const shY = torsoY - 8.5 * u;
  const A = (s: number): [[number, number], [number, number]] => {
    const X = (k: number) => cx + s * k * u, Y = (k: number) => torsoY + k * u;
    switch (P.arms) {
      case "hips": return [[X(17), Y(0)], [X(11.5), Y(6)]];
      case "front": return [[X(14.5), Y(3)], [X(3.2), Y(6.5)]];
      case "up": return [[X(19), Y(-16)], [X(19.5), Y(-26)]];
      case "wave": return s > 0 ? [[X(18), Y(-13)], [X(21), Y(-22)]] : [[X(14), Y(3)], [X(13.5), Y(12)]];
      case "point": return s === (d || 1) ? [[X(19), Y(-6)], [X(28), Y(-8)]] : [[X(14), Y(3)], [X(13.5), Y(12)]];
      case "hold": return P.prop === "check" ? [[X(17), Y(5)], [X(15.2), Y(-1)]] : [[X(14.5), Y(2)], [X(6.5), Y(-2)]];
      case "shrug": return [[X(18), Y(-2)], [X(22.5), Y(-8)]];
      case "chin": return s === (d || 1) ? [[X(14), Y(2)], [X(5), Y(-12.5)]] : [[X(14.5), Y(3)], [X(3.5), Y(5)]];
      case "type": return [[X(15), Y(2)], [X(7), Y(4.5)]];
      case "fist": return s > 0 ? [[X(18), Y(-12)], [X(17.5), Y(-22)]] : [[X(17), Y(0)], [X(11.5), Y(6)]];
      default: return [[X(14), Y(3)], [X(13.5), Y(12.5)]];
    }
  };

  // ---- torso ----
  const trx = 12.2 * u, try_ = 13.6 * u;
  const torso = () => { g.beginPath(); g.moveTo(cx, torsoY - try_);
    g.bezierCurveTo(cx + trx * 0.8, torsoY - try_, cx + trx * 1.08, torsoY + try_ * 0.35, cx + trx * 0.88, torsoY + try_ * 0.8);
    g.bezierCurveTo(cx + trx * 0.6, torsoY + try_ * 1.08, cx - trx * 0.6, torsoY + try_ * 1.08, cx - trx * 0.88, torsoY + try_ * 0.8);
    g.bezierCurveTo(cx - trx * 1.08, torsoY + try_ * 0.35, cx - trx * 0.8, torsoY - try_, cx, torsoY - try_); g.closePath(); };
  const T = L.top, base = T.kind === "vest" ? "#f1efe9" : T.col;
  const grad = g.createLinearGradient(cx - trx, torsoY - try_, cx + trx, torsoY + try_);
  grad.addColorStop(0, shadeHex(base, 1.12)); grad.addColorStop(0.55, base); grad.addColorStop(1, shadeHex(base, 0.78));
  torso(); g.fillStyle = grad; g.fill();
  g.save(); torso(); g.clip();
  const zx = cx + d * 2 * u;
  if (T.kind === "vest") { // brand panels down both sides with white piping (ChatGPT-style vest)
    for (const s of [-1, 1]) {
      g.fillStyle = T.col; g.fillRect(cx + s * 3.2 * u - (s < 0 ? 6 * u : 0), torsoY - try_, 6 * u, try_ * 2.2);
      g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(cx + s * 5.6 * u - 0.5 * u, torsoY - try_, 0.9 * u, try_ * 2.2);
    }
  } else if (T.kind === "suit") {
    g.fillStyle = "#f6f6f2"; g.beginPath(); g.moveTo(zx - 4.2 * u, torsoY - try_); g.lineTo(zx, torsoY + 1 * u); g.lineTo(zx + 4.2 * u, torsoY - try_); g.closePath(); g.fill();
    g.fillStyle = T.col2 ?? "#c22"; g.beginPath(); g.moveTo(zx - 0.9 * u, torsoY - 9.5 * u); g.lineTo(zx + 0.9 * u, torsoY - 9.5 * u); g.lineTo(zx + 1.3 * u, torsoY - 0.5 * u); g.lineTo(zx, torsoY + 1.2 * u); g.lineTo(zx - 1.3 * u, torsoY - 0.5 * u); g.closePath(); g.fill();
    line(g, [[zx - 4.2 * u, torsoY - try_], [zx - 0.5 * u, torsoY + 2 * u]], 0.5 * u, INK); line(g, [[zx + 4.2 * u, torsoY - try_], [zx + 0.5 * u, torsoY + 2 * u]], 0.5 * u, INK);
    line(g, [[zx, torsoY + 2 * u], [zx, torsoY + 12 * u]], 0.4 * u, "rgba(0,0,0,0.35)");
    for (const by of [5, 8.5]) { ell(g, zx + 0.9 * u, torsoY + by * u, 0.55 * u, 0.55 * u); g.fillStyle = INK; g.fill(); }
  } else if (T.kind === "hoodie") {
    g.beginPath(); g.arc(cx + d * 0.6 * u, torsoY - try_ + 0.5 * u, 7.5 * u, 0.15, Math.PI - 0.15); g.lineWidth = 1.6 * u; g.strokeStyle = shadeHex(T.col, 0.75); g.stroke();
    for (const s of [-1, 1]) line(g, [[zx + s * 1.6 * u, torsoY - 6 * u], [zx + s * 1.8 * u, torsoY + 1 * u]], 0.45 * u, "#f4f4f4");
    g.beginPath(); g.moveTo(zx - 6 * u, torsoY + 11 * u); g.quadraticCurveTo(zx - 5 * u, torsoY + 4 * u, zx, torsoY + 4 * u); g.quadraticCurveTo(zx + 5 * u, torsoY + 4 * u, zx + 6 * u, torsoY + 11 * u); g.lineWidth = 0.5 * u; g.strokeStyle = shadeHex(T.col, 0.6); g.stroke();
  } else if (T.kind === "tee" || T.kind === "polo") {
    g.beginPath(); g.arc(cx + d * 0.6 * u, torsoY - try_ - 1 * u, 5 * u, 0.3, Math.PI - 0.3); g.lineWidth = 0.7 * u; g.strokeStyle = shadeHex(T.col, 0.6); g.stroke();
    if (T.kind === "polo") { g.fillStyle = shadeHex(T.col, 0.9); g.beginPath(); g.moveTo(zx - 4 * u, torsoY - try_ + 1 * u); g.lineTo(zx, torsoY - try_ + 5 * u); g.lineTo(zx + 4 * u, torsoY - try_ + 1 * u); g.closePath(); g.fill(); }
  } else { // jacket: zip, collar, pocket
    line(g, [[zx, torsoY - try_ + 2 * u], [zx + d * 0.6 * u, torsoY + try_]], 0.55 * u, shadeHex(T.col, 0.55));
    for (const s of [-1, 1]) { g.fillStyle = shadeHex(T.col, 0.88); g.beginPath(); g.moveTo(zx, torsoY - try_ + 4 * u); g.lineTo(zx + s * 5.5 * u, torsoY - try_ - 0.5 * u); g.lineTo(zx + s * 1.5 * u, torsoY - try_ - 0.5 * u); g.closePath(); g.fill(); }
    rr(g, cx + (d >= 0 ? 1.5 : -8) * u, torsoY + 3 * u, 6.5 * u, 4 * u, 0.6 * u); g.fillStyle = shadeHex(T.col, 0.82); g.fill(); g.lineWidth = 0.45 * u; g.strokeStyle = shadeHex(T.col, 0.5); g.stroke();
  }
  // form shade on the far-from-light side
  const sh = g.createRadialGradient(cx - 5 * u, torsoY - 7 * u, 2 * u, cx - 2 * u, torsoY - 2 * u, 17 * u);
  sh.addColorStop(0, "rgba(255,255,255,0.12)"); sh.addColorStop(0.6, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(40,20,40,0.22)");
  g.fillStyle = sh; g.fillRect(cx - trx * 1.2, torsoY - try_ * 1.2, trx * 2.4, try_ * 2.4);
  g.restore();
  torso(); g.lineWidth = ow; g.strokeStyle = INK; g.stroke();
  // badge / print
  if (T.badge) {
    const bx = cx + (d > 0 ? -4.6 : d < 0 ? 4.6 : -5.2) * u, by = torsoY - 5.2 * u, br = 3.1 * u;
    ell(g, bx, by, br, br); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 0.45 * u; g.strokeStyle = INK; g.stroke();
    g.save(); ell(g, bx, by, br * 0.92, br * 0.92); g.clip(); drawLogo(g, T.badge, bx - br * 0.8, by - br * 0.8, br * 1.6, br * 1.6); g.restore();
  }
  if (T.print) { g.save(); torso(); g.clip(); drawLogo(g, T.print, cx - 8 * u + d * u, torsoY - 4.5 * u, 16 * u, 7 * u); g.restore(); }

  // ---- arms over the torso + hands + props ----
  const hands: [number, number][] = [];
  for (const s of [-1, 1]) {
    const [el, ha] = A(s), sx = cx + s * 10.2 * u;
    line(g, [[sx, shY], el, ha], 1.15 * u, INK);
    hands.push(ha);
  }
  drawProp(g, P, hands, u, d);
  for (const h of hands) { ell(g, h[0], h[1], 1.6 * u, 1.6 * u); g.fillStyle = INK; g.fill(); }

  // ---- head ----
  const hrx = 16.4 * u, hry = 15.4 * u;
  const hg = g.createRadialGradient(hx - 6 * u, headY - 6 * u, 1 * u, hx - 1 * u, headY + 1 * u, 19 * u);
  hg.addColorStop(0, "#fbfbfc"); hg.addColorStop(0.55, "#efeff2"); hg.addColorStop(1, "#cfcfd6");
  ell(g, hx, headY, hrx, hry); g.fillStyle = hg; g.fill();
  g.save(); ell(g, hx, headY, hrx, hry); g.clip();
  ell(g, hx + 7 * u, headY + 10 * u, 13 * u, 7 * u, -0.5); g.fillStyle = "rgba(110,105,130,0.13)"; g.fill();
  g.restore();
  if (L.blush) for (const s of [-1, 1]) { ell(g, fx + s * 7.2 * u, headY + 6.4 * u, 2.2 * u, 1.2 * u); g.fillStyle = "rgba(240,120,130,0.35)"; g.fill(); }
  ell(g, hx, headY, hrx, hry); g.lineWidth = ow; g.strokeStyle = INK; g.stroke();

  // ---- hair ----
  drawHair(g, L, hx, headY, hrx, hry, u, d, ow);

  // ---- face ----
  drawFace(g, L, fx, headY, u, d);

  // ---- antenna ball ----
  if (L.antenna) {
    const ax = hx - d * 2.6 * u, ay = headY - 22 * u;
    ell(g, ax, ay, 1.45 * u, 1.45 * u); g.fillStyle = L.antenna; g.fill(); g.lineWidth = 0.45 * u; g.strokeStyle = INK; g.stroke();
    ell(g, ax - 0.45 * u, ay - 0.45 * u, 0.45 * u, 0.45 * u); g.fillStyle = "rgba(255,255,255,0.7)"; g.fill();
  }
  g.restore();
}

function drawHair(g: G, L: Look, hx: number, hy: number, rx: number, ry: number, u: number, d: number, ow: number) {
  if (L.hair === "bald") return;
  const col = L.hairCol ?? (L.hair === "grey" ? "#c9c8cc" : L.hair === "bob" ? "#2b2426" : "#7b4a2b");
  const ex = hx - d * 0.6 * u, ey = hy - 0.9 * u, Rx = rx + 1.1 * u, Ry = ry + 1.1 * u; // the cap sits a bit proud of the skull
  const shell = () => { g.beginPath(); g.ellipse(ex, ey, Rx, Ry, 0, 0, Math.PI * 2); };
  // the hair region (before clipping to the shell): everything above the hairline
  const region = () => {
    g.beginPath();
    if (L.hair === "bob") {
      const yb = hy + 10.5 * u, fl = hx - 0.72 * rx + d * 1.5 * u, fr = hx + 0.72 * rx + d * 1.5 * u, ft = hy - 5.8 * u;
      g.moveTo(hx - 2 * rx, yb); g.lineTo(fl, yb); g.lineTo(fl, ft + 2.5 * u); g.quadraticCurveTo(fl, ft, fl + 2.5 * u, ft);
      g.lineTo(fr - 2.5 * u, ft); g.quadraticCurveTo(fr, ft, fr, ft + 2.5 * u); g.lineTo(fr, yb); g.lineTo(hx + 2 * rx, yb);
      g.lineTo(hx + 2 * rx, hy - 2 * ry); g.lineTo(hx - 2 * rx, hy - 2 * ry); g.closePath();
      return;
    }
    const s = d === 0 ? 1 : d, back = d === 0 ? 1.5 : 4.5, front = d === 0 ? 1.5 : -1.5, peakX = hx + d * 3 * u, peakY = hy - (L.hair === "spiky" ? 7 : 8.2) * u;
    const xB = hx - s * 1.4 * rx, xF = hx + s * 1.4 * rx;
    g.moveTo(xB, hy + back * u);
    g.bezierCurveTo(hx - s * 0.7 * rx, hy + back * u - 1 * u, peakX - s * 6 * u, peakY - 1.5 * u, peakX, peakY);
    if (L.hair === "spiky") { for (let k = 1; k <= 4; k++) g.lineTo(peakX + s * k * 2.6 * u, peakY + (k % 2 ? 2.4 : -0.6) * u + k * 0.9 * u); }
    g.bezierCurveTo(peakX + s * 7 * u, peakY + 0.5 * u, hx + s * rx * 0.95, hy + front * u - 2 * u, xF, hy + front * u);
    g.lineTo(xF, hy - 2 * ry); g.lineTo(xB, hy - 2 * ry); g.closePath();
  };
  g.save(); shell(); g.clip();
  region();
  const hg = g.createLinearGradient(hx - rx, hy - ry, hx + rx * 0.8, hy + ry * 0.3);
  hg.addColorStop(0, shadeHex(col, 1.2)); hg.addColorStop(0.5, col); hg.addColorStop(1, shadeHex(col, 0.7));
  g.fillStyle = hg; g.fill("evenodd");
  g.save(); region(); g.clip("evenodd");
  g.beginPath(); g.ellipse(ex - d * 2 * u, ey - Ry + 4.5 * u, Rx * 0.62, 3 * u, 0, Math.PI * 1.08, Math.PI * 1.92); g.lineWidth = 2.4 * u; g.strokeStyle = "rgba(255,255,255,0.22)"; g.stroke();
  for (let k = -2; k <= 2; k++) line(g, [[ex + k * 3.6 * u - d * 3 * u, ey - Ry], [ex + k * 4.6 * u + d * 1 * u, ey - Ry + 7 * u], [ex + k * 5.6 * u + d * 2.5 * u, ey + 2 * u]], 0.35 * u, "rgba(40,20,10,0.28)");
  g.restore();
  // hairline ink (inside the shell)
  region(); g.lineWidth = ow * 0.9; g.strokeStyle = INK; g.stroke();
  g.restore();
  // shell ink where the hair is
  g.save(); region(); g.clip("evenodd"); shell(); g.lineWidth = ow * 2; g.strokeStyle = INK; g.stroke(); g.restore();
  if (L.hair === "bun") { ell(g, ex - d * 9 * u, ey - Ry + 1.5 * u, 4.2 * u, 3.8 * u); g.fillStyle = col; g.fill(); g.lineWidth = ow; g.strokeStyle = INK; g.stroke(); }
}

export function drawFace(g: G, L: Look, fx: number, hy: number, u: number, d: number) {
  const ey = hy + 2.6 * u, sp = 5.3 * u - Math.abs(d) * 0.6 * u, my = hy + 8.6 * u, mx = fx + d * 0.5 * u;
  const E = [fx - sp, fx + sp];
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = "round";
  switch (L.eyes) {
    case "dot": for (const x of E) { ell(g, x, ey, 1.25 * u, 1.65 * u); g.fill(); } break;
    case "lidded": for (const x of E) { g.beginPath(); g.ellipse(x, ey - 0.2 * u, 1.45 * u, 1.3 * u, 0, 0, Math.PI); g.fill(); line(g, [[x - 2.4 * u, ey - 0.4 * u], [x + 2.4 * u, ey - 0.6 * u]], 0.7 * u, INK); } break;
    case "happy": for (const x of E) { g.beginPath(); g.arc(x, ey + 0.8 * u, 1.9 * u, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = 0.75 * u; g.stroke(); } break;
    case "closed": for (const x of E) line(g, [[x - 1.8 * u, ey], [x + 1.8 * u, ey]], 0.7 * u, INK); break;
    case "wide": for (const x of E) { ell(g, x, ey, 2.4 * u, 2.6 * u); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 0.5 * u; g.stroke(); ell(g, x + d * 0.5 * u, ey + 0.2 * u, 1.0 * u, 1.2 * u); g.fillStyle = INK; g.fill(); } break;
    case "angry": for (const x of E) { ell(g, x, ey + 0.4 * u, 1.2 * u, 1.5 * u); g.fill(); } line(g, [[E[0] - 2.4 * u, ey - 3.2 * u], [E[0] + 2 * u, ey - 1.6 * u]], 0.75 * u, INK); line(g, [[E[1] + 2.4 * u, ey - 3.2 * u], [E[1] - 2 * u, ey - 1.6 * u]], 0.75 * u, INK); break;
    case "round": for (const x of E) { ell(g, x, ey, 3.1 * u, 3.1 * u); g.lineWidth = 0.5 * u; g.stroke(); ell(g, x + d * 0.4 * u, ey + 0.2 * u, 0.9 * u, 1.15 * u); g.fill(); } line(g, [[E[0] + 3.1 * u, ey], [E[1] - 3.1 * u, ey]], 0.45 * u, INK); break;
    case "shades": {
      for (const x of E) { rr(g, x - 3.4 * u, ey - 1.9 * u, 6.8 * u, 3.6 * u, 1.3 * u); g.fillStyle = "#151214"; g.fill(); line(g, [[x - 2.2 * u, ey - 0.9 * u], [x - 0.6 * u, ey - 0.9 * u]], 0.45 * u, "rgba(255,255,255,0.75)"); }
      line(g, [[E[0] + 3 * u, ey - 0.8 * u], [E[1] - 3 * u, ey - 0.8 * u]], 0.6 * u, "#151214"); break;
    }
  }
  if (L.brows && L.eyes !== "angry") for (const x of E) line(g, [[x - 1.8 * u, ey - 3.6 * u], [x + 1.8 * u, ey - 3.9 * u]], 0.55 * u, INK);
  switch (L.mouth) {
    case "smile": g.beginPath(); g.arc(mx, my - 2.2 * u, 3 * u, Math.PI * 0.22, Math.PI * 0.78); g.lineWidth = 0.65 * u; g.stroke(); break;
    case "smirk": g.beginPath(); g.moveTo(mx - 2.4 * u, my); g.quadraticCurveTo(mx + 0.5 * u, my + 1.2 * u, mx + 2.8 * u, my - 1 * u); g.lineWidth = 0.65 * u; g.stroke(); break;
    case "flat": line(g, [[mx - 2 * u, my], [mx + 2 * u, my]], 0.6 * u, INK); break;
    case "frown": g.beginPath(); g.arc(mx, my + 2.4 * u, 2.6 * u, Math.PI * 1.25, Math.PI * 1.75); g.lineWidth = 0.65 * u; g.stroke(); break;
    case "o": ell(g, mx, my, 1.4 * u, 1.8 * u); g.fillStyle = "#3a1a1a"; g.fill(); break;
    case "teeth": { rr(g, mx - 3.6 * u, my - 1.4 * u, 7.2 * u, 3 * u, 1 * u); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 0.55 * u; g.stroke(); line(g, [[mx - 3.2 * u, my + 0.1 * u], [mx + 3.2 * u, my + 0.1 * u]], 0.35 * u, INK); for (const k of [-1.6, 0, 1.6]) line(g, [[mx + k * u, my - 1.3 * u], [mx + k * u, my + 1.5 * u]], 0.3 * u, INK); break; }
    case "grin": case "laugh": {
      const w = L.mouth === "laugh" ? 4.2 : 3.4, dd = L.mouth === "laugh" ? 4.6 : 3.4;
      g.beginPath(); g.moveTo(mx - w * u, my - 1.2 * u); g.lineTo(mx + w * u, my - 1.2 * u); g.quadraticCurveTo(mx + w * u, my + dd * u, mx, my + dd * u); g.quadraticCurveTo(mx - w * u, my + dd * u, mx - w * u, my - 1.2 * u); g.closePath();
      g.fillStyle = "#3b1717"; g.fill();
      g.save(); g.clip(); ell(g, mx + 0.5 * u, my + dd * u, w * 0.62 * u, 1.9 * u); g.fillStyle = "#ef8f9c"; g.fill(); g.fillStyle = "#ffffff"; g.fillRect(mx - w * u, my - 1.3 * u, w * 2 * u, 1.1 * u); g.restore();
      g.lineWidth = 0.6 * u; g.strokeStyle = INK; g.stroke(); break;
    }
  }
}

function drawProp(g: G, P: Pose, hands: [number, number][], u: number, d: number) {
  if (!P.prop) return;
  const [l, r] = hands, mx = (l[0] + r[0]) / 2, my = (l[1] + r[1]) / 2;
  g.save(); g.lineWidth = 0.5 * u; g.strokeStyle = INK;
  switch (P.prop) {
    case "check": { // big novelty cheque held across the chest
      const w = 30 * u, h = 13 * u, x = mx - w / 2, y = my - h * 0.55;
      rr(g, x, y, w, h, 0.8 * u); g.fillStyle = "#f7f3df"; g.fill(); g.stroke();
      g.fillStyle = "#3b8a4c"; g.fillRect(x + 0.8 * u, y + 0.8 * u, w - 1.6 * u, 2 * u);
      g.font = FONT(900, 5.4 * u); g.fillStyle = "#1b1b1b"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(P.propText ?? "$44.6B", mx, y + h * 0.58);
      line(g, [[x + 2 * u, y + h - 2 * u], [x + 12 * u, y + h - 2 * u]], 0.3 * u, "#777"); break;
    }
    case "bag": { const x = r[0] + d * 1 * u, y = r[1] + 5 * u; ell(g, x, y, 5.5 * u, 6 * u); g.fillStyle = "#d9b866"; g.fill(); g.stroke(); line(g, [[x - 2 * u, y - 5.5 * u], [x + 2 * u, y - 5.5 * u]], 0.9 * u, "#8a6a2a"); g.font = FONT(900, 6 * u); g.fillStyle = "#2c6e36"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("$", x, y + 0.8 * u); break; }
    case "phone": { const x = r[0] - 1.5 * u, y = r[1] - 5 * u; rr(g, x, y, 3.4 * u, 6 * u, 0.6 * u); g.fillStyle = "#1d1d22"; g.fill(); g.stroke(); g.fillStyle = "#7fd0ff"; g.fillRect(x + 0.5 * u, y + 0.7 * u, 2.4 * u, 4.4 * u); break; }
    case "briefcase": { const x = r[0] - 5 * u, y = r[1] + 1.5 * u; rr(g, x, y, 10 * u, 7 * u, 0.8 * u); g.fillStyle = "#6b3f22"; g.fill(); g.stroke(); line(g, [[x + 3.5 * u, y], [x + 3.5 * u, y - 1.6 * u], [x + 6.5 * u, y - 1.6 * u], [x + 6.5 * u, y]], 0.6 * u, INK); break; }
    case "mug": { const x = r[0] - 2 * u, y = r[1] - 4.5 * u; rr(g, x, y, 4.5 * u, 5 * u, 0.6 * u); g.fillStyle = "#f2f2f2"; g.fill(); g.stroke(); g.beginPath(); g.arc(x + 5 * u, y + 2.5 * u, 1.4 * u, -1.3, 1.3); g.stroke(); break; }
    case "mic": { line(g, [[r[0], r[1]], [r[0] - d * 1 * u, r[1] - 5 * u]], 0.9 * u, "#333"); ell(g, r[0] - d * 1 * u, r[1] - 6.2 * u, 1.6 * u, 1.9 * u); g.fillStyle = "#555"; g.fill(); g.stroke(); break; }
    case "paper": { const x = mx - 5 * u, y = my - 7 * u; g.fillStyle = "#ffffff"; g.fillRect(x, y, 10 * u, 12.5 * u); g.strokeRect(x, y, 10 * u, 12.5 * u); for (let k = 0; k < 5; k++) line(g, [[x + 1.5 * u, y + (2.5 + k * 2) * u], [x + 8.5 * u, y + (2.5 + k * 2) * u]], 0.35 * u, "#9a9aa6"); break; }
    case "laptop": { const x = mx - 9 * u, y = my - 1 * u; g.fillStyle = "#c8ccd4"; g.fillRect(x, y, 18 * u, 1.6 * u); g.strokeRect(x, y, 18 * u, 1.6 * u); break; }
  }
  g.restore();
}
