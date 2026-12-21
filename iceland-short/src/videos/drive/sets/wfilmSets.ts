// The winter short: all 31 storyboard shots staged in the already-built winter sets.
//   TOWN  (Main Street + Ron's garage + bank sign + queue + cruiser): 1 3 4 6 7 8 9 12 13 22-27      TOWN_SP (spring): 29
//   HILL  (residential hill): 2 5      LOT (night lot + cruiser): 14-21      LAKE (dev_lake lake + boat/trailer pad): 10 11 28 30 31
// Shot n runs WSHOTS[n-1].a .. b; the camera always moves (mv = burst then creep, sm = even push, keys = beats).
// Hand rule: the hand reaches the object first, then the object moves only while held (hand follows an anchor on the object).
import * as THREE from "three";
import { getInputProps } from "remotion";
import { SetModule, ShotSpec, V3, Cam, Ctx, mv, sm, keys, ease, cl, lerp, lerp3 } from "../core";
import { WSHOTS } from "./winterShots";
import { applyWinterLook } from "./winter";
import { buildMainStreet, MainStreet } from "./wmain";
import { buildGarageFront, applyGarageEvening, resetGarageSky, GarageFront, GAR } from "./wgarageFront";
import { FY, phAt } from "./winterGarage";
import { preloadActor, createActor, Actor } from "./wactor";
import { preloadCruiser, makeCruiser, setCruiser, makeEvidenceBag } from "./wcruiser";
import { preloadRealCars, makeRealCar, poseRealCar, preloadDriver } from "../realcars";
import { creditCard, scrapeRig, peepholePath, frostGlass, tireGauge, bankSign, inflatedGlove, sandwichBoard, wallThermostat, wallClock, dialThermometer, snowPillow, lensFrost } from "./wprops";
import * as F from "./wfx";
import { buildResHill, resLook, ResHill, hY } from "./wres";
import { makeLotSet, LOT, lotCruiser, LotFrame } from "./wlot";
import { SETS as DEVLAKE } from "./dev_lake";
import * as DT from "./wdetail";
const D2 = { hash: F.wfxUtil.hash };
import { SW_Y, peekCm, snowMat as mainSnow } from "./wmain_util";
import { phMat } from "./winterTown";
import { snowMap } from "./wgarageFront";

const ws = (n: number) => WSHOTS[n - 1];
const A = (n: number) => ws(n).a, B = (n: number) => ws(n).b, D = (n: number) => B(n) - A(n);
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const heading = (from: V3 | THREE.Vector3, to: V3 | THREE.Vector3) => { const f = Array.isArray(from) ? from : [from.x, from.y, from.z], t = Array.isArray(to) ? to : [to.x, to.y, to.z]; return Math.atan2(t[0] - f[0], t[2] - f[2]); };
/** heading toward `to`, turned part of the way (w) toward the camera so the face reads (the Rick's Clips cheat: two people talk, both open to the lens) */
const cheat = (from: THREE.Vector3, to: THREE.Vector3, camP: THREE.Vector3, w: number) => { const a = heading(from, to), d = heading(from, camP) - a; return a + Math.atan2(Math.sin(d), Math.cos(d)) * w; };
let STOOLS: THREE.Object3D[] = [];
let SIGN_T = "9:00";
const SWAYS: { update(t: number): void }[] = [];
const saying = (n: number, t: number) => t >= ws(n).say[0] && t <= ws(n).say[1];   // lip flap while the narration of shot n plays
// the bright sunny look (user-approved): saturated blue sky + cumulus, warm key, cool blue shadows, punchy grade; detail untouched
// grade (reference look): rich colour, moderate contrast, low bloom so faces never blow out; contact occlusion tinted violet-blue so shadows read coloured, not black
const BRIGHT = { sat: 0.2, con: -0.1, bright: 0.0, vig: 0.05, bloom: 0.12, ao: 1.3, aoColor: "#2c2552", film: true };
const NIGHTG = { sat: 0.26, con: -0.08, bright: 0.02, vig: 0.07, bloom: 0.2, ao: 1.3, aoColor: "#1f2452", film: true };
let skyT: THREE.CanvasTexture | null = null; const cloudT: THREE.CanvasTexture[] = []; let cloudG: THREE.Group | null = null;
function skyGrad() { if (skyT) return skyT; const c = document.createElement("canvas"); c.width = 16; c.height = 512; const g = c.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#2a85e0"); gr.addColorStop(0.3, "#2f8fe6"); gr.addColorStop(0.48, "#8cc8f5"); gr.addColorStop(0.5, "#bfe2fa"); gr.addColorStop(0.62, "#dcecf8"); gr.addColorStop(1, "#f2f7fc"); g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  skyT = new THREE.CanvasTexture(c); skyT.colorSpace = THREE.SRGBColorSpace; skyT.mapping = THREE.EquirectangularReflectionMapping; return skyT; }
function cloudTex(seed: number) { const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!; let q = seed * 9301 + 49297; const r = () => ((q = (q * 9301 + 49297) % 233280) / 233280);
  const blobs: [number, number, number][] = []; for (let i = 0; i < 16; i++) { const k = i / 15, x = 90 + k * 330 + (r() - 0.5) * 40, rr = (46 + 40 * Math.sin(k * Math.PI)) * (0.7 + r() * 0.5); blobs.push([x, 170 - 50 * Math.sin(k * Math.PI) * (0.6 + r() * 0.6) + r() * 14, rr]); }
  for (const [x, y, rr] of blobs) { const gr = g.createRadialGradient(x, y + rr * 0.35, rr * 0.1, x, y, rr); gr.addColorStop(0, "rgba(176,205,238,0.95)"); gr.addColorStop(1, "rgba(176,205,238,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  for (const [x, y, rr] of blobs) { const gr = g.createRadialGradient(x - rr * 0.1, y - rr * 0.28, rr * 0.05, x, y - rr * 0.1, rr * 0.9); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.65, "rgba(255,255,255,0.92)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y - rr * 0.08, rr * 0.92, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
/** bright sunny sky: deep blue gradient dome + environment, puffy cumulus sprites around the camera, warm key, lifted cool fill, blue haze. Call after applyWinterLook. */
export function brightLook(scene: THREE.Scene, p: THREE.Vector3, t = 0) {
  const sky = skyGrad();
  for (const o of scene.children) { const m = o as THREE.Mesh; if (m.isMesh && m.renderOrder === -20) { const mm = m.material as THREE.MeshBasicMaterial; if (mm.map !== sky) { mm.map = sky; mm.needsUpdate = true; } mm.color.set("#ffffff"); } }
  scene.environment = sky; (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.95;
  { let sun: THREE.DirectionalLight | null = null; scene.traverse((o) => { const d = o as THREE.DirectionalLight; if (d.isDirectionalLight && d.castShadow && !sun) sun = d; });
    let bo = scene.userData.bounce as THREE.DirectionalLight | undefined; if (!bo) { bo = new THREE.DirectionalLight("#cbc3ec", 0); bo.castShadow = false; scene.add(bo, bo.target); scene.userData.bounce = bo; }
    const sd = sun ? (sun as THREE.DirectionalLight).position.clone().sub((sun as THREE.DirectionalLight).target.position).setY(0).normalize() : v3(1, 0, 0);
    bo.target.position.copy(p); bo.position.copy(p).addScaledVector(sd, -10).add(v3(0, 3, 0)); bo.intensity = 0.95; }   // ground/wall bounce from the far side of the sun
  scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight;
    if (h.isHemisphereLight) { h.color.set("#b4cffc"); h.groundColor.set("#c9bce8"); h.intensity = 1.85; }   // cool blue sky fill + violet bounce: shadows go blue-purple, never black
    if (d.isDirectionalLight) { d.color.set("#ffe3bc"); d.intensity = 4.0; if (d.shadow) { d.shadow.radius = 3; d.shadow.bias = -0.0003; } } });   // warm, strong, directional sun with defined shadow edges
  satin(scene);
  scene.fog = new THREE.Fog("#c9d7e8", 18, 260);   // aerial haze: the far street softens and recedes, characters in front stay crisp
  if (!cloudG) { cloudG = new THREE.Group(); cloudG.userData.noInk = true; for (let i = 0; i < 4; i++) cloudT.push(cloudTex(i + 3));
    for (let i = 0; i < 16; i++) { const az = (i / 16) * Math.PI * 2 + (i % 3) * 0.2, el = 0.12 + 0.3 * ((i * 7) % 5) / 5, R = 1500, sw = 700 + 320 * ((i * 5) % 4);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT[i % 4], fog: false, depthWrite: false, transparent: true, opacity: 0.97 })); sp.scale.set(sw, sw / 2, 1);
      sp.position.set(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R); sp.renderOrder = -15; sp.userData.noInk = true; cloudG.add(sp); } }
  if (cloudG.parent !== scene) scene.add(cloudG); cloudG.position.copy(p); cloudG.rotation.y = t * 0.004;   // clouds drift slowly across the sky in every shot
}
const GRADE = BRIGHT;
const MOUTH: THREE.Vector3[] = Array.from({ length: 6 }, () => new THREE.Vector3(0, 1.5, 0));
const makeSnow = () => new F.SnowFall({ count: 5000, box: [26, 13, 26], wind: [0.5, 0, 0.15], opacity: 0.8, size: [0.004, 0.011], sway: 0.2 });
/** stylized, matte rendering (visual refinement only, no geometry touched): every set material goes soft and matte, metals turn satin,
 *  car clear-coats and sky reflections are tamed, so the world reads as polished painted 3D instead of glossy realism. Characters are left as drawn.
 *  Glass, water and other transparent / mirror-like surfaces keep their finish. Once per material. */
/** hand-painted look for photo textures (Poly Haven / model maps, not drawn canvases with text): the photo grain is
 *  softened toward its broad colour shapes (a blurrier mip blended with a little of the full detail), colour is a touch
 *  richer, and the normal-map relief is flattened so surfaces read painted rather than scanned. Geometry is untouched. */
function paint(x: THREE.MeshStandardMaterial) {
  x.userData.painted = true;
  const img = x.map?.image as { width?: number } | undefined, canvas = !!x.map && ((x.map as THREE.CanvasTexture).isCanvasTexture || (typeof HTMLCanvasElement !== "undefined" && img instanceof HTMLCanvasElement));
  if (x.normalMap && !canvas) x.normalScale.multiplyScalar(0.3);   // flat painted relief: no pitted / porous micro detail
  if (!x.map || canvas || (img?.width ?? 0) < 512) return;
  const prev = x.onBeforeCompile, prevKey = x.customProgramCacheKey.bind(x);
  x.onBeforeCompile = (sh, r) => { prev.call(x, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#ifdef USE_MAP
      vec4 tFine = texture2D( map, vMapUv ); vec3 tSoft = texture2D( map, vMapUv, 1.7 ).rgb;
      vec3 pc = mix( tSoft, tFine.rgb, 0.3 ); float pl = dot( pc, vec3( 0.299, 0.587, 0.114 ) ); pc = max( mix( vec3( pl ), pc, 1.12 ), 0.0 );
      diffuseColor *= vec4( pc, tFine.a );
    #endif`); };
  x.customProgramCacheKey = () => prevKey() + "|painted"; x.needsUpdate = true;
}
function satin(root: THREE.Object3D) {
  if (root.userData.satinDone) return; root.userData.satinDone = true;
  const walk = (o: THREE.Object3D) => { if (o instanceof Actor) return; const m = o as THREE.Mesh;
    if (m.isMesh) for (const x of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshPhysicalMaterial[]) {
      if (x && x.isMeshStandardMaterial && !x.userData.painted) paint(x);
      if (!x || !x.isMeshStandardMaterial || x.userData.matte || x.transparent || (x.transmission ?? 0) > 0) continue; x.userData.matte = true;
      if (x.roughness >= 0.85) x.envMapIntensity = Math.min(x.envMapIntensity ?? 1, 0.38);   // snow, plaster, asphalt: no metallic sheen
      const metal = x.metalness > 0.5; x.roughness = Math.max(x.roughness, metal ? 0.5 : 0.62); x.metalness = Math.min(x.metalness * 0.5, 0.4);
      if (x.roughness >= 0.8 && x.color.r + x.color.g + x.color.b > 2.55) x.color.multiplyScalar(0.84);   // snow and white plaster: off pure white so they never clip x.envMapIntensity = Math.min(x.envMapIntensity ?? 1, metal ? 0.8 : 0.6);
      if (x.isMeshPhysicalMaterial) { x.clearcoat *= 0.3; x.clearcoatRoughness = Math.max(x.clearcoatRoughness, 0.35); x.sheen = 0; }
      x.needsUpdate = true; }
    for (const c of o.children) walk(c); };
  walk(root);
}
// subtle cel shading on every lit surface: the light-to-shadow turn gets a soft painted step instead of a long photographic gradient
THREE.ShaderChunk.lights_physical_pars_fragment = THREE.ShaderChunk.lights_physical_pars_fragment.replace("vec3 irradiance = dotNL * directLight.color;",
  "float celNL = mix( dotNL, smoothstep( 0.02, 0.34, dotNL ), 0.45 );\n\tvec3 irradiance = celNL * directLight.color;");
const sceneOf = (o: THREE.Object3D) => { while (o.parent) o = o.parent; return o as THREE.Scene; };
/** wrap a set: grade, optional bright sky, falling snow on the listed shot keys */
const bright = (m: SetModule, o: { sky?: boolean; snow?: string[]; grade?: SetModule["grade"] }): SetModule => ({ ...m, grade: o.grade ?? BRIGHT, build: (root) => { const inst = m.build(root); const sn = makeSnow(); inst.root.add(sn.obj);
  return { ...inst, update: (ctx) => { inst.update?.(ctx); satin(inst.root); if (o.sky) brightLook(sceneOf(inst.root), ctx.cam.position, ctx.t); const on = !!o.snow?.includes(ctx.shot.key); sn.obj.visible = on; if (on) sn.update(ctx.t, ctx.cam); } }; } });

const FACES = ["rest", "blink", "talk", "m_happy", "m_shock", "m_angry", "m_angry_talk", "m_worried", "m_smirk", "m_smirk_talk", "m_squint", "m_baffled", "m_wink"];
preloadCruiser(); preloadRealCars();
preloadActor("ron", FACES); preloadActor("dale", FACES); preloadActor("earl", FACES);
for (const w of ["gus", "mort", "bud", "stan", "vic"]) preloadActor(w, ["rest", "blink", "m_happy", "m_shock", "m_angry", "m_worried", "talk"]);
for (const w of ["earl", "benny", "frank", "hank", "lou"]) preloadDriver(w);

// ---- float check: the bottom of an object's world box vs the surface it rests on
const warned = new Set<string>();
const visChain = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** world-box bottom of an object, ignoring invisible parts and helper meshes (userData.noFloat: spotlight beam cones, glows) */
function lowestY(o: THREE.Object3D) { o.updateWorldMatrix(true, true); let y = Infinity; const b = new THREE.Box3();
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh || m.userData.noFloat || !visChain(m)) return; b.setFromObject(m); if (isFinite(b.min.y)) y = Math.min(y, b.min.y); }); return y; }
/** put an object's lowest point exactly on a support height (props that rest on snow / a stand) */
function restOn(o: THREE.Object3D, support: number) { const y = lowestY(o); if (isFinite(y)) { o.position.y += support - y; o.updateMatrixWorld(true); } }
function floatChk(shot: string, name: string, o: THREE.Object3D | null | undefined, support: number) {
  if (!o || !o.visible) return; const y = lowestY(o); if (!isFinite(y)) return;
  const d = y - support, k = shot + name; if ((d > 0.02 || d < -0.03) && !warned.has(k)) { warned.add(k); console.warn(`FLOAT shot ${shot} ${name} ${d >= 0 ? "+" : ""}${d.toFixed(2)}m`); }
}

