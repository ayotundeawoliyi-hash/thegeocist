// dev harness: renderer + the same post chain as the video (ink -> lens blur -> bloom + neutral tone map -> FXAA)
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, FXAAEffect, BlendFunction } from "postprocessing";
import { InkPass, noInkFallback } from "../../whitedeath/ink";
import { LensPass } from "../../whitedeath/lensblur";
import { GradeEffect } from "../grade";
export function makeView(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
  const W = innerWidth, H = innerHeight;
  const r = new THREE.WebGLRenderer({ antialias: false, stencil: false });
  r.setPixelRatio(devicePixelRatio); r.setSize(W, H);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(r.domElement);
  cam.aspect = W / H; cam.updateProjectionMatrix();
  const comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType });
  const ink = new InkPass(scene, cam), lens = new LensPass(cam, { maxCoC: 34, nearScale: 1.2 });
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.65, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(ink); comp.addPass(lens);
  comp.addPass(new EffectPass(cam, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
  comp.addPass(new EffectPass(cam, new FXAAEffect()));
  const grade = new GradeEffect(); comp.addPass(new EffectPass(cam, grade));
  return { render: (focus?: THREE.Vector3, cInf = 0) => {
    noInkFallback(scene);
    if (focus) { const f = new THREE.Vector3(); cam.getWorldDirection(f); lens.focus = Math.max(0.3, focus.clone().sub(cam.position).dot(f)); }
    lens.cInf = cInf; grade.seed = (performance.now() % 1000) / 10; comp.render();
  } };
}
