// preview entry for stn/life.ts (bundle this file alone; see dev/preview.ts): the real viaduct (stn/track.ts) for
// context, a plain street-level ground, then the life part with its traffic placed at film second 20
// (window.lifeT(t) re-places it before the next render).
import * as THREE from "three";
import { preview } from "./preview";
import { build as track } from "../stn/track";
import { build, update } from "../stn/life";
import { STN, photo } from "../stn/common";
preview((R) => {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), photo({ name: "concrete_floor_01", tint: "#8a8e94", tile: 6, rough: 0.95 }, 3000, 3000));
  g.rotation.x = -Math.PI / 2; g.position.y = STN.street; g.receiveShadow = true; R.add(g);
  track(R); build(R); update(20);
  (window as unknown as Record<string, unknown>).lifeT = update;
}, { track: false });
