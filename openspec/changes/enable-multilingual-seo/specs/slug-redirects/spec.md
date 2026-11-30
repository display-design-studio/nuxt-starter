# Spec Delta

## Purpose

Let editors keep old URLs working after a slug change.

## ADDED Requirements

### Requirement: Unknown paths matching a redirect document are redirected

When no page matches a request and a published redirect document matches its path, the system SHALL respond with a 301 (permanent) or 302 redirect to the target instead of a 404.

#### Scenario: Old slug
- **WHEN** `/old-about` has no page and a redirect `/old-about` → `/about` exists
- **THEN** the response is a 301 with location `/about`

#### Scenario: No redirect
- **WHEN** no page and no redirect match
- **THEN** the response is the existing 404 with no-store caching

### Requirement: Redirect responses depend on their document

A redirect response SHALL be invalidated when its redirect document changes or when redirects are created or removed.

#### Scenario: Redirect edited
- **WHEN** the redirect document is published with a new target
- **THEN** its cached response is invalidated by the existing webhook delivery

### Requirement: Redirect lookups are validated

The redirect lookup SHALL reject paths that are not absolute, too long or contain control characters, before reading Sanity, and SHALL NOT follow a redirect whose target equals its source.

#### Scenario: Invalid path
- **WHEN** the lookup path is `foo` or contains a control character
- **THEN** the request fails with 400 and Sanity is not read