// ------------------------------------------------------------------------------------------------ shared pieces
const AMBER = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = "#1a1408"; g.beginPath(); g.roundRect(8, 8, 240, 240, 36); g.fill(); g.strokeStyle = "#ffb000"; g.lineWidth = 16; g.beginPath(); g.arc(128, 132, 70, Math.PI * 0.62, Math.PI * 2.38); g.stroke();
  g.fillStyle = "#ffb000"; g.fillRect(118, 90, 20, 56); g.beginPath(); g.arc(128, 170, 11, 0, 7); g.fill(); g.lineWidth = 12; g.beginPath(); g.moveTo(56, 196); g.lineTo(200, 196); g.stroke();
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
/** flat amber tire-icon card that billboards to the camera above a roof (the storyboard's #3 card) */
function iconCard(size = 0.9) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: AMBER(), transparent: true, toneMapped: false })); m.userData.noInk = true; m.visible = false; m.renderOrder = 20; return m; }

type TownRefs = { ms: MainStreet; G: GarageFront; ron: Actor; dale: Actor; earl: Actor; extras: Actor[]; cruiser: THREE.Group; cars: THREE.Group[]; icons: THREE.Mesh[]; sign: ReturnType<typeof bankSign>;
  board: ReturnType<typeof sandwichBoard>; boardEdge: THREE.Object3D; glove: ReturnType<typeof inflatedGlove>; gauge: THREE.Group; card: THREE.Group; fg: ReturnType<typeof frostGlass>; rig: ReturnType<typeof scrapeRig>; pane: THREE.Group;
  thermo: THREE.Group; clock: THREE.Group; therm: THREE.Group; cup: F.Coffee; bubble: F.Bubble; bag: THREE.Object3D; wheel: THREE.Object3D; lens: ReturnType<typeof lensFrost>; cash: THREE.Object3D;
  det: TownDetail; chuck: F.AirChuck; shelf: F.SnowShelf; icicles: F.Icicles; birds: F.BirdFlock; visor: F.Visor; fx: THREE.Group; pil: THREE.Object3D; snow: F.SnowFall; breaths: ReturnType<typeof F.breath>[] };
type TownDetail = { root: THREE.Group; group: THREE.Group; grass: THREE.Group; feet: DT.Footprints; smoke: DT.ChimneySmoke | null; shov: DT.Shoveller; ice: DT.GutterIce | null; parked: THREE.Group[]; spring: SpringState };
type SpringState = { ready: boolean; on: boolean; ground: { m: THREE.Mesh; mat: THREE.Material }[]; hide: { o: THREE.Object3D; vis: boolean }[]; wet: { m: THREE.MeshStandardMaterial; rough: number; color: THREE.Color; env: number }[]; grass: THREE.Material | null };
let TW: TownRefs | null = null;
const QZ = [-8, -14, -20, -26, -31], QX = 2.3;   // the queue: cars at x = 2.3 heading -z toward Ron's garage

/** an Object3D to hold: child of `p`, x axis along the grip axis (rz = PI/2 -> the prop's local y) */
const anchor = (p: THREE.Object3D, pos: V3, rz = Math.PI / 2, ry = 0) => { const o = new THREE.Object3D(); o.position.set(...pos); o.rotation.set(0, ry, rz); p.add(o); return o; };
const MUG = (t: TownRefs) => ((t.cup.userData.holdA as THREE.Object3D) ??= anchor(t.cup, [0, 0.045, 0]));
const GA = (g: THREE.Group) => ((g.userData.holdA as THREE.Object3D) ??= anchor(g, [0, -0.01, 0]));

/** the quiet exterior details: prints + tracks, parked frosted cars, chimney smoke, a neighbour shovelling, gutter icicles (wdetail.ts) */
function buildTownDetail(root: THREE.Group, R: THREE.Group, ms: MainStreet, G: GarageFront): TownDetail {
  const group = new THREE.Group(); R.add(group);
  const [bz1, bz2] = G.bays, onApron = (x: number, z: number) => x > 5.18 && z < -30.2 && z > -49.8;
  const gnd: DT.GroundFn = (x, z) => { const sy = G.snowY(x, z); if (sy != null) return sy; const ax = Math.abs(x); return ax > 5.4 && ax < 8.85 && !onApron(x, z) ? SW_Y + 0.004 : null; };
  const shoulder: DT.GroundFn = (x) => (Math.abs(x) > 4.25 && Math.abs(x) < 5.0 ? 0.03 : null);
  const feet = new DT.Footprints(gnd); group.add(feet.obj);
  feet.setOld([[[-7.6, -6], [-7.3, -20], [-7.55, -34], [-7.2, -52]], [[-6.3, -50], [-6.9, -31], [-6.5, -12]], [[6.6, -3], [7.3, -14], [6.9, -28]], [[8.0, -25], [7.2, -9]],
    [[5.4, bz2 - 5.4], [7.0, bz2 - 4.2], [9.2, bz2 - 3.5]], [[9.4, bz2 + 1.6], [7.5, bz2 + 2.4], [5.5, bz2 + 2.7]], [[5.5, bz1 - 1.0], [7.2, bz1 - 0.2], [9.3, bz1 + 0.3]], [[6.0, bz2 - 1.2], [8.0, bz2 - 1.9], [9.2, bz2 - 1.6]]]);
  for (const bz of [bz1, bz2]) for (const off of [-0.78, 0.78]) { const pts: [number, number][] = []; for (let x = 5.2; x <= 9.45; x += 0.3) { const k = (x - 5.2) / 4.25; pts.push([x, bz + off + 2.2 * (1 - k) * (1 - k)]); }
    const m = DT.tyreTrack(pts, (x, z) => G.snowY(x, z), 0.2, 0.5); if (m) group.add(m); }
  for (const sd of [-1, 1]) { const pts: [number, number][] = []; for (let z = 6; z > -34; z -= 0.8) pts.push([sd * (4.55 + 0.08 * Math.sin(z * 0.3)), z]); const m = DT.tyreTrack(pts, shoulder, 0.22, 0.55); if (m) group.add(m); }
  // parked, uncleared cars along the kerbs further down the street
  const parked: THREE.Group[] = [], sn = F.snowMat();
  ([["teslamodel3", "#2c6aa8", -3.95, -47.5, 1], ["teslamodel3", "#d8d8d4", -3.95, -53.0, 1], ["mercedesbenzsprinter", "#6b7075", -3.95, -60.5, 1], ["teslamodel3", "#3f7a4b", 3.95, -60.0, -1], ["teslamodel3", "#b3262e", 3.95, -66.0, -1]] as ["teslamodel3" | "mercedesbenzsprinter", string, number, number, number][])
    .forEach(([kind, col, x, z, dir]) => { const c = DT.parkedCar(kind, col, sn); c.position.set(x, 0, z); c.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; group.add(c); parked.push(c); });
  // chimneys on the rooftops of the street buildings: a small brick stack with a snow cap each (the shops have none of their own), smoke curls from the tops
  const tops: THREE.Vector3[] = [], brickM = phMat("red_brick_03", 1.0), capM = F.snowMat();
  [...ms.buildings].filter((b) => b.z < 20 && b.z > -85 && b.w > 3.5).sort((a, b) => Math.hypot(a.z + 28, a.side > 0 ? 6 : 0) - Math.hypot(b.z + 28, b.side > 0 ? 6 : 0)).slice(0, 12).forEach((b, i) => {
    const x = b.side * (11.4 + 0.5 * (i % 3)), z = b.z + b.w * (0.18 * ((i % 3) - 1)), y0 = SW_Y + b.h - 0.2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.4, 1.0), brickM); st.position.set(x, y0 + 1.2, z); st.castShadow = true; group.add(st);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 1.15), capM); cap.position.set(x, y0 + 2.46, z); group.add(cap); tops.push(v3(x, y0 + 2.6, z)); });
  console.warn("DETAIL chimneys", tops.length); const smoke = tops.length ? new DT.ChimneySmoke(tops) : null; if (smoke) group.add(smoke.obj);
  const shov = new DT.Shoveller(v3(-7.1, SW_Y + 0.006, -33), Math.PI); group.add(shov.obj);
  // gutter icicles on the cornices facing the road
  const rows: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  for (const b of ms.buildings) if (b.z < 30 && b.z > -110 && b.w > 3) rows.push({ a: v3(b.side * 8.9, SW_Y + b.h - 0.3, b.z + b.w / 2 - 0.6), b: v3(b.side * 8.9, SW_Y + b.h - 0.3, b.z - b.w / 2 + 0.6) });
  const ice = rows.length ? new DT.GutterIce(rows, 3) : null; if (ice) group.add(ice.obj);
  // spring (shot 29 only): grass tufts at wall bases, kerbs and in the pavement cracks
  const grass = new THREE.Group(); R.add(grass); { const pts: [number, number, number, number][] = []; const h = D2.hash; let i = 0;
    for (const sd of [-1, 1]) for (let z = 18; z > -100; z -= 0.55) { i++; if (h(i, 1, 2) < 0.35) continue; pts.push([sd * (8.72 + 0.22 * h(i, 2, 2)), SW_Y, z + h(i, 3, 2) * 0.3, 1.1 + 1.2 * h(i, 4, 2)]); }
    for (const sd of [-1, 1]) for (let z = 18; z > -100; z -= 0.7) { i++; if (h(i, 5, 2) < 0.45) continue; pts.push([sd * (5.28 + 0.1 * h(i, 6, 2)), SW_Y, z, 0.8 + 0.9 * h(i, 7, 2)]); }
    for (let k = 0; k < 420; k++) { i++; const x = (h(k, 8, 3) < 0.5 ? -1 : 1) * (5.6 + 3.0 * h(k, 9, 3)), z = 15 - 110 * h(k, 10, 3); if (x > 5.18 && z < -30.2 && z > -49.8) continue; pts.push([x, SW_Y, z, 0.5 + 0.5 * h(k, 11, 3)]); }
    for (let z = -30.4; z > -49.6; z -= 0.5) { i++; pts.push([5.2 + 0.12 * h(i, 12, 4), G.snowY(5.3, z) ?? 0.1, z, 0.9 + 0.8 * h(i, 13, 4)]); if (h(i, 14, 4) < 0.3) pts.push([5.5 + 0.9 * h(i, 15, 4), G.snowY(5.8, z) ?? 0.1, z + 0.2, 0.6]); }
    const gt = DT.grassTufts(pts, 5); grass.add(gt); } grass.visible = false;
  return { root, group, grass, feet, smoke, shov, ice, parked, spring: { ready: false, on: false, ground: [], hide: [], wet: [], grass: null } };
}

/** Shot 29 is spring: the winter town is reused, only its materials change (no second set). Snow on the ground becomes grass, the snow decals,
 *  banks, roof caps and the apron's snow sheet are hidden, the asphalt goes wet. Idempotent; call every frame with the wanted state. */
function springSet(r: TownRefs, root: THREE.Object3D, on: boolean) {
  const S = r.det.spring; if (!S.ready) { S.ready = true;
    const imgs = new Set<unknown>([mainSnow().map?.image, (F.snowMat() as THREE.MeshStandardMaterial).map?.image, snowMap("snow_02.jpg", 1, true).image].filter(Boolean));
    const hideM = new Set<THREE.Material>(); for (const k of ["bankM", "iceG", "saltG", "grit"]) { const m = peekCm(k); if (m) hideM.add(m); }
    for (let v = 0; v < 5; v++) for (const res of [1024, 2048]) { const m = peekCm("slushM" + v + res + false); if (m) hideM.add(m); }
    for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) { const m = peekCm("walkM" + k + sd); if (m) hideM.add(m); }
    S.grass = phMat("sparse_grass", 1, { rough: 0.95, rx: 1, ry: 1, color: "#9fd060" });
    const wm = peekCm("asphfalse") as THREE.MeshStandardMaterial | undefined; if (wm) S.wet.push({ m: wm, rough: wm.roughness, color: wm.color.clone(), env: wm.envMapIntensity });
    root.updateMatrixWorld(true); const box = new THREE.Box3();
    root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material)) return; let p: THREE.Object3D | null = o; while (p) { if (p === r.det.group || p === r.fx || p === r.snow.obj) return; p = p.parent; }
      const mt = m.material as THREE.MeshStandardMaterial;
      if (hideM.has(mt)) { S.hide.push({ o, vis: o.visible }); return; }
      if (mt.map && imgs.has(mt.map.image)) { box.setFromObject(m); if (mt.vertexColors || box.max.y > 0.7) S.hide.push({ o, vis: o.visible }); else S.ground.push({ m, mat: mt }); } });
    console.warn("SPRING swap ground", S.ground.length, "hide", S.hide.length, "wet", S.wet.length);
  }
  if (S.on === on) return; S.on = on;
  r.ms.street.trees.winter.forEach((o) => { o.visible = !on; }); r.ms.street.trees.spring.forEach((o) => { o.visible = on; });
  for (const g of S.ground) g.m.material = on ? S.grass! : g.mat;
  for (const h of S.hide) h.o.visible = on ? false : h.vis;
  for (const w of S.wet) { w.m.roughness = on ? 0.16 : w.rough; w.m.color.copy(w.color).multiplyScalar(on ? 0.62 : 1); w.m.envMapIntensity = on ? 1.5 : w.env; }
}

