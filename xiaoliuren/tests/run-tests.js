/* 小六壬頁測試：node xiaoliuren/tests/run-tests.js（免安裝套件）。日期都是虛構的測試資料。 */
'use strict';
process.env.TZ = 'Asia/Taipei';
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'xiaoliuren-records', N = ['大安', '留連', '速喜', '赤口', '小吉', '空亡'];
const open = o => openPage('xiaoliuren', o), recs = p => JSON.parse(p.get(KEY) || '[]');
function run(p, date, time, zi = 'next', q = '') {
  for (const [k, v] of Object.entries({ date, time, zi, question: q })) p.$('#' + k).value = v;
  p.$('#castBtn').click(); return p;
}
const big = p => p.text('#result .big'), failed = p => p.text('#err').includes('這次沒有存成功');

/* 推算規則 */
{
  const { count, ZW } = open().ctx, at = (...a) => count(...a).map(i => N[i]);
  eq('公開例子：三月初五辰時 ＝ 速喜、大安、小吉', at(3, 5, 5), ['速喜', '大安', '小吉']);
  eq('公開例子：六月初五巳時 ＝ 速喜', at(6, 5, 6)[2], '速喜');
  eq('公開例子：十一月初十，月落小吉、日落留連', at(11, 10, 1).slice(0, 2), ['小吉', '留連']);
  const bad = [], tally = {};
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) for (let h = 1; h <= 12; h++) {
    let i = 0; const want = []; // 一格一格數，不用公式
    for (const n of [m, d, h]) { for (let k = 1; k < n; k++) i = i === 5 ? 0 : i + 1; want.push(i); }
    if (count(m, d, h).join() !== want.join()) bad.push([m, d, h]);
    tally[want[2]] = (tally[want[2]] || 0) + 1;
  }
  eq('12 月 × 30 日 × 12 時辰：與逐格數的結果相同，六種各出現 720 次', [bad, Object.values(tally)], [[], Array(6).fill(720)]);
  /* 與易經占卜頁自己的農曆資料對照（兩份資料各自獨立；瀏覽器內建的中國曆在 2027、2030 年正月有誤，不採用） */
  const Yi = require('../../divination/engine.js'), key = L => [L.m, L.d, !!L.leap].join(), diff = [];
  let leaps = 0;
  for (let t = Date.UTC(1980, 0, 1); t < Date.UTC(2051, 0, 1); t += 864e5) {
    const g = new Date(t), d = [g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate()], L = ZW.checkSolar(...d).lunar;
    if (L.leap) leaps++;
    if (key(L) !== key(Yi.lunarOf(Yi.jdn(...d)))) diff.push(d.join('-'));
  }
  eq('1980–2050 每日農曆與易經頁的資料相同（含閏月）', [diff, leaps > 0], [[], true]);
  const first = (...d) => key(ZW.checkSolar(...d).lunar);
  eq('2027-02-06 是正月初一（香港天文台對照表）', first(2027, 2, 6), '1,1,false');
}

/* 時辰與換日 */
{
  const { cast } = open().ctx, h = t => cast('2026-02-20', t).h;
  eq('時辰分界', ['00:00', '00:59', '01:00', '02:59', '03:00', '11:00', '12:59', '13:00', '22:59', '23:00'].map(h), [1, 1, 2, 2, 3, 7, 7, 8, 12, 1]);
  const L = (d, t, z) => { const r = cast(d, t, z); return [r.lunar.m, r.lunar.d, r.h, r.late]; };
  eq('2026-02-17 是正月初一', L('2026-02-17', '00:00'), [1, 1, 1, false]);
  eq('除夕 23:00：算次日 ＝ 正月初一；算當日 ＝ 十二月廿九', [L('2026-02-16', '23:00', 'next'), L('2026-02-16', '23:00', 'same')], [[1, 1, 1, true], [12, 29, 1, false]]);
  eq('除夕 22:59 不受換日設定影響', [L('2026-02-16', '22:59', 'next'), L('2026-02-16', '22:59', 'same')], [[12, 29, 12, false], [12, 29, 12, false]]);
  const r = cast('2025-08-01', '08:00');
  eq('閏月沿用同一個月的數字', [r.lunar.leap, r.lunar.m, r.pos[0]], [true, 6, 5]);
  eq('資料範圍的頭尾都可用', [cast('1901-01-01', '00:00').err, cast('2100-12-31', '23:30').err], [undefined, undefined]);
}

