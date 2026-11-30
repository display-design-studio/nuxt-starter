# Spec Delta

## Purpose

Reduce avoidable traffic without hiding content from search.

## ADDED Requirements

### Requirement: Training crawlers are disallowed by default

The generated `robots.txt` SHALL disallow known AI training crawlers while leaving ordinary search crawlers allowed.

#### Scenario: Robots file
- **WHEN** `/robots.txt` is requested
- **THEN** it disallows `/` for AI training user agents and still allows `*`

### Requirement: Page responses contain only declared fields

The page endpoint SHALL return only the fields the page declares (title, localized description and content, all-locale slugs, SEO), not the whole document.

#### Scenario: Undeclared field
- **WHEN** a page document has a field outside the projection
- **THEN** it is absent from the endpoint response

### Requirement: Sanity images are served responsively

Images from the Sanity CDN SHALL be rendered with a width ladder, automatic format negotiation and intrinsic dimensions.

#### Scenario: Logo
- **WHEN** a header logo is rendered
- **THEN** its `<img>` has `srcset` entries at several widths with `auto=format`, plus `width` and `height`
