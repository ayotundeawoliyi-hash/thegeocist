// THE NINJA SHORT · the shogun's hall: a Japanese palace audience hall of the Edo period, built in the kit's toy 3D look
// with every surface painted by code (paint.ts). World metres, y up; the hall runs along -z:
//   entrance wall z = F | hall floor (tatami) | dais edge z = D (the dais is DAIS m higher) | the great pine wall z = B.
//   -x side: gold sliding screens (fusuma) under carved transoms;  +x side: paper sliding doors (shoji) that let the sun
//   (or the moon) in, so the paper glows and the lattice throws its shadow on the mats.
//   Above: a painted coffered ceiling with a cove, hanging gilt lanterns. Floor lanterns, candle stands at the dais,
//   the shogun's seat (a raised mat, a red cushion, an armrest), a sword stand and a suit of red-laced armour.
// shogunHall({ night }) -> { G, ink (outline this group), lamps, animate(t) }.  SEAT: where the shogun sits.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, cyl, mesh, rng, tex } from "../barings/real";
import { paintedWood } from "../steamboat/kit/painted_wood";
import * as P from "./paint";

export const HW = 5.46, F = 5.48, D = -10.9, B = -15.45, DAIS = 0.36, KAMOI = 2.3, NAGESHI = 2.52, COVE = 3.85, CEIL = 4.5, CW = 4.55;
export const SEAT: [number, number, number] = [0, DAIS + 0.52, -13.3];
/** posts along the side walls: hall bays of two mats (3.64 m), the dais in two */
const POSTS_HALL = [F, F - 3.64, F - 7.28, F - 10.92, F - 14.56, D], POSTS_DAIS = [D, (D + B) / 2, B];

type Lamp = { light: THREE.PointLight; base: number; phase: number; glow?: THREE.Sprite; gbase?: number; paper?: THREE.MeshStandardMaterial };

