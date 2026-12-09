import React from "react";
import { INK, STROKE, Look } from "./theme";
import type { Gesture, Mood } from "./types";
export type { Gesture, Mood };

const ink = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
type Pt = [number, number];
export interface ArmPose { e: Pt; h: Pt } // elbow + hand, for the right-hand arm (the left one is mirrored)
const SHOULDER: Pt = [80, -452];

// Arm pose library (right arm, x > 0 is outwards). `t` animates the living poses (wave, talk, cheer).
export const armPose = (g: Gesture, t: number): ArmPose => {
  switch (g) {
    case "up": return { e: [150, -566], h: [172, -656] };
    case "cheer": { const p = Math.sin(t * 0.5) * 8; return { e: [150, -566 + p], h: [172, -656 + p] }; }
    case "wave": { const a = 0.3 + 0.42 * Math.sin(t * 0.42), e: Pt = [170, -540]; return { e, h: [e[0] + Math.sin(a) * 100, e[1] - Math.cos(a) * 100] }; }
    case "point": return { e: [196, -470], h: [298, -490] };
    case "reach": return { e: [196, -440], h: [296, -420] };
    case "talk": { const b = Math.sin(t * 0.27), c = Math.sin(t * 0.17 + 1); return { e: [160 + c * 6, -372 + b * 6], h: [238 + c * 14, -440 + b * 26] }; }
    case "open": { const b = Math.sin(t * 0.3) * 8; return { e: [176, -400 + b * 0.5], h: [262, -458 + b] }; }
    case "shrug": return { e: [150, -392], h: [236, -452] };
    case "hips": return { e: [176, -380], h: [110, -310] };
    default: return { e: [126, -344], h: [140, -264] };
  }
};
export const mixPose = (a: ArmPose, b: ArmPose, k: number): ArmPose => {
  const m = (p: Pt, q: Pt): Pt => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  return { e: m(a.e, b.e), h: m(a.h, b.h) };
};

