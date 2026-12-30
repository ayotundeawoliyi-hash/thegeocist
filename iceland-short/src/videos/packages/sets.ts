// THE PACKAGES NOBODY ORDERED: the sets, in the steamboat kit's painted look (painted wood siding and floors, clean
// flat paints, ink outlines from the kit, sun + blue fill from the kit light). World metres, y up.
//   street():   the family's house (front at z = 0, porch and front door at x = -1, garage at x = 4.6), lawn, driveway,
//               sidewalk at z 9..11, road at z 11..18, neighbours' houses either side and across the road.
//   living():   the living room (front door in the wall at z = 0, x = -1.6; window; sofa; coffee table), facing +z.
//   helpdesk(): the store's help desk (counter at z = 0.6, shelves of boxes behind at z = -1.2).
//   warehouse():the seller's room full of boxes (desk with laptop at the middle, crate seat, shelving all round).
//   parcels(p, spots, n, seed): n cardboard parcels stacked over the given floor spots (the pile that grows).
//   laptop(): a laptop whose screen is a live canvas (review page), see screen().
import * as THREE from "three";
import { box, cyl, plane, mesh, rng, canvasTex, pbr } from "../barings/real";
import { tree, shrub, fenceRun } from "../shed/kit";
import { wood, paintedBrick, paintedGrass } from "../steamboat/kitpaint";
import { flatPaint, paintedStone } from "../steamboat/kit/painted_wood";

type V3 = [number, number, number];
const memo = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) as T; };
const flat = (c: string, r = 0.75) => once("f" + c + r, () => flatPaint(c, r));
const FONT = (w: number, s: number) => `${w} ${s}px "DejaVu Sans", Arial, sans-serif`;

// ------------------------------------------------------------------ parcels
const CARD = ["#c89a62", "#d2a871", "#bf8f58", "#d9b47f", "#b98a55"];
/** one cardboard face texture: flaps seam, a tape strip, and (on the label side) a shipping label with a barcode */
const boxTex = (shade: string, label: boolean, seed: number) => once(`bx${shade}${label}${seed}`, () => canvasTex(256, 256, (g) => {
  const r = rng(seed);
  g.fillStyle = shade; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(90,55,20,0.10)"; for (let i = 0; i < 5; i++) g.fillRect(0, r() * 256, 256, 2 + r() * 3);
  g.fillStyle = "rgba(240,215,160,0.55)"; g.fillRect(112, 0, 32, 256);           // packing tape
  g.strokeStyle = "rgba(70,40,15,0.35)"; g.lineWidth = 3; g.strokeRect(2, 2, 252, 252);
  if (label) {
    const x = 18 + r() * 30, y = 140 + r() * 30;
    g.fillStyle = "#f7f4ec"; g.fillRect(x, y, 150, 92); g.strokeStyle = "#9a9488"; g.lineWidth = 2; g.strokeRect(x, y, 150, 92);
    g.fillStyle = "#2a2630"; for (let i = 0; i < 26; i++) { const w = 1 + Math.floor(r() * 4); g.fillRect(x + 10 + i * 5, y + 54, w, 30); }
    g.fillRect(x + 10, y + 12, 90, 7); g.fillRect(x + 10, y + 26, 120, 6); g.fillRect(x + 10, y + 38, 70, 6);
  }
}));
const boxMats = (seed: number) => {
  const s = CARD[seed % CARD.length];
  const side = new THREE.MeshStandardMaterial({ map: boxTex(s, false, 1), roughness: 0.92 });
  const front = new THREE.MeshStandardMaterial({ map: boxTex(s, true, 7 + (seed % 5)), roughness: 0.92 });
  const top = new THREE.MeshStandardMaterial({ map: boxTex(s, false, 3), roughness: 0.92 });
  return [side, side, top, side, front, side];   // +x -x +y -y +z -z
};
const BOXM = Array.from({ length: 10 }, (_, i) => once("bm" + i, () => boxMats(i)));
/** one parcel (w x h x d), label on its +z face */
export function parcel(p: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, seed = 1) {
  const b = box(p, w, h, d, BOXM[seed % BOXM.length] as unknown as THREE.Material, x, y, z, 0.012); b.rotation.y = ry; return b;
}
/** n parcels piled over the floor spots (each spot [x, z, width, depth]): random sizes, stacked in layers, the odd one turned */
export function parcels(p: THREE.Object3D, spots: [number, number, number, number][], n: number, seed = 5, y0 = 0) {
  const r = rng(seed); let k = 0;
  for (let layer = 0; layer < 12 && k < n; layer++) for (const [cx, cz, W, D] of spots) {
    if (k >= n) break;
    const cols = Math.max(1, Math.round(W / 0.55)), rows = Math.max(1, Math.round(D / 0.5));
    for (let i = 0; i < cols && k < n; i++) for (let j = 0; j < rows && k < n; j++) {
      const top = layer * 0.42 * (0.95 + 0.1 * r());
      if (layer > 0 && r() < 0.18 + layer * 0.05) continue;     // ragged tops
      const w = 0.28 + r() * 0.26, h = 0.2 + r() * 0.24, d = 0.26 + r() * 0.2;
      parcel(p, w, h, d, cx - W / 2 + (i + 0.5) * W / cols + (r() - 0.5) * 0.08, y0 + top, cz - D / 2 + (j + 0.5) * D / rows + (r() - 0.5) * 0.06, (r() - 0.5) * 0.5, Math.floor(r() * 10));
      k++;
    }
  }
}

