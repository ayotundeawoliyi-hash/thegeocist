// THE NINJA SHORT · two story props for the film.
// teacup(): a celadon yunomi of green tea on the stone that tips over at time t0 (rolls about its rim, a little bounce,
// a rock to rest) and spills a growing pool of tea.  clockScroll(): the painted hanging scroll of the body clock, the
// night curve sinking lowest between two and five; the little guard card slides down it (positions from SCROLL_CURVE).
import * as THREE from "three";
import * as P from "./paint";

export function teacup(p: THREE.Object3D, x: number, y: number, z: number, t0: number, dir = 1, hy = 0, hx = 0) {
  // hy > 0: the cup slips from a hand at height hy (x offset hx), falls, lands at t0 (tea splashes) and then tips
  const G = new THREE.Group(); G.position.set(x, y, z); p.add(G);
  const piv = new THREE.Group(); piv.position.x = dir * 0.036; G.add(piv);   // the rim edge it tips over
  const cup = new THREE.Group(); cup.position.x = -dir * 0.036; piv.add(cup);
  const glaze = new THREE.MeshPhysicalMaterial({ color: "#c4dcbc", roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.4,
    map: P.paint("celadon", 256, 128, (g, w, h, rr) => { g.fillStyle = "#b4ccaa"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? "90,120,96" : "220,236,214"},${rr() * 0.12})`; g.fillRect(rr() * w, rr() * h, 2, 2); }
      g.strokeStyle = "rgba(60,80,70,0.25)"; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const yy = rr() * h; g.beginPath(); g.moveTo(rr() * w, yy); g.lineTo(rr() * w, yy + (rr() - 0.5) * 20); g.stroke(); }   // crackle
      const gr = g.createLinearGradient(0, h * 0.8, 0, h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(150,110,70,0.9)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 4) });
  const pts = [[0.0, 0], [0.026, 0], [0.027, 0.006], [0.024, 0.008], [0.03, 0.012], [0.036, 0.05], [0.038, 0.078], [0.036, 0.08], [0.033, 0.078], [0.031, 0.05], [0.026, 0.014], [0, 0.012]].map(([a, b]) => new THREE.Vector2(a, b));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), glaze); body.castShadow = true; body.receiveShadow = true; cup.add(body);
  // breakage (only for a cup dropped from a hand): five curved wall shards and the foot ring, which burst outward on impact,
  // hop once on the stone, skid and come to rest lying on their sides. Each shard is a slice of the same lathe profile.
  const shards: { m: THREE.Mesh; a: number; sp: number; vy: number; spin: number; rest: number }[] = [];
  if (hy > 0) {
    const wallPts = pts.slice(0, 9);
    const cuts = [[0.1, 1.25, 1.0], [1.35, 1.05, 0.8], [2.4, 1.45, 1.1], [3.85, 1.15, 0.9], [5.0, 1.2, 1.0]];
    cuts.forEach(([ps, pl, k], i) => {
      const g = new THREE.LatheGeometry(wallPts.map((v) => new THREE.Vector2(v.x, Math.min(v.y, 0.03 + 0.05 * k))), 10, ps, pl);
      const m = new THREE.Mesh(g, glaze); (m.material as THREE.Material).side = THREE.DoubleSide; m.castShadow = true; m.visible = false; G.add(m);
      shards.push({ m, a: ps + pl / 2, sp: 0.32 + 0.12 * ((i * 7) % 5) / 4, vy: 0.7 + 0.25 * ((i * 3) % 4) / 3, spin: (i % 2 ? 1 : -1) * (9 + i * 2), rest: (i % 2 ? 1 : -1) * Math.PI / 2 });
    });
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.026, 0.014, 20), glaze); foot.castShadow = true; foot.visible = false; G.add(foot);
    shards.push({ m: foot, a: 0.7, sp: 0.06, vy: 0.25, spin: 3, rest: 0 });
  }
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.031, 32), new THREE.MeshStandardMaterial({ color: "#6a8a2a", roughness: 0.15 })); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.064; cup.add(tea);
  // the spill: an uneven puddle that runs out of the cup's mouth (a blob with a tongue along the tip direction and a
  // thin rivulet that finds the joint in the paving), glossy, with a darker rim where the tea is deeper
  const blob = P.paint("teapool", 256, 256, (g, w, h, rr) => {
    g.clearRect(0, 0, w, h); const cx = w * 0.22, cy = h * 0.5;
    const lobe = (x: number, y: number, r: number) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.82, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    lobe(cx, cy, 34); for (let i = 0; i < 9; i++) lobe(cx + 18 + i * 13, cy + Math.sin(i * 1.7) * 14, 30 - i * 1.6);   // the main tongue
    lobe(cx + 40, cy - 34, 18); lobe(cx + 70, cy + 32, 16);
    g.strokeStyle = "rgba(255,255,255,1)"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(cx + 140, cy + 6); g.bezierCurveTo(cx + 170, cy + 10, cx + 185, cy + 40, cx + 215, cy + 44); g.stroke();   // rivulet
  }, 7);
  const tint = P.paint("teacol", 256, 256, (g, w, h) => { g.fillStyle = "#8a9a34"; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w * 0.22, h * 0.5, 0, w * 0.22, h * 0.5, w * 0.8); gr.addColorStop(0, "rgba(70,90,20,0.9)"); gr.addColorStop(1, "rgba(150,170,70,0.2)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 8);
  const poolGeo = new THREE.PlaneGeometry(0.75, 0.75); poolGeo.translate(0.375 - 0.75 * 0.22, 0, 0);   // grows out from the cup's mouth
  const pool = new THREE.Mesh(poolGeo, new THREE.MeshPhysicalMaterial({ map: tint, alphaMap: blob, transparent: true, opacity: 0.9, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.rotation.z = dir > 0 ? 0 : Math.PI; pool.position.set(dir * 0.07, 0.004, 0.0); pool.scale.set(0.001, 0.001, 1); G.add(pool);
  // steam: a few soft wisps rising off the hot tea and fading
  const wispT = P.paint("wisp", 64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 9);
  const wisps = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: wispT, transparent: true, depthWrite: false, opacity: 0 })); m.scale.set(0.06, 0.09, 1); G.add(m); return m; });
  const fallT = hy > 0 ? Math.sqrt((2 * hy) / 9.8) : 0;
  const drops: { m: THREE.Mesh; v: THREE.Vector3 }[] = [];
  const dm = new THREE.MeshPhysicalMaterial({ color: "#8aa83a", roughness: 0.05, clearcoat: 1 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.3 * Math.sin(i * 7), sp = 0.5 + 0.5 * ((i * 37) % 10) / 10;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.006 + 0.004 * (i % 3), 8, 6), dm); m.visible = false; G.add(m);
    drops.push({ m, v: new THREE.Vector3(Math.cos(a) * sp * 0.9, 1.1 + 0.9 * ((i * 53) % 10) / 10, Math.sin(a) * sp * 0.9) }); }
  return (t: number) => { const u = t - t0;
    if (hy > 0) { const fu = t - (t0 - fallT); G.visible = fu >= 0;
      const q = Math.min(1, Math.max(0, fu / fallT)); G.position.y = y + hy * (1 - q * q); G.position.x = x + hx * (1 - q);
      cup.rotation.z = u < 0 ? -dir * 0.45 * Math.sin(Math.PI * q) : 0;   // it wobbles as it falls
      for (const d of drops) { const w = u; d.m.visible = w > 0 && w < 0.42;
        if (d.m.visible) d.m.position.set(dir * 0.04 + d.v.x * w, 0.07 + d.v.y * w - 4.9 * w * w, d.v.z * w); }
      if (u < 0) return;
      if (shards.length) { cup.visible = false;
        for (const sh of shards) { sh.m.visible = true; const t1 = (2 * sh.vy) / 9.8, vy2 = sh.vy * 0.28, t2 = (2 * vy2) / 9.8;
          let y = 0, d = 0;
          if (u < t1) { y = sh.vy * u - 4.9 * u * u; d = sh.sp * u; }
          else if (u < t1 + t2) { const w = u - t1; y = vy2 * w - 4.9 * w * w; d = sh.sp * t1 + sh.sp * 0.45 * w; }
          else { const w = Math.min(0.25, u - t1 - t2); d = sh.sp * t1 + sh.sp * 0.45 * t2 + sh.sp * 0.3 * (w - w * w / 0.5); }
          sh.m.position.set(Math.sin(sh.a) * d, 0.004 + Math.max(0, y), Math.cos(sh.a) * d);
          const st = Math.min(u, t1 + t2), settle = Math.min(1, Math.max(0, (u - t1) / (t2 + 0.12)));
          sh.m.rotation.set(sh.rest * settle + sh.spin * st * 0.15 * (1 - settle), sh.spin * st * 0.35, sh.spin * st * 0.2 * (1 - settle)); }
        tea.visible = false; const k = Math.min(1, u / 0.8), s = 0.001 + Math.pow(k, 0.5); pool.scale.set(s * 0.8, 0.5 + 0.5 * s, 1); pool.position.set(-0.08, 0.004, 0);
        wisps.forEach((m, i) => { const w = ((u - 0.25 - i * 0.18) % 0.9 + 0.9) % 0.9; const on = u > 0.25 + i * 0.18;
          m.material.opacity = on ? 0.5 * Math.sin(Math.PI * w / 0.9) : 0; m.position.set(0.04 + i * 0.035, 0.02 + w * 0.22, (i % 2 ? 0.02 : -0.02) + 0.03 * Math.sin(u * 3 + i)); m.scale.set(0.05 + w * 0.08, 0.08 + w * 0.1, 1); });
        return; } }
    let a = 0;
    if (u > 0) { const q = Math.min(1, u / 0.22); a = q * q * (Math.PI / 2 - 0.12); if (u > 0.22) a = Math.PI / 2 - 0.12 + 0.05 * Math.sin(Math.min(1, (u - 0.22) / 0.3) * Math.PI) * Math.exp(-(u - 0.22) * 4); }
    piv.rotation.z = -dir * a; tea.visible = u < 0.15;
    const roll = u > 0.3 ? Math.min(0.06, (u - 0.3) * 0.12) : 0; G.position.x = x + dir * roll;
    const k = u > 0.1 ? Math.min(1, (u - 0.1) / 0.9) : 0; const s = 0.001 + Math.pow(k, 0.55); pool.scale.set(s, 0.35 + 0.65 * s, 1);   // gushes out fast, then creeps
    wisps.forEach((m, i) => { const w = ((u - 0.25 - i * 0.18) % 0.9 + 0.9) % 0.9; const on = u > 0.25 + i * 0.18;
      m.material.opacity = on ? 0.5 * Math.sin(Math.PI * w / 0.9) : 0; m.position.set(dir * (0.08 + i * 0.035), 0.02 + w * 0.22, (i % 2 ? 0.02 : -0.02) + 0.03 * Math.sin(u * 3 + i)); m.scale.set(0.05 + w * 0.08, 0.08 + w * 0.1, 1); }); };
}

/** a garden rock: a lumpy grey stone, flattish top at about h, castShadow (a guard sits on it) */
export function gardenRock(p: THREE.Object3D, x: number, z: number, r = 0.38, h = 0.42) {
  const geo = new THREE.IcosahedronGeometry(1, 3); const pos = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i);
    const n = 1 + 0.12 * Math.sin(v.x * 5.1 + v.z * 3.3) + 0.08 * Math.sin(v.y * 7.7 + v.x * 2.1) + 0.05 * Math.sin(v.z * 11.3);
    v.multiplyScalar(n); if (v.y > 0.42) v.y = 0.42 + (v.y - 0.42) * 0.15; if (v.y < -0.2) v.y = -0.2; pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const tex = P.paint("rockskin", 256, 256, (g, w, hh, rr) => { g.fillStyle = "#9a9288"; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? "40,44,52" : "210,214,220"},${rr() * 0.18})`; g.fillRect(rr() * w, rr() * hh, 3, 3); }
    g.fillStyle = "rgba(80,120,50,0.55)"; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(rr() * w, hh * (0.6 + rr() * 0.4), 4 + rr() * 10, 0, 7); g.fill(); } }, 4);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#c8bcae", map: tex, roughness: 0.95 }));
  m.scale.set(r * 1.25, h / 0.45, r * 0.9); m.rotation.y = 0.6; m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}

