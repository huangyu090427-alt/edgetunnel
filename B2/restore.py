"""Python 3.9+ · run in a new folder with this script. Never overwrites an existing project."""
from pathlib import Path
from urllib.request import urlopen
import hashlib,zipfile,time,sys
base=Path(__file__).resolve().parent
url='https://raw.githubusercontent.com/huangyu090427-alt/edgetunnel/'+(sys.argv[1] if len(sys.argv)>1 else 'shitu-b2-01-handoff')+'/B2/'
def get(name):
 p=base/name
 if p.is_file():return p.read_bytes()
 for i in range(3):
  try:
   with urlopen(url+name,timeout=90) as r:return r.read()
  except OSError:
   if i==2:raise
   time.sleep(2+i)
target=base/'Shitu-B2-01'
if target.exists():sys.exit('Project exists. Use a fresh directory or resume from STATUS.md.')
data=b''.join(get('dev.part%02d'%i) for i in range(1,8))
if len(data)!=20427881 or hashlib.sha256(data).hexdigest()!='fc439ddf83d3af59bfa99df1d4348cb614b30152dcfc06adac0e9c80a72a2471':sys.exit('ZIP SHA-256 mismatch')
import io
with zipfile.ZipFile(io.BytesIO(data)) as z:
 if z.testzip() or any(not n.startswith('Shitu-B2-01/') or '..' in Path(n).parts for n in z.namelist()):sys.exit('CRC or path error')
 notes={n:get(n) for n in ['START.md','sources.tsv']}
 z.extractall(base)
 for n,v in notes.items():(target/n).write_bytes(v)
print('Verified 57529c6. Read',target/'START.md')
