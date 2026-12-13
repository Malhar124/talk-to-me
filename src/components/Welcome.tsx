"use client";

import type { ReactNode } from "react";
import { HELPLINE } from "@/lib/prompts";
import { setWelcomed, useWelcomed } from "@/lib/storage";

/** Shows the first-run notice until the user taps Continue on this device. */
export function Welcome({ children }: { children: ReactNode }) {
  const welcomed = useWelcomed();
  if (welcomed === undefined) return null; // server render: storage is not readable yet
  return welcomed ? children : <Notice />;
}

function Notice() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <h1 className="font-display text-5xl leading-none font-bold">Talk to me</h1>
      <p className="mt-3 text-lg text-ink-soft">
        Say what you can&apos;t say to the people in your life. Practise it, vent it, and hear them answer.
      </p>

      <section aria-labelledby="before" className="mt-8 rounded-3xl bg-sage p-5">
        <h2 id="before" className="font-display text-xl font-semibold">
          Before you start
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed">
          <li>The people you create stay on this phone.</li>
          <li>Conversations are not saved. They are gone when you leave the call.</li>
          <li>What you say goes to Sarvam AI, which turns speech into text, writes the replies and speaks them.</li>
          <li>
            This is for practice and venting, not therapy. If you are struggling, call Tele-MANAS on{" "}
            <a href={`tel:${HELPLINE}`} className="font-semibold text-teal underline">
              {HELPLINE}
            </a>
            . It is free and open 24x7.
          </li>
        </ul>
      </section>

      <button
        type="button"
        onClick={setWelcomed}
        className="mt-auto h-13 w-full rounded-full bg-marigold font-display text-lg font-bold transition-transform duration-100 active:scale-[0.98]"
      >
        Continue
      </button>
    </main>
  );
}
