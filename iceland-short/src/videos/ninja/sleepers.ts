// Sleepers on the floor (the film's last two shots): a figure card laid flat on the mats, face up, seen from above,
// with a soft dark rim of shadow under it and cartoon "Z z z" letters drifting up from the head while he snores.
// plan.py writes the card like any other (frames, pos, xf) plus `lie`:
//   ry    the way the head points on the floor (0 = -z, + turns it toward -x); pos = the soles on the floor
//   tilt  the head end raised off the floor (radians, pivot at the soles: a head on a cushion), tk = an extra tilt per frame
//   zh    metres from the soles to the middle of the head (where the Zs start); zzz = [[t0, t1], ...] shot-local snoring
//         (no new Z after t1, and the ones in the air fade out within 0.25 s of it)
//   y     the floor height (the mats' top)
// xf per frame: [sx, sy, rz] = the breath (sx widens the chest) and a turn in the picture plane about the soles.
import * as THREE from "three";
import type { Ctx } from "../steamboat/dev/partview";

export type Lie = { ry: number; tilt?: number; tk?: number[]; zh?: number; zzz?: number[][]; y?: number };
export type LieCard = { urls: string[]; h: number; sole: number; f0: number; idx: number[]; pos: number[][]; xf?: number[][]; lie: Lie };

let ZT: THREE.CanvasTexture | null = null;
function zTex() {   // a fat white Z with a thick ink outline (the cards' own ink)
  if (ZT) return ZT;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  g.lineJoin = "round"; g.beginPath();
  for (const [x, y] of [[24, 22], [104, 22], [104, 40], [52, 88], [106, 88], [106, 106], [22, 106], [22, 88], [74, 40], [24, 40]]) g.lineTo(x, y);
  g.closePath(); g.lineWidth = 13; g.strokeStyle = "#141018"; g.stroke(); g.fillStyle = "#f6f8ff"; g.fill();
  ZT = new THREE.CanvasTexture(c); ZT.colorSpace = THREE.SRGBColorSpace; ZT.anisotropy = 4; return ZT;
}

export function lieCard(ctx: Ctx, c: LieCard, tint: string, layer: number) {
  const L = c.lie, FL = (L.y ?? 0.06) + 0.006, at = (t: number) => Math.max(0, Math.min(c.idx.length - 1, Math.round(t * 30) - c.f0));
  const add = <T extends THREE.Object3D>(o: T) => { if (layer) o.layers.set(layer); ctx.R.add(o); return o; };
  const texs: THREE.Texture[] = [];
  const mat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const m = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)); m.rotation.order = "YXZ"; m.renderOrder = 3;
  // the shadow under him: three dark copies of the same picture flat on the mats, a little offset and spread (soft edge)
  const sh = ([[0.018, 0.014, 1.0, 0.26], [0.034, 0.026, 1.012, 0.14], [0.055, 0.04, 1.026, 0.08]] as const).map(([dx, dz, k, op]) => {
    const q = add(new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: "#120810", transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    q.rotation.order = "YXZ"; q.renderOrder = 2; q.userData.o = [dx, dz, k]; return q; });
  c.urls.forEach((u, i) => ctx.wait(new THREE.TextureLoader().loadAsync(u).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texs[i] = t;
    if (i === c.idx[0]) { const w = (c.h * t.image.width) / t.image.height, g = new THREE.PlaneGeometry(w, c.h); g.translate(0, c.h / 2 - c.h * (1 - c.sole), 0); m.geometry = g; for (const s of sh) s.geometry = g; } })));
  const zs = (L.zzz ?? []).length ? [0, 1, 2].map(() => { const z = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: zTex(), color: tint, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); z.renderOrder = 4; return z; }) : [];
  const head = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  ctx.onFrame((cam, t) => {
    const f = at(t), p = c.pos[f], q = c.xf?.[f] ?? [1, 1, 0], tl = (L.tilt ?? 0) + (L.tk?.[f] ?? 0), tx = texs[c.idx[f]];
    if (tx && mat.map !== tx) { mat.map = tx; mat.needsUpdate = true; for (const s of sh) { const sm = s.material as THREE.MeshBasicMaterial; sm.map = tx; sm.needsUpdate = true; } }
    m.visible = !!mat.map; for (const s of sh) s.visible = m.visible;
    m.position.set(p[0], FL, p[2]); m.rotation.set(-Math.PI / 2 + tl, L.ry, q[2]); m.scale.set(q[0], q[1], 1);
    for (const s of sh) { const [dx, dz, k] = s.userData.o as number[]; s.position.set(p[0] + dx, FL - 0.004, p[2] + dz); s.rotation.set(-Math.PI / 2 + tl * 0.5, L.ry, q[2]); s.scale.set(q[0] * k, q[1] * k, 1); }
    if (!zs.length) return;
    // Z z z: one every 0.75 s while he snores, each rising and drifting for 2.1 s, small to big, fading out at the top
    m.updateMatrixWorld(); head.set(0, L.zh ?? 1.3, 0.06); m.localToWorld(head); right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    const ts = t - c.f0 / 30, P = 0.75, life = 2.1;
    zs.forEach((z, k) => { z.visible = false;
      for (const [a, b] of L.zzz!) { const j = Math.floor((ts - a) / P);
        for (let jj = j; jj > j - 4; jj--) { if (jj < 0 || jj % 3 !== k) continue; const t0 = a + jj * P; if (t0 >= b) continue; const u = (ts - t0) / life; if (u < 0 || u > 1) continue;
          const s = 0.09 + 0.13 * u, o = Math.min(1, u * 6) * (1 - Math.max(0, (u - 0.65) / 0.35)) * Math.max(0, 1 - Math.max(0, ts - b) / 0.25);   // gone a moment after he stops snoring
          z.position.copy(head).addScaledVector(up, 0.1 + 0.62 * u).addScaledVector(right, 0.1 + 0.22 * u + 0.05 * Math.sin(u * 7 + k));
          z.quaternion.copy(cam.quaternion); z.rotateZ(0.25 - 0.15 * Math.sin(u * 5 + k)); z.scale.set(s, s, 1);
          (z.material as THREE.MeshBasicMaterial).opacity = o; z.visible = o > 0.01; break; } } });
  });
}
