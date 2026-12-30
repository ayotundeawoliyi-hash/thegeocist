// The Barings cast: the flat 2D toon people of the Yahoo short (same painter, same card pool), dressed for 1995:
// trading-floor jackets (open coloured vest over a white shirt + tie, a square trader badge), London bankers in dark
// suits, an 1803 banker in a top hat, a buyer in orange, German police. Badges are text tags drawn by BADGE.draw.
import { CAST2, Who } from "../yahoo/cast2d";
import { BADGE, INK } from "../yahoo/toon";
import { FONT } from "../yahoo/logos";

const SHIRT = "#f4f2ec";
const prev = BADGE.draw;
/** "t:<text>:<bg>:<fg>" draws a little trader badge; anything else falls through to the logo painter */
BADGE.draw = (g, key, x, y, r) => {
  if (!key.startsWith("t:")) { prev?.(g, key, x, y, r); return; }
  const [, txt, bg, fg] = key.split(":");
  g.save(); g.beginPath(); const w = r * 2.1, h = r * 1.5; g.roundRect(x - w / 2, y - h / 2, w, h, r * 0.25);
  g.fillStyle = bg; g.fill(); g.lineWidth = r * 0.22; g.strokeStyle = INK; g.stroke();
  g.font = FONT(900, r * (txt.length > 2 ? 0.72 : 0.95)); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, x, y + r * 0.06); g.restore();
};
const add = (k: string, w: Who) => { CAST2[k] = w; };
// the trader (gold floor jacket, navy tie) and his teammate
add("nick", { o: { jacket: SHIRT, vest: "#f0b323", logo: "t:NL:#1d2f6a:#ffffff", tie: "#1d2f6a", pants: "#283041", boots: "#16161c", hat: "hair", hair: "#4a2e1e" }, expr: "grin", seed: 31 });
add("mate", { o: { jacket: SHIRT, vest: "#f0b323", logo: "t:KW:#1d2f6a:#ffffff", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#16120f", glasses: "round", build: "kid" }, expr: "nervous", seed: 32 });
// other firms' traders on the floor: every firm its own jacket colour
const FLOOR: [string, string, string, string][] = [["#2f6fd0", "BK", "#ffffff", "#1d1512"], ["#d8343b", "MX", "#ffffff", "#5a3b2a"], ["#2fa36b", "JP", "#ffffff", "#2b2426"],
  ["#7a3fd0", "SG", "#ffffff", "#9a9590"], ["#ff8a1f", "DT", "#ffffff", "#1d1512"], ["#1fa8b8", "NM", "#ffffff", "#c98a3a"], ["#e85d9e", "HK", "#ffffff", "#2a201a"], ["#3a4a6a", "CS", "#ffffff", "#7a4a2a"]];
FLOOR.forEach(([col, tag, fg, hair], i) => add("tr" + i, {
  o: { jacket: SHIRT, vest: col, logo: `t:${tag}:${col}:${fg}`, tie: i % 3 === 0 ? "#22242e" : undefined, pants: ["#283041", "#3b3f52", "#22242e", "#4a3a2e"][i % 4], boots: "#16161c",
    hat: i === 3 ? "bald" : "hair", hair, glasses: i % 4 === 1 ? "round" : undefined, build: i === 5 ? "stout" : i === 6 ? "kid" : undefined, moustache: i === 3 ? "#9a9590" : undefined },
  expr: (["yell", "grin", "shock", "yell", "laugh", "stern", "nervous", "yell"] as Who["expr"][])[i], seed: 50 + i }));
// London bosses in dark suits
add("boss1", { o: { jacket: SHIRT, vest: "#22283c", tie: "#9a1f2a", pants: "#22283c", boots: "#16161c", hat: "bald", hair: "#b8b3ab", moustache: "#b8b3ab", glasses: "round", build: "stout" }, expr: "smile", seed: 61 });
add("boss2", { o: { jacket: SHIRT, vest: "#30343e", tie: "#1d4a8a", pants: "#30343e", boots: "#16161c", hat: "hair", hair: "#cfcac2" }, expr: "grin", seed: 62 });
add("boss3", { o: { jacket: SHIRT, vest: "#2b2f3a", tie: "#2f6b3a", pants: "#2b2f3a", boots: "#16161c", hat: "hair", hair: "#3b2a20", glasses: "round" }, expr: "laugh", seed: 63 });
// 1803: a Barings banker in a top hat, and an American envoy
add("old1", { o: { jacket: SHIRT, vest: "#1f2a22", tie: "#f4f2ec", pants: "#3a3226", boots: "#16161c", hat: "tophat", hair: "#d8d4cc", moustache: "#d8d4cc" }, expr: "smile", seed: 64 });
add("yank", { o: { jacket: "#2a3f7a", pants: "#d8cfb4", boots: "#16161c", hat: "hair", hair: "#e8e4dc", scarf: "#f4f2ec" }, expr: "grin", seed: 65 });
// the buyer (orange suit) and two German police officers
add("buyer", { o: { jacket: SHIRT, vest: "#ff6a13", tie: "#ffffff", pants: "#2a2d36", boots: "#16161c", hat: "hair", hair: "#e0b060", glasses: "round" }, expr: "smile_closed", seed: 66 });
add("cop1", { o: { jacket: "#4f7a4a", pants: "#d9d2b8", boots: "#16161c", hat: "cap", cap: "#2f4a2c", print: "POLIZEI", printCol: "#f4f2ec" }, expr: "stern", seed: 67 });
add("cop2", { o: { jacket: "#4f7a4a", pants: "#d9d2b8", boots: "#16161c", hat: "cap", cap: "#2f4a2c", moustache: "#5a3b2a", print: "POLIZEI", printCol: "#f4f2ec", build: "stout" }, expr: "stern", seed: 68 });
// passers-by on the London street / in the airport
const PX: [string, string, string, string?][] = [["#8a5a3a", "hair", "#2a201a"], ["#3f6f9d", "beret", "#d8343b"], ["#c2553f", "hair", "#c98a3a"], ["#5a6a8a", "tophat", "#8a8580"],
  ["#e8d4a8", "hair", "#1d1512"], ["#2fa36b", "cap", "#ffc93c"], ["#9a3f6a", "hair", "#7a4a2a"], ["#d9a441", "beanie", "#3a4a6a"]];
PX.forEach(([coat, hat, c2], i) => add("p" + i, { o: { jacket: coat, pants: ["#3b3f52", "#22242e", "#4a3a2e", "#5a6470"][i % 4], boots: "#16161c", hat, hair: hat === "hair" ? c2 : "#3b2a20", cap: c2,
  build: i === 2 ? "stout" : i === 6 ? "kid" : undefined, glasses: i === 4 ? "round" : undefined }, expr: (["smile", "bored", "smile_closed", "neutral", "grin", "whistle", "smile", "bored"] as Who["expr"][])[i], seed: 80 + i }));
export const TRADERS = FLOOR.map((_, i) => "tr" + i);
export const PASSERS = PX.map((_, i) => "p" + i);
