# Biomedical platform review guide

**Activation deferred.** Follow the [custom-domain checklist](CUSTOM-DOMAIN.md) for the future production origin. The Pages URLs below describe the current static host only.

The static site and the separate parent site remain on Pages. Visit index.html#bio/home to explore. Empty endpoint and publishableKey in assets/platform/config.js keep hosted account operations disabled. With configuration, approved database publications drive the workspace and supplement static pages. A database outage must be reported, never silently replaced with outdated entries.

## Data and access

Accounts control roles separately from editable profiles. Organization membership, verification and explicit publication permissions govern company access. Typed publications share moderation, revisions and translations across research, opportunities and editorial content. Applications reference students and listings. Document paths point to private objects. The browser uses the pinned Supabase JS client. Privileged transitions run in SQL with authorization checks. Read the migrations in order, including the final removal of direct Storage insert permission. Function secrets stay in Supabase.

The directory is a curated starting set. See assets/platform/catalog.json and scripts/catalog.py. The Wednesday source workflow outputs evidence/source-report.json for staff to inspect and import. Confirm terms and routing before adding sources. Verify every fact manually at the official link before approval. Review proposed changes to scripts/source-baseline.json separately. No automatic publication. Recommendations are field comparisons. No behavioral tracker or outbound notification mail is enabled.

## Repeatable checks

Use Python 3.12, Node 22, Docker and Deno 2. Install requirements.txt with pip, run npm ci --ignore-scripts and python -m playwright install --with-deps chromium. Follow .github/workflows/website-validation.yml for the complete matrix. Run bash tests/integration.sh on an isolated machine with ports 5580–5582 and 8241 available. It creates disposable containers with local email auto-confirmation and random secrets, then removes them. It exercises GoTrue and PostgREST with synthetic accounts. Storage is a SQL fixture. Never use tests/postgres.sql or tests/permissions.sql on a hosted project. The Deno checks cover file signatures and types, not malware detection or hosted delivery.

## Release gates

1. Obtain explicit deployment approval. The intended project is zpzzzxqgscrutkhkufkt, organization vymszoamtpbkblqtlzfu, Mumbai. Verify its identity, backups and existing objects first. Keep the previous Pages revision available. Do not reset a hosted database.
2. With Supabase CLI authenticated as an authorized operator, initialize local CLI config if absent, run supabase link --project-ref zpzzzxqgscrutkhkufkt and enable pg_cron in Database Extensions. Review supabase db push --dry-run before supabase db push. Check cron.job for revqora-daily at 03:16 UTC. If cron was missing during migration and the job is absent, enable it and run the following once as database owner.

       select cron.schedule('revqora-daily','16 3 * * *','select public.maintain()');

3. Run supabase functions deploy upload and supabase functions deploy delete-self. Verify JWT signing compatibility and the built-in environment secrets. Confirm both buckets are private. Check unauthorized and cross-tenant reads, short-lived URLs, uploads, withdrawal, deletion, orphan cleanup and retention with isolated accounts. Add malware scanning and quotas before accepting public uploads.
4. Set Auth Site URL to https://revqora-bio.github.io/revqorabio.github.io/ and allow that base followed by index.html?reset=1, index.html?portal=Student%20portal and index.html?portal=Company%20portal. Enable email confirmation, verified SMTP, abuse limits and TOTP. Test actual confirmation, recovery and MFA. Verify the existing owner's identity out of band, confirmed email and UUID before a database owner runs this once in the private SQL editor.

       select rb.bootstrap('<verified UUID>'::uuid,'<verified owner email>');

5. Review privacy, retention, scientific terminology, translation licensing and remaining English content. After approval, set endpoint to https://zpzzzxqgscrutkhkufkt.supabase.co and publishableKey to the public publishable key only. Bump worker.js cache version on asset updates. Test from the target origin. Verify production links, offline behavior, permissions and email before announcing availability. If verification fails, disable the frontend connection, revoke affected access, restore the prior Pages build and review forward database fixes. Browser configuration alone cannot revoke API access.
