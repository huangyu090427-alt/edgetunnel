from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [390,1280]:
  p=br.new_page(viewport={'width':w,'height':844},offline=True)
  errors=[]
  p.on('pageerror',lambda e: (print(e),errors.append(e)))
  p.set_default_timeout(3500)
  p.set_content(open('../shared/Shitu-4.0-Beta1.html').read(),timeout=20000)
  p.wait_for_selector('#palace')
  def shot(n):
   p.screenshot(path=f'../shared/{n}-{w}.png')
  p.wait_for_selector('.hero40 .look4[data-ready="1"]')
  assert p.locator('.dock40 button').count()==5
  if w<690:
   tag=p.locator('.nametag').bounding_box()
   assert tag['y']+tag['height']<p.locator('.plan4').bounding_box()['y']
  def figure(selector):return p.locator(selector+' .look4').get_attribute('data-figure')
  assert p.locator('.hero40 .look4').get_attribute('aria-label')=='沈知微'
  assert figure('.identity')==figure('.hero40')
  shot('lobby')
  p.click('.regions button:last-child')
  p.wait_for_selector('#palace[data-city="1"] .hero40 .look4[data-ready="1"]')
  assert '世界史' in p.locator('.plan4>small').inner_text()
  assert '中国史' in p.locator('.launch40').inner_text()
  shot('west')
  p.click('.regions button:last-child')
  for j in range(5):
   p.locator('.dock40 button').nth(j).click()
   assert p.locator('#shortcut4[open] div button').count()>=4
   p.keyboard.press('Escape')
  p.locator('.dock40 button').nth(1).click()
  p.locator('#shortcut4 div button').first.click()
  p.wait_for_selector('.heroSheet .look4[data-ready="1"]')
  assert figure('.heroSheet')==figure('.hero40')
  with p.expect_download() as file:p.get_by_text('导出当前形象',exact=True).click()
  assert file.value.path().stat().st_size>15000
  p.get_by_role('button',name='回大厅').click()
  p.click('.wish40')
  p.click('.drawBtns button:last-child')
  p.wait_for_selector('.relicCard');p.wait_for_timeout(1600)
  assert p.locator('.relicCard').count()==10
  shot('draw')
  for j in range(27):
   b=p.locator('#hall40 nav button').nth(j)
   if b.is_enabled():b.click()
   assert p.locator('#hall40 main').inner_text()
   print(w,j,p.locator('#hall40').evaluate('e=>e.scrollWidth-e.clientWidth'))
   if j==12:shot('rank')
  p.locator('#hall40 nav button').nth(20).click()
  p.get_by_role('button',name='青铜炉').click()
  p.wait_for_selector('#hall40 aside')
  assert '净耗' in p.locator('#hall40 aside').inner_text()
  shot('forge')
  p.locator('#hall40 nav button').nth(0).click()
  p.get_by_role('button',name='团扇').click()
  p.get_by_role('button',name='回大厅').click()
  p.wait_for_selector('#palace .hero40 .look4[data-ready="1"]')
  assert p.evaluate('''async()=>{
   const source={hero:1,layered:true,gear:['D·星·冠'],skin:['A+·商·冠'],decor:['裙摆','耳饰','团扇']}
   const m=ShituLook.model(source)
   if(!m.skirt||!m.fan||!m.earrings||m.slots.冠.artFamily!=='匠'||m.slots.冠.grade!=='A+')return false
   const example=document.createElement('canvas');example.width=800;example.height=1200
   const c=example.getContext('2d');c.fillStyle='#0ff';c.fillRect(0,0,5,5)
   const adapter=window.ShituA3;delete window.ShituA3
   const original=window.DressLayers
   window.DressLayers={1:{body:example.toDataURL()}}
   const layered=await ShituLook.render(m)
   window.DressLayers=original
   window.ShituA3={supports:id=>id===1,draw:(ctx,state)=>{ctx.fillStyle='#f00';ctx.fillRect(0,0,10,10)}}
   const custom=await ShituLook.render(m)
   window.ShituA3=adapter
   return custom.getContext('2d').getImageData(1,1,1,1).data[0]===255 && layered.getContext('2d').getImageData(1,1,1,1).data[1]===255
  }''')
  assert not errors
  print('PASS both cities, five groups, 27 tabs, avatar/hero/export, optional Canvas and PNG layers',w)
