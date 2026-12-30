// Combined scenes for the film and the preview. A scene name is a base plus options, "|"-separated:
//   race|eng=eng.plug.smile|own=owner.hips.smirk|riv=rival.cross.smirk|s1=...|s2=...|glow=0.4|stop=28|quiet=1|qz=150|blast=66|wreck=1
//   town|eng=...|min=miner.contract.smile        vault|min=...|eng=...
// Card k=v places cards/<v>.png (sb_cards.composite: cid.pose.face[.p] = purple). A card left out is not placed.
//   race: the river world, the Little Wren at x 0 and the Iron Queen at x +20 (z = qz), both bow +z.
//         glow = the Queen's boiler glow; stop = time the Wren's plug melts (smoke stops, steam floods out);
//         quiet = the Queen's stacks go quiet; blast = time her boiler blows; wreck = the Queen as a wreck.
import * as THREE from "three";
import { preview, type Ctx } from "../partview";
import { emitter, updateAll, type V3 } from "../../steam";
import { littleWren2, WREN_MARK, WREN_FOAM, WREN_WAKE } from "../../wren";
import { ironQueen, QUEEN_MARK, queenSea } from "../../queen";
import { riverWorld2, WORLD_FOAM, TOWN } from "../../world2";
import { goldenFleeceVault, vaultLighting } from "../../vault";

const WIND: V3 = [0.35, 0, -1.8];
const QX = 20;
/** the Wren rides this much higher so wave crests never wash over her low main deck */
const LIFT = 0.3;
/** under way: the boats steam +z at V m/s over the ground; the world slides past them (the camera rides along). After
 *  the Wren's plug melts she coasts to a stop (speed falls off over ~1.8 s) and the Queen pulls away from her. */
const V = 4.2, COAST = 1.8, CURRENT = 0.9;
const sailed = (t: number, stop: number) => (t < stop ? V * t : V * stop + V * COAST * (1 - Math.exp(-(t - stop) / COAST)));
/** a hull riding the river chop: heave, pitch and roll from a few slow swells (amp 1 under way, less when docked) */
function ride(o: THREE.Object3D, base: THREE.Vector3, t: number, k: number, amp: number) {
  const s = (p: number, ph: number) => Math.sin((2 * Math.PI * t) / p + ph);
  o.position.set(base.x, base.y + amp * (0.045 * s(3.3, k) + 0.02 * s(2.1, 2 * k + 1)), base.z);
  o.rotation.set(amp * (0.006 * s(4.1, k + 2) + 0.002 * s(2.7, k)), 0, amp * (0.010 * s(5.3, 1.3 * k) + 0.003 * s(2.3, k + 4)));
  o.updateMatrix();
}
/** cards standing on a boat move with her hull: each frame their resting position goes through the hull's motion */
function carry(ctx: Ctx, boats: { o: THREE.Object3D; rest: THREE.Matrix4; on: (p: THREE.Vector3) => boolean }[]) {
  const D = new THREE.Matrix4();
  ctx.onFrame(() => {
    for (const m of ctx.R.children) {
      if (m.renderOrder !== 2 || !(m as THREE.Mesh).isMesh) continue;
      const u = m.userData, base: THREE.Vector3 = u.out && m.position.equals(u.out) ? u.base : m.position.clone();
      u.base = base; const b = boats.find((q) => q.on(base));
      if (b) { D.copy(b.o.matrix).multiply(b.rest); m.position.copy(base).applyMatrix4(D); }
      u.out = m.position.clone();
    }
  });
}
const add = (p: number[], x = 0, y = 0, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];
type Opt = Record<string, string>;
const parse = (name: string): [string, Opt] => { const [b, ...r] = name.split("|"); return [b, Object.fromEntries(r.map((s) => s.split("=") as [string, string]))]; };
const num = (o: Opt, k: string, d: number) => (o[k] !== undefined ? +o[k] : d);
const H: Record<string, number> = { eng: 1.75, owner: 1.8, rival: 1.85, stoker1: 1.75, stoker2: 1.75, miner: 1.8 };
/** v = cid.pose.face[.p], or with a spoken line: cid.pose.face[.p]^talkface^from^to (lip flap through talkface_0/1/2 in that window) */
const FLAP = [0, 2, 1, 2, 0, 1];
const card = (ctx: Ctx, v: string | undefined, p: V3) => {
  if (!v) return; const [base, tf, a, b] = v.split("^"); const h = H[base.split(".")[0]] ?? 1.8;
  if (!tf) { ctx.card(`cards/${base}.png`, p[0], p[1], p[2], h, 0.995); return; }
  const q = base.split("."), url = (f: string) => `cards/${[q[0], q[1], f, ...q.slice(3)].join(".")}.png`;
  ctx.card(url(q[2]), p[0], p[1], p[2], h, 0.995, { urls: [url(q[2]), url(tf + "_0"), url(tf + "_1"), url(tf + "_2")],
    pick: (t) => (t >= +a && t < +b ? 1 + FLAP[Math.floor((t - +a) * 10) % 6] : 0) });
};

