# Implementation Plan: Talk To Me

Spec: `../SPEC.md`. Tasks: `todo.md`.

## Architecture decisions

- One Next.js app. The browser never sees the Sarvam key; three API routes proxy Sarvam.
- One turn = `POST /api/transcriptions` (voice only) -> `POST /api/replies` -> `POST /api/speech`.
  Text input skips the first call. Separate routes keep each call small and let text work without audio.
- Safety runs before the persona, in code, not inside the persona prompt:
  1. Keyword floor: explicit self-harm phrases (several languages) force `self_harm`.
  2. Classifier call (JSON schema): risk, intent, emotion, reply language.
  3. Final risk = the higher of the two. Classifier failure falls back to the keyword floor.
  4. The mode decides which prompt writes the reply: persona, check-in, support, or de-escalate.
- The persona prompt gets the classifier intent and emotion. This is the "better intent" feature.
- Persona text is user input. It goes only into the persona prompt, never into the classifier.
- Personas in `localStorage`, chat in memory. The server stores nothing.
- No tester gate (removed 2026-12-13 at the user's request). A one-time welcome notice covers privacy and the helpline.

## API contract

All errors: `{ "error": { "code": string, "message": string } }`.
Codes: 400 bad input, 413 too large, 429 rate limit, 502 upstream failure, 503 credits used up, 500 config.

| Route | Request | Response 200 |
|---|---|---|
| `POST /api/transcriptions` | multipart `audio` (audio/*, max 2 MB) | `{ text, languageCode }` |
| `POST /api/replies` | `{ persona, history[], text, languageHint?, supportMode }` | `{ reply, risk, intent, emotion, language, mode }` |
| `POST /api/speech` | `{ text, language, voice, pace, pitch }` | `audio/mpeg` bytes |

## Phases

1. Foundation: scaffold, checks, constraints (Task 1).
2. Safety core and server: Tasks 2 to 4. Highest risk goes first.
3. UI: Tasks 5 to 7.
4. Review, docs, commit: Task 8.

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Classifier misses a crisis | High | Keyword floor, sticky support mode, persona prompt also told never to encourage harm |
| Keyword false positive | Low | Card is gentle; user can continue with one tap |
| iOS blocks audio playback after async work | Med | Unlock one reused `<audio>` element during the tap |
| Free credits run out | Med | Short replies (max ~300 chars), clear 402 message in UI |
| Anyone with the URL can spend credits (no access control) | Med | Run locally or share the URL privately; per-IP rate limit; add logins before a public URL |
| In-memory rate limit is per instance | Low | Marked `shortcut:`; move to a shared store before a wider launch |
