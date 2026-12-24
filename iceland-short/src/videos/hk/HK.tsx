// "Pay a grandma to beat up your enemy" (Hong Kong villain hitting): a 62 s story short. Flat 2D cast (ricks-clips skill
// sprites) in a cel-shaded, ink-outlined 3D Hong Kong (flyover + granny stalls + neon street, and an office).
// Post = DOF + bloom + neutral tone map + grade + FXAA; captions; a corner channel mark that hops corners every 4 s.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, EffectPass, FXAAEffect, HueSaturationEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { World } from "./world";
import { TOTAL, FPS, HITS } from "./story";
import { CAPS } from "./captions";
import { loadSprites } from "./cast";

export const HK_FRAMES = TOTAL;

const Inner: React.FC<{ handle: number }> = ({ handle }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => {
    const dof = new DepthOfFieldEffect(camera, { focusDistance: 0.01, focusRange: 0.005, bokehScale: 2.0, resolutionScale: 0.5 });
    return { dof, dofPass: new EffectPass(camera, dof),
      grade: new HueSaturationEffect({ saturation: 0.12 }), con: new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.06 }),
      bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.75, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.7 }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), vig: new VignetteEffect({ offset: 0.3, darkness: 0.32 }), fxaa: new EffectPass(camera, new FXAAEffect()) }; }, [camera]);
  world.update(f, camera as THREE.PerspectiveCamera, scene);
  { const cm = fx.dof.cocMaterial, d = camera.position.distanceTo(world.focus); cm.adoptCameraSettings(camera); cm.worldFocusDistance = d; cm.worldFocusRange = Math.max(0.35, d * 0.45); fx.dof.bokehScale = world.dofScale; }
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

const capCache = new Map<string, number>();
const capSize = (s: string) => { let v = capCache.get(s); if (v) return v; const g = document.createElement("canvas").getContext("2d")!; v = 96;
  const avail = 1080 * 0.88 - 22; for (;;) { g.font = `900 ${v}px Inter, "DejaVu Sans", sans-serif`; if (g.measureText(s).width <= avail || v <= 40) break; v -= 2; } capCache.set(s, v); return v; };
/** captions: 1-2 words, heavy white type with a thick black outline, a small pop per chunk */
const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const c = CAPS.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!c) return null;
  const age = (t - c.s + 0.04) * FPS, sc = age < 5 ? 0.82 + 0.18 * (age / 5) + 0.06 * Math.sin((age / 5) * Math.PI) : 1;
  const txt = c.w.join(" "), fs = capSize(txt);
  const base: React.CSSProperties = { position: "absolute", left: 30, right: 30, top: 1150, textAlign: "center", fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900,
    fontSize: fs, lineHeight: 1.05, letterSpacing: -1, transform: `scale(${sc.toFixed(3)})`, transformOrigin: "50% 50%", color: "#ffffff" };
  return (
    <AbsoluteFill>
      <div style={{ ...base, color: "#000", WebkitTextStroke: "22px #000", textShadow: "0 8px 0 rgba(0,0,0,0.35)" }}>{txt}</div>
      <div style={base}>{txt}</div>
    </AbsoluteFill>
  );
};
/** a white impact pop on every slipper hit */
const Flash: React.FC = () => {
  const t = useCurrentFrame() / FPS, h = HITS.find((x) => t >= x && t < x + 0.12) ?? (t >= 22.98 && t < 23.12 ? 22.98 : t >= 40.9 && t < 41.02 ? 40.9 : null);
  if (h == null) return null; const o = 0.42 * (1 - (t - h) / 0.12);
  return <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 55%, rgba(255,255,255,0.95) 0%, rgba(255,250,230,0.5) 35%, rgba(255,255,255,0) 70%)", opacity: o }} />;
};
// channel mark: small, semi-transparent, jumps to another corner every 4 s (never the caption band or the middle)
const SPOTS: React.CSSProperties[] = [{ left: 44, top: 150 }, { right: 44, bottom: 440 }, { right: 44, top: 150 }, { left: 44, bottom: 440 }, { right: 44, top: 150 }, { left: 44, top: 150 }, { left: 44, bottom: 440 }, { right: 44, bottom: 440 }];
const Mark: React.FC = () => {
  const f = useCurrentFrame(), n = Math.floor(f / 120), u = f - n * 120, o = 0.42 * Math.min(1, u / 8, (120 - u) / 8);
  return <div style={{ position: "absolute", ...SPOTS[n % SPOTS.length], opacity: Math.max(0, o), fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 34, color: "#fff", letterSpacing: 0.5, textShadow: "0 2px 6px rgba(0,0,0,0.55)" }}>TheGeocist</div>;
};

export const HKShort: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("hk assets"));
  useEffect(() => { Promise.all([loadSprites(), document.fonts.load('bold 40px "WenQuanYi Zen Hei"', "打小人")]).then(() => setReady(true)); }, []);
  return (
    <AbsoluteFill style={{ background: "#1a1630" }}>
      {ready ? <ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 45, near: 0.1, far: 5000 }}>
        <Inner handle={handle} />
      </ThreeCanvas> : null}
      <Flash />
      {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
      <Mark />
    </AbsoluteFill>
  );
};
