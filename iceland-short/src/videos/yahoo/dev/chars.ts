import * as THREE from "three";
import { assetsReady } from "../logos";
import { Char3, Pose3 } from "../chars3d";
import { Look } from "../people";
import { makeView } from "./post";
const CAST: [Look, Pose3][] = [
  [{ hair: "cap", eyes: "shades", mouth: "teeth", top: { kind: "jacket", col: "#6001d2", badge: "yahoo" }, shoes: "#7b2ff0", antenna: "#b46bff" }, { arms: "hips", legs: "stand", headYaw: 0.3 }],
  [{ hair: "grey", eyes: "round", mouth: "smirk", top: { kind: "suit", col: "#4b1a8c", col2: "#ffcc00", badge: "yahoo" }, shoes: "#3a2a5a", antenna: "#ffcc00" }, { arms: "front", legs: "stand" }],
  [{ hair: "cap", eyes: "happy", mouth: "grin", top: { kind: "vest", col: "#4285f4", badge: "google-icon" }, shoes: "#34a853", antenna: "#ea4335" }, { arms: "up", legs: "wide" }],
  [{ hair: "bob", eyes: "dot", mouth: "o", top: { kind: "tee", col: "#f3f3f3", print: "google" }, shoes: "#fbbc05", antenna: "#34a853" }, { arms: "wave", legs: "walkA" }],
  [{ hair: "cap", hairCol: "#5a3a26", eyes: "lidded", mouth: "flat", top: { kind: "hoodie", col: "#8e939c", badge: "facebook" }, shoes: "#1877f2", antenna: "#1877f2" }, { arms: "down", legs: "stand", prop: "phone" }],
  [{ hair: "bald", eyes: "wide", mouth: "smile", brows: true, top: { kind: "suit", col: "#5b636e", col2: "#00a4ef", badge: "microsoft-icon" }, shoes: "#222222", antenna: "#7fba00" }, { arms: "hold", legs: "stand", prop: "check", propText: "$44.6B" }],
  [{ hair: "spiky", eyes: "angry", mouth: "frown", top: { kind: "jacket", col: "#161616", badge: "verizon" }, shoes: "#ee0000", antenna: "#ee0000" }, { arms: "point", legs: "walkB" }],
  [{ hair: "bun", hairCol: "#3d2a22", eyes: "dot", mouth: "laugh", blush: true, top: { kind: "polo", col: "#ff8a1f", badge: "geocities" }, shoes: "#ffffff", antenna: "#ff8a1f" }, { arms: "shrug", legs: "stand" }],
];
(async () => {
  await assetsReady("");
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#8fc3f0");
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
  scene.add(new THREE.HemisphereLight("#e6f2ff", "#9a8a70", 1.6));
  const sun = new THREE.DirectionalLight("#fff3df", 2.4); sun.position.set(4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.bias = -0.0004; scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ color: "#e2d6c2" })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const q = new URLSearchParams(location.search), two = q.get("two");
  CAST.forEach(([l, p], i) => {
    const c = new Char3(l, p); const row = Math.floor(i / 4), col = i % 4;
    c.root.position.set((col - 1.5) * 0.85, 0, row ? -1.6 : 0); c.root.rotation.y = two ? -0.5 : 0; scene.add(c.root);
  });
  const n = (k: string, d: number) => Number(q.get(k) ?? d);
  cam.position.set(n("cx", 0), n("cy", 1.3), n("cz", 7.2)); cam.lookAt(n("tx", 0), n("ty", 0.55), n("tz", -0.6)); cam.fov = n("fov", 30);
  makeView(scene, cam).render();
  (window as unknown as { done: boolean }).done = true;
})();
