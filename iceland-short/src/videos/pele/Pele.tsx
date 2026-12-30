// "Ronaldo passed Pelé... or did he?": an original ~74 s short in the flat-characters-in-a-3D-toon-world style.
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
import { TOTAL, SHOTS, layersAt, dofAt, FPS, hudAt, Hud } from "./story";
import { CAPS } from "./captions";

export const PELE_FRAMES = TOTAL;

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

/** word-by-word captions: all white, smaller, a thick ink outline, a small pop on each chunk */
const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const c = CAPS.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!c) return null;
  const age = (t - c.s + 0.04) * FPS, sc = age < 5 ? 0.78 + 0.22 * (age / 5) + 0.08 * Math.sin((age / 5) * Math.PI) : 1;
  const base: React.CSSProperties = { position: "absolute", left: 40, right: 40, top: 1130, textAlign: "center", fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900,
    fontSize: 76, lineHeight: 1.04, letterSpacing: -0.5, transform: `scale(${sc.toFixed(3)})`, transformOrigin: "50% 50%" };
  const words = (stroke: boolean) => c.w.map((w, i) => <span key={i} style={{ color: stroke ? "#16161c" : "#ffffff" }}>{w.t}{i < c.w.length - 1 ? " " : ""}</span>);
  return (
    <AbsoluteFill>
      <div style={{ ...base, WebkitTextStroke: "15px #16161c", textShadow: "0 7px 0 rgba(0,0,0,0.35)" }}>{words(true)}</div>
      <div style={base}>{words(false)}</div>
    </AbsoluteFill>
  );
};

