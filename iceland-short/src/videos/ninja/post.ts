// Light effects for the ninja sets: soft contact shade (GTAO), glow on lights (bloom), a grade (vignette, plum-tinted
// shadows). mountPost(gl, scene, cam, o) -> render(): call it in place of gl.render(scene, cam).
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { Pass } from "three/examples/jsm/postprocessing/Pass.js";

export type PostOpt = { cardLayer?: number; ao?: number; aoRadius?: number; bloom?: number; bloomAt?: number; vignette?: number; tint?: string; lift?: number; gam?: number; sat?: number; wash?: string; washK?: number };

const Grade = {
  uniforms: { tDiffuse: { value: null }, vig: { value: 0.5 }, tint: { value: new THREE.Color("#2d0a1a") }, lift: { value: 0.5 }, gam: { value: 1 }, sat: { value: 1 }, wash: { value: new THREE.Color("#ffffff") }, washK: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float vig, lift, gam, sat, washK; uniform vec3 tint, wash; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, sat);
      // night wash: the whole world takes the moon's blue-violet, but bright lamps and windows keep their own warm colour
      float keep = smoothstep(0.55, 0.95, l); c.rgb = mix(c.rgb, mix(c.rgb * wash * 1.25, vec3(l) * wash * 1.25, 0.35), washK * (1.0 - keep));
      c.rgb = pow(max(c.rgb, vec3(0.0)), vec3(gam)); l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));   // gam < 1 opens up the mids and shadows (whites stay put)
      float sh = pow(1.0 - clamp(l, 0.0, 1.0), 3.0); c.rgb += tint * sh * lift;                 // shadows are never black: they carry the tint
      vec2 q = (vUv - vec2(0.5, 0.48)) * vec2(1.0, 0.82); float v = smoothstep(0.32, 0.86, length(q));
      c.rgb = mix(c.rgb, c.rgb * (1.0 - vig) + tint * vig * 0.25, v); gl_FragColor = c; }`,
};

export function mountPost(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, o: PostOpt = {}) {
  const sz = gl.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(gl, rt); comp.setPixelRatio(1); comp.setSize(sz.x, sz.y);
  comp.addPass(new RenderPass(scene, cam));
  const ao = new GTAOPass(scene, cam, sz.x, sz.y); ao.blendIntensity = o.ao ?? 1;
  ao.updateGtaoMaterial({ radius: o.aoRadius ?? 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 16, screenSpaceRadius: false });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1.5, rings: 2, samples: 16 });
  // sprites, glows, light shafts and character cards must not shade the room: hide everything transparent in the AO passes
  const hid: THREE.Object3D[] = [];
  ao.overrideVisibility = function () { scene.traverse((ob) => { const m = (ob as THREE.Mesh).material as THREE.Material | undefined;
    if (!ob.visible) return; if (ob.userData.cutout || (ob as THREE.Points).isPoints || (ob as THREE.Line).isLine || (ob as THREE.Sprite).isSprite || (m && !Array.isArray(m) && (m.transparent || ((m as THREE.ShaderMaterial).isShaderMaterial && m.side === THREE.BackSide)))) { ob.visible = false; hid.push(ob); } }); };
  ao.restoreVisibility = function () { for (const ob of hid) ob.visible = true; hid.length = 0; };
  comp.addPass(ao);
  // character cards live on their own layer: drawn after the AO so the room's contact shade never lands on a face.
  // A depth-only pre-draw of the room (cutout-free) lets set pieces in front still hide them.
  if (o.cardLayer) { const L = o.cardLayer, depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
    comp.addPass(Object.assign(new (class extends Pass { render(r: THREE.WebGLRenderer, _w: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
      const ac = r.autoClear, bg = scene.background, hidden: THREE.Object3D[] = [];
      r.autoClear = false; r.setRenderTarget(read); r.clearDepth(); scene.background = null;
      scene.traverse((ob) => { const m = (ob as THREE.Mesh).material as THREE.Material | undefined; if (ob.visible && (ob.userData.cutout || (ob as THREE.Points).isPoints || (ob as THREE.Sprite).isSprite || (m && !Array.isArray(m) && m.transparent))) { ob.visible = false; hidden.push(ob); } });
      scene.overrideMaterial = depthOnly; r.render(scene, cam); scene.overrideMaterial = null; for (const ob of hidden) ob.visible = true;
      cam.layers.set(L); r.render(scene, cam); cam.layers.set(0);
      scene.background = bg; r.autoClear = ac; } })(), { needsSwap: false })); }
  const bloom = new UnrealBloomPass(sz.clone(), o.bloom ?? 0.5, 0.55, o.bloomAt ?? 0.9); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const g = new ShaderPass(Grade); g.uniforms.vig.value = o.vignette ?? 0.5; g.uniforms.tint.value = new THREE.Color(o.tint ?? "#2d0a1a").convertLinearToSRGB(); g.uniforms.lift.value = o.lift ?? 0.5; g.uniforms.gam.value = o.gam ?? 1; g.uniforms.sat.value = o.sat ?? 1; g.uniforms.wash.value = new THREE.Color(o.wash ?? "#ffffff").convertLinearToSRGB(); g.uniforms.washK.value = o.washK ?? 0; comp.addPass(g);
  return { render: () => comp.render(), ao, bloom, grade: g };
}
