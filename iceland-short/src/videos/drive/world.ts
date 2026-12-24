// The world: every set module built once at the origin (only the current shot's set is visible), a Ricks-Clips
// gradient sky dome (sun / moon disc + glow, stars at night), a ring of puffy flat-bottomed clouds that follows the
// camera, the sun (shadowed directional light, placed relative to the camera view), hemisphere fill, a PMREM sky
// environment for smooth gradient shading + glossy car paint, fog the colour of the horizon, and the flat cast.
import { Rig, applyRig, patchShaders } from "./rig";
import * as THREE from "three";
import { Cast, Act, inSeat } from "./cast";

const DRIVERS = Array.from({ length: 12 }, (_, i) => `crowd_${String(i).padStart(2, "0")}_drive`);
const KIND_DRIVER: Record<string, string> = { rickshaw: "rickshaw_drive_content", samoaBus: "samoan_drive_content", kei: "salary_drive_content" };
function pickDriver(car: THREE.Object3D) {
  const k = car.userData.kind as string | undefined; if (k && KIND_DRIVER[k]) return KIND_DRIVER[k];
  let h = 0; for (const ch of car.uuid) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return DRIVERS[h % DRIVERS.length];
}
import { inkAll } from "./kit";
import { FPS, RUN, Shot, SetModule, SetInstance, Tod, V3, cl } from "./core";

type Pal = { top: string; mid: string; hor: string; glow: string; disc: number; moon: number; stars: number; key: string; keyI: number; el: number;
  hemiS: string; hemiG: string; hemiI: number; env: number; fog: string; fogN: number; fogF: number; cloud: string; cloudSh: string; tint: [number, number, number] };
export const PAL: Record<Tod, Pal> = {
  day: { top: "#1550cc", mid: "#5fa2f0", hor: "#e9f4fd", glow: "#ffffff", disc: 0, moon: 0, stars: 0, key: "#fff3e2", keyI: 2.6, el: 52, hemiS: "#cfe2ff", hemiG: "#6f8a4a", hemiI: 0.9, env: 0.55,
    fog: "#dcecf8", fogN: 70, fogF: 650, cloud: "#ffffff", cloudSh: "#b9cdea", tint: [1, 1, 1] },
  golden: { top: "#3a6ed2", mid: "#93b0e6", hor: "#ffd49e", glow: "#ffe6b8", disc: 1, moon: 0, stars: 0, key: "#ffc47e", keyI: 2.9, el: 16, hemiS: "#c8d4ff", hemiG: "#a8845e", hemiI: 0.85, env: 0.5,
    fog: "#f2d6b6", fogN: 70, fogF: 760, cloud: "#fff2e2", cloudSh: "#c6aec8", tint: [1, 0.97, 0.92] },
  dusk: { top: "#4a62d8", mid: "#a2a6ea", hor: "#ffd3c2", glow: "#ffe0c6", disc: 0.8, moon: 0, stars: 0.1, key: "#ffcfa8", keyI: 2.7, el: 13, hemiS: "#d9dcf6", hemiG: "#d8b49c", hemiI: 1.2, env: 0.55,
    fog: "#e8c8cc", fogN: 60, fogF: 640, cloud: "#fbe8ea", cloudSh: "#c4b8de", tint: [1, 0.98, 0.96] },
  night: { top: "#050d38", mid: "#0f2468", hor: "#3556a6", glow: "#9fb6ff", disc: 0, moon: 1, stars: 1, key: "#a9bfff", keyI: 1.15, el: 40, hemiS: "#5b78d6", hemiG: "#1b1d3c", hemiI: 0.9, env: 0.45,
    fog: "#1c3474", fogN: 45, fogF: 520, cloud: "#4a5ea8", cloudSh: "#202d66", tint: [0.82, 0.86, 1.0] },
  sunrise: { top: "#4f78d6", mid: "#e9a7bd", hor: "#ffcf8a", glow: "#fff0c8", disc: 1, moon: 0, stars: 0, key: "#ffb27a", keyI: 2.5, el: 9, hemiS: "#e8c8e8", hemiG: "#9a8a6a", hemiI: 0.9, env: 0.5,
    fog: "#f6d0b0", fogN: 70, fogF: 700, cloud: "#ffe8dc", cloudSh: "#d6a6c0", tint: [1, 0.95, 0.92] },
};
const V = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
/** a smooth cloud puff: dense sphere, very gentle lumps, flattened bottom, top white -> bottom soft blue-grey */
const cloudPuff = (r: number, seed: number) => {
  const g = new THREE.SphereGeometry(r, 40, 24), p = g.attributes.position, v = new THREE.Vector3(), col: number[] = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    v.multiplyScalar(1 + 0.05 * Math.sin(n.x * 5 + seed) * Math.sin(n.z * 4 + seed * 2)); if (v.y < -r * 0.2) v.y = -r * 0.2 + (v.y + r * 0.2) * 0.12; p.setXYZ(i, v.x, v.y, v.z);
    const t = THREE.MathUtils.clamp((v.y / r + 0.2) / 1.0, 0, 1); col.push(0.74 + 0.26 * t, 0.78 + 0.22 * t, 0.88 + 0.12 * t); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};
