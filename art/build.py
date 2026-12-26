"""Run from project root. Only load trusted artist PNG exports."""
from pathlib import Path
import base64,struct,json
layers={}
for i in range(4):
    folder=Path(__file__).parent/str(i)
    if not folder.is_dir(): continue
    bundle={}
    optional="skirt fan earrings pendant0 pendant1".split()
    for key in "back0 back1 body boot0 boot1 lower coat0 coat1 hand hair0 hair1 hat0 hat1".split()+optional:
        if key in optional and not (folder/(key+".png")).exists(): continue
        b=(folder/(key+'.png')).read_bytes()
        if b[:8]!=b'\x89PNG\r\n\x1a\n' or struct.unpack('>II',b[16:24])!=(800,1200) or b[25]!=6:
            raise ValueError(f"{i}/{key} requires 800 × 1200 RGBA")
        bundle[key]='data:image/png;base64,'+base64.b64encode(b).decode()
    layers[i]=bundle
Path('public/wardrobe.js').write_text('globalThis.DressLayers='+json.dumps(layers)+';\n')
