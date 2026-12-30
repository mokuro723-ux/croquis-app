        // ── 画像・履歴 ──────────────────────────────────────────
        let sourceImages = [];
        let dbFavImages  = [];
        let images       = [];
        let currentIndex = 0;
        let isFavMode    = false;
        let originalOrder = [];
        let historyList  = [];
        let historyPos   = -1;
        let historyUrls  = [];
        let lastShownIndex = -1;
        let plannedNextIndex = -1; // シャッフル時の「次に出す画像」を1つ先に決めておく（プリロードと一致させて高速化）

        // ── タイマー状態 ─────────────────────────────────────────
        let timerSeconds    = 30;
        let remaining       = 30;
        let isRunning       = false;
        let expectedEndTime = 0;

        // ── ビュー設定（トグルフラグ）───────────────────────────
        let settings = { flipH: false, flipV: false, shuffle: true, grid: false, mono: false, bw: false };
        let randomFlipEnabled = false;
        let isMuted       = false;
        let bgMode        = 0;
        let isImageHidden = false;

        // ── ハードモード ─────────────────────────────────────────
        let hmActive = false;
        let hmPhase  = 0;
        const hmPhases = {
            1: { t: "①暗記",   s: 120,  h: false },
            2: { t: "②記憶描写", s: 300,  h: true  },
            3: { t: "③模写",   s: 900,  h: false },
            4: { t: "④実践",   s: 900,  h: true  },
        };

        // ── 画像読み込み・プリロード ──────────────────────────────
        let currentImageUrl  = null;
        let imageLoadToken   = 0;
        let preloadUrl       = null;
        let preloadName      = '';
        let preloadedImage   = null;
        let preloadUrl2      = null;
        let preloadName2     = '';
        let preloadedImage2  = null;

        // ── アニメーション・レンダリング ──────────────────────────
        let animationFrameId   = null;
        let lastPipUpdateTime  = 0;
        let timerTickId        = null;
        let filterFrameQueued  = false;

        // ── DOM差分キャッシュ（不要な再描画を防ぐ） ───────────────
        let lastTimerText      = '';
        let lastProgressWidth  = '';
        let lastProgressColor  = '';
        let lastTimerUrgency   = '';   // タイマー文字の色段階（'' / 'warn' / 'urgent'）
        let lastImageTransform = '';
        let lastImageFilter    = '';
        let lastImageOpacity   = '';
        let lastGridDisplay    = '';

        // ── 履歴パネル ───────────────────────────────────────────
        let historyRenderToken    = 0;
        let historyVirtualCleanup = null;
        let isHistoryPanelOpen    = false;
        let renderHistoryRafId    = null;

        // ── フォーカス・目隠し ────────────────────────────────────
        let isEyeHideEnabled = false;
        let eyeHideTimeout   = null;
        let focusIdleTimer   = null;
        let isFocusDimmed    = false;

        // ── フィルター表示フラグ ──────────────────────────────────
        let showFavsOnly   = false;
        let showHiddenOnly = false;

        let skipList = CroquisStore.getJSON(CROQUIS_KEYS.SKIPS, []);
        let skipNameSet = new Set(skipList);
        const settingsKey = CROQUIS_KEYS.SETTINGS;
        let favNameSet = new Set();
        
        let pipVideo, pipCanvas, pipCtx, isPiP = false, pipInitialized = false;
        let documentPipWindow = null; // Document PiP用の変数
        let pipRenderStamp = '';
        let pipFlashStartTime = 0; // Video PiP用フラッシュタイムスタンプ

        let db; const dbName = "CroquisAppDB", storeName = "favorites";
        const hasMediaSession = 'mediaSession' in navigator;
        const bgColors = ['#1e1e1e', '#000', '#fff'];

        // SVGアイコンの定義
        const iconPlaySVG = `<svg viewBox="0 0 24 24" class="svg-icon"><path d="M8 5v14l11-7z"/></svg>`;
        const iconPauseSVG = `<svg viewBox="0 0 24 24" class="svg-icon"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`;
        const iconPrevSVG = `<svg viewBox="0 0 24 24" class="svg-icon"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>`;
        const iconNextSVG = `<svg viewBox="0 0 24 24" class="svg-icon"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>`;
        const iconVolSVG = `<svg viewBox="0 0 24 24" class="svg-icon"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`;
        const iconMuteSVG = `<svg viewBox="0 0 24 24" class="svg-icon"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>`;

        const ui = {
            // ── コア要素 ──────────────────────────────────────────
            img:              document.getElementById('main-image'),
            timer:            document.getElementById('timer-label'),
            prog:             document.getElementById('progress-bar'),
            playBtn:          document.getElementById('play-btn'),
            grid:             document.getElementById('grid-overlay'),
            sound:            document.getElementById('sound-player'),
            phase:            document.getElementById('phase-label'),
            hmBtn:            document.getElementById('hm-btn'),
            btnHmShow:        document.getElementById('btn-hm-show'),
            btnHmHide:        document.getElementById('btn-hm-hide'),
            muteBtn:          document.getElementById('mute-btn'),
            pipBtn:           document.getElementById('pip-btn'),
            favIcon:          document.getElementById('fav-icon-large'),
            managePopup:      document.getElementById('manage-popup'),
            eyeBtn:           document.getElementById('eye-btn'),
            hmMini:           document.getElementById('hm-step-mini'),
            historyPanel:     document.getElementById('history-panel'),
            historyContent:   document.getElementById('history-content'),
            historyFilterBtn: document.getElementById('history-filter-btn'),
            imageCounter:     document.getElementById('image-counter'),
            timeSelect:       document.getElementById('time-select'),
            bottomPanel:      document.getElementById('bottom-panel'),
            // ── 設定パネル要素 ────────────────────────────────────
            bwBtn:            document.getElementById('bw-btn'),
            bwBarWrap:        document.getElementById('bw-bar-wrap'),
            breakToggle:      document.getElementById('break-reminder-toggle'),
            eyeHideSel:       document.getElementById('eye-hide-delay-select'),
            focusIdleSel:     document.getElementById('focus-idle-delay-select'),
            breakIntSel:      document.getElementById('break-interval-select'),
            breakDurSel:      document.getElementById('break-duration-select'),
            flashSel:         document.getElementById('flash-intensity-select'),
            progSel:          document.getElementById('progress-size-select'),
            soundVolSel:      document.getElementById('sound-volume-select'),
            bwBarSlider:      document.getElementById('bw-bar-slider'),
            bwBarVal:         document.getElementById('bw-bar-val'),
            settingsPanel:    document.getElementById('settings-panel'),
            settingsOverlay:  document.getElementById('settings-overlay'),
            // ── 操作ボタン ────────────────────────────────────────
            rfBtn:            document.getElementById('randomFlip-btn'),
            flipHBtn:         document.getElementById('flipH-btn'),
            flipVBtn:         document.getElementById('flipV-btn'),
            shuffleBtn:       document.getElementById('shuffle-btn'),
            gridBtn:          document.getElementById('grid-btn'),
            monoBtn:          document.getElementById('mono-btn'),
            prevBtn:          document.getElementById('prev-btn'),
            nextBtn:          document.getElementById('next-btn'),
            folderInput:      document.getElementById('folder-input'),
            fileInput:        document.getElementById('file-input'),
            // ── 休憩・オーバーレイ ────────────────────────────────
            breakOverlay:     document.getElementById('break-overlay'),
            breakCorner:      document.getElementById('break-corner'),
            breakCountdown:   document.getElementById('break-countdown'),
            breakCornerCount: document.getElementById('break-corner-count'),
            // ── レイアウト要素 ────────────────────────────────────
            imgContainer:     document.getElementById('image-container'),
            canvasArea:       document.getElementById('canvas-area'),
            // ── 複数選択 ─────────────────────────────────────────
            msOverlay:        document.getElementById('multiselect-overlay'),
            msGrid:           document.getElementById('multiselect-grid'),
            msCount:          document.getElementById('multiselect-count'),
            // ── グリッド設定 ──────────────────────────────────────
            gridColorSel:     document.getElementById('grid-color-select'),
            gridOpacitySl:    document.getElementById('grid-opacity-slider'),
            gridOpacityVal:   document.getElementById('grid-opacity-val'),
        };
        // ── ユーティリティ ────────────────────────────────────────
        /**
         * デバウンス：連続呼び出し時は最後の呼び出しから delay ms 後に fn を実行する。
         * @param {Function} fn
         * @param {number} delay  ミリ秒
         * @returns {Function}    デバウンス済み関数
         */
        function debounce(fn, delay) {
            let timer = null;
            return function() {
                clearTimeout(timer);
                const ctx  = this;
                const args = arguments;
                timer = setTimeout(function() { timer = null; fn.apply(ctx, args); }, delay);
            };
        }

        // settings.key → button要素 のマッピング（toggle()で使用）
        const uiBtnMap = {
            shuffle: ui.shuffleBtn,
            flipH:   ui.flipHBtn,
            flipV:   ui.flipVBtn,
            grid:    ui.gridBtn,
            mono:    ui.monoBtn,
        };
        /**
         * 要素の active クラスを真偽値で一括制御する
         * @param {Element|null} el
         * @param {boolean} on
         */
        function setActive(el, on) {
            if (!el) return;
            if (on) el.classList.add('active');
            else    el.classList.remove('active');
        }

        /**
         * 要素の display を切り替える
         * @param {Element|null} el
         * @param {boolean} visible
         * @param {string} [displayValue='block']
         */
        function setVisible(el, visible, displayValue) {
            if (!el) return;
            el.style.display = visible ? (displayValue || 'block') : 'none';
        }

        /** ランダム反転 ON 時に個別反転ボタンを無効化する */
        function setFlipDisabled(disabled) {
            ui.flipHBtn.classList.toggle('flip-disabled', disabled);
            ui.flipVBtn.classList.toggle('flip-disabled', disabled);
        }

        function updateHmMini() {
            if (!hmActive) { ui.hmMini.textContent = ''; return; }
            const active = hmPhase || 1;
            const parts = ['①','②','③','④'].map(function(mark, idx) {
                const n = idx + 1;
                return n === active ? '[' + mark + ']' : mark;
            });
            ui.hmMini.textContent = parts.join('');
        }

        function initDB() {
            return new Promise((resolve) => {
                let request;
                try { request = indexedDB.open(dbName, 1); }
                catch (err) { showToast('端末の保存機能を利用できません'); resolve(); return; }
                request.onupgradeneeded = function(e) { e.target.result.createObjectStore(storeName, { keyPath: "name" }); };
                request.onsuccess = function(e) { db = e.target.result; resolve(); };
                request.onerror = function() { showToast('お気に入りの保存先を開けませんでした'); resolve(); };
            });
        }
        // DBのキー列は旧版と共通。既存行は書き換えず、表示名と保存キーを分離する。
        const imageIds = new WeakMap();
        function imageKey(item) { return item && (imageIds.get(item) || item.id || item.name); }
        async function identifyImage(item) {
            if (imageIds.has(item) || item.id) return;
            const web = typeof item.data === 'string';
            if (!globalThis.crypto?.subtle) {
                // 非HTTPSでのローカル確認用。お気に入りの上書きはDBのaddでも防ぐ。
                imageIds.set(item, web ? 'url/' + item.data : ['file',item.name,item.size,item.lastModified,item.webkitRelativePath].join('/'));
                return;
            }
            const bytes = web ? new TextEncoder().encode(item.data) : await item.arrayBuffer();
            const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
            imageIds.set(item, (web ? 'url/' : 'file/') + Array.from(hash, n => n.toString(16).padStart(2,'0')).join(''));
        }
        // 旧タグ・非表示は同名候補が複数なら自動で割り当てない。
        function matchImageKey(set, item) {
            const key = imageKey(item);
            if (set.has(key)) return key;
            if (!item || !set.has(item.name)) return null;
            return sourceImages.some(x => x.name === item.name && imageKey(x) !== key) ? null : item.name;
        }
        function writeFavorites(change) {
            return new Promise((resolve, reject) => {
                if (!db) { reject(new Error('保存先を開けません')); return; }
                const tx = db.transaction(storeName, 'readwrite');
                tx.oncomplete = () => resolve();
                tx.onabort = () => reject(tx.error || new Error('保存中断'));
                try { change(tx.objectStore(storeName)); }
                catch (err) { tx.abort(); reject(err); }
            });
        }
        let favoriteBusy = false, favoritesLoaded = false;
        async function changeFavorites(items, remove) {
            if (!favoritesLoaded) { showToast('お気に入りの読み込み中です'); return false; }
            if (favoriteBusy) { showToast('お気に入りを更新中です'); return false; }
            favoriteBusy = true;
            try {
                const unique = new Map();
                for (const item of items) {
                    await identifyImage(item);
                    unique.set(imageKey(item), item);
                }
                const changed = [];
                for (const [key,item] of unique) {
                    const saved = dbFavImages.includes(item) ? item : dbFavImages.find(f => imageKey(f) === key);
                    if (remove) {
                        if (saved) changed.push(saved);
                    } else if (!saved) {
                        let blob = item;
                        if (item.data) {
                            const response = await fetchWithLimit(item.data);
                            blob = await response.blob();
                        }
                        if (!(blob instanceof Blob) || !blob.size) throw new Error('画像が空です');
                        const temp = URL.createObjectURL(blob);
                        try {
                            const check = new Image();
                            check.src = temp;
                            await check.decode();
                        } finally { URL.revokeObjectURL(temp); }
                        changed.push({ name:key, displayName:item.name, data:blob, timestamp:Date.now() });
                    }
                }
                if (!changed.length) return true;
                await writeFavorites(store => {
                    for (const row of changed) {
                        if (remove) store.delete(row.dbKey);
                        else store.add(row);
                    }
                });
                const current = images[currentIndex];
                if (remove) {
                    // 削除済みBlobのURLが先読み枠に残ると同一内容のローカル画像が開けなくなる。
                    clearPreloadUrl();
                    const removed = new Set(changed);
                    dbFavImages = dbFavImages.filter(f => !removed.has(f));
                    for (const f of changed) if (f.data.startsWith('blob:')) URL.revokeObjectURL(f.data);
                } else {
                    for (const row of changed) dbFavImages.push(favoriteView(row));
                }
                rebuildFavNameSet();
                if (isFavMode) {
                    isFavMode = dbFavImages.length > 0;
                    images = isFavMode ? dbFavImages : sourceImages;
                    if (!isFavMode) {
                        showFavsOnly = showHiddenOnly = false;
                        ui.historyFilterBtn.textContent = '全て (履歴)';
                    }
                    clearPreloadUrl();
                    const index = images.indexOf(current);
                    currentIndex = index >= 0 ? index : Math.max(0,Math.min(currentIndex,images.length-1));
                    historyList = images.length ? [currentIndex] : [];
                    historyPos = historyList.length - 1;
                    if (!images.length) stopTimer();
                    loadImage();
                }
                setVisible(ui.favIcon, favNameSet.has(imageKey(images[currentIndex])));
                updateImageCounter();
                if (isHistoryPanelOpen) renderHistoryThumbs();
                return true;
            } catch (error) {
                console.warn('croquis: お気に入り更新失敗',error);
                alert('お気に入りを更新できませんでした。画像形式・保存容量・通信を確認し、再度お試しください。');
                return false;
            } finally { favoriteBusy = false; }
        }
        function favoriteView(row) {
            return { name:row.displayName || row.name, dbKey:row.name, id:row.name,
                data:row.data instanceof Blob ? URL.createObjectURL(row.data) : row.data };
        }
        function getAllFavsFromDB() {
            return new Promise((resolve) => {
                if (!db) { resolve([]); return; }
                let request;
                try { request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll(); }
                catch (err) { showToast('お気に入りを読み込めませんでした'); resolve([]); return; }
                request.onsuccess = async function() {
                    const rows = request.result || [];
                    const views = rows.map(favoriteView);
                    // 旧Blobも内容で照合。削除時は元のキーを使用する。
                    for (let i=0; i<rows.length; i++) {
                        const row = rows[i];
                        if (row.displayName || !(row.data instanceof Blob)) continue;
                        try { await identifyImage(row.data); views[i].id = imageKey(row.data); }
                        catch (err) { console.warn('旧画像の識別を保留',err); }
                    }
                    resolve(views);
                };
                request.onerror = function() { showToast('お気に入りを読み込めませんでした'); resolve([]); };
            });
        }
        /** skipList を debounce 付きで localStorage に保存する */
        let skipDirty = false;
        const deferSkipList = debounce(flushSkipList, TIMING.SAVE_DEBOUNCE_MS);
        function saveSkipList() { skipDirty = true; deferSkipList(); }
        /** skipList を localStorage に即時保存（beforeunload用） */
        function flushSkipList() {
            skipDirty = false;
            CroquisStore.setJSON(CROQUIS_KEYS.SKIPS, skipList, 'skip一覧');
        }

        // お気に入りの「永続 blob: URL」集合。プリロード等の自動revokeから守るために使う。
        let favUrlSet = new Set();
        function rebuildFavNameSet() {
            favNameSet = new Set(dbFavImages.map(function(f){ return imageKey(f); }));
            favUrlSet  = new Set(dbFavImages.map(function(f){ return f.data; })
                .filter(function(d){ return typeof d === 'string' && d.indexOf('blob:') === 0; }));
        }
        // blob: URL を安全にrevoke（お気に入りの永続URLは消さない）
        function revokeIfOwned(u) {
            if (u && typeof u === 'string' && u.indexOf('blob:') === 0 && !favUrlSet.has(u)) URL.revokeObjectURL(u);
        }
        function rebuildSkipNameSet() { skipNameSet = new Set(skipList); }
        function hasUnskippedInCurrentPool() {
            if (isFavMode) return true;
            if (!images || images.length === 0) return false;
            return images.some(item => !matchImageKey(skipNameSet,item));
        }

        function isIOSDevice() {
            return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
        }
        function checkDevice() {
            if (isIOSDevice()) setVisible(ui.pipBtn, false);
        }
        function syncAppHeight() {
            const vv = window.visualViewport;
            const innerH = window.innerHeight || 0;
            const vvH = vv ? vv.height : 0;
            const h = (vvH > 0) ? Math.min(innerH || vvH, vvH) : innerH;
            if (!h) return;
            document.documentElement.style.setProperty('--app-height', h + 'px');

            const isStandalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
            const isIOS = isIOSDevice();
            let safe = 0;
            if (isStandalone && isIOS && innerH > 0 && vvH > 0) {
                safe = Math.max(0, Math.round(innerH - vvH));
                if (safe > TIMING.SAFE_INSET_MAX_PX) safe = 0;
            }
            document.documentElement.style.setProperty('--bottom-safe', safe + 'px');
        }

        function flushUiSettings() {
            const payload = {
                settings: settings,
                bgMode: bgMode,
                isMuted: isMuted,
                isEyeHideEnabled: isEyeHideEnabled,
                randomFlipEnabled: randomFlipEnabled,
                breakReminderEnabled: breakReminderEnabled,
                eyeHideDelay: eyeHideDelay,
                focusIdleDelay: focusIdleDelay,
                breakIntervalMin: breakIntervalMin,
                breakDurationSec: breakDurationSec,
                flashIntensity: flashIntensity,
                progressBarSize: progressBarSize,
                soundVolume: soundVolume,
                bwContrast: bwContrast,
                gridColor: gridColor,
                gridOpacity: gridOpacity
            };
            CroquisStore.setJSON(settingsKey, payload, '設定');
        }
        /** 設定を debounce 付きで localStorage に保存する */
        const saveUiSettings = debounce(flushUiSettings, TIMING.SAVE_DEBOUNCE_MS);

        function loadUiSettings() {
            try {
                const raw = CroquisStore.getRaw(settingsKey);
                if (!raw) return;
                const saved = JSON.parse(raw);
                if (saved && saved.settings) {
                    settings.flipH = !!saved.settings.flipH;
                    settings.flipV = !!saved.settings.flipV;
                    settings.shuffle = saved.settings.shuffle !== false;
                    settings.grid = !!saved.settings.grid;
                    settings.mono = !!saved.settings.mono;
                    settings.bw = !!saved.settings.bw;
                }
                if (saved && typeof saved.bgMode === 'number') bgMode = Math.max(0, Math.min(2, saved.bgMode));
                if (saved && typeof saved.isEyeHideEnabled === 'boolean') isEyeHideEnabled = saved.isEyeHideEnabled;
                if (saved && typeof saved.randomFlipEnabled === 'boolean') randomFlipEnabled = saved.randomFlipEnabled;
                if (saved && typeof saved.breakReminderEnabled === 'boolean') {
                    breakReminderEnabled = saved.breakReminderEnabled;
                }
                if (saved && typeof saved.eyeHideDelay === 'number') eyeHideDelay = saved.eyeHideDelay;
                if (saved && typeof saved.focusIdleDelay === 'number') focusIdleDelay = saved.focusIdleDelay;
                if (saved && typeof saved.breakIntervalMin === 'number') breakIntervalMin = saved.breakIntervalMin;
                if (saved && typeof saved.breakDurationSec === 'number') breakDurationSec = saved.breakDurationSec;
                if (saved && typeof saved.bwContrast === 'number')
                    bwContrast = Math.max(TIMING.BW_CONTRAST_MIN, Math.min(TIMING.BW_CONTRAST_MAX, saved.bwContrast));
                if (saved && typeof saved.flashIntensity === 'number') flashIntensity = saved.flashIntensity;
                if (saved && typeof saved.progressBarSize === 'number') progressBarSize = saved.progressBarSize;
                if (saved && typeof saved.soundVolume === 'number') {
                    soundVolume = Math.max(0, Math.min(TIMING.VOLUME_MAX, saved.soundVolume));
                    isMuted = (soundVolume === 0);
                } else if (saved && typeof saved.isMuted === 'boolean') {
                    // 旧データ互換: isMutedだけ保存されていた場合
                    isMuted = saved.isMuted;
                    soundVolume = isMuted ? 0 : 2;
                }
                if (saved && typeof saved.gridColor === 'string'
                    && ['gray','white','black','red','green','blue','yellow'].includes(saved.gridColor)) gridColor = saved.gridColor;
                if (saved && typeof saved.gridOpacity === 'number')
                    gridOpacity = Math.max(1, Math.min(10, saved.gridOpacity));
            } catch (e) { console.warn('croquis: 設定の読み込みに失敗', e); }
        }

        function reflectUiSettings() {
            ['shuffle', 'flipH', 'flipV', 'grid', 'mono'].forEach(function(k) {
                setActive(uiBtnMap[k], !!settings[k]);
            });
            if (settings.bw) {
                setActive(ui.bwBtn, true);
                if (ui.bwBarWrap) ui.bwBarWrap.classList.toggle('visible', true);
            }
            if (ui.breakToggle) ui.breakToggle.checked = breakReminderEnabled;
            if (ui.eyeHideSel) ui.eyeHideSel.value = eyeHideDelay;
            if (ui.focusIdleSel) ui.focusIdleSel.value = focusIdleDelay;
            if (ui.breakIntSel) ui.breakIntSel.value = breakIntervalMin;
            if (ui.breakDurSel) ui.breakDurSel.value = breakDurationSec;
            if (ui.flashSel) ui.flashSel.value = flashIntensity;
            if (ui.progSel) { ui.progSel.value = progressBarSize; onProgressSizeChange(progressBarSize); }
            if (ui.soundVolSel) ui.soundVolSel.value = soundVolume;
            if (ui.bwBarSlider) ui.bwBarSlider.value = bwContrast;
            if (ui.bwBarVal) ui.bwBarVal.textContent = bwContrast;
            if (ui.gridColorSel) ui.gridColorSel.value = gridColor;
            if (ui.gridOpacitySl) ui.gridOpacitySl.value = gridOpacity;
            if (ui.gridOpacityVal) ui.gridOpacityVal.textContent = gridOpacity;
            applyGridStyle();
            setActive(ui.eyeBtn, !!isEyeHideEnabled);
            if (ui.rfBtn) {
                setActive(ui.rfBtn, randomFlipEnabled);
                setFlipDisabled(randomFlipEnabled);
            }
            ui.muteBtn.innerHTML = isMuted ? iconMuteSVG : iconVolSVG;
            document.documentElement.style.setProperty('--bg-color', bgColors[bgMode]);
        }

        window.onload = async function() {
            loadUiSettings();
            checkDevice();
            await initDB();
            dbFavImages = await getAllFavsFromDB();
            rebuildFavNameSet();
            favoritesLoaded = true;
            setVisible(ui.favIcon, favNameSet.has(imageKey(images[currentIndex])));
            initMediaSession();
            reflectUiSettings();
            updateImageCounter();   // 起動直後：画像0枚なら空状態の入口を出す
            syncAppHeight();
            document.addEventListener('visibilitychange', handleVisibilityChange);
            window.addEventListener('resize', syncAppHeight, { passive: true });
            window.addEventListener('orientationchange', function() {
                syncAppHeight();
                setTimeout(syncAppHeight, TIMING.RESIZE_DEBOUNCE_MS);
                setTimeout(syncAppHeight, TIMING.ORIENTATION_DELAY_MS);
            }, { passive: true });
            if (window.visualViewport) {
                window.visualViewport.addEventListener('resize', syncAppHeight, { passive: true });
            }
            armFocusIdleTimer();
        };

        function handleVisibilityChange() {
            if (document.hidden) {
                if (skipDirty) flushSkipList();
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
                // PiP中でない場合はtimerTickLoopも停止して電力消費を抑える
                if (!isPiP && timerTickId) {
                    clearTimeout(timerTickId); timerTickId = null;
                }
            } else {
                if (isRunning && !pendingTimerStart && !window.classResting?.()) {
                    clearTimeout(timerTickId);
                    timerTickId = null;
                    cancelAnimationFrame(animationFrameId);
                    animationFrameId = null;
                    // 通常満了と同じ経路で統計・クラス進行を一度だけ処理する。
                    timerTickLoop();
                    if (isRunning && !pendingTimerStart && !window.classResting?.() && !animationFrameId)
                        animationFrameId = requestAnimationFrame(updateSmoothTimerRAF);
                }
                // スリープ復帰時にDocument PiPが消えていたら自動再接続
                if (isPiP && !documentPipWindow && 'documentPictureInPicture' in window) {
                    setTimeout(function() {
                        if (isPiP && !documentPipWindow) togglePiP();
                    }, 600);
                }
                // Video PiP復帰: document PiP非対応環境でPiPフラグが残っていたら再接続
                if (isPiP && !documentPipWindow && !('documentPictureInPicture' in window) && pipInitialized && typeof pipVideo.requestPictureInPicture === 'function') {
                    setTimeout(function() {
                        if (isPiP && !document.pictureInPictureElement) {
                            pipVideo.requestPictureInPicture().catch(function(){
                                isPiP = false; ui.pipBtn.classList.toggle('pip-active', false);
                            });
                        }
                    }, 600);
                }

                if (isPiP) updatePiP();
            }
        }

        // ---- ユーザー設定値 ----
        let eyeHideDelay = 5;      // ① 画像を隠すまでの秒数
        let focusIdleDelay = 5;    // ② フォーカスモードが暗くなるまでの秒数（0=無効）
        let breakIntervalMin = 15; // ③ 休憩インターバル（分）
        let breakDurationSec = 20; // ④ 休憩時間（秒）
        let flashIntensity = 2;    // ⑥ 0=なし 1=弱 2=中 3=強
        let progressBarSize = 2;   // ⑧ 1=細 2=中 3=太
        let soundVolume = 2;       // ⑩ 0=なし 1=小 2=中
        let bwContrast = 10;       // 2階調コントラスト強度（1〜20）
        let gridColor = 'gray';    // グリッド線の色: gray / white / black
        let gridOpacity = 4;       // グリッド線の濃さ: 1〜10

        // ---- 休憩リマインダー ----
        let breakReminderEnabled = false;
        let sessionStartTime = 0;
        let breakCountdownTimer = null;
        let breakSeconds = 0;

        function onBreakReminderToggle(enabled) {
            breakReminderEnabled = enabled;
            if (enabled) {
                sessionStartTime = isRunning ? Date.now() : 0;
            } else {
                sessionStartTime = 0;
                // 休憩中なら中断（タイマー再開はしない）
                if (breakCountdownTimer) {
                    clearInterval(breakCountdownTimer); breakCountdownTimer = null;
                    setActive(ui.breakOverlay, false);
                    setActive(ui.breakCorner, false);
                    breakWasRunning = false;
                }
            }
            saveUiSettings();
        }

        function checkBreakTrigger() {
            if (!breakReminderEnabled || sessionStartTime === 0) return false;
            if (hmActive) return false; // ハードモード中は発動しない
            return (Date.now() - sessionStartTime) >= (breakIntervalMin * 60 * 1000);
        }

        let breakWasRunning = false;

        function triggerBreak() {
            sessionStartTime = Date.now();
            const isLongTimer = timerSeconds >= 60;
            breakWasRunning = isRunning;
            if (isRunning) stopTimer();
            setFocusDimmed(false);
            if (focusIdleTimer) { clearTimeout(focusIdleTimer); focusIdleTimer = null; }
            playSound();
            if (isLongTimer) { startCornerBreak(); } else { startFullBreak(); }
        }

        function startFullBreak() {
            setActive(ui.breakOverlay, true);
            breakSeconds = breakDurationSec;
            ui.breakCountdown.textContent = breakSeconds;
            clearInterval(breakCountdownTimer);
            const end = Date.now() + breakSeconds*1000;
            breakCountdownTimer = setInterval(function() {
                breakSeconds = Math.max(0,Math.ceil((end-Date.now())/1000));
                ui.breakCountdown.textContent = breakSeconds;
                if (breakSeconds <= 0) endBreak();
            }, 1000);
        }

        function startCornerBreak() {
            setActive(ui.breakCorner, true);
            breakSeconds = breakDurationSec;
            ui.breakCornerCount.textContent = breakSeconds;
            clearInterval(breakCountdownTimer);
            const end = Date.now() + breakSeconds*1000;
            breakCountdownTimer = setInterval(function() {
                breakSeconds = Math.max(0,Math.ceil((end-Date.now())/1000));
                ui.breakCornerCount.textContent = breakSeconds;
                if (breakSeconds <= 0) endCornerBreak();
            }, 1000);
        }

        function _finishBreak() {
            clearInterval(breakCountdownTimer); breakCountdownTimer = null;
            const cb = breakOnEnd; breakOnEnd = null;     // 描画モードからの休憩なら、その後処理をコールバックで
            const shouldResume = breakWasRunning;
            breakWasRunning = false;
            if (cb) { cb(); }                              // 描画モード：描画タイマーの再開などはコールバック側に任せる
            else if (shouldResume) startTimer();
            armFocusIdleTimer();
        }

        // ── 描画モードからの「目の休憩」───────────────────────────
        // 描画モードは本体タイマーと別系統で動くので、休憩の発動だけ共通の全画面オーバーレイを借りる。
        // 設定（ON/OFF・インターバル）は本体と共有する。
        let breakOnEnd = null;
        window.croquisBreakInfo = function() {
            return { enabled: breakReminderEnabled, intervalMin: breakIntervalMin };
        };
        window.croquisStartSketchBreak = function(onEnd) {
            breakOnEnd = (typeof onEnd === 'function') ? onEnd : null;
            breakWasRunning = false;          // 本体タイマーは描画モード中は止まっているので再開しない
            setFocusDimmed(false);
            if (focusIdleTimer) { clearTimeout(focusIdleTimer); focusIdleTimer = null; }
            playSound();
            startFullBreak();                 // 目の休憩なので常に全画面（コーナー表示ではなく）
        };

        function endBreak() {
            setActive(ui.breakOverlay, false);
            setActive(ui.breakCorner, false);
            _finishBreak();
        }

        function endCornerBreak() {
            setActive(ui.breakCorner, false);
            _finishBreak();
        }

        /** グリッド線のCSS変数を更新する */
        function applyGridStyle() {
            const colorMap = {
                gray:   '128,128,128',
                white:  '255,255,255',
                black:  '0,0,0',
                red:    '255,60,60',
                green:  '60,200,60',
                blue:   '60,120,255',
                yellow: '255,220,0',
            };
            const rgb = colorMap[gridColor] || '128,128,128';
            const alpha = (gridOpacity / 10).toFixed(1);
            document.documentElement.style.setProperty('--grid-line-color', `rgba(${rgb},${alpha})`);
        }

        function onGridColorChange(val) {
            gridColor = val;
            applyGridStyle();
            saveUiSettings();
        }

        function onGridOpacityChange(val) {
            gridOpacity = val;
            if (ui.gridOpacityVal) ui.gridOpacityVal.textContent = val;
            applyGridStyle();
            saveUiSettings();
        }

        function onBwContrastChange(val) {
            bwContrast = val;
            const bsl = ui.bwBarSlider;
            if (bsl) bsl.value = val;
            const bval = ui.bwBarVal;
            if (bval) bval.textContent = val;
            if (settings.bw) applyFiltersDeferred();
            saveUiSettings();
        }
        function onFlashIntensityChange(val) {
            flashIntensity = val; saveUiSettings();
        }
        function onProgressSizeChange(val) {
            progressBarSize = val;
            const hMap = [0, 2, 4, 7];
            document.documentElement.style.setProperty('--progress-height', hMap[val] + 'px');
            saveUiSettings();
        }
        function onSoundVolumeChange(val) {
            soundVolume = val;
            isMuted = (val === 0);
            ui.muteBtn.innerHTML = isMuted ? iconMuteSVG : iconVolSVG;
            saveUiSettings();
        }
        function onEyeHideDelayChange(val) {
            eyeHideDelay = val; saveUiSettings();
        }
        function onFocusIdleDelayChange(val) {
            focusIdleDelay = val; armFocusIdleTimer(); saveUiSettings();
        }
        function onBreakIntervalChange(val) {
            breakIntervalMin = val; saveUiSettings();
        }
        function onBreakDurationChange(val) {
            breakDurationSec = val; saveUiSettings();
        }

        function toggleSettingsPanel() {
            const panel   = ui.settingsPanel;
            const overlay = ui.settingsOverlay;
            const isOpen  = panel.classList.contains('open');
            if (!isOpen) {
                // 履歴が開いていたら transition なしで即座に閉じる
                if (isHistoryPanelOpen) {
                    ui.historyPanel.style.transition = 'none';
                    isHistoryPanelOpen = false;
                    ui.historyPanel.classList.toggle('open', false);
                    historyRenderToken++;
                    clearHistoryThumbs();
                    requestAnimationFrame(function() {
                        requestAnimationFrame(function() {
                            ui.historyPanel.style.transition = '';
                        });
                    });
                }
                if (focusIdleTimer) { clearTimeout(focusIdleTimer); focusIdleTimer = null; }
                setFocusDimmed(false);
            } else {
                armFocusIdleTimer();
            }
            panel.classList.toggle('open', !isOpen);
            overlay.classList.toggle('open', !isOpen);
        }

        function toggleBottomPanel() { ui.bottomPanel.classList.toggle('hidden'); } // hidden は2値トグルのため classList.toggle をそのまま使用
        // 下バーのポップオーバー（素材 / 見え方 / 練習）。1つ開いたら他は閉じる
        function toggleBarPop(id) {
            const target = document.getElementById(id);
            const willOpen = target && !target.classList.contains('show');
            document.querySelectorAll('.bar-pop').forEach(function(p) { p.classList.remove('show'); });
            if (willOpen) { clampBarPop(target); target.classList.add('show'); }
        }
        // ポップの位置を開く直前に実測して決める。
        // 下バーは狭い画面で2段に折り返すため、ボタンの真上に出すと下段のポップが上段の
        // ボタン（再生・前後・時間）を覆って押せなくなる。なので必ず「下バー全体の上」に出す。
        // 横は押したボタンの真上に中央を合わせ、画面からはみ出す分だけ内側へ寄せる。
        function clampBarPop(pop) {
            const panel = ui.bottomPanel, btn = pop.previousElementSibling;
            if (!panel || !btn) return;
            const margin = 8;
            const panelTop = panel.getBoundingClientRect().top;
            // 高さは「下バーより上の空き」に収める（絵が全部隠れないように上限も付ける）
            pop.style.maxHeight = Math.max(160, Math.min(window.innerHeight * 0.55, panelTop - 70)) + 'px';
            const b = btn.getBoundingClientRect();
            const w = pop.offsetWidth;
            const left = Math.max(margin, Math.min(b.left + b.width / 2 - w / 2, window.innerWidth - w - margin));
            pop.style.left = Math.round(left) + 'px';
            pop.style.bottom = Math.round(window.innerHeight - panelTop + margin) + 'px';
        }
        function closeBarPops() {
            document.querySelectorAll('.bar-pop.show').forEach(function(p) { p.classList.remove('show'); });
        }
        function toggleManagePopup() { toggleBarPop('manage-popup'); }
        function setFocusDimmed(dim) {
            const panel = ui.bottomPanel;
            if (!panel || panel.classList.contains('hidden')) return;
            if (dim === isFocusDimmed) return;
            isFocusDimmed = dim;
            panel.classList.toggle('idle-dim', dim);
            // 上バーも一緒に引っ込める（残り時間の表示だけは残す＝CSS側でボタンのみ薄くする）
            const top = document.getElementById('top-panel');
            if (top) top.classList.toggle('idle-dim', dim);
            if (ui.imageCounter) ui.imageCounter.classList.toggle('idle-dim', dim);
        }
        function armFocusIdleTimer() {
            if (focusIdleTimer) clearTimeout(focusIdleTimer);
            setFocusDimmed(false);
            if (focusIdleDelay === 0) return;
            // 設定パネルが開いている間はidle-dimしない
            if (ui.settingsPanel.classList.contains('open')) return;
            focusIdleTimer = setTimeout(function() { setFocusDimmed(true); }, focusIdleDelay * 1000);
        }

