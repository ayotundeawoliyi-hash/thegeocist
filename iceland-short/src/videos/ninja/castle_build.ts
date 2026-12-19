// THE NINJA SHORT · building detail for the castle gate set: the things that make a wall read as built, not modelled.
// Cut stone blocks laid on the sloped wall bases, black weatherboards and exposed posts on the gatehouse, framed windows
// with a sill, round / square / triangle gun ports (sama) along the plaster walls, a small wicket door set into the
// gate, iron end plates with brass studs on the lintel, iron collars on the posts, and on the keep black board skirts,
// more windows and triangular gables (chidori-hafu) breaking every roof.
import * as THREE from "three";
import { box, mesh, rng } from "../barings/real";
import { inst, M4 } from "./castle_more";
import * as P from "./paint";

export function castleBuild(G: THREE.Group, night: boolean, o: { GW: number; WALL_H: number; wood: THREE.Material; plaster: THREE.Material }) {
  const { GW } = o, r = rng(23);
  const BOARD = new THREE.MeshStandardMaterial({ color: "#1c1718", roughness: 0.78, metalness: 0 });
  const POST = new THREE.MeshStandardMaterial({ color: "#3b2a20", roughness: 0.7 });
  const IRON = new THREE.MeshStandardMaterial({ color: "#26272e", roughness: 0.45, metalness: 0.6 });
  const BRASS = new THREE.MeshStandardMaterial({ color: "#c99a3e", roughness: 0.3, metalness: 0.7 });
  const HOLE = new THREE.MeshBasicMaterial({ color: night ? "#0a0c14" : "#16131a" });
  const RIM = new THREE.MeshStandardMaterial({ color: "#c9c2b4", roughness: 0.9 });

  // ---- stones: each block its own size and shade, laid in rows up the slope of the wall bases (front faces)
  { const geo = new THREE.BoxGeometry(1, 1, 1, 2, 2, 1); const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 0) p.setXYZ(i, x * (Math.abs(x) > 0.4 && Math.abs(y) > 0.4 ? 0.9 : 1), y * (Math.abs(x) > 0.4 && Math.abs(y) > 0.4 ? 0.9 : 1), z + (Math.abs(x) < 0.1 && Math.abs(y) < 0.1 ? 0.25 : 0)); }
    geo.computeVertexNormals();
    const mats: THREE.Matrix4[] = [], cols: THREE.Color[] = [], shades = ["#8a8478", "#9a9284", "#767066", "#8e8670", "#7e786c", "#a29a88", "#6f7660"].map((c) => new THREE.Color(c));
    const tilt = Math.atan2(0.955 - 0.53, 1.5);
    for (const s of [-1, 1]) { const xa = s * (GW + 0.65), xb = s * 46;
      for (let row = 0, y = 0.02; y < 1.42; row++) { const h = 0.24 + r() * 0.1, zc = 0.955 - ((y + h / 2) / 1.5) * 0.425 + 0.02;
        for (let x = Math.min(xa, xb) + (row % 2) * 0.3; x < Math.max(xa, xb); ) { const w = 0.45 + r() * 0.5;
          const m = new THREE.Matrix4().compose(new THREE.Vector3(x + w / 2, y + h / 2, zc), new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, 0, (r() - 0.5) * 0.04)), new THREE.Vector3(w - 0.025, h - 0.015, 0.14));
          mats.push(m); cols.push(shades[Math.floor(r() * shades.length)].clone().offsetHSL(0, 0, (r() - 0.5) * 0.06)); x += w; }
        y += h; } }
    // the gate plinths: big squared blocks
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { mats.push(M4(s * (GW + 0.3), 0.12 + k * 0.001, 0.62)); mats[mats.length - 1].scale(new THREE.Vector3(0.9, 0.24, 0.1)); cols.push(shades[k]); }
    const im = inst(G, geo, new THREE.MeshStandardMaterial({ roughness: 0.92 }), mats); cols.forEach((c, i) => im.setColorAt(i, c)); }

  // ---- gun ports along both plaster walls: triangle, square, circle, repeating; a dark hole inside a pale recessed rim
  { const tri = new THREE.Shape(); tri.moveTo(-0.17, -0.13); tri.lineTo(0.17, -0.13); tri.lineTo(0, 0.17); tri.closePath();
    const shapes = [new THREE.ShapeGeometry(tri), new THREE.PlaneGeometry(0.28, 0.28), new THREE.CircleGeometry(0.15, 20)];
    let k = 0; for (const s of [-1, 1]) for (let x = s * (GW + 2.2); Math.abs(x) < 44; x += s * 1.6, k++) { const g = shapes[k % 3];
      const rim = mesh(g, RIM, false); rim.scale.setScalar(1.35); rim.position.set(x, 3.05, 0.405); G.add(rim);
      const h = mesh(g, HOLE, false); h.position.set(x, 3.05, 0.41); G.add(h); } }

  // ---- the gatehouse (upper storey 7.2 wide, y 4.7–6.4, front face z = 0.7)
  { const HWd = GW + 1.3, zf = 0.7, zb = -1.9;
    // black weatherboards: three overlapping boards along the bottom of the front and both sides, with battens
    for (let b = 0; b < 3; b++) { const y = 4.72 + b * 0.15;
      const f = box(G, 2 * HWd + 0.06, 0.18, 0.03, BOARD, 0, y, zf + 0.03); f.rotation.x = -0.12;
      for (const s of [-1, 1]) { const sd = box(G, 0.03, 0.18, zf - zb + 0.06, BOARD, s * (HWd + 0.03), y, (zf + zb) / 2); sd.rotation.z = s * 0.12; } }
    for (let x = -HWd + 0.3; x < HWd; x += 0.45) box(G, 0.05, 0.47, 0.03, BOARD, x, 4.7, zf + 0.06);
    // exposed posts and a head band (nageshi)
    for (const x of [-HWd + 0.06, -1.85, -0.6, 0.6, 1.85, HWd - 0.06]) box(G, 0.13, 1.7, 0.05, POST, x, 4.7, zf + 0.03);
    box(G, 2 * HWd + 0.1, 0.11, 0.07, POST, 0, 6.0, zf + 0.03); box(G, 2 * HWd + 0.1, 0.06, 0.08, POST, 0, 5.16, zf + 0.04);
    for (const s of [-1, 1]) for (const z of [zb + 0.06, -0.6]) box(G, 0.05, 1.7, 0.13, POST, s * (HWd + 0.03), 4.7, z);
    // windows: a plaster surround, a dark-wood sill and head, a sliding shutter pushed half aside
    for (const x of [-1.2, 0, 1.2]) { box(G, 0.98, 0.07, 0.12, POST, x, 5.17, zf + 0.06); box(G, 0.98, 0.06, 0.1, POST, x, 5.9, zf + 0.05);
      const sh = box(G, 0.42, 0.62, 0.03, BOARD, x + 0.36, 5.24, zf + 0.12); void sh; } }

  // ---- the gate itself: a wicket door in the right leaf, iron end plates on the lintel, iron collars on the posts
  { const z = 0.215, x0 = 0.95, x1 = 1.75, y0 = 0.72, y1 = 1.9;
    box(G, x1 - x0, 0.05, 0.03, IRON, (x0 + x1) / 2, y0, z); box(G, x1 - x0, 0.05, 0.03, IRON, (x0 + x1) / 2, y1 - 0.05, z);
    box(G, 0.05, y1 - y0, 0.03, IRON, x0, y0, z); box(G, 0.05, y1 - y0, 0.03, IRON, x1, y0, z);
    const pull = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), BRASS); pull.position.set(x1 - 0.14, 1.3, z + 0.02); G.add(pull);
    for (const s of [-1, 1]) { const ex = s * (GW + 0.75);
      box(G, 0.36, 0.56, 0.03, IRON, ex, 4.12, 0.61);
      for (const [dx, dy] of [[-0.11, 0.12], [0.11, 0.12], [-0.11, 0.44], [0.11, 0.44]]) { const st = mesh(new THREE.SphereGeometry(0.035, 10, 8), BRASS); st.position.set(ex + dx, 4.12 + dy, 0.63); G.add(st); }
      for (const y of [0.35, 4.85]) box(G, 0.66, 0.12, 0.96, IRON, s * (GW + 0.3), y, 0.1);
      // brass caps on the door band ends at the meeting stile
      for (const y of [0.5, 2.0, 3.5]) box(G, 0.16, 0.22, 0.03, BRASS, s * 0.12, y - 0.03, 0.235); } }

  // ---- the keep: board skirts, a row of five windows per storey, and a triangular gable on every roof front
  { const K = new THREE.Group(); K.position.set(8, 0, -26); G.add(K);
    const win = new THREE.MeshStandardMaterial({ color: night ? "#ffcf80" : "#2a2630", emissive: night ? "#ffb050" : "#000000", emissiveIntensity: night ? 1.4 : 0 });
    let y = 5; for (const [w, h] of [[10, 3.4], [7.6, 3.0], [5.2, 2.8]] as [number, number][]) { const zf = w * 0.4;
      box(K, w + 0.06, h * 0.3, w * 0.8 + 0.06, BOARD, 0, y, 0);
      for (let k = -2; k <= 2; k++) if (k !== -1 && k !== 0 && k !== 1) box(K, 0.6, 0.8, 0.1, win, k * w * 0.2, y + h * 0.42, zf + 0.02, 0, false);
      for (const xx of [-w / 2 + 0.1, w / 2 - 0.1]) box(K, 0.16, h, 0.08, POST, xx, y, zf + 0.02);
      // the gable: a white triangle with dark tiled edges, standing out of the roof's front slope
      const gy = y + h + 0.15, gw = w * 0.32, gh = 1.0, tri = new THREE.Shape(); tri.moveTo(-gw / 2, 0); tri.lineTo(gw / 2, 0); tri.lineTo(0, gh); tri.closePath();
      const gm = mesh(new THREE.ShapeGeometry(tri), o.plaster); gm.position.set(0, gy, zf + 0.55); K.add(gm);
      const ang = Math.atan2(gh, gw / 2), L = Math.hypot(gh, gw / 2);
      for (const s of [-1, 1]) { const e = box(K, L + 0.3, 0.12, 0.8, new THREE.MeshStandardMaterial({ color: "#3a3f4c", roughness: 0.5, metalness: 0.15 }), 0, 0, 0); e.geometry.translate(0, 0, -0.3);
        e.position.set(s * gw / 4, gy + gh / 2, zf + 0.6); e.rotation.z = -s * ang; }
      const fin = mesh(new THREE.SphereGeometry(0.1, 8, 6), BRASS); fin.position.set(0, gy + gh * 0.55, zf + 0.58); K.add(fin);
      y += h + 1.1; } }
}

