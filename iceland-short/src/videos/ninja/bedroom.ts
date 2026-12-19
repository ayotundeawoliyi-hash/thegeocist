// THE NINJA SHORT · the shogun's bedroom: an eighteen-mat room (5.46 m square) in the palace's private wing.
//   floor: tatami, white-edged.  -x: gold sliding screens painted with bamboo under a carved transom.  +x: tall paper
//   doors to the veranda; the moon (or the morning sun) comes through them, so the paper glows and the lattice throws
//   its shadow across the mats.  back (-z): an alcove (tokonoma) with a hanging scroll, an incense burner and a flower
//   stand, its rustic post, then staggered shelves (chigaidana) with small cupboards above and below.
//   In the room: the shogun's futon (a thick mattress, a white sheet, an indigo silk quilt with gold flowers, a red
//   bolster pillow), a six-fold gold screen with a pine behind its head, a paper floor lamp (andon) that throws the warm
//   pool, a sword stand with his two swords, a black lacquer treasure chest with gold crests and brass corners (what the
//   ninjas came for), a round charcoal brazier with glowing coals, a low writing desk with an inkstone and brush.
// World metres, y up; the room spans x -BW..BW, z BF..BB; the camera usually looks in from +z.  bedroom({night}) -> { G, animate }
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { box, cyl, mesh, rng, tex, beam } from "../barings/real";
import { paintedWood } from "../steamboat/kit/painted_wood";
import * as P from "./paint";
import { plasterMat } from "./castle_more";
import { futonSet, zabuton } from "./softgoods";
import { treasureChest, swordStand, andon } from "./bedroom_props";

export const BW = 2.73, BF = 1.82, BB = -3.64, BH = 2.75, KAM = 1.82;
export const FUTON: [number, number, number] = [0.35, 0.16, -1.25];   // the quilt's centre, for placing the sleeper

