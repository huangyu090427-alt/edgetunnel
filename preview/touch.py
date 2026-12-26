"""Exercise the delivered file in a disconnected touchscreen browser context."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
file = Path(sys.argv[1] if len(sys.argv) > 1 else '../shared/Shitu-Beta1.html').resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(390,850),(820,600)]:
        errors=[]
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True,is_mobile=True,offline=True,reduced_motion='reduce')
        page.set_default_timeout(8500)
        page.on('pageerror',lambda e: errors.append(str(e)[:144]))
        page.on('request',lambda r: errors.append(r.url[:100]) if r.url.startswith(('http:','https:')) else None)
        page.set_content(file.read_text(),timeout=35000)
        page.wait_for_selector('#palace .hero40 canvas[data-ready="1"]')
        assert page.evaluate('Journey.reduced()')
        page.evaluate('startLevel(0)')
        page.wait_for_selector('#puzzle .token')
        if not page.evaluate('rapidFill'):page.tap('#paceBtn')
        assert page.evaluate('rapidFill')
        for i in range(page.evaluate('run.items.length')):
            j=page.evaluate('(i)=>run.items[i].opts.indexOf(run.items[i].ans)',i)
            assert page.evaluate('puzzleState.selected')==i, (w,i,page.evaluate('[puzzleState.selected,puzzleState.done,puzzleState.held,puzzleState.misses]'))
            tile=page.locator(f'#puzzle .token[data-k="{j}"]')
            tile.tap()
            page.wait_for_timeout(175) # same-location double-taps within 145ms are deliberately ignored
            if i==1:page.screenshot(path='proof/b1-touch-'+str(w)+'.jpg',quality=78)
        page.wait_for_function('recap?.score===100')
        assert page.evaluate('recap.used')>=4
        page.evaluate('hall40(0)')
        page.wait_for_selector('#hall40[open]')
        assert '121' in page.locator('#hall40 .wallet').inner_text(), page.locator('#hall40 .wallet').inner_text()
        page.locator('#hall40 nav button').nth(1).tap()
        page.locator('.drawBtns button').nth(1).tap()
        page.wait_for_selector('.relicCard')
        assert page.locator('.relicCard').count()==10
        for i in range(21,27):
            page.locator('#hall40 nav button').nth(i).tap()
            page.wait_for_function('(n)=>document.querySelectorAll("#hall40 nav button")[n].disabled',arg=i)
            assert page.locator('#hall40').evaluate('el=>el.scrollWidth===el.clientWidth')
        page.close()
        assert not errors,errors
        print('PASS offline set_content, touch fast fill, 100 points, 1 learning ticket, reduced-motion ten draws, six new tabs',w,h)
    browser.close()
