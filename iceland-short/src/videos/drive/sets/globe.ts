// set module "globe": three places.
//  - globe (third @19.00 night, ruled @42.04 golden): a big cartoon globe in the sky. THIRD: it spins down from the
//    Pacific; the left-driving countries flash on glowing blue (Japan, NZ, Australia, Indonesia, Malaysia, Thailand,
//    India, southern Africa, UK + Ireland, the Caribbean) + a "1/3 DRIVE LEFT" ribbon. RULED: a toy sailing ship crosses
//    the Caribbean on the globe's sea (Jamaica lights up as it passes), then the camera cranes out while the globe
//    swings east and blue spreads to southern Africa, India, Malaysia, Australia, New Zealand.
//  - warroom (napoleon @39.00 dusk): an open campaign pavilion; the general shoves red arrow tokens across a parchment
//    map of Europe; the roads flip RED in a wave out of Paris; Britain's roads across the Channel glow BLUE and he
//    eyes them suspiciously.
//  - skyhome (tourist2 @55.28 golden): a glossy airliner flies home over a sea of sunset clouds; the camera swoops to
//    the tourist's window seat.
import * as THREE from "three";
import { SetModule, Cam, V3, cl, ease, ease5, out3, lerp, lerp3, fz, keys, Key } from "../core";
import type { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, grassTex, rep, tree, bush, hills, Batch, rbox, lit, mesh, lumpy, sticker, ctex, fit, LAT, metal, woodTex, channelTex, gloss } from "../kit";
import { mapTex, mapMask, mapUV, CITY, MW, MH } from "./globe_paint";
import { GR, ll, makeGlobe, makeShip, waveFlags, makeSatellite, makePlane, WINX, WINY, candle, soldiers, arrowToken, toyCannon, crateTex, BRASS, flagTex, Globe, Plane } from "./globe_props";

// =====================================================================================================================
// GLOBE (third + ruled)
// =====================================================================================================================
let GL: { globe: Globe; tilt: THREE.Group; shipPose: THREE.Group; ship: THREE.Group; root: THREE.Group } | null = null;
const T3 = 19.0, TR = 42.04;
/** which way the globe faces the camera: [front lon, front lat, axis lean] */
function front(t: number): [number, number, number] {
  if (t < 30) return [58 + 122 * Math.exp(-1.55 * (t - T3)), 16 - 4 * cl((t - T3) / 1.9), 0.3];
  const k = ease5((t - 42.32) / 2.0);
  return [lerp(-74, 84, k), lerp(-50, -6, ease((t - 42.2) / 1.4)), lerp(0.0, 0.2, k)];
}
/** ship track on the globe (lon, lat) */
const shipLL = (t: number): [number, number] => [-76.2 + 3.6 * (t - TR), 16.0 + 0.45 * (t - TR)];
const uThird = (t: number) => (t - 19.4) / 0.85;
const RK: [number, number][] = [[42.04, 0.04], [42.42, 0.135], [42.95, 0.31], [43.3, 0.49], [43.52, 0.63], [43.66, 0.73], [43.88, 0.86], [44.5, 1.0]];
const uRuled = (t: number) => { if (t <= RK[0][0]) return RK[0][1]; for (let i = 1; i < RK.length; i++) if (t <= RK[i][0]) return lerp(RK[i - 1][1], RK[i][1], (t - RK[i - 1][0]) / (RK[i][0] - RK[i - 1][0])); return 1; };
/** pose the globe + ship for time t (pure function of t; used by both the camera and the update) */
function poseGlobe(t: number) {
  if (!GL) return;
  const [lon, lat, lean] = front(t), sp = GL.globe.spin;
  sp.rotation.set((lat * Math.PI) / 180, -Math.PI / 2 - (lon * Math.PI) / 180, 0);
  GL.tilt.rotation.z = lean;
  // ship: on the surface, heading along its track, bobbing and rocking
  const [a, b] = shipLL(t), [a2, b2] = shipLL(t + 0.05), n = ll(a, b), n2 = ll(a2, b2);
  const fwd = n2.clone().sub(n); fwd.sub(n.clone().multiplyScalar(fwd.dot(n))).normalize(); const right = fwd.clone().cross(n);
  const m = new THREE.Matrix4().makeBasis(fwd, n, right);
  GL.shipPose.position.copy(n).multiplyScalar(GR); GL.shipPose.quaternion.setFromRotationMatrix(m);
  GL.ship.rotation.set(Math.sin(t * 3.1) * 0.06, 0, Math.sin(t * 2.3 + 1) * 0.035); GL.ship.position.y = -0.022 + Math.sin(t * 3.6) * 0.006;
  GL.root.updateMatrixWorld(true);
}
const shipWorld = (t: number) => { poseGlobe(t); const S = new THREE.Vector3(), q = new THREE.Quaternion(); GL!.shipPose.getWorldPosition(S); GL!.shipPose.getWorldQuaternion(q);
  return { S, N: new THREE.Vector3(0, 1, 0).applyQuaternion(q), F: new THREE.Vector3(1, 0, 0).applyQuaternion(q), R: new THREE.Vector3(0, 0, 1).applyQuaternion(q) }; };
