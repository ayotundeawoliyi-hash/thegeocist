// "Yahoo said no to $44 billion": an original ~138 s short, flat 2D cast in a busy 3D toy city.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain:
//   InkPass (world ink) -> lens blur (focus on the shot's look target) -> bloom + NEUTRAL tone map -> FXAA.
// Fonts + logo images load first (delayRender): the world paints logos into its textures when it is built.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, EffectPass, FXAAEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "../whitedeath/ink";
import { LensPass } from "../whitedeath/lensblur";
import { TOTAL, FPS, shotAt, dofAt, flashAt } from "./story";
import { CAPS } from "./captions";
import { assetsReady } from "./logos";
import { GradeEffect } from "./grade";

export const YAHOO_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; bloom: boolean; fxaa: boolean; grade: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, bloom: true, fxaa: true, grade: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.65, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3();

const Inner: React.FC<{ handle: number }> = ({ handle }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => { const grade = new GradeEffect(); return {
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensPass(camera as THREE.PerspectiveCamera, { maxCoC: 34, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    fxaa: new EffectPass(camera, new FXAAEffect()),
    grade, gradePass: new EffectPass(camera, grade),
  }; }, [camera, scene]);
  useEffect(() => () => { for (const p of [fx.ink, fx.lens] as { dispose?: () => void }[]) { try { p.dispose?.(); } catch { /* already disposed by the composer */ } } }, [fx]);
  useEffect(() => { continueRender(handle); }, [handle]);
  const post = useMemo(() => (
    <EffectComposer multisampling={0}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : <></>}
      {on.lens ? <primitive object={fx.lens} dispose={null} /> : <></>}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : <></>}
      <primitive object={fx.tone} dispose={null} />
      {on.fxaa ? <primitive object={fx.fxaa} dispose={null} /> : <></>}
      {on.grade ? <primitive object={fx.gradePass} dispose={null} /> : <></>}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(shotAt(f).id, f, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, target.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = dofAt(f);
  fx.grade.seed = (f * 7.31) % 97;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

/** 1-3 words at a time: Montserrat 800, white with a thick black outline, key words (money, years, the concept) in yellow */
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
const Flash: React.FC = () => {
  const o = flashAt(useCurrentFrame());
  return o > 0 ? <AbsoluteFill style={{ background: "#ffffff", opacity: o * 0.9 }} /> : null;
};

export const YahooShort: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("yahoo fonts + logos"));
  useEffect(() => { assetsReady(staticFile("fonts/")).then(() => setReady(true)); }, []);
  const dpr = (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
  return (
    <AbsoluteFill style={{ background: "#9ccaf0" }}>
      {ready ? (
        <ThreeCanvas width={1080} height={1920} {...(dpr ? { dpr } : {})} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }}
          camera={{ fov: 40, near: 0.1, far: 2000 }}>
          <Inner handle={handle} />
        </ThreeCanvas>
      ) : null}
      <Flash />
      {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
    </AbsoluteFill>
  );
};
