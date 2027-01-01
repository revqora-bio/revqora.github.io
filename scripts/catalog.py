from pathlib import Path
import json,datetime,uuid,sys
records=json.load(open('assets/platform/catalog.json'))
assert len({r['id'] for r in records})==len({(r['source'],r['title']) for r in records})==len(records)
for r in records:
 uuid.UUID(r['id'])
 assert r['source'].startswith('https://') and r['country'] and r['institution']
 datetime.date.fromisoformat(r['verified_at'])
 if r.get('deadline'):datetime.date.fromisoformat(r['deadline'])
 if r['kind']=='Opportunities':assert r['eligibility'] and r['apply_url'].startswith('https://')
keys='id,kind,title,institution,country,location,category,specialty,mode,citizenship,eligibility,degree,funding,deadline,body,source,apply_url,verified_at,locale'
data=json.dumps(records,ensure_ascii=False).replace("'","''")
sql=f"insert into public.publications({keys},status) select {keys},'Published' from jsonb_populate_recordset(null::public.publications,'{data}'::jsonb);\n"
p=Path('supabase/migrations/202612290005_catalog.sql')
if '--generate' in sys.argv and not p.exists():p.write_text(sql)
assert p.read_text()==sql
print(len(records),'verified source records')

# Keep editorial evidence separate from the immutable SQL seed.
def validate_reviews(records,reviews):
 import re
 from urllib.parse import urlsplit
 assert len(set(r['id'] for r in records))==len(records)
 assert set(reviews)=={r['id'] for r in records}
 editions=set(re.findall(r'id="edition-(\d+)"',Path('daily-brief.html').read_text()))
 for row in records:
  review=reviews[row['id']]
  assert review['source']==row['source'] and urlsplit(row['source']).hostname
  assert set(review)<=set('source evidence checked updated verification publication editions deadline_at confirmed_open duration'.split())
  assert review['publication'] in ('Published','Archived')
  assert review['verification'] in ('Verified against official source','Verification pending','Verification inconclusive','Information updated','Deadline passed','Archived')
  if review['verification']=='Verified against official source':
   assert review['evidence'].strip()
   assert datetime.date.fromisoformat(review['checked'])<=datetime.date.today()
  datetime.date.fromisoformat(review['updated'])
  assert set(review['editions'])<=editions
  if review.get('deadline_at'):
   instant=datetime.datetime.fromisoformat(review['deadline_at'].replace('Z','+00:00'))
   assert instant.tzinfo and instant.date().isoformat()==row['deadline']
  if review.get('confirmed_open'):
   assert row['deadline'] and review['verification']=='Verified against official source'
reviews=json.load(open('assets/platform/reviews.json'))
validate_reviews(records,reviews)
