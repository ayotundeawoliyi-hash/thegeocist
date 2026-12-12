// Look test (dev only, not in the final cut): a Ricks-Clips US highway like the user's reference frame.
// Also the worked example of the set-module contract: build(root) -> { root, update }, plus shots.
import * as THREE from "three";
import { SetModule, keys } from "../core";
import { B, Bs, cyl, std, stdMap, flat, panel, roadTex, grassTex, rep, tree, bush, hills, Batch, rbox, ctex, fit, LAT, sticker, metal, lumpy, TREE_COL, concreteTex, lit } from "../kit";
import { makeCar } from "../cars";

const W = 13.2, LEN = 700, Z0 = 60;
const signTex = (key: string, l1: string, l2: string, l3: string) => ctex("pv_sign" + key, 768, 384, (g) => {
  g.fillStyle = "#0f6b3c"; g.beginPath(); g.roundRect(0, 0, 768, 384, 30); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.beginPath(); g.roundRect(14, 14, 740, 356, 22); g.stroke();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, l1, 384, 100, 92, 680, LAT, "800"); fit(g, l2, 384, 205, 92, 680, LAT, "800"); fit(g, l3, 384, 310, 60, 680, LAT, "700");
});

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch();
  // ground + two carriageways (traffic away on x>0), concrete median, shoulders
  const grass = rep(grassTex(), 300, 300); flat(R, 1200, 1200, stdMap(grass), 0, 0, Z0 - 300);
  const rt = roadTex("hwy", [[1.2 / W, 0.012, "#f2c531", 0, 0], [4.8 / W, 0.011, "#f4f4f0", 128, 384], [8.4 / W, 0.011, "#f4f4f0", 128, 384], [12 / W, 0.012, "#f4f4f0", 0, 0]], "#5a5b61");
  for (const s of [1, -1]) { const m = stdMap(rep(rt, 1, LEN / 48), { roughness: 0.9 }); const o = flat(R, W, LEN, m, s * (W / 2 + 0.35), 0.02, Z0 - LEN / 2); if (s < 0) o.rotation.z = Math.PI; }
  // jersey barrier on the median: wide base, slanted faces, narrow top; poured-concrete texture; amber reflectors
  const jb = new THREE.Shape([new THREE.Vector2(-0.34, 0), new THREE.Vector2(-0.3, 0.08), new THREE.Vector2(-0.2, 0.3), new THREE.Vector2(-0.09, 0.84), new THREE.Vector2(0.09, 0.84), new THREE.Vector2(0.2, 0.3), new THREE.Vector2(0.3, 0.08), new THREE.Vector2(0.34, 0)]);
  const ct = concreteTex(); const cm = stdMap(rep(ct, 0.5, 0.5), { roughness: 0.92 });
  const jg = new THREE.ExtrudeGeometry(jb, { depth: LEN, bevelEnabled: false }); const jm = new THREE.Mesh(jg, cm); jm.position.set(0, 0, Z0 - LEN); jm.castShadow = jm.receiveShadow = true; jm.userData.ink = 0.0025; R.add(jm);
  for (let z = Z0 - 4; z > Z0 - LEN; z -= 12) for (const s of [1, -1]) bt.add(rbox(0.04, 0.1, 0.16, 0.01), lit("#ffb21a", 1.4), s * 0.16, 0.62, z, 0, s * 0.42);
  // guard rails + posts on the outer edges
  for (const s of [1, -1]) { const x = s * (W + 1.2); B(R, 0.08, 0.32, LEN, metal("#b9bec6", 0.35), x, 0.62, Z0 - LEN / 2, 0.03);
    for (let z = Z0; z > Z0 - LEN; z -= 2) bt.add(rbox(0.12, 0.7, 0.12, 0.02), std("#8d9299", 0.6), x + s * 0.1, 0.35, z); }
  // overhead sign gantry (truss + 2 green signs)
  const gz = -70, gm = metal("#a9aeb6", 0.4);
  for (const s of [1, -1]) { cyl(R, 0.28, 0.32, 9, gm, s * (W + 2.2), 4.5, gz); Bs(R, 1.2, 0.5, 1.2, "#cfcac0", s * (W + 2.2), 0, gz); }
  for (const y of [7.6, 8.8]) B(R, 2 * W + 4.8, 0.14, 0.14, gm, 0, y, gz, 0.03);
  for (let x = -W - 2; x <= W + 2; x += 1.2) { bt.add(rbox(0.08, 1.3, 0.08, 0.02), gm, x, 8.2, gz); bt.add(new THREE.BoxGeometry(0.06, 1.6, 0.06), gm, x + 0.6, 8.2, gz, 0, 0.75); }
  panel(R, 5.2, 2.6, new THREE.MeshStandardMaterial({ map: signTex("a", "Amberdale", "Quietbrook", "EXIT 31  1 MILE"), roughness: 0.5 }), 3.4, 8.2, gz + 0.2);
  panel(R, 4.4, 2.6, new THREE.MeshStandardMaterial({ map: signTex("b", "↑ 58", "TheGeocist", "NEXT EXIT"), roughness: 0.5 }), 9.6, 8.2, gz + 0.2);
  B(R, 5.3, 2.7, 0.12, "#5d636b", 3.4, 8.2, gz + 0.1); B(R, 4.5, 2.7, 0.12, "#5d636b", 9.6, 8.2, gz + 0.1);
  sticker(R, 0.5, -W - 2.2, 1.6, gz + 0.33);
  // light poles along the median: arms + housings with glowing lamp heads
  for (let z = Z0 - 20; z > Z0 - LEN; z -= 45) { cyl(R, 0.09, 0.13, 10, gm, 0, 5.8, z); for (const s of [1, -1]) { B(R, 2.4, 0.1, 0.1, gm, s * 1.2, 10.6, z, 0.03); B(R, 0.8, 0.16, 0.34, "#d9dce0", s * 2.3, 10.55, z, 0.06);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.24), lit("#fff1cf", 2.2)); lamp.position.set(s * 2.3, 10.45, z); lamp.userData.noInk = true; R.add(lamp); } }
  // tree walls: big lumpy trees close, merged blob forest behind
  let n = 0; for (const s of [1, -1]) for (let z = Z0 - 5; z > -320; z -= 9 + (n % 3) * 3) { n++; tree(R, n % 4 === 0 ? "oak" : "broad", s * (W + 7 + (n % 5) * 2.2), z, 1.6 + (n % 4) * 0.35, n);
    if (n % 2) bush(R, s * (W + 4 + (n % 3)), z - 4, 1.2, TREE_COL.broad[n % 3], n); }
  const fm = new THREE.MeshStandardMaterial({ color: "#3d8f2a", roughness: 0.95, vertexColors: true });
  for (const s of [1, -1]) for (let z = Z0; z > -600; z -= 7) for (let k = 0; k < 3; k++) { const rr = 3 + ((z * 7 + k * 13) % 5 + 5) % 5 * 0.6; bt.add(lumpy(rr, z + k, 3), fm, s * (W + 18 + k * 7 + ((z * 3) % 4)), rr * 1.6 + k, z + k * 2, 0, 0, 0, 1); }
  bt.flush(R);
  hills(R, { r: 520, h: 70, col: "#5d9b45", n: 18, seed: 3 });
  // cars
  const red = makeCar("sedan", { color: "#d3102a", plate: "WHPLSH" }); red.position.set(4.6, 0, 6); red.rotation.y = Math.PI / 2; R.add(red);
  const pur = makeCar("pickup", { color: "#7a2fd0", plate: "HOWDY" }); pur.position.set(8.2, 0, -30); pur.rotation.y = Math.PI / 2; R.add(pur);
  // faint distant traffic both ways (moving)
  const traffic: { g: THREE.Group; x: number; z0: number; v: number }[] = [];
  ["#f2f2f4", "#2b2f3a", "#c9ccd2", "#1f4fa8", "#8a1020", "#e8e4da", "#3b6e3a", "#d9d2c0"].forEach((c, i) => {
    const g = makeCar((["suv", "sedan", "hatch", "pickup"] as const)[i % 4], { color: c }); const away = i % 2 === 0; g.rotation.y = away ? Math.PI / 2 : -Math.PI / 2; R.add(g);
    traffic.push({ g, x: away ? [4.6, 8.2, 11.6][i % 3] : -[4.6, 8.2, 11.6][i % 3], z0: -60 - i * 38, v: away ? -24 - (i % 3) * 3 : 26 + (i % 3) * 3 }); });
  return { root: R, update: ({ t }: { t: number }) => { for (const c of traffic) { const z = ((c.z0 + c.v * t - Z0) % 560 - 560) % 560 + Z0 - 60; c.g.position.set(c.x, 0, z); } } };
}

export const SETS: SetModule[] = [{
  name: "preview", build, shots: [
    { key: "pv", a: 0, tod: "day", dof: 0.6, cam: keys([[0, [1.0, 1.2, 15.2, ], [3.0, 1.45, -20], 50, 0.045], [64, [1.2, 1.2, 6.0], [3.2, 1.45, -24], 50, 0.035]]),
      cast: () => [{ k: "ph_a", x: 1.6, z: 9.5 }], shadowR: 30, sunAz: 2.3 },
  ],
}];
