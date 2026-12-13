import { characterFor, type Character, type Hair } from "@/lib/characters";
import type { Persona } from "@/lib/schemas";

// Drawn in a 120 x 120 space: head centred at (60, 52), shoulders from y 86.
const HAIR: Record<Hair, { back?: string; front: string }> = {
  bun: {
    back: "M50 21a10 9 0 1 1 20 0a10 9 0 1 1-20 0Z",
    front: "M40 50C38 30 48 24 60 24C72 24 82 30 80 50C78 40 70 35 60 36C50 35 42 40 40 50Z",
  },
  long: {
    back: "M38 46C38 30 48 22 60 22C72 22 82 30 82 46L86 96C76 100 44 100 34 96Z",
    front: "M39 54C36 30 48 23 60 23C72 23 84 30 81 54C80 44 76 38 68 35C64 34 61 36 60 39C59 36 56 34 52 35C44 38 40 44 39 54Z",
  },
  bob: {
    back: "M37 48C36 30 48 22 60 22C72 22 84 30 83 48L84 74C78 78 42 78 36 74Z",
    front: "M38 60C34 30 48 23 60 23C72 23 86 30 82 60C80 48 78 42 74 38C66 40 54 38 48 34C42 40 40 48 38 60Z",
  },
  ponytail: {
    back: "M74 30C90 32 95 52 89 74C87 80 82 82 80 78C86 62 84 44 72 36Z",
    front: "M40 50C38 30 48 24 60 24C72 24 82 30 80 50C78 40 70 35 60 36C50 35 42 40 40 50Z",
  },
  curly: {
    back: "M34 72a8 8 0 0 1-2-14a8 8 0 0 1 2-14a9 9 0 0 1 6-12a9 9 0 0 1 10-8a9 9 0 0 1 10-2a9 9 0 0 1 10 2a9 9 0 0 1 10 8a9 9 0 0 1 6 12a8 8 0 0 1 2 14a8 8 0 0 1-2 14Z",
    front: "M40 50a8 8 0 0 1 3-14a8 8 0 0 1 9-8a8 8 0 0 1 16 0a8 8 0 0 1 9 8a8 8 0 0 1 3 14C76 40 70 36 60 36C50 36 44 40 40 50Z",
  },
  short: { front: "M39 50C37 30 47 24 60 24C73 24 83 30 81 50C79 42 74 37 66 36C58 35 50 36 45 40C42 43 40 46 39 50Z" },
  side: { front: "M39 50C36 30 47 23 60 23C74 23 84 30 81 50C80 42 77 38 72 36C64 40 52 38 46 34C43 38 40 44 39 50Z" },
  quiff: {
    front: "M39 50C36 32 44 22 56 19C66 17 78 22 81 34C83 40 82 46 81 50C79 42 74 37 66 36C58 35 50 36 45 40C42 43 40 46 39 50Z",
  },
  messy: {
    front: "M39 50C36 36 40 28 46 26L48 20L53 25L58 18L62 24L68 19L70 26C78 28 84 36 81 50C79 42 74 37 66 36C58 35 50 36 45 40C42 43 40 46 39 50Z",
  },
  bald: { front: "M40 56C38 48 40 42 44 40C43 46 43 51 44 56ZM80 56C82 48 80 42 76 40C77 46 77 51 76 56Z" },
};

// The neckline dips between x 50 and 70 so the neck shows.
const BODY = "M14 120C16 98 32 88 50 86C54 90 66 90 70 86C88 88 104 98 106 120Z";
const BEARD = "M40 52C40 72 48 82 60 82C72 82 80 72 80 52C78 60 74 70 66 73C62 74.5 58 74.5 54 73C46 70 42 60 40 52Z";
const INK = "#13322d";

// Mix a #rrggbb colour toward black (f < 1) or white (f > 1).
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1));
  return `rgb(${ch(n >> 16)} ${ch((n >> 8) & 255)} ${ch(n & 255)})`;
}

function Clothes({ outfit, clothes, accent }: Pick<Character, "outfit" | "clothes" | "accent">) {
  const dark = shade(clothes, 0.75);
  switch (outfit) {
    case "drape": // a saree pallu over one shoulder
      return <path d="M64 87C74 88 84 92 92 100L100 120L80 120C76 108 70 96 64 87Z" fill={accent} stroke="#f2a516" strokeWidth={2} />;
    case "shawl":
      return <path d="M14 120C16 100 30 90 46 88C48 96 50 104 52 120ZM106 120C104 100 90 90 74 88C72 96 70 104 68 120Z" fill={accent} />;
    case "collar":
      return (
        <>
          <path d="M60 92V120" stroke={dark} strokeWidth={1.5} />
          <path d="M49 86L60 92L55 99ZM71 86L60 92L65 99Z" fill={shade(clothes, 1.3)} stroke={dark} strokeWidth={1} />
        </>
      );
    case "blazer":
    case "tie":
      return (
        <>
          <path d="M50 86L60 106L70 86C66 90 54 90 50 86Z" fill={outfit === "tie" ? "#f3f6f4" : accent} />
          {outfit === "tie" && <path d="M58.5 91H61.5L62.5 103L60 107L57.5 103Z" fill={accent} />}
          <path d="M50 86L60 106L53 110L44 92ZM70 86L60 106L67 110L76 92Z" fill={dark} />
        </>
      );
    case "kurta":
      return (
        <>
          <path d="M60 89V107" stroke={accent} strokeWidth={2} />
          <circle cx={60} cy={96} r={1.3} fill={accent} />
          <circle cx={60} cy={102} r={1.3} fill={accent} />
        </>
      );
    case "hoodie":
      return (
        <>
          <path d="M43 89C46 80 74 80 77 89C70 94 50 94 43 89Z" fill={dark} />
          <path d="M55 92L54 106M65 92L66 106" stroke={accent} strokeWidth={1.5} strokeLinecap="round" />
        </>
      );
    case "tshirt":
      return null;
  }
}

