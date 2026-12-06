// AUSTRALIA postcard (golden hour): an outback highway. Red earth, red gravel shoulders, white guide posts with red
// reflectors, spinifex hummocks, ghost-gum trees, termite mounds, red boulders, a yellow diamond KANGAROO sign,
// a green distance sign (with the channel name), flat-topped mesas in the haze, a ute keeping LEFT with a grinning
// driver and kangaroos hopping across the road. Road along z, camera looks -z.
import * as THREE from "three";
import { SetModule, Ctx } from "../core";
import { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, rep, Batch, ctex, sticker, roadTex, dirtTex, tree, metal, rng, pick, lumpy, hills, woodTex, LAT, fit } from "../kit";
import { makeCar, spinWheels } from "../cars";
import { V, signTex, burst, bx, seatAct } from "./abroad_util";

const RW = 3.6;
const roo = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {   // kangaroo silhouette (facing right)
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath();
  g.ellipse(0, 0, 46, 30, -0.6, 0, 7); g.fill();                                  // body
  g.beginPath(); g.ellipse(30, -42, 16, 11, -0.3, 0, 7); g.fill();                // head
  g.beginPath(); g.moveTo(22, -50); g.lineTo(18, -74); g.lineTo(30, -52); g.fill(); g.beginPath(); g.moveTo(28, -52); g.lineTo(30, -74); g.lineTo(36, -50); g.fill();   // ears
  g.beginPath(); g.moveTo(44, -40); g.lineTo(52, -36); g.lineTo(42, -33); g.fill();   // snout
  g.beginPath(); g.moveTo(-30, 14); g.quadraticCurveTo(-80, 40, -112, 52); g.lineTo(-110, 58); g.quadraticCurveTo(-70, 50, -20, 28); g.fill();   // tail
  g.beginPath(); g.moveTo(-10, 18); g.lineTo(-4, 50); g.lineTo(40, 56); g.lineTo(40, 64); g.lineTo(-16, 62); g.lineTo(-28, 20); g.fill();   // leg + foot
  g.lineWidth = 7; g.lineCap = "round"; g.strokeStyle = g.fillStyle as string; g.beginPath(); g.moveTo(26, -14); g.lineTo(42, 4); g.stroke();   // arm
  g.restore();
};
const rooSignTex = () => ctex("ab_roosign", 512, 512, (g) => {
  g.translate(256, 256); g.rotate(Math.PI / 4); g.fillStyle = "#1a1a1a"; g.beginPath(); g.roundRect(-176, -176, 352, 352, 22); g.fill();
  g.fillStyle = "#ffd21c"; g.beginPath(); g.roundRect(-164, -164, 328, 328, 16); g.fill(); g.strokeStyle = "#1a1a1a"; g.lineWidth = 8; g.beginPath(); g.roundRect(-150, -150, 300, 300, 12); g.stroke();
  g.rotate(-Math.PI / 4); g.fillStyle = "#1a1a1a"; roo(g, 14, 12, 1.55);
});
const plateTex = () => ctex("ab_rooplate", 512, 192, (g) => { g.fillStyle = "#ffd21c"; g.fillRect(0, 0, 512, 192); g.strokeStyle = "#1a1a1a"; g.lineWidth = 12; g.strokeRect(10, 10, 492, 172); g.fillStyle = "#1a1a1a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "NEXT 14 km", 256, 98, 110, 460, LAT, "900"); });
const distTex = () => ctex("ab_ozdist", 768, 480, (g) => {
  g.fillStyle = "#0f6b3c"; g.beginPath(); g.roundRect(0, 0, 768, 480, 26); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 10; g.beginPath(); g.roundRect(14, 14, 740, 452, 18); g.stroke();
  g.fillStyle = "#fff"; g.font = "800 74px Inter, Arial"; g.textBaseline = "middle";
  [["TheGeocist", "42"], ["Warrabin", "118"], ["Coober Rock", "365"]].forEach(([a, b], i) => { g.textAlign = "left"; fit(g, a, 50, 110 + i * 130, 76, 480, LAT, "800"); g.textAlign = "right"; g.fillText(b, 718, 110 + i * 130); });
});
const stationTex = () => signTex("station", "WILGA DOWNS", "STATION  •  12 km  →", "#7a3a1c", "#f6e7c8", { border: "#f6e7c8", w: 1024, h: 384 });

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch(), r = rng(91);
  const Z1 = 30, Z0 = -700;
  flat(R, 2400, 2400, stdMap(rep(dirtTex("#c4622f", "oz"), 400, 400), { roughness: 0.95 }), 0, -0.02, -400);
  const rt = roadTex("oz_road", [[0.5, 0.014, "#f4f4ee", 110, 220], [0.045, 0.012, "#f4f4ee", 0, 0], [0.955, 0.012, "#f4f4ee", 0, 0]], "#7e7670");
  flat(R, RW * 2, Z1 - Z0, stdMap(rep(rt, 1, (Z1 - Z0) / 40), { roughness: 0.9 }), 0, 0.02, (Z1 + Z0) / 2);
  for (const s of [-1, 1]) flat(R, 1.6, Z1 - Z0, stdMap(rep(dirtTex("#a9502a", "ozg"), 1, (Z1 - Z0) / 3), { roughness: 1 }), s * (RW + 0.8), 0.012, (Z1 + Z0) / 2);
  for (let i = 0; i < 30; i++) flat(R, 2 + r() * 5, 2 + r() * 6, new THREE.MeshStandardMaterial({ color: pick(r, ["#d9824a", "#b3532a", "#e09a5c"]), transparent: true, opacity: 0.45, depthWrite: false, roughness: 1 }), (r() < 0.5 ? -1 : 1) * (6 + r() * 30), 0.005, 10 - r() * 160, r() * 3);
  // guide posts both sides (white with a red reflector facing the traffic on that side)
  const gp = std("#f4f4f0", 0.5), refl = std("#e8262d", 0.3);
  for (const s of [-1, 1]) for (let z = Z1 - 4; z > -400; z -= 24) { bt.add(bx(0.1, 1.05, 0.08), gp, s * (RW + 1.7), 0.52, z); bt.add(bx(0.06, 0.14, 0.02), refl, s * (RW + 1.7), 0.88, z + (s < 0 ? 0.05 : -0.05)); bt.add(bx(0.11, 0.08, 0.09), std("#1a1a1a", 0.6), s * (RW + 1.7), 1.06, z); }
  // spinifex hummocks: a soft dome + spiky blades
  const spinM = new THREE.MeshStandardMaterial({ color: "#c2b356", roughness: 0.95, vertexColors: true }), spikeM = std("#d7c96a", 0.9), spikeM2 = std("#a99a42", 0.9), dome = lumpy(0.55, 3, 2), spike = new THREE.ConeGeometry(0.035, 0.7, 3);
  const clump = (x: number, z: number, s: number) => { bt.add(dome, spinM, x, 0.05 * s, z, r() * 3, 0, 0, s);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + r(), tl = 0.5 + r() * 0.5; bt.add(spike, k % 2 ? spikeM : spikeM2, x + Math.cos(a) * 0.3 * s, 0.3 * s, z + Math.sin(a) * 0.3 * s, 0, Math.cos(a) * -0.7 * tl, Math.sin(a) * 0.7 * tl, s); } };
  for (let i = 0; i < 260; i++) { const s = r() < 0.5 ? -1 : 1, x = s * (RW + 2.2 + Math.pow(r(), 1.5) * 60), z = 14 - r() * 260; clump(x, z, 0.7 + r() * 0.9); }
  for (let i = 0; i < 18; i++) clump(-(RW + 2.0 + r() * 3), 6 - i * 2.2 - r(), 0.9 + r() * 0.5);
  // red boulders + termite mounds
  const rockM = new THREE.MeshStandardMaterial({ color: "#9a4524", roughness: 0.9, vertexColors: true });
  for (let i = 0; i < 40; i++) { const s = r() < 0.5 ? -1 : 1; bt.add(lumpy(0.4 + r() * 0.8, i, 2), rockM, s * (RW + 3 + r() * 40), 0.1, 10 - r() * 200, r() * 3, 0, 0, 1); }
  const moundM = new THREE.MeshStandardMaterial({ color: "#c8673a", roughness: 0.95, vertexColors: true });
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, h = 1.6 + r() * 1.4; const m = new THREE.Mesh(lumpy(0.6, i * 5, 3), moundM); m.position.set(s * (RW + 5 + r() * 25), h * 0.45, -6 - i * 14 - r() * 6); m.scale.set(1, h * 1.2, 0.9); m.castShadow = m.receiveShadow = true; R.add(m); }
  // ghost gums (near + far)
  const gums: [number, number, number][] = [[-9.5, -14, 1.5], [-13, -34, 1.7], [11, -22, 1.6], [16, -48, 1.8], [-22, -60, 1.9], [9, -80, 1.6], [-11, -95, 1.7], [24, -110, 2], [-30, -130, 2], [14, -150, 1.8], [-18, -190, 2], [30, -220, 2.1], [13, 3, 1.4], [40, -60, 2]];
  gums.forEach(([x, z, s], i) => tree(R, "gum", x, z, s, 60 + i));
  // the KANGAROO sign (left, facing the camera / the traffic on the left) + plate
  const SX = -(RW + 1.15), SZ = -6.5;
  bt.add(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 10), metal("#b9bec6", 0.35), SX, 1.55, SZ);
  const sg = panel(R, 1.35, 1.35, stdMap(rooSignTex(), { roughness: 0.45, transparent: true, alphaTest: 0.1 }), SX, 2.55, SZ + 0.06); sg.castShadow = true;
  const sp = panel(R, 0.92, 0.35, stdMap(plateTex(), { roughness: 0.45 }), SX, 1.62, SZ + 0.06); sp.castShadow = true;
  B(R, 0.94, 0.37, 0.03, metal("#9aa0a8", 0.4), SX, 1.62, SZ + 0.035, 0.01);
  { const back = new THREE.Mesh(new THREE.BoxGeometry(0.93, 0.93, 0.03), metal("#9aa0a8", 0.4)); back.position.set(SX, 2.55, SZ + 0.035); back.rotation.z = Math.PI / 4; back.castShadow = true; R.add(back); }
  // green distance sign further down on the left (channel name)
  { const x = -(RW + 2.4), z = -46; for (const d of [-1.2, 1.2]) bt.add(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 10), metal("#b9bec6", 0.35), x + d, 1.8, z);
    panel(R, 3.2, 2.0, stdMap(distTex(), { roughness: 0.5 }), x, 2.6, z + 0.05).castShadow = true; B(R, 3.24, 2.04, 0.05, metal("#8f959c", 0.4), x, 2.6, z + 0.01, 0.02); }
  // station sign on two timber posts (right) with the subscribe sticker on the near post + a drum mailbox
  { const x = RW + 3.4, z = -3.0, wood = stdMap(rep(woodTex("#8a5a32", "oz"), 1, 1), { roughness: 0.9 });
    for (const d of [-1.05, 1.05]) Bs(R, 0.18, 2.6, 0.18, wood, x + d, 0, z, 0.03);
    panel(R, 2.2, 0.82, stdMap(stationTex(), { roughness: 0.8 }), x, 2.05, z + 0.1).castShadow = true; B(R, 2.3, 0.9, 0.06, wood, x, 2.05, z + 0.04, 0.02);
    sticker(R, 0.5, x - 1.05 + 0.02, 1.25, z + 0.1);
    const drum = cyl(R, 0.29, 0.29, 0.86, std("#b84a22", 0.6), x + 2.4, 1.2, z, 16); drum.rotation.z = Math.PI / 2; Bs(R, 0.1, 1.0, 0.1, std("#6b4a2a", 0.9), x + 2.4, 0, z, 0.02); }
  // a cattle grid stripe + a fence line on the right
  for (let z = 10; z > -120; z -= 4) bt.add(bx(0.08, 1.15, 0.08), std("#6b4a2a", 0.9), RW + 6.5, 0.57, z);
  for (const y of [0.45, 0.75, 1.05]) bt.add(new THREE.CylinderGeometry(0.008, 0.008, 130, 4), metal("#9aa0a8", 0.4), RW + 6.5, y, -55, 0, 0, Math.PI / 2);
  bt.flush(R);
  // mesas + red ranges in the haze
  const mesaM = new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true });
  const mesa = (x: number, z: number, rad: number, h: number, seed: number) => {
    const g = new THREE.CylinderGeometry(rad * 0.82, rad * 1.25, h, 18, 6), p = g.attributes.position, col: number[] = [], c = new THREE.Color(), rr = rng(seed);
    const ns = Array.from({ length: 18 }, () => 0.85 + rr() * 0.3);
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px), k = ns[Math.floor(((a + Math.PI) / (Math.PI * 2)) * 18) % 18], hh = (py + h / 2) / h;
      const flare = 1 + (1 - hh) * (1 - hh) * 0.6; p.setX(i, px * k * flare); p.setZ(i, pz * k * flare);
      c.set(hh > 0.82 ? "#c9643a" : Math.floor(hh * 7) % 2 ? "#b4532c" : "#a54a28"); if (hh < 0.3) c.lerp(new THREE.Color("#c87a4a"), 0.5); col.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mesaM); m.position.set(x, h / 2 - 1, z); m.userData.noInk = true; R.add(m);
  };
  mesa(-120, -520, 60, 46, 1); mesa(40, -640, 90, 62, 2); mesa(190, -470, 50, 38, 3); mesa(-300, -700, 110, 70, 4); mesa(330, -760, 80, 54, 5); mesa(-40, -900, 120, 80, 6);
  hills(R, { r: 1100, h: 45, cols: ["#b0603e", "#c07c58", "#cf9a76"], n: 18, seed: 8 });
  // ---------- vehicles ----------
  const ute = makeCar("pickup", { color: "#f2f1ec", plate: "ROO 42", plateStyle: "au", rhd: true }); ute.rotation.y = -Math.PI / 2; R.add(ute);
  const far = makeCar("suv", { color: "#c8b48a", plate: "BUSH 7", plateStyle: "au", rhd: true, lite: true }); far.rotation.y = Math.PI / 2; R.add(far);
  // dust puffs behind the ute
  const dustM = new THREE.MeshStandardMaterial({ color: "#e8c09a", transparent: true, opacity: 0.18, roughness: 1, depthWrite: false }); dustM.userData.noInk = true;
  const dust: THREE.Mesh[] = []; for (let i = 0; i < 8; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), dustM); d.userData.noInk = true; R.add(d); dust.push(d); }
  const update = ({ t }: Ctx) => {
    const T = t - 22.58, uz = -44 + T * 24; ute.position.set(1.8, 0, uz); spinWheels(ute, T * 24);
    far.position.set(-1.8, 0, -70 - T * 22); spinWheels(far, T * 22);
    dust.forEach((d, i) => { const age = i * 0.12; d.position.set(1.8 + (i % 2 ? 0.6 : -0.6) * (1 + age), 0.4 + age * 0.9, uz - 3.4 - age * 6); d.scale.setScalar(0.35 + age * 1.1); });
  };
  return { root: R, update, ute };
}

