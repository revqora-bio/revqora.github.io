from pathlib import Path
from subprocess import check_output
from concurrent.futures import ThreadPoolExecutor
import time
base='https://revqora-bio.github.io/revqorabio.github.io/'
def compare(path):
 for attempt in range(3):
  data=check_output(['curl','-fsSL','--retry','2','--max-time','20',base+str(path)])
  if data==path.read_bytes():return
  time.sleep(10)
 raise ValueError('Live content mismatch: '+str(path))
with ThreadPoolExecutor(4) as pool:
 list(pool.map(compare,[*Path('.').glob('*.html'),*Path('.').glob('*.webp'),*[p for p in Path('assets').rglob('*') if p.is_file()]]))
