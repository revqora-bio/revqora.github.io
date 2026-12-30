# BIO public site data inventory and review gates

Snapshot of eeb1a27 plus the legal pages, 31 December 2026. This is an implementation inventory, not legal advice or a certification. The owner confirmed REVQORA as the operating name, REVQORA BIO as the website brand, revqorabio@gmail.com as the privacy and legal contact and 31 December 2026 as both the effective and last updated dates. This does not establish a registered entity or a jurisdiction. The independent parent project under revqora/ is outside these terms and does not share the BIO footer.

| Surface and evidence | Flow and control |
| --- | --- |
| Root HTML, assets/site.js, assets/platform/app.js and scene.js | Local scripts and styles. Language detection uses browser settings. Public search and filters run on device against public data. No embedded third-party players, analytics tags, advertising scripts, cookie writes or remote form submissions identified in the public flow. No nonessential cookie banner added. |
| assets/site.js, platform/preferences.js and opening.js | revqora-bio-language, revqora-theme and revqora-motion use local storage. bio-reveal in session storage limits intro replay. Browser settings control storage. |
| platform/paths.js, explorer.js and common.js | bio-roadmap: plus track stores completed steps locally. Toolkit edits reside in memory. Text and calendar downloads create user-controlled files. Clearing browser data does not delete downloads. |
| worker.js and GitHub Pages | Same-origin public resources and locale files use Cache Storage. Provider receives HTTP requests. Cache excludes authorized requests and query strings. GitHub determines its logging and retention. No access to provider logs was assumed. |
| about.html and platform/library.js | Contact and corrections use revqorabio@gmail.com via mailto. The sender controls sending. Email addresses, content and attachments may reach the inbox and mail providers. Retention schedule unconfirmed. |
| daily-brief.html, index.html, assets/socials.json and listing links | Substack hosts articles and subscribes readers externally. Social channels, Linktree and organizers process visits independently. Confirm publication access to subscriber data, roles and rights with the owner. Hosting does not establish ownership of articles. |
| platform/config.js, common.js, access.js and auth.js | Empty endpoint and public key. Public launch panels only. Dormant authentication and submission code is not evidence of actual registrations. The legacy privacy route previously described future workflows in the present tense. |

## Review requirements

**Formal legal review is required before activating Supabase, user accounts, company portals, student portals, uploads or application tracking.**

- Confirm any legally required operator disclosures, correspondence retention and actual handling of complaints. Assess applicable jurisdictions, legal bases, children’s rules, consumer limits, copyright, rights handling and cross-border obligations with counsel. Do not infer governing law from location.
- Before Supabase activation, verify processors, region, agreements, subprocessors, transfers, audit and backup retention, incident response, access policies and deletion tests. Review the short privacy route and About summary alongside both documents.
- Before registration, specify identity fields, age eligibility, sign-in cookies or tokens, email delivery, recovery, retention and rights workflows. Review applicable notice and consent requirements.
- Before company posting, confirm authority, moderation, licensing, team permissions and complaint processes.
- Before student dashboards and application tracking, document matching inputs, visibility, employer recipients, withdrawal limits, retention and account export/deletion.
- Before uploads, assess sensitive information, file restrictions, private storage, access expiry, scanning, deletion and backup lifetimes.
- Before analytics, inventory requests and identifiers, retention and recipients. Determine any consent or opt-out requirements before loading tags.
- Before a domain change, verify HTTPS, redirects, canonical URLs and processor settings. Browser storage and cache are origin-specific. Check the impact of the shared Pages origin.
- Maintain assets/i18n/legal/en.json alongside the static English articles. Update each locale when English changes. See [coverage and review status](LEGAL-COVERAGE.md). Treat translations as convenience drafts and obtain qualified language and legal review before publication. Recheck all seven BIO footers, dated notices and the service worker cache each release.
