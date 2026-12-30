// The dipper short's scenes for the film (steamboat partview harness: window.setup(name), window.cam(...)).
// Scene name = base|k=v options. Times are video seconds.
//   field   the airfield world.  d=/g=/g2=/g3= a flying jet: mode:x0:z:v:y[:amp[:per]] (from t0)
//             hug: y = terrain + y (the dipper, amp = sideways weave m)   line: y + amp*(t-t0) (climb)   wob: y + amp*sin
//           fol=d|g     camera offsets are relative to that jet
//           fw=0.45     how much of the jet's own bounce the follow camera rides (the rest is smoothed)
//           pd=x:z:ry;...  pg=x:z:ry;...  parked dippers / golden jets      bags=x:z:n   a pile of sick bags
//           m1=g:tl:th  a paint missile launched at tl hits jet g at th (m2, m3 likewise); pink=th  name turns pink
//           cock=1      the general rides in g's cockpit       night=1   the explanation's night
//           beam=ts     the enemy radar's flashlight beam switches on at ts;  lit=ts  the golden jet is spotted (red ring)
//   radar|scope=blip|empty   the radar room
//   war                      the war room (map table)
//   anim=i  the shot's animated cast from cards/anim_i.json (plan.py)
import * as THREE from "three";
import { preview, type Ctx } from "../../steamboat/dev/partview";
import { world, jet, H, COURSE_Z, ENEMY, radarStation, radarRoom, warRoom, missile, smokeTrail, splash, type Jet } from "../sets";
import { INK } from "../../steamboat/kit/ink";
import { canvasTex } from "../../barings/real";

type Opt = Record<string, string>;
const parse = (name: string): [string, Opt] => { const [b, ...r] = name.split("|"); return [b, Object.fromEntries(r.map((s) => s.split("=") as [string, string]))]; };
const num = (o: Opt, k: string, d: number) => (o[k] !== undefined ? +o[k] : d);

type AnimCard = { urls: string[]; h: number; sole: number; f0: number; idx: number[]; pos: number[][]; flip: number[]; xf?: number[][] };
/** a picture of the 3D world (rendered from the field scene) for a room's window; the painted view if it is missing */
const outsideView = (u: string) => new THREE.TextureLoader().loadAsync(u).then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; }, () => undefined);
async function animCards(ctx: Ctx, i: string) {
  const spec = (await (await fetch(`cards/anim_${i}.json`)).json()) as { cards: AnimCard[] };
  for (const c of spec.cards) {
    const at = (t: number) => Math.max(0, Math.min(c.idx.length - 1, Math.round(t * 30) - c.f0)), y0 = Math.min(...c.pos.map((q) => q[1])) + 0.012;
    ctx.card(c.urls[c.idx[0]], c.pos[0][0], c.pos[0][1], c.pos[0][2], c.h, c.sole, { urls: c.urls, pick: (t) => c.idx[at(t)], pos: (t) => c.pos[at(t)], flip: (t) => c.flip[at(t)] === 1, xf: c.xf ? (t) => c.xf![at(t)] : undefined, lift: (t) => Math.max(0, c.pos[at(t)][1] - y0) });
  }
}
const skyMat = (ctx: Ctx) => { let m: THREE.ShaderMaterial | null = null; ctx.scene.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh && o.renderOrder === -9 && x.material instanceof THREE.ShaderMaterial) m = x.material; }); return m as THREE.ShaderMaterial | null; };

