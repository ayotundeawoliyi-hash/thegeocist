// The Hong Kong world: street + flyover (street.ts) and the office (office.ts), posed per frame from the shot list (story.ts).
// Gradient toon sky with stars, a key light from behind the camera, hemisphere fill, sodium/neon point lights at night.
import * as THREE from "three";
import { buildStreet, Street, MAIN, PIGEON } from "./street";
import { buildOffice, Office, OFFICE } from "./office";
import { Cast, Act } from "./cast";
import { inkAll, drawDoll } from "./tl";
import { FPS, shotAt, U, ease, cl, Tod, C0, HITS, Shot, G0 } from "./story";

type Pal = { top: string; mid: string; bot: string; stars: number; key: string; keyI: number; el: number; side: number; hemiS: string; hemiG: string; hemiI: number; fog: string; fogN: number; fogF: number;
  tint: [number, number, number]; neon: number; win: number; lamp: number; pts: number };
const PAL: Record<Tod, Pal> = {
  night: { top: "#070a24", mid: "#1a1840", bot: "#4a2a5a", stars: 1, key: "#9aa8ff", keyI: 0.9, el: 50, side: 0.6, hemiS: "#7a80c8", hemiG: "#3a3048", hemiI: 1.7, fog: "#241c3c", fogN: 45, fogF: 320,
    tint: [0.9, 0.86, 0.96], neon: 1.55, win: 1.0, lamp: 1.0, pts: 1.0 },
  dusk: { top: "#2a3a80", mid: "#c86a7a", bot: "#ffb070", stars: 0.15, key: "#ffc8a0", keyI: 1.9, el: 16, side: 0.9, hemiS: "#ffe0d0", hemiG: "#5a5068", hemiI: 1.75, fog: "#d89090", fogN: 70, fogF: 420,
    tint: [1.0, 0.92, 0.88], neon: 1.25, win: 0.55, lamp: 0.9, pts: 1.0 },
  day: { top: "#5aa0e8", mid: "#a8d0f0", bot: "#e8f2f8", stars: 0, key: "#fff4e4", keyI: 1.6, el: 48, side: 0.5, hemiS: "#ffffff", hemiG: "#b8c4d8", hemiI: 1.45, fog: "#d8e8f4", fogN: 200, fogF: 900,
    tint: [1, 1, 1], neon: 1.0, win: 0, lamp: 0.6, pts: 0 },
  morning: { top: "#6aa0e0", mid: "#f0c8a0", bot: "#ffe0b0", stars: 0, key: "#ffd2a0", keyI: 2.0, el: 18, side: 0.4, hemiS: "#ffe8d8", hemiG: "#a8a8c0", hemiI: 1.3, fog: "#f0d8c0", fogN: 200, fogF: 900,
    tint: [1.0, 0.96, 0.9], neon: 1.0, win: 0, lamp: 0.6, pts: 0 },
};
const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const hide = (...o: THREE.Object3D[]) => o.forEach((x) => (x.visible = false));