/** a cut-stone castle base (ishigaki) as a painted texture: staggered blocks of mixed size and shade, dark joints, lit top edges */
export function ishigakiMat(rx: number, ry: number) {
  const t = P.paint("ishigaki", 1024, 1024, (g, w, h, rr) => { g.fillStyle = "#3e3a36"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; ) { const bh = 70 + rr() * 50; for (let x = -rr() * 120; x < w; ) { const bw = 110 + rr() * 140, sh = 0.75 + rr() * 0.35, warm = rr();
        const c = (k: number) => Math.round(k * sh); g.fillStyle = `rgb(${c(150 + 14 * warm)},${c(144 + 6 * warm)},${c(132 - 8 * warm)})`;
        g.beginPath(); g.roundRect(x + 4, y + 4, bw - 8, bh - 8, 10); g.fill();
        g.fillStyle = "rgba(255,250,235,0.18)"; g.fillRect(x + 8, y + 5, bw - 16, 5); g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(x + 8, y + bh - 12, bw - 16, 6);
        for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${rr() < 0.3 ? "70,90,50" : "40,36,30"},${0.08 + rr() * 0.1})`; g.beginPath(); g.arc(x + rr() * bw, y + rr() * bh, 6 + rr() * 16, 0, 7); g.fill(); }
        x += bw; } y += bh; } }, 9);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
}
