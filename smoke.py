import subprocess,os,tempfile,time
from playwright.sync_api import sync_playwright
with tempfile.TemporaryDirectory(dir='.') as tmp, sync_playwright() as pw:
 proc=subprocess.Popen(['node','server.mjs'],env=dict(os.environ,TEACHER_PASSWORD='demo-password-987',CLASS_KEY='demo-1234',PORT='3198',DB_PATH=tmp+'/db'))
 try:
  br=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  p=br.new_page(viewport={'width':390,'height':844})
  errors=[]
  p.on('pageerror',lambda e: (print('ERR',e),errors.append(e)))
  p.set_default_timeout(5000)
  p.goto('http://127.0.0.1:3198/')
  p.wait_for_selector('#invite40',timeout=18000)
  p.fill('#invite40','demo-1234')
  p.get_by_text('连接班级',exact=True).first.click()
  p.fill('#real','测试');p.fill('#alias','试读者')
  p.locator('button:has-text("落印入册")').click()
  p.locator('button:has-text("双城周议")').first.click()
  p.wait_for_selector('#hall40[open]')
  if os.environ.get('SHOT'):p.screenshot(path=os.environ['SHOT'])
  for w in [390,820,1280]:
   p.set_viewport_size({'width':w,'height':600 if w==820 else 800 if w==1280 else 850})
   for j in list(range(27))+[9]:
    if not p.locator('#hall40 nav button').nth(j).is_disabled():p.locator('#hall40 nav button').nth(j).click()
    p.wait_for_function('(j)=>document.querySelectorAll("#hall40 nav button")[j]?.disabled',arg=j)
    print(j,p.locator('#hall40 main').inner_text()[:16],p.locator('#hall40').evaluate('e=>e.scrollWidth-e.clientWidth'))
    assert p.locator('#hall40 main').inner_text()
    assert p.locator('#hall40').evaluate('e=>e.scrollWidth===e.clientWidth')
  p.get_by_text('开始试装',exact=True).click()
  for selector in ['头饰','上衣','鞋履']:
   p.locator('#hall40 button:has-text("'+selector+'")').click()
  p.get_by_text('保存形象',exact=True).click()
  p.wait_for_selector('#hall40 aside')
  with p.expect_download() as down:p.get_by_text('导出 PNG',exact=True).click()
  assert down.value.path().stat().st_size>2000
  p.locator('#hall40 header button').click()
  p.wait_for_selector('#palace');p.evaluate('city(0)')
  p.get_by_text('商鞅变法',exact=True).first.click()
  p.get_by_text('公元前 356 年',exact=True).first.click()
  p.get_by_text('进入第一关',exact=True).click()
  p.wait_for_selector('#puzzle .token')
  for i in range(p.evaluate('run.items.length')):
   k=p.evaluate('(i)=>run.items[i].opts.indexOf(run.items[i].ans)',i)
   p.locator('#puzzle .token[data-k="'+str(k)+'"]').click()
   p.locator('#puzzle .slot[data-at="'+str(i)+'"]').click()
  p.wait_for_function('recap?.score===100')
  p.get_by_text("领取并戴上初学冠",exact=True).click()
  p.wait_for_function("recap.crown===false")
  assert p.evaluate("new Set(Array.from({length:8},(_,i)=>avatar40([0,i&1,(i>>1)&1,(i>>2)&1]))).size") == 8
  print('PASS registration, avatar PNG and level')
  p.evaluate('city(1)')
  for name in ['选择织锦','确认演示订单','进入王城']:
   p.locator('.novel').get_by_text(name,exact=True).click()
  p.wait_for_selector('.novel',state='detached')
  for area in [0,1]:
   p.evaluate('(area)=>intro40(area)',area)
   assert p.locator('.novel').bounding_box()['width']>=1200
   p.locator('.novel').get_by_text('跳过',exact=True).click()
   p.wait_for_selector('.novel',state='detached')
  print('PASS full screen tours, trading, replay and skip')
  p.goto('http://127.0.0.1:3198/teacher-console.html')
  p.fill('#pass','demo-password-987')
  p.click('#loginBtn')
  p.wait_for_selector('text=试读者')
  p.locator('[data-tab=r3]').click()
  p.wait_for_selector('#lessonR')
  assert p.is_checked('#pity3')
  p.wait_for_selector('#ladder4')
  p.check('#pity3');p.check('#window3');p.click('#saveR')
  p.wait_for_function("document.querySelector('#saveR')&&!document.querySelector('#saveR').disabled&&document.querySelector('#pity3').checked&&document.querySelector('#window3').checked")
  p.wait_for_selector('#whoB')
  assert p.locator('#clockB option').count()==48
  assert not p.locator('#whoB option').first.inner_text().startswith('测试')
  p.on('dialog',lambda d:d.accept())
  p.locator('[data-care=mute]').click()
  p.wait_for_function("document.querySelector('#whoB option')?.textContent.includes('禁言')")
  p.locator('[data-care=unmute]').click()
  p.wait_for_function("document.querySelector('#whoB option')&&!document.querySelector('#whoB option').textContent.includes('禁言')")
  print('PASS teacher report and R3 console, moderation and auction controls')
  print("PASS browser checks")
  assert not errors
 finally:proc.terminate();proc.wait()
