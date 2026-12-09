import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import story from "./story.json"; // copied here by tools/init_2d.py; edit story.json, not this file
import words from "./words.json"; // copied from voice/words.json by init_2d.py ([] before the voice exists)
import type { Actor, Gesture, Line, Mood, Prop, Scene, Story } from "./types";
import { Background, placeOf } from "./Background";
import { ArmPose, Character, armPose, mixPose } from "./Character";
import { Box, Bubble, BubbleReq, layoutBubbles } from "./Bubble";
import { GROUND_Y, W, cameraAt, lookOf } from "./theme";
import { Bag, Bowl, Cat, Coin, Cone, Desk, GiftBox, Heart, IceCreamCart, MeatPlate, Sofa, Table, drop, pop } from "./Props";

const S = story as unknown as Story;
export const FPS = S.meta.fps ?? 30;
const XF = 6; // crossfade frames between scenes
const LOOK = Object.fromEntries(S.characters.map((c) => [c.id, lookOf(c, S.characters)]));
const WD = (words as { w: string; s: number; e: number }[]) ?? [];

const wordsOf = (t: string) => t.split(/\s+/).filter(Boolean).length;
const clamp01 = (q: number) => Math.min(1, Math.max(0, q));
const ease = (q: number) => { const c = clamp01(q); return c * c * (3 - 2 * c); };
const bell = (k: number, len: number) => (k >= 0 && k < len ? Math.sin((k / len) * Math.PI) : 0);

// When each line is spoken: with voice/words.json the real word times are used (if the word count of the
// scene matches); otherwise the scene's frames are shared out by word count, leaving a short breath between lines.
interface Span { line: Line; i: number; a: number; b: number; ws: number[]; we: number[] }
type Timed = Scene & { a: number; b: number; spans: Span[] };
const spansOf = (sc: Scene & { a: number; b: number }): Span[] => {
  const ls = sc.lines ?? [];
  const n = ls.map((l) => wordsOf(l.text)), tot = n.reduce((x, y) => x + y, 0) || 1;
  const inScene = WD.filter((w) => w.s * FPS >= sc.a - 2 && w.s * FPS < sc.b);
  if (WD.length && inScene.length === tot) {
    let k = 0;
    return ls.map((line, i) => {
      const ws = inScene.slice(k, k + n[i]); k += n[i];
      return { line, i, a: Math.round(ws[0].s * FPS), b: Math.round(ws[ws.length - 1].e * FPS), ws: ws.map((w) => w.s * FPS), we: ws.map((w) => w.e * FPS) };
    });
  }
  const pad = Math.min(8, (sc.b - sc.a) * 0.04), span = sc.b - sc.a - pad * 2;
  let acc = 0;
  return ls.map((line, i) => {
    const a0 = sc.a + pad + (span * acc) / tot; acc += n[i];
    const b0 = sc.a + pad + (span * acc) / tot;
    const a = a0 + (i ? 4 : 0), b = b0 - 4, d = (b - a) / Math.max(1, n[i]);
    const ws = [...Array(n[i])].map((_, k) => a + k * d);
    return { line, i, a, b, ws, we: ws.map((s) => s + d * 0.82) };
  });
};
const timed: Timed[] = (() => {
  let at = 0;
  return S.scenes.map((sc) => {
    const a = sc.a ?? at;
    const b = sc.b ?? a + Math.max(Math.round(((sc.lines ?? []).reduce((n, l) => n + wordsOf(l.text), 0) / 3.7) * FPS), FPS * 2);
    at = b;
    return { ...sc, a, b, spans: spansOf({ ...sc, a, b }) };
  });
})();
export const TOTAL = timed[timed.length - 1].b;

const spanAt = (sc: Timed, f: number) => sc.spans.find((s) => f >= s.a && f < s.b);
// mouth opening 0..1: flaps on each word, closes between words
const mouthOpen = (s: Span, f: number) => {
  const k = s.ws.findIndex((w, i) => f >= w && f < s.we[i]);
  if (k < 0) return 0;
  return 0.35 + 0.65 * Math.abs(Math.sin((f - s.ws[k]) * 0.47));
};
const moodAt = (m: [number, Mood][] | undefined, fixed: Mood | undefined, f: number): Mood => {
  if (!m?.length) return fixed ?? "neutral";
  let cur = m[0][1];
  for (const [t, v] of m) if (f >= t) cur = v;
  return cur;
};
const avg = (g: (f: number) => number, f: number, win: number, lo: number) => {
  let s = 0, n = 0;
  for (let k = 0; k <= win; k += 2) { s += g(Math.max(lo, f - k)); n++; }
  return s / n;
};

