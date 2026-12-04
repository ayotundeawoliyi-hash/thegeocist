// Life in the sky and on the land around the battery, so the night is not just clouds and one jet:
//   night: anti-aircraft tracer streams rising from the towns, searchlight beams sweeping, distant fires with smoke
//          columns, high aircraft with nav lights and blinking strobes, shooting stars, car headlights on the roads
//   dusk (the intro / loop shot): a flock of birds flapping across, an airliner high up with its contrail
//   always: round hay bales in the fields
import * as THREE from "three";
import { ctex, rng } from "./paint";
import { NOINK } from "./ink";
import { twoTone } from "./shade";

const TAU = Math.PI * 2;
const dot = () => ctex("lifeDot", 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 31); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const beamTex = () => ctex("lifeBeam", 32, 256, (g) => { const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.3, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 256); });
const puffTex = () => ctex("lifePuff", 128, 128, (g, r) => { for (let i = 0; i < 18; i++) { const x = 30 + r() * 68, y = 30 + r() * 68, rr = 16 + r() * 24, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
const streakTex = () => ctex("lifeStreak", 256, 16, (g) => { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.85, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,1)"); g.fillStyle = gr; g.fillRect(0, 4, 256, 8); });
const birdTex = (up: boolean) => ctex("lifeBird" + (up ? "U" : "D"), 128, 64, (g) => {
  g.strokeStyle = "#1c1a22"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
  if (up) { g.moveTo(8, 18); g.quadraticCurveTo(36, 10, 64, 36); g.quadraticCurveTo(92, 10, 120, 18); } else { g.moveTo(10, 44); g.quadraticCurveTo(36, 28, 64, 34); g.quadraticCurveTo(92, 28, 118, 44); }
  g.stroke(); g.fillStyle = "#1c1a22"; g.beginPath(); g.ellipse(64, 35, 9, 6, 0, 0, TAU); g.fill();
});
const add = (map: THREE.Texture, c: THREE.Color, op = 1) => new THREE.SpriteMaterial({ map, color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: op });

export class Life {
  private night = new THREE.Group(); private dusk = new THREE.Group();
  private tracers: { p: THREE.Points; base: THREE.Vector3; az: number; el: number; k: number }[] = [];
  private beams: { m: THREE.Mesh; az: number; el: number; k: number }[] = [];
  private smoke: { s: THREE.Sprite; base: THREE.Vector3; k: number }[] = [];
  private fires: THREE.Sprite[] = [];
  private planes: { g: THREE.Group; strobe: THREE.Sprite; beacon: THREE.Sprite; p0: THREE.Vector3; v: THREE.Vector3; k: number }[] = [];
  private stars: THREE.Sprite[] = [];
  private birds: THREE.Sprite[] = []; private birdUp: THREE.Texture; private birdDn: THREE.Texture;
  private liner: THREE.Group;
  private cars: { p: THREE.Points; segs: [THREE.Vector3, THREE.Vector3, number][] };
  constructor(G: THREE.Group, roads: [number, number, number, number][]) {
    const r = rng(1389);
    G.add(this.night, this.dusk);
    // tracer streams: 9 guns round the horizon, each a dotted line of glowing rounds
    for (let k = 0; k < 9; k++) {
      const a = r() * TAU, d = 1800 + r() * 6000, n = 40, pa = new Float32Array(n * 3);
      const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
      const p = new THREE.Points(gg, new THREE.PointsMaterial({ map: dot(), size: 9, sizeAttenuation: true, color: k % 3 ? new THREE.Color(3.0, 1.5, 0.45) : new THREE.Color(3.0, 2.4, 0.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      p.frustumCulled = false; p.layers.set(NOINK); this.night.add(p);
      this.tracers.push({ p, base: new THREE.Vector3(Math.cos(a) * d, 2, Math.sin(a) * d), az: r() * TAU, el: 0.95 + r() * 0.35, k });
    }
    // searchlights
    const bt = beamTex();
    for (let k = 0; k < 0; k++) {
      const a = r() * TAU, d = 1500 + r() * 4500, L = 3200;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(70, 4, L, 20, 1, true).translate(0, L / 2, 0), new THREE.MeshBasicMaterial({ map: bt, color: new THREE.Color(0.75, 0.82, 1.0), transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.position.set(Math.cos(a) * d, 2, Math.sin(a) * d); m.layers.set(NOINK); m.frustumCulled = false; this.night.add(m);
      this.beams.push({ m, az: r() * TAU, el: 0.9 + r() * 0.4, k });
    }
    // distant fires after the bombing: a ground glow and a leaning smoke column
    const pt = puffTex();
    for (let k = 0; k < 7; k++) {
      const a = r() * TAU, d = 4500 + r() * 6000, base = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d);
      const f = new THREE.Sprite(add(dot(), new THREE.Color(2.6, 1.1, 0.3))); f.position.copy(base).setY(30); f.scale.set(380, 160, 1); f.layers.set(NOINK); this.night.add(f); this.fires.push(f);
      for (let j = 0; j < 7; j++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, color: new THREE.Color(0.2, 0.19, 0.2), transparent: true, opacity: 0.55, depthWrite: false, fog: false })); s.layers.set(NOINK); this.night.add(s); this.smoke.push({ s, base, k: k * 7 + j }); }
    }
    // high aircraft: red/green nav lights, a white strobe and a red beacon
    for (let k = 0; k < 5; k++) {
      const g = new THREE.Group(), a = r() * TAU, d = 3000 + r() * 6000;
      const navR = new THREE.Sprite(add(dot(), new THREE.Color(3, 0.3, 0.3))), navG = new THREE.Sprite(add(dot(), new THREE.Color(0.3, 3, 0.6)));
      navR.position.x = -18; navG.position.x = 18; const strobe = new THREE.Sprite(add(dot(), new THREE.Color(4, 4, 4))), beacon = new THREE.Sprite(add(dot(), new THREE.Color(3.5, 0.4, 0.3)));
      for (const s of [navR, navG, strobe, beacon]) { s.scale.setScalar(s === strobe ? 70 : 38); s.layers.set(NOINK); g.add(s); }
      this.night.add(g);
      const dir = r() * TAU; this.planes.push({ g, strobe, beacon, p0: new THREE.Vector3(Math.cos(a) * d, 5500 + r() * 3500, Math.sin(a) * d), v: new THREE.Vector3(Math.cos(dir) * 210, 0, Math.sin(dir) * 210), k });
    }
    // shooting stars (placed round the camera each frame)
    const st = streakTex();
    for (let k = 0; k < 0; k++) { const s = new THREE.Sprite(add(st, new THREE.Color(2.2, 2.3, 2.6))); s.layers.set(NOINK); s.frustumCulled = false; this.night.add(s); this.stars.push(s); }
    // dusk: birds and an airliner with its contrail
    this.birdUp = birdTex(true); this.birdDn = birdTex(false);
    for (let k = 0; k < 13; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.birdUp, transparent: true, depthWrite: false, fog: false })); s.layers.set(NOINK); this.dusk.add(s); this.birds.push(s); }
    this.liner = new THREE.Group();
    const trail = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: new THREE.Color(1.1, 1.0, 1.0), transparent: true, opacity: 0.8, depthWrite: false, fog: false })); trail.center.set(1, 0.5); trail.scale.set(2600, 34, 1); trail.layers.set(NOINK); this.liner.add(trail);
    const body = new THREE.Sprite(add(dot(), new THREE.Color(2.5, 2.4, 2.2))); body.scale.setScalar(40); body.layers.set(NOINK); this.liner.add(body);
    this.dusk.add(this.liner);
    // cars on the roads between the towns: a white headlight dot and a red tail dot, moving
    const segs: [THREE.Vector3, THREE.Vector3, number][] = [];
    for (let k = 0; k < Math.min(30, roads.length); k++) { const [x0, z0, x1, z1] = roads[k]; segs.push([new THREE.Vector3(x0, 3, z0), new THREE.Vector3(x1, 3, z1), r()]); }
    const cp = new Float32Array(segs.length * 2 * 3), cc = new Float32Array(segs.length * 2 * 3);
    segs.forEach((_s, k) => { cc.set([2.8, 2.7, 2.3, 2.6, 0.2, 0.15], k * 6); });
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(cp, 3)); cg.setAttribute("color", new THREE.BufferAttribute(cc, 3));
    const cpts = new THREE.Points(cg, new THREE.PointsMaterial({ map: dot(), size: 16, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    cpts.frustumCulled = false; cpts.layers.set(NOINK); this.night.add(cpts); this.cars = { p: cpts, segs };
    // hay bales in the fields (solid, inked)
    const hay = twoTone(new THREE.MeshLambertMaterial({ map: ctex("hayBale", 128, 128, (g, rr) => { g.fillStyle = "#b8985a"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 400; i++) { g.strokeStyle = rr() < 0.5 ? "rgba(90,70,30,0.5)" : "rgba(230,210,150,0.5)"; g.lineWidth = 1.5; g.beginPath(); const x = rr() * 128, y = rr() * 128; g.moveTo(x, y); g.lineTo(x + (rr() - 0.5) * 20, y + (rr() - 0.5) * 4); g.stroke(); } }) }));
    const bale = new THREE.CylinderGeometry(0.75, 0.75, 1.2, 18).rotateZ(Math.PI / 2).translate(0, 0.75, 0);
    const im = new THREE.InstancedMesh(bale, hay, 260), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 90 + Math.sqrt(r()) * 1300; Q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); M.compose(new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), Q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M); }
    im.castShadow = true; im.receiveShadow = true; G.add(im);
  }
  /** id = shot, t = seconds (tf = loop-safe time for the intro/loop shots), camL = camera position in the village group */
  update(id: number, t: number, tf: number, isNight: boolean, isDusk: boolean, camL: THREE.Vector3) {
    this.night.visible = isNight; this.dusk.visible = isDusk;
    if (isNight) {
      const v = new THREE.Vector3();
      for (const T of this.tracers) {
        const on = Math.sin(t * 0.8 + T.k * 1.7) > -0.15, az = T.az + 0.25 * Math.sin(t * 0.45 + T.k), el = T.el + 0.08 * Math.sin(t * 0.6 + T.k * 2);
        T.p.visible = on; if (!on) continue;
        const dir = v.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), pa = T.p.geometry.attributes.position as THREE.BufferAttribute, n = pa.count;
        for (let j = 0; j < n; j++) { const a = (((t * 0.55 + j / n + T.k * 0.37) % 1) + 1) % 1 * 3.4; pa.setXYZ(j, T.base.x + dir.x * 620 * a, T.base.y + dir.y * 620 * a - 4.9 * a * a, T.base.z + dir.z * 620 * a); }
        pa.needsUpdate = true;
      }
      for (const B of this.beams) { const az = B.az + 0.6 * Math.sin(t * 0.28 + B.k * 1.3), el = B.el + 0.15 * Math.sin(t * 0.21 + B.k); B.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el))); }
      this.fires.forEach((f, k) => { const fl = 0.8 + 0.2 * Math.sin(t * 9 + k * 3) * Math.sin(t * 5.3 + k); (f.material as THREE.SpriteMaterial).opacity = fl; });
      for (const S of this.smoke) { S.s.visible = camL.y < 250; const j = S.k % 7, u = (((t * 0.05 + j / 7) % 1) + 1) % 1; S.s.position.set(S.base.x + u * 500, 80 + u * 1400, S.base.z + u * 120); S.s.scale.setScalar(260 + u * 700); (S.s.material as THREE.SpriteMaterial).opacity = 0.5 * Math.sin(Math.PI * u); }
      for (const P of this.planes) { P.g.position.copy(P.p0).addScaledVector(P.v, t); P.strobe.visible = ((t + P.k * 0.37) % 1.3) < 0.07; P.beacon.visible = ((t + P.k * 0.21) % 1.0) < 0.4; }
      this.stars.forEach((s, k) => {
        const per = 7 + k * 2.3, ph = (((t + k * 3.1) % per) + per) % per, on = ph < 0.55; s.visible = on; if (!on) return;
        const az = k * 2.2 + 0.4, el = 0.55 + 0.1 * k, u = ph / 0.55;
        s.position.set(camL.x + Math.cos(az) * 5000 + Math.sin(az) * (u - 0.5) * 900, camL.y + Math.sin(el) * 5000 - u * 260, camL.z + Math.sin(az) * 5000 - Math.cos(az) * (u - 0.5) * 900);
        s.scale.set(500, 10, 1); const m = s.material as THREE.SpriteMaterial; m.rotation = -0.3 - k * 0.2; m.opacity = Math.sin(Math.PI * u);
      });
      const cp = this.cars.p.geometry.attributes.position as THREE.BufferAttribute;
      this.cars.segs.forEach(([a, b, ph], k) => { const L = a.distanceTo(b), q = (((t * 22 / L + ph) % 1) + 1) % 1, back = 6 / L; cp.setXYZ(k * 2, a.x + (b.x - a.x) * q, 3, a.z + (b.z - a.z) * q); cp.setXYZ(k * 2 + 1, a.x + (b.x - a.x) * (q - back), 3, a.z + (b.z - a.z) * (q - back)); });
      cp.needsUpdate = true;
    }
    if (isDusk) {
      // a loose V of birds crossing in front of the setting sun (loop-safe time)
      const c = new THREE.Vector3(-302 + tf * 5, 60 + 1.5 * Math.sin(tf * 0.8), -236 + tf * 2);
      this.birds.forEach((s, k) => {
        const side = k % 2 ? 1 : -1, rank = Math.ceil(k / 2);
        s.position.set(c.x - rank * 2.4 + 0.4 * Math.sin(tf * 1.3 + k), c.y + 0.5 * Math.sin(tf * 2 + k * 1.7), c.z + side * rank * 2.6);
        s.scale.set(3.2, 1.6, 1); (s.material as THREE.SpriteMaterial).map = ((tf * 3.2 + k * 0.37) % 1 + 1) % 1 < 0.5 ? this.birdUp : this.birdDn;
      });
      this.liner.position.set(-60 + tf * 60, 2200, -5200); this.liner.children[0].scale.set(2600, 34, 1);
      void id;
    }
  }
}