function buildTown(root: THREE.Group, spring: boolean): TownRefs {
  const ms = buildMainStreet(root, { spring }); const R = new THREE.Group(); root.add(R);
  // the street trees move in the wind in every shot (subtle: bare winter branches, blossom in spring), never frozen behind the dialogue
  { const tr = (ms as unknown as { street?: { trees?: { winter: THREE.Object3D[]; spring: THREE.Object3D[] } } }).street?.trees; if (tr) for (const o of [...tr.winter, ...tr.spring]) SWAYS.push(F.windSway(o, { amp: 0.05, freq: 1.1, flutter: 0.004, gust: 0.4 })); }
  const SK = ((getInputProps() as { skip?: string }).skip ?? "").split(",");
  const G = buildGarageFront(R, { interior: !SK.includes("int") });
  if (G.interior) { G.interior.setLift(0, 1.45, true); G.interior.setLift(1, FY, false); }
  if (G.interior) { const lifted = makeRealCar("teslamodel3", { color: "#1f4fa8", driver: false }); const L0 = G.interior.lift[0]; lifted.position.set(L0[0], L0[1], L0[2]); lifted.userData.noDriver = true; R.add(lifted); }
  const ron = createActor("ron"), dale = createActor("dale"), earl = createActor("earl"), extras = ["gus", "mort", "bud"].map((w) => createActor(w));
  for (const a of [ron, dale, earl, ...extras]) R.add(a);
  const cruiser = makeCruiser({ driver: false, visorDown: false }); R.add(cruiser); (cruiser.userData.seatAnchor as THREE.Object3D).add(makeEvidenceBag());
  const cols = ["#b3262e", "#2c6aa8", "#d8d8d4", "#3f7a4b", "#e0a21a"], who = ["earl", "benny", "frank", "hank", "lou"], cars: THREE.Group[] = [], icons: THREE.Mesh[] = [];
  QZ.forEach((z, i) => { const c = makeRealCar("teslamodel3", { color: cols[i], driver: { who: who[i], face: "" } }); c.position.set(QX, 0, z); c.rotation.y = Math.PI / 2; R.add(c); cars.push(c);
    const ic = iconCard(); R.add(ic); icons.push(ic); });
  const sign = bankSign({ mount: "wall" }); { const show0 = sign.show; sign.show = (v) => { SIGN_T = v.time; return show0(v); }; }   // remember the story time for the clocks ms.bankSignMount.add(sign.group); console.warn("BANKSIGN", JSON.stringify(ms.BANK_SIGN));
  const board = sandwichBoard(); R.add(board);
  const box = new THREE.Box3().setFromObject(board); const topY = box.max.y - board.position.y;
  const boardEdge = new THREE.Object3D(); boardEdge.position.set(0.3, topY, 0); (board.children[0] ?? board).add(boardEdge);   // a point on the top edge, rides the flip
  const glove = inflatedGlove(); R.add(glove);
  const gauge = tireGauge(); gauge.userData.setValue(26); R.add(gauge);
  const card = creditCard(); R.add(card);
  const pane = new THREE.Group(); R.add(pane);
  const fg = frostGlass({ w: 1.3, h: 0.75, maskRect: { x: 0.35, y: 0.15, w: 0.6, h: 0.45 }, maskRes: 1024, segs: 420 }); fg.group.position.set(-0.65, 0, 0); fg.group.rotation.x = -0.55; pane.add(fg.group);
  const rig = scrapeRig(fg, card, peepholePath({ x: 0.65, y: 0.37, ang: Math.PI / 2, L: 0.2, n: 3, step: 0.045, t0: 0.0, dur: 0.42 }), { t0: 0, t1: 1.3 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: "#20252b", roughness: 0.5 })); frame.position.set(0, -0.02, 0); pane.add(frame);
  const thermo = wallThermostat(), clock = wallClock(); R.add(thermo, clock);
  const pil = snowPillow(1.4, 0.12, 1.0, 5); R.add(pil); const therm = dialThermometer(); R.add(therm);
  const chuck = F.airChuck(); R.add(chuck); const cup = F.coffeeCup({ kind: "mug" }); R.add(cup); const bubble = F.thoughtBubble(); R.add(bubble); const bag = F.evidenceBag({ item: "GAUGE" }); R.add(bag);
  const wheel = new THREE.Group(); R.add(wheel);
  { // the sealed spare wheel for the 1-hour test: tyre, steel rim, hub, five nuts, valve stem (local z = the outer face)
    const hubM = new THREE.MeshStandardMaterial({ color: "#6d7177", metalness: 0.9, roughness: 0.35 });
    { // detailed winter tyre (axis = local z): lathe carcass with rounded shoulders and a sidewall bulge, raised V (chevron) tread
      // blocks with wide, well-spaced grooves and a centre channel, moulded sidewall lettering; no sipes, pores or dense micro pattern
      const rub = new THREE.MeshStandardMaterial({ color: "#232326", roughness: 0.9 }), blk = new THREE.MeshStandardMaterial({ color: "#2a2a2e", roughness: 0.88 });
      const prof = [[0.19, -0.1], [0.24, -0.104], [0.29, -0.108], [0.335, -0.1], [0.356, -0.088], [0.362, -0.07], [0.362, 0.07], [0.356, 0.088], [0.335, 0.1], [0.29, 0.108], [0.24, 0.104], [0.19, 0.1]].map(([r, y]) => new THREE.Vector2(r, y));
      wheel.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 96).rotateX(Math.PI / 2), rub));
      const N = 22; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2;
        for (const sz of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.062, 0.066), blk);   // one arm of the V: radial x tangential x axial
          const piv = new THREE.Group(); piv.rotation.z = a; wheel.add(piv); b.position.set(0.368, 0, sz * 0.04); b.rotation.x = sz * 0.5; piv.add(b); } }
      const lt = new THREE.CanvasTexture((() => { const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d")!; g.clearRect(0, 0, 1024, 1024);
        g.fillStyle = "rgba(70,70,76,0.95)"; g.font = "800 46px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        const arc = (txt: string, a0: number) => { const R = 412, step = 0.072; [...txt].forEach((ch, j) => { const a = a0 + (j - txt.length / 2) * step; g.save(); g.translate(512 + Math.cos(a) * R, 512 + Math.sin(a) * R); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); }); };
        arc("NORTHPEAK WINTER GRIP", -Math.PI / 2); arc("225/45 R17  M+S", Math.PI / 2 + Math.PI); g.lineWidth = 6; g.strokeStyle = "rgba(60,60,66,0.9)"; g.beginPath(); g.arc(512, 512, 470, 0, Math.PI * 2); g.stroke(); return c; })());
      lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
      const side = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.345, 96), new THREE.MeshStandardMaterial({ map: lt, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); side.position.z = 0.1085; wheel.add(side);
      // steel rim face: lip ring, five broad spokes, dished centre
      const steelM = new THREE.MeshStandardMaterial({ color: "#aeb3b9", metalness: 0.6, roughness: 0.45 });
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.012, 10, 64), steelM); lip.position.z = 0.088; wheel.add(lip);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.31, sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.014), steelM); sp.position.set(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.084); sp.rotation.z = a; wheel.add(sp); }
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.02, 40).rotateX(Math.PI / 2), steelM); dish.position.z = 0.09; wheel.add(dish); }
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.17, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#b9bdc2", metalness: 0.85, roughness: 0.3 })));
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 24).rotateX(Math.PI / 2), hubM));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, nut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.215, 10).rotateX(Math.PI / 2), hubM); nut.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0); wheel.add(nut); }
    const vs = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.8 })); vs.position.set(0, -0.17, 0.1); wheel.add(vs);
    const vp = new THREE.Object3D(); vp.position.set(0, -0.17, 0.13); wheel.add(vp); wheel.userData.valve = vp;
    wheel.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } }); }
  { // the outdoor dial thermometer stands on a heavy cast base, not a bare spike
    const bm = new THREE.MeshStandardMaterial({ color: "#2e3134", metalness: 0.6, roughness: 0.5 });
    // a short folding tripod: three splayed legs from a collar on the stem, rubber feet on the ground
    const top = v3(0, 0.42, -0.03), collar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 16), bm); collar.position.copy(top); therm.add(collar); collar.castShadow = true;
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, foot = v3(Math.cos(a) * 0.3, -0.075, -0.03 + Math.sin(a) * 0.3), d = foot.clone().sub(top), L = d.length();
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, L, 10), bm); leg.position.copy(top).addScaledVector(d, 0.5); leg.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); leg.castShadow = true; therm.add(leg);
      const ft = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.9 })); ft.position.copy(foot).add(v3(0, 0.01, 0)); ft.castShadow = true; therm.add(ft); } }
  STOOLS = [0, 1].map(() => { const st = phAt(R, "metal_stool_01", 0, 0, 0, { h: 0.5 }); st.visible = false; return st; }); const lens = lensFrost(); R.add(lens.mesh); lens.mesh.visible = false;
  const cash = F.cashFan(4, 0.8); R.add(cash);
  const fx = new THREE.Group(); R.add(fx); const snow = makeSnow(); R.add(snow.obj);
  const breaths = [ron, dale, earl, ...extras].map((a, i) => { const b = F.breath(() => MOUTH[i], () => v3(Math.sin(a.pose.heading ?? 0), 0.06, Math.cos(a.pose.heading ?? 0)), { period: 1.7 + 0.25 * i, phase: i * 0.7, alpha: 0.42, size: [0.025, 0.17], shade: "#9db4d6", life: 1.5 }); R.add(b.obj); return b; });
  const shelf = new F.SnowShelf({ edge: [-9.2, 5.6, -36], yaw: Math.PI / 2, pitch: 0, w: 5, depth: 1.0, thick: 0.2, groundY: 0.12, start: A(4) + 0.1 }); fx.add(shelf.obj);
  const icicles = new F.Icicles({ edge: [-8.4, 3.9, -41.5], yaw: Math.PI / 2, width: 3, count: 12, groundY: 0.12, breakAt: A(4) + 0.05, stagger: 0.2 }); fx.add(icicles.obj);
  const birds = new F.BirdFlock({ a: [-4, 8, -22], b: [4, 8, -22], sag: 0.3, count: 8, burstAt: A(4) + 0.1, away: [0.4, 0.5, 1] }); fx.add(birds.obj);
  const visor = F.visorPhotos({ pinAt: A(13) + 2.4 }); R.add(visor);
  for (const o of [glove, board, gauge, card, pane, thermo, clock, therm, cup, bubble, bag, wheel, cash, pil, fx, visor, chuck]) o.visible = false;
  const det = buildTownDetail(root, R, ms, G);
  return { det, chuck, ms, G, ron, dale, earl, extras, cruiser, cars, icons, sign, board, boardEdge, glove, gauge, card, fg, rig, pane, thermo, clock, therm, cup, bubble, bag, wheel, lens, cash, shelf, icicles, birds, visor, fx, pil, snow, breaths };
}

// ------------------------------------------------------------------------------------------------ seat helper
const SEAT = { x: 0.1, y: 0.56, z: -0.37, floor: 0.31 };
/** cartoon heads are tall: an actor shrinks to this while seated so the hat clears the cruiser roof */
const CAR_S = 0.76;
const carPt = (car: THREE.Group, x: number, y: number, z: number) => car.localToWorld(v3(x, y, z));
/** seat an actor behind the wheel of a cruiser, both hands on the rim; look = world point to look at */
function seatIn(a: Actor, car: THREE.Group, face: string, look: THREE.Vector3 | undefined, o: { talk?: boolean; hands?: boolean } = {}) {
  car.updateMatrixWorld(true); a.position.copy(carPt(car, SEAT.x, SEAT.floor, SEAT.z)); a.scale.setScalar(CAR_S);
  const fwd = Math.atan2(carPt(car, 1, 0, 0).x - car.position.x, carPt(car, 1, 0, 0).z - car.position.z);
  const sw = car.userData.steerSpin as THREE.Object3D | undefined; sw?.updateWorldMatrix(true, false);
  const rim = (an: number) => sw ? sw.localToWorld(v3(Math.cos(an) * 0.19, Math.sin(an) * 0.19, 0)) : carPt(car, 0.62, 0.9, -0.37);
  const up = carPt(car, 0, 1, 0).sub(carPt(car, 0, 0, 0));
  a.pose = { heading: fwd, legs: "sit", sit: { height: (SEAT.y - SEAT.floor) / CAR_S }, face, talk: o.talk, lookAt: look,
    ...(o.hands === false ? {} : { right: { at: rim(Math.PI * 0.8), hand: { grip: 0.013 }, aim: up }, left: { at: rim(Math.PI * 0.2), hand: { grip: 0.013 }, aim: up } }) };
}