function wren(ctx: Ctx, x: number, z: number, o: Opt) {
  const b = littleWren2(); b.position.set(x, LIFT, z); ctx.R.add(b);
  const stop = num(o, "stop", 1e9);
  const until = (t: number) => (t < stop ? 1 : 0);
  WREN_MARK.smoke.forEach((p, i) => emitter(b, { kind: "smoke", at: p, wind: WIND, seed: 1 + i, size: 0.75, strength: until }));
  emitter(b, { kind: "chuff", at: WREN_MARK.escape, wind: WIND, seed: 3, size: 0.9, rate: 2, strength: until });
  if (stop < 1e8) {
    emitter(b, { kind: "burst", at: [WREN_MARK.fireDoors], dir: [0, 0.25, 1], start: stop, end: stop + 2.5, seed: 21, glow: 1 });
    emitter(b, { kind: "steam", at: [0.5, 2.05, 1.0], dir: [0, 1, 0.2], start: stop, end: stop + 4, seed: 22, size: 0.5, speed: 6, rate: 14 });
  }
  ctx.onFrame((_c, t) => b.update(sailed(t, stop) / V));
  return b;
}

type AnimCard = { urls: string[]; h: number; sole: number; f0: number; idx: number[]; pos: number[][]; flip: number[] };
/** anim=i: the shot's animated cast from cards/anim_i.json (plan.py: per-frame image, position and flip for each card) */
async function animCards(ctx: Ctx, i: string) {
  const spec = (await (await fetch(`cards/anim_${i}.json`)).json()) as { cards: AnimCard[] };
  for (const c of spec.cards) {
    const at = (t: number) => Math.max(0, Math.min(c.idx.length - 1, Math.round(t * 30) - c.f0));
    ctx.card(c.urls[c.idx[0]], c.pos[0][0], c.pos[0][1], c.pos[0][2], c.h, c.sole, { urls: c.urls, pick: (t) => c.idx[at(t)], pos: (t) => c.pos[at(t)], flip: (t) => c.flip[at(t)] === 1 });
  }
}

