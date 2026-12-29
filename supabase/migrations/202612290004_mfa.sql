begin;
create or replace function rb.role_name() returns text language sql stable security definer set search_path='' as $$
 select a.role from public.accounts a join auth.users u using(id)
 where id=auth.uid() and not a.suspended and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now())
 and (current_setting('request.jwt.claims',true)::jsonb->>'aal'='aal2' or
 not exists(select from auth.mfa_factors f where f.user_id=a.id and f.status='verified'))
$$;
commit;