// ---------------------------------------------------------------- flight
type Flight = { pos: (t: number) => THREE.Vector3; J: Jet };
const FOCUS = new THREE.Vector3();
function flight(spec: string, t0: number, J: Jet): Flight {
  const [mode, a, b, c, d, e, f] = spec.split(":"); const x0 = +a, z = +b, v = +c, y = +d, amp = +(e ?? 0), per = +(f ?? 1);
  const pos = (t: number) => {
    const u = t - t0, x = x0 + v * u;
    if (mode === "hug") { let s = 0; for (const dx of [-36, -18, 0, 18, 36]) s += H(x + dx, z); return new THREE.Vector3(x, s / 5 + y, z + amp * Math.sin(u * 1.7)); }
    if (mode === "line") return new THREE.Vector3(x, y + amp * u, z);
    return new THREE.Vector3(x, y + amp * Math.sin((2 * Math.PI * u) / per), z);
  };
  return { pos, J };
}
function place(F: Flight, t: number) {
  const p = F.pos(t), q = F.pos(t + 0.04), m = F.pos(t - 0.04), dx = q.x - m.x;
  F.J.position.copy(p);
  F.J.rotation.set(-Math.atan2(q.z - m.z, dx) * 2.2, -Math.atan2(q.z - m.z, dx), Math.atan2(q.y - m.y, dx), "YZX");
}
/** a heap of paper sick bags: white airline bags with a crinkled body, a blue band and print, the top folded over twice */
const bagTex = () => canvasTex(128, 192, (g) => { g.fillStyle = "#f3efe6"; g.fillRect(0, 0, 128, 192); const r = Math.sin;
  g.strokeStyle = "rgba(120,110,95,0.25)"; g.lineWidth = 1; for (let i = 0; i < 14; i++) { g.beginPath(); const x = (i * 37) % 128, y = (i * 53) % 192; g.moveTo(x, y); g.lineTo(x + 18 * r(i), y + 30 + 8 * r(i * 2)); g.stroke(); }
  g.fillStyle = "#2f63b8"; g.fillRect(0, 128, 128, 22); g.font = "bold 22px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText("SICK", 64, 74); g.fillText("BAG", 64, 100);
  g.fillStyle = "#ffffff"; g.font = "bold 11px DejaVu Sans, Arial"; g.fillText("PLEASE USE", 64, 143); g.strokeStyle = "rgba(90,80,70,0.35)"; g.strokeRect(1, 1, 126, 190); });
function bags(p: THREE.Object3D, x: number, z: number, n: number) {
  const m = new THREE.MeshStandardMaterial({ map: bagTex(), roughness: 0.95 }), side = new THREE.MeshStandardMaterial({ color: "#e9e4d8", roughness: 0.95 });
  const body = new THREE.BoxGeometry(0.26, 0.34, 0.12, 2, 3, 1), Pp = body.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < Pp.count; i++) { const yy = Pp.getY(i); Pp.setZ(i, Pp.getZ(i) * (1 + 0.25 * (0.17 - yy))); Pp.setX(i, Pp.getX(i) * (1 + 0.04 * Math.sin(yy * 30))); } body.computeVertexNormals();
  const flap = new THREE.BoxGeometry(0.26, 0.07, 0.05); flap.translate(0, 0.035, 0);
  let k = 0; const mats = [side, side, side, side, m, side];
  for (let row = 0; k < n; row++) { const w = Math.max(1, Math.ceil(Math.sqrt(n)) - row); for (let i = 0; i < w && k < n; i++) for (let j = 0; j < w && k < n; j++, k++) {
    const g = new THREE.Group(); g.position.set(x + (i - w / 2) * 0.29 + row * 0.15 + Math.sin(k * 5.1) * 0.03, 0.17 + row * 0.33, z + (j - w / 2) * 0.17 + row * 0.08);
    g.rotation.y = Math.sin(k * 7.3) * 0.4; g.rotation.z = Math.sin(k * 3.1) * 0.12; g.rotation.x = Math.sin(k * 2.3) * 0.1; p.add(g);
    const b = new THREE.Mesh(body, mats); g.add(b); const f = new THREE.Mesh(flap, side); f.position.set(0, 0.17, 0.0); f.rotation.x = 1.3; g.add(f);
    for (const o of [b, f]) { o.castShadow = o.receiveShadow = true; } } }
}
/** our general's head and shoulders in a cockpit, turned to the camera */
function rider(ctx: Ctx, J: Jet, urls: string[], pick: (t: number) => number) {
  const texs: THREE.Texture[] = [];
  urls.forEach((u, i) => ctx.wait(new THREE.TextureLoader().loadAsync(u).then((t) => { t.colorSpace = THREE.SRGBColorSpace; texs[i] = t; })));
  const h = 1.2, m = new THREE.Mesh(new THREE.PlaneGeometry((h * 414) / 600, h), new THREE.MeshBasicMaterial({ transparent: false, alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide }));
  m.position.set(3.15, 1.1, 0); J.add(m);
  const wp = new THREE.Vector3();
  ctx.onFrame((cam, t) => { const tx = texs[pick(t)]; const mt = m.material as THREE.MeshBasicMaterial; if (tx && mt.map !== tx) { mt.map = tx; mt.needsUpdate = true; }
    J.updateMatrixWorld(true); m.getWorldPosition(wp); const q = J.getWorldQuaternion(new THREE.Quaternion()).invert();
    const dir = cam.position.clone().sub(wp).applyQuaternion(q); m.rotation.set(0, Math.atan2(dir.z, dir.x) - Math.PI / 2 + Math.PI, 0); m.rotation.y = Math.atan2(dir.x, dir.z); });
}

