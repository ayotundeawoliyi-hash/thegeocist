// World preview: the outdoor river world (world2.ts) round white stand-in boats: the Little Wren (7.6 x 1.5 x 24 m)
// at x = 0 and the rival (paddle boxes to +-7.5 m) at x = +16, both bow +z. The river's edge foam follows our shore.
import * as THREE from "three";
import { preview } from "../partview";
import { box } from "../../../barings/real";
import { K } from "../../kitpaint";
import { riverWorld2, WORLD_FOAM, worldLight } from "../../world2";
import { updateAll } from "../../steam";

preview({
  world: (ctx) => {
    const W = riverWorld2(); ctx.R.add(W.group); worldLight(ctx.river.light, { scene: ctx.scene });
    const S = new THREE.Group(); ctx.R.add(S);
    box(S, 7.6, 1.5, 24, K.white(), 0, -0.5, -4, 0.05);
    box(S, 10, 2.0, 34, K.white(), 16, -0.5, -6, 0.05); box(S, 15, 2.6, 6, K.white(), 16, -0.2, -2, 0.05);
    ctx.ink(S);
    const sea = ctx.river.sea;
    sea.foam = [sea.foam[0], { a: [16, -23], b: [16, 11], r: 5.0 }, ...WORLD_FOAM];
    let n = 0;
    ctx.onFrame((cam, t) => { W.update(t); updateAll(t, cam); if (n++) console.log("stats tris", ctx.gl.info.render.triangles, "calls", ctx.gl.info.render.calls); });
    let tris = 0, meshes = 0; W.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry?.attributes.position) { meshes++; const c = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; tris += c * ((m as unknown as THREE.InstancedMesh).isInstancedMesh ? (m as unknown as THREE.InstancedMesh).count : 1); } });
    console.log("marks", JSON.stringify(Object.fromEntries(Object.entries(W.marks).map(([k, v]) => [k, v.map((n) => Math.round(n * 100) / 100)]))));
    console.log("world meshes", meshes, "tris (incl. ink)", Math.round(tris));
    for (const c of W.group.children) { let t = 0, n = 0; c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry?.attributes.position) { n++; t += ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * ((m as unknown as THREE.InstancedMesh).isInstancedMesh ? (m as unknown as THREE.InstancedMesh).count : 1); } }); console.log("  part", c.name || c.type, "meshes", n, "tris", Math.round(t)); }
  },
});
