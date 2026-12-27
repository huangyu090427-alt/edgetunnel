#!/usr/bin/env python3
"""Restore the exact verified B2-05 development archive from its GitHub handoff."""
import hashlib, pathlib, re, sys, urllib.request, zipfile, time
REF=sys.argv[1] if len(sys.argv)>1 else "shitu-b2-05-dot"
if not re.fullmatch(r"(?:[0-9a-f]{40}|shitu-b2-05-dot)", REF):
    raise SystemExit("Provide the pinned 40-character commit or shitu-b2-05-dot")
BASE=f"https://raw.githubusercontent.com/huangyu090427-alt/edgetunnel/{REF}/B205/"
MANIFEST={"file":"Shitu-B2-05-dev.zip","size":30882917,"sha256":"cce84d6af3590f28466c7935f0c5876e73a7b961742ad0d7f2e28f3df2c70a66","parts":[{"name":"Shitu-B2-05-dev.part01","offset":0,"size":4718592,"sha256":"75b3fe3c01ec30f56259340a8afbd1e7803ac7582badb56092f8a85bfe23dac1","git_blob_sha1":"ef3b375a55e2e8e10cd393fe805107f6d6a021dd"},{"name":"Shitu-B2-05-dev.part02","offset":4718592,"size":4718592,"sha256":"51b624cdd040045b9509085848cb67533b1ec83529d5d75632a471c13e973b9d","git_blob_sha1":"9329f426642a185d0a3337e2a52c749b469d37c2"},{"name":"Shitu-B2-05-dev.part03","offset":9437184,"size":4718592,"sha256":"aee966396bfb4fd71289f459542626bb3c52733d2f0bb5af3dc98e191d1ea5f2","git_blob_sha1":"e45db3ab7d1559fcb7481e78824d11f3f1c20462"},{"name":"Shitu-B2-05-dev.part04","offset":14155776,"size":4718592,"sha256":"2e1ab460fbcb104b7bd638aacf60924280412a7461cef968c7fc110a5a9c888b","git_blob_sha1":"ace10ede80e4b8817047212f2ca22f4422c3cd2b"},{"name":"Shitu-B2-05-dev.part05","offset":18874368,"size":4718592,"sha256":"1f502c2140b609a995f450ad6b68572f9227f79033197f4dac3fddce28b54ade","git_blob_sha1":"163aa6dec17263ce461a5169bccac630df930800"},{"name":"Shitu-B2-05-dev.part06","offset":23592960,"size":4718592,"sha256":"c057f6906bc5602f43268dfbda21ec5ffa2955695ccec9ca53716abee58704e4","git_blob_sha1":"438c55ca6c61c5bcc42a453f3b126b2dade6ff14"},{"name":"Shitu-B2-05-dev.part07","offset":28311552,"size":2571365,"sha256":"ac51f139f9a97b89d923d8bddf71b1ad492963571cf315ac23479acf37be6b89","git_blob_sha1":"b92b78b2c8243cf22381764f79dd7ffd0cfc9847"}]}
def sha(data): return hashlib.sha256(data).hexdigest()
def fetch(path):
    last=None
    for attempt in range(3):
        try:
            req=urllib.request.Request(BASE+path, headers={"User-Agent":"Shitu-B205-restore"})
            with urllib.request.urlopen(req,timeout=90) as r: return r.read()
        except Exception as e:
            last=e;time.sleep(2**attempt)
    raise last
target=pathlib.Path("Shitu-B2-05")
archive=pathlib.Path(MANIFEST["file"])
if target.exists() or archive.exists():
    raise SystemExit("Use a new empty working directory to preserve the existing project.")
tmp=archive.with_suffix(".zip.partial")
with tmp.open("wb") as out:
    for p in MANIFEST["parts"]:
        b=fetch("parts/"+p["name"])
        if len(b)!=p["size"] or sha(b)!=p["sha256"]:
            raise SystemExit("Part checksum mismatch: "+p["name"])
        out.write(b);print("Verified",p["name"],flush=True)
data=tmp.read_bytes()
if len(data)!=MANIFEST["size"] or sha(data)!=MANIFEST["sha256"]:
    raise SystemExit("Archive checksum mismatch")
with zipfile.ZipFile(tmp) as z:
    if z.testzip() is not None: raise SystemExit("Archive CRC failure")
    for i in z.infolist():
        p=pathlib.PurePosixPath(i.filename)
        if p.is_absolute() or ".." in p.parts or not p.parts or p.parts[0]!="Shitu-B2-05":
            raise SystemExit("Unsafe archive member")
        if ((i.external_attr>>16)&0o170000)==0o120000:
            raise SystemExit("Unexpected symbolic link")
    z.extractall(".")
tmp.rename(archive)
print("Restored exact archive:",archive,MANIFEST["size"],MANIFEST["sha256"])
print("Read Shitu-B2-05/START-B205.md and B205-REPORT.md before merging.")
