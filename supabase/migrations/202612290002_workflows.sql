begin;
create function public.manage(action text, data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); r text:=rb.role_name(); target uuid:=(data->>'id')::uuid;
 o uuid:=(data->>'org')::uuid; next_state text:=data->>'status';
 p public.publications; a public.applications; item public.publications;
begin
 if r is null then raise exception 'Access denied'; end if;
 if action='organization' and r='Company' then
  if target is null then
   insert into public.organizations(founder,name,website,evidence,logo)
   values(u,data->>'name',data->>'website',data->>'evidence',data->>'logo') returning id into target;
   insert into public.members values(target,u);
  else
   update public.organizations set name=data->>'name',website=data->>'website',evidence=data->>'evidence',logo=data->>'logo',
    status='Pending',trusted=false where id=target and founder=u and status<>'Suspended';
   if not found then raise exception 'Access denied'; end if;
  end if;
 elsif action='verify' and rb.admin() then
  update public.organizations set status=next_state,trusted=next_state='Approved' and coalesce((data->>'trusted')::boolean,false)
  where id=target;
 elsif action='member' and rb.admin() then
  if not exists(select from public.accounts where id=target and role='Company' and not suspended) then raise exception 'Invalid member'; end if;
  if data->>'remove'='true' then delete from public.members where account=target and org=o;
  else insert into public.members values(o,target) on conflict do nothing; end if;
 elsif action='account' and rb.admin() and target<>u and data->>'role' in ('Company','Student','Moderator') then
  update public.accounts set role=data->>'role',suspended=(data->>'suspended')::boolean where id=target and role<>'Super Admin';
  if not found then raise exception 'Access denied';end if;
  insert into public.notifications(account,message) values(target,'Security alert');
 elsif action='save' then
  if target is not null then
   select * into strict p from public.publications where id=target for update;
   if not rb.editor(target) or p.status not in ('Draft','Rejected','Withdrawn','Archived') then raise exception 'Access denied'; end if;
   o:=p.org;
  end if;
  if not rb.staff() and not rb.member(o) then raise exception 'Access denied'; end if;
  item:=jsonb_populate_record(null::public.publications,data);
  if o is not null and item.kind not in ('Opportunities','Research record') then raise exception 'Access denied'; end if;
  if target is null then
   insert into public.publications(org,author,kind,title,body) values(o,u,item.kind,item.title,item.body) returning id into target;
  end if;
  update public.publications set title=item.title,kind=item.kind,body=item.body,category=item.category,
   locale=coalesce(item.locale,'en'),institution=item.institution,country=item.country,location=item.location,
   specialty=item.specialty,eligibility=item.eligibility,citizenship=item.citizenship,degree=item.degree,
   funding=item.funding,mode=item.mode,opens=item.opens,deadline=item.deadline,source=item.source,
   apply_url=item.apply_url,internal=coalesce(item.internal,false),seo=item.seo,
   attachment=item.attachment,image=item.image,featured=rb.staff() and coalesce(item.featured,false),
   publish_at=coalesce(item.publish_at,now()),status='Draft',verified_at=null,updated=now()
   where id=target returning * into p;
  update public.translations set reviewed=false where post=target;
  insert into public.revisions(post,version) values(target,to_jsonb(p));
 elsif action='transition' then
  select * into strict p from public.publications where id=target for update;
  if not rb.editor(target) then raise exception 'Access denied'; end if;
  if not coalesce(
    (p.status='Draft' and next_state='Submitted') or
    (next_state='Withdrawn' and p.status in ('Submitted','Approved','Under review','Published')) or
    (rb.staff() and ((p.status='Submitted' and next_state='Under review') or
     (p.status='Under review' and next_state in ('Approved','Rejected')) or
     (p.status='Approved' and next_state='Published') or
     (p.status='Published' and next_state='Archived'))) or
    (next_state='Published' and p.status='Submitted' and rb.member(p.org)
     and exists(select from public.organizations where id=p.org and trusted)),false)
   then raise exception 'Invalid transition'; end if;
  if next_state in ('Approved','Rejected','Published') and nullif(trim(data->>'reason'),'') is null then raise exception 'Evidence required'; end if;
  update public.publications set status=next_state,updated=now(),
    verified_at=case when next_state='Published' then now() else verified_at end where id=target;
  insert into public.decisions(post,reviewer,state,reason) values(target,u,next_state,data->>'reason');
 elsif action='apply' and r='Student' then
  select * into strict p from public.publications where id=target for share;
  if not rb.live(target) or p.kind<>'Opportunities' or p.deadline<current_date or p.opens>current_date then raise exception 'Closed'; end if;
  if data->>'document' is not null and (not p.internal or not exists(select from storage.objects
    where bucket_id='rb-private' and name=data->>'document' and split_part(name,'/',1)=u::text)) then raise exception 'Invalid file';end if;
  insert into public.applications(account,post,statement,document,internal,expires)
   select u,p.id,data->>'statement',data->>'document',p.internal,now()+make_interval(days=>retention_days)
   from public.profiles where id=u returning id into target;
  insert into public.history(application,state) values(target,'Submitted');
  insert into public.notifications(account,message,post) values(u,'Application received',p.id);
 elsif action='status' then
  select * into strict a from public.applications where id=target for update;
  select * into strict p from public.publications where id=a.post;
  if a.status='Withdrawn' or not coalesce(
   (rb.member(p.org) and a.internal and a.expires>now() and next_state in ('Under review','Interview','Accepted','Rejected'))
   or (u=a.account and r='Student' and (not a.internal or next_state='Withdrawn')),false)
   then raise exception 'Access denied'; end if;
  update public.applications set status=next_state where id=target;
  insert into public.history(application,state) values(target,next_state);
  insert into public.notifications(account,message,post) values(a.account,'Application status changed',a.post);
 else raise exception 'Access denied'; end if;
 return target;
