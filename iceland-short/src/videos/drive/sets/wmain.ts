// Main Street for the winter-mechanic short: buildMainStreet(root, { spring }) builds the whole street at the
// lead's layout (sets/winter.ts): the road runs along z (x -5..5, centre line x = 0), kerbs at x = +-5.05, sidewalks
// to x = +-9 at y = SW_Y (0.12), shop facades on the planes x = +-9 facing the road, and the garage lot gap on the
// right side (x > 9, z -26..-76) left empty for Ron's garage and the boat. Cross streets run along x at z = +50 and -90.
//
//   const ms = buildMainStreet(root, { spring: false });  // builds into root
//   ms.update(ctx.cam.position, t)                        // every frame (interior light pool, LOD, wind)
//   ms.bankSignMount   Object3D on the bank's wall bracket: +z of its local frame faces up the street (toward +z),
//                      local -z faces down it; the sign hangs from its origin (y down). Add the time/temp sign to it.
//   ms.BANK_SIGN       the same mount as world data { pos, ry } in set space (sign plane normal = (sin ry, 0, cos ry))
//   ms.wires           overhead cable curves (set space) for birds to perch on
//   ms.buildings       placed building groups with { side, z, w, h, name, shop }
//
// Owns: sets/wmain*.ts, sets/interiors/*. Read the header of wmain_bldg.ts for the building construction.
import * as THREE from "three";
import { building, BSpec, ShopKind, GF } from "./wmain_bldg";
import { SW_Y, rnd, updateDetail } from "./wmain_util";
import { buildStreet, StreetOut } from "./wmain_street";
import { buildFar } from "./wmain_far";
import { lightPool } from "./winterRoom";

export type MainOpts = { spring?: boolean; garageGap?: boolean };
export type Placed = { side: -1 | 1; z: number; w: number; h: number; name: string; shop: ShopKind; group: THREE.Group };
export type MainStreet = { update: (camPos: THREE.Vector3, t?: number) => void; bankSignMount: THREE.Object3D; BANK_SIGN: { pos: [number, number, number]; ry: number };
  wires: THREE.Curve<THREE.Vector3>[]; buildings: Placed[]; street: StreetOut };

export const FACADE_X = 9, CROSS_Z = [50, -90], CROSS_W = 11, GARAGE_GAP: [number, number] = [-26, -76];
export const BANK_Z = -38.5;   // the bank faces Ron's garage across the street (left side)

const NAMES: Record<Exclude<ShopKind, "BANK">, [string, string][]> = {
  BAKERY: [["MAPLE CRUST BAKERY", "FRESH BREAD · PASTRIES"], ["HOLLOW OAK BREAD CO.", "BAKED DAILY"]],
  DINER: [["ROSIE'S DINER", "BREAKFAST ALL DAY"], ["BLUE SPRUCE CAFE", "COFFEE · PIE · SOUP"]],
  HARDWARE: [["PINE HOLLOW HARDWARE", "TOOLS · PAINT · ROCK SALT"], ["KETTLE CREEK SUPPLY", "FARM & HOME"]],
  BARBER: [["SHARP & SONS", "BARBERS SINCE 1952"], ["CLIPPER JOE'S", "CUTS · SHAVES"]],
  BOOKS: [["DOG-EARED BOOKS", "NEW & USED"], ["THE PAGE TURNER", "BOOKS · MAPS · GIFTS"]],
  "POST OFFICE": [["POST OFFICE", "MAIL · PARCELS · STAMPS"], ["POST OFFICE", "MAIL · PARCELS · STAMPS"]],
};
const PAL: { trim: string; board: string; letter: string; awning: string | null }[] = [
  { trim: "#2a4f6e", board: "#1d3550", letter: "#f2ead2", awning: "#2a6db0" }, { trim: "#6d1f22", board: "#5a1518", letter: "#d8b25a", awning: "#b3141c" },
  { trim: "#2f4a34", board: "#203626", letter: "#efe6c8", awning: "#2f7d3a" }, { trim: "#1d1f22", board: "#141517", letter: "#d8b25a", awning: null },
  { trim: "#f1ece0", board: "#13294b", letter: "#f6f1e4", awning: null }, { trim: "#4d2244", board: "#3a1834", letter: "#efe2c8", awning: "#7a2f6a" },
  { trim: "#7a5a2a", board: "#2a2018", letter: "#e8c878", awning: "#c98a2a" }, { trim: "#3a5560", board: "#22333a", letter: "#f2ead2", awning: "#3f7f8a" },
];
const APT_TINTS = ["#ffffff", "#f3e6cf", "#e2e8e0", "#efd9c8", "#dfe3ea", "#f6efe0"], FAC_TINTS = ["#ffffff", "#d9c4b4", "#c8b8a8", "#ffffff"];

/** Street frontage per side: [zStart, zEnd] runs (zStart > zEnd), building centres placed along -z. */
function runs(side: -1 | 1, garageGap: boolean): [number, number][] {
  const out: [number, number][] = [[118, CROSS_Z[0] + CROSS_W / 2 + 0.5], [CROSS_Z[0] - CROSS_W / 2 - 0.5, CROSS_Z[1] + CROSS_W / 2 + 0.5], [CROSS_Z[1] - CROSS_W / 2 - 0.5, -222]];
  if (side > 0 && garageGap) { const [a, b] = out[1]; out.splice(1, 1, [a, GARAGE_GAP[0]], [GARAGE_GAP[1], b]); }
  return out;
}

