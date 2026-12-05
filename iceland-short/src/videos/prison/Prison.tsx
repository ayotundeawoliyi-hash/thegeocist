// "The Country That Ran Out of Criminals": a 72 s story short, 2D hand-drawn cast in a 3D Dutch world.
// One three.js world (world.ts) posed per frame from the story (story.ts); post = bloom + neutral tone map + FXAA.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, EffectPass, FXAAEffect, HueSaturationEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { World } from "./world";
import { TOTAL, FPS } from "./story";
import { CAPS } from "./captions";
import { Watermark } from "../common/Watermark";

// key words highlighted in yellow
const KEY = new Set("nobody prisoner netherlands emptier crime falling fines jail early closing prisons hilarious furniture money heating lights idea belgiums packed deal buses belgian norway criminals line millions rent norwegians south hotel pay locked".split(" "));
const isKey = (w: string) => KEY.has(w.toLowerCase().replace(/[^a-z]/g, ""));

export const PRISON_FRAMES = TOTAL;

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => {
    const dof = new DepthOfFieldEffect(camera, { focusDistance: 0.01, focusRange: 0.005, bokehScale: 2.6, resolutionScale: 0.5 });
    return {
    dof, dofPass: new EffectPass(camera, dof),
    grade: new HueSaturationEffect({ saturation: 0.06 }), con: new BrightnessContrastEffect({ brightness: 0.01, contrast: 0.1 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.45, luminanceThreshold: 0.95, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.6 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    vig: new VignetteEffect({ offset: 0.28, darkness: 0.4 }),
    fxaa: new EffectPass(camera, new FXAAEffect()),
  }; }, [camera]);
  const L = world.update(f, camera as THREE.PerspectiveCamera, scene, gl);
  // depth of field: focus on the shot's look point, soft background like the reference
  { const cm = fx.dof.cocMaterial, d = camera.position.distanceTo(L); cm.adoptCameraSettings(camera); cm.worldFocusDistance = d; cm.worldFocusRange = Math.max(2.5, d * 0.45); fx.dof.bokehScale = world.dofScale; }
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {(globalThis as any).NOPOST ? null : <EffectComposer multisampling={0}>
        <primitive object={fx.dofPass} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
        <primitive object={fx.con} dispose={null} />
        <primitive object={fx.vig} dispose={null} />
        <primitive object={fx.fxaa} dispose={null} />
      </EffectComposer>}
    </>
  );
};

/** word captions: heavy white type, thick dark outline, a small pop per chunk, key words in yellow */
const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const c = CAPS.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!c) return null;
  const age = (t - c.s + 0.04) * FPS, sc = age < 5 ? 0.8 + 0.2 * (age / 5) + 0.07 * Math.sin((age / 5) * Math.PI) : 1;
  const base: React.CSSProperties = { position: "absolute", left: 40, right: 40, top: 1360, textAlign: "center", fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800,
    fontSize: 64, textTransform: "none", lineHeight: 1.05, letterSpacing: 0, transform: `scale(${sc.toFixed(3)})`, transformOrigin: "50% 50%", color: "#ffffff" };
  const words = (col: boolean) => c.w.map((w, i) => <span key={i} style={col && isKey(w) ? { color: "#ffd23a" } : undefined}>{(i ? " " : "") + w}</span>);
  return (
    <AbsoluteFill>
      <div style={{ ...base, color: "#16161c", WebkitTextStroke: "10px #16161c", textShadow: "0 5px 10px rgba(0,0,0,0.4)" }}>{words(false)}</div>
      <div style={{ ...base, fontSize: 64 }}>{words(true)}</div>
    </AbsoluteFill>
  );
};

export const PrisonShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#f6e2c4" }}>
    <ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 45, near: 0.1, far: 3000 }}>
      <Inner />
    </ThreeCanvas>
    {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
    <Watermark />
  </AbsoluteFill>
);
