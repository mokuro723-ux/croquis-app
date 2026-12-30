// linejudge-check.js — LineJudge採点エンジンの合否判定スクリプト
// LineJudge導入後のアプリを開いたDevToolsコンソールに全文貼り付けて実行する。
(function () {
    const path = [];
    for (let i = 0; i <= 300; i += 3) path.push({ x: i, y: 100 }); // y=100の水平線上にxを0〜300まで等間隔101点

    // テスト1: お手本と同一の点列
    const drawn1 = path.map(function (p) { return { x: p.x, y: p.y }; });
    const r1 = window.LineJudge.score(drawn1, path, 14);
    const pass1 = !!r1 && r1.total >= 95;
    console.log('テスト1: total=' + (r1 ? r1.total : 'null') + ' ' + (pass1 ? 'PASS' : 'FAIL'));

    // テスト2: お手本の各点のyを交互に±12px揺らした点列
    const drawn2 = path.map(function (p, i) { return { x: p.x, y: p.y + (i % 2 === 0 ? 12 : -12) }; });
    const r2 = window.LineJudge.score(drawn2, path, 14);
    const pass2 = !!r2 && !!r1 && r2.total <= r1.total - 10;
    console.log('テスト2: total=' + (r2 ? r2.total : 'null') + ' ' + (pass2 ? 'PASS' : 'FAIL'));

    if (pass1 && pass2) console.log('ALL OK');
})();
