from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re, subprocess, time
urls=set()
for file in [*Path('.').glob('*.html'),*Path('assets').glob('*.json')]:
 urls.update(re.findall(r'(?:href="|^ +")(https://[^"]+)',file.read_text(),re.M))
def check(url):
 for attempt in range(2):
  result=subprocess.run(['curl','-sL','--proto','=https','-o','/dev/null','-w','%{http_code}','--max-time','15',url],capture_output=True,text=True)
  code=result.stdout
  if code.startswith('2'):return 'OK '+code+' '+url
  if not attempt:first=code;time.sleep(2)
 return ('BROKEN' if first==code and code in ['404','410'] else 'RETRY')+' '+first+'/'+code+' '+url
with ThreadPoolExecutor(5) as pool:results=list(pool.map(check,sorted(urls)))
print(*results,sep='\n')
exit(any(x.startswith('BROKEN') for x in results))
