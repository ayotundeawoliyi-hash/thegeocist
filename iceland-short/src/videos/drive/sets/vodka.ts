// "They Built a Secret Vodka Pipeline Between Two Countries.": shot list and acting. Times are seconds in the narration.
import * as THREE from "three";
import { Cam, SetModule, ShotSpec, V3, bc, lerp3 } from "../core";
import { Lake, buildLake } from "./vlake";
import { buildDock, buildUnder, dk } from "./vdock";
import { ROAD_LAMP_X, buildRoad, buildShops } from "./vland";
import { buildBar, buildCellar } from "./vroom";
import { FISH_EYE, HEADLAMP } from "./vtruck";
import { PPose, Puppet, mouthAt, turnK } from "./puppet";
import { cl, ss } from "./vkit";
import { EE_AT, GUARD_AT, MapKey, ROUTE_AT, RU_AT } from "./storymap";
import { FPS } from "../core";
export const VODKA_END = 58.2;
type O = Partial<ShotSpec> & { d?: boolean };
const stopX = (t: number) => -4.6 + ss(52.1, 53.0, t) * 4.2, truckX = (t: number) => 26 + (t - 43.4) * 11.5;
const ALL: ShotSpec[] = [], WHIP: [number, "pan" | "drop"][] = [[21.56, "drop"], [29.5, "pan"], [38.8, "drop"]];
const shot = (key: string, a: number, p0: V3, p1: V3, l0: V3, l1: V3, fov: number, o: O = {}): ShotSpec => { const D = o.d ? (p: V3) => dk(...p) : (p: V3) => p, [P0, P1, L0, L1] = [p0, p1, l0, l1].map(D); delete o.d;
  const s: ShotSpec = { key, a, tod: "night", sunAz: 2.4, sunEl: 42, shadowR: 6, dof: 0.6, cam: (u: number, t: number): Cam => { const k = bc(u), pos = lerp3(P0, P1, k), look = lerp3(L0, L1, k);
    // whips: a pan inside the same place, a drop when the story goes down (into the lake, under the ground)
    let w = 0, ax = "pan"; for (const [x, m] of WHIP) { if (Math.abs(x - a) < 0.02 && t < a + 0.24) { w = Math.pow(1 - (t - a) / 0.24, 2) * 1.0; ax = m; } const n = ALL.find((q) => Math.abs(q.a - x) < 0.02); if (n && ALL[ALL.indexOf(n) - 1] === s && t > n.a - 0.16) { w = -Math.pow(cl((t - n.a + 0.16) / 0.16), 2) * 0.9; ax = m; } }
    if (w && ax === "pan") { const x = look[0] - pos[0], z = look[2] - pos[2], c = Math.cos(w), sn = Math.sin(w); look[0] = pos[0] + x * c - z * sn; look[2] = pos[2] + x * sn + z * c; }
    if (w && ax === "drop") { const x = look[0] - pos[0], z = look[2] - pos[2], h = Math.hypot(x, z), e = Math.atan2(look[1] - pos[1], h) + w, L0 = Math.hypot(h, look[1] - pos[1]); look[0] = pos[0] + (x / h) * L0 * Math.cos(e); look[2] = pos[2] + (z / h) * L0 * Math.cos(e); look[1] = pos[1] + L0 * Math.sin(e); }
    return { pos, look, fov, roll: 0 }; }, ...o }; return s; };
