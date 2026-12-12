// The whole film as one three.js scene: sky dome, clouds, stars, the three places (places.ts) and the cast.
// update(id, f, camera) poses everything for shot `id` at frame f (a pure function of id + f): camera, the
// camera-relative sun frozen per shot, two-tone uniforms, fog per place, flags, the camp fire, and the character
// cards / effect cards from cast.ts.
import * as THREE from "three";
import { V } from "./build";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Places } from "./places";
import { Pool, Actor, Fx, stage } from "./cast";
import { Props3D } from "./props3d";
import { FPS, SHOTS, camAt, ShotDef, PlaceName } from "./story";

const FOG: Partial<Record<PlaceName, [number, number]>> = { ward: [200, 600] };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private places: Places;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private stars: THREE.Points;
  private props: Props3D;
  private flakes: THREE.Points; private flakeSeed: Float32Array;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    // sky dome: elevation gradient + sun glow + painted-looking cumulus (fbm on a cloud plane, lit from the sun side)
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
        sunD: { value: new THREE.Vector3(0, 1, 0) }, cLit: { value: new THREE.Color() }, cShade: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
        cov: { value: 0.5 }, ck: { value: 1 }, tm: { value: 0 }, seed: { value: new THREE.Vector2() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4, cLit, cShade, glow, sunD; uniform vec4 e; uniform float cov, ck, tm; uniform vec2 seed; varying vec3 vP;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, s = 0.0; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
          for (int i = 0; i < 6; i++){ s += a * vn(p); p = m * p + 3.1; a *= 0.5; } return s; }
        void main(){
          vec3 d = normalize(vP); float el = asin(clamp(d.y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          float sd = max(dot(d, sunD), 0.0);
          c += glow * (0.3 * pow(sd, 4.0) + 0.7 * pow(sd, 40.0));
          if (ck > 0.0 && d.y > 0.0) {
            vec2 uv = d.xz / (d.y + 0.11) * 1.15 + seed + vec2(tm * 0.012, tm * 0.004);
            float n = fbm(uv);
            float dens = smoothstep(cov, cov + 0.2, n), thick = smoothstep(cov, cov + 0.42, n);
            vec2 sdir = normalize(sunD.xz + vec2(1e-4));
            float n2 = fbm(uv + sdir * 0.085);
            float sh = clamp(0.45 + (n2 - n) * 5.5, 0.0, 1.0);
            vec3 cc = mix(cLit, cShade, clamp(sh * 0.75 + thick * 0.4, 0.0, 1.0));
            cc += glow * pow(sd, 5.0) * (1.0 - thick) * 0.9;
            float fade = smoothstep(0.012, 0.22, d.y);
            c = mix(c, cc, dens * fade * ck);
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    { // night stars on the sky dome
      const n = 1800, pos = new Float32Array(n * 3), colr = new Float32Array(n * 3);
      let sd = 77; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (let i = 0; i < n; i++) {
        const u = rnd(), a = rnd() * Math.PI * 2, rxy = Math.sqrt(1 - u * u), b = 0.3 + 0.6 * rnd() ** 3;
        pos.set([rxy * Math.cos(a) * 1200, u * 1200, rxy * Math.sin(a) * 1200], i * 3);
        colr.set([b, b, b * 1.05], i * 3);
      }
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sg.setAttribute("color", new THREE.BufferAttribute(colr, 3));
      this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true }));
      this.stars.renderOrder = -0.9; this.stars.frustumCulled = false; this.stars.layers.set(NOINK); this.sky.add(this.stars);
    }
    this.places = new Places(R);
    this.props = new Props3D(R);
    { // falling snow: flakes in a box that travels with the camera (positions are a pure function of t)
      const n = 2600, pos = new Float32Array(n * 3);
      this.flakeSeed = new Float32Array(n * 4);
      let sd = 991; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (let i = 0; i < n * 4; i++) this.flakeSeed[i] = rnd();
      const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const cv = document.createElement("canvas"); cv.width = cv.height = 32;
      const g = cv.getContext("2d")!, gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      this.flakes = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.022, map: tex, transparent: true, depthWrite: false, sizeAttenuation: true }));
      this.flakes.frustumCulled = false; this.flakes.layers.set(NOINK); this.flakes.renderOrder = 2; R.add(this.flakes);
    }
  }
  private poseFlakes(t: number, cam: THREE.Vector3, col: string) {
    const p = this.flakes.geometry.attributes.position as THREE.BufferAttribute, S = this.flakeSeed, B = 16, H = 8;
    const wrap = (v: number, c: number, w: number) => c + ((((v - c + w / 2) % w) + w) % w) - w / 2;
    for (let i = 0; i < p.count; i++) {
      const a = S[i * 4], b = S[i * 4 + 1], c = S[i * 4 + 2], d = S[i * 4 + 3], fall = 0.35 + 0.35 * d;
      const x = a * B + t * 0.28 + 0.22 * Math.sin(t * (0.7 + d) + c * 9), y = b * H - t * fall, z = c * B + 0.18 * Math.cos(t * (0.6 + a) + d * 7);
      p.setXYZ(i, wrap(x, cam.x, B), wrap(y, cam.y + 1.5, H), wrap(z, cam.z, B));
    }
    p.needsUpdate = true;
    (this.flakes.material as THREE.PointsMaterial).color.set(col);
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
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = THREE.MathUtils.clamp(Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]) * 0.01, 0.05, 6); cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- places ----
    for (const [n, g] of Object.entries(this.places.groups)) g.visible = n === s.place;
    // ---- light rig ----
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.3 + 9, 10, 60), sd = 250;
    this.sun.position.copy(focus).addScaledVector(sunDir, sd); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = sd + 300; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint); CHAR.uRim.value = L.rim ?? 0;
    // ---- sky, fog, clouds, stars ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    const fr = FOG[s.place];
    untone(L.fog, this.fog.color); this.fog.near = fr ? fr[0] : L.fogNear; this.fog.far = fr ? fr[1] : L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const outdoor = s.place !== "ward";
    this.stars.visible = outdoor && s.light === "night";
    su.sunD.value.copy(sunDir); untone(K.cloud.lit, su.cLit.value); untone(K.cloud.shade, su.cShade.value);
    su.glow.value.set(K.clouds.glow); su.cov.value = K.clouds.cov; su.ck.value = outdoor ? K.clouds.k : 0; su.tm.value = t;
    su.seed.value.set((id * 3.7) % 11, (id * 5.3) % 7);
    this.flakes.visible = outdoor;
    if (outdoor) this.poseFlakes(t, cam.position, s.light === "night" ? "#8a98c8" : s.light === "golden" ? "#ffeedd" : "#ffffff");
    // ---- dynamic set pieces ----
    const P = this.places;
    for (const fl of P.flags) fl.pose(t);
    const fireOn = s.place === "front" && s.light === "night";
    P.fireMesh.visible = fireOn;
    P.fireLight.intensity = fireOn ? 9 * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3)) : 0;
    if (fireOn) { P.fireMesh.scale.set(1, 0.9 + 0.15 * Math.sin(t * 11), 1); }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), fwd = cam.getWorldDirection(V(0, 0, 0));
    const st = stage(id, t, { pos: cam.position, right, fwd, sun: sunDir });
    this.props.begin();
    for (const pp of st.props) this.props.add(pp);
    this.props.end();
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
      (a.mat.userData.uFlat as { value: number }).value = Math.abs(p.roll ?? 0) > 1 ? 1 : 0;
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