export function bedroom(o: { night?: boolean } = {}) {
  const night = o.night !== false, G = new THREE.Group(), r = rng(91), anims: ((t: number) => void)[] = [];
  const hinoki = paintedWood({ base: "#c99a5e", width: 0.16, metres: 1.8, vertical: true, grain: 1.3, variation: 0.05, edge: 0.08, seed: 23, rough: 0.6 });
  const beamW = paintedWood({ base: "#b98a52", width: 0.18, metres: 1.8, grain: 1.3, variation: 0.05, seed: 24, rough: 0.6 });
  const dark = paintedWood({ base: "#5a3a26", width: 0.18, metres: 1.8, grain: 1.2, variation: 0.06, seed: 25, rough: 0.55 });
  const LAC = new THREE.MeshStandardMaterial({ color: "#1a1012", roughness: 0.2 }), RLAC = new THREE.MeshStandardMaterial({ color: "#7a1418", roughness: 0.25 });
  const GOLD = new THREE.MeshStandardMaterial({ color: "#e8b64c", roughness: 0.3, metalness: 0.55 }), BRASS = new THREE.MeshStandardMaterial({ color: "#c8963c", roughness: 0.35, metalness: 0.7 });
  const W = 2 * BW, D = BF - BB, MZ = (BF + BB) / 2;

  // ---------------------------------------------------------------- floor: eighteen white-edged mats on a board base
  box(G, W + 0.4, 0.02, D + 0.4, "#3a2414", 0, -0.02, MZ, 0, false);
  { const T = tex("tatami|white", 256, 512, (g, w, h, rr) => P.tatami(g, w, h, rr, "white"), P.tatamiHeight, 1.3, 9);
    const m = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.8 });
    // the classic layout: a ring of mats round the room, two crosswise pairs in the middle (no four corners meet)
    const cells: [number, number, number, number][] = [];   // x, z, length along z, rotated?
    for (let c = 0; c < 6; c++) for (let k = 0; k < 3; k++) { const rot = (c + k) % 2 === 1 && c > 0 && c < 5; cells.push([-BW + 0.455 + c * 0.91, BF - 0.91 - k * 1.82, 1.82, rot ? 1 : 0]); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, cells.length), M4 = new THREE.Matrix4(), col = new THREE.Color(), rr = rng(7);
    cells.forEach(([x, z, l], i) => { M4.compose(new THREE.Vector3(x, 0.03, z), new THREE.Quaternion(), new THREE.Vector3(0.906, 0.06, l - 0.006)); im.setMatrixAt(i, M4);
      const k = 0.93 + rr() * 0.1; im.setColorAt(i, col.setRGB(k, k, k * (0.96 + rr() * 0.04))); });
    im.receiveShadow = true; im.castShadow = false; G.add(im); }
  const FL = 0.06;   // mat top

  // ---------------------------------------------------------------- ceiling: boards on thin rods every 0.45 m, a cornice
  box(G, W + 0.2, 0.04, D + 0.2, paintedWood({ base: "#a87c4c", width: 0.45, metres: 1.8, grain: 1.4, variation: 0.08, seed: 26, rough: 0.65 }), 0, BH, MZ, 0, false);
  for (let x = -BW + 0.45; x < BW; x += 0.45) box(G, 0.035, 0.04, D, dark, x, BH - 0.04, MZ, 0, false);
  for (const s of [-1, 1]) { box(G, 0.1, 0.1, D, beamW, s * (BW - 0.05), BH - 0.1, MZ, 0, false); box(G, W, 0.1, 0.1, beamW, 0, BH - 0.1, s < 0 ? BB + 0.05 : BF - 0.05, 0, false); }

  // ---------------------------------------------------------------- corner and wall posts, the lintel (kamoi) all round
  const post = (x: number, z: number) => box(G, 0.13, BH, 0.13, hinoki, x, 0, z);
  for (const x of [-BW, BW]) for (const z of [BF, BF - 1.82, BF - 3.64, BB]) post(x, z);
  for (const x of [-BW + 1.82, -BW + 3.64]) post(x, BB);
  for (const s of [-1, 1]) { box(G, 0.1, 0.1, D, hinoki, s * (BW - 0.01), KAM, MZ); box(G, 0.12, 0.08, D, hinoki, s * (BW - 0.02), KAM + 0.22, MZ); }
  box(G, W, 0.1, 0.1, hinoki, 0, KAM, BB + 0.01); box(G, W, 0.08, 0.12, hinoki, 0, KAM + 0.22, BB + 0.02);

  // ---------------------------------------------------------------- -x: gold fusuma with bamboo, a carved transom over them
  { const ppm = 260, t = P.paint("bedbamboo", Math.round(D * ppm), Math.round(KAM * ppm), P.SCREENS.bamboo, 41);
    const n = 6, pw = D / n;
    for (let i = 0; i < n; i++) { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(1 / n, 1); tt.offset.set(i / n, 0);
      const z = BF - pw / 2 - i * pw, pl = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.03, KAM - 0.06), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.42, metalness: 0.15 }));
      pl.position.set(-BW + 0.04, 0.03 + (KAM - 0.06) / 2, z); pl.rotation.y = Math.PI / 2; pl.receiveShadow = true; G.add(pl);
      box(G, 0.03, KAM - 0.02, 0.03, LAC, -BW + 0.045, 0.01, z + pw / 2 - 0.015); box(G, 0.03, 0.03, pw, LAC, -BW + 0.045, 0.01, z); box(G, 0.03, 0.03, pw, LAC, -BW + 0.045, KAM - 0.04, z);
      const pull = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16), GOLD); pull.rotation.z = Math.PI / 2; pull.position.set(-BW + 0.05, 0.85, z + (i % 2 ? -1 : 1) * (pw / 2 - 0.09)); G.add(pull); }
    const T = tex("ranma|bed", 1024, 300, (g, ww, hh, rr) => P.ranma(g, ww, hh, rr, false), (g, ww, hh, rr) => P.ranma(g, ww, hh, rr, true), 3, 43);
    const rm = new THREE.Mesh(new THREE.PlaneGeometry(D, BH - KAM - 0.32), new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normal, roughness: 0.55 }));
    rm.position.set(-BW + 0.03, KAM + 0.1 + (BH - KAM - 0.32) / 2, MZ); rm.rotation.y = Math.PI / 2; G.add(rm);
    box(G, 0.05, BH, D, plasterMat(D, BH, 44), -BW - 0.06, 0, MZ); }

  // ---------------------------------------------------------------- +x: tall paper doors to the veranda, glowing
  { const paper = P.paint("paper", 256, 512, P.paper);
    const pm = new THREE.MeshStandardMaterial({ map: paper, emissive: night ? "#5aa8f0" : "#fff1d8", emissiveMap: paper, emissiveIntensity: night ? 0.6 : 1.1, roughness: 0.9 });
    const n = 6, pw = D / n, ph = KAM - 0.2;
    for (let i = 0; i < n; i++) { const z = BF - pw / 2 - i * pw, g = new THREE.Group(); g.position.set(BW + (i % 2 ? 0.035 : 0), 0, z); G.add(g);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.05, ph), pm); pl.position.set(0.02, 0.2 + ph / 2, 0); pl.rotation.y = -Math.PI / 2; g.add(pl);
      box(g, 0.035, 0.2, pw - 0.02, hinoki, 0, 0.02, 0);   // the wooden kick panel
      for (let k = 1; k < 3; k++) box(g, 0.02, ph, 0.016, hinoki, 0, 0.2, -pw / 2 + (pw * k) / 3);
      for (let k = 1; k < 8; k++) box(g, 0.02, 0.016, pw - 0.04, hinoki, 0, 0.2 + (ph * k) / 8, 0);
      for (const e of [-1, 1]) box(g, 0.045, KAM, 0.035, hinoki, 0.005, 0, e * (pw / 2 - 0.018));
      box(g, 0.045, 0.035, pw, hinoki, 0.005, KAM - 0.035, 0); }
    const pt = P.paint("paper", 256, 512, P.paper), pm2 = new THREE.MeshStandardMaterial({ map: pt, emissive: night ? "#5aa8f0" : "#fff1d8", emissiveMap: pt, emissiveIntensity: night ? 0.45 : 0.9, roughness: 0.9 });
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(D, BH - KAM - 0.32), pm2); tr.position.set(BW + 0.03, KAM + 0.1 + (BH - KAM - 0.32) / 2, MZ); tr.rotation.y = -Math.PI / 2; G.add(tr);
    for (let z = BF - 0.3; z > BB; z -= 0.3) box(G, 0.02, BH - KAM - 0.32, 0.02, hinoki, BW + 0.02, KAM + 0.1, z);   // transom lattice
    if (night) for (const z of [0.9, -0.9, -2.6]) beam(G, new THREE.Vector3(BW - 0.05, 1.7, z), new THREE.Vector3(-0.85, -0.5, -0.12), 0.85, 3.6, "#b0dcff", 0.1);
    else for (const z of [0.9, -0.9, -2.6]) beam(G, new THREE.Vector3(BW - 0.05, 1.7, z), new THREE.Vector3(-0.85, -0.45, -0.12), 0.85, 3.6, "#ffe2b0", 0.14); }

  // ---------------------------------------------------------------- back wall: the alcove and the staggered shelves
  { const z = BB, TW = 1.82, x0 = -BW, x1 = -BW + TW;   // tokonoma on the left, two mats wide, a raised black-edged floor
    box(G, TW, 0.16, 0.86, hinoki, (x0 + x1) / 2, 0, z + 0.43); box(G, TW, 0.04, 0.05, LAC, (x0 + x1) / 2, 0.13, z + 0.86);
    box(G, TW, BH, 0.05, plasterMat(TW, BH, 45), (x0 + x1) / 2, 0, z - 0.06);
    box(G, TW, BH - KAM - 0.1, 0.05, plasterMat(TW, 1, 46), (x0 + x1) / 2, KAM + 0.1, z + 0.88);   // the wall above its opening
    box(G, TW, 0.08, 0.06, hinoki, (x0 + x1) / 2, KAM + 0.05, z + 0.88);
    box(G, 0.13, BH, 0.13, paintedWood({ base: "#6a4a30", width: 0.1, metres: 1, vertical: true, grain: 2.2, seed: 27, rough: 0.75 }), x1, 0, z + 0.86);   // the rustic alcove post
    // the scroll: a mountain landscape in ink on silk, mounted on blue brocade
    const st = P.paint("bedscroll", 200, 640, (g, w, h, rr) => { g.fillStyle = "#2e4a6e"; g.fillRect(0, 0, w, h); g.fillStyle = "#efe8d4"; g.fillRect(18, 70, w - 36, h - 150);
      for (let k = 0; k < 4; k++) { const y = 170 + k * 85, a = 0.85 - k * 0.18; g.fillStyle = `rgba(30,34,44,${a})`; g.beginPath(); g.moveTo(22, y + 90);
        for (let x = 22; x <= w - 22; x += 8) g.lineTo(x, y + 40 - Math.abs(Math.sin(x * 0.03 + k * 2)) * (40 + rr() * 26)); g.lineTo(w - 22, y + 90); g.fill(); }
      g.fillStyle = "#c8352b"; g.fillRect(w - 48, h - 120, 18, 18); g.save(); g.translate(w - 33, h - 128); g.rotate(-Math.PI / 2); g.font = "bold 15px Georgia, serif"; g.fillStyle = "rgba(30,30,40,0.55)"; g.fillText("@TheGeocist", 0, 0); g.restore();   // the painter's signature by the seal: the channel mark g.fillStyle = "rgba(30,30,40,0.8)"; for (let k = 0; k < 6; k++) g.fillRect(26, 84 + k * 12, 6, 8);
      g.fillStyle = "#1a1418"; g.fillRect(0, h - 34, w, 34); g.fillRect(0, 0, w, 16); }, 47);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6), new THREE.MeshStandardMaterial({ map: st, roughness: 0.85 })); sc.position.set((x0 + x1) / 2, 1.18, z - 0.03); G.add(sc);
    cyl(G, 0.012, 0.012, 0.6, "#2a1a12", (x0 + x1) / 2, 0.38, z - 0.01, 8).rotation.z = Math.PI / 2;
    // incense burner (bronze, three legs) and a flower stand with a tall camellia branch
    { const g = new THREE.Group(); g.position.set((x0 + x1) / 2 + 0.35, 0.16, z + 0.4); G.add(g); const BR = new THREE.MeshStandardMaterial({ color: "#6a5232", roughness: 0.35, metalness: 0.7 });
      const bowl = mesh(new THREE.SphereGeometry(0.09, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.7), BR); bowl.rotation.x = Math.PI; bowl.position.y = 0.13; g.add(bowl);
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2, lg = cyl(g, 0.01, 0.014, 0.08, BR, Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06, 6); void lg; }
      const lidm = mesh(new THREE.SphereGeometry(0.085, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), BR); lidm.position.y = 0.13; g.add(lidm);
      const smoke = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.6), new THREE.MeshBasicMaterial({ map: P.paint("smoke", 64, 256, (g2, w, h) => { g2.strokeStyle = "rgba(230,235,245,0.5)"; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(w / 2, h); for (let y = h; y > 0; y -= 8) g2.lineTo(w / 2 + Math.sin(y * 0.05) * (h - y) * 0.08, y); g2.stroke(); }), transparent: true, depthWrite: false, opacity: 0.6 }));
      smoke.position.y = 0.52; g.add(smoke); smoke.userData.noPaint = true; anims.push((t) => (smoke.position.x = Math.sin(t * 0.6) * 0.01)); }
    { const g = new THREE.Group(); g.position.set((x0 + x1) / 2 - 0.45, 0.16, z + 0.35); G.add(g);
      box(g, 0.3, 0.05, 0.3, LAC, 0, 0, 0);
      const vase = mesh(new THREE.LatheGeometry([0.02, 0.07, 0.09, 0.07, 0.035, 0.03, 0.045].map((x, i) => new THREE.Vector2(x, i * 0.06)), 20), new THREE.MeshStandardMaterial({ color: "#c8c2b0", roughness: 0.25 })); vase.position.y = 0.05; g.add(vase);
      const br = new THREE.MeshStandardMaterial({ color: "#3a2618", roughness: 0.8 }), lf = new THREE.MeshStandardMaterial({ color: "#2a5a30", roughness: 0.5 }), fl = new THREE.MeshStandardMaterial({ color: "#c81e2c", roughness: 0.5 });
      for (let k = 0; k < 4; k++) { const s = cyl(g, 0.005, 0.008, 0.55 + r() * 0.25, br, 0, 0.38, 0, 5); s.rotation.set((r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.9);
        for (let j = 0; j < 5; j++) { const p = new THREE.Vector3(0, -0.2 + j * 0.12, 0).applyEuler(s.rotation).add(s.position); const l = mesh(new THREE.SphereGeometry(0.035, 6, 4), lf); l.scale.set(1, 0.35, 0.55); l.position.copy(p).add(new THREE.Vector3((r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08)); l.rotation.y = r() * 3; g.add(l); }
        if (k < 3) { const f = mesh(new THREE.SphereGeometry(0.035, 10, 8), fl); f.position.copy(new THREE.Vector3(0, 0.26, 0).applyEuler(s.rotation).add(s.position)); f.scale.y = 0.7; g.add(f); } } }
    // chigaidana on the right of the alcove: cupboard below, two staggered shelves, a small cupboard above
    const cx0 = x1 + 0.07, cx1 = BW, cw = cx1 - cx0, ccx = (cx0 + cx1) / 2;
    box(G, cw, BH, 0.05, plasterMat(cw, BH, 48), ccx, 0, z - 0.06);
    const cupboard = (y: number, h: number, key: string, kind: keyof typeof P.SCREENS) => { box(G, cw, h, 0.5, dark, ccx, y, z + 0.25);
      const t = P.paint(key, 520, Math.round(520 * h / cw), P.SCREENS[kind], 49);
      for (const s of [-1, 1]) { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(0.5, 1); tt.offset.set(s < 0 ? 0 : 0.5, 0);
        const d = new THREE.Mesh(new THREE.PlaneGeometry(cw / 2 - 0.03, h - 0.05), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.42, metalness: 0.15 })); d.position.set(ccx + s * cw / 4, y + h / 2, z + 0.505); G.add(d);
        const pl = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 12), GOLD); pl.rotation.x = Math.PI / 2; pl.position.set(ccx + s * 0.07, y + h / 2, z + 0.51); G.add(pl); }
      box(G, cw, 0.03, 0.52, LAC, ccx, y + h, z + 0.25); box(G, cw, 0.03, 0.52, LAC, ccx, y - 0.01, z + 0.25); };
    cupboard(0, 0.42, "bedcupA", "plum"); cupboard(KAM - 0.42, 0.42, "bedcupB", "pine");
    box(G, cw * 0.52, 0.035, 0.36, LAC, cx0 + cw * 0.26, 0.98, z + 0.18); box(G, cw * 0.52, 0.035, 0.36, LAC, cx1 - cw * 0.26, 0.82, z + 0.18);   // the two staggered shelves
    box(G, 0.03, 0.16, 0.03, LAC, ccx, 0.82, z + 0.32);   // the little post (ebizuka) between them
    // on the shelves: a small gold lacquer box and a tea caddy
    { const bx = box(G, 0.26, 0.12, 0.18, GOLD, cx0 + 0.32, 1.015, z + 0.18); void bx; box(G, 0.27, 0.025, 0.19, LAC, cx0 + 0.32, 1.13, z + 0.18);
      const cad = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 16), RLAC); cad.position.set(cx1 - 0.3, 0.92, z + 0.2); G.add(cad); }
  }

  // ---------------------------------------------------------------- the shogun's futon, head to the back wall (cloth, see softgoods.ts)
  { const g = new THREE.Group(); g.position.set(FUTON[0], FL, FUTON[2]); G.add(g); futonSet(g, { lac: LAC, gold: GOLD, seed: 9 }); }

  // ---------------------------------------------------------------- a six-fold gold screen with a pine behind the futon's head
  { const n = 4, pw = 0.5, ph = 1.45, t = P.paint("bedbyobu", Math.round(n * pw * 300), Math.round(ph * 300), P.SCREENS.pine, 53), g = new THREE.Group();
    g.position.set(FUTON[0], FL, FUTON[2] - 1.4); G.add(g); let x = -(n * pw * Math.cos(0.38)) / 2;
    for (let i = 0; i < n; i++) { const a = i % 2 ? -0.38 : 0.38, p = new THREE.Group(); p.position.set(x, 0, 0); p.rotation.y = a; g.add(p);
      const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(1 / n, 1); tt.offset.set(i / n, 0);
      const pl = mesh(new THREE.BoxGeometry(pw, ph, 0.02), [LAC, LAC, LAC, LAC, new THREE.MeshStandardMaterial({ map: tt, roughness: 0.4, metalness: 0.2 }), LAC]); pl.position.set(pw / 2, ph / 2 + 0.03, 0); p.add(pl);
      box(p, pw, 0.03, 0.03, LAC, pw / 2, 0.02, 0); box(p, pw, 0.03, 0.03, LAC, pw / 2, ph + 0.02, 0); box(p, 0.025, ph + 0.04, 0.03, LAC, 0.0125, 0.02, 0); box(p, 0.025, ph + 0.04, 0.03, LAC, pw - 0.0125, 0.02, 0);
      x += pw * Math.cos(0.38); } }

  // ---------------------------------------------------------------- the paper floor lamps: one by the futon, one at the alcove
  const lamps: THREE.PointLight[] = [];
  for (const [lx, lz, lry, k] of [[FUTON[0] + 0.9, FUTON[2] - 0.8, 0.3, 1], [-0.95, BB + 1.15, -0.4, 0.6]] as number[][]) {
    const A = andon(G, lx, lz, lry, night); A.g.position.y = FL; if (A.light) { A.light.intensity = 4 * k; A.light.userData.base = 4 * k; if (k < 1) A.light.castShadow = false; lamps.push(A.light); } }
  anims.push((t) => lamps.forEach((L, i) => (L.intensity = L.userData.base * (1 + 0.06 * Math.sin(t * 9 + i * 2) + 0.03 * Math.sin(t * 23 + i)))));

  // ---------------------------------------------------------------- the sword stand at the futon's head (his reach)
  swordStand(G, FUTON[0] - 0.95, FUTON[2] - 0.8, Math.PI / 2 - 0.25).position.y = FL;

  // ---------------------------------------------------------------- the treasure chest by the gold screens (what the ninjas came for)
  treasureChest(G, -2.2, -1.5, Math.PI / 2 - 0.15, night).position.y = FL;

  // ---------------------------------------------------------------- gold cloud panels on the walls above the lintel
  { const kk = (w: number, h: number, seed: number) => new THREE.MeshStandardMaterial({ map: P.paint("bedkokabe|" + seed, Math.round(w * 240), Math.round(h * 240), P.kokabe, seed), roughness: 0.45, metalness: 0.15 });
    const hh = BH - KAM - 0.32, cx0 = -BW + 1.89, cw = BW - cx0;
    const a1 = new THREE.Mesh(new THREE.PlaneGeometry(cw, hh), kk(cw, hh, 81)); a1.position.set(cx0 + cw / 2, KAM + 0.1 + hh / 2, BB - 0.03); G.add(a1);
    const a2 = new THREE.Mesh(new THREE.PlaneGeometry(1.82, BH - KAM - 0.2), kk(1.82, BH - KAM - 0.2, 82)); a2.position.set(-BW + 0.91, KAM + 0.1 + (BH - KAM - 0.2) / 2, BB + 0.91); G.add(a2); }

  // ---------------------------------------------------------------- a round charcoal brazier with glowing coals and iron tongs
  { const g = new THREE.Group(); g.position.set(1.3, FL, 0.75); G.add(g);
    const pot = mesh(new THREE.LatheGeometry([V(0.0, 0.0), V(0.2, 0.0), V(0.25, 0.06), V(0.27, 0.18), V(0.25, 0.3), V(0.22, 0.33), V(0.2, 0.31), V(0.0, 0.31)], 28),
      new THREE.MeshStandardMaterial({ map: P.paint("hibachi", 512, 128, (c, w, h, rr) => { c.fillStyle = "#2a4a6a"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(230,236,245,0.85)"; c.lineWidth = 5;
        for (let k = 0; k < 6; k++) { const x = k * w / 6 + 20; c.beginPath(); c.moveTo(x, h * 0.75); c.bezierCurveTo(x + 20, h * 0.2, x + 50, h * 0.2, x + 60, h * 0.6); c.stroke(); c.beginPath(); c.arc(x + 40, h * 0.45, 8, 0, 7); c.stroke(); }
        c.fillStyle = "rgba(255,255,255,0.12)"; for (let i = 0; i < 300; i++) c.fillRect(rr() * w, rr() * h, 2, 2); }, 55), roughness: 0.2 })); g.add(pot);
    const ash = mesh(new THREE.CircleGeometry(0.205, 24), new THREE.MeshStandardMaterial({ color: "#b8b2a6", roughness: 1 })); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.28; g.add(ash);
    const coal = new THREE.MeshStandardMaterial({ color: "#2a1a14", emissive: "#ff5a1a", emissiveIntensity: night ? 1.4 : 0.8, roughness: 0.9 });
    for (let k = 0; k < 7; k++) { const c = mesh(new THREE.DodecahedronGeometry(0.035 + r() * 0.015, 0), coal); c.position.set((r() - 0.5) * 0.12, 0.3, (r() - 0.5) * 0.12); c.rotation.set(r() * 3, r() * 3, r() * 3); g.add(c); }
    const IRN = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.4, metalness: 0.7 });
    for (const s of [-1, 1]) { const tg = cyl(g, 0.005, 0.005, 0.38, IRN, 0.08 + s * 0.015, 0.3, 0.05, 5); tg.rotation.set(0.15, 0, -0.55); }
    const kettle = mesh(new THREE.SphereGeometry(0.11, 18, 12), IRN); kettle.scale.y = 0.75; kettle.position.set(-0.04, 0.42, -0.02); g.add(kettle);
    const spout = cyl(g, 0.012, 0.02, 0.08, IRN, 0.1, 0.42, -0.02, 8); spout.rotation.z = -1.0;
    const bail = mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 16, Math.PI), IRN); bail.position.set(-0.04, 0.47, -0.02); g.add(bail);
    const L = new THREE.PointLight("#ff7a30", night ? 0.9 : 0.3, 1.8, 1.6); L.position.set(0, 0.45, 0); g.add(L);
    anims.push((t) => (L.intensity = (night ? 0.9 : 0.3) * (1 + 0.15 * Math.sin(t * 5.3) + 0.08 * Math.sin(t * 13)))); }

  // ---------------------------------------------------------------- a low writing desk by the paper doors: inkstone, brush, letters
  { const g = new THREE.Group(); g.position.set(1.95, FL, -0.85); g.rotation.y = -Math.PI / 2; G.add(g);
    box(g, 0.9, 0.035, 0.38, RLAC, 0, 0.3, 0); for (const s of [-1, 1]) { box(g, 0.04, 0.3, 0.34, RLAC, s * 0.4, 0, 0); box(g, 0.08, 0.025, 0.38, RLAC, s * 0.4, 0, 0); }
    box(g, 0.14, 0.025, 0.22, "#2a2a2e", -0.22, 0.335, 0); box(g, 0.1, 0.01, 0.07, "#0a0a0c", -0.22, 0.36, -0.05);
    const brush = cyl(g, 0.006, 0.006, 0.22, "#a8864a", 0, 0, 0, 6); brush.rotation.set(0, 0.3, Math.PI / 2); brush.position.set(0.0, 0.345, 0.08);
    const tip = mesh(new THREE.ConeGeometry(0.008, 0.035, 6), "#1a1414"); tip.rotation.z = -Math.PI / 2; tip.position.set(0.125, 0.345, 0.08 + 0.035); g.add(tip);
    const letter = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.2), new THREE.MeshStandardMaterial({ map: P.paint("letter", 128, 100, (c, w, h, rr) => { c.fillStyle = "#f4eedc"; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(20,20,24,0.85)"; for (let x = w - 14; x > 10; x -= 14) for (let y = 8; y < h - 10; y += 9) if (rr() < 0.8) c.fillRect(x, y, 5 + rr() * 3, 4 + rr() * 3); }), roughness: 0.9 }));
    letter.rotation.x = -Math.PI / 2; letter.position.set(0.2, 0.32, 0); letter.rotation.z = 0.1; g.add(letter);
    zabuton(g, 0, 0.55, 0.1, "#6a1a2a", 63); }
  zabuton(G, 0.75, 0.9, -0.3, "#2a4a3a", 64).position.y = FL;

  // ---------------------------------------------------------------- a lacquer kimono rack against the gold screens, his outer robe hung on it
  { const g = new THREE.Group(); g.position.set(-2.25, FL, -1.55); g.rotation.y = Math.PI / 2; G.add(g);
    for (const x of [-0.8, 0.8]) { box(g, 0.1, 0.05, 0.4, LAC, x, 0, 0); box(g, 0.05, 1.75, 0.05, LAC, x, 0.04, 0); }
    const top = box(g, 1.9, 0.05, 0.06, LAC, 0, 1.75, 0); void top; for (const s of [-1, 1]) { const tip = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 10), GOLD); tip.rotation.z = Math.PI / 2; tip.position.set(s * 0.98, 1.775, 0); g.add(tip); }
    box(g, 1.6, 0.04, 0.05, LAC, 0, 1.3, 0);
    // the robe: a T shape draped over the bar, sleeves spread, a wave-and-crane pattern on deep red, the crest on the back
    const robeT = P.paint("robe", 512, 384, (c, w, h, rr) => { c.fillStyle = "#8a1622"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(240,200,110,0.55)"; c.lineWidth = 3; for (let y = h * 0.62; y < h; y += 18) for (let x = 0; x < w; x += 36) { c.beginPath(); c.arc(x + ((y / 18) % 2) * 18, y, 16, Math.PI, 0); c.stroke(); }
      for (let k = 0; k < 4; k++) { const x = 60 + k * 120 + rr() * 30, y = 70 + rr() * 140; c.fillStyle = "rgba(250,246,236,0.92)"; c.beginPath(); c.ellipse(x, y, 26, 9, -0.3, 0, 7); c.fill();
        c.beginPath(); c.moveTo(x - 10, y); c.quadraticCurveTo(x - 30, y - 40, x - 60, y - 34); c.quadraticCurveTo(x - 30, y - 20, x - 6, y - 4); c.fill(); c.beginPath(); c.moveTo(x + 4, y); c.quadraticCurveTo(x + 30, y - 46, x + 62, y - 40); c.quadraticCurveTo(x + 30, y - 22, x + 10, y - 4); c.fill();
        c.fillStyle = "#d02a2a"; c.beginPath(); c.arc(x + 24, y - 6, 4, 0, 7); c.fill(); }
      c.strokeStyle = "#e8b64c"; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, h * 0.3, 30, 0, 7); c.stroke(); for (let k = 0; k < 3; k++) { const an = k * 2.094 - 1.57; c.fillStyle = "#e8b64c"; c.beginPath(); c.ellipse(w / 2 + Math.cos(an) * 12, h * 0.3 + Math.sin(an) * 12, 11, 6, an, 0, 7); c.fill(); } }, 57);
    const RM = new THREE.MeshStandardMaterial({ map: robeT, roughness: 0.6, side: THREE.DoubleSide });
    const shape = new THREE.Shape([V(-0.85, 1.74), V(0.85, 1.74), V(0.85, 1.28), V(0.36, 1.26), V(0.34, 0.12), V(-0.34, 0.12), V(-0.36, 1.26), V(-0.85, 1.28)]);
    const rg = new THREE.ShapeGeometry(shape, 8), pp = rg.attributes.position as THREE.BufferAttribute, uv = rg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); uv.setXY(i, (x + 0.85) / 1.7, y / 1.74); pp.setZ(i, 0.04 + 0.025 * Math.sin(x * 9) * (1 - y / 1.74)); }
    rg.computeVertexNormals(); const robe = mesh(rg, RM); robe.position.z = 0.0; g.add(robe);
    const collar = box(g, 0.16, 1.0, 0.012, "#efe6d0", 0, 0.75, 0.065); void collar; }
  return { G, lamps, animate: (t: number) => anims.forEach((f) => f(t)) };
}
const V = (x: number, y: number) => new THREE.Vector2(x, y);
