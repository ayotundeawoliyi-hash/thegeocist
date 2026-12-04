// Shot list, cameras and character poses, timed to the voice (apple-short/voice/words.json).
import type { Pose } from "./toy";

export const FPS = 30;
export const TOTAL = 2172; // 72.4 s; the last line "And that's how" loops into "Ireland won..."
export type Shot = { id: number; a: number; b: number; set: "town" | "map" | "stage" | "eu" | "paper" | "court" | "hall"; sunAz?: number; sunEl?: number; sun?: number; hemi?: number; shadowR?: number; sunC?: string; skyC?: string; gndC?: string; dof?: number; env?: number };
const B = [0, 3.62, 6.45, 8.05, 11.5, 14.7, 17.8, 24.2, 26.9, 31.45, 34.6, 39.0, 43.4, 46.55, 49.3, 53.2, 55.85, 61.15, 65.05, 68.1, TOTAL / FPS];
const SETS: Shot["set"][] = ["town", "map", "town", "stage", "stage", "eu", "stage", "stage", "paper", "paper", "eu", "town", "town", "court", "town", "court", "court", "hall", "town", "town"];
// moody grade like the reference: golden-hour Cork, Brussels at night, a dim LED studio, a red-alert server hall
const LIGHT: Partial<Shot>[] = SETS.map((s) =>
  s === "stage" ? { sunAz: 20, sunEl: 60, sun: 1.0, hemi: 0.55, skyC: "#8a9cff", gndC: "#2a1f4a", shadowR: 14, env: 0.35, dof: 2.2 } :
  s === "court" ? { sunAz: -50, sunEl: 40, sun: 1.7, sunC: "#ffd6a8", hemi: 0.85, skyC: "#ffe6cc", gndC: "#5a3a2a", shadowR: 16, env: 0.45, dof: 2.4 } :
  s === "map" ? { sunAz: 40, sunEl: 40, sunC: "#ffe2c0", shadowR: 50, dof: 1.6 } :
  s === "paper" ? { sunAz: -60, sunEl: 18, sun: 2.4, sunC: "#ffb98a", hemi: 0.8, skyC: "#b7a8e8", gndC: "#e8a0a0", shadowR: 14, dof: 2.4 } :
  s === "eu" ? { sunAz: -30, sunEl: 35, sun: 0.8, sunC: "#a9bcff", hemi: 0.3, skyC: "#3a4a8a", gndC: "#1a1a2e", shadowR: 22, env: 0.18, dof: 2.8 } :
  s === "hall" ? { sunAz: 0, sunEl: 70, sun: 0.35, sunC: "#9fc4ff", hemi: 0.35, skyC: "#4a6aaa", gndC: "#101420", shadowR: 14, env: 0.3, dof: 2.6 } :
  { sunAz: -55, sunEl: 15, sun: 2.3, sunC: "#ffa868", hemi: 0.6, skyC: "#8a90d0", gndC: "#5a3a48", shadowR: 30, env: 0.35, dof: 3.0 });
export const SHOTS: Shot[] = SETS.map((set, i) => ({ id: i + 1, a: B[i], b: B[i + 1], set, ...LIGHT[i], ...(i + 1 === 14 || i + 1 === 16 ? { sunAz: 160 } : i + 1 === 17 ? { sunAz: -20 } : {}) }));
export const shotAt = (f: number) => { const t = f / FPS; return SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1]; };

type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll?: number; near?: number };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
const out3 = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const T = (f: number) => f / FPS;
const U = (id: number, f: number) => cl((T(f) - SHOTS[id - 1].a) / (SHOTS[id - 1].b - SHOTS[id - 1].a)); // 0..1 through the shot
const move = (id: number, p0: V3, p1: V3, l0: V3, l1: V3, fov: number, e = ease, roll = 0) => (f: number): Cam => { const k = e(U(id, f)); return { pos: lerp(p0, p1, k), look: lerp(l0, l1, k), fov, roll }; };
const CORK: V3 = [-2.82, 1.6, 16];
// the hook's opening camera (shot 20 lands exactly here for the loop)
const HOOK0: Cam = { pos: [0.9, 2.5, 14.2], look: [0.9, 2.2, 4], fov: 42 };
const HOOK1: Cam = { pos: [1.2, 2.4, 12.4], look: [1.0, 2.3, 4], fov: 42 };

