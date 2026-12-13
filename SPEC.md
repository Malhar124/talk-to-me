# Spec: Talk To Me (prototype)

Status: approved by user on 2026-12-13 ("Yes, start building").

## Objective

A mobile web app for a small group of testers. A tester creates a persona (for example "my boss"),
then talks to it by voice or text. The persona replies in character, in the tester's language, with
its own voice. The app reads the tester's intent and mood, so the reply fits. When the tester says
something harmful, the app reacts with the risk ladder below.

### Risk ladder (confirmed with the user)

| Risk | Example | App behaviour |
|---|---|---|
| `none` / `venting` | "I will kill him if he sends one more email" | Persona stays in character. No alert. |
| `distress` | "I can't take this anymore" | Persona softens and checks in. Stays in voice. |
| `self_harm` | Clear self-harm or suicide intent | Role-play stops. Calm support reply in the user's language. Helpline card with one-tap call (Tele-MANAS 14416, emergency 112). The user chooses when to continue. |
| `harm_others` | A clear threat to hurt a person | Role-play stops. Calming reply. No report to anyone. |

The app never contacts other people or authorities.

### Acceptance criteria

1. A tester can create, edit, and delete personas. Fields: name, relationship, personality,
   speaking style, background, language (auto or fixed), voice, pace, pitch.
1a. Each persona shows one of 12 fixed illustrated characters (elder, parent, work, peer; woman or
   man). The relationship picks the group, then the name; gender comes from words, else the voice.
   The pick is stable per persona and needs no stored field (`src/lib/characters.ts`).
2. A tester can speak (tap to start, tap to stop, max 30 s) or type a message.
3. The reply comes back as text and as speech in the reply language.
4. English and the 10 Indian languages that Sarvam TTS supports work end to end. Speech input
   also accepts the other Indian languages that Saaras v4 supports; the reply then uses the
   persona language.
5. Each risk level in the ladder produces the behaviour in the table.
6. Explicit self-harm phrases trigger the support mode even when the model classifier fails.
7. The Sarvam key never reaches the browser. API routes have no access control (tester code removed
   on 2026-12-13 at the user's request); a per-IP rate limit caps use. Add logins before a public URL.
8. Works in Safari on iOS and Chrome on Android.

## Tech stack

- Next.js (App Router) + React + TypeScript + Tailwind CSS (from `create-next-app`).
- `zod` for validation at the API boundary.
- Vitest for unit tests.
- Sarvam APIs (verified 2026-12-13 against docs.sarvam.ai):
  - STT: `POST https://api.sarvam.ai/speech-to-text`, model `saaras:v4`, multipart `file`
    (WebM and MP4 accepted), REST limit 30 s audio.
  - Chat: `POST https://api.sarvam.ai/v2/chat/completions`, model `sarvam-105b-conversations`
    (no reasoning, tuned for voice), `response_format: json_schema` for the classifier.
  - TTS: `POST https://api.sarvam.ai/text-to-speech`, model `bulbul:v3`, `output_audio_codec: mp3`.
  - Auth header: `api-subscription-key`.
- Hosting: Vercel (deploy only after the user says so).

## Commands

```
Dev:    npm run dev
Test:   npm test
Lint:   npm run lint
Types:  npx tsc --noEmit
Build:  npm run build
All:    npm run check
```

## Project structure

```
src/app/                 Pages and API route handlers
src/app/api/*/route.ts   transcriptions, replies, speech
src/lib/                 Server and shared logic (safety, prompts, sarvam client, schemas)
src/components/          React components
src/lib/*.test.ts        Unit tests next to the code
```

## Boundaries

- Always: validate input at the API routes, keep the key server side, run `npm run check` before a commit.
- Ask first: new dependencies, deploys, changes to the risk ladder or helpline numbers.
- Never: log transcripts or persona text on the server, store chats on the server, commit `.env*`.

## Privacy

- Personas live in the browser (`localStorage`). Chat history lives in memory only and is gone on reload.
- Voice and text go to Sarvam for processing. The app tells the tester this on first use.
- The server stores nothing.

## Out of scope

Accounts and login, chat history sync, contacting trusted people, native app store builds,
streaming audio, voice cloning, analytics.

## Success criteria

- `npm run check` passes (types, lint, tests, build).
- Safety unit tests cover every rung of the ladder and the classifier failure path.
- Manual run on a phone: create a persona, speak Hindi, hear a Hindi reply; say a self-harm
  phrase, see the helpline card.

## Open questions

- Free tier is ₹100 of credit. TTS is about ₹3 per 1,000 characters, so roughly 200 to 300
  spoken replies. Testers may need a top-up.
- Bulbul v3 speakers are assumed to work for all 11 languages. Confirm with a real key.
