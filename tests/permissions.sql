begin;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select
 ('00000000-0000-4000-8000-00000000000'||n)::uuid,'fixture'||n||'@example.org',now(),
 jsonb_build_object('portal',case when n in (2,3) then 'Company' else 'Super Admin' end)
 from generate_series(1,5) n;
select rb.bootstrap('00000000-0000-4000-8000-000000000001','fixture1@example.org');
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000002"}';
select public.manage('organization','{"name":"Fixture","website":"https://example.org/test","evidence":"synthetic"}') as org \gset
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000001"}';
select public.manage('verify',jsonb_build_object('id',:'org','status','Approved'));
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000002"}';
select public.manage('save',jsonb_build_object('org',:'org','kind','Opportunities','country','Test','specialty','Test','institution','Fixture','title','Synthetic','body','Test','internal',true,'category','Research','eligibility','Fixture','source','https://example.org/test')) as post \gset
select public.manage('transition',jsonb_build_object('id',:'post','status','Submitted'));
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000003"}';
do $$begin
 assert not exists(select from public.organizations);
 assert not exists(select from public.publications);
 assert not exists(select from public.feed() t where t->>'title'='Synthetic');
end$$;
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000001"}';
select public.manage('transition',jsonb_build_object('id',:'post','status','Under review'));
select public.manage('transition',jsonb_build_object('id',:'post','status','Approved','reason','Synthetic'));
select public.manage('transition',jsonb_build_object('id',:'post','status','Published','reason','Synthetic'));
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000004"}';
do $$begin
 assert rb.role_name()='Student';
 assert (select count(*) from public.profiles)=1;
 begin
  update public.accounts set role='Super Admin';
  raise exception 'Unrestricted account update';
 exception when insufficient_privilege then null;
 end;
 assert exists(select from public.feed() t where t->>'title'='Synthetic');
end$$;
insert into public.bookmarks values(auth.uid(),:'post');
do $$begin
 begin
  insert into storage.objects(bucket_id,name) values('rb-private',auth.uid()::text||'/aa-bb.pdf');
  raise exception 'Upload validation bypass';
 exception when insufficient_privilege then null;
 end;
end$$;
reset role;
insert into storage.objects(bucket_id,name) values('rb-private',auth.uid()::text||'/aa-bb.pdf');
set local role authenticated;
select public.manage('apply',jsonb_build_object('id',:'post','document',auth.uid()::text||'/aa-bb.pdf')) as app \gset
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000003"}';
do $$begin
 assert not exists(select from public.applications);
 assert not exists(select from storage.objects);
 assert not exists(select from public.bookmarks);
end$$;
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000002"}';
do $$begin
 assert (select count(*) from public.applications)=1;
 assert (select count(*) from storage.objects)=1;
end$$;
select public.manage('status',jsonb_build_object('id',:'app','status','Interview'));
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000004"}';
do $$begin assert (select count(*) from public.notifications)=2;end$$;
select public.manage('status',jsonb_build_object('id',:'app','status','Withdrawn'));
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000002"}';
do $$begin assert not exists(select from storage.objects);end$$;
set local role anon;
do $$begin
 assert not exists(select from storage.objects);
 assert not has_table_privilege('anon','public.profiles','SELECT');
 assert not has_table_privilege('anon','public.applications','SELECT');
 assert not has_function_privilege('anon','public.manage(text,jsonb)','EXECUTE');
end$$;
rollback;
