# REVQORA BIO · custom domain and Supabase activation

**Current mode is public static content with disconnected accounts.** Project `zpzzzxqgscrutkhkufkt` is reserved in Mumbai, organization `vymszoamtpbkblqtlzfu`. Preserve it. Nothing in this document authorizes a hosted change. The existing Pages URL is https://revqora-bio.github.io/revqorabio.github.io/. The instructions below supersede the old Pages-origin examples in PLATFORM.md for a custom-domain launch.

## Local work now

- [ ] Branch from the latest main. Keep both exports in assets/platform/config.js empty. Never put credentials, tokens or customer records in source, logs or screenshots. Do not link the CLI to a remote project for local tests.
- [ ] Install requirements.txt and Playwright Chromium, then run npm ci --ignore-scripts. Run python scripts/validate.py, python scripts/check_platform.py and python scripts/catalog.py. See .github/workflows/website-validation.yml for pinned requirements and SQL fixture order.
- [ ] Run bash tests/integration.sh with Docker on an isolated host and free ports 5580–5582 and 8241. It creates temporary local services, overrides browser settings for tests and removes the containers. Never use tests/postgres.sql or tests/permissions.sql on Supabase.
- [ ] After those containers stop, serve the repository using python -m http.server 8241 --bind 127.0.0.1. In another terminal run python scripts/browser.py, python scripts/platform_browser.py, python scripts/fallback.py and python scripts/archive_test.py. Stop the local server afterward. Never publish a test environment.
- [ ] Review changes before merging. Obtain separate explicit approval for the domain cutover and for backend activation. Purchasing a domain alone does not authorize either.

## 1. Domain planning and ownership

- [ ] Record registrar, DNS provider, responsible operator, renewal date, recovery contacts and MFA. Enable registrar lock and automatic renewal. Export the existing DNS zone and note old TTLs, Pages source, deployment revision, domain and HTTPS settings.
- [ ] Decide between apex, www or a dedicated BIO subdomain. Define ORIGIN as the chosen HTTPS scheme and hostname without a path or trailing slash. Define BASE as the full public directory URL with a trailing slash. A custom domain assigned directly to this Pages repository normally uses the root. Confirm the actual path before configuring links.
- [ ] Determine whether revqora/index.html should follow the new hostname. Pages applies the domain to the whole published site. If the parent brand needs a different host, agree on a separate deployment and redirects first. Preserve parent content and test both sites.
- [ ] Verify ownership in the GitHub account or organization Pages settings using GitHub's exact TXT challenge. Keep the verification TXT record. Confirm authoritative DNS and public resolver results. Avoid wildcard records. Preserve MX, SPF, DKIM, DMARC and unrelated services.
- [ ] Prepare a domain-only change with blank backend settings. Reduce relevant TTLs ahead of cutover where practical. Decide whether the host meets security header and redirect needs before accepting personal data.

## 2. Static site cutover after domain approval

