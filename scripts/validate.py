from xml.etree import ElementTree
from inventory import *
from legal import validate_legal
from datetime import datetime
from urllib.parse import unquote,urlsplit
import html5lib,tinycss2,subprocess
def unique(items):
 assert len(dict(items))==len(items),'duplicate JSON key'
 return dict(items)
for file in Path('assets').rglob('*.json'):
 json.loads(file.read_text(),object_pairs_hook=unique)
en=inventory()
assert read('en')==en,'regenerate inventory'
protected=re.compile(r'REVQORA BIO|REVQORA|Revqora Bio|Revqora|Substack|MedTech|WhatsApp|R&D|[0-9]+|≠')
languages=read('languages')
expected=set('en hi kn ta te ml mr bn gu pa ur es fr de it pt ar ru zh-CN zh-TW ja ko nl tr id th vi sw fa pl uk el he fil ro cs hu sv da fi no sk hr sr bg ms my ne si am'.split())
assert set(languages)==expected, expected^set(languages)
assert {p.stem for p in root.glob('*.json')}==expected|{'interface','languages','glossary'}
assert len(set(languages.values()))==50 and all(x.strip() for x in languages.values())
glossary=read('glossary')
assert len(set(glossary))==len(glossary)>=20
# Short cognates and geographic names that legitimately match English.
same=json.load(open('scripts/shared-spellings.json'))
for code in languages:
 data=read(code)
 assert data.keys()==en.keys(),(code,data.keys()^en.keys())
 for k,v in data.items():
  assert isinstance(v,str) and v.strip() and '<' not in v,(code,k)
  assert sorted(protected.findall(v))==sorted(protected.findall(k)),(code,k,v)
  assert not re.search(r'\b(?:TODO|TBD|FIXME|TRANSLATE_ME)\b|\{\{|�',v),(code,k,v)
 if code!='en':
  identical={k for k,v in data.items() if k.casefold()==v.strip().casefold()}
  assert identical==set(same.get(code,[])),(code,'check identical values',identical^set(same.get(code,[])))
  assert all(data[k]!=k for k in glossary),code
 print(code,len(data),'keys;',sum(k==v for k,v in data.items()),'identical')
validate_legal()
docs={}
site=Path.cwd().resolve()
parent=Path('revqora/index.html')
required={'verification.html','privacy-policy.html','terms.html','index.html','about.html','daily-brief.html','opportunities.html','career-resources.html',parent.as_posix()}
assert all(Path(page).is_file() for page in required),[p for p in required if not Path(p).is_file()]
for f in [*Path('.').glob('*.html'),parent]:
 s=f.read_text()
 parser=html5lib.HTMLParser()
 parser.parse(s)
 assert not parser.errors,(f,parser.errors)
 doc=docs[f.as_posix()]=BeautifulSoup(s,'html.parser')
 assert doc.html.get('lang')=='en' and len(doc.select('title'))==1 and doc.title.get_text(strip=True),f
 description=doc.select_one('meta[name=description][content]')
 assert description and description['content'].strip(),f
 assert len(doc.select('[id]'))==len({el['id'] for el in doc.select('[id]')}),f
 if f==parent:continue  # Independent site, without the BIO navigation or dictionaries.
 assert len(doc.select('h1'))==1 and doc.select_one('link[rel=canonical]'),f
 assert not doc.select('img:not([alt]),script:not([src]):not([type="application/ld+json"])')
 for el in doc.select('nav, input, select, button'):
  assert el.get('aria-label','').strip() in en,(f,el.name)
base='https://revqora-bio.github.io/revqora.github.io/'
locations={loc.text for loc in ElementTree.parse('sitemap.xml').findall('.//{*}loc')}
assert 'Sitemap: '+base+'sitemap.xml' in Path('robots.txt').read_text()
for name in ('privacy-policy.html','terms.html'):
 doc=docs[name]
 assert doc.select_one('[rel=canonical]')['href']==doc.select_one('[property="og:url"]')['content']==base+name
 assert base+name in locations and doc.select_one('article.legal-copy')
 assert not doc.select('iframe,form,script[src^=http]')
 assert doc.select_one('[property="og:title"]')['content']==doc.title.text
 assert doc.select_one('[property="og:description"]')['content']==doc.select_one('[name=description]')['content']
