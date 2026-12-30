// The Japan short's station: an elevated Tokyo-style Shinkansen station on a bright afternoon, in Rick's mix of real
// surfaces (photo concrete, gravel, corrugated metal) and cartoon colour, with ink on the 3D edges. Three island
// platforms under long steel canopies, four tracks, the story train at our platform and a second train parked across,
// the city around the viaduct. The parts live in stn/ and share the layout in stn/common.ts.
import * as THREE from "three";
import { NOINK } from "../whitedeath/ink";
import { skySphere } from "./ptex";
import { bulletTrain, BT, type Train } from "./bullet";
import { STN, SUN_DIR, box, pbr, signal, signTex, board } from "./stn/common";
import * as track from "./stn/track";
import * as platforms from "./stn/platforms";
import * as canopy from "./stn/canopy";
import * as signs from "./stn/signs";
import * as props from "./stn/props";
import * as structures from "./stn/structures";
import * as city from "./stn/city";
export { STN, SUN_DIR } from "./stn/common";

export class Station {
  root = new THREE.Group();
  train: Train;
  /** the second train, parked on track C */
  train2: Train;
  /** the signal the trainer points at (ahead of the nose) */
  sig: { g: THREE.Group; lamps: THREE.MeshStandardMaterial[] };
  /** the stop marker beside the cab */
  stop = new THREE.Vector3();
  sky: THREE.Mesh;
  private yaw0 = 0;
  constructor() {
    const R = this.root;
    // --- sky (sun in the picture turned to SUN_DIR)
    const yaw = Math.atan2(-0.59, 0.81) - Math.atan2(SUN_DIR.z, SUN_DIR.x);
    this.sky = skySphere(yaw); this.sky.traverse((o) => o.layers.set(NOINK)); R.add(this.sky); this.yaw0 = yaw;
    for (const part of [track, platforms, canopy, signs, props, structures, city]) part.build(R);

    // --- the stop marker beside the cab (the trainer's mark)
    const cabZ = STN.tip + BT.cabSeats[0][1];
    this.stop.set(-0.75, 0, cabZ);
    box(R, 0.08, 1.55, 0.08, pbr("#e8eaec", { rough: 0.4, metal: 0.4 }), -0.75, 0, cabZ);
    const stopT = signTex(0.45, 0.45, "#f2c419", [{ t: "16", x: 0.5, y: 0.52, size: 0.62, col: "#1a1a1a", font: "Montserrat, sans-serif" }]);
    const sb = board(R, 0.45, 0.45, stopT, "#1a1a1a"); sb.position.set(-0.75, 1.5, cabZ);
    const stopL = board(R, 0.45, 0.16, signTex(0.45, 0.16, "#ffffff", [{ t: "停止位置", x: 0.5, y: 0.55, size: 0.62, col: "#c0201a" }]), "#1a1a1a"); stopL.position.set(-0.75, 1.28, cabZ);

    // --- the departure signal ahead of the nose (green); the trainer points at it
    this.sig = signal(R, -0.95, STN.bed, STN.end - 8, 5.6, 0);

    // --- the trains: ours stopped at the marker, a second one parked across on track C
    this.train = bulletTrain(4); this.train.root.position.set(STN.t1, STN.rail, STN.tip); R.add(this.train.root);
    this.train2 = bulletTrain(4); this.train2.root.position.set(STN.t2, STN.rail, 24); R.add(this.train2.root);
    R.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && o.layers.mask !== 1 << NOINK) { if (m.receiveShadow === false && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) m.receiveShadow = true; } });
  }
  /** the sky drifts: the clouds slide left to right on screen at a steady 0.7 deg a second through the whole film
   *  (t = film seconds, so every shot continues the same drift). Turning the dome the other way about y moves it to
   *  screen-right for any level camera. */
  drift(t: number, cam: THREE.Camera) { this.sky.position.copy(cam.position); this.sky.rotation.y = this.yaw0 - 0.012 * t; }
  /** the standing spot in the cab (between the console and the seats) */
  cabStand() { const [x, z] = BT.cabStand; return new THREE.Vector3(STN.t1 + x, STN.rail + BT.cabFloor, this.train.root.position.z + z); }
  /** cab seat spots in world metres (x, floor y, z) */
  cabSpot(i: number) { const [x, z] = BT.cabSeats[i]; return new THREE.Vector3(STN.t1 + x, STN.rail + BT.cabFloor, this.train.root.position.z + z); }
  /** world spot (feet) of a passenger in window seat k of car c of a train (the seated card's soles sit below the sill) */
  seat(c: number, k: number, t: Train = this.train) { const s = t.seatsAt(c)[k]; const car = t.cars[c]; return new THREE.Vector3(t.root.position.x + s.x, STN.rail + 0.92, t.root.position.z + car.position.z + s.z); }
}
