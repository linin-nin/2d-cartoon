import React from "react";
import { INK, STROKE, Look } from "./theme";
import type { Mood } from "./types";
export type { Mood };

const ink = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

// Stick-kid (the plugin's house style): big round head, white eyes with pupils, eyebrows, T-shirt body, thin ink limbs. Origin = between the feet.
export const Character: React.FC<{
  id: string; look: Look; x: number; y: number; frame: number; mood?: Mood; talk?: number; walking?: boolean;
  gaze?: number; shake?: number; armsUp?: boolean; raise?: number;
}> = ({ id, look, x, y, frame, mood = "neutral", talk = 0, walking, gaze = 0, shake = 0, armsUp, raise }) => {
  const L = look;
  const seed = [...id].reduce((h, c) => h + c.charCodeAt(0), 0);
  const t = frame + seed;
  const step = walking ? Math.sin(t * 0.35) : 0;
  const bob = walking ? -Math.abs(step) * 10 : Math.sin(t * 0.07) * 3;
  const blink = (t % 110) < 4 && mood !== "tired";
  const sx = shake ? Math.sin(frame * 2.3) * shake : 0;
  const hx = 0, hy = -620, R = 142; // head centre / radius
  const ex = 54, ey = hy - 8, er = mood === "tired" ? 30 : 36;
  const px = gaze * 10, py = mood === "sad" || mood === "tired" ? 8 : 0;
  // eyebrows: [inner y, outer y] offsets
  const brow: Record<Mood, [number, number]> = {
    happy: [-58, -62], smug: [-50, -64], sad: [-66, -50], angry: [-40, -66], jealous: [-52, -62],
    stern: [-44, -58], tired: [-56, -50], neutral: [-58, -58],
  };
  const [bi, bo] = brow[mood];
  const armSwing = walking ? step * 30 : 0;
  // arm pose: 0 = down, 1 = up; in-between values blend smoothly (Short2D eases it in)
  const r = Math.max(0, Math.min(1, raise ?? (armsUp ? 1 : 0)));
  const fist = r > 0.5 ? Math.sin(t * 0.5) * 6 * r : 0; // angry/joyful little pump when raised
  const mix = (a: number, b: number) => a + (b - a) * r;
  const armPts = (s: number): [number, number][] => [
    [s * 80, -452],
    [s * mix(126 + (s > 0 ? -armSwing : armSwing) * 0.3, 150), mix(-344, -566 + fist)],
    [s * mix(140, 172), mix(-264, -656 + fist)],
  ];
  const arm = (s: number) => armPts(s).map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ");
  // sleeve laid along shoulder->elbow, plus a round shoulder cap, so it turns with the arm
  const sleeve = (s: number) => {
    const [[sx0, sy0], [ex1, ey1]] = armPts(s);
    const len = Math.hypot(ex1 - sx0, ey1 - sy0), dx = (ex1 - sx0) / len, dy = (ey1 - sy0) / len, nx = -dy, ny = dx;
    const L0 = -10, L1 = 66, w0 = 36, w1 = 30;
    const p = (l: number, w: number) => `${sx0 + dx * l + nx * w} ${sy0 + dy * l + ny * w}`;
    return { d: `M ${p(L0, w0)} L ${p(L1, w1)} L ${p(L1, -w1)} L ${p(L0, -w0)} Z`, cx: sx0, cy: sy0, r: w0 };
  };
  const mouth = () => {
    const my = hy + 62;
    if (talk > 0.05) return <ellipse cx={hx} cy={my} rx={24} ry={8 + 20 * talk} fill="#7a2a33" {...ink} />;
    if (mood === "happy") return <path d={`M ${-34} ${my - 8} Q 0 ${my + 34} 34 ${my - 8}`} fill="#fff" {...ink} />;
    if (mood === "smug") return <path d={`M ${-28} ${my} Q 10 ${my + 18} 34 ${my - 12}`} fill="none" {...ink} />;
    if (mood === "sad" || mood === "jealous") return <path d={`M ${-26} ${my + 12} Q 0 ${my - 10} 26 ${my + 12}`} fill="none" {...ink} />;
    if (mood === "angry") return <path d={`M ${-30} ${my + 10} Q 0 ${my - 14} 30 ${my + 10} Z`} fill="#7a2a33" {...ink} />;
    if (mood === "tired") return <path d={`M ${-24} ${my + 6} Q 0 ${my} 24 ${my + 8}`} fill="none" {...ink} />;
    if (mood === "stern") return <path d={`M ${-24} ${my + 4} L 24 ${my + 4}`} fill="none" {...ink} />;
    return <path d={`M ${-22} ${my} Q 0 ${my + 14} 22 ${my}`} fill="none" {...ink} />;
  };
  const hair = () => {
    const c = L.hairColor;
    switch (L.hair) {
      case "tuft": return <path d={`M -146 ${hy - 10} Q -150 ${hy - 160} 0 ${hy - 156} Q 150 ${hy - 160} 146 ${hy - 10} Q 120 ${hy - 70} 70 ${hy - 82} L 50 ${hy - 56} L 20 ${hy - 90} L -20 ${hy - 60} L -50 ${hy - 92} Q -120 ${hy - 80} -146 ${hy - 10} Z M -10 ${hy - 150} Q 10 ${hy - 200} 40 ${hy - 190} Q 20 ${hy - 175} 20 ${hy - 150}`} fill={c} {...ink} />;
      case "cap": case "capBack": {
        const d = L.hair === "cap" ? 1 : -1;
        return <g>
          <path d={`M -148 ${hy - 20} Q -150 ${hy - 170} 0 ${hy - 166} Q 150 ${hy - 170} 148 ${hy - 20} Z`} fill={L.cap} {...ink} />
          <path d={`M ${d * 60} ${hy - 26} L ${d * 230} ${hy - 20} Q ${d * 240} ${hy - 4} ${d * 200} ${hy - 2} L ${d * 60} ${hy - 6} Z`} fill={L.cap} {...ink} />
          <path d={`M -120 ${hy - 40} Q 0 ${hy - 58} 120 ${hy - 40}`} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={10} />
        </g>;
      }
      case "ponytail": return <g>
        <ellipse cx={150} cy={hy + 10} rx={44} ry={92} fill={c} {...ink} transform={`rotate(${-14 + Math.sin(t * 0.08) * 6} 150 ${hy - 60})`} />
        <path d={`M -150 ${hy} Q -160 ${hy - 160} 0 ${hy - 156} Q 160 ${hy - 160} 150 ${hy} Q 100 ${hy - 100} -40 ${hy - 90} Q -120 ${hy - 70} -150 ${hy} Z`} fill={c} {...ink} />
        <circle cx={138} cy={hy - 70} r={16} fill="#f7d046" {...ink} />
      </g>;
      case "bun": return <g>
        <circle cx={0} cy={hy - 170} r={56} fill={c} {...ink} />
        <path d={`M -148 ${hy + 10} Q -156 ${hy - 160} 0 ${hy - 156} Q 156 ${hy - 160} 148 ${hy + 10} Q 120 ${hy - 90} 0 ${hy - 96} Q -120 ${hy - 90} -148 ${hy + 10} Z`} fill={c} {...ink} />
      </g>;
      case "short": return <path d={`M -146 ${hy} Q -152 ${hy - 160} 0 ${hy - 156} Q 152 ${hy - 160} 146 ${hy} Q 128 ${hy - 78} 60 ${hy - 88} Q 0 ${hy - 70} -60 ${hy - 88} Q -128 ${hy - 78} -146 ${hy} Z`} fill={c} {...ink} />;
      case "bald": return <g fill={c} {...ink}>
        <path d={`M -146 ${hy + 10} Q -150 ${hy - 70} -110 ${hy - 90} Q -120 ${hy - 40} -126 ${hy + 20} Z`} />
        <path d={`M 146 ${hy + 10} Q 150 ${hy - 70} 110 ${hy - 90} Q 120 ${hy - 40} 126 ${hy + 20} Z`} />
      </g>;
    }
  };
  const shirtBottom = L.dress ? -200 : -250;
  return (
    <g transform={`translate(${x + sx} ${y}) scale(${L.scale})`}>
      <ellipse cx={0} cy={4} rx={120} ry={18} fill="rgba(60,40,30,.18)" />
      <g transform={`translate(0 ${bob})`}>
        {/* legs + shoes */}
        <path d={`M -40 ${shirtBottom} L ${-46 + step * 26} -12`} fill="none" {...ink} />
        <path d={`M 40 ${shirtBottom} L ${46 - step * 26} -12`} fill="none" {...ink} />
        <ellipse cx={-56 + step * 26} cy={-10} rx={36} ry={15} fill={INK} />
        <ellipse cx={56 - step * 26} cy={-10} rx={36} ry={15} fill={INK} />
        {/* arms first: their tops hide under the shirt, so they come out of the cuffs */}
        {[-1, 1].map((s) => <path key={s} d={arm(s)} fill="none" {...ink} />)}
        {/* shirt = body + both sleeves as ONE silhouette: an ink pass (outline only on the outside),
            then a fill pass on top that erases every inner seam */}
        {(() => {
          const body = `M -86 -470 L 86 -470 L ${L.dress ? 140 : 104} ${shirtBottom} L ${L.dress ? -140 : -104} ${shirtBottom} Z`;
          const sl = [sleeve(-1), sleeve(1)];
          const pass = (fill: string, outline: boolean) => {
            const st = outline ? { stroke: INK, strokeWidth: STROKE * 2, strokeLinejoin: "round" as const } : {};
            return <g fill={fill} {...st}>
              <path d={body} />
              {sl.map((q, i) => <g key={i}><path d={q.d} /><circle cx={q.cx} cy={q.cy} r={q.r} /></g>)}
            </g>;
          };
          return <>{pass(INK, true)}{pass(L.shirt, false)}</>;
        })()}
        {L.stripes && <path d="M -88 -380 L 88 -380 M -92 -320 L 92 -320" stroke={L.stripes} strokeWidth={18} />}
        {L.apron && <path d="M -64 -430 L 64 -430 L 74 -256 L -74 -256 Z" fill={L.apron} {...ink} />}
        {L.tie && <g><path d="M -26 -470 L 0 -446 L 26 -470" fill="#fff" {...ink} /><path d={`M -12 -446 L 12 -446 L ${20 + Math.sin(t * 0.1) * 4} -340 L 0 -316 L ${-20 + Math.sin(t * 0.1) * 4} -340 Z`} fill={L.tie} {...ink} transform="rotate(8 0 -446)" /></g>}
        {/* neck + head */}
        <rect x={-22} y={-500} width={44} height={40} fill={L.skin} {...ink} />
        <circle cx={hx} cy={hy} r={R} fill={L.skin} {...ink} />
        <circle cx={-R + 4} cy={hy + 10} r={22} fill={L.skin} {...ink} />
        <circle cx={R - 4} cy={hy + 10} r={22} fill={L.skin} {...ink} />
        <circle cx={hx} cy={hy} r={R - 5} fill={L.skin} />
        {/* eyes */}
        {[-ex, ex].map((dx) => blink
          ? <path key={dx} d={`M ${dx - 26} ${ey} Q ${dx} ${ey + 12} ${dx + 26} ${ey}`} fill="none" {...ink} />
          : <g key={dx}>
              <ellipse cx={dx} cy={ey} rx={er} ry={mood === "tired" ? 22 : er + 4} fill="#fff" {...ink} />
              <circle cx={dx + px} cy={ey + 4 + py} r={mood === "angry" ? 12 : 15} fill={INK} />
              {mood === "tired" && <path d={`M ${dx - 34} ${ey - 2} L ${dx + 34} ${ey - 2}`} {...ink} />}
            </g>)}
        {mood === "tired" && [-ex, ex].map((dx) => <path key={dx} d={`M ${dx - 28} ${ey + 34} Q ${dx} ${ey + 50} ${dx + 28} ${ey + 34}`} fill="none" stroke="#8a6a8a" strokeWidth={7} strokeLinecap="round" />)}
        {L.glasses && <g fill="none" {...ink}><circle cx={-ex} cy={ey} r={48} /><circle cx={ex} cy={ey} r={48} /><path d={`M -8 ${ey} L 8 ${ey}`} /></g>}
        {/* eyebrows */}
        {[-1, 1].map((s) => <path key={s} d={`M ${s * 22} ${ey + bi} L ${s * 82} ${ey + bo}`} fill="none" {...ink} strokeWidth={STROKE + 3} />)}
        {mood === "happy" || mood === "smug" ? <g fill="#f29a8a" opacity={0.45}><ellipse cx={-92} cy={hy + 40} rx={22} ry={12} /><ellipse cx={92} cy={hy + 40} rx={22} ry={12} /></g> : null}
        {L.moustache && <path d={`M -44 ${hy + 50} Q -20 ${hy + 32} 0 ${hy + 44} Q 20 ${hy + 32} 44 ${hy + 50} Q 20 ${hy + 58} 0 ${hy + 50} Q -20 ${hy + 58} -44 ${hy + 50} Z`} fill={L.hairColor} {...ink} />}
        {mouth()}
        {hair()}
      </g>
    </g>
  );
};
