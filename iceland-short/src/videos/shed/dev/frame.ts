// dev harness: the Shed world at any frame (window.renderFrame(f) for the batch still script; renderShot(id, f) for a
// dissolve handle)
import * as THREE from "three";
import { assetsReady } from "../../yahoo/logos";
import { World } from "../world";
import { makeView } from "./post";
import { shotAt } from "../story";
import { CAPS } from "../captions";
(async () => {
  await assetsReady("");
  const scene = new THREE.Scene(); const w = new World(); scene.add(w.root);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.05, 1500);
  const view = makeView(scene, cam); w.initEnv(view.r);
  const cap = document.getElementById("cap")!;
  const W = window as unknown as Record<string, unknown>;
  W.renderShot = (id: number, f: number) => { w.update(id, f, cam, scene); view.render(); cap.textContent = ""; };
  W.renderFrame = (f: number) => {
    w.update(shotAt(f).id, f, cam, scene); view.render();
    const t = f / 30, c = CAPS.find((k) => t >= k.s - 0.05 && t < k.e - 0.05); cap.textContent = c ? c.t : "";
  };
  W.debugCam = (f: number, pos: number[], look: number[], fov = 40) => {
    w.update(shotAt(f).id, f, cam, scene); cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(look[0], look[1], look[2]); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); view.render();
  };
  W.qa = (f: number) => { const id = shotAt(f).id; w.update(id, f, cam, scene); return { id, ...w.qa(cam) }; };
  W.ready = true;
})();
