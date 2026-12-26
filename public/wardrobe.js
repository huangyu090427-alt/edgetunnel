// Alpha 5. Same-pose red/blue masters drawn at native resolution before downsampling.
globalThis.DressLayers = {}
globalThis.ShituA3 = (() => {
const paths={
 head:'M300 0H700V151L636 151L636 195L609 201L605 212L585 212L584 148L543 119L490 151L465 204L448 243L346 241Z',
 face:'M484 160Q526 132 560 140L574 163L565 212L546 241L514 237L485 214L474 184Z',
 fan:'M652 205a76 76 0 1 0 0 152a76 76 0 1 0 0-152',
 jewel:'M478 202L494 215L493 252L474 254L466 225Z M570 190L583 188L584 221L565 232L561 213Z',
 skirt:'M0 1180L200 1164L257 1066L294 1073L311 1077L322 1069L381 1082L441 1087L484 1097L545 1101L624 1101L642 1091L648 1101L709 1090L765 1073L798 1050L814 1112L1024 1112V1536H0Z',
 feet:'M430 1481L454 1481L475 1473L508 1469L536 1471L561 1467L579 1488L596 1536H430Z'
}
 paths.seal='M599 461a36 36 0 1 0 0 72a36 36 0 1 0 0-72'
 const masks=Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,new Path2D(v)]))
 let assets
 const redSrc='/red.webp'
 const source=()=> assets ??= Promise.all([redSrc,'/blue.webp'].map(async src=>{
   const img=new Image(); img.src=src; await img.decode(); return img
 })).catch(e=>{assets=null;throw e})
 const supports=(id,m)=>Number(id)===1 && !!m?.layered
 function colors(m){
   const [hair,head,coat,feet]=m.look
   const fix=(k,n)=>m.studio || !m.slots[k] ? n : Number(m.slots[k].artFamily==='匠')
   const base=fix('衣',coat)
   return [hair,fix('冠',head),base,fix('履',feet),fix('佩',m.studio?.[0]??base)]
 }
 // Tint only the requested zone, keeping original alpha, texture and shading.
 function shade(ctx,tone,x,y,w,h){
   ctx.save();ctx.globalCompositeOperation='source-atop'
   const g=ctx.createLinearGradient(0,y,0,y+h)
   for(const [k,a] of [[0,0],[0.17,0.4],[0.78,0.4],[1,0]])g.addColorStop(k,tone+Math.round(a*255).toString(16).padStart(2,'0'))
   ctx.fillStyle=g;ctx.fillRect(x,y,w,h);ctx.restore()
 }
 const dyes={'染料':'#d18b30','星系染料':'#2995a4','匠系染料':'#8050bd','商系染料':'#c04b35'}
 async function draw(ctx,m){
   const art=await source()
   const [hair,head,base,feet,seal]=colors(m)
   const c=document.createElement('canvas'); c.width=1024;c.height=1536
   const g=c.getContext('2d')
   function swap(k,v,from=base){
     if(v===from)return
     g.save();g.clip(masks[k]);g.clearRect(0,0,1024,1536);g.drawImage(art[v],0,0);g.restore()
   }
   g.drawImage(art[base],0,0)
   const hem=base^Number(m.skirt)
   swap('skirt',hem);swap('feet',feet,hem)
   swap('head',head);swap('face',0,-1)
   swap('jewel',head^Number(m.earrings),-1);swap('fan',base^Number(m.fan));swap('seal',seal)
   if(hair){
     g.save();g.clip(new Path2D('M0 0H475V168L452 250L390 304L345 480L262 579L202 637L163 778L110 897L0 920Z'))
     shade(g,'#544595',0,118,472,711);g.restore()
   }
   if(dyes[m.dye])shade(g,dyes[m.dye],0,1005,1024,490)
   ctx.drawImage(c,0,0,800,1200)
 }
 function tailor(ctx,m){
   const [hair,crown,coat,boot,pin]=colors(m)
   if(hair)shade(ctx,'#554987',0,0,800,116)
   if(crown)shade(ctx,'#e6ae38',0,0,800,80)
   if(coat)shade(ctx,'#208f9b',0,185,800,695)
   if(boot)shade(ctx,'#81432e',0,996,800,204)
   if(pin)shade(ctx,'#da9e30',225,345,350,150)
   if(m.skirt||dyes[m.dye])shade(ctx,dyes[m.dye]||'#514585',0,695,800,395)
   if(m.earrings)shade(ctx,'#d69632',0,115,800,110)
   if(m.fan)shade(ctx,'#8664a8',0,465,800,230)
 }
 return {supports,draw,colors,tailor,redSrc}
})()
