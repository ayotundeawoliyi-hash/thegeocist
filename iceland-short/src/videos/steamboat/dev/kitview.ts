// Preview harness for the kit-built steamboat set (bundle alone with esbuild; serve it next to tex/, sky/).
// window.setup("world" | "items"), window.kitguy(x, z) (the kit-built engineer, rebuilt
// toward each camera), window.skysun(right, up) (puts the painted sun in view), window.cam(x, y, z, lx, ly, lz, fov).
// No post chain: the kit's look is the renderer's own (neutral tone mapping, crisp sun shadow, ink by inverted hull).
import * as THREE from "three";
import { mountRiver, littleWren, banks, DECK_Y, type River } from "../river";
import { strongbox, plug, boiler, gold, contractDesk, telegraph, crate, coalPile, shovel, barrel, itemsReady } from "../items";
import { K } from "../kitpaint";
import { box } from "../../barings/real";
import { inkOutline } from "../kit/ink";
import { kitEngineer } from "../kitcast";

type V3 = [number, number, number];
const scene = new THREE.Scene(), R = new THREE.Group(); scene.add(R);
const W = innerWidth, H = innerHeight;
const cam = new THREE.PerspectiveCamera(75, W / H, 0.05, 3000);
const gl = new THREE.WebGLRenderer({ antialias: true, stencil: false, preserveDrawingBuffer: true });
gl.setPixelRatio(devicePixelRatio); gl.setSize(W, H); gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true;
document.body.style.margin = "0"; document.body.appendChild(gl.domElement);
const vig = document.createElement("div");
vig.style.cssText = "position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(40,20,10,0.28) 100%)";
document.body.appendChild(vig);
let RV: River; let SKY: [number, number] | null = null; const guys: { x: number; y: number; z: number; g?: THREE.Group }[] = [];
let deckY = DECK_Y;

const Wd = window as unknown as Record<string, unknown>;
Wd.setup = async (name: string) => {
  RV = mountRiver(scene, gl);
  if (name === "world") { R.add(banks()); R.add(littleWren()); deckY = DECK_Y; }
  else if (name === "items") {
    // a plank floor on a low pier over the water, every prop 8 m apart along x
    deckY = 0.6; const F = new THREE.Group(); F.position.y = deckY; R.add(F);
    box(F, 56, 0.3, 8, K.deck(), 21, -0.3, 0.5, 0.02);
    const put = (o: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; F.add(o); return o; };
    put(plug(6), 0, 0, 0.3);
    put(boiler({ stack: 2.0, light: true }), 8, 1.5);
    put(gold(), 16, 0);
    put(contractDesk(), 24, 0);
    put(telegraph(), 32, 0);
    put(crate(0.72), 39.4, 0, -0.3); put(coalPile(30, 7), 40.6, 0.3); put(barrel(), 41.6, -0.5);
    const sh = put(shovel(), 40.9, 0.45, 0.4, 0.45); sh.rotation.set(0.3, 0.4, -0.35);
    put(strongbox(), 48, 0, 0.25);
    F.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.receiveShadow = true; } });
    inkOutline(F, { width: 0.02, min: 3.2, max: 7 });
  }
  await RV.load("");
  await itemsReady();
  Wd.ready = true;
};
Wd.kitguy = (x: number, z: number) => { guys.push({ x, y: deckY, z }); return true; };
Wd.skysun = (x: number, y: number) => { SKY = isNaN(x) ? null : [x, y]; };
const frame = (c: V3, l: V3, fov: number) => {
  cam.position.set(...c); cam.fov = fov; cam.lookAt(...l); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  let ss: THREE.Vector3 | null = null;
  if (SKY) { const f = new THREE.Vector3(), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(f); ss = f.addScaledVector(rt, SKY[0]).addScaledVector(u, SKY[1]).normalize(); }
  for (const g of guys) { if (g.g) { R.remove(g.g); } g.g = kitEngineer(R, g.x, g.y, g.z, cam.position, RV.light.sunDir); }
  RV.update(3, cam, ss);
  scene.updateMatrixWorld(true); gl.render(scene, cam);
};
Wd.cam = (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 75) => frame([x, y, z], [lx, ly, lz], fov);
Wd.dbg = { scene, R, cam, THREE };
