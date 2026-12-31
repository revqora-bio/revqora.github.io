# REVQORA BIO

**Local development only.** Hosted accounts remain disconnected. See the [custom-domain and Supabase activation checklist](docs/CUSTOM-DOMAIN.md) before planning any release.

[Platform architecture, testing and release gates](docs/PLATFORM.md) · [Baseline](docs/BASELINE.md)

## Website URLs

- Primary website — https://revqora-bio.github.io/revqora.github.io/
- Legacy compatibility URL — https://revqora-bio.github.io/revqorabio.github.io/
- [Repository](https://github.com/revqora-bio/revqora.github.io)

The primary website is canonical. Use it for all new posts and profiles.
The legacy URL is reserved for previously published links. Once deployed, its
client-side redirect sends visitors to the matching primary path and keeps
query parameters and fragments. Visitors without JavaScript can follow the
homepage link. GitHub Pages can return HTTP 404 for deep links before the
redirect script runs. This is not a server-side HTTP 301.

## Architecture and review status

Five static English HTML pages share assets/site.css and assets/site.js. The logo and banner remain local. The separate REVQORA parent site is independent. The directory lists resource portals, not verified open vacancies. Substack hosts the newsletter and articles. External pages and text inside the brand artwork retain their original language.

The language menu reads assets/i18n/languages.json, then fetches just the chosen dictionary with revalidation. English is available directly in HTML. Text nodes and allowed attributes are updated without interpreting HTML. The browser stores theme and language locally. With scripts disabled the directory shows its English fallback links. The selector uses a native dialog, tab navigation and Escape. Arabic, Urdu, Persian and Hebrew use RTL. The menu sorts by English language name and searches by English name, native name and code. Arrow keys move through results, Enter selects and Escape closes. Norwegian Bokmål uses no for saved preferences and accepts nb. Filipino accepts tl. Dates use localized Gregorian formatting so the archive year remains consistent. Use a current browser with Intl.DisplayNames and dialog support.

Supported locale identifiers are en, hi, kn, ta, te, ml, mr, bn, gu, pa, ur, es, fr, de, it, pt, ar, ru, zh-CN, zh-TW, ja, ko, nl, tr, id, th vi, sw, fa, pl, uk, el, he, fil, ro, cs, hu, sv, da, fi, no, sk, hr, sr, bg, ms, my, ne, si and am. The English URL is canonical. Crawlers and social previews may only see English. There are no distinct indexed translation URLs. GitHub Pages project-level robots.txt does not control the host root.

**Translation review required before release.** Non-English files contain machine drafts and editorial corrections. Initial offline drafts used Meta AI's [NLLB-200 distilled 600M](https://huggingface.co/facebook/nllb-200-distilled-600M) via [CTranslate2 conversion](https://huggingface.co/JustFrederik/nllb-200-distilled-600M-ct2-int8). Model license [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). The model is intended for research, has limitations with medical and legal terminology and is neither shipped nor called by the site or CI. Review scientific terms, disclaimers, nuance and intended usage before publication. No human verification is claimed.

## Local validation

Use Python 3.12, Node 22 and a local HTTP server. In the root directory run

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm ci --ignore-scripts
python -m playwright install --with-deps chromium
python -m http.server 8241 --bind 127.0.0.1
```

From another shell in the root run

```sh
. .venv/bin/activate
python scripts/inventory.py
python scripts/sync.py
python scripts/validate.py
python scripts/repair_test.py
python scripts/browser.py
python scripts/fallback.py
python scripts/archive_test.py
python scripts/links.py
npm audit
git diff --check
```

The full browser suite covers 50 locales on five pages at seven widths (1,750 combinations). Each dictionary includes 20 scientific terms. scripts/shared-spellings.json records reviewed same-spelling keys such as India and Region. Additional English copies, placeholder values and unregistered dictionaries fail validation. The browser suite uses system chromium when available. Set CHROME to override it. Pass locale codes as arguments for a subset. Screenshots go to evidence/. Automated axe checks cover representative languages and cannot establish full WCAG conformance. External checks retry failures. Review RETRY responses manually, especially access restrictions. Two matching 404 or 410 responses fail the check. Never remove a listing on an automated result alone.

## Publishing and localization

1. Create a correction branch from current main. In daily-brief.html copy one numbered article in the compact grid. Give it the next sequential edition ID, verified publication date in English, original headline and direct Substack URL. Keep the unnumbered introduction last. For a resource edit assets/entries.json using the existing name, category, region, audience tokens, description and HTTPS URL structure. Keep filter values stable. Verify eligibility and dates at the source.
2. Run scripts/sync.py with Python. It sorts contiguous edition numbers, formats dates, refreshes the latest two cards and social metadata, and normalizes dictionaries. It refuses conflicting duplicates. Check scripts/protected.json against source evidence before explicitly accepting changes to protected records.
3. Run scripts/inventory.py. The exact English text is its own version key. Changed strings produce missing and obsolete entries in coverage.json. Review glossary candidates and add approved terms to assets/i18n/glossary.json. Each term maps to its translation in the locale file. Add new runtime phrases to interface.json. To add a locale, register its native name, update the expected locale set in scripts/validate.py and browser count in scripts/browser.py, supply a full dictionary and update RTL and browser mapping as necessary. The noscript fallback stays in English. Two localized loading errors are included. If the language registry itself cannot load, only English is available.
4. No approved production translation engine is configured. Use the coverage report to translate only changed keys with an authorized provider or editor. Review full sentences against the glossary, especially negation, dates and restrictions. Remove obsolete keys after review. Missing keys display English with a warning and fail validation. Tests check protected tokens and original records, not semantic equivalence.
5. Run all checks above. Inspect the diff and screenshots, commit the reviewed files and open a pull request. Website validation runs on PRs, main and fix branches, weekly and manually. The separate repair workflow can suggest a draft PR for deterministic drift on main when repository settings allow Actions to create PRs. It never merges. Delete the generated branch after resolving it to allow another proposal. Trigger validation manually for bot-created PRs.
6. Merge only after review and passing checks. Pages is configured for main at the repository root. Verify the Pages build SHA, run python scripts/live.py and run the browser suite with BASE=https://revqora-bio.github.io/revqora.github.io/ after the site updates. Recheck external destinations. To roll back, create a branch from main, use git revert on the faulty commit (with -m 1 for a merge), validate and merge the revert. Never rewrite production history.
