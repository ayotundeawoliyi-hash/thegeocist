// THE NINJA SHORT · what the 3 AM hall is littered with, and what the ninjas came for:
//   loot  the shogun's treasure on the dais: a black-and-gold lacquer chest, lid open, heaped with oval gold koban
//         coins, a gold seal on a red cushion beside it, lit by its own warm glow so it pulls the eye
//   mess  tipped teacups with little spilled-tea puddles, tea trays, a sake flask, spears dropped across the floor
import * as THREE from "three";
import { box, cyl, mesh, rng } from "../barings/real";
import { DAIS, D, HW, KAMOI } from "./hall";
import * as P from "./paint";

/** breach: the ninjas come through a paper panel on the moonlit +x wall at z, at time t. sil = their silhouette
 *  pictures (they slide along behind the paper first, then the paper bursts inward in shreds and lattice bits) */
export type Breach = { z: number; t: number; sil?: THREE.Texture[] };
export function hallProps(G: THREE.Group, o: { loot?: boolean; mess?: boolean; night?: boolean; breach?: Breach }) {
  const r = rng(41), anims: ((t: number) => void)[] = [];
  const gold = new THREE.MeshStandardMaterial({ color: "#f2c14e", roughness: 0.28, metalness: 0.85, emissive: new THREE.Color("#7a4a08"), emissiveIntensity: o.night ? 0.55 : 0.15 });
  const lacq = new THREE.MeshStandardMaterial({ color: "#16121a", roughness: 0.25, metalness: 0.1 }), red = new THREE.MeshStandardMaterial({ color: "#a8182c", roughness: 0.6 });
  const wood = new THREE.MeshStandardMaterial({ color: "#6a4630", roughness: 0.8 }), iron = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.45, metalness: 0.6 });
  const cream = new THREE.MeshStandardMaterial({ color: "#efe6d0", roughness: 0.5 }), tea = new THREE.MeshStandardMaterial({ color: "#7fa04a", roughness: 0.15, transparent: true, opacity: 0.85 });

  if (o.loot) {
    const g = new THREE.Group(); g.position.set(0.55, DAIS, D - 0.2); g.rotation.y = Math.PI + 0.35; G.add(g);   // its open front faces the throne (and the camera there)
    // the chest: lacquer body with gold corner plates and bands, a lid tipped open on hinges
    box(g, 0.9, 0.5, 0.55, lacq, 0, 0, 0);
    for (const y of [0.04, 0.42]) box(g, 0.92, 0.05, 0.57, gold, 0, y, 0);
    for (const x of [-0.44, 0.44]) for (const z of [-0.26, 0.26]) box(g, 0.06, 0.5, 0.06, gold, x, 0, z);
    box(g, 0.14, 0.16, 0.02, gold, 0, 0.26, 0.28);   // the lock plate
    const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.27); lid.rotation.x = -1.15; g.add(lid);
    box(lid, 0.92, 0.07, 0.56, lacq, 0, 0, 0.28); box(lid, 0.94, 0.02, 0.58, gold, 0, 0.07, 0.28);
    // the heap of koban: flattened gold ovals piled up out of the chest and spilling onto the dais
    const coin = new THREE.CylinderGeometry(0.06, 0.06, 0.012, 18); coin.scale(1, 1, 0.62);
    const heap = new THREE.InstancedMesh(coin, gold, 260); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < 260; i++) { let x, y, z;
      if (i < 200) { const a = r() * 6.3, rr = Math.sqrt(r()); x = Math.cos(a) * rr * 0.4; z = Math.sin(a) * rr * 0.22; y = 0.46 + 0.16 * (1 - rr * rr) + r() * 0.03; }
      else { x = (r() - 0.5) * 1.6; z = 0.33 + r() * 0.5; y = 0.008; }
      Q.setFromEuler(E.set((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7)); heap.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(1, 1, 1))); }
    heap.castShadow = true; g.add(heap);
    // the shogun's gold seal on a red cushion beside the chest
    box(g, 0.32, 0.08, 0.32, red, 0.75, 0, 0.1); box(g, 0.13, 0.1, 0.13, gold, 0.75, 0.08, 0.1); const knob = mesh(new THREE.SphereGeometry(0.06, 14, 10), gold); knob.position.set(0.75, 0.24, 0.1); g.add(knob);
    // its own warm glow and a soft sparkle that breathes, so the eye goes straight to it
    const L = new THREE.PointLight("#ffc860", o.night ? 7 : 3, 3.2, 1.6); L.position.set(0, 0.9, 0.35); g.add(L);
    anims.push((t) => { L.intensity = (o.night ? 7 : 3) * (1 + 0.12 * Math.sin(t * 2.1)); gold.emissiveIntensity = (o.night ? 0.55 : 0.15) * (1 + 0.25 * Math.sin(t * 2.1)); });
  }

  const Gr = G;
  if (o.mess) { const G = new THREE.Group(); G.position.y = 0.066; Gr.add(G);   // everything sits on the board floor (top at 0.066)
    // tea trays left on the floor, cups tipped over with a little puddle of spilled tea
    const cup = (x: number, z: number, tipped: boolean) => { const c = cyl(G, 0.05, 0.04, 0.08, cream, x, 0, z, 16);
      if (tipped) { c.rotation.z = Math.PI / 2; c.rotation.y = r() * 6; c.position.y = 0.05;
        const p = mesh(new THREE.CircleGeometry(0.14 + r() * 0.06, 20), tea, false); p.rotation.x = -Math.PI / 2; p.scale.y = 0.7; p.position.set(x + 0.08, 0.006, z + 0.02); p.userData.noPaint = true; G.add(p); } };
    const tray = (x: number, z: number, ry: number) => { const b = box(G, 0.46, 0.04, 0.3, red, x, 0, z); b.rotation.y = ry; };
    for (const [x, z, tp] of [[-0.9, -4.9, 1], [-0.7, -5.2, 0], [0.85, -7.3, 1], [-0.95, -9.3, 1], [1.0, -9.5, 0], [0.75, -3.4, 1], [-0.6, -7.6, 1]] as number[][]) cup(x, z, !!tp);
    for (const [x, z, ry] of [[-0.85, -5.05, 0.3], [0.95, -9.4, -0.4], [-1.0, -9.2, 0.1]] as number[][]) tray(x, z, ry);
    // a sake flask on its side
    { const f = new THREE.Group(); f.position.set(0.7, 0.07, -5.6); f.rotation.z = Math.PI / 2; f.rotation.y = 0.6; G.add(f);
      const body = mesh(new THREE.SphereGeometry(0.07, 16, 12), cream); body.scale.y = 1.2; f.add(body); cyl(f, 0.025, 0.03, 0.1, cream, 0, 0.06, 0, 12); }
    // spears dropped across the floor by the guards who fell asleep
    for (const [x, z, ry] of [[-2.05, -6.6, 1.35], [1.5, -10.0, -0.3], [-1.8, -11.0, 1.2]] as number[][]) { const s = new THREE.Group(); s.position.set(x, 0.03, z); s.rotation.y = ry; G.add(s);
      const sh = cyl(s, 0.025, 0.025, 2.6, wood, 0, 0, 0, 8); sh.rotation.z = Math.PI / 2; sh.position.set(0, 0, 0);
      const tip = mesh(new THREE.ConeGeometry(0.045, 0.32, 4), iron); tip.rotation.z = -Math.PI / 2; tip.position.set(1.45, 0, 0); s.add(tip); }
  }

  if (o.breach) {
    const { z: bz, t: bt } = o.breach, pw = 0.91, y0 = 0.39, ph = KAMOI - 0.06 - 0.36, x = HW - 0.015;
    const paperT = P.paint("paper", 256, 512, P.paper);
    const paper = new THREE.MeshStandardMaterial({ map: paperT, emissive: o.night ? "#5aa8f0" : "#fff1d8", emissiveMap: paperT, emissiveIntensity: o.night ? 0.55 : 1.0, roughness: 0.9, side: THREE.DoubleSide });
    const hinoki = new THREE.MeshStandardMaterial({ color: "#c9a77a", roughness: 0.7 });
    const intact = new THREE.Group(); G.add(intact);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.06, ph), paper); pl.position.set(x, y0 + ph / 2, bz); pl.rotation.y = -Math.PI / 2; intact.add(pl);
    for (let i = 1; i < 4; i++) box(intact, 0.025, ph, 0.014, hinoki, x - 0.005, y0, bz - pw / 2 + (pw * i) / 4);
    for (let i = 1; i < 9; i++) box(intact, 0.025, 0.014, pw - 0.04, x - 0.005, y0 + (ph * i) / 9, bz);
    box(G, 0.05, 0.36, pw - 0.04, hinoki, x - 0.01, 0, bz);   // the kick panel stays: they leap over it
    // their shadows on the paper as they creep along outside in the moonlight
    const sils = (o.breach.sil ?? []).map((tx, i) => { const a = tx.image.width / tx.image.height, h = i ? 1.5 : 1.62;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(h * a * 1.02, h * 1.02), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.82, fog: false }));
      m.rotation.y = -Math.PI / 2; m.renderOrder = 3; G.add(m); return m; });
    // the outside: a veranda, then a moonlit garden painted on a far wall of night
    box(G, 1.8, 0.04, 14, new THREE.MeshStandardMaterial({ color: "#5a4632", roughness: 0.7 }), HW + 0.9, -0.04, bz);
    const gT = P.paint("garden_night", 1024, 512, (g, w, h, rr) => { const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#0c1040"); sky.addColorStop(0.6, "#2a3290"); sky.addColorStop(1, "#4a4aa8"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = "#fff"; for (let i = 0; i < 300; i++) { g.globalAlpha = 0.3 + rr() * 0.7; g.fillRect(rr() * w, rr() * h * 0.5, 1.6, 1.6); } g.globalAlpha = 1;
      const mg = g.createRadialGradient(w * 0.7, h * 0.2, 0, w * 0.7, h * 0.2, 90); mg.addColorStop(0, "#fffbe0"); mg.addColorStop(0.3, "#fff4c8"); mg.addColorStop(0.36, "rgba(170,190,255,0.5)"); mg.addColorStop(1, "rgba(120,140,255,0)"); g.fillStyle = mg; g.fillRect(0, 0, w, h);
      g.fillStyle = "#141a3c"; g.beginPath(); g.moveTo(0, h * 0.72); for (let X = 0; X <= w; X += 16) g.lineTo(X, h * (0.66 + 0.05 * Math.sin(X * 0.01) + 0.03 * Math.sin(X * 0.031))); g.lineTo(w, h); g.lineTo(0, h); g.fill();   // the far wall and hills
      for (const [px, s] of [[0.15, 1.2], [0.42, 0.9], [0.86, 1.1]]) { const X = w * px, Y = h * 0.78; g.fillStyle = "#0c1028"; g.fillRect(X - 5, Y - 160 * s, 10, 160 * s);
        for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(X + (rr() - 0.5) * 80 * s, Y - (90 + k * 26) * s, (60 - k * 6) * s, 14 * s, 0, 0, 7); g.fill(); } }   // pine silhouettes
      g.fillStyle = "#1a2048"; g.fillRect(w * 0.58, h * 0.7, 26, 60); g.fillRect(w * 0.58 - 14, h * 0.68, 54, 14);   // a stone lantern
      g.fillStyle = "rgba(255,190,110,0.9)"; g.fillRect(w * 0.58 + 6, h * 0.7 + 10, 14, 14);
      g.fillStyle = "#0e1230"; g.fillRect(0, h * 0.86, w, h * 0.14); }, 5);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), new THREE.MeshBasicMaterial({ map: gT, fog: false, toneMapped: false })); far.position.set(HW + 6, 4.5, bz); far.rotation.y = -Math.PI / 2; far.userData.noPaint = true; G.add(far);
    // the burst: paper shreds and lattice bits fly inward and tumble to the mats
    const shreds: { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; p0: THREE.Vector3; rest: number }[] = [];
    const sm = new THREE.MeshStandardMaterial({ map: paperT, color: "#f4eedc", emissive: "#5aa8f0", emissiveIntensity: o.night ? 0.25 : 0, roughness: 0.9, side: THREE.DoubleSide });
    for (let i = 0; i < 70; i++) { const stick = i >= 58, m = stick ? mesh(new THREE.BoxGeometry(0.02, 0.02, 0.15 + r() * 0.25), hinoki) : mesh(new THREE.PlaneGeometry(0.06 + r() * 0.12, 0.05 + r() * 0.1), sm, false);
      const p0 = new THREE.Vector3(x - 0.02, y0 + 0.2 + r() * (ph - 0.3), bz + (r() - 0.5) * (pw - 0.1)); m.position.copy(p0); m.visible = false; G.add(m);
      shreds.push({ m, p0, v: new THREE.Vector3(-(1.5 + r() * 3.2), 0.6 + r() * 1.8, (r() - 0.5) * 2.2), w: new THREE.Vector3(r() * 9, r() * 9, r() * 9), rest: 0.004 + r() * 0.01 }); }
    // moonlight pouring through the hole once it is open
    const hole = new THREE.SpotLight("#a8b4ff", 0, 12, 0.5, 0.6, 1.2); hole.position.set(HW + 2.5, 3.2, bz); hole.target.position.set(HW - 3, 0, bz); hole.castShadow = false; G.add(hole, hole.target);
    anims.push((t) => {
      const open = t >= bt; intact.visible = !open; hole.intensity = open ? 26 : 0;
      sils.forEach((m, i) => { const t0 = bt - 1.7 + i * 0.25, u = Math.min(1, Math.max(0, (t - t0) / 1.2)), e = u * u * (3 - 2 * u);
        m.visible = !open && t > t0 - 0.1; const zz = bz + 3.2 - 3.0 * e + (i ? -0.32 : 0.28); const h = i ? 1.5 : 1.62;
        m.position.set(x - 0.022 - i * 0.002, h / 2 + 0.36 * 0 + 0.03 * Math.abs(Math.sin(t * 8)) * (u < 1 ? 1 : 0), zz);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.82 * Math.min(1, Math.max(0, (zz - bz + pw * 0.75) / 0.25)) * (Math.abs(zz - bz) < 0.5 ? 1 : 1); });
      for (const s of shreds) { if (!open) { s.m.visible = false; continue; } s.m.visible = true; const dt = t - bt;
        const p = s.p0.clone().addScaledVector(s.v, dt); p.y += -4.9 * dt * dt * (s.m.geometry.type === "PlaneGeometry" ? 0.35 : 1);   // paper flutters down slower
        if (p.y <= s.rest) { p.y = s.rest; s.m.rotation.set(-Math.PI / 2, 0, s.w.z); } else s.m.rotation.set(s.w.x * dt, s.w.y * dt, s.w.z * dt);
        s.m.position.copy(p); } });
  }
  return (t: number) => anims.forEach((f) => f(t));
}
