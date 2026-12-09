import React from "react";
import { INK, W } from "./theme";

// Speech bubbles, drawn in SCREEN space (outside the camera zoom) so the text keeps one size and never
// gets cropped. Short2D gives each bubble an anchor (the top of the speaker's head on screen) and a list
// of obstacles (every head and tall prop); layoutBubbles() puts each bubble above its speaker without
// covering any of them or another bubble, and the tail always points down at the right head.
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface BubbleReq {
  key: string; text: string; ax: number; ay: number; // anchor = tail tip (just above the speaker's head)
  shout?: boolean; shown: number; // words revealed so far (fractional = fading in)
  pop: number; // 0..1+ scale-in (grows out of the tail)
  fade?: number; // 0..1 opacity (fade-out)
}
export interface Placed extends BubbleReq { box: Box; lines: string[][]; fs: number }

const FONT = "Arial Rounded MT Bold, Arial, Helvetica, sans-serif";
const MARGIN_X = 36, TOP = 110, GAP = 44, PAD_X = 38, PAD_Y = 28, MAX_W = 700;
// glyph width estimate (bold rounded sans), in em
const cw = (c: string) => /[il.,'!|:;]/.test(c) ? 0.3 : /[mwMW]/.test(c) ? 0.88 : /[A-Z0-9?]/.test(c) ? 0.7 : c === " " ? 0.3 : 0.58;
const textW = (s: string, fs: number) => [...s].reduce((n, c) => n + cw(c), 0) * fs;
const wrap = (words: string[], fs: number, maxW: number) => {
  const out: string[][] = [[]];
  for (const w of words) {
    const cur = out[out.length - 1];
    if (cur.length && textW([...cur, w].join(" "), fs) > maxW) out.push([w]); else cur.push(w);
  }
  return out;
};
const tailBox = (b: Box, ax: number, ay: number): Box => ({ x0: Math.min(ax, (b.x0 + b.x1) / 2) - 24, y0: b.y1 - 2, x1: Math.max(ax, (b.x0 + b.x1) / 2) + 24, y1: ay });
const hit = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

export const layoutBubbles = (reqs: BubbleReq[], obstacles: Box[]): Placed[] => {
  const placed: Placed[] = [];
  for (const q of reqs) {
    const words = q.text.split(/\s+/).filter(Boolean);
    let best: Placed | null = null;
    for (const fs of q.shout ? [60, 52, 44, 38] : [52, 46, 40, 34]) {
      const lines = wrap(words, fs, MAX_W - 2 * PAD_X);
      const bw = Math.min(W - 2 * MARGIN_X, Math.max(...lines.map((l) => textW(l.join(" "), fs))) + 2 * PAD_X + (q.shout ? 40 : 0));
      const bh = lines.length * fs * 1.22 + 2 * PAD_Y + (q.shout ? 40 : 0);
      const blockers = [...obstacles, ...placed.map((p) => p.box)];
      let pick: { box: Box; score: number } | null = null;
      for (const shift of [0, -90, 90, -180, 180, -270, 270, -360, 360]) {
        const x0 = Math.min(W - MARGIN_X - bw, Math.max(MARGIN_X, q.ax - bw / 2 + shift));
        // the tail must still reach the head: keep the anchor inside the bubble's width
        if (q.ax < x0 + 40 || q.ax > x0 + bw - 40) continue;
        let y1 = q.ay - GAP;
        for (let k = 0; k < 8; k++) { // climb above anything the bubble would cover
          const b = { x0: x0 - 10, y0: y1 - bh - 10, x1: x0 + bw + 10, y1: y1 + 10 };
          const o = blockers.filter((ob) => hit(b, ob));
          if (!o.length) break;
          y1 = Math.min(...o.map((ob) => ob.y0)) - GAP * 0.6;
        }
        const box = { x0, y0: y1 - bh, x1: x0 + bw, y1 };
        if (box.y0 < TOP) continue;
        if (blockers.some((ob) => hit(box, ob))) continue;
        if (placed.some((pl) => hit(tailBox(box, q.ax, q.ay), pl.box) || hit(box, tailBox(pl.box, pl.ax, pl.ay)))) continue; // no tail through another bubble
        const score = Math.abs(shift) + (q.ay - GAP - y1) * 0.6;
        if (!pick || score < pick.score) pick = { box, score };
      }
      if (pick) { best = { ...q, box: pick.box, lines, fs }; break; }
    }
    if (best) placed.push(best);
  }
  return placed;
};

// a cartoon burst outline around the box, for shouted lines
const burst = (b: Box) => {
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rx = (b.x1 - b.x0) / 2, ry = (b.y1 - b.y0) / 2, n = 22;
  return [...Array(n * 2)].map((_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? 1 : 0.86;
    const sx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.5), sy = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.5);
    return `${i ? "L" : "M"} ${cx + sx * rx * k} ${cy + sy * ry * k}`;
  }).join(" ") + " Z";
};

export const Bubble: React.FC<{ p: Placed }> = ({ p }) => {
  const { box: b, fs } = p;
  const tipX = p.ax, tipY = p.ay - 6;
  const baseX = Math.min(b.x1 - 70, Math.max(b.x0 + 70, tipX + (tipX < (b.x0 + b.x1) / 2 ? 30 : -30)));
  const baseY = b.y1 - (p.shout ? 30 : 6);
  const tail = `M ${baseX - 34} ${baseY} Q ${(baseX + tipX) / 2 - 6} ${(baseY + tipY) / 2} ${tipX} ${tipY} Q ${(baseX + tipX) / 2 + 14} ${(baseY + tipY) / 2} ${baseX + 30} ${baseY} Z`;
  const body = p.shout ? burst(b) : `M ${b.x0 + 46} ${b.y0} H ${b.x1 - 46} Q ${b.x1} ${b.y0} ${b.x1} ${b.y0 + 46} V ${b.y1 - 46} Q ${b.x1} ${b.y1} ${b.x1 - 46} ${b.y1} H ${b.x0 + 46} Q ${b.x0} ${b.y1} ${b.x0} ${b.y1 - 46} V ${b.y0 + 46} Q ${b.x0} ${b.y0} ${b.x0 + 46} ${b.y0} Z`;
  const s = Math.max(0, p.pop);
  // body + tail as one silhouette: ink pass (outline outside only), then the white fill erases the seam
  const pass = (fill: string, outline: boolean) => (
    <g fill={fill} {...(outline ? { stroke: INK, strokeWidth: 16, strokeLinejoin: "round" as const } : {})}>
      <path d={body} /><path d={tail} />
    </g>
  );
  let wi = 0;
  const cy0 = (b.y0 + b.y1) / 2 - ((p.lines.length - 1) * fs * 1.22) / 2 + fs * 0.36;
  return (
    <g transform={`translate(${baseX} ${b.y1}) scale(${s}) translate(${-baseX} ${-b.y1})`} opacity={Math.min(1, s * 1.5) * (p.fade ?? 1)}>
      {pass(INK, true)}{pass("#fff", false)}
      {p.lines.map((ln, li) => (
        <text key={li} x={(b.x0 + b.x1) / 2} y={cy0 + li * fs * 1.22} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={fs} fill={INK}>
          {ln.map((w, k) => { const o = Math.max(0, Math.min(1, p.shown - wi++)); return <tspan key={k} opacity={o}>{(k ? " " : "") + w}</tspan>; })}
        </text>
      ))}
    </g>
  );
};
