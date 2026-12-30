// Props shelf: the detailed props from props2.ts on a plank pier over the river. One scene per group so each render
// call builds only what it frames: items (everything, 8 m apart along x), boiler, gold, desk, deck, plug.
// Pier top at y = 0.6 (the group F); every prop's base sits on it.
import * as THREE from "three";
import { preview, type Ctx } from "../partview";
import { K } from "../../kitpaint";
import { box } from "../../../barings/real";
import {
  boiler2, gold2, desk2, telegraph2, crate2, coalBunker, barrel2, shovel2, strongbox2, plug2, plugPlate, leadLadle, leadPig, sack2, coinHeap, pouch, coin, COIN_T, deckWood, oak,
} from "../../props2";

const pier = (ctx: Ctx, x0: number, x1: number) => {
  const F = new THREE.Group(); F.position.y = 0.6; ctx.R.add(F);
  box(F, x1 - x0, 0.3, 9, deckWood(), (x0 + x1) / 2, -0.3, 0.5, 0.02);
  return F;
};
const put = (F: THREE.Object3D, o: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; F.add(o); return o; };
const done = (ctx: Ctx, F: THREE.Object3D) => { F.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; }); ctx.ink(F); };

preview({
  items: (ctx) => {
    const F = pier(ctx, -6, 54);
    put(F, plugPlate(), 0, 0, 0.3);
    put(F, boiler2({ stack: 2.0, light: true, plug: true }), 8, 1.5);
    put(F, gold2(), 16, 0);
    put(F, desk2(), 24, 0);
    put(F, telegraph2(), 32, 0);
    put(F, crate2(0.72), 39.2, -0.1, -0.3); put(F, coalBunker(7), 40.6, 0.0); put(F, barrel2(), 42.0, -0.4);
    put(F, shovel2(), 40.9, 0.9, 0.5);
    put(F, strongbox2(), 48, 0, 0.25);
    done(ctx, F);
  },
  boiler: (ctx) => {
    const F = pier(ctx, -6, 6);
    put(F, boiler2({ stack: 4.0, light: true, plug: true }), 0, 0);
    done(ctx, F);
  },
  gold: (ctx) => {
    const F = pier(ctx, -4, 8);
    put(F, gold2(), 0, 0);
    put(F, strongbox2(), 4, 0, 0.2);
    done(ctx, F);
  },
  desk: (ctx) => {
    const F = pier(ctx, -4, 8);
    put(F, desk2(), 0, 0);
    put(F, telegraph2(), 4, 0);
    done(ctx, F);
  },
  deck: (ctx) => {
    const F = pier(ctx, -4, 6);
    put(F, coalBunker(7), 0, 0);
    put(F, shovel2(), 0.75, 1.05, 0.5);
    put(F, crate2(0.72), -1.35, -0.1, -0.3);
    put(F, barrel2(), 1.35, -0.35);
    sack2(F, -1.95, 0.45, 1, 0.4);
    done(ctx, F);
  },
  plug: (ctx) => {
    const F = pier(ctx, -4, 4);
    // a workbench: oak top on two trestles
    box(F, 1.4, 0.06, 0.7, oak("#8a5530"), 0, 0.74, 0, 0.012);
    for (const sx of [-1, 1]) { box(F, 0.08, 0.74, 0.6, oak("#6e4224"), sx * 0.55, 0, 0, 0.012); }
    const Bn = new THREE.Group(); Bn.position.y = 0.8; F.add(Bn);
    put(Bn, plug2(1), -0.12, 0.12, 0.2);
    put(Bn, plug2(1, { cut: true }), 0.0, 0.14, 0);
    const lying = plug2(1); lying.rotation.set(0, 0, Math.PI / 2); lying.position.set(0.12, 0.0192 * 0.87, 0.16); Bn.add(lying);
    put(Bn, plugPlate(), 0.32, -0.12, -0.25);
    put(Bn, plugPlate({ plug: false }), -0.05, -0.18, 0.15);
    put(Bn, leadLadle(), -0.42, 0.05, 0.4);
    put(Bn, leadPig(), -0.4, -0.2, 0.2);
    put(Bn, coinHeap(0.08, 0.06, 0.04, 5, 4), 0.45, 0.18);
    pouch(Bn, 0.55, -0.05, 1, 0.3); coin(Bn, 0.3, COIN_T / 2, 0.25, 0, 0, 0);
    done(ctx, F);
  },
});
