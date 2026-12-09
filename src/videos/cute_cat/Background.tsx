import React from "react";
import { INK, STROKE, W, H, HORIZON, LIGHTS } from "./theme";
import type { Light } from "./types";

export type Place = "bedroom" | "living" | "dining" | "office" | "street" | "park" | "water" | "field";
// scene `place` text -> backdrop (first match wins)
export const placeOf = (s = ""): Place =>
  /bed ?room|bunk/i.test(s) ? "bedroom" : /living|lounge|sofa|couch/i.test(s) ? "living"
  : /dining|kitchen|dinner|table|breakfast|lunch/i.test(s) ? "dining" : /office|desk|work|meeting|cubicle/i.test(s) ? "office"
  : /room|home|house|indoor|inside|apartment|flat/i.test(s) ? "living"
  : /river|bridge|lake|sea|water|harbou?r|beach|dock/i.test(s) ? "water"
  : /shop|store|street|town|market|city|village|mall|square/i.test(s) ? "street"
  : /park|cart|garden|playground|yard/i.test(s) ? "park" : "field";
const ink = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const Cloud: React.FC<{ x: number; y: number; s: number; c: string }> = ({ x, y, s, c }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}>
    <ellipse cx={0} cy={0} rx={110} ry={40} /><ellipse cx={-46} cy={-20} rx={56} ry={40} /><ellipse cx={40} cy={-30} rx={66} ry={48} />
  </g>
);
const Sky: React.FC<{ light: Light; frame: number; y1?: number }> = ({ light, frame, y1 = HORIZON }) => {
  const L = LIGHTS[light];
  const drift = (k: number, sp: number) => ((k + frame * sp) % (W + 500)) - 250;
  return <g>
    <rect width={W} height={y1} fill={L.sky} />
    {light === "night" && <g>
      <circle cx={820} cy={230} r={70} fill="#fdf0c6" {...ink} /><circle cx={850} cy={210} r={62} fill={L.sky} />
      {[[120, 140], [300, 260], [480, 120], [650, 330], [960, 420], [220, 480], [560, 520]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={6 + (i % 2) * 3} fill="#fdf0c6" opacity={0.5 + 0.5 * Math.abs(Math.sin(frame * 0.08 + i))} />))}
    </g>}
    <Cloud x={drift(80, 0.25)} y={190} s={1} c={L.cloud} />
    <Cloud x={drift(700, 0.18)} y={120} s={1.2} c={L.cloud} />
  </g>;
};
// one tiled-roof shop front like the reference: cream wall, red roof, shop window, brown door
const Shop: React.FC<{ wall: string; sign?: React.ReactNode }> = ({ wall, sign }) => (
  <g>
    <rect x={50} y={520} width={980} height={HORIZON - 520} fill={wall} {...ink} />
    <path d={`M 30 520 L 60 410 L 1020 410 L 1050 520 Z`} fill="#d9403b" {...ink} />
    {[...Array(12)].map((_, i) => <path key={i} d={`M ${110 + i * 78} 414 L ${100 + i * 80} 516`} {...ink} strokeWidth={5} />)}
    <rect x={110} y={620} width={520} height={480} rx={12} fill="#fdf0c6" {...ink} />
    <path d="M 140 650 L 250 650 L 140 790 Z" fill="#fff" opacity={0.6} />
    <g transform="translate(370 860)">{sign}</g>
    <rect x={740} y={640} width={220} height={HORIZON - 640} fill="#8b5a3a" {...ink} />
    <circle cx={770} cy={1000} r={12} fill="#f2c94c" {...ink} strokeWidth={5} />
    <rect x={800} y={570} width={110} height={36} fill="#b9bcc4" {...ink} strokeWidth={6} />
  </g>
);
const Window: React.FC<{ x: number; y: number; w: number; h: number; light: Light; frame: number }> = ({ x, y, w, h, light, frame }) => (
  <g>
    <clipPath id={`win${x}`}><rect x={x} y={y} width={w} height={h} /></clipPath>
    <g clipPath={`url(#win${x})`}><g transform={`translate(${x} ${y - 60}) scale(${w / W})`}><Sky light={light} frame={frame} y1={H} /></g></g>
    <rect x={x} y={y} width={w} height={h} fill="none" {...ink} strokeWidth={14} />
    <path d={`M ${x + w / 2} ${y} L ${x + w / 2} ${y + h} M ${x} ${y + h / 2} L ${x + w} ${y + h / 2}`} {...ink} />
  </g>
);
const Room: React.FC<{ wall: string; floor: string; light: Light }> = ({ wall, floor, light }) => (
  <g>
    <rect width={W} height={HORIZON} fill={LIGHTS[light].wall || wall} />
    <rect y={HORIZON - 40} width={W} height={40} fill="#b98b62" {...ink} />
    <rect y={HORIZON} width={W} height={H - HORIZON} fill={floor} />
    {[...Array(6)].map((_, i) => <path key={i} d={`M ${i * 200 - 40} ${H} L ${i * 220 + 40} ${HORIZON}`} stroke="#000" strokeOpacity={0.06} strokeWidth={8} />)}
  </g>
);

