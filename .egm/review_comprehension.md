# UX and Ergonomics-Brainstormer

**Mode:** BRAINSTORM · **Status:** completed

1. **Major — Keyboard scrolling needs explicit precedence.** Scope: brief, Existing behavior to preserve, Internal interaction requirements, and Risks and validation (reviewed lines 20,42–44,57); `protect.html:11–20`, `_includes/post_list.html:14–27`. Focus exclusions do not resolve document-level Arrow/Space scrolling; allowing default scrolling plus gameplay causes simultaneous effects. Control rotation must distinguish a standalone press from Ctrl+C and other chords. Specify event priority and check body-focus scrolling, selection, focused links/buttons, clipboard shortcuts, and standalone Control. Proposed assumption: browser defaults take precedence and scrolling is never suppressed merely because a key is also bound to gameplay.
2. **Major — Cobalt text needs a dark-theme contrast rule.** Scope: brief, Overview, Proposed visual design, and Change scope. Cobalt `#2563EB` on black is approximately 4.06:1, below the 4.5:1 minimum for normal text in [WCAG contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Actual surfaces remain unspecified, so this is a design risk. Proposed: preserve cobalt with white link text and cobalt decoration on dark surfaces; only use cobalt foreground text on sufficiently contrasting surfaces. Check final token pairs.
3. **Nit — Record the verified binding table internally.** Scope: brief, Internal interaction requirements (reviewed line 42). “Applicable” aliases leave the implementer to reconstruct the contract from [TETR.IO](https://tetr.io/). Record all six action-to-key mappings internally for implementation and checks; this adds no visible help or discovery UI.

## Read evidence

Read actual `agents/comprehension.md` persona; no additional BRAINSTORM standard is required. Read the entire brief, all layouts/includes/Sass/CSS entrypoints, `_data/menu.yml`, `_config.yml`, `protect.html`, `Gemfile`, `no-style-please.gemspec`, and `.github/workflows/jekyll.yml`.

No runtime testing or exhaustive accessibility auditing performed. Findings concern the proposed implementation, not verified defects in a completed theme.
