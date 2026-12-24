// Wind-tunnel smoke: eleven streak lines from the rake, bent round the ball by 2D potential flow (stream function
// psi = U y (1 - a^2 / r^2)), then a wake behind it: "steady" (seamed ball: a narrow wake, small regular curls) or
// "wild" (the smooth 2010 ball near its critical speed: the whole wake whips from side to side, lines shred, big
// irregular curls). Additive ribbons on the NOINK layer with travelling bright pulses so the air visibly moves.
import * as THREE from "three";
import { NOINK } from "./ink";

const NL = 11, NP = 150, X0 = -2.85, X1 = 3.1, CURLS = 14, CP = 40;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Smoke {
  mesh: THREE.Mesh;
  private pos: Float32Array; private colr: Float32Array;
  constructor(parent: THREE.Object3D, private yc: number, private a: number, private z = 0.02) {
    const nv = (NL * NP + CURLS * CP) * 2;
    this.pos = new Float32Array(nv * 3); this.colr = new Float32Array(nv * 3);
    const idx: number[] = [];
    const strip = (start: number, n: number) => { for (let i = 0; i < n - 1; i++) { const a0 = start + i * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); } };
    for (let l = 0; l < NL; l++) strip(l * NP * 2, NP);
    for (let c = 0; c < CURLS; c++) strip(NL * NP * 2 + c * CP * 2, CP);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(this.colr, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK); this.mesh.renderOrder = 4;
    parent.add(this.mesh);
  }
  /** wild 0 = steady seamed-ball flow .. 1 = the wild wake; k = overall brightness; wobble = ball offset (y) */
  update(t: number, wild: number, k: number, wobble = 0) {
    const a = this.a, P = this.pos, C = this.colr, w = 0.017;
    const put = (vi: number, x: number, y: number, nx: number, ny: number, b: number) => {
      P[vi * 6] = x + nx * w; P[vi * 6 + 1] = y + ny * w; P[vi * 6 + 2] = this.z;
      P[vi * 6 + 3] = x - nx * w; P[vi * 6 + 4] = y - ny * w; P[vi * 6 + 5] = this.z;
      for (let j = 0; j < 6; j++) C[vi * 6 + j] = b * (j % 3 === 2 ? 1.0 : j % 3 === 1 ? 0.97 : 0.92);
    };
    for (let l = 0; l < NL; l++) {
      const h = (l - (NL - 1) / 2) * 0.2 + (l === (NL - 1) / 2 ? 0.035 : 0);
      let py = h, px = X0, prevY = h;
      for (let i = 0; i < NP; i++) {
        const x = X0 + ((X1 - X0) * i) / (NP - 1);
        // potential flow: solve y (1 - a^2/(x^2+y^2)) = h for y near h
        let y = Math.abs(prevY) < 1e-3 ? (h >= 0 ? 1e-3 : -1e-3) : prevY;
        for (let it = 0; it < 12; it++) {
          const r2 = x * x + y * y, f = y * (1 - (a * a) / r2) - h, df = 1 - (a * a) / r2 + (2 * a * a * y * y) / (r2 * r2);
          y -= f / (Math.abs(df) < 0.05 ? Math.sign(df || 1) * 0.05 : df);
          if (Math.abs(y) < a * 0.98 && x * x + y * y < a * a) y = Math.sign(y || h || 1) * Math.sqrt(Math.max(0, a * a * 1.03 - x * x));
        }
        prevY = y;
        // wake behind the ball
        const near = Math.exp(-((h / (1.9 * a)) ** 2)), sx = smooth(0.15, 0.9, x);
        const back = sx * near;
        y = y + (h * 0.78 - y) * back * 0.6; // lines close in behind the ball
        y += back * (1 - wild) * 0.025 * Math.sin(9 * x - 8 * t + l);
        const whip = wild * near * smooth(0.1, 1.1, x) * Math.min(1, 0.5 + x * 0.5);
        y += whip * (0.5 * Math.sin(5.6 * t - 2.1 * x) + 0.22 * Math.sin(9.3 * t - 3.7 * x + 1.3)) + wild * near * sx * 0.07 * Math.sin(17 * x - 13 * t + l * 1.7);
        y += wobble * Math.exp(-(x * x) / 0.6) * near;
        const dx = x - px, dy = y - py, L = Math.hypot(dx, dy) || 1;
        const pulse = 0.82 + 0.18 * Math.sin(5 * x - 14 * t + l * 2.3);
        const fade = smooth(X0, X0 + 0.3, x) * (1 - smooth(X1 - 0.5, X1, x)) * (1 - 0.6 * wild * smooth(0.6, 2.4, x) * near);
        put(l * NP + i, x, this.yc + y, -dy / L, dx / L, k * 0.62 * pulse * fade);
        px = x; py = y;
      }
    }
    // curls: small regular eddies (steady) or big shredding ones (wild), born at the ball's shoulders
    for (let c = 0; c < CURLS; c++) {
      const side = c % 2 ? 1 : -1, per = 1.4, age = ((t * (0.9 + 0.5 * wild) + c * 0.37) % per) / per;
      const cx = 0.25 * a + age * (1.6 + 1.2 * wild), cy = side * a * (0.92 + 0.3 * age) + wild * 0.45 * Math.sin(5.6 * t - 2.1 * cx);
      const R = (0.05 + 0.04 * age) * (1 + 1.8 * wild), turns = 1.6;
      const b = k * 0.55 * Math.sin(Math.PI * age);
      let ox = cx, oy = cy;
      for (let i = 0; i < CP; i++) {
        const u = i / (CP - 1), th = side * (u * turns * Math.PI * 2 + t * 6), r = R * (0.25 + 0.75 * u);
        const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r;
        const dx = x - ox || 1e-4, dy = y - oy, L = Math.hypot(dx, dy) || 1;
        put(NL * NP + c * CP + i, x, this.yc + y, -dy / L, dx / L, b * u);
        ox = x; oy = y;
      }
    }
    (this.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.mesh.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    this.mesh.visible = k > 0.001;
  }
}