const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const ruledNear = (t: number) => { const { S, N, F, R } = shipWorld(t); return { pos: S.clone().addScaledVector(N, 0.42).addScaledVector(R, 1.05).addScaledVector(F, 1.25), look: S.clone().addScaledVector(N, 0.22).addScaledVector(F, -0.05), S }; };
const ruledK = (t: number) => ease5((t - 42.38) / 1.55);
const FAR_POS = new THREE.Vector3(0.6, -9.5, 35.5), FAR_LOOK = new THREE.Vector3(0, 1.0, 0);
const ruledCam = (_u: number, t: number): Cam => {
  const n = ruledNear(t), k = ruledK(t), push = 1 - 0.06 * cl((t - 43.9) / 0.6);
  const far = FAR_POS.clone().multiplyScalar(push);
  // swing out on an arc (not a straight line) so the camera never grazes the globe
  const pos = n.pos.clone().lerp(far, k).addScaledVector(n.pos.clone().normalize(), Math.sin(k * Math.PI) * 2.5);
  return { pos: v3(pos), look: v3(n.look.clone().lerp(FAR_LOOK, k)), fov: lerp(40, 40, k), roll: lerp(0.07, 0.03, k) };
};
const ruledFocus = (t: number): V3 => { const n = ruledNear(t), k = ruledK(t); return v3(n.S.clone().lerp(new THREE.Vector3(0, 0, GR), k)); };

const bannerTex = () => ctex("geo_banner", 1024, 300, (g) => {
  // a ribbon banner: folded tails + main band, white type with a dark outline
  const band = (x0: number, x1: number, y0: number, y1: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1, y1); g.lineTo(x0, y1); g.closePath(); g.fill(); };
  g.fillStyle = "#0f3a8a"; g.beginPath(); g.moveTo(10, 90); g.lineTo(170, 90); g.lineTo(170, 250); g.lineTo(10, 250); g.lineTo(70, 170); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(1014, 90); g.lineTo(854, 90); g.lineTo(854, 250); g.lineTo(1014, 250); g.lineTo(954, 170); g.closePath(); g.fill();
  band(130, 894, 40, 230, "#1f6fe0"); g.fillStyle = "#0a2a66"; g.beginPath(); g.moveTo(130, 230); g.lineTo(170, 250); g.lineTo(170, 230); g.fill(); g.beginPath(); g.moveTo(894, 230); g.lineTo(854, 250); g.lineTo(854, 230); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.strokeRect(146, 54, 732, 162); g.strokeStyle = "#141018"; g.lineWidth = 10; g.strokeRect(130, 40, 764, 190);
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 112px ${LAT}`; g.lineJoin = "round"; g.strokeStyle = "#141018"; g.lineWidth = 18; g.strokeText("1/3 DRIVE LEFT", 512, 140); g.fillStyle = "#ffffff"; fit(g, "1/3 DRIVE LEFT", 512, 140, 112, 700, LAT, "900");
});

function buildGlobe(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const globe = makeGlobe(), tilt = new THREE.Group(); tilt.add(globe.g); R.add(tilt);
  R.add(globe.halo); globe.g.remove(globe.halo);
  const shipPose = new THREE.Group(); globe.spin.add(shipPose);
  const ship = new THREE.Group(); shipPose.add(ship); const sm = makeShip(); sm.scale.setScalar(0.62); ship.add(sm);
  // wake: a foam V conformed to the sphere behind the ship + a bow wave
  const wt = ctex("geo_wake", 512, 256, (g) => { g.clearRect(0, 0, 512, 256); g.lineCap = "round";
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,255,255,${0.9 - i * 0.25})`; g.lineWidth = 16 - i * 4; g.beginPath(); g.moveTo(500, 128 + s * 22); g.quadraticCurveTo(260, 128 + s * (40 + i * 18), 10, 128 + s * (96 + i * 12)); g.stroke(); }
    const gr = g.createLinearGradient(500, 0, 0, 0); gr.addColorStop(0, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(512, 110); g.lineTo(0, 118); g.lineTo(0, 138); g.lineTo(512, 146); g.fill(); });
  const wg = new THREE.PlaneGeometry(1.6, 0.8, 32, 12); wg.rotateX(-Math.PI / 2); wg.translate(-0.95, 0, 0);
  { const p = wg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sqrt(GR * GR - x * x - z * z) - GR + 0.006); } wg.computeVertexNormals(); }
  const wake = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: wt, transparent: true, depthWrite: false, roughness: 0.6, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25, emissiveMap: wt })); wake.userData.noInk = true; shipPose.add(wake);
  const bw = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.11, 24, 1, -1.2, 2.4), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, depthWrite: false })); bw.rotation.x = -Math.PI / 2; bw.position.set(0.31, 0.006, 0); bw.userData.noInk = true; shipPose.add(bw);
  GL = { globe, tilt, shipPose, ship, root: R };
  // satellite (channel name + subscribe sticker on a wing)
  const sat = makeSatellite(); sat.scale.setScalar(0.62); R.add(sat);
  // the ribbon label
  const bm = new THREE.MeshBasicMaterial({ map: bannerTex(), transparent: true, depthWrite: false }); bm.userData.noInk = true;
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 2.75), bm); banner.renderOrder = 6; banner.userData.noInk = true; R.add(banner);
  // a warm "sun" on the globe from upper left (the world key + fill do the rest)
  const sun = new THREE.DirectionalLight("#fff2dc", 1.5); sun.position.set(-26, 22, 30); sun.target.position.set(0, 0, 0); R.add(sun, sun.target);
  // tiny planes circling on dotted routes (life)
  const jets: THREE.Group[] = []; for (let i = 0; i < 3; i++) { const j = new THREE.Group(); B(j, 0.42, 0.07, 0.07, std("#ffffff", 0.3), 0, 0, 0, 0.03); B(j, 0.1, 0.012, 0.5, std("#ffffff", 0.3), 0.02, 0, 0, 0.005); B(j, 0.06, 0.1, 0.012, std("#1d4fa8", 0.3), -0.18, 0.05, 0, 0.005); R.add(j); jets.push(j); }
  return { root: R, update: ({ t, shot, cam }: { t: number; shot: { key: string }; cam: THREE.PerspectiveCamera }) => {
    poseGlobe(t);
    const U = globe.U, third = shot.key === "third";
    U.uThird.value = third ? uThird(t) : -1; U.uRuled.value = third ? -1 : uRuled(t);
    U.uGlow.value = third ? 1.25 : 0.95; U.uRim.value = third ? 0.65 : 0.35;
    sun.intensity = third ? 2.1 : 0.55;
    globe.clouds.rotation.y = t * 0.02;
    globe.halo.position.set(0, 0, 0); globe.halo.quaternion.copy(cam.quaternion);
    (globe.halo.material as THREE.MeshBasicMaterial).opacity = third ? 1 : 0.7;
    waveFlags(sm, t); wake.visible = bw.visible = !third; ship.visible = !third;
    // satellite drifts across the upper right
    const st = third ? t - T3 : t - TR;
    sat.position.set(third ? 8.6 - st * 0.5 : -8.8 + st * 0.4, third ? 7.6 + st * 0.25 : 7.2, third ? 3 : 2); sat.rotation.set(0.3, -0.6 + st * 0.25, 0.2); sat.visible = true;
    // banner pops in on "third"
    const bk = third ? cl((t - 19.42) / 0.22) : 0; banner.visible = bk > 0;
    const pop = bk < 1 ? out3(bk) * (1 + 0.25 * Math.sin(bk * Math.PI)) : 1 + 0.02 * Math.sin((t - 19.64) * 6);
    banner.scale.setScalar(Math.max(0.001, pop)); banner.position.set(0, 7.35 + 0.08 * Math.sin(t * 2.4), 5.5); banner.quaternion.copy(cam.quaternion); banner.rotateZ(-0.05);
    jets.forEach((j, i) => { const a = t * (0.45 + i * 0.1) + i * 2.1, r = GR * (1.16 + i * 0.05), inc = 0.5 + i * 0.5; const p = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * Math.sin(inc), Math.sin(a) * r * Math.cos(inc));
      const p2 = new THREE.Vector3(Math.cos(a + 0.01) * r, Math.sin(a + 0.01) * r * Math.sin(inc), Math.sin(a + 0.01) * r * Math.cos(inc)); j.position.copy(p); j.lookAt(p2); j.rotateY(-Math.PI / 2); j.visible = true; });
  } };
}
const thirdCam = keys([[19.0, [0.0, -2.6, 39.5], [0, 0.4, 0], 40, 0.035], [19.55, [0.3, -3.4, 34.5], [0, 0.3, 0], 40, 0.03], [20.9, [0.9, -3.9, 31.5], [0, 0.2, 0], 40, 0.02]]);