// ---------------- HUD: the on-screen data (top half, clear of the captions at y 1130) ----------------
const INKC = "#16161c", YEL = "#ffd23a", RED = "#e23d3d", GRN = "#2fbf6a";
const font: React.CSSProperties = { fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900 };
const popS = (k: number) => (k < 1 ? 0.6 + 0.4 * k + 0.12 * Math.sin(k * Math.PI) : 1);
const stroke = (w: number): React.CSSProperties => ({ WebkitTextStroke: `${w}px ${INKC}`, paintOrder: "stroke" as never });
const Counter: React.FC<{ s: NonNullable<Hud["counter"]> }> = ({ s }) => (
  <div style={{ position: "absolute", top: 170, left: 50, transform: `scale(${popS(s.pop).toFixed(3)})`, transformOrigin: "0 50%",
    background: INKC, border: `6px solid ${YEL}`, borderRadius: 26, padding: "10px 26px 14px", boxShadow: "0 10px 0 rgba(0,0,0,0.35)", ...font }}>
    <div style={{ color: "#ffffff", fontSize: 28, letterSpacing: 3, opacity: 0.85 }}>{s.label}</div>
    <div style={{ color: YEL, fontSize: 84, lineHeight: 1.0, letterSpacing: -1, fontVariantNumeric: "tabular-nums" }}>{s.v}</div>
  </div>
);
const Tag: React.FC<{ s: NonNullable<Hud["tag"]> }> = ({ s }) => (
  <div style={{ position: "absolute", top: 640, left: 0, right: 0, textAlign: "center", ...font }}>
    <div style={{ display: "inline-block", transform: `scale(${popS(s.pop).toFixed(3)}) rotate(-2deg)`, background: "#ffffff", color: INKC, fontSize: 84, padding: "4px 36px 12px", borderRadius: 26, border: `8px solid ${INKC}`, boxShadow: "0 12px 0 rgba(0,0,0,0.35)" }}>{s.s}</div>
    {s.sub && <div style={{ marginTop: 18, color: "#ffffff", fontSize: 46, ...stroke(10), opacity: Math.min(1, s.pop * 2) }}>{s.sub}</div>}
  </div>
);
const Big: React.FC<{ s: NonNullable<Hud["big"]> }> = ({ s }) => (
  <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", ...font }}>
    <div style={{ display: "inline-block", transform: `scale(${popS(s.pop).toFixed(3)}) rotate(-3deg)`, background: YEL, color: INKC, fontSize: 190, lineHeight: 1, padding: "10px 50px 22px",
      borderRadius: 36, border: `10px solid ${INKC}`, boxShadow: "0 14px 0 rgba(0,0,0,0.35)" }}>{s.v}</div>
    {s.sub && <div style={{ marginTop: 22, color: "#ffffff", fontSize: 54, letterSpacing: 2, ...stroke(12) }}>{s.sub}</div>}
  </div>
);
const Vs: React.FC<{ s: NonNullable<Hud["vs"]> }> = ({ s }) => {
  const side = (p: { n: string; v: string; win: boolean }, col: string) => (
    <div style={{ flex: 1, textAlign: "center", padding: "14px 0 18px", borderRadius: 24, background: p.win ? "rgba(47,191,106,0.22)" : "transparent", border: p.win ? `5px solid ${GRN}` : "5px solid transparent" }}>
      <div style={{ color: col, fontSize: 46, letterSpacing: 2 }}>{p.n}</div>
      <div style={{ color: "#ffffff", fontSize: 108, lineHeight: 1.0, fontVariantNumeric: "tabular-nums" }}>{p.v}</div>
      <div style={{ color: p.win ? GRN : "transparent", fontSize: 34, letterSpacing: 2 }}>▲ AHEAD</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", top: 160, left: 60, right: 60, background: "rgba(22,22,28,0.93)", borderRadius: 36, border: "6px solid #ffffff", padding: "20px 22px 18px", ...font,
      transform: `scale(${popS(s.pop).toFixed(3)})`, boxShadow: "0 12px 0 rgba(0,0,0,0.35)" }}>
      <div style={{ textAlign: "center", color: YEL, fontSize: 42, letterSpacing: 3, marginBottom: 6 }}>{s.title}</div>
      <div style={{ display: "flex", gap: 18, alignItems: "stretch" }}>{side(s.a, "#ffdf00")}<div style={{ color: "#8a8d99", fontSize: 50, alignSelf: "center" }}>VS</div>{side(s.b, "#ff6b6b")}</div>
    </div>
  );
};
/** the newspaper front page */
const Headline: React.FC<{ pop: number }> = ({ pop }) => (
  <div style={{ position: "absolute", top: 150, left: 90, right: 90, transform: `scale(${popS(pop).toFixed(3)}) rotate(${(-4 + 4 * (1 - pop) * 6).toFixed(2)}deg)`, background: "#f7f3e8",
    border: `8px solid ${INKC}`, borderRadius: 10, padding: "18px 30px 22px", boxShadow: "0 14px 0 rgba(0,0,0,0.35)", fontFamily: "'DejaVu Serif', Georgia, serif", color: INKC }}>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 2, borderBottom: `3px solid ${INKC}`, paddingBottom: 6 }}><span>4 JANUARY 2021</span><span>SPORT</span><span>SPECIAL EDITION</span></div>
    <div style={{ textAlign: "center", fontSize: 50, fontWeight: 900, letterSpacing: 4, margin: "8px 0 4px" }}>THE DAILY KICK</div>
    <div style={{ textAlign: "center", fontSize: 104, lineHeight: 0.98, fontWeight: 900, fontFamily: "Inter, 'DejaVu Sans', sans-serif", letterSpacing: -2, margin: "6px 0 10px" }}>RONALDO PASSES PELÉ</div>
    <div style={{ display: "flex", gap: 18, alignItems: "center", borderTop: `3px solid ${INKC}`, paddingTop: 10 }}>
      <div style={{ width: 170, height: 120, background: "#c8102e", border: `4px solid ${INKC}`, display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff", fontSize: 84, fontWeight: 900, fontFamily: "Inter, sans-serif" }}>7</div>
      <div style={{ flex: 1, fontSize: 26, lineHeight: 1.25 }}>758 official goals: one more than Pelé's 757. <i>Full story, page 2. Subscribe to TheGeocist for more.</i></div>
    </div>
  </div>
);
/** a generic social profile on a phone (no real app branding) */
const Phone: React.FC<{ s: NonNullable<Hud["phone"]> }> = ({ s }) => {
  const bio = "Leading Goalscorer of All Time", n = Math.round(bio.length * s.type);
  return (
    <div style={{ position: "absolute", top: 110, left: 150, right: 150, transform: `scale(${popS(s.pop).toFixed(3)})`, transformOrigin: "50% 0", ...font }}>
      <div style={{ background: INKC, borderRadius: 64, padding: 18, boxShadow: "0 16px 0 rgba(0,0,0,0.35)" }}>
        <div style={{ background: "#ffffff", borderRadius: 48, padding: "26px 30px 30px", minHeight: 820, position: "relative", overflow: "hidden" }}>
          <div style={{ width: 150, height: 30, background: INKC, borderRadius: 20, margin: "-12px auto 18px" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ width: 150, height: 150, borderRadius: 80, background: "#ffdf00", border: "8px solid #009c3b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 74, color: "#009c3b" }}>10</div>
            <div style={{ display: "flex", gap: 22, color: INKC, textAlign: "center" }}>
              {[["4,812", "posts"], ["11.2M", "followers"], ["12", "following"]].map(([a, b]) => <div key={b}><div style={{ fontSize: 34 }}>{a}</div><div style={{ fontSize: 22, fontWeight: 600, color: "#5a6070" }}>{b}</div></div>)}
            </div>
          </div>
          <div style={{ fontSize: 46, color: INKC, marginTop: 20 }}>Pelé <span style={{ display: "inline-block", width: 40, height: 40, borderRadius: 20, background: "#2f8fe8", color: "#ffffff", fontSize: 28, textAlign: "center", lineHeight: "40px", verticalAlign: "middle" }}>✓</span></div>
          <div style={{ fontSize: 26, color: "#5a6070", fontWeight: 600 }}>Athlete</div>
          <div style={{ marginTop: 18, padding: "16px 18px", background: s.type > 0 ? "#fff6cf" : "transparent", borderRadius: 18, minHeight: 170 }}>
            <div style={{ fontSize: 40, color: INKC, lineHeight: 1.15 }}>{bio.slice(0, n)}{s.type > 0 && s.type < 1 ? "|" : ""}</div>
            <div style={{ fontSize: 60, color: s.goals > 0 ? "#c8102e" : "transparent", marginTop: 6, transform: `scale(${popS(s.goals).toFixed(3)})`, transformOrigin: "0 50%" }}>⚽ 1,283 goals</div>
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 20 }}>
            <div style={{ flex: 1, background: "#2f8fe8", color: "#ffffff", borderRadius: 16, textAlign: "center", fontSize: 32, padding: "12px 0" }}>Follow</div>
            <div style={{ flex: 1, background: "#e9ebef", color: INKC, borderRadius: 16, textAlign: "center", fontSize: 32, padding: "12px 0" }}>Message</div>
          </div>
          <div style={{ marginTop: 22, fontSize: 22, color: "#8a8d99", fontWeight: 700 }}>Suggested for you · <span style={{ color: INKC }}>TheGeocist</span> · Subscribe</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginTop: 14 }}>
            {["#ffdf00", "#009c3b", "#1d5fae", "#f4f1ea", "#ffdf00", "#009c3b"].map((c, i) => <div key={i} style={{ height: 96, background: c, borderRadius: 6 }} />)}
          </div>
        </div>
      </div>
      {s.big > 0 && <div style={{ position: "absolute", top: 560, left: -60, right: -60, textAlign: "center", transform: `scale(${popS(s.big).toFixed(3)}) rotate(-4deg)` }}>
        <span style={{ background: YEL, color: INKC, fontSize: 150, padding: "4px 40px 14px", borderRadius: 30, border: `10px solid ${INKC}` }}>1,283</span></div>}
    </div>
  );
};
/** the fan reading the number out loud, then the gap */
const Read: React.FC<{ s: NonNullable<Hud["read"]> }> = ({ s }) => (
  <div style={{ position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", ...font }}>
    <div style={{ display: "inline-block", position: "relative", transform: `scale(${popS(s.pop).toFixed(3)})`, background: "#ffffff", color: INKC, fontSize: 150, lineHeight: 1, padding: "16px 46px 26px", borderRadius: 60, border: `10px solid ${INKC}`, boxShadow: "0 14px 0 rgba(0,0,0,0.35)" }}>
      {s.s}
      <div style={{ position: "absolute", bottom: -52, left: 120, width: 0, height: 0, borderLeft: "30px solid transparent", borderRight: "30px solid transparent", borderTop: `52px solid ${INKC}` }} />
    </div>
    {s.plus > 0 && <div style={{ marginTop: 70, transform: `scale(${popS(s.plus).toFixed(3)}) rotate(3deg)` }}>
      <span style={{ background: RED, color: "#ffffff", fontSize: 92, padding: "6px 34px 14px", borderRadius: 26, border: `8px solid ${INKC}` }}>+526 vs 757</span></div>}
  </div>
);
const Checks: React.FC<{ s: NonNullable<Hud["checks"]> }> = ({ s }) => (
  <div style={{ position: "absolute", top: 200, left: 90, right: 90, transform: `scale(${popS(s.pop).toFixed(3)})`, background: "rgba(22,22,28,0.93)", borderRadius: 36, border: "6px solid #ffffff", padding: "22px 34px", ...font, boxShadow: "0 12px 0 rgba(0,0,0,0.35)" }}>
    <div style={{ color: YEL, fontSize: 40, letterSpacing: 3, marginBottom: 10, textAlign: "center" }}>PELÉ'S 1,283 COUNTS</div>
    {["FRIENDLIES", "EXHIBITION GAMES"].map((l, i) => (
      <div key={l} style={{ display: "flex", alignItems: "center", gap: 22, margin: "12px 0", opacity: s.k[i] > 0 ? 1 : 0.25 }}>
        <div style={{ width: 74, height: 74, borderRadius: 16, background: s.k[i] > 0 ? GRN : "#3a3d47", border: "5px solid #ffffff", color: "#ffffff", fontSize: 54, textAlign: "center", lineHeight: "66px", transform: `scale(${popS(s.k[i]).toFixed(3)})` }}>{s.k[i] > 0 ? "✓" : ""}</div>
        <div style={{ color: "#ffffff", fontSize: 62 }}>{l}</div>
      </div>
    ))}
  </div>
);
/** a plain record certificate (no organisation's logo) */
const Cert: React.FC<{ s: NonNullable<Hud["cert"]> }> = ({ s }) => (
  <div style={{ position: "absolute", top: 140, left: 80, right: 80, transform: `scale(${popS(s.pop).toFixed(3)}) rotate(-1.5deg)`, background: "#fbf6e6", border: `8px solid ${INKC}`, borderRadius: 14,
    padding: 14, boxShadow: "0 14px 0 rgba(0,0,0,0.35)" }}>
    <div style={{ border: "5px double #b08a2e", borderRadius: 8, padding: "18px 24px 22px", textAlign: "center", color: INKC, fontFamily: "'DejaVu Serif', Georgia, serif" }}>
      <div style={{ fontSize: 34, letterSpacing: 8, color: "#8a6a1e", fontWeight: 700 }}>OFFICIAL WORLD RECORD</div>
      <div style={{ fontSize: 50, fontWeight: 900, margin: "8px 0 2px", fontFamily: "Inter, 'DejaVu Sans', sans-serif" }}>MOST CAREER GOALS</div>
      <div style={{ fontSize: 30, fontStyle: "italic", color: "#5a4a2a" }}>Pelé · 7 Sep 1956 – 1 Oct 1977</div>
      <div style={{ display: "flex", justifyContent: "space-around", marginTop: 16, fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900 }}>
        <div style={{ opacity: s.g > 0 ? 1 : 0.15, transform: `scale(${popS(s.g).toFixed(3)})` }}><div style={{ fontSize: 112, lineHeight: 1, color: "#c8102e" }}>1,279</div><div style={{ fontSize: 34, letterSpacing: 3 }}>GOALS</div></div>
        <div style={{ opacity: s.m > 0 ? 1 : 0.15, transform: `scale(${popS(s.m).toFixed(3)})` }}><div style={{ fontSize: 112, lineHeight: 1 }}>1,363</div><div style={{ fontSize: 34, letterSpacing: 3 }}>GAMES</div></div>
      </div>
      <div style={{ marginTop: 14, fontSize: 20, color: "#8a7a5a" }}>verified · filed by TheGeocist (subscribe)</div>
    </div>
  </div>
);
const Denied: React.FC<{ pop: number }> = ({ pop }) => (
  <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", ...font }}>
    <div style={{ display: "inline-block", transform: `scale(${popS(pop).toFixed(3)}) rotate(-8deg)`, color: RED, fontSize: 120, border: `12px solid ${RED}`, borderRadius: 24, padding: "0 40px 10px", background: "rgba(255,255,255,0.85)" }}>DENIED</div>
    <div style={{ marginTop: 26, color: "#ffffff", fontSize: 44, ...stroke(10) }}>"NOT BECAUSE OF RONALDO"</div>
  </div>
);
const HUD: React.FC = () => {
  const f = useCurrentFrame(), h = hudAt(f);
  return (
    <AbsoluteFill>
      {h.counter && <Counter s={h.counter} />}
      {h.tag && <Tag s={h.tag} />}
      {h.big && <Big s={h.big} />}
      {h.vs && <Vs s={h.vs} />}
      {h.headline && <Headline pop={h.headline.pop} />}
      {h.phone && <Phone s={h.phone} />}
      {h.read && <Read s={h.read} />}
      {h.checks && <Checks s={h.checks} />}
      {h.cert && <Cert s={h.cert} />}
      {h.denied && <Denied pop={h.denied.pop} />}
    </AbsoluteFill>
  );
};

export const PeleShort: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#05060a" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {(getInputProps() as { hud?: boolean }).hud === false ? null : <HUD />}
      {(getInputProps() as { caps?: boolean }).caps === false ? null : <Captions />}
    </AbsoluteFill>
  );
};