- [ ] Configure the custom domain in repository Settings → Pages before directing traffic. Preserve a single hostname in the published CNAME file for branch publishing. Do not include a scheme or path. Reconcile any Pages-created commit before merging other changes.
- [ ] For www or another subdomain, use a CNAME to revqora-bio.github.io without a path. For an apex, use supported ALIAS or ANAME records or the current [GitHub Pages address list](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Remove conflicting records only after review. Check both IPv4 and IPv6, CAA and DNSSEC. Allow certificate issuance, verify the chain and enable Enforce HTTPS.
- [ ] Update the five pages' canonical, Open Graph, sharing, structured metadata and absolute image links. Check robots.txt, sitemap.xml, scripts/live.py, scripts/sources.py, README, social profiles and newsletter links. Keep external article URLs unchanged. Preserve existing iCalendar UIDs so subscribed events remain identifiable.
- [ ] Update the production hostname guard in assets/platform/app.js, verify manifest scope/start URL and worker scope, and bump the worker cache version. Test fresh installs, offline public content, online refresh and old-host redirects. Auth, query strings and personal data must stay outside caches. Language, theme, sessions and installed apps are origin-specific. Expect users to sign in again.
- [ ] Check the old host, apex and www paths for loops, duplicate pages and 404s. Verify assets, deep links, hash routes and the separate parent page. Run static checks on the new BASE. Submit the new sitemap and verify search ownership. Confirm no calls to Supabase while both settings are blank.

## 3. Backend preparation only after explicit activation approval

- [ ] Confirm project ref, organization, region, plan, current costs, project health and storage capacity. If paused, confirm restoration of the same project. Never delete, reset or recreate it. Inventory existing tables, grants, users, functions, buckets, Auth settings and scheduled jobs. Back up database and objects separately and rehearse restoration on an isolated instance.
- [ ] Use a trusted workstation and an authorized operator. Initialize CLI files in a clean local working copy if needed. Run the following checks individually. Stop on any unexpected target, migration or destructive diff.

      supabase link --project-ref zpzzzxqgscrutkhkufkt
      supabase migration list
      supabase db push --dry-run

- [ ] Compare the eight repository migrations with the remote history. Review changes to public, auth and storage, role grants, SECURITY DEFINER functions, protected schema exposure and permissive policies. Enable pg_cron before migration 006 if approved. Confirm source records and deadlines against their official pages before exposing the feed.
- [ ] After sign-off run supabase db push once. Verify every migration, table grant, index, RLS policy and trigger. Verify a single revqora-daily job at 03:16 UTC calling public.maintain(). If missing use the conditional procedure in PLATFORM.md. Test idempotency, expiration, archival, alert preferences and retention.
- [ ] Review private buckets rb-private and rb-media, size and MIME limits, object paths and direct write denial. Add malware scanning, user and organization quotas, retention and orphan cleanup. Confirm no anonymous access to private resumes. Test application withdrawal and file removal.
- [ ] Change the allowed web origin in both supabase/functions/upload/index.ts and supabase/functions/delete-self/index.ts to ORIGIN. Use exact trusted origins, never a wildcard. Verify preflight, JWT compatibility, current user and role checks and server-only secrets. Deploy with supabase functions deploy upload and supabase functions deploy delete-self. Inspect errors without logging personal data.

## 4. Identity, email and privacy

- [ ] In Supabase Auth set Site URL to BASE. Allow only the exact URLs formed by appending each suffix below to BASE. Confirm URL encoding, redirect validation and PKCE callbacks in a clean browser. Do not use broad wildcard redirects. Remove obsolete origins after testing.
  - `index.html?portal=Student%20portal`
  - `index.html?portal=Company%20portal`
  - `index.html?reset=1`
- [ ] Enable confirmed email, strong passwords, session timeouts, signup and password-reset limits, abuse protection and TOTP. Review MFA recovery procedures. Disable unused providers. Do not enable public administrator registration.
- [ ] Verify the sending domain with a transactional mail provider. Set SPF without duplicate records, DKIM and aligned DMARC. Review sender name, reply address, quotas, bounce handling and template links. Configure SMTP only in the authorized service. Disable email link rewriting that breaks single-use URLs. Test delivery, expiry, reuse, reset and logout. Auth mail and optional notification emails require separate verification.
- [ ] Confirm a real owner's verified Auth user UUID and email out of band. An authorized database owner may run the following once in the private SQL editor, replacing both placeholders. Never use public registration metadata to grant privileges.

      select rb.bootstrap('<confirmed owner UUID>'::uuid, '<confirmed owner email>');

- [ ] Require owner TOTP enrollment before administration. Check recovery access, least privilege, organization verification and explicit trusted-publisher authorization. Review privacy, terms, region and retention disclosures, legal contact, deletion/export procedures and consent requirements. Review scientific content and machine-assisted translations before marketing language coverage.

## 5. Release decision and rollback

- [ ] Complete full-stack rehearsal with isolated identities in a non-public environment. Test students, two separate companies, moderator, owner and suspended access. Check cross-tenant denial, privileged writes, private files, MFA, approvals, scheduling, applications, notification deduplication, export and deletion. Never publish synthetic accounts or listings.
- [ ] After approval, set endpoint in assets/platform/config.js to https://zpzzzxqgscrutkhkufkt.supabase.co and publishableKey to the matching **public publishable** key. Never ship service-role credentials, private signing keys, SMTP passwords or database URLs. Verify the new origin is allowed before exposing account controls.
- [ ] Review the final diff and checks. Record approval, release SHA, timestamp, operator and rollback owner. Merge only when explicitly authorized. Verify real HTTPS requests, Auth, email, private access, uploads, portal permissions, CMS visibility, cache updates, multilingual navigation, RTL, keyboard controls and mobile rendering. Use authorized operational accounts for production verification.
- [ ] Monitor errors, authentication abuse, cron failures, email bounces, storage, egress and cost alerts. Document results, restore normal TTLs and schedule periodic restore drills and access reviews.
- [ ] If the backend fails, restore the approved static build with blank settings, increment the cache version and independently restrict affected server operations. Revoke compromised credentials and sessions. Preserve logs and data. Use reviewed forward fixes or a tested restore with explicit approval.
- [ ] If the domain fails, restore the recorded DNS and Pages setup in a coordinated order. Remove or redirect dangling DNS before releasing a domain binding. Verify HTTPS and redirects again, then reconcile Auth URLs, function origins and metadata. Keep the reserved project intact.