const SKY_VS = "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const SKY_FS = `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 glow; uniform vec3 sunD; uniform float disc; uniform float moon; uniform float stars; varying vec3 vD;
  float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main(){ vec3 d = normalize(vD); float y = d.y;
    vec3 c = mix(hor, mid, smoothstep(-0.02, 0.34, y)); c = mix(c, top, smoothstep(0.28, 0.95, y)); if (y < -0.02) c = hor;
    float s = max(0.0, dot(d, normalize(sunD)));
    c = mix(c, glow, pow(s, 7.0) * 0.55 * (disc + moon * 0.5) + pow(s, 40.0) * 0.35 * (disc + moon));
    c += vec3(1.0, 0.96, 0.85) * smoothstep(0.9993, 0.9996, s) * disc * 1.6;
    c += vec3(0.95, 0.97, 1.0) * smoothstep(0.99935, 0.9996, s) * moon * 1.4;
    vec3 q = floor(d * 300.0); c += vec3(step(0.9968, h(q)) * stars * smoothstep(0.05, 0.35, y));
    gl_FragColor = vec4(c, 1.0); }`;

export class World {
  scene = new THREE.Group();
  key = new THREE.DirectionalLight("#ffffff", 2);
  hemi = new THREE.HemisphereLight("#ffffff", "#888888", 1);
  focus = new THREE.Vector3(); dofScale = 0; exposure = 1; grade: import("./core").Grade = {};
  rig: Rig | null = null; shots: Shot[] = []; inst = new Map<string, SetInstance>(); sets: SetModule[];
  cast: Cast; castRoot = new THREE.Group();
  sky: THREE.Mesh; skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
    sunD: { value: new THREE.Vector3(0, 1, 0) }, disc: { value: 0 }, moon: { value: 0 }, stars: { value: 0 } };
  clouds = new THREE.Group(); cloudMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, vertexColors: true, fog: false, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.35 });
  envs = new Map<Tod, THREE.Texture>(); private envBusy = false;
  constructor(sets: SetModule[]) {
    this.sets = sets; if (RUN.rig) patchShaders();
    for (const S of sets) {
      const g = new THREE.Group(); g.name = "set:" + S.name; this.scene.add(g);
      const inst = S.build(g); inkAll(inst.root, S.ink ?? 0.0032); inst.root.visible = false; this.inst.set(S.name, inst);
      for (const sp of S.shots) this.shots.push({ ...sp, b: 0, set: S.name });
    }
    this.shots.sort((a, b) => a.a - b.a); this.shots.forEach((s, i) => (s.b = this.shots[i + 1]?.a ?? RUN.end));
    this.cast = new Cast(this.castRoot); this.scene.add(this.castRoot);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS }));
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.sky.userData.noInk = true; this.scene.add(this.sky);
    this.buildClouds(); this.scene.add(this.clouds);
    this.scene.add(this.key, this.key.target, this.hemi);
    this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.03; this.key.shadow.radius = 3;
  }
  private buildClouds() {
    let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) {
      const g = new THREE.Group(), a = (i / 26) * Math.PI * 2 + r() * 0.2, R = 700 + r() * 500, w = 70 + r() * 110, puffs = 4 + Math.floor(r() * 5);
      for (let k = 0; k < puffs; k++) { const pr = w * (0.17 + r() * 0.2), px = (k / (puffs - 1) - 0.5) * w * 1.2, py = Math.sin((k / (puffs - 1)) * Math.PI) * w * 0.16;
        const geo = cloudPuff(pr, k + i * 7);
        const p = new THREE.Mesh(geo, this.cloudMat); p.position.set(px, py + pr * 0.15, (r() - 0.5) * w * 0.3); p.scale.y = 0.68; p.userData.noInk = true; g.add(p); }
      g.position.set(Math.sin(a) * R, 80 + r() * 200, -Math.cos(a) * R); g.lookAt(0, g.position.y, 0); this.clouds.add(g);
    }
  }
  shotAt(t: number) { const f = RUN.pick && this.shots.find((x) => x.key === RUN.pick); if (f) return f; let s = this.shots[0]; for (const x of this.shots) if (t >= x.a) s = x; return s; }
  /** sky environment (PMREM) per time of day, made on first use */
  private env(renderer: THREE.WebGLRenderer | null, tod: Tod) {
    let e = this.envs.get(tod); if (e || !renderer || this.envBusy) return e ?? null;
    this.envBusy = true; const P = PAL[tod], sc = new THREE.Scene();
    const u = { top: { value: new THREE.Color(P.top) }, mid: { value: new THREE.Color(P.mid) }, hor: { value: new THREE.Color(P.hor) }, glow: { value: new THREE.Color(P.glow) }, sunD: { value: new THREE.Vector3(0.5, 0.4, -0.7) }, disc: { value: 0 }, moon: { value: 0 }, stars: { value: 0 } };
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: u, vertexShader: SKY_VS, fragmentShader: SKY_FS })));
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(90, 24), new THREE.MeshBasicMaterial({ color: RUN.neutral ? new THREE.Color("#a9a6a4") : new THREE.Color(P.hemiG).multiplyScalar(0.8) })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; sc.add(gnd);
    const pm = new THREE.PMREMGenerator(renderer); e = pm.fromScene(sc, 0.02).texture; pm.dispose(); this.envs.set(tod, e); this.envBusy = false; return e;
  }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderer: THREE.WebGLRenderer | null) {
    if (!this.shots.length) return null;
    const t = Math.min(f / FPS, RUN.end - 1e-3), S0 = this.shotAt(t), G9 = RUN.rig?.(t, S0.set, S0.key) ?? null, S = G9 ? { ...S0, sunDir: G9.sun ?? S0.sunDir, shadowR: G9.shR ?? S0.shadowR, dof: G9.dof ?? S0.dof } : S0, u = cl((t - S.a) / Math.max(1e-3, S.b - S.a)), P = PAL[S.tod];
    for (const [n, inst] of this.inst) inst.root.visible = n === S.set;
    const inst = this.inst.get(S.set)!;
    // camera
    const c = S.cam(u, t), pos = V(c.pos), look = V(c.look); const sh = S.shake ? S.shake(t) : 0;
    if (sh) { const sg = Math.floor(t * FPS) % 2 ? 1 : -1; pos.x += sh * sg; pos.y += sh * 0.6 * -sg; look.x += sh * 0.4 * sg; }
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = S.near ?? 0.08; cam.far = 6000; cam.updateProjectionMatrix();
    this.focus.copy(S.focus ? (typeof S.focus === "function" ? V(S.focus(t)) : V(S.focus)) : look); this.dofScale = S.dof ?? 0; this.exposure = S.exposure ?? 1; this.grade = this.sets.find((m) => m.name === S.set)?.grade ?? {};
    // sky, fog, environment
    scene.background = null; scene.fog = new THREE.Fog(P.fog, S.fog?.[0] ?? P.fogN, S.fog?.[1] ?? P.fogF);
    (renderer as THREE.WebGLRenderer).localClippingEnabled = true;
    const e = this.env(renderer, S.tod); scene.environment = e; (scene as unknown as { environmentIntensity: number }).environmentIntensity = P.env;
    const fwd = look.clone().sub(pos), cy = Math.atan2(fwd.x, fwd.z), az = cy + (S.sunAz ?? 2.6), el = ((S.sunEl ?? P.el) * Math.PI) / 180;
    const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    if (S.sunDir) { sunDir.set(...S.sunDir).normalize(); const g = ((S.shadowR ?? 18) * 2) / 2048 * 8; look.set(Math.round(look.x / g) * g, Math.round(look.y / g) * g, Math.round(look.z / g) * g); }
    RUN.sunNow = [sunDir.x, sunDir.y, sunDir.z];
    this.sky.position.copy(cam.position); const U = this.skyU;
    U.top.value.set(P.top); U.mid.value.set(P.mid); U.hor.value.set(P.hor); U.glow.value.set(P.glow); U.disc.value = P.disc; U.moon.value = P.moon; U.stars.value = P.stars;
    // the visible sun / moon sits low in front of the camera for golden, dusk, sunrise and night (backlit look); the light stays behind
    const vis = S.tod === "day" ? sunDir.clone() : new THREE.Vector3(Math.sin(cy + 0.35), S.tod === "night" ? 0.42 : 0.1, Math.cos(cy + 0.35)).normalize();
    U.sunD.value.copy(vis);
    this.clouds.position.set(cam.position.x, 0, cam.position.z); this.cloudMat.color.set(P.cloud); this.cloudMat.emissive.set(P.cloud); this.cloudMat.emissiveIntensity = S.tod === "night" ? 0.25 : 0.45;
    // sun light + fill
    this.key.position.copy(look).addScaledVector(sunDir, 150); this.key.target.position.copy(look);
    const R = S.shadowR ?? 18, sc = this.key.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 500; sc.updateProjectionMatrix();
    this.key.color.set(P.key); this.key.intensity = P.keyI; this.hemi.color.set(P.hemiS); this.hemi.groundColor.set(P.hemiG); this.hemi.intensity = P.hemiI;
    // set animation, then the cast in set-local coordinates
    inst.root.updateMatrixWorld(true);
    inst.update?.({ t, u, shot: S, cam });
    if (RUN.look) { const L = RUN.look; this.key.intensity *= L.sun; this.hemi.intensity *= L.fill; (scene as unknown as { environmentIntensity: number }).environmentIntensity *= L.env; }
    if (G9) applyRig(G9, renderer, scene, this.key, this.hemi, sunDir, R); this.rig = G9;
    this.scene.updateMatrixWorld(true);
    const list: Act[] = S.cast?.(t) ?? [];
    // every seated card on (or right by) a vehicle's driver / front-passenger seat uses the canonical placement
    // (face in the window, head under the roof); Act.seatFree opts out, cards elsewhere in a vehicle are left alone
    for (let i = 0; i < list.length; i++) {
      const a = list[i], ud = a.f?.userData;
      if (!a.f || a.seatFree || !(ud?.driverSeat instanceof THREE.Vector3) || !/_drive(_|$)/.test(a.k)) continue;
      const ds = ud.driverSeat as THREE.Vector3, ps = ud.passengerSeat as THREE.Vector3 | undefined;
      const dd = Math.hypot(a.x - ds.x, a.z - ds.z), dp = ps ? Math.hypot(a.x - ps.x, a.z - ps.z) : 99;
      if (Math.min(dd, dp) > 0.6) continue;
      const n = inSeat(a.f, a.k, dp < dd ? "passenger" : "driver");
      list[i] = { ...a, x: n.x, y: n.y, z: n.z, s: n.s, shadow: false };
    }
    if (S.autoDrivers !== false) list.push(...this.autoDrivers(list, inst.root, cam));
    this.cast.place(list, cam, inst.root, new THREE.Color(...P.tint));
    return S;
  }

  /** People driving: every visible vehicle in the set (anything with userData.driverSeat) gets a seated driver card
   *  unless it is a "hero" car the set handles itself: userData.noDriver (set by addDashboard / openDoor / crumple),
   *  an Act already parented to it (f: car) or near its seat, or the tourist / driver2 standing within 12 m of it.
   *  Choose the sprite with userData.driver = "<sprite>" (false = nobody). Shot.autoDrivers = false turns it off. */
  private vehicles = new Map<THREE.Object3D, THREE.Object3D[]>();
  private autoDrivers(list: Act[], root: THREE.Object3D, cam: THREE.Camera): Act[] {
    let cars = this.vehicles.get(root);
    if (!cars) { cars = []; root.traverse((o) => { if (o.userData?.driverSeat instanceof THREE.Vector3) cars!.push(o); }); this.vehicles.set(root, cars); }
    const out: Act[] = [], w = new THREE.Vector3(), a = new THREE.Vector3();
    const heroes = list.filter((x) => /^(tourist|driver2)/.test(x.k)).map((x) => (x.f ?? root).localToWorld(new THREE.Vector3(x.x, x.y ?? 0, x.z)));
    const actsW = list.map((x) => ({ x, p: (x.f ?? root).localToWorld(new THREE.Vector3(x.x, x.y ?? 0, x.z)) }));
    for (const car of cars) {
      const ud = car.userData;
      if (ud.noDriver || ud.driver === false) continue;
      let vis = true; for (let o: THREE.Object3D | null = car; o && vis; o = o.parent) { if (!o.visible) vis = false; if (o === root) break; }
      if (!vis) continue;
      car.getWorldPosition(w); if (w.distanceTo(cam.position) > 160) continue;
      if (actsW.some(({ x }) => x.f === car)) continue;
      const k = typeof ud.driver === "string" ? ud.driver : pickDriver(car), d = inSeat(car, k);
      a.set(d.x, d.y ?? 0, d.z); car.localToWorld(a);
      if (actsW.some(({ p }) => p.distanceTo(a) < 1.0)) continue;
      if (heroes.some((h) => h.distanceTo(w) < 12)) continue;
      out.push(d);
    }
    return out;
  }
}
