# Spec Delta

## Purpose

Provide repeatable evidence that the query, cache-tagging, webhook and purge pipeline works.

## ADDED Requirements

### Requirement: Queries are verified against data

The automated test suite SHALL evaluate the home, page and sitemap queries on fixture datasets and confirm the selected documents, the null result for unknown slugs, and the effect of slug change and unpublish.

#### Scenario: Slug change
- **WHEN** a page's slug changes in the fixture dataset
- **THEN** the old slug yields no page, the new slug yields it, and the sitemap lists only the new path

### Requirement: Invalidation covers declared dependencies

For each fixture publication (create, content update, slug update, delete) the suite SHALL confirm that the tags purged by a signed webhook delivery include every dependency tag previously declared by affected cached responses.

#### Scenario: Content-only edit
- **WHEN** a signed update with `collectionChanged: false` is delivered for page A
- **THEN** only `doc:A` is purged and page B's tags are untouched

#### Scenario: Purge failure
- **WHEN** the provider purge fails
- **THEN** the delivery gets a retryable 503 and is never acknowledged as purged

### Requirement: Real project smoke check is read-only and optional

A smoke script SHALL, when a project ID is configured, run the production queries against the real published dataset using only anonymous reads, and SHALL skip with an explanatory message otherwise. It SHALL NOT write documents, use tokens or trigger purges.

#### Scenario: No project configured
- **WHEN** `NUXT_SANITY_PROJECT_ID` is unset
- **THEN** the script exits successfully after reporting it was skipped
