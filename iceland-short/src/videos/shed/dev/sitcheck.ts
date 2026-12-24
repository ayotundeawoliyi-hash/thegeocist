// dev: measure where a seated card's painted phone screen sits (metres from the foot point at card scale 1.38)
import { drawWho, su } from "../../yahoo/cast2d";
import { assetsReady } from "../../yahoo/logos";
import "../cast";
(async () => {
  await assetsReady("");
  const out: Record<string, unknown> = {};
  for (const k of ["f2d", "f1", "guy"]) {
    const { cv } = drawWho(k, { sit: true, seat: 0.32, seatScale: 1.38, prop: "phone" } as never), g = cv.getContext("2d")!, d = g.getImageData(0, 0, cv.width, cv.height).data, R = cv.width / 600;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const i = (y * cv.width + x) * 4; if (d[i + 2] > 200 && d[i + 1] > 170 && d[i] > 90 && d[i] < 190 && d[i + 2] - d[i] > 50) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    const m = su() * 1.38, X = (px: number) => ((px / R - 300) * m).toFixed(3), Y = (py: number) => ((975 - py / R) * m).toFixed(3);
    out[k] = { x: [X(x0), X(x1)], y: [Y(y1), Y(y0)] };
  }
  { const c = document.createElement("canvas"); c.width = 1800; c.height = 1000; document.body.appendChild(c); const g2 = c.getContext("2d")!; ["f2d", "f1", "guy"].forEach((k, i) => g2.drawImage(drawWho(k, { sit: true, seat: 0.32, seatScale: 1.38, prop: "phone" } as never).cv, i * 600, 0, 600, 1000)); }
  (window as unknown as Record<string, unknown>).result = out; (window as unknown as Record<string, unknown>).ready = true;
})();
