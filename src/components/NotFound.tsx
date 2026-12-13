import Link from "next/link";

export function NotFound() {
  return (
    <main className="mx-auto max-w-md px-5 pt-16">
      <h1 className="font-display text-3xl font-bold">Persona not found</h1>
      <p className="mt-2 text-ink-soft">It may have been deleted, or it was made on another phone.</p>
      <Link href="/" className="mt-6 inline-block font-semibold text-teal underline">
        Go to your personas
      </Link>
    </main>
  );
}
