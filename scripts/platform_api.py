"""Run only against an isolated disposable GoTrue and PostgREST stack on loopback."""
import subprocess, secrets, json, urllib.request as http
from urllib.error import HTTPError
from uuid import uuid4
def call(path,data=None,token='',method=None,deny=False):
 headers={'Content-Type':'application/json','Prefer':'return=representation'}
 if token:headers['Authorization']='Bearer '+token
 req=http.Request('http://127.0.0.1:5580/'+path,None if data is None else json.dumps(data).encode(),headers,method=method)
 try:
  with http.urlopen(req,timeout=12) as resp:
   body=json.loads(resp.read() or b'null')
 except HTTPError as err:
  msg=err.read().decode()
  if deny and err.code in (400,401,403,404,409):return
  raise RuntimeError((path,err.code,msg[:300])) from None
 assert not deny or body==[],path
 return body
def sql(q):
 return subprocess.check_output(['docker','exec','rbpg','psql','-At','-v','ON_ERROR_STOP=1','-U','postgres','-c',q],text=True).strip()
def register(kind):
 d=dict(email='test-'+uuid4().hex+'@example.org',password=secrets.token_urlsafe(28))
 call('auth/v1/signup',dict(**d,data=dict(portal=kind,role='Super Admin')))
 s=call('auth/v1/token?grant_type=password',d)
 return s['user']['id'],s['access_token']
def rpc(tok,action,deny=False,**kw):return call('rest/v1/rpc/manage',dict(action=action,data=kw),tok,deny=deny)
def rows(tok,table):return call('rest/v1/'+table,token=tok)
def check():
 owner,admin=register('Super Admin')
 student,s=register('Student')
 other,t=register('Student')
 a,company=register('Company')
 b,rival=register('Company')
 assert rows(admin,'accounts')[0]['role']=='Student'
 sql(f"update public.accounts set role='Super Admin' where id='{owner}'")
 assert len(rows(admin,'accounts'))>=5
 assert len(rows(s,'profiles'))==1
 call('rest/v1/accounts?id=eq.'+student,{'role':'Super Admin'},s,'PATCH',True)
 call('rest/v1/profiles',deny=True)
 rpc(s,'account',True,id=student,role='Super Admin')
 org=rpc(company,'organization',name='Synthetic test',website='https://example.org/'+a,evidence='fixture')
 assert not rows(rival,'organizations?id=eq.'+org)
 fields=dict(kind='Opportunities',title='Synthetic '+a,body='Test only',category='Research',country='Test',specialty='Test',institution='Synthetic',source='https://example.org/',internal=True,eligibility='Test',org=org)
 rpc(company,'save',True,**fields)
 rpc(admin,'verify',id=org,status='Approved')
 post=rpc(company,'save',**fields)
 rpc(rival,'save',True,id=post,**fields)
 rpc(company,'transition',True,id=post,status='Published',reason='Test')
 rpc(company,'transition',id=post,status='Submitted')
 def visible():return any(x['id']==post for x in call('rest/v1/rpc/feed',{}))
 assert not visible()
 for status in ['Under review','Approved','Published']:rpc(admin,'transition',id=post,status=status,reason='Test')
 assert visible()
 call('rest/v1/bookmarks',dict(account=student,post=post),s)
 assert not rows(t,'bookmarks')
 call('rest/v1/profiles?id=eq.'+student,dict(alerts=True,interests='Test'),s,'PATCH')
 sql('select public.maintain();select public.maintain()')
 assert len(rows(s,'notifications?message=eq.New%20match&post=eq.'+post))==1
 call('rest/v1/progress',dict(account=student,track='Research',step='Study'),s)
 assert not rows(t,'progress')
 rpc(t,'apply',True,id=post,document=student+'/file.pdf')
 path=student+'/'+str(uuid4())+'.pdf'
 sql(f"insert into storage.objects(bucket_id,name) values('rb-private','{path}')")
 app=rpc(s,'apply',id=post,statement='Test',document=path)
 assert not rows(rival,'applications?id=eq.'+app) and not rows(t,'applications?id=eq.'+app)
 assert rows(company,'applications?id=eq.'+app)[0]['document']==path
 def file_access(who):
  return sql(f"""set role authenticated;set request.jwt.claims='{{"sub":"{who}"}}';select count(*) from storage.objects where name='{path}'""").splitlines()[-1]
 assert file_access(b)=='0' and file_access(a)=='1' and file_access(other)=='0'
 rpc(rival,'status',True,id=app,status='Accepted')
 rpc(company,'status',id=app,status='Interview')
 assert len(rows(s,'history'))==2 and len(rows(s,'notifications'))>=2
 rpc(s,'status',id=app,status='Withdrawn')
 assert file_access(a)=='0'
 rpc(company,'transition',id=post,status='Withdrawn')
 assert not visible()
 rpc(admin,'account',id=a,role='Company',suspended=True)
 rpc(company,'save',True,**fields)
 print('Local Auth and API checks passed: signup, login, self-promotion denied, tenant and profile isolation, moderation, feed, bookmarks, applications, file RLS, notifications, withdrawal and suspension.')
if __name__=='__main__':check()
