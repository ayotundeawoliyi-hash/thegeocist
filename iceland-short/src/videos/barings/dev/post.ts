// dev harness: renderer + the video's post chain (ambient occlusion -> lens blur -> bloom + neutral tone map -> FXAA -> grade)
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, FXAAEffect, BlendFunction } from "postprocessing";
import { N8AOPostPass } from "n8ao";
import { LensPass } from "../../whitedeath/lensblur";
import { GradeEffect } from "../../yahoo/grade";
export const aoPass = (scene: THREE.Scene, cam: THREE.PerspectiveCamera, W: number, H: number) => {
  const ao = new N8AOPostPass(scene, cam, W, H);
  Object.assign(ao.configuration, { aoRadius: 1.4, distanceFalloff: 1.2, intensity: 2.2, halfRes: true, denoiseSamples: 8, denoiseRadius: 10, aoSamples: 16, gammaCorrection: false, color: new THREE.Color("#1c1420") });
  return ao;
};
export function makeView(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
  const W = innerWidth, H = innerHeight;
  const r = new THREE.WebGLRenderer({ antialias: false, stencil: false });
  r.setPixelRatio(devicePixelRatio); r.setSize(W, H);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(r.domElement);
  cam.aspect = W / H; cam.updateProjectionMatrix();
  const comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType });
  const lens = new LensPass(cam, { maxCoC: 30, nearScale: 1.2 });
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.45, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.6 });
  const ao = aoPass(scene, cam, W * devicePixelRatio, H * devicePixelRatio);
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(ao); comp.addPass(lens);
  comp.addPass(new EffectPass(cam, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
  comp.addPass(new EffectPass(cam, new FXAAEffect()));
  const grade = new GradeEffect({ grain: 0.018, vig: 0.28, ca: 0.0025 }); comp.addPass(new EffectPass(cam, grade));
  return { r, render: (focus?: THREE.Vector3, cInf = 0, sepia = 0) => {
    if (focus) { const f = new THREE.Vector3(); cam.getWorldDirection(f); lens.focus = Math.max(0.3, focus.clone().sub(cam.position).dot(f)); }
    lens.cInf = cInf; grade.seed = (performance.now() % 1000) / 10; grade.sepia = sepia; comp.render();
  } };
}