for file,doc in docs.items():
 if file!=parent.as_posix():assert str(doc.nav)==str(docs['index.html'].nav)
 for tag in doc.select('[href],[src]'):
  u=urlsplit(tag.get('href',tag.get('src')))
  if u.scheme:
   assert u.scheme in ('https','mailto')
  else:
   # Pages serves relative directory links through their index documents.
   path=unquote(u.path)
   assert not u.netloc and not Path(path).is_absolute() and '\\' not in path,(file,u)
   target=Path(file).parent/path if path else Path(file)
   if target.is_dir():target=target/'index.html'
   target=target.resolve()
   assert target.is_relative_to(site) and target.is_file(),(file,u)
   if u.fragment:
    dest=target.relative_to(site).as_posix()
    assert dest in docs and docs[dest].find(id=unquote(u.fragment)),(file,u)
  if tag.get('target')=='_blank':assert 'noopener' in tag['rel']
articles=docs['daily-brief.html'].select('article')
assert len(articles)>=19 and articles[-1].span.text=='Introduction'
links=[x.a['href'] for x in articles]
assert len(set(links))==len(articles) and all(x.startswith('https://revqorabio.substack.com/p/') for x in links)
prev=None
for n,article in enumerate(articles[:-1]):
 number=f'{len(articles)-1-n:03}'
 assert article['id']=='edition-'+number
 assert article.h2.get_text(strip=True)
 assert len({urlsplit(url).path.rstrip('/') for url in links})==len(links)
 prefix=('Latest edition · ' if n==0 else '')+'Edition #'+number+' · '
 assert article.span.text.startswith(prefix)
 date=datetime.strptime(article.span.text.removeprefix(prefix),'%d %B %Y')
 assert not prev or date<prev
 prev=date
 if n<2:
  home=docs['index.html'].select('#daily-brief article')[n]
  assert (home.span.text,home.h3.text,home.a['href'])==(article.span.text,article.h2.text,links[n])
for path in Path('assets').rglob('*.css'):
 for rule in tinycss2.parse_stylesheet(path.read_text(),skip_comments=True,skip_whitespace=True):
  assert rule.type!='error'
  if rule.type=='qualified-rule':assert not any(x.type=='error' for x in tinycss2.parse_declaration_list(rule.content))
subprocess.run(['node','--check','assets/site.js'],check=True)
print(len(docs),'pages;',len(links),'articles')
baseline=json.load(open('scripts/protected.json'))
for file,doc in docs.items():
 urls={x['href'] for x in doc.select('a[href]')}
 for url in baseline.get(file,[]):
  if file=='index.html' and 'substack.com/p/' in url:continue
  assert url in urls,(file,url)
for key,(date,url) in baseline['archive'].items():
 article=docs['daily-brief.html'].find(id=key)
 assert article.span.text.endswith(' · '+date) and article.a['href']==url,key
entries=json.load(open('assets/entries.json'))
for row in baseline['directory']:assert row in [x[:4]+x[5:] for x in entries],row
for row in baseline['socials']:assert row in json.load(open('assets/socials.json'))
for row in entries+json.load(open('assets/socials.json')):assert row[-1].startswith('https://')
print('Original URLs, edition dates, resource identities and filters preserved')
trust=docs['verification.html']
canonical=base+'verification.html'
assert trust.select_one('[rel=canonical]')['href']==trust.select_one('[property="og:url"]')['content']==canonical
assert canonical in locations and json.loads(trust.select_one('[type="application/ld+json"]').string)['url']==canonical
index=json.loads(docs['daily-brief.html'].select_one('#edition-index').string)['itemListElement']
assert len(index)==len(articles)-1
for pos,(entry,card) in enumerate(zip(index,articles),1):
 assert entry['position']==pos and entry['item']['headline']==card.h2.text
 assert entry['item']['url']==card.a['href']
 assert entry['item']['datePublished']==datetime.strptime(card.span.text.split(' · ')[-1],'%d %B %Y').date().isoformat()
