// Shared layout for "The Café Split Between Two Countries" (Baarle-Hertog / Baarle-Nassau). Three sets far apart in
// one world, only the current one shown: the café interior, the night street outside it, and the old fields (the
// flashback). World metres, y up, ground / floor at y = 0 in every set. A card person is ~1.77 m to the top of the
// head (Rick's big round heads ~0.6 m wide), so furniture is real size: tables 0.75 m, seats 0.45 m, doors 2.2 m.
//
// The border: everywhere, the -x side of the white line is the NETHERLANDS ("NL"), the +x side is BELGIUM ("B").
// Looking from +z toward -z, +x is screen-right; looking toward +z, +x is screen-LEFT.
import * as THREE from "three";
import { pbr, box, cyl, plane, canvasTex, rng, tex, pbrTex, rep, put, mesh } from "../barings/real";
import { photo, texReady, setTexBase } from "../pointing/ptex";
export { pbr, box, cyl, plane, canvasTex, rng, tex, pbrTex, rep, put, mesh, photo, texReady, setTexBase };
export type V3 = [number, number, number];

/** set origins (each set builds around its own (0,0,0) and is moved here) */
export const ORIGIN = { cafe: [0, 0, 0] as V3, street: [300, 0, 0] as V3, fields: [-300, 0, 0] as V3 };

/** the café interior: room x -5..5, z -6 (back wall, the bar) .. +4 (front wall, door + windows), ceiling 3.2.
 *  The white border line runs across the floor from the front door to the back wall. */
export const CAFE = {
  x0: -5, x1: 5, z0: -6, z1: 4, ceil: 3.2,
  door: { x: 0.7, w: 1.1, h: 2.25 },           // in the front wall (z = 4)
  line: { a: [0.7, 4] as [number, number], b: [-0.5, -6] as [number, number], w: 0.1 },   // the white line (x, z) ends
  bar: { x0: -3.6, x1: 3.6, z: -5.0, h: 1.1, d: 0.7 },   // the bar counter's front face at z = -5.0 + d/2
};
/** x of the café border line at depth z */
export const cafeLineX = (z: number) => { const { a, b } = CAFE.line; return a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); };

/** the street outside: road along x (-45..45), road z -3.5..3.5, sidewalks to z = -6 (north, the café's side) and
 *  z = +6 (south). North facades at z = -6 face +z, south facades at z = +6 face -z. */
export const STREET = {
  road: 3.5, walk: 6,
  cafe: { x0: -4, x1: 4, door: 0.7 },                     // the café front (north side), its door at x = 0.7
  shop: { x0: 0.0, x1: 6.0, door: 2.5 },                  // the shop (south side), the line goes in at its door
  house: { x0: 6.6, x1: 12.6, door: 8.5, win: 10.5, line: 9.5 },   // the man's house (south side)
  /** border polylines on the ground (x, z): café door -> across the road -> the shop's door; then along the
   *  south sidewalk from the shop's corner to the house front between its door and its window */
  lines: [
    [[0.7, -6], [2.5, 6]],
    [[6.0, 5.55], [9.5, 5.55], [9.5, 6]],
  ] as [number, number][][],
};
