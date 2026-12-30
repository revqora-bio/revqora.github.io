from pathlib import Path
import json,subprocess,re
from inventory import read
root=Path('assets/platform')
langs=read('languages')
assert set(langs)=={p.stem for p in (root/'locales').glob('*.json')}
def unique(items):
 assert len(items)==len(dict(items))
 return dict(items)
def locale(code):
 return json.loads((root/'locales'/f'{code}.json').read_text(),object_pairs_hook=unique)
en=locale('en')
assert all(k==v for k,v in en.items())
report={}
for code in langs:
 d=locale(code)
 assert d.keys()==en.keys(),(code,d.keys()^en.keys())
 assert all(type(v)==str and v.strip() and not re.search(r'�|<[^>]*>|\{\{|TODO',v) for v in d.values()),code
 report[code]={'keys':len(d),'same_as_source':[k for k,v in d.items() if v.casefold()==k.casefold()] if code!='en' else []}
 assert len(report[code]['same_as_source'])<len(d)//3,code
all_keys=set(en)|set(read('en'))
for p in [*root.glob('*.js'),Path('worker.js')]:
 subprocess.run(['node','--check',str(p)],check=True)
 for k in re.findall(r"(?:tr|toast)\('([^']+)'\)",p.read_text()):
  assert k in all_keys,(p,k)
 assert not re.search(r'innerHTML|document.write\(|\beval\(|sb_secret_',p.read_text()),p
assert (root/'vendor/supabase.js').read_bytes()==Path('node_modules/@supabase/supabase-js/dist/umd/supabase.js').read_bytes()
Path('evidence').mkdir(exist_ok=True)
Path('evidence/platform-coverage.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(len(report),'platform dictionaries checked,',len(en),'keys each. See report for shared spellings and untranslated candidates.')
