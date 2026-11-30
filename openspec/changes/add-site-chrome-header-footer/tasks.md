# Tasks

## 1. Query and endpoint
- [x] 1.1 `siteQuery` + `getSiteCacheTags` (ids, referenced pages, collections). Verify: groq-js fixture tests.
- [x] 1.2 `GET /api/sanity/site` with live published read, no-store on failure. Verify: endpoint contract test.
## 2. App
- [x] 2.1 `useSanitySite` (preview vs published) and layout rendering with `useCacheTag`/`useNoStore`. Verify: compiled-handler check shows tags.
## 3. Verification and docs
- [x] 3.1 Webhook coverage test (header edit, linked-page slug change, first publication). Verify: `bun run test`.
- [x] 3.2 Update `verify-cache-build.mjs` for the site read; README section. Verify: build + script pass.