export const CAMS: Record<number, (f: number) => Cam> = {
  1: (f) => { const k = ease(U(1, f)); return { pos: lerp(HOOK0.pos, HOOK1.pos, k), look: lerp(HOOK0.look, HOOK1.look, k), fov: 42 }; },
  2: move(2, [-2, 95, 70], [CORK[0] + 3, 10, CORK[2] + 15], [0, 0, 0], [CORK[0], 3, CORK[2]], 46, out3),
  3: move(3, [0.6, 1.4, 4], [0.3, 2.0, 2.4], [0, 6.5, -18], [0, 7.6, -18], 52),
  4: move(4, [1.6, 2.8, 12.5], [1.0, 3.0, 11.4], [-0.3, 4.3, -3], [-0.4, 4.3, -3], 52),
  5: move(5, [-1.0, 2.6, 13], [-0.4, 2.8, 11.8], [0.2, 4.2, -3], [0.3, 4.3, -3], 52),
  6: move(6, [6, 1.8, 9], [4, 2.6, 7], [0, 6, -14], [0, 9, -14], 50),
  7: move(7, [-2.0, 1.5, 11.5], [1.2, 1.8, 10.0], [0, 4.4, -4], [0, 4.6, -4], 52),
  8: move(8, [-1.6, 2.4, 12.5], [0.6, 2.6, 11.4], [0, 4.2, -3], [0, 4.3, -3], 52),
  9: move(9, [8, 3.4, 11], [3, 4.2, 12.5], [0, 3.4, 0], [0, 3.6, 0], 48),
  10: move(10, [3.6, 5.6, 12], [2.6, 4.8, 10.2], [0, 2.0, 0], [0, 2.3, 0], 48),
  11: move(11, [2.6, 2.7, 6.8], [1.6, 2.4, 5.4], [0.2, 1.5, 1.3], [0.25, 1.45, 1.3], 44),
  12: move(12, [-2.6, 1.6, 12.5], [-2.0, 1.8, 11.5], [0.8, 3.0, 2], [0.8, 2.8, 2], 46),
  13: move(13, [4.2, 2.6, 11], [3.4, 2.5, 9.6], [1.6, 2.4, 4.5], [2.0, 2.3, 5], 42, ease, -0.08),
  14: move(14, [-2.2, 2.8, -3.4], [-2.8, 2.7, -2.8], [-4.6, 2.3, 1.9], [-4.6, 2.3, 1.9], 50),
  15: move(15, [0, 8.5, 14], [0, 6.0, 11], [0, 1.2, -2], [0, 2.0, -3], 48),
  16: move(16, [-1.2, 2.8, -4.2], [-1.6, 3.2, -3.6], [-4.4, 2.6, 1.9], [-4.4, 2.8, 1.9], 50),
  17: (f) => { const t = T(f); if (t < 59.7) return move(17, [0, 1.9, 8], [0, 2.6, 2.2], [0, 3.2, -6], [0, 3.6, -6], 46)(f); const k = ease((t - 59.7) / 1.4); return { pos: lerp([1.0, 3.6, -2.6], [0.8, 3.6, -3.2], k), look: [0, 3.9, -6.6], fov: 44 }; },
  18: (f) => { const c = move(18, [-0.7, 1.0, 9.5], [-0.5, 1.3, 7.2], [-0.4, 2.6, -16], [-0.3, 2.8, -16], 50)(f); return { ...c, roll: 0.05 }; },
  19: move(19, [3.0, 2.4, 15], [2.4, 2.6, 13.4], [0.0, 2.9, 2.5], [0.2, 2.9, 2.5], 46),
  20: (f) => { const k = U(20, f), a = out3(k / 0.55), b = ease((k - 0.55) / 0.45);
    const P1: V3 = [0, 28, 62], L1: V3 = [0, 2, -6];
    if (k < 0.55) return { pos: lerp([4, 6, 20], P1, a), look: lerp([1, 3, 2], L1, a), fov: 48 };
    return { pos: lerp(P1, HOOK0.pos, b), look: lerp(L1, HOOK0.look, b), fov: 48 + (42 - 48) * b }; },
};

