// The cast: every kit-built character in a lineup on a plank deck over the river, each turned toward the camera
// (rebuilt every frame). Time t ≥ 50 turns them all to face +z instead (for the 3/4 view); t = 20 + k gives everyone expression EXPRS[k].
import * as THREE from "three";
import { preview } from "../partview";
import { K } from "../../kitpaint";
import { box } from "../../../barings/real";
import { kitCast, disposeCast, EXPRS, type CastName } from "../../kitcast";

export const LINEUP: CastName[] = ["stoker2", "stoker1", "owner", "engineer", "miner", "captain", "guard"];
export const SPACING = 1.15;

preview({
  cast: (ctx) => {
    const F = new THREE.Group(); F.position.y = 0.6; ctx.R.add(F);
    box(F, 10, 0.3, 4.5, K.deck(), 0, -0.3, -0.5, 0.0);
    ctx.ink(F);
    const G = new THREE.Group(); G.position.y = 0.6; ctx.R.add(G);
    let live: THREE.Object3D[] = [];
    ctx.onFrame((cam, t) => {
      for (const o of live) disposeCast(o); live = [];
      LINEUP.forEach((n, i) => {
        const x = (i - (LINEUP.length - 1) / 2) * SPACING;
        const opts = t >= 50 ? { turn: 0 } : t >= 20 && t < 30 ? { expr: EXPRS[Math.floor(t - 20) % EXPRS.length] } : {};
        live.push(kitCast(n, G, x, 0, 0, cam.position, ctx.river.light.sunDir, opts));
      });
    });
  },
});
