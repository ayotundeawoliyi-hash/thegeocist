// THE NINJA SHORT · the castle front, second pass of detail (things that move and things that age):
// a real gable gate roof laid with rows of round tiles, a heavy ridge with gold shachihoko, rafter ends and round tile
// ends under every wall cap, weathered plaster (rain streaks, grime at the foot, cracks, patched spots), fire baskets
// (kagaribi) on iron tripods with live flames and rising embers, ground mist drifting across the court, fireflies,
// clipped bushes and grass along the wall foot, pines leaning over the wall, and a far town of lamp-lit roofs.
import * as THREE from "three";
import { box, cyl, mesh, rng } from "../barings/real";
import * as P from "./paint";
import { pineTree, bush } from "./foliage";

/** weathered white plaster: vertical rain streaks from the cap, a grey-brown grime band at the foot, hair cracks, patches */
export function plasterMat(len: number, h: number, seed = 1) {
  const t = P.paint("plasterW" + seed, 1024, 512, (g, w, hh, r) => {
    g.fillStyle = "#ece6d8"; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,110,96" : "255,255,250"},${0.03 + r() * 0.05})`; g.fillRect(r() * w, r() * hh, 2 + r() * 6, 2 + r() * 6); }
    for (let i = 0; i < 70; i++) {   // rain streaks running down from the cap
      const x = r() * w, L = hh * (0.15 + r() * 0.55), gr = g.createLinearGradient(0, 0, 0, L);
      gr.addColorStop(0, `rgba(80,78,70,${0.18 + r() * 0.2})`); gr.addColorStop(1, "rgba(80,78,70,0)"); g.fillStyle = gr; g.fillRect(x, 0, 3 + r() * 10, L);
    }
    const gb = g.createLinearGradient(0, hh * 0.62, 0, hh); gb.addColorStop(0, "rgba(90,84,70,0)"); gb.addColorStop(1, "rgba(90,84,70,0.55)"); g.fillStyle = gb; g.fillRect(0, 0, w, hh);   // grime at the foot
    for (let i = 0; i < 26; i++) {   // plaster patches, a little whiter, with a soft edge
      const x = r() * w, y = hh * (0.2 + r() * 0.6), rw = 20 + r() * 60, rh = 14 + r() * 30;
      g.filter = "blur(6px)"; g.fillStyle = "rgba(255,253,246,0.22)"; g.beginPath(); g.ellipse(x, y, rw, rh, r(), 0, 7); g.fill(); g.filter = "none";
    }
    g.strokeStyle = "rgba(90,84,74,0.3)"; g.lineWidth = 0.9;   // hair cracks
    for (let i = 0; i < 7; i++) { let x = r() * w, y = r() * hh; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 30; y += 6 + r() * 14; g.lineTo(x, y); } g.stroke(); }
  }, seed);
  const m = t.clone(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(len / 9, 1); m.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: m, roughness: 0.95 });
}

/** instanced boxes / cylinders laid from a list of matrices */
export function inst(G: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], cast = true) {
  const im = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m));
  im.castShadow = cast; im.receiveShadow = true; G.add(im); return im;
}
export const M4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));

