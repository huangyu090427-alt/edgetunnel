"""Capture the untouched B2-01 server in an isolated checkout. Requires playwright and Chromium."""
import os, subprocess, tempfile, time, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root, dest = [Path(v).resolve() for v in sys.argv[1:3]]
dest.mkdir(exist_ok=True,parents=True)
with tempfile.TemporaryDirectory() as db, sync_playwright() as pw:
    env=dict(os.environ, SHITU_STORAGE='sqlite',HOST='127.0.0.1',PORT='3417', DB_PATH=db+'/class.sqlite', TEACHER_PASSWORD=os.urandom(16).hex(), CLASS_KEY=os.urandom(8).hex())
    env.pop('DATABASE_URL',None)
    proc=subprocess.Popen(['node','server.mjs'],cwd=root,env=env)
    try:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        tab=browser.new_page(viewport={'width':1280,'height':800},reduced_motion='reduce')
        tab.on('pageerror',lambda e: print('browser',e))
        tab.set_default_timeout(20000)
        tab.goto('http://127.0.0.1:3417/')
        def shot(name):
            tab.evaluate('document.fonts.ready')
            tab.wait_for_timeout(380)
            tab.screenshot(path=dest/(name+'.jpg'),quality=93)
        tab.wait_for_selector('#invite40')
        shot('login')
        tab.fill('#invite40',env['CLASS_KEY'])
        tab.get_by_text('连接班级',exact=True).first.click()
        tab.fill('#real','虚构测试'); tab.fill('#alias','云舟')
        tab.locator('button:has-text("落印入册")').click()
        tab.get_by_text('进入大厅',exact=True).first.click()
        tab.wait_for_selector('.hero40 canvas[data-ready="1"]')
        shot('home')
        tab.evaluate('switchCity40()')
        shot('west')
        for key,code in [('study','trainingDesk()'),('chapters','chapters(0)'),('wardrobe','hall40(22)'),('market','hall40(5)'),('pet','hall40(23)'),('museum','hall40(24)'),('manor','hall40(25)'),('rank','hall40(12)'),('summon','hall40(1)'),('council','hall40(7)'),('role','hall40(10)')]:
            tab.evaluate('document.querySelector("#hall40").close()')
            tab.evaluate(code)
            shot(key)
        browser.close()
    finally:
        proc.terminate()
        proc.wait()
