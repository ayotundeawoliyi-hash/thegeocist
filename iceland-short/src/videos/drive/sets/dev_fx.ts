// Dev harness for sets/wfx.ts (fx agent): every prop in close-up and every effect mid-animation in winter daylight,
// plus breath / exhaust / flashlight at night. Shot i starts at a = 2 * i s (frame 60 * i); see SHOTS for the keys.
// Render (from iceland-short/): ENTRY=src/videos/drive/dev/fx.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { SetModule, V3, Cam, ShotSpec } from "../core";
import { applyWinterLook } from "./winter";
import { phMat, needTex, wbox } from "./winterTown";
import { needPH, ph, phPart } from "./phProps";
import { preloadPax, standCard, preloadRealCars, makeRealCar } from "../realcars";
import * as F from "./wfx";

needPH(["wooden_crate_01", "fire_hydrant", "street_lamp_02", "shrub_01", "shrub_02", "fir_sapling", "pliers", "metal_toolbox", "modular_electricity_poles", "metal_trash_can", "grass_medium_01"]);
needTex(["brick_wall_02", "red_brick_03", "roof_slates_02", "asphalt_02"]);
for (const w of ["dale", "ron", "earl"]) preloadPax(w);
preloadRealCars();
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
let tyre: THREE.Group | null = null;
PRE.push(new GLTFLoader().loadAsync(staticFile("winter/old_tyre/model.gltf")).then((g) => { g.scene.traverse((o) => { o.castShadow = o.receiveShadow = true; o.userData.noInk = true; }); tyre = g.scene; }).catch(() => undefined));

