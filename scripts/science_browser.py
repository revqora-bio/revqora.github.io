"""Exercise motion controls and the public science network on a local site."""
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

base = os.getenv('BASE','http://127.0.0.1:8241/')+'index.html'
out = Path(os.getenv('SCIENCE_EVIDENCE','evidence/science'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'))
    size=dict(width=1440,height=900)
    ctx=browser.new_context(viewport=size,**(dict(record_video_dir=out/'film',record_video_size=size) if os.getenv('RECORD') else {}))
    page=ctx.new_page()
    errors=[]
    page.set_default_timeout(16000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.add_init_script("""window.events=[];document.addEventListener('animationstart',e=>events.push([e.animationName,performance.now()]));
    window.draws=0;const draw=CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect=function(...args){draws++;return draw.apply(this,args)}""")
    def shot(name):
        page.screenshot(path=out/(name+'.jpg'),quality=91)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    def center(selector):
        page.locator(selector).first.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})")
        page.wait_for_timeout(1900)
    def choose(choice):
        page.locator('.account-menu summary').click()
        page.locator('.motion-choice select').select_option(choice)
        page.keyboard.press('Escape')
        page.wait_for_timeout(150)
    page.goto(base,wait_until='commit')
    page.wait_for_selector('.opening')
    page.wait_for_selector('.opening',state='detached')
    page.wait_for_function('events.filter(([a])=>a==="word-in").length>=3')
    page.wait_for_timeout(1100)
    print('Opening and headline',page.evaluate("events.filter(([a])=>['rotation','word-in','wire-in'].includes(a))"),flush=True)
    assert page.evaluate("events.some(([a])=>a==='rotation') && draws>1")
    shot('hero')
    center('.mission')
    shot('mission')
    center('.science-map')
    assert page.locator('.constellation li a').count()==7
    assert page.evaluate("events.filter(([a])=>a==='trace').length===7")
    shot('network')
    center('.outreach')
    assert page.locator('.outreach a[href^="https://"]').count()==4
    assert page.evaluate("new DOMMatrix(getComputedStyle(document.querySelector('.reading-progress')).transform).a>.75")
    shot('outreach')
    center('.science-map')
    page.locator('.constellation a').nth(1).focus()
    page.keyboard.press('Enter')
    page.wait_for_selector('.categories')
    assert page.locator('.categories button[aria-pressed=true]').inner_text().startswith('Internship')
    page.wait_for_timeout(800)
    page.locator('.bio-item').first.hover()
    page.wait_for_timeout(380)
    assert page.locator('.bio-item a[href^="https://"]').count()
    shot('opportunities')
    page.go_back()
    page.wait_for_selector('.science-map')
    page.go_forward()
    page.wait_for_selector('.categories')
    page.goto(base+'#bio/student')
    page.wait_for_selector('.launch-status')
    page.wait_for_timeout(900)
    shot('student')
    page.locator('.launch-panel .cta').click()
    page.wait_for_selector('.categories')
    print('Network, progress, keyboard, filter, hover, history and launch notice passed',flush=True)
    ctx.close()
    page=browser.new_page(reduced_motion='reduce',viewport=dict(width=390,height=844))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base)
    page.wait_for_selector('.science-map')
    assert not page.locator('.opening,.reveal-wait').count()
    assert page.evaluate("document.documentElement.dataset.motion==='reduce'")
    choose('full')
    assert page.evaluate("document.documentElement.dataset.motion==='full'")
    choose('reduce')
    page.emulate_media(reduced_motion='no-preference')
    page.reload()
    page.wait_for_selector('.science-map')
    assert not page.locator('.opening,.reveal-wait').count()
    assert page.evaluate("document.documentElement.dataset.motion==='reduce' && !document.getAnimations().length")
    shot('mobile')
    # Reduced motion must opt out of browser navigation snapshots too.
    page.add_init_script("addEventListener('pagereveal', e=>window.snapshot=!!e.viewTransition)")
    page.locator('#daily-brief a[href="daily-brief.html"]').click()
    page.wait_for_selector('#browse-editions')
    editions = page.locator('#daily-brief article').count()
    assert editions >= 20
    assert not page.evaluate('window.snapshot')
    page.locator('.browse select').first.select_option(index=1)
    assert 0 < page.locator('#daily-brief article:visible').count() < editions
    page.locator('.browse button').click()
    assert page.locator('#daily-brief article:visible').count() == editions
    page.goto(base)
    page.wait_for_selector('.science-map')
    for width in (360,390,768,1024,1440,1920):
        page.set_viewport_size(dict(width=width,height=900))
        page.locator('.science-map').evaluate("e=>e.scrollIntoView({block:'center'})")
        assert page.evaluate("""[...document.querySelectorAll('.constellation a')].every(a=>{
          const r=a.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height>=44
        })""")
        shot('network-'+str(width))
    choose('auto')
    assert page.evaluate("document.documentElement.dataset.motion==='full'")
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("document.documentElement.dataset.motion==='reduce'")
    print('Motion overrides, reload, OS changes and six responsive network views passed',flush=True)
    assert not errors,errors
    browser.close()
