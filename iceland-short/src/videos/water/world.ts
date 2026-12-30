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
import { FPS, SHOTS, camAt, ShotDef, ORIGIN, ballAt, netHit, boardAt, heroAt, smokeAt, PlaceName, V3, LAB_YC, LAB_A, FLIGHTS, BP, moonBallAt, tauMain, tau45, tau211, flightT, K_MAIN, K_45, K_211, CATCH_T, sprinkAt, wetAt, slabAt, gridAt, heatGridAt, cubeAt, sheetAt, dryBall, KICK_DRY } from "./story";
import { earthTex } from "./moonplace";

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
const FOG: Partial<Record<PlaceName, [number, number]>> = { clinic: [200, 600], press: [200, 600], stage: [200, 600], stadium: [140, 1500], village: [1e6, 2e6] };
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
  private fxs: Fx[] = [];
  private places: Places;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private smoke: Smoke;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "night" | "moon", THREE.Texture[]>;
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
      this.earth = new THREE.Sprite(new THREE.SpriteMaterial({ map: earthTex(), fog: false, depthWrite: false, transparent: true }));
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
    const az = THREE.MathUtils.degToRad(-13), el = py / nn + THREE.MathUtils.degToRad(fov * 0.33);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.earthCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = THREE.MathUtils.clamp(Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]) * 0.01, 0.1, 6); cam.far = s.place === "village" ? 9000 : 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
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
    const lunar = s.place === "village";
    this.stars.visible = lunar; this.earth.visible = lunar;
    if (lunar) {
      const ed = this.shotEarth(id, s);
      this.earth.position.copy(cam.position).addScaledVector(ed, 1150); this.earth.scale.setScalar(2 * 1150 * Math.tan(THREE.MathUtils.degToRad(4.2)));
    }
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
    // ---- dynamic set pieces ----
    const P = this.places;
    if (s.place === "stadium") {
      const cr = crowdFor(id, t); P.setCrowd(cr.k, cr.up, t, id === 3);
      const b = ballAt(id, t);
      P.ball.visible = !!b && !(id === 18 && t > 68.95);
      if (b) { P.setBallKind(b.kind); P.ball.position.set(...b.p); P.ball.rotation.set(b.spin, b.spin * 0.6, 0.3 * b.spin); }
      if (id === 18 && t > 68.95) { P.ball.visible = true; P.ball.position.set(0.06, 0.86, -51.05); P.ball.rotation.set(0.4, 0.2, 0); }
      const nh = netHit(id, t); P.poseNets(nh.s, nh.k, nh.x);
      const bd = boardAt(id, t);
      const flash = id === 7 && t > 25.45 ? Math.max(0, 1 - (t - 25.45) / 0.6) : 0;
      P.setBoard({ a: bd.a as never, b: bd.b as never, sa: bd.sa, sb: bd.sb, clock: bd.clock, venue: bd.venue, flash: Math.round(flash * 4) / 4 });
      for (const m of P.flood) m.color.setScalar(s.light === "golden" ? 2.2 : 1.0);
      P.adMat.map!.offset.x = (t * 0.035) % 1;
      for (const fl of P.flags) fl.pose(t);
      void FLIGHTS;
      // ---- water + X-ray ----
      const Wt = P.water, sp = sprinkAt(id, t);
      Wt.spr.update(t, sp.pop, sp.spray);
      (Wt.sheen.material as THREE.MeshBasicMaterial).opacity = 0.55 * wetAt(id, t); Wt.sheen.visible = wetAt(id, t) > 0.01;
      const sl = slabAt(id, t), SB = Wt.slab;
      SB.root.visible = !!sl; SB.hole.visible = !!sl; (SB.hole as unknown as { edge: THREE.Object3D }).edge.visible = !!sl;
      if (sl) {
        SB.root.position.y = sl.lift;
        SB.layers.forEach((l, i) => {
          l.g.position.y = l.y0 - i * sl.gap;
          const lit = (sl.focus === "sand" && l.k === "sand") || (sl.focus === "gravel" && (l.k === "gravel")) || (sl.focus === "heat" && l.k === "sand") || (sl.focus === "pipes" && l.k === "sand");
          l.mat.opacity = 1 - 0.62 * sl.xray * (lit ? 0.6 : 1); (l.edge.material as THREE.LineBasicMaterial).opacity = 0.35 + 0.65 * (lit ? 1 : 0.4);
        });
        const glow = (arr: THREE.Mesh[], on: boolean) => arr.forEach((m) => { (m.material as THREE.MeshBasicMaterial).opacity = on ? 1 : 0.28; });
        glow(SB.parts.pipes, sl.focus === "pipes" || sl.focus === "none"); glow(SB.parts.head, true); glow(SB.parts.heat, sl.focus === "heat"); glow(SB.parts.drain, sl.focus === "gravel");
        const dp = SB.dropPos, sand = SB.layers[1];
        for (let k = 0; k < dp.length / 3; k++) { const u = ((t * 0.5 + k * 0.137) % 1); dp[k * 3] = ((k * 0.618) % 1 - 0.5) * 2.8; dp[k * 3 + 1] = sand.g.position.y + 0.9 * (1 - u) - (sl.focus === "gravel" ? 0.6 * u : 0); dp[k * 3 + 2] = ((k * 0.377) % 1 - 0.5) * 2.8; }
        (SB.drops.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; SB.drops.visible = sl.focus === "sand" || sl.focus === "gravel";
      }
      const gw = gridAt(id, t), gh = heatGridAt(id, t);
      Wt.wgrid.lines.visible = Wt.wgrid.band.visible = gw > 0.01; (Wt.wgrid.lines.material as THREE.LineBasicMaterial).opacity = gw;
      Wt.hgrid.lines.visible = Wt.hgrid.band.visible = gh > 0.01; (Wt.hgrid.lines.material as THREE.LineBasicMaterial).opacity = gh;
      const sh = sheetAt(id, t); Wt.sheet.visible = sh > 0.01; Wt.sheet.scale.y = Math.max(0.01, sh);
      const cb = cubeAt(id, t); Wt.cube.visible = cb > 0.01; Wt.cube.scale.set(1, Math.max(0.01, cb), 1);
      Wt.ball2.visible = id === 5;
      if (id === 5) { const p = dryBall(t - (19.65 - KICK_DRY)); Wt.ball2.position.set(...p); Wt.ball2.rotation.set(p[2] / 0.17, 0, 0); (Wt.ball2.material as THREE.Material).transparent = true; (Wt.ball2.material as THREE.Material).opacity = 0.55; }
    }
    if (s.place === "village") {
      const M = P.moon, up = id === 19 || id === 10 || (id === 18 && t > CATCH_T) || id === 1;
      for (const fs of M.fans) fs.set("astro", up, t);
      const mb = moonBallAt(id, t);
      M.ball.visible = !!mb;
      if (mb) { M.ball.position.set(...mb.p); M.ball.rotation.set(mb.spin, mb.spin * 0.6, 0.3 * mb.spin); }
      const draw = (m: THREE.Mesh, frac: number) => {
        m.visible = frac > 0.002;
        const g = m.geometry as THREE.TubeGeometry, segs = g.parameters.tubularSegments, rad = g.parameters.radialSegments;
        g.setDrawRange(0, Math.floor(clamp(frac, 0, 1) * segs) * rad * 6);
      };
      draw(M.tubes.main, id === 7 ? tauMain(id, t) / flightT(K_MAIN) : 0);
      draw(M.tubes.d45, id === 12 ? tau45(t) / flightT(K_45) : 0);
      draw(M.tubes.d211, id >= 14 && id <= 16 ? tau211(id, t) / flightT(K_211) : 0);
      M.line.visible = id === 7;
    }
    if (s.place === "stage") {
      const h = heroAt(id, t);
      for (const k of ["jab", "gold", "classic", "six"] as const) P.hero[k].group.visible = !!h && h.kind === k;
      if (h) {
        const hb = P.hero[h.kind];
        hb.explode(h.explode, h.kind === "classic" ? 0.62 : 0.9, h.kind === "classic" ? 0.45 : 0.8); hb.glow(h.glow);
        hb.group.rotation.set(0.35, h.spin, 0.12);
        P.heroRoot.position.set(h.x, 1.55 + 0.05 * Math.sin(t * 1.6) * (1 - h.print) - 0.42 * h.print, 0);
        P.heroRoot.scale.setScalar(1 - 0.22 * h.print);
        P.blueprint.visible = h.print > 0.01;
        (P.blueprint.material as THREE.MeshBasicMaterial).opacity = h.print;
        P.blueprint.position.set(BP[0], BP[1] + 0.3 * (1 - h.print), BP[2]);
      } else P.blueprint.visible = false;
      P.plinthGlow.color.setRGB(0.6, 1.8, 3.2).multiplyScalar(0.85 + 0.15 * Math.sin(t * 3));
    }
    if (s.place === "press") {
      const sm = smokeAt(id, t), wob = sm.wild * 0.05 * Math.sin(t * 11) * Math.sin(t * 3.7);
      P.labBalls.classic.visible = sm.ball === "classic"; P.labBalls.jab.visible = sm.ball === "jab";
      P.labBall.position.set(0, LAB_YC + wob, 0); P.labBall.rotation.set(0.3 + wob * 3, t * 0.2, wob * 4);
      this.smoke.update(t, sm.wild, sm.k, wob);
      P.fan.rotation.x = -t * (8 + sm.speed * 0.2);
    }
    if (s.place === "clinic") {
      const holding = id === 8 && t < 29.14;
      P.marketBall.visible = holding;
      // in the keeper's hands (keeper card at (0.6, 0, 1.4) in the market frame), nudged toward the lens
      const dir = V(cam.position.x - ORIGIN.clinic[0] - 1.0, 0, cam.position.z - ORIGIN.clinic[2] - 1.65).normalize();
      P.marketBall.position.set(1.0 + dir.x * 0.3, 0.86, 1.65 + dir.z * 0.3);
      P.marketBall.rotation.set(0.3, t * 0.4, 0);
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
