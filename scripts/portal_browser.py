"""Only for disposable loopback stack. Synthetic credentials never leave loopback."""
from platform_api import *
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'))
 for role,route,expected in [('Student','student','Profile'),('Company','company','Registration'),('Super Admin','admin','Accounts')]:
  creds=dict(email='qa-'+uuid4().hex+'@example.org',password=secrets.token_urlsafe(30))
  actual=call('auth/v1/signup',dict(**creds,data=dict(portal=role)))
  uid=actual['user']['id']
  if role=='Super Admin':sql(f"update public.accounts set role='Super Admin' where id='{uid}'")
  page=b.new_page(locale='en-US',viewport={'width':375,'height':800})
  page.route('**/platform/config.js',lambda r:r.fulfill(content_type='application/javascript',body="export const endpoint='http://127.0.0.1:5580',publishableKey='local-test';"))
  page.set_default_timeout(10000)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r: errors.append(r.status) if r.status>=400 and '/storage/v1/' not in r.url else None)
  page.goto('http://127.0.0.1:8241/index.html#bio/'+route)
  page.locator('.login input[type=email]').fill(creds['email'])
  page.locator('.login input[type=password]').fill(creds['password'])
  page.locator('.login button[type=submit]').click()
  page.locator('#workspace').get_by_text(expected,exact=False).first.wait_for()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if route=='student':
   page.get_by_label('Full name').fill('Synthetic Student')
   page.get_by_label('Interests',exact=True).fill('Biomedical Research')
   page.get_by_role('button',name='Save changes').click()
   page.locator('#workspace .bio-item').first.wait_for()
   page.locator('#workspace .bio-item h3 a').first.click()
   page.get_by_role('button',name='Save',exact=True).click()
   page.get_by_role('button',name='Remove',exact=True).wait_for()
  if route=='company':
   page.get_by_text('Registration',exact=True).click()
   for label,value in [('Organization','Test group'),('Website','https://example.org/'+uid),('Verification evidence','Synthetic')]:page.get_by_label(label,exact=True).fill(value)
   page.get_by_role('button',name='Request verification').click()
   page.get_by_text('Test group',exact=True).wait_for()
  if route=='admin':
   import base64,hmac,hashlib,time,struct
   page.get_by_role('button',name='Enable two-factor authentication').click()
   secret=page.locator('#workspace .bio-row form code').inner_text()
   if time.time()%30>26:time.sleep(5)
   digest=hmac.new(base64.b32decode(secret+'='*(-len(secret)%8)),struct.pack('>Q',int(time.time()/30)),hashlib.sha1).digest()
   offset=digest[-1]&15
   code=(int.from_bytes(digest[offset:offset+4],'big')&0x7fffffff)%1000000
   page.get_by_label('Verification code').fill(f'{code:06d}')
   page.get_by_role('button',name='Verify',exact=True).first.click()
   page.get_by_label('Verification code').wait_for(state='hidden')
   assert sql(f"select count(*) from auth.mfa_factors where user_id='{uid}' and status='verified'")=='1'
   assert sql(f"select count(*) from public.notifications where account='{uid}' and message='Security alert'")!='0'
   print('TOTP verified', flush=True)
   page.get_by_text('New content',exact=True).click()
   page.locator('#workspace select[aria-label=Content]').first.select_option('Announcement')
   page.locator('#workspace input[aria-label=Title]:visible').first.fill('Local QA '+uid)
   page.locator('#workspace textarea[aria-label=Description]:visible').last.fill('**Test** <img src=x onerror=alert(1)>')
   page.get_by_role('button',name='Preview').first.click()
   assert not page.locator('img[src=x]').count()
   page.locator('#workspace details[open] form').last.get_by_role('button',name='Save',exact=True).click()
   page.get_by_text('Draft · Local QA '+uid,exact=True).wait_for()
  assert not errors,errors
  page.goto('http://127.0.0.1:8241/index.html#bio/'+route)
  page.get_by_role('button',name='Sign out').click()
  page.wait_for_url('**#bio/home')
  print(role,'login, dashboard, sign out passed',flush=True)
  page.close()
 b.close()
