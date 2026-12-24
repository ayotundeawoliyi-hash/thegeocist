// Screen-space overlay for the winter short: only the moving watermark. Numbers and ideas are explained inside the 3D scene
// (tire gauge, bank sign, clock, thermometer, chalkboard), never as picture panels.
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { FPS } from "./core";
import { Watermark } from "../common/Watermark";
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
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* no picture overlays: every number and idea is shown inside the 3D scene (gauge, bank sign, clock, thermometer, chalkboard) */}
      <Watermark spots={WM_SPOTS} />
    </AbsoluteFill>
  );
};
