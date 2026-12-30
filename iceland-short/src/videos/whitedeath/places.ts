// The places of "The White Death", each one static batch per material plus a few dynamic parts:
//   forest - deep snow, snow drifts, snowy pines, Simo's hide (a packed snow berm), boulders, the red Finnish farmhouse
//            with white trim and a snowy roof, a woodpile, a fence, and the Finnish flag on a pole;
//   front  - the open snowfield of the Soviet side: the red Soviet flag, rows of canvas tents, field guns, a camp fire
//            with a glowing core, crates, barbed-wire posts, the far tree line of Finland;
//   ward   - a 1940 field hospital: board floor, painted walls, a window of winter light, iron beds, a side table.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, quad } from "./build";
import { flagTex, FlagCode } from "./art";
import { ctex } from "./paint";
import { NOINK } from "./ink";
import { ORIGIN, PlaceName, V3, FARM, FIN_FLAG, URS_FLAG, FIRE } from "./story";

const col = (c: string) => lam("c" + c, () => ({ color: c }));
const M4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s: V3 = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(...s));
const cyl = (r0: number, r1: number, h: number, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n).translate(0, h / 2, 0);
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u, v);
const noink = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => c.layers.set(NOINK)); return o; };
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** wavy cloth flag on a pole; the cloth is re-posed every frame */
export class Flag {
  mesh: THREE.Mesh;
  private w: number;
  constructor(parent: THREE.Object3D, b: Batch, code: FlagCode, x: number, z: number, h: number, w = 1.8, yaw = 0, y0 = 0) {
    b.add(cyl(0.05 * Math.max(1, w / 2), 0.05 * Math.max(1, w / 2), h, 8), col("#d9d6cf"), M4(x, y0, z));
    b.add(new THREE.SphereGeometry(0.09 * Math.max(1, w / 2), 10, 8), col("#d8b04a"), M4(x, y0 + h + 0.05, z));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.66, 14, 1), lam("flagM" + code, () => ({ map: flagTex(code), side: THREE.DoubleSide })));
    this.mesh.position.set(x, y0 + h - w * 0.36, z); this.mesh.rotation.y = yaw; this.mesh.castShadow = true; this.mesh.frustumCulled = false;
    this.w = w; parent.add(this.mesh);
  }
  pose(t: number) {
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute, w = this.w;
    for (let i = 0; i < p.count; i++) {
      const u = (i % 15) / 14, y = i < 15 ? w * 0.33 : -w * 0.33;
      p.setXYZ(i, u * w, y + 0.04 * u * Math.sin(t * 4 - u * 3), 0.14 * w * u * Math.sin(t * 4.2 - u * 5 + this.mesh.position.x));
    }
    p.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}

// ---------------- textures ----------------
/** wind-packed snow: soft blue-grey ripples, sastrugi streaks and sparkles on near-white */
const snowTex = () => ctex("snowHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#eef3f8"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const x = r() * 1024, y = r() * 1024, w = 40 + r() * 160, h = 6 + r() * 16;
    g.fillStyle = `rgba(${150 + r() * 30},${172 + r() * 30},${205 + r() * 30},${0.05 + r() * 0.08})`;
    g.beginPath(); g.ellipse(x, y, w, h, r() * 0.4 - 0.2, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 90; i++) { // soft wind ripples
    const x = r() * 1024, y = r() * 1024;
    g.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.18})`; g.lineWidth = 3 + r() * 5;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 6 + r() * 12, x + 80 + r() * 60, y + r() * 5); g.stroke();
  }
  for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.9)" : "rgba(170,195,230,0.35)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
});
const barkTex = () => ctex("barkHD", 256, 512, (g, r) => {
  g.fillStyle = "#6e4b36"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 70; i++) { g.fillStyle = r() > 0.5 ? "rgba(40,24,18,0.45)" : "rgba(150,110,80,0.35)"; g.fillRect(r() * 256, r() * 512, 4 + r() * 10, 30 + r() * 90); }
});
/** the farmhouse wall: falu-red vertical boards, white-framed windows */
const farmWall = (key: string, wm: number, hm: number, door: boolean) => ctex(key, Math.round(wm * 128), Math.round(hm * 128), (g, r) => {
  const W = wm * 128, H = hm * 128;
  g.fillStyle = "#9b2b23"; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 22) { g.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.08})`; g.fillRect(x, 0, 3, H); g.fillStyle = `rgba(255,190,170,${0.04 + r() * 0.05})`; g.fillRect(x + 4, 0, 6, H); }
  const win = (cx: number, cy: number) => {
    g.fillStyle = "#f4f1ea"; g.fillRect(cx - 52, cy - 70, 104, 140);
    g.fillStyle = "#24324a"; g.fillRect(cx - 42, cy - 60, 84, 120);
    g.fillStyle = "#ffcf7a"; g.globalAlpha = 0.25; g.fillRect(cx - 42, cy - 60, 84, 120); g.globalAlpha = 1;
    g.fillStyle = "#f4f1ea"; g.fillRect(cx - 4, cy - 60, 8, 120); g.fillRect(cx - 42, cy - 4, 84, 8);
  };
  const n = Math.max(1, Math.floor(wm / 2.6));
  for (let i = 0; i < n; i++) { const cx = ((i + 0.5) / n) * W; if (door && i === Math.floor(n / 2)) continue; win(cx, H * 0.48); }
  if (door) { const cx = W / 2; g.fillStyle = "#f4f1ea"; g.fillRect(cx - 62, H - 250, 124, 250); g.fillStyle = "#3b5a6e"; g.fillRect(cx - 50, H - 238, 100, 238); }
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H);
});
const canvasTex = () => ctex("tentCanvas", 512, 512, (g, r) => {
  g.fillStyle = "#8a8358"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) { g.fillStyle = r() > 0.5 ? "rgba(60,55,30,0.12)" : "rgba(200,190,140,0.1)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 40, 2); }
  g.fillStyle = "rgba(50,45,25,0.35)"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 5, 512);
});
const wardWall = () => ctex("wardWall", 512, 512, (g, r) => {
  g.fillStyle = "#cfe0d2"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#8fae9a"; g.fillRect(0, 330, 512, 182);
  g.fillStyle = "#6f8f7c"; g.fillRect(0, 322, 512, 10);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.04})`; g.fillRect(r() * 512, r() * 512, 20 + r() * 50, 2 + r() * 4); }
});
const boards = () => ctex("wardFloor", 512, 512, (g, r) => {
  for (let y = 0; y < 512; y += 64) { g.fillStyle = `hsl(28,${35 + r() * 10}%,${36 + r() * 8}%)`; g.fillRect(0, y, 512, 64); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, y, 512, 3); }
});
const winTex = () => ctex("wardWindow", 256, 320, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, "#bcd6f2"); gr.addColorStop(1, "#f2f6fb"); g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  g.fillStyle = "#e9eef3"; g.fillRect(0, 250, 256, 70);
  g.fillStyle = "#2f4a3a"; for (let i = 0; i < 6; i++) { const x = 20 + i * 44; g.beginPath(); g.moveTo(x, 150); g.lineTo(x - 18, 252); g.lineTo(x + 18, 252); g.fill(); }
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 256, 12); g.fillRect(0, 308, 256, 12); g.fillRect(0, 0, 12, 320); g.fillRect(244, 0, 12, 320); g.fillRect(122, 0, 12, 320); g.fillRect(0, 154, 256, 12);
});

const burlapTex = () => ctex("burlap", 256, 256, (g, r) => {
  g.fillStyle = "#a99670"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 3) { g.fillStyle = `rgba(70,55,30,${0.12 + r() * 0.1})`; g.fillRect(0, i, 256, 1); g.fillRect(i, 0, 1, 256); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "60,48,30" : "230,225,210"},${0.06 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 6 + r() * 16, r() * 3, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "rgba(60,45,25,0.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
});
const plankTex = () => ctex("planks", 256, 256, (g, r) => {
  for (let k = 0; k < 4; k++) {
    const y = k * 64, l = 40 + r() * 10;
    const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, `hsl(30,38%,${l + 6}%)`); gr.addColorStop(1, `hsl(28,40%,${l - 6}%)`);
    g.fillStyle = gr; g.fillRect(0, y, 256, 64);
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(60,35,18,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r(); const yy = y + 4 + r() * 56; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(80, yy + r() * 6 - 3, 170, yy + r() * 6 - 3, 256, yy); g.stroke(); }
    g.fillStyle = "rgba(30,18,10,0.7)"; g.fillRect(0, y, 256, 3);
    g.fillStyle = "#3a3030"; for (const x of [14, 242]) { g.beginPath(); g.arc(x, y + 32, 3, 0, Math.PI * 2); g.fill(); }
  }
});
const staveTex = () => ctex("staves", 256, 256, (g, r) => {
  for (let x = 0; x < 256; x += 21) { g.fillStyle = `hsl(28,${36 + r() * 10}%,${30 + r() * 9}%)`; g.fillRect(x, 0, 21, 256); g.fillStyle = "rgba(20,12,6,0.6)"; g.fillRect(x, 0, 2, 256); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(40,22,10,${0.1 + r() * 0.15})`; g.beginPath(); const x = r() * 256; g.moveTo(x, 0); g.lineTo(x + r() * 4, 256); g.stroke(); }
});
const birchTex = () => ctex("birchBark", 128, 512, (g, r) => {
  g.fillStyle = "#eeece4"; g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(30,26,24,${0.5 + r() * 0.4})`; const y = r() * 512, w = 6 + r() * 34; g.beginPath(); g.ellipse(r() * 128, y, w, 1.5 + r() * 3, 0, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(180,170,150,${0.2 + r() * 0.2})`; g.fillRect(r() * 128, r() * 512, 1 + r() * 3, 20 + r() * 50); }
  const gr = g.createLinearGradient(0, 380, 0, 512); gr.addColorStop(0, "rgba(40,34,30,0)"); gr.addColorStop(1, "rgba(40,34,30,0.75)"); g.fillStyle = gr; g.fillRect(0, 380, 128, 132);
});
/** spruce foliage, painted (Ricks-style): a soft dark-to-light gradient down each tier, big low-contrast clumps,
 *  a few soft frost dabs at the tips. No fine noise: it shimmers and reads as static at video size. */
