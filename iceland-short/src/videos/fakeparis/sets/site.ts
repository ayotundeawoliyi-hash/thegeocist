// set module "site": the decoy Paris being built in a muddy field north of the city (Ricks Clips WWI look: rippled
// brown mud with glossy sky puddles, fat sandbags, barbed wire, shattered trees).
//  - the work site: one painted facade on timber props, poilus hammering (opening, golden hour)
//  - the decoy street: two rows of flat facades (fake streets), canvas factory sheds with chimneys (fake factories),
//    "GARE DE L'EST" + a plywood train on rails (fake train station)
//  - at dusk the engineer raises a bulb and the windows glow; at night the bulb line along the rails blinks on in a row
//    and then chases like a moving train; the factory roofs flicker red like furnaces
//  - "Just one problem": the engineer at the big knife switch... flash, the war ends (day, confetti)
import * as THREE from "three";
import { SetModule, pp, ck, cl, lerp } from "../core";
import type { Act } from "../cast";
import { mudField, mudH, sandbagWall, wireFence, wireCoil, cheval, deadTree, crate, duckboard, decoyFacade, canvasFactory, bulbPole, setBulb, glow, plankTex, B, Bs, cyl, mesh, std, stdMap, lit, rng, panel, Batch } from "../wwkit";
import { sticker, channelTex } from "../../drive/kit";

const BUMP = 0.5;
const gy = (x: number, z: number) => mudH(x, z, BUMP);
/** a character standing on the mud */
const C = (id: string, pose: Parameters<typeof pp>[1], face: Parameters<typeof pp>[2], t: number, seed: number, x: number, z: number, o: Partial<Act> = {}): Act =>
  ({ ...pp(id, pose, face, t, seed), x, z, y: gy(x, z) - 0.03, ...o });
const bob = (t: number, rate = 4) => 0.045 * Math.abs(Math.sin(t * rate * Math.PI));

// timing (s)
const GLOW_ON = 23.62, CITY_OFF = 51.2, ROW_A = 24.5, ROW_B = 26.74, FURN = 27.5;

const BULBS_X0 = -34, BULBS_N = 44, BULB_DX = 2.1, RAIL_Z = -13.5, POLE_Z = -11.2;

