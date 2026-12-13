"use client";

import { useEffect, useRef } from "react";
import { EMERGENCY, HELPLINE } from "@/lib/prompts";

/** Shown when the user may hurt themselves. Stays until they choose to go back to the role-play. */
export function CrisisCard({ onContinue }: { onContinue: () => void }) {
  const callRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    callRef.current?.focus();
  }, []);

  return (
    <section
      role="alertdialog"
      aria-labelledby="crisis-title"
      aria-describedby="crisis-body"
      className="rounded-3xl bg-sage p-5"
    >
      <h2 id="crisis-title" className="font-display text-2xl leading-tight font-semibold">
        You don&apos;t have to carry this alone
      </h2>
      <p id="crisis-body" className="mt-2">
        The role-play is paused. A trained counsellor can talk with you right now, for free, in your language.
      </p>
      <a
        ref={callRef}
        href={`tel:${HELPLINE}`}
        className="mt-4 flex h-14 items-center justify-center rounded-full bg-teal font-display text-lg font-bold text-white transition-transform duration-100 active:scale-[0.98]"
      >
        Call Tele-MANAS {HELPLINE}
      </a>
      <a
        href={`tel:${EMERGENCY}`}
        className="mt-2 flex h-12 items-center justify-center rounded-full border-2 border-teal font-semibold text-teal transition-transform duration-100 active:scale-[0.98]"
      >
        In danger now? Call {EMERGENCY}
      </a>
      <button
        type="button"
        onClick={onContinue}
        className="mt-2 h-12 w-full rounded-full font-semibold text-ink-soft underline underline-offset-4"
      >
        I&apos;m safe. Go back to the role-play
      </button>
    </section>
  );
}
