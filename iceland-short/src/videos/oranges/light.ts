// Light rigs for the orchard (shared by the film and the set previews). One shadow-casting key (DirectionalLight:
// the moon at night, the low sun at sunrise), a hemisphere fill, environment, fog, gradient sky. Practical lights
// (fires, porch lamps, the pump house bulb) are point lights built with the props.
import type { V3 } from "./common";
export type Rig = { sky: [string, string, string]; hemi: [string, string, number]; key: [string, number]; dir: V3; env: number; fog?: [string, number, number] };
export const RIGS: Record<"dusk" | "night" | "late" | "sunrise" | "explain", Rig> = {
  // early night: the last blue light, still bright (Rick's nights are blue, never black)
  dusk: { sky: ["#13286e", "#3a5cb4", "#8aa6e0"], hemi: ["#8aa4ee", "#3a3450", 1.05], key: ["#c4d4ff", 1.5], dir: [-0.5, 0.75, -0.6], env: 0.4, fog: ["#4a64b0", 40, 220] },
  // midnight: moonlight from behind-left, blue
  night: { sky: ["#0a1a56", "#22409a", "#4a6cc0"], hemi: ["#7090e8", "#2a2a48", 1.0], key: ["#b4c8ff", 1.4], dir: [-0.5, 0.85, -0.55], env: 0.35, fog: ["#24408a", 40, 200] },
  // three in the morning: deeper, colder
  late: { sky: ["#071446", "#1a3484", "#36549e"], hemi: ["#5f7ad6", "#22223e", 0.9], key: ["#a6baff", 1.2], dir: [-0.4, 0.9, -0.5], env: 0.3, fog: ["#1c3274", 35, 180] },
  // sunrise: low warm sun from the right (east), pink-gold sky, long shadows across the rows
  sunrise: { sky: ["#4f78c8", "#f0a888", "#ffd7a8"], hemi: ["#ffe4cc", "#6a5a4a", 0.95], key: ["#ffb880", 3.0], dir: [0.9, 0.3, -0.3], env: 0.55, fog: ["#f4c8a8", 60, 320] },
  // the explanation: the same night, deeper blue
  explain: { sky: ["#071242", "#17307e", "#30509e"], hemi: ["#5a78d8", "#1c2040", 0.85], key: ["#a8bcff", 1.1], dir: [-0.4, 1.0, -0.5], env: 0.3, fog: ["#1a2f70", 40, 220] },
};