const needleTex = (i: number) => {
  const t = ctex("needlesSoft" + i, 256, 256, (g, r) => {
    const base = [["#173a2a", "#2b5a3e"], ["#1a4030", "#30603f"], ["#163628", "#28543a"]][((i % 3) + 3) % 3];
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, base[0]); gr.addColorStop(1, base[1]); // v=0 crown side .. v=1 tips
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 70; k++) { // clumps of branches: soft lighter and darker patches, wider than tall
      const x = r() * 256, y = 40 + r() * 216, R = 14 + r() * 26, light = r() > 0.45, cg = g.createRadialGradient(x, y, 0, x, y, R);
      cg.addColorStop(0, light ? `rgba(70,120,80,${0.12 + r() * 0.12})` : `rgba(6,22,16,${0.14 + r() * 0.14})`); cg.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.translate(x, y); g.scale(1.6, 0.8); g.translate(-x, -y); g.fillStyle = cg; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.restore();
      for (const xx of [x - 256, x + 256]) { const c2 = g.createRadialGradient(xx, y, 0, xx, y, R); c2.addColorStop(0, light ? "rgba(70,120,80,0.12)" : "rgba(6,22,16,0.14)"); c2.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = c2; g.fillRect(xx - R, y - R, 2 * R, 2 * R); }
    }
    for (let k = 0; k < 40; k++) { // soft frost dabs near the branch tips
      const x = r() * 256, y = 180 + r() * 70, R = 4 + r() * 7, cg = g.createRadialGradient(x, y, 0, x, y, R);
      cg.addColorStop(0, `rgba(226,236,246,${0.2 + r() * 0.2})`); cg.addColorStop(1, "rgba(226,236,246,0)"); g.fillStyle = cg; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
  });
  t.repeat.set(2, 1);
  return t;
};

// ---------------- pieces ----------------
/** one ragged, drooping spruce tier (open cone): the rim sags and its outline is jagged like branch tips */
const tierGeo = (r: number, th: number, seed: number, droop: number, n = 14) => {
  const g = new THREE.ConeGeometry(r, th, n, 3, true).translate(0, th / 2, 0), pa = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), rr = Math.hypot(x, z);
    if (rr < 1e-5) continue;
    const a = Math.atan2(z, x), k = rr / r;
    const jag = 1 + (0.05 * Math.sin(a * 7 + seed) + 0.025 * Math.sin(a * 13 + seed * 2.3)) * k;
    pa.setXYZ(i, x * jag, y - droop * th * k * k * (0.75 + 0.35 * Math.sin(a * 5 + seed)), z * jag);
  }
  g.computeVertexNormals(); return g;
};
/** a frosted spruce (Ricks-style chunky but detailed): trunk, seven ragged drooping tiers of frosted needles, each
 *  draped with snow (open caps: no flat white disc under them), and a snow tuft on the crown */
