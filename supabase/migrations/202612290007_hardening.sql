begin;
-- Do not collapse multiple status transitions within one transaction.
alter table public.notifications drop constraint notifications_account_message_post_created_key;
alter table public.notifications alter column created set default clock_timestamp();
create table rb.request_windows(
 account uuid references public.accounts on delete cascade,operation text,minute timestamptz,amount integer not null,
 primary key(account,operation,minute));
create function rb.limit_writes() returns trigger language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if auth.uid() is null then return new; end if;
 insert into rb.request_windows values(auth.uid(),tg_table_name,date_trunc('minute',now()),1)
 on conflict(account,operation,minute) do update set amount=rb.request_windows.amount+1 returning amount into n;
 if n>(case when tg_table_name='organizations' then 10 else 60 end) then raise exception 'Rate limit' using errcode='P0001';end if;
 delete from rb.request_windows where account=auth.uid() and minute<now()-interval '1 hour';
 return new;
end$$;
do $$declare t text;begin
 foreach t in array array['applications','organizations','publications','profiles','bookmarks','progress'] loop
 execute format('create trigger throttle before insert or update on public.%I for each row execute function rb.limit_writes()',t);
 end loop;
end$$;
-- Student and organization file permissions are never interchangeable.
revoke all on all tables in schema rb from anon,authenticated,public;
alter table public.profiles alter column retention_days set not null;
alter table public.profiles add constraint profile_length check(octet_length(concat_ws('',name,education,degree,goals,interests,countries))<65536);
commit;