// Gestures: one-arm ones use the arm on the side the character faces, the rest use both arms.
const ONE_ARM: Gesture[] = ["talk", "wave", "point", "reach"];
interface GEv { f: number; g: Gesture; arm: 0 | 1 | 2 } // 0 left, 1 right, 2 both
const gestureEvents = (sc: Timed, a: Actor, facing: number): GEv[] => {
  const gArm: 0 | 1 = facing < 0 ? 0 : 1;
  const ev: GEv[] = [];
  const put = (f: number, g: Gesture) => {
    if (ONE_ARM.includes(g)) { ev.push({ f, g: "down", arm: (1 - gArm) as 0 | 1 }, { f, g, arm: gArm }); }
    else ev.push({ f, g, arm: 2 });
  };
  if (a.arms_up) put(sc.a + 2, "cheer");
  else for (const s of sc.spans) {
    if (s.line.speaker !== a.id) continue;
    const txt = s.line.text.trim(), len = s.b - s.a;
    const wordF = (re: RegExp) => { const ws = txt.split(/\s+/); const k = ws.findIndex((w) => re.test(w)); return k < 0 ? -1 : s.ws[k] ?? s.a; };
    if (s.line.gesture) put(s.a, s.line.gesture);
    else if (/^(hi|hey|hello|bye|goodbye|good morning|welcome)\b/i.test(txt)) { put(s.a, "wave"); if (len > 60) put(s.a + 45, "talk"); }
    else if (wordF(/^(look|there|that|this|see|here)\b/i) >= 0) { const at = wordF(/^(look|there|that|this|see|here)\b/i); if (at > s.a + 10) put(s.a, "talk"); put(at, "point"); if (s.b - at > 55) put(at + 40, "talk"); }
    else if (/!$/.test(txt)) { put(s.a, "open"); if (len > 50) put(s.a + 30, "talk"); }
    else if (len > 25) put(s.a, "talk");
    if (!s.line.gesture && /\?$/.test(txt)) put(Math.max(s.a, s.b - 20), "shrug");
    const next = sc.spans.find((o) => o.a > s.a && o.line.speaker === a.id);
    if (!next || next.a > s.b + 14) put(s.b + 6, "down");
  }
  for (const [f, g] of a.gestures ?? []) put(f, g);
  return ev.sort((x, y) => x.f - y.f);
};
const armAt = (ev: GEv[], j: 0 | 1, f: number, t: number): { pose: ArmPose; cur: Gesture; prev: Gesture; k: number } => {
  let cur: GEv | undefined, prev: GEv | undefined;
  for (const e of ev) if ((e.arm === 2 || e.arm === j) && e.f <= f) { prev = cur; cur = e; }
  const pg = prev?.g ?? "down", cg = cur?.g ?? "down";
  const k = cur ? ease((f - cur.f) / (cg === "cheer" ? 10 : 8)) : 1;
  return { pose: mixPose(armPose(pg, t), armPose(cg, t), k), cur: cg, prev: pg, k };
};
const HAIR_TOP: Record<string, number> = { tuft: 830, bun: 860 }; // top of the drawing above the feet (default 800)

