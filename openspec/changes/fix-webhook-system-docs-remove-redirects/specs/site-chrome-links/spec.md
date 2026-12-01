# Spec Delta

## Purpose

Render header and footer navigation with correct localized links.

## ADDED Requirements

### Requirement: Internal navigation links are localized by the i18n link component

Navigation items SHALL expose their kind (internal, external or file) and a target. An internal target SHALL be the path of the referenced document in the active locale without a locale prefix, and SHALL be rendered so that the locale prefix is added exactly once.

#### Scenario: Italian page
- **WHEN** a page is rendered in Italian and the header links to a page whose Italian slug is `chi-siamo`
- **THEN** the link points to `/it/chi-siamo`

#### Scenario: Default locale
- **WHEN** the same page is rendered in the default locale
- **THEN** the link points to the default-locale slug without a prefix

### Requirement: External and file links are never prefixed

External and file navigation links SHALL keep their absolute URL.

#### Scenario: External link on an Italian page
- **WHEN** the header contains an external link and the page is Italian
- **THEN** the link points to the original URL, not to a prefixed path