let UTE: THREE.Object3D | null = null;
const hopper = (t: number, t0: number, x0: number, z: number, v: number, s: number, ph: number): Act => {
  const T = t - t0, P = 0.44, f = ((T / P + ph) % 1 + 1) % 1, air = f > 0.18 && f < 0.92, h = air ? Math.sin(((f - 0.18) / 0.74) * Math.PI) * 0.7 : 0;
  return { k: air ? "kangaroo_b" : "kangaroo_a", x: x0 + v * T, z, s, hop: h, roll: air ? -0.08 + 0.16 * ((f - 0.18) / 0.74) : 0 };
};
export const AUSTRALIA: SetModule = {
  name: "abroad-oz",
  build: (root) => { const b = build(root); UTE = b.ute; return { root: b.root, update: b.update }; },
  shots: [{
    key: "australia", a: 22.58, tod: "golden",
    cam: (u, t) => { const c = burst(22.82, 0.96, [-2.9, 1.3, 4.4], [-2.15, 0.85, 3.0], [-4.9, 2.2, -7.0], [0.4, 1.3, -12], 50, 48, 0.07, 0.035)(u, t); if (t < 22.82) { const d = 22.82 - t; c.pos = [c.pos[0] - d * 0.5, c.pos[1] + d * 0.25, c.pos[2] + d * 1.6]; } return c; },
    dof: 0.6, focus: [0.2, 1.2, -10.5], shadowR: 28, sunAz: 3.0, sunEl: 28, fog: [90, 1400],
    cast: (t) => {
      const out: Act[] = [];
      const d = seatAct(UTE, "aussie_drive_grin", 0.66); if (d) out.push(d);
      out.push(hopper(t, 22.58, -4.5, -9.5, 7.2, 0.8, 0.1));
      out.push(hopper(t, 22.58, -7.5, -12.5, 7.6, 0.7, 0.55));
      out.push({ k: "kangaroo_a", x: -6.2, z: -19, s: 0.72, flip: true });
      return out;
    },
  }],
};