type Upd = (t: number, cam: THREE.PerspectiveCamera) => void;
const ups: Upd[] = [];
const at = (x: number) => x * 2;   // shot start time of harness shot x
// each station sits at its own spot along x so the shots don't see each other
const S = (i: number): V3 => [i * 14, 0, 0];

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const snow = F.snowMat();
  const gm = snow.map!.clone(), gn = snow.normalMap!.clone(); gm.needsUpdate = gn.needsUpdate = true; gm.repeat.set(160, 32); gn.repeat.set(160, 32);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 80), new THREE.MeshStandardMaterial({ map: gm, normalMap: gn, color: "#f2f6fb", roughness: 0.88 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(150, 0, 0); ground.receiveShadow = true; R.add(ground);
  const brick = phMat("brick_wall_02", 2.2);
  const wall = (x: number, z: number, w = 8, h = 3.2) => { const m = new THREE.Mesh(wbox(w, h, 0.3), brick); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; m.userData.noInk = true; R.add(m); return m; };
  const crate = (x: number, z: number, ry = 0) => ph(R, "wooden_crate_01", x, 0, z, { ry });
  const crateTop = 0.342;   // wooden_crate_01 top
  const addT = (o: THREE.Object3D) => { R.add(o); return o; };

  // 0 flashlight (day) on a crate, beam onto the brick wall
  { const [x] = S(0); wall(x, -1.6); crate(x, 0); const f = F.flashlight({ intensity: 60 }); f.position.set(x - 0.05, crateTop + 0.031, 0.05); f.rotation.y = Math.PI - 0.25; f.rotation.x = 0.05; f.setVolume(0.25); addT(f);
    ups.push((t, c) => f.update(t, c)); ph(R, "metal_trash_can", x + 1.3, 0, -0.9); }
  // 1 coffee: paper cup + mug with steam
  { const [x] = S(1); wall(x, -1.6); crate(x, 0); const a = F.coffeeCup({ kind: "paper" }); a.position.set(x - 0.08, crateTop, 0.05); addT(a); const b = F.coffeeCup({ kind: "mug", seed: 5 }); b.position.set(x + 0.1, crateTop, 0.0); b.rotation.y = -0.6; addT(b);
    ups.push((t, c) => { a.update(t, c); b.update(t, c); }); }
  // 2 cash fan + stack + single bill
  { const [x] = S(2); wall(x, -1.6); crate(x, 0); const fan = F.cashFan(5, 0.9); fan.rotation.x = -Math.PI / 2; fan.position.set(x - 0.05, crateTop + 0.002, 0.08); addT(fan);
    const st = F.cashStack(60); st.position.set(x + 0.12, crateTop, -0.08); st.rotation.y = 0.4; addT(st); const n1 = F.banknote({ seed: 7, curl: 0.004 }); n1.rotation.set(-Math.PI / 2, 0, 0.9); n1.position.set(x + 0.1, crateTop + 0.003, 0.12); addT(n1); }
  // 3 invoice slip on the crate, with a banknote under its corner
  { const [x] = S(3); wall(x, -1.6); crate(x, 0); const s = F.invoiceSlip(); s.rotation.set(-Math.PI / 2, 0, 0.12); s.position.set(x, crateTop + 0.002, 0.02); addT(s); }
  // 4 evidence bag with pliers inside
  { const [x] = S(4); wall(x, -1.6); crate(x, 0); const b = F.evidenceBag({ item: "PLIERS" }); b.rotation.set(-Math.PI / 2, 0, -0.15); b.position.set(x, crateTop + 0.014, 0.02); addT(b);
    const pl = ph(b.userData.contents as THREE.Group, "pliers", 0, 0.0, 0, { rz: 0.3 }); void pl; }
  // 5 bike pumps: frost 0, 0.5, 1
  { const [x] = S(5); wall(x, -1.4); [0, 0.5, 1].forEach((k, i) => { const p = F.bikePump(); p.position.set(x - 0.45 + i * 0.45, 0, 0); p.rotation.y = 0.3; p.setFrost(k); addT(p); }); }
  // 6 spray bottle + foam on a tire
  { const [x] = S(6); wall(x, -1.4); if (tyre) { const ty = tyre.clone(); ty.position.set(x, 0.3, 0); R.add(ty); }
    const sb = F.sprayBottle({ spray: [at(6) + 0.2, at(6) + 0.55] }); sb.position.set(x + 0.36, 0, 0.32); sb.rotation.y = -2.3; addT(sb);
    const fo = F.soapFoam({ w: 0.13, h: 0.09, at: [at(6) + 0.25, at(6) + 0.6], curve: 0.0 }); fo.position.set(x + 0.03, 0.47, 0.084); addT(fo);
    ups.push((t, c) => { sb.update(t, c); fo.update(t); }); }
  // 7 metal detector by the tire, alerting
  { const [x] = S(7); wall(x, -1.4); if (tyre) { const ty = tyre.clone(); ty.position.set(x - 0.3, 0.3, -0.2); ty.rotation.set(0, 0.4, 0); R.add(ty); }
    const d = F.metalDetector(); d.position.set(x + 0.15, 0.45, 0.3); d.rotation.y = 0.5; addT(d); ups.push((t) => { d.setAlert(t > at(7) + 0.6 ? 1 : 0); d.update(t); }); }
  // 8 valve stem + SEALED tape on a toolbox lid
  { const [x] = S(8); wall(x, -1.4); const tb = ph(R, "metal_toolbox", x + 0.3, 0.05, -0.2); const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 64), new THREE.MeshStandardMaterial({ color: "#b9bec4", metalness: 1, roughness: 0.32 })); rim.position.set(x, 0.006, 0); rim.castShadow = rim.receiveShadow = true; R.add(rim);
    const v = F.valveSeal(); v.position.set(x, 0.012, 0.0); addT(v); v.userData.k = 0;
    ups.push((t) => { v.setWrap(F.wfxUtil.sst(at(8), at(8) + 1.2, t)); }); v.userData.toolbox = tb; }
  // 9 visor photos, upright facing the camera on a stand
  { const [x] = S(9); wall(x, -1.4); crate(x, 0); const vp = F.visorPhotos({ pinAt: at(9) + 0.7 }); vp.position.set(x, crateTop + 0.1, 0.0); vp.rotation.x = -0.35; addT(vp); ups.push((t) => vp.update(t)); }
  // 10 thought bubble rising off a crate ("dash"), then popping
  { const [x] = S(10); wall(x, -2.4); crate(x, 0); const b = F.thoughtBubble(); b.position.set(x, crateTop, 0); addT(b);
    ups.push((t, c) => { const u = t - at(10); b.set(F.wfxUtil.sst(0, 0.8, u), F.wfxUtil.sst(1.3, 1.8, u)); b.update(t, c); }); }
  // 11 snow piling on a hat -> snowman, next to a reference figure with a small cap
  { const [x] = S(11); wall(x, -2.4); const c1 = standCard("dale", "", 0.27); c1.position.set(x - 0.7, 0, 0); R.add(c1); const c2 = standCard("dale", "", 0.27); c2.position.set(x + 0.5, 0, 0); R.add(c2);
    const p1 = F.snowHatPile({ headY: 0.93, hatR: 0.12 }); p1.position.set(x - 0.7, 0, 0.02); addT(p1); p1.set(0.3);
    const p2 = F.snowHatPile({ headY: 0.93, hatR: 0.12, seed: 4 }); p2.position.set(x + 0.5, 0, 0.02); addT(p2);
    ups.push((t) => { const u = t - at(11); if (u < 1.4) p2.set(u / 1.2); else p2.burst((u - 1.4) / 0.5); }); }
  // 12 snowfall over a street corner (lamp, hydrant, shrubs, firs) + wind sway
  const street = (x: number) => { wall(x - 2, -5, 12, 4.5); ph(R, "street_lamp_02", x + 2.2, 0, -2.5); ph(R, "fire_hydrant", x - 1.2, 0, -1.0); const sh = ph(R, "shrub_01", x + 0.6, 0, -3.2, { s: 1.2 }); const fs = ph(R, "fir_sapling", x - 3.5, 0, -3.5, { s: 1.6 });
    const gr = ph(R, "grass_medium_01", x + 1.5, 0, -0.5); return [sh, fs, gr]; };
  { const [x] = S(12); const veg = street(x); const sf = new F.SnowFall({ count: 9000, box: [26, 14, 26], wind: [0.9, 0, 0.2] }); R.add(sf.obj); ups.push((t, c) => sf.update(t, c));
    const sw = veg.map((v, i) => F.windSway(v, { amp: i === 2 ? 0.05 : 0.12, flutter: 0.01 })); ups.push((t) => sw.forEach((s) => s.update(t))); }
  // 13 cold breath (day)
  { const [x] = S(13); wall(x, -2.4); const c = standCard("dale", "", 0.42); c.position.set(x, 0, 0); R.add(c); const br = F.breath([x + 0.02, 1.02, 0.12], [0.35, 0.05, 1], { period: 2.4, phase: at(13) - 0.6 }); R.add(br.obj); ups.push((t, cam) => br.update(t, cam)); }
  // 14 exhaust from an idling van (day)
  const van = (x: number) => { const v = makeRealCar("mercedesbenzsprinter", { color: "#d6d9dd" }); v.position.set(x, 0, -1.2); v.rotation.y = -0.5; R.add(v); v.updateMatrixWorld(true);
    const rear = v.userData.rear as number; const pipe = new THREE.Vector3(rear + 0.25, 0.32, -0.55).applyMatrix4(v.matrixWorld); const dir = new THREE.Vector3(-1, -0.1, 0).transformDirection(v.matrixWorld);
    return { v, pipe, dir }; };
  { const [x] = S(14); const { pipe, dir } = van(x); const ex = F.exhaust(pipe, [dir.x, dir.y, dir.z], { start: 0 }); R.add(ex.obj); ups.push((t, c) => ex.update(t, c)); }
  // 15 roof snow shelf + icicles on a small brick shed
  { const [x] = S(15); const sh = new THREE.Group(); sh.position.set(x, 0, -1.5); R.add(sh);
    const b = new THREE.Mesh(wbox(4, 2.6, 3), brick); b.position.y = 1.3; b.castShadow = b.receiveShadow = true; sh.add(b);
    const roofM = phMat("roof_slates_02", 1.5); const pitch = 28 * Math.PI / 180, rl = 1.5 / Math.cos(pitch) + 0.35;
    for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, rl), roofM); r.position.set(0, 2.6 + Math.tan(pitch) * 0.75 - 0.05, s * (0.75 + 0.1)); r.rotation.x = s * pitch; r.castShadow = r.receiveShadow = true; sh.add(r); }
    const eave = new THREE.Vector3(x, 2.6 - 0.1 + 0.02, -1.5 + 1.5 + 0.28);
    const shelf = new F.SnowShelf({ edge: [eave.x, eave.y + 0.04, eave.z], yaw: 0, pitch: 28, w: 3.0, depth: 1.0, thick: 0.2, groundY: 0, start: at(15) + 0.15 }); R.add(shelf.obj);
    const ic = new F.Icicles({ edge: [eave.x, eave.y - 0.02, eave.z + 0.04], width: 3.6, count: 16, groundY: 0, breakAt: at(15) + 0.05, stagger: 0.3 }); R.add(ic.obj);
    ups.push((t, c) => { shelf.update(t, c); ic.update(t); }); }
  // 16 birds on a power line between two poles
  { const [x] = S(16); for (const dx of [-4, 4]) { phPart(R, "modular_electricity_poles", "pole", x + dx, 0, -2); }
    const a = new THREE.Vector3(x - 4, 5.6, -2), bb = new THREE.Vector3(x + 4, 5.6, -2), pts: THREE.Vector3[] = []; for (let i = 0; i <= 30; i++) { const s = i / 30; const p = a.clone().lerp(bb, s); p.y -= 0.35 * 4 * s * (1 - s); pts.push(p); }
    const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.009, 6), new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.6 })); w.castShadow = true; R.add(w);
    const fl = new F.BirdFlock({ a: [a.x, a.y, a.z], b: [bb.x, bb.y, bb.z], sag: 0.35, count: 10, burstAt: at(16) + 0.8, away: [0.4, 0.5, 1] }); R.add(fl.obj); ups.push((t) => fl.update(t)); }
  // 17 wind sway close: shrub + fir
  { const [x] = S(17); wall(x, -2.5); const a = ph(R, "shrub_02", x - 0.5, 0, 0, { s: 1.1 }); const b = ph(R, "fir_sapling", x + 0.8, 0, -0.5, { s: 1.3 }); const s1 = F.windSway(a, { amp: 0.15, flutter: 0.015 }), s2 = F.windSway(b, { amp: 0.18, flutter: 0.006 }); ups.push((t) => { s1.update(t); s2.update(t); }); }
  // 18 frost crawl across the lens over the street
  { const [x] = S(18); street(x); const fr = new F.FrostCrawl({ start: at(18) + 0.2, dur: 1.4, landAt: at(18) + 0.12 }); R.add(fr.obj); ups.push((t, c) => { if (t >= at(18) && t < at(19)) { fr.obj.visible = true; fr.update(t, c); } else fr.obj.visible = false; }); }
  // 19 night: figure breathing under a sodium lamp, flashlight on a crate pointing at an idling van with exhaust
  { const [x] = S(19); wall(x - 1, -4.5, 12, 4.5); ph(R, "street_lamp_02", x + 2.5, 0, -2.2); const lp = new THREE.PointLight("#ffb35c", 30, 14, 2); lp.position.set(x + 2.5, 4.6, -1.8); lp.castShadow = true; lp.shadow.mapSize.set(1024, 1024); R.add(lp);
    lp.userData.night = true;
    const c = standCard("dale", "", 0.42); c.position.set(x - 0.6, 0, 0.4); R.add(c);
    const br = F.breath([x - 0.58, 1.02, 0.52], [0.6, 0.05, 1], { period: 2.6, phase: at(19) - 0.4 }); br.setLight("#ffd8a8", "#3a4560", 1); R.add(br.obj);
    const { pipe, dir } = van(x + 1.5); const ex = F.exhaust(pipe, [dir.x, dir.y, dir.z]); ex.setLight("#ffcf9c", "#2e3850", 0.9); R.add(ex.obj);
    crate(x - 1.2, 1.0); const fl = F.flashlight({ intensity: 50 }); fl.position.set(x - 1.2, crateTop + 0.031, 1.0); fl.rotation.y = Math.PI * 0.82; addT(fl); fl.setVolume(1);
    ups.push((t, cam) => { br.update(t, cam); ex.update(t, cam); fl.update(t, cam); }); }
  return R;
}

