import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import story from "./story.json"; // copied here by tools/init_2d.py; edit story.json, not this file
import words from "./words.json"; // copied from voice/words.json by init_2d.py ([] before the voice exists)
import type { Actor, Line, Mood, Prop, Scene, Stage, StageBase, Story } from "./types";
import { Background, placeOf } from "./Background";
import { Character } from "./Character";
import { Bubble, bubbleRoom } from "./Bubble";
import { Format, LAYOUTS, Layout, cameraAt, formatOf, lookOf, toX, toY } from "./theme";
import { Bag, Coin, Cone, Desk, GiftBox, Heart, IceCreamCart, MeatPlate, Sofa, Table, drop, pop } from "./Props";

const S = story as unknown as Story;
export const FPS = S.meta.fps ?? 30;
// The same story renders in both aspect ratios: Root.tsx registers a 9:16 and a 16:9 composition.
// meta.format only says which one is the main cut ("both" = both are).
export const FORMAT: Format = /both/i.test(S.meta.format ?? "") ? "portrait" : formatOf(S.meta);
export const FORMATS: Format[] = /both/i.test(S.meta.format ?? "") ? ["portrait", "landscape"] : [FORMAT, FORMAT === "portrait" ? "landscape" : "portrait"];
export { LAYOUTS };
const XF = 6; // crossfade frames between scenes
const LOOK = Object.fromEntries(S.characters.map((c) => [c.id, lookOf(c, S.characters)]));
const wordsOf = (t: string) => t.split(/\s+/).filter(Boolean).length;
const timed = (() => {
  let at = 0;
  return S.scenes.map((sc) => {
    const a = sc.a ?? at;
    const b = sc.b ?? a + Math.max(Math.round(((sc.lines ?? []).reduce((n, l) => n + wordsOf(l.text), 0) / 3.7) * FPS), FPS * 2);
    at = b;
    return { ...sc, a, b };
  });
})();
export const TOTAL = timed[timed.length - 1].b;

// Mouths and bubbles: the line being spoken is found by spreading the scene's frames over its lines by word count;
// with voice/words.json present the mouth only opens while a word is actually sounding.
const WD = (words as { w: string; s: number; e: number }[]) ?? [];
const lineAt = (sc: Scene & { a: number; b: number }, f: number): { line?: Line; start: number } => {
  const ls = sc.lines ?? [];
  const tot = ls.reduce((n, l) => n + wordsOf(l.text), 0) || 1;
  let acc = 0, start = sc.a;
  for (const l of ls) {
    acc += wordsOf(l.text);
    const end = sc.a + ((sc.b - sc.a) * acc) / tot;
    if (f < end) return { line: l, start };
    start = end;
  }
  return { line: ls[ls.length - 1], start };
};
const sounding = (f: number) => {
  if (!WD.length) return 1;
  const t = f / FPS, w = WD.find((x) => t >= x.s && t < x.e);
  return w ? 0.35 + 0.65 * Math.abs(Math.sin((t - w.s) * 14)) : 0;
};
const moodAt = (m: [number, Mood][] | undefined, fixed: Mood | undefined, f: number): Mood => {
  if (!m?.length) return fixed ?? "neutral";
  let cur = m[0][1];
  for (const [t, v] of m) if (f >= t) cur = v;
  return cur;
};
const ease = (q: number) => { const c = Math.min(1, Math.max(0, q)); return c * c * (3 - 2 * c); };

// Character extents in world units at scale 1 (origin between the feet): half width incl. ears / raised hands, height
// incl. cap peak / bun. Used to keep everyone inside the frame in both formats.
const HALF_W = 185, TALL = 860, HEAD_TOP = 762, HEAD_R = 142;

const stageFor = (st: Stage | undefined, f: Format): StageBase => {
  const { portrait, landscape, ...base } = st ?? {};
  return { ...base, ...(f === "portrait" ? portrait : landscape) };
};

