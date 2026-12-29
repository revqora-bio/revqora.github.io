-- Explicit grants. Only migration owners can provision the first owner.
begin;
create schema rb;
revoke all on schema rb from public;
grant usage on schema rb to authenticated,anon;
create table public.accounts(
 id uuid primary key references auth.users on delete cascade,
 role text not null default 'Student' check(role in ('Student','Company','Moderator','Super Admin')),
 suspended boolean not null default false, created timestamptz not null default now());
create table public.profiles(
 id uuid primary key references public.accounts on delete cascade,
 name text, education text, degree text, goals text, interests text, countries text,
 alerts boolean not null default false, retention_days int default 180 check(retention_days between 30 and 730));
create table public.organizations(
 id uuid primary key default gen_random_uuid(), founder uuid references public.accounts on delete set null,
 name text not null check(length(trim(name)) between 2 and 170),
 website text not null check(website ~ '^https://[^[:space:]]+$'), evidence text not null,
 logo text, status text not null default 'Pending' check(status in ('Pending','Approved','Rejected','Suspended')),
 trusted boolean not null default false, unique(website));
create table public.members(
 org uuid references public.organizations on delete cascade,
 account uuid references public.accounts on delete cascade,primary key(org,account));
create index on public.members(account);
create table public.categories(name text primary key);
insert into public.categories values ('Job'),('Internship'),('Research'),('Fellowship'),('Scholarship'),('Workshop'),('Training'),('Conference'),('Hackathon');
create table public.publications(
 id uuid primary key default gen_random_uuid(), org uuid references public.organizations,
 author uuid references public.accounts on delete set null,
 kind text not null check(kind in ('Opportunities','Research record','Announcement','Homepage','Career resource','Daily Bio Brief')),
 category text references public.categories, title text not null check(length(trim(title)) between 1 and 260),
 body text not null check(length(body) between 1 and 30000),
 locale text not null default 'en' check(locale ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
 institution text, country text, location text, specialty text, eligibility text, citizenship text, degree text, funding text,
 mode text check(mode in ('Remote','On site','Hybrid')), opens date, deadline date, check(deadline>=opens),
 source text check(source ~ '^https://[^[:space:]]+$'), apply_url text check(apply_url ~ '^https://[^[:space:]]+$'),
 internal boolean not null default false, featured boolean not null default false,
 seo text, attachment text, image text, publish_at timestamptz not null default now(),
 status text not null default 'Draft' check(status in ('Draft','Submitted','Under review','Approved','Published','Archived','Rejected','Withdrawn')),
 verified_at timestamptz, updated timestamptz not null default now(), created timestamptz not null default now(),
 check(org is null or kind in ('Opportunities','Research record')),
 check(not internal or (org is not null and kind='Opportunities')),
 check(status not in ('Submitted','Under review','Approved','Published') or kind not in ('Opportunities','Research record') or
 (source is not null and trim(coalesce(institution,''))<>'' and trim(coalesce(country,''))<>'' and trim(coalesce(specialty,''))<>'' and category is not null
 and (kind='Research record' or ((internal or apply_url is not null) and trim(coalesce(eligibility,''))<>'')))));
create index on public.publications(org,status);
create index on public.publications(status,publish_at,deadline);
create unique index live_source on public.publications(lower(split_part(source,'#',1)),lower(title)) where status='Published';
create table public.revisions(id bigint generated always as identity primary key, post uuid references public.publications on delete cascade,
 version jsonb not null, created timestamptz default now());
create index on public.revisions(post);
create table public.decisions(id bigint generated always as identity primary key, post uuid references public.publications,
 reviewer uuid references public.accounts on delete set null, state text, reason text, created timestamptz default now());
create table public.translations(post uuid references public.publications on delete cascade, locale text, title text not null, body text not null,
 reviewed boolean default false, primary key(post,locale));
create table public.bookmarks(account uuid references public.accounts on delete cascade,post uuid references public.publications on delete cascade,primary key(account,post));
create index on public.bookmarks(post);
create table public.progress(account uuid references public.accounts on delete cascade, track text, step text, primary key(account,track,step));
create table public.applications(
 id uuid primary key default gen_random_uuid(), account uuid not null references public.accounts on delete cascade,
 post uuid not null references public.publications, statement text check(length(statement)<=8000),
 document text, internal boolean not null, status text not null default 'Submitted' check(status in ('Submitted','Under review','Interview','Accepted','Rejected','Withdrawn')),
 created timestamptz not null default now(), expires timestamptz not null,unique(account,post));
create index on public.applications(post);
create table public.history(id bigint generated always as identity primary key,application uuid references public.applications on delete cascade,
 state text,created timestamptz default now());
create table public.notifications(id bigint generated always as identity primary key,account uuid references public.accounts on delete cascade not null,
 message text not null,post uuid references public.publications, created timestamptz default now(),unique(account,message,post,created));
create index on public.notifications(account);
create table public.audit(id bigint generated always as identity primary key,actor uuid,action text,entity text,created timestamptz default now());
create table public.settings(name text primary key,value text not null);
create table public.source_queue(id uuid primary key default gen_random_uuid(), source text not null, fingerprint text unique not null,
 candidate jsonb not null,checked timestamptz default now(),state text default 'Pending');
create function rb.enroll() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.accounts(id,role) values(new.id,case when new.raw_user_meta_data->>'portal'='Company' then 'Company' else 'Student' end);
 insert into public.profiles(id) values(new.id);
 return new;
end$$;
create trigger rb_enroll after insert on auth.users for each row execute function rb.enroll();
create function rb.role_name() returns text language sql stable security definer set search_path='' as $$
 select a.role from public.accounts a join auth.users u using(id)
 where id=auth.uid() and not a.suspended and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now())
