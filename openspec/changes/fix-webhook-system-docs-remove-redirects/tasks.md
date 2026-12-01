# Tasks

## 1. Webhook
- [x] 1.1 Accept `sanity.*` types, return no tags, answer 200. Verify: webhook and handler tests.
- [x] 1.2 README: filter that excludes system documents. Verify: review.
## 2. Remove redirects
- [x] 2.1 Remove endpoint, query, tags, page lookup, params validation, types, tests, scripts and README. Verify: lint, typecheck, tests, compiled-handler check.
- [x] 2.2 Remove the `redirect` type in sanity-starter. Verify: studio lint/typecheck/typegen.
## 3. Chrome links
- [x] 3.1 Query returns `type` and locale-free href; remove `$prefix`/`localePrefix`. Verify: groq-js tests.
- [x] 3.2 `SiteLink` component and layout use `NuxtLinkLocale`/`NuxtLink`. Verify: compiled-handler check on `/it/chi-siamo`, which fails with plain anchors.
