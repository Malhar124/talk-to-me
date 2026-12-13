# Tasks

## Task 1: Scaffold and quality bar
- Acceptance: Next.js app runs; `npm run check` runs types, lint, tests, build; CONSTRAINTS.md exists; `.env.example` has placeholders.
- Verify: `npm run check`
- Files: package.json, CONSTRAINTS.md, .env.example, next.config.ts, vitest.config.ts

## Task 2: Safety core (TDD)
- Acceptance: keyword floor detects explicit self-harm in English, Hinglish, and Indian scripts; risk merge picks the higher risk; mode follows the ladder; support mode is sticky.
- Verify: `npm test -- safety`
- Files: src/lib/safety.ts, src/lib/safety.test.ts

## Task 3: Schemas, prompts, Sarvam client
- Acceptance: zod schemas for persona and requests; classifier output parsed defensively; prompts per mode; client maps Sarvam errors to our error codes.
- Verify: `npm test`
- Files: src/lib/schemas.ts, src/lib/prompts.ts, src/lib/sarvam.ts, tests

## Task 4: API routes
- Acceptance: three routes with rate limit, validation, generic errors (access code removed 2026-12-13); classifier failure path returns a safe reply.
- Verify: `npm test -- routes`
- Files: src/app/api/*/route.ts, src/lib/http.ts, tests

### Checkpoint A (done)
- [x] `npm run check` passes
- [x] Routes answer with mocked Sarvam

## Task 5: Welcome notice and persona management
- Acceptance: first run shows the privacy notice (no tester code since 2026-12-13); persona list, create, edit, delete; two starter templates.
- Verify: browser check at mobile size
- Files: src/app/page.tsx, src/components/*, src/lib/storage.ts

## Task 6: Talk screen and crisis card (done; now voice-first, see Task 7)
- Acceptance: turn end to end; reply shown; crisis card with call buttons; continue button leaves support mode.
- Verify: browser check with mocked API
- Files: src/app/talk/[id]/page.tsx, src/components/*

## Task 7: Voice agent (changed 2026-12-13: the user asked for a voice agent)
- Acceptance: one tap starts a hands-free call; silence detection ends each turn; reply plays aloud and listening resumes; talking over the persona interrupts it; typing shows only when the mic is blocked or missing; leaving the screen or app ends the call and turns the mic off; works in iOS Safari (audio unlock).
- Verify: browser check; phone check by the user
- Files: src/components/*, src/lib/audio.ts

### Checkpoint B
- [x] End-to-end flow works in a 390 px browser with a fake mic and mocked API
- [ ] Real phones (iOS Safari, Android Chrome) with real Sarvam keys: silence thresholds, echo during barge-in, speaker volume on iOS while the mic is open

## Task 8: Review, docs, commit
- Acceptance: review findings fixed or reported; README with setup; atomic commits.
- Verify: `npm run check`
