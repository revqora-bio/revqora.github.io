#!/usr/bin/env python3
"""Dependency-free checks for the static REVQORA BIO site."""

from __future__ import annotations

import re
import shutil
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
REQUIRED_PAGES = (
    "index.html",
    "daily-brief.html",
    "opportunities.html",
    "career-resources.html",
    "about.html",
)


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.html_lang: str | None = None
        self.title_count = 0
        self.title_text = ""
        self.in_title = False
        self.ids: set[str] = set()
        self.duplicate_ids: set[str] = set()
        self.references: list[str] = []
        self.scripts: list[str] = []
        self.script_text = ""
        self.in_script = False
        self.archive_editions: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        if tag == "html":
            self.html_lang = attributes.get("lang")
        if tag == "title":
            self.title_count += 1
            self.in_title = True
        if tag == "script":
            self.in_script = True
            self.script_text = ""
        element_id = attributes.get("id")
        if element_id:
            if element_id in self.ids:
                self.duplicate_ids.add(element_id)
            self.ids.add(element_id)
        for name in ("href", "src"):
            reference = attributes.get(name)
            if reference:
                self.references.append(reference)

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self.in_title = False
        elif tag == "script":
            self.in_script = False
            self.scripts.append(self.script_text)

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_text += data
        if self.in_script:
            self.script_text += data
        self.archive_editions.extend(re.findall(r"Edition\s+#(\d{3})", data))

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)


def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)


def validate_page(path: Path, node: str | None) -> list[str]:
    errors: list[str] = []
    source = path.read_text(encoding="utf-8")
    if not source.lstrip().lower().startswith("<!doctype html>"):
        errors.append(f"{path.name}: missing HTML5 doctype")

    parser = PageParser()
    parser.feed(source)
    parser.close()

    if parser.html_lang != "en":
        errors.append(f"{path.name}: expected <html lang=\"en\">")
    if parser.title_count != 1 or not parser.title_text.strip():
        errors.append(f"{path.name}: expected exactly one non-empty <title>")
    if parser.duplicate_ids:
        errors.append(
            f"{path.name}: duplicate id(s): {', '.join(sorted(parser.duplicate_ids))}"
        )

    for reference in parser.references:
        parsed = urlsplit(reference)
        if parsed.scheme or parsed.netloc or not parsed.path:
            continue
        target = (path.parent / unquote(parsed.path)).resolve()
        if not target.is_relative_to(ROOT) or not target.exists():
            errors.append(f"{path.name}: missing or out-of-scope local reference {reference!r}")

    if node:
        for number, script in enumerate(parser.scripts, start=1):
            result = subprocess.run(
                [node, "--check", "-"],
                input=script,
                text=True,
                capture_output=True,
                check=False,
            )
            if result.returncode:
                detail = result.stderr.strip().splitlines()
                errors.append(
                    f"{path.name}: inline script {number} has invalid JavaScript"
                    + (f": {detail[0]}" if detail else "")
                )
    return errors


def main() -> int:
    errors: list[str] = []
    pages = [ROOT / name for name in REQUIRED_PAGES]
    for path in pages:
        if not path.is_file():
            errors.append(f"required page is missing: {path.name}")
    if errors:
        for error in errors:
            fail(error)
        return 1

    node = shutil.which("node")
    if not node:
        errors.append("Node.js is required to validate inline JavaScript syntax")

    parsed_pages: dict[str, PageParser] = {}
    for path in pages:
        errors.extend(validate_page(path, node))
        parser = PageParser()
        parser.feed(path.read_text(encoding="utf-8"))
        parsed_pages[path.name] = parser

    for path in pages:
        for reference in parsed_pages[path.name].references:
            parsed = urlsplit(reference)
            if parsed.scheme or parsed.netloc or not parsed.fragment:
                continue
            target_path = (path.parent / unquote(parsed.path)).resolve() if parsed.path else path
            target_name = target_path.name
            target_parser = parsed_pages.get(target_name)
            if target_path.parent == ROOT and target_parser and unquote(parsed.fragment) not in target_parser.ids:
                errors.append(
                    f"{path.name}: local link points to missing fragment {reference!r}"
                )

    archive = parsed_pages["daily-brief.html"].archive_editions
    numbers = [int(number) for number in archive]
    if not numbers or len(set(numbers)) != len(numbers):
        errors.append("daily-brief.html: archive has no editions or duplicate edition numbers")
    elif numbers != list(range(numbers[0], 0, -1)):
        errors.append(
            "daily-brief.html: edition numbers must be contiguous, unique, and newest first"
        )

    archive_source = (ROOT / "daily-brief.html").read_text(encoding="utf-8")
    article_urls = re.findall(
        r"""https://revqorabio\.substack\.com/p/[^"' <]+""", archive_source
    )
    if numbers and (len(article_urls) != len(numbers) + 1 or len(set(article_urls)) != len(article_urls)):
        errors.append(
            "daily-brief.html: expected one unique Substack article URL for each edition "
            "plus the introduction"
        )

    home_editions = parsed_pages["index.html"].archive_editions
    if len(archive) >= 2 and home_editions[:2] != archive[:2]:
        errors.append("index.html: latest-edition cards are not synchronized to the archive")

    if errors:
        for error in errors:
            fail(error)
        return 1

    print(
        f"Validated {len(pages)} pages, local references, inline JavaScript, "
        "and the sequential compact archive."
    )
    if not node:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
