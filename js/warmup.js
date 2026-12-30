// 観察ウォームアップ。400角の共通座標で見本・補助線・自分の線を対応させる。
// 教材はここで描くオリジナル図版のみ。写真や通常のスケッチに触れない。
const Warmup = (function(){
    'use strict';
    const el = id => document.getElementById('wu-' + id);
    const dialog = document.getElementById('warmup');
    const ref = el('ref'), guide = el('guide'), ink = el('ink');
    const dark = '#23303b', paperColor = '#fffdf6', mid = '#acb8bd', shade = '#52616d';
    const motifs = [
        {
            name: 'ポット', gapDot:[323,183], lightDot:[274,243], gapName: '持ち手の内側',
            points: [[41,148],[208,77],[272,303]],
            // 持ち手と胴の交点でそれぞれの曲線を切り出した輪郭。
            gap: 'M313.4 234.6 C314.7 209.8 305.8 183.6 285.1 163.3 C352.3 127.8 360.5 203.8 313.4 234.6Z',
            shadow: 'M242 137 C286 209 247 287 158 303 Q213 320 272 303 C332 269 331 169 242 137Z',
            paint(p, line, tone){
                p('M272 143 C389 69 396 260 298 266 L292 244 C364 225 361 116 277 168Z',mid);
                p('M148 211 C79 207 92 139 41 148 L29 160 C69 162 49 256 139 262Z');
                tone('M36 159 C76 157 70 239 128 233 L139 262 C49 256 69 162 36 159Z',mid);
                p('M29 160 Q32 146 55 147 Q54 156 29 160Z',dark);
                p('M144 297 L151 316 Q211 334 269 316 L276 297Z',mid);
                p('M160 139 C77 174 80 274 147 303 Q211 323 272 303 C332 269 331 169 242 137Z');
                tone(this.shadow,shade);
                line('M123 223 Q119 198 145 174 M156 286 Q191 300 218 293');
                p('M136 146 Q202 64 275 146 Q215 172 136 146Z');
                tone('M208 105 Q246 107 275 146 Q252 155 233 156 Q238 125 208 105Z',mid);
                p('M197 108 L191 90 Q190 77 208 77 Q225 77 223 91 L217 108 Q207 113 197 108Z',shade);
                line('M148 137 Q212 155 263 136 M200 85 L207 84');
            }
        },
        {
            name: '木の椅子', gapDot:[182,141], lightDot:[212,286], gapName: '背もたれの下の窓',
            points: [[89,43],[311,208],[203,365]],
            gap: 'M112 111 L244 88 L252 169 L122 196Z',
            shadow: 'M203 249 L311 208 L309 227 L298 231 L316 325 L299 330 L279 237 L223 258 L219 364 L203 365Z',
            paint(p,line,tone){
                p('M98 210 L113 206 L90 325 L75 326Z',mid);
                p('M255 168 L272 168 L268 287 L253 289Z',shade);
                p('M89 43 L106 40 L123 207 L105 215Z',mid);
                p('M239 24 L256 22 L269 177 L252 181Z',mid);
                p('M89 53 L256 28 L260 85 L94 114Z');
                line('M102 64 L244 42 M102 102 L247 77');
                p('M89 206 L105 208 L123 352 L106 348Z',mid);
                p('M89 206 L203 249 L203 266 L89 225Z',mid);
                p(this.shadow,shade);
                p('M89 203 L253 169 L311 208 L203 249Z');
                tone('M89 203 L253 169 L270 180 L132 219Z',mid);
                line('M118 202 L204 232 L289 205');
                p('M114 275 L203 301 L203 311 L115 286Z',mid);
            }
        },
        {
            name: 'はさみ', gapDot:[284,286], lightDot:[339,90], gapName: '下の指穴',
            points: [[50,58],[214,208],[318,328]],
            gap: 'M260 259 C232 282 286 344 313 306 C337 274 284 238 260 259Z',
            shadow: 'M212 184 L251 137 C241 94 309 46 348 82 C396 127 313 200 269 164 L227 201Z M278 139 C254 116 308 76 331 99 C355 125 301 163 278 139Z',
            paint(p,line,tone){
                p('M80 330 Q80 310 118 271 L192 187 L239 177 L231 208Z',mid);
                line('M89 319 L203 201');
                p(this.shadow,shade);
                p('M50 58 Q64 116 190 219 L229 216 L200 184Z',shade);
                p('M50 58 L221 186 L235 212 L210 220Z');
                p('M225 201 L274 231 C318 218 373 292 318 328 C263 363 197 287 234 250 L204 218Z',mid);
                p(this.gap);
                p('M198 205 A15 15 0 1 0 228 205 A15 15 0 1 0 198 205Z');
                line('M207 211 L219 199');
            }
        },
        {
            name: '水差し', gapDot:[273,152], lightDot:[246,282], gapName: '持ち手の内側',
            points: [[62,72],[332,181],[257,338]],
            gap: 'M241.7 122.9 C239.1 158.8 246.9 188.9 255.5 215.6 C332.4 175.7 317.6 74.6 241.7 122.9Z',
            shadow: 'M213 96 C195 190 263 228 194 348 Q231 349 257 338 C311 271 220 212 246 94Z',
            paint(p,line,tone){
                p('M218 100 C340 24 382 179 261 246 L246 220 C338 182 319 61 229 132Z',mid);
                p('M62 72 Q125 85 157 66 Q217 52 251 78 L246 94 C220 212 311 271 257 338 Q197 363 116 337 C65 280 157 190 102 106Z');
                tone(this.shadow,shade);
                p('M62 72 Q125 85 157 66 Q217 52 251 78 Q223 114 159 100 L102 88Z',mid);
                tone('M120 85 Q203 65 232 87 Q202 105 120 85Z',shade);
                line('M122 127 Q184 150 237 125 M124 144 Q184 165 235 142 M126 272 Q126 245 142 213 M130 321 Q161 335 202 331');
            }
        }
    ];

    const tasks = {
        vase: {name:'壺と顔', aim:'横顔の反対側を描く',
            draw:'左の横顔を額・鼻・口と呼びながらなぞり、右に鏡写しで描こう。迷ったら中央の空白の幅を見よう。',
            check:'青い線が左右対称の目安。左右の出っ張りの高さを一つ合わせよう。'},
        hand: {name:'手のしわ', aim:'自分の手を見てゆっくり描く',
            draw:'空いた手を軽く丸め、手のひらのしわを一つ選ぼう。描く手を見ず、しわの小さな枝分かれまでゆっくり追おう。',
            check:'手のひらと線を見比べ、細かな折れや枝分かれを一つ見つけよう。位置のずれは気にしなくて大丈夫。'},
        modified: {name:'修正輪郭', aim:'時々手元を見て位置を確かめる',
            draw:'外周の一区間をゆっくり描こう。曲がり角で手を止めて紙面を見て、次の線の出発点を確かめよう。',
            check:'カーブが直線に変わる位置を見比べ、一か所だけ描き直そう。'},
        angle: {name:'傾きと比率', aim:'3点を結んで長さを比べる',
            draw:'青い3点を写して三角形に。1辺ごとに見本に戻り、傾きと長さを比べよう。',
            check:'一番長い辺の傾きは同じ？　ずれた頂点を一つ直そう。'},
        gap: {name:'すき間', aim:'空いている形だけを描く',
            draw:'{gap}にある青い点が目印。白い空間だけを、角や曲がりごとに区切って囲もう。',
            check:'すき間の一番広いところは同じ高さ？　片側の線を直そう。'},
        whole: {name:'全体の形', aim:'外形から細部へ進む',
            draw:'上下左右の端を先に置き、短い線で外形をつなごう。余った時間で内側の線を一つ。',
            check:'高さに対して幅はどう？　外にはみ出した線か、足りない線を一つ直そう。'},
        blind: {name:'ブラインド輪郭', aim:'手元を見ずに輪郭を追う',
            draw:'手元を見ず、目と手を同じ速さで。外周の好きな場所から、ゆっくり一筆でたどろう。',
            check:'曲がり方を一つ拾えた？　形のずれは気にせず、見落とした変化を描き足そう。'},
        light: {name:'光と影', aim:'暗い面をひとかたまりで捉える',
            draw:'目を細め、青い点のある暗い面の境界を囲もう。斜線で影を入れよう。',
            check:'影の幅はどこで変わる？　明るい側との境を一か所直そう。'},
        invert: {name:'倒立模写', aim:'上下を逆にして線の向きを見る',
            draw:'逆さのまま、外形の折れやカーブを一区切りずつ写そう。最後に両方を正立に戻します。',
            check:'正立で見ると離れた端の位置は合っている？　一か所だけ直そう。'}
    };
    const plans = {basic:['angle','gap','whole'], full:['blind','angle','gap','light','whole'],
        observe:['vase','hand','modified']};
    let duration, auto, revealed, total, instruction;
    let plan, motif, sequence, index, reviewing, paper, paused, end, left, tickId, resumeMs;
    let strokes = [], active = null;
    const results = [];

    // 見本は通常表示、比較時は課題に対応する形だけを抽出する。
    function paint(canvas, task, answer = false){
        const model = motifs[motif], g = canvas.getContext('2d');
        const scale = canvas.width / 400;
        g.clearRect(0,0,canvas.width,canvas.height);
        g.save();
        g.scale(scale,scale);
        if (task === 'invert' && !reviewing) { g.translate(400,400); g.rotate(Math.PI); }
        g.lineCap = g.lineJoin = 'round';
        g.strokeStyle = dark;
        g.lineWidth = 3;
        const tone = (d,fill) => { g.fillStyle = fill; g.fill(new Path2D(d),'evenodd'); };
        const line = d => g.stroke(new Path2D(d));
        if (task === 'vase'){
            // 自作の横顔。中央の空間を見ながら反対側を描き足す。
            const profile = 'M86 46 C122 69 148 97 132 126 Q126 136 135 145 L166 182 Q170 190 142 193 L139 204 Q158 212 139 217 Q153 224 137 232 Q128 237 135 251 C147 279 106 265 97 278 Q74 315 113 354';
            line('M86 46 H314 M113 354 H287');
            line(profile);
            if (reviewing && (!answer || !guide.hidden)){
                g.translate(400,0); g.scale(-1,1); g.strokeStyle='#007694'; line(profile);
            }
            g.restore();
            return;
        }
        const shape = (d,fill=paperColor) => { tone(d,fill); line(d); };
        if (!answer || !['angle','gap','light'].includes(task)) model.paint(shape,line,tone);
        const blue = '#007694';
        g.strokeStyle = blue;
        if (task === 'angle'){
            const triangle = 'M' + model.points.join(' L') + 'Z';
            if (answer || reviewing) { g.setLineDash([7,6]); line(triangle); }
            for (const [x,y] of model.points){
                g.beginPath(); g.arc(x,y,7,0,Math.PI*2);
                g.fillStyle = blue; g.fill(); g.strokeStyle = 'white'; g.stroke();
            }
        } else if (task === 'gap' || task === 'light'){
            const d = task === 'gap' ? model.gap : model.shadow;
            if (answer || reviewing) shape(d,'#55d5ee99');
            else {
                const [x,y] = model[task + 'Dot'];
                g.beginPath(); g.arc(x,y,6,0,Math.PI*2);
                g.fillStyle = blue; g.fill(); g.strokeStyle = 'white'; g.stroke();
            }
        }
        g.restore();
    }

    function open(){
        closeBarPops();
        if (dialog.open) return;
        if (window.classResting?.()) { showToast('クラスの休憩後に開けます'); return; }
        resumeMs = isRunning ? (pendingTimerStart ? remaining*1000 : Math.max(1, expectedEndTime-Date.now())) : 0;
        if (isRunning) stopTimer();
        const prefs = CroquisStore.getJSON(CROQUIS_KEYS.WARMUP,{});
        plan = ['one','basic','full','observe'].includes(prefs.plan) ? prefs.plan : 'basic';
        el('duration').value = [50,120,300,600].includes(prefs.duration) ? prefs.duration : 0;
        el('auto').checked = prefs.auto === true;
        motif = Number.isInteger(prefs.next) && motifs[prefs.next] ? prefs.next : 0;
        el('single').value = Object.keys(tasks).includes(prefs.single) ? prefs.single : 'angle';
        el('paper').checked = prefs.paper === true;
        dialog.showModal();
        menu();
    }
    function menu(){
        results.length = 0;
        el('results').replaceChildren();
        el('title').textContent = '観察ウォームアップ';
        el('menu').hidden = false;
        el('done').hidden = true;
        preview();
        el('start').focus({preventScroll:true});
        dialog.scrollTop = 0;
    }
    function preview(){
        sequence = plan === 'one' ? [el('single').value] : plans[plan];
        el('single').hidden = plan !== 'one';
        for (const b of el('plans').children) b.setAttribute('aria-pressed', b.dataset.plan === plan);
        for (const b of el('motifs').children) b.setAttribute('aria-pressed', +b.dataset.id === motif);
        el('list').replaceChildren(...sequence.map(id=>{
            const li = document.createElement('li'), strong = document.createElement('strong');
            strong.textContent = tasks[id].name;
            li.append(strong, tasks[id].aim);
            return li;
        }));
        el('motifs').hidden = sequence.every(id=>['hand','vase'].includes(id));
        duration = Number(el('duration').value);
        auto = duration > 0 && el('auto').checked;
        el('auto-label').hidden = !duration;
        el('pace').textContent = !duration ? '「見比べる」を押すまで描けます。見直しも時間制限なし。' :
            auto ? '時間が来ると見直しに移り、10秒後に次へ進みます。' : '時間が来ると見直しに移ります。見直しは時間制限なし。';
        el('start').textContent = sequence.length === 1 ? tasks[sequence[0]].name+'を始める' : '練習を始める';
    }
    function chooseMotif(e){
        const b = e.target.closest('button');
        if (b) { motif = +b.dataset.id; preview(); }
    }
    function choosePlan(e){
        if (e.target.dataset.plan) { plan = e.target.dataset.plan; preview(); }
    }
    function start(){
        paper = el('paper').checked;
        CroquisStore.setJSON(CROQUIS_KEYS.WARMUP, {
            plan, paper, duration, auto, single:el('single').value, next:(motif+1)%motifs.length
        }, '観察ウォームアップ');
        index = 0;
        el('menu').hidden = true;
        el('pad').hidden = el('undo').hidden = el('compare').hidden = paper;
        dialog.classList.add('running');
        el('stage').classList.toggle('paper',paper);
        el('session').hidden = el('clock').hidden = false;
        paused = false;
        el('pause').textContent = '一時停止';
        el('pause').focus();
        acquireWakeLock();
        begin(false);
        tickId = setInterval(tick,100);
    }
    function begin(check){
        reviewing = check;
        const id = sequence[index], task = tasks[id];
        if (!check) strokes = [];
        const flipped = id === 'invert' && check;
        if (flipped) {
            // 見直しでは両方を正立に。ここから描き足す線も同じ座標系に揃える。
            for (const stroke of strokes) for (const p of stroke.points) {
                p.x = 400-p.x; p.y = 400-p.y;
            }
        }
        revealed = false;
        total = check ? (auto ? 10000 : 0) : duration*1000;
        left = total;
        el('progress').hidden = !total;
        el('extend').hidden = !total;
        const vase = id === 'vase', hand = id === 'hand';
        el('stage').classList.toggle('solo',hand || vase);
        el('stage').classList.toggle('hand',hand);
        el('stage').classList.toggle('vase',vase);
        ref.parentElement.hidden = hand || (vase && !paper);
        el('record').hidden = paper || check || !['blind','hand'].includes(id);
        end = performance.now()+left;
        dialog.classList.toggle('reviewing',check);
        el('title').textContent = (index+1)+' / '+sequence.length+'　'+task.name;
        instruction = check ? '見比べ　'+ (flipped && paper ? '紙を180°回そう。' : '')+task.check :
            (vase && paper ? '紙に左側と上下の横線を写そう。' : '') + task.draw.replace('{gap}',motifs[motif].gapName);
        el('instruction').textContent = instruction;
        el('next').textContent = !check ? '見比べる' : index+1 === sequence.length ? '仕上げる' : '次へ';
        el('compare').disabled = !check;
        el('compare').hidden = !check || paper || hand;
        setOverlay(check && !hand);
        el('hint').textContent = blind() ? '見比べると線が現れます' : vase ? '' : '見本と同じ位置・大きさで描く';
        ref.setAttribute('aria-label',motifs[motif].name+'のお手本');
        if (!hand) paint(ref,id);
        if (check && !hand && !vase) paint(guide,id,true);
        redraw();
        clock();
    }
    function clock(){
        const seconds = total ? Math.ceil(left/1000) : Math.floor(-left/1000);
        el('clock').textContent = (total ? '' : '経過 ')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
        el('progress').max = total || 1;
        el('progress').value = total-left;
    }
    function extend(){
        if (!total) return;
        total += 60000; left += 60000; end += 60000;
        clock();
    }
    function tick(){
        if (paused) return;
        left = total ? Math.max(0,end-performance.now()) : end-performance.now();
        clock();
        if (total && left === 0 && !active) { playSound(); next(); }
    }
    function next(){
        if (active || el('session').hidden) return;
        if (paused) pause();
        if (!reviewing) { begin(true); return; }
        if (!paper) collect();
        if (++index < sequence.length) begin(false);
        else finish();
    }
    function pause(){
        if (el('session').hidden) return;
        paused = !paused;
        if (paused){
            finishStroke();
            left = total ? Math.max(0,end-performance.now()) : end-performance.now();
            releaseWakeLock();
        } else {
            end = performance.now()+left;
            acquireWakeLock();
        }
        el('pause').textContent = paused ? '再開' : '一時停止';
        el('instruction').textContent = paused ? '一時停止中です。「再開」で描けます。' : instruction;
        dialog.classList.toggle('paused',paused);
        clock();
    }
    document.addEventListener('visibilitychange',()=>{
        if (document.hidden && !paused && !el('session').hidden) pause();
    });
    function setOverlay(on){
        guide.hidden = !on;
        if (sequence[index] === 'vase'){
            paint(guide,'vase',true);
            guide.hidden = false;
        }
        el('compare').setAttribute('aria-pressed',on);
    }
    function compare(){ if (reviewing) setOverlay(el('compare').getAttribute('aria-pressed') !== 'true'); }

    // 手元を見ない課題も線は記録し、見比べに移るまで表示を待つ。
    const ctx = ink.getContext('2d');
    ctx.scale(ink.width/400,ink.height/400);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = 2.1;
    function blind(){ return !reviewing && !revealed && ['blind','hand'].includes(sequence[index]); }
    function count(){
        el('count').textContent = (active ? '記録中' : strokes.length+'本記録') + (blind() ? '・線は非表示' : '・表示中');
        el('reveal').textContent = blind() ? '線を表示' : '線を隠す';
    }
    function reveal(){
        if (active) return;
        revealed = !revealed;
        redraw();
    }
    function drawStroke(stroke,from=0){
        const points = stroke.points;
        ctx.strokeStyle = stroke.color;
        ctx.beginPath();
        ctx.moveTo(points[from].x,points[from].y);
        if (points.length === 1) ctx.lineTo(points[0].x+.01,points[0].y);
        for (let i=from+1;i<points.length;i++) ctx.lineTo(points[i].x,points[i].y);
        ctx.stroke();
    }
    function redraw(){
        count();
        ctx.clearRect(0,0,400,400);
        if (!blind()) strokes.forEach(s=>drawStroke(s));
        el('hint').hidden = reviewing || strokes.length > 0 || revealed;
        el('undo').disabled = !strokes.length;
    }
    function point(e){
        const r = ink.getBoundingClientRect();
        return {x:400*(e.clientX-r.left)/r.width, y:400*(e.clientY-r.top)/r.height};
    }
    ink.addEventListener('pointerdown',e=>{
        if (active || !e.isPrimary || e.button !== 0 || paused) return;
        ink.setPointerCapture(e.pointerId);
        active = {id:e.pointerId, points:[point(e)],color:reviewing ? '#c53323' : dark};
        count();
        el('hint').hidden = true;
        if (!blind()) drawStroke(active);
    });
    ink.addEventListener('pointermove',e=>{
        if (active?.id !== e.pointerId) return;
        const from = active.points.length-1;
        const batch = e.getCoalescedEvents?.();
        for (const event of batch?.length ? batch : [e]) active.points.push(point(event));
        if (!blind()) drawStroke(active,from);
    });
    function finishStroke(e){
        if (!active || (e && active.id !== e.pointerId)) return;
        // 短い払いで移動イベントが省かれても、点だけで終わらないようにする。
        if (e?.type === 'pointerup'){
            const last = active.points.length-1;
            const p = point(e), q = active.points[last];
            if (p.x !== q.x || p.y !== q.y){
                active.points.push(p);
                if (!blind()) drawStroke(active,last);
            }
        }
        strokes.push(active);
        active = null;
        count();
        el('undo').disabled = false;
    }
    ink.addEventListener('pointerup',finishStroke);
    ink.addEventListener('lostpointercapture',finishStroke);
    // OSのジェスチャー等で中断されても、取得済みの点までは残す。
    ink.addEventListener('pointercancel',finishStroke);
    function undo(){
        if (!active && strokes.length) { strokes.pop(); redraw(); }
    }
    function key(e){
        e.stopPropagation();
        if (el('session').hidden) return;
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); }
        if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) pause(); }
    }

    // 各課題の見本・描線を対にして残す。比較用の半透明ガイドは書き出さない。
    function collect(){
        const canvas = document.createElement('canvas');
        canvas.width = 1440; canvas.height = 780;
        const g = canvas.getContext('2d');
        g.fillStyle = paperColor;
        g.fillRect(0,0,1440,780);
        g.fillStyle = dark;
        g.font = 'bold 32px sans-serif';
        g.fillText((index+1)+'  '+tasks[sequence[index]].name,36,55);
        const id = sequence[index];
        if (id !== 'hand'){
            g.drawImage(ref,0,60,720,720);
            g.fillStyle = '#d9dedf';
            g.fillRect(719,60,2,700);
        }
        if (id === 'vase'){
            setOverlay(false);
            g.drawImage(guide,720,60,720,720);
        }
        g.drawImage(ink,id === 'hand' ? 360 : 720,60,720,720);
        results.push(canvas);
    }
    function stop(){
        clearInterval(tickId);
        if (!el('session').hidden) releaseWakeLock();
        dialog.classList.remove('running','reviewing','paused');
        el('session').hidden = el('clock').hidden = true;
        active = null;
        strokes = [];
    }
    function finish(){
        stop();
        el('title').textContent = 'ウォームアップ完了';
        el('done').hidden = false;
        el('transfer').textContent = '次のクロッキーでは、'+({
            angle:'肩と腰の傾きを、一本ごとに見本に戻って確かめよう。',
            hand:'手のひらのしわと同じように、服の折れ目を一つ追おう。',
            modified:'ひじでいったん止まり、手首への線の出発点を見直そう。',
            vase:'胴の左右の輪郭を同じ高さで比べてみよう。',
            gap:'腕と胴の間のすき間を、ひとつの形として見よう。',
            whole:'上下左右の端を置いてから、腕と胴の間のすき間を見よう。',
            blind:'輪郭が曲がるところで手を止め、次の線を目で追おう。',
            light:'一番大きな影の境界を探そう。',
            invert:'正立のまま、頭と両足の位置関係を先に見よう。'
        })[sequence[sequence.length-1]];
        el('results').replaceChildren(...results);
        el('save').hidden = el('save-note').hidden = paper;
        el('return').textContent = document.getElementById('sketch-overlay').classList.contains('open') ?
            '描画に戻る' : resumeMs ? 'クロッキーを再開' : 'クロッキーに戻る';
        el('return').focus({preventScroll:true});
        dialog.scrollTop = 0;
    }
    function save(){
        if (!results.length) return;
        const page = document.createElement('canvas');
        page.width = results[0].width;
        page.height = results.length*results[0].height;
        const g = page.getContext('2d');
        results.forEach((c,i)=>g.drawImage(c,0,i*c.height));
        const link = document.createElement('a');
        link.download = '観察練習_'+motifs[motif].name+'_'+Date.now()+'.png';
        link.href = page.toDataURL('image/png');
        link.click();
    }
    function again(){ motif = (motif+1)%motifs.length; menu(); }
    function retry(){ menu(); start(); }
    function close(e){
        e.preventDefault();
        if (!el('session').hidden && !paper && (active || strokes.length || results.length)){
            if (!paused) pause();
            if (!confirm('ウォームアップの線を破棄して戻りますか？')) return;
        }
        stop();
        results.length = 0;
        el('results').replaceChildren();
        dialog.close();
        if (resumeMs && images.length && !isRunning) startTimer(resumeMs);
        resumeMs = 0;
    }
    Object.entries(tasks).forEach(([id,t])=>el('single').add(new Option(t.name,id)));
    motifs.forEach((m,i)=>{
        const b = document.createElement('button'), c = document.createElement('canvas');
        b.dataset.id = i;
        c.width = c.height = 280;
        motif = i;
        paint(c);
        b.append(c,m.name);
        el('motifs').append(b);
    });
    return {open,chooseMotif,choosePlan,preview,start,next,pause,undo,compare,key,save,again,retry,close,extend,reveal};
})();
