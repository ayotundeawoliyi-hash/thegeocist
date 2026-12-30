// STORY MAP (Geocist kit): enter and leave an illustrative flashback through the paper map a character is holding.
// The world camera pushes into the map (mapCam in vodka.ts), this layer takes over at the same framing, the paper tears open on a place,
// and a torn paper edge stays round the frame for as long as we are inside the story.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { useFrame } from "../core";
import { drawMap } from "./vlake";
/** t seconds | x, y the map point in the middle of the frame (map pixels) | s screen px per map px | h how far the paper is torn open (0 shut .. 1 a thin edge) | a opacity */
export type MapKey = { t: number; x: number; y: number; s: number; h: number; a?: number; /** tilt of the paper, radians */ r?: number };
export const RU_AT: [number, number] = [170, 604], EE_AT: [number, number] = [1108, 560], GUARD_AT: [number, number] = [470, 772], ROUTE_AT: [number, number] = [645, 560];
let sheet: HTMLCanvasElement | null = null;
const paper = () => { if (!sheet) { sheet = document.createElement("canvas"); sheet.width = 3200; sheet.height = 2600; const g = sheet.getContext("2d")!; g.scale(2.5, 2.5); drawMap(g); } return sheet; };
const ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
export const mapState = (K: MapKey[], t: number) => { if (t < K[0].t || t > K[K.length - 1].t) return null; let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++; const A = K[i], C = K[i + 1], k = ease(Math.min(1, Math.max(0, (t - A.t) / (C.t - A.t)))), m = (p: number, q: number) => p + (q - p) * k; return { x: m(A.x, C.x), y: m(A.y, C.y), s: Math.exp(m(Math.log(A.s), Math.log(C.s))), h: m(A.h, C.h), a: m(A.a ?? 1, C.a ?? 1), r: m(A.r ?? 0, C.r ?? 0) }; };
/** the torn outline: a rough portrait opening, the same rip every frame so it never flickers */
const rip = (h: number, grow: number) => { const P: [number, number][] = [], n = 150, W = (540 - 20) * h + grow, H = (960 - 22) * h + grow; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / (2 + 9 * h), j = (Math.sin(i * 12.99) * 0.5 + Math.sin(i * 4.1) * 0.5) * (7 + 12 * (1 - h)) * Math.min(1, h * 4) - (i % 11 === 0 ? 9 * h : 0); P.push([540 + Math.sign(c) * Math.pow(Math.abs(c), e) * (W + j), 960 + Math.sign(s) * Math.pow(Math.abs(s), e) * (H + j)]); } return P; };
export const makeStoryMap = (K: MapKey[], boat: [number, number]) => { const C: React.FC = () => {
  const t = useFrame() / 30, ref = useRef<HTMLCanvasElement>(null), q = mapState(K, t);
  useLayoutEffect(() => { const g = ref.current?.getContext("2d"); if (!g || !q) return; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, 1080, 1920); const p = paper(), k = q.s / 2.5; g.imageSmoothingQuality = "high";
    g.fillStyle = "#c99c62"; g.fillRect(0, 0, 1080, 1920); g.save(); g.translate(540, 960); g.rotate(q.r); g.drawImage(p, -q.x * q.s, -q.y * q.s, p.width * k, p.height * k); g.restore();
    if (t > boat[0] && t < boat[1]) { // a little ink boat sails the red line with us
      const o = Math.min(1, (t - boat[0]) * 9, (boat[1] - t) * 9), b = Math.sin(t * 11) * 0.07; g.save(); g.globalAlpha = Math.max(0, o); g.translate(540, 960 + Math.sin(t * 11) * 7); g.rotate(b); g.scale(1.5, 1.5); g.lineWidth = 9; g.lineJoin = "round"; g.strokeStyle = "#2a1c22"; g.fillStyle = "#a8683c"; g.beginPath(); g.moveTo(-88, 0); g.lineTo(88, 0); g.quadraticCurveTo(70, 46, 40, 48); g.lineTo(-44, 48); g.quadraticCurveTo(-74, 44, -88, 0); g.closePath(); g.fill(); g.stroke(); for (const [x, c] of [[-34, "#e8702c"], [32, "#e8a83c"]] as [number, string][]) { g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(x, -34, 25, 0, 7); g.fill(); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(x, -39, 26, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#2a1c22"; for (const e of [-7, 9]) { g.beginPath(); g.arc(x + e, -25, 4, 0, 7); g.fill(); } } g.restore(); }
    const v = g.createRadialGradient(540, 900, 380, 540, 960, 1180); v.addColorStop(0, "rgba(50,24,10,0)"); v.addColorStop(1, "rgba(50,24,10,0.34)"); g.fillStyle = v; g.fillRect(0, 0, 1080, 1920);
    if (q.h > 0.002) { const path = (P: [number, number][]) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }; const lip = 6 + 10 * (1 - q.h);
      path(rip(q.h, lip)); g.fillStyle = "#fff4d8"; g.fill(); path(rip(q.h, 0)); g.globalCompositeOperation = "destination-out"; g.fill(); g.globalCompositeOperation = "destination-over"; g.save(); g.shadowColor = "rgba(24,10,4,0.75)"; g.shadowBlur = 34; g.lineWidth = 16; g.strokeStyle = "rgba(24,10,4,0.5)"; path(rip(q.h, 9)); g.stroke(); g.restore(); g.globalCompositeOperation = "source-over"; } });
  return q ? <AbsoluteFill style={{ opacity: q.a }}><canvas ref={ref} width={1080} height={1920} style={{ width: "100%", height: "100%", filter: "brightness(1.1) saturate(1.15)" }} /></AbsoluteFill> : null; }; return C; };