const sunFor = (pos: V3, look: V3, w = 0.94) => w - Math.atan2(look[0] - pos[0], look[2] - pos[2]);
const mkShot = (key: string, n: number, cam: ShotSpec["cam"], extra: Partial<ShotSpec> = {}, w = 0.94): ShotSpec => { const c = cam(0.5, (A(n) + B(n)) / 2); return { key, a: A(n), tod: "day", sunEl: 22, shadowR: 24, near: 0.03, sunAz: sunFor(c.pos, c.look, w), cam, ...extra }; };

// ------------------------------------------------------------------------------------------------ TOWN
const B2 = GAR.gz - 4.3, CZ = GAR.gz - GAR.GW / 2 + 0.2 + 2.05;
const SG = () => (TW ? TW.ms.BANK_SIGN : { pos: [-7.3, 4, -38.5] as V3, ry: 0 });
const signN = (): THREE.Vector3 => v3(0.85, 0, 0.53).normalize();   // the sign face looks across the street (+x): view it from 32 deg off-axis   // from the sign toward the middle of the road, up the street
/** the sign face's centre: the wall-mount cabinet hangs 1.39 m below the bracket at the end of a 1.56 m arm (wprops_sign: cabY, head.z) */
const signP = (): THREE.Vector3 => { const s = SG(); return v3(0, -(1.62 / 2) * 1.35 - 0.3, (1.72 * 1.35 + 0.5) / 2 + 0.15).applyAxisAngle(v3(0, 1, 0), s.ry).add(v3(...s.pos)); };
const tcam = (f: (t: TownRefs) => Cam | ((u: number, t: number) => Cam)): ShotSpec["cam"] => (u, t) => { const r = TW; if (!r) return { pos: [0, 2, 10], look: [0, 1.5, 0], fov: 45 }; const c = f(r); return typeof c === "function" ? c(u, t) : c; };
const S6 = (n: number): ShotSpec["cam"] => (u, t) => keys([[A(n), [14.9, 0.5, B2 + 1.2], [8.2, 1.5, B2 - 0.3], 56], [B(n), [13.2, 0.6, B2 + 0.9], [8.0, 1.6, B2 - 0.1], 52]])(u, t);
/** the door's bottom edge while Ron hauls it: the hand reaches first (0.3 s), holds the bar while it rises to hand height, lets go, the balanced door rolls on up alone */
const shutterOpen = (n: number, t: number) => { const k = t - A(n); if (n === 29) return k < 0.7 ? 0.3 * ease((k - 0.15) / 0.5) : 0.3 + 0.7 * ease((k - 0.7) / 0.6); const hold = ease((k - 0.3) / 0.9) * 0.3; return k < 1.5 ? hold : 0.3 + 0.7 * ease((k - 1.5) / 0.9); };
// the explanation staging (23-26): Ron and Dale face each other on the forecourt, x = gloveOut.x + 0.3
const GF = () => (TW ? TW.G.spots.gloveOut : v3(9, 0, B2 - 1.2));

const townShots = (): ShotSpec[] => [
  // 1 macro frost + card, peephole, push through to the bank sign (flip 56 -> -4)
  mkShot("w01", 1, tcam(() => { const n = signN(), S = signP(), Hp = S.clone().addScaledVector(n, 7).setY(1.6), yaw = Math.atan2(n.x, n.z);
    const toW = (p: V3) => v3(...p).applyAxisAngle(v3(0, 1, 0), yaw).add(Hp).sub(v3(0, 0.315, -0.19).applyAxisAngle(v3(0, 1, 0), yaw));
    const T = (p: V3) => toW(p).toArray() as V3, hole = toW([0, 0.315, -0.19]).toArray() as V3, Sa = S.toArray() as V3, thr = Hp.clone().addScaledVector(n, -0.5).toArray() as V3;
    return keys([[0, T([0.07, 0.47, 0.03]), hole, 38], [0.5, T([0.02, 0.36, 0.2]), Sa, 36], [0.95, thr, Sa, 44], [1.74, Hp.clone().addScaledVector(n, -1.6).toArray() as V3, Sa, 40]]); }), { dof: 0.4, near: 0.01, shadowR: 14 }),
  // 3 crane up over Main Street: drivers turn keys in sync, amber icons pop over every roof
  mkShot("w03", 3, sm([-1.2, 1.6, -3], [-1.0, 10.5, 6], [1.8, 1.4, -22], [1.8, 2.2, -24], 55), { shadowR: 40 }),
  // 4 BONG: hold with a short shake; icicles shear off the bank sign, birds, snow shelf
  mkShot("w04", 4, tcam(() => { const S = signP().toArray() as V3; return mv([-1.2, 2.6, S[2] + 6.5], [-1.0, 2.9, S[2] + 5.2], S, [S[0], S[1] + 0.1, S[2]], 40); }), { shadowR: 40, shake: (t) => 0.07 * Math.max(0, 1 - (t - A(4)) / 0.5) * Math.sin(t * 120) }),
  // 6 blue hour, Ron hauls the shutter up, pulls on his cap
  // 6: from the side, so both arms read: Ron crouches, grips the bottom bar two-handed, stands up lifting it, the door rolls on alone
  mkShot("w06", 6, (u, t) => keys([[A(6), [10.05, 1.0, B2 + 3.3], [10.2, 1.35, B2 + 0.2], 52], [B(6), [10.05, 1.1, B2 + 3.0], [10.15, 1.6, B2 + 0.2], 48]])(u, t), { shadowR: 14 }, -1.3),
  // 7 bumper-height dolly down the queue, ends on Ron turning
  mkShot("w07", 7, sm([-1.8, 0.55, -4], [0.6, 0.6, -32], [1.5, 0.6, -14], [4.5, 1.1, -38], 58), { shadowR: 30 }),
  // 8 air fill: chuck on the valve, thermostat 68F
  mkShot("w08", 8, mv([8.6, 1.05, -41.8], [7.7, 0.8, -42.8], [5.9, 0.6, -44.8], [5.8, 0.5, -44.9], 40), { shadowR: 14, near: 0.03 }, -1.3),
  // 9 sandwich board: wipe AIR: FREE, chalk $20 PER TIRE
  mkShot("w09", 9, tcam((r) => { const b = r.G.spots.board.pos; return sm([b.x - 4.6, 1.35, b.z + 2.6], [b.x - 4.0, 1.25, b.z + 2.1], [b.x - 0.4, 0.85, b.z + 0.5], [b.x - 0.3, 0.85, b.z + 0.3], 40); }), { shadowR: 14, near: 0.03 }, -1.3),
  // 12 three punch-ins: Earl + sticky note, plow driver, Dale's coffee
  mkShot("w12", 12, keys([[A(12), [QX - 5.2, 1.45, QZ[0] + 3.0], [QX - 0.8, 1.4, QZ[0] - 0.2], 44], [A(12) + 0.7, [QX - 4.9, 1.42, QZ[0] + 2.7], [QX - 0.8, 1.4, QZ[0] - 0.2], 42],
    [A(12) + 0.78, [QX - 5.2, 1.45, QZ[2] + 3.0], [QX - 1.2, 1.4, QZ[2] - 0.2], 42], [A(12) + 1.5, [QX - 4.9, 1.42, QZ[2] + 2.7], [QX - 1.2, 1.4, QZ[2] - 0.2], 40],
    [A(12) + 1.58, [-6.4, 1.35, -25.4], [-4.1, 1.2, -28.4], 34], [B(12), [-6.2, 1.35, -25.6], [-4.0, 1.2, -28.4], 32]]), { shadowR: 20 }),
  // 13 Dale's cruiser rolls down Main Street, spotlight sweeping; cut inside over his shoulder, pin in Ron's photo
  mkShot("w13", 13, (u, t) => { const k = (t - A(13)) / D(13); const z = -2 - 28 * ease(k * 0.97);
    // tracking alongside the cruiser, then swung round to its front-left: Dale at the wheel seen through the windscreen, visor photos above him
    if (k < 0.45) return { pos: [-0.5, 1.3, z + 3.6 - 3 * k], look: [-3.9, 1.0, z - 0.2], fov: 46 };
    const kk = (k - 0.45) / 0.55; return { pos: [-2.6 + 0.5 * kk, 1.25, z - 4.7 + 0.7 * kk], look: [-4.0, 1.15, z - 0.3], fov: 42 - 4 * kk }; }, { shadowR: 24, near: 0.03 }),
  // 22 Dale kicks the shutter up, slams his evidence on the counter, jabs at Ron
  mkShot("w22", 22, mv([12.45, 1.7, CZ + 4.8], [12.25, 1.62, CZ + 4.3], [11.55, 1.15, CZ - 0.3], [11.5, 1.15, CZ - 0.25], 48), { shadowR: 12, near: 0.03 }, -1.3),
  // 23 the board flips: GAY-LUSSAC'S LAW (Ron's hand stays on the top edge through the whole flip)
  mkShot("w23", 23, tcam((r) => { const b = r.G.spots.board.pos; return mv([b.x - 7.0, 1.3, b.z + 0.2], [b.x - 6.2, 1.2, b.z + 0.1], [b.x - 0.5, 0.85, b.z], [b.x - 0.4, 0.9, b.z], 40); }), { shadowR: 10 }, -1.3),
  // 24 Ron explains: the glove on the snow between them (over-the-shoulder), TIME-LAPSE · 15 MIN
  mkShot("w24", 24, tcam(() => { const g = GF(); return sm([g.x - 5.4, 1.15, g.z + 0.9], [g.x - 4.6, 1.0, g.z + 0.6], [g.x + 0.2, 0.7, g.z], [g.x + 0.2, 0.6, g.z], 46); }), { shadowR: 12, near: 0.03 }, -1.3),
  // 25 OVERNIGHT · TIME-LAPSE: Ron taps the gauge for Dale, the queue and the bank sign behind
  mkShot("w25", 25, sm([9.3, 1.4, -28.6], [8.6, 1.35, -29.2], [5.6, 1.3, -32.9], [5.4, 1.4, -33.0], 44), { shadowR: 30, near: 0.03 }, -1.3),
  // 26 TIME-LAPSE · 1 HOUR: Ron and Dale on stools by the sealed wheel, clock + thermometer
  mkShot("w26", 26, sm([5.6, 1.4, B2 + 2.2], [6.3, 1.32, B2 + 1.75], [9.5, 1.0, B2 - 0.45], [9.6, 1.0, B2 - 0.45], 44), { shadowR: 14 }, -1.3),
  // 27 Earl at the front of the queue: thought bubble, round tire, "26 PSI"
  mkShot("w27", 27, keys([[A(27), [QX - 5.3, 1.45, QZ[0] + 3.4], [QX - 1.3, 1.5, QZ[0] - 0.4], 44], [A(27) + 0.75, [QX - 5.0, 1.42, QZ[0] + 3.1], [QX - 1.3, 1.5, QZ[0] - 0.4], 42],
    [A(27) + 0.85, [QX - 4.6, 0.95, QZ[0] - 4.4], [QX - 0.9, 0.85, QZ[0] - 0.9], 46], [A(27) + 1.45, [QX - 4.3, 0.95, QZ[0] - 4.1], [QX - 0.9, 0.85, QZ[0] - 0.9], 44],
    [A(27) + 1.55, [QX - 5.0, 1.42, QZ[0] + 3.2], [QX - 1.3, 1.5, QZ[0] - 0.4], 42], [B(27), [QX - 4.8, 1.4, QZ[0] + 3.0], [QX - 1.3, 1.5, QZ[0] - 0.4], 40]]), { shadowR: 12, near: 0.02 }),
];
const townSpringShots = (): ShotSpec[] => [mkShot("w29", 29, S6(29), { shadowR: 14 }, -1.3)];

