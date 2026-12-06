// The shared geography of the story (used by the HQ map and the night terrain under the bomber): the Seine flowing
// from the south-east (u ~ 1) to the north-west (u ~ 0) in big horseshoe loops. The real Paris sits inside the first
// loop (bending north), the decoy "second Paris" inside the next loop downstream (bending south).
// Map coords: u = 0..1 west -> east, v = 0..1 north -> south.
export type UV = [number, number];
const P: UV[] = [[1.03, 0.55], [0.92, 0.58], [0.82, 0.55], [0.75, 0.47], [0.73, 0.36], [0.70, 0.26], [0.63, 0.2], [0.56, 0.24], [0.54, 0.34], [0.57, 0.44], [0.6, 0.55],
  [0.58, 0.67], [0.52, 0.78], [0.44, 0.82], [0.36, 0.77], [0.33, 0.66], [0.35, 0.55], [0.36, 0.45], [0.31, 0.36], [0.22, 0.33], [0.12, 0.37], [-0.03, 0.4]];
/** the river centre line at s = 0 (upstream, east) .. 1 (downstream, west): a Catmull-Rom spline through P */
export const river = (s: number): UV => {
  const n = P.length - 1, x = Math.min(Math.max(s, 0), 1) * n, i = Math.min(Math.floor(x), n - 1), t = x - i;
  const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, n)];
  const f = (k: 0 | 1) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t);
  return [f(0), f(1)];
};
/** the land inside each loop */
export const PARIS: UV = [0.64, 0.36];
export const DECOY: UV = [0.46, 0.66];
export const riverPts = (n = 600) => Array.from({ length: n + 1 }, (_, i) => river(i / n));
/** the railway into Paris (from the north-east) and a branch along the river */
export const RAILS: UV[][] = [
  [[1.02, 0.04], [0.86, 0.17], [0.74, 0.28], PARIS],
  [[-0.02, 0.18], [0.2, 0.22], [0.42, 0.28], [0.56, 0.33], PARIS],
  [[0.46, 1.02], [0.47, 0.84], DECOY],
  [[0.82, 1.02], [0.8, 0.8], [0.72, 0.56], PARIS],
];
/** small towns (u, v, size) */
export const TOWNS: [number, number, number][] = [[0.12, 0.24, 0.02], [0.92, 0.7, 0.025], [0.22, 0.84, 0.02], [0.4, 0.12, 0.018], [0.08, 0.62, 0.016], [0.88, 0.32, 0.016], [0.66, 0.9, 0.018], [0.25, 0.5, 0.014]];