// Stick-kid (the plugin's house style): big round head, white eyes with pupils, eyebrows, T-shirt body, thin ink limbs. Origin = between the feet.
// Motion inputs (all optional, Short2D drives them): arms = [left, right] poses; lean = body tilt in degrees;
// tilt = head tilt; nod 0..1 dips the head; hop = px off the ground; take 0..1 = little pop when the mood changes;
// shrug 0..1 lifts the shoulders; brow = eyebrow lift in px; gazeY = pupils up (-) / down (+).
export const Character: React.FC<{
  id: string; look: Look; x: number; y: number; frame: number; mood?: Mood; talk?: number; walking?: boolean;
  gaze?: number; gazeY?: number; shake?: number; armsUp?: boolean; raise?: number;
  arms?: [ArmPose, ArmPose]; lean?: number; tilt?: number; nod?: number; hop?: number; take?: number; shrug?: number; brow?: number;
}> = ({ id, look, x, y, frame, mood = "neutral", talk = 0, walking, gaze = 0, gazeY = 0, shake = 0, armsUp, raise,
        arms, lean = 0, tilt = 0, nod = 0, hop = 0, take = 0, shrug = 0, brow = 0 }) => {
  const L = look;
  const seed = [...id].reduce((h, c) => h + c.charCodeAt(0), 0);
  const t = frame + seed;
  const step = walking ? Math.sin(t * 0.35) : 0;
  const laughing = mood === "laugh";
  const bob = walking ? -Math.abs(step) * 10 : laughing ? -Math.abs(Math.sin(t * 0.55)) * 10 : Math.sin(t * 0.07) * 3;
  // natural blinking: one blink per ~3-5 s at an uneven rhythm, sometimes a double blink
  const cyc = Math.floor(t / 128), off = (cyc * 53 + seed * 7) % 96, ph = t % 128;
  const blink = mood !== "tired" && !laughing && (ph >= off && ph < off + 4 || (cyc % 3 === 1 && ph >= off + 8 && ph < off + 11));
  const sx = shake ? Math.sin(frame * 2.3) * shake : 0;
  const breathe = 1 + Math.sin(t * 0.09) * 0.012; // chest rises and falls
  const sway = walking ? 0 : Math.sin(t * 0.031 + seed) * 1.2; // slow weight shift, degrees
  const hx = 0, hy = -620, R = 142; // head centre / radius
  const fx = gaze * 12; // face turns a little towards where it looks
  const ex = 54, ey = hy - 8;
  const er = mood === "tired" ? 30 : mood === "surprised" ? 42 : 36;
  const px = gaze * 10, py = (mood === "sad" || mood === "tired" ? 8 : 0) + gazeY;
  // eyebrows: [inner y, outer y] offsets
  const browT: Record<Mood, [number, number]> = {
    happy: [-58, -62], smug: [-50, -64], sad: [-66, -50], angry: [-40, -66], jealous: [-52, -62],
    stern: [-44, -58], tired: [-56, -50], neutral: [-58, -58], surprised: [-80, -80], excited: [-70, -72],
    worried: [-72, -52], laugh: [-62, -66],
  };
  const [bi, bo] = browT[mood];
  const armSwing = walking ? step * 30 : 0;
  // arm pose: explicit `arms` from Short2D, else the old raise 0..1 blend (kept for older scenes)
  const r = Math.max(0, Math.min(1, raise ?? (armsUp ? 1 : 0)));
  const fallback = (s: number): ArmPose => {
    const down = armPose("down", t), sw = (s > 0 ? -armSwing : armSwing) * 0.3;
    return mixPose({ e: [down.e[0] + sw, down.e[1]], h: down.h }, armPose(r > 0.5 ? "cheer" : "up", t), r);
  };
  const shY = -shrug * 22;
  const armPts = (s: number): Pt[] => {
    const p = arms ? arms[s < 0 ? 0 : 1] : fallback(s);
    const sw = arms && walking ? (s > 0 ? -armSwing : armSwing) * 0.3 : 0;
    return [[s * SHOULDER[0], SHOULDER[1] + shY], [s * (p.e[0] + sw), p.e[1]], [s * p.h[0], p.h[1]]];
  };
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
    if (talk > 0.05) {
      const w = 22 + Math.sin(t * 0.9) * 4;
      if (mood === "happy" || mood === "excited" || mood === "laugh" || mood === "smug")
        return <path d={`M ${-w - 12} ${my - 8} Q 0 ${my + 16 + 26 * talk} ${w + 12} ${my - 8} Z`} fill="#7a2a33" {...ink} />;
      if (mood === "angry")
        return <g><path d={`M ${-w - 10} ${my - 4} L ${w + 10} ${my - 4} L ${w} ${my + 12 + 20 * talk} L ${-w} ${my + 12 + 20 * talk} Z`} fill="#7a2a33" {...ink} />
          <path d={`M ${-w - 6} ${my + 4} L ${w + 6} ${my + 4}`} stroke="#fff" strokeWidth={8} /></g>;
      return <ellipse cx={hx} cy={my} rx={w} ry={8 + 20 * talk} fill="#7a2a33" {...ink} />;
    }
    if (mood === "happy") return <path d={`M ${-34} ${my - 8} Q 0 ${my + 34} 34 ${my - 8}`} fill="#fff" {...ink} />;
    if (mood === "excited" || mood === "laugh") {
      const o = laughing ? 10 + Math.abs(Math.sin(t * 0.55)) * 14 : 0;
      return <path d={`M ${-40} ${my - 10} Q 0 ${my + 44 + o} 40 ${my - 10} Z`} fill="#7a2a33" {...ink} />;
    }
    if (mood === "surprised") return <ellipse cx={hx} cy={my + 6} rx={18} ry={24} fill="#7a2a33" {...ink} />;
    if (mood === "worried") return <path d={`M ${-30} ${my + 8} Q -15 ${my - 4} 0 ${my + 8} Q 15 ${my + 20} 30 ${my + 6}`} fill="none" {...ink} />;
    if (mood === "smug") return <path d={`M ${-28} ${my} Q 10 ${my + 18} 34 ${my - 12}`} fill="none" {...ink} />;
    if (mood === "sad" || mood === "jealous") return <path d={`M ${-26} ${my + 12} Q 0 ${my - 10} 26 ${my + 12}`} fill="none" {...ink} />;
    if (mood === "angry") return <path d={`M ${-30} ${my + 10} Q 0 ${my - 14} 30 ${my + 10} Z`} fill="#7a2a33" {...ink} />;
    if (mood === "tired") return <path d={`M ${-24} ${my + 6} Q 0 ${my} 24 ${my + 8}`} fill="none" {...ink} />;
    if (mood === "stern") return <path d={`M ${-24} ${my + 4} L 24 ${my + 4}`} fill="none" {...ink} />;
    return <path d={`M ${-22} ${my} Q 0 ${my + 14} 22 ${my}`} fill="none" {...ink} />;
  };
  // small mood marks beside the head, drawn in the same ink style
  const marks = () => {
    const side = gaze >= 0 ? -1 : 1; // on the side away from where it looks
    if (mood === "angry") {
      const p = 0.5 + 0.5 * Math.sin(t * 0.4);
      return <g transform={`translate(${side * 104} ${hy - 110}) scale(${0.8 + 0.25 * p})`} fill="none" stroke="#e0434b" strokeWidth={10} strokeLinecap="round">
        <path d="M -24 -8 Q -10 -10 -8 -24 M 24 -8 Q 10 -10 8 -24 M -24 8 Q -10 10 -8 24 M 24 8 Q 10 10 8 24" />
      </g>;
    }
    if (mood === "worried" || mood === "jealous") {
      const d = (t % 50) / 50;
      return <path transform={`translate(${side * 122} ${hy - 60 + d * 26})`} d="M 0 -26 Q 18 4 0 14 Q -18 4 0 -26 Z" fill="#9fd8e8" opacity={1 - d * 0.6} {...ink} strokeWidth={6} />;
    }
    if (mood === "sad") {
      const d = (t % 60) / 60;
      return <path transform={`translate(${-ex + fx - 20} ${ey + 46 + d * 60})`} d="M 0 -16 Q 12 2 0 10 Q -12 2 0 -16 Z" fill="#9fd8e8" opacity={1 - d} {...ink} strokeWidth={5} />;
    }
    if (mood === "surprised") return <g {...ink} strokeWidth={8} fill="none">
      {[-34, 0, 34].map((a) => <path key={a} transform={`translate(${side * 60} ${hy - 150}) rotate(${a + side * 30})`} d={`M 0 ${-38 - 4 * Math.sin(t * 0.6)} L 0 -70`} />)}
    </g>;
    if (mood === "excited") {
      const s = 0.7 + 0.3 * Math.abs(Math.sin(t * 0.25));
      return <path transform={`translate(${side * 150} ${hy - 120}) scale(${s})`} d="M 0 -26 L 7 -7 L 26 0 L 7 7 L 0 26 L -7 7 L -26 0 L -7 -7 Z" fill="#f7d046" {...ink} strokeWidth={6} />;
    }
    if (mood === "tired" && Math.floor(t / 40) % 2 === 0) return <text x={side * 160} y={hy - 120 - (t % 40)} fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight={800} fontSize={46} fill={INK} textAnchor="middle" opacity={1 - (t % 40) / 40}>z</text>;
    return null;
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
        <ellipse cx={150} cy={hy + 10} rx={44} ry={92} fill={c} {...ink} transform={`rotate(${-14 + Math.sin(t * 0.08) * 6 + (hop ? 10 : 0) + tilt * -1.5} 150 ${hy - 60})`} />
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
  const headDy = nod * 16 + shrug * 10 - (talk > 0.05 ? talk * 4 : 0);
  const headS = 1 + take * 0.05;
  const smile = mood === "happy" || mood === "smug" || mood === "excited" || mood === "laugh";
  // squash on landing / stretch in the air
  const air = Math.min(1, hop / 40);
  const sy = breathe * (1 + air * 0.04);
  return (
    <g transform={`translate(${x + sx} ${y - hop})`}>
      <ellipse cx={0} cy={4 + hop} rx={120 * L.scale * (1 - air * 0.3)} ry={18 * L.scale} fill="rgba(60,40,30,.18)" />
      <g transform={`scale(${L.scale}) rotate(${lean + sway}) scale(${1 / Math.sqrt(sy)} ${sy})`}>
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
          const body = `M -86 ${-470 + shY * 0.5} L 86 ${-470 + shY * 0.5} L ${L.dress ? 140 : 104} ${shirtBottom} L ${L.dress ? -140 : -104} ${shirtBottom} Z`;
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
        {/* neck + head (the head tilts, nods and pops on its own pivot at the neck) */}
        <rect x={-22} y={-500} width={44} height={40} fill={L.skin} {...ink} />
        <g transform={`translate(0 ${headDy}) rotate(${tilt} 0 -480) translate(0 -480) scale(${headS}) translate(0 480)`}>
          <circle cx={hx} cy={hy} r={R} fill={L.skin} {...ink} />
          <circle cx={-R + 4} cy={hy + 10} r={22} fill={L.skin} {...ink} />
          <circle cx={R - 4} cy={hy + 10} r={22} fill={L.skin} {...ink} />
          <circle cx={hx} cy={hy} r={R - 5} fill={L.skin} />
          <g transform={`translate(${fx} 0)`}>
            {/* eyes */}
            {[-ex, ex].map((dx) => blink
              ? <path key={dx} d={`M ${dx - 26} ${ey} Q ${dx} ${ey + 12} ${dx + 26} ${ey}`} fill="none" {...ink} />
              : laughing
                ? <path key={dx} d={`M ${dx - 28} ${ey + 8} Q ${dx} ${ey - 22} ${dx + 28} ${ey + 8}`} fill="none" {...ink} />
                : <g key={dx}>
                  <ellipse cx={dx} cy={ey} rx={er} ry={mood === "tired" ? 22 : er + 4} fill="#fff" {...ink} />
                  <circle cx={dx + px} cy={ey + 4 + py} r={mood === "angry" ? 12 : mood === "surprised" ? 11 : 15} fill={INK} />
                  {mood === "excited" && <circle cx={dx + px + 5} cy={ey - 2 + py} r={5} fill="#fff" />}
                  {mood === "tired" && <path d={`M ${dx - 34} ${ey - 2} L ${dx + 34} ${ey - 2}`} {...ink} />}
                </g>)}
            {mood === "tired" && [-ex, ex].map((dx) => <path key={dx} d={`M ${dx - 28} ${ey + 34} Q ${dx} ${ey + 50} ${dx + 28} ${ey + 34}`} fill="none" stroke="#8a6a8a" strokeWidth={7} strokeLinecap="round" />)}
            {L.glasses && <g fill="none" {...ink}><circle cx={-ex} cy={ey} r={48} /><circle cx={ex} cy={ey} r={48} /><path d={`M -8 ${ey} L 8 ${ey}`} /></g>}
            {/* eyebrows */}
            {[-1, 1].map((s) => <path key={s} d={`M ${s * 22} ${ey + bi - brow} L ${s * 82} ${ey + bo - brow * 1.2}`} fill="none" {...ink} strokeWidth={STROKE + 3} />)}
            {smile || mood === "surprised" ? <g fill="#f29a8a" opacity={mood === "surprised" ? 0.3 : 0.45}><ellipse cx={-92} cy={hy + 40} rx={22} ry={12} /><ellipse cx={92} cy={hy + 40} rx={22} ry={12} /></g> : null}
            {L.moustache && <path d={`M -44 ${hy + 50} Q -20 ${hy + 32} 0 ${hy + 44} Q 20 ${hy + 32} 44 ${hy + 50} Q 20 ${hy + 58} 0 ${hy + 50} Q -20 ${hy + 58} -44 ${hy + 50} Z`} fill={L.hairColor} {...ink} />}
            {mouth()}
          </g>
          {hair()}
          {marks()}
        </g>
      </g>
      </g>
    </g>
  );
};
