// THE NINJA SHORT · the corridor to the shogun's room at night: a long polished-board corridor, moonlit paper screens
// down the garden side (+x), a plaster wall with wood wainscot and posts down the other side (-x), crossing ceiling
// beams, paper floor lamps throwing warm pools up the wall, an alcove with a hanging scroll and flowers, a sword stand,
// a tea tray left on the floor, and at the far end the shogun's painted gold door under a carved transom.
// World metres, y up; the corridor runs from z = 3 toward -z, the door at z = END.  corridor({night}) -> { G, animate }
import * as THREE from "three";
import { box, cyl, mesh, rng, beam } from "../barings/real";
import { paintedWood } from "../steamboat/kit/painted_wood";
import * as P from "./paint";
import { plasterMat } from "./castle_more";

export const CW = 1.35, CH = 2.75, END = -17;
export function corridor(o: { night?: boolean; open?: number } = {}) {
  const night = o.night !== false, G = new THREE.Group(), r = rng(71), anims: ((t: number) => void)[] = [];
  const len = 3 - END, mid = (3 + END) / 2;
  const hinoki = paintedWood({ base: "#b98a52", width: 0.16, metres: 1.8, vertical: true, grain: 1.3, variation: 0.06, edge: 0.08, seed: 13, rough: 0.6 });
  const dark = paintedWood({ base: "#5a3a26", width: 0.18, metres: 1.8, grain: 1.2, variation: 0.06, seed: 14, rough: 0.55 });
  const LAC = new THREE.MeshStandardMaterial({ color: "#1c1113", roughness: 0.25 }), GOLD = new THREE.MeshStandardMaterial({ color: "#e8b64c", roughness: 0.3, metalness: 0.5 });
  // the floor: long honey boards polished to a soft shine
  const ft = P.paint("corrfloor", 512, 2048, (g, w, h, rr) => { const n = 8, bw = w / n;
    for (let i = 0; i < n; i++) { const b = 150 + rr() * 30; g.fillStyle = `rgb(${b},${Math.round(b * 0.66)},${Math.round(b * 0.4)})`; g.fillRect(i * bw, 0, bw, h);
      for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(80,44,20,${0.08 + rr() * 0.12})`; g.lineWidth = 1 + rr() * 2; const x = i * bw + rr() * bw; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 3, h); g.stroke(); }
      g.fillStyle = "rgba(30,16,8,0.7)"; g.fillRect(i * bw, 0, 2, h); for (let y = rr() * 600; y < h; y += 500 + rr() * 400) g.fillRect(i * bw, y, bw, 2); } }, 3);
  const ftr = ft.clone(); ftr.wrapS = ftr.wrapT = THREE.RepeatWrapping; ftr.repeat.set(1, len / 6); ftr.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * CW, len), new THREE.MeshStandardMaterial({ map: ftr, roughness: 0.28, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, mid); floor.receiveShadow = true; G.add(floor);
  // the ceiling: boards and crossing beams every 0.9 m
  box(G, 2 * CW + 0.2, 0.04, len, dark, 0, CH, mid);
  for (let z = 3; z > END; z -= 0.9) box(G, 2 * CW + 0.2, 0.1, 0.09, hinoki, 0, CH - 0.1, z);
  box(G, 0.14, 0.16, len, hinoki, -CW + 0.05, CH - 0.16, mid); box(G, 0.14, 0.16, len, hinoki, CW - 0.05, CH - 0.16, mid);
  // -x wall: wood wainscot to 0.9 m, plaster above, a lintel (nageshi), posts every 1.8 m
  box(G, 0.06, 0.9, len, dark, -CW - 0.02, 0, mid); box(G, 0.05, CH - 0.9, len, plasterMat(len, CH, 7), -CW - 0.02, 0.9, mid);
  box(G, 0.1, 0.12, len, hinoki, -CW + 0.03, 2.05, mid); box(G, 0.08, 0.05, len, hinoki, -CW + 0.03, 0.9, mid);
  for (let z = 3; z > END; z -= 1.8) box(G, 0.15, CH, 0.15, hinoki, -CW + 0.05, 0, z);
  // +x side: tall paper screens glowing with moonlight, lattice, frames, a plaster band above
  const paper = P.paint("paper", 256, 512, P.paper);
  const pm = new THREE.MeshStandardMaterial({ map: paper, emissive: night ? "#5aa8f0" : "#fff1d8", emissiveMap: paper, emissiveIntensity: night ? 0.55 : 1.0, roughness: 0.9 });
  const ph = 1.85, y0 = 0.12, pw = 0.9;
  for (let z = 3 - pw / 2; z > END + pw / 2; z -= pw) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.05, ph), pm); pl.position.set(CW + 0.02, y0 + ph / 2, z); pl.rotation.y = -Math.PI / 2; G.add(pl);
    for (let i = 1; i < 3; i++) box(G, 0.02, ph, 0.016, hinoki, CW, y0, z - pw / 2 + (pw * i) / 3);
    for (let i = 1; i < 7; i++) box(G, 0.02, 0.016, pw - 0.04, hinoki, CW, y0 + (ph * i) / 7, z);
    box(G, 0.05, ph + 0.05, 0.04, hinoki, CW + 0.01, y0 - 0.02, z - pw / 2);
    box(G, 0.05, 0.14, pw, dark, CW + 0.01, 0, z);   // kick rail
  }
  box(G, 0.08, 0.1, len, hinoki, CW, y0 + ph, mid); box(G, 0.05, CH - y0 - ph - 0.1, len, plasterMat(len, 1, 8), CW + 0.03, y0 + ph + 0.1, mid);
  // moonlight leaking through the paper as soft cool shafts across the boards
  if (night) for (let z = 1.5; z > END + 1; z -= 2.7) beam(G, new THREE.Vector3(CW - 0.05, 1.9, z), new THREE.Vector3(-0.8, -0.6, -0.1), 0.7, 3.2, "#b0dcff", 0.1);
  // paper floor lamps along the -x wall, each with a warm pool climbing the plaster
  const lampT = P.paint("andonC", 128, 256, (g, w, h) => { g.fillStyle = "#fff4dc"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a1a12"; g.lineWidth = 8; g.strokeRect(0, 0, w, h); g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); });
  const lm = new THREE.MeshStandardMaterial({ map: lampT, emissive: "#ffc070", emissiveMap: lampT, emissiveIntensity: night ? 1.6 : 0.6, roughness: 0.85 });
  const lamps: THREE.PointLight[] = [];
  for (const z of [1.2, -3.6, -8.4, -13.2]) { const g = new THREE.Group(); g.position.set(-CW + 0.35, 0, z); G.add(g);
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box(g, 0.03, 0.78, 0.03, LAC, dx * 0.15, 0, dz * 0.15);
    const pb = mesh(new THREE.BoxGeometry(0.28, 0.5, 0.28), lm, false); pb.position.y = 0.46; g.add(pb); box(g, 0.34, 0.03, 0.34, LAC, 0, 0.76, 0);
    if (night) { const L = new THREE.PointLight("#ffc474", 1.6, 3.2, 1.4); L.position.y = 0.5; g.add(L); lamps.push(L);
      const sp = new THREE.SpotLight("#ffc474", 6, 3.5, 1.05, 1, 1.4); sp.position.set(0, 0.5, 0); sp.target.position.set(-0.8, 1.5, 0); g.add(sp, sp.target); } }
  anims.push((t) => lamps.forEach((L, i) => (L.intensity = 1.6 * (1 + 0.06 * Math.sin(t * 9 + i * 2) + 0.03 * Math.sin(t * 23 + i)))));
  // an alcove (tokonoma) cut into the -x wall: a raised lacquer step, a hanging ink scroll, a vase with a pine sprig
  { const z = -6.0, g = new THREE.Group(); g.position.set(-CW, 0, z); G.add(g);
    box(g, 0.6, CH - 0.5, 1.6, plasterMat(2, 2, 9), -0.33, 0, 0); box(g, 0.55, 0.14, 1.55, LAC, -0.05, 0, 0);
    box(g, 0.12, CH - 0.45, 0.12, paintedWood({ base: "#6a4a30", width: 0.1, metres: 1, vertical: true, grain: 2, seed: 15, rough: 0.7 }), 0.02, 0, 0.82);   // the rustic post
    const st = P.paint("scroll", 160, 512, (g2, w, h, rr) => { g2.fillStyle = "#3a5a7a"; g2.fillRect(0, 0, w, h); g2.fillStyle = "#efe8d6"; g2.fillRect(14, 50, w - 28, h - 110);
      g2.fillStyle = "rgba(30,30,40,0.85)"; for (let k = 0; k < 3; k++) { const y = 130 + k * 70; g2.beginPath(); g2.moveTo(20, y + 60); g2.lineTo(50 + rr() * 30, y); g2.lineTo(90 + rr() * 30, y + 30); g2.lineTo(w - 20, y + 60); g2.fill(); g2.globalAlpha *= 0.6; }
      g2.globalAlpha = 1; g2.fillStyle = "#c8352b"; g2.fillRect(w - 44, h - 110, 16, 16); g2.fillStyle = "#1a1418"; g2.fillRect(0, h - 30, w, 30); g2.fillRect(0, 0, w, 14); }, 4);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.35), new THREE.MeshStandardMaterial({ map: st, roughness: 0.85 })); sc.position.set(-0.6, 1.45, 0); sc.rotation.y = Math.PI / 2; g.add(sc);
    const vase = mesh(new THREE.LatheGeometry([0.02, 0.09, 0.11, 0.09, 0.05, 0.06].map((x, i) => new THREE.Vector2(x, i * 0.07)), 18), new THREE.MeshStandardMaterial({ color: "#2f5f70", roughness: 0.25, metalness: 0.1 })); vase.position.set(-0.25, 0.14, -0.4); g.add(vase);
    for (let k = 0; k < 5; k++) { const s = cyl(g, 0.006, 0.008, 0.5 + r() * 0.3, "#4a3020", -0.25, 0.45, -0.4, 5); s.rotation.set((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9); const tf = mesh(new THREE.SphereGeometry(0.07, 8, 6), "#3a6a3e"); tf.scale.y = 0.4; tf.position.set(-0.25 + Math.sin(s.rotation.z) * -0.4, 0.85 + r() * 0.2, -0.4 + Math.sin(s.rotation.x) * 0.4); g.add(tf); } }
  // a sword stand (katana-kake) with two swords, and a tea tray someone left on the boards
  { const g = new THREE.Group(); g.position.set(-CW + 0.25, 0, -10.6); g.rotation.y = Math.PI / 2; G.add(g);
    box(g, 0.6, 0.04, 0.16, LAC, 0, 0, 0); for (const x of [-0.25, 0.25]) { box(g, 0.05, 0.5, 0.05, LAC, x, 0.04, 0); for (const y of [0.26, 0.44]) box(g, 0.06, 0.03, 0.09, LAC, x, y, 0.03); }
    for (const [y, L] of [[0.29, 0.95], [0.47, 0.75]]) { const sw = cyl(g, 0.018, 0.018, L, LAC, 0, 0, 0.05, 8); sw.rotation.z = Math.PI / 2; sw.position.set(0.02, y + 0.03, 0.05);
      const tb = mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), GOLD); tb.position.set(-L / 2 + 0.24, y + 0.03, 0.05); tb.rotation.y = Math.PI / 2; g.add(tb);
      const hl = cyl(g, 0.02, 0.02, 0.2, "#efe8dc", 0, 0, 0.05, 8); hl.rotation.z = Math.PI / 2; hl.position.set(-L / 2 + 0.12, y + 0.03, 0.05); } }
  { const g = new THREE.Group(); g.position.set(0.55, 0, -4.4); g.rotation.y = 0.4; G.add(g);
    box(g, 0.4, 0.03, 0.3, new THREE.MeshStandardMaterial({ color: "#8a1c24", roughness: 0.3 }), 0, 0, 0);
    const pot = mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshStandardMaterial({ color: "#3a2a24", roughness: 0.35 })); pot.position.set(-0.08, 0.09, 0); pot.scale.y = 0.85; g.add(pot);
    for (const x of [0.06, 0.14]) { const cup = mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.055, 14), new THREE.MeshStandardMaterial({ color: "#e8e0cc", roughness: 0.3 })); cup.position.set(x, 0.058, 0.05); g.add(cup); } }
  // the shogun's door at the end: two gold fusuma painted with a pine, black lacquer frames, round pulls, a carved transom
  { const z = END, ppm = 300, pt = P.paint("doorpine", Math.round(1.3 * ppm), Math.round(1.95 * ppm), P.SCREENS.pine, 31);
    for (const s of [-1, 1]) { const t = pt.clone(); t.needsUpdate = true; t.repeat.set(0.5, 1); t.offset.set(s < 0 ? 0 : 0.5, 0);
      const lf = new THREE.Group(); G.add(lf);   // each leaf slides on its own: open=<time> parts them
      const d = new THREE.Mesh(new THREE.PlaneGeometry(CW - 0.06, 1.98), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.25 })); d.position.set(s * CW / 2, 1.04, z + 0.03); lf.add(d);
      box(lf, CW, 0.05, 0.05, LAC, s * CW / 2, 0.03, z + 0.04); box(lf, CW, 0.05, 0.05, LAC, s * CW / 2, 2.02, z + 0.04); box(lf, 0.05, 2.0, 0.05, LAC, s * (CW - 0.02), 0.04, z + 0.04); box(lf, 0.05, 2.0, 0.05, LAC, s * 0.03, 0.04, z + 0.04);
      const pull = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 18), GOLD); pull.rotation.x = Math.PI / 2; pull.position.set(s * 0.18, 1.0, z + 0.05); lf.add(pull);
      if (o.open != null) { const t0 = o.open; anims.push((tt) => { const u = Math.min(1, Math.max(0, (tt - t0) / 0.45)); lf.position.x = s * 0.55 * (1 - (1 - u) ** 3); }); } }
    if (o.open != null) {   // what the parted doors show: the shogun's lamp-lit room, warm and soft
      const gt = P.paint("roomglow", 256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.55, w * 0.75); gr.addColorStop(0, "#ffe2a8"); gr.addColorStop(0.5, "#d89a50"); gr.addColorStop(1, "#5a3420"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(60,30,16,0.55)"; g.fillRect(0, h * 0.78, w, h * 0.22); g.fillStyle = "rgba(255,240,210,0.5)"; g.fillRect(w * 0.18, h * 0.3, w * 0.12, h * 0.3); }, 5);
      const rg = new THREE.Mesh(new THREE.PlaneGeometry(2 * CW, 2.05), new THREE.MeshStandardMaterial({ map: gt, emissive: "#ffffff", emissiveMap: gt, emissiveIntensity: night ? 0.9 : 0.6, roughness: 1 })); rg.position.set(0, 1.02, z - 0.0); G.add(rg); }
    box(G, 2 * CW, 0.12, 0.12, hinoki, 0, 2.05, z + 0.06);
    const tr = P.paint("ranmaC", 1024, 330, (g, w, h, rr) => P.ranma(g, w, h, rr, false), 7); const rm = new THREE.Mesh(new THREE.PlaneGeometry(2 * CW, CH - 2.17), new THREE.MeshStandardMaterial({ map: tr, roughness: 0.5, metalness: 0.2 })); rm.position.set(0, (CH + 2.17) / 2, z + 0.02); G.add(rm);
    const L = new THREE.PointLight("#ffc474", night ? 2.2 : 1, 4, 1.4); L.position.set(0, 1.6, z + 1.2); G.add(L);   // a lamp burning inside: the door glows warm at its seams
    box(G, 2 * CW + 0.3, CH, 0.1, dark, 0, 0, z - 0.06); }
  return { G, animate: (t: number) => anims.forEach((f) => f(t)) };
}
