begin;
grant insert(source,fingerprint,candidate) on public.source_queue to authenticated;
create policy import_report on public.source_queue for insert
 with check(rb.staff() and fingerprint ~ '^[a-f0-9]{64}$' and
 source ~ '^https://(www\.training\.nih\.gov|www\.embl\.org|www\.ebi\.ac\.uk)/' and
 jsonb_typeof(candidate)='object' and octet_length(candidate::text)<64000);
create function rb.alert_factor() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='verified' and exists(select from public.accounts where id=new.user_id) then
  insert into public.notifications(account,message) values(new.user_id,'Security alert');
 end if;
 return new;
end$$;
create trigger factor_notice after insert or update of status on auth.mfa_factors for each row execute function rb.alert_factor();
-- Schedule inside Postgres only if the operator has enabled pg_cron.
do $$begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('revqora-daily','16 3 * * *','select public.maintain()');
 end if;
end$$;
commit;
