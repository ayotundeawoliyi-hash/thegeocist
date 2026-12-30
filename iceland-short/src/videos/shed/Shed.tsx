// "The shed that became London's best restaurant": an original ~66 s short, flat 2D cast in lit 3D sets.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain, as in the dev stills:
//   N8AO ambient occlusion -> bloom on emissives + NEUTRAL tone map -> FXAA -> light grade (no grain, no fringing).
// Render at --scale=2 for 4K (2160x3840): the canvas follows devicePixelRatio and the bloom keeps the stills' spread.
// ShedHandles renders the outgoing shot under each cross-dissolve (story.ts JOINS); a script blends them in.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, EffectPass, FXAAEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { N8AOPostPass } from "n8ao";
import { World } from "./world";
import { TOTAL, FPS, JOINS, shotAt } from "./story";
import { CAPS } from "./captions";
import { AO, BLOOM, GRADE } from "./dev/post";
import { assetsReady } from "../yahoo/logos";
import { GradeEffect } from "../yahoo/grade";

export const SHED_FRAMES = TOTAL;
/** the closing tail after the last word: the last shot held still for the music's final hit and the fade to black (68.2 s in all) */
export const SHED_TAIL_FRAMES = 51;
/** the dissolves: each renders the outgoing shot for d frames from the join */
export const HANDLES = (() => { let off = 0; return JOINS.filter((j) => j.d > 0).map((j) => { const h = { ...j, off }; off += j.d; return h; }); })();
export const SHED_HANDLE_FRAMES = HANDLES.reduce((n, h) => n + h.d, 0);
const handleAt = (i: number) => { const h = HANDLES.find((x) => i >= x.off && i < x.off + x.d) ?? HANDLES[HANDLES.length - 1]; return { id: h.from, f: h.f + (i - h.off) }; };

/** bloom mips sized as in the 960-tall stills, so the glow spreads the same at any render scale */
const makeBloom = () => {
  const b = new BloomEffect(BLOOM);
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((960 * w) / Math.max(h, 1)), 960);
  return b;
};

type Pick = (f: number) => { id: number; f: number };
const Inner: React.FC<{ handle: number; pick: Pick }> = ({ handle, pick }) => {
  const frame = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => { const w = new World(); w.initEnv(gl); return w; }, [gl]);
  const fx = useMemo(() => {
    const ao = new N8AOPostPass(scene, camera, size.width * gl.getPixelRatio(), size.height * gl.getPixelRatio());
    Object.assign(ao.configuration, AO);
    return { ao, bloom: makeBloom(), tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), fxaa: new EffectPass(camera, new FXAAEffect()), grade: new EffectPass(camera, new GradeEffect(GRADE)) };
  }, [camera, scene, gl, size]);
  useEffect(() => { continueRender(handle); }, [handle]);
  const post = useMemo(() => (
    <EffectComposer multisampling={0}>
      <primitive object={fx.ao} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.fxaa} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);
  const { id, f } = pick(frame);
  world.update(id, f, camera as THREE.PerspectiveCamera, scene);
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

/** one or two words at a time, small: Montserrat 800, white with a black outline, just below the middle */
const Captions: React.FC<{ at: (frame: number) => number }> = ({ at }) => {
  const t = at(useCurrentFrame()) / FPS;
  const c = CAPS.find((k) => t >= k.s - 0.06 && t < k.e - 0.06);
  if (!c) return null;
  const age = (t - c.s + 0.06) * FPS, sc = age < 3 ? 0.88 + 0.12 * (age / 3) + 0.04 * Math.sin((age / 3) * Math.PI) : 1;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1350, transform: `translateY(-50%) scale(${sc.toFixed(3)})`, transformOrigin: "50% 50%", textAlign: "center",
      fontFamily: "Montserrat, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 78, color: "#ffffff", whiteSpace: "nowrap",
      WebkitTextStroke: "15px #000", paintOrder: "stroke fill" as never, textShadow: "4px 6px 8px rgba(0,0,0,0.45)" }}>
      {c.t}
    </div>
  );
};

const make = (pick: Pick, at: (frame: number) => number) => {
  const C: React.FC = () => {
    const [ready, setReady] = useState(false);
    const [handle] = useState(() => delayRender("shed fonts"));
    useEffect(() => { assetsReady(staticFile("fonts/")).then(() => setReady(true)); }, []);
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        {ready ? (
          <ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.05, far: 1500 }}>
            <Inner handle={handle} pick={pick} />
          </ThreeCanvas>
        ) : null}
        {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions at={at} />}
      </AbsoluteFill>
    );
  };
  return C;
};
export const ShedShort = make((f) => ({ id: shotAt(f).id, f }), (f) => f);
export const ShedHandles = make(handleAt, (i) => handleAt(i).f);
export const ShedTail = make((i) => ({ id: 19, f: TOTAL + i }), (i) => TOTAL + i);
