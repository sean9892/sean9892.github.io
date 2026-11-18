"""Build isolated production sites and check their publishable output."""

import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET


ORIGIN = "https://sean9892.github.io"
SENTINEL = "UNPUBLISHED_DRAFT_SENTINEL_20261117"


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids, self.links, self.scripts = set(), [], []
        self.math = 0
        self.code_text, self.math_sources = [], []
        self.paragraph_math_sources, self.table_shapes = [], []
        self._code_parts = self._math_parts = None
        self._in_paragraph = False
        self._table_rows = None
        self.scroll_regions = []
        self.lang = None
        self.article = self.protected = False
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html":
            self.lang = attrs.get("lang")
        if "id" in attrs:
            self.ids.add(attrs["id"])
        self.article |= tag == "article"
        self.protected |= attrs.get("id") == "pwInput"
        if tag == "p":
            self._in_paragraph = True
        if tag == "table":
            self._table_rows = []
        if tag == "tr" and self._table_rows is not None:
            self._table_rows.append(0)
        if tag in {"th", "td"} and self._table_rows:
            self._table_rows[-1] += 1
        if tag == "code":
            self._code_parts = []
        if tag == "annotation" and attrs.get("encoding") == "application/x-tex" and self._code_parts is None:
            self._math_parts = []
        classes = attrs.get("class", "").split()
        assert "katex-error" not in classes, "KaTeX parse error in generated HTML"
        self.math += "katex" in classes and self._code_parts is None
        if tag in {"pre", "table"} or "katex-display" in classes:
            self.scroll_regions.append(attrs.get("tabindex"))
        for attr in ("src", "href"):
            if attr in attrs:
                self.links.append(attrs[attr])
        if tag == "script" and "src" in attrs:
            self.scripts.append(attrs["src"])

    def handle_data(self, data):
        if self._code_parts is not None:
            self._code_parts.append(data)
        if self._math_parts is not None:
            self._math_parts.append(data)

    def handle_endtag(self, tag):
        if tag == "p":
            self._in_paragraph = False
        if tag == "table" and self._table_rows is not None:
            self.table_shapes.append(self._table_rows)
            self._table_rows = None
        if tag == "code" and self._code_parts is not None:
            self.code_text.append("".join(self._code_parts))
            self._code_parts = None
        if tag == "annotation" and self._math_parts is not None:
            source = "".join(self._math_parts).strip()
            self.math_sources.append(source)
            if self._in_paragraph:
                self.paragraph_math_sources.append(source)
            self._math_parts = None


def check_link(output, prefix, page_url, value, pages):
    url = urlsplit(urljoin(page_url, value))
    assert url.scheme != "file", f"Local file URL: {value}"
    if url.scheme not in ("http", "https") or url.netloc != urlsplit(ORIGIN).netloc:
        return
    path = unquote(url.path)
    assert path.startswith(prefix + "/"), f"URL escapes baseurl {prefix!r}: {value}"
    target = (output / path[len(prefix):].lstrip("/")).resolve()
    assert target.is_relative_to(output), f"URL escapes output: {value}"
    if target.is_dir():
        target /= "index.html"
    assert target.is_file(), f"Missing target for {value} from {page_url}"
    if url.fragment and target in pages:
        assert unquote(url.fragment) in pages[target].ids, f"Missing fragment: {value} from {page_url}"


