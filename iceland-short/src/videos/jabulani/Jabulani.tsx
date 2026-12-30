// "The Country Whose Coach Was a Dentist": an original ~71 s short in the flat-characters-in-a-3D-toon-world style.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain:
//   InkPass (world ink, own pass) -> lens blur pre + main -> [bloom + NEUTRAL tone map + grade + FXAA].
// MSAA is off (software GL renders it at ~2x the cost); FXAA at the end of the chain smooths card and ink edges.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, EffectPass, FXAAEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensPass } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, FPS } from "./story";
import { CAPS } from "./captions";

export const JAB_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; fxaa: boolean; msaa: number };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, fxaa: true, msaa: 0, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();


const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);

  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensPass(camera as THREE.PerspectiveCamera, { maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    fxaa: new EffectPass(camera, new FXAAEffect()), // its own pass: merged with the grade it broke the vignette uv
  }), [camera, scene]);
  useEffect(() => () => { for (const p of [fx.ink, fx.lens] as { dispose?: () => void }[]) { try { if (typeof p.dispose === "function") p.dispose(); } catch { /* composer already disposed it */ } } }, [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={on.msaa}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : <></>}
      {on.lens ? <primitive object={fx.lens} dispose={null} /> : <></>}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : <></>}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : <></>}
      {on.fxaa ? <primitive object={fx.fxaa} dispose={null} /> : <></>}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(id, f, cam, scene);
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.1, far: 3000 }}>
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

/** word-by-word captions: heavy white type with a thick ink outline, key words in yellow, a small pop on each chunk */
const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const c = CAPS.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!c) return null;
  const age = (t - c.s + 0.04) * FPS, sc = age < 5 ? 0.78 + 0.22 * (age / 5) + 0.08 * Math.sin((age / 5) * Math.PI) : 1;
  const base: React.CSSProperties = { position: "absolute", left: 40, right: 40, top: 1130, textAlign: "center", fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900,
    fontSize: 108, lineHeight: 1.02, letterSpacing: -1, transform: `scale(${sc.toFixed(3)})`, transformOrigin: "50% 50%" };
  const words = (stroke: boolean) => c.w.map((w, i) => <span key={i} style={{ color: stroke ? "#16161c" : w.k ? "#ffd23a" : "#ffffff" }}>{w.t}{i < c.w.length - 1 ? " " : ""}</span>);
  return (
    <AbsoluteFill>
      <div style={{ ...base, WebkitTextStroke: "22px #16161c", textShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>{words(true)}</div>
      <div style={base}>{words(false)}</div>
    </AbsoluteFill>
  );
};

export const JabulaniShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
    </AbsoluteFill>
  );
};
