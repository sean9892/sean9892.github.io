# Goldfish Review Report

**Target:** `.egm/concepts_brief.md`, entire 68-line pre-review brief. **Mode:** BRAINSTORM. **Result:** 0 Blockers, 4 Major findings, 3 grouped Nits. Recommendations are incorporated in the brief as proposed defaults; they have not been implemented or user-approved.

## Reviewer status

All six actual personas were read and run with fresh conversation context in three pairs. No BRAINSTORM persona required an additional document standard. Reviewers were read-only; this synthesizer saved their reports. Each report lists its reading evidence and verification limits.

| Reviewer | Status | Report |
| --- | --- | --- |
| egm-design | completed | [Architecture](review_design.md) |
| egm-codebase-details | completed | [Codebase details](review_codebase_details.md) |
| egm-zoom-out | completed | [Simplicity and reuse](review_zoom_out.md) |
| egm-comprehension | completed | [UX and ergonomics](review_comprehension.md) |
| egm-implementation-readiness | completed | [Compatibility](review_implementation_readiness.md) |
| egm-structural | completed | [Maintainability](review_structural.md) |

## Prioritized findings

### Keyboard priority — Major

**Lenses:** zoom-out, comprehension. **Scope:** Existing behavior to preserve; Internal interaction requirements.

Global Arrow/Space handling conflicts with document scrolling; Control rotation can interfere with shortcuts. Focus exclusions alone do not resolve this. The brief now proposes unmodified X/Z activation, explicit Escape/navigation/blur/hide exit, and preservation of focused controls, selection, and browser shortcuts. A standalone Control release rotates only if it was not part of a chord. **The activation mechanism is a synthesis proposal, not independently reviewed or confirmed.**

### Dark-link contrast — Major

**Lens:** comprehension. **Scope:** Overview; Proposed visual design.

Cobalt `#2563EB` on black is approximately 4.06:1, below the [WCAG 4.5:1 requirement for normal text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). The brief proposes white text with cobalt decoration on dark surfaces, retaining cobalt text on white. Validate final surface/text pairs.

### Shared palette and protection selectors — Major

**Lenses:** structural (Major), codebase-details and zoom-out (Nit). **Scope:** Change scope; `_sass/_protect.scss:1–45`.

Protection CSS currently owns global palette variables and button/input rules, so it can override the new shared icon button. The brief proposes one palette in the main stylesheet and protection rules scoped to existing containers. Check both the utility and protected articles in all theme preferences. No added styling layer is needed.

### One board-update path — Major

**Lens:** structural. **Scope:** Background and state; Internal interaction requirements.

Autonomous falling and manual input must share collision, settling, and row-clearing behavior. The brief now proposes one settled-board state, a separate falling piece, and shared transition functions consumed by rendering/storage. This prevents divergent logic without introducing a generalized state framework.

### Persistence limits and restoration — Nit

**Lenses:** design, implementation-readiness. **Scope:** Background and state.

Add a site-specific versioned key, bounded dimensions and exact cell-array validation before allocation, rejection of incompatible data without clearing unrelated keys, last-successful-write semantics, and state refresh on restored pages. Write only after settled-state changes or resizing. These are proposed safeguards; cross-tab coordination is unnecessary.

### Graceful failure and lifecycle — Nit

**Lenses:** design, codebase-details. **Scope:** Shared layout and new scripts.

Canvas failure must leave readable content and independent theme/protection behavior. Storage failure falls back to memory. Clear input/timing on blur or hide, and bound pixel density. The brief proposes a density cap of 2; runtime performance still needs verification.

### Concrete acceptance coverage — Nit

**Lenses:** codebase-details, comprehension, structural, zoom-out. **Scope:** Risks and validation; Internal interaction requirements; existing menu/list includes.

Explicitly exercise Encrypt/Copy, old/new ciphertext compatibility, protection-page theme controls, ordinary scrolling, and standalone Control versus shortcuts. Keep the existing menu/post-list pipeline. The brief now records the exact [TETR.IO guideline control table](https://tetr.io/), verified by the root agent on 2026-11-05; future control changes are outside scope. Fix the selected rotation-kick convention in implementation and its checks.

## Additional evidence and limits

- Root verification: the production Jekyll baseline build succeeded in 18.66 seconds using the frozen lockfile and dependencies under `/tmp/sean9892-theme-gems`. Output `/tmp/sean9892-theme-baseline` contains 13 HTML pages plus the feed, including home, archive, About, utility, and ordinary/protected articles. `.egm` is absent from output. This validates the existing site, not the proposed theme.
- Root and synthesizer source inspection: `_posts/2026-02-07-1st.md:16–22` contains explicitly red/blue math and describes inversion changing those colors. The brief now preserves authored math colors while uncolored math inherits the theme foreground. Root also verified the corresponding inline colors in baseline HTML.
- No theme implementation, browser regression test, or new gameplay test ran in this review. All four major findings have proposed remedies recorded; the user-confirmed bottom-left resize rule is unchanged.
