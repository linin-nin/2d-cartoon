import React from "react";
import { INK, STROKE, Layout } from "./theme";

// Dialogue bubble, drawn in FRAME space (outside the camera zoom) so it is never scaled out of the picture.
// (hx, hy) = top of the speaker's head on screen, r = head radius on screen. The bubble goes above the head when it
// fits, otherwise beside it (towards the frame centre), and is always clamped inside the safe margin. The width and
// text size come from the layout, so portrait gets narrow, taller bubbles and landscape wide, shorter ones.
const wrap = (text: string, maxChars: number) => {
  const out: string[] = [];
  let cur = "";
  for (const w of text.split(/\s+/).filter(Boolean)) {
    if (cur && (cur + " " + w).length > maxChars) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
  }
  if (cur) out.push(cur);
  return out;
};

// wrapped lines and box size of a bubble at a given max width (Short2D also uses it to keep headroom for the bubble)
export const bubbleBox = (L: Layout, text: string, maxW = L.bubbleW) => {
  const fs = L.font, cw = fs * 0.54, pad = fs * 0.7, lh = fs * 1.22;
  let lines = wrap(text, Math.max(8, Math.floor((maxW - 2 * pad) / cw)));
  const maxLines = L.format === "portrait" ? 6 : 4;
  if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…"; }
  const bw = Math.min(maxW, Math.max(...lines.map((l) => l.length)) * cw + 2 * pad);
  const bh = lines.length * lh + 2 * pad - (lh - fs);
  return { lines, bw, bh, fs, pad, lh, tail: fs * 0.9 };
};
// vertical room a bubble needs above the head top (incl. tail and safe margin)
export const bubbleRoom = (L: Layout, text: string) => bubbleBox(L, text).bh + L.font * 0.9 + 18 + L.margin;

export const Bubble: React.FC<{ L: Layout; text: string; hx: number; hy: number; r: number; pop: number }> = ({ L, text, hx, hy, r, pop }) => {
  const m = L.margin;
  let { lines, bw, bh, fs, pad, lh } = bubbleBox(L, text);
  const tail = fs * 0.9;
  const clampX = (x: number) => Math.min(L.W - m - bw, Math.max(m, x));
  // 1) above the head
  let x = clampX(hx - bw / 2), y = hy - tail - 18 - bh, side = 0;
  // 2) not enough headroom: beside the head, on the side facing the frame centre
  if (y < m) {
    side = hx < L.W / 2 ? 1 : -1;
    // re-wrap to the room on that side so the bubble never covers the face
    const room = side > 0 ? L.W - m - (hx + r + tail + 18) : hx - r - tail - 18 - m;
    if (room < bw) ({ lines, bw, bh } = bubbleBox(L, text, Math.max(room, L.font * 6)));
    x = side > 0 ? hx + r + tail + 18 : hx - r - tail - 18 - bw;
    x = clampX(x);
    y = Math.min(L.H - m - bh, Math.max(m, hy + r * 0.4 - bh / 2));
  }
  // tail: from the bubble edge nearest the head towards the head
  const tx = side === 0 ? Math.min(x + bw - 40, Math.max(x + 40, hx)) : side > 0 ? x : x + bw;
  const ty = side === 0 ? y + bh : Math.min(y + bh - 40, Math.max(y + 40, hy + r * 0.4));
  const tipX = side === 0 ? tx + (hx - tx) * 0.5 : tx - side * tail, tipY = side === 0 ? y + bh + tail : ty + 10;
  const base = side === 0 ? `M ${tx - 26} ${ty - 2} L ${tipX} ${tipY} L ${tx + 26} ${ty - 2}` : `M ${tx + side * 2} ${ty - 24} L ${tipX} ${tipY} L ${tx + side * 2} ${ty + 24}`;
  const s = Math.max(0, pop);
  const ox = side === 0 ? tx : tx, oy = side === 0 ? y + bh : ty;
  return (
    <g transform={`translate(${ox} ${oy}) scale(${s}) translate(${-ox} ${-oy})`} opacity={Math.min(1, s * 1.5)}>
      <rect x={x} y={y} width={bw} height={bh} rx={Math.min(48, bh / 2)} fill="#fff" stroke={INK} strokeWidth={STROKE} />
      <path d={base} fill="#fff" stroke={INK} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* hide the bubble outline where the tail joins it */}
      <path d={base} fill="#fff" stroke="none" transform={side === 0 ? "translate(0 -6)" : `translate(${side * 6} 0)`} />
      {lines.map((l, i) => (
        <text key={i} x={x + bw / 2} y={y + pad + fs * 0.8 + i * lh} textAnchor="middle" fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight={800} fontSize={fs} fill={INK}>{l}</text>
      ))}
    </g>
  );
};