// ------------------------------------------------------------------ house parts
const siding = (base: string, seed = 9) => wood({ base, metres: 1.5, width: 0.17, len: 0, nails: false, knots: 0, grain: 0.12, edge: 0.13, seed });
const floorWood = (base = "#c79260") => wood({ base, metres: 2, width: 0.16, len: 1.4, nails: false, grain: 0.9, edge: 0.12, knots: 1, seed: 31 });
const shingles = (base: string) => wood({ base, metres: 1.2, width: 0.2, len: 0.42, nails: false, grain: 0.2, edge: 0.18, seamWidth: 0.02, knots: 0, seed: 17 });
const GLASS = () => once("glass", () => new THREE.MeshStandardMaterial({ color: "#5d87b5", roughness: 0.08, metalness: 0.3, emissive: "#20324a", emissiveIntensity: 0.25 }));

/** a window in a wall facing +z: frame, sill, cross bars, glass (optionally lit from inside) */
function windowZ(p: THREE.Object3D, w: number, h: number, x: number, y: number, z: number, o: { frame?: string; lit?: boolean; shutters?: string } = {}) {
  const fr = flat(o.frame ?? "#f6f2ea");
  box(p, w, h, 0.06, o.lit ? pbr("#ffe7a8", { emissive: "#ffc860", ei: 0.9 }) : GLASS(), x, y, z);
  box(p, w + 0.16, 0.09, 0.1, fr, x, y + h, z + 0.02); box(p, w + 0.24, 0.07, 0.18, fr, x, y - 0.07, z + 0.05);
  for (const s of [-1, 1]) box(p, 0.08, h, 0.1, fr, x + s * (w / 2 + 0.04), y, z + 0.02);
  box(p, w, 0.05, 0.08, fr, x, y + h / 2, z + 0.03); box(p, 0.05, h, 0.08, fr, x, y, z + 0.03);
  if (o.shutters) for (const s of [-1, 1]) { const sh = box(p, w * 0.42, h + 0.06, 0.05, flat(o.shutters), x + s * (w / 2 + 0.08 + w * 0.21), y - 0.03, z + 0.02);
    for (let k = 1; k < 6; k++) box(p, w * 0.36, 0.025, 0.02, flat(new THREE.Color(o.shutters).multiplyScalar(0.82).getStyle()), x + s * (w / 2 + 0.08 + w * 0.21), y + k * (h / 6), z + 0.055, 0, false); void sh; }
}
/** a panelled front door in a wall facing +z (open = swing angle, hinge on its -x edge) */
function doorZ(p: THREE.Object3D, x: number, y: number, z: number, col: string, open = 0) {
  const fr = flat("#f6f2ea");
  box(p, 1.22, 0.12, 0.16, fr, x, y + 2.15, z + 0.02); for (const s of [-1, 1]) box(p, 0.1, 2.15, 0.16, fr, x + s * 0.56, y, z + 0.02);
  box(p, 1.02, 2.1, 0.05, flat("#2a1d18"), x, y, z - 0.03);                                  // the dark hall behind
  const d = new THREE.Group(); d.position.set(x - 0.51, y, z + 0.02); d.rotation.y = -open; p.add(d);
  const m = flat(col, 0.55), dk = flat(new THREE.Color(col).multiplyScalar(0.8).getStyle(), 0.55);
  box(d, 1.02, 2.12, 0.06, m, 0.51, 0, 0);
  for (const [px, py, ph] of [[0.29, 1.15, 0.8], [0.73, 1.15, 0.8], [0.29, 0.2, 0.75], [0.73, 0.2, 0.75]]) box(d, 0.32, ph, 0.02, dk, px, py, 0.035);
  const kn = mesh(new THREE.SphereGeometry(0.045, 12, 8), pbr("#e0b44a", { rough: 0.3, metal: 0.6 })); kn.position.set(0.9, 1.0, 0.07); d.add(kn);
  return d;
}
/** a gable roof along x over a box W x D whose eaves are at y (rise up to the ridge) */
function gableRoof(p: THREE.Object3D, W: number, D: number, y: number, rise: number, m: THREE.Material, wall: THREE.Material, x = 0, z = 0, over = 0.45) {
  const slope = Math.hypot(D / 2 + over, rise), ang = Math.atan2(rise, D / 2 + over);
  for (const s of [-1, 1]) { const r = box(p, W + 2 * over, 0.14, slope, m, x, 0, z + s * (D / 2 + over) / 2, 0.02); r.position.y = y + rise / 2; r.rotation.x = s * ang; }
  const tri = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rise - 0.08)]);
  for (const s of [-1, 1]) { const g = mesh(new THREE.ShapeGeometry(tri), wall); g.rotation.y = s * Math.PI / 2; g.position.set(x + s * (W / 2), y, z); g.material = wall; (g.material as THREE.Material).side = THREE.DoubleSide; p.add(g); }
  box(p, W + 2 * over + 0.05, 0.12, 0.2, flat("#f6f2ea"), x, y + rise - 0.02, z);
}

