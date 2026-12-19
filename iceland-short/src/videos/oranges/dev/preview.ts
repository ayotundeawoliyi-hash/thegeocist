// Preview page for ONE orchard part on its own, in its light rig (light.ts), with the film's post chain (AO, bloom,
// neutral tone map, FXAA, the grade). window.cam(x, y, z, lx, ly, lz, fov, R) frames a view (set-local metres; R =
// half-size of the shadow box) and renders it; window.ready is set once the textures are in.
// A preview entry is three lines, e.g. dev/prev_grove.ts:
//   import { preview } from "./preview"; import { buildGrove } from "../sets/grove";
//   preview((R) => { R.add(buildGrove().root); }, "night");
import * as THREE from "three";
import { installSoftShadows, sunShadow } from "../../common/softshadow";
import { makeView } from "../../pointing/dev/post";
import { NOINK } from "../../whitedeath/ink";
import { skyDome } from "../../yahoo/town";
import { setTexBase, texReady } from "../common";
import { RIGS } from "../light";

type V3 = [number, number, number];
export function preview(build: (R: THREE.Group) => void, rig: keyof typeof RIGS) {
  installSoftShadows();
  (async () => {
    setTexBase("tex/", "sky/");
    const L = RIGS[rig];
    const scene = new THREE.Scene(); const R = new THREE.Group(); scene.add(R);
    const sky = skyDome(...L.sky); sky.layers.set(NOINK); scene.add(sky);
    build(R);
    R.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) { m.receiveShadow = true; } });
    await texReady();
    const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 3000); cam.layers.enable(NOINK);
    const view = makeView(scene, cam, { ink: false }); view.r.shadowMap.type = THREE.PCFShadowMap;
    scene.add(new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]));
    const key = new THREE.DirectionalLight(L.key[0], L.key[1]); scene.add(key, key.target);
    if (L.fog) scene.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]);
    const env = new THREE.Scene(); const s2 = skyDome(...L.sky); s2.layers.set(0); env.add(s2);
    const g = new THREE.Mesh(new THREE.CircleGeometry(800, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: L.hemi[1] })); g.position.y = -2; env.add(g);
    const pm = new THREE.PMREMGenerator(view.r); scene.environment = pm.fromScene(env, 0.02).texture; scene.environmentIntensity = L.env;
    const dir = new THREE.Vector3(...L.dir).normalize();
    const frame = (c: V3, l: V3, fov: number, r: number) => {
      cam.position.set(...c); cam.fov = fov; cam.lookAt(...l); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      sky.position.copy(cam.position);
      const d = new THREE.Vector3(...l).sub(cam.position).setY(0).normalize(), at = cam.position.clone().addScaledVector(d, Math.min(r, 30)).setY(0);
      key.target.position.copy(at); key.position.copy(at).addScaledVector(dir, 60 + r);
      sunShadow(key, { R: r, size: 0.6, map: 4096, near: 10, far: 160 + 2 * r, bias: -0.0006, normalBias: 0.06 });
      scene.updateMatrixWorld(true); view.render();
    };
    const W = window as unknown as Record<string, unknown>;
    W.cam = (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 45, r = 12) => frame([x, y, z], [lx, ly, lz], fov, r);
    W.dbg = { scene, R, cam, view, THREE };
    W.ready = true;
  })();
}