function trainCar(p: THREE.Object3D, x: number, loco: boolean, seed: number) {
  const g = new THREE.Group(); g.position.set(x, 0, RAIL_Z); p.add(g); const ply = stdMap(plankTex(loco ? "#5a6a5a" : "#7a5a3a", "tr" + seed)), dark = std("#2a2a2e", 0.7);
  for (const sx of [-1.6, 1.6]) for (const sz of [-0.62, 0.62]) { const w = cyl(g, 0.42, 0.42, 0.12, dark, sx, 0.5, sz, 14); w.rotation.x = Math.PI / 2; }
  if (loco) {
    const boil = cyl(g, 0.75, 0.75, 3.0, std("#3d4a44", 0.6), -0.5, 1.45, 0, 18); boil.rotation.z = Math.PI / 2;
    cyl(g, 0.2, 0.28, 1.1, dark, -1.4, 2.6, 0, 10); Bs(g, 1.6, 2.2, 1.7, ply, 1.4, 0.65, 0, 0.04); B(g, 1.9, 0.12, 2.0, dark, 1.4, 2.92, 0, 0.03);
    B(g, 0.5, 0.5, 0.05, lit("#ffd27a", 1.2), 1.4, 2.2, 0.86, 0.02);
  } else {
    Bs(g, 4.0, 1.9, 1.9, ply, 0, 0.65, 0, 0.05); B(g, 4.3, 0.14, 2.1, std("#4a3424"), 0, 2.62, 0, 0.04);
    for (let i = 0; i < 4; i++) B(g, 0.6, 0.55, 0.04, std("#2c3446", 0.4), -1.45 + i * 0.97, 1.95, 0.97, 0.02);
  }
  return g;
}

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const r = rng(11);
  mudField(R, 320, { seed: 7, bump: BUMP, puddles: [[2.5, 35.5, 3.2, 1.6], [-4, 33, 1.8, 1.0], [7, 26, 2.6, 1.4], [0.5, 6, 2.2, 1.2], [-1.2, -14, 3, 1.6], [3, -26, 2.4, 1.2], [-16, -8, 3.5, 1.8], [18, -6, 3, 1.5],
    [-30, -4, 2.5, 1.2], [26, -2, 4, 1.6], [-12, 18, 3, 1.3], [12, 16, 2.6, 1.1], [40, -10, 3, 1.4], [-38, -18, 3, 1.3], [8, -40, 3, 1.4],
    [-20, 52, 5, 2.2], [16, 56, 6, 2.4], [-6, 64, 4, 1.8], [34, 30, 5, 2], [-40, 26, 5, 2.2], [52, -30, 6, 2.4], [-62, -40, 6, 2.4], [0, -80, 7, 2.6], [-28, 70, 6, 2.2], [30, 74, 5, 2]] });
  // ---- the battlefield horizon all around (Ricks backdrop): shattered trees, leaning posts with wire, hazy in the fog ----
  { const hr = rng(91), post = std("#6e5440", 0.9), wm = std("#3a3430", 0.6), bt = new Batch();
    for (let k = 0; k < 70; k++) { const a = hr() * Math.PI * 2, d = 62 + hr() * 90, x = Math.cos(a) * d, zz = Math.sin(a) * d;
      const dt = deadTree(R, x, zz, 6 + hr() * 9, 100 + k, hr() < 0.5 ? "#8a6a4e" : "#7a5c44"); dt.position.y = gy(x, zz) - 0.1; }
    for (let k = 0; k < 140; k++) { const a = (k / 140) * Math.PI * 2 + hr() * 0.02, d = 55 + (k % 3) * 9 + hr() * 4, x = Math.cos(a) * d, zz = Math.sin(a) * d;
      const h = 1.1 + hr() * 0.6; const y0 = gy(x, zz); bt.add(new THREE.CylinderGeometry(0.06, 0.07, h, 5), post, x, y0 + h / 2 - 0.05, zz, 0, (hr() - 0.5) * 0.25);
      const a2 = a + (1 / 140) * Math.PI * 2, L = d * (1 / 140) * Math.PI * 2;
      for (const yy of [0.5, 0.95]) bt.add(new THREE.BoxGeometry(L, 0.015, 0.015), wm, (x + Math.cos(a2) * d) / 2, y0 + yy, (zz + Math.sin(a2) * d) / 2, -(a + Math.PI / 140 + Math.PI / 2)); }
    bt.flush(R); }

  // ---- the work site (opening): one facade on props, a half-built one, planks, crates, sandbags in front ----
  const fw = decoyFacade(R, 0.5, 29.6, 9.5, 7.6, 3, "stone", 0); fw.position.y = gy(0.5, 29.6) - 0.15;
  const half = decoyFacade(R, 11, 27.6, 8, 9, 5, "shop", -0.12); half.position.y = gy(11, 27.6) - 0.15;
  // scaffold + ladder on the half-built one
  const wood = std("#9a7048", 0.9), sc = new Batch();
  for (const sx of [-3.5, 0, 3.5]) sc.add(new THREE.CylinderGeometry(0.06, 0.06, 7, 6), wood, 11 + sx, 3.5, 28.6);
  for (const yy of [2.2, 4.6]) sc.add(new THREE.BoxGeometry(7.6, 0.08, 0.6), wood, 11, yy, 28.6, -0.12);
  sc.flush(R);
  for (let i = 0; i < 6; i++) { const pl = Bs(R, 3.2, 0.07, 0.3, stdMap(plankTex("#b98a55", "pl")), -5.2 + (i % 2) * 0.12, gy(-5, 31) + i * 0.075, 31.5 + (i % 3) * 0.05, 0.01); pl.rotation.y = 0.3 + (i % 2) * 0.05; }
  crate(R, 2.0, 31.6, 1, 0.3, gy(2, 31.6)); crate(R, 1.2, 32.2, 0.9, -0.2, gy(1.2, 32.2)); crate(R, 1.7, 31.9, 0.8, 0.1, gy(2, 31.6) + 0.6);
  sticker(R, 0.42, 2.12, gy(2, 31.6) + 0.32, 31.92, 0.3);                                    // subscribe sticker on the crate
  sandbagWall(R, [[-14, 39], [-6, 39.6], [0, 39.8], [6, 39.4], [14, 38.6]], 3, 4);
  wireFence(R, [-26, 44], [26, 44], 1.3, 3); wireCoil(R, [-20, 46], [20, 46], 0.45, 7);
  // the channel sign: a painted board nailed on two posts by the work site
  { const g = new THREE.Group(); g.position.set(-8.6, gy(-8.6, 33), 33); g.rotation.y = 0.35; R.add(g);
    for (const sx of [-1.1, 1.1]) cyl(g, 0.07, 0.08, 2.6, wood, sx, 1.3, 0, 6);
    B(g, 2.6, 1.0, 0.08, std("#6e4c2c"), 0, 1.95, -0.02, 0.02); panel(g, 2.4, 0.9, new THREE.MeshStandardMaterial({ map: channelTex("#7a2a2e", "#f3ead8", "DECOY WORKS"), roughness: 0.8 }), 0, 1.95, 0.03); }

  // ---- the decoy street (runs along -z from z = 12) ----
  const facades: THREE.Group[] = [fw, half];
  let z = 12; let i = 0;
  while (z > -64) { const w = 7 + r() * 2.6, h = 8 + r() * 3.5;
    if (z - w - 1.5 < -8.5 && z > -17.5) { z = -17.5; continue; }          // the cross street where the rails run
    const L = decoyFacade(R, -6, z - w / 2, w, h, 10 + i, i % 3 === 1 ? "shop" : "stone", Math.PI / 2); L.position.y = gy(-6, z) - 0.2; facades.push(L);
    const w2 = 7 + r() * 2.6, h2 = 8 + r() * 3.5;
    const Rr = decoyFacade(R, 6, z - w2 / 2 - 1.5, w2, h2, 40 + i, i % 3 === 2 ? "shop" : "stone", -Math.PI / 2); Rr.position.y = gy(6, z) - 0.2; facades.push(Rr);
    z -= Math.max(w, w2) + 0.6; i++; }
  duckboard(R, 0, 4, 6, Math.PI / 2); duckboard(R, 0.3, -3, 6, Math.PI / 2 + 0.05);
  // ---- the factories ----
  const facs = [canvasFactory(R, -27, -12, 12, 7, 3.4, 0.25, 1), canvasFactory(R, -42, -27, 14, 8, 3.6, -0.1, 2), canvasFactory(R, -22, -33, 10, 6, 3.2, 0.1, 3), canvasFactory(R, -50, -6, 10, 7, 3.4, 0.4, 4)];
  for (const f of facs) f.position.y = gy(f.position.x, f.position.z) - 0.1;
  crate(R, -21.2, -8.3, 1, 0.1, gy(-21.2, -8.3) - 0.02);
  const furnGlow = facs.map((f) => glow(R, f.position.x, 4.2, f.position.z, 16, "#ff4a1a", 0));
  // ---- the station + plywood train on rails ----
  const st = decoyFacade(R, 34, -24, 24, 13, 2, "station", 0); st.position.y = gy(34, -24) - 0.2; facades.push(st);
  { const bt = new Batch(), rail = std("#55504c", 0.5), sl = std("#6e4c2c", 0.9);
    for (const dz of [-0.72, 0.72]) bt.add(new THREE.BoxGeometry(110, 0.09, 0.08), rail, 12, 0.32, RAIL_Z + dz);
    for (let k = 0; k < 120; k++) bt.add(new THREE.BoxGeometry(0.22, 0.12, 2.0), sl, -43 + k * 0.92, 0.22, RAIL_Z);
    bt.flush(R); }
  [trainCar(R, 18, true, 1), trainCar(R, 22.6, false, 2), trainCar(R, 27.2, false, 3), trainCar(R, 31.8, false, 4)];
  // ---- the bulb line along the rails (the "moving train" of lights) ----
  const bulbs: THREE.Object3D[] = [], bglow: THREE.Sprite[] = [];
  for (let k = 0; k < BULBS_N; k++) { const x = BULBS_X0 + k * BULB_DX, y0 = gy(x, POLE_Z); const b = bulbPole(R, x, POLE_Z, 2.3, "#ffe39a"); b.parent!.position.y = y0; bulbs.push(b);
    bglow.push(glow(R, x + 0.24, y0 + 2.1, POLE_Z, 1.6, "#ffcf6a", 0)); }
  // ---- the knife switch (the lever) ----
  const sw = new THREE.Group(); sw.position.set(-8.6, gy(-8.6, 20.3), 20.3); sw.rotation.y = -0.3; R.add(sw);
  cyl(sw, 0.09, 0.1, 1.6, wood, 0, 0.8, -0.05, 6); Bs(sw, 0.9, 1.0, 0.3, std("#5a6a5a", 0.6), 0, 1.0, 0.12, 0.04); B(sw, 0.7, 0.75, 0.05, std("#2a2a2e", 0.5), 0, 1.5, 0.29, 0.02);
  const lever = new THREE.Group(); lever.position.set(0, 1.3, 0.34); sw.add(lever);
  B(lever, 0.06, 0.6, 0.06, std("#c9ced6", 0.3), 0, 0.3, 0, 0.01); B(lever, 0.3, 0.1, 0.1, std("#1d1d22", 0.4), 0, 0.62, 0, 0.03);
  panel(sw, 0.5, 0.16, new THREE.MeshBasicMaterial({ color: "#d8322e" }), 0, 1.78, 0.33);
  // ---- battlefield dressing all around ----
  for (const [x, zz, h, s] of [[-18, 24, 8, 1], [16, 22, 6, 2], [-36, 8, 9, 3], [30, 10, 7, 4], [-60, -40, 10, 5], [58, -30, 8, 6], [-12, -70, 9, 7], [22, -66, 7, 8], [44, 30, 8, 9], [-44, 34, 7, 10]] as [number, number, number, number][]) { const d = deadTree(R, x, zz, h, s); d.position.y = gy(x, zz); }
  sandbagWall(R, [[-60, 12], [-40, 14], [-24, 15]], 3, 12); sandbagWall(R, [[24, 15], [40, 14], [62, 12]], 3, 13);
  wireFence(R, [-70, -50], [70, -50], 1.3, 5); cheval(R, -16, 30, 0.3, 3); cheval(R, 18, 34, -0.2, 3); cheval(R, 46, -2, 0.6, 3);
  sticker(R, 0.5, -5.93, 1.7, -20, Math.PI / 2);                                                        // a subscribe sticker on a street facade

  // ---- confetti for "the war ends" ----
  const NC = 260, cg = new THREE.PlaneGeometry(0.12, 0.08), cm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), conf = new THREE.InstancedMesh(cg, cm, NC);
  const cols = ["#e8312a", "#2f63c8", "#f4f1ea", "#f2c531", "#3fae5a"].map((c) => new THREE.Color(c).multiplyScalar(1.15)), cr = rng(77), cseed: number[][] = [];
  for (let k = 0; k < NC; k++) { conf.setColorAt(k, cols[k % cols.length]); cseed.push([cr() * 9 - 4.5, 1 + cr() * 4.5, cr() * 6, cr() * 6, cr() * 0.6 + 0.6]); }
  conf.userData.noInk = true; conf.frustumCulled = false; conf.visible = false; R.add(conf);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Vp = new THREE.Vector3(), Vs = new THREE.Vector3(1, 1, 1);

  return { root: R, update: ({ t }: { t: number }) => {
    const cityOn = t >= GLOW_ON && t < CITY_OFF, k = cityOn ? cl((t - GLOW_ON) / 0.35) : 0;
    for (const f of facades) (f.userData.glow as THREE.MeshStandardMaterial).emissiveIntensity = 1.15 * k;
    // bulb line: blink on in a row, then chase like a moving train
    for (let j = 0; j < BULBS_N; j++) {
      let on = false;
      if (t >= ROW_A && t < CITY_OFF) on = t < ROW_B ? Math.abs(BULBS_X0 + j * BULB_DX - 8) < (t - ROW_A) * 26 : ((j - Math.floor((t - ROW_B) * 7)) % 5 + 5) % 5 < 3;
      setBulb(bulbs[j], on); bglow[j].material.opacity = on ? 0.85 : 0;
    }
    // furnace roofs: red flicker
    facs.forEach((f, j) => { const on = t >= FURN && t < CITY_OFF, fl = 0.62 + 0.25 * Math.sin(t * 23 + j * 2.1) + 0.13 * Math.sin(t * 41 + j);
      (f.userData.roof as THREE.MeshStandardMaterial).emissiveIntensity = on ? 0.42 * fl : 0; (f.userData.walls as THREE.MeshStandardMaterial).emissiveIntensity = on ? 0.18 * fl : 0;
      (f.userData.light as THREE.PointLight).intensity = on ? 22 * fl : 0; furnGlow[j].material.opacity = on ? 0.24 * fl : 0; });
    // the lever: thrown just as the war ends... too late
    lever.rotation.x = t > 54.2 && t < 54.66 ? -0.15 - 0.5 * cl((t - 54.2) / 0.4) : -0.15;
    // confetti
    conf.visible = t >= 54.66 && t < 55.4;
    if (conf.visible) { const d = t - 54.66; cseed.forEach(([x, y, a, b, sp], j) => {
      Vp.set(x + Math.sin(d * 3 + a) * 0.4, y - d * 2.5 * sp, 4 + b * 0.8); E.set(d * 7 + a, d * 5 + b, d * 3); Q.setFromEuler(E); M4.compose(Vp, Q, Vs); conf.setMatrixAt(j, M4); });
      conf.instanceMatrix.needsUpdate = true; }
  } };
}