/** a flame painted on a canvas: a soft teardrop, white-hot core, orange body, red tips */
function flameTex() {
  return P.paint("flame", 128, 256, (g, w, h) => {
    const body = (col: string, s: number) => { g.fillStyle = col; g.beginPath(); g.moveTo(w / 2, h * (0.05 + (1 - s) * 0.5));
      g.bezierCurveTo(w * (0.5 + 0.42 * s), h * 0.55, w * (0.5 + 0.4 * s), h * 0.95, w / 2, h * 0.97);
      g.bezierCurveTo(w * (0.5 - 0.4 * s), h * 0.95, w * (0.5 - 0.42 * s), h * 0.55, w / 2, h * (0.05 + (1 - s) * 0.5)); g.fill(); };
    g.filter = "blur(4px)"; body("rgba(255,70,20,0.75)", 1); body("rgba(255,150,40,0.9)", 0.78); body("rgba(255,225,120,1)", 0.52); body("rgba(255,255,235,1)", 0.3);
  });
}
function softTex(key: string, col: string) {
  return P.paint(key, 64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}

export function castleMore(G: THREE.Group, night: boolean, o: { GW: number; WALL_H: number; tile: (sx: number, sy: number) => THREE.Material; wood: THREE.Material }) {
  const { GW, WALL_H, wood } = o, r = rng(303), anims: ((t: number) => void)[] = [];
  const tileMat = new THREE.MeshStandardMaterial({ color: night ? "#46586a" : "#555c6c", roughness: 0.45, metalness: 0.2 });
  const darkWood = new THREE.MeshStandardMaterial({ color: "#3a281e", roughness: 0.8 }), iron = new THREE.MeshStandardMaterial({ color: "#26262c", roughness: 0.5, metalness: 0.6 });
  const GOLD = new THREE.MeshStandardMaterial({ color: "#e8b64c", roughness: 0.3, metalness: 0.6, emissive: night ? "#3a2400" : "#000", emissiveIntensity: 0.6 });

  // ---- the gate roof: a gable roof over the gatehouse, laid with rows of round tiles, a heavy ridge, gold fish
  { const W = 2 * GW + 4.0, z0 = 1.6, z1 = -0.6, y0 = 6.45, y1 = 8.0, z2 = -2.8;
    const roofG = new THREE.Group(); G.add(roofG);
    const slope = (za: number, zb: number) => { const L = Math.hypot(zb - za, y1 - y0), ang = Math.atan2(y1 - y0, za - zb);
      const base = mesh(new THREE.BoxGeometry(W, 0.08, L), "#2a2d3a"); base.position.set(0, (y0 + y1) / 2, (za + zb) / 2); base.rotation.x = za > zb ? ang : -ang; roofG.add(base);
      // the underside seen from the ground: warm plank boards with close rafters (taruki), not a black slab
      const sof = mesh(new THREE.BoxGeometry(W - 0.04, 0.03, L), wood); sof.position.y = -0.06; base.add(sof);
      const tk: THREE.Matrix4[] = []; for (let x = -W / 2 + 0.15; x < W / 2; x += 0.3) tk.push(M4(x, -0.12, 0));
      inst(base, new THREE.BoxGeometry(0.07, 0.09, L), darkWood, tk);
      const fas = mesh(new THREE.BoxGeometry(W, 0.16, 0.05), new THREE.MeshStandardMaterial({ color: "#efe6d2", roughness: 0.7 })); fas.position.set(0, -0.02, za > zb ? L / 2 : -L / 2); base.add(fas);   // a pale fascia board at the eave
      const mats: THREE.Matrix4[] = [];   // round tile rows running down the slope
      for (let x = -W / 2 + 0.11; x < W / 2; x += 0.22) mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (y0 + y1) / 2 + 0.06 * Math.cos(ang), (za + zb) / 2 + (za > zb ? 0.06 : -0.06) * Math.sin(ang)),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + (za > zb ? ang : -ang), 0, 0)), new THREE.Vector3(1, L, 1)));
      inst(roofG, new THREE.CylinderGeometry(0.075, 0.075, 1, 8, 1, false, Math.PI / 2, Math.PI), tileMat, mats);
      const ends: THREE.Matrix4[] = [];   // round tile ends along the eave
      for (let x = -W / 2 + 0.11; x < W / 2; x += 0.22) ends.push(M4(x, y0 - 0.02, za + (za > zb ? 0.02 : -0.02), Math.PI / 2, 0, 0));
      inst(roofG, new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), new THREE.MeshStandardMaterial({ color: night ? "#5a6078" : "#6a7080", roughness: 0.4, metalness: 0.3 }), ends);
      const raf: THREE.Matrix4[] = [];     // rafter ends under the eave
      for (let x = -W / 2 + 0.2; x < W / 2; x += 0.34) raf.push(M4(x, y0 - 0.16, za + (za > zb ? -0.2 : 0.2)));
      inst(roofG, new THREE.BoxGeometry(0.09, 0.1, 0.9), darkWood, raf);
    };
    slope(z0, z1); slope(z2, z1);
    // the ridge (munagawara): a dark core, four stacked rows of flat noshi tiles stepping in (each row a thin lit line),
    // a round cap tile on top, and tall demon tiles (onigawara) at both ends that sweep up, the gold fish on them
    const noshi = new THREE.MeshStandardMaterial({ color: night ? "#5a6a80" : "#646c7c", roughness: 0.4, metalness: 0.25 });
    box(roofG, W + 0.1, 0.2, 0.56, "#23262f", 0, y1 - 0.08, z1);
    box(roofG, W - 0.1, 0.36, 0.3, "#1c1f27", 0, y1 + 0.1, z1);
    for (let i = 0; i < 4; i++) box(roofG, W - 0.04 - i * 0.04, 0.065, 0.48 - i * 0.05, noshi, 0, y1 + 0.12 + i * 0.085, z1);
    const cap = mesh(new THREE.CylinderGeometry(0.12, 0.12, W - 0.2, 14), tileMat); cap.rotation.z = Math.PI / 2; cap.position.set(0, y1 + 0.5, z1); roofG.add(cap);
    const capR: THREE.Matrix4[] = []; for (let x = -W / 2 + 0.3; x < W / 2 - 0.2; x += 0.34) capR.push(M4(x, y1 + 0.5, z1, 0, 0, Math.PI / 2));
    inst(roofG, new THREE.TorusGeometry(0.125, 0.012, 6, 16), noshi, capR.map((m) => m.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))));
    // the roof line along each slope: barge boards (hafu) and a row of round tiles along the verge, so the gable ends
    // don't show a flat cut
    const yAt = (z: number) => z >= z1 ? y0 + (y1 - y0) * (z0 - z) / (z0 - z1) : y0 + (y1 - y0) * (z - z2) / (z1 - z2);
    for (const s of [-1, 1]) {
      // gable: plaster triangle tucked under the roof line, dark timber frame, a hanging gegyo board at the apex
      // (rotating the shape by +90° flips z, so on the +x side the outline is drawn with -z; that flip was the old bug
      // that pushed the triangle out through the tiles)
      const sh = new THREE.Shape(), zA = z0 - 0.5, zB = z2 + 0.5, F = (z: number) => (s > 0 ? -z : z);
      sh.moveTo(F(zA), yAt(zA) - 0.14); sh.lineTo(F(z1), y1 - 0.14); sh.lineTo(F(zB), yAt(zB) - 0.14); sh.lineTo(F(zB), y0 - 0.25); sh.lineTo(F(zA), y0 - 0.25); sh.closePath();
      const gm = mesh(new THREE.ShapeGeometry(sh), plasterMat(3, 2, 4)); gm.rotation.y = s * Math.PI / 2; gm.position.x = s * (W / 2 - 0.35); gm.position.z = 0; roofG.add(gm);
      for (const [za, zb] of [[z0 + 0.05, z1], [z2 - 0.05, z1]]) { const L = Math.hypot(zb - za, yAt(zb) - yAt(za)), mid = (za + zb) / 2;
        const hb = mesh(new THREE.BoxGeometry(0.07, 0.26, L), darkWood); hb.position.set(s * (W / 2 + 0.02), yAt(mid) - 0.04, mid); hb.rotation.x = Math.atan2(yAt(zb) - yAt(za), za - zb) * (za > zb ? 1 : -1); roofG.add(hb);
        const vt = mesh(new THREE.CylinderGeometry(0.09, 0.09, L, 10), noshi); vt.position.set(s * (W / 2 - 0.06), yAt(mid) + 0.12, mid); vt.rotation.x = Math.PI / 2 + hb.rotation.x; roofG.add(vt); }
      const gg = new THREE.Shape(); gg.moveTo(-0.22, 0); gg.quadraticCurveTo(0, 0.12, 0.22, 0); gg.lineTo(0.16, -0.32); gg.quadraticCurveTo(0, -0.42, -0.16, -0.32); gg.closePath();
      const gge = mesh(new THREE.ExtrudeGeometry(gg, { depth: 0.05, bevelEnabled: false }), darkWood); gge.rotation.y = s * Math.PI / 2; gge.position.set(s * (W / 2 + 0.06), y1 - 0.12, z1); roofG.add(gge);
      // onigawara: a tall plate with a rounded, curling top, framed by a raised rim, and a round boss
      const og = new THREE.Shape(); og.moveTo(-0.36, 0); og.lineTo(-0.36, 0.5); og.bezierCurveTo(-0.36, 0.86, -0.12, 0.98, 0, 0.84); og.bezierCurveTo(0.12, 0.98, 0.36, 0.86, 0.36, 0.5); og.lineTo(0.36, 0); og.closePath();
      const ogm = mesh(new THREE.ExtrudeGeometry(og, { depth: 0.12, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 16 }), tileMat);
      ogm.rotation.y = s * Math.PI / 2; ogm.position.set(s * (W / 2 - 0.08), y1 - 0.1, z1); roofG.add(ogm);
      const boss = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.06, 18), noshi); boss.rotation.z = Math.PI / 2; boss.position.set(s * (W / 2 + 0.07), y1 + 0.32, z1); roofG.add(boss);
      // the sweep: the ridge ends lift a little toward the demon tiles
      const sw = mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.7, 12), tileMat); sw.rotation.z = Math.PI / 2 - s * 0.35; sw.position.set(s * (W / 2 - 0.42), y1 + 0.58, z1); roofG.add(sw);
      const fish = new THREE.Group(); fish.position.set(s * (W / 2 - 0.15), y1 + 0.72, z1); fish.scale.setScalar(0.55); roofG.add(fish);
      const body = mesh(new THREE.SphereGeometry(0.22, 12, 10), GOLD); body.scale.set(1, 1.6, 0.8); body.position.y = 0.32; fish.add(body);
      const tail = mesh(new THREE.ConeGeometry(0.2, 0.5, 6), GOLD); tail.position.set(-s * 0.18, 0.72, 0); tail.rotation.z = s * 0.9; fish.add(tail);
    }
    for (const x of [-1.8, 1.8]) box(roofG, 0.24, 0.16, 4.6, darkWood, x * (W / 4.2), y0 - 0.28, -0.6);   // beams under the eaves
  }

  // ---- along both wall runs: rafter ends and round tile ends under the cap, grass and bushes at the foot
  { const raf: THREE.Matrix4[] = [], ends: THREE.Matrix4[] = [], tufts: THREE.Matrix4[] = [];
    for (const s of [-1, 1]) for (let x = s * (GW + 0.8); Math.abs(x) < 46; x += s * 0.32) {
      for (const k of [-1, 1]) { raf.push(M4(x, WALL_H - 0.02, k * 0.5)); ends.push(M4(x, WALL_H + 0.0, k * 0.62, Math.PI / 2, 0, 0)); }
      if (r() < 0.7) tufts.push(M4(x + (r() - 0.5) * 0.3, 0, 1.0 + r() * 0.35, 0, r() * 6, (r() - 0.5) * 0.4, 0.6 + r() * 0.7));
    }
    inst(G, new THREE.BoxGeometry(0.07, 0.08, 0.24), darkWood, raf, false);
    inst(G, new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10), new THREE.MeshStandardMaterial({ color: night ? "#5a6078" : "#6a7080", roughness: 0.4, metalness: 0.3 }), ends, false);
    const tg = new THREE.ConeGeometry(0.05, 0.36, 4); tg.translate(0, 0.18, 0);
    inst(G, tg, new THREE.MeshStandardMaterial({ color: night ? "#355a3a" : "#4f8a3c", roughness: 1 }), tufts, false);
    let bs = 1; for (const x of [-4.2, 4.0, -7.8, 7.4, -12.5, 12.2, -17, 16.6]) for (const dx of [-0.5, 0.45]) bush(G, x + dx, 1.4 + (bs % 2) * 0.15, 0.5 + ((bs * 7) % 5) * 0.06, 900 + bs++, { night });
    // stepping stones and gravel edge along the foot of the wall
    const pebbles: THREE.Matrix4[] = [];
    for (let i = 0; i < 900; i++) { const x = (r() - 0.5) * 60; if (Math.abs(x) < GW + 0.6) continue; pebbles.push(M4(x, 0.01, 0.75 + r() * 0.7, 0, r() * 6, 0, 0.6 + r() * 0.9)); }
    inst(G, new THREE.DodecahedronGeometry(0.04), new THREE.MeshStandardMaterial({ color: "#9a958c", roughness: 1 }), pebbles, false);
  }

  // ---- pines behind the wall whose branches lean out over the cap
  for (const [x, h, lean] of [[-5.2, 6.6, 0.25], [5.6, 6.2, -0.3], [-11, 7, 0.2], [10.6, 6.8, -0.2], [-16, 6.4, 0.3]] as number[][])
    anims.push(pineTree(G, x, -1.8, h, Math.round(x * 31 + 500), { night, lean, reach: 1.5 }));

  // ---- fire baskets either side of the gate: iron tripods, a basket of split wood, a live flame, embers rising
  const fT = flameTex(), emberT = softTex("ember", "rgba(255,190,90,1)");
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * (GW + 1.3), 0, 1.7); G.add(g);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2, leg = cyl(g, 0.025, 0.025, 1.6, iron, Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28, 6); leg.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18); }
    const bk = mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.32, 10, 1, true), new THREE.MeshStandardMaterial({ color: "#22222a", roughness: 0.6, metalness: 0.6, wireframe: false, side: THREE.DoubleSide })); bk.position.y = 1.62; g.add(bk);
    for (let k = 0; k < 6; k++) { const lg = cyl(g, 0.04, 0.05, 0.5, "#5a3a26", (r() - 0.5) * 0.2, 1.55, (r() - 0.5) * 0.2, 6); lg.rotation.set((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2); }
    if (!night) continue;
    const flames: THREE.Sprite[] = [];
    for (let k = 0; k < 4; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fT, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, opacity: 0.9 })); sp.position.set((k - 1.5) * 0.09, 1.95, 0); g.add(sp); flames.push(sp); }
    const L = new THREE.PointLight("#ffb050", 6, 6, 1.5); L.position.set(0, 2.1, 0.2); L.castShadow = false; g.add(L);
    const N = 26, eg = new THREE.BufferGeometry(), ep = new Float32Array(N * 3); eg.setAttribute("position", new THREE.BufferAttribute(ep, 3));
    const em = new THREE.Points(eg, new THREE.PointsMaterial({ map: emberT, size: 0.06, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: "#ffb060" })); g.add(em);
    const seeds = Array.from({ length: N }, () => [r(), r(), r()]);
    anims.push((t) => {
      flames.forEach((sp, k) => { const f = 1 + 0.18 * Math.sin(t * 11 + k * 2.1) + 0.12 * Math.sin(t * 23 + k); sp.scale.set(0.42 * (2 - f) * 0.9, 0.85 * f, 1); sp.position.y = 1.62 + 0.42 * f; sp.position.x = (k - 1.5) * 0.09 + 0.03 * Math.sin(t * 7 + k); });
      L.intensity = 6 * (1 + 0.15 * Math.sin(t * 13 + s) + 0.08 * Math.sin(t * 31));
      for (let i = 0; i < N; i++) { const [a, b, c] = seeds[i], u = (t * (0.35 + 0.3 * a) + b) % 1;
        ep[i * 3] = (c - 0.5) * 0.3 + 0.12 * Math.sin(t * 2 + i) * u; ep[i * 3 + 1] = 1.9 + u * 2.2; ep[i * 3 + 2] = (a - 0.5) * 0.3 + 0.1 * u; }
      eg.attributes.position.needsUpdate = true; (em.material as THREE.PointsMaterial).opacity = 0.9;
    });
  }

  // ---- ground mist drifting across the court, fireflies over the bushes (night)
  { const mT = P.paint("mist", 512, 128, (g, w, h, rr) => { for (let i = 0; i < 60; i++) { const x = rr() * w, y = h * (0.4 + rr() * 0.3), rad = 20 + rr() * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, "rgba(255,255,255,0.16)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (x < rad) { g.fillStyle = gr; } } }, 9);
    for (let k = 0; k < (night ? 4 : 0); k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.9), new THREE.MeshBasicMaterial({ map: mT, transparent: true, depthWrite: false, opacity: night ? 0.28 : 0.14, color: night ? "#a8d8ff" : "#ffffff", fog: false }));
      m.position.set(0, 0.32, 3.5 + k * 3.4); m.userData.noPaint = true; G.add(m); const sp = 0.25 + k * 0.08, x0 = r() * 10;
      anims.push((t) => { m.position.x = ((x0 - t * sp) % 10) + (k % 2 ? 2 : -2); }); }
    if (night) { const N = 40, fg = new THREE.BufferGeometry(), fp = new Float32Array(N * 3); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
      const fm = new THREE.PointsMaterial({ map: softTex("firefly", "rgba(210,255,140,1)"), size: 0.09, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: "#d8ff90" });
      const pts = new THREE.Points(fg, fm); G.add(pts); const sd = Array.from({ length: N }, () => [(r() - 0.5) * 30, 0.4 + r() * 1.6, 1.2 + r() * 8, r() * 6]);
      anims.push((t) => { for (let i = 0; i < N; i++) { const [x, y, z, p] = sd[i]; fp[i * 3] = x + 0.4 * Math.sin(t * 0.7 + p); fp[i * 3 + 1] = y + 0.25 * Math.sin(t * 1.1 + p * 2); fp[i * 3 + 2] = z + 0.3 * Math.cos(t * 0.6 + p); }
        fg.attributes.position.needsUpdate = true; fm.opacity = 0.6 + 0.4 * Math.sin(t * 3); });
    }
  }

  // ---- a far town below the castle hill: rows of dark roofs with warm lamp windows (seen from the roof)
  { const roofs: THREE.Matrix4[] = [], lit: THREE.Matrix4[] = [];
    for (let i = 0; i < 260; i++) { const a = -Math.PI * 0.95 + r() * Math.PI * 0.9, d = 70 + r() * 90, x = Math.cos(a) * d, z = Math.sin(a) * d + 30;
      if (z > -40) continue; const s = 1.5 + r() * 2;
      roofs.push(M4(x, s * 0.5 - 1.5, z, 0, r() * 3, 0, s));
      if (night && r() < 0.55) lit.push(M4(x + s * 0.3, s * 0.3 - 1.2, z + s * 0.55, 0, 0, 0, s * 0.35)); }
    inst(G, new THREE.ConeGeometry(0.75, 0.7, 4), new THREE.MeshStandardMaterial({ color: night ? "#232638" : "#4a4c58", roughness: 0.9 }), roofs, false);
    if (lit.length) inst(G, new THREE.BoxGeometry(0.5, 0.35, 0.05), new THREE.MeshStandardMaterial({ color: "#ffcf80", emissive: "#ffa040", emissiveIntensity: 2.2 }), lit, false);
  }
  return (t: number) => anims.forEach((f) => f(t));
}
