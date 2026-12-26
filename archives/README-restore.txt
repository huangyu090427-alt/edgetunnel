Shitu 4.0 Beta1 RC1 full delivery archive

Parts: Shitu-4.0-Beta1-RC1-full.zip.part01-of-02.bin through part02-of-02.bin.
Concatenate in filename order to reconstruct Shitu-4.0-Beta1-RC1-full.zip.
Expected size: 141477752 bytes
Expected SHA-256: cdb176a4c2e98672deb045ea8c5a0575f8aa874f87b0301ccb1f36f6f0b29acd

Python (run in this directory):
from pathlib import Path
parts = sorted(Path('.').glob('Shitu-4.0-Beta1-RC1-full.zip.part*-of-02.bin'))
Path('Shitu-4.0-Beta1-RC1-full.zip').write_bytes(b''.join(p.read_bytes() for p in parts))
