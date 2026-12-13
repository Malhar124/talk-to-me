"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ApiError, checkCode } from "@/lib/client";
import { HELPLINE } from "@/lib/prompts";
import { setAccessCode, useAccessCode } from "@/lib/storage";

/** Shows the tester gate until this device has a working tester code. */
export function Gated({ children }: { children: ReactNode }) {
  const code = useAccessCode();
  if (code === undefined) return null; // server render: storage is not readable yet
  return code ? children : <Gate />;
}

function Gate() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = code.trim();
    if (!value) return setError("Enter the tester code you got from the team.");
    setBusy(true);
    setError("");
    try {
      if (await checkCode(value)) setAccessCode(value);
      else setError("That code is not right. Check it and try again.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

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
          <li>Conversations are not saved. They are gone when you leave the chat.</li>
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

      <form onSubmit={submit} noValidate className="mt-auto pt-8">
        <label htmlFor="code" className="block font-semibold">
          Tester code
        </label>
        <input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "code-error" : undefined}
          className="mt-2 h-12 w-full rounded-2xl border-2 border-line bg-white px-4 outline-none focus:border-teal"
        />
        {error && (
          <p id="code-error" role="alert" className="mt-2 text-coral">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-4 h-13 w-full rounded-full bg-marigold font-display text-lg font-bold transition-transform duration-100 active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? "Checking…" : "Start"}
        </button>
      </form>
    </main>
  );
}
