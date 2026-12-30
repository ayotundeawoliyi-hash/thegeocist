// Dev harness for the residential hill (sets/wres.ts): the low glide past each hero driveway (#5), the look down the hill
// to the lit RON'S GARAGE sign, a wide from the top, and the spring variant (#29).
// Render (from iceland-short/): ENTRY=src/videos/drive/dev/res.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
// Frames: 0 glide hero 1 | 30 glide hero 2 | 60 glide hero 3 | 90 look down to the sign | 120 wide from the top | 150 glide pass (moving)
//         180 spring hero 2 | 210 spring look down | 240 spring wide | 270 close on hero 1 tyre + icon
import * as THREE from "three";
import { SetModule, V3, Cam, ShotSpec } from "../core";
import { buildResHill, resLook, ResHill, hY, Season } from "./wres";

let A: ResHill | null = null, B: ResHill | null = null;
const cam = (h: () => ResHill | null, f: (r: ResHill) => Cam) => (): Cam => { const r = h(); return r ? f(r) : { pos: [0, 2, 10], look: [0, 1, 0], fov: 40 }; };
const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
/** low glide angle on hero i: camera low in the road, uphill of the driveway, looking across at the car's nose and the garage */
const glide = (r: ResHill, i: number, du = 0): Cam => { const d = r.heroes[i].drive, c = r.heroes[i].carPos; return { pos: [1.2, hY(d.z + 7 - du) + 1.0, d.z + 7 - du], look: [c.x - 0.5, c.y + 1.0, c.z - 0.3 - du * 0.3], fov: 42 }; };
const down = (r: ResHill): Cam => ({ pos: v3(r.lookFrom), look: v3(r.sign), fov: 16 });
const wide = (): Cam => ({ pos: [-2.5, hY(36) + 2.2, 36], look: [0.5, hY(-60) + 1, -60], fov: 46 });
const shot = (key: string, a: number, c: () => Cam, extra: Partial<ShotSpec> = {}): ShotSpec => ({ key, a, tod: "day", sunEl: 22, sunAz: 2.2, shadowR: 26, cam: c, ...extra });
const mk = (name: string, season: Season, shots: ShotSpec[]): SetModule => ({
  name, ink: 0.0001, grade: { sat: -0.15, con: -0.03, bright: 0.03, vig: 0.14, bloom: 0.35, ao: 2.4, film: true }, shots,
  build: (root) => { const r = buildResHill(root, season); if (season === "winter") A = r; else B = r; let sc: THREE.Scene | null = null;
    return { root: r.root, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } resLook(sc, ctx.cam.position);
      r.heroes.forEach((h) => h.setIcon(season === "winter" ? 1 : 0)); r.update(ctx.t); } }; },
});
export const SETS: SetModule[] = [
  mk("res_w", "winter", [
    shot("g1", 0, cam(() => A, (r) => glide(r, 0)), { dof: 0.3 }), shot("g2", 1, cam(() => A, (r) => glide(r, 1)), { dof: 0.3 }), shot("g3", 2, cam(() => A, (r) => glide(r, 2)), { dof: 0.3 }),
    shot("down", 3, cam(() => A, down), { shadowR: 40 }), shot("wide", 4, cam(() => A, wide), { shadowR: 60 }),
    { key: "pass", a: 5, tod: "day", sunEl: 22, sunAz: 2.2, shadowR: 26, cam: (u: number) => { const r = A; return r ? glide(r, 1, 2 + u * 10) : { pos: [0, 2, 10] as V3, look: [0, 1, 0] as V3, fov: 40 }; } },
    shot("top", 10, cam(() => A, (r) => { const d = r.heroes[0].drive; return { pos: [d.x - 4, d.y + 34, d.z + 0.01], look: [d.x - 4, d.y, d.z], fov: 50 }; })),
    shot("tyre", 9, cam(() => A, (r) => { const h = r.heroes[0], t = h.tire; return { pos: [t.x - 2.6, t.y + 0.9, t.z + 2.4], look: [t.x + 0.6, t.y + 0.75, t.z - 0.6], fov: 40 }; }), { dof: 0.5, near: 0.02 }),
  ]),
  mk("res_s", "spring", [shot("s2", 6, cam(() => B, (r) => glide(r, 1)), { dof: 0.3 }), shot("sdown", 7, cam(() => B, down), { shadowR: 40 }), shot("swide", 8, cam(() => B, wide), { shadowR: 60 })]),
];
