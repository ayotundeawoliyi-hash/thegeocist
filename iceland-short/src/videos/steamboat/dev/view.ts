// Preview harness for the steamboat sets and props (bundle this file alone with esbuild, serve it next to tex/ and
// cards/). window.setup(name) builds "world" (the Little Wren on the river, day), "items" (every prop on a plank
// floor, 8 m apart along x) or "plug" (the plug alone, for the card's hand prop); window.card(url, x, z) stands a
// card on the deck; window.cam(x, y, z, lx, ly, lz, fov, R) renders a view; window.bg(hex) sets a flat background.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, FXAAEffect } from "postprocessing";
import { N8AOPostPass } from "n8ao";
import { installSoftShadows, sunShadow } from "../../common/softshadow";
import { GradeEffect } from "../../yahoo/grade";
import { InkPass, NOINK } from "../../whitedeath/ink";
import { skyDome } from "../../yahoo/town";
import { AO, BLOOM, GRADE } from "../../pointing/dev/post";
import { littleWren, riverWorld } from "../world";
import { strongbox, plug, boiler, gold, contractDesk, telegraph, crate, coalPile, shovel, barrel, itemsReady, P } from "../items";
import { box, pbr, rng } from "../../barings/real";
import { sunSky, plankMat } from "../outdoor";

type V3 = [number, number, number];
const SUN = new THREE.Vector3(0.62, 0.55, 0.56).normalize();     // warm afternoon sun from the right-front, fairly low (long shadows)
let SKYSUN: [number, number] | null = null;                    // put the sky's sun disc in view: (right, up) in tan units of the camera
installSoftShadows();
const scene = new THREE.Scene(); const R = new THREE.Group(); scene.add(R);
const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 3000); cam.layers.enable(NOINK);
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ antialias: false, stencil: false, preserveDrawingBuffer: true });
r.setPixelRatio(devicePixelRatio); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
document.body.style.margin = "0"; document.body.appendChild(r.domElement);
cam.aspect = W / H; cam.updateProjectionMatrix();
let comp: EffectComposer;
function chain(grade: boolean) {
  comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType });
  const ao = new N8AOPostPass(scene, cam, W * devicePixelRatio, H * devicePixelRatio); Object.assign(ao.configuration, AO, { aoRadius: 0.8, intensity: 1.6 });
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(ao);
  comp.addPass(new InkPass(scene, cam, { widthNear: 3.6, widthFar: 2.4 }));
  comp.addPass(new EffectPass(cam, new BloomEffect(BLOOM), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
  comp.addPass(new EffectPass(cam, new FXAAEffect()));
  if (grade) comp.addPass(new EffectPass(cam, new GradeEffect(GRADE)));
}
const hemi = new THREE.HemisphereLight("#b9d3ff", "#9a8462", 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight("#ffe2b4", 3.6); scene.add(sun, sun.target);
const sky = sunSky(); sky.layers.set(NOINK);
const skyU = (sky.material as THREE.ShaderMaterial).uniforms;
function env() {
  const e = new THREE.Scene(); const s2 = sunSky(); (s2.material as THREE.ShaderMaterial).uniforms.sunDir.value.copy(SUN); s2.layers.set(0); e.add(s2);
  const g = new THREE.Mesh(new THREE.CircleGeometry(800, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8a7a5e" })); g.position.y = -3; e.add(g);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(e, 0.02, 0.1, 3000).texture; scene.environmentIntensity = 0.55;
}
function plankFloor(x0: number, x1: number, z0: number, z1: number) {
  const rr = rng(5);
  for (let x = x0; x < x1; x += 0.2) for (let z = z0; z < z1;) { const L = Math.min(z1 - z, 2 + rr() * 2.5); box(R, 0.188, 0.06, L - 0.012, plankMat(Math.floor(rr() * 5)), x + 0.1, -0.06, z + L / 2, 0.008); z += L; }
}
const Wd = window as unknown as Record<string, unknown>;
Wd.setup = async (name: string) => {
  if (name === "world") { scene.add(sky); R.add(riverWorld()); R.add(littleWren()); scene.fog = new THREE.Fog("#d8e8f2", 90, 650); chain(true); }
  else if (name === "items") {
    scene.add(sky); chain(true);
    plankFloor(-3, 50, -3, 4);
    const pl = plug(6); pl.position.set(0, 0, 0); R.add(pl);
    const sb = strongbox(); sb.position.set(48, 0, 0); R.add(sb);
    const bo = boiler({ stack: 2.0, light: true }); bo.position.set(8, 0, 1.5); R.add(bo);
    const go = gold(); go.position.set(16, 0, 0); R.add(go);
    const cd = contractDesk(); cd.position.set(24, 0, 0); R.add(cd);
    const tg = telegraph(); tg.position.set(32, 0, 0); R.add(tg);
    const c1 = crate(0.72); c1.position.set(39.4, 0, 0); c1.rotation.y = -0.3; R.add(c1);
    const cp = coalPile(30, 7); cp.position.set(40.6, 0, 0.3); R.add(cp);
    const sh = shovel(); sh.position.set(40.9, 0.45, 0.45); sh.rotation.set(0.3, 0.4, -0.35); R.add(sh);
    const ba = barrel(); ba.position.set(41.6, 0, -0.5); R.add(ba);
  } else if (name === "plug") { const pl = plug(10); pl.rotation.set(0.0, 0.3, 0.0); R.add(pl); chain(false); }
  R.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) m.receiveShadow = true; });
  env(); await itemsReady();
  Wd.ready = true;
};
/** a card (PNG with the figure's soles at 95.5 % of its height) standing at (x, z), facing the camera, casting the
 *  sun's shadow of its own silhouette; h = card height in metres (2.1 m: a 1.77 m figure) */
Wd.card = async (url: string, x: number, z: number, h = 2.1) => {
  const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const w = (h * t.image.width) / t.image.height;
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - h * (1 - 0.955), 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: false }));
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide });
  m.castShadow = true; m.layers.set(NOINK); m.renderOrder = 2; m.position.set(x, 0, z); m.userData.card = true; R.add(m);
  return true;
};
Wd.bg = (hex: string) => { scene.background = new THREE.Color(hex); };
Wd.skysun = (x: number, y: number) => { SKYSUN = isNaN(x) ? null : [x, y]; };
const frame = (c: V3, l: V3, fov: number, rad: number) => {
  cam.position.set(...c); cam.fov = fov; cam.lookAt(...l); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  sky.position.copy(cam.position);
  if (SKYSUN) { const f = new THREE.Vector3(), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(f); skyU.sunDir.value.copy(f.addScaledVector(rt, SKYSUN[0]).addScaledVector(u, SKYSUN[1]).normalize()); }
  else skyU.sunDir.value.copy(SUN);
  R.traverse((q) => { if (q.userData.card) q.lookAt(cam.position.x, q.position.y, cam.position.z); });
  const d = new THREE.Vector3(...l).sub(cam.position).setY(0).normalize(), at = cam.position.clone().addScaledVector(d, Math.min(rad, 30)).setY(0);
  sun.target.position.copy(at); sun.position.copy(at).addScaledVector(SUN, 60 + rad);
  sunShadow(sun, { R: rad, size: 0.7, map: 4096, near: 10, far: 160 + 2 * rad, bias: -0.0006, normalBias: 0.05 });
  scene.updateMatrixWorld(true); comp.render();
};
Wd.cam = (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 45, rad = 12) => frame([x, y, z], [lx, ly, lz], fov, rad);
Wd.dbg = { scene, R, cam, THREE, P };
