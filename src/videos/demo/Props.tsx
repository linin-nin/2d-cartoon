import React from "react";
import { INK, STROKE } from "./theme";

const ink = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
// pop-in easing: 0 before t0, overshoots slightly, settles at 1
export const pop = (f: number, t0: number, len = 8) => {
  const p = Math.max(0, Math.min(1, (f - t0) / len));
  return p === 0 ? 0 : 1 + Math.sin(p * Math.PI) * 0.25 * (1 - p) - (1 - p) * 0.0;
};
export const drop = (f: number, t0: number, from = -500, len = 7) => {
  const p = Math.max(0, Math.min(1, (f - t0) / len));
  return from * (1 - p * p);
};

export const GiftBox: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-70} y={-110} width={140} height={110} fill="#e0434b" {...ink} />
    <rect x={-80} y={-140} width={160} height={36} fill="#e85a60" {...ink} />
    <rect x={-14} y={-140} width={28} height={140} fill="#f7d046" {...ink} />
    <path d="M 0 -140 Q -60 -210 -50 -146 Z M 0 -140 Q 60 -210 50 -146 Z" fill="#f7d046" {...ink} />
  </g>
);
export const Heart: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0 30 C -60 -10 -40 -60 0 -30 C 40 -60 60 -10 0 30 Z" fill="#f06a8a" {...ink} />
);
export const Table: React.FC = () => (
  <g>
    <rect x={40} y={1420} width={1000} height={70} rx={10} fill="#b5784a" {...ink} />
    <rect x={90} y={1490} width={40} height={430} fill="#8b5a3a" {...ink} />
    <rect x={950} y={1490} width={40} height={430} fill="#8b5a3a" {...ink} />
  </g>
);
export const MeatPlate: React.FC<{ x: number; y: number; dy: number }> = ({ x, y, dy }) => (
  <g transform={`translate(${x} ${y + dy})`}>
    <ellipse cx={0} cy={0} rx={230} ry={50} fill="#fff" {...ink} />
    <path d="M -150 -20 Q -160 -120 -40 -130 Q 80 -140 90 -60 Q 100 -10 -20 -10 Z" fill="#b5523b" {...ink} />
    <path d="M -110 -50 Q -60 -90 20 -80" fill="none" stroke="#e9a07a" strokeWidth={14} strokeLinecap="round" />
    <path d="M 60 -40 L 170 -110" stroke="#fff" strokeWidth={30} strokeLinecap="round" />
    <path d="M 60 -40 L 170 -110" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" opacity={0} />
    <circle cx={175} cy={-125} r={20} fill="#fff" {...ink} /><circle cx={190} cy={-100} r={20} fill="#fff" {...ink} />
    {[-200, 160].map((sx) => <ellipse key={sx} cx={sx} cy={-30} rx={40} ry={26} fill="#7cbf6a" {...ink} />)}
  </g>
);
export const IceCreamCart: React.FC<{ price: string }> = ({ price }) => (
  <g transform="translate(700 1700)">
    <path d="M -10 -1000 L -10 -560" {...ink} strokeWidth={14} />
    <path d="M -300 -920 Q -10 -1120 280 -920 Z" fill="#f28ab2" {...ink} />
    <path d="M -300 -920 Q -200 -880 -110 -920 Q -10 -880 90 -920 Q 190 -880 280 -920" fill="#fff" {...ink} />
    <rect x={-270} y={-560} width={520} height={400} rx={30} fill="#9fd8e8" {...ink} />
    <rect x={-250} y={-620} width={480} height={70} rx={14} fill="#fff" {...ink} />
    <rect x={-170} y={-470} width={330} height={200} rx={14} fill="#36514a" {...ink} />
    <text x={-5} y={-350} textAnchor="middle" fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight={800} fontSize={92} fill="#fff">{price}</text>
    <path d="M -110 -320 Q -5 -306 100 -320" stroke="#fff" strokeWidth={6} fill="none" opacity={0.8} />
    {[-180, 180].map((wx) => <g key={wx}><circle cx={wx} cy={-120} r={64} fill="#555" {...ink} /><circle cx={wx} cy={-120} r={20} fill="#ccc" {...ink} /></g>)}
    {[-140, 0, 140].map((cx, i) => <g key={cx} transform={`translate(${cx} -640)`}>
      <circle cx={0} cy={-50} r={46} fill={["#f6c1d0", "#fff3d6", "#8b5a3a"][i]} {...ink} />
    </g>)}
  </g>
);
export const Coin: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={34} fill="#f2c94c" {...ink} /><circle r={20} fill="none" stroke="#c99a2e" strokeWidth={6} />
  </g>
);
export const Sofa: React.FC = () => (
  <g>
    <rect x={40} y={980} width={1000} height={300} rx={50} fill="#c5704f" {...ink} />
    <rect x={20} y={1130} width={140} height={280} rx={40} fill="#b5603f" {...ink} />
    <rect x={920} y={1130} width={140} height={280} rx={40} fill="#b5603f" {...ink} />
    <rect x={140} y={1200} width={800} height={180} rx={26} fill="#d98463" {...ink} />
  </g>
);
export const Cone: React.FC<{ x: number; y: number; c: string; r?: number }> = ({ x, y, c, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M -34 0 L 0 110 L 34 0 Z" fill="#e8b062" {...ink} />
    <circle cx={0} cy={-26} r={44} fill={c} {...ink} />
  </g>
);
export const Bag: React.FC<{ x: number; y: number; c: string }> = ({ x, y, c }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M -30 -150 Q 0 -210 30 -150" fill="none" {...ink} />
    <rect x={-70} y={-150} width={140} height={150} rx={8} fill={c} {...ink} />
  </g>
);
export const Desk: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    <rect x={20} y={1380} width={1040} height={60} fill="#8b6a4a" {...ink} />
    <rect x={100} y={1440} width={880} height={480} fill="#7a5a3e" {...ink} />
    <rect x={60} y={1440} width={60} height={480} fill="#6b4a34" {...ink} />
    <rect x={960} y={1440} width={60} height={480} fill="#6b4a34" {...ink} />
    {[[90, 9], [250, 13], [820, 11]].map(([x, n]) => <g key={x}>{[...Array(n)].map((_, i) => (
      <rect key={i} x={x + Math.sin(i * 1.7) * 10} y={1380 - (i + 1) * 30} width={170} height={30} fill={i % 2 ? "#fff" : "#f1efe8"} {...ink} strokeWidth={5} />
    ))}</g>)}
    <rect x={640} y={1260} width={110} height={120} rx={10} fill="#fff" {...ink} transform="translate(0 0)" />
    <path d="M 750 1290 Q 800 1300 750 1350" fill="none" {...ink} />
    {[0, 1].map((i) => <path key={i} d={`M ${670 + i * 40} ${1240 - ((frame * 1.2 + i * 30) % 60)} q 12 -20 0 -40`} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.7} />)}
  </g>
);

