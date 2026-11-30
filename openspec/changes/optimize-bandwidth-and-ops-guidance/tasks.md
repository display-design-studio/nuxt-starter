# Tasks

## 1. Crawlers and projections
- [x] 1.1 `robots.blockAiBots: 'training'`; README opt-in for scrapers. Verify: compiled handler `/robots.txt`.
- [x] 1.2 Explicit `pageQuery` projection and types. Verify: groq-js test, live smoke.
## 2. Images
- [x] 2.1 `sanityImage` helper + `SanityPicture` component, used for logos. Verify: unit tests, SSR output.
## 3. Ops guidance
- [x] 3.1 `scripts/verify-staging.ts` (gated) with unit-tested pure parts. Verify: bun tests; skip message without env.
- [x] 3.2 README: traffic baseline procedure, reserved-content guidance, new-query checklist, staging check. Verify: review.
## 4. Verification
- [x] 4.1 Full lint, typecheck, tests, build, compiled-handler check.
