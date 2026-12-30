"""Read-only public checks. Set ENGINE and BASE for each browser and deployment."""
import os, json, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
engine=os.getenv('ENGINE','chromium')
base=os.getenv('BASE','http://127.0.0.1:8241/')
live=base.startswith('https://revqora-bio.github.io/')
out=Path(os.getenv('EVIDENCE','evidence/repair'))/('production' if live else 'local')/engine
out.mkdir(parents=True,exist_ok=True)
errors=[]
widths=[360,390,768,1024,1440,1920]
def inspect(page,route):
 for width in widths:
  page.set_viewport_size({'width':width,'height':900})
  page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
  images=page.evaluate('''async()=>Promise.all([...document.images].filter(i=>i.clientWidth).map(async i=>{
   i.loading='eager';await i.decode();
   const rect=i.getBoundingClientRect()
   return [i.currentSrc.split('/').pop(),i.clientWidth,i.clientHeight,Number((i.naturalWidth/i.naturalHeight).toFixed(3)),Math.round(rect.left),Math.round(rect.right)]
  }))''')
  overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
  print('geometry',route,width,overflow,images,flush=True)
  if not live:
   assert overflow<=1,(route,width,overflow)
   for src,w,h,ratio,l,r in images:
    assert l>=-1 and r<=width+1 and abs(w/h-ratio)<.045,(route,width,src,w,h,ratio,l,r)
  if engine=='chromium' and width in [360,768,1440] or width==390 and route=='index':
   page.screenshot(path=out/f'{route}-{width}.png',full_page=True)
with sync_playwright() as pw:
 browser=getattr(pw,engine).launch(**({'executable_path':os.getenv('CHROME') or shutil.which('chromium')} if engine=='chromium' else {}))
 print(engine,browser.version,base,flush=True)
 page=browser.new_page(locale='en-US',reduced_motion='reduce',ignore_https_errors=os.getenv('ALLOW_TEST_CA')=='1')
 page.set_default_timeout(25000)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
 page.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
 for file in ['index','about','daily-brief','opportunities','career-resources']:
  page.goto(base+file+'.html')
  page.wait_for_selector('nav.unified')
  assert not page.locator('.opening').count()
  if file in ['index','about']:inspect(page,file)
  print(file,'loaded',flush=True)
 page.goto(base+'index.html#bio/home')
 for key in ['home','explore','research','paths','toolkit','knowledge','collaboration','search','student','company','admin','privacy']:
  url=base+'index.html#bio/'+key
  page.goto(url)
  if live:page.wait_for_selector('#workspace h1')
  else:page.wait_for_function('key=>document.querySelector("#workspace")?.dataset.route==="#bio/"+key',arg=key)
  page.set_viewport_size({'width':390,'height':844})
  if key=='research':inspect(page,key)
  if key in ['student','company','admin']:
   assert not page.locator('#workspace input').count()
   if not live:
    page.wait_for_selector('.launch-status')
    assert page.locator('.launch-panel a[href$="#bio/explore"]').count()==1
    if engine=='chromium':page.screenshot(path=out/(key+'.png'),full_page=True)
  if key=='explore' and not live:
   page.locator('.categories button').filter(has_text='Job').click()
   assert not page.locator('.bio-item').count()
   page.locator('#workspace .grid button').click()
   page.locator('.bio-item h2 a').first.click()
   page.wait_for_selector('.facts')
   assert page.locator('.bio-row a[href^="https://"]').count()
   page.locator('.gate-link').first.click()
   page.wait_for_selector('.launch-status')
  print(key,page.locator('#workspace h1').inner_text(),flush=True)
 print('errors',errors,flush=True)
 assert not errors
 browser.close()