export function shogunHall(o: { night?: boolean; breach?: number } = {}) {
  const night = !!o.night, G = new THREE.Group(), ink = new THREE.Group(); G.add(ink);
  const r = rng(11), lamps: Lamp[] = [];
  const hinoki = paintedWood({ base: "#c99a5e", width: 0.24, metres: 1.92, vertical: true, grain: 1.3, variation: 0.05, edge: 0.08, seed: 3, rough: 0.6 });
  const beam = paintedWood({ base: "#bd8d52", width: 0.18, metres: 1.8, grain: 1.3, variation: 0.05, seed: 5, rough: 0.6 });
  const LAC = new THREE.MeshStandardMaterial({ color: "#1c1113", roughness: 0.22 });
  const GOLD = new THREE.MeshStandardMaterial({ color: "#e8b64c", roughness: 0.32, metalness: 0.45 });
  const RED = new THREE.MeshStandardMaterial({ color: "#b8202b", roughness: 0.5 });
  const GLOW = P.paint("glow", 128, 128, P.glow), FLAME = P.paint("flame", 64, 128, P.flame);
  const BOSS = new THREE.MeshStandardMaterial({ map: P.paint("boss", 128, 128, P.boss), alphaTest: 0.5, roughness: 0.35, metalness: 0.3 });

  // ---------------------------------------------------------------- floor: tatami on the hall and on the dais
  const mats = (x0: number, x1: number, z0: number, z1: number, y: number, edge: "navy" | "white") => {
    const T = tex(`tatami|${edge}`, 256, 512, (g, w, h, rr) => P.tatami(g, w, h, rr, edge), P.tatamiHeight, 1.3, edge === "navy" ? 4 : 9);
    const m = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.8 });
    const cells: [number, number, number][] = [], cols = Math.round((x1 - x0) / 0.91);
    for (let c = 0; c < cols; c++) { let z = z1, L = c % 2 ? 0.91 : 1.82; while (z > z0 + 1e-3) { const l = Math.min(L, z - z0); cells.push([x0 + 0.455 + c * 0.91, z - l / 2, l]); z -= l; L = 1.82; } }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, cells.length), M4 = new THREE.Matrix4(), col = new THREE.Color(), rr = rng(edge === "navy" ? 5 : 6);
    cells.forEach(([x, z, l], i) => { M4.compose(new THREE.Vector3(x, y + 0.03, z), new THREE.Quaternion(), new THREE.Vector3(0.906, 0.06, l - 0.006)); im.setMatrixAt(i, M4);
      const k = 0.92 + rr() * 0.12; im.setColorAt(i, col.setRGB(k, k, k * (0.96 + rr() * 0.04))); });
    im.receiveShadow = true; im.castShadow = true; G.add(im);
  };
  box(G, 2 * HW + 0.6, 0.02, F - B + 0.6, "#3a2414", 0, -0.02, (F + B) / 2, 0, false);
  // the hall floor: dark polished boards, a long indigo runner up the middle to wide steps at the dais
  box(G, 2 * HW, 0.06, F - D, paintedWood({ base: "#4c3129", width: 0.3, metres: 2.4, grain: 1, variation: 0.06, seed: 8, rough: 0.35 }), 0, 0, (F + D) / 2, 0, false);
  { const len = F - D - 0.75, rt = P.paint("runner", 256, 1024, (g, w, h) => { g.fillStyle = "#5a3018"; g.fillRect(0, 0, w, h); g.fillStyle = "#d9a640"; g.fillRect(14, 0, w - 28, h); g.fillStyle = "#8a1c22"; g.fillRect(30, 0, w - 60, h);
      g.strokeStyle = "#d9a640"; for (const y of [h * 0.25, h * 0.75]) { g.lineWidth = 6; g.beginPath(); g.arc(w / 2, y, 62, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(w / 2, y, 48, 0, 7); g.stroke(); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; g.fillStyle = "#d9a640"; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 22, y + Math.sin(a) * 22, 13, 0, 7); g.fill(); } }
      g.fillStyle = "#e8b64c"; for (let y = 0; y < h; y += 128) { g.beginPath(); g.arc(w / 2, y, 9, 0, 7); g.fill(); } });
    const t = rt.clone(); t.repeat.set(1, len / 9.6); t.needsUpdate = true;
    const rn = new THREE.Mesh(new THREE.PlaneGeometry(2.4, len), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); rn.rotation.x = -Math.PI / 2; rn.position.set(0, 0.066, F - len / 2); rn.receiveShadow = true; G.add(rn);
    box(ink, 3.2, 0.12, 0.8, "#d8d2c6", 0, 0.06, D + 0.44, 0.01); box(ink, 3.2, 0.24, 0.4, "#d8d2c6", 0, 0.06, D + 0.26, 0.01);
    box(G, 2.4, 0.01, 0.82, "#e0b83a", 0, 0.18, D + 0.44); box(G, 2.4, 0.01, 0.42, "#e0b83a", 0, 0.3, D + 0.26);
    // pairs of thick red-lacquer pillars with gold bands on stone bases, each with a tall crest banner
    const redL = new THREE.MeshStandardMaterial({ color: "#b32a26", roughness: 0.35 }), bt = P.paint("banner", 128, 400, (g, w, h) => { g.fillStyle = "#e6c23c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b8302a"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      for (const y of [h * 0.3, h * 0.7]) { g.fillStyle = "#b8302a"; for (let k = 0; k < 3; k++) { const a = k * 2.094; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 16, y + Math.sin(a) * 16, 13, 0, 7); g.fill(); } g.lineWidth = 5; g.beginPath(); g.arc(w / 2, y, 38, 0, 7); g.stroke(); }
      g.font = "bold 13px Georgia, serif"; g.textAlign = "center"; g.fillStyle = "rgba(184,48,42,0.45)"; g.fillText("@TheGeocist", w / 2, h - 18); });   // the channel mark at the hem, faint
    const bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8, side: THREE.DoubleSide });
    for (const z of [3.6, -0.6, -4.6, -8.6]) for (const sx of [-1, 1]) { const x = sx * 2.75;
      cyl(ink, 0.3, 0.3, CEIL, redL, x, 0, z, 28); cyl(ink, 0.42, 0.48, 0.28, "#d8d2c6", x, 0.06, z, 28);
      cyl(ink, 0.33, 0.33, 0.22, GOLD, x, 0.34, z, 28); cyl(ink, 0.33, 0.33, 0.25, GOLD, x, COVE - 0.2, z, 28);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 2.3), bm); b.position.set(x - sx * 0.75, 3.0, z + 0.05); b.receiveShadow = true; G.add(b);
      box(G, 0.85, 0.05, 0.05, GOLD, x - sx * 0.75, 4.15, z + 0.05); } }
  box(G, 2 * HW, DAIS - 0.06, D - B, beam, 0, 0, (D + B) / 2);
  mats(-HW, HW, B, D, DAIS - 0.06, "white");
  // the dais edge: a black lacquer beam with gold caps and fittings
  box(ink, 2 * HW, DAIS + 0.005, 0.13, LAC, 0, 0, D, 0.012);
  for (const sx of [-1, 1]) box(ink, 0.12, DAIS + 0.015, 0.15, GOLD, sx * (HW - 0.06), 0, D, 0.01);
  for (let x = -HW + 0.91; x < HW - 0.5; x += 1.82) box(G, 0.1, 0.12, 0.02, GOLD, x, DAIS - 0.18, D + 0.07, 0.005);

  // ---------------------------------------------------------------- side walls
  const paintMat = (key: string, kind: keyof typeof P.SCREENS, len: number, hgt: number, seed: number) => {
    const ppm = 280, t = P.paint(key, Math.round(len * ppm), Math.round(hgt * ppm), P.SCREENS[kind], seed);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.12 });
  };
  const ranmaMat = (seed: number, w = 1024, h = 330) => { const T = tex(`ranma|${seed}|${w}`, w, h, (g, ww, hh, rr) => P.ranma(g, ww, hh, rr, false), (g, ww, hh, rr) => P.ranma(g, ww, hh, rr, true), 3, seed);
    return new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normal, roughness: 0.55 }); };
  const kokabeMat = (seed: number, len: number, hgt: number) => new THREE.MeshStandardMaterial({ map: P.paint(`kokabe|${seed}`, Math.round(len * 260), Math.round(hgt * 260), P.kokabe, seed), roughness: 0.45, metalness: 0.12 });
  const paperT = P.paint("paper", 256, 512, P.paper);
  const paperMat = new THREE.MeshStandardMaterial({ map: paperT, emissive: night ? "#5aa8f0" : "#fff1d8", emissiveMap: paperT, emissiveIntensity: night ? 0.85 : 1.0, roughness: 0.9 });
  /** a run of wall along one side between z0 and z1 (z0 > z1) on the floor at y0: posts, screens or paper doors, rails, transom */
  const wallRun = (side: -1 | 1, posts: number[], y0: number, kinds: (keyof typeof P.SCREENS)[], seed: number) => {
    const xw = side * HW, ry = side < 0 ? Math.PI / 2 : -Math.PI / 2, inward = -side;
    const shojiGeo: THREE.BufferGeometry[] = [];
    for (let b = 0; b < posts.length - 1; b++) {
      const za = posts[b], zb = posts[b + 1], len = za - zb, mid = (za + zb) / 2, n = Math.max(1, Math.round(len / 0.91)), pw = len / n, hgt = KAMOI - y0;
      if (side < 0) {   // gold screens: one painting across the bay, lacquer frames, round pulls
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(len, hgt), paintMat(`scr|${seed}|${b}`, kinds[b % kinds.length], len, hgt, seed * 10 + b));
        pl.position.set(xw + inward * 0.03, y0 + hgt / 2, mid); pl.rotation.y = ry; pl.receiveShadow = true; G.add(pl);
        for (let k = 0; k <= n; k++) box(G, 0.03, hgt, 0.035, LAC, xw + inward * 0.045, y0, za - k * pw);
        for (const yy of [y0, KAMOI - 0.035]) box(G, 0.03, 0.035, len, LAC, xw + inward * 0.045, yy, mid);
        for (let k = 0; k < n; k++) { const hk = mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 20), GOLD); hk.rotation.z = Math.PI / 2; hk.position.set(xw + inward * 0.05, y0 + 0.85, za - k * pw - (k % 2 ? pw - 0.11 : 0.11)); G.add(hk);
          const hi = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 20), LAC); hi.rotation.z = Math.PI / 2; hi.position.copy(hk.position); hi.position.x += inward * 0.002; G.add(hi); }
      } else {          // paper doors: paper glows (no shadow), the wooden frame and lattice cast the sun's lattice on the mats
        for (let k = 0; k < n; k++) { const zc = za - (k + 0.5) * pw, ph = hgt - 0.06 - 0.36;
          const hole = o.breach !== undefined && y0 === 0 && Math.abs(zc - o.breach) < pw / 2;   // hall_props puts a breakable panel here
          if (hole) { const add = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); shojiGeo.push(g); };
            for (const s of [-1, 1]) add(0.04, hgt, 0.045, xw - 0.02, y0, zc + s * (pw / 2 - 0.0225)); add(0.04, 0.045, pw, xw - 0.02, KAMOI - 0.045, zc); continue; }
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.06, ph), paperMat); pl.position.set(xw - 0.015, y0 + 0.36 + ph / 2 + 0.03, zc); pl.rotation.y = ry; pl.castShadow = false; pl.receiveShadow = false; G.add(pl);
          const add = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); shojiGeo.push(g); };
          for (const s of [-1, 1]) add(0.04, hgt, 0.045, xw - 0.02, y0, zc + s * (pw / 2 - 0.0225));
          add(0.04, 0.045, pw, xw - 0.02, KAMOI - 0.045, zc); add(0.05, 0.36, pw - 0.04, xw - 0.025, y0, zc);   // top rail; the wooden kick panel
          for (let i = 1; i < 4; i++) add(0.025, ph, 0.014, xw - 0.02, y0 + 0.36, zc - pw / 2 + (pw * i) / 4);
          for (let i = 1; i < 9; i++) add(0.025, 0.014, pw - 0.04, xw - 0.02, y0 + 0.36 + (ph * i) / 9, zc);
        }
      }
      // rails, the long beam (nageshi) and a carved transom above
      box(ink, 0.12, 0.08, len, beam, xw + inward * 0.06, KAMOI, mid);
      box(ink, 0.15, 0.16, len, beam, xw + inward * 0.075, NAGESHI, mid);
      const rh = COVE - NAGESHI - 0.16, rm = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.2, rh), kokabeMat(seed * 7 + b, len - 0.2, rh));
      rm.position.set(xw + inward * 0.02, NAGESHI + 0.16 + rh / 2, mid); rm.rotation.y = ry; rm.receiveShadow = true; G.add(rm);
      box(G, 0.3, COVE + 0.3 - KAMOI, len, "#2a1a10", xw + side * 0.15, KAMOI, mid);   // the wall behind the rails and transom (keeps the sun out)
    }
    if (shojiGeo.length) { const sm = mesh(mergeGeometries(shojiGeo), hinoki); G.add(sm); }
    for (const z of posts) { if (y0 > 0 && z === D) continue; box(ink, 0.22, COVE - y0, 0.22, hinoki, xw + inward * 0.08, y0, z);
      const kg = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), BOSS); kg.rotation.y = ry; kg.position.set(xw + inward * 0.152, NAGESHI + 0.08, z); G.add(kg); }
  };
  wallRun(-1, POSTS_HALL, 0, ["plum", "bamboo", "cherry", "plum", "bamboo"], 1);
  wallRun(-1, POSTS_DAIS, DAIS, ["cherry", "plum"], 2);
  wallRun(1, POSTS_HALL, 0, ["plum"], 3);
  wallRun(1, POSTS_DAIS, DAIS, ["plum"], 4);

  // ---------------------------------------------------------------- the entrance wall (behind the main camera)
  {
    const xs = [HW, HW - 3.64, HW - 7.28, -HW], kinds: (keyof typeof P.SCREENS)[] = ["bamboo", "plum", "bamboo"];
    for (let b = 0; b < 3; b++) { const xa = xs[b], xb = xs[b + 1], len = xa - xb, mid = (xa + xb) / 2;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(len, KAMOI), paintMat(`front|${b}`, kinds[b], len, KAMOI, 50 + b)); pl.position.set(mid, KAMOI / 2, F - 0.03); pl.rotation.y = Math.PI; pl.receiveShadow = true; G.add(pl);
      box(ink, len, 0.08, 0.12, beam, mid, KAMOI, F - 0.06); box(ink, len, 0.16, 0.15, beam, mid, NAGESHI, F - 0.075);
      const rh = COVE - NAGESHI - 0.16, rm = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.2, rh), kokabeMat(60 + b, len - 0.2, rh)); rm.position.set(mid, NAGESHI + 0.16 + rh / 2, F - 0.02); rm.rotation.y = Math.PI; G.add(rm); }
    box(G, 2 * HW, COVE + 0.6, 0.3, "#2a1a10", 0, 0, F + 0.15);
  }

  // ---------------------------------------------------------------- the dais: the great pine wall, the opening's beam and transom, blinds
  {
    const hgt = COVE - DAIS, pt = P.paint("pine", 3072, Math.round((3072 * hgt) / (2 * HW)), P.pinePainting, 21);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW, hgt), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.42, metalness: 0.12 }));
    pl.position.set(0, DAIS + hgt / 2, B + 0.03); pl.receiveShadow = true; G.add(pl);
    box(G, 2 * HW + 0.4, COVE + 0.6, 0.3, "#2a1a10", 0, 0, B - 0.15);
    box(ink, 2 * HW, 0.06, 0.08, LAC, 0, COVE - 0.06, B + 0.05);
    // the opening between hall and dais: a heavy beam with gold fittings, a carved and painted transom above, rolled blinds below
    box(ink, 2 * HW, 0.08, 0.14, beam, 0, KAMOI, D); box(ink, 2 * HW, 0.24, 0.2, beam, 0, NAGESHI - 0.04, D);
    for (const x of [-HW + 1.82, 0, HW - 1.82]) { const kg = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), BOSS); kg.position.set(x, NAGESHI + 0.08, D + 0.102); G.add(kg); }
  }

  // ---------------------------------------------------------------- ceiling: a cove all round, a coffered flat ceiling, gold bosses
  {
    const coveT = P.paint("cove", 512, 512, P.cove, 31), run = Math.hypot(HW - CW, CEIL - COVE), ang = Math.atan2(HW - CW, CEIL - COVE);
    const cm = (len: number) => { const t = coveT.clone(); t.repeat.set(len / 0.91, 1); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }); };
    const L = F - B;
    for (const s of [-1, 1]) { const c = mesh(new THREE.BoxGeometry(0.04, run, L), cm(L), true, true); c.position.set(s * (HW + CW) / 2, (COVE + CEIL) / 2, (F + B) / 2); c.rotation.z = s * ang; G.add(c); }
    for (const s of [-1, 1]) { const c = mesh(new THREE.BoxGeometry(2 * HW, run, 0.04), cm(2 * HW), true, true); const z = s > 0 ? (F + F - (HW - CW)) / 2 : (B + B + (HW - CW)) / 2; c.position.set(0, (COVE + CEIL) / 2, z); c.rotation.x = -s * ang; G.add(c); }
    const z0 = B + (HW - CW), z1 = F - (HW - CW), cz = (z0 + z1) / 2, cl = z1 - z0;
    const ct = P.paint("coffers", 512, 512, P.coffers); const ctr = ct.clone(); ctr.repeat.set((2 * CW) / 1.82, cl / 1.82); ctr.needsUpdate = true;
    const ceil = mesh(new THREE.BoxGeometry(2 * CW, 0.04, cl), new THREE.MeshStandardMaterial({ map: ctr, roughness: 0.6, emissive: "#ffffff", emissiveMap: ctr, emissiveIntensity: night ? 0.1 : 0.2 })); ceil.position.set(0, CEIL + 0.02, cz); G.add(ceil);
    const bat: THREE.BufferGeometry[] = [];
    for (let x = -CW; x <= CW + 1e-3; x += 0.91) { const g = new THREE.BoxGeometry(0.07, 0.08, cl); g.translate(x, CEIL - 0.04, cz); bat.push(g); }
    for (let z = z0; z <= z1 + 1e-3; z += 0.91) { const g = new THREE.BoxGeometry(2 * CW, 0.08, 0.07); g.translate(0, CEIL - 0.04, z); bat.push(g); }
    G.add(mesh(mergeGeometries(bat), new THREE.MeshStandardMaterial({ color: "#4a2c1c", roughness: 0.3 }), false, true));
    const nx = Math.round((2 * CW) / 0.91) + 1, nz = Math.round(cl / 0.91) + 1, boss = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 8), GOLD, nx * nz), M4 = new THREE.Matrix4();
    let i = 0; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) boss.setMatrixAt(i++, M4.makeTranslation(-CW + a * 0.91, CEIL - 0.09, z0 + b * 0.91)); G.add(boss);
    box(G, 2 * HW + 0.6, 0.1, F - B + 0.6, "#2a1a10", 0, CEIL + 0.04, (F + B) / 2);   // the roof over it all (keeps the sun out)
  }

  // ---------------------------------------------------------------- lanterns: hanging gilt lanterns, floor lanterns, candle stands
  const lpM = new THREE.MeshStandardMaterial({ map: P.paint("lpaper", 768, 256, (g, w, h) => P.lanternPaper(g, w, h, 6, false)), color: "#ee5a34", emissive: "#ff4418", emissiveMap: P.paint("lpaperE", 768, 256, (g, w, h) => P.lanternPaper(g, w, h, 6, true)), emissiveIntensity: night ? 1.3 : 0.62, roughness: 0.8 });
  const addGlow = (p: THREE.Object3D, y: number, s: number, op: number, col = "#ffb866") => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: op, fog: false, toneMapped: false })); sp.position.y = y; sp.scale.setScalar(s); sp.renderOrder = 6; p.add(sp); return sp; };
  const pointAt = (p: THREE.Object3D, y: number, col: string, I: number, dist: number, glowS: number, glowOp: number) => {
    const L = new THREE.PointLight(col, I, dist, 1.7); L.position.y = y; p.add(L); const gl = addGlow(p, y, glowS, glowOp); lamps.push({ light: L, base: I, phase: r() * 6, glow: gl, gbase: glowOp }); };
  const hanging = (x: number, z: number, yb: number) => {
    const g = new THREE.Group(); g.position.set(x, yb, z); g.scale.setScalar(1.25); ink.add(g);
    const ts = mesh(new THREE.CylinderGeometry(0.012, 0.05, 0.24, 10), RED); ts.position.y = -0.17; g.add(ts);
    const kn = mesh(new THREE.SphereGeometry(0.03, 10, 8), GOLD); kn.position.y = -0.04; g.add(kn);
    const base = mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.06, 6), GOLD); base.position.y = 0.03; g.add(base);
    const body = mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.4, 6, 1, true), lpM); body.position.y = 0.26; g.add(body);
    const cap = mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.04, 6), GOLD); cap.position.y = 0.48; g.add(cap);
    const roof = mesh(new THREE.ConeGeometry(0.38, 0.22, 6), GOLD); roof.position.y = 0.61; g.add(roof);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, cu = mesh(new THREE.SphereGeometry(0.026, 8, 6), GOLD); cu.position.set(Math.sin(a) * 0.38, 0.52, Math.cos(a) * 0.38); g.add(cu); }
    const top = mesh(new THREE.SphereGeometry(0.05, 12, 8), GOLD); top.position.y = 0.76; g.add(top);
    const ring = mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 14), GOLD); ring.position.y = 0.83; g.add(ring);
    cyl(g, 0.01, 0.01, (CEIL - yb) / 1.25 - 0.86, LAC, 0, 0.86, 0, 6);
    pointAt(g, 0.26, "#ffb35c", night ? 3.0 : 2.2, 6, 1.5, night ? 0.55 : 0.28);
  };
  for (const z of [2.75, -0.89, -4.53, -8.17]) for (const x of [-1.75, 1.75]) hanging(x, z + 1.6, 3.15);
  const apT = P.paint("andon", 256, 256, (g, w, h) => { g.fillStyle = "#fff4dc"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1c1113"; g.lineWidth = 12; g.strokeRect(0, 0, w, h); g.lineWidth = 4; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); });
  const apE = P.paint("andonE", 256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#000"; g.lineWidth = 12; g.strokeRect(0, 0, w, h); g.lineWidth = 4; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); });
  const apM = new THREE.MeshStandardMaterial({ map: apT, emissive: "#ffc070", emissiveMap: apE, emissiveIntensity: night ? 1.8 : 0.9, roughness: 0.85 });
  const andon = (x: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); ink.add(g);
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box(g, 0.035, 0.86, 0.035, LAC, dx * 0.19, 0, dz * 0.19);
    box(g, 0.42, 0.03, 0.42, LAC, 0, 0.12, 0); box(g, 0.42, 0.04, 0.42, LAC, 0, 0.84, 0);
    const pb = mesh(new THREE.BoxGeometry(0.34, 0.62, 0.34), apM, false); pb.position.y = 0.5; g.add(pb);
    pointAt(g, 0.5, "#ffbf6a", night ? 1.8 : 1.1, 4, 1.2, night ? 0.5 : 0.22);
    if (night) {   // the paper glow throws a soft warm pool up the wall behind it (the only warm light on a blue night)
      const sp = new THREE.SpotLight("#ffc474", 7, 4, 1.05, 1, 1.4); sp.position.set(0, 0.55, 0); sp.target.position.set(Math.sign(x) * 0.8, 1.5, 0); g.add(sp, sp.target); }
  };
  for (const z of [3.6, -2.7, -8.2]) for (const x of [-4.75, 4.75]) andon(x, z);
  const candle = (x: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); ink.add(g);
    cyl(g, 0.16, 0.2, 0.05, LAC, 0, 0, 0, 20); cyl(g, 0.022, 0.03, 1.15, LAC, 0, 0.05, 0, 10); cyl(g, 0.1, 0.06, 0.03, GOLD, 0, 1.2, 0, 20);
    const c = cyl(g, 0.032, 0.032, 0.16, new THREE.MeshStandardMaterial({ color: "#f6efe0", emissive: "#ffd9a0", emissiveIntensity: 0.25 }), 0, 1.23, 0, 12); c.castShadow = false;
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLAME, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false })); fl.scale.set(0.07, 0.15, 1); fl.position.y = 1.46; g.add(fl);
    pointAt(g, 1.5, "#ffa54a", night ? 2.0 : 1.3, 4, 0.9, night ? 0.6 : 0.3);
  };
  for (const x of [-3.9, 3.9]) candle(x, D + 0.55);

  // ---------------------------------------------------------------- the shogun's seat, armrest, sword stand, armour
  {
    const brocade = P.paint("brocade", 256, 256, (g, w, h, rr) => { P.silk(g, w, h, rr, "#7a1a3a"); g.strokeStyle = "#e0b04a"; g.lineWidth = 10; g.strokeRect(0, 0, w, h); });
    const dt = tex("tatami|white", 256, 512, (g, w, h, rr) => P.tatami(g, w, h, rr, "white"), P.tatamiHeight, 1.3, 9);
    box(ink, 1.5, 0.1, 1.5, [new THREE.MeshStandardMaterial({ map: brocade, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: brocade, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: dt.map, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#3a2414" }), new THREE.MeshStandardMaterial({ map: brocade, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: brocade, roughness: 0.6 })], 0, DAIS, SEAT[2]);
    const PY = DAIS + 0.1;   // the platform on the seat mat: two lacquer steps with gold edges
    box(ink, 2.5, 0.16, 1.9, RED, 0, PY, SEAT[2] - 0.05); box(ink, 2.54, 0.03, 1.94, GOLD, 0, PY + 0.16, SEAT[2] - 0.05);
    box(ink, 2.0, 0.14, 1.5, LAC, 0, PY + 0.19, SEAT[2] - 0.1); box(ink, 2.04, 0.025, 1.54, GOLD, 0, PY + 0.33, SEAT[2] - 0.1);
    for (const sx of [-1, 1]) for (const k of [0, 1, 2]) { const kg = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), BOSS); kg.position.set(sx * (0.5 + k * 0.3), PY + 0.08, SEAT[2] + 0.902); G.add(kg); }
    {   // the screen behind the seat: a black lacquer frame, a red field, the big gold crest
      const scr = new THREE.Group(); scr.position.set(0, PY + 0.33, SEAT[2] - 0.72); ink.add(scr);
      box(scr, 2.3, 2.0, 0.07, LAC, 0, 0, 0); box(scr, 2.42, 0.1, 0.12, GOLD, 0, 2.0, 0); for (const sx of [-1, 1]) box(scr, 0.12, 0.12, 0.5, LAC, sx * 1.05, -0.02, 0.05);
      const field = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.8), new THREE.MeshStandardMaterial({ map: P.paint("silkred", 256, 256, (g, w, h, rr) => P.silk(g, w, h, rr, "#a8182c")), roughness: 0.6 })); field.position.set(0, 1.0, 0.04); scr.add(field);
      const cr = new THREE.Mesh(new THREE.CircleGeometry(0.74, 48), new THREE.MeshStandardMaterial({ map: P.paint("crest", 512, 512, P.crest), roughness: 0.4, metalness: 0.2 })); cr.position.set(0, 1.05, 0.05); scr.add(cr);
    }
    const SY = PY + 0.33 - (DAIS + 0.1);
    const cush = new THREE.MeshStandardMaterial({ map: P.paint("silk", 256, 256, P.silk), roughness: 0.55 });
    box(ink, 1.0, 0.18, 0.95, cush, 0, DAIS + 0.1 + SY, SEAT[2], 0.06);
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const t = mesh(new THREE.CylinderGeometry(0.008, 0.03, 0.09, 8), GOLD); t.position.set(dx * 0.5, DAIS + 0.2 + SY, SEAT[2] + dz * 0.47); ink.add(t); }
    const arm = new THREE.Group(); arm.position.set(-0.72, DAIS + 0.1 + SY, SEAT[2] + 0.05); ink.add(arm);
    for (const s of [-1, 1]) box(arm, 0.06, 0.24, 0.12, LAC, 0, 0, s * 0.2, 0.01);
    box(arm, 0.12, 0.05, 0.56, LAC, 0, 0.24, 0, 0.012); box(arm, 0.13, 0.05, 0.5, cush, 0, 0.29, 0, 0.02);
    const st = swordStand(LAC, GOLD); st.position.set(1.55, DAIS, -14.5); st.rotation.y = -0.25; ink.add(st);
    const ar = armour(LAC, GOLD); ar.position.set(-3.75, DAIS, -14.55); ar.rotation.y = 0.35; ar.scale.setScalar(0.85); ink.add(ar);
    const ar2 = armour(LAC, GOLD, "#1f3f8a"); ar2.position.set(3.75, DAIS, -14.55); ar2.rotation.y = -0.35; ar2.scale.setScalar(0.85); ink.add(ar2);
  }

  // the guards' places: cushions down both sides, each with a red lacquer tray and a cup of green tea
  {
    const cm = new THREE.MeshStandardMaterial({ map: P.paint("silkP", 256, 256, (g, w, h, rr) => P.silk(g, w, h, rr, "#54306e")), roughness: 0.6 });
    const tray = new THREE.MeshStandardMaterial({ color: "#a0202a", roughness: 0.25 }), cup = new THREE.MeshStandardMaterial({ color: "#f2ece0", roughness: 0.35 }), tea = new THREE.MeshStandardMaterial({ color: "#7a9a3a", roughness: 0.2 });
    for (const sx of [-1, 1]) for (const z of [-1.6, -3.6, -5.6, -7.6]) {
      box(ink, 0.72, 0.1, 0.72, cm, sx * 2.35, 0.06, z, 0.04);
      const tx = sx * 1.65; box(ink, 0.34, 0.03, 0.34, tray, tx, 0.14, z + 0.1, 0.01);
      for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box(G, 0.03, 0.08, 0.03, tray, tx + dx * 0.14, 0.06, z + 0.1 + dz * 0.14);
      cyl(ink, 0.045, 0.035, 0.08, cup, tx, 0.17, z + 0.1, 16); cyl(G, 0.04, 0.04, 0.005, tea, tx, 0.243, z + 0.1, 16);
    }
  }

  const animate = (t: number) => { for (const L of lamps) { const f = 1 + 0.05 * Math.sin(t * 9 + L.phase) + 0.03 * Math.sin(t * 23 + L.phase * 2); L.light.intensity = L.base * f; if (L.glow) L.glow.material.opacity = (L.gbase ?? 0) * f; } };
  G.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && m.receiveShadow === false && !(m.material as THREE.Material).transparent) m.receiveShadow = true; });
  return { G, ink, lamps, animate };
}

