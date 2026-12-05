// The gravity hill world: sets + the 2D cast posed per frame from the shot list (story.ts), photographed sky + HDRI light,
// sun by time of day, and the gravity-hill trick: the world group is pitched by TILT in illusion shots (camera stays level).
import * as THREE from "three";
import { buildSets, Sets, roadY, groundY } from "./sets";
import { Cast, Act, HAND_HALF } from "./cast";
import { inkAll, mesh, mat } from "../apple/lib";
import { tx } from "./assets";
import { FPS, shotAt, U, ease, Tod, applePos, hatchZ, balePos, busZ, beamLen, signWipe, tiltAt, pourK, trickleLen, LASER } from "./story";

type Pal = { sky: "day" | "night"; skyK: [number, number, number]; sun: string; sunI: number; el: number; side: number; hemiS: string; hemiG: string; hemiI: number; env: number; fog: string; fogN: number; fogF: number; tint: [number, number, number] };
const PAL: Record<Tod, Pal> = {
  noon: { sky: "day", skyK: [1, 1, 1], sun: "#fff2dc", sunI: 2.9, el: 52, side: 0.7, hemiS: "#cfe4ff", hemiG: "#7a8a4a", hemiI: 0.7, env: 0.55, fog: "#cfe0f2", fogN: 160, fogF: 1300, tint: [1, 1, 1] },
  gold: { sky: "day", skyK: [1.06, 0.9, 0.74], sun: "#ffc890", sunI: 2.8, el: 20, side: 0.85, hemiS: "#ffe0c0", hemiG: "#6a6a3a", hemiI: 0.6, env: 0.45, fog: "#ecd6bc", fogN: 140, fogF: 1100, tint: [1, 0.95, 0.88] },
  night: { sky: "night", skyK: [0.34, 0.4, 0.62], sun: "#a8c0ff", sunI: 1.25, el: 38, side: -0.9, hemiS: "#4a5c90", hemiG: "#1a2232", hemiI: 0.7, env: 0.16, fog: "#16213b", fogN: 50, fogF: 600, tint: [0.55, 0.62, 0.85] },
  dawn: { sky: "day", skyK: [0.98, 0.86, 0.86], sun: "#ffd4b4", sunI: 2.2, el: 14, side: 0.6, hemiS: "#d8d0f0", hemiG: "#5a5a4a", hemiI: 0.65, env: 0.45, fog: "#e6d0c8", fogN: 140, fogF: 1100, tint: [0.94, 0.92, 0.98] },
};
const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const tiltM = (tilt: number, pz: number) => new THREE.Matrix4().makeTranslation(0, roadY(pz), pz).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeTranslation(0, -roadY(pz), -pz));
const SKY_V0 = 1 - 2248 / 4096; // the sky photo is the top of an equirect panorama, cropped just below the horizon

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#fff0d8", 2.7);
  hemi = new THREE.HemisphereLight("#bcdcff", "#7a8a4a", 0.7);
  w: Sets; cast: Cast; dofScale = 2.0;
  sky: THREE.Mesh; skyU: { map: { value: THREE.Texture | null }; k: { value: THREE.Color }; rot: { value: number } };
  lantern: THREE.Group; lanternL = new THREE.PointLight("#ffb860", 7, 12, 1.6); porchL = new THREE.PointLight("#ffc880", 10, 16, 1.6);
  private env: Partial<Record<"day" | "night", THREE.Texture>> = {};
  private wheels = new Map<THREE.Object3D, THREE.Object3D[]>();
  constructor() {
    this.w = buildSets(this.root);
    const W = this.w;
    this.cast = new Cast(this.root);
    // photographed sky dome (Poly Haven HDRI, tonemapped) that travels with the camera
    this.skyU = { map: { value: null }, k: { value: new THREE.Color(1, 1, 1) }, rot: { value: 0.12 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D map; uniform vec3 k; uniform float rot; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); float u = fract(atan(d.x, -d.z) / 6.2831853 + 0.5 + rot); float v = asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5;
          float t = clamp((v - ${SKY_V0.toFixed(5)}) / ${(1 - SKY_V0).toFixed(5)}, 0.002, 0.998); vec3 c = texture2D(map, vec2(u, t)).rgb * k; gl_FragColor = vec4(c, 1.0); }` }));
    this.sky.userData.noInk = true; this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.root.add(this.sky);
    // the teacher's lantern by the laser level (night)
    this.lantern = new THREE.Group(); W.world.add(this.lantern);
    mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 12), mat("#2a2c34", 0.5, 0.5), 0, 0.025, 0, this.lantern); const gl = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.8) }), 0, 0.15, 0, this.lantern); gl.userData.noInk = true;
    mesh(new THREE.ConeGeometry(0.11, 0.09, 12), mat("#2a2c34", 0.5, 0.5), 0, 0.3, 0, this.lantern); this.lanternL.position.set(0, 0.4, 0); this.lantern.add(this.lanternL);
    this.porchL.position.set(-4.3, 2.3, 0.9); W.house.add(this.porchL);
    // the mug + brush live in the root and follow the farmer's hand
    this.root.add(W.mug, W.brush); W.mug.scale.setScalar(1.5); W.brush.scale.setScalar(1.6);
    { const n = new Float32Array(W.trickleN * 2 * 3); for (let i = 0; i < n.length; i += 3) n[i + 1] = 1; W.trickle.geometry.setAttribute("normal", new THREE.BufferAttribute(n, 3)); }
    for (const v of [W.hatch, W.bus, ...W.queue]) { const l: THREE.Object3D[] = []; v.traverse((o) => { if (o.userData.wheel) l.push(o); }); this.wheels.set(v, l); }
    inkAll(W.bus, 0.0016); inkAll(W.barn, 0.0016); inkAll(W.hatch, 0.0016); W.queue.forEach((q) => inkAll(q, 0.0016));
    this.root.add(this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 4;
  }
  private spin(v: THREE.Object3D, dist: number) { for (const w of this.wheels.get(v) ?? []) w.rotation.x = -dist / (w.userData.wheel as number); }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    const t = f / FPS, S = shotAt(t), u = U(S, t), P = PAL[S.tod], W = this.w;
    for (const k of ["day", "night"] as const) if (!this.env[k]) { const src = tx("env_" + k); if (src) { const pm = new THREE.PMREMGenerator(renderer); this.env[k] = pm.fromEquirectangular(src).texture; pm.dispose(); } }
    scene.environment = this.env[P.sky] ?? null; (scene as unknown as { environmentIntensity: number }).environmentIntensity = S.inside ? 0.35 : P.env;
    scene.background = null; scene.fog = new THREE.Fog(P.fog, P.fogN, P.fogF);
    // world tilt (the illusion) about the shot's pivot; camera given in world-local coordinates
    const tilt = S.tilt ? S.tilt(t) : tiltAt(t), pz = S.pivot ?? 0;
    W.world.matrixAutoUpdate = false; W.world.matrix.copy(tiltM(tilt, pz)); W.world.matrixWorldNeedsUpdate = true;
    const c = S.cam(u, t), Mc = S.inside ? new THREE.Matrix4().makeTranslation(W.inside.position.x, W.inside.position.y, W.inside.position.z) : tiltM(S.camTilt ?? tilt, pz);
    const pos = V(c.pos).applyMatrix4(Mc), look = V(c.look).applyMatrix4(Mc);
    const sh = S.shake ? S.shake(t) : 0; pos.x += 0.025 * Math.sin(t * 0.9) + sh * Math.sin(t * 37); pos.y += 0.018 * Math.sin(t * 1.3 + 1) + sh * Math.sin(t * 29 + 1); look.x += sh * 0.6 * Math.sin(t * 23 + 2);
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = 0.08; cam.far = 5000; cam.updateProjectionMatrix();
    // sky
    this.sky.position.copy(cam.position); this.sky.visible = !S.inside; this.skyU.map.value = tx("sky_" + P.sky) ?? null; this.skyU.k.value.setRGB(...P.skyK);
    // sun: from behind the camera's shoulder so every shot is front-lit; shadows follow the look point
    const fwd = look.clone().sub(pos), cy = Math.atan2(fwd.x, fwd.z), az = cy + Math.PI + P.side, el = (P.el * Math.PI) / 180, R = S.shadowR ?? 25;
    this.sun.position.set(look.x + Math.sin(az) * Math.cos(el) * 150, look.y + Math.sin(el) * 150, look.z + Math.cos(az) * Math.cos(el) * 150); this.sun.target.position.copy(look);
    const sc = this.sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix();
    this.sun.color.set(P.sun); this.sun.intensity = S.inside ? 0 : P.sunI; this.hemi.color.set(P.hemiS); this.hemi.groundColor.set(P.hemiG); this.hemi.intensity = P.hemiI;
    this.dofScale = S.dof ?? (S.tod === "night" ? 1.4 : 2.0);
    this.story(S.key, t, S.tod === "night");
    this.root.updateMatrixWorld(true);
    // cast: the shot's actors + kids in the bus windows / on the bus seats
    const list: Act[] = [...(S.cast?.(t) ?? [])];
    const busOn = W.bus.visible && !S.inside, scream = t > 26.6;
    if (busOn) W.seats.forEach((st, i) => list.push({ k: `kids/k${(i * 5) % 23}`, f: W.bus, x: st[0], y: st[1], z: st[2], s: 0.66, hop: scream ? 0.06 * Math.abs(Math.sin(t * 11 + i * 1.7)) : 0 }));
    if (busOn && S.key === "climb") list.push({ k: "teacher_front_mad", f: W.bus, x: -0.62, y: 1.0, z: -3.15, s: 0.72, hop: 0.015 * Math.sin(t * 21) });
    if (S.inside) { (W.inside.userData.view as THREE.Texture).offset.x = t * 0.42; list.push({ k: t > 26.62 ? "teacher_up_mad" : "teacher_front_mad", f: W.inside, x: -0.52, y: -0.12, z: -5.0, s: 0.78, hop: 0.015 * Math.sin(t * 23) });
      let n = 0; for (let r = 0; r < 6; r++) for (const s of [-1, 1]) for (const j of [-1, 1]) { const front = r === 0; if (r === 2 && s === 1 && j === 1) { list.push({ k: "kid_up_scream", f: W.inside, x: s * 0.68 + j * 0.23, y: 0.6, z: -3.9 + r * 1.55, s: 0.62, hop: 0.34 * Math.abs(Math.sin(t * 7.5)) }); n++; continue; }
      list.push({ k: front ? (scream ? `kid_up_${j > 0 ? "scream" : "big_laugh"}` : "kid_rest_wow") : `kids/k${(n * 7) % 23}`, f: W.inside, x: s * 0.68 + j * 0.23, y: 0.42, z: -3.9 + r * 1.55, s: 0.62, hop: scream ? 0.045 * Math.abs(Math.sin(t * 12 + n * 1.3)) : 0.01 * Math.sin(t * 9 + n) }); n++; } }
    if (W.hatch.visible && S.key === "rolls") { const st = W.hatch.userData.seat as number[]; list.push({ k: t < 4.44 ? "kid_rest_oh" : t > 55 ? "kid_up_scream" : "kid_up_wow", f: W.hatch, x: st[0], y: st[1], z: st[2], s: 0.5 }); }
    const tint = new THREE.Color(...P.tint);
    const hs = this.cast.place(list, cam, W.world, groundY, tint);
    this.hands(S.key, t, hs[0]);
    return look;
  }
  /** props held by the farmer (the coffee mug, the paint brush) + the coffee itself */
  private hands(k: string, t: number, h?: THREE.Group) {
    const W = this.w; W.mug.visible = W.stream.visible = W.puddle.visible = W.trickle.visible = false; W.brush.visible = false; if (!h) return;
    const hand = (dx: number, dy: number, dz: number) => h.localToWorld(new THREE.Vector3(HAND_HALF.x + dx, HAND_HALF.y + dy, HAND_HALF.z + dz));
    if (k === "coffee") { const pk = pourK(t), yaw = h.rotation.y;
      W.mug.visible = true; W.mug.position.copy(hand(0.02, 0.04, 0.05));
      const lipAt = (q: number) => { W.mug.rotation.set(0, yaw, -1.9 * q); W.mug.updateMatrixWorld(true); return W.world.worldToLocal(W.mug.localToWorld(new THREE.Vector3(0.075, 0.08, 0))); };
      const lip = lipAt(pk), base = (() => { const d = new THREE.Object3D(); d.position.copy(h.position); d.rotation.y = -0.58; d.scale.copy(h.scale); d.updateMatrixWorld(true); const m = new THREE.Object3D(); m.position.copy(d.localToWorld(new THREE.Vector3(HAND_HALF.x + 0.02, HAND_HALF.y + 0.04, HAND_HALF.z + 0.05))); m.rotation.set(0, -0.58, -1.9); m.scale.setScalar(1.5); m.updateMatrixWorld(true); return W.world.worldToLocal(m.localToWorld(new THREE.Vector3(0.075, 0.08, 0))); })(), gy = (x: number, z: number) => roadY(z) + 0.02 - x * x * 0.0025;
      if (pk > 0.05) { W.stream.visible = true; W.stream.position.copy(lip); W.stream.scale.set(1.2, Math.max(0.01, lip.y - gy(lip.x, lip.z)), 1.2); }
      if (t > 13.55) { W.puddle.visible = true; const g = Math.min(1, (t - 13.55) / 1.1); W.puddle.position.set(base.x, gy(base.x, base.z) + 0.012, base.z); W.puddle.scale.setScalar(0.35 + 0.75 * g); }
      const L = trickleLen(t); if (L > 0.01) { W.trickle.visible = true; const pa = W.trickle.geometry.getAttribute("position") as THREE.BufferAttribute, N = W.trickleN;
        for (let i = 0; i < N; i++) { const sN = (i / (N - 1)) * L, z = base.z - 0.15 - sN, x = base.x + 0.12 * Math.sin(sN * 1.3 + 0.5) + 0.05 * Math.sin(sN * 3.7), w = 0.13 * (1 - 0.6 * Math.pow(sN / L, 3)) + 0.012, y = gy(x, z) + 0.016;
          pa.setXYZ(i * 2, x - w, y, z); pa.setXYZ(i * 2 + 1, x + w, y, z); } pa.needsUpdate = true; W.trickle.geometry.computeBoundingSphere(); } }
    if ((k === "brush" && t > 51.45) || k === "paint") { W.brush.visible = true; const wp = signWipe(t), act = wp > 0 && wp < 1;
      W.brush.position.copy(hand(act ? -0.2 + wp * 0.42 : 0, 0.18 + (act ? 0.05 * Math.sin(t * 24) : 0), -0.18)); W.brush.rotation.set(Math.PI / 2 - 0.5, h.rotation.y, act ? 0.25 * Math.sin(t * 24) : 0.1, "YXZ"); }
  }
  private story(k: string, t: number, night: boolean) {
    const W = this.w, at = (o: THREE.Object3D, x: number, z: number, dy = 0.012) => { o.position.set(x, roadY(z) + dy, z); };
    // the apple from the oak (hook + car shots), and again in the finale
    W.apple.visible = t < 6.45 || k === "rolls"; if (t < 6.45) { const a = applePos(t); W.apple.position.set(a[0], a[1], a[2]); W.apple.rotation.x = Math.min(0, a[2] + 3.2) / 0.12; }
    if (k === "rolls") { const z = 5 - 1.5 * Math.max(0, t - 55.2) ** 2; at(W.apple, -0.6, z, 0.132); W.apple.rotation.x = -(5 - z) / 0.12; }
    // the red hatchback rolling itself uphill
    W.hatch.visible = t < 7.5 || k === "rolls"; { const z = hatchZ(t); at(W.hatch, 1.8, z); W.hatch.rotation.x = -0.05; this.spin(W.hatch, (t > 50 ? 1 : 9) - z); }
    // the top bale falls off the stack and rolls up the road; the finale bales
    { const b = balePos(Math.min(t, 21.9)), top = W.stack[2]; if (t < 22) { top.position.set(b[0], b[1], b[2]); top.rotation.x = -b[3]; } else { top.position.set(7.6, groundY(7.6, 5.4) + 2.05, 5.4); top.rotation.x = 0; } }
    W.rollBales.forEach((rb, i) => { rb.visible = k === "rolls"; if (rb.visible) { const z = (i ? -3 : 2) - 1.3 * Math.max(0, t - (i ? 55.4 : 55)) ** 2; rb.position.set(i ? 2.9 : -1.7, roadY(z) + 0.76, z); rb.rotation.x = -((i ? -3 : 2) - z) / 0.75; } });
    // the line of cars on the weekend, the school bus (stopped with the STOP arm out, then climbing)
    W.queue.forEach((q, i) => { q.visible = ["weekend", "sign", "teacher", "climb"].includes(k); at(q, 1.8, 9 + i * 5.4); q.rotation.x = -0.05; });
    W.bus.visible = t >= 22.95 && t < 29.2 && k !== "inside"; { const z = busZ(t); at(W.bus, 1.8, z); W.bus.rotation.x = -0.05; this.spin(W.bus, -2 - z);
      const arm = W.bus.userData.stop as THREE.Object3D; arm.rotation.y = -(Math.PI / 2) * (1 - ease((t - 25.6) / 0.5));
      const flash = t < 26 && Math.floor(t * 3) % 2 === 0; (W.bus.userData.lights as THREE.MeshBasicMaterial[]).forEach((m, i) => { const red = m.userData.kind === "red", on = red && (flash ? i < 2 : i >= 2) && t < 26;
        m.color.setRGB(red ? (on ? 3.2 : 0.5) : 0.55, red ? (on ? 0.2 : 0.04) : 0.3, red ? (on ? 0.12 : 0.03) : 0.03); }); }
    // marquee bulbs: a chase
    (W.sign.userData.bulbs as THREE.MeshBasicMaterial[]).forEach((m, i) => { const on = Math.floor(t * 6) % 3 === i; m.color.setRGB(on ? 3.0 : 1.5, on ? 2.3 : 1.1, on ? 1.2 : 0.55); });
    // laser level + lantern at night
    W.laser.visible = night || k === "reveal"; this.lantern.visible = night && k !== "reveal"; W.laser.position.set(...LASER); this.lantern.position.set(1.85, roadY(9.3) + 0.01, 9.3);
    const L = beamLen(t); W.beam.visible = L > 0.05; W.beam.scale.set(1, 1, Math.max(0.01, L)); W.dot.position.set(0, 1.3, -0.2); W.dot.scale.setScalar(0.32);
    this.porchL.intensity = night ? 10 : 0; (W.porchLamp.material as THREE.MeshBasicMaterial).color.setRGB(night ? 2.6 : 0.9, night ? 1.9 : 0.85, night ? 0.9 : 0.75);
    // the price repaint
    (W.s20.userData.wipe as { value: number }).value = signWipe(t); W.s20.visible = t >= 53.25;
  }
}
