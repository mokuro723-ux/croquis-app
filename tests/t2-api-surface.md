# t2: グローバルAPI表面の確認仕様書

確認は `tests/t2-check.js` の全文を DevTools コンソールに貼り付けて実行する（このファイルには仕様のみ記す。スクリプトが仕様とズレていたらスクリプトを直す）。

仕様:
- アプリを `http://localhost:8000` で開いた状態のコンソールで、以下の名前がすべて **function 型**であること（typeof で判定）: `toggleTimer` / `startTimer` / `stopTimer` / `nextImage` / `prevImage` / `toggleHistoryPanel` / `applyLoadedFiles` / `skipCurrent` / `initMediaSession` / `syncAppHeight` / `applyGridStyle` / `armFocusIdleTimer` / `applyFilters` / `window.skNextImage` / `window.skPrevImage` / `window.showToast` / `window.pickShuffledIndex`
- 以下が **object 型**であること: `CROQUIS_KEYS` / `CroquisStore` / `TIMING` / `ui`
- `TIMING.SWIPE_THRESHOLD_PX` の値が **50** であること
- すべて満たせば「ALL OK」、1つでも欠ければ欠けた名前を列挙する形式にする