// ---- per-shot animation of the town cast and props
const SW = 0.12;
let scN: THREE.Scene | null = null;
function townUpdate(r: TownRefs, ctx: Ctx) {
  if (!scN) { let o: THREE.Object3D = r.fx; while (o.parent) o = o.parent; scN = o as THREE.Scene; }
  const sc = scN, t = ctx.t, key = ctx.shot.key, n = parseInt(key.slice(1)), u = ctx.u, cam = ctx.cam;
  satin(sc); SWAYS.forEach((w) => w.update(t)); resetGarageSky(sc); applyWinterLook(sc, cam.position); if (n === 6) applyGarageEvening(sc, "blue"); else brightLook(sc, cam.position, t);
  const snowy = [1, 3, 4, 7, 8, 9, 12, 13, 23, 24, 25, 26, 27].includes(n); r.snow.obj.visible = snowy; if (snowy) r.snow.update(t, cam);
  r.ms.update(cam.position, t);
  // exterior details (wdetail.ts): all off in the spring shot; the shoveller is a far extra, so it only shows on exterior street shots
  const det = r.det, ext = [1, 3, 4, 6, 7, 8, 9, 12, 13, 23, 24, 25, 26, 27].includes(n), spr = n === 29;
  springSet(r, det.root, spr); det.group.visible = !spr; det.grass.visible = spr; det.shov.obj.visible = ext;
  if (!spr) { det.smoke?.update(t, cam); det.smoke?.setLight(n === 6 ? "#9db4e0" : "#f4f7fb", n === 6 ? "#5a6a90" : "#a6b0be"); det.ice?.update(t, cam); if (ext) { const sv = det.shov; if (n === 3 || n === 7) { sv.pos.set(7.6, SW_Y + 0.006, n === 3 ? -9 : -19); sv.heading = -Math.PI / 2; } else { sv.pos.set(-7.1, SW_Y + 0.006, -33); sv.heading = Math.PI; } sv.update(t, cam); } F.frostBright(n === 6 ? 0.5 : n === 12 || n === 13 ? 0.78 : 0.92); }
  const { ron, dale, earl, extras, cruiser, cars, icons, G } = r;
  cars.forEach((c) => { c.visible = !spr; });
  const all = [ron, dale, earl, ...extras];
  for (const a of all) { a.pose = {}; a.clearWalk(); a.visible = false; a.scale.setScalar(1); }
  for (const o of [r.glove, r.board, r.gauge, r.card, r.pane, r.thermo, r.clock, r.therm, r.cup, r.bubble, r.bag, r.wheel, r.cash, r.fx, r.visor, r.pil, r.chuck, ...STOOLS]) o.visible = false;
  r.lens.mesh.visible = false; for (const ic of icons) ic.visible = false;
  cruiser.position.set(-3.8, 0, -80); poseRealCar(cruiser, 0, 0); setCruiser(cruiser, { t, door: 0 });
  G.setShutter(1, 1); G.setShutter(0.5, 2); G.setLights("day"); G.interior?.setClock(10 + t * 0.2); G.interior?.setDrawer(0);
  cars.forEach((c, i) => { c.position.set(QX, 0, QZ[i]); c.rotation.y = Math.PI / 2; poseRealCar(c, 0, 0); const d = c.userData.realDriver as THREE.Object3D | undefined; if (d) d.visible = !((n === 12 && (i === 0 || i === 2)) || (n === 27 && i === 0)); });
  const sp = G.spots, isp = G.interior?.spots as NonNullable<typeof G.interior>["spots"], sg = r.sign; sg.setGlow(0);
  const show = (a: Actor) => { a.visible = true; };
  const icon = (i: number, on: boolean) => { const ic = icons[i]; ic.visible = on; if (on) { const c = cars[i]; ic.position.set(c.position.x, 2.35, c.position.z); ic.lookAt(cam.position); } };
  const supports: [string, THREE.Object3D, number][] = [];
  // two people facing each other on the forecourt: x = gloveOut.x + 0.3, Ron at -z of the glove, Dale at +z
  const g0 = sp.gloveOut, RX = g0.x + 0.3, ronP = v3(RX, g0.y, g0.z - 0.85), daleP = v3(RX, g0.y, g0.z + 0.85);

  {   // the street tree in front of the bank sign: its branches cross the digits in the opening push-in, so it steps out for shot 1 only
    const S0 = signP(); for (const tr of (r.ms?.street?.trees?.winter ?? []) as THREE.Object3D[]) { const d = Math.hypot(tr.position.x - S0.x, tr.position.z - S0.z);
      if (n === 1 && d < 9) { if (tr.visible) { tr.userData.hidSign = true; tr.visible = false; } } else if (tr.userData.hidSign) { tr.visible = true; tr.userData.hidSign = false; } } }
  if (n === 1) {
    const nn = signN(), S = signP(), Hp = S.clone().addScaledVector(nn, 7).setY(1.6), yaw = Math.atan2(nn.x, nn.z);
    r.pane.visible = true; r.pane.rotation.y = yaw; r.pane.position.copy(Hp).sub(v3(0, 0.315, -0.19).applyAxisAngle(v3(0, 1, 0), yaw));
    r.fg.setGrow(1); r.fg.setRegrow(cl((t - 1.0) / 0.7)); r.rig.update(t); r.card.visible = true;
    sg.flip({ time: "8:59", temp: 56 }, { time: "9:00", temp: -4 }, t - 0.85);
    const W = (p: V3) => v3(...p).applyAxisAngle(v3(0, 1, 0), yaw).add(r.pane.position);
    show(earl); earl.position.copy(W([-0.8, 0, 0.7])).setY(0);
    earl.pose = { heading: heading(earl.position, Hp), face: "m_worried", lookAt: Hp, right: { obj: r.card.userData.grip, hand: "pinch" } };
  } else if (n === 3 || n === 4) {
    r.fx.visible = n === 4; sg.show({ time: "9:00", temp: -4 });
    cars.forEach((c, i) => icon(i, n === 4 || u > 0.15 * i));
    if (n === 4) { r.shelf.update(t, cam); r.icicles.update(t); r.birds.update(t); sg.shed(t - A(4) - 0.05); }
    const gus = extras[0]; gus.visible = n === 4; gus.position.set(-5.4, SW, -40.5); gus.pose = { heading: Math.PI / 2, face: "m_shock" };
  } else if (n === 6 || n === 29) {
    G.setLights(n === 6 ? "blue" : "day"); const open = shutterOpen(n, t), k = t - A(n); G.setShutter(open, 2);
    sg.show({ time: n === 6 ? "6:30" : "9:00", temp: n === 6 ? -4 : 55 });
    show(ron); ron.position.set(10.4, FY, B2 + 0.3);
    const edgeY = FY + GAR.DH * open, grab = k < (n === 29 ? 0.7 : 1.5), reach = ease(k / 0.3), bar = v3(9.55, edgeY + 0.05, B2 + 0.1), rest = v3(10.3, FY + 0.9, B2 + 0.2);
    const rightHand = grab ? { at: rest.clone().lerp(bar, reach), hand: (reach < 1 ? "open" : "fist") as "open" | "fist" } : { at: v3(10.45, FY + 1.5, B2 + 0.25), hand: "open" as const };
    if (n === 6) {   // two-handed lift seen from the side: reach down from a crouch, rise with the bar to chest height, push it on overhead, then the cap
      const bz = (dz: number) => v3(9.6, edgeY + 0.05, B2 + 0.3 + dz), up = cl((k - 1.5) / 0.35), crouch = k < 0.3 ? 0.55 * ease(k / 0.3) : 0.55 * (1 - ease((k - 0.3) / 1.1));
      const hand = (dz: number, rest0: THREE.Vector3) => k < 1.5 ? { at: rest0.clone().lerp(bz(dz), reach), hand: (reach < 1 ? "open" : "fist") as "open" | "fist" } : { at: v3(9.75, FY + 1.55 + 0.35 * up, B2 + 0.3 + dz), hand: "open" as const };
      ron.pose = { heading: cheat(ron.position, v3(9.6, 0, B2 + 0.3), cam.position, 0.35), crouch, lean: k > 0.4 && k < 1.5 ? -0.06 : 0, face: k < 1.3 ? "m_angry" : "m_shock", lookAt: k < 1.45 ? v3(10.05, 1.1, B2 + 3.2) : v3(8, 2.4, B2 + 0.4),   // strains at us while lifting, then looks out into the cold
        right: k > 2.0 ? { at: v3(10.45, FY + 1.75, B2 + 0.1), hand: "open" } : hand(-0.28, v3(10.2, FY + 0.7, B2 + 0.05)),
        left: k < 2.0 ? { at: v3(10.62, FY + 0.82, B2 + 0.55), hand: "fist" } : hand(0.3, v3(10.2, FY + 0.7, B2 + 0.6)) };   // the door-side hand lifts; the far fist stays down at his side so no arm crosses his face
    }
    else { const sh = cl((k - 1.45) / 0.5), tw = ease(cl((k - 0.9) / 0.35)); ron.pose = { heading: cheat(ron.position, v3(8, 0, B2), cam.position, 0.35 + 0.35 * tw), face: k < 0.9 ? "m_shock" : "m_happy", lookAt: tw > 0.5 ? cam.position.clone() : v3(7, 1.6, B2 - 1), right: sh > 0 ? { at: v3(10.4, FY + 0.5, B2 + 0.5), hand: "open" } : rightHand };
      if (sh > 0) { r.gauge.visible = true; r.gauge.scale.setScalar(1); r.gauge.position.set(10.4, FY + 0.55 - 0.5 * sh * sh, B2 + 0.5); r.gauge.rotation.set(0, 0.5, 0); } }
  } else if (n === 7) {
    sg.show({ time: "8:15", temp: -4 }); show(ron); ron.position.set(8.2, SW, -29.5); extras.forEach(show);
    cars.forEach((c, i) => { c.position.set(QX, 0, QZ[i] - 4 * i); });
    ron.pose = { heading: lerp(Math.PI / 2, Math.PI * 0.95, ease((t - A(7) - 1.0) / 0.4)), face: t > A(7) + 1.0 ? "m_shock" : "rest" };
    const gus = extras[0], mort = extras[1];
    gus.position.set(QX + 1.5, 0, QZ[2] - 8); gus.pose = { heading: -Math.PI / 2, face: "m_worried", right: { obj: r.card.userData.grip, hand: "pinch" } };
    r.card.visible = true; r.card.position.set(QX + 0.3, 1.1 + 0.02 * Math.sin(t * 20), QZ[2] - 8 + 0.2); r.card.rotation.set(0, Math.PI / 2, 0.4); r.card.updateMatrixWorld(true);
    mort.position.set(QX + 1.4, 0, QZ[3] - 8.5); r.cash.visible = true; r.cash.position.set(QX + 0.5, 1.25, QZ[3] - 8.5); r.cash.rotation.set(0, Math.PI / 2, 0.3);
    mort.pose = { heading: -Math.PI / 2, face: "m_happy", talk: true, right: { at: r.cash.position, hand: "open" } };
  } else if (n === 8) {
    sg.show({ time: "9:30", temp: -4 }); r.thermo.visible = true; r.thermo.userData.set(68); show(ron);
    const car = cars[0]; car.position.set(4.6, 0, -43.5); car.rotation.y = Math.PI / 2; car.updateMatrixWorld(true);
    // the valve: low on the front wheel's rim, outer face (+x side of the car)
    const tire = carPt(car, 1.2, 0.3, 0.9), valve = tire.clone().add(v3(0.03, -0.17, 0.12)), ch = r.chuck, kk = t - A(8);
    ron.position.set(valve.x + 0.5, 0.0, valve.z - 0.5);
    ch.visible = true; ch.scale.setScalar(2.0); ch.position.copy(valve).add(v3(0.19, 0.0, 0.02)); ch.lookAt(valve); ch.updateMatrixWorld(true);
    ch.setFlow(kk > 0.08 ? 1 : 0); ch.setHose(v3(valve.x + 3.9, 0.03, valve.z + 2.3));
    ron.pose = { heading: cheat(ron.position, valve, cam.position, 0.35), legs: "squat", face: "m_smirk", lookAt: valve, right: { obj: ch.userData.holdA as THREE.Object3D, hand: { grip: 0.034 } }, left: { at: v3(ron.position.x + 0.15, 0.42, ron.position.z + 0.2), hand: "open" } };
    r.thermo.position.set(11.2, 1.5, B2 - 1.0);
  } else if (n === 9) {
    sg.show({ time: "9:40", temp: -4 }); r.board.visible = true; const bp = sp.board.pos; r.board.position.copy(bp); r.board.rotation.y = sp.board.ry; show(ron); ron.position.set(bp.x - 0.8, SW, bp.z + 0.9);
    const k = (t - A(9)) / D(9); r.board.setFront({ wipe: cl(k * 3), write: cl((k - 0.35) * 2.2) }); r.board.pose({ rock: k > 0.8 ? 0.05 * Math.sin((t - A(9)) * 14) * (1 - k) : 0 });
    // Ron stands at the board's right edge (camera side), turned three-quarters to us, so the chalk arm and the letters both read
    const camP = v3(bp.x - 4.3, 1.3, bp.z + 2.35), toCam = camP.clone().sub(bp).setY(0).normalize(), rgt = v3(-toCam.z, 0, toCam.x).negate();
    ron.position.copy(bp).addScaledVector(rgt, 0.64).addScaledVector(toCam, 0.22).setY(SW);
    const tip = r.board.chalkTip(); const hand = tip ? tip.clone() : bp.clone().setY(0.85).addScaledVector(rgt, 0.15 * Math.sin((t - A(9)) * 18)).addScaledVector(toCam, 0.12);
    const done = cl((k - 0.86) / 0.1), toBoard = heading(ron.position, hand), dU = heading(ron.position, camP) - toBoard, toUs = toBoard + Math.atan2(Math.sin(dU), Math.cos(dU));
    ron.pose = { heading: toBoard + (toUs - toBoard) * (0.55 + 0.35 * done), lean: 0.1 * (1 - done), face: done > 0.5 ? "m_happy" : "m_smirk", lookAt: done > 0.5 || (k > 0.5 && k < 0.62) ? camP : hand,
      left: { at: hand.clone().addScaledVector(toCam, 0.04).lerp(v3(ron.position.x, 1.0, ron.position.z).addScaledVector(toCam, 0.25).addScaledVector(rgt, -0.15), ease(done)), hand: "pinch" }, blink: k > 0.9 && k < 0.95 };
    if (k > 0.55) { const e = extras[0]; e.visible = true; e.position.set(bp.x - 2.4, SW, bp.z - 1.4); e.pose = { heading: Math.PI / 2, face: "m_worried", right: { at: v3(bp.x - 1.9, 1.2, bp.z - 1.4), hand: "open" } }; r.cash.visible = true; r.cash.position.set(bp.x - 1.9, 1.2, bp.z - 1.4); r.cash.rotation.set(0, Math.PI / 2, 0.2); }
  } else if (n === 12) {
    sg.show({ time: "7:20", temp: -6 }); cars.forEach((c, i) => icon(i, true)); const k = t - A(12);
    // Earl and the plow driver stand at their driver doors (their seated twins are hidden), the dash icon glowing over each car
    const camAt0 = v3(QX - 5.2, 0, QZ[0] + 3.0), camAt2 = v3(QX - 5.2, 0, QZ[2] + 3.0);
    // both turn to us: a glance up at the glowing icon, then a face to camera with the complaint (Earl points + an open "what now?" hand, the plow driver throws a hand up and talks)
    const eye0 = v3(QX - 5.2, 1.45, QZ[0] + 3.0), eye2 = v3(QX - 5.2, 1.45, QZ[2] + 3.0), ic0 = v3(QX, 2.3, QZ[0]), ic2 = v3(QX, 2.3, QZ[2]);
    show(earl); earl.position.set(QX - 1.6, 0, QZ[0] - 0.2);
    earl.pose = { heading: heading(earl.position, camAt0) + 0.35, face: k < 0.18 ? "m_shock" : "m_worried", talk: k > 0.3 && k < 0.75, lookAt: k < 0.18 ? ic0 : eye0,
      left: { at: earl.position.clone().add(v3(0.05, 0.75, -0.3)).lerp(v3(QX - 1.35, 1.95, QZ[0] - 0.35), ease(cl((k - 0.08) / 0.18))), hand: k > 0.15 ? "point" : "relaxed" },
      right: { at: earl.position.clone().add(v3(-0.1, 0.75, 0.3)).lerp(earl.position.clone().add(v3(-0.42, 1.05, 0.38)), ease(cl((k - 0.28) / 0.15))), hand: k > 0.35 ? "open" : "relaxed" }, blink: k > 0.5 && k < 0.56 };
    const pd = extras[0], k2 = k - 0.78; pd.visible = true; pd.position.set(QX - 1.6, 0, QZ[2] - 0.2); const toss = ease(cl((k2 - 0.12) / 0.15)) * (1 - ease(cl((k2 - 0.6) / 0.15)));
    pd.pose = { heading: heading(pd.position, camAt2) + 0.35, face: "m_angry", talk: k2 > 0.1 && k2 < 0.7, lookAt: k2 < 0.1 ? ic2 : eye2, bend: 0.04 * toss,
      // the car-side (right) arm points up at the icon, so it never crosses his face; the near arm throws an open hand up
      right: { at: pd.position.clone().add(v3(0.0, 0.75, 0.3)).lerp(v3(QX - 1.2, 1.95, QZ[2] + 0.35), ease(cl(k2 / 0.15))), hand: "point" }, left: { at: pd.position.clone().add(v3(-0.45, 0.95 + 0.55 * toss, -0.35)), hand: "open" } };
    cruiser.position.set(-3.8, 0, -28.4); cruiser.rotation.y = Math.PI / 2; cruiser.updateMatrixWorld(true); setCruiser(cruiser, { t, door: 0, icon: true, bar: "off" });
    show(dale); seatIn(dale, cruiser, k > 1.9 ? "m_shock" : "m_angry", v3(-3.8, 1.4, -34)); r.cup.visible = true;
    r.cup.position.copy(carPt(cruiser, 0.5, 1.0, -0.2)).lerp(dale.headWorld().add(v3(0, -0.15, 0.15)), 0.45 * (1 - cl((k - 1.95) / 0.1))); r.cup.update(t, cam);
    dale.pose.right = { obj: MUG(r), hand: { grip: 0.04 } }; r.cup.updateMatrixWorld(true);
  } else if (n === 13) {
    sg.show({ time: "6:50", temp: -4 }); cars.forEach((c, i) => icon(i, true)); const k = (t - A(13)) / D(13), z = -2 - 28 * ease(k * 0.97);
    cruiser.position.set(-3.8, 0, z); cruiser.rotation.y = Math.PI / 2; cruiser.updateMatrixWorld(true); poseRealCar(cruiser, 0.12 * Math.sin(k * 6), -z / 0.36);
    setCruiser(cruiser, { t, door: 0, headlights: true, icon: false, bar: "off", spot: { on: true, yaw: Math.sin(k * 7) * 0.7 + 0.6, beam: 0.8 }, pin: cl((k - 0.8) / 0.12), screen: true, cabin: 0.5 });
    show(dale); seatIn(dale, cruiser, k < 0.7 ? "m_angry" : "m_squint", k < 0.7 ? v3(QX, 1.2, z - 4) : v3(8.4, 1.4, z - 12), { talk: saying(13, t) });
  } else if (n === 22) {
    sg.show({ time: "8:40", temp: -4 }); const k = t - A(22); G.setShutter(0.5 + 0.5 * ease(k / 0.5), 2);
    show(ron); ron.position.set(10.95, FY + 0.22, CZ - 0.8); show(dale); dale.position.set(12.3, FY, CZ + 0.9); r.cup.visible = true; r.bag.visible = true;
    const slam = ease((k - 0.45) / 0.15); r.bag.position.set(11.45, isp.counterTop.y + 0.02 + 0.5 * (1 - slam), isp.counterTop.z + 0.5); r.bag.rotation.set(-Math.PI / 2, 0, 0.3);
    r.cup.position.set(ron.position.x - 0.25, FY + 1.18, ron.position.z + 0.15); r.cup.update(t, cam); r.cup.updateMatrixWorld(true);
    ron.pose = { heading: cheat(ron.position, dale.position, cam.position, 0.5), face: "m_smirk", lookAt: v3(dale.position.x, FY + 1.45, dale.position.z), right: { obj: MUG(r), hand: { grip: 0.04 } } };
    dale.pose = { heading: cheat(dale.position, ron.position, cam.position, 0.75), face: "m_angry", talk: saying(22, t), lookAt: v3(ron.position.x, FY + 1.45, ron.position.z), right: { at: v3(11.85, FY + 1.08, CZ + 0.3), hand: "point", aim: v3(-0.6, 0.05, -1).normalize() } };
  } else if (n === 23) {
    sg.show({ time: "9:10", temp: -4 }); r.board.visible = true; const bp = sp.board.pos; r.board.position.copy(bp); r.board.rotation.y = sp.board.ry; r.board.setFront({ wipe: 1, write: 1 });
    const k = t - A(23), grabT = 0.35, flipT0 = 0.5, flipDur = 0.7, fl = cl((k - flipT0) / flipDur);
    // weight: ease-in, a small settle wobble after it stops; the hand never leaves the edge until the board has stopped
    r.board.flip(ease(fl));   // flip() already carries lift + settle rock; a second pose() would reset the spin
    r.board.updateMatrixWorld(true); const edge = r.boardEdge.getWorldPosition(v3(0, 0, 0));
    show(ron); ron.position.set(bp.x - 0.9, SW, bp.z + 0.8); show(dale); dale.position.set(bp.x - 0.9, SW, bp.z - 0.7);
    const holdEnd = flipT0 + flipDur + 0.45, rest = v3(bp.x - 0.7, SW + 0.95, bp.z + 0.5);
    const rh = k < holdEnd ? (k < grabT ? { at: rest.clone().lerp(edge, ease(k / grabT)), hand: "open" as const } : { obj: r.boardEdge, hand: { grip: 0.02 } }) : { at: rest, hand: "open" as const };
    ron.pose = { heading: cheat(ron.position, dale.position, cam.position, 0.45), face: k > 1.5 ? "m_wink" : saying(23, t) ? "m_smirk_talk" : "m_smirk", talk: saying(23, t), lookAt: dale.position, right: rh };
    dale.pose = { heading: cheat(dale.position, ron.position, cam.position, 0.45), face: k > flipT0 + flipDur ? "m_shock" : "m_angry", lookAt: v3(ron.position.x, ron.position.y + 1.45, ron.position.z), right: { at: v3(dale.position.x - 0.18, 1.18, dale.position.z + 0.42), hand: "point", aim: v3(0.25, 0.08, 1).normalize() } };   // points across at the board (screen right), arm in front of him
  } else if (n === 24) {
    sg.show({ time: "9:20", temp: -4 }); r.glove.visible = true; const sh = ease((t - A(24) - 0.2) / 1.5); r.glove.position.copy(g0); r.glove.shrink(sh); restOn(r.glove, g0.y);
    show(ron); ron.position.copy(ronP); show(dale); dale.position.copy(daleP);
    ron.pose = { heading: heading(ronP, daleP), face: "m_smirk", talk: saying(24, t), lookAt: sh > 0.3 ? v3(g0.x, g0.y + 0.3, g0.z) : daleP.clone().setY(1.5), right: { at: v3(g0.x + 0.12, g0.y + 0.6, g0.z - 0.3), hand: "point", aim: v3(0, -0.5, 0.8) }, left: sh > 0.5 ? { at: v3(RX - 0.2, g0.y + 1.0, g0.z - 0.6), hand: "open" } : undefined };
    dale.pose = { heading: heading(daleP, ronP), face: sh > 0.5 ? "m_worried" : "m_angry", lookAt: v3(g0.x, g0.y + 0.3, g0.z), lean: 0.15 * sh, right: { at: v3(RX - 0.1, g0.y + 1.05, g0.z + 0.55), hand: "fist" }, left: { at: v3(RX + 0.1, g0.y + 1.1, g0.z + 0.6), hand: "fist" } };
  } else if (n === 25) {
    const k = cl((t - A(25) - 0.2) / 1.7), clicks = Math.floor(k * 6), temp = Math.round(56 - clicks * 10), kk = t - A(25);
    sg.show({ time: "9:00", temp: Math.max(-4, temp) }); cars.forEach((c, i) => icon(i, k >= 0.99)); r.gauge.visible = true; r.gauge.scale.setScalar(1); r.gauge.userData.setValue(32 - clicks);
    show(ron); ron.position.set(5.7, 0.0, -33.5); show(dale); dale.position.set(5.7, 0.0, -32.0);
    r.gauge.position.set(5.55, 1.12 + 0.03 * Math.sin(kk * 9 * (clicks > 0 ? 1 : 0)), -32.95); r.gauge.rotation.set(0, Math.PI / 2, 0); r.gauge.updateMatrixWorld(true);
    ron.pose = { heading: cheat(ron.position, dale.position, cam.position, 0.45), face: saying(25, t) ? "m_smirk_talk" : "m_smirk", talk: saying(25, t), lookAt: v3(dale.position.x, 1.45, dale.position.z), right: { obj: GA(r.gauge), hand: { grip: 0.014 } }, left: { at: v3(8.0, 1.2, -33.0), hand: "open" } };
    dale.pose = { heading: cheat(dale.position, ron.position, cam.position, 0.6), face: "m_baffled", lookAt: v3(5.55, 1.1, -32.95) };
  } else if (n === 26) {
    const k = ease((t - A(26)) / D(26)); sg.show({ time: "10:00", temp: -4 }); r.wheel.visible = true; r.therm.visible = true; r.clock.visible = true; r.therm.userData.setTemp(-4 - 10 * k);
    const wo = sp.wheelOut, yc = heading(wo, cam.position); r.wheel.position.copy(wo); r.wheel.rotation.set(0, yc, 0); restOn(r.wheel, wo.y); r.therm.position.set(wo.x + 0.1, wo.y, wo.z - 0.8); r.therm.rotation.set(0, yc, 0); restOn(r.therm, wo.y); r.clock.position.set(sp.stoolLine1.x - 0.4, 2.0, sp.stoolLine1.z - 1.2);
    r.gauge.visible = true; r.gauge.userData.setValue(26 - Math.floor(k)); r.wheel.updateMatrixWorld(true); show(ron); ron.position.copy(sp.stoolLine1); show(dale); dale.position.copy(sp.stoolLine2);
    { // Ron holds the gauge up at chest height, dial turned to the camera, so the reading is legible (a little bob as he lifts it)
      const toC = cam.position.clone().sub(ron.position).setY(0).normalize(), side = v3(toC.z, 0, -toC.x), lift = ease(cl((t - A(26)) / 0.4));
      r.gauge.position.copy(ron.position).addScaledVector(toC, 0.42).addScaledVector(side, -0.12).setY(ron.position.y + 0.52 + 0.24 * lift + 0.006 * Math.sin((t - A(26)) * 3));
      r.gauge.rotation.set(0, heading(r.gauge.position, cam.position), 0); r.gauge.scale.setScalar(1.9); r.gauge.updateMatrixWorld(true); }
    [ron, dale].forEach((a, i) => { const st = STOOLS[i]; st.visible = true; st.position.set(a.position.x, a.position.y, a.position.z); st.rotation.set(0, 0.4 * i, 0); st.scale.set(1, a.sitHeight / 0.5, 1); });
    const sit = {}, kk = t - A(26);
    ron.pose = { heading: cheat(ron.position, dale.position, cam.position, 0.28), legs: "sit", sit, face: saying(26, t) ? "m_smirk_talk" : "m_smirk", talk: saying(26, t), lookAt: kk > 1.0 && kk < 1.8 ? wo : dale.position, right: { obj: GA(r.gauge), hand: { grip: 0.02 } }, left: kk > 1.0 && kk < 1.8 ? { at: wo.clone().lerp(ron.position, 0.6).setY(1.0), hand: "point", aim: wo.clone().sub(ron.position).setY(-0.3).normalize() } : undefined };
    dale.pose = { heading: cheat(dale.position, ron.position, cam.position, 0.3), legs: "sit", sit, face: kk > 2.0 ? "m_shock" : k > 0.5 ? "m_worried" : "m_angry", lookAt: kk < 1.5 ? wo : v3(ron.position.x, ron.position.y + 1.1, ron.position.z) };
    (r.clock.userData.setTime as (h: number, m: number, s: number) => void)(10 + (t - A(26)), ((t - A(26)) * 120) % 60, 0);
  } else if (n === 27) {
    sg.show({ time: "7:30", temp: -4 }); const k = t - A(27); cars.forEach((c, i) => icon(i, i > 0));
    // Earl stands by his front wheel; the thought bubble of a flat tire rises over his car, pops, and he checks the real, round tyre
    const wheelP = carPt(cars[0], 1.2, 0.33, -0.9), camW = v3(QX - 5.3, 0, QZ[0] + 3.4), bow = cl((k - 0.8) / 0.2), pt = ease(bow);
    r.bubble.visible = true; r.bubble.position.set(QX - 0.4, 1.15, QZ[0] - 0.5); r.bubble.set(F.wfxUtil.sst(0, 0.6, k), F.wfxUtil.sst(0.9, 1.1, k)); r.bubble.scale.setScalar(1.5); r.bubble.update(t, cam);
    show(earl); earl.position.set(QX - 1.4, 0, QZ[0] - 0.3);
    earl.pose = { heading: lerp(heading(earl.position, camW), heading(earl.position, wheelP), pt), face: k > 0.9 ? "m_happy" : "m_worried", lookAt: k < 0.85 ? v3(QX - 0.4, 2.1, QZ[0] - 0.5) : wheelP.clone().setY(0.5), bend: 0.45 * pt,
      right: k > 0.8 ? { at: v3(wheelP.x - 0.1, 0.62, wheelP.z + 0.25), hand: "point", aim: v3(1, -0.4, -0.5) } : undefined };
  }
  if (n === 22 || n === 29 || n === 6) { r.thermo.visible = true; r.clock.visible = true; r.clock.position.copy(isp.clock); r.thermo.position.copy(isp.thermostat);
    // one clock on the wall (the built-in one hides under it), showing the story time with a ticking second hand
    if (G.interior) G.interior.clockObj.visible = false; const [hh, mm] = SIGN_T.split(":").map(Number), el = t - A(n);
    (r.clock.userData.setTime as (h: number, m: number, s: number) => void)(hh, mm + Math.floor(el / 60), 20 + Math.floor(el * 1.0) % 60 + 0); }
  else if (G.interior) G.interior.clockObj.visible = true;
  for (const a of all) if (a.visible) { a.update(t, cam); if (a.pose.legs !== "sit") supports.push([a.who, a, a.position.y]); }
  { const trails: { from: [number, number]; to: [number, number] }[] = [];
    if (!spr && [8, 9, 23, 24, 25].includes(n)) for (const a of [ron, dale]) if (a.visible && a.pose.legs !== "sit" && a.position.x > 5.5 && a.position.x < 9.8)
      trails.push({ from: a === ron ? [12.0, a.position.z - 0.3] : [5.4, a.position.z + 0.5], to: [a.position.x, a.position.z] });
    det.feet.setFresh(trails); }
  // breath fog on exterior shots: a puff from each visible character's mouth (idle every ~2.6 s, more while the narration plays)
  [ron, dale, earl, ...extras].forEach((a, i) => { const b = r.breaths[i], on = a.visible && [1, 3, 4, 6, 7, 8, 9, 12, 23, 24, 25, 26, 27].includes(n); b.obj.visible = on; if (on) { MOUTH[i].copy(a.mouthWorld()); b.update(t, cam); } });
  if (n === 23 || n === 9) supports.push(["board", r.board, sp.board.pos.y]);
  if (n === 24) supports.push(["glove", r.glove, sp.gloveOut.y]);
  if (n === 26) { supports.push(["wheel", r.wheel, sp.wheelOut.y]); supports.push(["thermometer", r.therm, sp.wheelOut.y]); }
  if (n === 12 || n === 13) supports.push(["cruiser", cruiser, 0]);
  cars.forEach((c, i) => { if (n !== 3 || i === 0) supports.push(["car" + i, c, 0]); });
  for (const [nm, o, y] of supports) floatChk(key, nm, o, y);
}

