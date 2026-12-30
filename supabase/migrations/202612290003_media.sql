begin;
-- Attach only files already owned by this author or unchanged on a shared draft.
create function rb.check_media() returns trigger language plpgsql security definer set search_path='' as $$
declare f text; files text[];
begin
 if tg_table_name='organizations' then
  if new.logo is distinct from old.logo then files:=array[new.logo];end if;
 else
  if new.image is distinct from old.image then files:=array[new.image];end if;
  if new.attachment is distinct from old.attachment then files:=array_append(files,new.attachment);end if;
 end if;
 foreach f in array coalesce(files,array[]::text[]) loop
  if f is not null and (split_part(f,'/',1) is distinct from auth.uid()::text or not exists(select from storage.objects where bucket_id='rb-media' and name=f))
  then raise exception 'Invalid media';end if;
 end loop;
 return new;
end$$;
create trigger media_owner before insert or update on public.organizations for each row execute function rb.check_media();
create trigger media_owner before insert or update on public.publications for each row execute function rb.check_media();
-- Bootstrap is intentionally outside the API, callable only by a database owner.
create function rb.bootstrap(owner_id uuid,verified_email text) returns void language plpgsql security definer set search_path='' as $$
begin
 lock table public.accounts in share row exclusive mode;
 if exists(select from public.accounts where role='Super Admin') or not exists(select from auth.users where id=owner_id and email=verified_email and email_confirmed_at is not null)
 then raise exception 'Check ownership';end if;
 update public.accounts set role='Super Admin' where id=owner_id and not suspended;
 if not found then raise exception 'Account unavailable';end if;
end$$;
revoke all on function rb.bootstrap(uuid,text) from public,anon,authenticated,service_role;
create index on public.applications(expires);
create index on public.decisions(post);
create index on public.history(application);
create index on public.organizations(founder);
create index on public.publications(author);
create index on public.applications(document) where document is not null;
grant select on public.accounts to service_role;
commit;
