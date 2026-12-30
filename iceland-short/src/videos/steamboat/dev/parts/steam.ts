// Steam and smoke preview (steam.ts): the old Little Wren on the river with coal smoke on both stacks, an escape-pipe
// chuff, a whistle blast (t 0.3 .. 1.5) and a safety-valve pop (t 2.0 .. 2.6); the fusible-plug burst on boiler2 on a
// plank deck (t 0 .. 3); the far boiler explosion rising above the trees up the river.
import * as THREE from "three";
import { preview } from "../partview";
import { littleWren, banks } from "../../river";
import { boiler2 } from "../../props2";
import { K } from "../../kitpaint";
import { box, cyl } from "../../../barings/real";
import { lathe } from "../../items";
import { emitter, updateAll, boilerBurst, burstFire, WREN, type V3 } from "../../steam";

/** apparent wind on the Wren: the river runs past at 0.9 m/s (she steams +z) plus a light breeze from starboard */
const WIND: V3 = [0.35, 0, -1.8];

preview({
  steam: (ctx) => {
    const B = littleWren(); ctx.R.add(B);
    // an escape pipe on the hurricane roof aft of the stacks (the chuff source)
    const E = new THREE.Group(); B.add(E);
    cyl(E, 0.1, 0.1, 3.0, K.stack(), 2.4, 4.9, -8.5, 16);
    lathe(E, [[0.1, 0], [0.16, 0.18], [0.16, 0.22], [0.12, 0.22], [0.08, 0.04], [0, 0.04]], K.stack(), 20, 2.4, 7.9, -8.5);
    box(E, 0.3, 0.08, 0.3, K.ironDk(), 2.4, 4.9, -8.5, 0.01);
    ctx.ink(E);
    emitter(B, { kind: "smoke", at: WREN.stack, wind: WIND, seed: 1 });
    emitter(B, { kind: "smoke", at: WREN.twin, wind: WIND, seed: 2 });
    emitter(B, { kind: "chuff", at: [2.4, 8.08, -8.5], wind: WIND, seed: 3 });
    emitter(B, { kind: "steam", at: WREN.whistle, dir: [0, 1, 0.3], wind: WIND, start: 0.3, end: 1.5, seed: 4 });
    emitter(B, { kind: "steam", at: WREN.safety, wind: WIND, start: 2.0, end: 2.6, seed: 5, size: 0.36, speed: 5.5 });
    ctx.onFrame((cam, t) => updateAll(t, cam));
  },
  burst: (ctx) => {
    const F = new THREE.Group(); F.position.y = 0.6; ctx.R.add(F);
    box(F, 9, 0.3, 9, K.deck(), 0, -0.3, -1.6, 0.02);
    const b = boiler2({ stack: 3.0, light: true }); F.add(b);
    F.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; });
    ctx.ink(F);
    // the fire: the door openings' emissive paint and the firelight, dimmed as the steam drowns it
    const fires: THREE.MeshStandardMaterial[] = [], lights: THREE.PointLight[] = [];
    b.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m && m.emissiveMap) fires.push(m); if ((o as THREE.PointLight).isPointLight) lights.push(o as THREE.PointLight); });
    const dark = new THREE.Color("#3a2a24"), white = new THREE.Color("#ffffff");
    boilerBurst(b, { start: 0 });
    ctx.onFrame((cam, t) => {
      const k = burstFire(t, 0);
      for (const m of fires) { m.emissiveIntensity = 1.6 * k; m.color.copy(dark).lerp(white, k); }
      for (const l of lights) l.intensity = 0.9 * k;
      updateAll(t, cam);
    });
  },
  blast: (ctx) => {
    ctx.R.add(banks());
    const B = littleWren(); ctx.R.add(B);
    emitter(B, { kind: "smoke", at: WREN.stack, wind: WIND, seed: 1 });
    emitter(B, { kind: "smoke", at: WREN.twin, wind: WIND, seed: 2 });
    emitter(ctx.R, { kind: "blast", at: [-70, 0.4, -380], start: 0, size: 100, seed: 9 });
    ctx.onFrame((cam, t) => updateAll(t, cam));
  },
});
