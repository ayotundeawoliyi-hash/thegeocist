// Logo images (real brand marks, drawn from SVG) + the Montserrat caption font, loaded once before anything is drawn.
// drawLogo() fits a logo into a box on any canvas; composite marks (Verizon wordmark + check, GeoCities) are drawn here.
import { LOGO_SVG } from "./logo_svg";

export type LogoName = "yahoo" | "google" | "google-icon" | "microsoft" | "microsoft-icon" | "facebook" | "tumblr" | "verizon" | "geocities" | "geocist";
const imgs = new Map<string, HTMLImageElement>();
let ready: Promise<void> | null = null;

/** base: URL prefix where the Montserrat woff2 files live ("" in the dev page, staticFile("fonts/") in Remotion) */
export const assetsReady = (base: string) => {
  if (ready) return ready;
  const fonts = (["800", "900"] as const).map((w) =>
    new FontFace("Montserrat", `url(${base}montserrat-latin-${w}-normal.woff2)`, { weight: w }).load().then((f) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(f); }).catch(() => undefined));
  const logos = Object.entries(LOGO_SVG).map(([k, s]) => new Promise<void>((res) => {
    const im = new Image();
    im.onload = () => res(); im.onerror = () => res();
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    imgs.set(k, im);
  }));
  ready = Promise.all([...fonts, ...logos]).then(() => undefined);
  return ready;
};

export const FONT = (w: 800 | 900, px: number) => `${w} ${Math.round(px)}px Montserrat, Inter, sans-serif`;
type G = CanvasRenderingContext2D;

const fit = (g: G, im: HTMLImageElement, x: number, y: number, w: number, h: number) => {
  const iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1, s = Math.min(w / iw, h / ih);
  g.drawImage(im, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s);
};

/** draw a logo centred in the box (x, y, w, h); dark=true for a light-on-dark version where it matters */
export function drawLogo(g: G, name: LogoName, x: number, y: number, w: number, h: number) {
  g.save();
  if (name === "verizon") {
    const fs = Math.min(h * 0.62, w / 4.3);
    g.font = FONT(900, fs); g.textBaseline = "alphabetic";
    const tw = g.measureText("verizon").width, ck = fs * 0.62, tot = tw + ck * 0.9, x0 = x + (w - tot) / 2, by = y + h / 2 + fs * 0.33;
    g.fillStyle = "#000000"; g.fillText("verizon", x0, by);
    const im = imgs.get("verizon-check"); if (im) fit(g, im, x0 + tw + ck * 0.05, by - fs * 0.95, ck * 0.85, ck * 1.25);
  } else if (name === "geocities") {
    const fs = Math.min(h * 0.6, w / 5.2), cols = ["#1f6fd1", "#e0362c", "#f2a400", "#1f6fd1", "#2a9d3c", "#e0362c", "#f2a400", "#1f6fd1", "#2a9d3c"];
    g.font = FONT(900, fs); g.textBaseline = "middle";
    const t = "GeoCities", tw = g.measureText(t).width; let cx = x + (w - tw) / 2;
    for (let i = 0; i < t.length; i++) { g.fillStyle = cols[i]; g.fillText(t[i], cx, y + h / 2); cx += g.measureText(t[i]).width; }
  } else if (name === "geocist") {
    drawBannerLogo(g, x, y, w, h);
  } else {
    const im = imgs.get(name);
    if (im) fit(g, im, x, y, w, h);
  }
  g.restore();
}

/** the channel plug like the reference's: YouTube-style play button + channel name + red SUBSCRIBE pill, on a dark plate */
export function drawBannerLogo(g: G, x: number, y: number, w: number, h: number) {
  g.save();
  const r = h * 0.12;
  rr(g, x, y, w, h, r); g.fillStyle = "#2a2730"; g.fill();
  g.lineWidth = h * 0.06; g.strokeStyle = "#f4f1f6"; rr(g, x + h * 0.05, y + h * 0.05, w - h * 0.1, h - h * 0.1, r * 0.8); g.stroke();
  const ph = h * 0.36, pw = ph * 1.42, px = x + h * 0.16, py = y + h * 0.17;
  rr(g, px, py, pw, ph, ph * 0.26); g.fillStyle = "#ff0000"; g.fill();
  g.beginPath(); g.moveTo(px + pw * 0.4, py + ph * 0.27); g.lineTo(px + pw * 0.4, py + ph * 0.73); g.lineTo(px + pw * 0.68, py + ph * 0.5); g.closePath(); g.fillStyle = "#ffffff"; g.fill();
  g.font = FONT(800, h * 0.3); g.textBaseline = "middle"; g.fillStyle = "#f4f1f6";
  g.fillText("TheGeocist", px + pw + h * 0.12, py + ph / 2 + h * 0.01);
  const sw = h * 1.25, sh = h * 0.24, sx = px + pw + h * 0.12, sy = y + h * 0.62;
  rr(g, sx, sy, sw, sh, sh * 0.15); g.fillStyle = "#e01a1a"; g.fill();
  g.font = FONT(900, sh * 0.62); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText("SUBSCRIBE", sx + sw / 2, sy + sh / 2 + 1);
  g.restore();
}
export const BANNER_ASPECT = 3.4;

export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
