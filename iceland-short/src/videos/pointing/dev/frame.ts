// dev harness: the Japan pointing world at any frame (window.renderFrame(f) for the batch still script; renderShot(id, f) for a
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
  W.texts = (f: number) => { w.update(shotAt(f).id, f, cam, scene); const out: { name: string; url: string }[] = []; const seen = new Set<unknown>();
    w.root.traverse((o) => { const n = o.userData.text as string | undefined; const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; const img = m?.map?.image as HTMLCanvasElement | undefined;
      if (n && img && img.toDataURL && !seen.has(img)) { seen.add(img); out.push({ name: n, url: img.toDataURL("image/png") }); } }); return out; };
  W.where = (f: number, name: string) => { w.update(shotAt(f).id, f, cam, scene); const out: number[][] = [];
    w.root.traverse((o) => { if (o.userData.text === name) { const v = new THREE.Vector3(); o.getWorldPosition(v); out.push([+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); } });
    return { cam: [cam.position.x, cam.position.y, cam.position.z].map((v) => +v.toFixed(2)), out }; };
  W.pick = (f: number, x: number, y: number) => { w.update(shotAt(f).id, f, cam, scene); cam.updateMatrixWorld(); const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), cam);
    return rc.intersectObject(scene, true).slice(0, 4).map((h) => { const o = h.object as THREE.Mesh, m = o.material as THREE.MeshStandardMaterial; const chain: string[] = []; let q: THREE.Object3D | null = o; while (q && chain.length < 4) { chain.push(q.type + (q.name ? ":" + q.name : "")); q = q.parent; }
      return { d: +h.distance.toFixed(2), p: [h.point.x, h.point.y, h.point.z].map((v) => +v.toFixed(2)), geo: o.geometry?.type, col: m?.color?.getHexString?.(), chain: chain.join("<"), text: o.userData.text }; }); };
  W.ready = true;
})();
