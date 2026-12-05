// Character preview for "The Country That Ran Out of Criminals": the Dutch cast on a painted canal backdrop.
import React, { useCallback } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Pen, bodyFront, Outfit, FrontOpts } from "../nato/toon";
Pen.hand = 2.2;

export const CAST: Record<string, Outfit> = {
  guard: { jacket: "#2f4f86", pants: "#2a2f3c", boots: "#22242e", hat: "cap", cap: "#22345a", hair: "#c8662a", buttons: "#e8c45a", sash: "#2a2228", badge: "#e8c45a", pocket: true, keys: true, collar: "#dfe6f2" },
  boss: { jacket: "#6a7280", pants: "#3b3f52", boots: "#22242e", hat: "bald", hair: "#d8d2c8", moustache: "#d8d2c8", glasses: "round", tie: "#f08a2c", build: "stout", pocket: true, collar: "#f4f1ea" },
  prisoner: { jacket: "#f08a2c", pants: "#f08a2c", boots: "#f4f1ea", hat: "hair", hair: "#3a2a20", buttons: "#ffffff", collar: "#e07020", pocket: true },
  friend: { jacket: "#3f9a4a", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#d0702c", collar: "#ffffff", pocket: true },
  norway: { jacket: "#1d3a7a", pants: "#2a2f3c", boots: "#22242e", hat: "hair", hair: "#ead48a", tie: "#c8202c", beard: "#ead48a" },
  guest: { jacket: "#e88aa8", pants: "#f4f1ea", boots: "#c8202c", hat: "hair", hair: "#f0d27a", glasses: "sun", dress: "#e88aa8" },
};

const backdrop = (g: CanvasRenderingContext2D) => {
  const sky = g.createLinearGradient(0, 0, 0, 1100); sky.addColorStop(0, "#7cc4ff"); sky.addColorStop(1, "#d8eeff"); g.fillStyle = sky; g.fillRect(0, 0, 1080, 1920);
  // canal houses
  const cols = ["#b8553a", "#7a3a2c", "#d9a35a", "#5a6f8a", "#a8442e", "#e0c28a"];
  for (let i = 0; i < 7; i++) {
    const x = -40 + i * 165, w = 160, top = 520 + (i % 3) * 60, c = cols[i % cols.length];
    g.fillStyle = c; g.beginPath(); g.moveTo(x, 1260); g.lineTo(x, top + 80); g.lineTo(x + w * 0.2, top + 80); g.lineTo(x + w * 0.2, top + 40); g.lineTo(x + w * 0.35, top + 40); g.lineTo(x + w * 0.5, top); g.lineTo(x + w * 0.65, top + 40); g.lineTo(x + w * 0.8, top + 40); g.lineTo(x + w * 0.8, top + 80); g.lineTo(x + w, top + 80); g.lineTo(x + w, 1260); g.closePath(); g.fill();
    g.lineWidth = 5; g.strokeStyle = "#3a2430"; g.stroke();
    for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { const wx = x + 30 + k * 62, wy = top + 120 + r * 110; g.fillStyle = "#f6efe0"; g.fillRect(wx - 4, wy - 4, 48, 74); g.fillStyle = "#3d5a7a"; g.fillRect(wx, wy, 40, 66); g.strokeStyle = "#3a2430"; g.lineWidth = 3; g.strokeRect(wx - 4, wy - 4, 48, 74); }
  }
  // brick quay + canal
  g.fillStyle = "#c97a52"; g.fillRect(0, 1260, 1080, 120);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 30; i++) { g.fillStyle = ["#b86a44", "#d48a5e", "#c07450"][(i + r) % 3]; g.fillRect(i * 40 + (r % 2) * 20, 1262 + r * 20, 36, 16); }
  g.fillStyle = "#3f8fa8"; g.fillRect(0, 1380, 1080, 540);
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect((i * 97) % 1080, 1400 + ((i * 53) % 500), 60, 4); }
};

const figs: [string, FrontOpts, number, number, number][] = [
  ["guard", { expr: "neutral", mode: "stand", seed: 3, facing: 1 }, 170, 1330, 0.62],
  ["boss", { expr: "grin", mode: "stand", seed: 5, wave: 1 }, 420, 1330, 0.62],
  ["prisoner", { expr: "nervous", mode: "stand", seed: 8, facing: -1 }, 660, 1330, 0.62],
  ["friend", { expr: "laugh", mode: "stand", seed: 9, arms: { kind: "up", k: 0.6 } }, 905, 1330, 0.62],
  ["norway", { expr: "smile", mode: "stand", seed: 12, facing: 1 }, 300, 1890, 0.62],
  ["guest", { expr: "grin", mode: "stand", seed: 14, facing: -1 }, 780, 1890, 0.62],
];

export const PrisonPreview: React.FC = () => {
  const f = useCurrentFrame();
  const draw = useCallback((cv: HTMLCanvasElement | null) => {
    if (!cv) return;
    const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); backdrop(g);
    for (const [k, o, x, y, s] of figs) {
      g.save(); g.translate(x, y); g.scale(s, s); g.translate(-300, -975);
      g.fillStyle = "rgba(60,30,60,0.25)"; g.beginPath(); g.ellipse(300, 975, 140, 22, 0, 0, Math.PI * 2); g.fill();
      bodyFront(new Pen(g), CAST[k], { ...o, blink: (f % 90) > 86 ? 1 : 0 });
      g.restore();
    }
  }, [f]);
  return <AbsoluteFill><canvas ref={draw} width={1080} height={1920} style={{ width: 1080, height: 1920 }} /></AbsoluteFill>;
};
