from playwright.sync_api import sync_playwright, expect
import os,shutil,json
from pathlib import Path
base=os.getenv('BASE','http://127.0.0.1:8241/')
langs=json.load(open('assets/i18n/languages.json'))
Path('evidence').mkdir(exist_ok=True)
with sync_playwright() as engine:
 browser=engine.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'))
 page=browser.new_page(locale='en-US',reduced_motion='reduce',viewport={'width':320,'height':800})
 page.set_default_timeout(12000)
 errors=[]
 external=[]
 page.on('request',lambda request:external.append(request.url.split('?')[0]) if request.url.startswith(('http:','https:')) and not request.url.startswith(base) else None)
 page.on('pageerror',lambda e:errors.append(str(e)))
 def visit(key):
  page.goto(base+'index.html#bio/'+key)
  page.wait_for_function('route=>document.querySelector("#workspace")?.dataset.route===route',arg='#bio/'+key)
  page.wait_for_selector('#workspace h1')
 def fit():
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),page.url
 visit('home')
 for mode,animation in [('reduce','none'),('no-preference','bio-enter'),('reduce','none')]:
  page.emulate_media(reduced_motion=mode)
  # matchMedia emits its change event on the next rendering update.
  expect(page.locator('html')).to_have_attribute('data-motion','reduce' if mode=='reduce' else 'full')
  expect(page.locator('#workspace > div')).to_have_css('animation-name',animation)
 menu=page.locator('.account-menu summary')
 menu.click()
 page.locator('.account-menu a').first.press('Escape')
 assert menu.evaluate('el=>!el.parentElement.open && document.activeElement===el')
 for _ in range(2):
  if not page.locator('#theme').is_visible():menu.click()
  theme=page.locator('#theme')
  assert page.get_by_role('button',name=theme.inner_text(),exact=True).count()==1
  theme.click()
 if page.locator("#theme").is_visible():menu.click()
 for code in langs:
  page.evaluate("""lang=>{document.getElementById('locale').click();document.querySelector('#choices button[lang="'+lang+'"]').click()}""",code)
  page.wait_for_function("""code=>document.body.dataset.locale===code&&document.querySelector('#workspace').lang===code&&document.querySelector('#workspace h1')""",arg=code)
  assert page.locator('#workspace h1').inner_text()==json.load(open(f'assets/platform/locales/{code}.json'))['Workspace'],code
  fit()
 print('50 workspace locale switches passed',flush=True)
 page.evaluate("localStorage.setItem('revqora-bio-language','en')")
 page.reload()
 page.wait_for_selector('body[data-locale=en] #workspace h1')
 page.add_script_tag(path=os.getenv('AXE','node_modules/axe-core/axe.min.js'))
 for route in ['home','explore','research','student','company','admin','paths','toolkit','privacy','search']:
  visit(route)
  for w in [320,375,390,768,1024,1440,1920]:
   page.set_viewport_size({'width':w,'height':820})
   fit()
   if w==390 and route in ['explore','paths','home']:page.screenshot(path=f'evidence/bio-{route}.png')
  issues=page.evaluate('async()=> (await axe.run({runOnly:["heading-order","label-content-name-mismatch","label","button-name","link-name"]})).violations.map(i=>i.id)')
  assert not issues,(route,issues)
  if route in ['student','company','admin']:assert page.locator('.login input').count()==0
  if route=='search':
   assert page.evaluate("document.activeElement.type==='search'")
   page.get_by_role('searchbox',name='Search the site').fill('EMBL')
   assert page.locator('#workspace .grid a').count()>=2
  if route=='paths':assert page.locator('#workspace .grid a').count()==12
  if route=='toolkit':
   for name in page.locator('#workspace option').all_text_contents():
    page.locator('#workspace select').select_option(label=name)
    editor=page.locator('.editor')
    assert len(editor.input_value())>80
    editor.fill(editor.input_value()+' CUSTOM')
    with page.expect_download() as capture:page.get_by_role('button',name='Download').click()
    assert capture.value.path().read_text().endswith('CUSTOM')
  if route=='explore':
   page.locator('.refine summary').click()
   page.get_by_label('Country',exact=True).select_option('Germany')
   assert page.locator('.bio-item').count()==1
   page.get_by_role('button',name='Clear filters').click()
   assert page.locator('.bio-item').count()>=2
   page.locator('.bio-item h2 a').first.click()
   page.wait_for_selector('.facts')
   fit()
   if page.get_by_role('button',name='Add to calendar').count():
    with page.expect_download() as capture:page.get_by_role('button',name='Add to calendar').click()
    assert '20270126T170000Z' in capture.value.path().read_text()
  print(route,'passed',flush=True)
 visit('paths/Clinical%20Engineering')
 assert page.locator('#workspace section').count()>=10
 page.evaluate("async()=>{await navigator.serviceWorker.register('./worker.js');await navigator.serviceWorker.ready}")
 page.wait_for_function("!!navigator.serviceWorker.controller")
 page.context.set_offline(True)
 page.goto(base+'index.html#bio/explore')
 page.reload()  # Force a document request with the bookmark fragment while offline.
 page.wait_for_selector('.bio-item')
 assert page.get_by_text('You are offline.',exact=True).is_visible()
 assert not errors,errors
 assert not external,'Public mode unexpectedly requested external resources'
 print('Offline public explorer and reduced motion mode passed')
 browser.close()