// =====================================================================================================================
// WAR ROOM (napoleon)
// =====================================================================================================================
const TY = 1.0, MAPW = 2.4, MAPH = (2.4 * MH) / MW;
/** world xz on the table map of a lon/lat */
const onMap = (lon: number, lat: number): [number, number] => { const [u, v] = mapUV(lon, lat); return [-MAPW / 2 + u * MAPW, -MAPH / 2 + v * MAPH]; };
const cityXZ = (n: string) => onMap(...CITY[n]);
const WAVE0 = 39.42, WAVE1 = 40.35;
const ARROWS: [string, string, number][] = [["Paris", "Madrid", 39.44], ["Paris", "Berlin", 39.5], ["Paris", "Milan", 39.58], ["Paris", "Amsterdam", 39.66], ["Paris", "Vienna", 39.74], ["Lyon", "Rome", 39.86]];
const stripeTex = () => ctex("geo_stripe", 512, 512, (g) => { for (let x = 0; x < 512; x += 64) { g.fillStyle = (x / 64) % 2 ? "#f3ead4" : "#2f4fa0"; g.fillRect(x, 0, 64, 512); } for (let i = 0; i < 800; i++) { g.fillStyle = "rgba(80,60,40,0.05)"; g.fillRect((i * 97) % 512, (i * 53) % 512, 4, 4); } });
const rugTex = () => ctex("geo_rug", 512, 512, (g) => { g.fillStyle = "#8e1e24"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#e0b04a"; g.lineWidth = 14; g.strokeRect(24, 24, 464, 464); g.lineWidth = 5; g.strokeRect(50, 50, 412, 412);
  g.fillStyle = "#1d3f86"; g.beginPath(); g.moveTo(256, 120); g.lineTo(392, 256); g.lineTo(256, 392); g.lineTo(120, 256); g.closePath(); g.fill(); g.strokeStyle = "#e0b04a"; g.stroke();
  for (let i = 0; i < 24; i++) { g.fillStyle = "#e0b04a"; g.beginPath(); g.arc(70 + (i % 6) * 74, i < 6 ? 75 : i < 12 ? 437 : 256 + (i % 2 ? 1 : -1) * 120, 6, 0, 7); g.fill(); } });
