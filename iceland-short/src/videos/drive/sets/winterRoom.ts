// Shop / flat interiors for the winter town: a textured room shell (Poly Haven CC0 floors and walls) whose front is
// open (the storefront glass goes there), plus a pool of point lights that follow the camera so the rooms nearest
// the shot are lit from inside without hundreds of lights in the scene (a fixed light count keeps shaders stable).
//
// Room space: origin = floor centre of the open front (the glass line), x across (-W/2..W/2), y up, the room runs
// back to z = -D. Dressing code (sets/interiors/*.ts) places Poly Haven models inside that box.
import * as THREE from "three";
import { phMat, needTex } from "./winterTown";

needTex(["laminate_floor_02", "herringbone_parquet", "interior_tiles", "terrazzo_tiles", "checkered_pavement_tiles", "worn_tile_floor", "plastered_wall", "white_stucco",
  "painted_brick", "dark_wooden_planks", "oak_veneer_01", "garage_floor", "concrete_floor_painted", "fabric_leather_02", "kitchen_wood", "grey_plaster", "dirty_carpet"]);

export type RoomSpec = {
  floor: string; floorTile: number; floorTint?: string;           // Poly Haven texture name + metres per repeat
  wall: string; wallTile: number; wallTint?: string;
  ceilTint?: string;                                               // ceiling paint colour
  lamps?: number;                                                  // recessed ceiling panels across the width (default 3)
  lampColor?: string;                                              // warm white by default
};

const mk = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.receiveShadow = true; o.castShadow = false; o.userData.noInk = true; p.add(o); return o;
};
/** World-scaled plane (UVs in metres). */
function wplane(w: number, h: number) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); return g; }

/** Open-front room shell: floor, back + side walls, ceiling with lit panels, skirting. Returns the group (add dressing to it). */
export function roomShell(W: number, D: number, H: number, s: RoomSpec): THREE.Group {
  const G = new THREE.Group();
  const fl = phMat(s.floor, s.floorTile, { color: s.floorTint ?? "#ffffff", rough: 0.55, env: 0.8 });
  const wl = phMat(s.wall, s.wallTile, { color: s.wallTint ?? "#ffffff", rough: 0.85, env: 0.5 });
  const ce = new THREE.MeshStandardMaterial({ color: s.ceilTint ?? "#eeeae2", roughness: 0.9 });
  mk(wplane(W, D), fl, G, 0, 0.002, -D / 2, -Math.PI / 2);
  mk(wplane(W, H), wl, G, 0, H / 2, -D + 0.001);
  mk(wplane(D, H), wl, G, -W / 2 + 0.001, H / 2, -D / 2, 0, Math.PI / 2);
  mk(wplane(D, H), wl, G, W / 2 - 0.001, H / 2, -D / 2, 0, -Math.PI / 2);
  mk(new THREE.PlaneGeometry(W, D), ce, G, 0, H - 0.002, -D / 2, Math.PI / 2);
  // skirting boards
  const sk = new THREE.MeshStandardMaterial({ color: "#f1eee6", roughness: 0.6 });
  mk(new THREE.BoxGeometry(W, 0.12, 0.02), sk, G, 0, 0.06, -D + 0.012);
  for (const sx of [-1, 1]) mk(new THREE.BoxGeometry(0.02, 0.12, D), sk, G, sx * (W / 2 - 0.012), 0.06, -D / 2);
  // recessed light panels (emissive) + one pooled point light marker per room
  const n = s.lamps ?? 3, lm = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color(s.lampColor ?? "#fff1d8"), emissiveIntensity: 2.4, roughness: 0.4 });
  for (let i = 0; i < n; i++) for (const zz of [-D * 0.3, -D * 0.72]) { const x = -W / 2 + (W / n) * (i + 0.5);
    mk(new THREE.BoxGeometry(0.62, 0.02, 0.62), new THREE.MeshStandardMaterial({ color: "#d8d6d0", roughness: 0.5 }), G, x, H - 0.012, zz);
    mk(new THREE.PlaneGeometry(0.56, 0.56), lm, G, x, H - 0.024, zz, Math.PI / 2); }
  roomLight(G, 0, H - 0.4, -D * 0.45, s.lampColor ?? "#ffe9c8");
  return G;
}

// ---- pooled interior lights
const markers: { o: THREE.Object3D; color: THREE.Color; power: number }[] = [];
/** Register a spot where an interior light belongs (the nearest ones to the camera get a real PointLight each frame). */
export function roomLight(parent: THREE.Object3D, x: number, y: number, z: number, color = "#ffe9c8", power = 14) {
  const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); markers.push({ o, color: new THREE.Color(color), power }); return o;
}
/** Add N point lights to root; call the returned function every frame with the camera position. */
export function lightPool(root: THREE.Object3D, n = 8) {
  const lights = Array.from({ length: n }, () => { const l = new THREE.PointLight("#ffe9c8", 0, 9, 1.4); l.castShadow = false; root.add(l); return l; });
  const v = new THREE.Vector3(), tmp: { d: number; i: number }[] = [];
  return (cam: THREE.Vector3) => {
    tmp.length = 0; markers.forEach((m, i) => { if (!m.o.parent) return; m.o.getWorldPosition(v); let vis = true; let p: THREE.Object3D | null = m.o; while (p) { if (!p.visible) { vis = false; break; } p = p.parent; } if (vis) tmp.push({ d: v.distanceToSquared(cam), i }); });
    tmp.sort((a, b) => a.d - b.d);
    lights.forEach((l, k) => { const t = tmp[k]; if (!t) { l.intensity = 0; return; } const m = markers[t.i]; m.o.getWorldPosition(v); root.worldToLocal(v); l.position.copy(v); l.color.copy(m.color); l.intensity = m.power; });
  };
}