// Cat in the house style (ink outline, flat colours). Origin = between its paws.
// fat 0..1 rounds the belly; state: cute | happy | eat | meow | sad | neutral; face -1/1 = looks left/right.
export const Cat: React.FC<{ x: number; y: number; frame: number; s?: number; fat?: number; state?: string; face?: number; color?: string }> = ({ x, y, frame, s = 1, fat = 0, state = "neutral", face = 0, color = "#f2a65a" }) => {
  const t = frame + x * 0.37;
  const sad = state === "sad", meow = state === "meow", eat = state === "eat", cute = state === "cute" || state === "happy";
  const rx = 100 + fat * 95, ry = 78 + fat * 62, by = -ry - 8;
  const breathe = 1 + Math.sin(t * 0.12) * (0.015 + fat * 0.02);
  const hop = cute ? Math.max(0, Math.sin(t * 0.18)) * 8 : 0;
  const headX = face * 26 + (eat ? face * 40 : 0), headY = eat ? by - ry * 0.35 + Math.abs(Math.sin(t * 0.5)) * 10 : by - ry - 44 + (sad ? 14 : 0) - (meow ? 8 + Math.sin(t * 0.6) * 4 : 0);
  const tilt = sad ? -8 * (face || 1) : cute ? Math.sin(t * 0.09) * 8 : 0;
  const tail = Math.sin(t * (meow ? 0.22 : 0.1)) * (sad ? 6 : 22);
  const dark = "#d9863a", belly = "#fbe3c0";
  const blink = (t % 97) < 4;
  const earDrop = sad ? 28 : 0, earTw = Math.sin(t * 0.7) > 0.96 ? 8 : 0;
  const ty = -ry * 0.9;
  return (
    <g transform={`translate(${x} ${y - hop}) scale(${s})`}>
      <ellipse cx={0} cy={4 + hop / s} rx={rx * 1.05} ry={16} fill="rgba(60,40,30,.18)" />
      {/* tail */}
      <path d={`M ${-rx * 0.85} ${by + 20} Q ${-rx - 90} ${by - 10} ${-rx - 70 + tail} ${by - 120 - (sad ? -70 : 0)}`} fill="none" stroke={INK} strokeWidth={42} strokeLinecap="round" />
      <path d={`M ${-rx * 0.85} ${by + 20} Q ${-rx - 90} ${by - 10} ${-rx - 70 + tail} ${by - 120 - (sad ? -70 : 0)}`} fill="none" stroke={color} strokeWidth={24} strokeLinecap="round" />
      {/* body */}
      <g transform={`translate(0 ${by}) scale(${1 / breathe} ${breathe}) translate(0 ${-by})`}>
        <ellipse cx={0} cy={by} rx={rx} ry={ry} fill={color} {...ink} />
        <ellipse cx={face * 14} cy={by + ry * 0.22} rx={rx * 0.62} ry={ry * 0.66} fill={belly} />
        {[0.45, 0.75].map((k) => <path key={k} d={`M ${rx * k} ${by - ry * 0.55} q 14 18 0 34`} fill="none" stroke={dark} strokeWidth={10} strokeLinecap="round" />)}
        {fat > 0.5 && <path d={`M ${-rx * 0.25} ${by + ry * 0.1} q 18 -12 34 0`} fill="none" stroke={dark} strokeWidth={6} strokeLinecap="round" opacity={0.6} />}
      </g>
      {/* front paws */}
      {[-1, 1].map((k) => <ellipse key={k} cx={k * (34 + fat * 30)} cy={-12} rx={30} ry={18} fill={color} {...ink} />)}
      {/* head */}
      <g transform={`translate(${headX} ${headY}) rotate(${tilt})`}>
        <path d={`M -70 ${-30 + earDrop} L ${-66 - earTw} ${-112 + earDrop * 1.4} L -22 -66 Z M 70 ${-30 + earDrop} L ${66 + earTw} ${-112 + earDrop * 1.4} L 22 -66 Z`} fill={color} {...ink} />
        <path d={`M -58 ${-44 + earDrop} L -58 ${-88 + earDrop * 1.2} L -34 -64 Z M 58 ${-44 + earDrop} L 58 ${-88 + earDrop * 1.2} L 34 -64 Z`} fill="#f29a8a" />
        <ellipse cx={0} cy={0} rx={86} ry={74} fill={color} {...ink} />
        <path d="M -16 -70 l 6 26 M 0 -74 l 0 28 M 16 -70 l -6 26" stroke={dark} strokeWidth={8} strokeLinecap="round" />
        <g transform={`translate(${face * 10} 0)`}>
          {[-30, 30].map((dx) => blink || state === "happy"
            ? <path key={dx} d={`M ${dx - 16} ${-2} Q ${dx} ${state === "happy" ? -18 : 6} ${dx + 16} ${-2}`} fill="none" {...ink} strokeWidth={7} />
            : <g key={dx}>
              <ellipse cx={dx} cy={-4} rx={cute ? 22 : 18} ry={cute ? 24 : 20} fill="#fff" {...ink} strokeWidth={7} />
              <circle cx={dx + face * 5} cy={sad ? 4 : -2} r={cute ? 15 : 11} fill={INK} />
              {cute && <circle cx={dx + face * 5 + 5} cy={-8} r={5} fill="#fff" />}
            </g>)}
          {sad && <path d="M -50 -24 L -16 -38 M 16 -38 L 50 -24" {...ink} strokeWidth={7} />}
          <path d="M -9 16 L 9 16 L 0 26 Z" fill="#f06a8a" {...ink} strokeWidth={5} />
          {meow
            ? <path d={`M -22 32 Q 0 ${56 + Math.abs(Math.sin(t * 0.6)) * 18} 22 32 Z`} fill="#7a2a33" {...ink} strokeWidth={6} />
            : eat
              ? <ellipse cx={0} cy={36} rx={14} ry={4 + Math.abs(Math.sin(t * 0.5)) * 8} fill="#7a2a33" {...ink} strokeWidth={6} />
              : <path d={sad ? "M -18 42 Q 0 30 18 42" : "M -20 30 Q -10 42 0 30 Q 10 42 20 30"} fill="none" {...ink} strokeWidth={6} />}
          {[-1, 1].map((k) => <path key={k} d={`M ${k * 40} 22 L ${k * 108} 12 M ${k * 40} 32 L ${k * 106} 38`} {...ink} strokeWidth={4} />)}
          {(cute || state === "happy") && <g fill="#f29a8a" opacity={0.5}><ellipse cx={-52} cy={20} rx={14} ry={8} /><ellipse cx={52} cy={20} rx={14} ry={8} /></g>}
          {sad && (() => { const d = (t % 50) / 50; return <path transform={`translate(${-34} ${22 + d * 50})`} d="M 0 -14 Q 10 2 0 9 Q -10 2 0 -14 Z" fill="#9fd8e8" opacity={1 - d} {...ink} strokeWidth={4} />; })()}
        </g>
      </g>
      {/* comic MEOW, popping out on each meow */}
      {meow && (() => { const k = t % 34, sc = k < 6 ? 0.6 + k / 15 : 1; return k < 26 &&
        <text x={face >= 0 ? 150 : -150} y={headY - 120} textAnchor="middle" transform={`rotate(${face >= 0 ? 10 : -10} ${face >= 0 ? 150 : -150} ${headY - 120}) translate(0 0)`}
          fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight={900} fontSize={64 * sc} fill="#fff" stroke={INK} strokeWidth={9} paintOrder="stroke" strokeLinejoin="round">MEOW!</text>; })()}
      {eat && <g transform={`translate(${face * 150 + headX * 0.3} -16)`}>
        <path d="M -80 -50 L 80 -50 L 60 0 L -60 0 Z" fill="#3f86c9" {...ink} />
        {[-40, 0, 40].map((cx, i) => <circle key={i} cx={cx + (i - 1) * 2} cy={-58 + Math.sin(t * 0.5 + i) * 3} r={18} fill="#a0714f" {...ink} strokeWidth={5} />)}
      </g>}
    </g>
  );
};
export const Bowl: React.FC<{ x: number; y: number; empty?: boolean }> = ({ x, y, empty }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M -80 -50 L 80 -50 L 60 0 L -60 0 Z" fill="#3f86c9" {...ink} />
    {!empty && [-40, 0, 40].map((cx) => <circle key={cx} cx={cx} cy={-58} r={18} fill="#a0714f" {...ink} strokeWidth={5} />)}
  </g>
);
