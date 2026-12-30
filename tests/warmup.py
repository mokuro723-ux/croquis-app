"""観察ウォームアップの動作確認。regression.py と同じローカル専用の配信環境を使う。"""
from regression import LocalApp, ThreadingHTTPServer, Thread, sync_playwright, FIXTURE, INK, ROOT
import sys

HAS_INK = INK.replace('#sketch-canvas', '#wu-ink')


def check_warmup(browser, url):
    ctx = browser.new_context(viewport={'width': 1120, 'height': 740}, has_touch=True)
    t = ctx.new_page()
    t.set_default_timeout(5000)
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))

    def shot(name):
        if '--screenshots' in sys.argv:
            t.screenshot(path='tmp/wu-'+name+'.png')

    def draw():
        r = t.locator('#wu-ink').bounding_box()
        assert r and r['width'] > 130 and abs(r['width'] - r['height']) < 1, r
        x, y, w = r['x'], r['y'], r['width']
        t.mouse.move(x+w*.12, y+w*.37)
        t.mouse.down()
        t.mouse.move(x+w*.54, y+w*.20, steps=10)
        t.mouse.move(x+w*.66, y+w*.75, steps=10)
        t.mouse.up()

    t.goto(url)
    t.wait_for_function('!!navigator.serviceWorker.controller')
    ctx.set_offline(True)
    t.reload()
    t.click('#empty-warmup')
    shot('menu')
    assert t.locator('#wu-list li').count() == 3
    t.click('#wu-start')
    draw()
    shot('angle')
    assert t.evaluate(HAS_INK)
    t.keyboard.press('Control+z')
    assert not t.evaluate(HAS_INK)
    draw()
    t.click('#wu-next')
    assert t.is_visible('#wu-guide')
    t.click('#wu-compare')
    assert not t.is_visible('#wu-guide')
    t.click('#wu-next')
    assert not t.evaluate(HAS_INK)
    shot('gap')
    for i in range(2):
        draw()
        t.click('#wu-next')
        t.click('#wu-next')
    assert t.locator('#wu-results canvas').count() == 3
    shot('done')
    with t.expect_download() as event:
        t.click('#wu-save')
    data = event.value.path().read_bytes()
    assert data[:4] == b'\x89PNG' and int.from_bytes(data[20:24],'big') == 2340
    t.click('#wu-again')
    assert t.locator('#wu-motifs button[aria-pressed=true]').text_content() == '木の椅子'
    t.click('[data-plan=full]')
    t.click('#wu-start')
    draw()
    assert not t.evaluate(HAS_INK)
    t.click('#wu-next')
    assert t.evaluate(HAS_INK)
    for i in range(4):
        t.click('#wu-next')
        t.click('#wu-next')
    t.click('#wu-next')
    assert t.locator('#wu-results canvas').count() == 5
    t.click('#wu-retry')
    assert 'ブラインド' in t.text_content('#wu-title')
    t.click('#wu-close')
    t.click('#empty-warmup')
    t.click('[data-plan=one]')
    for mode in ('gap', 'light'):
        for i in range(4):
            t.click(f'#wu-motifs [data-id="{i}"]')
            t.select_option('#wu-single',mode)
            t.click('#wu-start')
            t.click('#wu-next')
            shot(mode+str(i))
            t.click('#wu-next')
            t.click('#wu-again')
    t.click('#wu-start')
    t.click('#wu-next')
    t.click('#wu-next')
    t.click('#wu-return')
    print('Offline start, guide, undo, switching, hidden ink, PNG OK')

    t.set_viewport_size({'width':375,'height':667})
    shot('empty')
    t.tap('#empty-warmup')
    t.tap('[data-plan=one]')
    t.select_option('#wu-single','invert')
    shot('small')
    t.tap('#wu-start')
    r = t.locator('#wu-ink').bounding_box()
    t.touchscreen.tap(r['x']+r['width']*.25,r['y']+r['height']*.3)
    assert t.evaluate(HAS_INK)
    shot('phone')
    t.set_viewport_size({'width':667,'height':375})
    t.tap('#wu-next')
    shot('rotate')
    assert t.evaluate("""() => {
        const c=document.querySelector('#wu-ink');
        return c.getContext('2d').getImageData(740,690,20,20).data.some(v=>v);
    }""")
    t.tap('#wu-next')
    t.tap('#wu-again')
    t.check('#wu-paper')
    t.tap('#wu-start')
    assert not t.is_visible('#wu-pad') and t.is_visible('#wu-ref')
    t.keyboard.press('Escape')
    assert not t.is_visible('#warmup')
    print('Phone, touch, rotation, inversion and paper OK')

    t.set_viewport_size({'width':1120,'height':740})
    t.evaluate(FIXTURE)
    t.click('#play-btn')
    t.click('#practice-grp-btn')
    t.click('#practice-warmup')
    assert t.evaluate('!isRunning')
    t.click('#wu-close')
    assert t.evaluate('isRunning && images.length===2')
    t.click('#play-btn')
    t.click('#sketch-btn')
    t.mouse.move(370,305)
    t.mouse.down()
    t.mouse.move(460,345,steps=8)
    t.mouse.up()
    assert t.evaluate(INK)
    t.click('#sketch-practice-tab')
    t.click('#sketch-warmup')
    t.click('#wu-start')
    t.keyboard.press('Escape')
    assert t.evaluate(INK) and t.is_visible('#sketch-canvas')
    assert not errors, errors
    ctx.close()
    print('Normal timer and sketch preservation OK')

    t = browser.new_page()
    t.set_default_timeout(5000)
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.clock.install()
    t.goto(url)
    t.click('#empty-warmup')
    t.click('#wu-start')
    t.keyboard.press('Space')
    t.clock.fast_forward(68000)
    assert t.text_content('#wu-clock') == '0:50'
    t.keyboard.press('Space')
    for i in range(3):
        t.clock.fast_forward(50200)
        assert t.is_visible('#wu-guide')
        t.clock.fast_forward(10200)
    assert t.is_visible('#wu-done')
    assert not errors, errors
    t.close()
    print('Clock, pause, 3 automatic reviews and finish OK')

    t = browser.new_page()
    t.set_default_timeout(5000)
    t.goto((ROOT/'index.html').as_uri())
    t.click('#empty-warmup')
    t.click('#wu-start')
    assert t.is_visible('#wu-ref')
    t.close()
    print('Direct local file launch OK')


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1',0), LocalApp) as server, sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser = p.chromium.launch(channel='msedge',headless=True,chromium_sandbox=True,
            args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            check_warmup(browser,'http://127.0.0.1:'+str(server.server_port)+'/')
        finally:
            browser.close()
            server.shutdown()
