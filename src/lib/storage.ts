import { useSyncExternalStore } from "react";
import { PersonaSchema, type Persona } from "./schemas";

// Personas and the tester code live on this device only. Chats are never stored.
const PERSONAS_KEY = "ttm.personas.v1";
// shortcut: a shared, low-value tester code in localStorage; replace with real sessions before launch.
const CODE_KEY = "ttm.code.v1";

const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb); // other tabs
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function write(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value); // throws when storage is full; callers show the error
  listeners.forEach((l) => l());
}

// localStorage is editable by the user: keep only entries that still pass the schema.
export function parsePersonas(raw: string | null): Persona[] {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.flatMap((p) => {
      const r = PersonaSchema.safeParse(p);
      return r.success ? [r.data] : [];
    });
  } catch {
    return [];
  }
}

let cachedRaw: string | null | undefined;
let cachedList: Persona[] = [];
function personasSnapshot() {
  const raw = localStorage.getItem(PERSONAS_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = parsePersonas(raw);
  }
  return cachedList; // same reference until storage changes, as useSyncExternalStore needs
}

/** undefined while rendering on the server, before the browser storage is read. */
export function usePersonas(): Persona[] | undefined {
  return useSyncExternalStore(subscribe, personasSnapshot, () => undefined);
}

export function savePersona(p: Persona) {
  const list = personasSnapshot();
  const next = list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p];
  write(PERSONAS_KEY, JSON.stringify(next));
}

export function deletePersona(id: string) {
  write(PERSONAS_KEY, JSON.stringify(personasSnapshot().filter((p) => p.id !== id)));
}

export function useAccessCode(): string | null | undefined {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(CODE_KEY), () => undefined);
}

export function setAccessCode(code: string | null) {
  write(CODE_KEY, code);
}
