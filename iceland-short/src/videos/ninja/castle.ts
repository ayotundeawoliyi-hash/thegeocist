// THE NINJA SHORT · outside the shogun's castle: a long white wall on a sloped stone base with a tiled cap, the roofed
// gate with heavy studded doors, the keep behind, pines, stone lanterns, a painted sky (night with a big moon, or day).
// World metres, y up; the wall runs along x at z = 0 and faces +z (the camera's side).  castle({night}) -> { G, animate, ROOF }
import * as THREE from "three";
import { box, cyl, mesh, rng, T, pbrTex } from "../barings/real";
import { paintedWood } from "../steamboat/kit/painted_wood";
import * as P from "./paint";
import { castleProps } from "./castle_props";
import { castleMore, plasterMat } from "./castle_more";
import { pineTree, leafTree, grass, grassTime } from "./foliage";
import { castleBuild, ishigakiMat } from "./castle_build";
import { stoneLantern } from "./castle_objects";

export const WALL_H = 4.4, CAP_Y = WALL_H + 0.55, ROOF: [number, number, number] = [0, 7.75, -0.6];   // ROOF: the gatehouse ridge (where the ninjas sit)

export function castle(o: { night?: boolean; moon?: [number, number] } = {}) {
  const night = !!o.night, G = new THREE.Group(), r = rng(11);
  const plaster = pbrTex(T.plaster("#efe9dc"), 6, 1, { rough: 0.9 }), stone = pbrTex(T.stone(), 5, 1, { tint: "#a8a29a", rough: 0.95 });
  const tileT = P.paint("rooftile", 512, 256, (g, w, h) => { g.fillStyle = "#3a3f4c"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, "rgba(0,0,0,0.45)"); gr.addColorStop(0.5, "rgba(190,200,225,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0.45)"); g.fillStyle = gr; g.fillRect(x, 0, 32, h); }
    g.fillStyle = "rgba(0,0,0,0.35)"; for (let y = 0; y < h; y += 42) g.fillRect(0, y, w, 4); });
  const tile = (sx: number, sy: number) => { const t = tileT.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sx, sy); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.15 }); };
  const wood = paintedWood({ base: "#4a3226", width: 0.22, metres: 2, vertical: true, grain: 1.4, variation: 0.1, seed: 3, rough: 0.75 });
  const doorWood = paintedWood({ base: "#5a3a26", width: 0.29, len: 0, metres: 2.3, vertical: true, grain: 1.6, variation: 0.12, seed: 8, rough: 0.7 });   // long full-height planks, no butt joints
  const IRON = new THREE.MeshStandardMaterial({ color: "#23242c", roughness: 0.5, metalness: 0.5 }), GOLD = new THREE.MeshStandardMaterial({ color: "#e8b64c", roughness: 0.35, metalness: 0.5 });
  // ground: a flagstone path to the gate, grass either side, a gravel court behind the wall
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), new THREE.MeshStandardMaterial({ map: (() => { const t = P.paint("grass", 512, 512, (g, w, h, rr) => { g.fillStyle = night ? "#24483a" : "#3e6e2a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const pg = g.createRadialGradient(0, 0, 0, 0, 0, 1); pg.addColorStop(0, night ? "rgba(10,30,30,0.35)" : "rgba(40,50,20,0.35)"); pg.addColorStop(1, "rgba(0,0,0,0)"); g.save(); g.translate(rr() * w, rr() * h); g.scale(20 + rr() * 50, 20 + rr() * 50); g.fillStyle = pg; g.fillRect(-1, -1, 2, 2); g.restore(); } for (let i = 0; i < 7000; i++) { g.strokeStyle = (night ? ["#24503c", "#3a6e52", "#2c5e48", "#1e4434"] : ["#4c8a2e", "#7ab446", "#68a03a", "#3e7428", "#8cc04c"])[i % (night ? 4 : 5)]; const x = rr() * w, y = rr() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr() * 4 - 2, y - 5 - rr() * 6); g.stroke(); } }, 5); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 30); return t; })(), roughness: 1 }));
  gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; G.add(gr);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 40), pbrTex(T.slabs(), 2, 18, { tint: "#b8b2a6", rough: 0.9 })); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.015, 19); path.receiveShadow = true; G.add(path);
  // the wall, in two runs either side of the gate: sloped stone base, white plaster, a dark timber band, a tiled cap
  const GW = 2.3;   // half width of the gate opening
  for (const s of [-1, 1]) { const x0 = s * GW, x1 = s * 46, len = Math.abs(x1 - x0), mx = (x0 + x1) / 2;
    const base = mesh(new THREE.CylinderGeometry(0.75, 1.35, 1.5, 4, 1), stone); base.rotation.y = Math.PI / 4; base.scale.set(len / (1.35 * Math.SQRT2), 1, 1); base.position.set(mx, 0.75, 0); G.add(base);
    box(G, len, WALL_H - 1.5, 0.8, plasterMat(len, WALL_H - 1.5, s > 0 ? 2 : 3), mx, 1.5, 0); box(G, len, 0.22, 0.86, wood, mx, WALL_H - 0.7, 0);
    for (const k of [-1, 1]) { const cap = box(G, len, 0.12, 1.1, tile(len / 1.2, 1), mx, WALL_H + 0.18, k * 0.42); cap.rotation.x = k * 0.5; }
    cyl(G, 0.13, 0.13, len, tile(1, 1), mx, 0, 0, 10).rotation.z = Math.PI / 2; G.children[G.children.length - 1].position.set(mx, WALL_H + 0.5, 0); }
  // the gate: two great posts, a lintel, doors with iron bands and studs, a gatehouse with a hipped tile roof
  for (const s of [-1, 1]) { box(G, 0.6, 5.2, 0.9, wood, s * (GW + 0.3), 0, 0.1); cyl(G, 0.36, 0.42, 0.3, stone, s * (GW + 0.3), 0, 0.1, 4).rotation.y = Math.PI / 4;
    const door = new THREE.Group(); door.position.set(s * GW * 0.5, 0, 0.12); G.add(door); box(door, GW + 0.08, 4.1, 0.16, doorWood, 0, 0, 0); box(door, 0.12, 4.1, 0.06, IRON, -s * GW / 2, 0, 0.1);
    for (const y of [0.5, 2.0, 3.5]) { box(door, GW - 0.04, 0.16, 0.2, IRON, 0, y, 0); for (let k = 0; k < 5; k++) { const st = mesh(new THREE.SphereGeometry(0.06, 10, 8), IRON); st.position.set(-GW / 2 + 0.3 + k * 0.42, y + 0.08, 0.11); door.add(st); } }
    const ring = mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 18), GOLD); ring.position.set(-s * (GW / 2 - 0.3), 1.9, 0.14); door.add(ring); }
  box(G, 2 * GW + 1.8, 0.6, 1.0, wood, 0, 4.1, 0.1); box(G, 2 * GW + 2.6, 1.7, 2.6, plasterMat(6, 1.7, 5), 0, 4.7, -0.6);
  for (const x of [-1.2, 0, 1.2]) { box(G, 0.86, 0.66, 0.08, wood, x, 5.22, 0.7); box(G, 0.7, 0.5, 0.1, "#1c1a22", x, 5.3, 0.72); for (let k = -2; k <= 2; k++) box(G, 0.05, 0.5, 0.12, wood, x + k * 0.13, 5.3, 0.74); }
  box(G, 2 * GW + 2.7, 0.2, 2.7, wood, 0, 6.4, -0.6);

  // the keep behind the wall: three white storeys, each with a flared tile roof, lit windows at night
  { const K = new THREE.Group(); K.position.set(8, 0, -26); G.add(K); const base = mesh(new THREE.CylinderGeometry(7.6, 9.6, 5, 4, 1), ishigakiMat(5, 1.5)); base.rotation.y = Math.PI / 4; base.position.y = 2.5; K.add(base);
    const win = new THREE.MeshStandardMaterial({ color: night ? "#ffcf80" : "#2a2630", emissive: night ? "#ffb050" : "#000000", emissiveIntensity: night ? 1.6 : 0 });
    let y = 5; for (const [w, h] of [[10, 3.4], [7.6, 3.0], [5.2, 2.8]] as [number, number][]) { box(K, w, h, w * 0.8, plaster, 0, y, 0); box(K, w + 0.1, 0.3, w * 0.8 + 0.1, wood, 0, y + h * 0.35, 0);
      for (let k = -1; k <= 1; k++) box(K, 0.7, 1.0, 0.1, win, k * w * 0.28, y + h * 0.4, w * 0.4 + 0.02, 0, false);
      const rf = mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.95, 1.3, 4, 1), tile(8, 2)); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.8; rf.position.y = y + h + 0.6; K.add(rf); y += h + 1.1; }
    for (const s of [-1, 1]) { const fish = mesh(new THREE.ConeGeometry(0.3, 1.0, 8), GOLD); fish.position.set(s * 1.4, y + 0.7, 0); fish.rotation.z = -s * 0.5; K.add(fish); } }
  // pines: a leaning trunk and flat layered clouds of needles
  const bark = new THREE.MeshStandardMaterial({ color: "#5a3a2a", roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: night ? "#2f5a4a" : "#3f7a44", roughness: 1 });
  const trees: ((t: number) => void)[] = [];
  for (const [x, z, h] of [[-7.5, 4, 6.4], [9, 6, 7], [-15, -6, 8], [17, -5, 7.5], [-24, 3, 7], [27, 4, 6.6], [-4.6, -7, 7.6], [3.5, -9, 6.8]] as number[][]) trees.push(pineTree(G, x, z, h, Math.round(x * 13 + z * 7 + 100), { night }));
  for (const [x, z, h, sd] of [[-11, 13, 5.5, 5], [12.5, 15, 6, 6], [-19, 9, 6.5, 7], [20, 10, 5.8, 8]] as number[][]) trees.push(leafTree(G, x, z, h, sd, { night }));
  grass(G, -32, 32, 1.2, 34, 42000, 9, { night, avoid: [[-2.6, 2.6, -1, 40], [-6.4, -5.6, 4, 23], [5.6, 6.4, 4, 23], [9.7, 11.3, 8.2, 9.8]] });
  // stone lanterns down the path, each a real warm light at night
  const lamps: THREE.PointLight[] = [];
  for (const [x, z] of [[-3.2, 3.2], [3.2, 3.2], [-3.2, 10], [3.2, 10]]) { const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
    stoneLantern(g, night, Math.round(x * 7 + z));
    if (night) { const L = new THREE.PointLight("#ffc070", 3.5, 6, 1.6); L.position.y = 1.35; g.add(L); lamps.push(L); } }
  // the sky: a painted dome; at night stars and a big moon with a halo
  const sky = P.paint(night ? "skyN" : "skyD", 1024, 512, (g, w, h, rr) => { const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, "#0a2a5c"); gr.addColorStop(0.55, "#1f5fae"); gr.addColorStop(1, "#5aa6dc"); } else { gr.addColorStop(0, "#1c5fd6"); gr.addColorStop(0.45, "#4a94ec"); gr.addColorStop(0.75, "#9ccbf6"); gr.addColorStop(1, "#f2ecdc"); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (night) { g.fillStyle = "#fff"; for (let i = 0; i < 500; i++) { g.globalAlpha = 0.3 + rr() * 0.7; const s = rr() < 0.08 ? 3 : 1.5; g.fillRect(rr() * w, rr() * h * 0.8, s, s); } g.globalAlpha = 1; }
  }, 3);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, toneMapped: false })); dome.userData.noPaint = true; G.add(dome);
  // over the painted dome, a real sky photo (Poly Haven, CC0) on a half-sphere: soft cumulus by day, the same kind of
  // clouds moonlit cyan at night with stars. The half-sphere turns slowly so the clouds drift left, like Rick's skies.
  const photo = new THREE.Mesh(new THREE.SphereGeometry(390, 96, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: night ? "#ffffff" : "#ffffff", side: THREE.BackSide, fog: false, toneMapped: false, transparent: true, opacity: 0 }));
  photo.userData.noPaint = true; photo.rotation.y = 2.2; photo.renderOrder = -2; G.add(photo);
  const skyReady = new THREE.TextureLoader().loadAsync(night ? "tex/sky_night.jpg" : "tex/sky_day.jpg").then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = photo.material as THREE.MeshBasicMaterial; m.map = t; m.opacity = 1; m.transparent = false; m.needsUpdate = true; }).catch(() => {});
  let moon: THREE.Group | null = null;
  if (night) { moon = new THREE.Group();
    // the real full moon (north up): every sea drawn from its true outline in lunar latitude/longitude and projected
    // onto the disc, so the familiar face (the "rabbit") reads; mottled inside, bright cratered highlands, Tycho's long
    // rays from the south, Copernicus / Kepler / Aristarchus bright, dark Plato and Grimaldi. Neutral white, crisp edge;
    // the glow starts at the rim so it never washes the face out.
    const mt = P.paint("moon6", 1024, 1024, (g, w, h, rr) => { const R = w * 0.47, cx = w / 2, cy = h / 2;
      const pj = (la: number, lo: number): [number, number] => { const a = la * Math.PI / 180, o = lo * Math.PI / 180; return [cx + Math.cos(a) * Math.sin(o) * R, cy - Math.sin(a) * R]; };
      // an albedo map built pixel by pixel: the seas' outlines are drawn soft into a mask, then broken up by fractal
      // noise so the edges are ragged and neighbouring seas run together like the real ones
      const mc = document.createElement("canvas"); mc.width = w; mc.height = h; const mg = mc.getContext("2d")!;
      const SEAS: [number, number][][] = [
        [[52,-50],[45,-60],[35,-70],[25,-76],[12,-78],[0,-74],[-8,-66],[-14,-55],[-14,-44],[-6,-34],[4,-30],[12,-28],[18,-32],[25,-38],[35,-40],[44,-36],[50,-40]],   // Procellarum
        [[47,-22],[46,-10],[42,-2],[36,2],[28,0],[20,-6],[16,-15],[15,-25],[20,-33],[30,-38],[40,-39],[45,-33]],   // Imbrium + Iridum
        [[37,10],[36,20],[32,27],[23,28],[17,24],[15,18],[19,12],[26,9],[33,8]],                                 // Serenitatis
        [[19,26],[17,32],[14,38],[9,42],[4,44],[-2,40],[-4,34],[1,28],[3,22],[8,18],[13,20],[17,23]],             // Tranquillitatis
        [[24,52],[23,60],[19,66],[13,67],[10,61],[11,53],[16,49],[21,49]],                                       // Crisium
        [[5,43],[4,50],[0,57],[-7,60],[-15,58],[-20,54],[-15,47],[-8,44],[-3,42]],                                // Fecunditatis
        [[-10,31],[-11,38],[-16,40],[-21,37],[-20,31],[-15,29]],                                                  // Nectaris
        [[-15,-8],[-15,-15],[-18,-22],[-24,-25],[-30,-22],[-28,-12],[-24,-8],[-19,-6]],                           // Nubium
        [[-6,-18],[-8,-25],[-14,-27],[-15,-20],[-11,-16]],                                                        // Cognitum
        [[-19,-34],[-20,-42],[-27,-46],[-32,-40],[-29,-34],[-23,-32]],                                            // Humorum
        [[15,-22],[12,-30],[5,-35],[0,-31],[4,-22],[8,-17],[12,-17]],                                             // Insularum
        [[52,-40],[56,-20],[57,0],[57,20],[56,40],[52,45],[51,30],[52,10],[50,-5],[49,-25],[48,-40]],             // Frigoris
        [[16,0],[16,6],[12,8],[10,3],[11,-1],[14,-3]],  [[4,0],[3,4],[-1,3],[-1,-2],[2,-3]],  [[14,-12],[13,-6],[10,-5],[9,-10]],   // Vaporum, Medii, Aestuum
        [[35,28],[38,33],[36,37],[32,33],[30,28]],  [[3,80],[2,88],[-4,89],[-4,81]],  [[15,84],[14,89],[10,89],[11,84]],   // Somniorum, Smythii, Marginis
        [[-38,80],[-42,89],[-50,89],[-48,80]],  [[2,64],[3,69],[-1,69],[-1,64]],  [[8,67],[8,71],[5,71],[5,67]],           // Australe, Spumans, Undarum
      ];
      mg.fillStyle = "#000"; mg.fillRect(0, 0, w, h); mg.filter = "blur(22px)"; mg.fillStyle = "#fff";
      for (const poly of SEAS) { mg.beginPath(); for (let i = 0; i < poly.length; i++) { const [a1, o1] = poly[i], [a2, o2] = poly[(i + 1) % poly.length];
          for (let k = 0; k < 6; k++) { const t = k / 6, q = pj(a1 + (a2 - a1) * t, o1 + (o2 - o1) * t); i || k ? mg.lineTo(q[0], q[1]) : mg.moveTo(q[0], q[1]); } } mg.closePath(); mg.fill(); }
      for (const [la, lo, r] of [[51.6, -9.4, 0.035], [-5.2, -68.6, 0.06]] as const) { const q = pj(la, lo); mg.beginPath(); mg.ellipse(q[0], q[1], r * R * Math.cos(lo * Math.PI / 180) + 3, r * R * 0.8, 0, 0, 7); mg.fill(); }
      const mask = mg.getImageData(0, 0, w, h).data;
      // value noise on the sphere (lat/lon cells), several octaves
      const NG = 256, grid = new Float32Array(NG * NG); for (let i = 0; i < grid.length; i++) grid[i] = rr();
      const vn = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const G = (i: number, j: number) => grid[((j & (NG - 1)) * NG) + (i & (NG - 1))]; const a0 = G(xi, yi) + (G(xi + 1, yi) - G(xi, yi)) * sx, a1 = G(xi, yi + 1) + (G(xi + 1, yi + 1) - G(xi, yi + 1)) * sx; return a0 + (a1 - a0) * sy; };
      const fbm = (x: number, y: number, o: number) => { let s2 = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s2 += a * vn(x * f, y * f); a *= 0.5; f *= 2.03; } return s2; };
      const img = g.createImageData(w, h), D = img.data;
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const X0 = (px - cx) / R, Y0 = (cy - py) / R, r2 = X0 * X0 + Y0 * Y0, o4 = (py * w + px) * 4; if (r2 > 1.0) { D[o4 + 3] = 0; continue; }
        const z = Math.sqrt(1 - r2), lat = Math.asin(Y0), lon = Math.atan2(X0, z), u = (lon + 2) * 9, v = (lat + 2) * 9;
        const n1 = fbm(u, v, 6), n2 = fbm(u * 3.1 + 40, v * 3.1 + 17, 4), n3 = fbm(u * 0.6 + 90, v * 0.6 + 5, 3);
        const m0 = mask[o4] / 255 + (n1 - 0.5) * 0.6 + (n3 - 0.5) * 0.35, sea = Math.min(1, Math.max(0, (m0 - 0.3) / 0.42)), ss = sea * sea * (3 - 2 * sea);
        const high = 0.86 + (n2 - 0.5) * 0.16 + (n1 - 0.5) * 0.1, mare = 0.54 + (n2 - 0.5) * 0.14 + (n3 - 0.5) * 0.18 + (1 - mask[o4] / 255) * 0.12;
        let A = high + (mare - high) * ss; A *= 0.88 + 0.12 * Math.pow(z, 0.4);   // faint limb darkening
        D[o4] = Math.min(255, A * 262); D[o4 + 1] = Math.min(255, A * 259); D[o4 + 2] = Math.min(255, A * (250 + ss * 6)); D[o4 + 3] = r2 > 0.994 ? Math.max(0, (1 - r2) / 0.006) * 255 : 255; }
      g.putImageData(img, 0, 0);
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
      // craters: small bright spots everywhere (at full moon craters show as bright, not as shadows)
      g.filter = "blur(0.8px)"; for (let i = 0; i < 320; i++) { const a = rr() * 7, d = Math.sqrt(rr()) * R, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, r = 0.8 + rr() ** 4 * 4;
        g.fillStyle = `rgba(255,255,250,${0.15 + rr() * 0.3})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      // ray craters: Tycho, Copernicus, Kepler, Aristarchus, Proclus, Byrgius
      const rays = (la: number, lo: number, n: number, L: number, al: number, r0: number, lw: number) => { const [x, y] = pj(la, lo);
        g.filter = "blur(2px)"; for (let k = 0; k < n; k++) { const an = rr() * 7, l = R * L * (0.35 + rr() * 0.65); g.strokeStyle = `rgba(255,255,252,${al * (0.5 + rr() * 0.5)})`; g.lineWidth = lw * (0.5 + rr());
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
        const gl = g.createRadialGradient(x, y, 0, x, y, r0 * 3.2); gl.addColorStop(0, "rgba(255,255,252,0.85)"); gl.addColorStop(0.3, "rgba(255,255,252,0.45)"); gl.addColorStop(1, "rgba(255,255,252,0)"); g.fillStyle = gl; g.fillRect(x - r0 * 4, y - r0 * 4, r0 * 8, r0 * 8);
        g.filter = "blur(0.6px)"; g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, y, r0, 0, 7); g.fill(); g.fillStyle = "rgba(175,175,170,0.8)"; g.beginPath(); g.arc(x, y, r0 * 0.45, 0, 7); g.fill(); };
      rays(-43.3, -11.2, 70, 1.3, 0.14, 6, 2); rays(9.6, -20, 30, 0.42, 0.2, 6, 3); rays(8.1, -38, 18, 0.25, 0.18, 4, 2.5); rays(23.7, -47.4, 12, 0.18, 0.2, 4, 2); rays(16.1, 46.8, 10, 0.2, 0.16, 3, 2); rays(-24.5, -65, 10, 0.18, 0.14, 3, 2);
      g.filter = "none";
      // a touch of limb darkening (the full moon is nearly flat-lit) and a faint warm-neutral grade
      const ld = g.createRadialGradient(cx, cy, R * 0.7, cx, cy, R); ld.addColorStop(0, "rgba(0,0,0,0)"); ld.addColorStop(1, "rgba(90,92,100,0.18)"); g.fillStyle = ld; g.fillRect(0, 0, w, h);
      g.restore(); }, 93);
    // glow rings: transparent over the disc, brightest right at the rim, fading out
    const halo = (key: string, f: number, a0: number, col: string) => P.paint(key, 512, 512, (g, w, h) => { const hg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      hg.addColorStop(0, `rgba(${col},0)`); hg.addColorStop(f * 0.97, `rgba(${col},0)`); hg.addColorStop(f, `rgba(${col},${a0})`); hg.addColorStop(f + (1 - f) * 0.25, `rgba(${col},${a0 * 0.4})`); hg.addColorStop(f + (1 - f) * 0.6, `rgba(${col},${a0 * 0.12})`); hg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = hg; g.fillRect(0, 0, w, h); });
    const ring = (key: string, s: number, a0: number, col: string, ro: number) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(key, 22.6 / (s / 2), a0, col), fog: false, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true })); m.scale.setScalar(s); m.renderOrder = ro; moon!.add(m); };
    ring("moonGlowW2", 170, 0.28, "140,190,255", 1); ring("moonGlowT2", 64, 0.45, "225,236,255", 2);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, fog: false, toneMapped: false, depthWrite: false, transparent: true })); sp.material.color.setRGB(1.08, 1.03, 0.93); sp.scale.setScalar(48); sp.renderOrder = 3; moon.add(sp);
    const [mx, my] = o.moon ?? [-40, 150]; moon.position.set(mx * 0.88, my * 0.88, -300); G.add(moon); }
  castleBuild(G, night, { GW, WALL_H, wood, plaster: plasterMat(3, 2, 6) });
  const props = castleProps(G, night), more = castleMore(G, night, { GW, WALL_H, tile, wood });
  return { G, lamps, moon, skyReady, animate: (t: number) => { photo.rotation.y = 2.2 + t * 0.03; grassTime(t); props(t); more(t); trees.forEach((f) => f(t)); lamps.forEach((L, i) => (L.intensity = 3.5 * (1 + 0.1 * Math.sin(t * 9 + i * 2) + 0.05 * Math.sin(t * 23 + i)))); } };
}
