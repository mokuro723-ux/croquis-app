/* ============================================================
   ★★★ 重要 ★★★
   index.html / style.css / js配下 などのファイルを変更したら、
   必ず下の CACHE_NAME の末尾の数字を 1 つ上げてください（例: v12 → v13）。
   ここを上げ忘れると、利用者の画面に更新が届かず、古いままになります。

   ＜ビルドツールなしで更新忘れを減らす案＞
   ・各ファイルの末尾に `?v=12` のようなクエリを付けてキャッシュキーにする運用
   ・将来ビルドを導入できるなら、ファイル内容のハッシュを自動でCACHE_NAMEに埋め込む
   （今は手動運用なので、上のコメントを目印にしてください）
   ============================================================ */
const CACHE_NAME = 'croquis-timer-v84';
const scope = self.registration.scope;
const cachePrefix = 'croquis:' + scope + ':';
const activeCache = cachePrefix + CACHE_NAME;

// アプリ本体（オフラインでも動かすために事前キャッシュするファイル）
// ※ sw.js 自身はここに入れない（Service Workerファイルの自己キャッシュはアンチパターン）
// ※ ナビゲーションの保存キーは './index.html' に一本化（'./' は重複なので入れない）
const STATIC_CACHE = [
    './index.html',
    './manifest.json',
    './icon.png',
    './style.css',
    './js/app-core.js',
    './js/app-state.js',
    './js/app-images.js',
    './js/app-manage.js',
    './js/app-timer.js',
    './js/stats.js',
    './js/linejudge.js',
    './js/sketch.js',
    './js/features.js',
    './js/warmup.js',
    './js/bindings.js'
];

// 練習中は旧版のままにし、すべてのタブを閉じてから新版へ切り替える。
const assets = new Set(STATIC_CACHE.map(path => new URL(path,scope).href));
const entry = new URL('./index.html',scope).href;
const mime = {js:/javascript|ecmascript/i,css:/text\/css/i,html:/text\/html/i,png:/image\/png/i,json:/json/i};

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const existed = await caches.has(activeCache);
        const cache = await caches.open(activeCache);
        const results = await Promise.allSettled(STATIC_CACHE.map(async path => {
            const url = new URL(path,scope).href;
            const response = await fetch(url,{cache:'no-cache'});
            const type = response.headers.get('Content-Type') || '';
            if (!response.ok || new URL(response.url).origin !== self.location.origin ||
                !mime[path.split('.').pop()].test(type)) throw new Error('配信ファイルを確認できません: ' + path);
            // cleanUrlsのリダイレクト応答は再構築。展開済みの本文に圧縮ヘッダーを付けない。
            const headers = new Headers(response.headers);
            for (const key of ['content-encoding','content-length','transfer-encoding']) headers.delete(key);
            await cache.put(url,new Response(await response.blob(),{headers}));
        }));
        // 全書き込みの終了後に、この更新で新規作成した不完全なキャッシュだけを破棄する。
        const failure = results.find(result => result.status === 'rejected');
        if (failure) {
            if (!existed) await caches.delete(activeCache);
            throw failure.reason;
        }
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const key of await caches.keys()) {
            if (key.startsWith(cachePrefix) && /^croquis-timer-v\d+$/.test(key.slice(cachePrefix.length)) &&
                key !== activeCache) await caches.delete(key);
        }
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    const nav = event.request.mode === 'navigate';
    if (nav) {
        url.search = ''; url.hash = '';
        if (url.href !== scope && url.href !== entry) return;
    } else if (!assets.has(url.href)) return;
    event.respondWith((async () => {
        const cache = await caches.open(activeCache);
        return await cache.match(nav ? entry : url.href) || fetch(event.request);
    })());
});
