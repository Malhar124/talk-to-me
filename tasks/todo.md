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
- Acceptance: three routes with access code check, rate limit, validation, generic errors; classifier failure path returns a safe reply.
- Verify: `npm test -- routes`
- Files: src/app/api/*/route.ts, src/lib/http.ts, tests

### Checkpoint A
- [ ] `npm run check` passes
- [ ] Routes answer with mocked Sarvam

## Task 5: Gate and persona management
- Acceptance: first run asks for tester code and shows the privacy notice; persona list, create, edit, delete; two starter templates.
- Verify: browser check at mobile size
- Files: src/app/page.tsx, src/components/*, src/lib/storage.ts

## Task 6: Talk screen (text) and crisis card
- Acceptance: text turn end to end; reply shown; crisis card with call buttons; continue button leaves support mode.
- Verify: browser check with mocked API
- Files: src/app/talk/[id]/page.tsx, src/components/*

## Task 7: Voice in and out
- Acceptance: tap to record (max 30 s), transcribe, reply, play speech; works in iOS Safari (audio unlock); mic denied shows a clear message.
- Verify: browser check; phone check by the user
- Files: src/components/*, src/lib/audio.ts

### Checkpoint B
- [ ] End-to-end flow works in a mobile browser

## Task 8: Review, docs, commit
- Acceptance: review findings fixed or reported; README with setup; atomic commits.
- Verify: `npm run check`
