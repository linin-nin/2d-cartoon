import type { Character as Ch, Light } from "./types";

// "Stick-kid" look: thin dark ink, flat muted colours, big round heads, outline-free soft clouds.
export const W = 1080, H = 1920, HORIZON = 1340, GROUND_Y = 1700;
export const INK = "#3a2a2e", STROKE = 9;

export const LIGHTS: Record<Light, { sky: string; cloud: string; ground: string; groundDark: string; wall: string }> = {
  day:    { sky: "#8fd2fa", cloud: "#ffffff", ground: "#e6d3a3", groundDark: "#d6c08b", wall: "" },
  golden: { sky: "#ffa463", cloud: "#ffd2b3", ground: "#d99a60", groundDark: "#c4854d", wall: "#f3c9a0" },
  night:  { sky: "#2f3d6e", cloud: "#4a5888", ground: "#8f8270", groundDark: "#7d705f", wall: "#7f8db5" },
};

export type Hair = "tuft" | "short" | "cap" | "capBack" | "ponytail" | "bun" | "bald";
export interface Look {
  skin: string; hair: Hair; hairColor: string; shirt: string; scale: number;
  cap?: string; glasses?: boolean; moustache?: boolean; tie?: string; apron?: string; dress?: boolean; stripes?: string;
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const SKINS = ["#f5c9a0", "#e8b48a", "#f7d2b2", "#e3ad85", "#c98a5e", "#8d5a3b"];
const HAIRS = ["#6b4a34", "#4a3428", "#8a5a3a", "#2e2420", "#b07a3a"];
const COLORS: Record<string, string> = {
  yellow: "#f7d046", red: "#e0434b", blue: "#3f86c9", green: "#6dbb8a", pink: "#f28ab2", white: "#f4f1ea",
  orange: "#f2a65a", purple: "#9a7ac9", grey: "#9fa6b2", gray: "#9fa6b2", brown: "#a0714f", black: "#4a4a55", teal: "#4fb3a9",
};
const SHIRTS = ["#f7d046", "#3f86c9", "#6dbb8a", "#f28ab2", "#9fb4d8", "#f2a65a", "#9a7ac9"];
const darker = (hex: string) => "#" + [1, 3, 5].map((i) => Math.max(0, parseInt(hex.slice(i, i + 2), 16) - 28).toString(16).padStart(2, "0")).join("");

const HAIR_WORDS: Record<string, string> = { brown: "#6b4a34", black: "#2e2420", blonde: "#e0b450", blond: "#e0b450", ginger: "#c8642e", red: "#c8642e", grey: "#9a9a9a", gray: "#9a9a9a", white: "#e8e4dc" };

// Character look: explicit `style` in story.json wins; otherwise read keywords from `look` + `role`; colours fall back to the id.
// `style.base: "<other id>"` starts from another character's look (e.g. the grown-up version of the kid).
export const lookOf = (c: Ch, all: Ch[] = []): Look => {
  const st = (c.style ?? {}) as Record<string, unknown>;
  const base = typeof st.base === "string" ? all.find((o) => o.id === st.base && o.id !== c.id) : undefined;
  if (base) { const { base: _b, ...rest } = st; return { ...lookOf(base, all), ...(c.look && /grown|adult/i.test(c.look) ? { scale: 1 } : {}), ...rest } as Look; }
  const t = `${c.look ?? ""} ${c.role ?? ""} ${c.name ?? ""}`.toLowerCase(), h = hash(c.id);
  const color = (re: RegExp) => { const m = t.match(re); return m ? COLORS[m[1]] : undefined; };
  const hm = t.match(/\b(brown|black|blonde?|ginger|red|grey|gray|white)[- ]hair/);
  const colorWord = "(yellow|red|blue|green|pink|white|orange|purple|grey|gray|brown|black|teal)";
  const kid = /\b(kid|child|little|younger|small|boy|girl|toddler|son|daughter)\b/.test(t) && !/\b(grown|adult|older)\b/.test(t);
  const hair: Hair = /backwards? cap|cap worn back/.test(t) ? "capBack" : /\bcap\b|\bhat\b/.test(t) ? "cap" : /ponytail/.test(t) ? "ponytail"
    : /\bbun\b/.test(t) ? "bun" : /bald/.test(t) ? "bald" : /tuft|messy|spiky/.test(t) || kid ? "tuft" : "short";
  const shirt = color(new RegExp(`${colorWord} (?:[a-z-]+ )?(?:t-?shirt|shirt|top|dress|hoodie|coat|cardigan|sweater|jacket|uniform)`)) ?? SHIRTS[h % SHIRTS.length];
  const auto: Look = {
    skin: SKINS[h % SKINS.length], hairColor: hm ? HAIR_WORDS[hm[1]] : HAIRS[(h >> 3) % HAIRS.length], hair, shirt, scale: kid ? 0.8 : 1 + ((h >> 5) % 3) * 0.03,
    cap: color(new RegExp(`${colorWord} (?:cap|hat)`)) ?? (hair.startsWith("cap") ? "#e0434b" : undefined),
    glasses: /glasses|spectacles/.test(t), moustache: /moustache|mustache/.test(t), dress: /\bdress\b|skirt/.test(t),
    tie: /\btie\b/.test(t) ? color(new RegExp(`${colorWord} tie`)) ?? "#d9454f" : undefined,
    apron: /apron/.test(t) ? color(new RegExp(`${colorWord} apron`)) ?? "#7cc28a" : undefined,
    stripes: /stripe/.test(t) ? darker(shirt) : undefined,
  };
  return { ...auto, ...st } as Look;
};

// camera_hint -> scale / x-shift over scene progress p (0..1); origin is near the feet line
export const cameraAt = (hint = "", p: number) => {
  const e = p * p * (3 - 2 * p);
  if (/pull|out/i.test(hint)) return { s: 1.12 - 0.12 * e, x: 0 };
  if (/pan.*left/i.test(hint)) return { s: 1.08, x: 40 - 80 * e };
  if (/pan.*right/i.test(hint)) return { s: 1.08, x: -40 + 80 * e };
  if (/push|close|in/i.test(hint)) return { s: 1 + 0.12 * e, x: 0 };
  return { s: 1 + 0.04 * e, x: 0 }; // default: very slow push so no shot is ever static
};
