// Lake water for the winter short: a planar-mirror water surface (after three.js examples/objects/Water.js, MIT) rebuilt
// for a calm lake. Real planar reflection of the scene (sky dome, shore, dock, boat, Ron), distorted by a moving
// normal-mapped surface (three wind octaves + slow gust patches + small ring ripples from up to 8 sources), Schlick
// Fresnel with water's F0 0.02, sun glitter (a sharp specular core + a broad sheen, shadowed by the sun's shadow map),
// a scattering body colour, and a shallow edge: a baked lake-bed depth map makes the water clear over the shore so the
// pebbles show through, with a faint lapping line where it meets the beach. Fog-aware.
//
//   const w = new LakeWater({ size: 6000, normals, depth: { tex, box } }); scene.add(w);
//   each frame: w.tick(t, sunDir, camera)   (time drives the waves; the mirror renders once per frame in onBeforeRender)
//   w.setRipple(i, x, z, amp, phase)          ring ripples (boat hull, dock piles, bobber)
import * as THREE from "three";

const SEA = /* glsl */`
uniform float swell;        // height of an open sea (0 = a lake)
uniform vec4 bow;           // a ship under way: x, z of the stem at the waterline, half breadth, speed (0 = none); it points to +z
float wv(vec2 q, float t, out vec2 g) { float h = 0.0; g = vec2(0.0);
  #define WV(dx, dz, L, A, S) { vec2 D = vec2(dx, dz); float k = 6.28318 / L, s = dot(D, q) * k + t * S, e = exp(sin(s) - 1.0) * A * 1.7; h += e - A * 0.8; g += D * (k * cos(s) * e); }
  WV(0.42, 0.907, 37.0, 0.30, 0.9) WV(-0.62, 0.785, 23.0, 0.20, 1.2) WV(0.86, 0.51, 13.1, 0.13, 1.7) WV(-0.2, 0.98, 7.7, 0.075, 2.2) WV(0.97, -0.24, 4.6, 0.04, 2.9)
  return h; }
float hullW(float s) { return bow.z * pow(max(sin(clamp(s / 74.0 / 0.188, 0.0, 1.0) * 1.5708), 0.0001), 0.77) * step(0.0, s); }
// x: height of the wave the ship pushes up, y: how much foam lies there
vec2 wake(vec2 p) { if (bow.w <= 0.0) return vec2(0.0); float s = bow.y - p.y, x = abs(p.x - bow.x), H = hullW(s), a = max(s, 0.0), c = H + 0.35 + 0.30 * a * exp(-a / 60.0), w = 0.75 + 0.055 * a, on = smoothstep(-0.7, 0.5, s);
  float r = (x < c ? 1.0 : exp(-pow((x - c) / w, 2.0))) * on, side = exp(-max(x - H, 0.0) / (0.5 + 0.03 * a)) * on, r2 = exp(-pow((x - c * 1.0 - 2.2 - 0.12 * a) / (w * 1.2), 2.0)) * on * smoothstep(3.0, 12.0, s);
  float lace = exp(-pow((x - c) / (0.42 + 0.055 * a), 2.0)) * on;
  float front = exp(-(p.x - bow.x) * (p.x - bow.x) * 1.5 - (s + 0.15) * (s + 0.15) * 1.2);
  return vec2(0.62 * r * exp(-a / 26.0) + 0.45 * front + 0.2 * r2 * exp(-a / 40.0), (0.8 * lace * exp(-a / 30.0) + 0.8 * side * exp(-a / 90.0) + 0.45 * r2 * exp(-a / 30.0) + 0.7 * front)); }
`;
const VS = /* glsl */`
uniform float time; varying vec2 flat2;
${SEA}
uniform mat4 textureMatrix;
varying vec4 mirrorCoord;
varying vec4 worldPosition;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
void main() {
  mirrorCoord = modelMatrix * vec4(position, 1.0);
  worldPosition = mirrorCoord.xyzw;
  flat2 = worldPosition.xz; mirrorCoord = textureMatrix * mirrorCoord; vec3 pos2 = position;
  if (swell > 0.0) { vec2 g; float far2 = 1.0 - smoothstep(180.0, 420.0, length(worldPosition.xz - cameraPosition.xz)); pos2.y += (wv(flat2 + vec2(0.0, bow.w * time), time, g) * swell + wake(flat2).x) * far2; worldPosition.y += pos2.y; }
  vec4 mvPosition = modelViewMatrix * vec4(pos2, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
  #include <shadowmap_vertex>
}`;
const FS = /* glsl */`
varying vec2 flat2;
${SEA}
uniform sampler2D mirrorSampler;
uniform sampler2D normalSampler;
uniform sampler2D depthMap;
uniform vec4 depthBox;      // x0, z0, width, depth (world metres) of the depth map
uniform float time;
uniform float waveScale;    // normal strength
uniform float distortionScale;
uniform vec3 sunColor;
uniform vec3 sunDirection;
uniform vec3 eye;
uniform vec3 deepColor;
uniform vec3 skyAmb;
uniform float level;
uniform vec4 ripples[8];    // x, z, amplitude, phase
uniform vec4 lamps[8];      // lamps over the water: place, strength (0 = none); each draws a broken golden streak toward the eye
uniform vec3 lampC;
varying vec4 mirrorCoord;
varying vec4 worldPosition;
#include <common>
#include <packing>
#include <bsdfs>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
vec3 nrm(vec2 uv) { return texture2D(normalSampler, uv).xyz * 2.0 - 1.0; }
void main() {
  #include <logdepthbuf_fragment>
  float t = time; vec2 p = worldPosition.xz, gS = vec2(0.0); float foam = 0.0, hS = 0.0;
  if (swell > 0.0) { p.y += bow.w * t; hS = wv(p, t, gS); vec2 wk = wake(flat2), wx = wake(flat2 + vec2(0.12, 0.0)), wz = wake(flat2 + vec2(0.0, 0.12)); gS = gS * swell + vec2(wx.x - wk.x, wz.x - wk.x) / 0.12 * 0.8;
    float n1 = texture2D(normalSampler, p / 5.5).r * 0.5 + texture2D(normalSampler, p.yx / 1.9 + 0.3).g * 0.32 + texture2D(normalSampler, p / 0.62).r * 0.18, cap = smoothstep(0.5, 0.9, swell) * smoothstep(0.30, 0.62, hS) * smoothstep(0.50, 0.62, texture2D(normalSampler, p / 47.0).r);
    float a = clamp(wk.y, 0.0, 1.0); foam = smoothstep(0.74 - a * 0.42, 1.0 - a * 0.36, n1 + 0.16 * a) * smoothstep(0.03, 0.22, a) + 0.75 * cap * smoothstep(0.5, 0.62, n1); foam = clamp(foam, 0.0, 1.0); }
  // slow gust patches: where the breeze touches the water the ripples are stronger (cat's paws), elsewhere glassy
  float gust = texture2D(normalSampler, p / 90.0 + vec2(t * 0.004, t * 0.003)).r;
  gust = 0.35 + 0.65 * smoothstep(0.35, 0.75, gust);
  vec3 n = nrm(p / 3.1 + vec2(t * 0.045, t * 0.031)) * 0.9
         + nrm(p / 1.15 + vec2(-t * 0.07, t * 0.052)) * 0.6
         + nrm(p / 0.47 + vec2(t * 0.11, -t * 0.09)) * 0.35
         + nrm(p / 9.0 + vec2(-t * 0.012, -t * 0.017)) * 0.7;
  vec2 slope = n.xy * waveScale * gust;
  // ring ripples
  for (int i = 0; i < 8; i++) {
    vec4 R = ripples[i]; if (R.z <= 0.0) continue;
    vec2 d = p - R.xy; float r = length(d) + 1e-4;
    float env = R.z * exp(-r * 0.35) * smoothstep(0.0, 0.6, r);
    slope += (d / r) * env * cos(r * 7.0 - t * 3.2 + R.w);
  }
  vec3 N = normalize(vec3(slope.x, 1.0, slope.y));
  if (swell > 0.0) { float dd = distance(eye, worldPosition.xyz); N = normalize(vec3(slope.x - gS.x * (1.0 - smoothstep(120.0, 700.0, dd) * 0.8), 1.0, slope.y - gS.y * (1.0 - smoothstep(120.0, 700.0, dd) * 0.8))); }
  vec3 toEye = eye - worldPosition.xyz; float dist = length(toEye); vec3 V = toEye / dist;
  // calm far water: the ripples average out with distance (keeps the far reflection of the hills crisp-ish)
  N = normalize(mix(N, vec3(0.0, 1.0, 0.0), smoothstep(60.0, 600.0, dist) * 0.75));
  float cosT = max(dot(V, N), 0.0);
  float F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
  vec2 distortion = N.xz * (0.0015 + 1.0 / (dist + 4.0)) * distortionScale;
  vec3 refl = texture2D(mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion).rgb;
  float shadow = getShadowMask();
  // sun glitter: sharp core + soft sheen
  vec3 Rv = reflect(-sunDirection, N);
  float sd = max(dot(V, Rv), 0.0);
  vec3 spec = sunColor * (pow(sd, 1400.0) * 90.0 + pow(sd, 160.0) * 3.0 + pow(sd, 24.0) * 0.12) * shadow;
  for (int i = 0; i < 8; i++) { vec4 L = lamps[i]; if (L.w <= 0.0) continue; vec3 q = L.xyz - worldPosition.xyz; float d2 = dot(q, q); float k = max(dot(V, reflect(-q / sqrt(d2), N)), 0.0); spec += lampC * L.w * (pow(k, 900.0) * 60.0 + pow(k, 120.0) * 2.2 + pow(k, 14.0) * 0.05) * 40.0 / (40.0 + d2); }
  // body colour: light scattered up from inside the water (sky + a little sun), darker in shadow
  vec3 body = deepColor * (skyAmb + sunColor * max(sunDirection.y, 0.0) * 0.35 * mix(0.55, 1.0, shadow));
  // shallow edge from the depth map
  vec2 duv = (p - depthBox.xy) / depthBox.zw;
  float dep = 30.0;
  if (duv.x > 0.0 && duv.x < 1.0 && duv.y > 0.0 && duv.y < 1.0) { float v = texture2D(depthMap, duv).r; dep = 4.0 * v * v; }
  float T = exp(-dep / 0.55) * (1.0 - F);                    // light from the bed that survives the trip
  float a = 1.0 - T;
  vec3 col = (F * (refl + spec) + (1.0 - F) * (1.0 - exp(-dep / 0.55)) * body) / max(a, 1e-3);
  // lapping line on the beach
  float lap = smoothstep(0.06, 0.0, dep) * (0.55 + 0.45 * sin(t * 1.4 + p.x * 0.8 + p.y * 0.5)) * smoothstep(0.0, 0.01, dep + 0.003);
  col = mix(col, vec3(0.92, 0.95, 0.97) * (skyAmb + sunColor * 0.4), lap * 0.5); a = max(a, lap * 0.5);
  if (swell > 0.0) { col += deepColor * vec3(0.55, 1.0, 0.95) * 0.55 * swell * smoothstep(0.1, 0.8, hS) * max(sunDirection.y, 0.2); col = mix(col, vec3(0.93, 0.96, 0.98) * (skyAmb * 0.42 + sunColor * 0.5 * mix(0.4, 1.0, shadow)), foam * 0.92); }
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export type DepthInfo = { tex: THREE.Texture; box: [number, number, number, number] };
export class LakeWater extends THREE.Mesh {
  readonly uni: Record<string, THREE.IUniform>;
  private rt: THREE.WebGLRenderTarget | null = null;
  private mirrorCam = new THREE.PerspectiveCamera();
  private textureMatrix = new THREE.Matrix4();
  private lastT = -1; private t = 0;
  constructor(o: { size?: number; normals: THREE.Texture; depth?: DepthInfo; level?: number; deep?: THREE.ColorRepresentation; waveScale?: number; distortion?: number; /** open sea: wave height factor, and a ship under way [x, z of the stem, half breadth, speed] */ swell?: number; bow?: [number, number, number, number] }) {
    const N0 = o.swell ? 420 : 1, S0 = o.size ?? 6000, geo = new THREE.PlaneGeometry(S0, S0, N0, N0); geo.rotateX(-Math.PI / 2);
    if (o.swell) { /* fine near the ship, coarse at the horizon */ const p = geo.attributes.position, f = (v: number) => { const u = (v / S0) * 2, a = Math.abs(u); return Math.sign(u) * (a < 0.8 ? 14 * (a / 0.8) + 76 * Math.pow(a / 0.8, 3) : 90 + (S0 / 2 - 90) * Math.pow((a - 0.8) / 0.2, 3)); }; for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)), 0, f(p.getZ(i))); }
    const empty = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); empty.needsUpdate = true;
    const uni = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, THREE.UniformsLib.lights, {
      mirrorSampler: { value: null }, normalSampler: { value: null }, depthMap: { value: null }, depthBox: { value: new THREE.Vector4(0, 0, 1, 1) },
      time: { value: 0 }, waveScale: { value: o.waveScale ?? 0.16 }, distortionScale: { value: o.distortion ?? 3.2 }, textureMatrix: { value: new THREE.Matrix4() },
      sunColor: { value: new THREE.Color("#fff0d8") }, sunDirection: { value: new THREE.Vector3(0, 1, 0) }, eye: { value: new THREE.Vector3() },
      deepColor: { value: new THREE.Color(o.deep ?? "#0d2a26") }, skyAmb: { value: new THREE.Color("#9fb8d6") }, level: { value: o.level ?? 0 },
      swell: { value: o.swell ?? 0 }, bow: { value: new THREE.Vector4(...(o.bow ?? [0, 0, 0, 0])) },
      lamps: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, lampC: { value: new THREE.Color("#ffa24a") },
      ripples: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) } }]);
    const mat = new THREE.ShaderMaterial({ name: "LakeWater", uniforms: uni, vertexShader: VS, fragmentShader: FS, lights: true, fog: true, transparent: true, depthWrite: true });
    super(geo, mat);
    this.uni = mat.uniforms; this.uni.normalSampler.value = o.normals; this.uni.depthMap.value = o.depth?.tex ?? empty;
    if (o.depth) this.uni.depthBox.value.set(...o.depth.box);
    this.uni.textureMatrix.value = this.textureMatrix;
    this.position.y = o.level ?? 0; this.receiveShadow = true; this.castShadow = false; this.userData.noInk = true; this.frustumCulled = false;
    this.renderOrder = 0;
    this.onBeforeRender = (renderer, scene, camera) => this.mirror(renderer, scene, camera as THREE.PerspectiveCamera);
  }
  setRipple(i: number, x: number, z: number, amp: number, phase = 0) { (this.uni.ripples.value as THREE.Vector4[])[i].set(x, z, amp, phase); }
  setLamp(i: number, x: number, y: number, z: number, k: number, c?: string) { (this.uni.lamps.value as THREE.Vector4[])[i].set(x, y, z, k); if (c) (this.uni.lampC.value as THREE.Color).set(c); }
  tick(t: number, sunDir: THREE.Vector3, sunColor?: THREE.Color) { this.t = t; this.uni.time.value = t; this.uni.sunDirection.value.copy(sunDir).normalize(); if (sunColor) this.uni.sunColor.value.copy(sunColor); }
  private mirror(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const eyeP = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld); this.uni.eye.value.copy(eyeP);
    if (this.lastT === this.t && this.rt) return;   // one mirror render per frame (post passes may render the scene again)
    this.lastT = this.t;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const W = Math.max(256, Math.round(size.x * 0.6)), H = Math.max(256, Math.round(size.y * 0.6));
    if (!this.rt || this.rt.width !== W || this.rt.height !== H) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0 }); this.uni.mirrorSampler.value = this.rt.texture; }
    const mpos = new THREE.Vector3().setFromMatrixPosition(this.matrixWorld), normal = new THREE.Vector3(0, 1, 0);
    const view = new THREE.Vector3().subVectors(mpos, eyeP); if (view.dot(normal) > 0) return;
    // mirror camera: reflect the eye and its look target through the water plane
    const rot = new THREE.Matrix4().extractRotation(camera.matrixWorld);
    const look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(eyeP);
    const reflP = eyeP.clone(); reflP.y = 2 * mpos.y - reflP.y; const reflT = look.clone(); reflT.y = 2 * mpos.y - reflT.y;
    const up = new THREE.Vector3(0, 1, 0).applyMatrix4(rot); up.y = -up.y;
    const mc = this.mirrorCam; mc.position.copy(reflP); mc.up.copy(up); mc.lookAt(reflT); mc.far = camera.far; mc.near = camera.near; mc.updateMatrixWorld(); mc.projectionMatrix.copy(camera.projectionMatrix);
    this.textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); this.textureMatrix.multiply(mc.projectionMatrix); this.textureMatrix.multiply(mc.matrixWorldInverse);
    // oblique near plane at the water surface (Lengyel)
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, mpos); plane.applyMatrix4(mc.matrixWorldInverse);
    const clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), pm = mc.projectionMatrix, q = new THREE.Vector4();
    q.x = (Math.sign(clip.x) + pm.elements[8]) / pm.elements[0]; q.y = (Math.sign(clip.y) + pm.elements[9]) / pm.elements[5]; q.z = -1; q.w = (1 + pm.elements[10]) / pm.elements[14];
    clip.multiplyScalar(2 / clip.dot(q)); pm.elements[2] = clip.x; pm.elements[6] = clip.y; pm.elements[10] = clip.z + 1 - 0.003; pm.elements[14] = clip.w;
    const cur = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, xr = renderer.xr.enabled;
    this.visible = false; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.rt); renderer.state.buffers.depth.setMask(true); renderer.clear(); renderer.render(scene, mc);
    this.visible = true; renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = auto; renderer.setRenderTarget(cur);
  }
}
/** bake a lake-bed depth map for the shallow edge: height(x, z) sampled over box -> v = sqrt(clamp(depth / 4)) */
export function bakeDepth(height: (x: number, z: number) => number, box: [number, number, number, number], res: [number, number], level = 0): DepthInfo {
  const [x0, z0, w, d] = box, [nx, nz] = res, data = new Uint8Array(nx * nz * 4);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + ((i + 0.5) / nx) * w, z = z0 + ((j + 0.5) / nz) * d;
    const dep = Math.max(0, level - height(x, z)), v = Math.round(255 * Math.sqrt(Math.min(1, dep / 4))), o = (j * nx + i) * 4; data[o] = data[o + 1] = data[o + 2] = v; data[o + 3] = 255; }
  const tex = new THREE.DataTexture(data, nx, nz, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return { tex, box };
}
