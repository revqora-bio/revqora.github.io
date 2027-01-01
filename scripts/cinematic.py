"""Verify animation events, route history, local progress and archive interactions."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,shutil,json
base=os.getenv('BASE','http://127.0.0.1:8241/')
out=Path('evidence/cinematic')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'))
 page=b.new_page(viewport={'width':1366,'height':850},locale='en-US')
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.set_default_timeout(15000)
 def shot(name):
  page.screenshot(path=out/(name+'.png'))
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),name
 page.add_init_script("""window.samples=[];document.addEventListener('animationstart',e=>samples.push(e.animationName));
 window.scrollEffects=0;const animate=Element.prototype.animate;
 Element.prototype.animate=function(...args){window.scrollEffects++;return animate.apply(this,args)}""")
 page.goto(base+'index.html',wait_until='commit')
 page.wait_for_selector('.opening')
 page.wait_for_function('samples.includes("rotation")')
 print('Opening',page.evaluate('samples'),flush=True)
 assert page.evaluate('samples.includes("rotation")')
 page.wait_for_selector('.opening',state='detached')
 page.wait_for_selector('.lead')
 assert page.locator('nav').count()==1
 assert page.locator('nav img').evaluate('i=>i.naturalWidth>0')
 print('Navigation and asset timings',page.evaluate("""()=>({dom:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,resources:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)})"""),flush=True)
 shot('desktop')
 page.locator('.motion-control').click()
 before=page.evaluate('scrollEffects')
 page.evaluate("document.querySelector('.mission').scrollIntoView({behavior:'instant'})")
 page.wait_for_function('n=>scrollEffects>n',arg=before)
 page.wait_for_timeout(900)
 page.locator('.mission img').evaluate('i=>i.decode()')
 shot('mission')
 print('Observed scroll reveals',page.evaluate('scrollEffects'),flush=True)
 page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
 page.locator('.primary-links a').nth(1).click()
 page.wait_for_selector('.panorama')
 page.locator('.panorama').evaluate('i=>i.decode()')
 assert page.locator('.panorama').evaluate('i=>Math.abs(i.clientWidth/i.clientHeight-i.naturalWidth/i.naturalHeight)<0.02')
 page.wait_for_timeout(700)
 assert page.evaluate('samples.includes("bio-enter")')
 shot('research')
 page.locator('.countries').get_by_role('button',name='Germany',exact=True).click()
 assert page.locator('#workspace .bio-item').count()==1
 page.locator('.countries button').first.click()
 page.go_back()
 page.wait_for_selector('.lead')
 assert not page.locator('.opening').count()
 page.go_forward()
 page.wait_for_selector('.panorama')
 page.set_viewport_size({'width':390,'height':844})
 page.goto(base+'index.html')
 page.wait_for_selector('.lead')
 page.wait_for_timeout(950)
 shot('mobile')
 page.locator('.account-menu summary').click()
 page.wait_for_timeout(350)
 shot('menu')
 page.locator('.menu-list a[href$="#bio/paths"]').click()
 page.locator('#workspace .grid a').first.click()
 page.wait_for_selector('.timeline')
 page.locator('.timeline summary').nth(1).click()
 page.wait_for_timeout(650)
 shot('milestones')
 cb=page.locator('#workspace input[type=checkbox]').first
 cb.check();page.reload();cb.wait_for();assert cb.is_checked()
 cb.uncheck()
 page.goto(base+'daily-brief.html')
 page.wait_for_selector('#browse-editions')
 editions = page.locator('#daily-brief article').count()
 assert editions >= 20
 page.locator('.browse input[type=search]').fill('deadline')
 assert 0<page.locator('article:visible').count() < editions
 page.locator('.browse button').click()
 assert page.locator('article:visible').count() == editions
 page.locator('.browse select').last.select_option('old')
 assert page.locator('article').first.locator('span').text_content()=='Introduction'
 page.locator('.browse button').click()
 page.wait_for_timeout(700)
 shot('archive')
 page.goto(base+'index.html#bio/search')
 page.get_by_role('combobox',name='Search the site').fill('Biosensors')
 page.locator('#workspace a[href$="knowledge/0"]').click()
 page.wait_for_selector('.lesson[open]')
 assert page.locator('.lesson').count()==8
 page.goto(base+'index.html#bio/collaboration')
 page.wait_for_selector('.learning a[href^="mailto:"]')
 assert not errors,errors
 print('Passed route history, menu, local progress, archive, learning and contact checks',flush=True)
 b.close()
