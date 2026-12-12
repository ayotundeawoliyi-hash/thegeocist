// Preview page for stn/lab.ts ALONE: the lab with the film's lab lighting (sun off, two warm/cool point lights near
// the ceiling, a hemisphere light), the station sky as the environment map, the chart drawn at its final state, and
// the post chain without ink. window.cam(x, y, z, lx, ly, lz, fov) frames any view; window.ready when loaded.
import * as THREE from "three";
import { installSoftShadows } from "../../common/softshadow";
import { makeView } from "./post";
import { setTexBase, texReady, skySphere } from "../ptex";
import { assetsReady } from "../../yahoo/logos";
import { buildLab2 } from "../stn/lab";
import { chartDraw } from "../fx";

installSoftShadows();
(async () => {
  setTexBase("tex/", "sky/");
  await assetsReady("");
  const scene = new THREE.Scene();
  const lab = buildLab2(); scene.add(lab.root);
  lab.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.receiveShadow = true; m.castShadow = true; } });
  lab.chart.set("final", (g, w, h) => chartDraw(g, w, h, 1, 1));
  lab.lamps.forEach((m, i) => (m.emissiveIntensity = i % 2 === 0 ? 2.5 : 0.25));
  const sky = skySphere(0);
  await texReady();
  const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 3000); cam.layers.enable(3);
  const view = makeView(scene, cam, { ink: false }); view.r.shadowMap.type = THREE.PCFShadowMap;
  scene.add(new THREE.HemisphereLight("#b4d0ff", "#9a8f7c", 1.1));
  const l1 = new THREE.PointLight("#fff6e8", 14, 14, 1.4); l1.position.set(-1.2, 3.0, 0.6);
  const l2 = new THREE.PointLight("#e8f2ff", 10, 14, 1.4); l2.position.set(2.2, 3.0, 1.2); scene.add(l1, l2);
  scene.fog = new THREE.Fog("#cfe1f0", 160, 1100);
  const envScene = new THREE.Scene(); envScene.add(sky);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8c8a86" })); ground.position.y = -20; envScene.add(ground);
  const pm = new THREE.PMREMGenerator(view.r); scene.environment = pm.fromScene(envScene, 0.02, 0.1, 3000).texture; scene.environmentIntensity = 0.45;
  let calls = 0;
  const W = window as unknown as Record<string, unknown>;
  W.cam = (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 45) => {
    cam.position.set(x, y, z); cam.fov = fov; cam.lookAt(lx, ly, lz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    scene.updateMatrixWorld(true); view.r.info.autoReset = false; view.r.info.reset(); view.render(); calls = view.r.info.render.calls;
    console.log("draw calls", calls, "meshes", (() => { let n = 0; lab.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) n++; }); return n; })());
  };
  W.ready = true;
})();
