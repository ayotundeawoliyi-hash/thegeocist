// look-dev harness for the station: window.renderFrame(n) shows preview shot floor(n / 1000) at frame n % 1000 (faces
// act over the frames), window.qa(n) runs the card overlap checks for the same frame.
import * as THREE from "three";
import { installSoftShadows, sunShadow } from "../../common/softshadow";
import { makeView } from "./post";
import { loadCards, Cards, type Put } from "../cards";
import { NOINK } from "../../whitedeath/ink";
import { setTexBase, texReady } from "../ptex";
import { Station, SUN_DIR, STN } from "../station";
import { faceAt, squashAt, hopAt } from "../acting";

type V3 = [number, number, number];
type Shot = { cam: V3; look: V3; fov: number; at: V3; R: number; cast: (f: number, st: Station) => Put[] };
const v = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
/** a floor spot seen from camera c at azimuth az (degrees; 0 = +z, positive toward +x = screen-left when looking down
 *  +z) and ground distance d */
const az = (c: V3, a: number, d: number): V3 => [c[0] + d * Math.sin((a * Math.PI) / 180), 0, c[2] + d * Math.cos((a * Math.PI) / 180)];
const C0: V3 = [-7.6, 1.4, -22];
const SHOTS: Shot[] = [
  // 0: the platform, wide: the trainer yells at the train, the rookie sweats, the conductor waits, a tourist films
  { cam: C0, look: [-0.4, 2.6, 2], fov: 46, at: [-3.5, 0, -6], R: 16, cast: (f) => [
    { who: "trainer", pose: "point", flip: true, face: faceAt([[0, "yell"]], f, 1), p: az(C0, 19, 11.5), sq: squashAt(f, 4) },
    { who: "rook", pose: "rest", face: faceAt([[0, "nervous"]], f, 2), p: az(C0, 12.5, 13.5) },
    { who: "cond", pose: "hips", face: faceAt([[0, "unimpressed"]], f, 3), p: az(C0, 15.5, 25) },
    { who: "tourist", pose: "phone", face: faceAt([[0, "giggle"]], f, 4), p: az(C0, 6.5, 19), flip: true },
  ] },
  // 1: the cab through the windshield: the trainer squeezed in, pointing ahead and yelling; the rookie in the seat
  { cam: [-2.1, 1.5, 3.25], look: [1.9, 1.5, 3.7], fov: 40, at: [1.5, 0, 3.5], R: 7, cast: (f, st) => [
    { who: "trainer", pose: "point", flip: true, face: faceAt([[0, "yell"]], f, 1), p: v(st.cabStand()), pool: false },
    { who: "rook", pose: "seat_rest", face: faceAt([[0, "nervous"]], f, 2), p: v(st.cabSpot(0)), pool: false },
  ] },
  // 2: medium close: "Signal, green!" and the rookie's side-eye (faces act: stern, the yell on the beat, a proud
  //    smirk after; the rookie blinks, goes suspicious, then nervous)
  { cam: [-4.9, 1.35, -7.4], look: [-2.75, 1.85, -1.8], fov: 40, at: [-2.6, 0, -1.5], R: 7, cast: (f) => [
    { who: "trainer", pose: f < 20 ? "rest" : f < 64 ? "point" : "cross", flip: true, face: faceAt([[0, "unimpressed"], [18, "yell"], [64, "smirk"]], f, 1), p: [-2.25, 0, -2.6], sq: squashAt(f, 20, 0.88) * squashAt(f, 40, 0.93), hop: hopAt(f, 18, 7, 0.08) },
    { who: "rook", pose: "rest", face: faceAt([[0, "bored"], [22, "oh"], [34, "suspicious"], [70, "nervous"]], f, 2), p: [-3.55, 0, -1.4], sq: squashAt(f, 22, 0.94) },
  ] },
];

installSoftShadows();
(async () => {
  setTexBase("tex/", "sky/");
  await loadCards("chars/");
  const scene = new THREE.Scene(); const st = new Station(); scene.add(st.root);
  const cards = new Cards(); st.root.add(cards.root);
  await texReady();
  const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 3000); cam.layers.enable(NOINK);
  const view = makeView(scene, cam, { ink: true }); view.r.shadowMap.type = THREE.PCFShadowMap;
  // light: afternoon sun from SUN_DIR, a blue sky fill, and the painted sky itself as the reflection environment
  const hemi = new THREE.HemisphereLight("#b4d0ff", "#9a8f7c", 0.75); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff1d8", 2.8); scene.add(sun, sun.target);
  scene.fog = new THREE.Fog("#cfe1f0", 160, 1100);
  const envScene = new THREE.Scene(); const sky2 = st.sky.clone(); sky2.layers.set(0); sky2.traverse((o) => o.layers.set(0)); envScene.add(sky2);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8c8a86" })); ground.position.y = -20; envScene.add(ground);
  const pm = new THREE.PMREMGenerator(view.r); scene.environment = pm.fromScene(envScene, 0.02, 0.1, 3000).texture; scene.environmentIntensity = 0.45;
  cards.sun = SUN_DIR.clone().negate();
  const W = window as unknown as Record<string, unknown>;
  const show = (n: number) => {
    const s = SHOTS[Math.floor(n / 1000)], f = n % 1000;
    cam.position.set(...s.cam); cam.fov = s.fov; cam.lookAt(...s.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    st.sky.position.copy(cam.position);
    const at = new THREE.Vector3(...s.at);
    sun.target.position.copy(at); sun.position.copy(at).addScaledVector(SUN_DIR, 60);
    sunShadow(sun, { R: s.R, size: 0.6, map: 4096, near: 20, far: 110, bias: -0.0006, normalBias: 0.09 });
    const list = s.cast(f, st); cards.sync(list, cam);
    st.root.updateMatrixWorld(true);
    return list;
  };
  W.renderFrame = (n: number) => { show(n); view.render(); };
  W.qa = (n: number) => { const list = show(n); return cards.qa(list, st.root, cam); };
  // debug switches: the train's shadow, the sun, the ambient occlusion
  W.dbg = (k: string) => {
    if (k === "trainNoCast") st.train.root.traverse((o) => { o.castShadow = false; });
    if (k === "trainNoRecv") st.train.root.traverse((o) => { o.receiveShadow = false; });
    if (k === "noSun") sun.visible = false;
    if (k === "noInk" && view.ink) view.ink.enabled = false;
    if (k === "inkMask" && view.ink) view.ink.debug = 1;
    if (k === "noAO") view.ao.enabled = false;
    if (k === "noInner") st.train.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).side === THREE.BackSide) m.visible = false; });
    if (k === "noEnv") scene.environmentIntensity = 0;
    if (k === "flat") st.train.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.MeshStandardMaterial).map) { const mm = m.material as THREE.MeshStandardMaterial; mm.map = null; mm.color.set("#ff00ff"); mm.needsUpdate = true; } });
  };
  W.ready = true;
  void STN;
})();
