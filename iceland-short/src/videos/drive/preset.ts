// THE GEOCIST ENVIRONMENT PRESETS: one place that says how a scene is lit, what the air, the water, the glass and the lens do, and what must be checked before it ships.
// use:  const P = PRESETS.blueHour;  rig: P.rig, grade: P.grade, shot mood: P.mood, buildHarbor(root, P), camera: P.lens
// A new place picks the preset nearest to its hour and only changes what the story asks for. Documented in iceland-short/GEOKIT.md
import type { Rig } from "./rig"; import type { Mood, V3 } from "./sets/vkit";
export type EnvPreset = {
  /** key light, sky fill, reflections, haze, gloss (rig.ts) */ rig: Rig; mood: Mood;
  /** where the moon or sun stands, seen from the camera's place; the key light comes from exactly there */ body: V3;
  water: { deep: string; sky: string; sun: string; sunK: number; waves: number; stretch: number; /** height of the chop, 0 = a mirror */ swell: number };
  /** warm against cool: the colour of every lamp, how strong it burns, what share of the windows is lit */ lamp: { c: string; k: number; windows: number };
  /** wet ground: 0 dry .. 1 puddles between the stones */ wet: number; /** colour the flat characters take from the air */ skin: string;
  /** the sky painting (road/sky/…), and whether the moon hangs in it */ paint?: { file: "dusk" | "day"; az: number; gain: number; moon: boolean }; /** colour of the thin mist over the water */ mist?: string;
  grade: Record<string, unknown>; lens: { fov: [number, number]; dof: number };
};
const toRig = (b: V3): V3 => { const l = Math.hypot(...b); return b.map((x) => x / l) as V3; };
const MOON: V3 = [140, 112, -268];
export const PRESETS: Record<string, EnvPreset> = {
  /** the half hour after sunset: blue air, a low moon behind the scene, lamps and windows do the warm half of the work */
  blueHour: {
    body: MOON,
    rig: { pen: 0.03, ao: 2.2, aoR: 0.9, aoC: "#141230", gloss: 1, sun: toRig(MOON), shR: 18, sunI: 2.6, sunC: "#b9caff", hemi: 0.58, sky: "#7f92d6", ground: "#4a4468", around: "dusk", env: 0.6, fog: { c: "#7d80b0", near: 14, len: 150 } },
    mood: { sky: "#7f92d6", ground: "#4a4468", hemi: 0.8, key: "#b9caff", keyI: 2.6, fog: "#7d80b0", fn: 45, ff: 260, env: 0.5 },
    water: { deep: "#34506c", sky: "#8a9cdc", sun: "#dfe4ff", sunK: 0.42, waves: 0.27, stretch: 6, swell: 0.3 },
    lamp: { c: "#ffa24a", k: 1, windows: 0.55 }, wet: 0.75, skin: "#dccdd6",
    grade: { sat: 0.04, con: 0, bright: 0, vig: 0.1, bloom: 0.34, bloomT: 0.8, ao: 0.9, aoColor: "#2a2848", clean: true, cine: true },
    lens: { fov: [50, 58], dof: 0.35 },
  },
  /** late afternoon, an hour before sunset: great lit banks of cloud, warm stones still wet from a shower, the first lamps already burning */
  goldenDay: {
    body: [0.55, 0.42, 0.67], paint: { file: "day", az: 0.1, gain: 0.94, moon: false }, mist: "#f2dcc8",
    rig: { pen: 0.024, ao: 2.0, aoR: 0.85, aoC: "#241f38", gloss: 1, sun: [0.6, 0.42, 0.67], shR: 16, sunI: 6.2, sunC: "#ffc689", hemi: 0.5, sky: "#b4c4ea", ground: "#94806f", around: "quay", env: 0.74, fog: { c: "#d6d2dc", near: 14, len: 185 } },
    mood: { sky: "#b4c4ea", ground: "#94806f", hemi: 0.8, key: "#ffc689", keyI: 3, fog: "#d6d2dc", fn: 45, ff: 300, env: 0.6 },
    water: { deep: "#1f6a8c", sky: "#a6c6ea", sun: "#ffdcae", sunK: 1.5, waves: 0.24, stretch: 4.4, swell: 0.22 },
    lamp: { c: "#ffb060", k: 0.08, windows: 0.4 }, wet: 0.42, skin: "#f6ece4",
    grade: { sat: 0.07, con: 0.02, bright: 0, vig: 0.08, bloom: 0.26, bloomT: 0.86, ao: 0.9, aoColor: "#2a2848", clean: true, cine: true },
    lens: { fov: [46, 53], dof: 0.35 },
  },
};
/** before a shot is shown to anybody. The first group is measured by puppy-short/qc.py, the second is looked at in full-size crops */
export const CHECKS = {
  measured: ["no channel clipped to white outside lamps, moon and glitter (< 1.5 % of the picture)", "deepest shadow still has colour (1st percentile luminance 3..14 %)", "warm and cool both present (each > 4 % of the picture)", "distance is paler and bluer than the foreground", "no frame jumps against its neighbours"],
  seen: ["both feet on the ground with a contact shadow", "each hand closes round the thing it holds, through the whole move", "shadows point away from the moon or sun you can see", "ropes and cloth sag", "no edge of the world, no floating thing, no bare box", "readable at phone size"],
};