const pine = (b: Batch, x: number, z: number, h: number, seed: number) => {
  const dark = lam("needlesSoft" + (seed % 3), () => ({ map: needleTex(seed % 3) }));
  const snow = lam("treeSnow", () => { const t = driftTex(); t.repeat.set(2, 1); return { map: t }; });
  b.add(cyl(0.09 * h / 6, 0.14 * h / 6, h * 0.3, 12), lam("bark", () => ({ map: barkTex() })), M4(x, 0, z));
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, r = (0.34 - 0.26 * k) * h * (0.9 + 0.2 * hh(seed, i)), y = h * (0.2 + 0.105 * i), th = h * 0.2;
    const yaw = hh(seed, i + 9) * 6, sd = seed * 1.7 + i * 2.1;
    b.add(tierGeo(r, th, sd, 0.2, 22), dark, M4(x, y, z, yaw));
    b.add(tierGeo(r * 0.8, th * 0.62, sd, 0.22, 18), snow, M4(x, y + th * 0.3, z, yaw));
  }
  b.add(new THREE.SphereGeometry(0.06 * h / 6, 8, 6), snow, M4(x, h * 0.98, z, 0, 0, 0, [1, 1.4, 1]));
};
/** a tuft of dry winter grass poking out of the snow: a few thin golden blades, splayed */
const tuft = (b: Batch, x: number, z: number, s: number, seed: number) => {
  const n = 5 + Math.floor(hh(seed, 1) * 5);
  for (let k = 0; k < n; k++) {
    const h = s * (0.12 + 0.14 * hh(seed, k + 3)), yaw = hh(seed, k + 20) * 6.28, tilt = 0.15 + 0.5 * hh(seed, k + 40);
    b.add(new THREE.ConeGeometry(0.006 * s / 0.2 + 0.004, h, 4).translate(0, h / 2, 0), col(hh(seed, k + 60) > 0.5 ? "#b89c5e" : "#9a7f48"),
      M4(x + (hh(seed, k + 80) - 0.5) * 0.05, 0, z + (hh(seed, k + 90) - 0.5) * 0.05, yaw, tilt, 0));
  }
};
/** a soft snow drift: a flattened sphere sunk into the ground */
/** wind-blown drift: a smooth, gently lumpy dome (no UV pinch: the drift texture is fine grain only) */
const DRIFT_GEO = (() => {
  const g = new THREE.SphereGeometry(1, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2), pa = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i); const k = 1 + 0.07 * Math.sin(v.x * 3.1 + 1.3) * Math.cos(v.z * 2.7 + 0.4) + 0.04 * Math.sin(v.x * 7 + v.z * 5);
    pa.setXYZ(i, v.x * k, Math.max(0, v.y * (k + 0.05 * Math.sin(v.z * 4))), v.z * k);
  }
  g.computeVertexNormals(); return g;
})();
const driftTex = () => ctex("driftHD", 512, 512, (g, r) => {
  g.fillStyle = "#f1f5f9"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512, R = 30 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(176,196,226,${0.05 + r() * 0.05})`); gr.addColorStop(1, "rgba(176,196,226,0)"); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  for (let i = 0; i < 2200; i++) { g.fillStyle = r() > 0.55 ? "rgba(255,255,255,0.95)" : "rgba(160,186,224,0.3)"; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
});
/** the detail layer round Simo's hide: 12 x 12 m from (x - 6, z - 6), 2048 px (170 px / m) */
const HS = { x: 2, z: 0, w: 12 };
const hideSnowTex = () => ctex("hideSnow", 2048, 2048, (g, r) => {
  const S = 2048 / HS.w, X = (x: number) => (x - HS.x + HS.w / 2) * S, Z = (z: number) => (z - HS.z + HS.w / 2) * S;
  const edge = (px: number, py: number) => Math.min(1, Math.min(px, py, 2048 - px, 2048 - py) / 260);
  g.clearRect(0, 0, 2048, 2048);
  // blue shadow pools: soft hollows between the drifts
  for (let i = 0; i < 70; i++) {
    const x = r() * 2048, y = r() * 2048, R = 60 + r() * 220, a = (0.07 + r() * 0.09) * edge(x, y), gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(150,176,222,${a})`); gr.addColorStop(1, "rgba(150,176,222,0)");
    g.save(); g.translate(x, y); g.scale(1.8, 0.7); g.translate(-x, -y); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.restore();
  }
  // wind ripples: thin bright crests with a blue shadow line on the lee side
  for (let i = 0; i < 260; i++) {
    const x = r() * 2048, y = r() * 2048, L = 50 + r() * 150, b = (r() - 0.5) * 14, e = edge(x, y);
    g.lineCap = "round";
    g.strokeStyle = `rgba(140,166,212,${(0.12 + r() * 0.14) * e})`; g.lineWidth = 2 + r() * 2.5;
    g.beginPath(); g.moveTo(x, y + 3); g.quadraticCurveTo(x + L / 2, y + 3 + b, x + L, y + 3); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${(0.35 + r() * 0.4) * e})`; g.lineWidth = 2 + r() * 2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y + b, x + L, y); g.stroke();
  }
  // a dent in the snow: blue-shadowed far wall, bright lit lip
  const dent = (x: number, y: number, rx: number, ry: number, rot: number, k = 1) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    const gr = g.createRadialGradient(0, -ry * 0.3, 0, 0, 0, Math.max(rx, ry));
    gr.addColorStop(0, `rgba(120,148,200,${0.42 * k})`); gr.addColorStop(0.7, `rgba(150,176,222,${0.25 * k})`); gr.addColorStop(1, "rgba(150,176,222,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(255,255,255,${0.7 * k})`; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 1.5, rx, ry, 0, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    g.restore();
  };
  // ski tracks: from the back of the clearing to the skis stuck in the snow
  const track = (pts: [number, number][], gap: number) => {
    for (const sd of [-1, 1]) {
      g.lineCap = "round"; g.beginPath();
      pts.forEach(([x, z], i) => {
        const [x2, z2] = pts[Math.min(pts.length - 1, i + 1)], [x1, z1] = pts[Math.max(0, i - 1)], dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz) || 1;
        const px = X(x - (dz / L) * gap * sd), py = Z(z + (dx / L) * gap * sd);
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      });
      g.strokeStyle = "rgba(128,156,206,0.5)"; g.lineWidth = 0.075 * S; g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 0.02 * S; g.stroke();
    }
  };
  const spline = (a: [number, number], b: [number, number], c: [number, number], n = 40) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n; return [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]] as [number, number];
  });
  track(spline([7.6, 5.5], [3.2, 4.2], [-0.9, 1.75]), 0.085);
  track(spline([7.9, -5.6], [5.4, 2.6], [7.4, 5.9]), 0.085); // an older track along the clearing
  // boot prints from the skis to the hide, then the crawl: knee and elbow pits and a shallow drag furrow
  for (let i = 0; i < 6; i++) { const t = i / 5, x = -0.9 + 1.05 * t + (i % 2 ? 0.1 : -0.1), z = 1.7 + 0.25 * t; dent(X(x), Z(z), 0.06 * S, 0.13 * S, 1.2 + (r() - 0.5) * 0.3); }
  const fur = g.createLinearGradient(X(0.05), Z(1.0), X(0.05), Z(2.3));
  fur.addColorStop(0, "rgba(140,166,214,0.32)"); fur.addColorStop(1, "rgba(140,166,214,0)");
  g.fillStyle = fur; g.beginPath(); g.ellipse(X(0.12), Z(1.55), 0.32 * S, 0.62 * S, 0, 0, Math.PI * 2); g.fill();
  for (const [x, z] of [[0.42, 0.28], [-0.3, 0.32], [0.45, -0.32], [-0.32, -0.28], [0.5, 0.6]] as [number, number][]) dent(X(x), Z(z), 0.09 * S, 0.12 * S, 0.3, 0.8);
  // the packed snow in front of the muzzle (he pats it down so the shot raises no powder)
  const pk = g.createRadialGradient(X(0.05), Z(-1.05), 0, X(0.05), Z(-1.05), 0.35 * S);
  pk.addColorStop(0, "rgba(206,220,240,0.5)"); pk.addColorStop(1, "rgba(206,220,240,0)"); g.fillStyle = pk; g.fillRect(X(-0.4), Z(-1.5), 0.9 * S, 0.9 * S);
  // sparkle: white glints with a cool blue partner pixel
  for (let i = 0; i < 9000; i++) {
    const x = r() * 2048, y = r() * 2048, e = edge(x, y), s = r() < 0.08 ? 3 : 2;
    g.fillStyle = `rgba(255,255,255,${(0.55 + r() * 0.45) * e})`; g.fillRect(x, y, s, s);
    if (r() < 0.4) { g.fillStyle = `rgba(150,180,235,${0.4 * e})`; g.fillRect(x + s, y + 1, 2, 2); }
  }
});
const drift = (b: Batch, x: number, z: number, rx: number, ry: number, rz: number, yaw = 0) =>
  b.add(DRIFT_GEO, lam("drift2", () => { const t = driftTex(); t.repeat.set(6, 2); return { map: t }; }), M4(x, 0, z, yaw, 0, 0, [rx, ry, rz]));