def check_site(output, prefix):
    files = list(output.rglob("*"))
    forbidden = {
        ".git", ".github", ".egm", ".jektex-cache", ".sass-cache", ".bundle",
        "_posts", "_drafts", "_tests", "_plugins", "_includes", "_layouts", "_sass", "_config.yml",
        "Gemfile", "Gemfile.lock", "README.md", "no-style-please.gemspec", "vendor",
    }
    for file in files:
        assert file.relative_to(output).parts[0] not in forbidden, f"Private/build source published: {file}"
        if file.is_file():
            assert SENTINEL.encode() not in file.read_bytes(), f"Draft leaked into {file}"
    pages = {file.resolve(): Page(file.read_text()) for file in output.rglob("*.html")}
    assert pages, "No HTML generated"
    expected_languages = {
        "/": "en", "/about/": "en", "/archive/": "en", "/protect/": "en",
        "/1st/": "en", "/fortran-i/": "en", "/protect-test/": "en",
        "/mpkc/": "en", "/intersection-attack/": "en",
        "/new-unsafe-primes/": "ko", "/cyclotomic/": "ko",
        "/cyclotomic2/": "ko", "/llm-ctf/": "ko",
    }
    for file, page in pages.items():
        assert all(value == "0" for value in page.scroll_regions), f"Static scroll region cannot receive keyboard focus: {file}"
        route = "/" + file.relative_to(output).as_posix()
        if route.endswith("index.html"):
            route = route[:-len("index.html")]
        assert page.lang and page.lang.strip(), f"Missing document language: {route}"
        if route in expected_languages:
            assert page.lang == expected_languages[route], f"Incorrect document language: {route}"
        for link in page.links:
            check_link(output, prefix, ORIGIN + prefix + route, link, pages)
        if page.article and not page.protected:
            assert not any("mathjax" in script.lower() for script in page.scripts), f"Client math rendering on {file}"
    first_post = output / "1st/index.html"
    assert "Hello! Here are some random test latex expressions." in first_post.read_text()
    assert pages[first_post].math >= 6, "Ordinary article math must be present before JavaScript runs"
    authoring = pages[output / "static-check-korean/index.html"]
    assert authoring.lang == "ko", "New Korean post must retain its declared language"
    assert authoring.code_text == [
        r"\(x^2\) \[y^2\] $$z^2$$",
        "\\(f^2\\)\n\\[g^2\\]\n$$h^2$$\n",
        "\\(i^2\\)\n\\[j^2\\]\n$$k^2$$\n",
        r"\(r^2\) \[s^2\] $$t^2$$",
        r"\(|x|\)",
    ], "Math rendering must preserve inline, fenced, indented, and HTML code exactly"
    assert authoring.math == 12 and authoring.math_sources == [
        r"x^2 + \Q", r"\sum_{k=1}^3 k = 6", "a^2 + b^2\n\n= c^2", r"\frac{a}{b}",
        r"|G|", r"\text{a`c`|b}", r"q^2 + 1", "u + v\n\n= w",
        r"r\\", r"s\\) + t", r"u\\", r"v\\] + w",
    ], "Prose, table, and quoted math must render without losing delimiters or retaining quote markers"
    authoring_html = (output / "static-check-korean/index.html").read_text()
    assert r"\[escaped_open]" in authoring_html and r"[escaped_close\]" in authoring_html, "Escaped math delimiters must stay literal"
    assert r"|G|" in authoring.paragraph_math_sources, "Pipes in prose math must not create a table"
    assert authoring.table_shapes == [[2, 2]], "Pipes and backticks inside math/code must preserve two table columns"
    assert sum(len(page.scroll_regions) for page in pages.values()) > 0, "Static keyboard scroll fallback missing"
    assert (output / "assets/css/main.css").stat().st_size > 0
    feed = ET.parse(output / "feed.xml").getroot()
    ns = {"atom": "http://www.w3.org/2005/Atom"}
    entries = feed.findall("atom:entry", ns)
    assert entries, "Empty RSS feed"
    for entry in entries:
        link = entry.find("atom:link", ns).attrib["href"]
        check_link(output, prefix, ORIGIN + prefix + "/feed.xml", link, pages)
        content = entry.find("atom:content", ns)
        for resource in Page(content.text or "").links:
            check_link(output, prefix, link, resource, pages)
    # Verify the checker actually rejects the regressions this suite guards.
    for bad in ("file:///private/example.png", prefix + "/missing.png", prefix + "/#missing-fragment"):
        try:
            check_link(output, prefix, ORIGIN + prefix + "/", bad, pages)
        except AssertionError:
            pass
        else:
            raise AssertionError(f"Checker accepted invalid URL: {bad}")
    print(f"PASS {prefix or '/'}: {len(pages)} HTML pages, {len(entries)} feed entries, assets, fragments, static math, and draft/source exclusions")


def main():
    root = Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory(prefix="archive-static-") as temporary:
        source = Path(temporary) / "source"
        shutil.copytree(root, source, ignore=shutil.ignore_patterns(
            ".git", ".egm", "_site", "vendor", "node_modules", ".bundle",
            ".sass-cache", ".jektex-cache", "__pycache__",
        ))
        drafts = source / "_drafts"
        drafts.mkdir(exist_ok=True)
        (drafts / "static-check-private.md").write_text(
            f"---\nlayout: post\ntitle: Unpublished test draft\n---\n{SENTINEL}\n"
        )
        (source / "_posts/2000-01-01-static-check-korean.md").write_text(
            r"""---
layout: post
slug: static-check-korean
title: Korean authoring test
lang: ko
---
한국어 글입니다.

[Pollard's algorithm]({{ '/cyclotomic/' | relative_url }}#pollards-p1p-1p1-algorithm)
[Williams's algorithm]({{ '/cyclotomic/' | relative_url }}#williamss-p1p1p1-algorithm)
[Williams's alternative]({{ '/cyclotomic/' | relative_url }}#williamss-p1p1p1-algorithm---alternative)
[Prime index]({{ '/cyclotomic2/' | relative_url }}#nnn이-소수라면)
[Prime-square index]({{ '/cyclotomic2/' | relative_url }}#nnn이-소수의-제곱이라면)
[Prime-power index]({{ '/cyclotomic2/' | relative_url }}#nnn이-소수의-거듭제곱이라면)

Inline code: `\(x^2\) \[y^2\] $$z^2$$`.

```text
\(f^2\)
\[g^2\]
$$h^2$$
```

    \(i^2\)
    \[j^2\]
    $$k^2$$

<code>\(r^2\) \[s^2\] $$t^2$$</code>

Inline math: \(x^2 + \Q\).

\[
\sum_{k=1}^3 k = 6
\]

\[
a^2 + b^2

= c^2
\]

\\[escaped_open\]

$$
\frac{a}{b}
$$

A group has order \(|G|\) here.

| Math | Literal code |
| --- | --- |
| \(\text{a`c`|b}\) | `\(|x|\)` |

> \[
> q^2 + 1
> \]

> \[
> u + v
>
> = w
> \]

Terminal backslashes: \(r\\\). Escaped closer: \(s\\) + t\).

\[u\\\]

\[v\\] + w\]

\[escaped_close\\]
"""
        )
        env = {**os.environ, "BUNDLE_GEMFILE": str(root / "Gemfile"), "JEKYLL_ENV": "production"}
        for prefix in ("", "/preview"):
            output = Path(temporary).resolve() / ("project" if prefix else "root")
            result = subprocess.run(
                ["bundle", "exec", "jekyll", "build", "--destination", str(output), "--baseurl", prefix],
                cwd=source, env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            )
            assert result.returncode == 0, result.stdout
            check_site(output, prefix)


if __name__ == "__main__":
    main()