/** a pale moth that flutters in, lands on (x, y, z) - a guard's nose - at t0 + 0.6, takes off at t0 + 0.7, loops out of
 *  frame and brushes past the nose again at t0 + 1.85 before leaving. Wings flap at ~14 Hz; a soft glow keeps it visible at night. */
export function moth(p: THREE.Object3D, x: number, y: number, z: number, t0: number) {
  const G = new THREE.Group(); G.scale.setScalar(1.9); p.add(G);
  const mat = new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: "#e8d8a8", emissiveIntensity: 0.3, side: THREE.DoubleSide, roughness: 0.8,
    map: P.paint("mothwing", 128, 128, (g, w, h) => { g.fillStyle = "#f2e6c8"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(120,96,70,0.5)";
      g.beginPath(); g.arc(w * 0.55, h * 0.45, 12, 0, 7); g.fill(); g.strokeStyle = "rgba(90,70,50,0.6)"; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, i * h / 3); g.stroke(); } }, 4) });
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.quadraticCurveTo(0.05, 0.045, 0.075, 0.02); wing.quadraticCurveTo(0.06, -0.03, 0, -0.012);
  const wg = new THREE.ShapeGeometry(wing); const L = new THREE.Mesh(wg, mat), R = new THREE.Mesh(wg, mat); R.scale.x = -1;
  const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(L); pr.add(R); G.add(pl, pr);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.03, 4, 8), new THREE.MeshStandardMaterial({ color: "#6a5440" })); G.add(body);
  const K: [number, number, number, number][] = [[-0.1, 0.7, 0.3, 0.25], [0.6, 0, 0, 0.05], [0.7, 0, 0, 0.05], [1.0, -0.55, 0.3, 0.25], [1.4, -1.1, 0.7, 0.35],
    [1.6, 0.9, 0.25, 0.3], [1.85, 0.06, 0.03, 0.06], [2.2, -0.8, 0.6, 0.4], [2.5, -1.4, 0.9, 0.5]];
  return (t: number) => { const u = t - t0; G.visible = u > -0.1 && u < 2.5;
    if (!G.visible) return;
    let i = 0; while (i < K.length - 2 && K[i + 1][0] < u) i++;
    const a = K[i], b = K[i + 1], q = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0]))), e = q * q * (3 - 2 * q);
    const wob = u > 0.6 && u < 0.7 ? 0 : 1;
    G.position.set(x + a[1] + (b[1] - a[1]) * e + wob * 0.02 * Math.sin(u * 23), y + a[2] + (b[2] - a[2]) * e + wob * 0.025 * Math.sin(u * 17 + 1), z + a[3] + (b[3] - a[3]) * e);
    const fl = wob ? 0.9 * Math.sin(u * 88) : 0.25; pl.rotation.y = fl; pr.rotation.y = -fl; G.rotation.z = 0.3 * Math.sin(u * 5); };
}