export type HouseO = { W: number; D: number; wall: string; roof: string; door: string; shutters?: string; x: number; z: number; ry?: number; floors?: number; seed?: number; lit?: boolean };
/** a neighbour's house (front faces +z in its own frame) */
export function house(p: THREE.Object3D, o: HouseO) {
  const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry ?? 0; p.add(g);
  const F = o.floors ?? 1, H = 2.9 * F + 0.4, wallM = siding(o.wall, o.seed ?? 9);
  box(g, o.W, 0.4, o.D, flat("#cfc8ba", 0.9), 0, 0, 0);
  box(g, o.W, H - 0.4, o.D, wallM, 0, 0.4, 0);
  for (const s of [-1, 1]) box(g, 0.14, H - 0.4, 0.14, flat("#f6f2ea"), s * (o.W / 2), 0.4, o.D / 2);
  gableRoof(g, o.W, o.D, H, 1.7, shingles(o.roof), wallM);
  doorZ(g, 0, 0.4, o.D / 2, o.door);
  for (let f = 0; f < F; f++) for (const s of [-1, 1]) windowZ(g, 1.1, 1.25, s * o.W * 0.3, 1.25 + f * 2.9, o.D / 2, { shutters: o.shutters, lit: o.lit });
  box(g, 1.6, 0.2, 0.9, flat("#cfc8ba", 0.9), 0, 0, o.D / 2 + 0.45);
  return g;
}
/** a little car (rounded body, cabin, glass, wheels), nose +x */
export function car(p: THREE.Object3D, col: string, x: number, z: number, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const m = pbr(col, { rough: 0.35, metal: 0.25 }), gl = pbr("#2c3e55", { rough: 0.1, metal: 0.5 });
  box(g, 4.0, 0.62, 1.75, m, 0, 0.32, 0, 0.18); box(g, 2.2, 0.62, 1.6, m, -0.25, 0.9, 0, 0.2);
  box(g, 2.0, 0.5, 1.64, gl, -0.25, 0.96, 0, 0.12);
  for (const s of [-1, 1]) { box(g, 0.08, 0.16, 0.36, pbr("#fff6d0", { emissive: "#ffe9a0", ei: 0.4 }), 2.0, 0.62, s * 0.6); box(g, 0.06, 0.14, 0.3, pbr("#c8302a"), -2.0, 0.66, s * 0.62); }
  box(g, 4.1, 0.16, 1.8, pbr("#2a2a30", { rough: 0.6 }), 0, 0.26, 0, 0.06);
  for (const [wx, wz] of [[-1.3, 0.82], [1.3, 0.82], [-1.3, -0.82], [1.3, -0.82]]) {
    const w = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 20), pbr("#1d1e24", { rough: 0.8 })); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.36, wz); g.add(w);
    const h = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 16), pbr("#c9ccd4", { rough: 0.3, metal: 0.6 })); h.rotation.x = Math.PI / 2; h.position.set(wx, 0.36, wz); g.add(h);
  }
  return g;
}
const ground = (p: THREE.Object3D, w: number, d: number, m: THREE.Material, x: number, z: number, y = 0) => { const o = plane(p, w, d, m, x, y, z, 0, -Math.PI / 2); o.receiveShadow = true; return o; };
const asphalt = () => once("asph", () => paintedStone({ base: "#5d5f66", metres: 7, cracks: 3, seed: 41, rough: 0.95 }));
const concrete = () => once("conc", () => paintedStone({ base: "#c9c3b6", metres: 4, cracks: 4, seed: 43, rough: 0.9 }));
function mailbox(p: THREE.Object3D, x: number, z: number) {
  cyl(p, 0.05, 0.05, 1.05, flat("#3a2a22"), x, 0, z, 8);
  const b = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 16, 1, false, 0, Math.PI), flat("#2b5ba8", 0.5)); b.rotation.set(0, 0, Math.PI / 2); b.rotation.y = Math.PI / 2; b.position.set(x, 1.05, z); p.add(b);
  box(p, 0.34, 0.12, 0.5, flat("#2b5ba8", 0.5), x, 0.98, z); box(p, 0.03, 0.22, 0.08, flat("#d83a2a"), x + 0.18, 1.1, z - 0.15);
}

