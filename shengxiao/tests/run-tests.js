/* 生肖解析頁測試：node shengxiao/tests/run-tests.js（免安裝套件）。日期都是虛構的測試資料。 */
'use strict';
process.env.TZ = 'Asia/Taipei';
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'shengxiao-records', A = '鼠牛虎兔龍蛇馬羊猴雞狗豬';
const open = o => openPage('shengxiao', { now: '2026-12-30T04:00:00Z', ...o }), recs = p => JSON.parse(p.get(KEY) || '[]');
function run(p, date, o = {}) {
  for (const [k, v] of Object.entries({ date, rule: 'lunar', time: '', year: '2026', other: '', label: '', ...o })) p.$('#' + k).value = v;
  p.$('#calcBtn').click(); return p;
}
const big = p => p.text('#result .big'), failed = p => p.text('#err').includes('這次沒有存成功');

/* 生肖年分界 */
{
  const { zodiac } = open().ctx, z = (d, r, t) => A[zodiac(d, r, t).zhi];
  eq('2026-02-10：正月初一制屬蛇，立春制屬馬', [z('2026-02-10', 'lunar'), z('2026-02-10', 'lichun')], ['蛇', '馬']);
  eq('2026 正月初一（2/17）前後', [z('2026-02-16', 'lunar'), z('2026-02-17', 'lunar')], ['蛇', '馬']);
  eq('立春當天看時間（2026-02-04 約 04:02）', [z('2026-02-04', 'lichun', '04:00'), z('2026-02-04', 'lichun', '04:04')], ['蛇', '馬']);
  eq('立春當天沒填時間有說明', [zodiac('2026-02-04', 'lichun', '').note.includes('中午'), zodiac('2026-02-05', 'lichun', '').note], [true, '']);
  eq('1984 甲子年屬鼠', z('1984-06-15', 'lunar'), '鼠');
  eq('不合理的日期', ['', '1900-12-31', '2001-02-29', '2027-01-01'].map(d => !!zodiac(d, 'lunar').err), [true, true, true, true]);
}

/* 合沖刑害破 */
{
  const { analyse } = open().ctx, hit = y => [...A].map((n, i) => {
    const d = (1984 + i) + '-06-15', r = analyse({ date: d, rule: 'lunar', year: y, other: '' });
    return [n, r.flow.filter(k => ['值', '沖', '刑', '害', '破'].includes(k)).join('')];
  }).filter(x => x[1]);
  eq('2026 馬年犯太歲：鼠沖、牛害、兔破、馬值與自刑', hit(2026), [['鼠', '沖'], ['牛', '害'], ['兔', '破'], ['馬', '值刑']]);
  eq('2027 羊年犯太歲：鼠、牛、羊、狗', hit(2027), [['鼠', '害'], ['牛', '沖刑'], ['羊', '值'], ['狗', '刑破']]);
  const { relations } = open().ctx, B = require('../../bazi/engine.js'), Z = '子丑寅卯辰巳午未申酉戌亥', bad = [];
  for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) {
    const mine = relations(a, b), theirs = B.relations([{ n: '年', gz: (a % 2 ? '乙' : '甲') + Z[a] }, { n: '月', gz: (b % 2 ? '乙' : '甲') + Z[b] }]).zhi.map(x => x.t);
    const want = [['三合', /半合/], ['六合', /[子丑寅亥卯戌辰酉巳申午未]{2}合[木火土金水]/], ['沖', /沖/], ['刑', /刑/], ['害', /害/]];
    for (const [k, re] of want) if (k !== '三合' && mine.includes(k) !== theirs.some(t => re.test(t) && !t.includes('半合'))) bad.push([Z[a], Z[b], k]);
    if (mine.join() !== relations(b, a).join()) bad.push([Z[a], Z[b], '不對稱']);
  }
  eq('六合、沖、刑、害與八字頁的判斷一致，且兩邊互換結果相同', bad, []);
  eq('三合四組、同支不算', [relations(8, 0).includes('三合'), relations(2, 10).includes('三合'), relations(0, 0).includes('三合')], [true, true, false]);
}

/* 畫面與紀錄 */
{
  const p = run(open(), '1984-06-15', { year: '2026', other: '1', label: '<b>甲</b>' });
  eq('結果：屬鼠、沖太歲、與牛六合', [big(p), p.text('#result').includes('沖太歲'), p.text('#result').includes('屬鼠 與 屬牛'), p.$$('#result .rel b').map(e => e.textContent)], ['屬鼠', true, true, ['沖太歲', '六合']]);
  eq('稱呼只當文字顯示', p.$$('#result .rel b').length, 2);
  p.$$('#result button')[0].click();
  eq('複製內容不含出生日期與稱呼', [/1984|06-15|甲\b|<b>/.test(p.copied[0]), p.copied[0].includes('生肖：屬鼠')], [false, true]);
  eq('流年與比對選單', [p.$$('#year option').map(o => o.getAttribute('value') || o.value), p.$$('#other option').length, p.$$('#guide div').length], [['2025', '2026', '2027', '2028'], 13, 12]);
  run(p, '1985-06-15'); run(p, '1984-06-15', { year: '2026', other: '1', label: '<b>甲</b>' });
  eq('相同輸入移到最前，不重複', recs(p).map(r => r.date), ['1984-06-15', '1985-06-15']);
  p.$$('#records button')[2].click(); eq('查看舊紀錄', big(p), '屬牛');
  p.$$('#records button')[1].click(); eq('刪除一筆', recs(p).map(r => r.date), ['1985-06-15']);
  run(p, ''); eq('沒填日期：有說明、不新增', [!!p.text('#err'), p.text('#result'), recs(p).length], [true, '', 1]);
}
{
  const good = { date: '1984-06-15', rule: 'lunar', time: '', year: '2026', other: '', label: '' }, raw = JSON.stringify([good]);
  const p = run(open({ limit: 10 }), '1984-06-15');
  eq('存不進去：有提示，結果照常', [failed(p), big(p), p.get(KEY)], [true, '屬鼠', null]);
  const q = run(open({ store: { [KEY]: raw }, limit: raw.length + 5 }), '1985-06-15');
  eq('已有紀錄、存不進去：舊紀錄不變', [failed(q), q.get(KEY)], [true, raw]);
  eq('平常沒有提示', failed(run(open(), '1984-06-15')), false);
  const mix = JSON.stringify([good, { date: 'x' }]), s = run(open({ store: { [KEY]: mix } }), '1985-06-15');
  eq('損壞紀錄：原文另存，完好的留下', [s.damaged(KEY), recs(s).length], [[mix], 2]);
  const u = open(); eq('紀錄鍵名與程式相同', [u.scripts[0].getAttribute('data-key'), u.ctx.KEY], [KEY, KEY]);
}
done();
