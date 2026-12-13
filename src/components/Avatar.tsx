import type { Persona } from "@/lib/schemas";

// Each pair passes 4.5:1 for the initials (checked with the WCAG formula).
const COLORS = [
  { bg: "#f2a516", fg: "#13322d" },
  { bg: "#1f6f63", fg: "#ffffff" },
  { bg: "#2f6fb5", fg: "#ffffff" },
  { bg: "#3f7a2a", fg: "#ffffff" },
  { bg: "#7a3e6e", fg: "#ffffff" },
  { bg: "#8fd3c1", fg: "#13322d" },
];

function colorFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

// First letter of the first two words. Array.from keeps Indic and emoji letters whole.
function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? "")
    .join("")
    .toUpperCase();
}

export type AvatarState = "still" | "idle" | "listening" | "thinking" | "speaking";

export function Avatar({ persona, size, state = "still" }: { persona: Persona; size: number; state?: AvatarState }) {
  const c = colorFor(persona.id);
  const motion = {
    still: "",
    idle: "avatar-idle",
    listening: "",
    thinking: "motion-safe:animate-pulse",
    speaking: "avatar-speaking",
  }[state];
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: size, height: size }}>
      {state === "listening" && (
        <span className="absolute -inset-2 rounded-full border-4 border-coral motion-safe:animate-ping" />
      )}
      <div
        className={`grid size-full place-items-center font-display font-bold ${motion}`}
        style={{
          background: c.bg,
          color: c.fg,
          fontSize: size * 0.36,
          borderRadius: "58% 42% 55% 45% / 48% 58% 42% 52%",
        }}
      >
        {initials(persona.name)}
      </div>
    </div>
  );
}
