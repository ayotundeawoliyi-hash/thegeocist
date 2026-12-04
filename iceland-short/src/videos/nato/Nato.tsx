// "Why Did America's Invisible Jet Lose to a 1960s Missile?": an original ~84 s looping short in the flat-characters-in-a-3D-toon-world style.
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
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, FPS, hudAt, Hud } from "./story";
import { CAPS } from "./captions";

export const NATO_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; fxaa: boolean; msaa: number };
const toggles = (): PostToggles => ({ ink: false, lens: true, pre: true, bloom: true, grade: true, fxaa: true, msaa: 0, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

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
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows="soft" gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.1, far: 9000 }}>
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


// ---------------- HUD: the on-screen data (top half, clear of the captions at y 1130) ----------------
const INKC = "#16161c", YEL = "#ffd23a";
const font: React.CSSProperties = { fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900 };
const popS = (k: number) => (k < 1 ? 0.6 + 0.4 * k + 0.12 * Math.sin(k * Math.PI) : 1);
const Pill: React.FC<{ top: number; left?: number; right?: number; label: string; value: string; color?: string; k?: number }> = ({ top, left, right, label, value, color = YEL, k = 1 }) => (
  <div style={{ position: "absolute", top, left, right, transform: `scale(${popS(k).toFixed(3)})`, transformOrigin: left !== undefined ? "0 50%" : "100% 50%",
    background: INKC, border: `6px solid ${color}`, borderRadius: 26, padding: "10px 26px 14px", boxShadow: "0 10px 0 rgba(0,0,0,0.35)", ...font }}>
    <div style={{ color: "#ffffff", fontSize: 30, letterSpacing: 3, opacity: 0.85 }}>{label}</div>
    <div style={{ color, fontSize: 78, lineHeight: 1.0, letterSpacing: -1, fontVariantNumeric: "tabular-nums" }}>{value}</div>
  </div>
);
const SpeedTag: React.FC<{ s: NonNullable<Hud["speed"]> }> = ({ s }) => (
  <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", ...font }}>
    <div style={{ display: "inline-block", transform: `scale(${popS(s.pop).toFixed(3)}) rotate(-3deg)`, background: YEL, color: INKC, fontSize: 112, padding: "6px 40px 14px",
      borderRadius: 30, border: `8px solid ${INKC}`, boxShadow: "0 12px 0 rgba(0,0,0,0.35)" }}>{s.v}</div>
    {s.sub && <div style={{ marginTop: 22, color: "#ffffff", fontSize: 46, WebkitTextStroke: `10px ${INKC}`, paintOrder: "stroke" as never }}>{s.sub}</div>}
  </div>
);
const Tag: React.FC<{ s: NonNullable<Hud["tag"]> }> = ({ s }) => (
  <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center", ...font }}>
    <div style={{ display: "inline-block", transform: `scale(${popS(s.pop).toFixed(3)})`, background: "#ffffff", color: INKC, fontSize: 96, padding: "4px 36px 12px", borderRadius: 26, border: `8px solid ${INKC}`, boxShadow: "0 12px 0 rgba(0,0,0,0.35)" }}>{s.s}</div>
  </div>
);
/** no curve / no dip / no swerve: little path icons that get crossed out one by one */
const NoAir: React.FC<{ k: number[] }> = ({ k }) => {
  const icons = [
    { label: "CURVE", d: "M20 110 Q 90 10 170 40" },
    { label: "DIP", d: "M15 40 Q 110 20 170 115" },
    { label: "SWERVE", d: "M15 75 C 50 20, 70 130, 105 75 S 160 20, 175 75" },
  ];
  return (
    <div style={{ position: "absolute", top: 420, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 28, ...font }}>
      {icons.map((ic, i) => (
        <div key={i} style={{ width: 270, height: 250, background: INKC, borderRadius: 28, border: "6px solid #ffffff", opacity: k[i] ? 1 : 0.0, transform: `scale(${k[i] ? 1 : 0.6})`, position: "relative", boxShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>
          <svg width={270} height={170} viewBox="0 0 190 140" style={{ position: "absolute", top: 8, left: 0 }}>
            <path d={ic.d} fill="none" stroke={YEL} strokeWidth={9} strokeLinecap="round" strokeDasharray="2 16" />
            <circle cx={ic.d.split(" ").slice(-2)[0] as never} cy={ic.d.split(" ").slice(-1)[0] as never} r={11} fill="#ffffff" />
            <path d="M40 20 L150 125 M150 20 L40 125" stroke="#e23d3d" strokeWidth={16} strokeLinecap="round" />
          </svg>
          <div style={{ position: "absolute", bottom: 14, left: 0, right: 0, textAlign: "center", color: "#ffffff", fontSize: 42 }}>{ic.label}</div>
        </div>
      ))}
    </div>
  );
};
/** gravity: Earth 9.8 vs Moon 1.6 m/s^2, as two bars */
const Gravity: React.FC<{ pop: number }> = ({ pop }) => {
  const bar = (label: string, v: string, h: number, c: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 300 }}>
      <div style={{ color: "#ffffff", fontSize: 64 }}>{v}</div>
      <div style={{ height: 250, display: "flex", alignItems: "flex-end" }}><div style={{ width: 140, height: h * pop, background: c, border: `7px solid ${INKC}`, borderRadius: 18 }} /></div>
      <div style={{ color: YEL, fontSize: 52, marginTop: 10 }}>{label}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", top: 1270, left: 120, right: 120, background: "rgba(22,22,28,0.92)", borderRadius: 36, border: "6px solid #ffffff", padding: "26px 20px 22px", ...font,
      transform: `scale(${popS(pop).toFixed(3)})`, boxShadow: "0 12px 0 rgba(0,0,0,0.35)" }}>
      <div style={{ textAlign: "center", color: "#ffffff", fontSize: 44, letterSpacing: 3, marginBottom: 8 }}>GRAVITY</div>
      <div style={{ display: "flex", justifyContent: "space-around" }}>{bar("EARTH", "9.8", 240, "#3f8fe8")}{bar("MOON", "1.6", 240 / 6, "#c9ced6")}</div>
      <div style={{ textAlign: "center", color: YEL, fontSize: 58, marginTop: 6 }}>6× WEAKER</div>
    </div>
  );
};
/** ten crossbars stacked up = the height the ball reaches */
const Bars: React.FC<{ n: number }> = ({ n }) => (
  <div style={{ position: "absolute", top: 170, left: 60, width: 170, ...font }}>
    {Array.from({ length: 10 }, (_, i) => 9 - i).map((i) => (
      <div key={i} style={{ height: 56, display: "flex", alignItems: "flex-end", justifyContent: "center", opacity: i < n ? 1 : 0 }}>
        <div style={{ width: 150, height: 46, border: "8px solid #ffffff", borderBottom: "none", boxShadow: "0 0 0 4px #16161c" }} />
      </div>
    ))}
    <div style={{ color: YEL, fontSize: 40, textAlign: "center", marginTop: 8, WebkitTextStroke: `8px ${INKC}`, paintOrder: "stroke" as never }}>×{Math.max(1, n)} CROSSBAR</div>
  </div>
);
const NPill: React.FC<{ p: NonNullable<Hud["pill"]> }> = ({ p }) => (
  <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", ...font }}>
    <div style={{ display: "inline-block", transform: `scale(${popS(p.pop).toFixed(3)})`, background: "rgba(10,14,22,0.88)", borderRadius: 70, padding: "12px 46px 18px",
      border: `7px solid ${p.color ?? "#7fe0ff"}`, boxShadow: `0 0 30px ${p.color ?? "#7fe0ff"}66, 0 12px 0 rgba(0,0,0,0.35)` }}>
      <div style={{ color: "#ffffff", fontSize: 76, whiteSpace: "nowrap", letterSpacing: -1 }}>{p.s}</div>
      {p.sub && <div style={{ color: p.color ?? "#7fe0ff", fontSize: 32, letterSpacing: 4, marginTop: 2, whiteSpace: "nowrap" }}>{p.sub}</div>}
    </div>
  </div>
);
const Scope: React.FC<{ blip: number }> = ({ blip }) => (
  <div style={{ position: "absolute", top: 1340, right: 60, width: 330, height: 330, borderRadius: 200, background: "radial-gradient(circle, #0f2a18 0%, #071008 100%)", border: "10px solid #2a2d35", boxShadow: "0 0 30px rgba(90,255,140,0.35)", overflow: "hidden" }}>
    {[60, 120, 160].map((r) => <div key={r} style={{ position: "absolute", left: 165 - r, top: 165 - r, width: 2 * r, height: 2 * r, borderRadius: 400, border: "2px solid rgba(90,255,140,0.35)" }} />)}
    <div style={{ position: "absolute", left: 220, top: 92, width: 26, height: 26, borderRadius: 30, background: "rgba(180,255,190,1)", opacity: blip, boxShadow: "0 0 24px rgba(180,255,190,0.9)" }} />
    <div style={{ position: "absolute", bottom: 26, left: 0, right: 0, textAlign: "center", color: "#7dff9a", fontSize: 30, ...font, letterSpacing: 3 }}>P-18 RADAR</div>
  </div>
);
const HUD: React.FC = () => {
  const f = useCurrentFrame(), h = hudAt(f);
  return (
    <AbsoluteFill>
      {h.pill && <NPill p={h.pill} />}
      {h.scope && <Scope blip={h.scope.blip} />}
      {h.radar && <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", ...font }}>
        <div style={{ display: "inline-block", background: h.radar.on ? "rgba(20,60,30,0.9)" : "rgba(90,20,20,0.92)", color: h.radar.on ? "#7dff9a" : "#ffffff", fontSize: 70, padding: "10px 40px 16px", borderRadius: 60, border: `7px solid ${h.radar.on ? "#7dff9a" : "#ff6a5a"}`, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{h.radar.s}</div></div>}
      {h.nights && <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 22, ...font }}>
        {[1, 2, 3].map((n) => <div key={n} style={{ opacity: n <= h.nights! ? 1 : 0.25, background: "rgba(10,14,22,0.88)", color: "#ffffff", fontSize: 54, padding: "8px 28px 12px", borderRadius: 40, border: "6px solid #ff6a5a", whiteSpace: "nowrap" }}>NIGHT {n}</div>)}</div>}
    </AbsoluteFill>
  );
};

export const NatoShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#03050f" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {(getInputProps() as { hud?: boolean }).hud === false ? null : <HUD />}
      {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
    </AbsoluteFill>
  );
};
