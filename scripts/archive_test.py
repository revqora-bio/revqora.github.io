"""Compare client-visible edition titles and immutable links after each switch."""
from inventory import *
from playwright.sync_api import sync_playwright
import os,shutil
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'))
 page=browser.new_page(locale='en-US')
 page.set_default_timeout(6000)
 for file in ['index.html','daily-brief.html']:
  page.goto(os.getenv('BASE','http://127.0.0.1:8241/')+file)
  page.wait_for_selector('body[data-locale=en]')
  titles=page.locator('#daily-brief article :is(h2,h3)')
  original=titles.all_text_contents()
  links=page.locator('#daily-brief article a')
  urls=links.evaluate_all('els=>els.map(a=>a.href)')
  for code in read('languages'):
   data=read(code)
   page.evaluate("""code=>{
    document.querySelector('#locale').click();
    document.querySelector('#choices button[lang="'+code+'"]').click()
   }""",code)
   page.wait_for_selector(f'body[data-locale="{code}"]')
   assert titles.all_text_contents()==[data[s] for s in original],(code,file)
   assert links.evaluate_all('els=>els.map(a=>a.href)')==urls
   for width in [320,375,390,768,1024,1440,1920]:
    page.set_viewport_size({'width':width,'height':800})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(file,code,width)
   if code in ['kn','ur','ar','ja']:
    page.set_viewport_size({'width':dict(kn=375,ur=320,ar=390,ja=768)[code],'height':850})
    page.screenshot(path=f'evidence/{code}-{page.viewport_size["width"]}-{file[:-5]}.png',full_page=True)
  page.evaluate("localStorage.removeItem('revqora-bio-language')")
  print(file,len(original),'titles and links verified for every locale')
 browser.close()