// ---------------- poses ----------------
export type Place = { who: string; at: V3; ry?: number; s?: number; pose: Pose; t?: number };
const IRE = (x: number, z: number, pose: Pose, ry = 0, y = 0): Place => ({ who: "ire", at: [x, y, z], ry, s: 1.4, pose });
const BOSS = (x: number, z: number, pose: Pose, ry = 0, y = 0): Place => ({ who: "boss", at: [x, y, z], ry, s: 1.4, pose });
const EUO = (x: number, z: number, pose: Pose, ry = 0, y = 0): Place => ({ who: "eu", at: [x, y, z], ry, s: 1.4, pose });
const hookPose = (t: number): Pose => t < 2.4 ? { arms: "point", expr: "shock", turn: -0.5 } : { arms: "cross", expr: "stern", turn: 0.35 + 0.06 * Math.sin(t * 9) };
export const POSES: Record<number, (t: number, f: number) => Place[]> = {
  1: (t) => [IRE(1.9, 7.4, hookPose(t), -0.35)],
  3: (t) => [BOSS(0, -7, { arms: t > 6.7 ? "wave" : "hips", expr: "cool" }, 0, 0.12)],
  4: (t) => [IRE(-1.3, 2.6, { arms: t > 8.8 ? "point" : "idle", expr: t > 10 ? "nervous" : "neutral", turn: -0.6 }, 0.45)],
  5: (t) => { const k = out3((t - 12.9) / 0.7); return [IRE(-1.6, 2.6, { arms: "shrug", expr: "shock", turn: 0.6 }, 0.3), BOSS(8 - 6.2 * k, 2.4, { arms: k < 1 ? "idle" : "hips", expr: "cool", walk: k > 0 && k < 1 ? 1 : 0 }, -0.3)]; },
  6: (t) => { const u = t - 14.7; return [EUO(-3 + Math.min(u, 2.2) * 1.2, -4, { walk: u < 2.2 ? 1 : 0, prop: "glass", arms: "idle", expr: u > 2.2 ? "stern" : "neutral", turn: u > 2.2 ? 0.8 : 0 }, Math.PI / 2 - (u > 2.2 ? 0.7 : 0))]; },
  8: () => [BOSS(0, 1.5, { arms: "hips", expr: "cool" }, 0, 0.5)],
  7: (t) => [BOSS(0, 1.5, { arms: t > 19.8 ? "shrug" : "idle", expr: t > 19.8 ? "nervous" : "cool", sweat: t > 19.8 }, 0, 0.5)],
  11: (t) => { const k = t < 37.1 ? 0 : out3((t - 37.1) / 0.22), up = t > 37.8 ? 1 - out3((t - 37.8) / 0.4) : 1; return [EUO(0, 0.7, { arms: "slam", k: k * up + (t > 37.8 ? 1 - up : 0), prop: "stamp", expr: t > 36.9 ? "stern" : "neutral" })]; },
  12: (t) => [IRE(2.6, 6.5, { arms: t > 40.6 ? "shrug" : "idle", expr: t > 40.5 ? "shock" : "neutral", turn: -0.5 }, -0.3)],
  13: (t) => [IRE(2.6, 6.5, { arms: "cross", expr: "stern", turn: t > 45 ? 0.45 * Math.sin((t - 45) * 9) : 0.2 }, -0.3)],
  14: (t) => [IRE(-5.7, 1.9, { arms: "cross", expr: "stern" }, Math.PI), BOSS(-3.5, 1.9, { arms: "hips", expr: "cool", turn: t > 47.8 ? 0.4 : 0 }, Math.PI), EUO(4.6, 1.9, { arms: "hips", expr: "stern" }, Math.PI)],
  16: (t) => [IRE(-5.7, 1.9, { arms: "up", k: 1, expr: "laugh", bounce: 0.08 }, Math.PI), BOSS(-3.5, 1.9, { arms: "up", k: 1, expr: "grin", bounce: 0.08 }, Math.PI), EUO(4.6, 1.9, { arms: "cross", expr: "sad" }, Math.PI)],
  17: (t) => { const k = t < 60.15 ? 0 : out3((t - 60.15) / 0.18); return [
    { who: "j1", at: [0, 1.9, -6.6], s: 1.4, pose: { arms: "slam", k: t < 59.5 ? 1 : k, prop: "gavel", expr: t > 60.2 ? "stern" : "neutral" } },
    { who: "j2", at: [-2.6, 1.9, -6.6], s: 1.4, pose: { arms: "cross", expr: "stern" } }, { who: "j3", at: [2.6, 1.9, -6.6], s: 1.4, pose: { arms: "idle", expr: "neutral" } },
    IRE(-5.7, 1.9, { arms: "idle", expr: t > 60.4 ? "shock" : "neutral" }, Math.PI), BOSS(-3.5, 1.9, { arms: "idle", expr: t > 60.4 ? "shock" : "cool" }, Math.PI), EUO(4.6, 1.9, { arms: "hips", expr: "smile" }, Math.PI)]; },
  18: (t) => [BOSS(0.85, 3.0, { arms: t > 62 ? "up" : "shrug", k: 0.8, expr: "shock", sweat: true }, 0, 0)],
  19: (t) => [IRE(2.6, 6.8, { arms: t > 66.2 ? "up" : "idle", k: 1, expr: t > 65.6 ? "wow" : "neutral", turn: -0.6, bounce: t > 66.2 ? 0.05 : 0 }, -0.4)],
  20: (t) => [{ ...IRE(1.9, 7.4, hookPose(t - TOTAL / FPS + 0.0001 < 0 ? 0 : 0), -0.35), t: t - TOTAL / FPS }],
};
