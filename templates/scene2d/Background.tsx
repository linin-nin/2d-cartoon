import React from "react";
import { INK, STROKE, LIGHTS, Layout, edgeX } from "./theme";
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
// Backgrounds fill the whole frame of either format. Full-width parts (sky, wall, floor, ground, river, bridge, rows of
// trees) are drawn across L.W; the set pieces are drawn in portrait design units and placed with `edgeX` (kept
// against the wall they touch) or centred, inside a group shifted by L.DY. The wide 16:9 frame gets extra set pieces
// on the sides instead of stretched ones. BLEED: drawn past the frame edges so camera pans never show a gap.
const BLEED = 240;

const Cloud: React.FC<{ x: number; y: number; s: number; c: string }> = ({ x, y, s, c }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}>
    <ellipse cx={0} cy={0} rx={110} ry={40} /><ellipse cx={-46} cy={-20} rx={56} ry={40} /><ellipse cx={40} cy={-30} rx={66} ry={48} />
  </g>
);
const Sky: React.FC<{ light: Light; frame: number; w: number; y1: number; top?: number }> = ({ light, frame, w, y1, top = 0 }) => {
  const L = LIGHTS[light];
  const n = Math.max(2, Math.round(w / 540)); // two clouds per 1080 units of width
  const drift = (k: number, sp: number) => ((k + frame * sp) % (w + 500)) - 250;
  return <g>
    <rect x={-BLEED} y={top - BLEED} width={w + 2 * BLEED} height={y1 - top + BLEED} fill={L.sky} />
    {[...Array(n)].map((_, i) => <Cloud key={i} x={drift(80 + i * (w / n) + (i % 2) * 90, i % 2 ? 0.18 : 0.25)} y={top + (i % 2 ? 120 : 190)} s={i % 2 ? 1.2 : 1} c={L.cloud} />)}
  </g>;
};
// one tiled-roof shop front: cream wall, red roof, shop window, brown door (portrait design units, x 30..1050)
const Shop: React.FC<{ wall: string; roof?: string; door?: string; horizon: number; sign?: React.ReactNode; flip?: boolean }> = ({ wall, roof = "#d9403b", door = "#8b5a3a", horizon, sign, flip }) => (
  <g transform={flip ? "translate(1080 0) scale(-1 1)" : undefined}>
    <rect x={50} y={520} width={980} height={horizon - 520} fill={wall} {...ink} />
    <path d={`M 30 520 L 60 410 L 1020 410 L 1050 520 Z`} fill={roof} {...ink} />
    {[...Array(12)].map((_, i) => <path key={i} d={`M ${110 + i * 78} 414 L ${100 + i * 80} 516`} {...ink} strokeWidth={5} />)}
    <rect x={110} y={620} width={520} height={480} rx={12} fill="#fdf0c6" {...ink} />
    <path d="M 140 650 L 250 650 L 140 790 Z" fill="#fff" opacity={0.6} />
    {/* the sign is un-flipped so it never reads mirrored */}
    <g transform={`translate(370 860)${flip ? " scale(-1 1)" : ""}`}>{sign}</g>
    <rect x={740} y={640} width={220} height={horizon - 640} fill={door} {...ink} />
    <circle cx={770} cy={1000} r={12} fill="#f2c94c" {...ink} strokeWidth={5} />
    <rect x={800} y={570} width={110} height={36} fill="#b9bcc4" {...ink} strokeWidth={6} />
  </g>
);
const Window: React.FC<{ x: number; y: number; w: number; h: number; light: Light; frame: number }> = ({ x, y, w, h, light, frame }) => (
  <g>
    <clipPath id={`win${Math.round(x)}_${Math.round(y)}`}><rect x={x} y={y} width={w} height={h} /></clipPath>
    <g clipPath={`url(#win${Math.round(x)}_${Math.round(y)})`}><g transform={`translate(${x} ${y - 60}) scale(${w / 1080})`}><Sky light={light} frame={frame} w={1080} y1={1920} /></g></g>
    <rect x={x} y={y} width={w} height={h} fill="none" {...ink} strokeWidth={14} />
    <path d={`M ${x + w / 2} ${y} L ${x + w / 2} ${y + h} M ${x} ${y + h / 2} L ${x + w} ${y + h / 2}`} {...ink} />
  </g>
);
const Room: React.FC<{ wall: string; floor: string; light: Light; Lay: Layout }> = ({ wall, floor, light, Lay }) => {
  const { W, H, HORIZON } = Lay, n = Math.ceil(W / 180) + 2;
  return <g>
    <rect x={-BLEED} y={-BLEED} width={W + 2 * BLEED} height={HORIZON + BLEED} fill={light === "golden" ? "#f3c9a0" : wall} />
    <rect x={-BLEED} y={HORIZON - 40} width={W + 2 * BLEED} height={40} fill="#b98b62" {...ink} />
    <rect x={-BLEED} y={HORIZON} width={W + 2 * BLEED} height={H - HORIZON + BLEED} fill={floor} />
    {[...Array(n)].map((_, i) => <path key={i} d={`M ${i * 200 - 240} ${H} L ${i * 220 - 160} ${HORIZON}`} stroke="#000" strokeOpacity={0.06} strokeWidth={8} />)}
  </g>;
};
// small wide-frame dressing (portrait design units, origin = floor point under the item)
const Plant: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M -60 -150 L 60 -150 L 44 0 L -44 0 Z" fill="#d9774a" {...ink} />
    {[-50, 0, 50].map((dx, i) => <ellipse key={i} cx={dx} cy={-250 + Math.abs(dx) * 0.6} rx={46} ry={96} fill="#7cbf6a" {...ink} transform={`rotate(${dx * 0.4} ${dx} -160)`} />)}
  </g>
);
const Shelf: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-150} y={0} width={300} height={24} fill="#8b5a3a" {...ink} />
    {["#e0434b", "#3f86c9", "#f7d046", "#6dbb8a", "#9a7ac9"].map((c, i) => <rect key={c} x={-130 + i * 48} y={-(110 + (i % 2) * 24)} width={40} height={110 + (i % 2) * 24} fill={c} {...ink} strokeWidth={6} />)}
  </g>
);
const Frame: React.FC<{ x: number; y: number; c?: string }> = ({ x, y, c = "#f7d046" }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-110} y={-80} width={220} height={160} fill="#fff7e0" {...ink} />
    <circle cx={-40} cy={-20} r={26} fill={c} {...ink} strokeWidth={6} /><path d="M -90 60 L -20 0 L 20 30 L 60 -10 L 90 60 Z" fill="#7cbf6a" {...ink} strokeWidth={6} />
  </g>
);
const Tree: React.FC<{ x: number; y: number; s?: number; r?: number }> = ({ x, y, s = 1, r = 120 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-18} y={-240} width={36} height={240} fill="#8b5a3a" {...ink} /><circle cx={0} cy={-320} r={r} fill="#7cbf6a" {...ink} />
  </g>
);
// evenly spread x positions across the frame (n ~ one per `every` units), first and last inset from the edges
const spread = (W: number, every: number) => { const n = Math.max(3, Math.round(W / every)); return [...Array(n)].map((_, i) => (i + 0.4) * (W / n)); };

