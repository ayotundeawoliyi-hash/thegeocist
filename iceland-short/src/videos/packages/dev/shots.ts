// The packages short's scenes for the film (steamboat partview harness: window.setup(name), window.cam(...)).
// Scene name = base|k=v options:
//   street|pile=N|garage=N|door=0.6|night=1|dawn=1|label=1   the house and street (label=1: the big label box on the mat)
//   living|pile=N|night=1                                    the living room
//   desk                                                     the store's help desk
//   ware|ty0=46.4|ty1=49.3|vb=49.5|s0=46.4|count=400        the seller's room; laptop page: stars fill from s0,
//                                                             typing ty0..ty1, VERIFIED badge at vb, review count
//   anim=i  places the shot's animated cast from cards/anim_i.json (plan.py)
import * as THREE from "three";
import { preview, type Ctx } from "../../steamboat/dev/partview";
import { street, living, helpdesk, warehouse, labelBox, STREET } from "../sets";
import { INK } from "../../steamboat/kit/ink";

type Opt = Record<string, string>;
const parse = (name: string): [string, Opt] => { const [b, ...r] = name.split("|"); return [b, Object.fromEntries(r.map((s) => s.split("=") as [string, string]))]; };
const num = (o: Opt, k: string, d: number) => (o[k] !== undefined ? +o[k] : d);

type AnimCard = { urls: string[]; h: number; sole: number; f0: number; idx: number[]; pos: number[][]; flip: number[] };
async function animCards(ctx: Ctx, i: string) {
  const spec = (await (await fetch(`cards/anim_${i}.json`)).json()) as { cards: AnimCard[] };
  for (const c of spec.cards) {
    const at = (t: number) => Math.max(0, Math.min(c.idx.length - 1, Math.round(t * 30) - c.f0));
    ctx.card(c.urls[c.idx[0]], c.pos[0][0], c.pos[0][1], c.pos[0][2], c.h, c.sole, { urls: c.urls, pick: (t) => c.idx[at(t)], pos: (t) => c.pos[at(t)], flip: (t) => c.flip[at(t)] === 1 });
  }
}
/** the painted sky shader (renderOrder -9) */
const skyMat = (ctx: Ctx) => { let m: THREE.ShaderMaterial | null = null; ctx.scene.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh && o.renderOrder === -9 && x.material instanceof THREE.ShaderMaterial) m = x.material; }); return m as THREE.ShaderMaterial | null; };

/** interiors: the kit sun comes in low through a window, warm; blue fill; dark warm background */
function indoor(ctx: Ctx, o: { key?: number; fill?: number; dir?: [number, number, number]; night?: boolean } = {}) {
  ctx.noRiver(); const L = ctx.river.light;
  L.move(new THREE.Vector3(...(o.dir ?? [0.35, 0.8, 0.5])).normalize());
  L.sun.intensity = o.key ?? 1.6; L.sun.color.set(o.night ? "#8aa4ff" : "#ffe6c0");
  L.sky.color.set(o.night ? "#3a4c9a" : "#b8c8f0"); L.sky.groundColor.set(o.night ? "#1a1430" : "#8a6040"); L.sky.intensity = o.fill ?? 1.2;
  const bg = new THREE.Color(o.night ? "#0b0f22" : "#2a1c14");
  ctx.onFrame(() => { ctx.scene.environmentIntensity = o.night ? 0.06 : 0.28; ctx.scene.background = bg; ctx.scene.fog = null; });
}

