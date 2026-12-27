"""Read public indexes only. Keep the cache outside source & release. pip install requests beautifulsoup4."""
from pathlib import Path
import argparse, requests, bs4, hashlib, csv, time, json, re
from urllib.parse import urljoin, urlsplit

def inspect(index, label, url, cache):
    name = hashlib.sha256(url.encode()).hexdigest()[:20]
    local = cache / (name+'.html')
    if not local.exists():
        try:
            with requests.get(url, timeout=12, stream=True) as res:
                res.raise_for_status()
                if "html" not in res.headers.get("Content-Type",""): return [index,label,url,"非网页，待人工核实","",""]
                raw = b''
                for chunk in res.iter_content(65536):
                    raw += chunk
                    if len(raw)>4*1024*1024:return [index,label,url,"大文件，待审","",""]
                local.write_bytes(raw)
        except requests.RequestException as e:
            return [index,label,url,"未读到 "+str(e)[:60],"",""]
    raw = local.read_bytes()
    try: text=raw.decode('utf8')
    except UnicodeDecodeError: text=raw.decode('gb18030','replace')
    page = bs4.BeautifulSoup(text, 'html.parser')
    title = page.title.get_text(" ",strip=True) if page.title else ''
    content = page.get_text('\n',strip=True)
    (cache/(name+'.txt')).write_text(content,encoding='utf8')
    (cache/(name+'.links')).write_text('\n'.join(a.get_text(' ',strip=True)+'\t'+urljoin(url,a['href']) for a in page.find_all('a',href=True)),encoding='utf8')
    return [index,label,url,"仅索引 · 待核实使用授权",title,hashlib.sha256(raw).hexdigest()]

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--index',type=Path,default=Path('sources.tsv'))
    args.add_argument('--cache',type=Path,required=True)
    args.add_argument('--out',type=Path,required=True)
    opts=args.parse_args()
    cache=opts.cache.resolve()
    if cache.is_relative_to(Path.cwd()): raise ValueError('缓存须在仓库外')
    cache.mkdir(parents=True,exist_ok=True)
    with opts.index.open(encoding='utf8') as f,opts.out.open('w',encoding='utf8') as out:
        src=csv.reader(f,delimiter='\t')
        next(src)
        dest=csv.writer(out,delimiter='\t',lineterminator='\n')
        dest.writerow(['编号','标题','链接','结果','网页标题','页面SHA256'])
        for i,(_,title,url) in enumerate(src,1):
            if not url.startswith('https://'): raise ValueError('仅收录已人工检查的 HTTPS 来源')
            row=inspect(i,title,url,cache)
            dest.writerow(row)
            out.flush()
            print(i,row[3],row[4][:40],flush=True)
            time.sleep(1)