const bannerN = () => ctex("geo_nbanner", 256, 512, (g) => { g.fillStyle = "#1d2f6e"; g.fillRect(0, 0, 256, 512); g.strokeStyle = "#e0b04a"; g.lineWidth = 12; g.strokeRect(14, 14, 228, 484);
  g.fillStyle = "#e0b04a"; g.font = `900 170px Georgia, "DejaVu Serif", serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("N", 128, 230);
  g.strokeStyle = "#e0b04a"; g.lineWidth = 8; g.beginPath(); g.arc(128, 230, 100, 0.6, 2.55); g.stroke(); g.beginPath(); g.moveTo(14, 498); g.lineTo(128, 430); g.lineTo(242, 498); g.stroke(); });

function buildWar(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch();
  // ground: grass outside, a rug under the table, planks on the pavilion floor
  flat(R, 400, 400, stdMap(rep(grassTex("#4f8f34"), 100, 100)), 0, 0, -120);
  const fl = flat(R, 5.0, 4.4, stdMap(rep(woodTex("#9a6a3a"), 3, 3)), 0, 0.015, 0); fl.receiveShadow = true;
  flat(R, 3.8, 3.0, stdMap(rugTex()), 0, 0.025, 0.1);
  // table: thick top with a moulded edge, apron, turned legs
  const wood = stdMap(rep(woodTex("#7a4522"), 1, 1), { roughness: 0.55 }), dark = std("#4a2812", 0.6);
  const top = B(R, 3.1, 0.09, 2.4, wood, 0, TY - 0.045, 0, 0.03); top.userData.ink = 0.0022;
  B(R, 3.16, 0.04, 2.46, dark, 0, TY - 0.1, 0, 0.015); Bs(R, 2.8, 0.16, 2.1, dark, 0, TY - 0.28, 0, 0.02);
  const leg = new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.09, 0.08], [0.06, 0.12], [0.07, 0.3], [0.05, 0.42], [0.08, 0.55], [0.06, 0.66], [0.07, 0.72], [0.0, 0.72]].map(([a, b]) => new THREE.Vector2(a, b)), 16);
  for (const sx of [1, -1]) for (const sz of [1, -1]) { const l = mesh(leg, dark, sx * 1.35, 0, sz * 1.0, R); l.scale.y = (TY - 0.12) / 0.72; }
  // the map with its data-driven road colours
  const MU = { uRoad: { value: mapMask() }, uProg: { value: 0 }, uBrit: { value: 0 }, uFl: { value: 0 } };
  const mm = new THREE.MeshStandardMaterial({ map: mapTex(), roughness: 0.78 });
  mm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, MU);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uRoad; uniform float uProg; uniform float uBrit; uniform float uFl;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec4 rk = texture2D(uRoad, vMapUv);
        float road = smoothstep(0.25, 0.75, rk.r), brit = step(0.5, rk.b), d = rk.g * 1.0625;
        float on = road * (1.0 - brit) * smoothstep(0.0, 0.04, uProg - d);
        float front = road * (1.0 - brit) * exp(-abs(uProg - d) * 26.0) * step(d, uProg + 0.02) * step(0.001, uProg);
        float bl = road * brit;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.14, 0.08), road * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.08, 0.06), on);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.42, 1.0), bl * uBrit);
        vec3 rEm = vec3(1.0, 0.08, 0.04) * (on * 0.35 + front * 1.6) + vec3(0.1, 0.45, 1.3) * bl * uBrit * (0.45 + uFl);`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += rEm;"); };
  mm.customProgramCacheKey = () => "geoMap";
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(MAPW, MAPH), mm); mp.rotation.x = -Math.PI / 2; mp.position.y = TY + 0.003; mp.receiveShadow = true; mp.userData.noInk = true; R.add(mp);
  // brass corner weights
  for (const sx of [1, -1]) for (const sz of [1, -1]) { const w = cyl(R, 0.05, 0.055, 0.05, BRASS(), sx * (MAPW / 2 - 0.05), TY + 0.028, sz * (MAPH / 2 - 0.05), 20); w.userData.ink = 0.002; mesh(new THREE.SphereGeometry(0.022, 12, 8), BRASS(), sx * (MAPW / 2 - 0.05), TY + 0.065, sz * (MAPH / 2 - 0.05), R); }
  // toy armies: French blue on France, British red in England, white Austrians, a few cannons
  const fr = (lon: number, lat: number, n: number, sp = 0.05): [number, number, number][] => { const [x, z] = onMap(lon, lat); return Array.from({ length: n }, (_, i) => [x + (i % 3) * sp - sp, z + Math.floor(i / 3) * sp, 0.3]); };
  soldiers(bt, [...fr(1.0, 47.6, 6, 0.035), ...fr(4.6, 45.0, 3, 0.035), ...fr(5.2, 49.4, 3, 0.035)], "#1f3f9a", TY, "#1b1b22", 0.62);
  soldiers(bt, [...fr(-1.3, 52.3, 3, 0.035), ...fr(-2.6, 53.8, 3, 0.035)], "#c4161c", TY, "#1b1b22", 0.62);
  soldiers(bt, [...fr(15.8, 48.9, 3, 0.035), ...fr(12.6, 52.6, 3, 0.035)], "#f1efe8", TY, "#2a2a33", 0.62);
  { const [x, z] = cityXZ("Paris"); toyCannon(R, x + 0.1, TY, z + 0.08, 0.3); } { const [x, z] = onMap(8.5, 47.0); toyCannon(R, x, TY, z, -0.5); } { const [x, z] = cityXZ("Dover"); toyCannon(R, x - 0.06, TY, z - 0.04, Math.PI - 0.3); }
  // the British navy in the Channel (tiny ships) + a blue pin flag on London
  const navy: THREE.Group[] = [];
  for (const [lon, lat, ry] of [[-3.4, 49.75, 0.2], [-0.9, 50.3, -0.1], [-6.4, 49.2, 0.4]] as [number, number, number][]) { const s = makeShip(); s.scale.setScalar(0.1); const [x, z] = onMap(lon, lat); s.position.set(x, TY + 0.006, z); s.rotation.y = ry + Math.PI; R.add(s); navy.push(s); }
  { const [x, z] = cityXZ("London"); cyl(R, 0.004, 0.004, 0.2, metal("#cfd4da"), x, TY + 0.1, z); const f = panel(R, 0.12, 0.075, new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide }), x + 0.06, TY + 0.16, z); f.userData.noInk = true; mesh(new THREE.SphereGeometry(0.012, 10, 8), BRASS(), x, TY + 0.205, z, R); }
  // arrow tokens (slide outward from France during the wave) + the one that bounces off the Channel
  const arrows = ARROWS.map(([a, b, t0]) => { const m = arrowToken("#d81e1e"); R.add(m); return { m, a: cityXZ(a), b: cityXZ(b), t0 }; });
  const uk = arrowToken("#d81e1e"); R.add(uk);
  // props: candles, brass dividers, telescope, quill + inkwell, rolled maps, goblet, hourglass, crate
  const flames = [candle(R, -1.35, TY, -0.95, 0.24), candle(R, 1.38, TY, -1.0, 0.18), candle(R, 1.4, TY, 0.95, 0.22)];
  const lights = flames.map((f) => { const l = new THREE.PointLight("#ffb257", 2.2, 3.2, 1.6); l.position.copy(f.g.position).add(new THREE.Vector3(0, 0.4, 0)); R.add(l); return l; });
  { const g = new THREE.Group(); g.position.set(0.55, TY + 0.012, 0.55); g.rotation.y = 0.5; R.add(g); for (const s of [1, -1]) { const l = cyl(g, 0.006, 0.01, 0.42, BRASS(), s * 0.08, 0, 0.2); l.rotation.set(Math.PI / 2, 0, 0); l.rotation.y = s * 0.2; } mesh(new THREE.SphereGeometry(0.02, 12, 8), BRASS(), 0, 0.005, 0.0, g); }
  { const g = new THREE.Group(); g.position.set(1.32, TY + 0.04, 0.2); g.rotation.y = 1.2; R.add(g); for (const [r, l, x] of [[0.04, 0.22, 0], [0.033, 0.2, 0.2], [0.026, 0.16, 0.37]] as [number, number, number][]) { const c = cyl(g, r, r, l, BRASS(), x, 0, 0, 20); c.rotation.z = Math.PI / 2; } cyl(g, 0.042, 0.042, 0.06, std("#3a2418"), 0.02, 0, 0, 20).rotation.z = Math.PI / 2; }
  { const ink = cyl(R, 0.045, 0.05, 0.07, gloss("#1a2238", 0.15), -1.38, TY + 0.035, 0.75, 20); ink.userData.ink = 0.002; const q = mesh(lumpy(0.06, 3, 2), std("#fbfaf4", 0.8), -1.36, TY + 0.2, 0.72, R); q.scale.set(0.35, 2.4, 0.18); q.rotation.z = -0.35; q.userData.ink = 0.0015; }
  for (const [x, z, ry] of [[1.42, -0.4, 0.2], [1.3, -0.62, -0.1], [-1.42, 0.25, 1.4]] as [number, number, number][]) { const r = cyl(R, 0.045, 0.045, 0.6, std("#e9d6a6", 0.8), x, TY + 0.045, z, 18); r.rotation.set(Math.PI / 2, 0, ry); const tie = cyl(R, 0.048, 0.048, 0.02, std("#a51c24"), x, TY + 0.045, z, 18); tie.rotation.copy(r.rotation); }
  { const gb = new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.065, 0.01], [0.012, 0.03], [0.012, 0.1], [0.05, 0.13], [0.06, 0.22], [0.0, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)), 20); mesh(gb, BRASS(), 1.42, TY, 0.55, R); }
  { const hg = new THREE.Group(); hg.position.set(-1.42, TY, -0.45); R.add(hg); for (const y of [0, 0.22]) cyl(hg, 0.06, 0.06, 0.02, std("#5a3418"), 0, y + 0.01, 0); for (let i = 0; i < 3; i++) cyl(hg, 0.006, 0.006, 0.22, std("#5a3418"), Math.cos(i * 2.1) * 0.05, 0.12, Math.sin(i * 2.1) * 0.05);
    const gl = new THREE.MeshPhysicalMaterial({ color: "#e8f4ff", roughness: 0.05, transparent: true, opacity: 0.45 }); const gls = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), gl); gls.position.y = 0.07; gls.scale.y = 1.2; hg.add(gls); const gl2 = gls.clone(); gl2.position.y = 0.16; hg.add(gl2); const sand = mesh(new THREE.ConeGeometry(0.035, 0.04, 16), std("#e6c27a"), 0, 0.05, 0, hg); sand.userData.noInk = true; }
  { const cr = Bs(R, 0.7, 0.55, 0.55, stdMap(crateTex()), -2.05, 0.02, 1.35, 0.03); cr.rotation.y = 0.35; Bs(R, 0.5, 0.4, 0.45, stdMap(crateTex()), -1.95, 0.57, 1.3, 0.03).rotation.y = 0.15; }
  // the pavilion: four poles, a striped peaked canopy, scalloped valance, side curtains, hanging lanterns, banners
  const pole = std("#6b4224", 0.7);
  for (const sx of [1, -1]) for (const sz of [1, -1]) { cyl(R, 0.06, 0.07, 3.3, pole, sx * 2.3, 1.65, sz * 2.0); mesh(new THREE.SphereGeometry(0.1, 12, 8), BRASS(), sx * 2.3, 3.35, sz * 2.0, R); }
  const st = stdMap(rep(stripeTex(), 2, 1), { side: THREE.DoubleSide });
  const can = mesh(new THREE.ConeGeometry(3.3, 1.3, 4, 1, true), st, 0, 3.95, 0, R); can.rotation.y = Math.PI / 4; can.scale.set(1.0, 1, 0.9); can.castShadow = false;
  const val = new THREE.Shape(); val.moveTo(0, 0); for (let i = 0; i <= 10; i++) { val.lineTo(i * 0.46, 0); val.quadraticCurveTo(i * 0.46 + 0.23, -0.4, i * 0.46 + 0.46, 0); } val.lineTo(4.6, 0.3); val.lineTo(0, 0.3); val.closePath();
  const vg = new THREE.ShapeGeometry(val); const vm = new THREE.MeshStandardMaterial({ color: "#2f4fa0", side: THREE.DoubleSide, roughness: 0.9 });
  for (const [x, z, ry, w] of [[-2.3, 2.0, 0, 4.6], [2.3, -2.0, Math.PI, 4.6], [2.3, 2.0, -Math.PI / 2, 4.0], [-2.3, -2.0, Math.PI / 2, 4.0]] as [number, number, number, number][]) { const v = new THREE.Mesh(vg, vm); v.position.set(x, 3.05, z); v.rotation.y = ry; v.scale.x = w / 4.6; v.userData.noInk = true; R.add(v); }
  for (const sx of [1, -1]) { const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3.0, 10, 1), new THREE.MeshStandardMaterial({ map: stripeTex(), side: THREE.DoubleSide, roughness: 0.9 })); const p = cur.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.07); cur.geometry.computeVertexNormals();
    cur.position.set(sx * 2.3, 1.6, -1.35); cur.rotation.y = Math.PI / 2; cur.userData.noInk = true; R.add(cur); }
  const lanterns: THREE.Mesh[] = [];
  for (const [x, z] of [[-1.2, -0.4], [1.2, 0.4]] as [number, number][]) { cyl(R, 0.006, 0.006, 0.6, std("#222"), x, 3.3, z); const fr2 = B(R, 0.2, 0.26, 0.2, metal("#2b2b30", 0.4), x, 2.85, z, 0.03); fr2.userData.ink = 0.002; const gl = mesh(new THREE.BoxGeometry(0.15, 0.2, 0.15), lit("#ffcf7a", 2.4), x, 2.85, z, R); gl.castShadow = false; lanterns.push(gl); mesh(new THREE.ConeGeometry(0.15, 0.12, 4), metal("#2b2b30", 0.4), x, 3.04, z, R).rotation.y = Math.PI / 4; }
  for (const sx of [1, -1]) { const bn = panel(R, 0.7, 1.4, new THREE.MeshStandardMaterial({ map: bannerN(), side: THREE.DoubleSide, roughness: 0.8 }), sx * 2.22, 2.2, -1.95, 0); bn.userData.noInk = true; }
  // channel name on a crate (done) + a framed campaign poster, hidden subscribe sticker on the front-left pole
  sticker(R, 0.5, -2.3, 1.62, 2.07);
  { const pst = panel(R, 0.9, 0.34, new THREE.MeshStandardMaterial({ map: channelTex("#1d2f6e", "#e0b04a", "GRAND ARMY MAPS"), roughness: 0.6 }), 2.3, 2.45, 2.07, 0); pst.userData.noInk = true; }
  // the camp at dusk behind: white bell tents with glowing doors, campfires, flags, trees, hills
  const canvas = std("#cbb37f", 0.85), firem = lit("#ff8a2a", 2.6), doorm = lit("#ffb55a", 1.5);
  const fires: THREE.Mesh[] = [];
  let k = 0; for (let z = -7; z > -60; z -= 6.5) for (let x = -22; x <= 22; x += 7.5) { k++; const ox = x + ((k * 37) % 5) - 2.5, oz = z + ((k * 13) % 3);
    if (Math.abs(ox) < 3.5 && oz > -12) continue;
    bt.add(new THREE.ConeGeometry(1.6, 2.2, 14), canvas, ox, 1.1, oz); bt.add(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 5), pole, ox, 1.4, oz);
    if (k % 2 === 0) bt.add(new THREE.ConeGeometry(0.5, 1.1, 3), doorm, ox, 0.55, oz + 1.0, 0, 0, -0.62);
    if (k % 3 === 0) { const f = mesh(new THREE.ConeGeometry(0.3, 0.6, 8), firem, ox + 2.4, 0.3, oz + 1.2, R); f.castShadow = false; fires.push(f); bt.add(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 5), std("#5a3418"), ox + 2.4, 0.08, oz + 1.2, 0, Math.PI / 2, 0.7); }
    if (k % 4 === 1) { bt.add(new THREE.CylinderGeometry(0.04, 0.04, 5, 5), pole, ox - 2, 2.5, oz); const fl2 = panel(R, 1.0, 0.6, new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide }), ox - 1.5, 4.6, oz, 0.3); fl2.userData.noInk = true; } }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI - Math.PI; tree(R, i % 3 ? "broad" : "oak", Math.cos(a) * (30 + (i % 4) * 6), -40 + Math.sin(a) * 12 - (i % 3) * 8, 1.6 + (i % 3) * 0.3, i + 4); }
  for (let i = 0; i < 10; i++) bush(R, -8 + i * 1.9, -5.5 - (i % 3) * 0.6, 0.9, "#3f8a2c", i);
  hills(R, { r: 180, h: 32, cols: ["#4f7f46", "#6c8f62", "#8ea684"], n: 14, seed: 6 });
  bt.flush(R);
  return { root: R, update: ({ t }: { t: number }) => {
    const prog = cl((t - WAVE0) / (WAVE1 - WAVE0)); MU.uProg.value = t < WAVE0 ? 0 : prog * 1.08;
    MU.uBrit.value = 0.55 + 0.45 * ease((t - 40.82) / 0.2); MU.uFl.value = Math.exp(-Math.max(0, t - 40.86) * 3) * (t > 40.82 ? 1.4 : 0) + 0.15 * Math.sin(t * 7) * (t > 40.9 ? 1 : 0);
    for (const a of arrows) { const k2 = out3((t - a.t0) / 0.55) * 0.62 + 0.06 * cl((t - a.t0 - 0.55) / 1.5); const x = lerp(a.a[0], a.b[0], 0.12 + k2), z = lerp(a.a[1], a.b[1], 0.12 + k2);
      a.m.position.set(x, TY + 0.006 + 0.02 * Math.sin(cl((t - a.t0) / 0.55) * Math.PI), z); a.m.rotation.y = -Math.atan2(a.b[1] - a.a[1], a.b[0] - a.a[0]); a.m.visible = true; }
    { const P = cityXZ("Paris"), C = cityXZ("Calais"), L = cityXZ("London"); const k1 = out3((t - 39.62) / 0.5), bump = t > 40.86 ? Math.sin(cl((t - 40.86) / 0.3) * Math.PI) * 0.09 : 0, recoil = t > 41.0 ? Math.sin((t - 41.0) * 22) * Math.exp(-(t - 41.0) * 6) * 0.04 : 0;
      const dir = new THREE.Vector2(L[0] - C[0], L[1] - C[1]).normalize(); const x = lerp(P[0], C[0] - dir.x * 0.06, k1) + dir.x * (bump + recoil), z = lerp(P[1], C[1] - dir.y * 0.06, k1) + dir.y * (bump + recoil);
      uk.position.set(x, TY + 0.006, z); uk.rotation.y = -Math.atan2(dir.y, dir.x) + recoil * 3; }
    navy.forEach((s, i) => { s.position.y = TY + 0.006 + Math.sin(t * 3 + i) * 0.003; s.rotation.z = Math.sin(t * 2.5 + i) * 0.05; waveFlags(s.children[0] ? s : s, t); });
    flames.forEach((f, i) => { const fl3 = 1 + 0.12 * Math.sin(t * 17 + i * 2) + 0.08 * Math.sin(t * 29 + i); f.fl.scale.set(1, 2.2 * fl3, 1); f.glow.scale.setScalar(0.9 + 0.15 * fl3); lights[i].intensity = 2.0 * fl3; });
    fires.forEach((f, i) => { f.scale.y = 1 + 0.2 * Math.sin(t * 13 + i * 1.3); });
  } };
}
const napCam = keys([
  [39.0, [-0.3, 2.62, 2.75], [-0.3, 1.32, -0.55], 44, 0.035],
  [39.42, [-0.12, 2.52, 2.4], [-0.1, 1.17, -0.48], 44, 0.03],
  [40.4, [0.28, 2.56, 2.2], [0.18, 1.06, -0.38], 44, 0.02],
  [40.82, [0.1, 2.48, 2.1], [-0.08, 1.1, -0.42], 44, 0.02],
  [41.14, [-0.82, 2.02, 1.2], [-0.46, 1.32, -0.78], 42, -0.04],
  [42.04, [-0.86, 1.97, 1.06], [-0.46, 1.34, -0.82], 42, -0.05],
]);
const napCast = (t: number): Act[] => {
  const pose = t < 39.38 ? "rest" : t < 40.52 ? "push" : t < 40.8 ? "rest" : "point";
  const face = fz(t, [[39.0, "smirk"], [39.42, "grin"], [40.52, "smirk"], [40.84, "suspicious"]]);
  const lean = pose === "push" ? 0.08 * out3((t - 39.38) / 0.25) : 0;
  return [
    { k: `general_${pose}_${face}`, x: -0.18 + lean, z: -1.5 + lean * 0.5, s: 0.92, flip: pose === "point", hop: pose === "push" ? 0.015 * Math.abs(Math.sin((t - 39.38) * 8)) : 0 },
    { k: "horse_a", x: 7.5, z: -14, s: 1.0, flip: true },
    { k: "horse_b", x: -9.5, z: -18, s: 1.0 },
  ];
};

