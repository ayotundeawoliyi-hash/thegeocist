// The ninja short's scenes (steamboat partview harness: window.setup(name), window.cam(x, y, z, lx, ly, lz, fov, t)).
// Scene name = base|k=v options.
//   hall[|night=1][|bed=1]   the shogun's hall: day (sun through the paper doors) or 3 AM (moon, lanterns); bed = a futon on the dais
//   prison                   the castle jail at night
//   castle[|night=1][|moon=x:y]   outside the wall and gate
//   anim=i                   the shot's animated cast from cards/anim_i.json (plan.py)
// No ink outlines on the sets (the reference has none): shape comes from light, contact shade and painted tone.
import * as THREE from "three";
import { preview, type Ctx } from "../../steamboat/dev/partview";
import { shogunHall, HW, SEAT, DAIS, D } from "../hall";
import { prison } from "../prison";
import { castle } from "../castle";
import { objectsReady } from "../castle_objects";
import { hallProps } from "../hall_props";
import { corridor, END } from "../corridor";
import { bedroom } from "../bedroom";
import { teacup, clockScroll, gardenRock, moth, hallLanterns, houseFly, fallingSpear, fallingTray } from "../film_props";
import { mountPost } from "../post";
import { lieCard, type Lie, type LieCard } from "../sleepers";
import { zabuton } from "../softgoods";
import { paintify, dust } from "../finish";
import { beam, box } from "../../barings/real";
import * as P from "../paint";

type Opt = Record<string, string>;
const parse = (name: string): [string, Opt] => { const [b, ...r] = name.split("|"); return [b, Object.fromEntries(r.map((s) => s.split("=") as [string, string]))]; };
type AnimCard = { urls: string[]; h: number; sole: number; f0: number; idx: number[]; pos: number[][]; flip: number[]; xf?: number[][]; flat?: boolean; lie?: Lie };
let TINT = "#ffffff", LAYER = 0;   // the card light and layer of this scene (kept for the sleepers laid on the floor)
async function animCards(ctx: Ctx, i: string) {
  const spec = (await (await fetch(`cards/anim_${i}.json`)).json()) as { cards: AnimCard[] };
  for (const c of spec.cards) {
    if (c.lie) { lieCard(ctx, c as LieCard, TINT, LAYER); continue; }   // asleep on the floor, face up (sleepers.ts)
    const at = (t: number) => Math.max(0, Math.min(c.idx.length - 1, Math.round(t * 30) - c.f0)), y0 = Math.min(...c.pos.map((q) => q[1])) + 0.012;
    ctx.card(c.urls[c.idx[0]], c.pos[0][0], c.pos[0][1], c.pos[0][2], c.h, c.sole, { urls: c.urls, pick: (t) => c.idx[at(t)], pos: (t) => c.pos[at(t)], flip: (t) => c.flip[at(t)] === 1, xf: c.xf ? (t) => c.xf![at(t)] : undefined, lift: (t) => Math.max(0, c.pos[at(t)][1] - y0), flat: c.flat });
  }
}