export class World {
  root = new THREE.Group();
  key = new THREE.DirectionalLight("#ffffff", 1.6);
  hemi = new THREE.HemisphereLight("#ffffff", "#888888", 1.2);
  s: Street; o: Office; cast: Cast; dofScale = 2.0; focus = new THREE.Vector3();
  sky: THREE.Mesh; skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, stars: { value: 0 } };
  private lampBase = new Map<THREE.MeshBasicMaterial, THREE.Color>(); private ptBase = new Map<THREE.PointLight, number>();
  private lastDoll = ""; rings: THREE.Mesh[] = []; camQ = new THREE.Quaternion();
  constructor() {
    this.s = buildStreet(this.root); this.o = buildOffice(this.root);
    this.cast = new Cast(this.root);
    inkAll(this.s.root, 0.0042); inkAll(this.o.root, 0.0042);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform float stars; varying vec3 vD;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        void main(){ vec3 d = normalize(vD); float y = d.y; vec3 c = y > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, y)) : mix(bot, mid, smoothstep(-0.05, 0.12, y));
          vec3 q = floor(d * 260.0); float s = step(0.9965, h(q)) * stars * smoothstep(0.1, 0.4, y); gl_FragColor = vec4(c + vec3(s), 1.0); }` }));
    this.sky.userData.noInk = true; this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.root.add(this.sky);
    this.root.add(this.key, this.key.target, this.hemi);
    this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0005; this.key.shadow.normalBias = 0.03; this.key.shadow.radius = 3;
    for (let i = 0; i < 3; i++) { const r = this.s.ring.clone(); r.material = (this.s.ring.material as THREE.Material).clone(); this.root.add(r); this.rings.push(r); }
    for (const m of this.s.lamps) this.lampBase.set(m, m.color.clone());
    for (const p of this.s.pts) this.ptBase.set(p, p.intensity);
  }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, S = shotAt(t), u = U(S, t), P = PAL[S.tod], off = S.office ? OFFICE : new THREE.Vector3();
    scene.background = null; scene.fog = new THREE.Fog(P.fog, P.fogN, P.fogF);
    const c = S.cam(u, t), pos = V(c.pos).add(off), look = V(c.look).add(off);
    const sh = S.shake ? S.shake(t) : 0; pos.x += 0.012 * Math.sin(t * 0.9) + sh * Math.sin(t * 61); pos.y += 0.01 * Math.sin(t * 1.3 + 1) + sh * Math.sin(t * 47 + 1); look.x += sh * 0.5 * Math.sin(t * 53 + 2);
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = S.key === "fridge" || S.key === "write" || S.key === "shoe" ? 0.03 : 0.08; cam.far = 5000; cam.updateProjectionMatrix();
    this.focus.copy(S.focus ? V(S.focus).add(off) : look); this.dofScale = S.dof ?? 1.2;
    // sky + lights
    this.sky.position.copy(cam.position); this.skyU.top.value.set(P.top); this.skyU.mid.value.set(P.mid); this.skyU.bot.value.set(P.bot); this.skyU.stars.value = P.stars;
    const fwd = look.clone().sub(pos), cy = Math.atan2(fwd.x, fwd.z), az = cy + Math.PI + P.side, el = (P.el * Math.PI) / 180;
    if (S.office) { this.key.position.set(off.x - 6, 40, off.z - 60); this.key.target.position.copy(off); }
    else { this.key.position.set(look.x + Math.sin(az) * Math.cos(el) * 120, look.y + Math.sin(el) * 120, look.z + Math.cos(az) * Math.cos(el) * 120); this.key.target.position.copy(look); }
    const R = S.office ? 14 : 16, sc = this.key.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix();
    this.key.color.set(P.key); this.key.intensity = P.keyI; this.hemi.color.set(P.hemiS); this.hemi.groundColor.set(P.hemiG); this.hemi.intensity = P.hemiI;
    // neon, windows, lamps
    const W = this.s;
    for (const n of W.neon) { let k = P.neon * n.k; if (S.tod === "night" || S.tod === "dusk") k *= 0.92 + 0.08 * Math.sin(t * 13 + n.key.length * 2.1); n.m.color.setScalar(k); }
    for (const m of W.facades) m.emissiveIntensity = m.userData.shop ? P.win * 0.8 : P.win;
    for (const [m, b] of this.lampBase) m.color.copy(b).multiplyScalar(P.lamp);
    for (const [p, b] of this.ptBase) p.intensity = b * P.pts;
    W.skyline.material = W.skyMats[S.tod === "night" || S.tod === "dusk" ? 1 : 0];
    // the title neon: off until "Da Siu Yan", flickers on
    { let k = 1; if (S.key === "title") k = t < 32.2 ? 0.06 : t < 32.7 ? ([1, 0, 1, 1, 0, 1, 1, 1][Math.floor((t - 32.2) * 16) % 8] ? 1 : 0.1) : 1; W.titleMats.forEach((m) => m.color.setScalar(Math.max(0.06, k * P.neon * 1.1))); }
    this.camQ.copy(cam.quaternion); this.story(S, t);
    this.root.updateMatrixWorld(true);
    const list: Act[] = [...(S.cast?.(t) ?? [])].map((a) => (S.office && !a.f ? { ...a, f: this.o.root } : a));
    const tint = new THREE.Color(...P.tint);
    const hs = this.cast.place(list, cam, this.root, tint);
    this.hands(S, t, hs);
    return look;
  }
  /** props that travel between the cards' hands ($50 notes) */
  private hands(S: Shot, t: number, hs: THREE.Group[]) {
    const W = this.s; hide(W.note, ...W.notes);
    const fly = (n: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, k: number) => { n.visible = true; const e = ease(k); n.position.lerpVectors(a, b, e); n.position.y += Math.sin(e * Math.PI) * 0.22; n.rotation.set(0.3, -0.4 + e * 0.8, Math.sin(e * 9) * 0.4); };
    if (S.key === "pays" && hs[0] && hs[1] && t > 16.7 && t < 17.45) fly(W.note, hs[1].localToWorld(new THREE.Vector3(0.16, 1.06, 0.06)), hs[0].localToWorld(new THREE.Vector3(-0.42, 0.62, 0.06)), (t - 16.7) / 0.62);
    if (S.key === "pay" && hs[0] && hs[1] && t > 2.0 && t < 2.6) fly(W.note, hs[1].localToWorld(new THREE.Vector3(0.16, 1.06, 0.06)), hs[0].localToWorld(new THREE.Vector3(-0.42, 0.62, 0.06)), (t - 2.0) / 0.55);
    if (S.key === "charges" && hs[0] && t > 56.6 && t < 57.2) { const k = (t - 56.6) / 0.55; fly(W.notes[0], hs[1].localToWorld(new THREE.Vector3(-0.14, 1.06, 0.06)), hs[0].localToWorld(new THREE.Vector3(-0.42, 0.62, 0.06)), k); fly(W.notes[1], hs[2].localToWorld(new THREE.Vector3(0.16, 1.06, 0.06)), hs[0].localToWorld(new THREE.Vector3(0.42, 0.62, 0.06)), k * 0.96); }
  }
  private story(S: Shot, t: number) {
    const W = this.s, O = this.o, k = S.key, night = S.tod === "night", street = !S.office;
    // vehicles
    const place = (g: THREE.Object3D, x: number, z: number, dir: 1 | -1) => { g.visible = street; g.position.set(x, 0, z); g.rotation.y = dir > 0 ? 0 : Math.PI; g.traverse((o) => { if (o.userData.wheel) o.rotation.y = x / (o.userData.wheel as number); }); };
    const tr: Record<string, [number, number, 1 | -1, number, number, 1 | -1]> = { hook: [6 - 7 * t, 11, -1, -50 + 8 * t, 14, 1], walk: [-34 + 7 * (t - 10.8), 11, 1, 30, 14, -1], row: [40, 11, 1, 40, 14, 1], busy: [-14 + 5 * (t - 43.1), 14, 1, 20 - 6 * (t - 43.1), 11, -1],
      echo: [-20 + 4 * (t - 22.75), 11, 1, 40, 14, 1], bridge: [60, 11, 1, -26 + 5 * (t - 57.9), 14, 1] };
    const q = tr[k] ?? [80, 11, 1, 80, 14, 1]; place(W.tram, q[0], q[1], q[2]); place(W.tram2, q[3], q[4], q[5]);
    W.taxis.forEach((tx, i) => place(tx, ((i % 2 ? -1 : 1) * (12 * t + i * 23) % 140 + 140) % 140 - 70, i % 2 ? 6.4 : 8.0, i % 2 ? -1 : 1));
    place(W.minibus, ((-9 * t + 30) % 140 + 140) % 140 - 70, 6.4, -1);
    // incense smoke, candles, glowing tips
    W.smoke.forEach((sp) => { sp.visible = street; const d = sp.userData as { x: number; z: number; ph: number }, p = (t * 0.32 + d.ph) % 1;
      sp.position.set(d.x + 0.06 * Math.sin(t * 2 + d.ph * 9) * p, 0.5 + 1.0 * p, d.z - 0.1 * p); sp.scale.setScalar(0.12 + 0.4 * p); (sp.material as THREE.SpriteMaterial).opacity = 0.42 * (1 - p) * Math.min(1, p * 6) * (night ? 1 : 0.8); });
    W.flames.forEach((fl, i) => { fl.scale.set(1, 1 + 0.25 * Math.sin(t * 23 + i * 1.7), 1); });
    // pigeons (sitting; scatter at the echo)
    W.pigeons.forEach((p, i) => { const d = p.userData as { x: number; y: number; z: number; ph: number }; p.visible = street && !night;
      const go = k === "echo" ? Math.max(0, t - 23.0 - (i % 4) * 0.05) : 0; const flap = go > 0 && Math.floor(t * 14 + i) % 2 === 0;
      (p.material as THREE.SpriteMaterial).map = flap ? PIGEON.up() : PIGEON.down();
      p.position.set(d.x + go * (2 + (i % 3)) * (i % 2 ? 1 : -1), d.y + 0.16 + go * (2.5 + (i % 4) * 0.6) - 0.5 * go * go * 0.2 + (go ? 0 : 0.02 * Math.abs(Math.sin(t * 3 + d.ph))), d.z + go * 3.2); });
    // the echo: a shock ring along the underside of the deck + dust falling; a small ring at each smack
    { const m = W.ring.material as THREE.MeshBasicMaterial; m.opacity = 0; W.ring.visible = false;
      this.rings.forEach((r, i) => { r.visible = false; const e = (t - 22.98 - i * 0.16) / 0.9; if (k !== "echo" || e < 0 || e > 1) return; r.visible = true; r.position.set(MAIN.x + 0.05, 0.6 + 2.6 * e, -1.6);
        r.quaternion.copy(this.camQ); r.scale.setScalar(0.4 + 9 * Math.pow(e, 0.8)); (r.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - e); });
      if (["shoe", "smack", "villain", "pay"].includes(k)) for (const h of HITS) if (t > h && t < h + 0.25) { const e = (t - h) / 0.25; W.ring.visible = true; W.ring.position.set(MAIN.x + 0.05, 0.135, -1.28); W.ring.rotation.set(-Math.PI / 2, 0, 0); W.ring.scale.setScalar(0.1 + 0.45 * e); m.opacity = 0.9 * (1 - e); } }
    W.dust.forEach((d) => { const u = d.userData as { x: number; z: number; ph: number }, g = k === "echo" ? t - 23.05 - u.ph * 0.4 : -1; d.visible = g > 0; if (g > 0) { d.position.set(u.x, 6.0 - 2.2 * g * g, u.z); d.scale.setScalar(0.25 + g * 0.5); (d.material as THREE.SpriteMaterial).opacity = Math.max(0, 0.5 - g * 0.35); } });
    // the slipper (macro) + the paper doll + the pen
    hide(W.slipper, W.doll, W.pen, W.stamp, W.cashFan, ...W.coins);
    const dollName = k === "doll" || k === "tony" ? "TONY" : "GARY";
    if (["shoe", "write", "smack", "villain", "ritual", "doll"].includes(k)) { W.doll.visible = true;
      const rev = k === "write" ? cl((t - 18.95) / 1.3) : 1, key = dollName + rev.toFixed(3); if (key !== this.lastDoll) { drawDoll(W.dollG, dollName, rev); W.dollTex.needsUpdate = true; this.lastDoll = key; }
      if (k === "doll") { W.doll.position.set(1.86, 1.02, -0.3); W.doll.rotation.set(0, 0.1, -0.06 + 0.04 * Math.sin(t * 3)); W.doll.scale.setScalar(0.9); }
      else if (k === "write") { W.doll.position.set(MAIN.x - 0.2, 0.026, -1.15); W.doll.rotation.set(-Math.PI / 2, 0, 0); W.doll.scale.setScalar(1); }
      else { W.doll.position.set(MAIN.x + 0.05, 0.118, -1.28); W.doll.rotation.set(-Math.PI / 2, 0, 0.2); W.doll.scale.setScalar(0.55); } }
    if (k === "write") { W.pen.visible = true; const rev = cl((t - 18.95) / 1.3), wig = rev > 0 && rev < 1 ? 0.012 * Math.sin(t * 38) : 0;
      W.pen.position.set(MAIN.x - 0.2 - 0.106 + 0.212 * rev, 0.06 + (rev > 0 && rev < 1 ? 0 : 0.03), -1.15 + 0.016 + wig); W.pen.rotation.set(0.5, 0, -0.45); }
    if (k === "shoe") { W.slipper.visible = true; const h = 4.3, d = t - h; const lift = d < -0.4 ? ease((t - 3.9) / 0.2) : d < 0 ? Math.pow(-d / 0.4, 0.6) : d < 0.18 ? 0.25 * Math.sin((d / 0.18) * Math.PI) : 0;
      W.slipper.position.set(MAIN.x + 0.1, 0.13 + 0.32 * lift, -1.28 + 0.14); W.slipper.rotation.set(1.25 * lift, 0.35, 0); }
    // the certificate stamp
    if (k === "heritage") { W.stamp.visible = t < 41.6; const a = cl((t - 40.45) / 0.45), b = cl((t - 41.15) / 0.35);
      W.stamp.position.set(MAIN.x - 3 + 0.48, 1.7 + 0.25 * (1 - a) + 0.4 * b, -3.54 + 0.95 * (1 - Math.pow(a, 3)) + 0.9 * b); W.stamp.rotation.set(0.15 * (1 - a), 0, -0.12); }
    W.seal.visible = k !== "heritage" || t > 40.9; W.seal.scale.setScalar(k === "heritage" && t < 41.05 ? 1.15 - (t - 40.9) : 1);
    if (k === "charges" && t > 56.95) W.coins.forEach((c, i) => { const g = t - 56.95 - i * 0.03; if (g < 0) return; c.visible = true; c.position.set(MAIN.x - 0.3 + (i % 5) * 0.15, 0.6 + 2.2 * g - 4.9 * g * g + 0.4, -1.6 + (i % 3) * 0.1); c.rotation.set(t * 9 + i, i, 0); if (c.position.y < 0.05) c.visible = false; });
    // office: fridge door, clock, calendar, coffee, sun patch, the lunch box
    const dk = k === "fridge" ? ease((t - 7.05) / 0.45) : 0; O.door.rotation.y = 1.85 * dk; O.inLight.color.setScalar(0.2 + 1.3 * dk);
    const mins = k === "morning" ? 415 + 125 * ease((t - 24.35) / 0.8) : k === "spill" || k === "twice" ? 545 : k === "smug" ? 552 : k === "march" ? 600 : 750;
    O.hourH.rotation.z = -(mins / 720) * Math.PI * 2; O.minH.rotation.z = -((mins % 60) / 60) * Math.PI * 2;
    O.pages[2].visible = false; { const fk = k === "march" ? ease((t - 42.3) / 0.4) : 0; O.pages[1].rotation.x = -Math.PI * 0.98 * fk; O.pages[1].visible = fk < 0.96; }
    (O.sunPatch.material as THREE.MeshBasicMaterial).opacity = S.tod === "morning" ? 0.28 : 0;
    O.lunch.visible = k === "office";
    const burst = k === "spill" ? 25.98 : k === "twice" ? 27.66 : -9, g0 = t - burst;
    O.drops.forEach((d, i) => { d.visible = false; if (g0 < 0 || g0 > 1.4) return; const vx = Math.sin(i * 2.3) * 0.9, vy = 1.2 + (i % 5) * 0.3, vz = 0.5 + (i % 3) * 0.35, g = g0;
      const y = 0.95 + vy * g - 4.9 * g * g; d.visible = true; d.position.set(OFFICE.x + G0.x + 0.1 + vx * g, Math.max(0.02, y), OFFICE.z + G0.z + 0.15 + vz * g); d.scale.set(0.45, y < 0.03 ? 0.12 : 0.6, 0.45); });
    O.cup.visible = false;
    O.screens.forEach((m) => m.color.setScalar(1.05));
    void C0;
  }
}