function townMod(spring: boolean): SetModule {
  return { name: spring ? "townSp" : "town", ink: 0.0001, grade: GRADE, shots: spring ? townSpringShots() : [...townShots(), ...townSpringShots()],
    build: (root) => { const r = buildTown(root, spring); if (!spring) TW = r; return { root, update: (ctx) => townUpdate(r, ctx) }; } };
}

// ------------------------------------------------------------------------------------------------ HILL (2, 5)
let HL: ResHill | null = null;
const hcam = (f: (r: ResHill, u: number, t: number) => Cam): ShotSpec["cam"] => (u, t) => (HL ? f(HL, u, t) : { pos: [0, 2, 10], look: [0, 1, 0], fov: 40 });
const glide = (r: ResHill, i: number, du = 0): Cam => { const d = r.heroes[i].drive, c = r.heroes[i].carPos; return { pos: [1.2, hY(d.z + 7 - du) + 1.0, d.z + 7 - du], look: [c.x - 0.5, c.y + 1.0, c.z - 0.3 - du * 0.3], fov: 42 }; };
const hillMod = (): SetModule => {
  const cast: Actor[] = [];
  const shots: ShotSpec[] = [
    // 2 dash icon -> whip to the round tire -> whip back
    { key: "h02", a: A(2), tod: "day", sunEl: 22, sunAz: 2.2, shadowR: 26, near: 0.03, cam: hcam((r, u, t) => { const h = r.heroes[0], tr = h.tire, c = h.carPos, k = t - A(2);
      // through the windshield onto the glowing tyre icon on the dash (icon at car-local (0.86, 1.02, -0.3), facing the car's +x / nose)
      h.car.updateMatrixWorld(true); const icW = h.car.localToWorld(v3(0.86, 1.02, -0.3)), fw = v3(1, 0, 0).transformDirection(h.car.matrixWorld).setY(0).normalize(), sd = v3(-fw.z, 0, fw.x);
      const dP = icW.clone().addScaledVector(fw, 2.3 - 0.45 * u).addScaledVector(sd, -0.35).add(v3(0, 0.32, 0));
      const dash: Cam = { pos: dP.toArray() as V3, look: icW.clone().add(v3(0, -0.13, 0)).toArray() as V3, fov: 30 };   // icon sits above the caption line
      const tyre: Cam = { pos: [tr.x - 2.6 + 0.3 * u, tr.y + 0.9, tr.z + 2.4], look: [tr.x + 0.6, tr.y + 0.75, tr.z - 0.6], fov: 40 };
      const w1 = cl((k - 1.26) / 0.12), w2 = cl((k - 2.06) / 0.12), m = ease(w1) * (1 - ease(w2));
      return { pos: lerp3(dash.pos, tyre.pos, m), look: lerp3(dash.look, tyre.look, m), fov: lerp(dash.fov, tyre.fov, m), roll: 0.05 * Math.sin(m * Math.PI) }; }) },
    // 5 low glide past three driveways, ending on the look down the hill at RON'S GARAGE
    { key: "h05", a: A(5), tod: "day", sunEl: 22, sunAz: 2.2, shadowR: 26, near: 0.03, dof: 0.2, cam: hcam((r, u) => { const g0 = glide(r, 0), g1 = glide(r, 1), g2 = glide(r, 2);
      const adv = (g: Cam): Cam => ({ ...g, pos: [g.pos[0], g.pos[1], g.pos[2] - 1.5] });
      const seg = (a: Cam, b: Cam, k: number): Cam => ({ pos: lerp3(a.pos, b.pos, ease(k)), look: lerp3(a.look, b.look, ease(k)), fov: lerp(a.fov, b.fov, ease(k)) });
      const dn: Cam = { pos: [r.lookFrom.x, r.lookFrom.y, r.lookFrom.z], look: [r.sign.x, r.sign.y, r.sign.z], fov: 20 };
      if (u < 0.3) return seg(g0, adv(g0), u / 0.3); if (u < 0.6) return seg(g1, adv(g1), (u - 0.3) / 0.3);
      if (u < 0.82) return seg(g2, adv(g2), (u - 0.6) / 0.22); return seg(adv(g2), dn, (u - 0.82) / 0.18); }) },
  ];
  return { name: "hill", ink: 0.0001, grade: { sat: -0.15, con: -0.03, bright: 0.03, vig: 0.14, bloom: 0.35, ao: 2.4, film: true }, shots,
    build: (root) => { const r = buildResHill(root, "winter"); HL = r; let sc: THREE.Scene | null = null;
      ["gus", "mort", "bud"].forEach((w, i) => { const a = createActor(w, { head: i === 2 ? 0.3 : 0.42 }); r.root.add(a); cast.push(a); });
      r.root.updateMatrixWorld(true); const tops: THREE.Vector3[] = []; r.root.traverse((o) => { const c = o.userData.chim as THREE.Vector3 | undefined; if (c) tops.push(o.localToWorld(c.clone())); });
      const smoke = tops.length ? new DT.ChimneySmoke(tops.sort((a, b) => Math.hypot(a.x - 1, a.z - 10) - Math.hypot(b.x - 1, b.z - 10)).slice(0, 10)) : null; if (smoke) r.root.add(smoke.obj); console.warn("HILL chimneys", tops.length);
      const pump = F.bikePump(); r.root.add(pump); const pumpA = anchor(pump, [0, 0.35, 0]);
      return { root: r.root, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } resLook(sc, ctx.cam.position);
        const t = ctx.t; r.heroes.forEach((h) => h.setIcon(1)); r.update(t); pump.visible = false; smoke?.update(t, ctx.cam);
        cast.forEach((a, i) => { a.pose = {}; a.clearWalk(); a.visible = ctx.shot.key === "h05"; if (!a.visible) return; const h = r.heroes[i], st = h.stand, k = (t - A(5)) / D(5), turn = k > 0.8;
          a.position.copy(st); const look = v3(r.sign.x, 1, r.sign.z), toTire = h.tire.clone();
          if (turn) a.pose = { heading: heading(st, look), face: "m_worried", lookAt: look };
          else if (i === 0) a.pose = { heading: heading(st, toTire), face: "m_angry", lookAt: toTire, right: { at: toTire.clone().add(v3(0, 0.25 + 0.12 * Math.abs(Math.sin(t * 9)), 0.1)), hand: "fist" } };
          else if (i === 1) a.pose = { heading: heading(st, toTire), face: "m_squint", bend: 0.7, lookAt: toTire, right: { at: toTire.clone().add(v3(0, 0.35, 0.05)), hand: "open" } };
          else { pump.visible = true; pump.position.copy(st).add(v3(0.0, 0.55, 0.28)); pump.setFrost(cl(k * 1.3)); pump.updateMatrixWorld(true);
            a.pose = { heading: heading(st, toTire), face: "m_shock", lookAt: toTire, right: { obj: pumpA, hand: { grip: 0.02 } }, left: { at: pump.position.clone().add(v3(0, 0.2, 0)), hand: "fist" } }; }
          a.update(t, ctx.cam); floatChk("h05", "owner" + i, a, st.y); }); } }; } };
};

