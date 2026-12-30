// The smugglers' truck: a real delivery box truck. The cab is a Mercedes-Benz Sprinter model (Cyberbotics / Webots, Apache License 2.0),
// cut out of the van by vodka-short/tools/truck_cab.py with the maker's logos removed; the cargo box, chassis and wheels are built here.
// Truck space: +x front, y up, ground at y = 0. Rear doors hinge at x = -2.27; `loot` is the lamp inside the box.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";
import { V3, add, box, canvasTex, flat, glow, lathe, rnd, std } from "./vkit";
import { bottles } from "./vprops";

const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
let CAB: THREE.Group | null = null;
PRE.push(new GLTFLoader().loadAsync(staticFile("vodka/m/truck_cab.glb")).then((g) => { g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry = toCreasedNormals(m.geometry, 0.6); }); CAB = g.scene; }));   // the file has no normals

export type Truck = { g: THREE.Group; wheels: THREE.Object3D[]; doors: THREE.Object3D[]; lights: THREE.Group };
const K = 0.86, CUT = 0.72, X0 = 0.52, cx = (x: number) => (x - CUT) * K + X0;   // van space -> truck space
export const WHEEL_R = 0.345;
/** for match cuts, truck space: the painted fish's eye on the +z side, the +z headlamp */
export const FISH_EYE: V3 = [-0.303, 1.928, 0.892], HEADLAMP: V3 = [cx(2.99) + 0.03, 1.05 * K, 0.77 * K];

/** painted sheet metal with road dirt creeping up from the bottom, faint panel seams and a few scuffs */
const panel = (w: number, h: number, base: string, seams: number, art?: (g: CanvasRenderingContext2D, W: number, H: number) => void) => { const W = 1536, H = Math.round((W * h) / w); return canvasTex(W, H, (g) => { const r = rnd(41); g.fillStyle = base; g.fillRect(0, 0, W, H); art?.(g, W, H);
  for (let k = 1; k < seams; k++) { const x = (k * W) / seams; g.fillStyle = "rgba(40,30,30,0.28)"; g.fillRect(x, 0, 3, H); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x + 3, 0, 3, H); for (let y = 40; y < H; y += 110) { g.fillStyle = "rgba(60,50,46,0.4)"; g.beginPath(); g.arc(x - 12, y, 4, 0, 7); g.fill(); } }
  const d = g.createLinearGradient(0, H * 0.62, 0, H); d.addColorStop(0, "rgba(96,70,48,0)"); d.addColorStop(1, "rgba(96,70,48,0.5)"); g.fillStyle = d; g.fillRect(0, H * 0.62, W, H * 0.38);
  for (let k = 0; k < 46; k++) { const x = r() * W, l = 20 + r() * 130; g.fillStyle = `rgba(92,66,46,${0.05 + r() * 0.1})`; g.fillRect(x, H - l - r() * 60, 2 + r() * 5, l + 60); } for (let k = 0; k < 9; k++) { g.strokeStyle = "rgba(70,60,60,0.25)"; g.lineWidth = 2; const x = r() * W, y = H * (0.3 + r() * 0.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + r() * 90, y + r() * 12 - 6); g.stroke(); } }); };
