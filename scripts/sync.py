"""Update only generated text and metadata. Refuse ambiguous archive edits."""
from inventory import *
from datetime import datetime
import html
def cards(source):
 return re.findall(r'<article class="card" id="edition-\d+">.*?</article>',source,re.S)
archive=Path('daily-brief.html')
raw=archive.read_text()
rows=cards(raw)
assert len(rows)>=18
def number(row):return int(re.search('edition-(\\d+)',row)[1])
assert sorted(map(number,rows))==list(range(1,len(rows)+1))
ordered=[]
for idx,row in enumerate(sorted(rows,key=number,reverse=True)):
 row=row.replace('Latest edition · ','')
 date=datetime.strptime(row.split(' · ')[1].split('</span>')[0],'%d %B %Y')
 tag=('Latest edition · ' if not idx else '')+f'Edition #{number(row):03} · {date.day} {date:%B %Y}'
 ordered.append(re.sub(r'<span class="tag">.*?</span>','<span class="tag">'+tag+'</span>',row))
for path,items in [(archive,ordered),(Path('index.html'),[re.sub(r'<h2(?=[ >])','<h3',r).replace('</h2>','</h3>') for r in ordered[:2]])]:
 source=path.read_text()
 original='\n'.join(cards(source))
 assert original and source.count(original)==1
 path.write_text(source.replace(original,'\n'.join(items)))
for file in Path('.').glob('*.html'):
 source=file.read_text()
 soup=BeautifulSoup(source,'html.parser')
 for prop,value in [('title',soup.title.text),('description',soup.select_one('[name=description]')['content'])]:
  tag=f'<meta content="{html.escape(value)}" property="og:{prop}"/>'
  source=re.sub(r'<meta content="[^"]*" property="og:'+prop+'"/>',lambda m:tag,source)
 file.write_text(source)
for path in sorted(root.glob('*.json')):
 def dedup(pairs):
  result={}
  for k,v in pairs:
   if k in result and result[k]!=v:raise ValueError((path,k))
   result[k]=v
  return result
 save(path.stem,json.loads(path.read_text(),object_pairs_hook=dedup))
save('en',inventory())
