# Tasks

## 1. Locales and alternates
- [x] 1.1 Enable `it` in `LOCALES`; README section on bilingual template and single-language trimming. Verify: build, `/it` renders.
- [x] 1.2 Register per-locale slugs in the page and expose slug in the page result. Verify: compiled-handler check finds hreflang and the translated path.
## 2. Redirects
- [x] 2.1 `redirectQuery`, path validation, `GET /api/sanity/redirect` with tags. Verify: groq-js + endpoint tests.
- [x] 2.2 Page miss → redirect lookup → 301/302 with tags. Verify: compiled-handler check (status, location, tags, 404 otherwise).
## 3. Sitemap
- [x] 3.1 Tag sitemap routes with `collection:page`; module cache 600 s. Verify: route-rule tests; compiled handler shows header.
## 4. Studio (sanity-starter)
- [x] 4.1 Presentation per-language locations/documents; `redirect` document type, structure entry, query. Verify: studio lint/typegen.
## 5. Verification
- [x] 5.1 Full lint, typecheck, tests, build, compiled-handler and live smoke.
