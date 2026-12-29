# Revqora Bio

REVQORA BIO is a static educational and biomedical opportunity-resource website. It
has no build step, API keys, account system, or paid runtime service.

## Architecture

- The five top-level HTML files are the English-language site pages.
- `logo.webp` and `banner.webp` are shared local assets.
- `revqora/` is the separate REVQORA parent-brand website; keep it independent.
- The Daily Bio Brief page is a compact index of Substack article links, not a
  copy of the full briefings.

The site currently has English content only. It does **not** yet have a verified
translation system or translated pages. Do not add a language selector or label
content as translated until the corresponding page strings have real translations
and automated coverage checks. Client-side-only translations would also have
limited search indexing compared with separate localized URLs.

## Publish

The project URL is <https://revqora-bio.github.io/revqorabio.github.io/>. In
Settings → Pages, select **Deploy from a branch → main → / (root)**. GitHub
displays the deployed address and Pages deployment status.

## Local checks

Run `python3 scripts/validate_site.py` from the repository root. It checks the
five required pages, basic document metadata, duplicate IDs, local references,
inline JavaScript syntax (Node.js required), contiguous edition order, and the
unique Substack article links for the introduction and every archived edition.
The same check runs for
relevant pull requests and pushes, manually, and weekly through
`.github/workflows/website-validation.yml`.

The check intentionally does not probe third-party websites: transient external
outages are not reliable evidence that a Substack article or opportunity should
be removed. Confirm third-party dates, eligibility, and availability at the
original source. It also does not replace a standards-based HTML validator,
accessibility audit, browser/device matrix, dependency scan, or human review.

## Content updates

The `entries` array in `index.html` powers the resource directory. It contains
resource directories, not verified live vacancies. Add or change records only
after confirming the original source, dates, fees, and eligibility; retain
official programme names and protected facts exactly.

To publish a Daily Bio Brief, add the new compact archive card at the top of
`daily-brief.html`, preserve all earlier article URLs, and update the latest
edition card(s) in `index.html`. Include the edition number, publication date,
headline, and direct Substack article URL. Do not duplicate the full digest.
Run the local check before opening a pull request.

No automatic translation engine is configured. When one is unavailable, keep
English as the explicit source language and arrange translation and review
through an authorized process; do not generate or publish guessed scientific
translations. Before introducing locale files, document the locale codes,
coverage policy, glossary, protected factual fields, and tests for complete
per-page key coverage and fallback behavior.

## Rollback

If a deployed change causes a regression, use a normal `git revert` of the
responsible commit and verify the Pages deployment. Do not rewrite shared
history or remove content to hide external link failures.


## Revqora parent brand

The emerging Revqora parent-brand website is maintained **in this company organization**, at [the Revqora subsite](./revqora/). Revqora Bio retains its separate original approved emblem and existing website. NephroGuard AI remains in Siddhartha's personal GitHub account and is linked as a creator-led research prototype, not transferred to this organization.
