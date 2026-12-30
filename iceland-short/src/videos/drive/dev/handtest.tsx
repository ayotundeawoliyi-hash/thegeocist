// Turntable of every character: 8 directions, all hand shapes. Frame = character * 10 + hand set (0 rest, 1 open out, 2 raised, 3 point, 4 grip low).
import * as THREE from "three";
import { Composition, registerRoot } from "remotion";
import { RUN, SetModule } from "../core";
import { makeShort } from "../Short";
import { RHand, RoadPuppet, needRoadPuppets } from "../sets/rpuppet";
const WHO = ["mailman", "neighbor", "boss", "cop", "cop2", "digger", "crane", "driver", "barber"]; needRoadPuppets(WHO); RUN.end = 100; RUN.neutral = true; RUN.caps = [];
const DIRS = [0, 45, 90, 135, 180, -135, -90, -45], ACTS: Record<string, RHand>[] = [{}, { L: { k: "open", at: [-150, 176] }, R: { k: "open", at: [150, 176] } }, { L: { k: "open", at: [-118, 70] }, R: { k: "open", at: [118, 70] } }, { L: { k: "point", at: [-150, 170] }, R: { k: "fist", at: [96, 150] } }, { L: { k: "fist", at: [-60, 250], front: true }, R: { k: "fist", at: [70, 130], front: true } }];
const SETS: SetModule[] = [{ name: "t", ink: 0.0001, shots: [{ key: "t", a: 0, tod: "day", dof: 0, cam: () => ({ pos: [0, 2.0, 13], look: [0, 2.0, 0], fov: 32 }) }], build: (root) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: "#c9d2d8" })); w.position.z = -1.5; root.add(w);
  const P = WHO.map((n) => DIRS.map((_, i) => { const p = new RoadPuppet(n); p.position.set((i % 4 - 1.5) * 1.05, i < 4 ? 2.35 : 0.35, 0); root.add(p); return p; }));
  return { root, update: (c) => { const f = Math.round(c.t * 30), w = Math.floor(f / 10), a = f % 10; P.forEach((row, k) => row.forEach((p, i) => { p.visible = k === w; if (p.visible) { p.pose = { face: "neutral", dir: DIRS[i], look: 0, blink: false, ...ACTS[a] }; p.update(1, c.cam); } })); } }; } }];
const C = makeShort(SETS); registerRoot(() => <Composition id="Dev" component={C} durationInFrames={300} fps={30} width={1080} height={1080} />);
