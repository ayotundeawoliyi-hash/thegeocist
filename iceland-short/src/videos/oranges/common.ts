// Shared layout for "To Save His Oranges, He Covered Them in Ice" (citrus freeze protection: latent heat). One set:
// two orange groves side by side at night (the farmer's and his neighbour's), split by a fence, a dirt lane in
// front. World metres, y up, ground y = 0. A card person is ~1.77 m to the top of the head (Rick's big round heads
// ~0.6 m wide), so everything is real size: orange trees ~4 m tall, oranges ~8 cm, doors 2.1 m.
//
// Looking from the lane (+z) toward -z: +x is screen-RIGHT.
//   farmer's grove   x < -1.5 (screen-left)    rows of trees along z at x = -4, -10, -16, ... ; trees at z = 4, -2, -8, ...
//   the fence        x = 0, along z (wooden rail fence)
//   neighbour's grove x > 1.5 (screen-right)  rows at x = 4, 10, 16, ... ; trees at z = 4, -2, -8, ...
//   the lane         z 7..12, along x (dirt track, both farms' front)
// Marks: the farmer's valve (the sprinkler main) at (-2.2, 0, 7.6); the farmer's pump house at (-11, 0, 11);
// the neighbour's fire barrels between his trees; the friends' chairs at x 3..6, z 9..12 (facing -x, toward the
// farmer's grove); the farmer's house far back-left (-26, 0, 22), the neighbour's far back-right (24, 0, 24).
// HERO TREE: the farmer's tree at (-4, 0, 4) (front row, by the fence); its HERO ORANGE hangs at about
// (-3.0, 1.55, 5.0), on the side facing the lane and the fence (macro shots).
import * as THREE from "three";
import { pbr, box, cyl, plane, canvasTex, rng, tex, pbrTex, rep, put, mesh } from "../barings/real";
import { photo, texReady, setTexBase } from "../pointing/ptex";
export { pbr, box, cyl, plane, canvasTex, rng, tex, pbrTex, rep, put, mesh, photo, texReady, setTexBase };
export type V3 = [number, number, number];
export const GROVE = {
  rowsF: [-4, -10, -16, -22, -28, -34], rowsN: [4, 10, 16, 22, 28, 34], trees: [4, -2, -8, -14, -20, -26, -32, -38],
  fence: 0, lane: [7, 12] as [number, number],
  hero: [-4, 0, 4] as V3, heroOrange: [-3.0, 1.55, 5.0] as V3,
  valve: [-2.2, 0, 7.6] as V3, pump: [-11, 0, 11] as V3,
  houseF: [-26, 0, 22] as V3, houseN: [24, 0, 24] as V3,
};
