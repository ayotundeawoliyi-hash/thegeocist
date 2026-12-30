// dev harness: the Barings world at any frame (window.renderFrame(f) for the batch still script)
import * as THREE from "three";
import { assetsReady } from "../../yahoo/logos";
import { World } from "../world";
import { makeView } from "./post";
import { shotAt, dofAt } from "../story";
import { CAPS } from "../captions";
(async () => {
  await assetsReady("");
  const scene = new THREE.Scene(); const w = new World(); scene.add(w.root);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 1500);
  const view = makeView(scene, cam); w.initEnv(view.r);
  const cap = document.getElementById("cap")!;
  (window as unknown as { renderFrame: (f: number) => void }).renderFrame = (f: number) => {
    const target = w.update(shotAt(f).id, f, cam, scene);
    view.render(target, dofAt(f), w.sepia);
    const t = f / 30, c = CAPS.find((k) => t >= k.s - 0.04 && t < k.e); cap.textContent = c ? c.w.map((x) => x.t).join(" ") : "";
  };
  (window as unknown as { debugCam: (f: number, pos: number[], look: number[]) => void }).debugCam = (f, pos, look) => {
    w.update(shotAt(f).id, f, cam, scene); cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(look[0], look[1], look[2]); cam.updateMatrixWorld(); view.render(undefined, 0, 0);
  };
  (window as unknown as { ready: boolean }).ready = true;
})();
