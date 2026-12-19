// Text that always fits its panel: every sign/label line is measured with ctx.measureText() and shrunk until it sits inside
// its box with a margin on each side (default 6%). Every fit is logged in FIT_LOG so the sign check can report it.
export type Fit = { key: string; text: string; px0: number; px: number; width: number; box: number; ok: boolean };
export const FIT_LOG: Fit[] = [];
export type FitOpts = { w?: number | string; fam?: string; italic?: boolean; margin?: number; ol?: number; olc?: string; shadow?: [number, number, string]; extrude?: [number, string]; spacing?: number };
export const FAM = 'Inter, "DejaVu Sans", Arial, sans-serif';
export const SERIF = 'Georgia, "DejaVu Serif", serif';
export const HWY = '"Overpass", "Highway Gothic", "DejaVu Sans", sans-serif';
const font = (px: number, o: FitOpts) => `${o.italic ? "italic " : ""}${o.w ?? 900} ${px}px ${o.fam ?? FAM}`;

/** draw `text` centred at (x, y) at most `px` tall, shrunk until it fits `boxW` minus the margin on each side; returns the size used */
export const fitText = (g: CanvasRenderingContext2D, key: string, text: string, x: number, y: number, px: number, fill: string, boxW: number, o: FitOpts = {}) => {
  const m = o.margin ?? 0.06, avail = boxW * (1 - 2 * m);
  g.save(); g.textAlign = "center"; g.textBaseline = "middle"; if (o.spacing) (g as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing}px`;
  const pad = (o.ol ?? 0) + Math.abs(o.shadow?.[0] ?? 0) + (o.extrude?.[0] ?? 0);
  let s = px; g.font = font(s, o);
  while (s > 6 && g.measureText(text).width + pad > avail) { s = Math.floor(s * 0.97); g.font = font(s, o); }
  const width = g.measureText(text).width + pad; FIT_LOG.push({ key, text, px0: px, px: s, width: Math.round(width), box: Math.round(avail), ok: width <= avail });
  const k = s / px;
  if (o.shadow) { g.fillStyle = o.shadow[2]; g.fillText(text, x + o.shadow[0] * k, y + o.shadow[1] * k); }
  if (o.extrude) { const [d, c] = o.extrude; g.fillStyle = c; for (let i = Math.round(d * k); i > 0; i--) g.fillText(text, x + i * 0.7, y + i); }
  if (o.ol) { g.lineJoin = "round"; g.lineWidth = o.ol * k; g.strokeStyle = o.olc ?? "#111"; g.strokeText(text, x, y); }
  g.fillStyle = fill; g.fillText(text, x, y);
  g.restore(); return s;
};
