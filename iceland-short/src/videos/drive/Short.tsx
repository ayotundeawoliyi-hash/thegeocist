// The short's renderer, parameterised by the set modules it shows (Drive.tsx passes all of them; dev/*.tsx sandboxes
// pass one). Post = depth of field + bloom + neutral tone map + saturation/contrast grade + light vignette + FXAA.
// Overlays: one-word captions (white, thick black outline), white flash pops. No corner watermark.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, staticFile, continueRender, delayRender, getInputProps } from "remotion";
import { useFrame as useShortFrame } from "./core";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { CopyMaterial, ShaderPass, BlendFunction, BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, EffectPass, FXAAEffect, HueSaturationEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { World } from "./world";
import { FPS, RUN, SetModule } from "./core";
import { CAPS } from "./captions";
import { loadSprites } from "./cast";
import { N8AOPostPass } from "n8ao";
import { GradeEffect } from "../yahoo/grade";
/** A single broken pixel (NaN / infinity from a degenerate normal) gets smeared over the whole picture by blur and bloom: a white frame. Every material repairs such pixels as it draws. */
THREE.ShaderChunk.tonemapping_fragment = "if (!(dot(gl_FragColor.rgb, vec3(1.0)) < 3000.0)) gl_FragColor.rgb = vec3(0.3, 0.26, 0.26);\n" + THREE.ShaderChunk.tonemapping_fragment;

const Inner: React.FC<{ handle: number; sets: SetModule[] }> = ({ handle, sets }) => {
  const f = useShortFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => new World(sets), [sets]);
  const fx = useMemo(() => {
    const dof = new DepthOfFieldEffect(camera, { focusDistance: 0.01, focusRange: 0.005, bokehScale: 2.0, resolutionScale: 0.5 });
    // optional per-set extras (Grade.ao / Grade.film): N8AO contact occlusion, and a film grade (warm highlights, cool shadows, grain)
    const ao = new N8AOPostPass(scene, camera, size.width * gl.getPixelRatio(), size.height * gl.getPixelRatio());
    Object.assign(ao.configuration, { aoRadius: 1.2, distanceFalloff: 1.0, intensity: 2.4, halfRes: true, denoiseSamples: 8, denoiseRadius: 10, aoSamples: 16, gammaCorrection: false, color: new THREE.Color("#141a22") });
    ao.enabled = false; const film = new GradeEffect({ grain: 0.012, vig: 0.0, ca: 0.0012, perc: 1 }), filmPass = new EffectPass(camera, film); filmPass.enabled = false;
    return { copy: new ShaderPass(new CopyMaterial()) /* the lens may not write into the buffer that holds the depth it reads */, ao, film, filmPass, dof, dofPass: new EffectPass(camera, dof),
      grade: new HueSaturationEffect({ saturation: 0.16 }), con: new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.08 }),
      bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.6, luminanceThreshold: 0.92, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.65 }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), vig: new VignetteEffect({ offset: 0.32, darkness: 0.28 }), fxaa: new EffectPass(camera, new FXAAEffect()) }; }, [camera, scene, gl, size]);
  world.update(f, camera as THREE.PerspectiveCamera, scene, gl);
  { const cm = fx.dof.cocMaterial, d = camera.position.distanceTo(world.focus); cm.adoptCameraSettings(camera); cm.worldFocusDistance = d; cm.worldFocusRange = Math.max(0.3, d * 0.45); fx.dof.bokehScale = world.dofScale;
    fx.dofPass.enabled = world.dofScale > 0.01; const G = world.grade; fx.con.brightness = (world.exposure - 1) * 0.5 + (G.bright ?? 0); fx.con.contrast = G.con ?? 0.08;
    fx.grade.saturation = G.sat ?? 0.16; fx.vig.darkness = G.vig ?? 0.28; fx.bloom.intensity = G.bloom ?? 0.6; fx.bloom.luminanceMaterial.threshold = G.bloomT ?? 0.92;
    fx.ao.enabled = !!G.ao; if (G.ao) { fx.ao.configuration.intensity = G.ao; (fx.ao.configuration.color as THREE.Color).set(G.aoColor ?? "#141a22"); } fx.filmPass.enabled = !!(G.film || G.clean); fx.film.clean = G.clean ? 1 : 0; fx.film.cine = G.cine ? 1 : 0; if (RUN.look) { gl.toneMappingExposure = RUN.look.expo; fx.film.zones(RUN.look.toe, RUN.look.mid, RUN.look.knee, RUN.look.deep, RUN.look.calmR, RUN.look.calmB); } fx.film.seed = (f * 7.31) % 97;
    const R9 = world.rig; if (R9) { if (R9.expo != null) gl.toneMappingExposure = R9.expo; fx.tone.mode = R9.tone === "agx" ? ToneMappingMode.AGX : R9.tone === "aces" ? ToneMappingMode.ACES_FILMIC : ToneMappingMode.NEUTRAL; fx.ao.configuration.aoRadius = R9.aoR ?? 1.2; if (R9.ao != null) { fx.ao.enabled = R9.ao > 0; fx.ao.configuration.intensity = R9.ao; } if (R9.aoC) (fx.ao.configuration.color as THREE.Color).set(R9.aoC); } }
  useEffect(() => { continueRender(handle); }, [handle]);
  return (
    <>
      <primitive object={world.scene} dispose={null} />
      <EffectComposer multisampling={0}>
        {RUN.rig ? <></> : <primitive object={fx.dofPass} dispose={null} />}
        <primitive object={fx.ao} dispose={null} />
        {RUN.rig ? <primitive object={fx.copy} dispose={null} /> : <></>}
        {RUN.rig ? <primitive object={fx.dofPass} dispose={null} /> /* contact shade belongs to the scene, so the lens blurs it too */ : <></>}
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
        <primitive object={fx.con} dispose={null} />
        <primitive object={fx.vig} dispose={null} />
        <primitive object={fx.fxaa} dispose={null} />
        <primitive object={fx.filmPass} dispose={null} />
      </EffectComposer>
    </>
  );
};