/** the fish always swims the way the truck drives: dir -1 looks left on the panel, 1 right */
const fishArt = (dir: number) => (g: CanvasRenderingContext2D, W: number, H: number) => { g.save(); g.translate(W * 0.5, H * 0.4); g.scale(W / 1150, W / 1150);
  g.fillStyle = "#c8432f"; g.fillRect(-600, 268, 1200, 30); g.fillStyle = "#2f8f94"; g.fillRect(-600, 306, 1200, 14);
  g.save(); g.scale(-dir, 1); g.fillStyle = "#2f8f94"; g.beginPath(); g.moveTo(-340, 0); g.bezierCurveTo(-230, -170, 60, -170, 230, -14); g.lineTo(380, -120); g.quadraticCurveTo(330, 0, 380, 120); g.lineTo(230, 14); g.bezierCurveTo(60, 170, -230, 170, -340, 0); g.fill(); g.beginPath(); g.moveTo(-90, -110); g.quadraticCurveTo(10, -210, 90, -98); g.fill();
  g.fillStyle = "#8fd0cc"; g.beginPath(); g.moveTo(-320, 14); g.bezierCurveTo(-200, 130, 40, 130, 190, 12); g.bezierCurveTo(40, 70, -200, 70, -320, 14); g.fill(); g.strokeStyle = "#1f6f76"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.arc(-250, 0, 92, -0.9, 0.9); g.stroke(); for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(-90 + k * 90, -8, 42, -0.8, 0.8); g.stroke(); }
  g.fillStyle = "#fff"; g.beginPath(); g.arc(-248, -34, 27, 0, 7); g.fill(); g.fillStyle = "#1a1420"; g.beginPath(); g.arc(-254, -31, 13, 0, 7); g.fill(); g.restore(); g.fillStyle = "#1a1420"; g.font = '900 118px "MontserratCap", Inter, "DejaVu Sans", sans-serif'; g.textAlign = "center"; g.fillText("VÄRSKE KALA", 0, 240, 980); g.restore(); };