function Face({ c, state }: { c: Character; state: AvatarState }) {
  const has = (x: Character["extras"][number]) => c.extras.includes(x);
  return (
    <>
      <ellipse cx={40} cy={54} rx={4} ry={6} fill={c.skin} />
      <ellipse cx={80} cy={54} rx={4} ry={6} fill={c.skin} />
      <ellipse cx={60} cy={52} rx={20} ry={24} fill={c.skin} />
      {(has("beard") || has("stubble")) && <path d={BEARD} fill={c.hairColor} opacity={has("stubble") ? 0.2 : 1} />}
      <path
        d="M48 48.5Q51.5 46 55 47.5M65 47.5Q68.5 46 72 48.5"
        stroke={shade(c.hairColor, 0.6)}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      <g className="av-gaze">
        <g className="av-blink">
          <circle cx={52} cy={54} r={2.6} fill={INK} />
          <circle cx={68} cy={54} r={2.6} fill={INK} />
        </g>
      </g>
      <path d="M60 56C59 59 58.5 61 61 61.5" stroke={shade(c.skin, 0.7)} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <circle cx={46} cy={62} r={3.5} fill="#c63a30" opacity={0.15} />
      <circle cx={74} cy={62} r={3.5} fill="#c63a30" opacity={0.15} />
      {state === "speaking" ? (
        <ellipse className="av-talk" cx={60} cy={68} rx={4.5} ry={3} fill="#5a1f1a" />
      ) : state === "thinking" ? (
        <path d="M56 68.5H63" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      ) : (
        <path d="M54 67Q60 71.5 66 67" stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none" />
      )}
      {has("mustache") && (
        <path d="M51 64.5C54 60.5 58 61 60 62.5C62 61 66 60.5 69 64.5C65 64.5 62 64 60 63.6C58 64 55 64.5 51 64.5Z" fill={c.hairColor} />
      )}
      {has("bindi") && <circle cx={60} cy={45} r={1.6} fill="#c63a30" />}
      {has("noseStud") && <circle cx={62.6} cy={60} r={0.9} fill="#f2a516" />}
      {has("studs") && (
        <>
          <circle cx={40} cy={61} r={1.8} fill="#f2a516" />
          <circle cx={80} cy={61} r={1.8} fill="#f2a516" />
        </>
      )}
      {has("hoops") && (
        <g stroke="#f2a516" strokeWidth={1.5} fill="none">
          <circle cx={39.5} cy={63} r={3} />
          <circle cx={80.5} cy={63} r={3} />
        </g>
      )}
      {has("glasses") && (
        <g stroke={INK} strokeWidth={1.8} fill="#ffffff" fillOpacity={0.2}>
          <circle cx={52} cy={54} r={6.5} />
          <circle cx={68} cy={54} r={6.5} />
          <path d="M58.5 54H61.5M45.5 53L41 52M74.5 53L79 52" fill="none" />
        </g>
      )}
      <path d={HAIR[c.hair].front} fill={c.hairColor} />
    </>
  );
}

export type AvatarState = "still" | "idle" | "listening" | "thinking" | "speaking";

// One of the fixed characters, picked from who the persona is (see lib/characters).
export function Avatar({ persona, size, state = "still" }: { persona: Persona; size: number; state?: AvatarState }) {
  const c = characterFor(persona);
  const back = HAIR[c.hair].back;
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: size, height: size }}>
      {state === "listening" && (
        <span className="absolute -inset-2 rounded-full border-4 border-coral motion-safe:animate-ping" />
      )}
      <svg
        viewBox="10 10 100 100"
        className={`size-full av-${state}`}
        style={{ background: c.bg, borderRadius: "58% 42% 55% 45% / 48% 58% 42% 52%" }}
      >
        {back && <path className="av-head" d={back} fill={c.hairColor} />}
        <rect x={52} y={66} width={16} height={26} fill={shade(c.skin, 0.85)} />
        <path d={BODY} fill={c.clothes} />
        <Clothes outfit={c.outfit} clothes={c.clothes} accent={c.accent} />
        <g className="av-head">
          <Face c={c} state={state} />
        </g>
      </svg>
    </div>
  );
}
