// Small hero props for the garage and the science demos:
//   wallThermostat()   digital wall thermostat reading 68 degF (shot 8): .userData.set(f)
//   wallClock()        Poly Haven wall_clock (CC0) with its three real hands animated: .userData.setTime(h, m, s)
//                      (for the shot 26 time-lapse just drive the hours forward; hands are rotated, never swapped)
//   dialThermometer()  a 30 cm outdoor dial thermometer on a stake (shot 26): .userData.setTemp(f)  (-40..120 degF)
//   tirePlacard()      the door-jamb tire and loading placard reading 35 PSI (shot 21), on a painted jamb plate
// All are built facing +z; mount them by their back (z = 0).
import * as THREE from "three";
import { needPH, ph } from "./phProps";
import { cnv, ctx2, canTex, slab, plastic, steel, paintM, finish, FONT, mesh, rrPath, rnd, chrome } from "./wprops_util";

needPH(["wall_clock"]);
// ---------------------------------------------------------------- thermostat
function seg(g: CanvasRenderingContext2D, ch: string, x: number, y: number, w: number, h: number, col: string, ghost: string) {
  const S: Record<string, number[]> = { "0": [1, 1, 1, 1, 1, 1, 0], "1": [0, 1, 1, 0, 0, 0, 0], "2": [1, 1, 0, 1, 1, 0, 1], "3": [1, 1, 1, 1, 0, 0, 1], "4": [0, 1, 1, 0, 0, 1, 1], "5": [1, 0, 1, 1, 0, 1, 1], "6": [1, 0, 1, 1, 1, 1, 1], "7": [1, 1, 1, 0, 0, 0, 0], "8": [1, 1, 1, 1, 1, 1, 1], "9": [1, 1, 1, 1, 0, 1, 1], " ": [0, 0, 0, 0, 0, 0, 0], "-": [0, 0, 0, 0, 0, 0, 1] };
  const s = S[ch] ?? S[" "], t = w * 0.2, hh = h / 2, sk = w * 0.1;
  const P = (px: number, py: number) => [x + px + sk * (1 - py / h), y + py];
  const R = [[[t, 0], [w - t, 0], [w - t * 1.5, t], [t * 1.5, t]], [[w, t * 0.6], [w, hh - t * 0.4], [w - t, hh - t * 0.9], [w - t, t * 1.4]], [[w, hh + t * 0.4], [w, h - t * 0.6], [w - t, h - t * 1.4], [w - t, hh + t * 0.9]],
    [[t, h], [w - t, h], [w - t * 1.5, h - t], [t * 1.5, h - t]], [[0, hh + t * 0.4], [0, h - t * 0.6], [t, h - t * 1.4], [t, hh + t * 0.9]], [[0, t * 0.6], [0, hh - t * 0.4], [t, hh - t * 0.9], [t, t * 1.4]],
    [[t * 0.8, hh], [t * 1.4, hh - t / 2], [w - t * 1.4, hh - t / 2], [w - t * 0.8, hh], [w - t * 1.4, hh + t / 2], [t * 1.4, hh + t / 2]]];
  R.forEach((pl, i) => { g.fillStyle = s[i] ? col : ghost; g.beginPath(); pl.forEach(([px, py], k) => { const [X, Y] = P(px, py); k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); });
}
export function wallThermostat() {
  const G = new THREE.Group(); G.name = "wallThermostat";
  mesh(slab(0.15, 0.11, 0.006, 0.01, 0.002), paintM("#d9d6cf", 0.6), G, 0, 0, 0.003);                       // wall plate
  mesh(slab(0.132, 0.092, 0.024, 0.014, 0.006, 10), plastic("#f1efe9", 0.45), G, 0, 0, 0.018);            // body
  const c = cnv(512, 300), g = ctx2(c), t = canTex(c);
  const lcd = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.5, roughness: 0.5 }); lcd.userData.noInk = true;
  mesh(slab(0.086, 0.054, 0.002, 0.004, 0.0008), plastic("#2b2d30", 0.4), G, -0.012, 0.004, 0.0302);
  mesh(new THREE.PlaneGeometry(0.08, 0.048), lcd, G, -0.012, 0.004, 0.0315);
  const gl = new THREE.MeshPhysicalMaterial({ color: "#fff", transparent: true, opacity: 0.1, roughness: 0.04, clearcoat: 1, depthWrite: false }); gl.userData.noInk = true; mesh(new THREE.PlaneGeometry(0.082, 0.05), gl, G, -0.012, 0.004, 0.0322).castShadow = false;
  // up / down buttons
  for (const [y, up] of [[0.016, 1], [-0.012, 0]] as [number, number][]) { const sh = new THREE.Shape(); const s = 0.0075; if (up) { sh.moveTo(-s, -s * 0.6); sh.lineTo(s, -s * 0.6); sh.lineTo(0, s * 0.8); } else { sh.moveTo(-s, s * 0.6); sh.lineTo(s, s * 0.6); sh.lineTo(0, -s * 0.8); } sh.closePath();
    const b = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 2 }), plastic("#c9c6bf", 0.5), G, 0.047, y, 0.03); b.name = up ? "up" : "down"; }
  const draw = (f: number) => {
    const bg = g.createLinearGradient(0, 0, 0, 300); bg.addColorStop(0, "#f6e2b8"); bg.addColorStop(1, "#e9cf9c"); g.fillStyle = bg; g.fillRect(0, 0, 512, 300);
    const s = String(Math.round(f)).padStart(2, " "); seg(g, s[0], 70, 40, 120, 210, "#1b1610", "rgba(30,20,10,0.07)"); seg(g, s[1], 215, 40, 120, 210, "#1b1610", "rgba(30,20,10,0.07)");
    g.fillStyle = "#1b1610"; g.lineWidth = 12; g.strokeStyle = "#1b1610"; g.beginPath(); g.arc(378, 72, 18, 0, 7); g.stroke(); g.font = `900 110px ${FONT}`; g.fillText("F", 400, 140);
    g.font = `800 44px ${FONT}`; g.fillText("HEAT", 372, 240); g.font = `700 30px ${FONT}`; g.fillText("INSIDE", 16, 290);
    t.needsUpdate = true; };
  draw(68); G.userData.set = draw; finish(G); return G;
}
// ---------------------------------------------------------------- wall clock (real hands)
export function wallClock() {
  const G = new THREE.Group(); G.name = "wallClock";
  const c = ph(G, "wall_clock", 0, 0, 0);
  const hands: Record<string, { o: THREE.Object3D; rest: number }> = {};
  for (const [k, n] of [["h", "wall_clock_hours_hand"], ["m", "wall_clock_minute_hand"], ["s", "wall_clock_second_hand"]] as [string, string][]) {
    const o = c.getObjectByName(n); if (!o) continue;
    // the hand's own pointing angle = direction of its farthest vertex from the axle (measured, not assumed)
    let best = 0, ang = 0; o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = x * x + y * y; if (d > best) { best = d; ang = Math.atan2(y, x); } } });
    hands[k] = { o, rest: ang };
  }
  // clock angle: 12 o'clock = +y; clockwise = negative rotation about z
  G.userData.setTime = (h: number, m: number, s = 0) => {
    const set = (k: string, frac: number) => { const H = hands[k]; if (!H) return; const target = Math.PI / 2 - frac * Math.PI * 2; H.o.rotation.z = target - H.rest; };
    const tot = h + m / 60 + s / 3600; set("h", (tot % 12) / 12); set("m", ((m + s / 60) % 60) / 60); set("s", (s % 60) / 60);
  };
  G.userData.setTime(10, 10, 0); G.userData.hands = hands; return G;
}
// ---------------------------------------------------------------- outdoor dial thermometer
const TMIN = -40, TMAX = 120, A0 = (225 * Math.PI) / 180, SWEEP = (270 * Math.PI) / 180;
export const thermoAngle = (f: number) => A0 - ((Math.max(TMIN, Math.min(TMAX, f)) - TMIN) / (TMAX - TMIN)) * SWEEP;
function dialFace() {
  const S = 1024, c = cnv(S, S), g = ctx2(c), cx = S / 2, R = S * 0.47;
  const bg = g.createRadialGradient(cx, cx * 0.9, 40, cx, cx, R); bg.addColorStop(0, "#fbfaf6"); bg.addColorStop(1, "#e9e6dd"); g.fillStyle = bg; g.beginPath(); g.arc(cx, cx, R + 20, 0, 7); g.fill();
  // colour bands: blue below freezing, red hot
  const band = (f0: number, f1: number, col: string) => { g.strokeStyle = col; g.lineWidth = 34; g.beginPath(); g.arc(cx, cx, R * 0.86, -thermoAngle(f0), -thermoAngle(f1)); g.stroke(); };
  band(-40, 32, "rgba(60,130,220,0.9)"); band(32, 85, "rgba(120,190,120,0.55)"); band(85, 120, "rgba(220,70,50,0.9)");
  for (let f = TMIN; f <= TMAX; f += 2) { const a = thermoAngle(f), big = f % 10 === 0, l = big ? 60 : 28; g.strokeStyle = "#1b1b1d"; g.lineWidth = big ? 9 : 4;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.95, cx - Math.sin(a) * R * 0.95); g.lineTo(cx + Math.cos(a) * (R * 0.95 - l), cx - Math.sin(a) * (R * 0.95 - l)); g.stroke(); }
  g.fillStyle = "#141416"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let f = TMIN; f <= TMAX; f += 20) { const a = thermoAngle(f); g.font = `900 ${f === 0 ? 96 : 84}px ${FONT}`; g.fillText(String(f), cx + Math.cos(a) * R * 0.62, cx - Math.sin(a) * R * 0.62); }
  g.font = `900 120px ${FONT}`; g.fillText("°F", cx, cx + R * 0.42);
  g.font = `700 40px ${FONT}`; g.fillStyle = "#555"; g.fillText("OUTDOOR", cx, cx + R * 0.66);
  return canTex(c);
}
export function dialThermometer(o: { stake?: boolean } = {}) {
  const G = new THREE.Group(); G.name = "dialThermometer";
  const R = 0.15, head = new THREE.Group(); head.position.y = o.stake === false ? 0 : 0.95; G.add(head);
  const rim = mesh(new THREE.LatheGeometry([[R - 0.004, -0.03], [R + 0.012, -0.03], [R + 0.016, -0.01], [R + 0.016, 0.012], [R + 0.008, 0.02], [R - 0.004, 0.018]].map(([r, y]) => new THREE.Vector2(r, y)), 64), paintM("#f3f2ee", 0.35), head);
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.MeshStandardMaterial({ map: dialFace(), roughness: 0.55 }); face.userData.noInk = true;
  mesh(new THREE.CircleGeometry(R, 64), face, head, 0, 0, -0.012);
  // needle (red, with a counterweight tail) on a centre cap
  const needle = new THREE.Group(); needle.position.z = -0.006; head.add(needle);
  const sh = new THREE.Shape(); sh.moveTo(-0.03, -0.006); sh.lineTo(R * 0.9, -0.0018); sh.lineTo(R * 0.92, 0); sh.lineTo(R * 0.9, 0.0018); sh.lineTo(-0.03, 0.006); sh.closePath();
  mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.0015, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: "#d1231b", roughness: 0.4, metalness: 0.2 }), needle);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 24), chrome(), head, 0, 0, -0.003).rotation.x = Math.PI / 2;
  const gl = new THREE.MeshPhysicalMaterial({ color: "#fff", transparent: true, opacity: 0.12, roughness: 0.03, clearcoat: 1, envMapIntensity: 1.8, depthWrite: false }); gl.userData.noInk = true;
  const dome = mesh(new THREE.SphereGeometry(R * 3, 48, 12, 0, Math.PI * 2, 0, 0.33), gl, head, 0, 0, 0.012 - R * 3 * Math.cos(0.33)); dome.rotation.x = Math.PI / 2; dome.castShadow = false;
  if (o.stake !== false) {
    mesh(new THREE.BoxGeometry(0.03, 0.08, 0.04), steel("#3a3d41", 0.5), G, 0, 0.84, -0.03);
    mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.95, 12), steel("#3a3d41", 0.5), G, 0, 0.4, -0.03);
  }
  G.userData.setTemp = (f: number) => { needle.rotation.z = thermoAngle(f); };
  G.userData.setTemp(68); G.userData.head = head;
  finish(G); dome.castShadow = false; return G;
}
// ---------------------------------------------------------------- tire placard (door jamb)
function placardTex() {
  const W = 1200, H = 800, c = cnv(W, H), g = ctx2(c), r = rnd(4);
  g.fillStyle = "#f4f0e2"; rrPath(g, 0, 0, W, H, 40); g.fill();
  g.fillStyle = "#e7c63a"; rrPath(g, 0, 0, W, 150, 40); g.fill(); g.fillRect(0, 100, W, 50);
  g.fillStyle = "#111"; g.font = `900 64px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TIRE AND LOADING INFORMATION", W / 2, 78);
  g.textAlign = "left"; g.font = `600 30px ${FONT}`; g.fillText("Seating capacity: Total 5  ·  Front 2  ·  Rear 3", 40, 196);
  // table
  g.lineWidth = 5; g.strokeStyle = "#111"; g.strokeRect(30, 240, W - 60, 470); for (const y of [320, 520]) { g.beginPath(); g.moveTo(30, y); g.lineTo(W - 30, y); g.stroke(); }
  for (const x of [250, 610]) { g.beginPath(); g.moveTo(x, 240); g.lineTo(x, 710); g.stroke(); }
  g.font = `800 34px ${FONT}`; g.fillText("TIRE", 60, 282); g.fillText("SIZE", 280, 282); g.fillText("COLD TIRE PRESSURE", 640, 282);
  g.font = `800 44px ${FONT}`; g.fillText("FRONT", 52, 420); g.fillText("REAR", 52, 618);
  g.font = `600 40px ${FONT}`; g.fillText("235/45R18", 270, 420); g.fillText("235/45R18", 270, 618);
  g.font = `900 150px ${FONT}`; g.fillText("35", 640, 430); g.fillText("35", 640, 628); g.font = `900 72px ${FONT}`; g.fillText("PSI", 838, 400); g.fillText("PSI", 838, 598);
  g.font = `600 30px ${FONT}`; g.fillText("240 kPa", 840, 466); g.fillText("240 kPa", 840, 664);
  g.font = `500 24px ${FONT}`; g.fillStyle = "#333"; g.fillText("SEE OWNER'S MANUAL FOR ADDITIONAL INFORMATION", 40, 755);
  // wear: scuffs, a dirty fingerprint, slightly yellowed edges
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(80,70,50,${r() * 0.12})`; g.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 2); }
  const fp = g.createRadialGradient(1080, 690, 5, 1080, 690, 70); fp.addColorStop(0, "rgba(60,55,45,0.16)"); fp.addColorStop(1, "rgba(60,55,45,0)"); g.fillStyle = fp; g.fillRect(1000, 610, 160, 160);
  return canTex(c);
}
export function tirePlacard(o: { plate?: boolean } = {}) {
  const G = new THREE.Group(); G.name = "tirePlacard";
  const W = 0.15, H = 0.1;
  if (o.plate !== false) {
    // painted B-pillar jamb: body colour, a weatherstrip and the door striker
    mesh(slab(0.26, 0.42, 0.012, 0.02, 0.004), paintM("#9b1d22", 0.3), G, 0, 0, -0.006);
    mesh(new THREE.BoxGeometry(0.03, 0.42, 0.02), new THREE.MeshStandardMaterial({ color: "#111214", roughness: 0.85 }), G, -0.115, 0, 0.004);
    const st = mesh(new THREE.TorusGeometry(0.012, 0.004, 10, 20, Math.PI), chrome(), G, 0.07, -0.14, 0.006); st.rotation.z = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.05, 0.03, 0.004), steel("#7d8186", 0.45), G, 0.07, -0.14, 0.002);
  }
  const m = new THREE.MeshPhysicalMaterial({ map: placardTex(), roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 }); m.userData.noInk = true;
  // a sticker is not perfectly flat: a very slight bow and a lifted corner
  const geo = new THREE.PlaneGeometry(W, H, 24, 16), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const lift = Math.max(0, (x - W * 0.42) / (W * 0.08)) * Math.max(0, (-y - H * 0.38) / (H * 0.12)); p.setZ(i, 0.0004 + 0.0003 * Math.cos((x / W) * Math.PI) + lift * 0.0015); }
  geo.computeVertexNormals();
  mesh(geo, m, G, 0.02, 0.06, 0.0005);
  finish(G); return G;
}
