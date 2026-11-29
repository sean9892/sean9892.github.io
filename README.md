# Archive

Personal Jekyll blog at <https://sean9892.github.io>. Layouts, styles, and scripts live in this repository; no remote theme is fetched. Jektex renders ordinary article math during the build. Reading articles requires no JavaScript; theme controls, the background game, and unlocking protected posts do.

Equations, code blocks, and tables support keyboard scrolling. With JavaScript disabled, even ones that fit remain in the Tab sequence as a static accessibility fallback.

## Build and preview

Use Ruby 3.4, Bundler 2.6.9 (the lockfile version), Node.js 24, and Python 3.9 or newer. Node supplies the JavaScript runtime used by Jektex. Keep `Gemfile.lock` tracked so local builds and CI resolve the same gems.

```sh
gem install bundler -v 2.6.9
bundle _2.6.9_ install
JEKYLL_ENV=production bundle exec jekyll build
bundle exec jekyll serve --host 127.0.0.1 --port 4001
```

Open <http://127.0.0.1:4001>. The build writes `_site/`; Jekyll also maintains local Sass and Jektex caches. A JavaScript runtime is needed when building math, but no application server is deployed.

## Checks

```sh
node --test _tests/*.test.mjs
python3 _tests/static.py
```

The static check builds isolated temporary copies at both `/` and `/preview`, verifies links, assets, fragments, static article math/content, and output exclusions, and adds a draft sentinel that must never be published. It leaves the working tree and `_site/` alone.

For the browser checks, keep the preview server above running. Install the pinned browser tooling outside this repository, then run:

```sh
npm install --prefix /tmp/sean-theme-browser --no-save --package-lock=false playwright@1.65.1
node /tmp/sean-theme-browser/node_modules/playwright/cli.js install chromium webkit
PLAYWRIGHT_PATH=/tmp/sean-theme-browser/node_modules/playwright/index.mjs node _tests/browser.mjs
PLAYWRIGHT_PATH=/tmp/sean-theme-browser/node_modules/playwright/index.mjs node _tests/scroll.browser.mjs
```

On Linux, use `install --with-deps chromium webkit` if browser system libraries are missing. `BASE_URL` overrides the default `http://127.0.0.1:4001`; `CHROME_PATH` can select an installed Chromium-compatible browser. `SCREENSHOT_DIR` overrides `/tmp/sean9892-theme-shots`. Browser checks need internet access for the CDN-hosted math resources. The scroll checks cover Chromium and WebKit, including keyboard scrolling without JavaScript. The unit and static checks do not need a browser.

## Authoring

Add posts as `_posts/YYYY-MM-DD-title.md` with `layout: post`, a unique `slug`, and a `title` in YAML front matter. Use `lang: ko` for Korean posts. Wrap local URLs with Jekyll's `relative_url` filter, for example `{{ '/assets/img/example.png' | relative_url }}`, so project prefixes also work.

Publication dates use `Asia/Seoul` (KST, UTC+09:00). A filename date starts at midnight in Korea; for a specific time, set front matter such as `date: 2026-11-30 09:00:00 +0900`. Future posts are omitted until a build at or after their publication time. The deployment workflow runs on pushes or manual dispatch, so reaching that time alone does not trigger publication.

Use `\(...\)` for inline math and `\[...\]` or `$$...$$` for display math. Kramdown recognizes math before Jektex renders it during the build; delimiters inside code spans and code blocks remain literal.

Put unfinished posts in `_drafts/` and preview them with `bundle exec jekyll serve --drafts`. Production builds omit drafts. This is a publishing convention, not private storage: files committed to a public repository are public even when omitted from the website.

Use `/protect/` over HTTPS (or localhost) to encrypt a post in the browser. New ciphertext uses native Web Crypto with PBKDF2 and authenticated AES-GCM. Paste only the resulting ciphertext into a post with `layout: protected-post`; never commit the password or plaintext. Existing legacy AES-CBC posts remain readable. Legacy ciphertext has no authentication; use a new encrypted output when updating an old protected post. Titles, dates, and ciphertext remain public. Use a strong unique password because anyone can download ciphertext and try passwords offline. The sample `/protect-test/` deliberately uses the published password `test`.

## Deployment

In the repository's **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. The workflow runs unit, static, Chromium, and WebKit checks for pull requests and pushes to `main`. Pull requests only validate; after checks pass, pushes to `main` build with the Pages base path and deploy `_site/`. Manual runs also deploy only when run on `main`.

Deployment uses a custom Jekyll build, so Jektex is installed from the locked bundle rather than relying on GitHub Pages' built-in plugin allowlist. Repository settings and branch protections are managed separately from the workflow.
