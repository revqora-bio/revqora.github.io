-- Design for review only. Outside migrations, with no anonymous intake.
create table rb.listing_reports (
 id uuid primary key default gen_random_uuid(),
 listing uuid not null references public.publications(id),
 reason text not null check (length(trim(reason)) between 1 and 1500),
 state text not null default 'Submitted' check (state in ('Submitted','Under review','Corrected','Dismissed')),
 reviewer uuid references public.accounts(id) on delete set null,
 created_at timestamptz not null default now(),
 resolved_at timestamptz,
 check ((state in ('Corrected','Dismissed')) = (resolved_at is not null))
);
create index listing_reports_queue on rb.listing_reports(state,created_at);
alter table rb.listing_reports enable row level security;
revoke all on rb.listing_reports from public, anon, authenticated;
-- No client policies. A reviewed server endpoint must authorize moderation,
-- limit intake, check published IDs and log each transition before enabling.