export function wheel(dual: boolean, side: number) {
  const w = new THREE.Group(), R = WHEEL_R, rub = std("#26242a", { roughness: 0.92 }), steel = std("#c9c6c4", { roughness: 0.42, metalness: 0.65 }), dark = std("#1b1a1f", { roughness: 0.8 }), nut = std("#8d8a88", { roughness: 0.4, metalness: 0.7 });
  const tyre = (z: number) => { const t = add(w, lathe([[0.205, -0.085], [0.25, -0.1], [R - 0.045, -0.105], [R - 0.012, -0.09], [R, -0.07], [R, -0.035], [R - 0.012, -0.03], [R - 0.012, -0.022], [R, -0.017], [R, 0.017], [R - 0.012, 0.022], [R - 0.012, 0.03], [R, 0.035], [R, 0.07], [R - 0.012, 0.09], [R - 0.045, 0.105], [0.25, 0.1], [0.205, 0.085]], 56), rub, [0, 0, z]); t.rotation.x = Math.PI / 2; (t.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; };
  tyre(0); if (dual) tyre(-side * 0.225);
  const f = new THREE.Group(); f.scale.z = side; w.add(f); const rim = add(f, lathe([[0.212, 0.09], [0.2, 0.075], [0.192, 0.02], [0.17, 0.008], [0.12, dual ? -0.02 : 0.035], [0.075, dual ? -0.02 : 0.05], [0.0, dual ? -0.02 : 0.05]].map(([r, y]) => [r, -y] as [number, number]), 48), steel); rim.rotation.x = -Math.PI / 2; (rim.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const zc = dual ? 0.0 : 0.05; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; const h = add(f, new THREE.CircleGeometry(0.02, 20), dark, [Math.cos(a) * 0.15, Math.sin(a) * 0.15, zc - 0.012]); h.castShadow = false; add(f, new THREE.CylinderGeometry(0.012, 0.012, 0.022, 6).rotateX(Math.PI / 2), nut, [Math.cos(a + 0.52) * 0.085, Math.sin(a + 0.52) * 0.085, zc + 0.008]); }
  add(f, new THREE.CylinderGeometry(0.05, 0.056, dual ? 0.09 : 0.05, 28).rotateX(Math.PI / 2), nut, [0, 0, zc + 0.03]); add(f, new THREE.CylinderGeometry(0.036, 0.046, 0.014, 28).rotateX(Math.PI / 2), std("#c8432f", { roughness: 0.5 }), [0, 0, zc + (dual ? 0.08 : 0.06)]); return w;
}

export function cab(G: THREE.Group, teal: THREE.Material, lights: THREE.Group) {
  if (!CAB) return; const c = CAB.clone(true); c.scale.setScalar(K); c.position.x = X0 - CUT * K; G.add(c);
  const plastic = std("#2b2a31", { roughness: 0.75 }), glass = std("#5d8494", { roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.66, envMapIntensity: 1.5, depthWrite: false }), M: Record<string, THREE.Material> = { paint: teal, WINDOWS: glass, HANDLES: plastic, FRONT_RADIATOR: std("#17161b", { roughness: 0.7 }), part3: std("#a9c0cc", { roughness: 0.08, metalness: 0.9 }), part7: std("#f6f1e2", { roughness: 0.18, metalness: 0.1, emissive: "#ffdf9c", emissiveIntensity: 0.35 }), part8: std("#ee8a2c", { roughness: 0.3, emissive: "#a04808", emissiveIntensity: 0.5 }), BODY: std("#77706c", { roughness: 0.9 }), COCKPIT: std("#544c4e", { roughness: 0.9 }) };
  c.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.material = M[m.name] ?? M[m.parent?.name ?? ""] ?? plastic; m.castShadow = m.name !== "WINDOWS"; m.receiveShadow = true; if (m.material === glass) m.renderOrder = 2; });
  // our own round badge where the maker's star was, a number plate, wipers' shadow line, a sun visor
  const bd = canvasTex(256, 256, (g) => { g.fillStyle = "#c8432f"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#fff4da"; g.beginPath(); g.ellipse(118, 128, 66, 34, 0, 0, 7); g.moveTo(172, 128); g.lineTo(218, 92); g.lineTo(218, 164); g.closePath(); g.fill(); }); const b = add(G, new THREE.CylinderGeometry(0.105, 0.105, 0.05, 40).rotateZ(-Math.PI / 2), [std("#d8d4d0", { metalness: 0.7, roughness: 0.3 }), std("#ffffff", { map: bd, roughness: 0.5 }), plastic] as unknown as THREE.Material, [cx(3.1), 1.02 * K, 0]); b.rotation.x = 0;
  const pl = canvasTex(512, 116, (g) => { g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 512, 116); g.fillStyle = "#2458a8"; g.fillRect(0, 0, 58, 116); g.fillStyle = "#fff"; g.font = '900 34px "DejaVu Sans", sans-serif'; g.textAlign = "center"; g.fillText("EST", 29, 100, 50); g.fillStyle = "#1a1420"; g.font = '900 92px "DejaVu Sans", sans-serif'; g.fillText("407 KLA", 285, 92, 420); g.lineWidth = 8; g.strokeStyle = "#1a1420"; g.strokeRect(4, 4, 504, 108); });
  for (const [x, y, r] of [[cx(3.145), 0.475, 1], [-2.345, 0.6, -1]]) { const p = add(G, new THREE.PlaneGeometry(0.42, 0.095), std("#ffffff", { map: pl, roughness: 0.5 }), [x, y, 0]); p.rotation.y = (r * Math.PI) / 2; box(G, 0.012, 0.115, 0.45, plastic, [x - r * 0.012, y, 0]); }
  for (const s of [-1, 1]) { const p: V3 = [cx(2.99), 1.05 * K, s * 0.77 * K]; const l = add(lights, new THREE.SphereGeometry(0.052, 20, 14), flat("#fff3cc"), p, false); l.scale.x = 0.5; glow(lights, [p[0] + 0.12, p[1], p[2]], 1.35, "#ffd890", 0.85); }
}

