// Reusable sign / label check for the gravity short. Frame i = a straight-on close-up of sign i (registered in sets.ts `signs`);
// the last frame shows the widest caption. On the first frame it logs a report (lines starting "SIGNCHECK"):
//  - fit: every label drawn with fitText (textfit.ts) - final size vs requested size, and whether it sits inside its margin;
//  - occlusion: rays from the real story cameras (the shots where the sign is seen) to a grid on the sign face; anything hit
//    before the face is listed as BLOCKING, unless it is intended foreground (character cards, held props, grass/flowers);
//  - captions: any caption that had to shrink to keep its margin.
// Render: node scripts/stills.mjs GravitySignCheck <prefix> 0,1,2,...  (and read the SIGNCHECK lines)
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { EffectPass, FXAAEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { FPS } from "./story";
import { CAPS } from "./captions";
import { loadSprites } from "./cast";
import { loadAssets } from "./assets";
import { FIT_LOG } from "./textfit";
import { capSize } from "./Gravity";

export const SIGN_CHECK_FRAMES = 9;
const ALLOWED = ["character card", "brush", "mug", "grass", "flowers"];
const label = (o: THREE.Object3D) => { let p: THREE.Object3D | null = o; while (p) { if (p.name) return p.name; p = p.parent; } return o.type; };
const shown = (o: THREE.Object3D) => { let p: THREE.Object3D | null = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; };
const inside = (o: THREE.Object3D, root: THREE.Object3D) => { let p: THREE.Object3D | null = o; while (p) { if (p === root) return true; p = p.parent; } return false; };

const report = (world: World, gl: THREE.WebGLRenderer, scene: THREE.Scene) => {
  const out: string[] = [];
  for (const f of FIT_LOG) out.push(`fit ${f.ok ? "OK  " : "FAIL"} [${f.key}] "${f.text}" ${f.px0}px${f.px < f.px0 ? ` -> ${f.px}px (shrunk to fit)` : ""}, ${f.width}/${f.box}px`);
  const cam = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.08, 5000), rc = new THREE.Raycaster(); rc.camera = cam;
  for (const sg of world.w.signs) {
    const blocking = new Map<string, number>(), fore = new Map<string, number>(); let rays = 0, back = 0; const fm = (sg.face as THREE.Mesh).material as THREE.Material;
    for (const T of sg.seen) {
      world.update(Math.round(T * FPS), cam, scene, gl); world.root.updateMatrixWorld(true); cam.updateMatrixWorld(true);
      const ge = (sg.face as THREE.Mesh).geometry; ge.computeBoundingBox(); const bb = ge.boundingBox!;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
        const p = sg.face.localToWorld(new THREE.Vector3(bb.min.x + (bb.max.x - bb.min.x) * (0.1 + 0.2 * i), bb.min.y + (bb.max.y - bb.min.y) * (0.2 + 0.3 * j), 0));
        const ndc = p.clone().project(cam); if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1 || ndc.z > 1 || ndc.z < -1) continue;
        rays++; const nW = new THREE.Vector3(0, 0, 1).applyQuaternion(sg.face.getWorldQuaternion(new THREE.Quaternion())); if (fm.side === THREE.FrontSide && nW.dot(cam.position.clone().sub(p)) < 0) back++;
        const d = cam.position.distanceTo(p); rc.set(cam.position, p.clone().sub(cam.position).normalize()); rc.far = d - 0.03;
        for (const h of rc.intersectObject(world.root, true)) { const o = h.object, m = (o as THREE.Mesh).material as THREE.Material;
          if (!shown(o) || o.userData.outline || inside(o, sg.face) || (sg.own && inside(o, sg.own)) || (m && !Array.isArray(m) && m.side === THREE.BackSide) || o === world.sky) continue;
          const n = o.userData.cast ? "character card" : label(o); const bucket = ALLOWED.includes(n) ? fore : blocking; bucket.set(n, (bucket.get(n) ?? 0) + 1); break; } } }
    const fmt = (m: Map<string, number>) => [...m].map(([k, v]) => `${k} x${v}`).join(", ") || "none";
    out.push(`occlusion ${back ? "BACKFACING" : blocking.size ? "BLOCKED" : rays ? "CLEAR  " : "OFFSCREEN"} [${sg.key}] ${rays} rays from ${sg.seen.length} story frames${back ? `, ${back} see the BACK of the face` : ""}; blocking: ${fmt(blocking)}; foreground (ok): ${fmt(fore)}`);
  }
  const g = document.createElement("canvas").getContext("2d")!; const small = CAPS.map((c) => c.w.join(" ")).filter((s) => capSize(s) < 96);
  out.push(`captions: ${CAPS.length} checked, ${small.length} shrunk to keep the margin${small.length ? ": " + small.map((s) => `"${s}" ${capSize(s)}px`).join(", ") : ""}`); void g;
  return out;
};

