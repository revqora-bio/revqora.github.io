"""Conservative source monitoring. Only fetch reviewed registry URLs. Never publish."""
import datetime as dt, hashlib, json, re, time, urllib.robotparser as robots
from urllib.parse import urlsplit,urljoin,urldefrag
from urllib.request import build_opener,HTTPRedirectHandler,Request
from pathlib import Path
from bs4 import BeautifulSoup
class NoRedirect(HTTPRedirectHandler):
 def redirect_request(self,*a,**k):return None
agent='RevqoraBioMonitor'
hosts={'www.training.nih.gov','www.embl.org','www.ebi.ac.uk'}
def fetch(url):
 assert urlsplit(url).scheme=='https' and urlsplit(url).netloc in hosts
 with build_opener(NoRedirect).open(Request(url,headers={'User-Agent':agent+' (+https://revqora-bio.github.io/revqorabio.github.io/)'}),timeout=12) as r:
  data=r.read(1800001)
  if len(data)>1800000:raise ValueError('Source exceeds limit')
  return data.decode('utf8',errors='replace')
def collect(html,url):
 doc=BeautifulSoup(html,'html.parser')
 for el in doc.select('script,style,header,footer,nav,noscript'):el.decompose()
 area=doc.main or doc
 text=' '.join(area.stripped_strings)
 signals={}
 for key,pattern in {'deadline':r'deadline|application will close|closing date','funding':r'funding|stipend|salary','eligibility':r'eligibility|citizen|permanent resident'}.items():
  signals[key]=[line[:280] for line in re.split(r'(?<=[.?!])\s+',text) if re.search(pattern,line,re.I)][:3]
 links={}
 for a in area.select('a[href]'):
  title=' '.join(a.stripped_strings)
  u=urldefrag(urljoin(url,a['href']))[0]
  if urlsplit(u).netloc==urlsplit(url).netloc and u.startswith('https://') and re.search('internship|scholarship|fellowship|program|vacanc|opportunit',title,re.I):
   links[u]=title[:180]
 return {'title':doc.title.get_text(strip=True)[:180] if doc.title else '',**signals,'links':dict(sorted(links.items())[:40])}
def run():
 path=Path('evidence/source-report.json');path.parent.mkdir(exist_ok=True)
 previous=json.loads(Path('scripts/source-baseline.json').read_text()) if Path('scripts/source-baseline.json').exists() else {}
 seen=set(); policies={}; result=[]
 for listing in json.load(open('assets/platform/catalog.json')):
  url=listing['source']
  if url in seen:continue
  seen.add(url)
  row={'source':url,'checked':dt.datetime.now(dt.timezone.utc).isoformat(),'expired':bool(listing.get('deadline') and listing['deadline']<dt.date.today().isoformat())}
  try:
   hostname=urlsplit(url).hostname
   if hostname not in policies:
    parser=robots.RobotFileParser()
    parser.parse(fetch(urljoin(url,'/robots.txt')).splitlines())
    policies[hostname]=parser
   parser=policies[hostname]
   if not parser.can_fetch(agent,url):raise PermissionError('Robots policy')
   rate=parser.request_rate(agent)
   pause=max(3,parser.crawl_delay(agent) or 0,rate.seconds if rate else 0)
   if pause>60:raise PermissionError('Delay exceeds scheduled budget')
   time.sleep(pause)
   data=collect(fetch(url),url)
   fingerprint=hashlib.sha256((url+json.dumps(data,sort_keys=True)).encode()).hexdigest()
   old=previous.get(url,{})
   row.update(fingerprint=fingerprint,candidate=data,changed=fingerprint!=old.get('fingerprint'),
     new_links=sorted(set(data['links'])-set(old.get('links',[]))))
  except Exception as e:row['unavailable']=str(e)[:120]
  result.append(row)
 path.write_text(json.dumps(result,indent=2,ensure_ascii=False))
 for r in result:print(r['source'],r.get('unavailable','changed' if r.get('changed') else 'stable'))
if __name__=='__main__':run()