// ------------------------------------------------------------------ the street
export const STREET = {
  porch: { y: 0.45, z0: 0, z1: 2.2, x0: -3.2, x1: 1.2 }, door: [-1.0, 0.45, 0] as V3,
  doormat: [-1.0, 0.45, 1.0] as V3, garage: { x: 4.6, w: 3.6, d: 6.4 }, drive: [4.6, 6] as [number, number],
};
export function street(o: { pile?: number; garage?: number; night?: boolean; doorOpen?: number; seed?: number } = {}) {
  const G = new THREE.Group(), P = STREET.porch;
  // ground: lawn, driveway, path, sidewalk, kerb, road, the far verge
  ground(G, 140, 70, paintedGrass("#6cb24a", 6, 2), 0, -10);
  ground(G, 3.6, 9.2, concrete(), STREET.drive[0], 4.6, 0.012);
  ground(G, 1.3, 6.6, concrete(), -1.0, 5.5, 0.012);
  ground(G, 140, 2.4, concrete(), 0, 10.1, 0.02);
  box(G, 140, 0.14, 0.22, flat("#d8d2c6", 0.9), 0, 0, 11.3);
  ground(G, 140, 7.2, asphalt(), 0, 15, 0.005);
  for (let x = -66; x < 70; x += 4.2) ground(G, 1.8, 0.14, flat("#f2e7b0", 0.8), x, 15, 0.012);
  ground(G, 140, 2.4, concrete(), 0, 19.8, 0.02); box(G, 140, 0.14, 0.22, flat("#d8d2c6", 0.9), 0, 0, 18.7);
  ground(G, 140, 30, paintedGrass("#72b84e", 6, 5), 0, 36, 0.003);
  // the family's house: pale blue siding, white trim, brick base, red door, a porch with posts and a rail
  const W = 9.6, D = 7.5, H = 3.3, wallM = siding("#a9c7de", 9);
  box(G, W, 0.45, D, paintedBrick("#b05a40", "#e6d8be", 4), -1.2, 0, -D / 2);
  box(G, W, H - 0.45, D, wallM, -1.2, 0.45, -D / 2);
  for (const s of [-1, 1]) box(G, 0.16, H - 0.45, 0.16, flat("#f6f2ea"), -1.2 + s * W / 2, 0.45, 0);
  gableRoof(G, W, D, H, 2.1, shingles("#5a4a63"), wallM, -1.2, -D / 2);
  box(G, 0.7, 1.6, 0.7, paintedBrick("#a5503a", "#e6d8be", 6), -4.2, H + 0.6, -D / 2 - 1.2);
  doorZ(G, STREET.door[0], STREET.door[1], 0, "#c8402e", o.doorOpen ?? 0);
  windowZ(G, 1.4, 1.35, -3.9, 1.2, 0, { shutters: "#3d6b8f", lit: o.night });
  windowZ(G, 1.0, 1.2, 1.0, 1.3, 0, { shutters: "#3d6b8f", lit: o.night });
  // porch deck, steps, posts, rail and a roof over it
  const deck = floorWood("#b9875a");
  box(G, P.x1 - P.x0, P.y, P.z1 - P.z0, deck, (P.x0 + P.x1) / 2, 0, (P.z0 + P.z1) / 2);
  for (let k = 0; k < 3; k++) box(G, 1.6, P.y * (3 - k) / 3, 0.3, deck, STREET.door[0], 0, P.z1 + 0.15 + k * 0.3);
  const post = flat("#f6f2ea");
  for (const px of [P.x0 + 0.1, P.x1 - 0.1]) box(G, 0.14, 2.55, 0.14, post, px, P.y, P.z1 - 0.1);
  box(G, P.x1 - P.x0 + 0.3, 0.16, P.z1 - P.z0 + 0.25, flat("#f6f2ea"), (P.x0 + P.x1) / 2, P.y + 2.55, (P.z0 + P.z1) / 2);
  const pr = box(G, P.x1 - P.x0 + 0.5, 0.1, P.z1 - P.z0 + 0.6, shingles("#5a4a63"), (P.x0 + P.x1) / 2, P.y + 2.71, (P.z0 + P.z1) / 2); pr.rotation.x = -0.12;
  for (const [a, b] of [[P.x0 + 0.1, -1.9], [-0.1, P.x1 - 0.1]] as [number, number][]) {
    box(G, b - a, 0.07, 0.08, post, (a + b) / 2, P.y + 0.85, P.z1 - 0.1); box(G, b - a, 0.06, 0.06, post, (a + b) / 2, P.y + 0.12, P.z1 - 0.1);
    for (let x = a + 0.15; x < b - 0.05; x += 0.16) box(G, 0.04, 0.73, 0.04, post, x, P.y + 0.12, P.z1 - 0.1, 0, false);
  }
  // doormat; the pile of parcels on the porch grows through the film
  box(G, 0.9, 0.02, 0.6, flat("#7a4a2a", 0.95), STREET.doormat[0], P.y, 0.55);
  parcels(G, [[-1.0, 0.95, 1.1, 0.7], [-2.4, 1.0, 1.3, 1.4], [0.35, 1.0, 1.2, 1.4], [-1.0, 1.8, 1.4, 0.6]], o.pile ?? 1, o.seed ?? 5, P.y);
  // the garage (attached, door rolled up): inside, parcels floor to ceiling when garage > 0
  const gx = STREET.garage.x, gw = STREET.garage.w, gd = STREET.garage.d;
  box(G, gw + 0.3, 0.3, gd, flat("#cfc8ba", 0.9), gx, 0, -gd / 2);
  box(G, 0.2, 2.9, gd, wallM, gx + gw / 2 + 0.05, 0.3, -gd / 2); box(G, gw + 0.3, 0.8, 0.2, wallM, gx, 2.4, -0.1);
  box(G, gw + 0.3, 2.9, 0.2, flat("#e8e1d2", 0.9), gx, 0.3, -gd);
  box(G, gw + 0.6, 0.12, gd + 0.6, shingles("#5a4a63"), gx, 3.2, -gd / 2);
  box(G, gw, 0.25, 0.1, flat("#f6f2ea"), gx, 2.15, -0.05);
  ground(G, gw, gd, concrete(), gx, -gd / 2, 0.31);
  if ((o.garage ?? 0) > 0) parcels(G, [[gx, -gd / 2, gw - 0.3, gd - 0.4]], o.garage!, 77, 0.31);
  car(G, "#e0503a", 12.5, 13.2, Math.PI);                     // parked out on the road: it no longer fits in the garage
  // garden: shrubs along the house, a tree, the mailbox, picket fence at the sidewalk
  for (const [x, s, sd] of [[-5.3, 0.9, 1], [-4.4, 0.7, 2], [1.7, 0.75, 3], [-3.5, 0.6, 4]] as V3[]) shrub(G, x, 0.7, s, sd, ["#3f7a30", "#7cae48"], sd % 2 ? "#f07aa0" : undefined);
  tree(G, -8.5, 5.5, 7.5, 7, ["#3f7a2c", "#8ab84a"]);
  mailbox(G, 2.3, 8.6);
  for (const [a, b] of [[-14, -2.1], [0.2, 2.5]] as [number, number][]) picket(G, a, b, 8.9);
  // neighbours and the houses across the road
  house(G, { W: 8.5, D: 7, wall: "#f0d48a", roof: "#7a3a2c", door: "#2f6a4a", shutters: "#7a3a2c", x: -14.5, z: -4.5, seed: 3, lit: o.night });
  house(G, { W: 8.5, D: 7, wall: "#e6a8a0", roof: "#4a4a58", door: "#24365e", shutters: "#ffffff", x: 14, z: -4.5, seed: 5, floors: 2, lit: o.night });
  house(G, { W: 9, D: 7, wall: "#b9d6a8", roof: "#5a3c2c", door: "#c8402e", shutters: "#4a6a3a", x: -7, z: 26, ry: Math.PI, seed: 7, lit: o.night });
  house(G, { W: 8, D: 7, wall: "#efe7d8", roof: "#3c4a6a", door: "#e0a23a", shutters: "#3c4a6a", x: 6, z: 26, ry: Math.PI, seed: 11, floors: 2, lit: o.night });
  house(G, { W: 8, D: 7, wall: "#c9b6e0", roof: "#4a3a3a", door: "#2f6a4a", x: 19, z: 26, ry: Math.PI, seed: 13, lit: o.night });
  for (const [x, z, h, s] of [[-21, 5, 8, 1], [21, 4, 7, 2], [-17, 31, 8, 3], [13, 31, 7, 4], [26, 31, 9, 5], [-25, -14, 10, 6], [24, -14, 9, 8], [0, -16, 10, 9]] as [number, number, number, number][]) tree(G, x, z, h, s, ["#3f7a2c", "#8ab84a"]);
  return G;
}
function picket(p: THREE.Object3D, x0: number, x1: number, z: number) {
  const m = flat("#f6f2ea", 0.6);
  for (let x = x0; x <= x1; x += 0.2) { box(p, 0.09, 0.85, 0.03, m, x, 0, z, 0, true); const t = mesh(new THREE.ConeGeometry(0.064, 0.1, 4), m); t.rotation.y = Math.PI / 4; t.position.set(x, 0.9, z); p.add(t); }
  for (const y of [0.22, 0.62]) box(p, x1 - x0, 0.07, 0.03, m, (x0 + x1) / 2, y, z - 0.03);
}