/** a real box truck facing +x, a leaping-fish sign on its side as a cover story */
export function truck(load = true): Truck {
  const G = new THREE.Group(), teal = std("#2f7f7c", { roughness: 0.34, metalness: 0.12, envMapIntensity: 1.1 }), dk = std("#2a2730", { roughness: 0.75 }), alu = std("#bdb9b4", { roughness: 0.42, metalness: 0.65 }), red = std("#c8432f", { roughness: 0.45 }), inner = std("#d9ccb0", { roughness: 0.8 }), ply = std("#a07a54", { roughness: 0.85 });
  const W = 1.78, H = 1.78, L = 2.72, x0 = -2.25, y0 = 0.78, y1 = y0 + H, xm = x0 + L / 2;
  // chassis: two rails, cross members, fuel tank, underrun bars, spare wheel, propshaft
  for (const s of [-1, 1]) { box(G, 3.6, 0.13, 0.07, dk, [-0.4, 0.62, s * 0.36]); for (const y of [0.36, 0.52]) box(G, 1.45, 0.05, 0.035, alu, [-0.36, y, s * 0.84]); for (const x of [-0.95, 0.22]) box(G, 0.05, 0.32, 0.05, alu, [x, 0.52, s * 0.81]); } for (const x of [-2.1, -1.5, -0.7, 0.2]) box(G, 0.07, 0.1, 0.72, dk, [x, 0.62, 0]);
  const tank = add(G, new THREE.CylinderGeometry(0.17, 0.17, 0.62, 28).rotateZ(Math.PI / 2), alu, [-0.5, 0.45, 0.52]); void tank; add(G, new THREE.CylinderGeometry(0.035, 0.035, 2.8, 14).rotateZ(Math.PI / 2), dk, [-0.2, 0.42, 0]); add(G, new THREE.CylinderGeometry(0.06, 0.06, 1.5, 16).rotateX(Math.PI / 2), dk, [-1.42, WHEEL_R, 0]); add(G, new THREE.SphereGeometry(0.15, 20, 14), dk, [-1.42, WHEEL_R, 0]);
  // cargo box: painted panels in an aluminium frame, open at the back
  const sideM = [-1, 1].map((d) => std("#ffffff", { map: panel(L, H, "#efe4cc", 6, fishArt(d)), roughness: 0.5 })), plain = panel(W, H, "#efe4cc", 3), plainM = std("#ffffff", { map: plain, roughness: 0.5 });
  box(G, L, 0.07, W, ply, [xm, y0 + 0.0, 0]); box(G, L, 0.05, W, inner, [xm, y1, 0]); box(G, 0.05, H, W - 0.02, inner, [x0 + L - 0.03, y0 + H / 2, 0]); const fr = add(G, new THREE.PlaneGeometry(W, H), plainM, [x0 + L + 0.002, y0 + H / 2, 0]); fr.rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) { box(G, L, H, 0.045, inner, [xm, y0 + H / 2, s * (W / 2 - 0.03)]); const q = add(G, new THREE.PlaneGeometry(L, H), sideM[s > 0 ? 1 : 0], [xm, y0 + H / 2, s * (W / 2 + 0.002)]); if (s < 0) q.rotation.y = Math.PI;
    for (const y of [y0 - 0.01, y1]) box(G, L + 0.06, 0.09, 0.05, y > 2 ? red : alu, [xm, y, s * (W / 2 + 0.008)]); for (const x of [x0 + 0.01, x0 + L - 0.01]) box(G, 0.07, H, 0.055, alu, [x, y0 + H / 2, s * (W / 2 + 0.006)]); for (const x of [x0 + 0.35, xm, x0 + L - 0.35]) { box(G, 0.09, 0.04, 0.02, dk, [x, y0 - 0.005, s * (W / 2 + 0.04)]); box(G, 0.065, 0.026, 0.02, std("#f0a030", { emissive: "#c06810", emissiveIntensity: 0.7 }), [x, y0 - 0.005, s * (W / 2 + 0.05)]); }
    // mudguards and flaps over the rear wheels
    const mg = add(G, new THREE.CylinderGeometry(0.43, 0.43, 0.42, 30, 1, true, -Math.PI / 2 + 0.25, Math.PI - 0.5).rotateX(Math.PI / 2), std("#2a2730", { roughness: 0.8, side: THREE.DoubleSide }), [-1.42, 0.31, s * 0.66]); void mg; box(G, 0.02, 0.34, 0.4, dk, [-1.9, 0.38, s * 0.66]); }
  for (const x of [x0 + 0.01, x0 + L]) box(G, 0.07, 0.09, W + 0.06, red, [x, y1, 0]); box(G, L - 0.04, 0.02, W - 0.04, std("#d8cfbc", { roughness: 0.7 }), [xm, y1 + 0.035, 0]);
  // rear sill, step bumper, lamps
  box(G, 0.08, 0.12, W + 0.05, alu, [x0 + 0.0, y0 - 0.05, 0]); box(G, 0.1, 0.1, W - 0.1, dk, [x0 - 0.03, 0.46, 0]); for (const s of [-1, 1]) { box(G, 0.05, 0.2, 0.05, dk, [x0 + 0.02, 0.57, s * 0.5]); box(G, 0.05, 0.12, 0.34, dk, [x0 - 0.07, 0.6, s * 0.66]); [["#ff3a28", 0], ["#ffa030", 0.1], ["#fff0d8", -0.1]].forEach(([c, z]) => { const m = add(G, new THREE.CylinderGeometry(0.04, 0.04, 0.03, 22).rotateZ(Math.PI / 2), std(c as string, { roughness: 0.3, emissive: c as string, emissiveIntensity: 0.45 }), [x0 - 0.1, 0.6, s * 0.66 + (z as number)]); m.castShadow = false; }); }
  // rear doors: aluminium frame, two lock rods with handles, three hinges each
  const doors = [-1, 1].map((s) => { const d = new THREE.Group(), w = W / 2 - 0.02, z = -s * (w / 2); d.position.set(x0 - 0.02, y0 + H / 2, s * (W / 2 - 0.01)); box(d, 0.035, H - 0.04, w, inner, [0, 0, z]); const out = add(d, new THREE.PlaneGeometry(w - 0.02, H - 0.06), plainM, [-0.02, 0, z]); out.rotation.y = -Math.PI / 2; for (const y of [-1, 1]) box(d, 0.045, 0.05, w, alu, [-0.002, y * (H / 2 - 0.045), z]); for (const q of [0.02, w - 0.02]) box(d, 0.045, H - 0.04, 0.04, alu, [-0.002, 0, -s * q]);
    for (const q of [w * 0.42, w * 0.8]) { add(d, new THREE.CylinderGeometry(0.014, 0.014, H - 0.08, 12), alu, [-0.05, 0, -s * q]); for (const y of [-0.78, -0.35, 0.35, 0.78]) box(d, 0.035, 0.05, 0.06, dk, [-0.038, y, -s * q]); } box(d, 0.022, 0.035, w * 0.36, dk, [-0.066, -0.28, -s * w * 0.62]); box(d, 0.03, 0.09, 0.05, red, [-0.066, -0.28, -s * w * 0.44]); for (const y of [-0.6, 0, 0.6]) box(d, 0.06, 0.09, 0.09, dk, [-0.01, y, -s * 0.03]); G.add(d); return d; });
  // the cab, a roof deflector and the gap behind it
  const lights = new THREE.Group(); G.add(lights); cab(G, teal, lights); { const s = new THREE.Shape(); s.moveTo(0, -0.2); s.lineTo(0.7, -0.2); s.quadraticCurveTo(0.42, 0.12, 0.06, 0.26); s.lineTo(0, 0.26); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 16 }).translate(0, 0, -0.58); add(G, g, teal, [X0 + 0.04, 2.63 * K - 0.02, 0]); } box(G, 0.05, 1.5, 1.6, dk, [X0 + 0.0, 1.35, 0]);
  const wheels: THREE.Object3D[] = []; for (const [x, z, dual] of [[-1.42, 0.79, 1], [-1.42, -0.79, 1], [cx(2.1625), 0.76, 0], [cx(2.1625), -0.76, 0]]) { const p = new THREE.Group(), w = wheel(!!dual, Math.sign(z)); p.position.set(x, WHEEL_R, z); p.add(w); G.add(p); wheels.push(p); }
  if (load) { const at: V3[] = []; for (let r = 0; r < 4; r++) for (let z = 0; z < 11; z++) for (let x = 0; x < 3; x++) at.push([x0 + 0.42 + x * 0.12 + r * 0.02, y0 + 0.04 + r * 0.41, -0.68 + z * 0.136]); bottles(G, at, 1.05, -Math.PI / 2); for (let r = 1; r < 4; r++) box(G, 0.6, 0.03, W - 0.14, ply, [x0 + 0.55, y0 + 0.025 + r * 0.41, 0]); const li = new THREE.PointLight("#ffe0b0", 0, 4, 1.6); li.position.set(x0 + 0.2, 1.7, 0); li.name = "loot"; G.add(li); }
  return { g: G, wheels, doors, lights };
}