/** a house fly, cartoon-sized so it reads on a phone: a glossy black body with red eyes and two blurred wings. It buzzes
 *  round (cx, cy, cz) in jerky loops (fast sines plus sudden darts), lands on (lx, ly, lz) between l0 and l1 (wings folded,
 *  rubbing its front legs), then takes off again. A faint dark spot under it on the floor keeps it in the room. */
export function houseFly(p: THREE.Object3D, cx: number, cy: number, cz: number, lx: number, ly: number, lz: number, l0: number, l1: number) {
  const G = new THREE.Group(); p.add(G);
  const black = new THREE.MeshStandardMaterial({ color: "#14141a", roughness: 0.25, metalness: 0.2 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.016, 4, 10), black); body.rotation.z = Math.PI / 2; G.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 12, 10), black); head.position.x = 0.015; G.add(head);
  const eyeM = new THREE.MeshStandardMaterial({ color: "#a8231c", roughness: 0.3, emissive: "#300806" });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 10, 8), eyeM); e.position.set(0.018, 0.003, s * 0.005); G.add(e); }
  const wingM = new THREE.MeshBasicMaterial({ color: "#e8eef4", transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.quadraticCurveTo(-0.012, 0.016, -0.026, 0.012); wing.quadraticCurveTo(-0.02, 0.0, 0, 0);
  const wl = new THREE.Group(), wr = new THREE.Group(); for (const [g, s] of [[wl, 1], [wr, -1]] as [THREE.Group, number][]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(wing), wingM); m.rotation.x = -s * Math.PI / 2; g.add(m); g.position.set(0.004, 0.006, 0); G.add(g); }
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.22, depthWrite: false }));
  spot.rotation.x = -Math.PI / 2; p.add(spot);
  G.scale.setScalar(3.0);
  const fpos = (t: number) => new THREE.Vector3(
    cx + 0.2 * Math.sin(1.7 * t) + 0.07 * Math.sin(5.3 * t + 1) + 0.04 * Math.sign(Math.sin(2.1 * t)) * Math.abs(Math.sin(9 * t)),
    cy + 0.06 * Math.sin(2.3 * t) + 0.03 * Math.sin(7.1 * t + 2),
    cz + 0.16 * Math.cos(1.3 * t) + 0.06 * Math.sin(4.7 * t + 2));
  return (t: number) => {
    const L = new THREE.Vector3(lx, ly, lz); let pos = fpos(t), k = 0;
    if (t > l0 - 0.35 && t < l1 + 0.35) k = t < l0 ? (t - (l0 - 0.35)) / 0.35 : t > l1 ? 1 - (t - l1) / 0.35 : 1;
    k = k * k * (3 - 2 * k); pos = pos.lerp(L, k);
    const ahead = fpos(t + 1 / 30).lerp(L, k); G.position.copy(pos);
    const d = ahead.sub(pos); if (k < 0.98 && d.lengthSq() > 1e-8) G.rotation.set(0, Math.atan2(-d.z, d.x), 0.2 * Math.sin(t * 11));
    else G.rotation.set(0, 0.6, 0);
    const landed = k > 0.98, flap = landed ? 0 : Math.sin(t * 30 * Math.PI * 0.93);   // aliasing on purpose: a shimmering blur
    wl.rotation.x = landed ? 0.15 : 0.9 * flap; wr.rotation.x = landed ? -0.15 : -0.9 * flap; wingM.opacity = landed ? 0.55 : 0.32;
    head.rotation.z = landed ? 0.08 * Math.sin(t * 20) : 0;
    spot.position.set(pos.x, 0.07, pos.z); spot.scale.setScalar(Math.max(0.4, 1.2 - pos.y * 1.5)); (spot.material as THREE.MeshBasicMaterial).opacity = 0.18 * Math.max(0.2, 1 - pos.y * 1.4); };
}