export function buildMainStreet(root: THREE.Object3D, o: MainOpts = {}): MainStreet {
  const spring = !!o.spring, R = new THREE.Group(); R.name = "mainStreet"; root.add(R);
  const placed: Placed[] = []; let seed = 1, mount: THREE.Object3D | null = null;
  const kinds: Exclude<ShopKind, "BANK">[] = ["BAKERY", "DINER", "HARDWARE", "BARBER", "BOOKS", "POST OFFICE"];
  let ki = 0; const used = new Map<string, number>();
  for (const side of [-1, 1] as const) for (const [z0, z1] of runs(side, o.garageGap !== false)) {
    const r = rnd(side * 17 + z0); let z = z0;
    while (z - z1 >= 8.9) {
      let w = [9, 12, 15, 12][Math.floor(r() * 4)];
      const bankStart = BANK_Z + 7.5, wantBank = side < 0 && !mount && z0 > bankStart && z1 < bankStart;
      if (wantBank && Math.abs(z - bankStart) < 0.01) w = 15;
      else if (wantBank && z > bankStart) { const R = Math.round(z - bankStart); if (R <= 15) w = R; else if (R - w < 9) w = Math.max(9, R - 9); }
      if (z - w < z1 - 0.01) w = Math.floor((z - z1) / 3) * 3; if (w < 9) break;
      const isBank = wantBank && Math.abs(z - bankStart) < 0.01;
      const kind: ShopKind = isBank ? "BANK" : kinds[ki++ % kinds.length]; const pal = PAL[(seed * 5) % PAL.length];
      let name = "", sub: string | undefined;
      if (kind === "BANK") { name = "NORTHWIND FROST BANK"; sub = "EST. 1898 · SAVINGS · LOANS"; }
      else { const k = used.get(kind) ?? 0; used.set(kind, k + 1); [name, sub] = NAMES[kind][k % 2]; }
      const kitK = kind === "BANK" ? "apt" : (r() < 0.5 ? "apt" : "fac");
      const spec: BSpec = { w, d: 14, upper: kind === "BANK" ? 2 : 1 + Math.floor(r() * 3), kit: kitK as "apt" | "fac", tint: kind === "BANK" ? "#f1ece2" : (kitK === "apt" ? APT_TINTS[seed % APT_TINTS.length] : FAC_TINTS[seed % FAC_TINTS.length]),
        win: kind === "BANK" ? "centered_large" : ["centered_large", "centered_double", "centered_small", "centered_medium"][Math.floor(r() * 4)], shop: kind, name, sub,
        board: kind === "BANK" ? "#1b2a3a" : pal.board, letter: kind === "BANK" ? "#d8b25a" : pal.letter, trim: kind === "BANK" ? "#1b2a3a" : pal.trim, awning: kind === "BANK" || kind === "POST OFFICE" ? null : pal.awning,
        door: w >= 12 && kind !== "BANK", fireEscape: kitK === "apt" && r() < 0.35, seed, blade: kind !== "BANK" && r() < 0.4 };
      const b = building(spec, spring); const g = b.group; g.name = "b";
      const zcc = z - w / 2; g.position.set(side * FACADE_X, SW_Y, zcc); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; R.add(g);
      placed.push({ side, z: zcc, w, h: b.h, name, shop: kind, group: g });
      if (kind === "BANK") {
        // wall bracket for the time/temperature sign: a steel arm projecting 1.6 m from the facade at first-floor height,
        // toward the garage end of the bank (local +x of a left-side building is world -z)
        const br = new THREE.Group(); br.position.set(w / 2 - 1.4, GF + 1.2, 0); g.add(br);
        bankBracket(br); mount = new THREE.Object3D(); mount.position.set(0, -0.05, 1.75); mount.rotation.y = -Math.PI / 2; br.add(mount);
      }
      seed++; z -= w;
    }
  }
  const street = buildStreet(R, { spring, cross: CROSS_Z, crossW: CROSS_W, garageGap: o.garageGap !== false ? GARAGE_GAP : null, buildings: placed });
  const far = buildFar(R, { spring, cross: CROSS_Z, crossW: CROSS_W });
  const pool = lightPool(R, 8);
  R.updateMatrixWorld(true);
  const mp = new THREE.Vector3(); mount!.getWorldPosition(mp); R.worldToLocal(mp);
  const mq = new THREE.Quaternion(); mount!.getWorldQuaternion(mq); const rq = new THREE.Quaternion(); R.getWorldQuaternion(rq); const mry = new THREE.Euler().setFromQuaternion(rq.invert().multiply(mq), "YXZ").y;
  return {
    update: (cam, t = 0) => { const c = R.worldToLocal(cam.clone()); updateDetail(cam); pool(cam); void c; street.update?.(t); far.update?.(t); },
    bankSignMount: mount!, BANK_SIGN: { pos: [mp.x, mp.y, mp.z], ry: mry }, wires: street.wires, buildings: placed, street,
  };
}

/** Forged steel wall bracket: back plate with four bolts, a top arm and a curved brace; the arm ends 1.8 m out. */
function bankBracket(G: THREE.Group) {
  const ir = new THREE.MeshStandardMaterial({ color: "#1c1e21", metalness: 0.7, roughness: 0.45 }); ir.userData.noInk = true;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, 0.03), ir); plate.position.set(0, -0.3, 0.015); G.add(plate);
  for (const [x, y] of [[-0.15, 0.08], [0.15, 0.08], [-0.15, -0.68], [0.15, -0.68]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6), ir); b.rotation.x = Math.PI / 2; b.position.set(x, y, 0.04); G.add(b); }
  for (const x of [-0.12, 0.12]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.85), ir); arm.position.set(x, 0.05, 0.95); G.add(arm);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, -0.7, 0.03), new THREE.Vector3(x, -0.6, 1.1), new THREE.Vector3(x, 0.02, 1.6));
    G.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.022, 6), ir)); }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.1), ir); cap.position.set(0, 0.05, 1.82); G.add(cap);
  G.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.noInk = true; } });
}