// ------------------------------------------------------------------------------------------------ LOT (14-21)
const LC = LOT.cruiser;
const LOTG = new THREE.Vector3();   // world position of Dale's gauge in shots 18/21 (the panel tracks it)
const lsh = (key: string, n: number, cam: ShotSpec["cam"], tod: ShotSpec["tod"], extra: Partial<ShotSpec> = {}): ShotSpec => ({ key, a: A(n), tod, sunEl: 20, sunAz: 1.2, shadowR: 24, near: 0.03, cam, ...extra });
const shot_tod = (s: ShotSpec) => s.tod;
const lotShots: ShotSpec[] = [
  // cruiser at LC.pos, nose to +z; driver side faces +x. local (lx, lz) -> world (6.2 - lz, 3.2 + lx)
  lsh("l14", 14, keys([[A(14), [8.6, 1.3, 10], [6.2, 0.9, 3.5], 44], [A(14) + 1.1, [9.7, 1.2, 6.9], [7.2, 0.9, 3.6], 40], [A(14) + 1.35, [-0.3, 0.9, 4.4], [-2.2, 0.9, 0.95], 40], [B(14), [-0.7, 0.85, 4.0], [-2.2, 0.9, 0.95], 36]]), "night"),
  // 15 Dale bursts out of the snow (seen from the street, as shot 14 ends), then the camera whips round behind him: the beam sweeps the lot, icons click on, the cat on a hood
  lsh("l15", 15, keys([[A(15), [-0.4, 1.0, 3.4], [-2.2, 1.0, 0.95], 44], [A(15) + 0.4, [-0.5, 1.05, 3.3], [-2.1, 1.0, 0.95], 44], [A(15) + 0.52, [-3.4, 2.5, 3.2], [0.2, 0.5, -4.6], 58], [B(15), [-3.2, 2.5, 3.0], [2.0, 0.5, -5.0], 58]]), "night"),
  lsh("l16", 16, sm([11.2, 1.55, 0.9], [10.2, 1.4, 1.5], [6.5, 1.05, 3.4], [6.5, 1.05, 3.4], 40), "sunrise"),
  lsh("l17", 17, keys([[A(17), [8.7, 1.35, 8.1], [6.6, 1.15, 3.6], 40], [A(17) + 0.7, [8.3, 1.3, 7.6], [6.6, 1.1, 3.5], 36], [B(17), [7.9, 1.25, 7.2], [6.6, 1.1, 3.5], 34]]), "sunrise", { near: 0.03, dof: 0.5 }),
  lsh("l18", 18, keys([[A(18), [12.6, 1.5, 1.2], [6.6, 2.0, 5.2], 48], [B(18), [11.0, 1.2, 2.6], [7.4, 1.0, 4.7], 40]]), "night", { near: 0.03 }),
  lsh("l19", 19, mv([10.8, 1.0, 2.6], [10.2, 0.85, 3.1], [7.5, 0.55, 4.9], [7.45, 0.5, 4.9], 38), "sunrise", { near: 0.03 }),
  lsh("l20", 20, mv([11.8, 1.1, 2.0], [11.0, 1.0, 2.5], [7.6, 0.85, 4.6], [7.6, 0.85, 4.7], 46), "sunrise", { near: 0.03 }),
  lsh("l21", 21, mv([11.2, 1.55, 11.0], [10.5, 1.45, 10.0], [7.85, 1.0, 5.0], [7.85, 1.05, 5.0], 42), "sunrise", { near: 0.03 }),
];
const lotMod = (): SetModule => {
  const L = makeLotSet(lotShots, (t, shot) => { const n = parseInt(shot.key.slice(1)); const p = LC.pos;
    const f: LotFrame = { mode: shot.tod === "sunrise" ? "dawn" : "night", exhaust: n >= 16 ? 0.7 : 0.4, icons: n === 15 ? Math.floor((t - A(15)) * 6) : n >= 16 ? 6 : 0, cat: n === 15 ? (t - A(15) > 0.6 ? "look" : "blink") : "open" };
    f.cruiser = { pos: n === 14 ? [p[0], 0, p[2] + 10 * (1 - ease((t - A(14)) / 0.45))] as V3 : p, t, headlights: n === 14 && t - A(14) < 0.45, bar: "off", door: n === 14 ? ease(cl((t - A(14) - 0.42) / 0.3)) : n === 15 ? 1 : 0, icon: n >= 17 && (n > 17 || t - A(17) > 0.3) };
    return f; });
  return { ...L, build: (root) => { const inst = L.build(root); const R = new THREE.Group(); root.add(R);
    const dale = createActor("dale"); R.add(dale); const fl = F.flashlight({ intensity: 60 }); R.add(fl); const snow = F.snowHatPile({ headY: 1.7, hatR: 0.18 }); R.add(snow);
    const gauge = tireGauge(); R.add(gauge); gauge.visible = false; const spray = F.sprayBottle({ spray: [A(19) + 0.1, A(19) + 0.4] }); R.add(spray); const foam = F.soapFoam({ w: 0.14, h: 0.09, at: [A(19) + 0.15, A(19) + 0.4] }); R.add(foam);
    const det = F.metalDetector(); R.add(det); const bs = bankSign({ mount: "pole" }); R.add(bs.group); bs.group.position.set(2.2, 0, 8.5);
    // lit faces: a warm soft fill from the camera side and a cool blue rim from behind Dale (always in the scene so the shaders never recompile)
    const fill = new THREE.PointLight("#ffd2a0", 0, 11, 1.3); const rim = new THREE.DirectionalLight("#86adff", 0); const rimT = new THREE.Object3D(); R.add(fill, rim, rimT); rim.target = rimT;
    inst.root.updateMatrixWorld(true); const ltops: THREE.Vector3[] = []; inst.root.traverse((o) => { const c = o.userData.chim as THREE.Vector3 | undefined; if (c) ltops.push(o.localToWorld(c.clone())); });
    const lsmoke = ltops.length ? new DT.ChimneySmoke(ltops.slice(0, 6), [0.4, 0, 0.1]) : null; if (lsmoke) R.add(lsmoke.obj); console.warn("LOT chimneys", ltops.length);
    const fa = anchor(fl, [0, 0, 0], 0, Math.PI / 2), sa = anchor(spray, [0, 0.1, 0], Math.PI / 2), da = anchor(det, [0, 0.35, 0], Math.PI / 2);
    return { root, update: (ctx) => { inst.update!(ctx); const t = ctx.t, key = ctx.shot.key, n = parseInt(key.slice(1)), k = (t - A(n)) / D(n);
      const car = lotCruiser(); dale.pose = {}; dale.clearWalk(); dale.visible = true; dale.scale.setScalar(1); gauge.visible = spray.visible = foam.visible = det.visible = false; fl.visible = false; snow.visible = false; bs.group.visible = n === 18;
      const cp = v3(LC.pos[0], LC.pos[1], LC.pos[2]); const wheel = v3(cp.x + 0.88, 0.32, cp.z + 1.35); const stand = wheel.clone().add(v3(0.62, 0, 0.5)).setY(0);
      let ground: number | null = 0;
      if (n === 14 && t - A(14) < 1.2 && car) {   // the door swings open and Dale climbs out (the camera holds on the car, then whips to the hedge)
        car.updateMatrixWorld(true); const seat = carPt(car, SEAT.x, SEAT.floor, SEAT.z), out = carPt(car, -0.05, 0, -1.25);
        dale.position.copy(seat); dale.exit({ t0: A(14) + 0.55, seat, to: out, height: (SEAT.y - SEAT.floor) / CAR_S, heading: Math.PI / 2, dur: 0.62 });
        dale.scale.setScalar(CAR_S + (1 - CAR_S) * ease(cl((t - A(14) - 0.75) / 0.4)));
        dale.pose = { face: "m_worried", lookAt: v3(2, 1, -3) }; ground = null;
      } else if (n === 14) {   // hiding: squatted low behind the hedge, peeks at the lot, a nervous look back over his shoulder (toward us), then scans the lot left-right
        const kt = t - A(14), lot = v3(2, 0, -3); dale.position.set(LOT.crouch[0], 0, LOT.crouch[2]);
        const back = ease(cl((kt - 1.45) / 0.12)) * (1 - ease(cl((kt - 1.8) / 0.12))), scan = 0.6 * Math.sin((kt - 1.85) * 3.5) * ease(cl((kt - 1.85) / 0.3));
        const hL = heading(dale.position, lot), dH = heading(dale.position, v3(-0.5, 0, 4.2)) - hL, hB = hL + Math.atan2(Math.sin(dH), Math.cos(dH));
        fl.visible = true; fl.setOn(true); fl.position.set(dale.position.x + 0.3, 0.55, dale.position.z - 0.1); fl.lookAt(v3(2, 0.5, -3)); fl.updateMatrixWorld(true);   // the proven fixed aim: sweeping the beam flashed white frames   // never toggled: switching a light recompiles the shaders (a white frame)
        dale.pose = { heading: hL + (hB - hL) * 0.4 * back, crouch: 0.7 + 0.3 * ease(cl((kt - 1.2) / 0.3)), blink: (kt > 1.36 && kt < 1.43) || (kt > 2.02 && kt < 2.09),
          face: back > 0.5 ? "m_worried" : "m_squint", lookAt: v3(2 + 3.5 * scan, 1.0, -3).lerp(v3(-0.5, 0.9, 4.2), back), right: { obj: fa, hand: { grip: 0.016 } } };
      } else if (n === 15) { dale.position.set(LOT.crouch[0] + 0.4 * ease(k), 0, LOT.crouch[2]); snow.visible = false; fl.visible = true; fl.setOn(true);
        const aim = v3(Math.sin(k * 5) * 5, 0.6, -3 - Math.cos(k * 5) * 2); fl.position.set(dale.position.x + 0.35, 1.0, dale.position.z - 0.3); fl.lookAt(aim); fl.updateMatrixWorld(true);
        dale.pose = { heading: heading(dale.position, aim), crouch: 1 - ease(cl((t - A(15)) / 0.35)), face: "m_shock", lookAt: aim, right: { obj: fa, hand: { grip: 0.016 } } };
      } else if (n === 16 || n === 17) { ground = null; if (car) { seatIn(dale, car, n === 17 && k > 0.5 ? "m_shock" : "blink", undefined, { hands: true }); }
        fl.visible = true; fl.setOn(true); fl.position.set(cp.x + 0.05, 0.9, cp.z + 0.35); fl.lookAt(v3(cp.x - 1.2, 0.55, cp.z - 0.6)); fl.updateMatrixWorld(true);
      } else { dale.position.copy(stand); fl.visible = n === 18; if (n === 18) { fl.setOn(true); fl.position.copy(stand).add(v3(0.1, 0.9, 0.3)); fl.lookAt(wheel); }
        if (n === 18) { gauge.visible = true; gauge.userData.setValue(k > 0.5 ? 26 : 28); gauge.position.copy(wheel).add(v3(0.3, 0.05, 0)); gauge.lookAt(wheel.clone().add(v3(1, 0.3, 0))); gauge.updateMatrixWorld(true);
          dale.pose = { heading: heading(stand, wheel), legs: "crouch", face: k > 0.5 ? "m_baffled" : "m_squint", lookAt: wheel, right: { obj: GA(gauge), hand: { grip: 0.014 } } }; }
        else if (n === 19) { spray.visible = foam.visible = true; spray.position.copy(wheel).add(v3(0.7, 0.25, 0.25)); spray.lookAt(wheel); spray.updateMatrixWorld(true); foam.position.copy(wheel).add(v3(0.12, 0.2, 0.0)); spray.update(t, ctx.cam); foam.update(t);
          dale.pose = { heading: heading(stand, wheel), legs: "crouch", face: "m_squint", lookAt: wheel, right: { obj: sa, hand: { grip: 0.02 } } }; }
        else if (n === 20) { det.visible = true; det.position.copy(wheel).add(v3(0.6, 0.3 + 0.5 * ease((k - 0.55) / 0.2), 0.3 + 0.9 * ease((k - 0.55) / 0.2))); det.setAlert(k > 0.55 ? 1 : 0); det.update(t); det.updateMatrixWorld(true);
          dale.pose = { heading: heading(stand, wheel), face: k > 0.55 ? "m_angry" : "m_squint", lookAt: det.position, right: { obj: da, hand: { grip: 0.02 } } }; }
        else { gauge.visible = true; gauge.userData.setValue(26); gauge.position.copy(stand).add(v3(0, 1.0 + 0.1 * Math.sin(k * 9), 0.0)); gauge.rotation.set(0, Math.PI, 0); gauge.updateMatrixWorld(true);
          dale.pose = { heading: heading(stand, wheel), face: "m_angry", lookAt: ctx.cam.position, right: { obj: GA(gauge), hand: { grip: 0.014 } } }; } }
      LOTG.copy(gauge.position);
      if (n === 18) { bs.show(k > 0.5 ? { time: "7:00", temp: -6 } : { time: "12:00", temp: 14 }); bs.setGlow(k > 0.5 ? 0 : 1); }
      fl.update(t, ctx.cam); dale.update(t, ctx.cam); if (lsmoke) { lsmoke.update(t, ctx.cam); lsmoke.setLight(shot_tod(ctx.shot) === "night" ? "#7f9ad0" : "#ffe6d6", shot_tod(ctx.shot) === "night" ? "#2a3f78" : "#b08a9a"); }
      { const night = shot_tod(ctx.shot) === "night", hd = dale.headWorld(), tc = ctx.cam.position.clone().sub(hd).normalize();
        fill.position.copy(hd).addScaledVector(tc, 1.7).add(v3(0, 0.45, 0)); fill.intensity = night ? 7 : 4;
        rim.position.copy(hd).addScaledVector(tc, -3).add(v3(0, 2.6, 0)); rimT.position.copy(hd); rim.intensity = night ? 1.8 : 0.9; rim.color.set(night ? "#86adff" : "#ffc8a0"); }
      if (ground !== null) floatChk(key, "dale", dale, ground); floatChk(key, "cruiser", car, 0); } }; } };
};

