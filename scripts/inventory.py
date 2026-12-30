import json,re
from pathlib import Path
from bs4 import BeautifulSoup
root=Path('assets/i18n')
def save(name,data):
 (root/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def read(name):
 return json.loads((root/(name+'.json')).read_text())
def inventory():
 keys=set(read('glossary')+read('interface'))
 for file in Path('.').glob('*.html'):
  doc=BeautifulSoup(file.read_text(),'html.parser')
  # The canonical legal copy and its metadata are outside machine translation.
  for block in doc.body.select('[translate="no"]'):block.decompose()
  if doc.head.get('translate')!='no':
   keys.add(doc.title.text.split(' |')[0])
   keys.add(doc.select_one('[name=description]')['content'])
  for node in doc.body.find_all(string=True):
   if node.parent.name!='noscript' and not node.find_parent('noscript'):keys.add(node.strip())
  for el in doc.body.select('*'):
   for attr in ['alt','aria-label','placeholder']:keys.add(el.get(attr,''))
 for row in json.load(open('assets/entries.json')):keys.update([row[1],row[2],row[4]])
 return {x:x for x in sorted(keys) if x not in ('','BIO','REVQORA','REVQORA BIO','revqorabio@gmail.com') and not re.search(r'Edition #',x)}
if __name__=='__main__':
 en=inventory()
 save('en',en)
 report={}
 for lang in read('languages'):
  path=root/(lang+'.json')
  data=read(lang) if path.exists() else {}
  report[lang]={'total':len(en),'covered':sum(bool(data.get(k)) for k in en),'glossary':sum(bool(data.get(k)) for k in read('glossary')),'missing':[k for k in en if not data.get(k)],'obsolete':sorted(data.keys()-en.keys())}
 # Surface title-cased technical phrases for editorial approval. Do not
 # silently accept a dictionary candidate as a clinical definition.
 terms={x.casefold() for x in read('glossary')}
 candidates=sorted({match for source in en for match in re.findall(
  r'\b(?:Biomedical|Clinical|Medical|Healthcare|Research|Biotechnology|Regulatory)(?: [A-Z][a-z]+){1,3}\b',source)
  if match.casefold() not in terms})
 report['glossaryCandidates']=candidates
 Path('coverage.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
