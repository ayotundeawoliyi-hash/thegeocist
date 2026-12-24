// The whole film as one three.js scene: sky dome, clouds, sun disc + halo, the five places (places.ts), the fjord
// water, and the cast. update(id, f, camera) poses everything for shot `id` at frame f (a pure function of id + f):
// camera, camera-relative sun frozen per shot, two-tone uniforms, fog per place, the ball, nets, scoreboard, crowds,
// the rising city, flags, the newspaper card, and the character cards / effect cards from cast.ts.
import * as THREE from "three";
import { V, Ray } from "./build";
import { ctex, cloudHD, waterNear, waterFar } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, untone } from "./shade";
import { NOINK } from "./ink";
import { Places } from "./places";
import { Crowd10 } from "./art2010";
import { Smoke } from "./flow";
import { Pool, Actor, Fx, stage } from "./cast";
import { Toy } from "./toy3d";
import { FPS, SHOTS, camAt, ShotDef, ORIGIN, ballAt, netHit, boardAt, heroAt, smokeAt, PlaceName, V3, LAB_YC, LAB_A, FLIGHTS, BP, moonBallAt, tauMain, tau45, tau211, flightT, K_MAIN, K_45, K_211, CATCH_T, EV, jetAt, jetT0For, wreckAt, missileAt, HIT, chuteAt, f16At, TOTAL, EJ, DEPLOY, LAND, GROUND, CRASH, seatAt, heliAt, ejectP } from "./story";
import { moonTex, softCloudTex } from "./natosky";
import { vigil } from "./natoplace";

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

