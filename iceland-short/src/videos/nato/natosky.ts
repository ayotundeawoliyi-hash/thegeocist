// the full Moon for the night sky over Serbia (a sprite texture): grey disc, darker maria, a few bright craters, soft glow
import { ctex } from "./paint";
export const moonTex = () => ctex("fullMoon", 512, 512, (g) => {
  const S = 512, im = g.createImageData(S, S), d = im.data, R = 200, C = 256;
  const h = (x: number, y: number) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  const vn = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), e = h(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  const fbm = (x: number, y: number) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * vn(x * f, y * f); f *= 2; a *= 0.5; } return s; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, dx = (x - C) / R, dy = (y - C) / R, r2 = dx * dx + dy * dy;
    if (r2 > 1) { const rr = Math.sqrt(r2), gl = Math.max(0, 1 - (rr - 1) / 0.25); d[i] = 210; d[i + 1] = 220; d[i + 2] = 255; d[i + 3] = Math.round(70 * gl * gl); continue; }
    const z = Math.sqrt(1 - r2), mare = fbm(dx * 2.2 + 3, dy * 2.2 + 1) > 0.55 ? 0.72 : 1, n = 0.85 + 0.25 * fbm(dx * 9, dy * 9);
    const v = Math.min(255, 235 * mare * n * (0.75 + 0.25 * z));
    d[i] = v * 0.98; d[i + 1] = v; d[i + 2] = v * 1.04; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});

/** a soft, realistic cloud bank (stratocumulus): noise-shaped density, lit tops, darker bellies, wispy edges */
export const softCloudTex = (v: number) => ctex("softCloud" + v, 512, 256, (g) => {
  const W = 512, H = 256, im = g.createImageData(W, H), d = im.data;
  const hs = (x: number, y: number) => { const q = Math.sin(x * 127.1 + y * 311.7 + v * 74.7) * 43758.5453; return q - Math.floor(q); };
  const vn = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf); const a = hs(xi, yi), b = hs(xi + 1, yi), c = hs(xi, yi + 1), e = hs(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + e) * u * w; };
  const fbm = (x: number, y: number) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 6; i++) { s += a * vn(x * f, y * f); f *= 2.02; a *= 0.5; } return s / 0.984; };
  const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = x / W - 0.5, ny = y / H - 0.5, el = Math.hypot(nx * 2, ny * 2.2 + (ny > 0 ? ny * 1.2 : 0));
    const n = fbm(x / 70 + v * 10, y / 70), dens = ss(0.3, 0.75, n * 1.25 - el * 0.75 + 0.05) * ss(1.0, 0.7, el);
    const top = fbm(x / 40 + 3, (y - 6) / 40), shade = 0.55 + 0.45 * ss(0.35, -0.3, ny) + 0.25 * (n - top);
    const c = Math.max(0, Math.min(255, 255 * shade)), i = (y * W + x) * 4;
    d[i] = c; d[i + 1] = c; d[i + 2] = Math.min(255, c * 1.04); d[i + 3] = 255 * dens * 0.92;
  }
  g.putImageData(im, 0, 0);
});