// ------------------------------------------------------------------------------------------------ LAKE pad (10 11 28 30 31): the dev lake + the dev boat/trailer street pad, re-timed
const re = (src: ShotSpec, a: number, key: string): ShotSpec => ({ ...src, key, a });
function lakeMod(): SetModule[]  { const lk = DEVLAKE[0], tr = DEVLAKE[1], pick = (m: SetModule, k: string) => m.shots.find((s) => s.key === k)!;
  return [{ ...lk, name: "lakeW", shots: [re(pick(lk, "s30"), A(30), "s30"), re(pick(lk, "s31"), A(31), "s31")] },
    { ...tr, name: "trailerW", shots: [re(pick(tr, "tTrack"), A(10), "tTrack"), re(pick(tr, "tSnow"), A(11), "tSnow"), re(pick(tr, "tSpring"), A(28), "tSpring")] }]; };

const [lakeM, trailerM] = lakeMod();
export const SETS: SetModule[] = [townMod(false), bright(hillMod(), { sky: true, snow: ["h02", "h05"] }), bright(lotMod(), { snow: ["l14", "l15", "l16", "l17", "l18", "l19", "l20", "l21"], grade: NIGHTG }),
  bright(lakeM, {}), bright(trailerM, { sky: true, snow: ["tTrack", "tSnow"] })];

// ------------------------------------------------------------------------------------------------ overlay data (WinterOverlay.tsx)
/** the camera of the shot playing at t (the overlay projects world points with it) */
export function camAt(t: number): Cam | null {
  const w = WSHOTS.find((s) => t >= s.a && t < s.b) ?? WSHOTS[WSHOTS.length - 1];
  for (const m of SETS) for (const s of m.shots) if (Math.abs(s.a - w.a) < 1e-6) return s.cam(cl((t - w.a) / (w.b - w.a)), t);
  return null;
}
/** true once the town has been built (the overlay waits for it before it projects anything) */
export const townReady = () => TW !== null && HL !== null;
export const LABELS = [
  { s: A(11), e: B(11), text: "OVERNIGHT" }, { s: A(24), e: B(24), text: "TIME-LAPSE · 15 MIN" },
  { s: A(25), e: B(25), text: "OVERNIGHT · TIME-LAPSE" }, { s: A(26), e: B(26), text: "TIME-LAPSE · 1 HOUR" },
];
export type PanelSpec = { s: number; e: number; txt: (t: number) => { num: string; unit: string }; label?: string; at: (t: number) => THREE.Vector3 | null; dx?: number; dy?: number; col?: string };
const clicks25 = (t: number) => Math.floor(cl((t - A(25) - 0.2) / 1.7) * 6);
export const PANELS: PanelSpec[] = [
  { s: A(21), e: B(21), txt: () => ({ num: "26", unit: "PSI" }), label: "IN HIS TIRE", at: () => LOTG.clone().add(v3(0, 0.0, 0)), dx: -262, dy: 20 },
  { s: A(21), e: B(21), txt: () => ({ num: "35", unit: "PSI" }), label: "WHAT IT NEEDS", at: () => LOTG.clone().add(v3(0, 0.0, 0)), dx: 262, dy: 20, col: "#ffffff" },
  { s: A(24) + 0.25, e: B(24), txt: () => ({ num: "−14%", unit: "" }), label: "COLD AIR SHRINKS", at: () => (TW ? TW.G.spots.gloveOut.clone().add(v3(0, 0.55, 0)) : null), dy: -120 },
  { s: A(25) + 0.2, e: B(25), txt: (t) => ({ num: String(Math.max(-4, 56 - clicks25(t) * 10)), unit: "°F" }), label: "OUTSIDE", at: () => (TW ? signP() : null), dx: -150, dy: 330 },
  { s: A(25) + 0.2, e: B(25), txt: (t) => ({ num: String(32 - clicks25(t)), unit: "PSI" }), label: "AIR IN THE TIRE", at: () => (TW ? v3(5.55, 1.3, -32.95) : null), dx: 120, dy: -215 },
  { s: A(26) + 0.6, e: B(26), txt: () => ({ num: "−10", unit: "°F" }), label: "10 DEGREES COLDER", at: () => (TW ? TW.G.spots.wheelOut.clone().add(v3(0, 0.6, 0)) : null), dx: -250, dy: 10 },
  { s: A(26) + 0.9, e: B(26), txt: () => ({ num: "−1", unit: "PSI" }), label: "= 1 PSI LESS AIR", at: () => (TW ? TW.G.spots.wheelOut.clone().add(v3(0, 0.6, 0)) : null), dx: 250, dy: 10 },
];
