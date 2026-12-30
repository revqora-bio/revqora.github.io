"""Run against a local static server with BASE set to its public root."""
import os
import shutil
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv('BASE', 'http://127.0.0.1:8241/')
catalog = json.loads(Path('assets/platform/catalog.json').read_text())
routes = ['home', 'explore', 'research', 'paths', 'paths/Clinical%20Engineering',
          'toolkit', 'toolkit/Biomedical%20CV', 'knowledge', 'knowledge/0', 'collaboration', 'student',
          'company', 'admin', 'reset', 'privacy', 'search']
# Record actual running keyframes separately from CSS page transitions.
probe = """
sessionStorage.setItem('bio-reveal','1');
window.scrollLog = [];
window.transitions = [];
document.addEventListener('animationstart',e=>transitions.push(e.animationName));
const original = Element.prototype.animate;
Element.prototype.animate = function(frames, options){
 const effect = original.call(this,frames,options);
 if(frames[0].translate){
  const sample = {node:this, mid:false, effect};
  scrollLog.push(sample);
  const tick = ()=>{
   const style = getComputedStyle(this);
   if(+style.opacity>.25 && +style.opacity<1 && style.translate.includes('px'))sample.mid=true;
   if(effect.playState==='running')requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
 }
 return effect;
};
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'))
    errors = []
    for width, height in [(1440, 900), (390, 844)]:
        if os.getenv("WIDTH",str(width))!=str(width):
            continue
        page = browser.new_page(viewport=dict(width=width, height=height))
        page.set_default_timeout(10000)
        page.add_init_script(probe)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
        pages = ['index.html','daily-brief.html','opportunities.html','career-resources.html','about.html']
        pages.extend('index.html#bio/'+key for key in routes)
        for kind in ['Opportunities','Research record']:
            item = next(row for row in catalog if row['kind']==kind)
            pages.append('index.html#bio/item/'+item['id'])
        for file in pages:
            page.goto(base+file)
            page.wait_for_selector('nav.unified')
            if '#' in file:
                page.wait_for_function('document.querySelector("#workspace")?.dataset.route===location.hash')
            elif file=='index.html':
                page.wait_for_selector('.feature-band')
            page.wait_for_timeout(650)
            page.evaluate('''async()=>Promise.all([...document.images].filter(i=>i.clientWidth).map(i=>{
             i.loading='eager'; return i.decode()
            }))''')
            page.evaluate('scrollLog.length=0')
            armed = page.locator('.reveal-wait:visible').count()
            if file=='index.html':
                assert page.locator('.mission.reveal-wait').count()
            for y in range(0,page.evaluate('document.documentElement.scrollHeight'),height//2):
                page.evaluate('y=>scrollTo({top:y,behavior:"instant"})',y)
                page.wait_for_timeout(75)
            page.wait_for_function("scrollLog.every(s=>s.effect.playState==='finished')")
            stats = page.evaluate('''()=>[scrollLog.length,scrollLog.some(s=>s.mid),
              new Set(scrollLog.map(s=>s.node)).size,document.documentElement.scrollWidth-innerWidth,
              scrollLog.every(s=>getComputedStyle(s.node).opacity==='1')]''')
            print(width,file,armed,stats,flush=True)
            count, mid, unique, overflow, finished = stats
            assert count==unique and overflow<=0 and finished
            if armed:
                assert count and mid
            page.evaluate('scrollTo({top:0,behavior:"instant"})')
            page.wait_for_timeout(120)
            assert page.evaluate('scrollLog.length')==count
        assert page.evaluate('transitions.includes("bio-enter")')
        page.emulate_media(reduced_motion='reduce')
        page.goto(base+'index.html')
        page.wait_for_selector('.feature-band')
        page.evaluate('scrollTo(0,document.body.scrollHeight)')
        page.wait_for_timeout(350)
        assert not page.locator('.reveal-wait,.opening').count()
        assert not page.evaluate('scrollLog.length')
        page.close()
    assert not errors, errors
    print('No console errors, HTTP errors or uncaught exceptions')
    browser.close()
