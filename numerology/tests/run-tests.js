/* 生命靈數頁測試：node numerology/tests/run-tests.js（免安裝套件）。日期都是虛構的測試資料。 */
'use strict';
process.env.TZ = 'Asia/Taipei';
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'numerology-records';
const open = o => openPage('numerology', { now: '2026-03-01T04:00:00Z', ...o }), recs = p => JSON.parse(p.get(KEY) || '[]');
function run(p, date, method = 'all', label = '') {
  for (const [k, v] of Object.entries({ date, method, label })) p.$('#' + k).value = v;
  p.$('#calcBtn').click(); return p;
}
const nums = p => p.$$('#result .nums b').map(e => +e.textContent), failed = p => p.text('#err').includes('這次沒有存成功');

/* 計算 */
{
  const { calc } = open().ctx, r = (d, m) => { const x = calc(d, m); return [x.life, x.birth, x.personal]; };
  eq('1993-05-16：所有數字相加 34 → 7', r('1993-05-16', 'all'), [7, 7, 4]);
  eq('1984-11-18：兩種算法結果不同（33 與 6）', [r('1984-11-18', 'all')[0], r('1984-11-18', 'parts')[0]], [33, 6]);
  eq('生日 11、22 保留，29 → 11', ['2001-03-11', '2001-03-22', '2001-03-29'].map(d => r(d, 'all')[1]), [11, 22, 11]);
  const bad = [];
  for (let t = Date.UTC(1900, 0, 1); t <= Date.UTC(2026, 2, 1); t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10), root = n => 1 + (n - 1) % 9, s = [...d.replace(/-/g, '')].reduce((a, c) => a + +c, 0);
    for (const m of ['all', 'parts']) {
      const x = calc(d, m);
      if (root(x.life) !== root(s) || ![1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33].includes(x.life) || x.personal < 1 || x.personal > 9 || root(x.birth) !== root(+d.slice(8))) bad.push([d, m]);
    }
  }
  eq('1900 年起逐日：兩種算法與「除以九的餘數」一致', bad, []);
  eq('不合理的日期', ['', '1899-12-31', '2001-02-29', '2026-03-02'].map(d => !!calc(d, 'all').err), [true, true, true, true]);
  eq('今天與閏日可用', ['2026-03-01', '2004-02-29'].map(d => calc(d, 'all').err), [undefined, undefined]);
}

/* 畫面與紀錄 */
{
  const p = run(open(), '1993-05-16', 'all', '<b>甲</b>');
  eq('三個數字與過程', [nums(p), p.$$('#result .steps li').length, p.text('#result .steps').includes('1＋9＋9＋3＋0＋5＋1＋6＝34 → 7')], [[7, 7, 4], 3, true]);
  eq('稱呼只當文字顯示', p.$$('#result .nums b').length, 3);
  p.$('#result button').click();
  eq('複製內容不含出生日期與稱呼', [/1993|05-16|甲/.test(p.copied[0]), p.copied[0].includes('生命靈數：7')], [false, true]);
  run(p, '1984-11-18', 'parts'); run(p, '1993-05-16', 'all', '<b>甲</b>');
  eq('相同輸入移到最前，不重複', recs(p).map(r => r.date), ['1993-05-16', '1984-11-18']);
  p.$$('#records button')[2].click(); eq('查看舊紀錄', nums(p)[0], 6);
  p.$$('#records button')[1].click(); eq('刪除一筆', recs(p).map(r => r.date), ['1984-11-18']);
  run(p, ''); eq('沒填日期：有說明、不新增', [!!p.text('#err'), p.text('#result'), recs(p).length], [true, '', 1]);
}
{
  const good = { date: '1993-05-16', method: 'all', label: '' }, raw = JSON.stringify([good]);
  const p = run(open({ limit: 10 }), '1993-05-16');
  eq('存不進去：有提示，結果照常', [failed(p), nums(p)[0], p.get(KEY)], [true, 7, null]);
  const q = run(open({ store: { [KEY]: raw }, limit: raw.length + 5 }), '1984-11-18');
  eq('已有紀錄、存不進去：舊紀錄不變', [failed(q), q.get(KEY)], [true, raw]);
  eq('平常沒有提示', failed(run(open(), '1993-05-16')), false);
  const mix = JSON.stringify([good, { date: 'x' }]), s = run(open({ store: { [KEY]: mix } }), '1984-11-18');
  eq('損壞紀錄：原文另存，完好的留下', [s.damaged(KEY), recs(s).length], [[mix], 2]);
  const u = open(); eq('紀錄鍵名與程式相同', [u.scripts[0].getAttribute('data-key'), u.ctx.KEY], [KEY, KEY]);
}
done();