const SceneView: React.FC<{ sc: Scene & { a: number; b: number }; first: boolean; Lay: Layout }> = ({ sc, first, Lay }) => {
  const local = useCurrentFrame();
  const f = sc.a + local; // absolute frame, same clock as story.json events
  const { W, H, GROUND_Y, margin: m } = Lay;
  const st = stageFor(sc.stage, Lay.format);
  const ids = (sc.cast ?? S.characters.slice(0, 3).map((c) => c.id)).filter((id) => LOOK[id]);
  const actors: Actor[] = st.actors ?? ids.map((id) => ({ id }));
  const n = actors.length, gap = Lay.gaps[Math.min(2, Math.max(0, n - 2))];
  // --- placement: default spacing per format; explicit x is in portrait units (or a 0..1 share of the width)
  let xs = actors.map((a, i) => (a.x !== undefined ? toX(Lay, a.x) : W / 2 + (i - (n - 1) / 2) * gap));
  let sc0 = actors.map((a) => (LOOK[a.id] ?? lookOf({ id: a.id })).scale);
  // --- fit: if the cast is wider than the safe area, shrink positions AND characters together about the centre
  //     (uniform scale, never a squash), then nudge anyone still past an edge back inside
  const lo = Math.min(...xs.map((x, i) => x - HALF_W * sc0[i])), hi = Math.max(...xs.map((x, i) => x + HALF_W * sc0[i]));
  const fit = n ? Math.min(1, (W - 2 * m) / Math.max(1, hi - lo)) : 1;
  if (fit < 1) { const c = (lo + hi) / 2; xs = xs.map((x) => W / 2 + (x - c) * fit); sc0 = sc0.map((s) => s * fit); }
  xs = xs.map((x, i) => Math.min(W - m - HALF_W * sc0[i], Math.max(m + HALF_W * sc0[i], x)));
  const props: Prop[] = (st.props ?? []).map((p) => (typeof p === "string" ? { name: p } : p));
  const P = (k: string) => props.find((p) => p.name === k);
  const place = placeOf(sc.place);
  // --- camera: hint motion x framing zoom, limited so no character (incl. a raised arm or cap) leaves the frame
  const prog = Math.min(1, local / Math.max(1, sc.b - sc.a));
  const cam = cameraAt(sc.camera_hint, prog, W);
  const zoom = st.zoom ?? (n === 1 ? Lay.solo : 1);
  const ox = W / 2, oy = GROUND_Y - 164; // zoom origin: centre, just above the feet line
  const bx0 = n ? Math.min(...xs.map((x, i) => x - HALF_W * sc0[i])) : ox, bx1 = n ? Math.max(...xs.map((x, i) => x + HALF_W * sc0[i])) : ox;
  const by0 = n ? Math.min(...sc0.map((s) => GROUND_Y - TALL * s)) : oy;
  const bubbles = st.bubbles ?? S.meta.bubbles ?? false;
  // with bubbles on, keep room above each speaker's head for that speaker's longest bubble
  const room = bubbles ? actors.map((a, i) => {
    const need = Math.max(0, ...(sc.lines ?? []).filter((l) => l.speaker === a.id).map((l) => bubbleRoom(Lay, l.text)));
    const head = GROUND_Y - HEAD_TOP * sc0[i];
    return need && head < oy ? (oy - need) / (oy - head) : 9;
  }) : [];
  const sMax = Math.min(
    bx0 < ox ? (ox - m) / (ox - bx0) : 9, bx1 > ox ? (W - m - ox) / (bx1 - ox) : 9, by0 < oy ? (oy - m) / (oy - by0) : 9, ...room);
  const peak = Math.max(cameraAt(sc.camera_hint, 0, W).s, cameraAt(sc.camera_hint, 1, W).s) * zoom;
  // compress the whole move (not just its end) so a push-in that would crop still moves smoothly, just less far
  const k = peak > sMax && peak > 1 ? Math.max(0, (sMax - 1) / (peak - 1)) : 1;
  const Sc = Math.max(1, 1 + (cam.s * zoom - 1) * k);
  // pan: never reveal past the backdrop edge, never push the cast out of the safe area
  const cover = (Sc - 1) * ox;
  const pLo = Math.max(-cover, m - (ox + Sc * (bx0 - ox))), pHi = Math.min(cover, W - m - (ox + Sc * (bx1 - ox)));
  const pan = pLo <= pHi ? Math.min(pHi, Math.max(pLo, cam.x)) : (pLo + pHi) / 2;
  const toScreen = (x: number, y: number) => ({ x: ox + Sc * (x - ox) + pan, y: oy + Sc * (y - oy) });

  const walking = /march|walk|run/i.test(sc.crowd ?? "");
  const { line, start } = lineAt(sc, f), talker = line?.speaker, open = sounding(f);
  const opacity = first ? 1 : interpolate(local, [0, XF], [0, 1], { extrapolateRight: "clamp" });
  const flash = P("flash") ? interpolate(local, [0, 3, 14], [0, 1, 0], { extrapolateRight: "clamp" }) : 0;
  const li = Math.max(0, actors.findIndex((a) => a.arms_up)), leadX = xs[li] ?? W / 2, leadS = sc0[li] ?? 1;
  const at = (p: Prop | undefined, x: number, y: number) => ({ x: toX(Lay, p?.x ?? x), y: toY(Lay, p?.y ?? y), f: p?.f ?? sc.a });
  // furniture spans the cast, centred on it
  const cx = n ? (bx0 + bx1) / 2 : W / 2, span = (w0: number, pad: number) => Math.min(W + 80, Math.max(w0, bx1 - bx0 + pad));
  const slumpOf = (a: Actor) => (a.slump_at && f >= a.slump_at ? Math.min(1, (f - a.slump_at) / 8) * 60 : 0);
  const si = actors.findIndex((a) => a.id === talker);
  const bubble = bubbles && line && si >= 0 ? (() => {
    const h = toScreen(xs[si], GROUND_Y + slumpOf(actors[si]) - HEAD_TOP * sc0[si]);
    const t = f - start;
    const popIn = t < 0 ? 0 : t >= 6 ? 1 : interpolate(t, [0, 4, 6], [0, 1.08, 1]);
    return <Bubble L={Lay} text={line.text} hx={h.x} hy={h.y} r={HEAD_R * sc0[si] * Sc} pop={popIn} />;
  })() : null;
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${pan} 0) translate(${ox} ${oy}) scale(${Sc}) translate(${-ox} ${-oy})`}>
          <Background light={sc.light} place={place} frame={local} sign={st.sign} Lay={Lay} />
          {(place === "living" || P("sofa")) && <Sofa cx={cx} w={span(1040, 620)} dy={Lay.DY} />}
          {P("cart") && (() => { const c = at(P("cart"), 700, 1700); return <IceCreamCart price={P("cart")?.label ?? "$2.50"} x={c.x} y={c.y} />; })()}
          {actors.map((a, i) => {
            const shake = Math.max(0, ...(a.shake_at ?? []).map((t) => (f >= t && f < t + 14 ? 12 * (1 - (f - t) / 14) : 0)));
            const gaze = a.gaze ?? (n > 1 ? Math.sign(W / 2 - xs[i]) : 0);
            const look = LOOK[a.id] ?? lookOf({ id: a.id });
            return <Character key={a.id} id={a.id} look={{ ...look, scale: sc0[i] }} x={xs[i]} y={GROUND_Y + slumpOf(a)} frame={f}
              mood={moodAt(a.moods, a.mood ?? sc.mood, f)} talk={talker === a.id ? open : 0} gaze={gaze}
              raise={a.arms_up ? ease((local - 2) / 10) : 0} shake={shake} walking={walking && !a.arms_up} />;
          })}
          {P("gift") && (() => { const g = at(P("gift"), 735, 1470); return <GiftBox x={g.x} y={g.y} s={0.62} />; })()}
          {P("hearts") && (() => { const h = at(P("hearts"), 860, 860); return f >= h.f && [[0, 0], [100, -60], [-60, -80]].map(([dx, dy], i) => (
            <Heart key={i} x={h.x + dx} y={h.y + dy - (f - h.f - i * 3) * 2} s={0.9 * pop(f, h.f + i * 3)} />)); })()}
          {P("table") && <Table cx={cx} w={span(1000, 560)} dy={Lay.DY} />}
          {P("meat") && (() => { const mt = at(P("meat"), 540, 1410); return f >= mt.f - 7 && <MeatPlate x={mt.x} y={mt.y} dy={drop(f, mt.f - 7)} />; })()}
          {P("coin") && (() => { const c = at(P("coin"), 470, 1150); return f >= c.f - 5 && <Coin x={c.x} y={c.y + drop(f, c.f - 5, -120, 5)} s={pop(f, c.f - 5)} />; })()}
          {P("cones") && <><Cone x={leadX - 170 * leadS} y={GROUND_Y - 655 * leadS} c="#f6c1d0" r={-10} /><Cone x={leadX + 170 * leadS} y={GROUND_Y - 655 * leadS} c="#8b5a3a" r={10} /></>}
          {P("bags") && <>{([[230, "#e0434b"], [860, "#3f86c9"], [980, "#f7d046"]] as const).map(([x, c]) => <Bag key={x} x={toX(Lay, x)} y={toY(Lay, 1720)} c={c} />)}</>}
          {P("desk") && <Desk frame={local} cx={cx} w={span(1040, 640)} dy={Lay.DY} />}
        </g>
        {bubble}
        {flash > 0 && <rect width={W} height={H} fill="#fff" opacity={flash} />}
      </svg>
    </AbsoluteFill>
  );
};

// format: "portrait" (9:16) or "landscape" (16:9); each composition in Root.tsx passes its own.
export const Short2D: React.FC<{ format?: Format }> = ({ format = FORMAT }) => {
  const Lay = LAYOUTS[format];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {timed.map((sc, i) => (
        <Sequence key={sc.id} from={sc.a} durationInFrames={sc.b - sc.a + (i < timed.length - 1 ? XF : 0)}>
          <SceneView sc={sc} first={i === 0} Lay={Lay} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