const Inner: React.FC<{ handle: number }> = ({ handle }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => ({ tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), fxaa: new EffectPass(camera, new FXAAEffect()) }), [camera]);
  useMemo(() => { for (const l of report(world, gl, scene)) for (let k = 0; k < l.length; k += 280) console.warn("SIGNCHECK " + l.slice(k, k + 280)); }, [world, gl, scene]);
  const signs = world.w.signs, sg = signs[Math.min(f, signs.length - 1)], cam = camera as THREE.PerspectiveCamera;
  const T = f < signs.length ? sg.show : CAPS[wideCap()].s + 0.05;
  world.update(Math.round(T * FPS), cam, scene, gl);
  if (f < signs.length) { world.root.updateMatrixWorld(true);
    const ge = (sg.face as THREE.Mesh).geometry; ge.computeBoundingBox(); const c = sg.face.localToWorld(ge.boundingBox!.getCenter(new THREE.Vector3()));
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(sg.face.getWorldQuaternion(new THREE.Quaternion())); if ((((sg.face as THREE.Mesh).material as THREE.Material).side !== THREE.FrontSide) && n.dot(cam.position.clone().sub(c)) < 0) n.negate();
    const vf = (40 * Math.PI) / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * (1080 / 1920)), d = Math.max(sg.h / 2 / Math.tan(vf / 2), sg.w / 2 / Math.tan(hf / 2)) * 1.2;
    cam.position.copy(c).addScaledVector(n, d); cam.up.set(0, 1, 0); cam.lookAt(c); cam.fov = 40; cam.near = 0.02; cam.updateProjectionMatrix(); world.sky.position.copy(cam.position); }
  useEffect(() => { continueRender(handle); }, [handle]);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={0}><primitive object={fx.tone} dispose={null} /><primitive object={fx.fxaa} dispose={null} /></EffectComposer>
    </>
  );
};
const wideCap = () => { let best = 0, bw = 0; const g = document.createElement("canvas").getContext("2d")!; g.font = `900 96px Inter, "DejaVu Sans", sans-serif`;
  CAPS.forEach((c, i) => { const w = g.measureText(c.w.join(" ")).width; if (w > bw) { bw = w; best = i; } }); return best; };

const Label: React.FC = () => {
  const f = useCurrentFrame();
  if (f < SIGN_CHECK_FRAMES - 1) return null;
  const txt = CAPS[wideCap()].w.join(" "), fs = capSize(txt);
  const base: React.CSSProperties = { position: "absolute", left: 30, right: 30, top: 1150, textAlign: "center", fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900, fontSize: fs, lineHeight: 1.05, letterSpacing: -1, color: "#fff" };
  return (<AbsoluteFill>
    <div style={{ position: "absolute", left: 1080 * 0.06, right: 1080 * 0.06, top: 1100, height: 200, border: "3px dashed #ff3b30" }} />
    <div style={{ ...base, color: "#000", WebkitTextStroke: "22px #000" }}>{txt}</div><div style={base}>{txt}</div>
  </AbsoluteFill>);
};

export const GravitySignCheck: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("sign check assets"));
  useEffect(() => { Promise.all([loadSprites(), loadAssets()]).then(() => setReady(true)); }, []);
  return (
    <AbsoluteFill style={{ background: "#9cc4ea" }}>
      {ready ? <ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: false, stencil: false }} camera={{ fov: 40, near: 0.02, far: 5000 }}><Inner handle={handle} /></ThreeCanvas> : null}
      <Label />
    </AbsoluteFill>
  );
};
