import * as THREE from "three";
import { assetsReady } from "../logos";
import { buildLook, VIEWS } from "../set";
import { makeView } from "./post";
import { faceCards } from "../cast2d";
(async () => {
  await assetsReady("");
  const q = new URLSearchParams(location.search), v = VIEWS[q.get("view") ?? "aerial"];
  const scene = new THREE.Scene();
  buildLook(scene);
  const cam = new THREE.PerspectiveCamera(v.fov, 1, 0.1, 2000);
  cam.position.set(...v.pos); cam.lookAt(...v.look);
  if (q.has("cx")) { const n = (k: string) => Number(q.get(k)); cam.position.set(n("cx"), n("cy"), n("cz")); cam.lookAt(n("tx"), n("ty"), n("tz")); }
  faceCards(scene, cam.position);
  const hemi = new THREE.HemisphereLight("#e3f0ff", "#b8a888", 1.45); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff1dc", 2.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  const F = new THREE.Vector3(...v.focus), dir = new THREE.Vector3(0.45, 1, 0.75).normalize(), Rr = q.get("view") === "aerial" ? 34 : 15;
  sun.position.copy(F).addScaledVector(dir, 80); sun.target.position.copy(F); scene.add(sun, sun.target);
  Object.assign(sun.shadow.camera, { left: -Rr, right: Rr, top: Rr, bottom: -Rr, near: 10, far: 200 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  if (v.interior) { hemi.groundColor.set("#efe9df"); hemi.color.set("#fbfaf6"); hemi.intensity = 2.0; sun.intensity = 1.1; }
  makeView(scene, cam).render(F, v.cInf * Number(q.get("dof") ?? 1));
  const cap = document.getElementById("cap")!; cap.textContent = q.get("cap") ?? v.cap;
  (window as unknown as { done: boolean }).done = true;
})();