$$;
create function rb.admin() returns boolean language sql stable as $$ select coalesce(rb.role_name()='Super Admin',false) $$;
create function rb.staff() returns boolean language sql stable as $$ select coalesce(rb.role_name() in ('Super Admin','Moderator'),false) $$;
create function rb.member(o uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.members m join public.organizations g on g.id=m.org
 where m.org=o and m.account=auth.uid() and g.status='Approved' and rb.role_name()='Company')
$$;
create function rb.live(p uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.publications x left join public.organizations g on g.id=x.org
 where x.id=p and x.status='Published' and x.publish_at<=now() and (x.org is null or g.status='Approved'))
$$;
create function rb.editor(p uuid) returns boolean language sql stable security definer set search_path='' as $$
 select rb.staff() or exists(select from public.publications x where x.id=p and rb.member(x.org))
$$;
create function rb.applicant(a uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.applications x join public.publications p on p.id=x.post where x.id=a
 and ((x.account=auth.uid() and rb.role_name()='Student') or
 (x.internal and x.status<>'Withdrawn' and x.expires>now() and rb.member(p.org))))
$$;
do $$declare n text;begin
 foreach n in array array['accounts','profiles','organizations','members','categories','publications','revisions','decisions','translations','bookmarks','progress','applications','history','notifications','settings','audit','source_queue'] loop
 execute format('alter table public.%I enable row level security',n);
 execute format('revoke all on public.%I from public,anon,authenticated',n);
 execute format('grant select on public.%I to authenticated',n);
 end loop;
end$$;
grant select on public.categories,public.translations to anon;
grant update(name,education,degree,goals,interests,countries,alerts,retention_days) on public.profiles to authenticated;
grant insert,delete on public.bookmarks,public.progress to authenticated;
grant delete on public.notifications,public.applications to authenticated;
grant insert,update on public.settings,public.translations to authenticated;
grant update(state) on public.source_queue to authenticated;
grant insert,select,update on public.source_queue to service_role;
create policy accounts_reader on public.accounts for select using(id=auth.uid() or rb.admin());
create policy self on public.profiles using(id=auth.uid() and rb.role_name() is not null);
create policy org_reader on public.organizations for select using(rb.admin() or rb.member(id) or (founder=auth.uid() and rb.role_name()='Company'));
create policy member_reader on public.members for select using(rb.admin() or rb.member(org));
create policy categories_all on public.categories for select using(true);
create policy private_posts on public.publications for select using(rb.staff() or rb.member(org));
create policy revisions_reader on public.revisions for select using(rb.editor(post));
create policy decisions_reader on public.decisions for select using(rb.editor(post));
create policy translations_view on public.translations for select using(reviewed and rb.live(post));
create policy translations_manage on public.translations using(rb.staff()) with check(rb.staff());
create policy own_bookmarks on public.bookmarks using(account=auth.uid() and rb.role_name()='Student')
 with check(account=auth.uid() and rb.role_name()='Student' and rb.live(post));
create policy own_progress on public.progress using(account=auth.uid() and rb.role_name()='Student');
create policy app_reader on public.applications for select using(rb.applicant(id));
create policy app_remove on public.applications for delete using(account=auth.uid() and rb.role_name()='Student');
create policy history_reader on public.history for select using(rb.applicant(application));
create policy inbox on public.notifications using(account=auth.uid() and rb.role_name() is not null);
create policy owner_only on public.audit for select using(rb.admin());
create policy settings_owner on public.settings using(rb.admin());
create policy review_sources on public.source_queue using(rb.staff());
-- Only public fields, no applicant, verification, staff or author IDs.
create function public.feed() returns setof jsonb language sql stable security definer set search_path='' as $$
 select (to_jsonb(p)-'author'-'org')||jsonb_build_object('organization',g.name,'logo',g.logo)
 from public.publications p left join public.organizations g on g.id=p.org where rb.live(p.id)
 order by p.featured desc,p.publish_at desc
$$;
grant execute on function public.feed() to anon, authenticated;
create function rb.log_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.audit(actor,action,entity) values(auth.uid(),tg_table_name||' '||tg_op,
 coalesce(to_jsonb(new)->>'id',to_jsonb(new)->>'name',to_jsonb(new)->>'post',to_jsonb(new)->>'org'));
 return new;
end$$;
do $$declare n text;begin
 foreach n in array array['accounts','organizations','members','publications','translations','settings','source_queue'] loop
 execute format('create trigger log_event after insert or update or delete on public.%I for each row execute function rb.log_event()',n);
 end loop;
end$$;
commit;
