# Spec Delta

## Purpose

Serve each page in every active language with correct alternates and a fresh sitemap.

## ADDED Requirements

### Requirement: Translated slugs are linked as alternates

A page that has slugs in several active locales SHALL expose each locale's path as an alternate language link and as a language-switch target.

#### Scenario: Page with EN and IT slugs
- **WHEN** `/about` is rendered and the page has the Italian slug `chi-siamo`
- **THEN** the page declares `/it/chi-siamo` as its Italian alternate and the language switcher targets it

#### Scenario: Locale without a slug
- **WHEN** a page has no slug for an active locale
- **THEN** no alternate is declared for that locale and its path is not in the sitemap

### Requirement: Sitemap reflects page publication changes

When a page is created, deleted or changes slug, the sitemap routes SHALL be invalidated by the same signed webhook delivery that invalidates page responses, and the sitemap SHALL list one entry per page and locale that has a slug.

#### Scenario: Slug change
- **WHEN** a page's Italian slug changes and the webhook delivery is processed
- **THEN** the next sitemap request regenerates and lists only the new Italian path

#### Scenario: Content-only edit
- **WHEN** only a page's title changes
- **THEN** the sitemap is not invalidated
