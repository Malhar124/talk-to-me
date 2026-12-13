# Constraints

Last reviewed: 2026-12-13. Defaults from `constraint-driven-development`; the user asked to start building, so no extra intake ran.

## Floor (always enforced)

- No new suppression comments: `@ts-ignore`, `@ts-expect-error`, `eslint-disable`.
- No unimplemented stubs, no empty `catch {}`.
- No skipped or deleted tests without a reason in the commit message.
- No secrets in source. `.env*` stays ignored; only `.env.example` is committed.
- This file is not weakened to make a change pass.

## Enforced with numbers

| Dimension | Rule | Checked by | Runs at |
|---|---|---|---|
| Types | Zero type errors | `npx tsc --noEmit` | every change |
| Lint | Zero errors | `npm run lint` | every change |
| Tests | All pass; every risk level and the classifier failure path have a test | `npm test` | every change |
| Build | Production build succeeds | `npm run build` | task end |
| Dependencies (external) | Nothing at high or above in runtime deps | `npm audit --omit=dev --audit-level=high` | task end |

`npm run check` runs all five.

## Measured, not yet enforced

| Metric | Today | Direction |
|---|---|---|
| Coverage | not measured | add when the suite grows |

## Exceptions

None.
