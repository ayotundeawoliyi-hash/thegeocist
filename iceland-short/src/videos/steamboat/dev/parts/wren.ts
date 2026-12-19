// The Little Wren on the river (no banks): the hero boat at the origin, her foam and wake, wheel and flags moving,
// coal smoke from both stacks and the escape pipes chuffing (steam.ts).
import * as THREE from "three";
import { preview } from "../partview";
import { littleWren2, WREN_FOAM, WREN_WAKE, WREN_MARK } from "../../wren";
import { emitter, updateAll, type V3 } from "../../steam";

/** apparent wind on the Wren steaming +z: the river runs past plus a light breeze from starboard */
const WIND: V3 = [0.35, 0, -1.8];

preview({
  wren: (ctx) => {
    const t0 = performance.now();
    const b = littleWren2(); ctx.R.add(b);
    ctx.river.sea.foam = WREN_FOAM.map((f) => ({ ...f }));
    ctx.river.sea.wakes = WREN_WAKE.map((w) => ({ ...w }));
    WREN_MARK.smoke.forEach((p, i) => emitter(b, { kind: "smoke", at: p, wind: WIND, seed: 1 + i, size: 0.75 }));
    emitter(b, { kind: "chuff", at: WREN_MARK.escape, wind: WIND, seed: 3, size: 0.9, rate: 2 });
    ctx.onFrame((cam, t) => { b.update(t); updateAll(t, cam); });
    let tris = 0, meshes = 0, inks = 0;
    b.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; if (m.userData.isInk) inks++; else { meshes++; tris += n; } });
    console.log(`wren: ${meshes} meshes, ${inks} ink, ${Math.round(tris / 1000)}k tris, built in ${Math.round(performance.now() - t0)} ms`);
  },
});
