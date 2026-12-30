// TheGeocist watermark, shared by every short: semi-transparent wordmark that fades between
// top-left -> top-right -> centre-left and repeats. Clear of the caption band (y 1300-1500).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

const SPOTS: React.CSSProperties[] = [{ left: 48, top: 150 }, { right: 48, top: 150 }, { left: 48, top: 900 }];
export const Watermark: React.FC<{ period?: number; spots?: React.CSSProperties[] }> = ({ period = 7, spots = SPOTS }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  const slot = Math.floor(t / period), u = (t % period) / period;
  const a = Math.min(1, u / 0.1, (1 - u) / 0.1) * 0.5; // fade in 10 %, hold, fade out 10 %
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", ...spots[slot % spots.length], opacity: Math.max(0, a), fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 34,
        letterSpacing: 0.5, color: "#ffffff", textShadow: "0 2px 6px rgba(0,0,0,0.55)", WebkitTextStroke: "1px rgba(20,20,28,0.35)" }}>TheGeocist</div>
    </AbsoluteFill>
  );
};