const boulder = (b: Batch, x: number, z: number, s: number) => {
  b.add(new THREE.DodecahedronGeometry(s, 0), col("#7d8590"), M4(x, s * 0.35, z, s * 3, 0.3, 0.2, [1.2, 0.7, 1]));
  b.add(new THREE.SphereGeometry(s * 0.95, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.6), col("#f3f7fb"), M4(x, s * 0.55, z, 0, 0, 0, [1.25, 0.5, 1.05]));
};
/** a gable-roofed box house; ridge along x */
const farmhouse = (b: Batch, x: number, z: number, w: number, d: number, h: number, yaw: number) => {
  const g = new THREE.Group();
  const front = lam("farmF", () => ({ map: farmWall("farmF", w, h, true) })), sideW = lam("farmS", () => ({ map: farmWall("farmS", d, h, false) }));
  g.add(new THREE.Mesh(quad(V(-w / 2, 0, d / 2), V(w / 2, 0, d / 2), V(w / 2, h, d / 2), V(-w / 2, h, d / 2)), front));
  g.add(new THREE.Mesh(quad(V(w / 2, 0, -d / 2), V(-w / 2, 0, -d / 2), V(-w / 2, h, -d / 2), V(w / 2, h, -d / 2)), front));
  g.add(new THREE.Mesh(quad(V(w / 2, 0, d / 2), V(w / 2, 0, -d / 2), V(w / 2, h, -d / 2), V(w / 2, h, d / 2)), sideW));
  g.add(new THREE.Mesh(quad(V(-w / 2, 0, -d / 2), V(-w / 2, 0, d / 2), V(-w / 2, h, d / 2), V(-w / 2, h, -d / 2)), sideW));
  const red = col("#9b2b23"), rh = d * 0.42, ov = 0.35;
  for (const s of [-1, 1]) { // gable triangles
    const tri = new THREE.BufferGeometry();
    tri.setAttribute("position", new THREE.Float32BufferAttribute([s * w / 2, h, s * d / 2, s * w / 2, h, -s * d / 2, s * w / 2, h + rh, 0], 3));
    tri.computeVertexNormals(); g.add(new THREE.Mesh(tri, red));
  }
  const snowRoof = col("#eef3f8");
  for (const s of [-1, 1]) {
    const slope = Math.hypot(d / 2 + ov, rh + ov * rh / (d / 2));
    const plate = new THREE.BoxGeometry(w + 2 * ov, 0.28, slope).translate(0, 0, s * slope / 2);
    const m = new THREE.Mesh(plate, snowRoof); m.position.set(0, h + rh, 0); m.rotation.x = s * (Math.PI / 2 - Math.atan2(d / 2, rh)); g.add(m);
    const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * ov, 0.1, slope).translate(0, -0.18, s * slope / 2), col("#3a3434")); eave.position.copy(m.position); eave.rotation.copy(m.rotation); g.add(eave);
  }
  for (const [cx, cz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) g.add(new THREE.Mesh(boxGeo(V(cx - 0.1, 0, cz - 0.1), V(cx + 0.1, h, cz + 0.1)), col("#f4f1ea")));
  g.add(new THREE.Mesh(boxGeo(V(w * 0.22, h + rh * 0.4, -0.35), V(w * 0.22 + 0.7, h + rh + 0.9, 0.35)), col("#8a5a48"))); // chimney
  g.add(new THREE.Mesh(boxGeo(V(-w / 2 - 0.1, 0, -d / 2 - 0.1), V(w / 2 + 0.1, 0.5, d / 2 + 0.1)), col("#6d6a66"))); // stone footing
  g.position.set(x, 0, z); g.rotation.y = yaw; g.updateMatrixWorld(true);
  b.addObject(g, new THREE.Matrix4());
};
const tent = (b: Batch, x: number, z: number, s: number, yaw: number) => {
  const cv = lam("tent", () => ({ map: canvasTex() }));
  b.add(new THREE.ConeGeometry(2.2 * s, 2.6 * s, 4, 1).rotateY(Math.PI / 4).translate(0, 1.3 * s, 0), cv, M4(x, 0, z, yaw, 0, 0, [1.3, 1, 1]));
  b.add(new THREE.ConeGeometry(1.2 * s, 0.9 * s, 4, 1).rotateY(Math.PI / 4).translate(0, 2.17 * s, 0), col("#f3f7fb"), M4(x, 0, z, yaw, 0, 0, [1.3, 1, 1]));
  b.add(boxGeo(V(-0.45 * s, 0, 1.52 * s), V(0.45 * s, 1.2 * s, 1.56 * s)), col("#2a2518"), M4(x, 0, z, yaw));
  b.add(cyl(0.03, 0.03, 3.0 * s, 6), col("#5a4a32"), M4(x, 0, z, yaw));
};
/** a WWII-era field gun: shield, barrel, carriage, wheels, trail */
const fieldGun = (b: Batch, x: number, z: number, yaw: number, elev = 0.35) => {
  const ol = col("#5b6440"), dk = col("#33392a");
  const g = new THREE.Group();
  const wheel = (sx: number) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 18).rotateZ(Math.PI / 2), dk); w.position.set(sx, 0.55, 0); g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10).rotateZ(Math.PI / 2), ol); hub.position.set(sx, 0.55, 0); g.add(hub); };
  wheel(-0.75); wheel(0.75);
  g.add(new THREE.Mesh(boxGeo(V(-0.8, 0.5, -0.08), V(0.8, 0.62, 0.08)), ol));
  const shield = new THREE.Mesh(boxGeo(V(-0.95, 0.55, -0.04), V(0.95, 1.7, 0.04)), ol); shield.position.z = 0.25; shield.rotation.x = -0.12; g.add(shield);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.0, 12).rotateX(Math.PI / 2).translate(0, 0, 1.2), dk); barrel.position.set(0, 1.05, 0); barrel.rotation.x = -elev; g.add(barrel);
  const cradle = new THREE.Mesh(boxGeo(V(-0.16, 0.85, -0.9), V(0.16, 1.15, 0.6)), ol); cradle.rotation.x = -elev * 0.6; g.add(cradle);
  for (const s of [-1, 1]) { const tr = new THREE.Mesh(boxGeo(V(-0.07, -0.07, -2.6), V(0.07, 0.07, 0)), ol); tr.position.set(s * 0.2, 0.55, -0.1); tr.rotation.set(-0.2, s * 0.2, 0); g.add(tr); }
  g.position.set(x, 0, z); g.rotation.y = yaw; g.updateMatrixWorld(true);
  b.addObject(g, new THREE.Matrix4());
};
const crate = (b: Batch, x: number, z: number, s: number, yaw: number) => {
  b.add(boxGeo(V(-0.45 * s, 0, -0.3 * s), V(0.45 * s, 0.55 * s, 0.3 * s)), col("#6f6a44"), M4(x, 0, z, yaw));
  b.add(boxGeo(V(-0.47 * s, 0.55 * s, -0.32 * s), V(0.47 * s, 0.62 * s, 0.32 * s)), col("#f3f7fb"), M4(x, 0, z, yaw));
};
/** wooden post + wire line */
const wirePosts = (b: Batch, x0: number, x1: number, z: number) => {
  for (let x = x0; x <= x1; x += 3) { b.add(boxGeo(V(-0.06, 0, -0.06), V(0.06, 1.2, 0.06)), col("#5a4030"), M4(x, 0, z, 0, 0, (hh(x, 1) - 0.5) * 0.2)); }
  for (const y of [0.45, 0.8, 1.1]) b.add(boxGeo(V(x0, y - 0.01, z - 0.01), V(x1, y + 0.01, z + 0.01)), col("#4a4a4e"));
};