// ------------------------------------------------------------------ the living room
export const LIVING = { door: [-1.6, 0, 0] as V3, sofa: [1.2, 0, -2.6] as V3, chair: [-0.6, 0, 1.3] as V3 };
export function living(o: { pile?: number; night?: boolean; seed?: number } = {}) {
  const G = new THREE.Group();
  box(G, 9, 0.05, 9, floorWood("#c08a58"), 0, -0.05, -1.5);
  const wall = once("wp", () => { const t = canvasTex(256, 256, (g) => { g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#dccaa6"; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 22, 256); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); });
  box(G, 9, 3.0, 0.2, wall, 0, 0, -4.6);                // back wall
  box(G, 0.2, 3.0, 5.4, wall, -4.4, 0, -2);             // side walls
  box(G, 0.2, 3.0, 5.4, wall, 4.4, 0, -2);
  box(G, 9, 0.16, 5.4, flat("#f3eee2", 0.95), 0, 3.0, -2);
  for (const z of [-4.48]) box(G, 8.8, 0.14, 0.04, flat("#f6f2ea"), 0, 0, z);
  // window on the back wall (day: blue sky; night: deep blue), curtains
  const sky = o.night ? "#1b2a55" : "#9fd0f2";
  box(G, 2.2, 1.4, 0.05, pbr(sky, { emissive: sky, ei: o.night ? 0.25 : 0.7 }), 1.6, 1.0, -4.47);
  for (const s of [-1, 1]) box(G, 0.5, 2.0, 0.08, flat("#b44a3c", 0.9), 1.6 + s * 1.35, 0.8, -4.4, 0.03);
  box(G, 2.6, 0.1, 0.12, flat("#f6f2ea"), 1.6, 0.94, -4.4); box(G, 3.4, 0.06, 0.06, flat("#3a2a22"), 1.6, 2.85, -4.38);
  // the door on the left wall (seen in the stakeout), with a little window
  const dg = new THREE.Group(); dg.position.set(-4.28, 0, -1.6); dg.rotation.y = Math.PI / 2; G.add(dg); doorZ(dg, 0, 0, 0, "#c8402e");
  // sofa against the back wall, coffee table, a floor lamp, a rug, picture frames, a side table with a phone
  const sf = new THREE.Group(); sf.position.set(-1.4, 0, -3.9); G.add(sf);
  const sm = flat("#4f7f9e", 0.9), sd = flat("#3f6a86", 0.9);
  box(sf, 2.6, 0.36, 0.9, sd, 0, 0.08, 0, 0.06); for (let i = 0; i < 3; i++) box(sf, 0.82, 0.14, 0.72, sm, -0.84 + i * 0.84, 0.44, 0.08, 0.06);
  box(sf, 2.6, 0.62, 0.24, sd, 0, 0.44, -0.33, 0.08); for (const s of [-1, 1]) box(sf, 0.24, 0.5, 0.9, sd, s * 1.3, 0.08, 0, 0.08);
  box(G, 3.2, 0.012, 2.2, flat("#b85a40", 0.95), -1.2, 0.0, -2.1);
  box(G, 3.0, 0.012, 2.0, flat("#e2b070", 0.95), -1.2, 0.006, -2.1);
  const tb = flat("#8a5530", 0.6); box(G, 1.3, 0.06, 0.7, tb, -1.4, 0.42, -2.3, 0.02); for (const [x, z] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) box(G, 0.06, 0.42, 0.06, tb, -1.4 + x, 0, -2.3 + z);
  cyl(G, 0.03, 0.03, 1.6, flat("#2a2a30"), 0.6, 0, -4.1, 8); cyl(G, 0.12, 0.2, 0.06, flat("#2a2a30"), 0.6, 0, -4.1, 16);
  const shade = cyl(G, 0.18, 0.28, 0.36, pbr("#fff0c8", { emissive: "#ffcf80", ei: o.night ? 1.4 : 0.5 }), 0.6, 1.55, -4.1, 20); void shade;
  for (const [x, y, w, h, c] of [[-3, 1.4, 0.7, 0.9, "#6fa0c8"], [-2.0, 1.6, 0.5, 0.6, "#e0a050"], [3.3, 1.3, 0.8, 0.6, "#7ab060"]] as [number, number, number, number, string][]) {
    box(G, w + 0.08, h + 0.08, 0.04, flat("#3a2a22"), x, y, -4.47); box(G, w, h, 0.02, flat(c, 0.9), x, y + 0.04, -4.44);
  }
  // parcels piling up in the room
  parcels(G, [[2.6, -2.8, 1.4, 1.6], [-3.4, -3.0, 1.2, 1.6], [3.0, -0.6, 1.6, 1.6], [-0.2, -0.6, 1.0, 0.8]], o.pile ?? 6, o.seed ?? 9);
  // the stakeout chair by the door
  const ch = new THREE.Group(); ch.position.set(-3.3, 0, -0.8); ch.rotation.y = Math.PI / 2; G.add(ch);
  const cm = flat("#8a5530", 0.7); box(ch, 0.5, 0.05, 0.5, cm, 0, 0.32, 0); box(ch, 0.5, 0.6, 0.05, cm, 0, 0.36, -0.23);
  for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) box(ch, 0.05, 0.32, 0.05, cm, x, 0, z);
  return G;
}

// ------------------------------------------------------------------ the store's help desk
export function helpdesk() {
  const G = new THREE.Group();
  box(G, 10, 0.05, 8, flat("#d6d2c8", 0.6), 0, -0.05, 0);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) ground(G, 1, 1, flat("#bfbab0", 0.6), -4.5 + i, -3.5 + j, 0.002);
  box(G, 10, 3.4, 0.2, flat("#e8eef2", 0.9), 0, 0, -2.6);
  box(G, 10, 0.5, 0.22, flat("#2f6ab3", 0.6), 0, 2.4, -2.48);
  const sign = canvasTex(1024, 160, (g) => { g.fillStyle = "#2f6ab3"; g.fillRect(0, 0, 1024, 160); g.fillStyle = "#ffffff"; g.font = FONT(900, 92); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("CUSTOMER SERVICE", 512, 84); });
  plane(G, 4.4, 0.69, new THREE.MeshStandardMaterial({ map: sign, emissive: "#ffffff", emissiveMap: sign, emissiveIntensity: 0.35 }), 0, 2.65, -2.36);
  // shelving with parcels behind the desk
  for (const sx of [-2.6, 2.6]) {
    const sm = flat("#9aa3ae", 0.5);
    for (const y of [0.1, 0.8, 1.5, 2.2]) box(G, 2.6, 0.05, 0.6, sm, sx, y, -2.1);
    for (const dx of [-1.28, 1.28]) box(G, 0.05, 2.3, 0.6, sm, sx + dx, 0, -2.1);
    for (const [k, y] of [0.15, 0.85, 1.55].entries()) parcels(G, [[sx, -2.1, 2.4, 0.5]], 5, 40 + k + sx, y);
  }
  // the counter: a long desk front with a stripe, a top, a till screen and a phone
  box(G, 3.6, 1.05, 0.7, flat("#f2efe8", 0.7), 0, 0, 0.6, 0.03);
  box(G, 3.6, 0.16, 0.02, flat("#2f6ab3", 0.6), 0, 0.6, 0.96);
  box(G, 3.8, 0.06, 0.85, flat("#3a3a42", 0.4), 0, 1.05, 0.6, 0.02);
  box(G, 0.6, 0.38, 0.04, flat("#20242c", 0.3), 1.1, 1.22, 0.45); box(G, 0.06, 0.12, 0.06, flat("#20242c"), 1.1, 1.11, 0.5);
  box(G, 0.52, 0.3, 0.01, pbr("#8fd0f0", { emissive: "#8fd0f0", ei: 0.8 }), 1.1, 1.26, 0.474);
  return G;
}

// ------------------------------------------------------------------ the seller's warehouse room
export const WARE = { seat: [0, 0, 0.2] as V3, desk: [0, 0, -0.55] as V3, laptop: [0.1, 0.76, -0.55] as V3, standing: [-1.6, 0, 0.6] as V3 };
export function warehouse(o: { seed?: number } = {}) {
  const G = new THREE.Group();
  box(G, 14, 0.05, 12, once("wfl", () => paintedStone({ base: "#9a978f", metres: 5, cracks: 4, seed: 61, rough: 0.85 })), 0, -0.05, -2);
  box(G, 14, 4.2, 0.3, paintedBrick("#9a5a44", "#d8ccb4", 9), 0, 0, -5.2);
  box(G, 0.3, 4.2, 10, paintedBrick("#9a5a44", "#d8ccb4", 10), -5.5, 0, -1);
  box(G, 0.3, 4.2, 10, paintedBrick("#9a5a44", "#d8ccb4", 11), 5.5, 0, -1);
  // a high window with daylight, a hanging lamp over the desk
  box(G, 2.6, 0.9, 0.05, pbr("#cfe6f5", { emissive: "#cfe6f5", ei: 0.8 }), 2.0, 2.9, -5.04);
  for (let k = 1; k < 4; k++) box(G, 0.05, 0.9, 0.06, flat("#3a3a42"), 2.0 - 1.3 + k * 0.65, 2.9, -5.02);
  cyl(G, 0.01, 0.01, 1.5, flat("#202020"), 0, 2.7, -0.4, 6);
  const sh = mesh(new THREE.ConeGeometry(0.32, 0.26, 20, 1, true), flat("#2f6a4a", 0.5)); sh.position.set(0, 2.62, -0.4); (sh.material as THREE.Material).side = THREE.DoubleSide; G.add(sh);
  const bulb = mesh(new THREE.SphereGeometry(0.08, 12, 8), pbr("#fff4d0", { emissive: "#ffe0a0", ei: 2 }), false); bulb.position.set(0, 2.5, -0.4); G.add(bulb);
  // metal shelving units full of parcels round the walls, and free-standing towers of parcels
  const sm = flat("#4f6a8a", 0.5);
  for (const [sx, sz, ry] of [[-3.2, -4.6, 0], [0.4, -4.6, 0], [3.8, -4.6, 0], [-5.0, -1.8, Math.PI / 2], [5.0, -1.8, Math.PI / 2]] as V3[]) {
    const u = new THREE.Group(); u.position.set(sx, 0, sz); u.rotation.y = ry; G.add(u);
    for (const y of [0.1, 1.0, 1.9, 2.8]) box(u, 3.0, 0.05, 0.7, sm, 0, y, 0);
    for (const dx of [-1.48, 1.48]) for (const dz of [-0.33, 0.33]) box(u, 0.05, 3.4, 0.05, sm, dx, 0, dz);
    for (const [k, y] of [0.15, 1.05, 1.95, 2.85].entries()) parcels(u, [[0, 0, 2.8, 0.6]], 7, 100 + k + sx * 7 + sz, y);
  }
  parcels(G, [[-3.2, -2.0, 1.6, 1.4], [3.2, -2.2, 1.8, 1.4], [-3.6, 1.2, 1.6, 1.6], [3.6, 1.2, 1.6, 1.6], [1.8, -3.2, 1.2, 0.8]], 120, o.seed ?? 21);
  // the desk with a lamp, a tape gun, a label printer, a mug; the crate he sits on
  const dm = flat("#8a6a4a", 0.6);
  box(G, 1.8, 0.05, 0.8, dm, WARE.desk[0], 0.72, WARE.desk[2], 0.02);
  for (const [x, z] of [[-0.85, -0.35], [0.85, -0.35], [-0.85, 0.35], [0.85, 0.35]]) box(G, 0.06, 0.72, 0.06, flat("#3a3a42"), WARE.desk[0] + x, 0, WARE.desk[2] + z);
  box(G, 0.34, 0.16, 0.26, flat("#e8e4dc", 0.5), -0.6, 0.77, -0.7, 0.02);                                  // label printer
  box(G, 0.12, 0.004, 0.2, flat("#ffffff"), -0.6, 0.93, -0.6);
  cyl(G, 0.05, 0.045, 0.11, flat("#d83a2a", 0.5), 0.7, 0.77, -0.4, 14);                                     // mug
  parcel(G, 0.38, 0.26, 0.3, -0.45, 0.77, -0.25, 0.3, 3);
  parcel(G, 0.55, 0.42, 0.45, WARE.seat[0], 0, WARE.seat[2] + 0.1, 0.1, 6);                                 // the crate seat
  const lap = laptop(); lap.group.position.set(...WARE.laptop); G.add(lap.group);
  return { group: G, lap };
}

// ------------------------------------------------------------------ the laptop and its review page
export type Screen = { stars: number; typed: string; verified: number; who: string; count: number };
/** a laptop (lid open, logo disc on the back) whose screen is a live canvas: call draw(state) then tex.needsUpdate */
export function laptop() {
  const g = new THREE.Group(), body = pbr("#b8bcc6", { rough: 0.35, metal: 0.5 });
  box(g, 0.52, 0.025, 0.36, body, 0, 0, 0, 0.01);
  box(g, 0.46, 0.002, 0.16, flat("#2a2a30"), 0, 0.025, -0.06);
  const lid = new THREE.Group(); lid.position.set(0, 0.02, -0.17); lid.rotation.x = -0.32; g.add(lid);
  box(lid, 0.52, 0.34, 0.015, body, 0, 0, 0, 0.008);
  const disc = mesh(new THREE.CircleGeometry(0.035, 20), pbr("#eef0f4", { emissive: "#ffffff", ei: 0.3 })); disc.position.set(0, 0.17, -0.009); disc.rotation.y = Math.PI; lid.add(disc);
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 680;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  scr.position.set(0, 0.17, 0.009); lid.add(scr); scr.userData.noInk = true;
  const draw = (s: Partial<Screen>) => { drawReview(cv.getContext("2d")!, s); tex.needsUpdate = true; };
  draw({});
  return { group: g, draw, screen: scr };
}
/** the shop's review page: product, star row (filled to `stars`), the typed text, the VERIFIED BUYER badge (alpha `verified`) */
export function drawReview(g: CanvasRenderingContext2D, s: Partial<Screen>) {
  const W = 1024, H = 680;
  g.fillStyle = "#f4f6fa"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#24344e"; g.fillRect(0, 0, W, 70); g.fillStyle = "#ffffff"; g.font = FONT(800, 34); g.textBaseline = "middle"; g.fillText("Write a review", 34, 36);
  g.fillStyle = "#ffb13a"; g.beginPath(); g.arc(W - 50, 35, 18, 0, 7); g.fill();
  // product tile (a little phone case)
  g.fillStyle = "#ffffff"; g.fillRect(34, 100, 200, 200); g.strokeStyle = "#d8dce4"; g.lineWidth = 3; g.strokeRect(34, 100, 200, 200);
  g.fillStyle = "#e85a8a"; roundRect(g, 94, 120, 80, 160, 18); g.fill(); g.fillStyle = "#2a2a30"; g.beginPath(); g.arc(150, 146, 11, 0, 7); g.fill();
  g.fillStyle = "#24344e"; g.font = FONT(800, 36); g.fillText("Phone Case", 264, 130); g.fillStyle = "#7a8494"; g.font = FONT(600, 26); g.fillText(s.who ?? "Reviewed by Dad", 264, 176);
  // stars
  const n = s.stars ?? 0;
  for (let i = 0; i < 5; i++) star(g, 290 + i * 76, 248, 32, i < n ? "#ffb400" : "#d5d9e0");
  // text box
  g.fillStyle = "#ffffff"; g.fillRect(34, 330, W - 68, 200); g.strokeStyle = "#c8ced8"; g.strokeRect(34, 330, W - 68, 200);
  g.fillStyle = "#1e2430"; g.font = FONT(700, 44);
  const t = s.typed ?? ""; wrap(g, t + (t.length && t.length < 60 ? "|" : ""), 60, 390, W - 120, 56);
  // verified badge
  const v = s.verified ?? 0;
  if (v > 0) { g.globalAlpha = v; g.fillStyle = "#1f9d55"; roundRect(g, 34, 560, 410, 84, 42); g.fill(); g.fillStyle = "#ffffff"; g.font = FONT(900, 40); g.fillText("✓ VERIFIED BUYER", 70, 604); g.globalAlpha = 1; }
  if ((s.count ?? 0) > 0) { g.fillStyle = "#d8402e"; roundRect(g, 640, 96, 350, 74, 37); g.fill(); g.fillStyle = "#ffffff"; g.font = FONT(900, 42); g.textAlign = "center"; g.fillText(`${s.count} reviews`, 815, 134); g.textAlign = "left"; }
}
const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) {
  g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill();
  g.strokeStyle = "rgba(0,0,0,0.15)"; g.lineWidth = 2; g.stroke();
}
function wrap(g: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, lh: number) {
  const words = t.split(" "); let line = "";
  for (const wd of words) { const test = line ? line + " " + wd : wd; if (g.measureText(test).width > w && line) { g.fillText(line, x, y); y += lh; line = wd; } else line = test; }
  g.fillText(line, x, y);
}
/** a parcel's shipping label up close (for the "return address" shot): a big label on a box face */
export function labelBox(p: THREE.Object3D, x: number, y: number, z: number) {
  const L = canvasTex(1024, 1024, (g) => {
    g.fillStyle = "#c89a62"; g.fillRect(0, 0, 1024, 1024); g.fillStyle = "rgba(240,215,160,0.6)"; g.fillRect(450, 0, 124, 1024);
    g.fillStyle = "#f8f6f0"; g.fillRect(90, 180, 844, 640); g.strokeStyle = "#8a8478"; g.lineWidth = 6; g.strokeRect(90, 180, 844, 640);
    g.fillStyle = "#1e2028"; g.font = FONT(900, 50); g.fillText("FROM:", 130, 270);
    g.font = FONT(800, 58); g.fillText("WAREHOUSE 9", 130, 345); g.font = FONT(600, 40); g.fillText("2,400 MILES AWAY", 130, 400);
    g.fillRect(130, 440, 764, 6);
    g.font = FONT(900, 50); g.fillText("TO:", 130, 520); g.font = FONT(800, 56); g.fillText("THE HOUSE ON MAPLE LANE", 130, 590);
    for (let i = 0; i < 60; i++) { const w = 3 + ((i * 7919) % 9); g.fillRect(140 + i * 12.4, 640, w, 140); }
  });
  const side = flat("#c89a62", 0.92), top = flat("#d2a871", 0.92), front = new THREE.MeshStandardMaterial({ map: L, roughness: 0.9 });
  return box(p, 0.6, 0.6, 0.6, [side, side, top, side, front, side] as unknown as THREE.Material, x, y, z, 0.01);
}
