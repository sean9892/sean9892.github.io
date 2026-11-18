# Aggressive blog review

Completed: 16 total review rounds. Rounds 14, 15 and 16 each finished with zero
Major and zero Minor findings from three fresh, independent subagents. This meets
the requested stop condition of THREE consecutive clean total reviews. Source
remained unchanged throughout those three rounds.

| Final round | Runtime/security | UI/browser | Delivery/articles | Clean streak |
| --- | --- | --- | --- | --- |
| 14 | 0 Major / 0 Minor | 0 Major / 0 Minor | 0 Major / 0 Minor | 1 of 3 |
| 15 | 0 Major / 0 Minor | 0 Major / 0 Minor | 0 Major / 0 Minor | 2 of 3 |
| 16 | 0 Major / 0 Minor | 0 Major / 0 Minor | 0 Major / 0 Minor | 3 of 3 |

Final source SHA-256 (excluding this audit directory and generated math cache):
`782c53e95fc92396919c484c86b13653361b352232234b3bb13f9e89a5b71491`.

Final validation: 20 Node tests, production static checks at root and /preview,
complete Chromium suite, Chromium/WebKit keyboard-scroll regressions, independent
Firefox checks, visual/responsive/no-JS/accessibility checks, and article/source
crosschecks. Real output has 13 pages and 9 feed entries; isolated static checks
have 14 pages and 10 entries because their authoring fixture is temporary.
GitHub Pages is configured for Actions on main with HTTPS. No commit, push or
deployment was performed. Diff check passed and tracked Jektex cache is unchanged.

Remaining limits: legacy CBC compatibility lacks authentication (re-encrypt to
upgrade); custom table/pre classes require extending the guarded scroll hook;
pathological malformed math prose has optional build-time performance hardening
available. These last two limits are detailed in round 15. Physical devices,
screen-reader speech and remote execution of the changed workflow were not tested.
Some full research PDFs were inaccessible; algebraic/primary-excerpt checks are
not formal proofs. Headless Firefox/WebKit blur differs even on a minimal fixture.

Changes include authenticated encryption, production draft exclusion, accessible
controls/focus/scrolling, responsive/contrast fixes, context-aware static math,
corrected article formulas and assumptions, preserved anchors, authoring checks,
and documented/gated GitHub Pages delivery. Existing user work was preserved.

Scope: full repository and generated site; UI/UX/accessibility, functionality,
security, time/memory costs, readability, tests, documentation, SSG and GitHub Pages.
Existing user edits were preserved. Each total review comprises three independent
subagents covering runtime/security, browser/UI, and delivery/documentation, with
cross-checks across areas. Reviewers start with fresh conversation context.
Major means a significant correctness/security/publication failure; Minor means a
concrete functional, accessibility, operational or regression-coverage defect.
Taste-only suggestions do not count. A failed or incomplete review cannot count as clean.
The stop condition is three consecutive complete rounds with no Major/Minor issues.

## Round 1 — issues found; clean streak 0

All three reviewers completed source review. Unit suite: 16 passed. UI reviewer
ran the entire existing Chrome suite and inspected all 13 routes at 320px.
Delivery reviewer independently built an isolated production copy and scanned
all generated pages and RSS. Runtime reviewer reproduced security/failure cases.