async function build(name: string, ctx: Ctx) {
  const [base, o] = parse(name);
  if (o.anim) await animCards(ctx, o.anim);
  const dy = WREN_MARK.deckY + LIFT;
  if (base === "race") {
    const W = riverWorld2(); ctx.R.add(W.group);
    const wren0 = wren(ctx, 0, 0, o);
    const qz = num(o, "qz", 0), wreck = o.wreck === "1";
    const q = ironQueen({ glow: num(o, "glow", 0.35), wreck }); q.position.set(QX, 0, qz); ctx.R.add(q);
    if (!wreck && o.quiet !== "1") QUEEN_MARK.stackTops.forEach((p, i) => emitter(q, { kind: "smoke", at: p, wind: WIND, seed: 11 + i, size: 1.3, dark: 1 }));
    // the blast goes off where the Queen is by then; she stops dead, and once the fireball hides her she is the wreck
    const bt = o.blast ? +o.blast : 1e9, T0 = num(o, "t0", 0), ST = num(o, "stop", 1e9);
    const qrun = (t: number) => (wreck ? 0 : V * 1.04) * (Math.min(t, bt) - T0);
    const bz = qz + 4 + qrun(bt) - (sailed(bt, ST) - sailed(T0, ST));
    let wq: THREE.Object3D | null = null;
    if (o.blast) { emitter(ctx.R, { kind: "blast", at: [QX, 2, bz], start: bt, size: 130, seed: 9 }); wq = ironQueen({ glow: 0, wreck: true }); wq.visible = false; ctx.R.add(wq); }
    if (wreck) QUEEN_MARK.stackTops.forEach((p, i) => emitter(q, { kind: "smoke", at: [p[0], 3, p[2]], wind: WIND, seed: 31 + i, size: 1.0, dark: 0.6, rate: 3 }));
    const qs = queenSea(QX, qz, wreck ? 0.2 : 2.4);
    card(ctx, o.eng, add(WREN_MARK.eng, 0, dy));
    card(ctx, o.own, o.ownd === "1" ? [-2.1, dy, 4.3] : add(WREN_MARK.porch, 0, dy));
    card(ctx, o.riv, add(QUEEN_MARK.promenade[0], QX + 1.5, 0, qz + 0.8));
    card(ctx, o.s1, add(QUEEN_MARK.stokers[1], QX, 0, qz));
    card(ctx, o.s2, add(QUEEN_MARK.stokers[2], QX, 0, qz));
    // under way: the world slides astern, the water streams past, the Queen keeps her speed (stopped once she is a wreck)
    const t0 = num(o, "t0", 0), stop = num(o, "stop", 1e9), vq = wreck ? 0 : V * 1.04;
    const qfoam = qs.foam.map((f) => ({ ...f, a: [...f.a] as [number, number], b: [...f.b] as [number, number] })), qw = { ...qs.wake, c: [...qs.wake.c] as [number, number] };
    ctx.river.sea.foam = [...WREN_FOAM.map((f) => ({ ...f })), ...qfoam, WORLD_FOAM[0], WORLD_FOAM[1]];
    ctx.river.sea.wakes = [...WREN_WAKE.map((w) => ({ ...w, vel: V - CURRENT })), qw];
    const wr = new THREE.Vector3(0, LIFT, 0), qr = new THREE.Vector3(QX, 0, qz); const B = wren0;
    const wrest = new THREE.Matrix4().makeTranslation(0, LIFT, 0).invert(), qrest = new THREE.Matrix4().makeTranslation(QX, 0, qz).invert();
    ctx.river.sea.drift = (t) => [0, CURRENT * t - sailed(t, stop)];
    ctx.onFrame((cam, t) => {
      const dw = sailed(t, stop) - sailed(t0, stop), dq = qrun(t) - dw;
      if (wq) { const gone = t > bt + 0.3; q.visible = !gone; wq.visible = gone; wq.position.set(QX, 0, qz + dq); }
      W.group.position.z = -dw;
      qr.z = qz + dq; ride(q, qr, t, 2.1, wreck ? 0.4 : 0.8); ride(B, wr, t, 0.3, 1);
      qfoam.forEach((f, j) => { f.a[1] = qs.foam[j].a[1] + dq; f.b[1] = qs.foam[j].b[1] + dq; }); qw.c[1] = qs.wake.c[1] + dq; qw.vel = Math.max(0.3, vq - CURRENT);
      q.update(t); W.update(t); updateAll(t, cam);
    });
    carry(ctx, [{ o: B, rest: wrest, on: (p) => p.x < 9 }, { o: q, rest: qrest, on: (p) => p.x >= 9 }]);
  } else if (base === "town") {
    const W = riverWorld2(); ctx.R.add(W.group);
    const x = TOWN.wharf.x1 + 4.2, z = TOWN.z - 6;
    const wb = wren(ctx, x, z, o), wbr = new THREE.Vector3(x, LIFT, z), wbrest = new THREE.Matrix4().makeTranslation(x, LIFT, z).invert();
    ctx.onFrame((_c, t) => ride(wb, wbr, t, 0.3, 0.45));
    carry(ctx, [{ o: wb, rest: wbrest, on: (p) => Math.abs(p.x - x) < 4.5 }]);
    ctx.river.sea.foam = [...WREN_FOAM.map((f) => ({ a: [f.a[0] + x, f.a[1] + z] as [number, number], b: [f.b[0] + x, f.b[1] + z] as [number, number], r: f.r * 0.7 })), ...WORLD_FOAM];
    ctx.river.sea.wakes = [];
    card(ctx, o.eng, add(WREN_MARK.bowSpot, x, dy, z));
    card(ctx, o.min, [TOWN.wharf.x1 - 2.5, TOWN.wharf.y, TOWN.z - 1]);
    ctx.onFrame((cam, t) => { W.update(t); updateAll(t, cam); });
  } else if (base === "vault") {
    ctx.noRiver();
    const V = goldenFleeceVault(); ctx.R.add(V.group);
    ctx.ink(ctx.R);
    const m = V.marks;
    card(ctx, o.min, m.miner.pos as V3);
    card(ctx, o.eng, add(m.doorway.pos, 0.6, 0, 0.4));
    const look = vaultLighting(ctx.scene, ctx.river);
    ctx.onFrame((_c, t) => { look(); V.update(t); });
  } else throw new Error("no scene " + base);
}

const named: Record<string, string> = {
  race: "race|eng=eng.plug.smile|own=owner.hips.smirk|riv=rival.cross.smirk|s1=stoker1.shovel.neutral|s2=stoker2.shovel.worried",
  town: "town|eng=eng.plug.smile|min=miner.contract.smile", vault: "vault|eng=eng.plug.smile|min=miner.contract.smile",
};
preview(new Proxy({}, { get: (_t, k: string) => (ctx: Ctx) => build(named[k] ?? k, ctx), ownKeys: () => Object.keys(named), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) as Record<string, (ctx: Ctx) => void>);
