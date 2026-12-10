// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
  rim?: number;                                                                     // warm card rim strength (cardshade uRim)
};
export type LightName = "day" | "golden" | "night" | "moon" | "winter";
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.5, 1.34, 1.1], shade: [0.42, 0.47, 0.64], lift: [0.04, 0.05, 0.09], lambert: 1.0, sideK: 0.72, term: 0.75,
    charTint: [1.0, 0.93, 0.86], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#5f8bd0", hor: "#f2dcbc", skyCurve: [0.0, 0.5, 0.6], fog: "#e4dcd2", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#ffe2b8", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  // the Finnish winter forest (Yarnhub / Ricks look): a low warm sun raking across the snow, long luminous blue tree
  // shadows, near-flat two-tone (snow stays bright at a low sun), warm character tint (turns the card rim light on),
  // cold mist in the distance
  winter: {
    az: 80, el: 12,
    lit: [1.44, 1.26, 1.0], shade: [0.5, 0.6, 0.88], lift: [0.03, 0.05, 0.1], lambert: 0.3, sideK: 0.8, term: 0.22,
    charTint: [1.0, 0.93, 0.82], charShade: 0.9, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.82, 0.86, 1.0],
    blob: [0.6, 0.64, 0.85], actorShadow: false,
    top: "#4f7fc9", hor: "#ffd9a8", skyCurve: [0.02, 0.55, 0.8], fog: "#d6e0f0", fogNear: 16, fogFar: 150, sunDisc: "#fff0d0",
    sunCol: "#ffd3a0", sunI: 3.2, sky: "#cfe0ff", ground: "#9aa8c0", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03, rim: 0.9,
  },
  // the Moon: hard white sun, no air (no sky glow, no haze), deep shadows, a black sky
  moon: {
    az: 75, el: 30,
    lit: [1.62, 1.6, 1.56], shade: [0.2, 0.21, 0.27], lift: [0.03, 0.035, 0.06], lambert: 1.0, sideK: 0.7, term: 0.55,
    charTint: [1.0, 0.98, 0.98], charShade: 0.8, charGrad: 0.08, bodyGrad: 0.24, sideTint: [0.9, 0.9, 0.96],
    blob: [0.4, 0.4, 0.45], actorShadow: false,
    top: "#020205", hor: "#0b0d16", skyCurve: [0.0, 0.5, 0.6], fog: "#0b0d16", fogNear: 1e6, fogFar: 2e6, sunDisc: "#ffffff",
    sunCol: "#ffffff", sunI: 3.0, sky: "#8890a8", ground: "#3a3a40", hemiI: 0.25,
    bias: -0.00025, normalBias: 0.015,
  },
  // indoor night (stage, press room): a warm key from the stage lights, deep blue-violet shade, dark navy surround
  night: {
    az: 150, el: 40,
    lit: [0.46, 0.55, 0.86], shade: [0.13, 0.15, 0.3], lift: [0.02, 0.03, 0.07], lambert: 0.5, sideK: 0.84, term: 0.3,
    charTint: [0.62, 0.68, 0.9], charShade: 0.8, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.7, 0.72, 0.95],
    blob: [0.6, 0.58, 0.7], actorShadow: false,
    top: "#0b1026", hor: "#1c2550", skyCurve: [0.0, 0.5, 0.6], fog: "#1c2550", fogNear: 30, fogFar: 160, sunDisc: "#000000",
    sunCol: "#c8d8ff", sunI: 1.2, sky: "#5a6aa8", ground: "#2a2a48", hemiI: 0.35,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
  clouds: { cov: number; k: number; glow: string };   // sky-shader cumulus: coverage threshold, opacity, sun glow (linear)
};
export const LOOK: Record<LightName, WorldLook> = {
  winter: {
    // low winter sun: a warm gold band on the horizon, cold blue overhead, big lit cumulus
    sky: { c: ["#ffd9a8", "#f4cfb6", "#c9cde6", "#93b1de", "#4f7fc9"], e: [0, 3, 9, 20, 50] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fff1dc", mid: "#e3e6f4", shade: "#8e9cc4" },
    clouds: { cov: 0.42, k: 1.0, glow: "#6a4a20" },
    bounce: [0.04, 0.04, 0.05],
    sat: 1.0,
  },
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    // a low Finnish winter sun: creamy gold haze on the horizon, soft blue overhead
    sky: { c: ["#f2dcbc", "#e6d6cc", "#bccbe2", "#8fb0de", "#5f8bd0"], e: [0, 3, 10, 22, 55] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fff3e0", mid: "#e1e5f3", shade: "#9aa3c2" },
    clouds: { cov: 0.5, k: 0.95, glow: "#5a3a18" },
    bounce: [0.03, 0.03, 0.02],
    sat: 0.95,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#8f7aac" },
    clouds: { cov: 0.48, k: 0.95, glow: "#9a5a20" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  moon: {
    sky: { c: ["#0d0f18", "#080a12", "#05060c", "#030409", "#020205"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#203f74", far: "#2b3160", crest: "#4a6aa8", trough: "#142a52", glint: "#c8d8ff", shade: [0.5, 0.5, 0.7] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    clouds: { cov: 1, k: 0, glow: "#000000" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  night: {
    sky: { c: ["#26306a", "#1c2452", "#141b40", "#0e1430", "#080c22"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#203f74", far: "#2b3160", crest: "#4a6aa8", trough: "#142a52", glint: "#c8d8ff", shade: [0.5, 0.5, 0.7] },
    cloud: { lit: "#4a4f80", mid: "#3a3f6a", shade: "#2a2e55" },
    clouds: { cov: 0.62, k: 0, glow: "#000000" },
    bounce: [0, 0, 0],
    sat: 1.1,
  },
};
