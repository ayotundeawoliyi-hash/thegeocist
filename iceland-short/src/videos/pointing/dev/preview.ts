// Preview page for ONE station part (stn/*.ts) on its own: the sky, the afternoon light, stand-in platforms and
// track bed (grey slabs, a gravel-coloured plane) unless the part is that one, the two trains, and the ink/AO post
// chain of the real look. window.renderView("wide" | "med" | ...) frames a preset view; window.cam(...) any view.
import * as THREE from "three";
import { installSoftShadows, sunShadow } from "../../common/softshadow";
import { makeView } from "./post";
import { NOINK } from "../../whitedeath/ink";
import { setTexBase, texReady, skySphere } from "../ptex";
import { assetsReady } from "../../yahoo/logos";
import { bulletTrain } from "../bullet";
import { STN, SUN_DIR, PLATS, box, pbr, plane } from "../stn/common";

type V3 = [number, number, number];
/** preset views: camera, look-at, vertical fov, shadow radius */
export const VIEWS: Record<string, { cam: V3; look: V3; fov: number; R: number }> = {
  wide: { cam: [-7.6, 1.4, -22], look: [-0.4, 2.6, 2], fov: 46, R: 16 },          // the film's wide shot
  med: { cam: [-4.9, 1.35, -7.4], look: [-2.75, 1.85, -1.8], fov: 40, R: 8 },    // the film's medium close
  canopy: { cam: [-6.5, 1.6, 8], look: [-3, 3.0, 60], fov: 50, R: 30 },          // down our platform under the canopy
  across: { cam: [-2.0, 1.6, 30], look: [12, 2.5, 36], fov: 50, R: 25 },         // from our platform to P2
  back: { cam: [-1.5, 1.6, 22], look: [-20, 2.0, 34], fov: 50, R: 25 },          // to P0 behind us
  stair: { cam: [-1.3, 1.7, 40], look: [-4.5, 0.6, 52], fov: 50, R: 14 },        // the stairs and waiting room
  aerial: { cam: [-45, 38, -70], look: [0, 0, 40], fov: 45, R: 90 },             // overview of the whole station
  city: { cam: [-7.6, 1.4, -22], look: [60, 14, 200], fov: 46, R: 16 },         // the skyline behind the wide shot
  cityL: { cam: [-7.6, 1.4, -22], look: [-120, 10, 120], fov: 50, R: 16 },      // the skyline on the other side
};

export function preview(build: (R: THREE.Object3D) => void, o: { platforms?: boolean; track?: boolean; trains?: boolean } = {}) {
  installSoftShadows();
  (async () => {
    setTexBase("tex/", "sky/");
    await assetsReady("");
    const scene = new THREE.Scene(); const R = new THREE.Group(); scene.add(R);
    const yaw = Math.atan2(-0.59, 0.81) - Math.atan2(SUN_DIR.z, SUN_DIR.x);
    const sky = skySphere(yaw); sky.traverse((q) => q.layers.set(NOINK)); R.add(sky);
    // stand-ins for the parts this preview is not about
    if (o.platforms !== false) for (const p of PLATS) box(R, p.x1 - p.x0 - 0.1, 1.5, STN.pend - STN.end, pbr("#d6d3cc", { rough: 0.9 }), (p.x0 + p.x1) / 2, -1.5, (STN.end + STN.pend) / 2);
    if (o.track !== false) { const gp = plane(R, 60, STN.len, pbr("#a9a49a", { rough: 1 }), 0, STN.bed, 40, 0, -Math.PI / 2); gp.receiveShadow = true; box(R, 80, 1.2, STN.len, pbr("#a8a59e", { rough: 0.9 }), 0, -2.7, 40); }
    build(R);
    if (o.trains !== false) {
      const t = bulletTrain(4); t.root.position.set(STN.t1, STN.rail, STN.tip); R.add(t.root);
      const t2 = bulletTrain(4); t2.root.position.set(STN.t2, STN.rail, 24); R.add(t2.root);
    }
    R.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && q.layers.mask !== 1 << NOINK && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) m.receiveShadow = true; });
    await texReady();
    const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 3000); cam.layers.enable(NOINK);
    const view = makeView(scene, cam, { ink: true }); view.r.shadowMap.type = THREE.PCFShadowMap;
    scene.add(new THREE.HemisphereLight("#b4d0ff", "#9a8f7c", 0.75));
    const sun = new THREE.DirectionalLight("#fff1d8", 2.8); scene.add(sun, sun.target);
    scene.fog = new THREE.Fog("#cfe1f0", 160, 1100);
    const envScene = new THREE.Scene(); const sky2 = sky.clone(); sky2.traverse((q) => q.layers.set(0)); envScene.add(sky2);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8c8a86" })); ground.position.y = -20; envScene.add(ground);
    const pm = new THREE.PMREMGenerator(view.r); scene.environment = pm.fromScene(envScene, 0.02, 0.1, 3000).texture; scene.environmentIntensity = 0.45;
    const W = window as unknown as Record<string, unknown>;
    const frame = (c: V3, l: V3, fov: number, r: number) => {
      cam.position.set(...c); cam.fov = fov; cam.lookAt(...l); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      sky.position.copy(cam.position);
      // the shadow box sits on the floor a little way along the view
      const d = new THREE.Vector3(...l).sub(cam.position).setY(0).normalize(), at = cam.position.clone().addScaledVector(d, Math.min(r, 40)).setY(0);
      sun.target.position.copy(at); sun.position.copy(at).addScaledVector(SUN_DIR, 60 + r);
      sunShadow(sun, { R: r, size: 0.6, map: 4096, near: 10, far: 160 + 2 * r, bias: -0.0006, normalBias: 0.09 });
      scene.updateMatrixWorld(true); view.render();
    };
    W.renderView = (name: string) => { const v = VIEWS[name]; frame(v.cam, v.look, v.fov, v.R); };
    W.cam = (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 45, r = 20) => frame([x, y, z], [lx, ly, lz], fov, r);
    W.ready = true;
  })();
}