| ID | Severity | Finding | Resolution / verification |
| --- | --- | --- | --- |
| R1-01 | Major | Production publishes normal `_drafts` through output-enabled collection | Removed collection; isolated production draft-sentinel test passes at root and /preview |
| R1-02 | Major | Protector CBC ciphertext can be modified without detection; demonstrated amount 1000 → 9000 via IV | Native AES-GCM writer; demo migrated with exact plaintext preservation; tampering and legacy compatibility tests pass |
| R1-03 | Minor | Article graph uses Windows file URL | Existing asset with descriptive alt; static link checker and browser load pass |
| R1-04 | Minor | Four Korean articles have English document language | Added `lang: ko`; all generated document languages verified |
| R1-05 | Minor | Continuous background motion has no on-page pause | Pause/resume persists navigation; browser motion regression passes |
| R1-06 | Minor | Game activation requires pointer | Keyboard Play, help, Escape/Tab exit; browser regression passes |
| R1-07 | Minor | Blank plaintext is encrypted because marker is appended before validation | Raw blank/whitespace rejection covered by unit and browser tests |
| R1-08 | Minor | Encryption/clipboard failures escape uncaught and leave misleading status | Native crypto + live error messages + guarded clipboard; browser denied-copy regression passes |
| R1-09 | Minor | Wrong unlock password produces no visible feedback | Visible live unlock status; wrong-password browser regression passes |
| R1-10 | Minor | Synchronous PBKDF2 blocks main thread (~545ms measured) | Async native PBKDF2; CryptoJS CDN dependency removed |
| R1-11 | Minor | Deployment never runs tests; no PR checks | PR/main unit/static/browser checks; deployment gated to main only; workflow syntax verified |
| R1-12 | Minor | README lacks build, test, authoring and Pages instructions | README now covers prerequisites, locked install, build/preview, all checks, authoring and Pages |
| R1-13 | Minor | Article resource/internal URLs ignore configured base path | Converted to `relative_url`; both root and /preview link/resource scans pass |

Live read-only hosting verification: GitHub connector confirms public repository and
main default branch. `gh api repos/sean9892/sean9892.github.io/pages` returns
`build_type: workflow`, `https_enforced: true`, status `built`, and expected site URL.
No deployment of this working tree was performed.

Limitations to track: remote execution/deployment of these changes not exercised;
Chrome automation does not replace physical-device or screen-reader testing;
article presentation/resources reviewed, not independent proofs of every research claim.

Fix verification: 20 Node tests passed (including four crypto test groups); complete
Chromium suite passed; root and /preview production checks passed (13 pages and
nine feed entries each). All 13 routes inspected at 320px; no page overflow, images
load, document languages correct. Tracked math cache unchanged.

## Round 2 — issues found; clean streak 0

Fresh reviewers: `round2_runtime`, `round2_ui`, `round2_delivery`. UI reviewer
reported zero Major/Minor findings after full browser suite, 20 unit tests, all
13 routes at four widths (320–1440), screenshot inspection, keyboard and zoom
checks. Runtime reviewer found no new application issue. Delivery reviewer
confirmed substantive article defects, so this round cannot count as clean.

- Fortran pseudocode iterates the operator set rather than the expression, and
  overwrites the accumulated expression when processing parentheses. Equal-rank
  associativity must also remain defined.
- Cyclotomic prime-power generalization identifies the wrong subfield for k > 2.
  Concrete counterexample: over F3, x^8+x^4+2 is irreducible; Phi8(3)=82 and
  x^82 mod f = -x^2, violating the claimed divisibility-by-4 coefficient rule.
  Image size is 80 (F81 multiplicative group), not 8 (F9). The degree-four
  explanation also confuses irreducibility over the base field with the extension.

The shared browser fixture was built before final exclusion edits; it retained
Gemfile/lock. Isolated builds of current config exclude them. Refresh shared
output after content repairs and verify exclusions before the next round.