/** every lens position of the village shots, looking at its subject (houses in the way are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) {
    if (s.place !== "village") continue;
    for (let f = s.a - 8; f < s.b + 8; f += 2) {
      const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
      const fw = look.clone().sub(o), len = Math.min(fw.length(), 60);
      fw.normalize();
      const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
      const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
      for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4], [-0.6, -0.4], [0.6, -0.4]])
        out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
    }
  }
  return out;
};

/** fog range per place (rooms never see far) */
const FOG: Partial<Record<PlaceName, [number, number]>> = { clinic: [200, 600], press: [200, 600], stage: [200, 600], stadium: [140, 1500], village: [500, 15000] };
type CrowdSet = { k: Record<"e" | "w" | "n" | "s", Crowd10>; up: Record<"e" | "w" | "n" | "s", boolean> };
const crowdFor = (id: number, t: number): CrowdSet => {
  const c: CrowdSet = { k: { e: "rsa", w: "mix", n: "rsa", s: "mix" }, up: { e: false, w: false, n: false, s: false } };
  if (id === 3 && t > 11.95) c.up = { e: true, w: true, n: true, s: true };
  return c;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private toys = new Map<string, Toy>();
  private fxs: Fx[] = [];
  private places: Places;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private smoke: Smoke;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "night" | "moon", THREE.Texture[]>;
  private skyClouds: THREE.Mesh[] = [];
  private stars: THREE.Points; private earth: THREE.Sprite; private earthCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)), moon: [] as THREE.Texture[] };
    this.cloudMaps.moon = this.cloudMaps.day;
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.frustumCulled = false;
      this.clouds.push(m); R.add(m);
    }
    for (let i = 0; i < 44; i++) { // high moonlit (or dusk) cloud banks over the countryside
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softCloudTex(i % 5), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.frustumCulled = false; this.skyClouds.push(m); R.add(m);
    }
    { // the lunar sky: a field of stars on the sky dome (follows the camera) and the Earth
      const n = 2600, pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), rr = Math.random; void rr;
      let sd = 77; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (let i = 0; i < n; i++) {
        const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, rxy = Math.sqrt(1 - u * u), b = 0.35 + 0.65 * rnd() ** 3;
        pos.set([rxy * Math.cos(a) * 1200, u * 1200, rxy * Math.sin(a) * 1200], i * 3);
        colr.set([b, b, b * (0.95 + 0.1 * rnd())], i * 3);
      }
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sg.setAttribute("color", new THREE.BufferAttribute(colr, 3));
      this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true }));
      this.stars.renderOrder = -0.9; this.stars.frustumCulled = false; this.stars.layers.set(NOINK); this.sky.add(this.stars);
      this.earth = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), fog: false, depthWrite: false, transparent: true }));
      this.earth.renderOrder = -0.8; this.earth.frustumCulled = false; this.earth.layers.set(NOINK); R.add(this.earth);
    }
    this.places = new Places(R, []);
    this.smoke = new Smoke(this.places.groups.press, LAB_YC, LAB_A, 0.0);
  }

  /** camera-relative sun, frozen per shot: the shot's mean view direction turned by az toward screen right, lifted by el */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  /** where the Earth hangs for a shot: left of and above the shot's mean view, frozen per shot */
  private shotEarth(id: number, s: ShotDef) {
    let v = this.earthCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0, py = 0, nn = 0, fov = 40;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), d = V(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]).normalize();
      const h = Math.hypot(d.x, d.z) || 1; fx += d.x / h; fz += d.z / h; py += Math.asin(d.y); nn++; fov = c.fov;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(-13), el = Math.max(THREE.MathUtils.degToRad(11), py / nn + THREE.MathUtils.degToRad(fov * 0.33));
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.earthCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    if (vigil) vigil.visible = id === 14;
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = THREE.MathUtils.clamp(Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]) * 0.01, 0.1, 6); cam.far = s.place === "village" ? 30000 : 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- places ----
    for (const [n, g] of Object.entries(this.places.groups)) g.visible = n === s.place;
    // ---- light rig ----
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 110);
    if (s.light === "golden") Rr = Math.max(Rr, 28);
    // high over the stadium the shadow box blends to a fixed one over the whole bowl + car park, so shadows stop
    // sliding and popping as the camera cranes (no moving shadow-map edges across the car park)
    const wide = s.place === "stadium" || s.place === "village" ? THREE.MathUtils.smoothstep(dist, 45, 140) : 0;
    const sfocus = focus.clone().lerp(V(...ORIGIN[s.place]), wide);
    Rr = THREE.MathUtils.lerp(Rr, 205, wide);
    const sd = THREE.MathUtils.lerp(250, 520, wide);
    this.sun.position.copy(sfocus).addScaledVector(sunDir, sd); this.sun.target.position.copy(sfocus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = sd + 300; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    const fr = FOG[s.place];
    untone(L.fog, this.fog.color); this.fog.near = fr ? fr[0] : L.fogNear; this.fog.far = fr ? fr[1] : L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" && s.place === "stadium";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 1100);
      this.sunDisc.scale.setScalar(2 * 1100 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 1100 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    const lunar = s.place === "village" && s.light === "night";
    this.stars.visible = lunar; this.earth.visible = lunar;
    if (lunar) {
      const ed = this.shotEarth(id, s);
      this.earth.position.copy(cam.position).addScaledVector(ed, 8600); this.earth.scale.setScalar(2 * 8600 * Math.tan(THREE.MathUtils.degToRad(1.6)));
    }
    const countryside = s.place === "village", ov = ORIGIN.village;
    this.skyClouds.forEach((m, i) => {
      m.visible = countryside; if (!countryside) return;
      const a = i * 2.39996, d = 2400 + ((i * 977) % 5200), w = 1100 + ((i * 613) % 1300);
      m.position.set(ov[0] + Math.cos(a) * d + (id === 16 ? t - TOTAL / FPS : t) * 2, 1150 + ((i * 331) % 1100), ov[2] + Math.sin(a) * d); m.scale.set(w, w * 0.42, 1); m.lookAt(cam.position);
      const mat = m.material as THREE.MeshBasicMaterial;
      if (s.light === "golden") { mat.color.setRGB(1.25, 0.86, 0.78); mat.opacity = 0.75; } else { mat.color.setRGB(0.16, 0.18, 0.3); mat.opacity = 0.55; }
    });
    const outdoor = s.place === "stadium";
    const o0 = ORIGIN[s.place];
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      const a = (i / this.clouds.length) * Math.PI * 2 + 0.4, d = 820 + (i % 3) * 90, w = 95 + (i % 4) * 30;
      m.visible = outdoor;
      m.position.set(o0[0] + Math.cos(a) * d + t * 0.8, 150 + (i % 4) * 45, o0[2] + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- dynamic set pieces: the night war ----
    const P = this.places, N = P.nato;
    if (s.place === "village") {
      // intro F-16s
      const tf = id === 16 ? t - TOTAL / FPS : t; // shot 16 is the lead-in to shot 1: the loop is seamless
      N.life.update(id, t, tf, s.light === "night", id === 1 || id === 16, cam.position.clone().sub(V(...ORIGIN.village)));
      N.f16s.forEach((j, k) => { j.visible = id === 1 || id === 16; if (j.visible) { j.position.set(...f16At(k, tf)); j.rotation.set(-0.05, Math.PI, 0.05 * Math.sin(tf * 2 + k)); } });
      // the F-117 + the hit (shots 2 and 11 share it)
      const hitT = id === 2 ? EV.hit2 : id === 11 ? EV.hit11 : -1;
      const jetShot = id === 2 || id === 4 || id === 6 || id === 7 || id === 9 || id === 11;
      const t0 = id === 4 ? 12.6 - 6 : id === 6 ? 25.5 - 8 : id === 7 ? 30 - 6 : id === 9 ? 44.2 - 9 : jetT0For(hitT);
      N.jet.visible = jetShot && (hitT < 0 || t < hitT);
      if (N.jet.visible) { N.jet.position.set(...jetAt(t, t0)); N.jet.rotation.set(0, -Math.PI / 2, 0.04 * Math.sin(t)); }
      const falling = (hitT > 0 && t >= hitT) || id === 12;
      N.wreck.visible = falling;
      if (falling) { const w = wreckAt(t, id === 12 ? EV.hit11 - 1.3 : hitT); N.wreck.position.set(...w.p); N.wreck.rotation.set(w.rot[0], -Math.PI / 2 + w.rot[1], w.rot[2]); }
      // the airburst + the burning wreck
      const tHitW = id === 12 ? EV.hit11 - 1.3 : hitT;
      const uB = id === 12 ? t - EV.hit11 : hitT > 0 ? t - hitT : -1; // seconds since the airburst
      N.fire.visible = falling;
      if (falling) {
        const B = N.boom, H = HIT, cl = (x: number) => Math.max(0, Math.min(1, x));
        const setS = (s2: THREE.Sprite, p: [number, number, number], sc: number, cr: number, cg: number, cb: number, op: number, rot = 0) => {
          s2.visible = op > 0.003 && sc > 0; if (!s2.visible) return; s2.position.set(...p); s2.scale.setScalar(sc);
          const m = s2.material as THREE.SpriteMaterial; m.color.setRGB(cr, cg, cb); m.opacity = op; m.rotation = rot;
        };
        const fl = cl(1 - uB / 0.3);
        setS(B.flash, H, 16 + 40 * uB, 2.2, 1.9, 1.4, uB >= 0 ? fl : 0);
        const hk = uB >= 0 ? Math.exp(-uB * 1.5) : 0;
        setS(B.halo, H, 90 + 40 * uB, 0.45 * hk, 0.2 * hk, 0.06 * hk, hk > 0.02 ? 1 : 0);
        B.balls.forEach((s2, k) => {
          const D = s2.userData, R = 8 * D.sp * (1 - Math.exp(-uB * 4.5)), heat = Math.exp(-uB * 1.5);
          const p: [number, number, number] = [H[0] + D.d[0] * R + uB * 3, H[1] + D.d[1] * R + uB * 4, H[2] + D.d[2] * R];
          setS(s2, p, (5 + 13 * (1 - Math.exp(-uB * 3.2))) * D.sz, 1.05 * heat + 0.32, 0.5 * heat ** 1.3 + 0.07, 0.14 * heat ** 2.4, uB >= 0 ? 0.7 * cl((1.9 - uB) / 0.9) * cl(uB / 0.04 + 0.3) : 0, D.rot + D.spin * uB + k);
        });
        B.smoke.forEach((s2) => {
          const D = s2.userData, R = 11 * D.sp * (1 - Math.exp(-uB * 1.4)), glow = Math.exp(-uB * 1.8);
          const p: [number, number, number] = [H[0] + D.d[0] * R + uB * 2.5, H[1] + D.d[1] * R * 0.8 + uB * 3.5, H[2] + D.d[2] * R];
          setS(s2, p, (8 + 14 * cl(uB / 2.5) + uB * 1.5) * D.sz, 0.16 + 0.9 * glow, 0.15 + 0.38 * glow, 0.15 + 0.1 * glow, uB >= 0 ? 0.92 * cl((uB - 0.12) / 0.45) * cl(1 - (uB - 7) / 4) : 0, D.rot + D.spin * uB * 0.3);
        });
        const sp = B.sparks.geometry.attributes.position as THREE.BufferAttribute, V = B.sparkV;
        B.sparks.visible = uB >= 0 && uB < 2.2;
        if (B.sparks.visible) { for (let k = 0; k < V.length / 3; k++) sp.setXYZ(k, H[0] + V[k * 3] * uB * 0.5, H[1] + V[k * 3 + 1] * uB * 0.5 - 12 * uB * uB, H[2] + V[k * 3 + 2] * uB * 0.5); sp.needsUpdate = true; (B.sparks.material as THREE.PointsMaterial).opacity = cl(1 - uB / 2.2); }
        B.debris.forEach((m) => { const D = m.userData; m.visible = uB >= 0 && uB < 6; if (m.visible) { m.position.set(H[0] + D.v[0] * uB, H[1] + D.v[1] * uB - 9.8 * uB * uB, H[2] + D.v[2] * uB); m.rotation.set(D.w[0] * uB, D.w[1] * uB, D.w[2] * uB); } });
        // the wreck burns: flames at the tail, a thick smoke trail along its real fall path
        B.flames.forEach((s2, k) => {
          const tw = t - k * 0.018, ok = tw >= tHitW + 0.05, w = wreckAt(tw, tHitW).p, D = s2.userData, fk = 1 + 0.25 * Math.sin(t * 23 + k * 2.1);
          setS(s2, [w[0] + D.d[0] * 2, w[1] + D.d[1] * 2 + 1, w[2] + D.d[2] * 2], (9 - k * 0.45) * D.sz * fk, 2.8, 1.3, 0.35, ok ? 0.95 - k * 0.05 : 0, D.rot + t * D.spin);
        });
        B.trail.forEach((s2, k) => {
          const lag = 0.06 + k * 0.1, tw = t - lag, ok = tw >= tHitW + 0.05, w = wreckAt(tw, tHitW).p, D = s2.userData, glow = Math.exp(-lag * 4);
          setS(s2, [w[0] + D.d[0] * lag * 3, w[1] + D.d[1] * lag * 2 + lag * 3, w[2] + D.d[2] * lag * 3], (5 + lag * 10) * D.sz, 0.12 + 1.4 * glow, 0.11 + 0.55 * glow, 0.11 + 0.14 * glow, ok ? 0.85 * cl(1 - lag / 3.6) : 0, D.rot + lag * D.spin);
        });
      }
      // missiles: shot 2 one missile, shot 11 two, shot 16 the first one leaving the rail
      const shots: { tl: number; ti: number; side: number }[] = id === 2 ? [{ tl: 2.3, ti: hitT, side: -1 }] : id === 11 ? [{ tl: EV.fire1, ti: EV.hit11, side: -1 }, { tl: EV.fire2, ti: EV.hit11 + 0.6, side: 1 }] : [];
      const atLauncher = id === 5 || id === 10 || id === 11 || id === 8;
      N.missiles.forEach((m, k) => {
        const sh = shots[k];
        if (!sh && !(atLauncher && k < 2)) { m.visible = false; N.trails[k].visible = false; return; }
        const ms = sh ? missileAt(t, sh.tl, sh.ti, HIT, sh.side) : missileAt(-1, 0, 1, HIT, k ? 1 : -1);
        m.visible = !sh || t < sh.ti + 0.05; m.position.set(...ms.p);
        m.lookAt(m.position.x - ms.dir[0] + ORIGIN.village[0], m.position.y - ms.dir[1], m.position.z - ms.dir[2] + ORIGIN.village[2]);
        const fl = m.getObjectByName("flame")!, gl = m.getObjectByName("glow")!; fl.visible = gl.visible = !!sh && ms.on;
        const tr = N.trails[k], tp = N.trailPos[k]; tr.visible = !!sh && t > sh.tl;
        if (tr.visible) { for (let i = 0; i < tp.length / 3; i++) { const tt2 = Math.max(sh.tl + 0.5, Math.min(t, sh.ti) - i * 0.006); if (tt2 >= t) { tp[i * 3 + 1] = -500; continue; } const q = missileAt(tt2, sh.tl, sh.ti, HIT, sh.side).p, age = t - tt2; tp[i * 3] = q[0] + Math.sin(i * 1.7) * (0.3 + age * 2.0); tp[i * 3 + 1] = q[1] + age * 1.2; tp[i * 3 + 2] = q[2] + Math.cos(i * 2.3) * (0.3 + age * 2.0); } (tr.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; }
      });
      // the parachute + the rescue helicopter
      { const on = id === 12, u0 = t - DEPLOY;
        N.chute.visible = on && t >= DEPLOY;
        if (N.chute.visible) { if (t < LAND) { N.chute.position.set(...chuteAt(t)); const k = Math.min(1, u0 / 0.45), ob = k < 1 ? 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2) : 1, sc = 0.15 + 0.85 * ob; N.chute.scale.set(sc, sc * (k < 1 ? 1.6 - 0.6 * k : 1), sc); N.chute.rotation.set(0.12 * Math.sin(t * 1.3), 0, 0.1 * Math.sin(t * 1.1)); }
          else { N.chute.position.set(GROUND[0] - 2, 0.3, GROUND[2] - 9); N.chute.rotation.set(1.35, 0.4, 0.2); N.chute.scale.set(0.45, 0.3, 0.45); } }
        // the seat + rocket + smoke trail, the canopy
        N.seat.visible = on && t >= EJ && t < DEPLOY + 0.15; if (N.seat.visible) { const p = seatAt(t); N.seat.position.set(p[0], p[1] - 0.2, p[2]); N.seat.rotation.set(0.2 * Math.sin(t * 6), 0, 0.3 * (t - EJ)); const fl = N.seat.getObjectByName("flame") as THREE.Sprite; fl.visible = t < EJ + 0.45; fl.scale.set(1.6, 3.4 * (0.85 + 0.3 * Math.sin(t * 40)), 1); }
        N.seatSmoke.forEach((sp, k) => { const tk = t - k * 0.03; sp.visible = on && tk > EJ && tk < EJ + 0.5 && t < LAND; if (!sp.visible) return; const p = seatAt(tk), age = t - tk; sp.position.set(p[0] + age * 2, p[1] - 1 + age * 1.5, p[2]); sp.scale.setScalar(1.4 + age * 7); (sp.material as THREE.SpriteMaterial).opacity = 0.75 * Math.max(0, 1 - age / 1.6); });
        N.canopy.visible = on && t > EJ - 0.12 && t < LAND; if (N.canopy.visible) { const u = t - EJ + 0.12, p = ejectP(); N.canopy.position.set(p[0] + 18 * u, p[1] + 3 + 22 * u - 9.8 * u * u, p[2] + 12 * u); N.canopy.rotation.set(u * 5, u * 3, u * 4); }
        // the crash fire on the horizon (the wreck hits the ground at ~63.2 s)
        N.crash.visible = on && t >= LAND; if (N.crash.visible) { N.crash.position.set(...CRASH); N.crash.children.forEach((c, k) => { if (c.name.startsWith("f")) c.scale.setScalar((14 + (k % 3) * 4) * (0.85 + 0.25 * Math.sin(t * 9 + k))); if (c.name.startsWith("s")) { c.position.y = 18 + (k - 7) * 9 + ((t * 6) % 9); } }); }
        // the helicopter: hovers in, rotors spin, lights blink, searchlight + dust on the ground
        N.heli.visible = on && t > LAND - 0.1; if (N.heli.visible) { const h = heliAt(t); N.heli.position.set(...h); N.heli.rotation.set(0.1, Math.atan2(h[0] - GROUND[0], h[2] - GROUND[2]) + 0.25, 0.04 * Math.sin(t * 1.7));
          N.heli.getObjectByName("rotor")!.rotation.y = t * 31; N.heli.getObjectByName("tail")!.rotation.x = t * 75;
          (N.heli.getObjectByName("beacon") as THREE.Sprite).visible = Math.sin(t * 9) > 0.3; (N.heli.getObjectByName("strobe") as THREE.Sprite).visible = (t * 1.6) % 1 < 0.12;
          const lamp = N.heli.getObjectByName("lamp")!; lamp.rotation.x = 0.55 + 0.05 * Math.sin(t * 2); }
        N.wash.forEach((sp, k) => { sp.visible = on && t > LAND; if (!sp.visible) return; const h = heliAt(t), a = (k / 14) * Math.PI * 2 + t * 0.6, r = 4 + ((t * 3 + k * 0.7) % 7), near = Math.max(0, 1 - (h[1] - 8) / 25); sp.position.set(h[0] + Math.cos(a) * r, 0.8 + 0.3 * (k % 3), h[2] + Math.sin(a) * r); sp.scale.setScalar(3 + r * 0.6); (sp.material as THREE.SpriteMaterial).opacity = 0.35 * near; });
      }
      // the P-18 array turns; radar waves; the convoy; the routes
      N.p18.rotation.y = t * (id === 7 ? 1.4 : 0.6);
      N.launcherYaw.rotation.y = 0.05; 
      N.waves.forEach((w, k) => {
        w.visible = false; return;
        const long = id === 7, per = long ? 1.6 : 0.6, u = ((t * (long ? 0.7 : 1.4) + k / 10) % 1), j = N.jet.position;
        const src = long ? new THREE.Vector3(10, 10, -18) : new THREE.Vector3(j.x - 260, 60, j.z + 120);
        const R = long ? 10 + u * 600 : 4 + u * 320; void per;
        w.position.copy(src); w.lookAt(j.x + ORIGIN.village[0], j.y, j.z + ORIGIN.village[2]); w.scale.setScalar(R); w.rotateZ(-Math.PI * 0.35);
        const mat = w.material as THREE.MeshBasicMaterial; mat.color.setRGB(long ? 2.4 : 0.4, long ? 1.2 : 1.6, long ? 0.3 : 2.4); mat.opacity = (1 - u) * (long ? 0.7 : 0.9);
      });
      N.convoy.visible = id === 8 && t > 41.4; if (N.convoy.visible) { const u = t - 41.4; N.convoy.position.set(40 + 14 * u, 0, 20); N.convoy.rotation.y = Math.PI / 2 + 0.1; }
      N.routes.visible = id === 9; N.routes.children.forEach((m, k) => { m.visible = t > 44.4 + k * 1.0; });
      N.scope.material = N.scopeMats[(id === 10 && t > EV.blip - 0.2) || (id === 7 && t > EV.faint - 0.4) ? 1 : 0];
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 1.8 * sc2))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    // 3D toy characters: face the camera with a slight three-quarter turn so they read as round
    for (const ty of this.toys.values()) ty.g.visible = false;
    for (const p of st.toys) {
      let ty = this.toys.get(p.key); if (!ty) { ty = new Toy(this.root, p.o); this.toys.set(p.key, ty); }
      ty.g.visible = true; ty.g.position.set(p.x, p.y, p.z); ty.g.scale.setScalar(p.scale);
      ty.g.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z) + (p.i % 2 ? 0.22 : -0.22), 0);
      ty.pose(p.fo, t, p.i, p.lid);
    }
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
export type { V3 };
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.25 * wTime, 0.0);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
