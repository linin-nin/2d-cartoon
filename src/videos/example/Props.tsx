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
// Furniture that spans the cast (table, sofa, desk) takes its centre `cx` and width `w` in frame units and `dy`
// (Layout.DY), and is redrawn at that width rather than stretched, so the ink and round corners never distort.
export const Table: React.FC<{ cx?: number; w?: number; dy?: number }> = ({ cx = 540, w = 1000, dy = 0 }) => (
  <g transform={`translate(${cx - w / 2} ${dy})`}>
    <rect x={0} y={1420} width={w} height={70} rx={10} fill="#b5784a" {...ink} />
    <rect x={50} y={1490} width={40} height={430} fill="#8b5a3a" {...ink} />
    <rect x={w - 90} y={1490} width={40} height={430} fill="#8b5a3a" {...ink} />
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
export const IceCreamCart: React.FC<{ price: string; x?: number; y?: number }> = ({ price, x = 700, y = 1700 }) => (
  <g transform={`translate(${x} ${y})`}>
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
export const Sofa: React.FC<{ cx?: number; w?: number; dy?: number }> = ({ cx = 540, w = 1040, dy = 0 }) => (
  <g transform={`translate(${cx - w / 2} ${dy})`}>
    <rect x={20} y={980} width={w - 40} height={300} rx={50} fill="#c5704f" {...ink} />
    <rect x={0} y={1130} width={140} height={280} rx={40} fill="#b5603f" {...ink} />
    <rect x={w - 140} y={1130} width={140} height={280} rx={40} fill="#b5603f" {...ink} />
    <rect x={120} y={1200} width={w - 240} height={180} rx={26} fill="#d98463" {...ink} />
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
export const Desk: React.FC<{ frame: number; cx?: number; w?: number; dy?: number }> = ({ frame, cx = 540, w = 1040, dy = 0 }) => (
  <g transform={`translate(${cx - w / 2 - 20} ${dy})`}>
    <rect x={20} y={1380} width={w} height={60} fill="#8b6a4a" {...ink} />
    <rect x={100} y={1440} width={w - 160} height={480} fill="#7a5a3e" {...ink} />
    <rect x={60} y={1440} width={60} height={480} fill="#6b4a34" {...ink} />
    <rect x={w - 60} y={1440} width={60} height={480} fill="#6b4a34" {...ink} />
    {/* paper stacks keep their distance from the desk ends; the mug stays right of centre */}
    {[[90, 9], [250, 13], [w - 220, 11]].map(([x, n]) => <g key={x}>{[...Array(n)].map((_, i) => (
      <rect key={i} x={x + Math.sin(i * 1.7) * 10} y={1380 - (i + 1) * 30} width={170} height={30} fill={i % 2 ? "#fff" : "#f1efe8"} {...ink} strokeWidth={5} />
    ))}</g>)}
    <g transform={`translate(${(w - 1040) / 2} 0)`}>
      <rect x={640} y={1260} width={110} height={120} rx={10} fill="#fff" {...ink} />
      <path d="M 750 1290 Q 800 1300 750 1350" fill="none" {...ink} />
      {[0, 1].map((i) => <path key={i} d={`M ${670 + i * 40} ${1240 - ((frame * 1.2 + i * 30) % 60)} q 12 -20 0 -40`} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.7} />)}
    </g>
  </g>
);
