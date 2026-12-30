// The cast, drawn like the Kosovo short's 2D characters: Ireland (green hoodie, tricolour patch), Apple (black top,
// round glasses, grey hair, a crown with the apple, apple on the chest), the EU official (navy suit, gold tie, star
// badge), three judges in long crimson robes, and Apple workers.
import type { Who } from "./cards";
const SNEAK = "#f4f1ea";
export const CAST: Record<string, Who> = {
  ire: { o: { jacket: "#2f9a52", pants: "#2c2a30", boots: SNEAK, hat: "hair", hair: "#b8642e" }, extras: ["ie"], seed: 3 },
  boss: { o: { jacket: "#1d1d22", pants: "#2a2a30", boots: SNEAK, hat: "hair", hair: "#a7a9b0", glasses: "round" }, extras: ["crown", "apple"], seed: 2 },
  eu: { o: { jacket: "#1f3a8a", pants: "#1a2440", boots: "#22242e", hat: "hair", hair: "#3a2a20", tie: "#ffcc00" }, extras: ["eu"], seed: 5 },
  j1: { o: { jacket: "#a3192e", pants: "#3a2a2a", boots: "#22242e", coat: true, hat: "hair", hair: "#c9c4bd", glasses: "round" }, extras: [], seed: 7 },
  j2: { o: { jacket: "#a3192e", pants: "#3a2a2a", boots: "#22242e", coat: true, hat: "hair", hair: "#3a2a20" }, extras: [], seed: 4 },
  j3: { o: { jacket: "#a3192e", pants: "#3a2a2a", boots: "#22242e", coat: true, hat: "bald", hair: "#8a5a3c", moustache: "#8a5a3c" }, extras: [], seed: 6 },
};
export const WORKER = (i: number): Who => ({ o: { jacket: ["#f2f2f0", "#9aa3ad", "#2b2d33", "#e9e3d6", "#bcd6ee", "#f4c9c9"][i % 6], pants: ["#2c2a30", "#3b3f52", "#2f3a52"][i % 3], boots: SNEAK, hat: "hair", hair: ["#7a4a2a", "#3a2a20", "#c8803a", "#1c1a1a", "#a0522d"][i % 5] }, extras: ["apple"], seed: (i % 7) + 1 });
