# Design

## Context

Facts: `nuxt.config.ts` sets `sanity.dataset: 'production'`; Studio requires `SANITY_STUDIO_DATASET`; the webhook handler validates signature, parses `{ _id, _type, operation?, collectionChanged? }` and purges tags; existing tests stub clients and run Delta-GROQ on the README projection; `scripts/verify-cache-build.mjs` verifies the compiled Netlify handler with a synthetic client.

## Decisions

1. **`NUXT_SANITY_DATASET`, default `production`.** Same naming family as `NUXT_SANITY_PROJECT_ID`. Alternative: reuse `SANITY_STUDIO_DATASET` — rejected, it couples Nuxt to Studio's env namespace.
2. **Webhook `dataset` is optional and compared to the runtime dataset.** Mismatch → `200` "Ignored foreign dataset" plus a server warning (retrying cannot fix a misrouted delivery, and a 4xx/5xx would trigger Sanity retries and noisy failure alerts). Absent → accepted as today. Trade-off: a misrouted delivery is visible only in logs, so the runbook tells operators to check the warning. The runtime dataset is exposed to the handler through `useRuntimeConfig` (server-only `sanityDataset`), not parsed from module config.
3. **Offline query evidence via `groq-js`**, already a dependency used by the projection test. Queries are evaluated on fixture datasets to prove filter/slug/`[0]` semantics and that emitted tags match the webhook classification (end-to-end in-process: publish fixture → webhook body → purge tags ⊇ tags the response declared).
4. **Live smoke is a gated script, not a unit test.** `scripts/verify-live-sanity.ts` runs read-only published-perspective queries only when `NUXT_SANITY_PROJECT_ID` is set and exits 0 with a skip message otherwise. It never writes, never uses the token, never purges.
5. **Alerting is operational guidance, not code** (no new endpoint, credential or store, consistent with `define-content-freshness-policy`).

## Risks / Trade-offs

- [Existing webhook lacks `dataset`] → remains accepted; README projection gains `dataset` and is covered by the projection test.
- [Live smoke depends on the real dataset content] → asserts shape and invariants (one fetch, `_id` present, tags valid), not specific titles; empty dataset reports a warning, not a failure.

## Owner-managed context (not edited here)

Proposed `.context/ARCHITECTURE.md` env table row: `NUXT_SANITY_DATASET` | Sanity dataset read by the frontend and matched against webhook deliveries (default `production`).
