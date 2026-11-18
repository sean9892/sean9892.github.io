# Compatibility and Rollout-Brainstormer

**Mode:** BRAINSTORM · **Status:** completed

No blocking migration or rollout issue found.

- **Nit — Define incompatible saved-format behavior.** Scope: brief, Background and state (reviewed line 35). Validation exists, but update/rollback behavior for incompatible saved formats is unspecified. Proposed: use a site-specific versioned storage key; unsupported data starts an empty board without clearing unrelated storage. This protects newly introduced persistence and does not require a legacy-data migration.

The confirmed requirements already protect URLs, date formats, ciphertext, both math renderers, page-specific scripts, and deployment. Existing `protected-post → post → default` inheritance supports shared article-input suppression.

## Read evidence

Read actual `agents/implementation_readiness.md` persona; no additional BRAINSTORM standard is required. Read the complete brief, `_config.yml`, all layouts/includes/Sass/CSS entrypoints, `_data/menu.yml`, `protect.html`, `Gemfile`, `no-style-please.gemspec`, and `.github/workflows/jekyll.yml`.

No builds, browser checks, edits, or other review reports used. Runtime compatibility remains unverified until implementation.
