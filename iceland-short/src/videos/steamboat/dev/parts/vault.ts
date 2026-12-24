// Vault preview: the Golden Fleece Bank vault (vault.ts) with its interior light. Scene "vault".
// A 1.75 m stand-in capsule marks the miner's spot; it shows only in frames rendered at t = 7 (the hero view).
import * as THREE from "three";
import { preview } from "../partview";
import { goldenFleeceVault, vaultLighting } from "../../vault";

preview({
  vault: (ctx) => {
    ctx.noRiver();
    const V = goldenFleeceVault();
    ctx.R.add(V.group);
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.75 - 0.56, 8, 20), new THREE.MeshStandardMaterial({ color: "#f4efe4", roughness: 0.6 }));
    cap.position.set(V.marks.miner.pos[0], 0.875, V.marks.miner.pos[2]); cap.castShadow = true; cap.visible = false; ctx.R.add(cap);
    ctx.ink(ctx.R);
    const look = vaultLighting(ctx.scene, ctx.river);
    ctx.onFrame((_cam, t) => { look(); V.update(t); cap.visible = Math.abs(t - 7) < 0.01; });
  },
});
