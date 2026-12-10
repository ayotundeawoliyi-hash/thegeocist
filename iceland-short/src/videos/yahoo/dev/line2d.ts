// dev: lineup of the 2D Yahoo cast (cards as drawn) on a plain background
import { assetsReady } from "../logos";
import { CAST2, drawWho, Act } from "../cast2d";
(async () => {
  await assetsReady("");
  const keys = Object.keys(CAST2), acts: Record<string, Act> = { boss: { arms: "shrug" }, ms: { cheque: "$44.6B" }, fb: { prop: "clipboard" }, y2: { arms: "up" }, google1: { wave: true } };
  const cols = 5, cw = 300, ch = 500, cv = document.createElement("canvas"); cv.width = cols * cw; cv.height = Math.ceil(keys.length / cols) * ch;
  const g = cv.getContext("2d")!; g.fillStyle = "#d8d0c2"; g.fillRect(0, 0, cv.width, cv.height);
  keys.forEach((k, i) => { const { cv: c } = drawWho(k, acts[k] ?? {}); g.drawImage(c, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch); g.font = "bold 22px sans-serif"; g.fillStyle = "#333"; g.fillText(k, (i % cols) * cw + 10, Math.floor(i / cols) * ch + 26); });
  document.body.style.margin = "0"; document.body.appendChild(cv);
  (window as unknown as { done: boolean }).done = true;
})();