// =====================================================================================================================
// SKY HOME (tourist2)
// =====================================================================================================================
const TP2 = 55.28, PV = 64, PY = 50;
const planePos = (t: number) => new THREE.Vector3(PV * (t - TP2), PY + Math.sin(t * 1.3) * 0.25, 0);
const relKeys = keys([
  [55.28, [36, -5.5, -27], [3, 0.4, 0], 47, 0.05],
  [55.95, [11, -0.8, -12.5], [4, 0.4, 0], 45, 0.035],
  [56.4, [WINX + 0.45, 0.9, -5.9], [WINX, 0.62, -1.9], 38, -0.015],
  [57.18, [WINX + 0.25, 0.82, -5.0], [WINX - 0.02, 0.6, -1.9], 38, -0.03],
]);
const skyCam = (u: number, t: number): Cam => { const c = relKeys(u, t), p = planePos(t); return { ...c, pos: [c.pos[0] + p.x, c.pos[1] + p.y, c.pos[2] + p.z], look: [c.look[0] + p.x, c.look[1] + p.y, c.look[2] + p.z] }; };
let PL: Plane | null = null;
function buildSky(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  // a sea of sunset clouds below (merged puffs: white tops, lilac undersides)
  const bt = new Batch(); const cm = new THREE.MeshStandardMaterial({ color: "#fff1e6", roughness: 1, vertexColors: true, emissive: new THREE.Color("#ffcfb0"), emissiveIntensity: 0.32 });
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) { const x = -160 + r() * 620, z = -80 + r() * 480 * (r() < 0.8 ? 1 : -0.3), rr = 8 + r() * 14; const g = lumpy(rr, i * 1.7, 3); bt.add(g, cm, x, 12 + r() * 10, z, r() * 6, 0, 0, 1); }
  for (let i = 0; i < 70; i++) { const x = -160 + r() * 620, z = -30 - r() * 120, rr = 5 + r() * 8; bt.add(lumpy(rr, i * 2.3 + 50, 3), cm, x, 8 + r() * 8, z, r() * 6, 0, 0, 1); }
  bt.flush(R, false);
  R.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.userData.noInk = true; m.scale.y = 0.42; m.castShadow = false; } });
  // a few taller towers poking up
  for (let i = 0; i < 6; i++) { const g = mesh(lumpy(10, i * 9, 4), cm, -40 + i * 75, 26, 140 + (i % 2) * 60, R); g.scale.set(1.4, 1.1, 1.1); g.userData.noInk = true; g.castShadow = false; }
  const P = makePlane(); R.add(P.g); PL = P;
  // a second, far plane for life
  const far = makePlane(); far.g.scale.setScalar(0.35); far.g.position.set(60, PY + 22, 260); far.g.rotation.y = Math.PI; R.add(far.g);
  return { root: R, update: ({ t }: { t: number }) => {
    const p = planePos(t); P.g.position.copy(p); P.g.rotation.set(0.035 * Math.sin(t * 0.9), 0, 0.012 * Math.sin(t * 1.1));
    P.fans.forEach((f) => (f.rotation.x = t * 40)); P.beacons.forEach((b, i) => (b.visible = Math.floor(t * 2.2 + i * 0.5) % 2 === 0));
    far.g.position.x = 160 - (t - TP2) * 25; far.fans.forEach((f) => (f.rotation.x = t * 40));
  } };
}
const skyCast = (t: number): Act[] => PL ? [{ k: fz(t, [[55.28, "tourist_drive_content"], [56.3, "tourist_drive_grin"]]), f: PL.g, x: WINX + 0.02, y: WINY - 0.9, z: -1.05, s: 0.75, shadow: false }] : [];