/** a burlap sandbag wall: n bags per row, staggered rows, along the yaw direction */
const sandbags = (b: Batch, x: number, z: number, yaw: number, n: number, rows: number, snowTop = true) => {
  const bag = new THREE.SphereGeometry(1, 12, 8), m = lam("burlap", () => ({ map: burlapTex() }));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) {
    const u = (i - (n - 1) / 2 + (r % 2) * 0.5) * 0.58, j = hh(i * 7 + r, 3);
    b.add(bag, m, M4(x + Math.cos(yaw) * u, 0.1 + r * 0.19, z - Math.sin(yaw) * u, yaw + (j - 0.5) * 0.12, (j - 0.5) * 0.1, 0, [0.31, 0.12, 0.19]));
    if (snowTop && r === rows - 1 && j > 0.35) b.add(new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), col("#f3f7fb"), M4(x + Math.cos(yaw) * u, 0.1 + r * 0.19 + 0.06, z - Math.sin(yaw) * u, yaw, 0, 0, [0.24, 0.06, 0.15]));
  }
};
const barrel = (b: Batch, x: number, z: number, s = 1, tipped = 0) => {
  const prof = [0, 0.26, 0.29, 0.31, 0.29, 0.26, 0].map((r, i) => new THREE.Vector2(r * s, [0, 0, 0.2, 0.42, 0.64, 0.84, 0.84][i] * s));
  const R = tipped ? M4(x, 0.31 * s, z, tipped, 0, Math.PI / 2) : M4(x, 0, z, hh(x, z) * 6);
  b.add(new THREE.LatheGeometry(prof, 18), lam("staves", () => ({ map: staveTex() })), R);
  for (const y of [0.13, 0.71]) b.add(new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 0.04 * s, 18, 1, true).translate(0, y * s, 0), col("#2e2a2a"), R);
  if (!tipped) b.add(new THREE.SphereGeometry(0.25 * s, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), col("#f3f7fb"), M4(x, 0.83 * s, z, 0, 0, 0, [1, 0.3, 1]));
};
/** a wooden supply crate: plank faces, dark corner battens, snow on the lid; `tint` greens it into an ammo box */
const crate2 = (b: Batch, x: number, z: number, yaw: number, w = 0.9, h = 0.55, d = 0.6, y = 0, tint = "#ffffff") => {
  const m = lam("plank" + tint, () => ({ map: plankTex(), color: tint })), dk = col("#3a2a1c");
  b.add(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2), 0.6), m, M4(x, y, z, yaw));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(boxGeo(V(sx * w / 2 - 0.035, 0, sz * d / 2 - 0.035), V(sx * w / 2 + 0.035, h, sz * d / 2 + 0.035)), dk, M4(x, y, z, yaw));
  if (y === 0 || hh(x, z) > 0.4) b.add(boxGeo(V(-w / 2 + 0.03, h, -d / 2 + 0.03), V(w / 2 - 0.03, h + 0.05, d / 2 - 0.03)), col("#f3f7fb"), M4(x, y, z, yaw));
};
/** a round bell tent: canvas wall, conical roof with seams, snow on the crown, a dark door with folded-back flaps */
const bellTent = (b: Batch, x: number, z: number, s: number, yaw: number) => {
  const cv = lam("tent", () => ({ map: canvasTex() })), R = 1.9 * s, wh = 0.6 * s, rh = 2.3 * s;
  b.add(new THREE.CylinderGeometry(R, R * 1.02, wh, 22, 1, true).translate(0, wh / 2, 0), cv, M4(x, 0, z, yaw));
  b.add(new THREE.ConeGeometry(R * 1.06, rh, 22, 1, true).translate(0, wh + rh / 2, 0), cv, M4(x, 0, z, yaw));
  b.add(new THREE.ConeGeometry(R * 0.42, rh * 0.38, 16, 1).translate(0, wh + rh * 0.81 + 0.02, 0), col("#f3f7fb"), M4(x, 0, z, yaw));
  b.add(new THREE.SphereGeometry(0.07 * s, 8, 6), col("#5a4a32"), M4(x, wh + rh + 0.02, z));
  const door = new THREE.BufferGeometry();
  door.setAttribute("position", new THREE.Float32BufferAttribute([-0.42 * s, 0, R * 1.03, 0.42 * s, 0, R * 1.03, 0, 1.55 * s, R * 0.62], 3)); door.computeVertexNormals();
  b.add(door, col("#1e1a12"), M4(x, 0, z, yaw));
  for (const sd of [-1, 1]) {
    const fl = new THREE.BufferGeometry();
    fl.setAttribute("position", new THREE.Float32BufferAttribute(sd > 0 ? [0.42 * s, 0, R * 1.04, 0.95 * s, 0, R * 0.95, 0, 1.55 * s, R * 0.63] : [-0.95 * s, 0, R * 0.95, -0.42 * s, 0, R * 1.04, 0, 1.55 * s, R * 0.63], 3));
    fl.computeVertexNormals(); b.add(fl, cv, M4(x, 0, z, yaw));
  }
};
/** a winter birch: white bark with black lenticels, bare branches */
const birch = (b: Batch, x: number, z: number, h: number, seed: number) => {
  const bark = lam("birch", () => ({ map: birchTex() })), lean = (hh(seed, 1) - 0.5) * 0.12, yaw = hh(seed, 2) * 6;
  b.add(cyl(0.07 * h / 8, 0.12 * h / 8, h, 9), bark, M4(x, 0, z, yaw, lean, 0));
  for (let i = 0; i < 11; i++) {
    const y = h * (0.42 + 0.05 * i), L = h * (0.3 - 0.018 * i), a = yaw + i * 2.4, tilt = 0.75 + 0.2 * hh(seed, i);
    const bx = x + Math.sin(a) * 0.05, bz = z + Math.cos(a) * 0.05;
    b.add(cyl(0.012 * h / 8, 0.035 * h / 8, L, 5), col("#3a302c"), M4(bx, y, bz, a, tilt, 0));
    // a line of snow lying along the top of the branch (local -z is the branch's upper side after the tilt)
    b.add(cyl(0.008 * h / 8, 0.024 * h / 8, L * 0.85, 5).translate(0, 0, -0.026 * h / 8), col("#f2f6fb"), M4(bx, y, bz, a, tilt, 0));
  }
};
/** skis and poles stuck upright in the snow (the Finnish ski troops) */
const skis = (b: Batch, x: number, z: number, yaw: number) => {
  for (const [dx, tilt] of [[-0.09, -0.08], [0.09, 0.06]]) {
    b.add(boxGeo(V(-0.04, 0, -0.012), V(0.04, 1.9, 0.012)), col("#8a5a34"), M4(x + dx, -0.15, z, yaw, 0.08, tilt));
    b.add(boxGeo(V(-0.04, 1.85, -0.012), V(0.04, 1.95, 0.05)), col("#8a5a34"), M4(x + dx, -0.15, z, yaw, 0.08, tilt));
  }
  for (const dx of [-0.28, 0.3]) { b.add(cyl(0.012, 0.012, 1.35, 6), col("#6a4a30"), M4(x + dx, -0.1, z + 0.12, yaw, -0.1, dx * 0.3)); b.add(new THREE.TorusGeometry(0.07, 0.01, 5, 12).rotateX(Math.PI / 2), col("#3a2a1c"), M4(x + dx, 0.1, z + 0.12)); }
};

