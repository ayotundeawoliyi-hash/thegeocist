// "This road breaks gravity": a 60 s story short. Flat 2D cast (ricks-clips skill sprites) in a 3D farm-road world.
// One three.js world (world.ts) posed per frame from the story (story.ts); post = DOF + bloom + neutral tone map + FXAA. No watermark, no music.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, EffectPass, FXAAEffect, HueSaturationEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { World } from "./world";
import { TOTAL, FPS, tiltAt } from "./story";
import { TILT } from "./sets";
import { CAPS } from "./captions";
import { loadSprites } from "./cast";
import { loadAssets } from "./assets";

export const GRAVITY_FRAMES = TOTAL;

const Inner: React.FC<{ handle: number }> = ({ handle }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => {
    const dof = new DepthOfFieldEffect(camera, { focusDistance: 0.01, focusRange: 0.005, bokehScale: 2.2, resolutionScale: 0.5 });
    return { dof, dofPass: new EffectPass(camera, dof),
      grade: new HueSaturationEffect({ saturation: 0.08 }), con: new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.08 }),
      bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 0.95, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.6 }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), vig: new VignetteEffect({ offset: 0.3, darkness: 0.38 }), fxaa: new EffectPass(camera, new FXAAEffect()) }; }, [camera]);
  const L = world.update(f, camera as THREE.PerspectiveCamera, scene, gl);
  { const cm = fx.dof.cocMaterial, d = camera.position.distanceTo(L); cm.adoptCameraSettings(camera); cm.worldFocusDistance = d; cm.worldFocusRange = Math.max(2.5, d * 0.5); fx.dof.bokehScale = world.dofScale; }
  useEffect(() => { continueRender(handle); }, [handle]);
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

/** caption size: measured with the real font, shrunk so the outlined line keeps a 6% margin each side of the 1080 frame */
const capCache = new Map<string, number>();
export const capSize = (s: string) => { let v = capCache.get(s); if (v) return v; const g = document.createElement("canvas").getContext("2d")!; v = 96;
  const avail = 1080 * 0.88 - 22; for (;;) { g.font = `900 ${v}px Inter, "DejaVu Sans", sans-serif`; if (g.measureText(s).width <= avail || v <= 40) break; v -= 2; } capCache.set(s, v); return v; };
/** captions: 1-2 words, heavy white type with a thick black outline, a small pop per chunk (no colour highlights) */
const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const c = CAPS.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!c) return null;
  const age = (t - c.s + 0.04) * FPS, sc = age < 5 ? 0.82 + 0.18 * (age / 5) + 0.06 * Math.sin((age / 5) * Math.PI) : 1;
  const base: React.CSSProperties = { position: "absolute", left: 30, right: 30, top: 1150, textAlign: "center", fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900,
    fontSize: 96, lineHeight: 1.05, letterSpacing: -1, transform: `scale(${sc.toFixed(3)})`, transformOrigin: "50% 50%", color: "#ffffff" };
  const txt = c.w.join(" "), fs = capSize(txt), base2 = { ...base, fontSize: fs };
  return (
    <AbsoluteFill>
      <div style={{ ...base2, color: "#000", WebkitTextStroke: "22px #000", textShadow: "0 8px 0 rgba(0,0,0,0.35)" }}>{txt}</div>
      <div style={base2}>{txt}</div>
    </AbsoluteFill>
  );
};

/** the brain's (wrong) level line in the side view: tilted with the falling fields, then everything tips to match it */
// channel mark: small, semi-transparent, jumps to another corner every 4 s (never the caption band or the middle)
const SPOTS: React.CSSProperties[] = [{ left: 44, top: 150 }, { right: 44, bottom: 440 }, { right: 44, top: 150 }, { left: 44, bottom: 440 }, { right: 44, top: 150 }, { left: 44, top: 150 }, { left: 44, bottom: 440 }, { right: 44, bottom: 440 }];
const Mark: React.FC = () => {
  const f = useCurrentFrame(), n = Math.floor(f / 120), u = f - n * 120, o = 0.42 * Math.min(1, u / 8, (120 - u) / 8);
  return <div style={{ position: "absolute", ...SPOTS[n % SPOTS.length], opacity: Math.max(0, o), fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 34, color: "#fff", letterSpacing: 0.5, textShadow: "0 2px 6px rgba(0,0,0,0.55)" }}>TheGeocist</div>;
};

const LevelLine: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  if (t < 46.3 || t >= 49.6) return null;
  const o = Math.min(1, (t - 46.3) / 0.3) * Math.min(1, (49.6 - t) / 0.2), deg = ((TILT - tiltAt(t)) * 180) / Math.PI;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", left: -100, width: 1280, top: 813, height: 0, borderTop: "30px solid rgba(0,0,0,0.85)", transform: `rotate(${deg.toFixed(2)}deg)` }} />
      <div style={{ position: "absolute", left: -100, width: 1280, top: 820, height: 0, borderTop: "16px dashed #fff", filter: "drop-shadow(0 0 3px #000) drop-shadow(0 0 2px #000)", transform: `rotate(${deg.toFixed(2)}deg)` }} />
      <div style={{ position: "absolute", left: 60, top: 706, fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900, fontSize: 62, color: "#fff", WebkitTextStroke: "6px #000", paintOrder: "stroke fill", transform: `rotate(${deg.toFixed(2)}deg)`, transformOrigin: "0 100%" }}>your brain's "level"</div>
    </AbsoluteFill>
  );
};

export const GravityShort: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("gravity assets"));
  useEffect(() => { Promise.all([loadSprites(), loadAssets()]).then(() => setReady(true)); }, []);
  return (
    <AbsoluteFill style={{ background: "#9cc4ea" }}>
      {ready ? <ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 45, near: 0.1, far: 5000 }}>
        <Inner handle={handle} />
      </ThreeCanvas> : null}
      {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
      <LevelLine />
      <Mark />
    </AbsoluteFill>
  );
};
