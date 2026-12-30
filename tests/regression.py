"""Edge + Python Playwright。テスト専用プロファイルのダミー画像だけを使用する。"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MIME = {'.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html',
        '.json': 'application/json', '.png': 'image/png'}
FILES = {s[2:] for s in (ROOT / '.vercelignore').read_text(encoding='utf-8').splitlines()
         if s.startswith('!/') and not s.endswith('/') and s != '!/vercel.json'}


class LocalApp(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        name = self.path.split('?')[0].lstrip('/') or 'index.html'
        if name == 'other.html':
            data = b'<title>other</title>'
        elif name in FILES and (ROOT / name).resolve().is_relative_to(ROOT):
            data = (ROOT / name).read_bytes()
            mode = getattr(self.server, 'mode', 'current')
            if mode == 'previous' and name == 'sw.js':
                data = re.sub(rb'croquis-timer-v\d+', b'croquis-timer-v0', data, count=1)
            if mode == 'previous' and name == 'index.html':
                data += b'<div id="previous-version"></div>'
            if mode == 'broken' and name == 'style.css':
                self.send_error(503)
                return
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', MIME[Path(name).suffix])
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)


FIXTURE = """async () => {
    window.files = [];
    for (const color of ['red', 'blue']) {
        const c = document.createElement('canvas');
        c.width = c.height = 80;
        const g = c.getContext('2d');
        g.fillStyle = color;
        g.fillRect(0,0,80,80);
        const b = await new Promise(r => c.toBlob(r));
        files.push(new File([b],'same.png',{type:'image/png'}));
    }
    settings.shuffle = false;
    isMuted = true;
    await applyLoadedFiles(files);
}"""
INK = """() => {
    const c = document.querySelector('#sketch-canvas');
    return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3 && v);
}"""


def check_update(browser, server, url):
    # 同じアプリに旧版の目印を付け、取得失敗と再試行を別々に検査する。
    server.mode = 'previous'
    ctx = browser.new_context()
    t = ctx.new_page()
    t.set_default_timeout(10000)
    t.goto(url)
    t.wait_for_function('!!navigator.serviceWorker.controller')
    t.evaluate("""async () => {
        window.reg = await navigator.serviceWorker.ready;
        localStorage.setItem('update-test','keep');
        await caches.open('croquis:'+reg.scope+'other/:croquis-timer-v0');
    }""")
    update = """async () => {
        const result = new Promise(resolve => reg.addEventListener('updatefound', () => {
            const w = reg.installing;
            w.onstatechange = () => {
                if (['installed','redundant'].includes(w.state)) resolve(w.state);
            };
        }, {once:true}));
        await reg.update();
        return Promise.race([result,new Promise(resolve=>setTimeout(()=>resolve('timeout'),8000))]);
    }"""
    server.mode = 'broken'
    assert t.evaluate(update) == 'redundant'
    assert t.evaluate("caches.keys().then(keys=>keys.every(k=>k.endsWith('-v0')))")
    ctx.set_offline(True)
    t.reload()
    assert t.locator('#previous-version').count() == 1 and t.evaluate('typeof toggleSketch') == 'function'
    ctx.set_offline(False)
    server.mode = 'current'
    t.evaluate('async () => { window.reg = await navigator.serviceWorker.ready; }')
    assert t.evaluate(update) == 'installed'
    assert t.evaluate('!!reg.waiting') and t.locator('#previous-version').count() == 1
    # アプリの最後のタブを閉じ、オフラインで再起動する。
    t.close()
    ctx.set_offline(True)
    q = ctx.new_page()
    q.goto(url)
    assert q.locator('#previous-version').count() == 0 and q.evaluate('typeof toggleSketch') == 'function'
    assert q.evaluate("localStorage.getItem('update-test')") == 'keep'
    keys = q.evaluate('caches.keys()')
    assert 'croquis:'+url+'other/:croquis-timer-v0' in keys and 'croquis:'+url+':croquis-timer-v0' not in keys
    ctx.close()
    print('Failed update, offline fallback, retry, activation and scope isolation OK')


def check_brushes(browser, url):
    # 同じ線を異なる間隔で入力し、透明度の合計で鉛筆の濃さを比較する。
    q = browser.new_page(viewport={'width': 960, 'height': 650}, device_scale_factor=1)
    q.goto(url)
    q.evaluate('toggleSketch()')
    q.wait_for_function("document.querySelector('#sketch-canvas').width >= 900")
    results = q.evaluate("""()=>{
        const c=document.querySelector('#sketch-canvas'), g=c.getContext('2d');
        const r=c.getBoundingClientRect();
        const size=document.querySelector('#sketch-size');
        function line(brush,y,step,pressure,up=800){
            document.querySelector('#sk-brush-'+brush).click();
            function send(type,x,p){
                const e=new PointerEvent('pointer'+type,{pointerType:'pen',pointerId:7,
                    clientX:r.left+40+x,clientY:r.top+y,pressure:p,bubbles:true});
                Object.defineProperty(e,'timeStamp',{value:100+x});
                c.dispatchEvent(e);
            }
            send('down',0,pressure(0));
            for(let x=step;x<=800;x+=step) send('move',x,pressure(x));
            send('up',up,0);
        }
        function ink(x,y,width){
            const data=g.getImageData(x,y-15,width,30).data;
            let a=0;
            for(let i=3;i<data.length;i+=4) a+=data[i];
            return a/(255*width);
        }
        size.value=12;
        line('pen',40,20,x=>x<400?.12:.9);
        line('pencil',100,1,()=>.45);
        line('pencil',160,20,()=>.45);
        line('pencil',220,4,x=>x<400?.15:.85);
        size.value=1;
        line('pencil',280,8,()=>.5);
        size.value=5;
        skSetStabStrength(9);
        line('pen',340,100,()=>.5,855);
        return [ink(200,40,10),ink(430,40,10),ink(600,40,10),
            ink(100,100,700),ink(100,160,700),ink(100,220,200),ink(600,220,200),
            ink(100,280,700),ink(894,340,2)];
    }""")
    light, middle, heavy, dense, sparse, faint, dark, thin, end = results
    assert light < middle < heavy, results
    assert .9 < dense/sparse < 1.1 and 0 < faint < dark, results
    assert thin > .1 and end > 0, results
    q.close()
    print('Pressure, pencil spacing, fine strokes and release OK')


def check(browser, url):
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    t = ctx.new_page()
    t.set_default_timeout(6000)
    errors, messages, dialogs = [], [], []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.on('console', lambda m: messages.append(m.text))
    t.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
    ev = t.evaluate
    t.goto(url + 'other.html')
    ev("caches.open('another-app').then(()=>true)")
    external = []
    ctx.on('request', lambda req: external.append(req.url) if req.url.startswith('http') and not req.url.startswith(url) else None)
    t.goto(url)
    t.wait_for_function('!!navigator.serviceWorker.controller && !!db')
    assert not external and not t.locator('link[rel=preconnect]').count()
    assert ev("""['javascript:void(0)','https://user@example.invalid','data:text/plain,x',
        'http://example.invalid/a'].map(referenceUrl)""") == ['', '', '', 'https://example.invalid/a']
    endpoint = 'https://commons.wikimedia.org/**'
    t.route(endpoint, lambda route: route.abort())
    ev("document.querySelector('#online-query').value='test';olSearch()")
    assert '失敗' in t.locator('#online-status').text_content()
    t.unroute(endpoint)
    t.route(endpoint, lambda route: route.fulfill(json={'query':{'pages':{}}}, headers={'Access-Control-Allow-Origin':'*'}))
    ev('olSearch()')
    assert '見つかりません' in t.locator('#online-status').text_content()
    assert len(external) == 2
    print('Startup connections, URL validation and simulated search retry OK')
    for test in ['t2', 'linejudge']:
        ev((ROOT / 'tests' / (test + '-check.js')).read_text(encoding='utf-8'))
    assert messages.count('ALL OK') == 2, messages
    print('API and line judge OK')

    def draw(y):
        t.mouse.move(850, y)
        t.mouse.down()
        t.mouse.move(960, y + 40, steps=10)
        t.mouse.up()
        assert ev(INK)

    ev('toggleSketch()')
    draw(180)
    ev('skNextImage()')
    assert ev(INK)
    ev('toggleSketch();toggleSketch()')
    assert ev(INK)
    draw(300)
    ev('skUndo();skClear()')
    t.wait_for_timeout(100)
    assert not ev(INK)
    ev('skUndo()')
    assert ev(INK)
    ev('skRedo()')
    assert not ev(INK)
    ev('toggleSketch()')
    print('Empty next, close, undo, redo OK')

    ev(FIXTURE)
    t.click('#play-btn')
    t.click('#timer-label')
    assert ev('!isRunning')
    t.keyboard.press('Escape')
    t.wait_for_function('isRunning')
    t.select_option('#time-select', 'custom')
    t.fill('#time-input', '1:60')
    assert t.is_disabled('#time-apply')
    t.fill('#time-input', '１：３０')
    t.click('#time-apply')
    t.wait_for_function('isRunning && timerSeconds===90')
    t.click('#play-btn')
    t.click('#timer-label')
    t.click('[data-sec="30"]')
    t.click('#time-apply')
    assert ev('!isRunning && remaining===30')
    print('Timer edit, cancel and resume OK')
    ev("""async () => {
        await writeFavorites(s=>s.add({name:'same.png',data:files[0],timestamp:123}));
        CroquisStore.setJSON(CROQUIS_KEYS.TAGS,{test:['same.png']});
        skipList = ['same.png']; rebuildSkipNameSet(); flushSkipList();
        CroquisStore.setRaw(CROQUIS_KEYS.SKETCH_SIZE,'7');
    }""")
    t.reload()
    t.wait_for_function('dbFavImages.length===1')
    ev(FIXTURE)
    assert ev("dbFavImages[0].dbKey==='same.png' && imageKey(images[0])===imageKey(dbFavImages[0])")
    assert ev("skipList[0]==='same.png'")
    assert ev("imageKey(images[0])!==imageKey(images[1]) && !matchImageKey(skipNameSet,images[0])")
    assert ev("CroquisStore.getRaw(CROQUIS_KEYS.SKETCH_SIZE)==='7'")
    ev('multiSelectSet.add(0);multiSelectSet.add(1);multiSelectFav()')
    assert ev('dbFavImages.length===2')
    ev('currentIndex=1;tagToggleCurrent("test",true);toggleTagPanel();tagApplyFilter("test")')
    assert ev('images.length===1 && images[0]===files[1]')
    ev('tagClearFilter()')
    t.reload()
    t.wait_for_function('dbFavImages.length===2')
    ev(FIXTURE)
    ev('isFavMode=true;images=dbFavImages;currentIndex=0;toggleFavCurrent()')
    assert ev('images.length===1 && images===dbFavImages')
    ev('isFavMode=false;images=sourceImages;multiSelectSet.add(0);multiSelectSet.add(1);multiSelectUnfav()')
    assert ev('dbFavImages.length===0')
    ev('window.savedDB=db;db=null;toggleFavCurrent()')
    assert ev('dbFavImages.length===0') and len(dialogs)==1
    ev('db=savedDB;currentIndex=0;toggleFavCurrent()')
    assert ev('dbFavImages.length===1')
    print('Legacy DB, duplicate names, bulk selection, tags, storage failure OK')

    ev('loadImage();toggleSketch();skClear()')
    t.wait_for_function("document.querySelector('#sketch-img').naturalWidth===80")
    for side in range(2):
        for alpha in [0,50,100]:
            pixels = ev("""alpha=>{
                skSetRefOpacity(alpha); skSave();
                const c=document.querySelector('#sk-preview'), cb=document.querySelector('#sk-export-ref');
                const red=()=>c.getContext('2d').getImageData(c.width*(cb.checked && document.getElementById("sketch-overlay").classList.contains("side") ? 0.25 : 0.5),c.height/2,1,1).data[0];
                const clean=red(); cb.click();
                return [clean,red(),cb.disabled];
            }""",alpha)
            assert pixels == [0, {0:0,50:128,100:255}[alpha], alpha==0], (side,alpha,pixels,ev("[currentIndex,ui.img.src]"))
            t.keyboard.press('Escape')
            t.wait_for_function("!document.querySelector('#sk-export').open")
        ev('skToggleLayout()')
    draw(210)
    ev("skNextImage()")
    assert not ev(INK)
    ev("skUndo()")
    assert ev(INK)
    ev("skToggleFormen();skToggleFormen()")
    assert ev(INK)
    ev("skSave()")
    with t.expect_download() as download:
        t.locator('#sk-download').click()
    assert download.value.path().read_bytes()[:8] == bytes.fromhex('89504e470d0a1a0a')
    print('PNG, hidden reference, both layouts, previous drawing OK')
    assert ev("""()=>{
        const c=document.querySelector('#sketch-canvas');
        function send(type,id,x) {
            c.dispatchEvent(new PointerEvent('pointer'+type,{pointerType:id===1?'pen':'touch',
                pointerId:id,clientX:x,clientY:200,pressure:0.6,bubbles:true}));
        }
        skClear(); send('down',1,100); send('down',2,500); send('up',2,500); send('up',1,100);
        return [100,500].map(x=>c.getContext('2d').getImageData(x-8,143,16,16).data.some(v=>v));
    }""") == [True,False]
    ev("toggleSketch();applyLoadedFiles(['a','b'].map(n=>new File(['bad'],n+'.png',{type:'image/png'})))")
    t.wait_for_function('!imageLoading')
    assert ev("historyList.length===1 && !isRunning")
    ev(FIXTURE)
    ev("""CroquisStore.setJSON(CROQUIS_KEYS.CLASS,[{s:5,c:1},{b:1,s:5},{s:5,c:1}]);
          openClassPanel();startClassFromEditor()""")
    t.wait_for_function('isRunning && !pendingTimerStart')
    ev("expectedEndTime=Date.now()-100;handleVisibilityChange();handleVisibilityChange()")
    assert ev("classResting()")
    ev("skipClassRest()")
    t.wait_for_function('!pendingTimerStart')
    ev("expectedEndTime=Date.now()-100;handleVisibilityChange()")
    assert ev("!isRunning && !classResting()")
    print('Pen and touch, broken files, resume and class rest OK')
    assert ev("caches.has('another-app')")
    t.goto(url+'other.html')
    ctx.set_offline(True)
    t.goto(url)
    assert t.title()=='Croquis Timer' and ev('typeof toggleSketch')=='function'
    t.reload()
    t.wait_for_function('dbFavImages.length===1')
    assert not errors, errors
    print('Offline reload, cache isolation, favorites OK')
    ctx.close()

    for w,h in [(320,568),(375,667),(390,844),(667,375),(1536,864)]:
        c = browser.new_context(viewport={'width':w,'height':h},device_scale_factor=2,
                                is_mobile=True,has_touch=True)
        q = c.new_page()
        q.on('pageerror',lambda e: errors.append(str(e)))
        q.set_default_timeout(5000)
        q.goto(url)
        q.evaluate('toggleSketch()')
        q.tap('#sk-quick-btn')
        q.tap('#sk-quick-erase')
        q.locator('#sk-quick-size').press('End')
        assert q.input_value('#sketch-size') == '80'
        q.tap('#sk-quick-done')
        q.tap('#sketch-eraser-btn')
        assert q.input_value('#sketch-size') == '5'
        q.tap('#sketch-focus-btn')
        q.tap('#sk-focus-quick')
        q.tap('#sk-quick-erase')
        assert q.input_value('#sketch-size') == '80'
        q.tap('#sk-quick-colors button:nth-child(2)')
        assert q.input_value('#sketch-size') == '5'
        q.tap('#sk-quick-done')
        q.tap('#sketch-focus-exit')
        for button in ['je-sksave','je-sknextimage','je-skprevimage','je-togglesketch']:
            assert q.evaluate("""id=>{
                const b=document.getElementById(id),r=b.getBoundingClientRect();
                return r.x>=0 && r.right<=innerWidth &&
                    b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            }""",button), (w,button)
        q.locator('#je-sksave').tap()
        q.locator('#sk-download').wait_for(state='visible')
        q.keyboard.press('Escape')
        if w==1536:
            result=q.evaluate("""()=>{
                const c=document.querySelector('#sketch-canvas'),times=[];
                for(let i=0;i<100;i++) {
                    const send=type=>c.dispatchEvent(new PointerEvent('pointer'+type,{
                        pointerId:1,pointerType:'pen',clientX:100+i*10+(type==='down'?0:60),
                        clientY:300+i,pressure:0.7,bubbles:true}));
                    send('down'); send('move'); const s=performance.now(); send('up');
                    times.push(performance.now()-s);
                }
                times.sort((a,b)=>a-b);return [c.width,c.height,times[49],times[94]];
            }""")
            assert q.evaluate(INK)
            print('100 strokes: width, height, pointerup p50 and p95 (ms)',result)
        assert not errors, errors
        c.close()
    print('Mobile viewports and touch OK')


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1',0), LocalApp) as server, sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser = p.chromium.launch(channel='msedge',headless=True,chromium_sandbox=True,
            args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            url = 'http://127.0.0.1:'+str(server.server_port)+'/'
            check(browser, url)
            check_brushes(browser, url)
            check_update(browser, server, url)
        finally:
            browser.close()
            server.shutdown()