const SceneView: React.FC<{ sc: Timed; first: boolean }> = ({ sc, first }) => {
  const local = useCurrentFrame();
  const f = sc.a + local; // absolute frame, same clock as story.json events
  const st = sc.stage ?? {};
  const ids = (sc.cast ?? S.characters.slice(0, 3).map((c) => c.id)).filter((id) => LOOK[id]);
  const actors: Actor[] = st.actors ?? ids.map((id) => ({ id }));
  const n = actors.length, gap = n <= 2 ? 360 : 300;
  const xs = actors.map((a, i) => a.x ?? W / 2 + (i - (n - 1) / 2) * gap);
  const xOf = (id: string) => { const i = actors.findIndex((a) => a.id === id); return i < 0 ? undefined : xs[i]; };
  const props: Prop[] = (st.props ?? []).map((p) => (typeof p === "string" ? { name: p } : p));
  const P = (k: string) => props.find((p) => p.name === k);
  const place = placeOf(sc.place);
  const zoom = st.zoom ?? (n === 1 ? 1.25 : 1);
  // camera: the story's camera_hint plus a gentle drift towards whoever is talking
  const cam0 = cameraAt(sc.camera_hint, Math.min(1, local / Math.max(1, sc.b - sc.a)));
  const focus = n > 1 ? avg((g) => { const s = spanAt(sc, g); const x = s && xOf(s.line.speaker); return x === undefined ? 0 : (W / 2 - x) * 0.07; }, f, 24, sc.a) : 0;
  const cam = { s: cam0.s * zoom, x: cam0.x + focus };
  const toScreen = (px: number, py: number): [number, number] => [540 + cam.x + (px - 540) * cam.s, 1536 + (py - 1536) * cam.s];
  const walking = /march|walk|run/i.test(sc.crowd ?? "");
  const span = spanAt(sc, f), talker = span?.line.speaker;
  const opacity = first ? 1 : interpolate(local, [0, XF], [0, 1], { extrapolateRight: "clamp" });
  const flash = P("flash") ? interpolate(local, [0, 3, 14], [0, 1, 0], { extrapolateRight: "clamp" }) : 0;
  const lead = actors.find((a) => a.arms_up) ?? actors[0], leadX = xs[actors.indexOf(lead)] ?? W / 2, leadS = LOOK[lead?.id]?.scale ?? 1;
  const at = (p: Prop | undefined, x: number, y: number) => ({ x: p?.x ?? x, y: p?.y ?? y, f: p?.f ?? sc.a });

  const cast = actors.map((a, i) => {
    const x = xs[i], look = LOOK[a.id] ?? lookOf({ id: a.id }), seed = [...a.id].reduce((h, c) => h + c.charCodeAt(0), 0);
    const facing = n > 1 ? Math.sign(W / 2 - x) || (i ? -1 : 1) : 0;
    const mySpan = (g: number) => { const s = spanAt(sc, g); return s && s.line.speaker === a.id ? s : undefined; };
    const baseMood = (g: number) => moodAt(a.moods, a.mood ?? sc.mood, g);
    const mood = (g: number): Mood => {
      const s = sc.spans.find((q) => q.line.speaker === a.id && q.line.mood && g >= q.a - 2 && g < q.b + 10);
      return s?.line.mood ?? baseMood(g);
    };
    // where the eyes go: at whoever talks; a speaker looks at the others with the odd glance to camera
    const gazeF = (g: number) => {
      if (a.gaze !== undefined) return a.gaze;
      const s = spanAt(sc, g), sx = s && xOf(s.line.speaker);
      if (s && s.line.speaker !== a.id && sx !== undefined && sx !== x) return Math.sign(sx - x);
      if (s && s.line.speaker === a.id) return Math.floor((g - s.a) / 50) % 3 === 2 ? 0 : facing;
      const c = Math.floor((g + seed * 13) / 150), ph = (g + seed * 13) % 150;
      return ph > 100 && ph < 128 ? (n > 1 ? (c % 2 ? 0 : -facing * 0.5) : (c % 2 ? 0.6 : -0.6)) : facing;
    };
    const gaze = avg(gazeF, f, 6, sc.a);
    const speaking = mySpan(f), talk = speaking ? mouthOpen(speaking, f) : 0;
    const m = mood(f);
    // a little "take" (head pop + hop) whenever the face changes
    let take = 0, hop = 0;
    for (let k = 0; k < 14 && f - k > sc.a; k++) if (mood(f - k) !== mood(f - k - 1)) {
      take = bell(k, 12);
      if (/excited|surprised|laugh|happy/.test(mood(f - k))) hop = bell(k, 14) * 34;
      break;
    }
    for (const h of a.hop_at ?? []) hop = Math.max(hop, bell(f - h, 14) * 44);
    if (m === "excited") hop = Math.max(hop, Math.max(0, Math.sin((f + seed) * 0.21)) * 12);
    // listeners nod when a line lands and lean in towards the speaker; speakers lean into the line
    let nod = 0;
    for (const s of sc.spans) if (s.line.speaker !== a.id && xOf(s.line.speaker) !== undefined) {
      nod = Math.max(nod, bell(f - s.b - 2, 16), s.b - s.a > 70 ? bell(f - (s.a + s.b) / 2, 14) * 0.6 : 0);
    }
    const leanF = (g: number) => {
      const s = spanAt(sc, g), sx = s && xOf(s.line.speaker);
      if (!s || sx === undefined) return 0;
      if (s.line.speaker === a.id) return facing * (/!$/.test(s.line.text.trim()) ? 4 : 2);
      return sx === x ? 0 : Math.sign(sx - x) * 2.5;
    };
    const lean = avg(leanF, f, 10, sc.a);
    const q = speaking && /\?$/.test(speaking.line.text.trim()) && f > speaking.a + (speaking.b - speaking.a) * 0.5;
    const tilt = avg((g) => (mySpan(g) ? Math.sin((g + seed) * 0.11) * 3 + (q ? 7 * (facing || 1) : 0) : (spanAt(sc, g) ? -3 * facing : 0)), f, 8, sc.a);
    const brow = talk * 5 + (q ? 8 : 0);
    // arms
    const ev = gestureEvents(sc, a, facing), t = f + seed;
    const L = armAt(ev, 0, f, t), R = armAt(ev, 1, f, t);
    const sh = (r: typeof L) => (r.cur === "shrug" ? r.k : r.prev === "shrug" ? 1 - r.k : 0);
    const shrug = Math.min(sh(L), sh(R));
    const shake = Math.max(0, ...(a.shake_at ?? []).map((t0) => (f >= t0 && f < t0 + 14 ? 12 * (1 - (f - t0) / 14) : 0)));
    const slump = a.slump_at && f >= a.slump_at ? Math.min(1, (f - a.slump_at) / 8) * 60 : 0;
    const headTop = GROUND_Y + slump - (HAIR_TOP[look.hair] ?? 800) * look.scale;
    return { a, i, x, look, mood: m, talk, gaze, hop, take, nod, lean, tilt, brow, shrug, shake, slump, arms: [L.pose, R.pose] as [ArmPose, ArmPose], headTop };
  });

  // speech bubbles (screen space): one per spoken line of an on-screen speaker, popped in as the line starts
  const bubblesOn = S.meta.bubbles !== false && sc.bubbles !== false;
  const reqs: BubbleReq[] = [];
  if (bubblesOn) sc.spans.forEach((s, k) => {
    const c = cast.find((q) => q.a.id === s.line.speaker);
    if (!c || s.line.bubble === false) return;
    const nxt = sc.spans[k + 1];
    const a0 = s.a - 3, end = Math.max(s.b + 4, Math.min(s.b + 20, nxt ? nxt.a + 3 : sc.b + XF));
    if (f < a0 || f >= end) return;
    const out = clamp01((end - f) / 5);
    const shown = f >= s.b ? 999 : Math.max(1, s.ws.reduce((nw, w) => nw + clamp01((f - w + 2) / 3), 0));
    const [ax, ay] = toScreen(c.x, c.headTop - 16);
    const shout = /!$/.test(s.line.text.trim()) && (c.mood === "angry" || c.mood === "excited" || c.mood === "surprised" || s.line.text === s.line.text.toUpperCase());
    reqs.push({ key: `${s.i}`, text: s.line.text, ax, ay, shout, shown, pop: pop(f, a0, 7), fade: out });
  });
  reqs.sort((p, q) => Number(q.key) - Number(p.key)); // newest line gets the best spot
  const obstacles: Box[] = cast.map((c) => {
    const [x0, y0] = toScreen(c.x - 175 * c.look.scale, c.headTop - 40), [x1, y1] = toScreen(c.x + 175 * c.look.scale, GROUND_Y - 450 * c.look.scale);
    return { x0, y0, x1, y1 };
  });
  const box = (x0: number, y0: number, x1: number, y1: number): Box => { const [a0, b0] = toScreen(x0, y0), [a1, b1] = toScreen(x1, y1); return { x0: a0, y0: b0, x1: a1, y1: b1 }; };
  if (P("cart")) obstacles.push(box(390, 570, 990, 1700));
  if (P("hearts")) { const h = at(P("hearts"), 860, 860); obstacles.push(box(h.x - 100, h.y - 260, h.x + 160, h.y + 40)); }
  // cats (prop "cat"; several allowed): timed states, belly that puffs up at `grow`
  const cats = props.filter((p) => p.name === "cat").map((p) => {
    const st0 = p.states?.length ? moodAt(p.states as [number, Mood][], undefined, f) : (p.state ?? "neutral");
    const fat = p.grow !== undefined ? (p.fat ?? 1) * (0.15 + 0.85 * pop(f, p.grow, 14)) : (p.fat ?? 0);
    return { x: p.x ?? 760, y: p.y ?? GROUND_Y, s: p.s ?? 1, fat, state: st0 as string, face: p.face ?? (n ? Math.sign((xs[0] ?? W / 2) - (p.x ?? 760)) : 0) };
  });
  for (const c of cats) obstacles.push(box(c.x - 230 * c.s - c.fat * 100, c.y - (330 + c.fat * 130) * c.s - 140, c.x + 230 * c.s + c.fat * 100, c.y));
  const placed = layoutBubbles(reqs, obstacles);

  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={W} height={1920} viewBox={`0 0 ${W} 1920`} style={{ position: "absolute", inset: 0, transformOrigin: "50% 80%", transform: `translateX(${cam.x}px) scale(${cam.s})` }}>
        <Background light={sc.light} place={place} frame={local} sign={st.sign} />
        {(place === "living" || P("sofa")) && <Sofa />}
        {P("cart") && <IceCreamCart price={P("cart")?.label ?? "$2.50"} />}
        {P("bowl") && (() => { const b = at(P("bowl"), 900, GROUND_Y - 10); return <Bowl x={b.x} y={b.y} empty={P("bowl")?.label === "empty"} />; })()}
        {cats.map((c, i) => <Cat key={i} x={c.x} y={c.y} s={c.s} fat={c.fat} state={c.state} face={c.face} frame={f} />)}
        {cast.map((c) => (
          <Character key={c.a.id} id={c.a.id} look={c.look} x={c.x} y={GROUND_Y + c.slump} frame={f}
            mood={c.mood} talk={c.talk} gaze={c.gaze} arms={c.arms} lean={c.lean} tilt={c.tilt} nod={c.nod}
            hop={c.hop} take={c.take} shrug={c.shrug} brow={c.brow} shake={c.shake} walking={walking && !c.a.arms_up} />
        ))}
        {P("gift") && (() => { const g = at(P("gift"), 735, 1470); return <GiftBox x={g.x} y={g.y} s={0.62} />; })()}
        {P("hearts") && (() => { const h = at(P("hearts"), 860, 860); return f >= h.f && [[0, 0], [100, -60], [-60, -80]].map(([dx, dy], i) => (
          <Heart key={i} x={h.x + dx} y={h.y + dy - (f - h.f - i * 3) * 2} s={0.9 * pop(f, h.f + i * 3)} />)); })()}
        {P("table") && <Table />}
        {P("meat") && (() => { const m = at(P("meat"), 540, 1410); return f >= m.f - 7 && <MeatPlate x={m.x} y={m.y} dy={drop(f, m.f - 7)} />; })()}
        {P("coin") && (() => { const c = at(P("coin"), 470, 1150); return f >= c.f - 5 && <Coin x={c.x} y={c.y + drop(f, c.f - 5, -120, 5)} s={pop(f, c.f - 5)} />; })()}
        {P("cones") && <><Cone x={leadX - 170 * leadS} y={GROUND_Y - 655 * leadS} c="#f6c1d0" r={-10} /><Cone x={leadX + 170 * leadS} y={GROUND_Y - 655 * leadS} c="#8b5a3a" r={10} /></>}
        {P("bags") && <><Bag x={230} y={1720} c="#e0434b" /><Bag x={860} y={1720} c="#3f86c9" /><Bag x={980} y={1720} c="#f7d046" /></>}
        {P("desk") && <Desk frame={local} />}
        {sc.light === "night" && <rect width={W} height={1920} fill="#1a2350" opacity={0.22} />}
        {flash > 0 && <rect width={W} height={1920} fill="#fff" opacity={flash} />}
      </svg>
      {placed.length > 0 && (
        <svg width={W} height={1920} viewBox={`0 0 ${W} 1920`} style={{ position: "absolute", inset: 0 }}>
          {[...placed].reverse().map((p) => <Bubble key={p.key} p={p} />)}
        </svg>
      )}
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
