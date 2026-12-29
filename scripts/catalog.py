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
