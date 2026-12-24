// Dev harness for the hero props (sets/wprops.ts). One second per shot: frame = shot index * 30 + offset (lt = offset / 30).
// Render (from iceland-short/): ENTRY=src/videos/drive/dev/props.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
//  0 scrape macro   1 scrape wide   2 re-grow macro   3 frost grow   4 card front   5 card macro   6 scrape side (contact)
//  7 gauge close    8 gauge mid      9 sign street (flip) 10 sign mid (flip) 11 sign close  12 glove k=0  13 glove k=1
// 14 glove side     15 board front (writing) 16 board back 17 board flip 18 board wipe 19 thermostat + clock
// 20 thermometer    21 gauge + placard (shot 21) 22 lens frost 23 sign night 24 card held (grip anchors) 25 glove 3/4 low
import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { applyWinterLook } from "./winter";
import { phMat, needTex } from "./winterTown";
import { needPH, ph } from "./phProps";
import { creditCard, scrapeRig, peepholePath, frostGlass, tireGauge, bankSign, inflatedGlove, sandwichBoard, wallThermostat, wallClock, dialThermometer, tirePlacard, lensFrost, snowPillow } from "./wprops";
import { stippleNormal } from "./wprops_util";

needPH(["wooden_crate_01"]);
needTex(["garage_floor", "painted_brick"]);
const U: Record<string, (lt: number, cam: THREE.PerspectiveCamera) => void> = {};
function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), phMat("asphalt_04", 2, { rx: 26, ry: 26, bright: 1.1 })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; R.add(gnd);
  const snowM = new THREE.MeshStandardMaterial({ color: "#f3f6fa", roughness: 0.85, normalMap: stippleNormal(), normalScale: new THREE.Vector2(0.35, 0.35) }); snowM.normalMap!.repeat.set(6, 6);
  // ---- A: windshield pane + card scrape (pane tilted back like a windshield)
  { const A = new THREE.Group(); A.position.set(0, 0.9, 0); R.add(A);
    const fg = frostGlass({ w: 1.3, h: 0.75, maskRect: { x: 0.35, y: 0.15, w: 0.6, h: 0.45 }, maskRes: 1024, segs: 420 });
    fg.group.position.set(-0.65, 0, 0); fg.group.rotation.x = -0.55; A.add(fg.group);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: "#20252b", roughness: 0.5 })); frame.position.set(0, -0.02, 0); A.add(frame);
    const card = creditCard(); A.add(card);
    const path = peepholePath({ x: 0.65, y: 0.37, ang: Math.PI / 2, L: 0.2, n: 3, step: 0.045, t0: 0.0, dur: 0.42 });
    const rig = scrapeRig(fg, card, path, { t0: 0, t1: 1.3 });
    U.scrape = U.scrapeWide = U.scrapeSide = (lt) => { fg.setGrow(1); fg.setRegrow(0); rig.update(lt); };
    U.regrow = (lt) => { fg.setGrow(1); rig.update(1.3); fg.setRegrow(lt); };
    U.grow = (lt) => { rig.update(0); fg.setRegrow(0); fg.setGrow(lt); };
  }
  // ---- B: card on display
  { const B = new THREE.Group(); B.position.set(3, 0.8, 0); R.add(B);
    const c = creditCard(); c.rotation.x = -0.35; B.add(c);
    const c2 = creditCard(); c2.position.set(0.1, 0, 0); c2.rotation.set(-0.35, Math.PI, 0); B.add(c2);
    const c3 = creditCard(); c3.position.set(-0.08, 0.0, 0.05); c3.rotation.set(0.1, -1.2, 0.3); B.add(c3);
    // grip anchors visualised (thumb pad on the front, finger pad on the back) for the hand rig
    const c4 = creditCard(); c4.position.set(0.0, 0.12, 0.0); c4.rotation.set(-0.2, 0.3, 0.15); B.add(c4);
    const dot = (o: THREE.Object3D, col: string) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 12, 8), new THREE.MeshBasicMaterial({ color: col })); o.add(m); };
    dot(c4.userData.grip, "#ff3030"); dot(c4.userData.grip.userData.finger, "#30ff60"); dot(c4.userData.edge, "#3080ff");
  }
  // ---- C: gauges on a crate
  { const C = new THREE.Group(); C.position.set(6, 0, 0); R.add(C);
    ph(C, "wooden_crate_01", 0, 0, 0, { s: 1 });
    const g1 = tireGauge(); g1.position.set(-0.08, 0.357, -0.06); g1.rotation.set(-Math.PI / 2, 0, -0.3); C.add(g1);
    const g2 = tireGauge(); g2.position.set(0.12, 0.357, 0.06); g2.rotation.set(-Math.PI / 2, 0, 0.4); C.add(g2);
    U.gaugeClose = () => { g1.userData.setValue(26); g2.userData.setValue(32); };
    U.gaugeMid = (lt) => { g1.userData.setValue(32 - Math.floor(lt * 7)); g2.userData.setValue(0, false); };
  }
  // ---- D: bank sign on its pole
  { const D = new THREE.Group(); D.position.set(12, 0, -2); R.add(D);
    const s = bankSign({ mount: "pole" }); D.add(s.group);
    const sw = bankSign({ mount: "wall" }); sw.group.position.set(4, 4.2, -0.6); D.add(sw.group);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 0.3), phMat("red_brick_03", 1.5)); wall.position.set(4, 3, -0.75); D.add(wall);
    const from = { time: "8:59", temp: 56 }, to = { time: "9:00", temp: -4 };
    U.signStreet = U.signMid = (lt) => { s.setGlow(0); s.flip(from, to, lt - 0.1); sw.flip(from, to, lt - 0.1); s.shed(-1); };
    U.signClose = () => { s.setGlow(0); s.show({ time: "12:00", temp: -6 }); };
    U.signNight = () => { s.setGlow(1); s.show({ time: "12:00", temp: 14 }); };
    U.signShed = (lt) => { s.setGlow(0); s.show({ time: "7:00", temp: -6 }); s.shed(lt - 0.2); };
  }
  // ---- E: glove on snow with its chalk outline
  { const E = new THREE.Group(); E.position.set(17, 0, 0); R.add(E);
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), snowM); sp.rotation.x = -Math.PI / 2; sp.position.y = 0.002; sp.receiveShadow = true; E.add(sp);
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), phMat("garage_floor", 1.5)); ap.rotation.x = -Math.PI / 2; ap.position.y = 0.003; ap.receiveShadow = true; E.add(ap);
    const gl = inflatedGlove(); E.add(gl);
        U.glove0 = () => gl.shrink(0); U.glove1 = () => { gl.shrink(1); console.warn("GLOVE measured volume ratio k=1:", gl.volumeRatio(1).toFixed(4)); }; U.gloveSide = (lt) => gl.shrink(lt); U.glove34 = (lt) => gl.shrink(lt > 0.5 ? 1 : 0);
  }
  // ---- F: sandwich board
  { const F = new THREE.Group(); F.position.set(21, 0, 0); R.add(F);
    const b = sandwichBoard(); F.add(b);
    const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.07, 12), new THREE.MeshStandardMaterial({ color: "#f8f6ee", roughness: 0.95 })); chalk.castShadow = true; R.add(chalk);
    U.boardFront = (lt) => { b.pose({}); b.setFront({ wipe: 1, write: 0.35 + lt * 0.5 }); const tp = b.chalkTip(); chalk.visible = !!tp; if (tp) { R.worldToLocal(tp); chalk.position.copy(tp); chalk.rotation.set(0.9, 0, 0.5); chalk.translateY(0.035); } };
    U.boardBack = () => { b.pose({ spin: Math.PI }); b.setFront({ wipe: 1, write: 1 }); chalk.visible = false; };
    U.boardFlip = (lt) => { b.flip(lt); b.setFront({ wipe: 1, write: 1 }); chalk.visible = false; };
    U.boardWipe = (lt) => { b.pose({ rock: 0.0 }); b.setFront({ wipe: 0.2 + lt * 0.6, write: 0 }); chalk.visible = false; };
  }
  // ---- G: garage wall: thermostat, clock, placard; thermometer on a stake in snow
  { const Gw = new THREE.Group(); Gw.position.set(26, 0, 0); R.add(Gw);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.2), phMat("painted_brick", 1.2)); wall.position.set(0, 1.5, -0.1); wall.receiveShadow = true; Gw.add(wall);
    const th = wallThermostat(); th.position.set(-0.6, 1.5, 0); Gw.add(th);
    const ck = wallClock(); ck.position.set(0.2, 1.9, 0); Gw.add(ck);
    const pl = tirePlacard(); pl.position.set(1.2, 1.3, 0.0); Gw.add(pl);
    const gg = tireGauge(); gg.position.set(1.16, 1.24, 0.09); gg.rotation.set(0, -0.25, 0.08); Gw.add(gg);
    const sp = snowPillow(1.4, 0.12, 1.0, 5); sp.position.set(-0.6, 0, 1.2); Gw.add(sp);
    const tm = dialThermometer(); tm.position.set(-0.6, 0.08, 1.2); tm.rotation.y = 0.2; Gw.add(tm);
    U.wall = (lt) => { th.userData.set(68); ck.userData.setTime(10 + lt * 4, (lt * 240) % 60, (lt * 900) % 60); };
    U.thermo = (lt) => { tm.userData.setTemp(-4 - 10 * lt); };
    U.placard = () => { gg.userData.setValue(26); };
  }
  // ---- lens frost (in front of whatever camera)
  { const lf = lensFrost(); R.add(lf.mesh); lf.mesh.visible = false;
    U.lens = (lt, cam) => { lf.mesh.visible = true; lf.update(cam, lt); };
    const prev = U.signClose; U.signClose = (lt, cam) => { lf.mesh.visible = false; prev(lt, cam); };
  }
  return R;
}
const at = (k: string, a: number, pos: V3, look: V3, fov = 40, extra: Record<string, unknown> = {}) => ({ key: k, a, tod: "day" as const, sunEl: 24, sunAz: 0.9, shadowR: 3, near: 0.005, cam: (): Cam => ({ pos, look, fov }), ...extra });
const SHOTS = [
  at("scrape", 0, [0.07, 1.37, 0.03], [0.0, 1.215, -0.19], 40),
  at("scrapeWide", 1, [0.5, 1.55, 1.3], [0.0, 1.0, 0.1], 40),
  at("regrow", 2, [0.07, 1.37, 0.03], [0.0, 1.215, -0.19], 40),
  at("grow", 3, [0.0, 1.5, 1.2], [0.0, 1.05, 0.1], 40),
  at("cardFront", 4, [3.0, 0.92, 0.18], [3.0, 0.8, 0.0], 30),
  at("cardMacro", 5, [2.99, 0.86, 0.07], [2.985, 0.795, 0.01], 30),
  at("scrapeSide", 6, [0.42, 1.26, -0.12], [0.0, 1.22, -0.19], 30),
  at("gaugeClose", 7, [5.94, 0.6, 0.06], [5.925, 0.36, -0.065], 34),
  at("gaugeMid", 8, [6.45, 0.9, 0.85], [6.0, 0.36, 0.0], 40, { shadowR: 4 }),
  at("signStreet", 9, [14.5, 1.7, 22], [12.5, 4.6, -2], 40, { shadowR: 12 }),
  at("signMid", 10, [13.4, 3.4, 5.5], [12.0, 5.0, -2], 40, { shadowR: 6 }),
  at("signClose", 11, [12.3, 5.0, 2.4], [12.0, 5.1, -2], 40, { shadowR: 4 }),
  at("glove0", 12, [17.35, 0.32, 0.62], [17.0, 0.08, 0.0], 38, { shadowR: 2 }),
  at("glove1", 13, [17.35, 0.32, 0.62], [17.0, 0.08, 0.0], 38, { shadowR: 2 }),
  at("gloveSide", 14, [17.0, 0.12, 0.75], [17.0, 0.1, 0.0], 38, { shadowR: 2 }),
  at("boardFront", 15, [21.3, 1.0, 2.2], [21.0, 0.85, 0.0], 40),
  at("boardBack", 16, [21.3, 1.0, 2.2], [21.0, 0.85, 0.0], 40),
  at("boardFlip", 17, [22.2, 1.3, 2.6], [21.0, 0.8, 0.0], 40),
  at("boardWipe", 18, [21.2, 1.0, 1.9], [21.0, 0.85, 0.0], 40),
  at("wall", 19, [25.9, 1.65, 1.3], [25.85, 1.65, 0.0], 40),
  at("thermo", 20, [25.0, 1.15, 2.3], [25.4, 1.0, 1.2], 38),
  at("placard", 21, [27.2, 1.32, 0.42], [27.19, 1.29, 0.0], 40),
  at("lens", 22, [12.3, 5.0, 2.4], [12.0, 5.1, -2], 40, { shadowR: 4 }),
  at("signNight", 23, [13.4, 3.4, 5.5], [12.0, 5.0, -2], 40, { tod: "night", shadowR: 6 }),
  at("signShed", 24, [15.0, 2.2, 7.5], [12.5, 3.6, -2], 40, { shadowR: 6 }),
  at("glove34", 25, [17.32, 0.14, 0.4], [17.0, 0.08, 0.0], 38, { shadowR: 2 }),
];
let sc: THREE.Scene | null = null;
export const SETS: SetModule[] = [{ name: "props", ink: 0.0001, grade: { sat: -0.12, con: -0.02, bright: 0.02, vig: 0.12, bloom: 0.3, ao: 1.6, film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => {
    if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } applyWinterLook(sc, ctx.cam.position);
    const lt = ctx.t - ctx.shot.a; U[ctx.shot.key]?.(lt, ctx.cam);
  } }; },
  shots: SHOTS }];
