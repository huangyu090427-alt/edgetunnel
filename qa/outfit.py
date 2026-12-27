"""Browser evidence for B2-3. Run from project root, pass --before from old worktree."""
import argparse,base64,functools,hashlib,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--before',action='store_true')
p.add_argument('--out',type=Path,default=Path('../evidence/outfit'))
args=p.parse_args()
out=args.out
out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='public')) as httpd, sync_playwright() as pw:
    threading.Thread(target=httpd.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    tab=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=2,reduced_motion='reduce')
    tab.set_default_timeout(8000)
    errors=[]
    tab.on('pageerror',lambda e: errors.append(str(e)))
    url=f'http://127.0.0.1:{httpd.server_port}'
    # Only suppress opening the app. Load its real script modules, fonts, art and styles.
    html=Path('public/index.html').read_text().replace('}else boot()', '}else void 0')
    tab.route(url+'/',lambda r:r.fulfill(body=html,content_type='text/html'))
    tab.goto(url+'/')
    tab.evaluate("""() => {
      document.body.innerHTML='<div id="models"></div>';
      document.body.style.cssText='background:radial-gradient(ellipse at 50% 15%,#725551,#222739);display:grid;place-items:center;height:100dvh'
      const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage
      window.calls=[]
      proto.drawImage=function(img,...rect){
        window.calls.push({source:img.currentSrc?.split('/').pop()?.slice(0,32)||'canvas',
          pixels:[img.naturalWidth||img.width,img.naturalHeight||img.height],
          dest:[this.canvas.width,this.canvas.height],rect})
        return draw.call(this,img,...rect)
      }
    }""")
    results={}
    def snap(name,profile):
        record=tab.evaluate("""async v => {
          const root=document.querySelector('#models')
          root.innerHTML=ShituLook.markup(v,{height:720})
          const canvas=root.firstElementChild
          canvas.style.width='480px'
          calls=[]
          ShituLook.hydrate(root)
          await new Promise((ok,fail)=>{
            let timer=setTimeout(()=>fail(Error('render timeout')),6000)
            function done(){
              if(!canvas.dataset.ready)return requestAnimationFrame(done)
              clearTimeout(timer)
              if(canvas.dataset.ready!=='1') fail(Error('asset missing'))
              else ok()
            }
            done()
          })
          const rec={dpr:devicePixelRatio,css:[canvas.clientWidth,canvas.clientHeight],backing:[canvas.width,canvas.height],draws:calls.length,calls}
          return rec
        }""",profile)
        tab.locator('#models').screenshot(path=out/(name+'.png'))
        results[name]=record
        print(name,record['backing'],record['draws'],flush=True)
    prefix='before' if args.before else 'after'
    for name,v in [('ceremonial',{'hero':1,'layered':True}), ('daily',{'hero':1,'cut':[1,-1,-1,-1]}),('travel',{'hero':1,'cut':[2,-1,-1,-1]})]:
        snap(prefix+'-'+name,v)
    if not args.before:
        for i in range(8):
            cells=[1+(i>>n&1) for n in (2,1,0)]
            name='mix-'+''.join(map(str,cells))
            v={'hero':1,'cut':[1,-1,-1,-1,*cells]}
            snap(name,v)
            uri=tab.evaluate('async v=>(await ShituLook.render(ShituLook.model(v))).toDataURL()',v)
            (out/(name+'-export.png')).write_bytes(base64.b64decode(uri.split(',')[1]))
        tab.evaluate("""()=>{
          const el=document.querySelector('#models')
          let html=''
          for(let i=0;i<8;i++){
            const cells=[2,1,0].map(n=>1+(i>>n&1))
            html+='<figure style="margin:0;display:grid;justify-items:center;background:linear-gradient(#32485b,#121b2d);padding:8px"><div style="height:425px;width:285px">'+ShituLook.markup({hero:1,cut:[1,-1,-1,-1,...cells]})+'</div><figcaption style="color:#ffe7b1;font-size:16px;margin-top:6px">'+['上装','下装','鞋履'].map((k,j)=>k+' '+(cells[j]===1?'壹':'贰')).join('　')+'</figcaption></figure>'
          }
          el.style='width:1230px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px'
          el.innerHTML=html
          ShituLook.hydrate(el)
        }""")
        tab.wait_for_function('document.querySelectorAll("#models [data-ready=\"1\"]").length===8'.replace('"1"',"'1'"))
        tab.locator('#models').screenshot(path=out/'eight.jpg',quality=95)
        assert len({hashlib.sha256(f.read_bytes()).hexdigest() for f in out.glob('mix-*-export.png')})==8
    (out/(prefix+'-render.json')).write_text(json.dumps(results,indent=2))
    b.close()
    httpd.shutdown()
    assert not errors,errors
