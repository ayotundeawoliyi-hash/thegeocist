// postoffice interior for the winter town shops (see ../winterRoom.ts for room space). Real Poly Haven models only (CC0).
import * as THREE from "three";
import { needPH, ph } from "../phProps";
import type { RoomSpec } from "../winterRoom";

export const NEED: string[] = [];
needPH(NEED);
/** Floor / wall / ceiling look of this shop's room shell. */
export const SPEC: RoomSpec = { floor: "laminate_floor_02", floorTile: 2, wall: "plastered_wall", wallTile: 3 };
/** Fill the room (open front at z = 0, back wall at z = -D, width W along x, height H). */
export function dress(room: THREE.Group, W: number, D: number, H: number, seed: number) {
  void room; void W; void D; void H; void seed; void ph;
}