async function build(name: string, ctx: Ctx) {
  const [base, o] = parse(name);
  if (o.anim) await animCards(ctx, o.anim);
  INK.color.set("#24120a");
  if (base === "street") {
    const night = o.night === "1", dawn = o.dawn === "1";
    const G = street({ pile: num(o, "pile", 1), garage: num(o, "garage", 0), night: night || dawn, doorOpen: num(o, "door", 0) }); ctx.R.add(G);
    if (o.label === "1") labelBox(G, STREET.doormat[0] + 0.1, STREET.porch.y, 1.45);
    ctx.ink(G);
    const L = ctx.river.light;
    ctx.onFrame(() => { ctx.river.sea.mesh.visible = false; });
    if (night || dawn) {
      L.move(new THREE.Vector3(dawn ? 0.9 : -0.4, dawn ? 0.18 : 0.7, dawn ? 0.3 : 0.6).normalize());
      L.sun.intensity = dawn ? 1.7 : 0.55; L.sun.color.set(dawn ? "#ffb070" : "#9db4ff");
      L.sky.color.set(dawn ? "#8090d0" : "#2c3e86"); L.sky.groundColor.set(dawn ? "#6a4a5a" : "#141026"); L.sky.intensity = dawn ? 0.9 : 0.75;
      const porch = new THREE.PointLight("#ffd08a", night ? 6 : 3, 9, 1.6); porch.position.set(-1.0, 3.0, 1.2); ctx.R.add(porch);
      const sk = skyMat(ctx); const fogC = new THREE.Color(dawn ? "#c8a0a8" : "#1a2450");
      ctx.onFrame(() => { if (sk) { sk.uniforms.uNight.value = dawn ? 0.45 : 1; } ctx.scene.fog = new THREE.Fog(fogC, 30, 160); ctx.scene.environmentIntensity = dawn ? 0.15 : 0.05; });
    }
  } else if (base === "living") {
    const night = o.night === "1";
    const G = living({ pile: num(o, "pile", 6), night }); ctx.R.add(G); ctx.ink(G);
    indoor(ctx, night ? { key: 0.35, fill: 0.55, night: true, dir: [0.2, 0.7, -0.6] } : { dir: [0.3, 0.75, -0.6] });
    if (night) { const lamp = new THREE.PointLight("#ffc878", 5, 7, 1.5); lamp.position.set(0.6, 1.7, -3.9); ctx.R.add(lamp); }
    else { const fill = new THREE.PointLight("#ffe8c8", 3, 10, 1.5); fill.position.set(0, 2.6, 0); ctx.R.add(fill); }
  } else if (base === "desk") {
    const G = helpdesk(); ctx.R.add(G); ctx.ink(G);
    indoor(ctx, { key: 1.2, fill: 1.5, dir: [0.4, 0.85, 0.6] });
    const fl = new THREE.PointLight("#f4f8ff", 4, 10, 1.4); fl.position.set(0, 3.0, 1.5); ctx.R.add(fl);
  } else if (base === "ware") {
    const W = warehouse(); ctx.R.add(W.group);
    if (o.label === "1") for (const [x, y, z, r] of [[1.3, 0, 1.5, -0.25], [1.95, 0, 1.15, 0.2], [1.55, 0.6, 1.35, 0.05], [0.7, 0, 1.9, -0.1]]) { const b = labelBox(W.group, x, y, z); b.rotation.y = r; }
    ctx.ink(W.group);
    indoor(ctx, { key: 1.0, fill: 1.0, dir: [0.35, 0.85, -0.5] });
    const lamp = new THREE.PointLight("#ffd9a0", 6, 6, 1.4); lamp.position.set(0, 2.4, -0.4); ctx.R.add(lamp);
    const TXT = "Five stars. Perfect fit. My whole family loves it.";
    const s0 = num(o, "s0", -1), ty0 = num(o, "ty0", -1), ty1 = num(o, "ty1", -1), vb = num(o, "vb", -1), N = num(o, "count", 0), ct = num(o, "ct", -1);
    let last = "";
    ctx.onFrame((_c, t) => {
      const stars = s0 < 0 ? 0 : Math.max(0, Math.min(5, Math.floor((t - s0) / 0.13) + 1));
      const typed = ty0 < 0 || t < ty0 ? "" : TXT.slice(0, Math.round(TXT.length * Math.min(1, (t - ty0) / Math.max(0.1, ty1 - ty0))));
      const verified = vb < 0 ? 0 : Math.max(0, Math.min(1, (t - vb) / 0.2));
      const q = ct < 0 ? 1 : Math.max(0, Math.min(1, (t - ct) / 0.9)), count = Math.round(N * q * q * (3 - 2 * q));
      const k = `${stars}|${typed}|${verified.toFixed(2)}|${count}`;
      if (k !== last) { last = k; W.lap.draw({ stars, typed, verified, count }); }
    });
  } else throw new Error("no scene " + base);
}

preview(new Proxy({}, { get: (_t, k: string) => (ctx: Ctx) => build(k, ctx), ownKeys: () => ["street", "living", "desk", "ware"], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) as Record<string, (ctx: Ctx) => void>);
