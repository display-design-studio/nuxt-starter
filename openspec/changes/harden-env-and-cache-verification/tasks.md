# Tasks

## 1. Dataset configuration
- [x] 1.1 Read `NUXT_SANITY_DATASET` (default `production`) in `nuxt.config.ts`, expose it as server-only runtime config, add to `.env.example`. Verify: build log shows the dataset; unit test of default/override.
- [x] 1.2 Parse optional string `dataset` in the webhook body; ignore foreign dataset with 200 and warning; 400 on non-string. Verify: `sanityWebhook` and `revalidateHandler` tests.

## 2. Pipeline tests
- [x] 2.1 groq-js fixture tests for home/page/sitemap queries incl. slug change and unpublish. Verify: `bun run test`.
- [x] 2.2 In-process publish → signed webhook → purge-tag test covering create, content update, slug update, delete and purge failure. Verify: `bun run test`.
- [x] 2.3 `scripts/verify-live-sanity.ts` read-only smoke (skips without project ID), run against the configured project. Verify: script output.

## 3. Docs and CI
- [x] 3.1 README: env matrix, `dataset` in the webhook projection (keep projection test green), alerting/runbook additions.
- [x] 3.2 CI runs the new tests; final `lint`, `typecheck`, `test`, Netlify build and `verify-cache-build.mjs` all pass.
