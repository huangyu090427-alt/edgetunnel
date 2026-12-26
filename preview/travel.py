from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=.7,offline=True)
 t.set_default_timeout(4500)
 err=[]
 t.on('pageerror',lambda e:err.append(str(e)[:160]))
 t.set_content(Path(sys.argv[1]).read_text(),timeout=20000)
 def tab(n):
  t.eval_on_selector('#hall40','(el,n)=>{el.close();hall40(n)}',n)
  t.wait_for_selector('#hall40[open]')
 def click(s):t.locator('#hall40').get_by_role('button',name=s,exact=True).click()
 def shot(s,delay=230):
  t.wait_for_timeout(delay)
  t.screenshot(path='proof/'+s+'.jpg',quality=78)
 t.wait_for_selector('#palace')
 tab(21);shot('a6-map')
 click('点亮 · 5 星印');shot('a6-lit')
 assert '当前 4 阶' in t.locator('.book6').inner_text()
 tab(14);shot('a6-rabbit');click('喂灵果 × 3');shot('a6-fed')
 assert '亲密 0 → 1' in t.locator('#hall40 aside').inner_text()
 for w in range(2):
  if w:
   click('回大厅');t.click('.regions button:last-child');t.wait_for_selector('#palace[data-city="1"]')
  tab(1)
  for i in range(2):
   t.locator('.drawBtns button').nth(i).click()
   shot('a6-rite'+str(w)+str(i),410)
   click('跳过演出')
   t.wait_for_selector('.relicCard')
   assert t.locator('.relicCard').count()==[1,10][i]
   shot('a6-result'+str(w)+str(i),780)
 assert not err,err
 print('PASS two city rituals, map, feeding')
 tab(22)
 shot('a7-dress')
 click('行动 · 整装 ✓')
 click('发簪');click('日常 · 发簪 ✓')
 click('轻叩衣镜')
 assert '庭前' in t.locator('.tools7').inner_text()
 motion=t.locator('.mirror7 canvas[data-motion=on]').last
 motion.wait_for()
 before=motion.evaluate('e=>e.toDataURL()')
 shot('b1-ornament',300)
 assert before!=motion.evaluate('e=>e.toDataURL()')
 click('动态 · 完整')
 assert not t.locator('.mirror7.asc7').count()
 click('动态 · 减弱')
 click('保存并穿戴')
 t.wait_for_selector('#hall40 aside')
 click('陆明珠');click('驼铃初响 · 有效研习 12/2')
 click('切换出战');t.wait_for_selector('#hall40 aside')
 click('回大厅');t.wait_for_selector('.hero40 canvas[aria-label="陆明珠"][data-ready="1"]')
 t.evaluate('''async()=>{
 const div=document.createElement('div');div.style='position:fixed;inset:0;z-index:999999;background:#d9d9d6;display:grid;grid-template-columns:repeat(9,122px)';document.body.append(div)
 for(let h=0;h<8;h++)for(let k=0;k<9;k++){
 const cut=[k%3,-1,-1,-1]
 if(k>=3){cut[1]=(k+(k<6?1:2))%3;cut[k<6?2:3]=(k+2)%3}
 const c=await ShituLook.render(ShituLook.model({hero:h,cut}));c.style='height:160px;width:auto';div.append(c)
 }
 div.id='matches7'
 }''')
 t.set_viewport_size({'width':1100,'height':1280})
 shot('a7-mix')
 t.eval_on_selector('#matches7',"e=>e.querySelectorAll('canvas').forEach(c=>c.style.filter='brightness(0)')")
 shot('a7-silhouette')
 assert not err,err
 print('PASS wardrobe, quest, new hero lobby, 8x9 render')
 t.eval_on_selector('#matches7','e=>e.remove()')
 t.set_viewport_size({'width':1280,'height':800})
 t.evaluate('''async()=>{
 const el=document.createElement('div')
 el.id='merchant';el.style='position:fixed;inset:0;z-index:9999;display:flex;background:linear-gradient(#213141,#1a282d);align-items:center;justify-content:center'
 for(let h=0;h<8;h++){
 const m=ShituLook.model({hero:h,layered:true,skin:['S·商·衣','S·商·佩']})
 if(!m.merchant)throw Error('missing brocade')
 const c=await ShituLook.render(m)
 c.style.width='12vw';el.append(c)
 }
 document.body.append(el)
 }''')
 t.set_viewport_size({'width':1280,'height':290})
 shot('b1-merchant')
 t.eval_on_selector('#merchant','e=>e.remove()')
 t.set_viewport_size({'width':1280,'height':800})
 tab(23);shot('a8-stages')
 click('进化 · 经验 3 / 亲密 1');click('发动 · 玉杵')
 assert '玉杵' in t.locator('#hall40 aside').inner_text()
 shot('a8-skill')
 t.evaluate("""()=>{let d=document.createElement('div');d.id='zoo';d.style='position:fixed;z-index:999;inset:0;display:grid;grid-template-columns:repeat(12,1fr);align-items:center;background:#122536';document.querySelector('#hall40').append(d);for(let g=0;g<3;g++)for(let j=0;j<4;j++)for(let k=0;k<6;k++){let sel=document.querySelectorAll('.steps8>div')[j].firstChild.cloneNode();if(j!==2)d.insertAdjacentHTML('beforeend',Familiars.sprite(ShuRules.beasts[g*6+k],j,false));else{sel=document.querySelectorAll('.atlas8>div')[g*6+k].firstChild.cloneNode();sel.className='spirit5 '+(g===2?'myth5':'sign5');sel.style.backgroundPosition=(g===2?k%3*50:(k+6*g)%4*100/3)+'% '+(g===2?Math.floor(k/3)*100:Math.floor((k+6*g)/4)*50)+'%';d.append(sel)}}}""")
 t.set_viewport_size({'width':1210,'height':824})
 shot('a8-book')
 t.eval_on_selector('#zoo','e=>e.remove()')
 print('PASS companion evolution and skill')
 tab(24);shot('a9-main')
 click('领取探方 · 修复室');click('勘察 · 许可 ×1')
 for k in '甲乙丙':click('探方 '+k)
 for k in 'ⅠⅡⅢ':click('残片 '+k)
 shot('a9-identify')
 click('商王室有占卜和记录活动');click('修复入藏 · 4 通宝');click('入藏清册')
 click('陈列至 1 柜')
 t.locator('#hall40 main button').get_by_text('特展馆',exact=True).first.click()
 click('结算今日参观')
 assert '参观收入' in t.locator('#hall40 aside').inner_text()
 shot('a9-show')
 print('PASS archaeology to income')
 tab(25);shot('a10-east')
 click('主宅');click('空地 1');click('旋转');click('撤销');click('确认保存')
 assert '布局已保存' in t.locator('#hall40 aside').inner_text()
 click('西方庄园');shot('a10-west');click('水井补给');click('裁缝') if t.locator('#hall40 main').get_by_role('button',name='裁缝',exact=True).is_enabled() else None
 click('加工 · 1 行动');click('交付 · +5 通宝')
 assert '交付' in t.locator('#hall40 aside').inner_text()
 assert not err,err
 print('PASS both estates, undo, save and delivery')
 tab(0)
 assert '20 轮' in t.locator('#hall40 main').inner_text()
 tab(12);click('学识榜');shot('a11-scholars')
 assert not err,err
 print('PASS weekly handbook and knowledge board')
 tab(15)
 stock=t.locator('#hall40 .wallet').inner_text()
 click('买入 140 通宝')
 t.locator('.offerB button').first.click()
 t.wait_for_selector('#hall40 aside')
 assert t.locator('#hall40 .wallet').inner_text()==stock
 click('买入 140 通宝')
 t.locator('.offerB button').last.click()
 t.wait_for_function("document.querySelector('#hall40 aside')?.textContent.includes('更新')")
 tab(8)
 t.fill('#mailBody','晚自习一起温习。')
 click('寄信')
 t.wait_for_selector('#hall40 aside')
 assert '晚自习一起温习' in t.locator('#hall40 main').inner_text()
 tab(26);shot('b1-ledger')
 assert '近期 1 笔均价 140.0' in t.locator('#hall40 main').inner_text()
 assert not err,err
 print('PASS confirmation, cancellation, transaction history')
 for idx,grade in enumerate(['SSS','SSR']):
  t.evaluate("""([city,g])=>{Journey.show(document.querySelector('#hall40 main'),city,[{item:g+'·星·衣'}])}""",[idx,grade])
  assert grade in t.locator('.rite6 h2').inner_text()
  shot('b1-fixture-'+grade,410)
  click('跳过演出')
 assert not err,err
 print('PASS isolated SSS/SSR staging fixtures, local jewelry motion, reduced mode and idle response')
