import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import story from "./story.json"; // copied here by tools/init_2d.py; edit story.json, not this file
import words from "./words.json"; // copied from voice/words.json by init_2d.py ([] before the voice exists)
import type { Actor, Mood, Prop, Scene, Story } from "./types";
import { Background, placeOf } from "./Background";
import { Character } from "./Character";
import { GROUND_Y, W, cameraAt, lookOf } from "./theme";
import { Bag, Coin, Cone, Desk, GiftBox, Heart, IceCreamCart, MeatPlate, Sofa, Table, drop, pop } from "./Props";

const S = story as unknown as Story;
export const FPS = S.meta.fps ?? 30;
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

// Mouths: the line being spoken is found by spreading the scene's frames over its lines by word count;
// with voice/words.json present the mouth only opens while a word is actually sounding.
const WD = (words as { w: string; s: number; e: number }[]) ?? [];
const speakerAt = (sc: Scene & { a: number; b: number }, f: number) => {
  const ls = sc.lines ?? [];
  const tot = ls.reduce((n, l) => n + wordsOf(l.text), 0) || 1;
  let acc = 0;
  for (const l of ls) { acc += wordsOf(l.text); if (f < sc.a + ((sc.b - sc.a) * acc) / tot) return l.speaker; }
  return ls[ls.length - 1]?.speaker;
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

const SceneView: React.FC<{ sc: Scene & { a: number; b: number }; first: boolean }> = ({ sc, first }) => {
  const local = useCurrentFrame();
  const f = sc.a + local; // absolute frame, same clock as story.json events
  const st = sc.stage ?? {};
  const ids = (sc.cast ?? S.characters.slice(0, 3).map((c) => c.id)).filter((id) => LOOK[id]);
  const actors: Actor[] = st.actors ?? ids.map((id) => ({ id }));
  const n = actors.length, gap = n <= 2 ? 360 : 300;
  const xs = actors.map((a, i) => a.x ?? W / 2 + (i - (n - 1) / 2) * gap);
  const props: Prop[] = (st.props ?? []).map((p) => (typeof p === "string" ? { name: p } : p));
  const P = (k: string) => props.find((p) => p.name === k);
  const place = placeOf(sc.place);
  const cam = cameraAt(sc.camera_hint, Math.min(1, local / Math.max(1, sc.b - sc.a)));
  const zoom = st.zoom ?? (n === 1 ? 1.25 : 1);
  const walking = /march|walk|run/i.test(sc.crowd ?? "");
  const talker = speakerAt(sc, f), open = sounding(f);
  const opacity = first ? 1 : interpolate(local, [0, XF], [0, 1], { extrapolateRight: "clamp" });
  const flash = P("flash") ? interpolate(local, [0, 3, 14], [0, 1, 0], { extrapolateRight: "clamp" }) : 0;
  const lead = actors.find((a) => a.arms_up) ?? actors[0], leadX = xs[actors.indexOf(lead)] ?? W / 2, leadS = LOOK[lead?.id]?.scale ?? 1;
  const at = (p: Prop | undefined, x: number, y: number) => ({ x: p?.x ?? x, y: p?.y ?? y, f: p?.f ?? sc.a });
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={W} height={1920} viewBox={`0 0 ${W} 1920`} style={{ position: "absolute", inset: 0, transformOrigin: "50% 80%", transform: `translateX(${cam.x}px) scale(${cam.s * zoom})` }}>
        <Background light={sc.light} place={place} frame={local} sign={st.sign} />
        {(place === "living" || P("sofa")) && <Sofa />}
        {P("cart") && <IceCreamCart price={P("cart")?.label ?? "$2.50"} />}
        {actors.map((a, i) => {
          const shake = Math.max(0, ...(a.shake_at ?? []).map((t) => (f >= t && f < t + 14 ? 12 * (1 - (f - t) / 14) : 0)));
          const slump = a.slump_at && f >= a.slump_at ? Math.min(1, (f - a.slump_at) / 8) * 60 : 0;
          const gaze = a.gaze ?? (n > 1 ? Math.sign(W / 2 - xs[i]) : 0);
          return <Character key={a.id} id={a.id} look={LOOK[a.id] ?? lookOf({ id: a.id })} x={xs[i]} y={GROUND_Y + slump} frame={f}
            mood={moodAt(a.moods, a.mood ?? sc.mood, f)} talk={talker === a.id ? open : 0} gaze={gaze}
            raise={a.arms_up ? ease((local - 2) / 10) : 0} shake={shake} walking={walking && !a.arms_up} />;
        })}
        {P("gift") && (() => { const g = at(P("gift"), 735, 1470); return <GiftBox x={g.x} y={g.y} s={0.62} />; })()}
        {P("hearts") && (() => { const h = at(P("hearts"), 860, 860); return f >= h.f && [[0, 0], [100, -60], [-60, -80]].map(([dx, dy], i) => (
          <Heart key={i} x={h.x + dx} y={h.y + dy - (f - h.f - i * 3) * 2} s={0.9 * pop(f, h.f + i * 3)} />)); })()}
        {P("table") && <Table />}
        {P("meat") && (() => { const m = at(P("meat"), 540, 1410); return f >= m.f - 7 && <MeatPlate x={m.x} y={m.y} dy={drop(f, m.f - 7)} />; })()}
        {P("coin") && (() => { const c = at(P("coin"), 470, 1150); return f >= c.f - 5 && <Coin x={c.x} y={c.y + drop(f, c.f - 5, -120, 5)} s={pop(f, c.f - 5)} />; })()}
        {P("cones") && <><Cone x={leadX - 170 * leadS} y={GROUND_Y - 655 * leadS} c="#f6c1d0" r={-10} /><Cone x={leadX + 170 * leadS} y={GROUND_Y - 655 * leadS} c="#8b5a3a" r={10} /></>}
        {P("bags") && <><Bag x={230} y={1720} c="#e0434b" /><Bag x={860} y={1720} c="#3f86c9" /><Bag x={980} y={1720} c="#f7d046" /></>}
        {P("desk") && <Desk frame={local} />}
        {flash > 0 && <rect width={W} height={1920} fill="#fff" opacity={flash} />}
      </svg>
    </AbsoluteFill>
  );
};

export const Short2D: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {timed.map((sc, i) => (
      <Sequence key={sc.id} from={sc.a} durationInFrames={sc.b - sc.a + (i < timed.length - 1 ? XF : 0)}>
        <SceneView sc={sc} first={i === 0} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