// sign = what the street shop shows in its window: "gift" (default) | "pizza" | "none"
export const Background: React.FC<{ light: Light; place: Place; frame: number; sign?: string }> = ({ light, place, frame, sign = "gift" }) => {
  const L = LIGHTS[light];
  if (place === "street" || place === "park" || place === "field" || place === "water") {
    return <g>
      <Sky light={light} frame={frame} />
      {place === "street"
        ? <Shop wall={light === "golden" ? "#f6c29a" : light === "night" ? "#b8b0c8" : "#fbe3c0"} sign={sign === "pizza" ? <g>
            <circle r={150} fill="#f2b84b" {...ink} /><circle r={120} fill="#f9d77a" {...ink} strokeWidth={5} />
            {[[-50, -50], [40, -70], [-70, 30], [20, 10], [60, 60], [-10, 80]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={20} fill="#d9403b" />)}
          </g> : sign === "none" ? null : <g>
            <rect x={-120} y={-110} width={240} height={180} fill="#e0434b" {...ink} />
            <rect x={-20} y={-110} width={40} height={180} fill="#f7d046" {...ink} />
            <path d="M 0 -110 Q -70 -190 -60 -120 Z M 0 -110 Q 70 -190 60 -120 Z" fill="#f7d046" {...ink} />
          </g>} />
        : place === "park" ? <g>{/* park edge with trees and a hedge */}
            {[150, 520, 900].map((x, i) => <g key={x}><rect x={x - 18} y={HORIZON - 260} width={36} height={260} fill="#8b5a3a" {...ink} /><circle cx={x} cy={HORIZON - 340} r={130 - i * 10} fill="#7cbf6a" {...ink} /></g>)}
            <rect y={HORIZON - 60} width={W} height={60} fill="#a6d48a" {...ink} />
          </g>
        : place === "field" ? <g>{[[120, 1], [480, 0.75], [860, 1.1]].map(([x, s]) => <g key={x} transform={`translate(${x} ${HORIZON}) scale(${s})`}>
            <rect x={-18} y={-240} width={36} height={240} fill="#8b5a3a" {...ink} /><circle cx={0} cy={-320} r={120} fill="#7cbf6a" {...ink} /></g>)}
            <path d={`M 0 ${HORIZON - 90} Q 270 ${HORIZON - 200} 540 ${HORIZON - 100} T 1080 ${HORIZON - 120} L 1080 ${HORIZON} L 0 ${HORIZON} Z`} fill="#a6d48a" {...ink} />
          </g>
        : <g>{/* water: far bank, river, and an iron bridge */}
            <rect y={HORIZON - 140} width={W} height={140} fill="#a6d48a" {...ink} />
            <path d={`M -20 ${HORIZON - 420} Q 540 ${HORIZON - 640} 1100 ${HORIZON - 420}`} fill="none" {...ink} strokeWidth={16} />
            {[...Array(9)].map((_, i) => { const x = 60 + i * 120, yy = HORIZON - 420 - Math.sin((x / W) * Math.PI) * 170; return <path key={i} d={`M ${x} ${yy} L ${x} ${HORIZON - 300}`} {...ink} strokeWidth={6} />; })}
            <rect x={-20} y={HORIZON - 320} width={W + 40} height={40} fill="#8b5a3a" {...ink} />
          </g>}
      <rect y={HORIZON} width={W} height={H - HORIZON} fill={L.ground} {...ink} />
      <rect y={HORIZON + 6} width={W} height={150} fill={L.groundDark} />
      {place === "water" && <g>
        <rect y={HORIZON - 4} width={W} height={150} fill="#5bb4e6" {...ink} />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${(i * 300 + frame * 2) % 1400 - 200} ${HORIZON + 50 + (i % 2) * 50} q 40 -22 80 0 t 80 0`} fill="none" stroke="#e8f6ff" strokeWidth={8} strokeLinecap="round" />)}
      </g>}
    </g>;
  }
  if (place === "bedroom") return <g>
    <Room wall="#cfe4f2" floor="#d8b48a" light={light} />
    <Window x={600} y={340} w={360} h={400} light={light} frame={frame} />
    <rect x={120} y={360} width={240} height={320} fill="#f7d046" {...ink} />
    <path d="M 180 600 L 240 420 L 300 600 Z" fill="#e0434b" {...ink} />
    <circle cx={240} cy={470} r={26} fill="#fff" {...ink} />
    <rect x={-20} y={1120} width={380} height={240} rx={20} fill="#6fa8dc" {...ink} />
    <rect x={-20} y={1060} width={120} height={300} rx={16} fill="#8b5a3a" {...ink} />
    <ellipse cx={210} cy={1120} rx={90} ry={40} fill="#fff" {...ink} />
  </g>;
  if (place === "living") return <g>
    <Room wall="#f6e2b8" floor="#c99e72" light={light} />
    <rect x={380} y={360} width={320} height={240} fill="#fff7e0" {...ink} />
    <circle cx={470} cy={470} r={40} fill="#f7d046" {...ink} /><path d="M 400 580 L 500 480 L 560 540 L 620 470 L 690 580 Z" fill="#7cbf6a" {...ink} />
    <path d="M 880 1300 L 880 760" {...ink} /><path d="M 820 760 L 940 760 L 910 660 L 850 660 Z" fill="#f2a65a" {...ink} />
  </g>;
  if (place === "dining") return <g>
    <Room wall="#fbe3c0" floor="#c99e72" light={light} />
    <Window x={120} y={330} w={300} h={340} light={light} frame={frame} />
    <circle cx={760} cy={480} r={110} fill="#fff" {...ink} /><path d="M 760 480 L 760 410 M 760 480 L 810 500" {...ink} />
  </g>;
  // office
  return <g>
    <Room wall="#d9d4c8" floor="#8f8a80" light={light} />
    <Window x={140} y={300} w={800} h={520} light={light} frame={frame} />
    {[...Array(3)].map((_, i) => <rect key={i} x={170 + i * 260} y={560 - i * 60} width={180} height={260 + i * 60} fill={light === "golden" ? "#b0607a" : "#7f8fa6"} opacity={0.55} />)}
  </g>;
};
