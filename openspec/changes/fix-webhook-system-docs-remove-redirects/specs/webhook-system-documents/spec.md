# Spec Delta

## Purpose

Keep Sanity's own documents from producing failed webhook deliveries.

## ADDED Requirements

### Requirement: Sanity system documents are acknowledged without invalidation

A validly signed delivery for a Sanity system document (type `sanity.*`, such as an image or file asset) SHALL be acknowledged with a success status and SHALL NOT purge any cache entry.

#### Scenario: Image upload
- **WHEN** a signed delivery names `_type` `sanity.imageAsset` with operation `create`
- **THEN** the response is 200, no purge occurs and the delivery is not a failure

#### Scenario: Malformed type
- **WHEN** a signed delivery names a type that is neither a content type nor a `sanity.<name>` system type
- **THEN** it is rejected with 400 and no purge occurs
