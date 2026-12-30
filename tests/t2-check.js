// t2-check.js — グローバルAPI表面の確認スクリプト
// http://localhost:8000 でアプリを開いた状態の DevTools コンソールに全文貼り付けて実行する。
// 「ALL OK」が出れば合格。欠けている名前があれば NG: 名前 (expected 型, got 実際) を列挙し、最後に NG合計 N件 と表示する。
(function () {
    var ngList = [];

    var funcNames = [
        'toggleTimer', 'startTimer', 'stopTimer', 'nextImage', 'prevImage',
        'toggleHistoryPanel', 'applyLoadedFiles', 'skipCurrent', 'initMediaSession',
        'syncAppHeight', 'applyGridStyle', 'armFocusIdleTimer', 'applyFilters',
        'skNextImage', 'skPrevImage', 'showToast', 'pickShuffledIndex'
    ];
    funcNames.forEach(function (name) {
        var actual = typeof window[name];
        if (actual !== 'function') ngList.push('NG: ' + name + ' (expected function, got ' + actual + ')');
    });

    var objNames = ['CROQUIS_KEYS', 'CroquisStore'];
    objNames.forEach(function (name) {
        var actual = typeof window[name];
        if (actual !== 'object') ngList.push('NG: ' + name + ' (expected object, got ' + actual + ')');
    });

    if (typeof ui !== 'object') ngList.push('NG: ui');
    if (typeof TIMING === 'object' && TIMING !== null) {
        if (TIMING.SWIPE_THRESHOLD_PX !== 50) {
            ngList.push('NG: TIMING.SWIPE_THRESHOLD_PX (expected 50, got ' + TIMING.SWIPE_THRESHOLD_PX + ')');
        }
    } else {
        ngList.push('NG: TIMING.SWIPE_THRESHOLD_PX (TIMING is not object)');
    }

    if (ngList.length === 0) {
        console.log('ALL OK');
    } else {
        ngList.forEach(function (line) { console.log(line); });
        console.log('NG合計 ' + ngList.length + '件');
    }
})();
