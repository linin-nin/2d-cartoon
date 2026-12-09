// Shape of story.json that the 2D template reads. Everything optional is safe to omit.
export type Light = "day" | "golden" | "night";
export type Mood =
  | "happy" | "smug" | "sad" | "angry" | "jealous" | "stern" | "tired" | "neutral"
  | "surprised" | "excited" | "worried" | "laugh";
// Arm poses. One-arm gestures use the arm on the side the character faces; the rest use both arms.
export type Gesture = "down" | "talk" | "wave" | "point" | "reach" | "open" | "shrug" | "hips" | "up" | "cheer";
export interface Character {
  id: string; name?: string; role?: string;
  look?: string;                     // free text; keywords pick the drawing (kid, cap, ponytail, glasses, "yellow shirt"...)
  style?: Record<string, unknown>;   // optional explicit overrides, see Look in theme.ts
}
export interface Line {
  id?: string; speaker: string; text: string;
  mood?: Mood;                       // speaker's face while saying this line
  gesture?: Gesture;                 // speaker's gesture for this line (default: picked from the words)
  bubble?: boolean;                  // false = no speech bubble for this line
}
export interface Actor {
  id: string; x?: number;            // x in 0..1080 (default: evenly spaced)
  mood?: Mood; moods?: [number, Mood][]; // fixed mood, or [[absolute frame, mood], ...] changes
  gaze?: number;                     // -1 left .. 1 right (default: looks at whoever is talking)
  arms_up?: boolean; shake_at?: number[]; slump_at?: number;
  gestures?: [number, Gesture][];    // [[absolute frame, gesture], ...]; "down" ends one
  hop_at?: number[];                 // little jumps (joy, surprise) at absolute frames
}
export interface Prop {
  name: string; f?: number; x?: number; y?: number; label?: string;
  s?: number;                        // size
  fat?: number; grow?: number;       // cat: belly 0..1, and the frame where it puffs up to `fat`
  state?: string; states?: [number, string][]; // cat: cute | happy | eat | meow | sad | neutral (timed changes)
  face?: number;                     // cat: -1 looks left, 1 right
}
export interface Stage { actors?: Actor[]; props?: (string | Prop)[]; zoom?: number; sign?: string }
export interface Scene {
  id: number;
  light: Light;
  place?: string;        // free text; matched to a backdrop by placeOf() in Background.tsx
  crowd?: string;        // "march" | "walk" | "run" make the cast walk
  cast?: string[];       // character ids on screen; default = first 3 characters
  mood?: Mood;           // default mood for everyone in the scene
  stage?: Stage;         // optional staging: per-actor moods/positions, gestures, props, framing
  camera_hint?: string;  // "push in" | "pull out" | "pan left" | "pan right"
  bubbles?: boolean;     // false = no speech bubbles in this scene (default: on for on-screen speakers)
  a?: number | null;     // start frame (filled after the voice is timed)
  b?: number | null;     // end frame
  lines?: Line[];
}
export interface Story {
  meta: { fps?: number; width?: number; height?: number; bubbles?: boolean };
  characters: Character[]; scenes: Scene[];
}
