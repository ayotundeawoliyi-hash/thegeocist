// The cast: Ireland (green hoodie, shamrock), Apple (black turtleneck, glasses, crown with the apple), the EU
// official (navy suit, star badge), three judges in crimson robes.
import { Look } from "./toy";
export const CAST: Record<string, { look: Look; seed: number }> = {
  ire: { look: { top: "#2f9a52", hair: "#b8642e", logo: "ie" }, seed: 1 },
  boss: { look: { top: "#1d1d22", pants: "#2a2a30", hair: "#a7a9b0", glasses: true, crown: true, logo: "apple" }, seed: 2 },
  eu: { look: { top: "#1f3a8a", pants: "#1a2440", hair: "#3a2a20", tie: "#ffcc00", logo: "eu" }, seed: 3 },
  j1: { look: { top: "#a3192e", hair: "#9a9aa0", robe: true, glasses: true }, seed: 4 },
  j2: { look: { top: "#a3192e", hair: "#3a2a20", robe: true }, seed: 5 },
  j3: { look: { top: "#a3192e", hair: "#c8803a", robe: true }, seed: 6 },
};
