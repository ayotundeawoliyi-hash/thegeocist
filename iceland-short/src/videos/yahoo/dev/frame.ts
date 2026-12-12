// dev harness: the video world at any frame (window.renderFrame(f) for the batch still script)
import * as THREE from "three";
import { assetsReady } from "../logos";
import { World } from "../world";
import { makeView } from "./post";
import { shotAt, dofAt } from "../story";
import { CAPS } from "../captions";
(async () => {
  await assetsReady("");
  const scene = new THREE.Scene(); const w = new World(); scene.add(w.root);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);
  const view = makeView(scene, cam);
  const cap = document.getElementById("cap")!;
  (window as unknown as { renderFrame: (f: number) => void }).renderFrame = (f: number) => {
    const target = w.update(shotAt(f).id, f, cam, scene);
    view.render(target, dofAt(f));
    const t = f / 30, c = CAPS.find((k) => t >= k.s - 0.04 && t < k.e); cap.textContent = c ? c.w.map((x) => x.t).join(" ") : "";
  };
  (window as unknown as { ready: boolean }).ready = true;
})();
