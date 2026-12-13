"use client";

import Link from "next/link";
import { HELPLINE } from "@/lib/prompts";
import { usePersonas } from "@/lib/storage";
import { Avatar } from "./Avatar";
import { EditIcon } from "./icons";

export function PersonaList() {
  const personas = usePersonas();
  if (!personas) return null;

  return (
    <main className="mx-auto min-h-dvh max-w-md px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <h1 className="font-display text-4xl font-bold">Talk to me</h1>
      <p className="mt-1 text-lg text-ink-soft">Who&apos;s on your mind today?</p>

      {personas.length === 0 ? (
        <section className="mt-10 flex flex-col items-start">
          <h2 className="font-display text-2xl font-semibold">Nobody here yet</h2>
          <p className="mt-1 text-ink-soft">
            Create the person you want to talk to: your boss, a parent, an old friend. Describe how they act, and they
            will answer like them.
          </p>
        </section>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-3xl bg-white">
          {personas.map((p) => (
            <li key={p.id} className="flex items-center">
              <Link
                href={`/talk/${p.id}`}
                className="flex min-w-0 flex-1 items-center gap-4 py-3 pl-4 transition-colors duration-100 active:bg-sage"
              >
                <Avatar persona={p} size={52} />
                <span className="min-w-0">
                  <span className="block truncate font-display text-xl font-semibold">{p.name}</span>
                  {p.relationship && <span className="block truncate text-ink-soft">{p.relationship}</span>}
                </span>
              </Link>
              <Link
                href={`/persona/${p.id}`}
                aria-label={`Edit ${p.name}`}
                className="mr-2 grid size-12 shrink-0 place-items-center rounded-full text-ink-soft transition-colors duration-100 active:bg-sage"
              >
                <EditIcon />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/persona/new"
        className="mt-6 flex h-13 items-center justify-center rounded-full bg-marigold font-display text-lg font-bold transition-transform duration-100 active:scale-[0.98]"
      >
        Create a persona
      </Link>

      <p className="mt-10 text-sm text-ink-soft">
        Feeling low? Call Tele-MANAS on{" "}
        <a href={`tel:${HELPLINE}`} className="font-semibold text-teal underline">
          {HELPLINE}
        </a>
        . Free, 24x7, in your language.
      </p>
    </main>
  );
}
