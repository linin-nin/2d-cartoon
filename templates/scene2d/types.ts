// Shape of story.json that the 2D template reads. Everything optional is safe to omit.
export type Light = "day" | "golden";
export type Mood = "happy" | "smug" | "sad" | "angry" | "jealous" | "stern" | "tired" | "neutral";
export interface Character {
  id: string; name?: string; role?: string;
  look?: string;                     // free text; keywords pick the drawing (kid, cap, ponytail, glasses, "yellow shirt"...)
  style?: Record<string, unknown>;   // optional explicit overrides, see Look in theme.ts
}
export interface Line { id?: string; speaker: string; text: string }
export interface Actor {
  id: string; x?: number;            // x in portrait units 0..1080 (mapped to the wider 16:9 frame), or 0..1 = share of the width; default: evenly spaced
  mood?: Mood; moods?: [number, Mood][]; // fixed mood, or [[absolute frame, mood], ...] changes
  gaze?: number;                     // -1 left .. 1 right (default: towards the middle)
  arms_up?: boolean; shake_at?: number[]; slump_at?: number;
}
export interface Prop { name: string; f?: number; x?: number; y?: number; label?: string }
export interface StageBase { actors?: Actor[]; props?: (string | Prop)[]; zoom?: number; sign?: string; bubbles?: boolean }
// optional per-format staging: `"landscape": {...}` / `"portrait": {...}` replace those keys only in that cut
export interface Stage extends StageBase { portrait?: StageBase; landscape?: StageBase }
export interface Scene {
  id: number;
  light: Light;
  place?: string;        // free text; matched to a backdrop by placeOf() in Background.tsx
  crowd?: string;        // "march" | "walk" | "run" make the cast walk
  cast?: string[];       // character ids on screen; default = first 3 characters
  mood?: Mood;           // default mood for everyone in the scene
  stage?: Stage;         // optional staging: per-actor moods/positions, props, framing
  camera_hint?: string;  // "push in" | "pull out" | "pan left" | "pan right"
  a?: number | null;     // start frame (filled after the voice is timed)
  b?: number | null;     // end frame
  lines?: Line[];
}
export interface Meta {
  fps?: number; width?: number; height?: number;
  format?: string;     // "portrait" (9:16, Shorts/TikTok/Reels, default) | "landscape" (16:9, long-form YouTube) | "both"
  bubbles?: boolean;   // dialogue bubbles over the speaking character (off by default; scene.stage.bubbles overrides)
}
export interface Story { meta: Meta; characters: Character[]; scenes: Scene[] }
