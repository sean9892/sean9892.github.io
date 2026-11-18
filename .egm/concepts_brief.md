# Monochrome blog theme

* **Author:** Pending author attribution (no Git author configured)
* **Date:** 2026-11-05
* **Status:** Implementation authorized and completed on 2026-11-05; production build and automated checks pass

## Overview

Replace the existing Jekyll blog theme with a black-and-white design using cobalt blue (#2563EB) sparingly for links, focus, and selected details. Preserve the site's content and existing functions. Keep the implementation within Jekyll, using native CSS and JavaScript without a frontend framework.

This file is internal design material. Its dot-prefixed directory must remain excluded from the generated public site. Do not expose the background's interactive behavior through visible copy, instructions, controls, badges, or announcements.

## Existing behavior to preserve

- Homepage navigation and recent posts, including the six-post limit and archive link.
- Archive, article, About, and post-protection pages; existing URLs and date formats.
- Password-protected articles and the encryption/copy utility, preserving ciphertext compatibility.
- Static KaTeX mathematics from jektex and MathJax rendering in decrypted articles.
- Code blocks, tables, figures, links, metadata, RSS, SEO tags, optional analytics, and page-specific scripts.
- Mobile layout, keyboard access, selection, ordinary links, and form editing.

## Proposed visual design

Use a restrained editorial layout: a compact masthead, clear navigation, generously spaced dated post rows, and a readable central article column. Keep an opaque reading surface over the animated background so patterns cannot compete with equations and prose. The translucent shade below the blog UI applies a 6px backdrop blur, as requested on 2026-11-17; both shade and blur disappear while the background has input focus. Use system fonts and lightweight inline icons. Avoid adding decorative images, external font downloads, or a component library.

Use explicit light/dark CSS color tokens instead of the existing page-wide inversion filter. Uncolored math inherits the foreground in both rendering systems, including after theme changes and password decryption. Preserve explicit author-specified math colors: the existing first post contains red and blue expressions. Do not force descendant colors with blanket overrides. Syntax highlighting becomes monochrome. Existing content images retain their original colors.

Provide one icon-only button that cycles system → light → dark → system. Default to system when no valid preference is saved. Its icon represents the chosen preference, so system retains a system icon even when the effective theme is dark. Supply an accessible name describing the choice without adding visible text. Apply the saved preference before first paint and follow operating-system changes when system is selected.

## Background and state

- A viewport-sized square-cell grid appears behind every page. Derive column and row counts from viewport dimensions using a consistent target cell size; do not stretch cells to force a fixed board aspect ratio.
- Tetromino shapes follow a 7-bag shuffle as requested on 2026-11-17: shuffle all seven types, use each once, then refill. Spawn positions and orientations remain random. Resize and blocked-spawn retries reuse the current type without consuming another bag entry. The bag is local to the loaded page; navigation starts a new bag while keeping the saved stack. Completed rows clear; a blocked spawn resets the board so the animation can continue.
- Use only black and white for the pieces: I solid white, O solid black, S horizontal stripes, Z diagonal stripes, J zigzag, L Hilbert curve, T dots. Neutral outlines keep solid pieces recognizable in either theme.
- Save the settled board in localStorage across all page navigation. Validate stored dimensions and cell values and tolerate blocked storage or malformed data.
- When no valid saved board exists, initialize a random pile of complete tetrominoes across roughly the lower half of the viewport, then save it. A valid saved board with zero occupied cells is intentional and must remain empty: R reset, reload, navigation, and resize must never repopulate it. This needs no separate first-visit flag; the presence of a valid saved board distinguishes returning visitors.
- **Confirmed resizing rule:** retain the leftmost columns and bottommost rows. Shrinking discards cells to the right and above; growing adds empty columns to the right and empty rows above. Do not shift surviving blocks sideways or preserve cropped cells in a second hidden board.
- Only settled cells must persist. A falling piece may restart on navigation or resize; resizing must not overwrite settled cells with that piece.
- Render with canvas and cache pattern tiles. Draw when state changes, bound canvas pixel density, suspend timers in hidden tabs, and avoid per-frame storage writes. Respect reduced-motion preferences with a static background.

## Internal interaction requirements

Enable movement, clockwise/counterclockwise rotation, and soft/hard drop with the following fixed guideline bindings, verified in [TETR.IO's Controls → GUIDELINE](https://tetr.io/) on 2026-11-05. Exclude hold and 180-degree rotation as requested. Preserve browser shortcuts, focused controls, and editable fields. Use collision handling and rotation kicks so rotation works near boundaries.

| Action | Keys |
| --- | --- |
| Left | ArrowLeft, Numpad4 |
| Right | ArrowRight, Numpad6 |
| Soft drop | ArrowDown, Numpad2 |
| Hard drop | Space, Numpad8 |
| Counterclockwise | Control, Z, Numpad3, Numpad7 |
| Clockwise | ArrowUp, X, Numpad1, Numpad5, Numpad9 |
| Reset board (added 2026-11-17) | R, only while background input is focused |

Reset clears and saves the empty settled board, starts a fresh seven-piece bag, cancels held input, and spawns a new piece while retaining background focus. Repeated keydown events do not repeatedly reset. R remains untouched in normal blog use, editable controls, article pages, and browser shortcut chords.

Disable all gameplay input for both ordinary and password-protected articles, while retaining autonomous falling and state persistence. Detect the article context from layouts, not URL guesses. No gameplay discovery UI, scores, settings, sound, touch controls, or help text.

## Change scope

- Shared layout/head: theme initialization, icon control, canvas, script loading, and article-context metadata.
- Home, post, protected-post, page, and archive layouts and list/navigation includes: visual structure while retaining existing content paths.
- Main, syntax, and protection styles: shared monochrome tokens, responsive layout, math colors, readable inputs and code.
- New background/theme JavaScript and small dependency-free checks for state resizing, validation, movement, rotation, and row clearing.
- Configuration only where needed to remove the old forced-dark default or ensure internal artifacts and checks are not published.
- Existing content, encryption format, feed generation, URLs, and deployment workflow remain compatible.

## Risks and validation

The main risks are keyboard interference, clipped saved boards during resize, excessive rendering work, and inconsistent equation colors. Verify resize behavior with distinctive cells at all four edges; check navigation persistence, malformed/denied storage, full rows and blocked spawn, article input suppression, body-focus scrolling, text selection, focused links/buttons, and clipboard shortcuts. Exercise light/dark/system changes with both math renderers, including explicitly colored expressions. Inspect the preference button and inputs on both protection surfaces. Check typing, Encrypt, Copy, and decryption of new and pre-change sample ciphertext. Build Jekyll and inspect representative desktop/mobile home, archive, article, and protected pages. Verify internal artifacts do not appear in the output.

Baseline only: before implementation, the production Jekyll build succeeded and emitted 13 HTML pages plus the feed. Home, archive, About, protection utility, and ordinary/protected articles were present; `.egm` was absent from generated output. This does not validate the proposed theme.

## Alternatives weighed

- A new frontend framework adds migration and bundle costs without supporting an existing requirement; retain Jekyll.
- Page-wide color inversion changes image and math colors indirectly; replace it with explicit theme colors.
- A DOM element per cell adds layout and styling work for a decorative background; prefer canvas.
- Re-centering or scaling stored cells on resize conflicts with the user's bottom-left retention rule.

## Analysis after Goldfish review

All six independent reviewers completed. No blockers were found; the [consolidated report](goldfish_review_report.md) records four major concept risks and smaller safeguards. The following are **proposed defaults**, not additional user-confirmed requirements:

- **Keyboard priority (updated by user on 2026-11-12):** keep ordinary page keys unchanged until the exposed background is clicked. A translucent, theme-colored shade sits above the background and below the blog UI by default; background focus removes it and enables the existing controls. Clicking the blog UI restores the shade and clears held input. X/Z do not activate input by themselves. Browser shortcuts, text selection, focused controls, and editable fields retain priority. Escape, navigation, focus changes, blur, or hiding the page also exits input mode. Both article types always retain the shade and never accept gameplay input. Treat Control rotation as a standalone key release only, canceling it if it participates in a shortcut.
- **Dark-link contrast:** use white link text with cobalt decoration on dark surfaces; use cobalt text on white. Cobalt on black is approximately 4.06:1, below the [4.5:1 requirement for ordinary text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Verify the final token pairs and visible focus treatment.
- **Shared ownership:** define palette tokens once in the main stylesheet; scope protection-specific controls to existing containers. Keep the current menu/post-list data flow and inherited article layouts. Autonomous and manual actions share collision, settling, and row clearing; rendering and storage consume the same settled state, separate from the falling piece.
- **Persistence and failure:** use a site-specific versioned board key, reject unsupported formats and bounded-dimension/array-length violations, and leave unrelated storage untouched. Last successful write wins; re-read validated state on restored pages. Write after settled-board changes and grid resizing. Storage failure falls back to memory; canvas failure leaves a static readable page with independent theme and protection functions. Cap canvas pixel density at 2 and clear elapsed timing on hide/resume.
- **Keep the scope fixed:** record the rotation-kick convention alongside its checks; do not follow future TETR.IO control changes automatically. Add no framework, cross-tab coordination, telemetry service, or visible gameplay interface.

The bottom-left resize rule and other confirmed requirements above are unchanged. Author-specified math-color preservation follows the existing content, rather than introducing a new palette choice.

## Implementation and verification

The user subsequently instructed implementation of this design. Background click activation replaces the original X/Z activation as requested on 2026-11-12; Escape exit and bottom-left resizing remain. No public instructions or discovery controls were added.

- Shared layouts and three stylesheets implement the monochrome theme. `theme.js` handles the three preferences independently of the background. `board.mjs` provides pure board transitions; `background.mjs` handles cached canvas rendering, lifecycle, persistence, and input. Standard SRS quarter-turn kicks are used.
- The final code adds no runtime package dependencies. Browser-test tooling and Ruby dependencies were installed outside the repository. Design materials and `_tests` are excluded from Jekyll output.
- 16 dependency-free Node tests pass, including shuffled bag uniqueness and bounded lower-half initial piles: `node --test _tests/board.test.mjs _tests/theme.test.mjs`.
- 14 headless Chrome check groups pass: system/forced themes and persistence; click focus/blur overlay and ordinary scrolling; both article types and editable controls; Encrypt/Copy and old/new ciphertext; both math renderers and explicit colors; bottom-left resizing; seven distinct grayscale tiles; malformed storage and mobile layout; reduced motion and autonomous article falling; blocked storage; simultaneous movement/soft drop and independent key release; two complete seven-piece bags across 14 hard drops; focused R reset with saved empty board, retained focus, repeat cancellation, and shortcut/input exclusions; first-visit initial pile persistence and no repopulation after R across reload, navigation, and resize. The blur leaves blog UI pixels unchanged.
- Browser checks run against a built site with `PLAYWRIGHT_PATH=/tmp/sean-theme-browser/node_modules/playwright/index.mjs BASE_URL=http://127.0.0.1:4001 CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node _tests/browser.mjs`. The Playwright path can point to another external installation.
- Production Jekyll build passes; all 13 pre-existing HTML routes and RSS remain. Desktop/light, desktop/dark article, and mobile/dark screenshots were inspected.
- No deployment was performed. Safari, Firefox, and physical mobile-device performance have not been tested. Cropping on shrink intentionally discards the right/top cells; unavailable localStorage cannot preserve state across full navigation.
