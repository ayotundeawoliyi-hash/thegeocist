// The prison world: sets (sets.ts) posed per frame from the shot list, plus story props: coins pouring out of the windows,
// the light bulb idea, phone ring arcs, money sacks, buses, snow, the swinging gate, boards slamming on closed prisons.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildSets, Sets } from "./sets";
import { who } from "./cast";
import { Cast2D } from "../apple/cards";
import { inkAll, mat, ctex, txt, TAU, waveFlag } from "../apple/lib";
import { Pen } from "../nato/toon";
import { FPS, shotAt, U, ease, out3, wt, Shot } from "./story";

Pen.hand = 2.2; // hand-drawn wobble on every character line


const sprite = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, sx: number, sy: number) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(key, w, h, draw), depthWrite: false })); s.scale.set(sx, sy, 1); return s; };

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#fff0d8", 2.7);
  hemi = new THREE.HemisphereLight("#bcdcff", "#b89ac8", 1.0);
  w: Sets; cast = new Cast2D(this.root); dofScale = 2.0;
  private env?: THREE.Texture;
  bill!: THREE.Mesh; roll!: THREE.Mesh; clouds!: THREE.Group; coins: THREE.InstancedMesh; snow: THREE.InstancedMesh; bulb: THREE.Sprite; ring: THREE.Sprite; fine: THREE.Sprite;
  constructor() {
    this.w = buildSets(this.root);
    const W = this.w;
    this.coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 18), mat("#f2bd3a", 0.28, 0.75), 220); this.coins.castShadow = true; this.root.add(this.coins);
    this.snow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 500); this.root.add(this.snow);
    this.bulb = sprite("pr_bulb", 256, 256, (g) => { g.strokeStyle = "#f2c230"; g.lineWidth = 10; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.moveTo(128 + Math.cos(a) * 80, 110 + Math.sin(a) * 80); g.lineTo(128 + Math.cos(a) * 110, 110 + Math.sin(a) * 110); g.stroke(); }
      g.fillStyle = "#fff3a0"; g.beginPath(); g.arc(128, 105, 56, 0, TAU); g.fill(); g.lineWidth = 8; g.strokeStyle = "#241726"; g.stroke(); g.fillStyle = "#b8bcc6"; g.fillRect(100, 158, 56, 40); g.strokeRect(100, 158, 56, 40); }, 1.0, 1.0);
    this.ring = sprite("pr_ring", 256, 256, (g) => { g.strokeStyle = "#241726"; g.lineCap = "round"; for (let k = 0; k < 3; k++) { g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 50 + k * 30, -0.6, 0.6); g.stroke(); g.beginPath(); g.arc(128, 128, 50 + k * 30, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); } }, 1.3, 1.3);
    this.fine = sprite("pr_fine", 256, 160, (g) => { g.fillStyle = "#fbf6e8"; g.fillRect(8, 8, 240, 144); g.strokeStyle = "#241726"; g.lineWidth = 6; g.strokeRect(8, 8, 240, 144); txt(g, "FINE", 128, 52, 46, "#c8202c"); txt(g, "€ 250", 128, 108, 40, "#241726"); }, 0.7, 0.44);
    this.root.add(this.bulb, this.ring, this.fine);
    const billT = ctex("pr_bill", 256, 1024, (g) => { g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 256, 1024); txt(g, "ENERGIENOTA", 128, 40, 26, "#1d1d22"); const rows = ["Verwarming", "Verlichting", "Personeel", "Bewaking", "Keuken", "Onderhoud", "Water", "Camera's", "Verwarming", "Personeel"];
      rows.forEach((rw, i) => { g.fillStyle = "#16161c"; g.font = "bold 26px sans-serif"; g.fillText(rw, 18, 100 + i * 80); g.textAlign = "right"; g.fillText("€ " + (120 + ((i * 377) % 880)) + ".000", 238, 100 + i * 80); g.textAlign = "left"; g.fillStyle = "rgba(60,60,70,0.5)"; g.fillRect(18, 116 + i * 80, 220, 3); });
      txt(g, "TOTAAL € 4.120.000", 128, 980, 22, "#c8202c"); });
    this.bill = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.4).translate(0, -1.7, 0), new THREE.MeshStandardMaterial({ map: billT, roughness: 0.8 })); this.bill.rotation.x = -Math.PI / 2; this.bill.userData.noInk = true;
    this.roll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 14).rotateZ(Math.PI / 2), mat("#fbf8f0", 0.8)); this.root.add(this.bill, this.roll);
    // clouds: soft cumulus sprites in a ring that travels with the camera, so every outdoor shot has a real sky
    const ct = (v: number) => ctex("pr_cumulus" + v, 512, 256, (g, r) => { const blobs: [number, number, number][] = [];
      for (let i = 0; i < 16; i++) { const x = 90 + r() * 330, top = 150 - Math.sin(((x - 90) / 330) * Math.PI) * (70 + v * 12) + r() * 20; blobs.push([x, top, 30 + r() * 40]); }
      for (const [x, y, rr] of blobs) { const gr = g.createRadialGradient(x - rr * 0.3, y - rr * 0.4, rr * 0.1, x, y, rr); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.7, "rgba(246,248,252,0.95)"); gr.addColorStop(1, "rgba(220,228,242,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); }
      const base = g.createLinearGradient(0, 150, 0, 215); base.addColorStop(0, "rgba(200,210,230,0)"); base.addColorStop(1, "rgba(185,198,222,0.85)"); g.globalCompositeOperation = "source-atop"; g.fillStyle = base; g.fillRect(0, 140, 512, 116); g.globalCompositeOperation = "source-over";
      g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.ellipse(256, 190, 180, 22, 0, 0, TAU); g.fill(); });
    this.clouds = new THREE.Group(); this.root.add(this.clouds);
    for (let i = 0; i < 22; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct(i % 4), fog: false, depthWrite: false, transparent: true })); const a = (i / 22) * TAU + (i % 3) * 0.2, d = 260 + (i % 5) * 70;
      c.position.set(Math.cos(a) * d, 70 + (i % 4) * 26 + (i % 2) * 14, Math.sin(a) * d); c.scale.set(130 + (i % 3) * 40, 65 + (i % 3) * 20, 1); c.renderOrder = -5; this.clouds.add(c); }
    inkAll(this.root, 0.0026);
    this.root.add(this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 4;
  }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    if (!this.env) { const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
    scene.environment = this.env; (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.45;
    const t = f / FPS, S = shotAt(f), u = U(S, t), c = S.cam(u, t);
    scene.background = null; scene.fog = new THREE.Fog(S.zone === "D" ? "#e8eef8" : "#f6e2c4", S.zone === "B" ? 60 : 140, S.zone === "B" ? 200 : 900);
    // micro camera drift: a slow breathing float on every shot
    const dx = 0.03 * Math.sin(t * 0.9), dy = 0.02 * Math.sin(t * 1.3 + 1);
    cam.position.set(c.pos[0] + dx, c.pos[1] + dy, c.pos[2]); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = 0.1; cam.far = 3000; cam.updateProjectionMatrix();
    this.w.sky.position.copy(cam.position);
    this.clouds.position.set(cam.position.x, 0, cam.position.z); this.clouds.rotation.y = t * 0.004; this.clouds.visible = S.zone !== "B" && !(globalThis as any).NOCLOUD;
    const L = new THREE.Vector3(...c.look), az = -35 * Math.PI / 180, el = (S.zone === "B" ? 62 : 44) * Math.PI / 180, R = S.shadowR ?? 22;
    this.sun.position.set(L.x + Math.sin(az) * Math.cos(el) * 120, L.y + Math.sin(el) * 120, L.z + Math.cos(az) * Math.cos(el) * 120); this.sun.target.position.copy(L);
    const sc = this.sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 320; sc.updateProjectionMatrix();
    this.sun.intensity = S.zone === "B" ? 2.0 : S.zone === "D" ? 2.3 : 2.7; this.hemi.intensity = S.zone === "B" ? 1.25 : 1.0;
    this.dofScale = S.dof ?? 2.0;
    this.story(S, t);
    for (const p of S.pose?.(t) ?? []) this.cast.add({ who: who(p.who), key: p.who, x: p.at[0], y: p.at[1], z: p.at[2], s: (p.s ?? 1.4) * 0.78, P: p.pose, t: p.t ?? t, dir: p.dir });
    cam.updateMatrixWorld(); this.cast.flush(cam);
    return L;
  }
  private story(S: Shot, t: number) {
    const W = this.w, k = S.key, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    W.windmill.userData.sails.rotation.z = -t * 0.6;
    W.water.position.x = Math.sin(t * 0.3) * 0.4;
    if (W.pris.nl) waveFlag(W.pris.nl, t); waveFlag(W.noFlag, t);
    // gate: opens on the unlock line, open for the prisoners going home + buses
    const open = k === "unlock" ? ease((t - 1.6) / 1.2) : ["early", "buses", "deal", "pays"].includes(k) ? 1 : 0;
    W.pris.doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * open * 1.6; });
    // closing boards: one, another, then a whole bunch more
    const tOne = wt("one", 18), tAn = wt("another", 18), tBunch = wt("whole bunch", 18);
    W.boards.forEach((b, i) => { const t0 = k === "close" ? (i === 1 ? tOne : i === 2 ? tAn : i === 0 ? 99 : tBunch + (i - 3) * 0.12) : k === "nobody" ? (i === 0 ? 99 : -1) : -1; const v = k === "close" || k === "nobody" ? out3((t - t0) / 0.25) : 0;
      b.visible = v > 0.01; b.scale.setScalar(Math.max(0.01, v * (1 + 0.15 * Math.sin(Math.min(1, (t - t0) / 0.3) * Math.PI)))); });
    W.hotel.visible = k === "hotel"; W.hotelCell.visible = k === "locked";
    W.boat.position.x = 40 - t * 0.45; W.tumble.visible = false; if (W.tumble.visible) { const q = t - S.a; W.tumble.position.set(-34 + q * 4.2, 0.6 + Math.abs(Math.sin(q * 4)) * 0.4, -3); W.tumble.rotation.z = -q * 6; }
    // buses: roll up to the gate and stop
    W.buses.forEach((b, i) => { b.visible = k === "buses" && !(globalThis as any).NOBUS; const q = out3((t - S.a + 0.2 - i * 0.5) / 2.2); b.position.set(-50 + (40 - i * 11) * q - 0, 0, 2.6 + i * 0.0 + (i ? 0 : 0)); b.position.x = -60 + q * (52 - i * 11); b.position.z = 2.7;
      b.children.forEach((ch) => { if ((ch as THREE.Mesh).userData.wheel) ch.rotation.z = -q * 30; }); });
    // cell doors: all open (slid back) except the locking moments
    for (const [key, d] of Object.entries(W.cellDoors)) { let o = 0; if (k === "lock" && key === "1_4") o = 1 - ease((t - wt("locking", 61) + 0.2) / 0.6); if (k === "locked" && key === "1_5") o = 1 - ease((t - wt("locked", 68) + 0.3) / 0.6);
      if (k === "emptier" || k === "empty" || (k === "furniture" && key === "-1_3")) o = 1; d.position.z = o * 2.6; }
    // heaters glow + lamps flick on (bills shot)
    const tH = wt("Heating", 34), tL = wt("lights", 34);
    W.heaters.forEach((h) => { const m = h.material as THREE.MeshStandardMaterial; const on = k === "bills" ? ease((t - tH) / 0.4) : 0; m.emissive.set("#ff5a1a"); m.emissiveIntensity = on * 0.9; });
    W.lamps.forEach((l, i) => { const on = k === "bills" ? (t > tL + i * 0.05 ? 1 : 0.15) : 1; (l.material as THREE.MeshBasicMaterial).color.setScalar(0.4 + 1.6 * on); });
    // coins pour from the windows (money shot)
    this.coins.visible = false;
    if (this.coins.visible) for (let i = 0; i < 220; i++) { const ph = (t * 0.55 + i * 0.137) % 1, wx = -15 + (i % 11) * 3, wy = 3.2 + ((i >> 3) % 2) * 3.6, vx = (((i * 37) % 9) - 4) * 0.3;
      V.set(wx + vx * ph * 3, wy + 3 * ph - 9.8 * ph * ph * 0.9, -5.6 + ph * 5.5); if (V.y < 0.05) V.y = 0.05; Q.setFromEuler(new THREE.Euler(t * 5 + i, i, t * 3)); M.compose(V, Q, one); this.coins.setMatrixAt(i, M); }
    this.coins.instanceMatrix.needsUpdate = true;
    this.bill.visible = k === "money"; if (this.bill.visible) { const q = out3((t - S.a - 0.5) / 2.2); this.bill.scale.set(1, Math.max(0.01, q), 1); this.bill.position.set(2.0, 0.012, -2.75); this.roll.position.set(2.0, 0.08, -2.75 + q * 3.4); this.roll.rotation.x = q * 30; }
    // sacks + the Norwegian flag at the Dutch gate
    W.sacks.visible = k === "pays"; this.roll.visible = k === "money"; W.noPole.visible = k === "pays";
    if (k === "pays") { W.noPole.position.set(11, 0, 0); W.sacks.position.set(0.8, 0, -2.0); const r = ease((t - wt("rent", 57)) / 1.2); W.noFlag.position.y = 0.6 + r * 5.3; }
    // snow in Norway
    this.snow.visible = S.zone === "D";
    if (this.snow.visible) { const cp = S.cam(0.5, t).pos; for (let i = 0; i < 500; i++) { const ph = (t * 0.12 + i * 0.6180339) % 1; V.set(cp[0] - 14 + ((i * 53) % 280) / 10 + Math.sin(t + i) * 0.3, 8 - ph * 9, cp[2] - 16 + ((i * 97) % 200) / 10); M.compose(V, Q.identity(), one); this.snow.setMatrixAt(i, M); } this.snow.instanceMatrix.needsUpdate = true; }
    // bulb over the boss, phone ring, the fine ticket
    this.bulb.visible = false; if (this.bulb.visible) { const zb = -8 + 5.6; this.bulb.position.set(-400 + 0.3, 3.05 + 0.05 * Math.sin(t * 6), zb); this.bulb.scale.setScalar(Math.min(1, (t - wt("strange", 37) + 0.1) / 0.2) * 0.9); }
    const ringing = k === "phone", buzz = ringing && (t * 2.5) % 1 < 0.6; const hs = W.phone.userData.handset as THREE.Group; hs.position.y = 0.115 + (buzz ? 0.012 * Math.abs(Math.sin(t * 70)) : 0); hs.rotation.z = buzz ? 0.06 * Math.sin(t * 55) : 0;
    ((W.phone.userData.led as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setRGB(buzz && (t * 8) % 1 < 0.5 ? 2.2 : 0.3, 0.05, 0.05);
    this.ring.visible = ringing && Math.sin(t * 8) > -0.3; this.ring.position.set(-400 + 0.3, 1.75, -15.4);
    this.fine.visible = false; this.fine.position.set(-24.2, 1.6 + 0.04 * Math.sin(t * 3), 1.6);
  }
}