// sign = what the street shop shows in its window: "gift" (default) | "pizza" | "none"
export const Background: React.FC<{ light: Light; place: Place; frame: number; sign?: string; Lay: Layout }> = ({ light, place, frame, sign = "gift", Lay }) => {
  const L = LIGHTS[light];
  const { W, H, HORIZON, DY } = Lay, wide = Lay.format === "landscape";
  const CX = W / 2 - 540; // shift that centres a portrait-width set piece
  const P = (x: number, children: React.ReactNode, key?: string) => <g key={key} transform={`translate(${x} ${DY})`}>{children}</g>;
  const HZ = HORIZON - DY; // horizon in portrait design units (always 1340)
  if (place === "street" || place === "park" || place === "field" || place === "water") {
    return <g>
      <Sky light={light} frame={frame} w={W} y1={HORIZON} />
      {place === "street"
        ? <g>
            {/* the main shop is centred; the wide frame gets neighbours on both sides (different roofs, no sign) */}
            {wide && P(CX - 1060, <Shop wall={light === "golden" ? "#f3b98e" : "#f6dcc8"} roof="#3f86c9" door="#6b4a34" horizon={HZ} flip />, "l")}
            {wide && P(CX + 1060, <Shop wall={light === "golden" ? "#f0c79c" : "#e9efd6"} roof="#4f9a6a" door="#a0714f" horizon={HZ} />, "r")}
            {P(CX, <Shop wall={light === "golden" ? "#f6c29a" : "#fbe3c0"} horizon={HZ} sign={sign === "pizza" ? <g>
              <circle r={150} fill="#f2b84b" {...ink} /><circle r={120} fill="#f9d77a" {...ink} strokeWidth={5} />
              {[[-50, -50], [40, -70], [-70, 30], [20, 10], [60, 60], [-10, 80]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={20} fill="#d9403b" />)}
            </g> : sign === "none" ? null : <g>
              <rect x={-120} y={-110} width={240} height={180} fill="#e0434b" {...ink} />
              <rect x={-20} y={-110} width={40} height={180} fill="#f7d046" {...ink} />
              <path d="M 0 -110 Q -70 -190 -60 -120 Z M 0 -110 Q 70 -190 60 -120 Z" fill="#f7d046" {...ink} />
            </g>} />)}
          </g>
        : place === "park" ? <g>{/* park edge with trees and a hedge */}
            {spread(W, 370).map((x, i) => <Tree key={i} x={x} y={HORIZON} r={130 - (i % 3) * 10} />)}
            <rect x={-BLEED} y={HORIZON - 60} width={W + 2 * BLEED} height={60} fill="#a6d48a" {...ink} />
          </g>
        : place === "field" ? <g>{spread(W, 370).map((x, i) => <Tree key={i} x={x} y={HORIZON} s={[1, 0.75, 1.1][i % 3]} />)}
            <path d={`M ${-BLEED} ${HORIZON - 90} ${[...Array(Math.ceil((W + 2 * BLEED) / 540))].map((_, i) => `Q ${-BLEED + i * 540 + 270} ${HORIZON - (i % 2 ? 80 : 200)} ${-BLEED + (i + 1) * 540} ${HORIZON - 100 - (i % 2) * 20}`).join(" ")} L ${W + BLEED} ${HORIZON} L ${-BLEED} ${HORIZON} Z`} fill="#a6d48a" {...ink} />
          </g>
        : <g>{/* water: far bank, river, and an iron bridge spanning the frame */}
            <rect x={-BLEED} y={HORIZON - 140} width={W + 2 * BLEED} height={140} fill="#a6d48a" {...ink} />
            <path d={`M -20 ${HORIZON - 420} Q ${W / 2} ${HORIZON - 640} ${W + 20} ${HORIZON - 420}`} fill="none" {...ink} strokeWidth={16} />
            {spread(W, 120).map((x, i) => { const yy = HORIZON - 420 - Math.sin((x / W) * Math.PI) * 170; return <path key={i} d={`M ${x} ${yy} L ${x} ${HORIZON - 300}`} {...ink} strokeWidth={6} />; })}
            <rect x={-BLEED} y={HORIZON - 320} width={W + 2 * BLEED} height={40} fill="#8b5a3a" {...ink} />
          </g>}
      <rect x={-BLEED} y={HORIZON} width={W + 2 * BLEED} height={H - HORIZON + BLEED} fill={L.ground} {...ink} />
      <rect x={-BLEED} y={HORIZON + 6} width={W + 2 * BLEED} height={150} fill={L.groundDark} />
      {place === "water" && <g>
        <rect x={-BLEED} y={HORIZON - 4} width={W + 2 * BLEED} height={150} fill="#5bb4e6" {...ink} />
        {[...Array(Math.ceil(W / 270))].map((_, i) => <path key={i} d={`M ${(i * 300 + frame * 2) % (W + 320) - 200} ${HORIZON + 50 + (i % 2) * 50} q 40 -22 80 0 t 80 0`} fill="none" stroke="#e8f6ff" strokeWidth={8} strokeLinecap="round" />)}
      </g>}
    </g>;
  }
  if (place === "bedroom") return <g>
    <Room wall="#cfe4f2" floor="#d8b48a" light={light} Lay={Lay} />
    {P(0, <>
      <Window x={edgeX(Lay, 600, 360)} y={340} w={360} h={400} light={light} frame={frame} />
      <g transform={`translate(${edgeX(Lay, 120, 240) - 120} 0)`}>
        <rect x={120} y={360} width={240} height={320} fill="#f7d046" {...ink} />
        <path d="M 180 600 L 240 420 L 300 600 Z" fill="#e0434b" {...ink} />
        <circle cx={240} cy={470} r={26} fill="#fff" {...ink} />
      </g>
      <rect x={-20} y={1120} width={380} height={240} rx={20} fill="#6fa8dc" {...ink} />
      <rect x={-20} y={1060} width={120} height={300} rx={16} fill="#8b5a3a" {...ink} />
      <ellipse cx={210} cy={1120} rx={90} ry={40} fill="#fff" {...ink} />
      {wide && <><Shelf x={W / 2 - 280} y={560} /><Frame x={W / 2 + 260} y={500} c="#f28ab2" />
        <rect x={W - 420} y={1000} width={260} height={340} rx={10} fill="#f2a65a" {...ink} />
        <path d={`M ${W - 290} 1000 L ${W - 290} 1340 M ${W - 410} 1170 L ${W - 170} 1170`} {...ink} strokeWidth={6} /></>}
    </>)}
  </g>;
  if (place === "living") return <g>
    <Room wall="#f6e2b8" floor="#c99e72" light={light} Lay={Lay} />
    {P(0, <>
      <g transform={`translate(${CX} 0)`}>
        <rect x={380} y={360} width={320} height={240} fill="#fff7e0" {...ink} />
        <circle cx={470} cy={470} r={40} fill="#f7d046" {...ink} /><path d="M 400 580 L 500 480 L 560 540 L 620 470 L 690 580 Z" fill="#7cbf6a" {...ink} />
      </g>
      <g transform={`translate(${edgeX(Lay, 880) - 880} 0)`}>
        <path d="M 880 1300 L 880 760" {...ink} /><path d="M 820 760 L 940 760 L 910 660 L 850 660 Z" fill="#f2a65a" {...ink} />
      </g>
      {wide && <><Window x={150} y={330} w={380} h={420} light={light} frame={frame} /><Plant x={330} y={1330} /><Shelf x={W - 560} y={560} /></>}
    </>)}
  </g>;
  if (place === "dining") return <g>
    <Room wall="#fbe3c0" floor="#c99e72" light={light} Lay={Lay} />
    {P(0, <>
      <Window x={edgeX(Lay, 120, 300)} y={330} w={300} h={340} light={light} frame={frame} />
      <g transform={`translate(${CX} 0)`}><circle cx={760} cy={480} r={110} fill="#fff" {...ink} /><path d="M 760 480 L 760 410 M 760 480 L 810 500" {...ink} /></g>
      {wide && <>{/* cupboard on the right wall, a second window */}
        <Window x={W - 420} y={330} w={300} h={340} light={light} frame={frame} />
        <rect x={W / 2 - 900} y={760} width={300} height={580} rx={10} fill="#d7a26b" {...ink} />
        <path d={`M ${W / 2 - 750} 760 L ${W / 2 - 750} 1340 M ${W / 2 - 900} 1000 L ${W / 2 - 600} 1000`} {...ink} strokeWidth={6} />
        {[0, 1, 2].map((i) => <circle key={i} cx={W / 2 - 860 + i * 80} cy={960} r={24} fill="#fff" {...ink} strokeWidth={5} />)}</>}
    </>)}
  </g>;
  // office: one wide sunset window centred; the 16:9 frame gets one more on each side
  const win = (x: number, key: string) => <g key={key}>
    <Window x={x} y={300} w={800} h={520} light={light} frame={frame} />
    {[...Array(3)].map((_, i) => <rect key={i} x={x + 30 + i * 260} y={560 - i * 60} width={180} height={260 + i * 60} fill={light === "golden" ? "#b0607a" : "#7f8fa6"} opacity={0.55} />)}
  </g>;
  return <g>
    <Room wall="#d9d4c8" floor="#8f8a80" light={light} Lay={Lay} />
    {P(0, <>
      {win(CX + 140, "c")}
      {wide && <>{win(CX + 140 - 1000, "l")}{win(CX + 140 + 1000, "r")}</>}
    </>)}
  </g>;
};