/** a guard's spear let go as he falls asleep: a rigid pole that topples about its butt under gravity (theta'' = 3g/2L sin theta),
 *  slaps onto the ground, bounces twice and lies still. (x, z) = the butt on the ground, dir = the compass way the tip falls
 *  (radians, atan2(dz, dx)), t0 = the moment the hand lets go (film time), th0 = how far it already leans then. Before t0 it is
 *  hidden (the card still draws the spear in his hand); t0 far in the past = a spear already lying on the ground. */
export function fallingSpear(p: THREE.Object3D, x: number, z: number, dir: number, t0: number, th0 = 0.2, L = 1.8, y0 = 0) {
  const G = new THREE.Group(); G.position.set(x, y0 + 0.016, z); G.rotation.y = -dir; p.add(G);
  const piv = new THREE.Group(); G.add(piv);
  const ink = new THREE.MeshBasicMaterial({ color: "#241726", side: THREE.BackSide });
  const wood = new THREE.MeshStandardMaterial({ color: "#d0a040", roughness: 0.55 });
  const steel = new THREE.MeshStandardMaterial({ color: "#dfe6ee", roughness: 0.25, metalness: 0.6 });
  const red = new THREE.MeshStandardMaterial({ color: "#b8323a", roughness: 0.7 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, outline = 0.006) => {
    const a = new THREE.Mesh(geo, m); a.position.y = y; a.castShadow = true; piv.add(a);
    if (outline) { const o = new THREE.Mesh(geo, ink); o.scale.setScalar(1 + outline / 0.02); o.position.y = y; piv.add(o); } return a; };
  add(new THREE.CylinderGeometry(0.014, 0.016, L - 0.2, 10), wood, (L - 0.2) / 2);
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), red, L - 0.2, 0.004);
  const blade = add(new THREE.ConeGeometry(0.03, 0.2, 4), steel, L - 0.08, 0.004); blade.scale.z = 0.35;
  // integrate the topple once, 600 steps a second
  const dt = 1 / 600, T: number[] = []; let th = th0, w = 0.25, rests = 0;
  for (let i = 0; i < 600 * 4; i++) { if (rests < 3) { w += (3 * 9.8 / (2 * L)) * Math.sin(th) * dt; th += w * dt;
      if (th >= Math.PI / 2) { th = Math.PI / 2; w = -w * (rests === 0 ? 0.22 : 0.15); rests++; if (Math.abs(w) < 0.05) rests = 3; } } T.push(th); }
  return (t: number) => { const u = t - t0; G.visible = u >= 0; if (u < 0) return;
    const i = Math.min(T.length - 1, Math.floor(u * 600)); piv.rotation.z = -T[i]; };
}

