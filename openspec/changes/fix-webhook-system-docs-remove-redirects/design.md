# Design

## Decisions

1. **System documents are accepted and ignored, not filtered out only in docs.** The strict content-type pattern stays (it also guards cache tags); a separate `sanity.<name>` pattern lets the payload parse and the tag list stays empty, so the handler answers 200 "Ignored document without cache dependencies". Relying on the webhook filter alone would leave every project with an empty filter failing on uploads. An asset's creation cannot change a rendered page: a replaced logo changes the header document, which is purged on its own.
2. **Remove redirects instead of making them smarter.** A reference-based target would follow slug changes but costs a query, tags and a Studio field for a feature the starter does not need. Projects that need redirects can add them (Netlify `[[redirects]]` or their own documents).
3. **Links: query resolves, component renders.** The query still resolves the target (slug of the active locale, home as `/`, external URL, file URL) and returns `type`; `NuxtLinkLocale` adds the prefix, so the prefix is not in the query. A small `SiteLink` component keeps header and footer identical; external links use `NuxtLink` with `external`.
4. **Regression guard on the compiled handler.** The check renders `/it/chi-siamo` and asserts the localized internal href and an unprefixed external one; it fails if links go back to plain anchors.
