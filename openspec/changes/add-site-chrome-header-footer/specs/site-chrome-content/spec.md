# Spec Delta

## Purpose

Serve client-editable header and footer content with correct cache invalidation.

## ADDED Requirements

### Requirement: Header and footer are read from published content

The system SHALL return the published header and footer for a supported locale from one endpoint, with localized labels and text, and a ready-to-use link target for each navigation item (internal page or home path including the locale prefix, external URL, or file URL).

#### Scenario: Published singletons
- **WHEN** header and footer exist and the endpoint is requested for a supported locale
- **THEN** both are returned with labels in that locale and internal links resolved to the referenced page path in that locale (with the locale prefix for non-default locales)

#### Scenario: Missing singleton
- **WHEN** no header or footer is published
- **THEN** the endpoint succeeds with that part empty and pages render without it

### Requirement: Chrome dependencies invalidate every rendering page

Every cached response rendering the chrome SHALL depend on the header and footer documents, every page referenced by their navigation, and the header and footer collections.

#### Scenario: Header edit
- **WHEN** the header is published
- **THEN** all cached pages that render it are invalidated

#### Scenario: Linked page slug change
- **WHEN** a page linked from the navigation changes its slug
- **THEN** cached responses containing the old link are invalidated

#### Scenario: First publication
- **WHEN** a header is published where none existed
- **THEN** cached pages rendered without a header are invalidated

### Requirement: A failed chrome read is never cached

If the site read fails, the page SHALL still render without chrome and its response SHALL NOT be cached; preview sessions SHALL read drafts without public caching.

#### Scenario: Sanity unavailable for chrome only
- **WHEN** the page read succeeds and the site read fails
- **THEN** the response is delivered with no-store caching
