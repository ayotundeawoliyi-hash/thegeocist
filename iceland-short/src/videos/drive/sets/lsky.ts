// Painted skies for the letters short: a clear summer blue with big cream clouds; a deep blue snowy evening with stars and a moon.
import * as THREE from "three";
import { canvasTex, rnd } from "./vkit";
const PAINT: Record<string, { stops: [number, string][]; cloud: string; shade: string; n: number; stars: number }> = {
  summer: { stops: [[0, "#2f62c4"], [0.3, "#4a80d8"], [0.44, "#8ab2ec"], [0.5, "#d6e4f4"], [1, "#d6e4f4"]], cloud: "#fbf3e4", shade: "#d3d2e6", n: 11, stars: 0 },
  eve: { stops: [[0, "#131d4e"], [0.28, "#24357c"], [0.42, "#4a5cac"], [0.5, "#8f8fce"], [1, "#8f8fce"]], cloud: "#6573b8", shade: "#4b599e", n: 9, stars: 420 },
};
export function sky(R: THREE.Object3D, kind: "summer" | "eve") {
  const P = PAINT[kind], t = canvasTex(4096, 2048, (g) => { const s = g.createLinearGradient(0, 0, 0, 2048); P.stops.forEach(([k, c]) => s.addColorStop(k, c)); g.fillStyle = s; g.fillRect(0, 0, 4096, 2048); const q = rnd(kind === "eve" ? 51 : 23);
    for (let i = 0; i < P.stars; i++) { const y = Math.pow(q(), 0.8) * 860, r = 1 + q() * q() * 3.2; g.fillStyle = `rgba(255,248,226,${0.4 + q() * 0.6})`; g.beginPath(); g.arc(q() * 4096, y, r, 0, 7); g.fill(); }
    for (let k = 0; k < P.n; k++) { const x = ((k + 0.35 + (q() - 0.5) * 0.4) / P.n) * 4096, y = 560 + q() * 270, w = 150 + q() * 170, B: [number, number, number][] = []; const m = 5 + Math.floor(q() * 3); for (let i = 0; i < m; i++) { const u = (i + 0.5) / m; B.push([x + (u - 0.5) * w * 2, y, w * (0.24 + 0.36 * Math.sin(u * Math.PI)) * (0.8 + q() * 0.4)]); } const shape = () => { g.beginPath(); for (const [a, b, r] of B) { g.moveTo(a + r, b - r * 0.4); g.arc(a, b - r * 0.4, r, 0, 7); } }; g.save(); g.beginPath(); g.rect(0, 0, 4096, y + w * 0.08); g.clip(); shape(); g.fillStyle = P.cloud; g.fill(); shape(); g.clip(); const h = g.createLinearGradient(0, y - w * 0.4, 0, y + w * 0.08); h.addColorStop(0, P.shade + "00"); h.addColorStop(1, P.shade); g.fillStyle = h; g.fillRect(x - w * 2, y - w * 1.4, w * 4, w * 1.6); g.restore(); } });
  const o = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); o.renderOrder = -9; o.frustumCulled = false; o.userData.noInk = o.userData.live = true; R.add(o); return o;
}