export class Places {
  groups: Record<PlaceName, THREE.Group>;
  flags: Flag[] = [];
  fire!: THREE.MeshBasicMaterial; fireMesh!: THREE.Mesh;
  fireLight!: THREE.PointLight;
  lamp!: THREE.MeshBasicMaterial;

  constructor(root: THREE.Object3D) {
    const mk = (n: PlaceName) => { const g = new THREE.Group(); g.position.set(...ORIGIN[n]); g.visible = false; root.add(g); return g; };
    this.groups = { forest: mk("forest"), front: mk("front"), ward: mk("ward") };
    this.buildForest(this.groups.forest);
    this.buildFront(this.groups.front);
    this.buildWard(this.groups.ward);
  }

  private snowGround(b: Batch, ext: number) {
    const t = snowTex(); t.repeat.set(1, 1);
    b.add(flat(-ext, ext, -ext, ext, 0, (2 * ext) / 9, (2 * ext) / 9), lam("snow", () => ({ map: snowTex() })));
  }

  private buildForest(G: THREE.Group) {
    const b = new Batch();
    this.snowGround(b, 260);
    // the hide: a packed berm in front (toward -z) and a low drift behind
    drift(b, 0, -1.3, 1.9, 0.36, 0.72, 0.1);
    drift(b, -1.6, 0.3, 1.2, 0.35, 1.0, 0.4);
    drift(b, -3.0, 3.6, 1.4, 0.4, 1.1, -0.3); // (moved out of the low side cameras' line to Simo)
    // his hollow: soft lips of snow along both sides of his body, so he lies IN the snow, not on it
    drift(b, 0.5, 0.35, 0.17, 0.085, 0.95, 0.03);   // camera side: low, only the bottom of his body sinks behind it
    drift(b, -0.44, 0.3, 0.24, 0.16, 1.0, -0.05);   // far side: a higher bank behind him
    drift(b, 0.08, 1.45, 0.4, 0.09, 0.22, 0);        // the end by his boots
    // dry grass tufts through the snow: something in the low cameras' foreground (low: never covers him)
    for (let k = 0; k < 46; k++) {
      const x = 1.1 + hh(k, 101) * 6, z = -4 + hh(k, 102) * 8;
      if (x < 1.4 && Math.abs(z - 0.3) < 1.4) continue; // not on his hollow
      tuft(b, x, z, 0.16 + hh(k, 103) * 0.12, k * 7 + 3);
    }
    for (const [x, z, s] of [[1.05, -0.42, 0.2], [0.66, -0.66, 0.16], [1.18, -0.02, 0.24], [0.95, 0.4, 0.18]]) tuft(b, x, z, s, Math.round(x * 31 + z * 17)); // round the spent brass
    // small wind drifts in the low cameras' foreground: low enough not to hide him, enough to give the snow a shape
    for (const [x, z, rx, ry, rz, yw] of [[2.5, -0.55, 0.55, 0.07, 0.28, 0.4], [3.3, 0.4, 0.8, 0.09, 0.35, -0.3], [1.7, -1.9, 0.45, 0.06, 0.25, 1.1],
      [2.2, 0.95, 0.5, 0.06, 0.3, -0.4], [6.4, 1.6, 1.1, 0.14, 0.5, 0.3], [5.6, -3.4, 1.0, 0.12, 0.45, -0.5]] as number[][])
      drift(b, x, z, rx, ry, rz, yw);
    // a berm the snipers crawl behind, and drifts around the forest edge
    drift(b, 0.6, -15.6, 3.6, 0.5, 1.1, 0.05);
    for (let i = 0; i < 40; i++) {
      const a = hh(i, 2) * Math.PI * 2, r = 6 + hh(i, 3) * 40;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 3 && z > -3 && z < 3) continue;
      if (Math.abs(x - 0.8) < 6 && z < -4 && z > -40) continue; // keep the lane flat: nobody's feet in a drift
      drift(b, x, z, 1 + hh(i, 4) * 2.5, 0.2 + hh(i, 5) * 0.4, 0.8 + hh(i, 6) * 1.6, hh(i, 7) * 3);
    }
    for (const [x, z, s] of [[3.2, -2.5, 0.6], [-3.5, -5, 0.9], [4.5, -17, 0.8], [-4, -18, 0.6], [-9, 6, 1.0]] as [number, number, number][]) boulder(b, x, z, s);
    // spruces: the forest all round, clearings for the hide, the farm and the Soviet approach
    let n = 0;
    for (let gx = -90; gx <= 90; gx += 3.4) for (let gz = -90; gz <= 70; gz += 3.4) {
      const x = gx + (hh(n, 1) - 0.5) * 3, z = gz + (hh(n, 2) - 0.5) * 3; n++;
      if (Math.hypot(x, z) < (x < 0 ? 8.5 : 5.5)) continue;                   // around the hide: the forest behind him stands back
      if (x > -22 && x < -1 && z > 3 && z < 26) continue;                     // the farm yard
      if (Math.abs(x - 0.8) < (z < -26 ? 9 : 5) && z < -4 && z > -40) continue; // the Soviet approach lane and their outpost
      if (hh(n, 3) < 0.35) continue;
      if (hh(n, 5) < 0.2) birch(b, x, z, 7 + hh(n, 6) * 5, n); else pine(b, x, z, 5.5 + hh(n, 4) * 6, n);
    }
    for (const [x, z, h] of [[-8.2, 5.2, 6.5], [6.6, 4.9, 7.5], [-7.6, -3.6, 8], [8.9, -0.8, 6.2], [3.8, -8, 8.5], [-3.2, -10, 7.4], [-4.3, -23, 9], [5.8, -21, 8.2]] as V3[]) pine(b, x, z, h, Math.round(x * 7 + z));
    for (const [x, z, h] of [[5.8, 4.6, 8], [-2.7, -3.6, 9], [6.5, -12, 9], [-5.5, -15, 8.5], [-6.5, 2, 7.5]] as V3[]) birch(b, x, z, h, Math.round(x * 13 + z));
    // a screen of spruces behind the hide: from Simo's position you see forest, not the farmyard (behind the farm-shot cameras)
    for (const [x, z, h] of [[-7.9, 1.9, 8.2], [-8.8, 2.4, 7.2], [-0.2, 5.6, 7.8], [1.6, 6.3, 8.4], [-11, 3.6, 8]] as V3[]) pine(b, x, z, h, Math.round(x * 11 - z * 3));
    skis(b, -1.25, 1.5, 0.3);
    // the Soviet forward outpost at the far end of the lane: bell tents, sandbags, crates, barrels, ammo boxes
    bellTent(b, -2.2, -32, 1.0, 0.3); bellTent(b, 4.2, -34.5, 1.1, -0.4); bellTent(b, 9, -31, 0.95, -0.9);
    sandbags(b, -0.8, -26.8, 0.05, 6, 3); sandbags(b, 4.4, -27.3, -0.15, 5, 3);
    for (const [x, z, y] of [[1.2, -29.5, 0.4], [2.1, -29.9, -0.2], [1.6, -29.7, 0.1]] as V3[]) crate2(b, x, z, y);
    crate2(b, 1.6, -29.7, 0.15, 0.85, 0.5, 0.58, 0.55);
    crate2(b, -4.6, -29.2, 0.5, 0.7, 0.32, 0.4, 0, "#8fa070"); crate2(b, -4.4, -29.3, 0.4, 0.7, 0.32, 0.4, 0.32, "#8fa070");
    for (const [x, z] of [[6.2, -29.6], [6.75, -29.9], [6.45, -30.4]]) barrel(b, x, z);
    barrel(b, -0.5, -30.4, 1, 1.2);
    // the farm
    farmhouse(b, FARM[0], FARM[2], 8, 5.5, 2.9, 0.15);
    for (let i = 0; i < 6; i++) b.add(cyl(0.17, 0.17, 1.4, 8).rotateZ(Math.PI / 2), lam("bark", () => ({ map: barkTex() })), M4(-9.6, 0.2 + (i % 3) * 0.34, 12.0 + Math.floor(i / 3) * 0.36, 0.15)); // woodpile
    b.add(boxGeo(V(-0.9, 1.02, -0.25), V(0.9, 1.14, 0.55)), col("#f3f7fb"), M4(-9.6, 0, 12.2, 0.15));
    for (let x = -20; x <= -2; x += 1.6) b.add(boxGeo(V(-0.05, 0, -0.05), V(0.05, 1.0, 0.05)), col("#7a5a40"), M4(x, 0, 6.4 + (x + 20) * 0.02));
    for (const y of [0.45, 0.85]) b.add(boxGeo(V(-20, y, -0.03), V(-2, y + 0.07, 0.03)), col("#7a5a40"), M4(0, 0, 6.6, -0.02));
    this.flags.push(new Flag(G, b, "FIN", FIN_FLAG[0], FIN_FLAG[2], 6.2, 2.0, -0.5));
    b.build(G);
    // the snow round the hide, close to the low cameras: crawl marks, boot and knee prints, ski tracks, wind ripples,
    // blue shadow pools and sparkle, on a transparent layer just over the ground (off the ink pass)
    const dm = lam("hideSnow", () => ({ map: hideSnowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(HS.w, HS.w).rotateX(-Math.PI / 2), dm);
    decal.position.set(HS.x, 0.004, HS.z); decal.receiveShadow = true; decal.renderOrder = 0.5; decal.layers.set(NOINK); G.add(decal);
  }

  private buildFront(G: THREE.Group) {
    const b = new Batch();
    this.snowGround(b, 300);
    // the Soviet flag on a tall pole
    this.flags.push(new Flag(G, b, "URS", URS_FLAG[0], URS_FLAG[2], 7.5, 2.8, 0.3));
    // camp: tent rows behind (-z), field guns, crates, the fire
    for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) bellTent(b, -15 + i * 5.2 + (j % 2) * 2.4, -17 - j * 6, 1 + hh(i, j) * 0.15, (hh(i, j + 4) - 0.5) * 0.3);
    bellTent(b, -3.6, -12.2, 1.0, 0.4); bellTent(b, 3.8, -11.6, 1.05, -0.3);
    void tent;
    for (const [x, z, yaw] of [[-8, -4, 0.2], [-12.5, -6, 0.1], [11, -6.5, -0.2]] as V3[]) { fieldGun(b, x, z, yaw); sandbags(b, x + Math.sin(yaw) * 2.6, z + Math.cos(yaw) * 2.6, yaw, 7, 3); }
    for (const [x, z] of [[-5.2, -10.6], [-4.7, -10.9], [-5.0, -11.4], [5.6, -9.8], [6.1, -10.1]]) barrel(b, x, z);
    barrel(b, 2.0, -9.4, 1, 0.7);
    for (const [x, z, y] of [[-6.6, -8.4, 0.3], [-7.5, -8.6, -0.2]] as V3[]) crate2(b, x, z, y);
    crate2(b, -7.0, -8.5, 0.1, 0.85, 0.5, 0.58, 0.55);
    for (let i = 0; i < 4; i++) crate2(b, 8.2 + (i % 2) * 0.75, -12.6, 0.1, 0.7, 0.32, 0.4, Math.floor(i / 2) * 0.32, "#8fa070");
    sandbags(b, -1.0, 6.5, 0, 9, 3); sandbags(b, 6.5, 6.2, -0.2, 7, 3);
    for (const [x, z, , y] of [[-2.3, -14.6, 1, 0.3], [2.6, -14.8, 0.9, -0.4], [6.8, -9, 1, 0.1], [-6.2, -9.5, 1.1, 0.8]] as [number, number, number, number][]) crate2(b, x, z, y);
    void crate;
    // the fire: ring of stones + logs; the glowing core is a dynamic mesh
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; b.add(new THREE.DodecahedronGeometry(0.16, 0), col("#5c5e66"), M4(FIRE[0] + Math.cos(a) * 0.55, 0.08, FIRE[2] + Math.sin(a) * 0.55, a)); }
    for (let i = 0; i < 4; i++) b.add(cyl(0.07, 0.07, 1.0, 6).rotateZ(Math.PI / 2), col("#4a3020"), M4(FIRE[0], 0.12, FIRE[2], (i * Math.PI) / 4));
    for (const [x, z, yaw] of [[-1.3, -13.6, 0.4], [1.4, -13.4, -0.5], [0, -11.7, 0]] as V3[]) b.add(cyl(0.18, 0.18, 1.3, 8).rotateZ(Math.PI / 2), col("#6a4a32"), M4(x, 0, z, yaw)); // log benches
    // the border: wire posts toward Finland, and the far tree line
    wirePosts(b, -30, 30, 18);
    let n = 0;
    for (let gx = -160; gx <= 160; gx += 3.6) for (let k = 0; k < 4; k++) { const z = 34 + k * 4 + hh(n, 1) * 3; n++; if (hh(n, 2) < 0.25) continue; pine(b, gx + hh(n, 3) * 2, z, 6 + hh(n, 4) * 6, n); }
    for (let gx = -160; gx <= 160; gx += 4.5) for (let k = 0; k < 3; k++) { const z = -32 - k * 5 - hh(n, 1) * 4; n++; if (hh(n, 2) < 0.4) continue; pine(b, gx + hh(n, 3) * 2, z, 6 + hh(n, 4) * 6, n); }
    for (let i = 0; i < 26; i++) if (Math.abs((hh(i, 9) - 0.5) * 50) > 5 && Math.hypot((hh(i, 8) - 0.5) * 60 - FIRE[0], (hh(i, 9) - 0.5) * 50 - FIRE[2]) > 6) drift(b, (hh(i, 8) - 0.5) * 60, (hh(i, 9) - 0.5) * 50, 1 + hh(i, 4) * 2.5, 0.2 + hh(i, 5) * 0.35, 0.8 + hh(i, 6) * 1.6, hh(i, 7) * 3);
    b.build(G);
    this.fire = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, 0.4), transparent: true, opacity: 0.95, depthWrite: false });
    const flame = new THREE.Group();
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.28 - i * 0.06, 0.9 - i * 0.15, 8).translate(0, 0.45, 0), this.fire); m.position.set((i - 1) * 0.12, 0.15, (i % 2) * 0.1); flame.add(m); }
    flame.position.set(FIRE[0], 0, FIRE[2]); noink(flame); G.add(flame); this.fireMesh = flame as unknown as THREE.Mesh;
    this.fireLight = new THREE.PointLight("#ff9a4a", 0, 14, 1.6); this.fireLight.position.set(FIRE[0], 0.9, FIRE[2]); G.add(this.fireLight);
  }

  private buildWard(G: THREE.Group) {
    const b = new Batch();
    const W = 4.2, D = 5.2, H = 3.0;
    b.add(flat(-W, W, -D, D, 0, 4, 5), lam("wardFloor", () => ({ map: boards() })));
    const wall = lam("wardWall", () => ({ map: wardWall() }));
    b.add(quad(V(-W, 0, -D), V(W, 0, -D), V(W, H, -D), V(-W, H, -D), 3, 1), wall);
    b.add(quad(V(-W, 0, D), V(-W, 0, -D), V(-W, H, -D), V(-W, H, D), 3, 1), wall);
    b.add(quad(V(W, 0, -D), V(W, 0, D), V(W, H, D), V(W, H, -D), 3, 1), wall);
    b.add(quad(V(-W, H, -D), V(W, H, -D), V(W, H, D), V(-W, H, D), 1, 1), col("#e8ece6"));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.75), new THREE.MeshBasicMaterial({ map: winTex(), color: new THREE.Color(1.25, 1.25, 1.3) }));
    win.position.set(-0.4, 1.75, -D + 0.02); noink(win); G.add(win);
    // iron beds with white sheets: Simo's at the origin (head toward -x), two more down the ward
    const bed = (x: number, z: number) => {
      const iron = col("#d8dcd6"), sheet = col("#f6f6f1");
      for (const [px, pz] of [[-1.0, -0.45], [-1.0, 0.45], [1.0, -0.45], [1.0, 0.45]]) b.add(cyl(0.03, 0.03, 0.55, 6), iron, M4(x + px, 0, z + pz));
      b.add(cyl(0.03, 0.03, 0.95, 6), iron, M4(x - 1.0, 0, z - 0.45)); b.add(cyl(0.03, 0.03, 0.95, 6), iron, M4(x - 1.0, 0, z + 0.45));
      b.add(boxGeo(V(-1.02, 0.78, -0.47), V(-0.98, 0.82, 0.47)), iron, M4(x, 0, z));
      b.add(boxGeo(V(-1.0, 0.42, -0.47), V(1.0, 0.6, 0.47)), sheet, M4(x, 0, z));
      b.add(boxGeo(V(-0.95, 0.6, -0.32), V(-0.55, 0.72, 0.32)), col("#ffffff"), M4(x, 0, z));                 // pillow
    };
    bed(0, 0); bed(0, -2.6); bed(0, 2.6);
    b.add(boxGeo(V(-0.45, 0.58, -0.49), V(1.04, 0.74, 0.49)), col("#7d8fb0"));                                   // Simo's blanket
    b.add(boxGeo(V(-0.45, 0.58, -2.6 - 0.49), V(1.04, 0.7, -2.6 + 0.49)), col("#7d8fb0"));
    b.add(boxGeo(V(-0.25, 0, -0.25), V(0.25, 0.7, 0.25)), col("#8a6a4a"), M4(-1.5, 0, 0.95));
    b.add(cyl(0.05, 0.06, 0.25, 8), col("#3b6ea8"), M4(-1.55, 0.7, 0.9));
    b.build(G);
    this.lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.6) });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), this.lamp); bulb.position.set(0, H - 0.4, 0); noink(bulb); G.add(bulb);
  }

}
