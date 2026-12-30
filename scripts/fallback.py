"""Exercise first visit, dictionary failures and malicious text with a mocked response."""
import shutil,os,json
from playwright.sync_api import sync_playwright
from inventory import read
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'))
 for locale,expected in [('hi-IN','hi'),('zh-HK','zh-TW'),('ar-EG','ar'),('ur-PK','ur'),('fi-FI','fi'),('is-IS','en'),('fa-IR','fa'),('he-IL','he'),('nb-NO','no'),('fil-PH','fil'),('sr-RS','sr')]:
  page=browser.new_page(locale=locale)
  page.set_default_timeout(12000)
  page.goto('http://127.0.0.1:8241/')
  page.wait_for_selector(f'body[data-locale="{expected}"]')
  page.close()
 page=browser.new_page(locale='hi-IN')
 data=read('hi')
 del data['About']
 data['Opportunities']='<img src=x onerror=alert(1)>'
 data['Explore resources']='<img src=x onerror=alert(1)>'
 page.route('**/hi.json',lambda route:route.fulfill(json=data))
 page.goto('http://127.0.0.1:8241/')
 page.wait_for_selector('body[data-locale=hi]')
 page.wait_for_selector('nav.unified')
 page.locator('.account-menu summary').click()
 assert page.locator('nav a[href="about.html"]').inner_text()=='About'
 assert data['Some text is shown in English.'] in page.locator('#notice').inner_text()
 assert page.locator('nav a[href="opportunities.html"]').inner_text()==data['Explore resources']
 assert not page.locator('img[src=x]').count()
 page.locator('#locale').click()
 page.locator('dialog button[lang=en]').first.click()
 page.reload()
 page.wait_for_selector('body[data-locale=en]')
 page.locator('#locale').click()
 for query,code in [('persian','fa'),('cestina','cs'),('nb','no'),('tl','fil'),('עברית','he')]:
  page.locator('dialog input').fill(query)
  assert page.locator('#choices button[lang="'+code+'"]').count()==1
 page.keyboard.press('Escape')
 page.route('**/hi.json',lambda route:route.abort())
 page.locator('#locale').click()
 page.locator('#choices button[lang=hi]').click()
 page.wait_for_selector('#notice:not(:empty)')
 assert page.locator('html').get_attribute('lang')=='en'
 browser.close()
print('Detection, English reset, missing key, unavailable dictionary and injection checks passed')
