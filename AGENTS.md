# AGENTS.md

This file is the entry point for agents working in this repository. Human-facing setup documentation lives in `README.md`; project documentation lives in `docs/`.

## Project Identity

- **Name:** Nuxt Starter
- **Mode:** starter
- **Type:** full-stack Nuxt and Sanity web project starter
- **Purpose:** provide Display projects with a production-oriented baseline for content-driven websites deployed on Netlify

When creating a project from this starter, the project owner must replace this section with the new project's name, mode, type, and purpose. Until that definition is complete, stop substantive planning, ask focused questions, and propose exact replacement text. The project owner applies changes to this file and `docs/`.

## Documentation Contract

Before substantive planning or implementation:

1. Read this file.
2. Read `docs/index.md` and the documents relevant to the task.
3. Inspect the repository sources needed to validate discoverable facts.

Instructions are resolved in this order:

1. Current user request
2. `AGENTS.md`
3. `docs/`

Higher-level system or tool restrictions still take precedence. Report conflicts between sources that affect the result.

Documentation layout:

- `docs/index.md` — documentation index
- `docs/architecture.md` — architecture, data flow, caching, i18n, styling, environment variables, code conventions
- `docs/development.md` — development environment, commands, canonical resources
- `docs/wiki/` — technical documentation by topic
- `docs/contracts/` — contracts of local APIs
- `docs/tasks/` — ongoing work and progress
- `docs/resources/` — reference material and historical documents

## Project Conventions

Commands and external resources are defined in `docs/development.md`. Architecture, environment variables, data flow, styling, i18n, caching, and code-style conventions are defined in `docs/architecture.md`. Keep `docs/` aligned with the code when behavior or architecture changes.
