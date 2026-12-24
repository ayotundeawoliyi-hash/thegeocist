// Dipper short · CAST LINEUP: the five characters on an airfield apron with green hills behind; idle acting and blinks.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { applySiteLight, LOOK } from "../../kit/character/paint";
LOOK.flat = 0.72;   // flat 2D cartoon fill like the reference, only a soft shade on the side away from the light
import { mountLight, paintedSky, palette, fog, worldMat, contactShadow } from "../../kit/light";
import { POSES, SPOTS } from "./acting";

export const D_SCALE = 0.5;
const Inner: React.FC<{ w: number; h: number; only?: string }> = ({ w, h, only }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    const P = palette("#f4efe6", "#7d8aa0", "#f2701f"); P.skyTop.set("#3f86d8"); P.horizon.set("#d6e8f6");
    const L = mountLight(scene, gl, P, { sun: [-0.5, 0.75, 0.6], strength: 2.6, fill: 0.55 });
    paintedSky(scene, P, L.sunDir); fog(scene, P, 30, 220);
    const root = new THREE.Group(); scene.add(root);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), worldMat("#6dbb3c")); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; root.add(grass);
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), worldMat("#8f949c")); apron.rotation.x = -Math.PI / 2; apron.position.set(0, 0.005, 0); apron.receiveShadow = true; root.add(apron);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.14), worldMat("#f3efe2")); line.rotation.x = -Math.PI / 2; line.position.set(0, 0.01, 1.9); root.add(line);
    for (const [x, z, r, s] of [[-30, -70, 30, 0.35], [10, -90, 42, 0.3], [45, -60, 26, 0.4], [-60, -55, 22, 0.45], [25, -45, 14, 0.5]]) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), worldMat(z < -60 ? "#7fae55" : "#5ea33a")); hill.scale.y = s; hill.position.set(x, -2, z); root.add(hill);
    }
    const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); scene.add(chars);
    for (const [id, p] of Object.entries(SPOTS)) contactShadow(root, p[0] * D_SCALE, 0, p[1] * D_SCALE, 0.4, 0.22, 0.5, P);
    return { L, chars };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("init"));
  useEffect(() => { advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); }, [handle, advance]);
  const wide = w > h;
  cam.fov = wide ? 30 : 42; cam.aspect = w / h; cam.near = 0.05; cam.far = 2500;
  if (only) { const p = SPOTS[only]; const x = p[0] * D_SCALE, z = p[1] * D_SCALE; cam.fov = 30; cam.position.set(x + 0.05 * Math.sin(F / 60), 1.0, z + 4.4); cam.lookAt(x, 0.9, z); }
  else { cam.position.set(0.15 * Math.sin(F / 60), 1.05, wide ? 7.6 : 8.8); cam.lookAt(0, 0.86, 0); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  W.L.fit(cam, 30, 8);
  const camD = W.chars.worldToLocal(cam.position.clone()), keyD = W.L.sunDir.clone();
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z], shadow: "#2e3a78", shadowStrength: 0.45, shadowLength: 1.2 };
  useLayoutEffect(() => {
    const gs = POSES.filter((c) => !only || c.id === only).map((c) => buildCharacter(c.pose(F), c.style, env));
    gs.forEach((g) => { g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); W.chars.add(g); });
    applySiteLight(W.chars, { color: "#ffffff", ambient: "#e2e4f2" });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};
export const Lineup: React.FC<{ w: number; h: number; only?: string }> = ({ w, h, only }) => (
  <AbsoluteFill style={{ backgroundColor: "#cfe3f2" }}>
    <ThreeCanvas width={w} height={h} shadows gl={{ antialias: true, stencil: false }} camera={{ fov: 30, near: 0.05, far: 2500 }}><Inner w={w} h={h} only={only} /></ThreeCanvas>
  </AbsoluteFill>
);