const capCache = new Map<string, number>();
const capSize = (s: string) => { let v = capCache.get(s); if (v) return v; const g = document.createElement("canvas").getContext("2d")!; v = 104;
  const avail = 1080 * 0.86 - 22; for (;;) { g.font = `900 ${v}px Inter, "DejaVu Sans", sans-serif`; if (g.measureText(s).width <= avail || v <= 40) break; v -= 2; } capCache.set(s, v); return v; };
if (typeof document !== "undefined") { const f = new FontFace("MontserratCap", `url(${staticFile("fonts/montserrat-latin-800-normal.woff2")})`, { weight: "800 900" }); ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []).push(f.load().then((x) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(x); }).catch(() => undefined)); }
/** one word at a time: heavy white type, thick black outline, a small pop on each word */
const Captions: React.FC = () => {
  const t = useShortFrame() / FPS;
  const c = (RUN.caps ?? CAPS).find((k) => t >= k.s - 0.04 && t < k.e);
  if (!c) return null;
  const age = (t - c.s + 0.04) * FPS, sc = age < 4 ? 0.85 + 0.15 * (age / 4) + 0.05 * Math.sin((age / 4) * Math.PI) : 1;
  const txt = c.w.join(" "), key = c.s > 26.3 && c.s < 28.2 && /path|dependence/i.test(txt); // the key term pops bold yellow
  const fs = capSize(txt) * (key ? 1.12 : 1);
  const px = RUN.capPx, fam = px ? "'MontserratCap', 'DejaVu Sans', sans-serif" : "Inter, 'DejaVu Sans', sans-serif";
  const base: React.CSSProperties = { position: "absolute", left: 30, right: 30, top: RUN.capY ? RUN.capY * 1920 : 1080, textAlign: "center", fontFamily: fam, fontWeight: px ? 800 : 900,
    fontSize: px ?? fs, lineHeight: 1.05, letterSpacing: px ? 0 : -1, transform: `scale(${sc.toFixed(3)})`, transformOrigin: "50% 50%", color: key ? "#ffd21a" : "#ffffff" };
  return (
    <AbsoluteFill>
      <div style={{ ...base, color: "#000", WebkitTextStroke: px ? "13px #000" : "22px #000", textShadow: px ? "0 5px 9px rgba(0,0,0,0.55)" : "0 8px 0 rgba(0,0,0,0.35)" }}>{txt}</div>
      <div style={base}>{txt}</div>
    </AbsoluteFill>
  );
};
const Flash: React.FC = () => {
  const t = useShortFrame() / FPS, h = RUN.flashes.find((x) => t >= x && t < x + 0.14);
  if (h == null) return null; const o = 0.85 * (1 - (t - h) / 0.14);
  return <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, rgba(255,255,255,1) 0%, rgba(255,252,240,0.8) 45%, rgba(255,255,255,0.5) 100%)", opacity: o }} />;
};

/** sideways motion blur while the camera swings into the next scene (0 = none) */
const WHIP = 0.2;
export const whipAt = (t: number) => { let k = 0; for (const w of RUN.whips ?? []) { const d = t + 0.5 / FPS - w.t; if (d < 0 && w.out && d > -WHIP) k = Math.max(k, Math.pow(1 + d / WHIP, 1.5)); if (d >= 0 && w.in && d < WHIP) k = Math.max(k, Math.pow(1 - d / WHIP, 1.5)); } return k; };
const Blur: React.FC<{ children: React.ReactNode }> = ({ children }) => { const T = useShortFrame() / FPS, k = whipAt(T), on = k > 0.02, zm = !!RUN.whips?.find((w) => w.zoom && Math.abs(T + 0.5 / FPS - w.t) < WHIP); return <AbsoluteFill style={on ? { filter: "url(#whip)", transform: `scale(${(1 + k * (zm ? 0.1 : 0.32)).toFixed(3)})` } : undefined}><svg width="0" height="0" style={{ position: "absolute" }}><filter id="whip" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation={zm ? `${(k * k * 13).toFixed(1)}` : `${(k * 62).toFixed(1)} 0`} edgeMode="duplicate" /></filter></svg>{children}</AbsoluteFill>; };

export const makeShort = (sets: SetModule[]) => {
  const C: React.FC = () => {
    const [ready, setReady] = useState(false);
    const [handle] = useState(() => delayRender("drive assets"));
    useEffect(() => { Promise.all([loadSprites(), document.fonts.load('900 40px Inter'), ...(((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload) ?? [])]).then(() => setReady(true)); }, []);
    return (
      <AbsoluteFill style={{ background: "#7fb2ee" }}>
        <Blur>{ready ? <ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 45, near: 0.08, far: 6000 }}>
          <Inner handle={handle} sets={sets} />
        </ThreeCanvas> : null}</Blur>
        <Flash />
        {RUN.overlay ? React.createElement(RUN.overlay) : null}
        {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
      </AbsoluteFill>
    );
  };
  return C;
};