end$$;
revoke execute on function public.manage(text,jsonb) from public,anon;
grant execute on function public.manage(text,jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('rb-private','rb-private',false,5242880,array['application/pdf']),
 ('rb-media','rb-media',false,5242880,array['image/png','image/jpeg','image/webp','application/pdf']);
create function rb.file_read(b text,f text) returns boolean language sql stable security definer set search_path='' as $$
 select (rb.role_name() is not null and split_part(f,'/',1)=auth.uid()::text)
 or (b='rb-private' and exists(select from public.applications a join public.publications p on p.id=a.post
 where a.document=f and rb.applicant(a.id) and rb.member(p.org)))
 or (b='rb-media' and (rb.staff() or exists(select from public.publications p where (p.image=f or p.attachment=f)
 and (rb.live(p.id) or rb.member(p.org))) or exists(select from public.organizations g where g.logo=f and g.status='Approved')))
$$;
create policy rb_files_read on storage.objects for select to authenticated,anon
 using(bucket_id in ('rb-private','rb-media') and rb.file_read(bucket_id,name));
create policy rb_files_create on storage.objects for insert to authenticated
 with check(split_part(name,'/',1)=auth.uid()::text and
 ((bucket_id='rb-private' and rb.role_name()='Student' and name ~ '^[a-f0-9-]+/[a-f0-9-]+\.pdf$') or
 (bucket_id='rb-media' and (rb.staff() or rb.role_name()='Company') and name ~ '^[a-f0-9-]+/[a-f0-9-]+\.(pdf|webp|jpg|png)$')));
create policy rb_files_delete on storage.objects for delete to authenticated
 using(bucket_id in ('rb-private','rb-media') and split_part(name,'/',1)=auth.uid()::text and rb.role_name() is not null);
create table rb.sent(account uuid references public.accounts on delete cascade,post uuid references public.publications,
 message text,primary key(account,post,message));
create function public.maintain() returns void language plpgsql security definer set search_path='' as $$
begin
 delete from public.applications where expires<=now();
 with candidates as (
 select b.account,b.post,'Deadline approaching' as msg from public.bookmarks b join public.publications p on p.id=b.post
 join public.profiles s on s.id=b.account where s.alerts and rb.live(p.id) and p.deadline between current_date and current_date+7
 union
 select s.id,p.id,'New match' from public.profiles s join public.publications p on
 (lower(p.specialty)=any(regexp_split_to_array(lower(s.interests),'\s*,\s*')) or lower(p.country)=any(regexp_split_to_array(lower(s.countries),'\s*,\s*')))
 where s.alerts and rb.live(p.id) and (p.deadline is null or p.deadline>=current_date)
 ), fresh as (insert into rb.sent select * from candidates on conflict do nothing returning *)
 insert into public.notifications(account,post,message) select account,post,message from fresh;
 update public.publications set status='Archived',updated=now() where deadline<current_date-30 and status='Published' and kind in ('Opportunities','Research record');
end$$;
revoke execute on function public.maintain() from public,anon,authenticated;
grant execute on function public.maintain() to service_role;
notify pgrst,'reload schema';
commit;