/* 畫面 */
{
  const p = run(open(), '2026-04-21', '08:00', 'next', '<b>測試</b>'); // 農曆三月初五辰時
  eq('結果、推算過程與六格標示', [big(p), p.$$('#result .steps li').map(e => e.textContent.slice(-3, -1)), p.$$('#result .on').map(e => e.querySelector('b').textContent)], ['小吉', ['速喜', '大安', '小吉'], ['小吉']]);
  eq('問題只當文字顯示', [p.$$('#result b').length, p.text('#result').includes('<b>測試</b>')], [6, true]);
  p.$('#result button').click();
  eq('複製內容含問題、農曆與三個落點', ['所問：<b>測試</b>', '三月初五 辰時', '月落速喜、日落大安、時落小吉'].filter(s => !p.copied[0].includes(s)), []);
  const before = recs(p).length;
  for (const [d, t] of [['', '08:00'], ['2026-04-21', ''], ['1900-12-31', '08:00'], ['2101-01-01', '08:00'], ['2026-02-30', '08:00']]) {
    run(p, d, t); if (!p.text('#err') || p.text('#result')) eq('不合理的輸入 ' + d + ' ' + t, p.text('#err'), '應有說明');
  }
  eq('不合理的輸入：有說明、不起課、不存紀錄', recs(p).length, before);
  eq('圖鑑列出六個位置', p.$$('#guide dt').map(e => e.textContent.slice(0, 2)), N);
}
for (const [name, iso, want] of [['台灣 00:30', '2026-12-26T16:30:00Z', ['2026-12-27', '00:30']], ['台灣 07:59', '2026-12-26T23:59:00Z', ['2026-12-27', '07:59']]]) {
  const p = open({ now: iso }); p.$('#nowBtn').click();
  eq('以現在時間起課用當地日期（' + name + '）', recs(p).map(r => [r.date, r.time]), [want]);
}

/* 紀錄 */
{
  const p = run(run(open(), '2026-04-21', '08:00', 'next', '甲'), '2026-02-16', '23:00', 'same', '乙'), a = big(p);
  eq('新紀錄在前', recs(p).map(r => r.q), ['乙', '甲']);
  p.$$('#records button')[2].click(); eq('查看舊紀錄，不新增', [big(p), recs(p).length], ['小吉', 2]);
  p.$$('#records button')[0].click(); eq('換日設定跟著紀錄', [big(p), recs(p)[0].zi], [a, 'same']);
  p.$$('#records button')[1].click(); eq('刪除一筆', recs(p).map(r => r.q), ['甲']);
  const q = open(); for (let i = 0; i < 102; i++) run(q, '2026-04-21', '08:00', 'next', 'n' + i);
  eq('最多留 100 筆', [recs(q).length, recs(q)[0].q], [100, 'n101']);
}
{
  const good = { date: '2026-04-21', time: '08:00', zi: 'next', q: '' }, raw = JSON.stringify([good]);
  const p = run(open({ limit: 10 }), '2026-04-21', '08:00');
  eq('存不進去：有提示，結果照常', [failed(p), big(p), p.get(KEY)], [true, '小吉', null]);
  const q = run(open({ store: { [KEY]: raw }, limit: raw.length + 5 }), '2026-02-20', '08:00');
  eq('已有紀錄、存不進去：舊紀錄不變', [failed(q), q.get(KEY)], [true, raw]);
  eq('平常沒有提示', failed(run(open(), '2026-04-21', '08:00')), false);
  const cut = '[{"date":"2026', r = run(open({ store: { [KEY]: cut } }), '2026-04-21', '08:00');
  eq('損壞紀錄：原文另存，新紀錄照常', [r.damaged(KEY), recs(r).length], [[cut], 1]);
  const mix = JSON.stringify([good, { date: 'x' }]), s = run(open({ store: { [KEY]: mix } }), '2026-02-20', '08:00');
  eq('只有一筆壞掉：完好的留下，原文另存', [s.damaged(KEY), recs(s).length], [[mix], 2]);
  const u = open(); eq('紀錄鍵名與程式相同', [u.scripts[0].getAttribute('data-key'), u.ctx.KEY], [KEY, KEY]);
}
done();
