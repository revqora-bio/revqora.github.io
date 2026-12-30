"""Validate legal source parity and structural coverage. Not a legal accuracy audit."""
import json
import re
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path('assets/i18n/legal')
PAGES = {'privacy': 'privacy-policy.html', 'terms': 'terms.html'}
SITE = 'https://revqora-bio.github.io/revqora.github.io/'
TOKEN = re.compile(r'REVQORA BIO|REVQORA|Daily Bio Brief|MedTech|GitHub Pages|GitHub|HTTPS|Substack|Linktree|Supabase|\bIP\b|\{\w+\}')
EMAIL = 'revqorabio@gmail.com'


def source(page):
    doc = BeautifulSoup(Path(PAGES[page]).read_text(), 'html.parser')
    assert doc.head['data-legal-page'] == page
    assert doc.select_one('article.legal-copy')
    assert not doc.select('article :is(p:not(.muted),li,h1,h2,h3):not([data-legal])')
    assert [t['datetime'] for t in doc.select('time')] == ['2026-12-31']*2
    result = {page+'.description': doc.select_one('[name=description]')['content']}
    for node in doc.select('[data-legal]'):
        for anchor in node.select('[data-ref]'):
            key = anchor['data-ref']
            if key == 'email':
                assert anchor.text == EMAIL and anchor['href'] == 'mailto:'+EMAIL
            else:
                result[key] = anchor.text
            anchor.replace_with('{'+key+'}')
        key = node['data-legal']
        value = node.get('aria-label', node.text)
        assert result.setdefault(key, value) == value, key
    return result


def validate_legal():
    languages = json.loads(Path('assets/i18n/languages.json').read_text())
    assert set(languages) == {p.stem for p in ROOT.glob('*.json')}
    english = source('privacy') | source('terms')
    assert english == json.loads((ROOT/'en.json').read_text()), 'Legal source drift'
    for code in languages:
        data = json.loads((ROOT/(code+'.json')).read_text())
        missing = set(english)-data.keys()
        assert not missing, (code, 'missing legal keys', missing)
        assert data.keys() == english.keys(), code
        for key, original in english.items():
            text = data[key]
            assert isinstance(text,str) and text.strip() and not re.search('[<>⁇�]',text), (code,key)
            assert code=='en' or text.casefold()!=original.casefold(), (code,key,'English duplicate')
            # No clause in this English source contains a numeric citation.
            assert re.findall(r'\d+',original)==re.findall(r'\d+',text), (code,key,'unexpected number')
            assert sorted(TOKEN.findall(original)) == sorted(TOKEN.findall(text)), (code,key,'protected tokens')
    print(len(languages),'legal dictionaries checked against',len(english),'English entries')


def check_legal(page,code,filename):
    key = next(k for k,v in PAGES.items() if v==filename)
    strings = json.loads((ROOT/(code+'.json')).read_text())
    result = page.evaluate("""() => ({
      blocks:[...document.querySelectorAll('[data-legal]')].map(node=>[
        node.dataset.legal, node.getAttribute('aria-label') || node.textContent, node.lang, node.dir
      ]),
      links:[...document.querySelectorAll('article a,footer .legal-links a')].map(a=>a.getAttribute('href')),
      canonical:document.querySelector('link[rel=canonical]').href,
      title:document.title,
      social:document.querySelector('[property="og:title"]').content,
      descriptions:[...document.querySelectorAll('[name=description],[property="og:description"]')].map(n=>n.content),
      dates:[...document.querySelectorAll('time')].map(t=>[t.dateTime,t.textContent]),
      lang:document.documentElement.lang,
      direction:getComputedStyle(document.querySelector('article.legal-copy')).direction
    })""")
    source = BeautifulSoup(Path(filename).read_text(),'html.parser')
    direction = 'rtl' if code in ['ar','ur','fa','he'] else 'ltr'
    assert result['lang']==code and result['direction']==direction
    assert result['links']==[a['href'] for a in source.select('article a,footer .legal-links a')]
    assert result['canonical']==SITE+filename
    assert result['dates']==[['2026-12-31','31 December 2026']]*2
    assert result['social']==result['title']==strings[key]+' | REVQORA BIO'
    assert result['descriptions']==[strings[key+'.description']]*2
    assert len(result['blocks'])==len(source.select('[data-legal]'))
    for name,text,language,dir_ in result['blocks']:
        expected=re.sub(r'\{(\w+)\}',lambda m:EMAIL if m[1]=='email' else strings[m[1]],strings[name])
        assert (text,language,dir_)==(expected,code,direction),(code,name,text,expected)
    assert not page.locator('form, iframe').count()

if __name__ == '__main__':
    validate_legal()
