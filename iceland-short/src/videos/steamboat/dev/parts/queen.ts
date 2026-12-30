// The Iron Queen on the river (no banks): "queen" (cold fires), "queenglow" (glow 1), "wreck" (the quiet aftermath),
// "race" (the Queen at x 0 and the Little Wren to her left at x -16 for the scale of the two).
import * as THREE from "three";
import { preview, type Ctx } from "../partview";
import { ironQueen, QUEEN_FOAM, QUEEN_WAKE, queenSea } from "../../queen";
import { littleWren } from "../../river";

const put = (ctx: Ctx, o: { glow?: number; wreck?: boolean }) => {
  const q = ironQueen(o); ctx.R.add(q);
  let tri = 0, meshes = 0; q.traverse((m) => { const g = (m as THREE.Mesh).geometry; if ((m as THREE.Mesh).isMesh && g && !m.userData.isInk) { meshes++; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  console.log(`queen ${o.wreck ? "wreck" : "intact"}: ${meshes} meshes, ${Math.round(tri / 1000)}k triangles (ink doubles them)`);
  if (/tris=1/.test(location.search)) { const L: [number, string][] = []; q.traverse((m) => { const g = (m as THREE.Mesh).geometry; if ((m as THREE.Mesh).isMesh && g && !m.userData.isInk) { const mt = (m as THREE.Mesh).material as THREE.MeshStandardMaterial; L.push([(g.index ? g.index.count : g.attributes.position.count) / 3, `${m.parent?.type}/${(mt.color ? "#" + mt.color.getHexString() : "?")}/${g.type}`]); } });
    L.sort((x, y) => y[0] - x[0]); for (const [n, s] of L.slice(0, 30)) console.log(`tri ${Math.round(n)} ${s}`);
    const by = new Map<string, number>(); for (const [n, s] of L) by.set(s.split("/")[1], (by.get(s.split("/")[1]) ?? 0) + n); const G0 = q.children[0]; for (const top of [...G0.children, ...q.children.slice(1)]) { let n = 0; top.traverse((m) => { const g = (m as THREE.Mesh).geometry; if ((m as THREE.Mesh).isMesh && g && !m.userData.isInk) n += (g.index ? g.index.count : g.attributes.position.count) / 3; }); if (n > 2500 && top.type !== "Mesh") console.log(`grp ${Math.round(n)} ${top.children.length} at ${top.position.toArray().map((v) => v.toFixed(1))}`); }
    console.log("bycol " + [...by].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + ":" + Math.round(v / 1000)).join(" ")); }
  ctx.onFrame((_c, t) => q.update(t));
  return q;
};
const glowFromUrl = () => { const m = /glow=([0-9.]+)/.exec(location.search); return m ? +m[1] : null; };

preview({
  queen: (ctx) => {
    put(ctx, { glow: glowFromUrl() ?? 0 });
    ctx.river.sea.foam = [...QUEEN_FOAM]; ctx.river.sea.wakes = [QUEEN_WAKE];
  },
  queenglow: (ctx) => {
    put(ctx, { glow: 1 });
    ctx.river.sea.foam = [...QUEEN_FOAM]; ctx.river.sea.wakes = [QUEEN_WAKE];
  },
  queenhalf: (ctx) => {
    put(ctx, { glow: 0.45 });
    ctx.river.sea.foam = [...QUEEN_FOAM]; ctx.river.sea.wakes = [QUEEN_WAKE];
  },
  wreck: (ctx) => {
    put(ctx, { wreck: true });
    const s = queenSea(0, 0, 0.25); ctx.river.sea.foam = s.foam; ctx.river.sea.wakes = [s.wake]; ctx.river.sea.drift = (t) => [0, 0.15 * t];
  },
  race: (ctx) => {
    put(ctx, { glow: 0.3 });
    const w = littleWren(); w.position.x = -16; ctx.R.add(w);
    ctx.river.sea.foam = [...QUEEN_FOAM, { a: [-16, -15.2], b: [-16, 6.2], r: 3.75 }];
    ctx.river.sea.wakes = [QUEEN_WAKE, { c: [-16, -3.2], dir: [0, 1], L: 23.6, B: 7.6, vel: 2.4 }];
  },
});
