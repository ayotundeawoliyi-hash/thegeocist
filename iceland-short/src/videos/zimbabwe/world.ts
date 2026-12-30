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
import { Z3 } from "./props3d";
import { CrowdKind, fxBigNote } from "./art";
import { Pen } from "./toon";
const homeWall = () => ctex("homeWall", 512, 512, (g) => { g.fillStyle = "#c98a5a"; g.fillRect(0, 0, 512, 512); g.fillStyle = "rgba(255,240,210,0.18)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 28, 512); });
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, TOTAL, SHOTS, camAt, ShotDef, ORIGIN, ballAt, netHit, boardAt, EV, smooth, clamp01, PlaceName, V3 } from "./story";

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

/** fog range per place (the village needs its mountains; rooms never see far) */
const FOG: Partial<Record<PlaceName, [number, number]>> = { village: [90, 1500], clinic: [200, 600], press: [200, 600], stage: [90, 1500] };
/** stand crowd per shot: kind per side (e, w, n, s) and arms up */
type CrowdSet = { k: Record<"e" | "w" | "n" | "s", CrowdKind>; up: Record<"e" | "w" | "n" | "s", boolean> };
const crowdFor = (id: number, t: number): CrowdSet => { void id; void t; return { k: { e: "mix", w: "mix", n: "mix", s: "mix" }, up: { e: false, w: false, n: false, s: false } }; };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private places: Places;
  private z3: Z3;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private water: THREE.Mesh;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "night", THREE.Texture[]>;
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
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)) };
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.frustumCulled = false;
      this.clouds.push(m); R.add(m);
    }
    this.places = new Places(R, sightLines());
    this.z3 = new Z3(this.places.groups);
    // fjord water (village), template river shader: depression-angle gradient + drifting marks
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "fjord1";
    const wg = new THREE.PlaneGeometry(1600, 900).rotateX(-Math.PI / 2).translate(0, -0.55, 42 + 450);
    this.water = new THREE.Mesh(wg, waterM); this.water.receiveShadow = true;
    this.places.groups.village.add(this.water); this.water.visible = false; // no fjord in Zimbabwe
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

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    // shot 21 (the loop back to the opening) runs on the clock just before frame 0
    const t = (id === 21 ? f - TOTAL : f) / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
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
    this.sun.position.copy(focus).addScaledVector(sunDir, 250); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 520; sc.updateProjectionMatrix();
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
    const outdoor = s.place === "stadium" || s.place === "village" || s.place === "stage";
    const o0 = ORIGIN[s.place];
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      const a = (i / this.clouds.length) * Math.PI * 2 + 0.4, d = 820 + (i % 3) * 90, w = 95 + (i % 4) * 30;
      m.visible = outdoor;
      m.position.set(o0[0] + Math.cos(a) * d + t * 0.8, 150 + (i % 4) * 45, o0[2] + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- fjord water ----
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    // ---- dynamic set pieces ----
    const P = this.places;
    if (s.place === "stadium") {
      const cr = crowdFor(id, t); P.setCrowd(cr.k, cr.up);
      const b = ballAt(id, t);
      P.ball.visible = !!b;
      if (b) { P.ball.position.set(...b.p); P.ball.rotation.set(b.spin, b.spin * 0.6, 0); }
      const nh = netHit(id, t); P.poseNets(nh.s, nh.k, nh.x);
      const bd = boardAt(id, t);
      if (bd) {
        const before = bd.prev && bd.at !== undefined && t < bd.at - 2 / FPS;
        const flash = bd.at !== undefined && t >= bd.at - 2 / FPS ? Math.max(0, 1 - (t - bd.at) / 0.5) : 0;
        P.setBoard(bd.a as never, bd.b as never, before ? bd.prev![0] : bd.sa, before ? bd.prev![1] : bd.sb, bd.clock ?? false, Math.round(flash * 4) / 4);
      } else P.setBoard("GRE", "POR", 0, 0, false, 0);
      for (const m of P.flood) m.color.setScalar(s.light === "golden" ? 2.2 : 1.0);
      P.groups.stadium.getObjectByName("chair")!.visible = false;
    }
    if (s.place === "village") {
      P.groups.village.getObjectByName("screenRig")!.visible = false;
      P.cityRise(0); void clamp01;
      const dead = id >= 6;                                     // the crops die on "Farms collapsed" (and stay dead)
      P.groups.village.getObjectByName("fieldGreen")!.visible = !(dead && (id > 6 || t > 17.8));
      P.groups.village.getObjectByName("fieldDead")!.visible = dead && (id > 6 || t > 17.8);
      const gate = P.groups.village.getObjectByName("gate")!;    // slides shut on "closed"
      gate.position.x = -47 + 5.4 * (1 - (id < 7 ? 0 : id > 7 ? 1 : smooth((t - 19.05) / 0.5)));
      for (const fl of P.flags) fl.pose(t);
    }
    if (s.place === "press") {
      P.paper.visible = id === 17 || id === 20;
      if (P.paper.visible) {
        const pm = P.paper.material as THREE.MeshBasicMaterial;
        if (!pm.userData.big) { pm.userData.big = ctex("bigNoteWall", 1600, 660, (g) => fxBigNote(new Pen(g))); pm.map = pm.userData.big; pm.needsUpdate = true; }
        const w = id === 17 ? 3.4 : 1.15;
        P.paper.position.set(0, id === 17 ? 2.05 : 2.3, -2.33); P.paper.rotation.set(0, 0, 0); P.paper.scale.set(w / 0.6, (w * 0.4125) / 0.85, 1);
      }
      if (false) {
        const [a0, a1] = [0, 1], u = smooth((t - a0) / (a1 - a0)), o = ORIGIN.press;
        void o; // the paper lives in the press group (local coordinates)
        P.paper.position.set(0, 1.45 + 0.4 * (1 - u), -0.8 + 2.0 * u);
        P.paper.rotation.set(0, 0, (1 - u) * Math.PI * 6);
        P.paper.scale.setScalar(0.08 + 0.92 * u);
      }
    }
    if (s.place === "press" || s.place === "stage") for (const fl of P.flags) if (fl.mesh.parent && (fl.mesh.parent.visible || fl.mesh.parent.parent?.visible)) fl.pose(t);
    if (s.place === "press") {
      P.groups.press.getObjectByName("govDress")!.visible = id !== 20;
      P.groups.press.getObjectByName("homeDress")!.visible = id === 20;
      const speed = id === 9 ? 6 : id === 11 ? 12 : id === 12 ? 20 : id === 17 ? 2 : 0;
      for (const r of P.rollers) r.rotation.z = -t * speed;
      const homeMap = P.backdrop.userData.home as THREE.Texture | undefined;
      if (!P.backdrop.userData.bank) P.backdrop.userData.bank = P.backdrop.map;
      if (!homeMap) P.backdrop.userData.home = homeWall();
      const want = id === 20 ? P.backdrop.userData.home : P.backdrop.userData.bank;
      if (P.backdrop.map !== want) { P.backdrop.map = want; P.backdrop.needsUpdate = true; }
    }
    if (s.place === "stage") {
      const k = 0.85 + 0.15 * Math.sin(t * 7);
      (P.bulbs.material as THREE.MeshBasicMaterial).color.setRGB(4.0 * k, 3.0 * k, 2.2 * k);
      P.cones.forEach((cn, i) => { cn.rotation.z = (i ? -1 : 1) * (0.18 + 0.12 * Math.sin(t * 1.3 + i * 2)); });
    }
    // ---- 3D props (the woman of shot 14 carries her bricks in front of her chest) ----
    const cu = clamp01((t - 37.7) / 3.2);
    this.z3.update(id, t, id === 14 ? [-4.2 + 6.8 * cu, 0.78, 3.12] : undefined);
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
