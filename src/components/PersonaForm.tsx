"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { LANGUAGES, PersonaSchema, VOICES, type Persona } from "@/lib/schemas";
import { deletePersona, savePersona, usePersonas } from "@/lib/storage";
import { TEMPLATES, newPersona } from "@/lib/templates";
import { Avatar } from "./Avatar";
import { BackIcon } from "./icons";
import { NotFound } from "./NotFound";

export function PersonaForm() {
  const { id } = useParams<{ id: string }>();
  const personas = usePersonas();
  if (!personas) return null;

  const existing = personas.find((p) => p.id === id);
  if (id !== "new" && !existing) return <NotFound />;
  return <Editor key={id} existing={existing} />;
}

const field =
  "mt-2 w-full rounded-2xl border-2 border-line bg-white px-4 py-3 outline-none focus:border-teal placeholder:text-ink-soft";

function Editor({ existing }: { existing?: Persona }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Persona>(() => existing ?? newPersona());
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Persona>(key: K, value: Persona[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setError("");
  };

  function save(e: FormEvent) {
    e.preventDefault();
    const parsed = PersonaSchema.safeParse(draft);
    if (!parsed.success) {
      setError("Give them a name.");
      nameRef.current?.focus();
      return;
    }
    try {
      savePersona(parsed.data);
    } catch {
      setError("Could not save. Your phone's storage may be full.");
      return;
    }
    if (existing) router.back();
    else router.replace(`/talk/${parsed.data.id}`);
  }

  function remove() {
    if (!existing || !confirm(`Delete ${existing.name}? This cannot be undone.`)) return;
    deletePersona(existing.id);
    router.replace("/");
  }

  return (
    <main className="mx-auto max-w-md px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center gap-2">
        <Link
          href="/"
          aria-label="Back to your personas"
          className="-ml-3 grid size-12 place-items-center rounded-full active:bg-sage"
        >
          <BackIcon />
        </Link>
        <h1 className="font-display text-2xl font-bold">{existing ? `Edit ${existing.name}` : "New persona"}</h1>
        <div className="ml-auto">
          <Avatar persona={draft} size={64} state="idle" />
        </div>
      </header>

      {!existing && (
        <section aria-labelledby="examples" className="mt-4">
          <h2 id="examples" className="text-ink-soft">
            Start from an example, then make it yours:
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => {
                  setDraft((d) => ({ ...d, ...t.fields }));
                  setError("");
                }}
                className="h-11 rounded-full border-2 border-line bg-white px-4 font-semibold transition-colors duration-100 active:bg-sage"
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>
      )}

      <form onSubmit={save} noValidate className="mt-6 space-y-6">
        <div>
          <label htmlFor="name" className="font-semibold">
            Name
          </label>
          <input
            id="name"
            ref={nameRef}
            value={draft.name}
            maxLength={40}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Mr. Mehta"
            enterKeyHint="next"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "form-error" : undefined}
            className={field}
          />
        </div>

        <div>
          <label htmlFor="relationship" className="font-semibold">
            Who are they to you?
          </label>
          <input
            id="relationship"
            value={draft.relationship}
            maxLength={60}
            onChange={(e) => set("relationship", e.target.value)}
            placeholder="boss, mother, ex, landlord"
            enterKeyHint="next"
            aria-describedby="relationship-hint"
            className={field}
          />
          <p id="relationship-hint" className="mt-1 text-ink-soft">
            Their picture follows this, the name and the voice.
          </p>
        </div>

        <div>
          <label htmlFor="personality" className="font-semibold">
            Personality
          </label>
          <textarea
            id="personality"
            value={draft.personality}
            maxLength={600}
            rows={3}
            onChange={(e) => set("personality", e.target.value)}
            placeholder="Impatient, never says thank you, but listens to facts."
            className={`${field} field-sizing-content`}
          />
        </div>

        <div>
          <label htmlFor="speakingStyle" className="font-semibold">
            How they talk
          </label>
          <textarea
            id="speakingStyle"
            value={draft.speakingStyle}
            maxLength={400}
            rows={2}
            onChange={(e) => set("speakingStyle", e.target.value)}
            placeholder="Short sentences. Mixes Hindi and English."
            className={`${field} field-sizing-content`}
          />
        </div>

        <div>
          <label htmlFor="background" className="font-semibold">
            Background
          </label>
          <textarea
            id="background"
            value={draft.background}
            maxLength={1000}
            rows={3}
            onChange={(e) => set("background", e.target.value)}
            placeholder="What is going on between you, and what they care about."
            className={`${field} field-sizing-content`}
          />
        </div>

        <div>
          <label htmlFor="language" className="font-semibold">
            Language they reply in
          </label>
          <select
            id="language"
            value={draft.language}
            onChange={(e) => set("language", e.target.value as Persona["language"])}
            className={`${field} h-13 py-0`}
          >
            <option value="auto">Same as I speak</option>
            {Object.entries(LANGUAGES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="voice" className="font-semibold">
            Voice
          </label>
          <select
            id="voice"
            value={draft.voice}
            onChange={(e) => set("voice", e.target.value as Persona["voice"])}
            className={`${field} h-13 py-0`}
          >
            {Object.entries(VOICES).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pace" className="flex justify-between font-semibold">
            <span>Speed</span>
            <span className="font-normal text-ink-soft">{draft.pace.toFixed(1)}x</span>
          </label>
          <input
            id="pace"
            type="range"
            min={0.5}
            max={2}
            step={0.1}
            value={draft.pace}
            onChange={(e) => set("pace", Number(e.target.value))}
            className="mt-3 w-full accent-teal"
          />
        </div>

        <div>
          <label htmlFor="pitch" className="flex justify-between font-semibold">
            <span>Pitch</span>
            <span className="font-normal text-ink-soft">
              {draft.pitch === 0 ? "normal" : draft.pitch > 0 ? "higher" : "lower"}
            </span>
          </label>
          <input
            id="pitch"
            type="range"
            min={-0.5}
            max={0.5}
            step={0.1}
            value={draft.pitch}
            onChange={(e) => set("pitch", Math.round(Number(e.target.value) * 10) / 10)}
            className="mt-3 w-full accent-teal"
          />
        </div>

        {error && (
          <p id="form-error" role="alert" className="text-coral">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="h-13 w-full rounded-full bg-marigold font-display text-lg font-bold transition-transform duration-100 active:scale-[0.98]"
        >
          {existing ? "Save changes" : "Save and start talking"}
        </button>

        {existing && (
          <button
            type="button"
            onClick={remove}
            className="h-12 w-full rounded-full font-semibold text-coral transition-colors duration-100 active:bg-sage"
          >
            Delete {existing.name}
          </button>
        )}
      </form>
    </main>
  );
}
