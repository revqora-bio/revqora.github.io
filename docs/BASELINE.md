# Platform baseline

Production merge d7a8f4fb7698fb677e5582590c25ee2fc3c18211 includes PR #5 and one subsequent parent-site change. PRs #1 and #3 were still open at audit. No changes from those branches are assumed.

Five static BIO pages share site.js, site.css, entries and socials, two WebP assets, the locale registry and 50 dictionaries. The parent site is independent. Validation passed on the merged revision with 155 keys per language including 20 technical terms. The compact archive has 18 numbered editions and one introduction. Links and original resource fields are pinned in scripts/protected.json. The latest two appear on the homepage. The resource directory contains institutions and portals, not verified live vacancies. No account service, private storage, CMS or first-party application mechanism existed.

The previous complete browser matrix covered 1,750 combinations at e0738da. Only revqora/index.html differs from that commit. Before integration the six-locale regression (en, fa, hi, he, ur, ar) passed 210 viewport checks including navigation persistence and all RTL locales. The posted translations are machine-assisted and no professional scientific verification is implied. Canonicals target English. DOM text insertion avoids executing translations. Indexed metadata is static. The original privacy text needs a separate disclosure before enabling accounts.
