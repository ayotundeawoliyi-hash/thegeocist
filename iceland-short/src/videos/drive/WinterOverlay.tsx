// Screen-space overlay for the winter short: time-lapse labels and the big data panels (rounded rect, thin cyan outline,
// dark translucent fill, one huge red number + small unit). A panel tracks the 3D object it measures: the shot's own camera
// function is evaluated at the current time and the object's world position is projected to the screen, so the result does not
// depend on the render order of the three.js canvas. Montserrat 900 (numbers, tabular) / 800 (units, labels).
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { FPS } from "./core";
import { Watermark } from "../common/Watermark";
import { Icon, PANEL_ICONS, WinterSymbols } from "./WinterIcons";
import { ws } from "./sets/winterShots";
// the watermark: top-left first, then top-right, upper-left, upper-right; never the centre, clear of captions and panels
const WM_SPOTS: React.CSSProperties[] = [{ left: 48, top: 150 }, { right: 48, top: 150 }, { left: 48, top: 520 }, { right: 48, top: 520 }];
import { camAt, LABELS, PANELS, townReady } from "./sets/wfilmSets";

let fontsReady = false;
const css = `@font-face{font-family:"WMont";font-weight:900;src:url(${staticFile("fonts/montserrat-latin-900-normal.woff2")}) format("woff2");}
@font-face{font-family:"WMont";font-weight:800;src:url(${staticFile("fonts/montserrat-latin-800-normal.woff2")}) format("woff2");}`;
const pcam = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.05, 800);
const tmp = new THREE.Vector3();
function project(t: number, p: THREE.Vector3): [number, number] | null {
  const c = camAt(t); if (!c) return null;
  pcam.fov = c.fov; pcam.aspect = 1080 / 1920; pcam.position.set(...c.pos); pcam.up.set(0, 1, 0); pcam.lookAt(tmp.set(...c.look)); if (c.roll) pcam.rotateZ(c.roll); pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(true);
  tmp.copy(p).project(pcam); if (tmp.z > 1 || tmp.z < -1) return null;
  return [(tmp.x * 0.5 + 0.5) * 1080, (1 - (tmp.y * 0.5 + 0.5)) * 1920];
}
const popScale = (age: number) => { const k = Math.min(1, Math.max(0, age / 0.22)); return 0.55 + 0.45 * (1 - Math.pow(1 - k, 3)) + 0.08 * Math.sin(k * Math.PI); };
const SHADOW = "0 4px 14px rgba(0,0,0,0.55), 0 1px 2px rgba(0,0,0,0.7)";

export const WinterOverlay: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const [h] = useState(() => delayRender("winter fonts"));
  const [ok, setOk] = useState(fontsReady);
  useEffect(() => { if (fontsReady && townReady()) { continueRender(h); return; }
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    Promise.all([document.fonts.load('900 100px WMont'), document.fonts.load('800 40px WMont')]).catch(() => undefined).finally(() => { fontsReady = true; const wait = () => (townReady() ? (setOk(true), continueRender(h)) : void setTimeout(wait, 150)); wait(); }); }, [h]);
  if (!ok) return null;
  const lab = LABELS.find((l) => t >= l.s && t < l.e);
  const panels = PANELS.filter((p) => t >= p.s && t < p.e && !(p.s >= ws(26).a && p.s < ws(26).b));   // shot 26 uses the picture equation instead
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {lab ? <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", transform: `scale(${popScale(t - lab.s).toFixed(3)})` }}>
        <span style={{ display: "inline-block", padding: "14px 34px", borderRadius: 22, border: "5px solid #37d4ff", background: "rgba(6,14,26,0.72)", color: "#ffffff", fontFamily: "WMont", fontWeight: 800,
          fontSize: 64, letterSpacing: "0.04em", textTransform: "uppercase", textShadow: SHADOW }}>{lab.text}</span></div> : null}
      {panels.map((p, i) => { const w = p.at(t); const pt = w ? project(t, w) : null; if (!pt) return null; const d = p.txt(t);
        const len = Math.max(2, d.num.length), fs = Math.max(96, Math.min(190, 280 / (0.66 * len)));
        const wpx = 70 + 0.62 * fs * len + (d.unit ? 22 + 0.7 * 52 * d.unit.length : 0), half = wpx / 2 + 26;   // the panel's width (estimate), kept fully on screen
        const x = Math.min(1080 - half, Math.max(half, pt[0] + (p.dx ?? 0))), y = Math.min(860, Math.max(460, pt[1] + (p.dy ?? 0)));   // above the caption band (captions sit near y 1050-1200)
        return <div key={i} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${popScale(t - p.s).toFixed(3)})`, display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 600, alignItems: "baseline", columnGap: 12, padding: "10px 30px 14px", borderRadius: 30,
          border: "5px solid #37d4ff", background: "rgba(6,14,26,0.72)", boxShadow: "0 0 24px rgba(55,212,255,0.35)" }}>
          {PANEL_ICONS[PANELS.indexOf(p)] ? <span style={{ alignSelf: "center", marginRight: 6 }}><Icon kind={PANEL_ICONS[PANELS.indexOf(p)]!} size={Math.round(fs * 0.62)} /></span> : null}
          <span style={{ fontFamily: "WMont", fontWeight: 900, fontSize: fs, lineHeight: 1, color: p.col ?? "#ff3b30", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em", textShadow: SHADOW }}>{d.num}</span>
          {d.unit ? <span style={{ fontFamily: "WMont", fontWeight: 800, fontSize: 52, color: "#ffffff", textTransform: "uppercase", letterSpacing: "0.04em", textShadow: SHADOW }}>{d.unit}</span> : null}
          {p.label ? <div style={{ flexBasis: "100%", textAlign: "center", marginTop: 6, fontFamily: "WMont", fontWeight: 800, fontSize: 38, lineHeight: 1.1, color: "#ffffff", letterSpacing: "0.03em", textShadow: SHADOW }}>{p.label}</div> : null}
        </div>; })}
      <WinterSymbols t={t} />
      <Watermark spots={WM_SPOTS} />
    </AbsoluteFill>
  );
};
