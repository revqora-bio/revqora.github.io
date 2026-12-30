# Legal translation coverage

English controls. Other locales are machine-assisted drafts, not professionally reviewed translations. Review before relying on legal equivalence. Drafting used the project's offline NLLB-200 distilled 600M workflow (model and license linked in README) and AI-written corrections. No translation service is called at runtime.

The counts below cover the 62 distinct legal keys across the two documents. These include both titles (also used for document and Open Graph titles), both descriptions, 50 section headings and paragraphs, the controlling-language notice, the home link, date labels, footer group and links, and external link labels. Neither English document contains a bullet list. Ordinary navigation and existing site footer copy continue to use the shared dictionaries. Dates and email addresses stay in HTML. Reference tokens move existing link destinations into translated sentences without parsing translated HTML. The English subject line “Privacy request” is kept for correspondence.

Run `python scripts/validate.py` for source and token checks. Run `python scripts/browser.py` with the site served at BASE to compare rendered blocks, links, metadata, direction, dates and footer labels before and after reload. Run `python scripts/fallback.py` to exercise missing keys. The selector warns with legal key names and falls back to English on a missing entry. An absent dictionary or stale English source fails the repository checks.

| Locale | Language | Keys with text and protected tokens | Missing or invalid | Direction |
|---|---|---:|---|---|
| en | English | 62/62 | None | LTR |
| hi | हिन्दी | 62/62 | None | LTR |
| kn | ಕನ್ನಡ | 62/62 | None | LTR |
| ta | தமிழ் | 62/62 | None | LTR |
| te | తెలుగు | 62/62 | None | LTR |
| ml | മലയാളം | 62/62 | None | LTR |
| mr | मराठी | 62/62 | None | LTR |
| bn | বাংলা | 62/62 | None | LTR |
| gu | ગુજરાતી | 62/62 | None | LTR |
| pa | ਪੰਜਾਬੀ | 62/62 | None | LTR |
| ur | اردو | 62/62 | None | RTL |
| es | Español | 62/62 | None | LTR |
| fr | Français | 62/62 | None | LTR |
| de | Deutsch | 62/62 | None | LTR |
| it | Italiano | 62/62 | None | LTR |
| pt | Português | 62/62 | None | LTR |
| ar | العربية | 62/62 | None | RTL |
| ru | Русский | 62/62 | None | LTR |
| zh-CN | 简体中文 | 62/62 | None | LTR |
| zh-TW | 繁體中文 | 62/62 | None | LTR |
| ja | 日本語 | 62/62 | None | LTR |
| ko | 한국어 | 62/62 | None | LTR |
| nl | Nederlands | 62/62 | None | LTR |
| tr | Türkçe | 62/62 | None | LTR |
| id | Bahasa Indonesia | 62/62 | None | LTR |
| th | ไทย | 62/62 | None | LTR |
| vi | Tiếng Việt | 62/62 | None | LTR |
| sw | Kiswahili | 62/62 | None | LTR |
| fa | فارسی | 62/62 | None | RTL |
| pl | Polski | 62/62 | None | LTR |
| uk | Українська | 62/62 | None | LTR |
| el | Ελληνικά | 62/62 | None | LTR |
| he | עברית | 62/62 | None | RTL |
| fil | Filipino | 62/62 | None | LTR |
| ro | Română | 62/62 | None | LTR |
| cs | Čeština | 62/62 | None | LTR |
| hu | Magyar | 62/62 | None | LTR |
| sv | Svenska | 62/62 | None | LTR |
| da | Dansk | 62/62 | None | LTR |
| fi | Suomi | 62/62 | None | LTR |
| no | Norsk bokmål | 62/62 | None | LTR |
| sk | Slovenčina | 62/62 | None | LTR |
| hr | Hrvatski | 62/62 | None | LTR |
| sr | Српски | 62/62 | None | LTR |
| bg | Български | 62/62 | None | LTR |
| ms | Bahasa Melayu | 62/62 | None | LTR |
| my | မြန်မာဘာသာ | 62/62 | None | LTR |
| ne | नेपाली | 62/62 | None | LTR |
| si | සිංහල | 62/62 | None | LTR |
| am | አማርኛ | 62/62 | None | LTR |
