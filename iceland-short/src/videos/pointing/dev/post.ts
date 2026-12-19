// dev harness: renderer + the post chain (ambient occlusion -> bloom on emissives + neutral tone map -> FXAA ->
// a light grade with no grain, no colour fringing). Deep focus: no lens blur.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, FXAAEffect, BlendFunction } from "postprocessing";
import { N8AOPostPass } from "n8ao";
import { GradeEffect } from "../../yahoo/grade";
import { InkPass } from "../../whitedeath/ink";
export const AO = { aoRadius: 1.2, distanceFalloff: 1.0, intensity: 2.0, halfRes: true, denoiseSamples: 8, denoiseRadius: 10, aoSamples: 16, gammaCorrection: false, color: new THREE.Color("#1c1420") };
export const BLOOM = { blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 5, radius: 0.55 };
// lift / roll: Rick's blacks sit near 30 and highlights near 206 (Y'); ours were 8 and 243 (ricks-clips-check)
export const GRADE = { grain: 0, vig: 0.16, ca: 0, perc: 1, lift: 0.06, roll: 0.06 };
export function makeView(scene: THREE.Scene, cam: THREE.PerspectiveCamera, o: { ink?: boolean } = {}) {
  const W = innerWidth, H = innerHeight;
  const r = new THREE.WebGLRenderer({ antialias: false, stencil: false });
  r.setPixelRatio(devicePixelRatio); r.setSize(W, H);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(r.domElement);
  cam.aspect = W / H; cam.updateProjectionMatrix();
  const comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType });
  const ao = new N8AOPostPass(scene, cam, W * devicePixelRatio, H * devicePixelRatio); Object.assign(ao.configuration, AO);
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(ao);
  // ink on the 3D world's edges (Rick's sets have black outlines on every desk, door and chair); cards, sky and
  // effect sprites sit on the NOINK layer
  const ink = o.ink ? new InkPass(scene, cam) : null; if (ink) comp.addPass(ink);
  comp.addPass(new EffectPass(cam, new BloomEffect(BLOOM), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
  comp.addPass(new EffectPass(cam, new FXAAEffect()));
  comp.addPass(new EffectPass(cam, new GradeEffect(GRADE)));
  return { r, ink, ao, comp, render: () => comp.render() };
}
