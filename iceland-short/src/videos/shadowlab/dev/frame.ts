// dev harness for the shadow lab: window.renderFrame(i) shows practice shot i (see SHOTS in ../lab)
import * as THREE from "three";
import { installSoftShadows } from "../../common/softshadow";
import { makeView } from "../../pointing/dev/post";
import { loadCards } from "../../pointing/cards";
import { NOINK } from "../../whitedeath/ink";
import { Lab, SHOTS } from "../lab";
installSoftShadows();
(async () => {
  await loadCards("chars/");
  const scene = new THREE.Scene(); const lab = new Lab(); scene.add(lab.root);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 1500); cam.layers.enable(NOINK);
  const view = makeView(scene, cam); view.r.shadowMap.type = THREE.PCFShadowMap;
  const pm = new THREE.PMREMGenerator(view.r); scene.environment = pm.fromScene(new (await import("three/examples/jsm/environments/RoomEnvironment.js")).RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const W = window as unknown as Record<string, unknown>;
  W.renderFrame = (i: number) => { lab.show(i, cam, scene); view.render(); };
  W.qa = (i: number) => { lab.show(i, cam, scene); return lab.cards.qa(SHOTS[i].cast, lab.root, cam); };
  W.ready = true;
})();