// the curve: hours from 10 pm (left) to noon (right); alertness lowest at 3:30 am
export const SCROLL = { x: 0, y: 1.5, z: -7.2, w: 1.3, h: 2.1 };
export const alert = (hr: number) => 0.5 - 0.45 * Math.cos((2 * Math.PI * (hr - 3.5)) / 24);
/** a point on the painted curve in world metres, hr in [-2, 12] */
export function curvePt(hr: number): [number, number] { const u = (hr + 2) / 14; return [SCROLL.x - 0.48 + 0.96 * u, SCROLL.y - 0.62 + 1.12 * alert(hr)]; }

export function clockScroll(p: THREE.Object3D) {
  const { x, y, z, w, h } = SCROLL, PX = 512, PY = Math.round((512 * h) / w);
  const map = P.paint("clockscroll", PX, PY, (g, W, H, rr) => {
    // aged paper with a silk mount (blue-grey brocade bands top and bottom)
    g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? "120,90,50" : "255,250,235"},${rr() * 0.06})`; g.fillRect(rr() * W, rr() * H, 1 + rr() * 3, 1 + rr() * 3); }
    for (const [y0, hh] of [[0, 0.12], [0.88, 0.12]]) { g.fillStyle = "#3a4a6a"; g.fillRect(0, y0 * H, W, hh * H); g.fillStyle = "rgba(220,190,110,0.5)";
      for (let i = 0; i < 60; i++) { const cx = rr() * W, cy = (y0 + rr() * hh) * H; g.beginPath(); g.arc(cx, cy, 2 + rr() * 3, 0, 7); g.fill(); } }
    g.fillStyle = "#c9a85a"; g.fillRect(0, 0.12 * H, W, 4); g.fillRect(0, 0.88 * H - 4, W, 4);
    // world (m) -> canvas
    const X = (wx: number) => ((wx - (x - w / 2)) / w) * W, Y = (wy: number) => ((y + h / 2 - wy) / h) * H;
    // night wash: deep blue from 10 pm to 6 am fading into dawn, the low hours (2-5) a darker band
    const [n0] = curvePt(-2), [n1] = curvePt(6), [n2] = curvePt(12), [b0] = curvePt(2), [b1] = curvePt(5);
    const top = Y(y + 0.62), bot = Y(y - 0.66);
    const sky = g.createLinearGradient(X(n0), 0, X(n2), 0); sky.addColorStop(0, "rgba(40,60,120,0.55)"); sky.addColorStop((n1 - n0) / (n2 - n0) - 0.08, "rgba(40,60,120,0.45)"); sky.addColorStop((n1 - n0) / (n2 - n0) + 0.06, "rgba(240,180,90,0.35)"); sky.addColorStop(1, "rgba(250,220,140,0.2)");
    g.fillStyle = sky; g.fillRect(X(n0), top, X(n2) - X(n0), bot - top);
    g.fillStyle = "rgba(20,24,60,0.35)"; g.fillRect(X(b0), top, X(b1) - X(b0), bot - top);
    // moon and sun painted in the corners of the picture
    g.fillStyle = "#f4efd8"; g.beginPath(); g.arc(X(n0) + 30, top + 30, 16, 0, 7); g.fill(); g.fillStyle = "rgba(40,60,120,0.9)"; g.beginPath(); g.arc(X(n0) + 38, top + 25, 14, 0, 7); g.fill();
    g.fillStyle = "#e0602a"; g.beginPath(); g.arc(X(n2) - 30, top + 30, 15, 0, 7); g.fill();
    // axis and hour marks in ink
    g.strokeStyle = "#2a1e18"; g.lineWidth = 3; g.beginPath(); g.moveTo(X(n0), bot); g.lineTo(X(n2), bot); g.stroke();
    g.font = "bold 22px serif"; g.fillStyle = "#2a1e18"; g.textAlign = "center";
    for (let hr = -2; hr <= 12; hr += 2) { const [px] = curvePt(hr); g.beginPath(); g.moveTo(X(px), bot); g.lineTo(X(px), bot + 9); g.stroke(); const lab = ((hr + 24) % 12) || 12; g.fillText(String(lab), X(px), bot + 32); }
    g.font = "bold 18px serif"; g.fillText("AM", X(curvePt(4)[0]), bot + 54);
    // the curve: a thick red brush line, wobbling slightly like ink
    g.strokeStyle = "#b8231c"; g.lineCap = "round"; g.lineJoin = "round";
    for (const [lw, al] of [[11, 0.25], [7, 0.95]] as const) { g.lineWidth = lw; g.globalAlpha = al; g.beginPath();
      for (let k = 0; k <= 140; k++) { const hr = -2 + (14 * k) / 140, [px, py] = curvePt(hr); const wob = Math.sin(k * 0.9) * 0.6; k ? g.lineTo(X(px), Y(py) + wob) : g.moveTo(X(px), Y(py)); } g.stroke(); }
    g.globalAlpha = 1;
    // a red seal stamp at the bottom
    g.fillStyle = "rgba(190,30,30,0.85)"; g.fillRect(W - 70, Y(y - 0.78) - 10, 40, 40); g.fillStyle = "#e9dcc0"; g.font = "bold 26px serif"; g.fillText("刻", W - 50, Y(y - 0.78) + 20);
  }, 12);
  const G = new THREE.Group(); p.add(G);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.9 })); paper.position.set(x, y, z); paper.receiveShadow = true; G.add(paper);
  for (const [yy, r] of [[y + h / 2 + 0.02, 0.025], [y - h / 2 - 0.03, 0.035]]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w + 0.12, 16), new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.5 })); rod.rotation.z = Math.PI / 2; rod.position.set(x, yy, z + 0.01); rod.castShadow = true; G.add(rod);
    for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.4, 0.04, 16), new THREE.MeshStandardMaterial({ color: "#c9a04a", roughness: 0.3, metalness: 0.7 })); cap.rotation.z = Math.PI / 2; cap.position.set(x + s * (w / 2 + 0.07), yy, z + 0.01); G.add(cap); }
  }
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x - w / 2 + 0.1, y + h / 2 + 0.03, z + 0.01), new THREE.Vector3(x, y + h / 2 + 0.35, z), new THREE.Vector3(x + w / 2 - 0.1, y + h / 2 + 0.03, z + 0.01)]), 20, 0.006, 6), new THREE.MeshStandardMaterial({ color: "#6a3a2a" })); G.add(cord);
  return G;
}

/** paper floor lanterns (andon) at [x, z] points: a black lacquer frame, glowing washi sides, a warm point light that
 *  breathes a little like a candle flame. Returns the flicker animation. */
export function hallLanterns(p: THREE.Object3D, pts: number[][]) {
  const lights: THREE.PointLight[] = [];
  const paper = new THREE.MeshStandardMaterial({ color: "#fff1d0", emissive: "#ffb45a", emissiveIntensity: 1.6, roughness: 0.9,
    map: P.paint("washi", 128, 256, (g, w, h, rr) => { g.fillStyle = "#fff4dc"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,40,20,0.5)"; g.lineWidth = 3;
      for (let y = 0; y <= h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(160,120,60,${rr() * 0.08})`; g.fillRect(rr() * w, rr() * h, 3, 1); } }, 5) });
  const frame = new THREE.MeshStandardMaterial({ color: "#1c1210", roughness: 0.4 });
  for (const [x, z] of pts) {
    const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
    for (const [dx, dz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.78, 0.025), frame); leg.position.set(dx, 0.39, dz); leg.castShadow = true; g.add(leg); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.24), paper); box.position.y = 0.5; g.add(box);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.03, 0.29), frame); top.position.y = 0.73; g.add(top);
    const L = new THREE.PointLight("#ffb060", 2.6, 4.5, 1.6); L.position.set(0, 0.55, 0); g.add(L); lights.push(L);
  }
  return (t: number) => lights.forEach((L, i) => { L.intensity = 2.6 * (1 + 0.06 * Math.sin(t * 9.1 + i * 2) + 0.04 * Math.sin(t * 23.7 + i)); });
}

