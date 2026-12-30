// Picture symbols for the winter short: flat icons that explain the science without reading (thermometer, tire, air
// molecules, arrows). Used inside the data panels (one icon left of the number) and as small diagrams on the "why" shots.
// Same look as the panels: white ink shapes with a dark outline, red for "less", cyan outline panel behind diagrams.
import React from "react";
import { ws } from "./sets/winterShots";

export type IconKind = "thermo" | "thermoDown" | "tire" | "tireDown" | "tireOk" | "shrink" | "warn";
const RED = "#ff3b30", INK = "#0b1420", W = "#ffffff", CY = "#37d4ff", AMB = "#ffb21e";

const Down: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path d={`M${x} ${y} l${-14 * s} 0 l${14 * s} ${18 * s} l${14 * s} ${-18 * s} z M${x - 6 * s} ${y} v${-16 * s} h${12 * s} v${16 * s}`} fill={RED} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
);

/** one icon in a 100 x 100 box */
export const Icon: React.FC<{ kind: IconKind; size?: number }> = ({ kind, size = 110 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible", flex: "none", filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.55))" }}>
    {kind.startsWith("thermo") ? (
      <g strokeLinejoin="round">
        <rect x={38} y={8} width={20} height={62} rx={10} fill={W} stroke={INK} strokeWidth={5} />
        <circle cx={48} cy={76} r={16} fill={kind === "thermoDown" ? CY : RED} stroke={INK} strokeWidth={5} />
        <rect x={44} y={kind === "thermoDown" ? 52 : 26} width={8} height={kind === "thermoDown" ? 22 : 48} fill={kind === "thermoDown" ? CY : RED} />
        {[22, 34, 46].map((y) => <line key={y} x1={58} y1={y} x2={66} y2={y} stroke={INK} strokeWidth={4} />)}
        {kind === "thermoDown" ? <Down x={82} y={52} /> : null}
      </g>
    ) : kind === "shrink" ? (
      <g stroke={INK} strokeWidth={4} strokeLinejoin="round">
        <circle cx={50} cy={50} r={20} fill={W} />
        {[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a} 50 50)`} d="M50 2 l-11 0 l11 16 l11 -16 z" fill={RED} />)}
      </g>
    ) : kind === "warn" ? (
      <g stroke={INK} strokeWidth={4} strokeLinejoin="round">
        <path d="M22 82 C6 62 10 26 30 18 L70 18 C90 26 94 62 78 82" fill="none" stroke={AMB} strokeWidth={9} strokeLinecap="round" />
        <path d="M22 82 C6 62 10 26 30 18 L70 18 C90 26 94 62 78 82" fill="none" strokeWidth={2} />
        <rect x={45} y={30} width={10} height={30} rx={4} fill={AMB} /><circle cx={50} cy={70} r={6} fill={AMB} />
      </g>
    ) : (
      <g strokeLinejoin="round">
        <circle cx={46} cy={50} r={36} fill="#2a2a30" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={43} y={12} width={6} height={9} fill="#55555e" transform={`rotate(${i * 30} 46 50)`} />)}
        <circle cx={46} cy={50} r={18} fill="#c9ccd3" stroke={INK} strokeWidth={4} />
        <circle cx={46} cy={50} r={5} fill={INK} />
        {kind === "tireDown" ? <Down x={86} y={56} /> : null}
        {kind === "tireOk" ? <path d="M70 70 l8 9 l16 -20" fill="none" stroke="#3ddc6e" strokeWidth={8} strokeLinecap="round" /> : null}
      </g>
    )}
  </svg>
);

/** PANELS index -> icon (order of PANELS in sets/wfilmSets.ts) */
export const PANEL_ICONS: (IconKind | null)[] = ["tireDown", "tireOk", "shrink", "thermo", "tire", "thermoDown", "tireDown"];

const pop = (age: number) => { const k = Math.min(1, Math.max(0, age / 0.22)); return 0.55 + 0.45 * (1 - Math.pow(1 - k, 3)) + 0.08 * Math.sin(k * Math.PI); };
const Box: React.FC<{ top: number; age: number; k?: number; children: React.ReactNode }> = ({ top, age, k = 1.6, children }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", transform: `scale(${(pop(age) * k).toFixed(3)})`, opacity: Math.min(1, age / 0.1) }}>
    <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 30px", borderRadius: 30, border: `5px solid ${CY}`, background: "rgba(6,14,26,0.72)", boxShadow: "0 0 24px rgba(55,212,255,0.35)" }}>{children}</div>
  </div>
);
const Arrow = () => <svg width={70} height={50} viewBox="0 0 70 50"><path d="M4 25 H52 M40 10 L60 25 L40 40" stroke={W} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Mono: React.FC<{ c: string; s?: number }> = ({ c, s = 64 }) => <span style={{ fontFamily: "WMont", fontWeight: 900, fontSize: s, color: c, textShadow: "0 3px 8px rgba(0,0,0,0.6)" }}>{c === W ? "=" : "?"}</span>;

/** air molecules in a tire: fast and spread when warm, slow and few hits when cold (k: 0 warm .. 1 cold) */
const Molecules: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const sp = 1 - 0.75 * k, R = 92;
  const dots = Array.from({ length: 14 }, (_, i) => { const a = i * 2.39996, ph = t * (2.4 + (i % 5) * 0.5) * sp + i;
    const r = (0.25 + 0.6 * Math.abs(Math.sin(ph))) * R * (1 - 0.14 * k); return [Math.cos(a + ph * 0.3) * r, Math.sin(a + ph * 0.3) * r] as const; });
  return (
    <svg width={230} height={230} viewBox="-115 -115 230 230">
      <circle r={R + 14} fill="#2a2a30" stroke={INK} strokeWidth={6} />
      <circle r={R} fill={k > 0.5 ? "#16324a" : "#3a1e1e"} />
      {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill={k > 0.5 ? CY : "#ff8a5c"} stroke={INK} strokeWidth={2.5} />)}
      {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} transform={`rotate(${a})`} d={`M0 ${-R + 4} l0 ${-16 * sp - 4}`} stroke={W} strokeWidth={6} strokeLinecap="round" />)}
    </svg>
  );
};

/** the diagrams on the explanation shots */
export const WinterSymbols: React.FC<{ t: number }> = ({ t }) => {
  const s22 = ws(22), s23 = ws(23), s24 = ws(24);
  if (t >= s22.a + 0.15 && t < s22.b) return <Box top={470} age={t - s22.a - 0.15}><Icon kind="warn" size={120} /><Mono c={RED} s={120} /></Box>;
  if (t >= s23.a + 0.7 && t < s23.b) return <Box top={470} age={t - s23.a - 0.7}><Icon kind="thermoDown" /><Arrow /><Icon kind="tireDown" /></Box>;
  if (t >= s24.a && t < s24.b) { const k = Math.min(1, Math.max(0, (t - s24.a - 0.3) / 0.9));
    return <Box top={430} age={t - s24.a}><Icon kind={k > 0.5 ? "thermoDown" : "thermo"} size={100} /><Molecules t={t} k={k} /></Box>; }
  const s26 = ws(26);
  if (t >= s26.a + 0.3 && t < s26.b) { const age = t - s26.a - 0.3, two = age > 0.45;
    return <Box top={500} age={age} k={1.3}>
      <Cell icon="thermoDown" big="−10" unit="°F" words="COLDER" />
      <Arrow />
      <div style={{ opacity: two ? 1 : 0, transform: `scale(${two ? pop(age - 0.45).toFixed(3) : 0.5})` }}><Cell icon="tireDown" big="−1" unit="PSI" words="LESS AIR" /></div>
    </Box>; }
  return null;
};
const Cell: React.FC<{ icon: IconKind; big: string; unit: string; words: string }> = ({ icon, big, unit, words }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}><Icon kind={icon} size={86} />
      <span style={{ fontFamily: "WMont", fontWeight: 900, fontSize: 92, lineHeight: 1, color: RED, textShadow: "0 3px 8px rgba(0,0,0,0.6)" }}>{big}</span>
      <span style={{ fontFamily: "WMont", fontWeight: 800, fontSize: 40, color: W }}>{unit}</span></div>
    <span style={{ fontFamily: "WMont", fontWeight: 800, fontSize: 36, color: W, letterSpacing: "0.03em", marginTop: 4 }}>{words}</span>
  </div>
);
