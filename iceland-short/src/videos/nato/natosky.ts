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