Primary references used for platform/accessibility/security expectations:
- [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Jekyll drafts](https://jekyllrb.com/docs/posts/#drafts)
- [W3C pause, stop, hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)
- [W3C cryptography guidance](https://www.w3.org/TR/security-guidelines-cryptography/)

Additional Round 2 document findings from complete article inspection:
- Unsafe-primes review: incorrect powers in j-invariant and even division-polynomial recurrence;
  reversed Frobenius-trace sign; normalized recurrences confused with standard division
  polynomials and missing squared curve factor; undefined `b` in psi3; algebraic-closure
  definition includes nonzero constants; ECM smoothness/multiplier and failure claims too strong;
  j=0 branch creates a singular curve in the proposed algorithm.
- Cyclotomic review: period of the sequence divides p−1, rather than always equaling p−1.
- Intersection-attack: degree-two homogeneity alone is not a definition of a quadratic form;
  bilinear polarization must be required. F3 example Q(x,y)=x²y² disproves the implication.
  One matrix-dimension expression contains a literal tab in place of the TeX backslash.
- MPKC: HFE explanation omits the low univariate degree bound needed for efficient private inversion.

An additional fresh `round2_article_crosscheck` reviewer independently inspected the MPKC,
intersection-attack, LLM essay, and first test article. It confirmed the last three Minor
findings; official NIST sources confirmed the dated PQC announcement in the MPKC article.
Technical article corrections are being checked using primary sources and numeric counterexamples.

Round 2 fix verification completed:
- All assigned article corrections applied with source citations where useful.
- Fortran transformation exactly matches its worked example and evaluates to 35.
- Cyclotomic degree-eight counterexample verified with exhaustive monic-factor trials over F3.
- Elliptic-curve corrections checked against MIT/Numdam primary material; 10,000 independent
  finite-field group-law comparisons passed, as did j-invariance, twist-trace, ECM, and period checks.
  Corrected j=0 pseudocode factors 77 as 7×11 in the small example.
- A fresh empty-output production build passed (21.817s), and the actual served `_site`
  passed the static validator, including exclusion of Gemfile/lock.
- Isolated root and /preview builds passed (13 HTML / nine feed entries each).
- All 20 Node tests and the full Chromium suite passed. Screenshots: /tmp/sean-round2-fixed.
- No tracked math-cache change. No remote deployment.

## Round 3 — issues found; clean streak 0

Fresh reviewers: round3_runtime, round3_ui, round3_delivery. Source frozen.
No clean-round credit until all three complete.

Round 3 runtime: completed, 0 Major / 0 Minor; all 20 unit tests passed,
all module/template callers reviewed, bounded allocation/crypto/lifecycle and
preview MIME types checked.

Round 3 UI: completed, 0 Major / 1 Minor. Authored blue math on #111 has 2.20:1
contrast, red on white has 4.00:1, both normal-weight ~20px (<large text threshold).
Shared text colors pass. Fix: local contrasting backing while retaining exact
red/blue hues; static and decrypted-math contrast assertions. Full browser suite,
13 routes at 320/375/600/800px, screenshots, keyboard checks passed otherwise.

Round 3 delivery: further article findings require fixing before another clean
candidate: period minimal-polynomial power basis modulo N needs its order index
coprime to N; Frobenius map, not Frobenius trace, generates the automorphism group.

Round 3 delivery completed: 0 Major / 2 Minor, both corrected. Period-basis
counterexample checked by exact polynomial arithmetic: m=181,k=3, period
polynomial X³+X²−60X−67, integral-period trace determinant 181², power-basis
determinant 25·181², index 5. Modulo 5 the polynomial has a repeated factor.
The article now requires the coprime-index condition and keeps integral-period
arithmetic as the general method. The follow-up now correctly names Frobenius
automorphism and describes the ambient unit group.

Round 3 totals: 0 Major / 3 Minor; clean streak remains 0. Root and /preview
static builds pass after article corrections. UI contrast fix is under final
browser verification (including authored-background preservation).

Round 3 fix verification: full browser suite passes, every colored KaTeX/MathJax
span checked (including declarations preceded by glyph spacing styles); exact hues
preserved, blue/white 8.59:1 and red/#111 4.72:1. Static and dynamic screenshots
inspected. Stale color-demo prose updated. Root/project static builds pass.

## Round 4 — issue found; clean streak 0

Fresh reviewers: round4_runtime, round4_ui, round4_delivery. Frozen source SHA-256
(excludes review logs and generated math cache): `305b4995d6bb77f76ee723bb25056a3036d8b29804f64ed10403d70d60cdc520`.

Round 4 runtime and delivery independently reproduced the same Minor article defect:
Pollard N=35,p=5,E=12 yields gcd=35 for every unit base; Williams A=4,E=24
also yields gcd=35. The introduction now requires 1<d<N, treats saturated gcd
as failure, and explains why changing the base alone may not fix it.
Both reviewers reported no other Major/Minor findings. All 20 unit tests passed,
as did isolated root/project builds on the review snapshot. Runtime additionally
checked 5,000 board-lock invariants and a 1 MiB crypto roundtrip. Source/article
fix passes whitespace checks; post-fix builds are running.

Round 4 UI confirmed a second unique Minor after reproducing it in a clean Chrome
profile with the user's default font-size preference set to 32px: at 320px
viewport, document width became 356px and the theme button was entirely offscreen.
An earlier artificial-style probe alone was not treated as a finding. Real-profile
evidence: /tmp/sean-round4-ui/actual-chrome-font32.png. Fix: one shared header
flex-wrap declaration and a compact regression emulating the verified root size.
Round 4 totals: 0 Major / 2 unique Minor; clean streak 0.
Post-article-fix production and isolated root/project static checks passed.

Round 4 fix verification: full browser suite and production rebuild passed. Real
Chrome 32px default font now keeps width320 and theme button x261–295; reverting
wrap reproduces width356 and button x322–356. Static root/project checks pass.

## Round 5 — issue found; clean streak 0

Fresh reviewers: round5_runtime, round5_ui, round5_delivery. Frozen source SHA-256:
`11d338ba3525ff2d43e451c61696474bd91f70d5cde2e0f6937960f1948856ba`. Clean streak 0 until all reports complete.

Round 5 runtime: completed 0 Major / 0 Minor; unit20/20, 1,200 randomized game
sequences and exact 1 MiB ASCII/Unicode crypto roundtrips passed. Full source,
callers, tests, docs/config and article integration reviewed.

Round 5 delivery: completed 0 Major / 0 Minor; all nine articles and full source
reviewed. Unit20/20, root/project static builds and full Chromium suite passed;
87,168 finite-field comparisons independently checked division polynomials.
Primary NIST/UOV/MIT/HFERP/Cheng/Hackceler8 claims crosschecked.

Round 5 UI: completed 0 Major / 1 Minor. The long unsafe-primes table at 320px
with the confirmed 200% root text setting produces page width545: absolute,
visually clipped KaTeX MathML escapes its unpositioned scroll container.
A positioned table contains it while retaining all 212 MathML nodes and table
scrolling. All13 routes at four widths, enlarged text, expanded disclosures,
focus, forced colors and live motion setting were examined. Fix + expanded
all-route regression underway. No clean-round credit.

Round 5 fix verification: positioned table keeps document width320, preserves
local horizontal table scrolling and all MathML. Expanded all13-route normal and
enlarged-text browser suite passes; production build, unit20/20 and isolated
root/project static checks pass. Screenshot: /tmp/sean-round5-fixed-ui/table-enlarged-mobile.png.

## Round 6 — issues found; clean streak 0

Fresh reviewers: round6_runtime, round6_ui, round6_delivery. Frozen source SHA-256:
`232fea3e7b1f198aa37f8c16c7ea2cb1cb309c7431bb5d8c4a91609689eea50b`. Clean streak 0 pending all final reports.

Round 6 results: runtime completed 0 Major / 0 Minor; UI completed 0 Major / 2
Minor; delivery completed 0 Major / 1 Minor. All nine articles and complete code,
configuration, docs/tests reviewed. Unit20/20, full Chromium suite, isolated
root/project static builds passed on the reviewed snapshot. Delivery independently
checked 65,764 scalar/division-polynomial cases and primary math/PQC sources.

Unique findings and fixes:
- /protect/ document title was Archive while its visible heading was Post Protector:
  add page title front matter and let the existing page layout emit its single h1.
- Native #757575 placeholders on custom field fills measured 4.152:1 light and
  3.699:1 dark: use the existing --muted token with opacity1; add measured checks.
- theme_config.appearance advertised light/dark/auto but had no reader after the
  redesign: remove the dead entry/comment (done by parent).

Round 6 totals: 0 Major / 3 Minor. Clean streak remains 0 pending new full reviews.

Round 6 fixes verified: title and sole-h1 browser assertions, both pages/themes
placeholder contrast, production build, unit20/20, full browser suite, root/project
static checks all pass. Dead appearance config deleted; no behavior added.

## Round 7 — issue found; clean streak 0

Fresh reviewers: round7_runtime, round7_ui, round7_delivery. Frozen source SHA-256:
`5fade18929318188642c47f23c592bf0922e474918491f42c24f896f099383ac`. Clean streak0 pending complete reports.

Round 7 runtime and delivery completed with 0 Major / 0 Minor each. Full source,
nine articles, configuration/docs and tests reviewed. Unit20/20, root/project
static builds and Chromium suite passed. Independent checks included 1,225 game
placements, 1 MiB crypto, 8,748 Fortran expressions and 108,960 EC/recurrence cases.

Round 7 UI completed 0 Major / 1 Minor: disabling the focused protector input
for async work blurs it, and unsuccessful unlock never restored focus. With a
wrong password + Enter, focus becomes BODY and typing/Enter cannot retry. The
existing test hid this by refocusing with locator.fill. Shared busy-state focus
preservation is being fixed for unlock/encrypt/copy; restore only if focus is
still on BODY and the prior control remains visible/usable, preserving successful
unlock focus and deliberate user focus moves. New keyboard/error regressions added.
No other UI issues in 20 inspected screenshots/all13 routes/keyboard checks.
Round 7 is not clean; streak0.

Round 7 fix verification: shared busy helper restores previous visible enabled
form control only when focus remains BODY; success unlock and user-chosen focus
are retained. Browser checks cover encryption/copy success and errors, wrong
password correction/Enter retry without locator refocus, successful plaintext
focus and deliberate focus elsewhere. Uses established isConnected/getClientRects
DOM checks. Unit20/20, root/project static checks, production build and complete
browser suite pass; final screenshots /tmp/sean-round7-final.

## Round 8 — CLEAN, streak 1 of 3

Fresh reviewers: round8_runtime, round8_ui, round8_delivery. Frozen source SHA-256:
`fe04a14960c22fa22b9e2f3b1e56992176bbf46e835be53a4b87ddcb37f5d0fa`. Clean streak0 pending complete reports.

All three round8 reviewers completed: Major0 / Minor0 each. Full source and all
nine articles reviewed. Unit20/20, full Chromium checks, all13 route screenshots,
keyboard table scrolling, static root/project checks and private-source/draft
exclusions passed. Extra independent bounds/crypto probes, 5,000 Fortran expressions
and 90,816 finite-field recurrence checks passed. Source fingerprint unchanged.
This is the FIRST clean total round; prior fixed rounds were never counted clean.

## Round 9 — issue found; clean streak 0

Fresh reviewers: round9_runtime, round9_ui, round9_delivery. Same frozen source
fingerprint as round8. Clean streak1 pending complete reports.

Runtime and delivery returned 0 Major / 0 Minor. UI confirmed a Minor in actual
WebKit: overflowing equations, code blocks and tables cannot receive keyboard
focus or arrow scrolling. Chromium's automatic scroll focus masked this defect.
At 320px, representative client/scroll widths were 258/284, 256/639 and 258/287;
adding tabindex=0 restored keyboard traversal and horizontal scrolling.
The round is not clean, so the previous streak resets to zero.

The fix adds an HTML-only low-priority post-render hook after both Jektex passes,
preserving static math/table/code semantics and keyboard access without scripts.
A small progressive script prunes fitting regions and refreshes on resize, font
completion and decrypted MathJax insertion. Regression coverage exercises both
Chromium and WebKit, with and without JavaScript; CI installs both engines.
Without scripts, fitting regions retain extra tab stops as the static fallback.

The new wide decrypted-MathJax regression caught an interaction introduced by
adding tabindex: MathJax's focused-ancestor rule switches the wrapper to
inline-table, making horizontal overflow visible and expanding a 320px viewport
to 675px. A narrowly scoped display:block override keeps the local scroll region.
This is part of completing the fix, not a second pre-existing round9 finding.
Verification remains pending.

Delivery independently rechecked all nine articles and primary mathematical
sources. Its saturated-exponent retry candidate was rejected after checking the
exact claim: the article does not promise successful recovery for every exponent.
This documented algorithmic limitation is not a contradictory statement or bug.
Fix verification completed: unit20/20, isolated root/project static builds and
full Chromium browser suite passed. New scrolling regressions passed Chromium
and WebKit with JavaScript on/off, real keyboard traversal/arrow scrolling,
resize pruning and dynamic wide decrypted math; no uncaught page errors.
An independent support reviewer checked hook ordering/idempotence/HTML scoping,
MathML preservation and observer behavior without finding regressions.

## Round 10 — issue found; clean streak 0

Fresh reviewers: round10_runtime, round10_ui, round10_delivery. Frozen canonical
source SHA-256: `bbc4ffffe6ed3990a43a77ad98f87b9b1cba18291c31ac17fd1ed6454d40623b`.
Clean streak 0 pending all three complete reports. Canonical source hashing excludes
the audit ledger and generated Jektex cache, with sorted tracked/untracked file paths.

UI and delivery completed 0 Major / 0 Minor. Unit20/20, static root/project builds,
complete Chromium and Chromium/WebKit scrolling checks passed. UI independently
inspected 78 route/viewport/theme cases and seven long article body sheets; all
13 routes, enlarged text, details, keyboard focus and math containment passed.
Delivery checked all nine articles plus primary sources, 6,280 finite-field cases
and 1,000 Fortran transformations. No source changed during the total review.

Runtime confirmed 1 Minor: unlocking supported plaintext collapses indentation,
multiple spaces and tabs because the result region inherits white-space:normal.
Crypto preserves those bytes, but rendered text loses them. A scoped whitespace
preservation rule and browser round-trip regression are being added.

Root's temporary Firefox adaptations passed 17 main groups plus static/dynamic
keyboard scrolling with and without JavaScript. Native clipboard writes worked;
Firefox's unsupported permission-grant API was replaced by write instrumentation.
A held-key assertion was traced to Firefox applying newContext viewport dimensions
after pageshow: the intentional debounced resize handler exits game mode. This
test setup race is not a soft-drop defect. No Firefox-specific repo code added.

Round10 fix verified: one scoped pre-wrap rule preserves unlocked plaintext.
The existing browser flow now round-trips indentation, repeated spaces, tabs,
blank lines and literal HTML, and verifies long-text wrapping at1200/320px.
Isolated production build, complete Chromium suite, all four Chromium/WebKit
scroll groups and targeted WebKit/Firefox whitespace+math cases passed.
Firefox held input passed five stable runs after viewport setup settled.
No crypto changes. Round10 remains nonclean; streak0.

## Round 11 — issue found; clean streak 0

Fresh reviewers: round11_runtime, round11_ui, round11_delivery. Frozen source:
`fe203c20041b0e73143fa19f2b29545cd9870828cbee6beefc1082a7d15b94ec`.
Shared preview rebuilt successfully. Clean streak0 pending complete reports.

Runtime completed0/0. Delivery initially completed0/0, then independently verified
the parent's authoring-test candidate and superseded its result with0 Major/1 Minor:
static.py hardcodes four Korean routes and requires English for every other route.
A new post following README instructions with lang:ko builds correctly but fails
the static check at both root and /preview, preventing CI deployment.
The test fix retains exact expectations for the13 known routes, accepts declared
languages on new routes, and adds an isolated new Korean-post regression fixture.

Runtime unit20/20, Firefox edge cases, blocked-CDN plaintext, exact1MiB/multibyte
crypto bounds and3,609 board locks passed. Delivery reviewed all articles and
442,620 finite-field cases. Root's temporary full Firefox harness passed all18
groups on this snapshot, using native clipboard write instrumentation and settled
viewport setup; no Firefox-specific source changes. UI completed0/0: prescribed
suites,52 independent route/viewport views, all-route/theme WCAG A/AA axe scans,
decrypted-content scans and visual body/diagram review passed. The total round
has1 Minor from the authoring check, so it is not clean.

Round11 fix verified: only static.py changed. Both isolated prefixes passed with
14 HTML pages and10 feed entries (the extra Korean fixture exists only in temporary
copies), including draft/source exclusions and exact known-page language checks.
No actual post, shared preview or cache changed. Streak remains0.

## Round 12 — issue found; clean streak 0

Fresh reviewers: round12_runtime, round12_ui, round12_delivery. Frozen source:
`0a288df6932e65e2b407111a3d1206ec45c8c084557c2b8b6765232d1289733b`.
Clean streak0 pending all complete reports.

Runtime/UI completed0/0; delivery completed0 Major/1 Minor. Jektex0.1.1's blanket
pre-render regex processes LaTeX delimiters inside Markdown inline/fenced code.
An independently built valid authoring fixture shows escaped KaTeX HTML in code
where the literal math source should appear. A build-time parser-aware correction
and authoring regression are being prepared; round12 is not clean.

Runtime unit20/20, Firefox targeted flows,10,000 board cycles and1MiB crypto bounds
passed. UI completed195 renders (13routes ×5configurations ×3engines), all13 no-JS
routes in all3engines, prescribed Chromium/WebKit suites, keyboard scrollers and
visual article/image checks. Delivery root/project static builds and187,560
finite-field comparisons passed; no article accuracy finding. Source was unchanged
through the total review. Ordinary output baseline is saved under
/tmp/sean-round12-render-baseline for the renderer fix comparison.

Round12 fix: a35-line MathGFM parser extension uses Kramdown code contexts and
Jektex's existing cached renderer. Blanket transforms are disabled through its
documented ignore setting. Table tokenization preserves pipes/backticks inside
math while excluding literal code. No dependencies added. Six explicit heading
IDs preserve existing public anchors; unused per-post jektex flags removed.
README documents math authoring. The existing temporary authoring fixture guards
inline/fenced/indented/HTML code, both math syntaxes/macros, prose/table pipe math,
quoted display math, table shape and all six legacy anchors at both prefixes.

Verification: regression was red before the fix, then root/project static builds
passed (14pages/10feed entries including fixture). All13 real pages preserve math
counts, MathML, code text and heading ID sequences; the sole annotation correction
removes erroneous Markdown > markers from MPKC's quoted equation. RSS retains
all9 entries and expressions, now rendering102 previously raw display expressions.
Unit20/20, full Chromium18groups, Chromium/WebKit scrolling4groups, Ruby syntax and
diff checks passed; shared preview rebuilt; tracked cache unchanged. Round12 stays
nonclean and streak0.

## Round 13 — issue found; clean streak 0

Fresh reviewers: round13_runtime, round13_ui, round13_delivery. Frozen source:
`05a6d906de76e5a947107328e57a0d0b61977723c2fa6dc4872979f0b4d5d81f`.
Clean streak0 pending all complete reports.

Delivery completed0/0; runtime independently confirmed the parent's blank-line
display candidate and reports0 Major/1 Minor: span-only slash math parsing cannot
cross a Markdown paragraph split. A valid \[...\] expression containing a blank
line becomes two literal paragraphs, including inside blockquotes; equivalent
$$ math correctly renders. Native Kramdown block-math handling will be reused with
a slash delimiter matcher and regression cases. This round is not clean.

Unit20/20, static root/project fixtures, crypto boundary/malformed-envelope checks,
bounded board probes, delayed MathJax unlock and missing-WebCrypto UI passed.
UI's initial concurrent scroll assertion failed once; prescribed isolated rerun
passed all4groups. CI runs browser suites sequentially; no reproduced site defect
was established from that concurrency-only result. UI completed0/0 additional:
78 Firefox route/width/theme cases,26 enlarged cases,13 no-JS routes, real keyboard
scrolling and Chromium math-edge probes passed. Runtime is fixing the1Minor;
a separate focused subagent will adversarially verify parser contexts before the
next full review. Round13 remains nonclean/streak0.

Focused fix verification additionally proved the copied negative-lookbehind
closer rejects valid TeX bodies ending in2/4/6 backslashes. The bundled KaTeX
renderer accepts these, but the parser emitted no math. Both matchers are being
changed to tokenize backslash pairs, with escaped-delimiter/code regressions.
Native block handling is reused behind a small escaped-opener guard; simply
aliasing it would incorrectly unescape a literal slash opener before span parsing.

Parser fixes verified in91 independent authoring/parity/boundary cases plus cache,
macro and MathML probes. Both static prefixes pass. All744 existing expressions,
all IDs/code/table structure in9articles remain equivalent. Targeted Chromium and
WebKit no-JS desktop/mobile layouts passed. Shared preview rebuilt.

Parent's subsequent sequential full-browser run failed with3px of page scroll in
the active-game assertion. Instrumentation showed game active and ArrowDown
defaultPrevented=true; a previous native page scroll outlasted the fixed200ms wait.
12 unmodified prefix traces passed, but removing only that wait reproduced residual
1–5px compositor commits after scrollTo(0,0), including the observed3px. Native
scrollend sometimes arrived >300ms after keydown. The two fixed pre-reset waits
are being replaced by bounded waits for native scrollend, retaining actual-key and
no-new-scroll assertions. No application change is required for this test race.

Final round13 fix verification passed: native-scroll helper waits for scrollY>0
and scrollend with Playwright's30s bound; full Chromium18groups then Chromium/WebKit
scrolling4groups pass sequentially. Diff check clean; tracked cache unchanged.
All fixes frozen. Round13 remains nonclean/streak0.

## Round 14 — CLEAN, streak 1 of 3

Fresh reviewers: round14_runtime, round14_ui, round14_delivery. Frozen source:
`782c53e95fc92396919c484c86b13653361b352232234b3bb13f9e89a5b71491`.
Clean streak0 pending all complete reports. Browser suites run sequentially.

All three fresh reviewers completed0 Major/0 Minor. Source fingerprint unchanged.
Unit20/20, root/project static fixtures, full Chromium18groups and cross-engine
scrolling4groups passed. Runtime independently checked60,000 board actions,
maximum crypto/DOM flows, large parser input and lifecycle behavior. UI inspected
104 route/theme/viewport captures and18 article middles; all13 Firefox/WebKit
routes passed with/without scripts, keyboard and overflow checks. Delivery reviewed
all9 articles, primary sources,4,080 finite-field cases and the full build/authoring
pipeline. This is the FIRST clean total round of the current streak.

## Round 15 — CLEAN, streak 2 of 3

Fresh reviewers: round15_runtime, round15_ui, round15_delivery. Same frozen source
SHA-256 `782c53e95fc92396919c484c86b13653361b352232234b3bb13f9e89a5b71491`.
Clean streak1 pending all complete reports.

All three fresh reviewers completed0 Major/0 Minor; source fingerprint unchanged.
Unit20/20, static root/project fixtures, prescribed browser suites and936 independent
route/engine/script/size/theme combinations passed after waiting for actual theme
settlement. Firefox no-JS checks use host polling rather than disabled page RAF.
Runtime additionally checked19,035 board locks, crypto/API limits and error paths;
delivery rechecked all9 articles, sources and authoring/deployment. UI independently
checked keyboard/crypto/focus and literal script-like plaintext in Firefox/WebKit.

Non-blocking limits explicitly adjudicated: thousands of unescaped/unclosed math
openers exhibit quadratic parsing (40KB≈2.63s vs old pipeline≈0.058s), but supported
fenced literals≈0.00072s and valid40KB math≈0.00196s. This is trusted build input,
with no visitor exposure or current-content trigger, so optional hardening rather
than a Major/Minor. Custom table/pre classes require extending the documented
literal-tag scroll hook; current markup is covered and static checks reject such
extensions before publishing. Headless Firefox/WebKit backdrop blur also fails
on an unrelated minimal fixture; Chromium renders it correctly, so this is a
browser-automation limitation, not a reproduced site defect.
This is the SECOND consecutive clean total round.

## Round 16 — CLEAN, streak 3 of 3 — stop condition met

Fresh reviewers: round16_runtime, round16_ui, round16_delivery. Same frozen source
SHA-256 `782c53e95fc92396919c484c86b13653361b352232234b3bb13f9e89a5b71491`.
Clean streak2 pending all complete reports. No source changes since round14.

Final read-only Pages settings recheck: build_type=workflow, source=main:/,
https_enforced=true, status=built, html_url=https://sean9892.github.io/.
This confirms hosting configuration, not deployment of this uncommitted working
tree. Diff check clean and tracked Jektex cache unchanged.

All three fresh reviewers completed 0 Major / 0 Minor. Unit 20/20, both static
prefixes and both prescribed browser suites passed. Runtime independently checked
4,341 random board locks, crypto bounds, parser edges and failure paths. Delivery
reviewed all nine articles and 680,022 finite-field recurrence values, with no
discrepancies. UI reviewed all 13 routes, 52 Chromium layout cases, Firefox/WebKit
route/crypto/game/motion behavior, no-JS reading/keyboard access and long-article
viewport captures. The documented custom-class extension limit was retained as
a limit, not a defect in current content or the documented authoring workflow.

Final canonical source fingerprint equals the round 14/15/16 snapshot. No changes
were made between those complete reviews. This is the THIRD consecutive clean
total round; review loops stop here as requested.