/** a black lacquer sword stand holding a long and a short sword (black scabbards, gold guards, braided handles) */
function swordStand(LAC: THREE.Material, GOLD: THREE.Material) {
  const g = new THREE.Group();
  box(g, 0.66, 0.05, 0.22, LAC, 0, 0, 0, 0.015);
  for (const s of [-1, 1]) box(g, 0.05, 0.44, 0.16, LAC, s * 0.25, 0.05, 0, 0.01);
  const wrap = new THREE.MeshStandardMaterial({ map: P.paint("tsuka", 64, 128, (c, w, h) => { c.fillStyle = "#f0ead8"; c.fillRect(0, 0, w, h); c.fillStyle = "#151012"; for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w / 2, y + 8); c.lineTo(w, y); c.lineTo(w / 2, y + 12); c.fill(); } }), roughness: 0.7 });
  const sword = (y: number, L: number) => {
    const s = new THREE.Group(); s.position.set(0, y, 0.0); g.add(s);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-L / 2, 0, 0), new THREE.Vector3(0, 0.03, 0), new THREE.Vector3(L / 2 - 0.26, 0.005, 0));
    s.add(mesh(new THREE.TubeGeometry(curve, 24, 0.018, 10), LAC));
    const tip = mesh(new THREE.SphereGeometry(0.02, 10, 8), GOLD); tip.position.set(-L / 2, 0, 0); s.add(tip);
    const tb = mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 20), GOLD); tb.rotation.z = Math.PI / 2; tb.position.set(L / 2 - 0.25, 0.005, 0); s.add(tb);
    const hd = mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.24, 12), wrap); hd.rotation.z = Math.PI / 2; hd.position.set(L / 2 - 0.12, 0.004, 0); s.add(hd);
    const cap = mesh(new THREE.SphereGeometry(0.022, 10, 8), GOLD); cap.position.set(L / 2, 0.004, 0); s.add(cap);
  };
  sword(0.5, 1.0); sword(0.34, 0.72);
  return g;
}