/** a lacquer tea tray slipping from a sleeper's hand at time t0: it drops from height y0 (tilted toward dir), slaps flat on
 *  the floor with two small bounces and a little skid; the cup is thrown off, tumbles, rolls to rest on its side and the
 *  tea spreads in a pool.  dir = travel heading in the floor plane (atan2(dz, dx)). */
export function fallingTray(root: THREE.Object3D, x: number, y0: number, z: number, t0: number, dir = 1.57, ry = 0.3, fy = 0) {
  const p = new THREE.Group(); p.position.y = fy; root.add(p); y0 -= fy;   // fy: the floor surface height
  const ink = new THREE.MeshBasicMaterial({ color: "#241726", side: THREE.BackSide });
  const red = new THREE.MeshStandardMaterial({ color: "#1c1214", roughness: 0.2 }), blk = new THREE.MeshStandardMaterial({ color: "#d8a838", roughness: 0.3, metalness: 0.5 });   // black lacquer, gold rim: reads on the red carpet
  const cream = new THREE.MeshStandardMaterial({ color: "#f2ece0", roughness: 0.35 }), green = new THREE.MeshStandardMaterial({ color: "#7a9a3a", roughness: 0.15 });
  const outl = (m: THREE.Mesh, k = 1.06) => { const o = new THREE.Mesh(m.geometry, ink); o.scale.setScalar(k); m.add(o); };
  const ux = Math.cos(dir), uz = Math.sin(dir);
  // the tray
  const T = new THREE.Group(); p.add(T);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.31), red); base.castShadow = true; T.add(base); outl(base, 1.04);
  for (const [w, d, px, pz] of [[0.46, 0.018, 0, 0.146], [0.46, 0.018, 0, -0.146], [0.018, 0.31, 0.221, 0], [0.018, 0.31, -0.221, 0]] as number[][]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), blk); r.position.set(px, 0.022, pz); r.castShadow = true; T.add(r); }
  // the cup (rides on the tray, then flies off)
  const C = new THREE.Group(); p.add(C);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.085, 18), cream); cup.castShadow = true; C.add(cup); outl(cup, 1.08);
  const teaTop = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), green); teaTop.rotation.x = -Math.PI / 2; teaTop.position.y = 0.03; C.add(teaTop);
  // pool + a few splash drops
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ color: "#6f8f32", roughness: 0.08, transparent: true, opacity: 0.9 }));
  pool.rotation.x = -Math.PI / 2; pool.userData.noPaint = true; p.add(pool);
  const drops: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), green); d.userData.noPaint = true; p.add(d); drops.push(d); }
  // tray motion: fall (gravity), tilt settles to flat, bounces 30% then 12%, skid decays
  const g = 9.8, tf = Math.sqrt((2 * (y0 - 0.01)) / g);
  const trayY = (u: number) => { if (u < tf) return y0 - 0.5 * g * u * u;
    let v = g * tf * 0.3, s = u - tf; const b1 = (2 * v) / g; if (s < b1) return 0.01 + v * s - 0.5 * g * s * s;
    s -= b1; v *= 0.4; const b2 = (2 * v) / g; if (s < b2) return 0.01 + v * s - 0.5 * g * s * s; return 0.01; };
  const skid = (u: number) => 0.22 * (1 - Math.exp(-u * 3.2));
  // cup: launched off at landing, tumbles and rolls to rest
  const cl = tf, cv = 0.55, cvy = 0.8;
  return (t: number) => {
    const u = Math.max(0, t - t0), on = t >= t0 - 30;
    T.visible = C.visible = on; const s = skid(u);
    const tilt = u < tf ? 0.5 * (1 - u / tf) + 0.15 : Math.max(0, 0.15 * Math.cos((u - tf) * 18) * Math.exp(-(u - tf) * 7));
    T.position.set(x + ux * s, trayY(u) + 0.009, z + uz * s); T.rotation.set(0, ry, 0); T.rotateOnWorldAxis(new THREE.Vector3(-uz, 0, ux), t < t0 ? 0.65 : tilt);
    if (t < t0) { T.position.y = y0; }
    if (u < cl) { C.position.set(T.position.x, T.position.y + 0.05, T.position.z); C.rotation.set(0, 0, 0); C.rotateOnWorldAxis(new THREE.Vector3(-uz, 0, ux), t < t0 ? 0.65 : 0.5 * (1 - u / tf) + 0.15); teaTop.visible = true; }
    else { const v = u - cl, run = cv * (1 - Math.exp(-v * 2.2)) / 2.2;
      const yy = Math.max(0.035, 0.06 + cvy * v - 0.5 * g * v * v);
      C.position.set(T.position.x + ux * (0.12 + run), yy, T.position.z + uz * (0.12 + run));
      C.rotation.set(0, ry + 0.8, 0); C.rotateOnWorldAxis(new THREE.Vector3(-uz, 0, ux), Math.min(Math.PI / 2, v * 9)); teaTop.visible = v < 0.05; }
    const pv = u - cl; pool.visible = pv > 0.05; const pr = 0.03 + 0.2 * (1 - Math.exp(-Math.max(0, pv) * 1.6));
    pool.scale.set(pr * 1.3, pr, 1); pool.position.set(T.position.x + ux * 0.2, 0.006, T.position.z + uz * 0.2);
    drops.forEach((d, i) => { const a = i * 1.05 + 0.4, dv = pv; d.visible = dv > 0 && dv < 0.35;
      d.position.set(T.position.x + ux * 0.15 + Math.cos(a) * dv * 0.7, Math.max(0.01, 0.05 + 1.4 * dv - 0.5 * g * dv * dv * 2), T.position.z + uz * 0.15 + Math.sin(a) * dv * 0.7); });
  };
}