// =====================================================================================================================
export const SETS: SetModule[] = [
  { name: "globe", build: buildGlobe, ink: 0.0026, shots: [
    { key: "third", a: 19.0, tod: "night", cam: thirdCam, dof: 0, fog: [400, 3000], shadowR: 12, sunAz: 2.3, exposure: 1.08 },
    { key: "ruled", a: 42.04, tod: "golden", cam: ruledCam, dof: 1.1, focus: ruledFocus, near: 0.02, fog: [400, 3000], shadowR: 9, sunAz: 2.4 },
  ] },
  { name: "warroom", build: buildWar, shots: [
    { key: "napoleon", a: 39.0, tod: "dusk", cam: napCam, cast: napCast, dof: 0.9, focus: (t: number) => (t < 40.9 ? [-0.15, 1.5, -1.0] : [-0.4, 1.4, -0.9]), near: 0.03, shadowR: 4, sunAz: 2.2, fog: [30, 260] },
  ] },
  { name: "skyhome", build: buildSky, shots: [
    { key: "tourist2", a: 55.28, tod: "golden", cam: skyCam, cast: skyCast, dof: 0.8, focus: (t: number) => { const p = planePos(t); return [p.x + WINX, p.y + 0.6, -1.4]; }, shadowR: 22, sunAz: 2.5, fog: [150, 900] },
  ] },
];