// ---------------------------------------------------------------- shots
const C = (i: number, pos: V3, look: V3, fov = 40) => (): Cam => ({ pos: [pos[0] + S(i)[0], pos[1], pos[2]] as V3, look: [look[0] + S(i)[0], look[1], look[2]] as V3, fov });
const day = (i: number, key: string, cam: () => Cam, extra: Partial<ShotSpec> = {}): ShotSpec => ({ key, a: at(i), tod: "day", sunEl: 24, sunAz: 2.2, shadowR: 6, near: 0.02, cam, ...extra });
const SHOTS: ShotSpec[] = [
  day(0, "flashlight", C(0, [0.42, 0.62, 0.62], [-0.04, 0.38, 0.02], 34), { dof: 0.6 }),
  day(1, "coffee", C(1, [0.1, 0.5, 0.46], [0.01, 0.42, 0.02], 34), { dof: 0.5 }),
  day(2, "cash", C(2, [0.04, 0.72, 0.4], [0.03, 0.35, 0.02], 34)),
  day(3, "invoice", C(3, [0.0, 0.62, 0.22], [0.0, 0.345, 0.02], 34)),
  day(4, "evidence", C(4, [0.04, 0.78, 0.32], [0.0, 0.35, 0.0], 40)),
  day(5, "pumps", C(5, [0.1, 0.62, 2.1], [0, 0.3, 0], 36)),
  day(6, "spray", C(6, [0.5, 0.55, 0.85], [0.14, 0.36, 0.1], 34), { dof: 0.6 }),
  day(7, "detector", C(7, [1.6, 1.0, 2.0], [0.0, 0.35, 0.1], 40)),
  day(8, "valve", C(8, [0.06, 0.075, 0.09], [0.008, 0.035, 0], 30), { near: 0.005, dof: 0.8 }),
  day(9, "visor", C(9, [0.0, 0.62, 0.6], [0.0, 0.45, 0.0], 36)),
  day(10, "bubble", C(10, [0.0, 0.9, 1.9], [0, 0.85, 0], 40)),
  day(11, "snowpile", C(11, [0.0, 0.95, 2.6], [-0.1, 0.65, 0], 40)),
  day(12, "snowfall", C(12, [0.0, 1.6, 6.0], [0, 1.4, -2], 46), { shadowR: 14 }),
  day(13, "breath", C(13, [0.9, 1.15, 1.6], [0.05, 1.0, 0.1], 38)),
  day(14, "exhaust", C(14, [-6.5, 1.4, 3.0], [-2.2, 0.6, -1.5], 42), { shadowR: 12 }),
  day(15, "shelf", C(15, [3.2, 1.7, 7.0], [0, 1.4, -0.4], 44), { shadowR: 12 }),
  day(16, "birds", C(16, [1.0, 3.8, 4.0], [0, 5.3, -2], 40), { shadowR: 12 }),
  day(17, "sway", C(17, [0.2, 1.0, 3.0], [0.1, 0.7, 0], 40)),
  day(18, "frost", C(18, [0.0, 1.6, 6.0], [0, 1.4, -2], 46), { shadowR: 14 }),
  { key: "night", a: at(19), tod: "night", shadowR: 8, near: 0.02, cam: C(19, [-2.4, 1.5, 4.2], [0.2, 0.9, -0.5], 46) },
];
let sc: THREE.Scene | null = null;
function night(scene: THREE.Scene) {
  scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight, m = o as THREE.Mesh;
    if (h.isHemisphereLight) { h.color.set("#33456e"); h.groundColor.set("#141821"); h.intensity = 0.35; }
    if (d.isDirectionalLight) { d.color.set("#9fb4ff"); d.intensity = 0.35; }
    if (m.isMesh && (m.renderOrder === -20 || m.renderOrder === -10)) m.visible = false; });
  for (const o of scene.children) if (o.type === "Group" && o.children.length === 26) o.visible = false;
  scene.background = new THREE.Color("#0a1020"); scene.fog = new THREE.Fog("#0a1020", 18, 90); (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.06;
}
export const SETS: SetModule[] = [{ name: "fx", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => {
    if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; }
    const isNight = ctx.shot.tod === "night";
    if (isNight) night(sc); else { sc.background = null; sc.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.renderOrder === -20) m.visible = true; }); applyWinterLook(sc, ctx.cam.position); }
    R.traverse((o) => { if (o.userData.night) o.visible = isNight; });
    for (const u of ups) u(ctx.t, ctx.cam); } }; },
  shots: SHOTS }];
