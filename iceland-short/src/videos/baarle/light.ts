// Light rigs for the three Baarle sets (shared by the film and the set previews so a set looks the same in both).
// One shadow-casting key (a DirectionalLight), a hemisphere fill, the environment, fog and a gradient sky. Practical
// lamps (pendants, street lamps, lit windows) are point lights / emissives built by each set.
import type { V3 } from "./common";
export type Rig = { sky: [string, string, string]; hemi: [string, string, number]; key: [string, number]; dir: V3; env: number; fog?: [string, number, number]; exposure?: number };
export const RIGS: Record<"cafe" | "street" | "fields" | "night", Rig> = {
  // night inside: warm lamp light from above, a soft key from the front-right (the pendant cluster), cool windows
  cafe: { sky: ["#0b1846", "#1d3478", "#3a5aa0"], hemi: ["#ffe1b8", "#6a4632", 0.75], key: ["#ffe0b0", 1.9], dir: [0.35, 1.0, 0.45], env: 0.35 },
  // night outside: Rick's bright blue night (never black), moonlight key, warm lamps and windows
  street: { sky: ["#0a1a5a", "#22409a", "#4a6cc0"], hemi: ["#7090e8", "#2a2a48", 1.0], key: ["#b4c8ff", 1.4], dir: [-0.45, 0.9, 0.55], env: 0.35, fog: ["#24408a", 45, 260] },
  // the explanation: the town from above at night, a deeper blue
  night: { sky: ["#071242", "#17307e", "#30509e"], hemi: ["#5a78d8", "#1c2040", 0.85], key: ["#a8bcff", 1.1], dir: [-0.4, 1.0, 0.5], env: 0.3, fog: ["#1a2f70", 60, 420] },
  // the flashback: low golden sun over the fields, long shadows
  fields: { sky: ["#4a70bc", "#f0b47e", "#ffdcaa"], hemi: ["#ffe8c8", "#6a5a3c", 0.9], key: ["#ffbe78", 3.1], dir: [0.85, 0.38, -0.45], env: 0.55, fog: ["#f2cfa2", 80, 520] },
};
