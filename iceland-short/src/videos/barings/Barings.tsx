// "The bank sold for one pound": an original ~77 s short, flat 2D cast in clean, bright, realistic 3D sets.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain:
//   N8AO ambient occlusion -> lens blur (focus on the shot's look target) -> bloom + NEUTRAL tone map -> FXAA -> grade.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, EffectPass, FXAAEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { N8AOPostPass } from "n8ao";
import { World } from "./world";
import { LensPass } from "../whitedeath/lensblur";
import { TOTAL, FPS, shotAt, dofAt, flashAt } from "./story";
import { CAPS } from "./captions";
import { assetsReady } from "../yahoo/logos";
import { GradeEffect } from "../yahoo/grade";

export const BARINGS_FRAMES = TOTAL;
type PostToggles = { ao: boolean; lens: boolean; bloom: boolean; fxaa: boolean; grade: boolean };
const toggles = (): PostToggles => ({ ao: true, lens: true, bloom: true, fxaa: true, grade: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.45, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3();

const Inner: React.FC<{ handle: number }> = ({ handle }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => { const w = new World(); w.initEnv(gl); return w; }, [gl]);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => {
    const grade = new GradeEffect({ grain: 0.018, vig: 0.28, ca: 0.0025 });
    const ao = new N8AOPostPass(scene, camera, size.width * gl.getPixelRatio(), size.height * gl.getPixelRatio());
    Object.assign(ao.configuration, { aoRadius: 1.4, distanceFalloff: 1.2, intensity: 2.2, halfRes: true, denoiseSamples: 8, denoiseRadius: 10, aoSamples: 16, gammaCorrection: false, color: new THREE.Color("#1c1420") });
    return {
      ao, lens: new LensPass(camera as THREE.PerspectiveCamera, { maxCoC: 30, nearScale: 1.2 }), bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), fxaa: new EffectPass(camera, new FXAAEffect()), grade, gradePass: new EffectPass(camera, grade),
    };
  }, [camera, scene, gl, size]);
  useEffect(() => () => { for (const p of [fx.lens] as { dispose?: () => void }[]) { try { p.dispose?.(); } catch { /* disposed by the composer */ } } }, [fx]);
  useEffect(() => { continueRender(handle); }, [handle]);
  const post = useMemo(() => (
    <EffectComposer multisampling={0}>
      {on.ao ? <primitive object={fx.ao} dispose={null} /> : <></>}
      {on.lens ? <primitive object={fx.lens} dispose={null} /> : <></>}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : <></>}
      <primitive object={fx.tone} dispose={null} />
      {on.fxaa ? <primitive object={fx.fxaa} dispose={null} /> : <></>}
      {on.grade ? <primitive object={fx.gradePass} dispose={null} /> : <></>}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(shotAt(f).id, f, cam, scene);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, target.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = dofAt(f);
  fx.grade.seed = (f * 7.31) % 97; fx.grade.sepia = world.sepia;
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

/** 1-3 words at a time: Montserrat 800, white with a thick black outline, key words in yellow */
const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const c = CAPS.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!c) return null;
  const age = (t - c.s + 0.04) * FPS, sc = age < 4 ? 0.86 + 0.14 * (age / 4) + 0.06 * Math.sin((age / 4) * Math.PI) : 1;
  const len = c.w.map((w) => w.t).join(" ").length, fs = len > 15 ? Math.round(62 * 15 / len) + 4 : 66;
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: 1358, transform: `translateY(-50%) scale(${sc.toFixed(3)})`, transformOrigin: "50% 50%", textAlign: "center",
      fontFamily: "Montserrat, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: fs, letterSpacing: 0.4, lineHeight: 1.1,
      WebkitTextStroke: "14px #000", paintOrder: "stroke fill" as never, textShadow: "0 4px 6px rgba(0,0,0,0.35)" }}>
      {c.w.map((w, i) => <span key={i} style={{ color: w.k ? "#ffd23a" : "#ffffff" }}>{w.t}{i < c.w.length - 1 ? " " : ""}</span>)}
    </div>
  );
};
const Flash: React.FC = () => { const o = flashAt(useCurrentFrame()); return o > 0 ? <AbsoluteFill style={{ background: "#ffffff", opacity: o * 0.9 }} /> : null; };

export const BaringsShort: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("barings fonts"));
  useEffect(() => { assetsReady(staticFile("fonts/")).then(() => setReady(true)); }, []);
  const dpr = (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
  return (
    <AbsoluteFill style={{ background: "#dcecf8" }}>
      {ready ? (
        <ThreeCanvas width={1080} height={1920} {...(dpr ? { dpr } : {})} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }}
          camera={{ fov: 40, near: 0.08, far: 1500 }}>
          <Inner handle={handle} />
        </ThreeCanvas>
      ) : null}
      <Flash />
      {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
    </AbsoluteFill>
  );
};
