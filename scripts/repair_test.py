from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
from shutil import copytree,copy
import re,sys,json
with TemporaryDirectory() as tmp:
 root=Path(tmp)
 for p in [*Path('.').glob('*.html')]:copy(p,root)
 for folder in ['assets','scripts']:copytree(folder,root/folder)
 archive=root/'daily-brief.html'
 home=root/'index.html'
 original=archive.read_text()
 homepage=home.read_text()
 rows=re.findall(r'<article class="card" id="edition-\d+">.*?</article>',original,re.S)
 archive.write_text(original.replace(rows[0]+'\n'+rows[1],rows[1]+'\n'+rows[0]))
 home.write_text(homepage.replace('Latest edition · ',''))
 def sync():
  return run([sys.executable,'scripts/sync.py'],cwd=root,capture_output=True)
 assert sync().returncode==0
 assert archive.read_text()==original and home.read_text()==homepage
 assert sync().returncode==0 and archive.read_text()==original
 archive.write_text(original.replace(rows[0],rows[1]))
 assert sync().returncode!=0
 archive.write_text(original)
 (root/'assets/i18n/hi.json').write_text('{"test":"a","test":"b"}')
 assert sync().returncode!=0
print('Corrected shuffled archive and stale homepage. Rejected duplicate editions and conflicting translations.')
