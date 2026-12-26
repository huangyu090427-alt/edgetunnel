"""Build a clean, allow-listed runtime from a working tree. No test accounts are bundled."""
from pathlib import Path
import json
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo

folder=Path('../shared')
folder.mkdir(exist_ok=True)
root='package.json package-lock.json store.mjs DATABASE.md STATUS.md server.mjs rules40.mjs bank35.json backup.mjs migrate.mjs README.md PROGRESS.md MIGRATION.md 教师手册.md'.split()
paths=[Path(k) for k in root]
paths.extend(f for f in Path('server').glob('*.mjs'))
paths.extend(f for f in Path('public').iterdir() if f.suffix in ('.html','.css','.js','.webp'))
output=folder/'Shitu-B2-01-server.zip'
assert all(f.is_file() and not f.is_symlink() for f in paths)
with ZipFile(output,'w') as z:
 for f in sorted(paths):
  data=f.read_bytes()
  if f.name=='package.json':
   meta=json.loads(data)
   meta['scripts']={'start':meta['scripts']['start']}
   data=(json.dumps(meta,indent=2)+'\n').encode()
  info=ZipInfo(f.as_posix())
  info.external_attr=0o100644 << 16
  z.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=7)
with ZipFile(output) as z:
 assert z.testzip() is None
 print(output,len(paths),'files',output.stat().st_size,'bytes')