/** a wingtip vapour trail: a camera-facing ribbon through where the wingtip was over the last ~2.5 s (shows the
 *  dipper's yo-yo path and the golden jet's ruler-straight one) */
function contrail(ctx: Ctx, F: Flight, side: number, night: boolean) {
  // three vertices across (edge, centre, edge): the vapour fades out to both edges, so it reads soft, not like tape
  const N = 70, dt = 0.04, pos = new Float32Array(N * 3 * 3), col = new Float32Array(N * 3 * 4), idx: number[] = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 3, b = a + 3; idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
  m.frustumCulled = false; ctx.R.add(m);
  const tip = new THREE.Vector3(-3.7, -0.05, side * 5.9), J = new THREE.Object3D();
  ctx.onFrame((cam, t) => {
    let prev: THREE.Vector3 | null = null;
    for (let i = 0; i < N; i++) {
      const tt = t - i * dt; const p = F.pos(tt), q = F.pos(tt + 0.04), mm = F.pos(tt - 0.04), dx = q.x - mm.x;
      J.position.copy(p); J.rotation.set(-Math.atan2(q.z - mm.z, dx) * 2.2, -Math.atan2(q.z - mm.z, dx), Math.atan2(q.y - mm.y, dx), "YZX"); J.updateMatrix();
      const c = tip.clone().applyMatrix4(J.matrix); const dir = prev ? prev.clone().sub(c).normalize() : new THREE.Vector3(1, 0, 0);
      const toCam = cam.position.clone().sub(c).normalize(), sv = dir.clone().cross(toCam).normalize(); const w = 0.2 + i * 0.022;
      pos.set([c.x + sv.x * w, c.y + sv.y * w, c.z + sv.z * w, c.x, c.y, c.z, c.x - sv.x * w, c.y - sv.y * w, c.z - sv.z * w], i * 9);
      const a = (night ? 0.2 : 0.45) * Math.min(1, i / 3) * Math.pow(1 - i / N, 1.4); col.set([1, 1, 1, 0, 1, 1, 1, a, 1, 1, 1, 0], i * 12); prev = c;
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  });
}
/** depth of field like the reference: the scene is drawn twice (once into a target for its depth, once to the
 *  screen for its exact colours), then a gather blur widens with distance from the focus. focus(cam, t) in metres. */
function dof(ctx: Ctx, focus: (cam: THREE.PerspectiveCamera, t: number) => number, maxPx: number, range = 0.15) {
  const gl = ctx.gl, orig = gl.render.bind(gl); let rt: THREE.WebGLRenderTarget | null = null, ft: THREE.FramebufferTexture | null = null; let busy = false, T = 0;
  ctx.onFrame((_c, t) => { T = t; });
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, uN: { value: 0.05 }, uF: { value: 3000 }, uFocus: { value: 10 }, uRange: { value: range }, uMax: { value: maxPx }, uRes: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform sampler2D tC; uniform sampler2D tD; uniform float uN, uF, uFocus, uRange, uMax; uniform vec2 uRes; varying vec2 vU;
      float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uN * uF / (uF + uN - z * (uF - uN)); }
      float coc(vec2 uv){ float z = lin(texture2D(tD, uv).r); float f = uFocus; float k = max(0.0, abs(z - f) - f * uRange) / (z > f ? f * 1.6 : f * 0.6); return clamp(k, 0.0, 1.0) * uMax; }
      void main(){ float R = coc(vU); vec3 acc = texture2D(tC, vU).rgb; float wsum = 1.0;
        if (R > 0.6) { for (int i = 1; i < 48; i++) { float fi = float(i); float r = uMax * sqrt(fi / 48.0); if (r > R) break; float a = fi * 2.39996;
          vec2 o = vec2(cos(a), sin(a)) * r / uRes; float sc = coc(vU + o); float w = smoothstep(r - 1.5, r + 0.5, sc); acc += texture2D(tC, vU + o).rgb * w; wsum += w; } }
        gl_FragColor = vec4(acc / wsum, 1.0); }` });
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; qs.add(quad);
  gl.render = (s: THREE.Object3D, c: THREE.Camera) => {
    if (busy || s !== ctx.scene) return orig(s, c);
    busy = true; const size = gl.getDrawingBufferSize(new THREE.Vector2());
    if (!rt || rt.width !== size.x || rt.height !== size.y) { rt = new THREE.WebGLRenderTarget(size.x, size.y, { depthTexture: new THREE.DepthTexture(size.x, size.y) }); ft = new THREE.FramebufferTexture(size.x, size.y); }
    gl.setRenderTarget(rt); orig(s, c); gl.setRenderTarget(null); orig(s, c); gl.copyFramebufferToTexture(ft!);
    const pc = c as THREE.PerspectiveCamera; const U = mat.uniforms; U.tC.value = ft; U.tD.value = rt.depthTexture; U.uN.value = pc.near; U.uF.value = pc.far; U.uFocus.value = focus(pc, T); U.uRes.value.set(size.x, size.y); U.uMax.value = maxPx * size.y / 1920;
    const ac = gl.autoClear; gl.autoClear = false; orig(qs, qc); gl.autoClear = ac; busy = false;
  };
}

const SKY_FS = `uniform vec3 uA; uniform vec3 uH; uniform vec3 uS; uniform float uK; uniform float uPaint; uniform float uNight; varying vec3 vD;
  float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * ns(p); p *= 2.03; a *= 0.5; } return v; }
  void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
    vec3 c = mix(uH, uA, pow(smoothstep(0.0, 0.6, h), 0.6));
    // a band of big flat-bottomed cumulus low on the sky: billowing tops, soft blue-grey bellies
    float az = atan(d.z, d.x), bill = fbm(vec2(az * 7.0, h * 6.0)), base = 0.035 + 0.02 * ns(vec2(az * 3.0, 7.0));
    float top = base + 0.06 + 0.16 * fbm(vec2(az * 2.4, 1.3));
    float m = smoothstep(base, base + 0.012, h) * (1.0 - smoothstep(top - 0.03, top, h + 0.05 * (bill - 0.5)));
    m *= smoothstep(0.42, 0.52, fbm(vec2(az * 1.7 + 2.0, 0.5)));
    vec3 cloud = mix(vec3(0.78, 0.85, 0.95), vec3(1.0), smoothstep(base, base + 0.07, h + 0.03 * bill));
    c = mix(c, cloud, m * 0.0);
    if (d.y < 0.0) c = uH;
    c = mix(c, mix(vec3(0.36, 0.33, 0.66), vec3(0.11, 0.15, 0.44), pow(h, 0.45)), uNight);
    gl_FragColor = vec4(c, uPaint); }`;
function outdoor(ctx: Ctx, night: boolean) {
  const L = ctx.river.light, sk = skyMat(ctx);
  if (sk) { sk.fragmentShader = SKY_FS; sk.needsUpdate = true; }
  ctx.onFrame(() => { ctx.river.sea.mesh.visible = false; });
  if (!night) {
    L.move(new THREE.Vector3(0.42, 0.78, 0.46).normalize()); L.sun.intensity = 3.5; L.sun.color.set("#ffeccb");
    L.sky.color.set("#a9c4ff"); L.sky.groundColor.set("#d4c88e"); L.sky.intensity = 1.7;
    const fogC = new THREE.Color("#cfe5fa");
    ctx.onFrame(() => { if (sk) { sk.uniforms.uA.value.set("#1f74e0"); sk.uniforms.uH.value.set("#cfe8fb"); } ctx.scene.fog = new THREE.Fog(fogC, 500, 3600); ctx.scene.environmentIntensity = 0.35; ctx.river.halo.visible = false; });
  } else {
    ctx.scene.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial; if (mm && mm.emissive && mm.fog === false) { mm.emissiveIntensity = 0.12; mm.color.set("#a2acd8"); } });
    L.move(new THREE.Vector3(-0.3, 0.75, 0.55).normalize()); L.sun.intensity = 1.5; L.sun.color.set("#b4c4ff");
    L.sky.color.set("#6a78d4"); L.sky.groundColor.set("#2c3266"); L.sky.intensity = 1.5;
    const fogC = new THREE.Color("#2e3672");
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, "rgba(255,248,214,0.9)"); gr.addColorStop(0.3, "rgba(220,220,255,0.25)"); gr.addColorStop(1, "rgba(200,200,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "#fff8de"; g.beginPath(); g.arc(128, 128, 36, 0, 7); g.fill(); g.fillStyle = "rgba(210,200,170,0.5)"; for (const [x, y, r] of [[116, 118, 7], [140, 136, 5], [124, 144, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }),
      fog: false, toneMapped: false, transparent: true, depthWrite: false })); moon.renderOrder = -8; ctx.R.add(moon); let md: THREE.Vector3 | null = null;
    ctx.onFrame((cam) => { if (sk) sk.uniforms.uNight.value = 1; ctx.scene.fog = new THREE.Fog(fogC, 500, 3000); ctx.scene.environmentIntensity = 0.1; ctx.scene.background = fogC; ctx.river.halo.visible = false;
      if (!md) { const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize(); const rt = new THREE.Vector3(-f.z, 0, f.x); md = f.multiplyScalar(1).addScaledVector(rt, 0.3).add(new THREE.Vector3(0, 0.42, 0)).normalize(); }
      moon.position.copy(cam.position).addScaledVector(md, 2400); moon.scale.setScalar(360); });
  }
}

async function build(name: string, ctx: Ctx) {
  const [base, o] = parse(name), t0 = num(o, "t0", 0);
  if (o.dof) { const q = o.dof.split(":"); const px = +q[q.length - 1];
    if (q[0] === "jet") ctx.onFrame(() => {}), dof(ctx, (cam) => cam.position.distanceTo(FOCUS), px, 0.25);
    else { const P = new THREE.Vector3(+q[0], +q[1], +q[2]); dof(ctx, (cam) => cam.position.distanceTo(P), px); } }
  INK.color.set("#1e1620");
  if (base === "field") {
    const night = o.night === "1";
    // flights first (the follow camera must move before the cards turn to it)
    const F: Record<string, Flight> = {};
    for (const k of ["d", "g", "g2", "g3"]) if (o[k]) { const J = jet(k === "d" ? "dipper" : "gold"); ctx.R.add(J); ctx.ink(J); F[k] = flight(o[k], t0, J);
      if (t0 < 24) J.slap(-1); }   // before the general names it (24.0 s) the dipper has no sticker yet
    // follow: x and z ride with the jet; y follows a smoothed height, so a bouncing jet visibly bobs in the frame
    if (o.fol) { const f = F[o.fol]; ctx.onFrame((cam, t) => { const p = f.pos(t); FOCUS.copy(p); let y = 0; for (let k = -6; k <= 6; k++) y += f.pos(t + k * 0.22).y; const fw = o.fw ? +o.fw : 0.45; cam.position.add(new THREE.Vector3(p.x, (1 - fw) * (y / 13) + fw * p.y, p.z)); cam.updateMatrixWorld(); }); }
    ctx.onFrame((_c, t) => { for (const k in F) { place(F[k], t); F[k].J.burn(0.75 + 0.25 * Math.sin(t * 47 + k.length)); } });
    for (const k in F) for (const side of [1, -1]) contrail(ctx, F[k], side, o.night === "1");
    if (F.d) rider(ctx, F.d.J, ["cards/pilot_head.png", "cards/pilot_head_blink.png"], (t) => ((t * 30 + 40) % 100 < 3 ? 1 : 0));
    if (o.anim) await animCards(ctx, o.anim);
    const W = world(); ctx.R.add(W.G);
    ctx.onFrame((_c, t) => { W.flap(t); W.animate(t); W.dish.rotation.y = t * 1.3; for (const c of W.clouds) c.position.x = c.userData.x0 + t * 9; W.rotors.forEach((r, i) => (r.rotation.z = t * 1.1 + i)); });
    const ink = new THREE.Group(); ctx.R.add(ink);
    for (const [k, kind] of [["pd", "dipper"], ["pg", "gold"]] as const) if (o[k]) for (const s of o[k].split(";")) {
      const [x, z, ry] = s.split(":").map(Number); const J = jet(kind); J.gear.visible = true; J.position.set(x, 1.98, z); J.rotation.y = ry; ink.add(J);
      if (kind === "gold" && o.pink) J.setPink(1);
      if (o.slap) { const ts = +o.slap; ctx.onFrame((_c, t) => J.slap(t - ts)); } }
    if (o.bags) { const [x, z, n] = o.bags.split(":").map(Number); bags(ink, x, z, n); }
    const en = radarStation(ink, ENEMY[0], H(ENEMY[0], ENEMY[2]) - 0.5, ENEMY[2], true);
    ctx.onFrame((_c, t) => { en.dish.rotation.y = t * 0.9; en.wave(t + 1.7); });
    ctx.ink(ink);
    outdoor(ctx, night);
    // shadows: a fixed box per shot, snapped to whole texels in the sun's frame, so nothing gains or loses its shadow as the
    // camera or the jet moves and the edges never crawl. Follow shots centre it on the jet, ground shots ahead of the camera.
    { const L = ctx.river.light, fj = o.fol ? F[o.fol] : null, S = num(o, "sb", fj ? 190 : 90), N = L.sun.shadow.mapSize.x, tx = (2 * S) / N;
      L.sun.shadow.bias = -0.0001; L.sun.shadow.normalBias = 0.03;
      const ez = new THREE.Vector3(), ex = new THREE.Vector3(), ey = new THREE.Vector3(), ctr = new THREE.Vector3(), fwd = new THREE.Vector3();
      (L as unknown as { fit: (c: THREE.PerspectiveCamera, a?: number, b?: number) => void }).fit = (cam) => {
        ez.copy(L.sunDir).normalize(); ex.set(0, 1, 0).cross(ez).normalize(); ey.copy(ez).cross(ex).normalize();
        if (fj) ctr.copy(fj.J.position);
        else { cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); ctr.copy(cam.position).addScaledVector(fwd, S * 0.45); ctr.y = Math.min(cam.position.y, 30) * 0.3; }
        const lx = Math.round(ctr.dot(ex) / tx) * tx, ly = Math.round(ctr.dot(ey) / tx) * tx, lz = ctr.dot(ez);
        const foc = new THREE.Vector3().addScaledVector(ex, lx).addScaledVector(ey, ly).addScaledVector(ez, lz), c = L.sun.shadow.camera;
        L.sun.target.position.copy(foc); L.sun.position.copy(foc).addScaledVector(ez, 400);
        c.left = -S; c.right = S; c.top = S; c.bottom = -S; c.near = 150; c.far = 560; c.updateProjectionMatrix(); L.sun.target.updateMatrixWorld(); L.sun.updateMatrixWorld(); }; }
    // missiles
    for (const k of ["m1", "m2", "m3"]) if (o[k]) {
      const [tg, tl, th] = o[k].split(":"); const T = F[tg], tL = +tl, tH = +th; const M = missile(); ctx.R.add(M);
      const trail = smokeTrail(ctx.R, 50), sp = splash(ctx.R, k.charCodeAt(1));
      const off = new THREE.Vector3(-260, -90, 60);
      const mp = (t: number) => { const q = Math.max(0, Math.min(1, (t - tL) / (tH - tL))), e = Math.pow(q, 1.5); const tgt = T.pos(t).add(new THREE.Vector3(4.2, 0, 0));
        return tgt.clone().add(off.clone().multiplyScalar(1 - e)).add(new THREE.Vector3(0, 30 * Math.sin(Math.PI * q), -25 * Math.sin(Math.PI * q))); };
      ctx.onFrame((_c, t) => {
        const fly = t >= tL && t < tH; M.visible = fly;
        if (fly) { const p = mp(t), n = mp(Math.min(tH, t + 0.02)); M.position.copy(p); M.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), n.clone().sub(p).normalize()); }
        const pts: THREE.Vector3[] = []; if (t >= tL) for (let i = 1; i <= 50; i++) { const tt = Math.min(t, tH) - i * 0.03; if (tt < tL) break; if (t - tt > 1.4) break; pts.push(mp(tt)); }
        trail(pts);
        const k2 = (t - tH) / 0.9; sp(T.pos(t).add(new THREE.Vector3(4.0, 0.3, 0)), Math.max(0, Math.min(1, k2)) || (k2 >= 1 ? 1 : 0), new THREE.Vector3(-30, 6, 0));
        T.J.splat(Math.max(0, (t - tH) / 0.35));
        if (o.pink && t >= +o.pink) T.J.setPink(1);
      });
    }
    if (o.cock === "1" && F.g) { const sh = num(o, "cockshock", 1e9); rider(ctx, F.g.J, ["cards/general_bust.png", "cards/general_bust_blink.png", "cards/general_bust_shock.png"], (t) => (t >= sh ? 2 : (t * 30) % 110 < 3 ? 1 : 0)); }
    else if (o.gp) for (const k of ["g", "g2", "g3"]) if (F[k]) rider(ctx, F[k].J, ["cards/ace_bust.png", "cards/ace_bust_blink.png"], (t) => ((t * 30 + 17) % 95 < 3 ? 1 : 0));
    // the explanation: the enemy radar's beam, a real spotlight from its dish (hills throw real shadows), with a glowing cone
    if (o.beam) {
      const ts = +o.beam, top = new THREE.Vector3(ENEMY[0] - 4, H(ENEMY[0], ENEMY[2]) + 14.2, ENEMY[2]);
      const aim = new THREE.Vector3(ENEMY[0] - 900, top.y - 34, COURSE_Z);
      const spot = new THREE.SpotLight("#d8ffe0", 0, 2400, 0.26, 0.9, 0); spot.position.copy(top); spot.target.position.copy(aim); ctx.R.add(spot, spot.target);
      spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.camera.near = 10; spot.shadow.camera.far = 2400; spot.shadow.bias = -0.0004;
      const len = 1100, cone = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(0.24) * len, len, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 1 } },
        vertexShader: "varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
        fragmentShader: "uniform float uK; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ float a = 0.2 * pow(vU.y, 1.3) * pow(abs(dot(normalize(vN), normalize(vV))), 1.4) * uK; gl_FragColor = vec4(vec3(0.55, 1.0, 0.7) * a, 1.0); }" }));
      cone.geometry.translate(0, -len / 2, 0); const holder = new THREE.Group(); holder.position.copy(top); holder.add(cone); ctx.R.add(holder);
      holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), aim.clone().sub(top).normalize());
      ctx.onFrame((_c, t) => { const k = Math.max(0, Math.min(1, (t - ts) / 0.5)); spot.intensity = 9 * k; cone.visible = k > 0; cone.scale.set(1, Math.max(0.001, k), 1); en.dish.rotation.y = -Math.PI / 2; });
      if (o.lit && F.g) { const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g) => { g.strokeStyle = "#ff3030"; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke(); g.lineWidth = 6; for (const a of [0, 1.57, 3.14, 4.71]) { g.beginPath(); g.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90); g.lineTo(128 + Math.cos(a) * 126, 128 + Math.sin(a) * 126); g.stroke(); } }), depthTest: false, transparent: true, fog: false, toneMapped: false }));
        ring.renderOrder = 5; ctx.R.add(ring); const gm = F.g.J; const lt = +o.lit;
        ctx.onFrame((_c, t) => { const k = t - lt; ring.visible = k > 0; ring.position.copy(gm.position); ring.scale.setScalar(0.32 * _c.position.distanceTo(gm.position) * (1 + 0.5 * Math.max(0, 1 - k * 3)) * (1 + 0.05 * Math.sin(t * 12)));
          gm.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial; if (mm && mm.emissive) mm.emissiveIntensity = k > 0 ? 0.9 : 0.25; }); }); }
    }
  } else if (base === "radar") {
    if (o.anim) await animCards(ctx, o.anim);
    const R = radarRoom(await outsideView("views/radar.jpg")); ctx.R.add(R.G); ctx.ink(R.G);
    ctx.noRiver(); const L = ctx.river.light;
    L.move(new THREE.Vector3(0.3, 0.85, 0.45).normalize()); L.sun.intensity = 1.6; L.sun.color.set("#fff0d8"); L.sky.color.set("#f0ece4"); L.sky.groundColor.set("#6a6058"); L.sky.intensity = 1.5;
    const glow = new THREE.PointLight("#7dffb0", 1.6, 3, 1.8); glow.position.set(0, 1.8, -1.9); ctx.R.add(glow);
    const fill = new THREE.PointLight("#ffe8c8", 7, 12, 1.4); fill.position.set(0, 3.2, 1.5); ctx.R.add(fill);
    const bg = new THREE.Color("#0d1a1c");
    ctx.onFrame((_c, t) => { ctx.scene.environmentIntensity = 0.35; ctx.scene.background = bg; ctx.scene.fog = null;
      const blips: [number, number, number][] = o.scope === "blip" ? [[-0.25, -0.45, 1.2], [-0.25 + 0.02 * Math.sin(t), -0.45, 0.6]] : [];
      R.drawScope(t, blips); glow.intensity = 1.6 + (o.scope === "blip" ? 0.8 * Math.sin(t * 9) : 0); });
  } else if (base === "war") {
    if (o.anim) await animCards(ctx, o.anim);
    const W = warRoom(await outsideView("views/war.jpg")); ctx.R.add(W.G); ctx.ink(W.G, { width: 0.012, min: 1.6, max: 4 });
    ctx.noRiver(); const L = ctx.river.light;
    L.move(new THREE.Vector3(0.35, 0.8, -0.5).normalize()); L.sun.intensity = 2.2; L.sun.color.set("#ffe6c0"); L.sky.color.set("#d8dcf0"); L.sky.groundColor.set("#8a6040"); L.sky.intensity = 1.6;
    const lampL = new THREE.PointLight("#ffd9a0", 11, 11, 1.3); lampL.position.set(0, 3.4, 0.5); ctx.R.add(lampL);
    const bg = new THREE.Color("#1a1422");
    ctx.onFrame(() => { ctx.scene.environmentIntensity = 0.45; ctx.scene.background = bg; ctx.scene.fog = null; });
  } else throw new Error("no scene " + base);
}

preview(new Proxy({}, { get: (_t, k: string) => (ctx: Ctx) => build(k, ctx), ownKeys: () => ["field", "radar", "war"], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) as Record<string, (ctx: Ctx) => void>);
