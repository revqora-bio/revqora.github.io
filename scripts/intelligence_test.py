"""Offline regression tests against a local server. Never submit reports."""
from catalog import records,reviews,validate_reviews
from playwright.sync_api import sync_playwright
from urllib.parse import parse_qs,urlsplit
import shutil,os
from copy import deepcopy
for field in ['checked','evidence','source','publication','updated']:
 bad=deepcopy(reviews)
 del bad[records[0]['id']][field]
 try:validate_reviews(records,bad)
 except (KeyError,AssertionError):continue
 raise AssertionError(field)
try:validate_reviews(records+records[:1],reviews)
except AssertionError:pass
else:raise AssertionError('duplicate')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'))
 p=b.new_page(reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.set_default_timeout(12000)
 base=os.getenv('BASE','http://127.0.0.1:8241/')
 def visit(route):
  p.goto(base+'index.html#bio/'+route)
  p.wait_for_selector('#workspace[data-route="#bio/'+route+'"] h1')
 def fit():
  for w in (360,390,768,1024,1440,1920):
   p.set_viewport_size(dict(width=w,height=860))
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,p.url)
 visit('explore')
 assert p.evaluate("""async()=>{
 const mod=await import('./assets/platform/intelligence.js');
 const [sip,rolling]=await mod.catalog();
 const end=Date.parse(sip.deadline_at);
 return mod.status(sip,end)==='Deadline passed'&&mod.status(sip,end-1000)==='Closing soon'
  &&mod.status(sip,end-9*86400000)==='Open'&&mod.status(rolling)==='Deadline unknown'
  &&mod.verification({...sip,evidence:null})==='Verification pending'
  &&mod.verification({...sip,checked:null})==='Verification pending'
 }""")
 grid=p.locator('#workspace .grid')
 assert grid.locator('article').count()==3
 for box in grid.locator('.compare-option').all():box.check()
 assert p.locator('.compare-scroll th[scope=col]').count()==3
 fit()
 mail=urlsplit(grid.locator('a[href^="mailto:"]').first.get_attribute('href'))
 args=parse_qs(mail.query)
 assert mail.path=='revqorabio@gmail.com' and any(r['id'] in args['subject'][0] and r['source'] in args['body'][0] for r in records)
 p.locator('.refine summary').click()
 for label,value,n in [('Status','Deadline unknown',2),('Country','Germany',1),('Category','Internship',2)]:
  p.locator('.refine').get_by_label(label,exact=True).select_option(value)
  assert grid.locator('article').count()==n
  p.get_by_role('button',name='Clear filters').click()
 p.get_by_label('Sort',exact=True).select_option('Organization')
 assert grid.locator('h2').first.inner_text()=='Undergraduates at EMBL'
 visit('item/'+records[0]['id'])
 assert p.locator('#workspace input[type=checkbox]').count()==4
 if p.get_by_text('Add to calendar',exact=True).count():
  with p.expect_download() as cap:p.get_by_text('Add to calendar',exact=True).click()
  raw=cap.value.path().read_bytes()
  assert b'DTSTART:20270126T170000Z' in raw and max(map(len,raw.split(b'\r\n')))<=75
 visit('glossary')
 assert grid.locator('article').count()==18
 p.locator('#workspace input').fill('Biosensors')
 assert 0<grid.locator('article').count()<18
 fit()
 visit('search')
 q=p.locator('#workspace input')
 q.fill('Biosensors')
 assert grid.locator('a[href*="glossary/"] mark').count()
 q.fill('Verification and deadlines')
 assert grid.locator('a[href$="verification.html#verification"]').count()
 p.goto(base+'daily-brief.html')
 p.locator('#browse-editions input[type=date]').fill('2026-12-31')
 assert p.locator('#daily-brief article:visible').count()==1 and p.locator('#edition-020').is_visible()
 assert not errors,errors
 b.close()
print('Evidence, duplicate, deadline, comparison, report, filters, glossary, search and archive checks passed')
