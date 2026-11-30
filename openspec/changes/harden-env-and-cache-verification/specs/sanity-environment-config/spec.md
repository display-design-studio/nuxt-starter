# Spec Delta

## Purpose

Keep the frontend, preview and cache webhook bound to the same Sanity project and dataset, with a safe default.

## ADDED Requirements

### Requirement: Dataset is configurable with a production default

The system SHALL read published and preview content from the dataset named by `NUXT_SANITY_DATASET`, and SHALL use `production` when it is unset or empty.

#### Scenario: Unset dataset
- **WHEN** `NUXT_SANITY_DATASET` is not set
- **THEN** content reads target the `production` dataset, as before this change

#### Scenario: Staging dataset
- **WHEN** `NUXT_SANITY_DATASET` is set to `staging`
- **THEN** public reads, the sitemap source and preview reads all target `staging`

### Requirement: Webhook deliveries from another dataset are not applied

When a signed webhook body includes a `dataset` that differs from the configured dataset, the system SHALL acknowledge it without purging any cache entry. A body without `dataset` SHALL be handled exactly as before.

#### Scenario: Foreign dataset delivery
- **WHEN** a validly signed delivery names dataset `staging` while the deployment uses `production`
- **THEN** no purge occurs and the response is a non-retryable success that states the delivery was ignored

#### Scenario: Matching or absent dataset
- **WHEN** a validly signed delivery names the configured dataset, or names none
- **THEN** it is processed under the existing invalidation rules

#### Scenario: Invalid dataset value
- **WHEN** the signed body contains a non-string `dataset`
- **THEN** the request fails with a 400 invalid-metadata error and no purge occurs