const by = (n: string) => ALL.filter((s) => (s as unknown as { set: string }).set === n);
const S = (set: string, ...a: Parameters<typeof shot>) => { const s = shot(...a); (s as unknown as { set: string }).set = set; ALL.push(s); };
// ---------------------------------------------------------------- shots
S("lake", "hook", 0, [6.2, 0.95, 4.9], [5.2, 1.1, 4.1], [-0.15, 1.35, -0.1], [-0.15, 1.2, -0.1], 42);
/** the camera dives into (or rises out of) the paper map someone is holding: the pose is solved first, so the framing meets the story map exactly */
const eye = new THREE.PerspectiveCamera(), mapCam = (key: string, name: string, at: [number, number], px: number, t: number, from: V3): Cam => { let pos = from, look: V3 = [0, 1.3, 0]; const v = new THREE.Vector3(), n = new THREE.Vector3(), fov = 40, d = (1920 / px) * (0.62 / 1280) / (2 * Math.tan((fov * Math.PI) / 360)); for (let i = 0; i < 3; i++) { eye.position.set(...pos); eye.updateMatrixWorld(true); lakeAct(t, key); L.update({ t, u: 0, shot: ALL.find((s) => s.key === key), cam: eye } as unknown as Parameters<Lake["update"]>[0]); const m = L.root.getObjectByName(name)!; m.updateWorldMatrix(true, false); v.set((at[0] / 1280 - 0.5) * 0.62, (0.5 - at[1] / 1040) * 0.5, 0); m.localToWorld(v); n.set(0, 0, 1).transformDirection(m.matrixWorld); if (n.z < 0) n.negate(); look = [v.x, v.y, v.z]; pos = [v.x + n.x * d, v.y + n.y * d, v.z + n.z * d]; } return { pos, look, fov }; };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({ pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * k });
/** in through the map at 4.1, across the lake at 6.1, to the guards at 9.3, back out to the boat at 11.8 */
export const MAP_KEYS: MapKey[] = [[4.1, 190, 604, 3.8, 0, 0, -0.07], [4.2, 190, 604, 3.8, 0, 1, -0.065], [4.42, ...RU_AT, 4.4, 0], [4.9, ...RU_AT, 8.5, 1], [5.72, ...RU_AT, 9, 1], [6.1, ...RU_AT, 3.8, 0], [6.16, ...RU_AT, 3.7, 0], [6.82, ...EE_AT, 3.7, 0], [6.88, ...EE_AT, 3.8, 0], [7.32, ...EE_AT, 8.5, 1], [8.98, ...EE_AT, 9, 1], [9.32, ...EE_AT, 3.8, 0], [9.6, ...GUARD_AT, 3.75, 0], [9.98, ...GUARD_AT, 8.5, 1], [11.36, ...GUARD_AT, 9, 1], [11.68, ...GUARD_AT, 3.7, 0], [11.8, ...ROUTE_AT, 2.47, 0, 1, 0.055], [11.9, ...ROUTE_AT, 2.45, 0, 0, 0.055]].map(([t, x, y, s, h, a, r]) => ({ t, x, y, s, h, a: a ?? 1, r: r ?? 0 })); void FPS;
S("lake", "duo", 2.0, [3.7, 1.35, 2.5], [3.5, 1.4, 2.32], [0.5, 1.32, 0], [0.58, 1.38, 0], 40, { dof: 0.9 });
{ const s = ALL[ALL.length - 1], base = s.cam; s.cam = (u: number, t: number) => { const b = base(u, t); if (t < 3.35) return b; const k = ss(3.35, 4.1, t); return mixCam(b, mapCam("duo", "map", [190, 604], 3.8, t, b.pos), k * k * (3 - 2 * k)); }; }
S("shops", "cheap", 4.42, [-6.2, 1.8, 9.4], [-6.85, 1.7, 4.9], [-7.05, 2.3, -1], [-7.05, 1.8, -1], 45);
S("shops", "across", 6.12, [0, 0, 0], [0, 0, 0], [0, 0, 1], [0, 0, 1], 45, { cam: (_u: number, t: number) => { const k = ss(6.7, 8.15, t), q = ss(8.1, 9.3, t); return { pos: [5.6 + k * 1.05 + q * 0.05, 1.9 - k * 0.15, 9.6 - k * 4.2 - q * 0.8], look: [6.4 + k * 0.45, 2.5 - k * 0.7, -1], fov: 45, roll: 0 }; } });
S("road", "check", 9.36, [5.6, 1.6, 7.6], [3.6, 1.5, 5.6], [0.2, 1.45, -0.6], [0.2, 1.4, -0.6], 46);
S("road", "torch", 10.72, [-0.5, 1.5, 4.0], [-0.35, 1.55, 3.3], [0.3, 1.45, 0.6], [0.35, 1.5, 0.6], 42, { dof: 1.0 });
S("lake", "row", 11.75, [6.2, 0.95, 2.6], [5.2, 1.05, 2.3], [-0.6, 1.0, 0], [0.3, 1.1, 0], 44);
{ const s = ALL[ALL.length - 1], base = s.cam; s.cam = (u: number, t: number) => { const b = base(u, t); if (t > 12.75) return b; const k = ss(11.9, 12.75, t); return mixCam(mapCam("row", "map2", ROUTE_AT, 2.45, t, b.pos), b, k); }; }
S("lake", "coil", 13.34, [1.6, 1.7, 2.9], [1.35, 1.5, 2.5], [-0.5, 0.5, 0], [-0.85, 1.05, 0], 42, { dof: 0.9 });
S("lake", "tangle", 14.92, [1.35, 1.5, 2.5], [1.2, 1.45, 2.75], [-0.85, 1.05, 0], [-1.0, 1.25, 0], 42, { dof: 0.8 });
S("lake", "long", 16.6, [2.2, 3.9, 4.6], [2.9, 4.6, 5.4], [-0.6, 0.6, -0.3], [-0.6, 0.6, -0.6], 46);
S("lake", "dark", 18.42, [3.1, 1.5, 4.0], [2.8, 1.5, 3.6], [-0.15, 1.35, 0], [-0.15, 1.35, 0], 44);
S("dock", "straw", 19.24, [0.5, 1.65, 3.5], [0.3, 1.8, 2.75], [0.1, 1.65, 0], [0.12, 1.75, 0], 42, { d: true, dof: 0.9 });
S("lake", "sink", 21.56, [-3.7, 0.75, 3.3], [-3.3, 0.62, 2.8], [-1.6, 1.0, 0.2], [-1.8, 0.75, 0.2], 46, { dof: 0.7 });
S("under", "drop", 22.4, [0.6, 3.9, 6.8], [0.4, 1.7, 6.2], [0, 3.6, 0], [0, 1.6, 0], 46);
S("dock", "pour", 23.22, [1.9, 1.55, 3.7], [1.4, 1.65, 3.0], [0.2, 1.5, 0], [0.12, 1.55, 0], 43, { d: true, dof: 0.7 });
S("dock", "wait", 24.9, [-1.3, 1.5, 4.7], [-1.0, 1.52, 4.0], [-0.2, 1.5, 0], [-0.22, 1.5, 0], 43, { d: true, dof: 0.7 });
S("dock", "waits", 26.44, [-0.5, 1.75, 1.9], [-0.5, 1.78, 1.6], [-0.5, 1.8, 0.1], [-0.5, 1.82, 0.1], 42, { d: true, dof: 1 });
S("dock", "fish", 27.2, [-0.9, 1.4, 4.1], [-0.75, 1.45, 3.8], [-0.2, 1.5, 0.1], [-0.22, 1.5, 0.1], 43, { d: true, dof: 0.6 });
S("dock", "whoosh", 28.3, [0.1, 1.35, 4.2], [-0.15, 1.4, 3.9], [-0.25, 1.5, 0.1], [-0.3, 1.5, 0.1], 46, { d: true, dof: 0.5 });
S("dock", "sandwich", 29.5, [0.7, 1.55, 5.6], [0.3, 1.6, 4.9], [0.05, 1.5, 0], [0.02, 1.5, 0], 44, { d: true });
S("under", "boots", 32.0, [0.5, 4.55, 5.0], [0.3, 1.15, 5.6], [0, 4.5, 0], [0, 1.1, 0], 46);
S("under", "over", 34.72, [0.5, 2.5, 8.6], [0.3, 2.6, 7.7], [0.05, 2.5, 0], [0.05, 2.65, 0], 46);
S("dock", "looks", 36.46, [-0.4, 1.7, 2.7], [-0.62, 1.72, 1.9], [-0.74, 1.75, 0], [-0.77, 1.8, 0], 42, { d: true, dof: 0.8 });
S("dock", "shoe", 37.68, [-0.2, 1.0, 3.2], [-0.35, 1.05, 2.9], [-0.62, 1.05, 0], [-0.66, 1.05, 0], 44, { d: true, dof: 0.7 });
S("cellar", "november", 38.8, [0.0, 1.5, 4.7], [0.0, 1.6, 4.0], [0, 1.5, 0], [0, 1.6, 0], 48, { shadowR: 9 });
S("cellar", "tubs", 41.16, [-2.35, 2.3, 2.6], [-2.2, 2.0, -0.6], [-1.9, 0.6, -2.0], [-1.6, 0.8, -6], 50, { shadowR: 9 });
S("cellar", "rich", 42.38, [0.1, 1.5, 4.7], [0.05, 1.55, 4.3], [0.02, 1.65, 0.8], [0.02, 1.68, 0.8], 44, { dof: 0.7, shadowR: 9 });
S("road", "drive", 43.46, [0, 0, 0], [0, 0, 0], [0, 0, 1], [0, 0, 1], 48, { shadowR: 12, sunAz: -2.0, sunEl: 26, cam: (_u: number, t: number) => { const x = truckX(t), k = ss(43.6, 45.1, t); return { pos: [x + 6.2 - k * 15, 1.5 + k * 2.2, 5.6 - k * 1.2], look: [x + 0.6 + k * k * k * 7, 1.5 + k * 0.9, -0.8 - k * 1.2], fov: 48, roll: 0 }; } });
S("bar", "pourglass", 45.16, [-0.3, 1.65, 4.3], [-0.15, 1.65, 3.7], [-0.05, 1.55, -0.4], [-0.05, 1.55, -0.4], 45);
S("bar", "sip", 46.84, [0.1, 1.7, 3.3], [-0.3, 1.72, 2.85], [-0.68, 1.6, 0.3], [-0.68, 1.62, 0.3], 42, { dof: 0.9 });
S("bar", "water", 47.96, [-1.0, 1.5, 3.9], [-1.15, 1.5, 3.5], [-1.2, 1.45, 0.1], [-1.22, 1.42, 0.1], 43, { dof: 0.6 });
S("bar", "dies", 49.34, [-1.15, 1.5, 3.9], [-1.25, 1.4, 3.2], [-1.3, 1.35, 0.1], [-1.42, 1.22, 0.1], 42, { dof: 0.9 });
S("bar", "nobody", 50.36, [0.9, 1.7, 3.6], [0.95, 1.75, 4.5], [0.95, 1.55, -0.6], [0.95, 1.6, -0.6], 46);
S("road", "stop", 52.14, [8.6, 1.6, 6.2], [7.6, 1.6, 5.4], [2.6, 1.5, -0.4], [2.4, 1.5, -0.4], 46);
S("road", "open", 53.56, [-8.6, 1.75, 2.0], [-7.7, 1.75, 1.6], [-3, 1.55, -0.35], [-3, 1.55, -0.45], 46);
S("road", "sniff", 54.7, [-7.3, 1.65, 1.55], [-6.8, 1.68, 1.4], [-4.1, 1.55, 0.5], [-4.1, 1.6, 0.52], 42, { dof: 0.9 });
S("road", "forthis", 56.16, [-9.1, 1.65, 1.7], [-8.4, 1.65, 1.55], [-4.1, 1.45, 1.2], [-4.1, 1.5, 1.12], 45, { dof: 1 });
// match cuts: one round thing becomes another. The hero's goggle lens -> the eye of the fish painted on the truck; the bar lamp -> the headlamp
const BAR_LAMP: V3 = [1.1, 2.55, -0.1];
const T0: V3 = [0, 0, -1.0], push = (key: string, end: number, len: number, close: (t: number) => Cam) => { const s = ALL.find((q) => q.key === key)!, base = s.cam; s.cam = (u: number, t: number) => { const b = base(u, t); if (t < end - len) return b; const k = cl((t - end + len) / len); return mixCam(b, close(t), k * k * k * (4 - 3 * k)); }; };
const pull = (key: string, len: number, close: (t: number) => Cam, arc = 0) => { const s = ALL.find((q) => q.key === key)!, base = s.cam; s.cam = (u: number, t: number) => { const b = base(u, t), k = cl((t - s.a) / len), m = mixCam(close(t), b, 1 - Math.pow(1 - k, 3)); m.pos[1] += Math.sin(Math.sqrt(k) * Math.PI) * arc; return k >= 1 ? b : m; }; };
push("rich", 43.46, 0.42, (t) => { eye.position.set(0.05, 1.55, 4.3); eye.updateMatrixWorld(true); cellarAct(t, "rich"); CE.hero.update(t, eye); const p = CE.hero.headPoint(43, -121); return { pos: [p.x + 0.02, p.y, p.z + 0.36], look: [p.x, p.y, p.z], fov: 44, roll: 0 }; });
pull("drive", 0.75, (t) => { const x = truckX(t) + FISH_EYE[0], y = FISH_EYE[1], z = T0[2] + FISH_EYE[2]; return { pos: [x, y, z + 0.34], look: [x, y, z], fov: 44, roll: 0 }; });
// the truck leaves; the camera sails on into the street lamp by the road and comes out of the lamp over the bar
const ROAD_LAMP: V3 = [ROAD_LAMP_X, 3.46, 3.9];
push("drive", 45.16, 0.5, () => ({ pos: [ROAD_LAMP[0] - 0.19, ROAD_LAMP[1], ROAD_LAMP[2]], look: ROAD_LAMP, fov: 46, roll: 0 }));
pull("pourglass", 0.7, () => ({ pos: [-0.3, BAR_LAMP[1] - 0.12, BAR_LAMP[2] + 0.42], look: [-0.3, BAR_LAMP[1], BAR_LAMP[2]], fov: 46, roll: 0 }));
push("nobody", 52.14, 0.42, () => ({ pos: [BAR_LAMP[0], BAR_LAMP[1] - 0.12, BAR_LAMP[2] + 0.5], look: BAR_LAMP, fov: 46, roll: 0 }));
pull("stop", 0.7, (t) => { const x = stopX(t) + HEADLAMP[0], y = HEADLAMP[1], z = T0[2] + HEADLAMP[2]; return { pos: [x + 0.5, y + 0.04, z + 0.22], look: [x, y, z], fov: 46, roll: 0 }; }, 1.0);
// ---------------------------------------------------------------- acting
const pop = (t: number, a: number, k = 1) => (t < a || t > a + 0.3 ? 0 : Math.sin(((t - a) / 0.3) * Math.PI) * 0.09 * k);      // a small squash when something lands
const go = (p: Puppet, q: PPose) => { p.pose = q; };
const walkTo = (p: Puppet, t: number, a: number, b: number, x0: number, x1: number, run = false): { legs: number; turn: number; run: boolean } | null => { const k0 = cl((t - a) / (b - a)), k = k0 < 0.85 ? k0 * 1.081 : 0.919 + 0.081 * (1 - Math.pow(1 - (k0 - 0.85) / 0.15, 2)), n = Math.max(0.25, Math.round(Math.abs(x1 - x0) / (run ? 0.82 : 0.52) - 0.25) + 0.25); p.position.x = x0 + (x1 - x0) * k; return t > a && t < b ? { legs: n * k, turn: Math.sign(x1 - x0) * (0.8 - 0.4 * ss(b - 0.22, b, t)), run } : null; };
let L: Lake, K: ReturnType<typeof buildDock>, U: ReturnType<typeof buildUnder>, SH: ReturnType<typeof buildShops>, RD: ReturnType<typeof buildRoad>, CE: ReturnType<typeof buildCellar>, BR: ReturnType<typeof buildBar>;
const G_IN = new THREE.Vector3(3.55, 1.4, 2.35), G_OUT = new THREE.Vector3(5.8, 1, 2.5);
function lakeAct(t: number, key: string) {
  const { hero, partner, mode } = L; mode.row = key === "row"; mode.pipe = key === "row" ? 0 : 1; mode.map = t < 5; hero.position.set(0.95, 0.07, 0.02); partner.position.set(-1.25, 0.07, 0.05); hero.visible = partner.visible = true; hero.gaze = key === "duo" && t > 3.3 ? G_IN : undefined; partner.gaze = key === "row" && t < 13 ? G_OUT : undefined;
  if (key === "hook" || key === "duo") { const a = turnK(t, 1.35), b = turnK(t, 3.3); go(hero, { face: t < 1.35 ? "smug" : t < 3.35 ? "laugh" : "smug", turn: (-0.7 + a * 0.7) * 0.8 - b * 0.3, headTurn: -0.85 + a * 0.95 - b * 0.6, L: [-140, 112 - a * 14 + Math.sin(t * 2.2) * 3], R: t > 3.2 ? [118, 150 + Math.sin(t * 9) * 6] : [104, 250 + Math.sin(t * 2) * 4], tilt: Math.sin(t * 1.5) * 2.5, lean: Math.sin(t * 1.1) * 1.2, squash: pop(t, 1.4) }); go(partner, { face: t > 2.6 ? "grit" : "strain", lean: -3 - Math.sin(t * 3.1) * 4, turn: -0.25, headTurn: -0.35 + turnK(t, 2.4) * 0.8, nod: Math.sin(t * 3.1) * 3 }); }
  else if (key === "row") { hero.position.x = 0.78; partner.position.set(-1.1, 0.07, 0.3); go(hero, { face: Math.sin(t * 4.2) > 0 ? "strain" : "grit", lean: Math.sin(t * 4.2 + 1) * 5, front: 0.05, nod: Math.sin(t * 4.2) * 4 }); go(partner, { face: "smug", headTurn: Math.sin(t * 1.9) * 0.6, L: [-108, 226], R: [116, 214], tilt: 3 }); }
  else if (key === "coil") { go(hero, { face: "smug", headTurn: -0.7, turn: -0.4, L: [-96, 262], R: [96, 262] }); go(partner, { face: "strain", lean: -5 - Math.sin(t * 3.1) * 5, nod: Math.sin(t * 3.1) * 4, headTurn: 0.35 }); }
  else if (key === "tangle") { const w = Math.sin(t * 7); go(partner, { face: t > 15.7 ? "shock" : "grit", lean: w * 7, tilt: -w * 6, turn: Math.sin(t * 3.5) * 0.5, headTurn: Math.sin(t * 3.5 + 0.6) * 0.8, bob: -Math.abs(w) * 8 }); go(hero, { face: "laugh", headTurn: -0.7, turn: -0.4, L: [-70, 232], R: [70, 232], bob: -Math.abs(Math.sin(t * 9)) * 6 }); }
  else if (key === "long") { go(partner, { face: "shock", headTurn: 0.5, lean: Math.sin(t * 2) * 3 }); go(hero, { face: "deadpan", headTurn: -0.5, L: [-104, 250], R: [98, 60 + Math.sin(t * 8) * 3] }); }
  else if (key === "dark") { go(partner, { face: "shock", headTurn: 0.8, tilt: 3 }); go(hero, { face: "shock", headTurn: -0.8, tilt: -3, L: [-100, 236], R: [100, 236] }); }
  else { const h = ss(21.6, 22.0, t); go(partner, { face: h < 1 ? "strain" : "grit", lean: -6 - h * 7, headTurn: -0.6 }); go(hero, { face: "smug", headTurn: -0.8, turn: -0.5, L: [-108, 210], R: [98, 262] }); }
}
function dockAct(t: number, key: string) {
  const { hero, partner, g1, g2, old, bro } = K;
  if (key === "straw") { const m = mouthAt(t, 20.05, 21.42), a = turnK(t, 19.95); go(bro, { face: t < 20.0 ? "deadpan" : t > 21.42 ? "laugh" : "deadpan", talk: m, talkEyes: "smug", turn: 0.35 - a * 0.35, headTurn: 0.6 - a * 0.6, R: [120, 120 - a * 20 + Math.sin(t * 5) * 3], L: a > 0 ? [-120, 190 + Math.sin(t * 8) * 14] : [-96, 262], tilt: Math.sin(t * 5) * 3 * a, lean: a * 2 }); return "D"; }
  if (key === "pour") { go(hero, { face: t > 24.2 ? "laugh" : "smug", turn: 0.3, headTurn: 0.55 - turnK(t, 24.15) * 0.6, R: [150, 78 + Math.sin(t * 4) * 3], L: [-88, 256], lean: 3, tilt: Math.sin(t * 2) * 2 }); return "A"; }
  if (key === "wait" || key === "waits") { const f = Math.floor((t - 24.9) * 3.4) % 2; go(partner, { face: "deadpan", headTurn: key === "waits" ? 0.1 : 0.7 - turnK(t, 25.7) * 0.75, turn: key === "waits" ? 0 : 0.3, L: [-92, 262], R: [96, 250 + (f && key === "wait" ? 12 : 0)], blink: t > 26.72 && t < 26.88 ? true : undefined, nod: key === "waits" ? 3 : 0, tilt: key === "waits" ? 4 : 0 }); return "B"; }
  if (key === "fish") { const s = t > 27.32; go(partner, { face: s ? "shock" : "deadpan", headTurn: s ? 0.55 - ss(27.5, 28.1, t) * 0.4 : 0.5, L: s ? [-120, 120] : [-92, 262], R: s ? [122, 132] : [96, 250], squash: -pop(t, 27.32, 1.3), lean: s ? -5 : 0, nod: s ? ss(27.6, 28.1, t) * 9 : 0 }); return "B"; }
  if (key === "whoosh") { const w = Math.sin(t * 38), h = t < 28.42 ? 0 : 1; partner.position.x = -0.55 - ss(28.4, 28.7, t) * 0.25; go(partner, { face: t < 28.42 ? "shock" : t > 28.95 ? "laugh" : "shock", lean: h * (-9 + w * 1.4), headTurn: 0.4, L: [-128, 70 + w * 5], R: [118, 62 - w * 5], bob: h * -Math.abs(Math.sin(t * 9)) * 10, tilt: w * 2 * h }); return "B"; }
  partner.position.x = -0.55;
  if (key === "sandwich") { const sn = Math.floor(t * 2.2) % 2; go(g1, { face: "stern", turn: 0.45, headTurn: 0.75, R: [116, 168 + Math.sin(t * 6) * 4], L: [-98, 256], lean: 5 + Math.sin(t * 2) * 2, tilt: 4 }); go(g2, { face: "deadpan", turn: -0.35, headTurn: -0.7 + sn * 0.1, L: [-72, 128], R: [94, 258], lean: -4 }); go(old, { face: t > 30.5 ? "shock" : "deadpan", headTurn: -0.5 + turnK(t, 30.4) * 0.5, L: [-104, 205], R: [102, 205], bob: t > 30.5 ? -Math.abs(Math.sin(t * 8)) * 3 : 0 }); return "C"; }
  g1.position.x = -0.78; const lk = ss(36.75, 37.05, t), dn = ss(37.72, 37.95, t);
  go(g2, { face: "deadpan", headTurn: 0.6, turn: 0.3, L: [-94, 260], R: [94, 260] }); go(old, { face: key === "looks" ? "deadpan" : "smug", headTurn: -0.4, L: [-80, 240], R: [80, 240] });
  go(g1, { face: "deadpan", headTurn: 0.3 - lk * 0.2, nod: lk * 13 * (1 - dn) + dn * 6, tilt: lk * 5, lean: dn * 13, squash: dn * 0.2, L: dn ? [-46 - Math.sin(t * 13) * 11, 250 + dn * 160] : [-96, 260], R: dn ? [22 + Math.sin(t * 13) * 11, 250 + dn * 160] : [96, 260] }); return "C";
}
function roadAct(t: number, key: string) {
  const { guard, g2, hero, partner, T, bar } = RD, dr = T.doors; const dawn = key === "drive"; hero.visible = partner.visible = false; guard.visible = g2.visible = !dawn; RD.torch.visible = key === "check" || key === "torch"; let x = -0.6; const loot = T.g.getObjectByName("loot") as THREE.PointLight; loot.intensity = 0;
  guard.position.set(1.2, 0, 1.1); g2.position.set(3.2, 0, 1.3); bar.rotation.x = 0; dr.forEach((d) => (d.rotation.y = 0));
  if (key === "check") { const w = walkTo(guard, t, 9.3, 10.72, 2.0, 0.7); go(guard, { face: "stern", ...(w ?? {}), L: [-118, 172 + Math.sin(t * 5) * 14] }); go(g2, { face: "deadpan", headTurn: -0.7 + turnK(t, 10.1) * 0.4, turn: -0.4, L: [-92, 262], R: [104, 74 + Math.sin(t * 5) * 4] }); }
  else if (key === "torch") { guard.position.x = 0.5; const s = Math.sin((t - 10.7) * 5); go(guard, { face: "stern", talk: undefined, L: [-128, 130 + s * 26], R: [96, 258], turn: -0.35, headTurn: -0.5 + turnK(t, 11.2) * 0.6, lean: -3 + s * 2 }); }
  else if (dawn) { x = truckX(t); }
  else if (key === "stop") { const k = ss(52.1, 53.0, t); x = stopX(t); guard.position.set(4.3, 0, 0.9); g2.position.set(5.3, 0, -1.7); go(guard, { face: "stern", turn: -0.4, headTurn: -0.6, L: [-138, 66 - Math.sin(k * 3.14) * 12], R: [96, 258], squash: pop(t, 52.35) }); go(g2, { face: "deadpan", headTurn: -0.7, turn: -0.4, L: [-92, 262], R: [92, 262] }); T.g.rotation.z = -Math.sin(cl((t - 52.8) / 0.4) * 3.14) * 0.025; }
  else { const o = ss(53.75, 54.15, t); x = -0.4; dr.forEach((d, i) => (d.rotation.y = (i ? 1 : -1) * o * 1.95 * (1 + 0.06 * Math.sin(cl((t - 54.1) / 0.4) * 9) * (1 - cl((t - 54.1) / 0.4))))); loot.intensity = 2.2 * o; guard.position.set(-4.1, 0, 0.6); g2.visible = false; hero.visible = partner.visible = true; hero.position.set(-3.95, 0, 1.42); partner.position.set(-3.6, 0, 2.0); hero.pose = { face: "shock", headTurn: -0.6, turn: -0.4, L: [-60, 238], R: [60, 238], lean: Math.sin(t * 9) * 0.6 }; partner.pose = { face: "shock", headTurn: -0.7, turn: -0.4, L: [-66, 236], R: [66, 236] };
    if (key === "open") { guard.position.set(-4.1, 0, 0.6); go(guard, { face: t > 54.15 ? "shock" : "stern", headTurn: 0.7, turn: 0.45, R: [128, 150 - o * 30], L: [-96, 258], lean: -o * 3, squash: -pop(t, 54.15) }); }
    if (key === "sniff") { const s = ss(54.9, 55.3, t), v = turnK(t, 55.55); go(guard, { face: v > 0.5 ? "shock" : "deadpan", headTurn: 0.2, front: 0.12, R: [34 + (1 - s) * 70 + v * 56, 186 + (1 - s) * 30 + v * 20], L: [-94, 258], bendR: 1, nod: s * (1 - v) * (5 + Math.sin(t * 22) * 2.4), tilt: s * 5 - v * 9, lean: -v * 6, blink: v > 0.1 && v < 0.9 }); }
    if (key === "forthis") { const m = mouthAt(t, 56.25, 57.42), g = ss(56.95, 57.1, t); go(guard, { face: "deadpan", talk: m, talkEyes: t < 57.0 ? "stern" : "shock", front: 0.12, turn: 0.4 - turnK(t, 57.5) * 0.35, headTurn: 0.65 - turnK(t, 57.44) * 0.65, R: [108, 190 - g * 26 + Math.sin(t * 9) * 5], L: [-120 - g * 10, 230 - g * 70], tilt: g * 6 + Math.sin(t * 7) * 1.5, blink: t > 57.65 && t < 57.8 }); }
    RD.sniffB.visible = key === "sniff" || key === "forthis"; }
  if (["check", "torch", "drive", "stop"].includes(key)) RD.sniffB.visible = false; const v = x - T.g.position.x; void v; T.g.position.x = x; T.g.position.y = Math.abs(Math.sin(t * 13)) * (dawn ? 0.03 : 0.004); T.wheels.forEach((w) => (w.rotation.z = -x / 0.345)); return dawn;
}
function shopsAct(t: number) {
  const { hero, shop, cust, guard } = SH; const a = turnK(t, 5.35); go(shop, { face: "smug", L: [-92, 200], R: [90, 200], headTurn: -0.3, tilt: Math.sin(t * 2) * 2 }); go(hero, { face: t < 5.4 ? "smug" : "laugh", back: 1, headTurn: 0.3, R: a > 0 ? [116, 54 + Math.sin(t * 9) * 7] : [104, 168 + Math.sin(t * 3) * 4], L: a > 0 ? [-116, 54 - Math.sin(t * 9) * 7] : [-94, 256], tilt: Math.sin(t * 4) * 2, bob: a > 0 ? -Math.abs(Math.sin(t * 7)) * 5 : 0 });
  const w = walkTo(cust, t, 6.7, 7.95, 4.75, 6.3), s = t > 8.12, r8 = turnK(t, 8.02); go(cust, { face: s ? "shock" : "deadpan", back: 1, ...(w ?? { turn: 0.4 * (1 - r8), headTurn: 0.4 - r8 * 0.2, tilt: s ? Math.sin(t * 16) * 2.2 : 0, L: s ? [-88, 40] : undefined, R: s ? [88, 40] : undefined, squash: -pop(t, 8.12, 1.3), lean: s ? -4 : 0 }) }); go(guard, { face: "smug", L: [-92, 200], R: [90, 200], headTurn: -0.5 }); SH.A.userData.tag.rotation.z = Math.sin(t * 9) * 0.08 * Math.exp(-(t - 4.8) * 1.5); SH.B.userData.tag.scale.setScalar(1 + pop(t, 8.12, 3));
}
function cellarAct(t: number, key: string) {
  const { hero, partner } = CE; if (key === "november") { const w = walkTo(hero, t, 38.7, 40.3, -2.3 + 1.2, -0.42); hero.position.z = 0.9; go(hero, { face: w ? "smug" : "laugh", ...(w ?? { L: [-124, 190 - Math.sin(t * 6) * 9], R: [96, 256], headTurn: -0.2 }) }); go(partner, { face: t > 40.2 ? "laugh" : "smug", headTurn: -0.6 + turnK(t, 40.2) * 0.6, L: [-94, 258], R: [118, 150 + Math.sin(t * 5) * 8] }); }
  else { hero.position.x = -0.42; const j = Math.abs(Math.sin((t - 42.4) * 7.2)), hop = key === "rich" ? j * 0.2 : 0; hero.position.y = hop; partner.position.y = key === "rich" ? Math.abs(Math.sin((t - 42.4) * 7.2 + 0.8)) * 0.2 : 0; const m = mouthAt(t, 42.45, 43.3); go(hero, { face: "laugh", L: [-116, 18 - j * 14], R: [112, 22 - j * 14], squash: (0.25 - Math.min(0.25, j)) * 0.3, talk: m, talkEyes: "smug", tilt: Math.sin(t * 7) * 4 }); go(partner, { face: "laugh", L: [-112, 24], R: [116, 14], tilt: -Math.sin(t * 7) * 4 }); }
}
function barAct(t: number, key: string) {
  const { hero, partner, cust, pl, CG, BT, many, water } = BR; many.forEach((g) => (g.visible = key === "nobody")); cust.visible = key !== "nobody"; CG.visible = key === "pourglass"; BT.visible = key !== "pourglass"; BR.hb.visible = key === "pourglass"; water.visible = false; BR.hg.visible = key === "sip" || key === "water" || key === "dies"; hero.position.set(0.6, 0.12, -1.0);
  const f = key === "pourglass" ? ss(45.6, 46.7, t) : 1, liq = CG.userData.liq as THREE.Mesh; liq.scale.y = Math.max(0.02, f); let dead = 0;
  if (key === "pourglass") { hero.position.x = 0.62; go(hero, { face: "smug", turn: -0.3, headTurn: -0.55 + turnK(t, 46.3) * 0.5, L: [-132, 92 + Math.sin(t * 5) * 2], R: [92, 230], front: 0.42, lean: -3 }); go(cust, { face: "deadpan", back: 1, turn: 0.2, headTurn: 0.3, L: [-94, 246], R: [92, 236], nod: Math.sin(t * 3) * 2 }); go(partner, { face: "smug", headTurn: -0.7, L: [-60, 238], R: [60, 238] }); BR.pour(t > 45.55 && t < 46.75); }
  else { go(partner, { face: key === "nobody" ? "deadpan" : t > 47.3 ? "shock" : "smug", headTurn: key === "nobody" ? -0.4 + turnK(t, 51.3) * 0.4 : -0.7, L: [-70, 238], R: [70, 238], nod: key === "nobody" ? 5 : 0 }); go(hero, { face: key === "nobody" ? "deadpan" : t > 47.3 ? "shock" : "smug", headTurn: key === "nobody" ? 0.4 - turnK(t, 51.3) * 0.4 : -0.7, L: [-92, 232], R: [92, 232], nod: key === "nobody" ? 6 + ss(51.2, 51.8, t) * 6 : 0, tilt: key === "nobody" ? -5 : 0 }); }
  if (key === "sip") { const back = 1 - ss(46.84, 47.04, t), u = ss(46.88, 47.1, t) * (1 - ss(47.36, 47.5, t)), y = t > 47.38; go(cust, { face: y ? "yuck" : "deadpan", back, turn: 0.15, headTurn: 0.25, R: [48 + (1 - u) * 70, 72 + (1 - u) * 110], L: [-94, 258], bendR: 1, tilt: y ? 8 + Math.sin(t * 34) * 2.4 : -u * 9, squash: pop(t, 47.4, 1.2), lean: y ? 4 : -u * 4 }); BR.hg.rotation.z = u * 0.9; }
  if (key === "water" || key === "dies") { const a = turnK(t, 48.05), k = ss(48.4, 48.6, t) * (1 - ss(49.05, 49.25, t)); go(cust, { face: key === "dies" ? "shock" : "deadpan", turn: -0.55 * a, headTurn: -0.75 * a, L: [-94, 258], R: [118 - a * 268, 170 - a * 62], bendR: 1, lean: -a * 5 }); BR.hg.rotation.z = k * 1.75; BR.spill(k > 0.5); if (key === "dies") dead = ss(49.45, 50.0, t); }
  pl.set(dead, t);
}
const grade = { sat: -0.02, con: 0.05, bright: 0.035, vig: 0.38, bloom: 0.3, bloomT: 0.78, ao: 1.3, aoColor: "#241c40", film: true };
let built = false; const lake = (root: THREE.Group) => { L = buildLake(root); K = buildDock(L.root); built = true; return L; };
export const SETS: SetModule[] = [
  { name: "lake", ink: 0.0001, grade, shots: [...by("lake"), ...by("dock")].sort((a, b) => a.a - b.a), build: (root) => { const l = lake(root); void built; return { root: l.root, update: (c) => { const k = c.shot.key, d = by("dock").some((s) => s.key === k), side = d ? dockAct(c.t, k) as "A" : ""; if (!d) lakeAct(c.t, k); l.boat.visible = !d; l.hose.visible = !d && l.mode.pipe > 0; l.fore.visible = !d; l.update(c); l.hose.visible = !d && l.mode.pipe > 0; K.update(c, side); l.dim(k === "dark" ? ss(18.45, 18.6, c.t) : 0); l.tangle(k === "tangle" ? ss(14.94, 15.25, c.t) : 0); l.heap(k === "long"); } }; } },
  { name: "under", ink: 0.0001, grade: { ...grade, sat: 0 }, shots: by("under"), build: (root) => { U = buildUnder(root); return { root: U.root, update: (c) => { const t = c.t, k = c.shot.key; go(U.g1, { face: "stern", headTurn: Math.sin(t * 1.7) * 0.8, L: [-96, 260], R: [104, 78] }); go(U.g2, { face: "deadpan", headTurn: -Math.sin(t * 1.3) * 0.7, L: [-96, 260], R: [96, 260], tilt: k === "over" ? 4 : 0 }); U.update(c, k === "drop" ? cl((t - 22.35) / 0.95) : -1); } }; } },
  { name: "shops", ink: 0.0001, grade, shots: by("shops"), build: (root) => { SH = buildShops(root); return { root: SH.root, update: (c) => { shopsAct(c.t); SH.update(c); } }; } },
  { name: "road", ink: 0.0001, grade, shots: by("road"), build: (root) => { RD = buildRoad(root); return { root: RD.root, update: (c) => { const d = roadAct(c.t, c.shot.key); RD.update(c, d); } }; } },
  { name: "cellar", ink: 0.0001, grade, shots: by("cellar"), build: (root) => { CE = buildCellar(root); return { root: CE.root, update: (c) => { cellarAct(c.t, c.shot.key); CE.update(c); } }; } },
  { name: "bar", ink: 0.0001, grade, shots: by("bar"), build: (root) => { BR = buildBar(root); return { root: BR.root, update: (c) => { barAct(c.t, c.shot.key); BR.update(c); } }; } },
];
