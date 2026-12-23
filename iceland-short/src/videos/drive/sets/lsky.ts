// Painted skies for the letters short: a clear summer blue with big cream clouds; a deep blue snowy evening with stars and a moon.
import * as THREE from "three";
import { canvasTex, rnd } from "./vkit";
const PAINT: Record<string, { stops: [number, string][]; cloud: string; shade: string; n: number; stars: number }> = {
  summer: { stops: [[0, "#1f62d0"], [0.3, "#3a8ae6"], [0.43, "#7fbdf4"], [0.5, "#d6ecf8"], [1, "#d6ecf8"]], cloud: "#fff7e8", shade: "#cfd2ea", n: 17, stars: 0 },
  eve: { stops: [[0, "#131d4e"], [0.28, "#24357c"], [0.42, "#4a5cac"], [0.5, "#8f8fce"], [1, "#8f8fce"]], cloud: "#6573b8", shade: "#4b599e", n: 13, stars: 420 },
};
export function sky(R: THREE.Object3D, kind: "summer" | "eve") {
  const P = PAINT[kind], t = canvasTex(4096, 2048, (g) => { const s = g.createLinearGradient(0, 0, 0, 2048); P.stops.forEach(([k, c]) => s.addColorStop(k, c)); g.fillStyle = s; g.fillRect(0, 0, 4096, 2048); const q = rnd(kind === "eve" ? 51 : 23);
    for (let i = 0; i < P.stars; i++) { const y = Math.pow(q(), 0.8) * 860, r = 1 + q() * q() * 3.2; g.fillStyle = `rgba(255,248,226,${0.4 + q() * 0.6})`; g.beginPath(); g.arc(q() * 4096, y, r, 0, 7); g.fill(); }
    // heaped clouds: round heads on top, a gently bumpy underside, cool shade below, warm light above
    for (let k = 0; k < P.n; k++) { const x = ((k + 0.35 + (q() - 0.5) * 0.4) / P.n) * 4096, y = 600 + q() * 270, w = 95 + q() * 85, B: [number, number, number][] = [], m = 6 + Math.floor(q() * 3); for (let i = 0; i < m; i++) { const u = (i + 0.5) / m, a = Math.sin(u * Math.PI); B.push([x + (u - 0.5) * w * 2.3, y - w * 0.1 * a, w * (0.17 + 0.2 * a) * (0.85 + q() * 0.3)]); if (a > 0.6) B.push([x + (u - 0.5) * w * 1.7, y - w * (0.3 + 0.22 * q()), w * (0.26 + 0.12 * q())]); } const path = () => { g.beginPath(); for (const [a, b, r] of B) { g.moveTo(a + r, b); g.arc(a, b, r, 0, 7); } }; g.save(); path(); g.fillStyle = P.cloud; g.fill(); path(); g.clip(); const h = g.createLinearGradient(0, y - w * 0.32, 0, y + w * 0.3); h.addColorStop(0, P.shade + "00"); h.addColorStop(1, P.shade); g.fillStyle = h; g.fillRect(x - w * 2, y - w * 1.4, w * 4, w * 2.2); for (const [a, b, r] of B) { const c = g.createRadialGradient(a - r * 0.3, b - r * 0.45, r * 0.1, a, b, r); c.addColorStop(0, P.cloud + "aa"); c.addColorStop(1, P.cloud + "00"); g.fillStyle = c; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); } g.restore(); } });
  const o = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); o.renderOrder = -9; o.frustumCulled = false; o.userData.noInk = o.userData.live = true; R.add(o); return o;
}
