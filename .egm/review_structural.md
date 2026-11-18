# Maintainability-Brainstormer

**Mode:** BRAINSTORM · **Status:** completed

No blockers.

1. **Major — Protection CSS can override shared theme controls.** Scope: brief, Proposed visual design and Change scope (reviewed lines 26–28 and 50); `_sass/_protect.scss:1–8,14–45`, `_layouts/protected-post.html:5`, `protect.html:5`. The protection stylesheet owns global palette and control rules. Proposed: define tokens once in the shared theme, scope protection layout rules to existing containers, and verify the theme button on both protection surfaces. Selector changes suffice.
2. **Major — Autonomous and manual movement need one board-update path.** Scope: brief, Background and state, Internal interaction requirements, and Change scope (reviewed lines 33–38,42–44,51). Falling, keyboard actions, resize, and persistence affect one board. Proposed: share collision, settling, and row-clearing functions; keep the falling piece separate from settled cells. Canvas/storage consume this state rather than keeping additional copies. No generalized state-machine framework.
3. **Nit — Freeze the external keyboard contract.** Scope: brief, Internal interaction requirements (reviewed line 42). Record the accepted action-to-key table and rotation-kick convention, then test that fixed contract. Following future TETR.IO changes is outside scope unless requested.

## Read evidence

Read actual `agents/structural.md` persona; no additional BRAINSTORM standard is required. Read the complete brief, all selected layouts/includes/Sass/CSS entrypoints, `_config.yml`, `_data/menu.yml`, `protect.html`, `Gemfile`, `no-style-please.gemspec`, and `.github/workflows/jekyll.yml`.

No files changed and no builds or browser checks run. Findings are concept risks, not verified implementation failures.