/** a suit of armour on its storage chest: laced skirt, cuirass, shoulder guards, a horned helmet with neck guard and a red mask */
function armour(LAC: THREE.Material, GOLD: THREE.Material, lace = "#c42a30") {
  const g = new THREE.Group();
  const lt = P.paint(`lam|${lace}`, 256, 256, (c, w, h, rr) => { P.lamellar(c, w, h, rr); if (lace !== "#c42a30") { c.globalCompositeOperation = "hue"; c.fillStyle = lace; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "source-over"; } });
  const lam = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.45, side: THREE.DoubleSide });
  const lamF = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.45 });
  box(g, 0.8, 0.44, 0.52, LAC, 0, 0, 0, 0.02);
  for (const s of [-1, 1]) box(g, 0.05, 0.45, 0.54, GOLD, s * 0.38, 0, 0, 0.01);
  const cr = new THREE.Mesh(new THREE.CircleGeometry(0.1, 28), new THREE.MeshStandardMaterial({ map: P.paint("crest", 128, 128, P.crest), roughness: 0.4 })); cr.position.set(0, 0.22, 0.262); g.add(cr);
  const Yw = 1.06; cyl(g, 0.05, 0.05, Yw - 0.44, LAC, 0, 0.44, 0, 8);
  for (let k = 0; k < 4; k++) { const sk = mesh(new THREE.CylinderGeometry(0.25, 0.36, 0.42, 6, 1, true, (k * Math.PI) / 2 + 0.07, Math.PI / 2 - 0.14), lam); sk.position.y = Yw - 0.21; g.add(sk); }
  const lt2 = lt.clone(); lt2.repeat.set(2, 1); lt2.needsUpdate = true;
  const doM = new THREE.MeshStandardMaterial({ map: lt2, roughness: 0.45 });
  const dou = mesh(new THREE.CylinderGeometry(0.29, 0.25, 0.46, 24, 1, true), doM); dou.position.y = Yw + 0.23; g.add(dou);
  cyl(g, 0.21, 0.29, 0.05, LAC, 0, Yw + 0.46, 0, 24);
  for (const s of [-1, 1]) { const so = mesh(new THREE.BoxGeometry(0.04, 0.38, 0.3), lamF); so.position.set(s * 0.37, Yw + 0.28, 0); so.rotation.z = s * 0.2; g.add(so); }
  const Yh = Yw + 0.66;
  cyl(g, 0.05, 0.05, 0.14, LAC, 0, Yw + 0.5, 0, 8);
  const face = mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: "#0b0708", roughness: 0.9 })); face.position.y = Yh - 0.06; g.add(face);
  const bowl = mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: P.paint("kabuto", 256, 64, (c, w, h) => { c.fillStyle = "#18100f"; c.fillRect(0, 0, w, h); c.fillStyle = "#d8a640"; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 2, h); }), roughness: 0.25 }));
  bowl.position.y = Yh; g.add(bowl);
  const shk = mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.18, 24, 1, true, Math.PI * 0.3, Math.PI * 1.4), lam); shk.position.y = Yh - 0.08; g.add(shk);
  for (const s of [-1, 1]) { const fk = mesh(new THREE.BoxGeometry(0.1, 0.09, 0.02), lamF); const a = s * Math.PI * 0.3; fk.position.set(Math.sin(a) * 0.24, Yh - 0.02, Math.cos(a) * 0.24); fk.rotation.y = a + s * 0.9; g.add(fk); }
  for (const s of [-1, 1]) { const horn = new THREE.Shape(); horn.moveTo(0, 0); horn.quadraticCurveTo(s * 0.03, 0.12, s * 0.13, 0.25); horn.quadraticCurveTo(s * 0.05, 0.13, s * 0.025, 0); horn.lineTo(0, 0);
    const hm = mesh(new THREE.ExtrudeGeometry(horn, { depth: 0.01, bevelEnabled: false }), GOLD); hm.position.set(0, Yh + 0.06, 0.16); hm.rotation.x = -0.15; g.add(hm); }
  const md = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16), GOLD); md.rotation.x = Math.PI / 2; md.position.set(0, Yh + 0.06, 0.17); g.add(md);
  const mask = mesh(new THREE.SphereGeometry(0.1, 16, 10, 0, Math.PI, Math.PI * 0.45, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: "#a8202a", roughness: 0.3, side: THREE.DoubleSide }));
  mask.scale.set(1, 0.9, 0.75); mask.position.set(0, Yh - 0.06, 0.06); g.add(mask);
  const stache = mesh(new THREE.BoxGeometry(0.1, 0.012, 0.01), new THREE.MeshStandardMaterial({ color: "#f2ede0" })); stache.position.set(0, Yh - 0.12, 0.135); g.add(stache);
  return g;
}