// =====================================================================================
// shots
// =====================================================================================
const SHOTS: SetModule["shots"] = [
  // "France once tried to build a fake Paris" — rise over the sandbags onto the poilus hammering
  { key: "open", a: 0, tod: "golden", skyRot: 1.2, dof: 0.9, shadowR: 16,
    cam: ck([{ t: 0, p: [11.8, 0.8, 42.8], l: [3.0, 3.6, 29.6], fov: 46, roll: 0.03, e: "b" }, { t: 1.42, p: [9.4, 1.15, 37.6], l: [3.6, 3.0, 30.0], fov: 46, roll: 0.0 }]),
    cast: (t) => [C("poilu1", [[0, "hammer"]], [[0, "content"], [0.95, "grin"]], t, 1, 4.2, 30.7, { roll: Math.sin(t * 16) > 0.3 ? -0.05 : 0.02 }),
      C("poilu2", "plank", [[0, "smirk"], [0.9, "content"]], t, 2, lerp(7.6, 6.0, cl(t / 1.4)), 32.0, { hop: bob(t), flip: true })] },
  // "...a fake Paris, just so" — swing round the side: it's a flat front on timber props
  { key: "reveal", a: 1.42, tod: "golden", skyRot: 1.2, shadowR: 18,
    cam: ck([{ t: 1.42, p: [-6.5, 2.0, 38.5], l: [0.2, 3.4, 30.2], fov: 46, e: "b" }, { t: 2.38, p: [-12.5, 2.5, 26.8], l: [0.5, 3.4, 29.2], fov: 46, roll: -0.02 }]),
    cast: (t) => [C("poilu2", [[1.42, "rest"], [1.8, "shrug"]], [[1.42, "smirk"], [1.8, "grin"]], t, 2, -1.6, 27.9),
      C("poilu1", "hammer", "grin", t, 1, -0.8, 30.7, { roll: Math.sin(t * 16) > 0.3 ? -0.05 : 0.02 })] },
  // "Fake streets," — low dolly down the decoy street
  { key: "streets", a: 17.5, tod: "day", skyRot: 0.4, shadowR: 26,
    cam: ck([{ t: 17.5, p: [1.4, 0.75, 14], l: [-0.6, 2.8, -30], fov: 46, e: "b" }, { t: 18.7, p: [0.6, 1.25, 6.5], l: [-0.4, 3.0, -30], fov: 46 }]),
    cast: (t) => [C("poilu1", "plank", "content", t, 1, lerp(3.4, 0.6, cl((t - 17.5) / 1.2)), 1.5, { hop: bob(t), flip: true }),
      C("poilu2", "hammer", [[17.5, "content"], [18.2, "grin"]], t, 2, -4.7, -4.5, { roll: Math.sin(t * 16) > 0.3 ? -0.05 : 0.02 })] },
  // "fake factories," — crane up over a canvas shed and its chimneys
  { key: "factory", a: 18.7, tod: "day", skyRot: 0.9, shadowR: 24,
    cam: ck([{ t: 18.7, p: [-13.5, 1.2, 1.5], l: [-26, 3.0, -12], fov: 46, roll: 0.03, e: "b" }, { t: 20.22, p: [-14.5, 4.4, -0.5], l: [-27, 5.0, -13], fov: 46 }]),
    cast: (t) => [C("poilu2", "hammer", "content", t, 2, -21.2, -8.3, { roll: Math.sin(t * 16) > 0.3 ? -0.05 : 0.02, y: gy(-21.2, -8.3) + 0.58 }),
      C("poilu1", "plank", "smirk", t, 1, lerp(-19.5, -22.5, cl((t - 18.7) / 1.5)), -5.2, { hop: bob(t) })],
    },
  // "even a fake train station" — whip pan onto GARE DE L'EST and the plywood train
  { key: "station", a: 20.22, tod: "day", skyRot: 0.2, shadowR: 30,
    cam: ck([{ t: 20.22, p: [16, 1.6, 4], l: [6, 2.5, -4], fov: 48, e: "b" }, { t: 20.75, p: [17, 1.9, 3], l: [32, 4.5, -22], fov: 50, e: "l" }, { t: 22.04, p: [19, 2.4, 1.5], l: [32, 5.2, -22], fov: 48 }]),
    cast: (t) => [C("poilu1", [[20.22, "rest"], [20.9, "point"]], [[20.22, "content"], [20.9, "wow"]], t, 1, 21.2, -1.8, { flip: false }),
      C("poilu2", "reach", "grin", t, 2, 27.5, -9.6)] },
  // "Then a lighting engineer makes it glow." — dusk, the engineer raises his bulb; the street lights up behind him
  { key: "engineer", a: 22.04, tod: "dusk", skyRot: 2.4, dof: 1.2, shadowR: 14,
    cam: ck([{ t: 22.04, p: [1.4, 1.55, 0.8], l: [0.2, 1.95, -6.2], fov: 38, roll: -0.02, e: "b" }, { t: 24.34, p: [0.95, 1.7, -1.6], l: [0.2, 2.0, -6.2], fov: 38 }]),
    focus: [0.2, 1.9, -6], cast: (t) => [C("engineer", [[22.04, "rest"], [22.85, "bulb"]], [[22.04, "content"], [22.85, "smirk"], [23.62, "grin"]], t, 3, 0.2, -6.2)] },
  // "Bulbs that blink on in a row," — night; the bulb line along the rails pops on pole by pole
  { key: "row", a: 24.34, tod: "night", skyRot: 3.0, shadowR: 22,
    cam: ck([{ t: 24.34, p: [10.5, 1.5, -8.4], l: [-14, 2.4, -11.2], fov: 42, roll: -0.02, e: "l" }, { t: 26.74, p: [9.0, 1.75, -8.8], l: [-14, 2.4, -11.2], fov: 42 }]),
    cast: (t) => [C("engineer", "crate", [[24.34, "content"], [25.3, "grin"]], t, 3, 5.0, -8.7, { flip: true })] },
  // "like a moving train," — tracking with the chase lights; a poilu turns to follow them
  { key: "chase", a: 26.74, tod: "night", skyRot: 3.0, dof: 0.8, shadowR: 22,
    cam: ck([{ t: 26.74, p: [17, 1.4, -3.5], l: [25, 2.6, -14], fov: 44, e: "l" }, { t: 27.66, p: [23, 1.5, -3.5], l: [31, 2.6, -14], fov: 44 }]),
    focus: (t) => [lerp(17, 23, cl((t - 26.74) / 0.92)) + 2.3, 1.7, -7.2],
    cast: (t) => { const x = lerp(17, 23, cl((t - 26.74) / 0.92)) + 2.3; return [C("poilu2", "rest", [[26.74, "oh"], [27.1, "wow"]], t, 2, x, -7.2, { k: `poilu2_${Math.floor(t * 8) % 2 ? "walk1" : "walk2"}_${t < 27.1 ? "oh" : "wow"}`, hop: bob(t, 8) })]; } },
  // "and red lights flickering like busy furnaces." — rise over the glowing canvas roofs
  { key: "furnace", a: 27.66, tod: "night", skyRot: 3.4, shadowR: 30,
    cam: ck([{ t: 27.66, p: [-14, 1.2, 6], l: [-30, 2.4, -14], fov: 44, e: "b" }, { t: 29.4, p: [-15, 6.5, 4], l: [-33, 3.0, -18], fov: 44 }]) },
  { key: "furnace2", a: 29.4, tod: "night", skyRot: 3.4, dof: 1.0, shadowR: 14,
    cam: ck([{ t: 29.4, p: [-20.0, 1.5, 0.9], l: [-23.6, 1.95, -6.6], fov: 40, roll: 0.03, e: "b" }, { t: 31.16, p: [-20.6, 1.62, -0.5], l: [-23.6, 1.95, -6.6], fov: 40 }]),
    focus: [-22.4, 1.8, -4.6],
    cast: (t) => [C("poilu1", [[29.4, "rest"], [30.0, "fist"]], [[29.4, "oh"], [30.0, "big_laugh"]], t, 1, -22.4, -4.6, { tint: new THREE.Color(1.12, 0.86 + 0.05 * Math.sin(t * 23), 0.76) })] },
  // "Wait," — snap zoom onto a poilu, the lit city behind
  { key: "wait", a: 31.16, tod: "night", skyRot: 2.0, dof: 1.4, shadowR: 12,
    cam: ck([{ t: 31.16, p: [1.2, 1.7, 5.6], l: [0.3, 2.0, -0.6], fov: 36, e: "b" }, { t: 31.5, p: [0.8, 1.85, 3.1], l: [0.3, 2.05, -0.6], fov: 36, e: "l" }, { t: 33.3, p: [0.75, 1.86, 2.8], l: [0.3, 2.05, -0.6], fov: 36 }]),
    focus: [0.3, 1.9, -0.6], cast: (t) => [C("poilu1", "rest", [[31.16, "stunned"]], t, 1, 0.3, -0.6)] },
  // "lighting up a city in a war?" — the other poilu, not convinced
  { key: "wait2", a: 33.3, tod: "night", skyRot: 2.6, dof: 1.1, shadowR: 14,
    cam: ck([{ t: 33.3, p: [-2.6, 1.6, 3.6], l: [0.6, 1.8, -1.2], fov: 38, e: "b" }, { t: 35.34, p: [-1.9, 1.7, 2.4], l: [0.8, 1.85, -1.0], fov: 38 }]),
    focus: [1.2, 1.8, -1.2],
    cast: (t) => [C("poilu2", [[33.3, "rest"], [34.22, "shrug"]], [[33.3, "suspicious"], [34.22, "angry"]], t, 2, 1.5, -1.3),
      C("poilu1", "rest", [[33.3, "stunned"], [34.4, "nervous"]], t, 1, -0.5, -0.6, { flip: true })] },
  // "Just one problem." — lights out again; a poilu holds up a finger
  { key: "problem", a: 51.34, tod: "night", skyRot: 1.4, dof: 1.2, shadowR: 12,
    cam: ck([{ t: 51.34, p: [-0.6, 1.4, 5.6], l: [0.3, 1.9, 0.0], fov: 36, roll: 0.03, e: "b" }, { t: 52.64, p: [-0.2, 1.62, 3.1], l: [0.3, 1.95, 0.0], fov: 36 }]),
    focus: [0.3, 1.9, 0], cast: (t) => [C("poilu1", "point", [[51.34, "unimpressed"], [51.9, "smirk"]], t, 1, 0.3, 0.0)] },
  // "Before it's ever switched on," — the engineer reaches for the big switch...
  { key: "lever", a: 52.64, tod: "night", skyRot: 1.0, dof: 1.0, shadowR: 12,
    cam: ck([{ t: 52.64, p: [-10.9, 1.5, 26.4], l: [-9.15, 1.55, 20.4], fov: 42, e: "b" }, { t: 54.66, p: [-10.2, 1.6, 24.4], l: [-9.1, 1.5, 20.4], fov: 42 }]),
    focus: [-9.4, 1.5, 20.5], cast: (t) => [C("engineer", [[52.64, "rest"], [53.3, "reach"]], [[52.64, "grin"], [53.9, "content"]], t, 3, -9.75, 20.75, { flip: false })] },
  // "the war ends." — flash, confetti, the poilus jump for joy
  { key: "warend", a: 54.66, tod: "day", skyRot: 0.6, shadowR: 14,
    cam: ck([{ t: 54.66, p: [0.4, 1.1, 9.8], l: [0.2, 2.2, 3.0], fov: 46, roll: -0.04, e: "b" }, { t: 55.34, p: [0.3, 1.5, 8.2], l: [0.2, 2.3, 3.0], fov: 46, roll: 0.02 }]),
    cast: (t) => { const h = (k: number) => 0.55 * Math.abs(Math.sin((t - 54.66) * 7 + k));
      return [C("poilu1", "jump", "big_laugh", t, 1, -1.3, 3.4, { hop: h(0) }), C("poilu2", "jump", "big_laugh", t, 2, 1.4, 3.0, { hop: h(1.3), flip: true }),
        C("engineer", "jump", "grin", t, 3, 0.1, 1.2, { hop: h(0.6) })]; } },
];
export const SETS: SetModule[] = [{ name: "site", build, shots: SHOTS }];
