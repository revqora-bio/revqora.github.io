from playwright.sync_api import sync_playwright
from inventory import read
from bs4 import BeautifulSoup
import os,sys,shutil
from pathlib import Path
from legal import check_legal
base=os.getenv('BASE','http://127.0.0.1:8241/')
out=Path('evidence')
out.mkdir(exist_ok=True)
errors=[]
langs=read('languages')
archive=BeautifulSoup(Path('daily-brief.html').read_text(),'html.parser')
headline, suffix=archive.title.text.split(' | ',1)
summary=archive.select_one('meta[name=description]')['content']
widths=[320,360,375,390,768,1024,1440,1920]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'))
 page=browser.new_page(locale='is-IS')
 page.set_default_timeout(12000)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type in ['warning','error'] else None)
 page.goto(base)
 page.wait_for_selector('body[data-locale=en]')
 for code in sys.argv[1:] or langs:
  data=read(code)
  for index,f in enumerate(sorted(Path('.').glob('*.html'))):
   page.goto(base+f.name)
   page.wait_for_selector('body[data-locale]')
   if index:assert page.locator('body').get_attribute('data-locale')==code
   page.locator('#locale').click()
   page.locator('dialog input').fill(langs[code])
   page.locator('#choices button[lang="'+code+'"]').click()
   ready='body[data-locale="'+code+'"]'
   page.wait_for_selector(ready)
   if f.name in ('privacy-policy.html','terms.html'):check_legal(page,code,f.name)
   page.reload()
   page.wait_for_selector(ready)
   assert page.locator('html').get_attribute('dir')==('rtl' if code in ['ar','ur','he','fa'] else 'ltr')
   assert page.locator('#locale span').inner_text()==langs[code]
   assert page.locator('html').get_attribute('lang')==code
   assert page.locator('#locale').get_attribute('aria-label')==data['Language']+' · '+langs[code]
   assert page.locator('nav a[href="about.html"]').text_content()==data['About']
   assert page.locator('nav a[href="daily-brief.html"]').text_content()==data['Daily Bio Brief']
   assert page.locator('nav').get_attribute('aria-label')==data['Main navigation']
   assert page.locator('main').evaluate('el=>!el.innerText.includes("�")')
   if f.name=='daily-brief.html':
    title=page.title()
    assert title==data[headline]+' | '+suffix
    for selector in ['[name=description]', '[property="og:description"]']:
     assert page.locator(selector).get_attribute('content')==data[summary]
    assert page.locator('[property="og:title"]').get_attribute('content')==title
   else:
    assert page.title().endswith(' | REVQORA BIO')
   assert page.locator('footer .legal-links a').evaluate_all(
    'links=>links.map(a=>a.getAttribute("href"))'
   )==['privacy-policy.html','terms.html','about.html#contact']
   if f.name in ('privacy-policy.html','terms.html'):
    check_legal(page,code,f.name)
   # Keep the unfinished parent site out of every localized BIO page.
   assert not page.evaluate("""() => {
     const parent = new URL('revqora/', document.baseURI).href;
     return [...document.links].some(a => a.href.startsWith(parent) ||
       a.href.split(/[?#]/)[0] === parent.slice(0, -1));
   }"""), (f.name, code)
   if f.name=='daily-brief.html':assert page.locator('article a[href^="https://revqorabio.substack.com/p/"]').count()>=19
   if f.name=='opportunities.html':
    page.select_option('#category','Research')
    assert page.locator('#results article').count()==3
    page.fill('#q','zzzzzz')
    assert page.locator('#results p').count()==1
    page.fill('#q','')
    page.select_option('#category','')
   for w in widths:
    page.set_viewport_size({'width':w,'height':850})
    if page.evaluate('document.documentElement.scrollWidth>innerWidth'):errors.append([code,f.name,w,'overflow'])
    if (code,w) in [('kn',375),('ar',390),('en',1440),('ur',320),('ja',768),('fa',375),('he',320),('my',390),('am',768),('si',375)]:
     page.screenshot(path=out/f'{code}-{w}-{f.stem}.png',full_page=True)
   if code in ['en','ar','kn','fa','he','my']:
    page.add_script_tag(path=os.environ.get('AXE','node_modules/axe-core/axe.min.js'))
    for issue in page.evaluate('async()=> (await axe.run({runOnly:["wcag2a","wcag2aa","wcag21aa","wcag22aa"]})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])'):
     errors.append([code,f.name,issue])
   page.set_viewport_size({'width':320,'height':700})
   page.locator('#locale').press('Enter')
   assert page.locator('dialog input').evaluate('el=>document.activeElement===el')
   assert page.locator('dialog').evaluate('el=>el.scrollWidth<=el.clientWidth')
   assert page.locator('#choices [aria-pressed=true]').get_attribute('lang')==code
   assert page.locator('#choices button').count()==len(langs)==50
   assert page.locator('#choices').evaluate('''el=>{
     const names=new Intl.DisplayNames(['en'],{type:'language'});
     const sorted=[...el.children].map(b=>names.of(b.lang==='no'?'nb':b.lang));
     return sorted.every((n,i)=>!i || sorted[i-1].localeCompare(n,'en',{sensitivity:'base'})<=0);
   }''')
   assert page.locator('#choices').evaluate('el=>el.scrollWidth<=el.clientWidth')
   page.keyboard.press('ArrowDown')
   assert page.locator('#choices button').first.evaluate('el=>document.activeElement===el')
   page.keyboard.press('Escape')
   assert page.locator('#locale').evaluate('el=>document.activeElement===el')
  print(code,(index+1)*len(widths),'viewport checks, cumulative errors',len(errors),errors[-2:],flush=True)
 page.locator('#locale').click()
 page.locator('dialog button[lang=en]').first.click()
 page.wait_for_selector('body[data-locale=en]')
 browser.close()
if errors:raise AssertionError(errors)