async function build(name: string, ctx: Ctx) {
  const [base, o] = parse(name), night = o.night === "1", L = ctx.river.light; ctx.noRiver();
  { const ct = ctx.cardTint, cl = ctx.cardLayer; ctx.cardTint = (c) => { TINT = c; ct(c); }; ctx.cardLayer = (n) => { LAYER = n; cl(n); }; }
  let bg = "#0e0c22", fog: [string, number, number] = ["#3b2432", 12, 60], tint = "#2d0a1a", env = 0.1, anim: (t: number) => void = () => {}, motes: (t: number) => void = () => {};
  const post: { ao: number; bloom: number; bloomAt: number; vignette: number; lift: number; gam?: number; wash?: string; washK?: number } = { ao: 1, bloom: 0.45, bloomAt: 0.92, vignette: 0.5, lift: 0.45 };
  if (base === "prison") {
    const Pz = prison(); ctx.R.add(Pz.G); paintify(Pz.G); anim = Pz.animate; tint = "#0c3050"; bg = "#0a1c30"; fog = ["#16406a", 8, 30]; ctx.cardTint("#d8e8f4"); post.lift = 0.55; post.wash = "#7cc6ff"; post.washK = 0.5;
    L.move(new THREE.Vector3(0.1, 0.75, -0.65).normalize()); L.sun.intensity = 0.9; L.sun.color.set("#a0d6ff"); L.sky.color.set("#4a96e2"); L.sky.groundColor.set("#163050"); L.sky.intensity = 1.0;
    motes = dust(ctx.R, [0, 1.7, -1], [3, 1.6, 4], 300, "#c8e8ff");
  } else if (base === "castle") {
    const [mx, my] = (o.moon ?? "-40:150").split(":").map(Number), C = castle({ night, moon: [mx, my] }); ctx.R.add(C.G); paintify(C.G, 0.8); anim = C.animate; ctx.wait(C.skyReady); ctx.wait(objectsReady());
    if (night) { L.move(new THREE.Vector3(mx, my, -340).normalize()); L.sun.intensity = 3.0; L.sun.color.set("#a4d6ff"); L.sky.color.set("#4fa2ea"); L.sky.groundColor.set("#1c3c5c"); L.sky.intensity = 1.7; tint = "#0c3050"; fog = ["#2c6aa8", 16, 150]; env = 0.08; ctx.cardTint("#e4f0fa"); post.bloom = 0.42; post.bloomAt = 0.86; post.lift = 0.6; post.wash = "#7cc6ff"; post.washK = 0.55; bg = "#1c4a80"; post.gam = 0.84; }
    else { L.move(new THREE.Vector3(-0.5, 0.7, 0.6).normalize()); L.sun.intensity = 5; L.sun.color.set("#fff0d0"); L.sky.color.set("#bcd6ff"); L.sky.groundColor.set("#8a7a70"); L.sky.intensity = 1.0; fog = ["#cfe0f4", 60, 400]; env = 0.25; post.lift = 0.25; post.vignette = 0.35; ctx.cardTint("#f4efe6"); bg = "#8cc4f6"; }
  } else if (base === "hall") {
    const H = shogunHall({ night }); ctx.R.add(H.G);
    const hp = hallProps(H.G, { loot: o.loot === "1", mess: o.mess === "1", night }); anim = (t) => { H.animate(t); hp(t); };
    if (o.bed === "1") {   // the shogun's bed on the dais, in front of the seat: a thick mattress, a quilt, a round pillow
      const silk = new THREE.MeshStandardMaterial({ map: P.paint("silkbed", 256, 256, (g, w, h, rr) => P.silk(g, w, h, rr, "#3a4a9a")), roughness: 0.7 });
      box(H.G, 1.5, 0.14, 2.3, "#ece6d6", -2.6, DAIS, D + 2.0); box(H.G, 1.56, 0.1, 1.5, silk, -2.6, DAIS + 0.14, D + 2.35); box(H.G, 0.6, 0.12, 0.3, "#a8182c", -2.6, DAIS + 0.14, D + 1.1, 0.05); }
    paintify(H.G);
    if (night) { L.move(new THREE.Vector3(0.78, 0.28, 0.52).normalize()); L.sun.intensity = 9.0; L.sun.color.set("#b4dcff"); L.sky.color.set("#4a96e2"); L.sky.groundColor.set("#1a3456"); L.sky.intensity = 0.7; tint = "#0c3050"; bg = "#0e2440"; env = 0.06; ctx.cardTint("#e8f2fa"); post.lift = 0.68; post.wash = "#7cc6ff"; post.washK = 0.5; post.gam = 0.8;
      const dir = new THREE.Vector3(-0.78, -0.28, -0.52).normalize(); for (const z of [4.2, 0.6, -3.0, -6.6]) beam(H.G, new THREE.Vector3(HW - 0.3, 1.9, z), dir, 0.75, 8, "#b8e0ff", 0.22); }
    else { L.move(new THREE.Vector3(0.82, 0.25, 0.5).normalize()); L.sun.intensity = 10; L.sun.color.set("#ffd9a0"); L.sky.color.set("#9a94d8"); L.sky.groundColor.set("#6a2a40"); L.sky.intensity = 0.42; bg = "#1a1210"; ctx.cardTint("#f6efe6"); post.gam = 0.88;
      const dir = new THREE.Vector3(-0.82, -0.25, -0.5).normalize(); for (const z of [4.2, 0.6, -3.0, -6.6]) beam(H.G, new THREE.Vector3(HW - 0.3, 1.9, z), dir, 0.75, 8, "#ffd9a0", 0.16); }
    { const sp = new THREE.SpotLight(night ? "#ffc474" : "#ffe6b8", night ? 9 : 30, 12, 0.34, 0.85, 1.2); sp.position.set(0, 4.2, SEAT[2] + 4.2); sp.target.position.set(0, 1.2, SEAT[2] - 0.3); H.G.add(sp, sp.target); }
    fog = [night ? "#1e4a78" : "#3b2432", night ? 8 : 10, 46]; motes = dust(ctx.R, [0, 2, -4], [5, 2, 9], 600, night ? "#ffc890" : "#ffe0b0");
  } else if (base === "corridor") {
    const Cd = corridor({ night, open: o.open ? Number(o.open) : undefined }); ctx.R.add(Cd.G); paintify(Cd.G); anim = Cd.animate; void END;
    L.move(new THREE.Vector3(0.85, 0.45, 0.2).normalize()); L.sun.intensity = night ? 1.2 : 4; L.sun.color.set(night ? "#a0d2ff" : "#ffe0b0");
    L.sky.color.set(night ? "#4a96e2" : "#c8d8f0"); L.sky.groundColor.set(night ? "#1a3456" : "#6a4a3a"); L.sky.intensity = night ? 0.8 : 1.0;
    tint = "#0c3050"; bg = "#0e2440"; env = 0.12; ctx.cardTint("#d8e8f4"); post.lift = 0.6; if (night) { post.wash = "#7cc6ff"; post.washK = 0.45; }
    fog = ["#1e4a78", 6, 30]; motes = dust(ctx.R, [0, 1.4, -6], [1.2, 1.3, 9], 300, "#ffd8a8");
  } else if (base === "bedroom") {
    const Bd = bedroom({ night }); ctx.R.add(Bd.G); paintify(Bd.G); anim = Bd.animate;
    if (night) { L.move(new THREE.Vector3(0.85, 0.42, 0.15).normalize()); L.sun.intensity = 1.6; L.sun.color.set("#a0d2ff"); L.sky.color.set("#4a96e2"); L.sky.groundColor.set("#1a3456"); L.sky.intensity = 0.75;
      tint = "#0c3050"; bg = "#0e2440"; env = 0.08; ctx.cardTint("#d8e8f4"); post.lift = 0.6; post.wash = "#7cc6ff"; post.washK = 0.42; fog = ["#1e4a78", 7, 26]; }
    else { L.move(new THREE.Vector3(0.85, 0.3, 0.3).normalize()); L.sun.intensity = 7; L.sun.color.set("#ffe0b0"); L.sky.color.set("#c8d8f0"); L.sky.groundColor.set("#6a4a3a"); L.sky.intensity = 0.8;
      bg = "#2a1a14"; env = 0.2; ctx.cardTint("#f6efe6"); post.lift = 0.3; fog = ["#d8c8b0", 10, 40]; }
    motes = dust(ctx.R, [0, 1.3, -0.9], [2.4, 1.2, 2.6], 260, night ? "#ffd8a8" : "#fff0d0");
  } else throw new Error("no scene " + base);
  // story props: cup=x:y:z:t (a teacup that tips over at film time t), scroll=1 (the body-clock scroll in the hall)
  if (o.cup) { const [cx, cy, cz, ct, hy, hx] = o.cup.split(":").map(Number), tip = teacup(ctx.R, cx, cy, cz, ct, 1, hy || 0, hx || 0); const prev = anim; anim = (t) => { prev(t); tip(t); }; }
  if (o.rock) { const [rx, rz, rr, rh] = o.rock.split(":").map(Number); gardenRock(ctx.R, rx, rz, rr || 0.38, rh || 0.42); }
  if (o.scroll === "1") clockScroll(ctx.R);
  // zab=x:z:ry:rrggbb;... extra floor cushions on the mats (the sleeping ninjas' pillows)
  if (o.zab) o.zab.split(";").forEach((q, k) => { const [zx, zz, zr, zc] = q.split(":"); const g = zabuton(ctx.R, +zx, +zz, +zr || 0, "#" + (zc || "7a1a2a"), 70 + k); g.position.y = 0.06; paintify(g); });
  if (o.spears) { for (const sp of o.spears.split(";")) { const v = sp.split(":").map(Number), f = fallingSpear(ctx.R, v[0], v[1], v[2], v[3], v[4] ?? 0.2, v[5] || 1.8, v[6] || 0); const prev = anim; anim = (t) => { prev(t); f(t); }; } }
  if (o.trays) { for (const tr of o.trays.split(";")) { const v = tr.split(":").map(Number), ft = fallingTray(ctx.R, v[0], v[1], v[2], v[3], v[4] ?? 1.57, v[5] ?? 0.3, v[6] ?? (base === "hall" ? 0.066 : 0)); const prev = anim; anim = (t) => { prev(t); ft(t); }; } }
  if (o.fly) { const v = o.fly.split(":").map(Number), hf = houseFly(ctx.R, v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7]); const prev = anim; anim = (t) => { prev(t); hf(t); }; }
  if (o.moth) { const [mx, my, mz, mt] = o.moth.split(":").map(Number), fly = moth(ctx.R, mx, my, mz, mt); const prev = anim; anim = (t) => { prev(t); fly(t); }; }
  if (o.warm === "1") {   // warm paper-lantern light down the hall (the 3 AM glide): orange pools instead of the blue wash
    post.washK = 0.4;   // keep the moonlit blue night; the floor lamps only make small warm pools
    const lm = new THREE.MeshStandardMaterial({ color: "#fff0d0", emissive: "#ffb050", emissiveIntensity: 2.2, roughness: 0.6 });
    for (const [lx, lz] of [[-2.0, -4.6], [2.0, -6.4], [-2.0, -8.6], [2.0, -10.4]]) {
      const pt = new THREE.PointLight("#ffaa55", 3.2, 3.2, 1.6); pt.position.set(lx, 1.1, lz); ctx.R.add(pt);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 16), lm); lamp.position.set(lx, 0.36, lz); ctx.R.add(lamp);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), new THREE.MeshStandardMaterial({ color: "#2a1a10" })); cap.position.set(lx, 0.6, lz); ctx.R.add(cap); } }
  if (o.gam) post.gam = +o.gam;
  if (o.lanterns) { const lp = o.lanterns.split(";").map((q) => q.split(",").map(Number)); const la = hallLanterns(ctx.R, lp); const prev = anim; anim = (t) => { prev(t); la(t); }; }
  if (o.sun) L.sun.intensity = +o.sun; if (o.sky) L.sky.intensity = +o.sky;
  L.sun.shadow.radius = 3.5; ctx.gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const usePost = o.post !== "0"; if (usePost) ctx.cardLayer(1);
  if (o.anim) await animCards(ctx, o.anim);
  if (usePost) { const Pp = mountPost(ctx.gl, ctx.scene, ctx.cam, { ...post, tint, cardLayer: 1 }); ctx.setRender(Pp.render); }
  const bgc = new THREE.Color(bg), fg = new THREE.Fog(new THREE.Color(fog[0]), fog[1], fog[2]);
  ctx.onFrame((_c, t) => { ctx.scene.environmentIntensity = env; ctx.scene.background = bgc; ctx.scene.fog = fg; anim(t); motes(t); });
}

preview(new Proxy({}, { get: (_t, k: string) => (ctx: Ctx) => build(k, ctx), ownKeys: () => ["hall"], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) as Record<string, (ctx: Ctx) => void>);
