# Skeptical Architect-Brainstormer

**Mode:** BRAINSTORM · **Status:** completed

No architectural blocker found. Reuse searches found no existing canvas, board, theme-storage, or keyboard-game engine.

1. **Major — Establish keyboard priority.** Scope: brief, Existing behavior to preserve and Internal interaction requirements (reviewed lines 20 and 42); `_layouts/archive.html:9`. Ordinary keyboard access and global Arrow/Space/Control gameplay overlap even when no control is focused. State browser-versus-background priority before implementation. Proposed assumption: browser shortcuts and ordinary scrolling remain usable even where gameplay responds. Do not invent a visible activation control, which the brief excludes.
2. **Nit — Preserve navigation and the post-list pipeline.** Scope: brief, Change scope; `_data/menu.yml:9–14`, `_includes/menu_item.html:11–19`, `_includes/post_list.html:1–28`. Change presentation while keeping existing category/date/title/limit/archive data flow. `protected-post` already inherits `post` at `_layouts/protected-post.html:2`, providing a shared article-context marker. This supports confirmed preservation requirements.
3. **Nit — Consolidate the existing palette.** Scope: brief, Proposed visual design and Change scope; `_sass/_protect.scss:1–8,37–45`, `protect.html:5`, `_layouts/protected-post.html:5`. Put palette ownership in the shared stylesheet and have protection styles consume it; scope protection-specific controls to their existing containers. This prevents protection-page overrides of the theme button without another abstraction.

## Read evidence

Read actual `agents/zoom_out.md` persona; its standard applies only to REVIEW. Read the complete brief, all layouts/includes/Sass/CSS entrypoints, `_config.yml`, `_data/menu.yml`, `protect.html`, `Gemfile`, `no-style-please.gemspec`, and `.github/workflows/jekyll.yml`. Performed repository reuse searches for canvas, board, storage, and keyboard code.

No builds, browser interactions, or exhaustive TETR.IO binding checks performed. Keyboard priority is the material unresolved risk.
