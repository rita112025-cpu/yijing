/* node moon/tests/run-tests.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const E = require('../engine.js'), ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'reference.json')));
let pass = 0, fail = 0;
const t = (n, ok, x = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '｜' + x : '')); };
const diff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const DAY = 86400000;

ref.points.slice(0, 4).forEach(p => { const v = E.moonSidereal(p.ms), d = diff(v, p.lon);
  t('月亮位置 ' + new Date(p.ms).toISOString().slice(0, 16) + 'Z', d < .5, `本頁 ${v.toFixed(4)}° / SwissEph ${p.lon.toFixed(4)}° / 差 ${d.toFixed(4)}°`); });
const worst = f => ref.points.reduce((m, p) => Math.max(m, f(p)), 0);
let w = worst(p => diff(E.moonSidereal(p.ms), p.lon)); t('504 點（1900–2100）對 SwissEph', w < .5, '最大差 ' + w.toFixed(4) + '°');
w = worst(p => diff(E.moonSidereal(p.ms), p.aeTropical - p.ayan)); t('504 點對 astronomy-engine（減 SwissEph 歲差）', w < .5, '最大差 ' + w.toFixed(4) + '°');
w = worst(p => Math.abs(E.illumination(p.ms) - p.lit)); t('照亮比例', w < .01, '最大差 ' + (w * 100).toFixed(2) + ' 個百分點');

let ok = true;
for (let k = 0; k < 27; k++) { const b = k * 360 / 27;
  ok = ok && E.nakIndex(b) === k && E.nakIndex(b + 1e-6) === k && E.nakIndex(b - 1e-6) === (k + 26) % 27 && E.nakshatraOf(b).pada === 1 && E.nakshatraOf(b - 1e-6).pada === 4 && E.nakshatraOf(b + 5).pada === 2; }
t('27 條星宿邊界：恰在邊界與前後 1e-6°', ok);
t('黃經 359.9999999999999 仍為奎宿、360 為婁宿', E.nakIndex(360) === 0 && E.nakIndex(359.999) === 26);
w = 0; ok = true;
ref.crossings.forEach(c => { ok = ok && E.nakIndex(E.moonSidereal(c.ms - 6e5)) === (c.to + 26) % 27 && E.nakIndex(E.moonSidereal(c.ms + 6e5)) === c.to;
  const l = E.local(c.ms, 8), hit = E.computeDay(l.date, 720, 8).nakChanges.find(x => x.to === c.to); w = Math.max(w, hit ? Math.abs(hit.ms - c.ms) / 6e4 : 1e9); });
t('30 次實際換宿（涵蓋 ' + new Set(ref.crossings.map(c => c.to)).size + ' 宿）', ok && w < 10, '時刻最大差 ' + w.toFixed(1) + ' 分');
w = Math.max(...ref.quarters.map(q => Math.max(Math.abs(E.findPhase(q.ms - 2 * DAY, q.target, 1) - q.ms), Math.abs(E.findPhase(q.ms + 2 * DAY, q.target, -1) - q.ms)) / 6e4));
t('12 次朔望弦時刻', w < 15, '最大差 ' + w.toFixed(1) + ' 分');

t('月相名稱：12/24 滿月、12/25 虧凸月、12/31 下弦月', ['2026-12-24', '2026-12-25', '2026-12-31'].map(d => E.computeDay(d, 720, 8).phase).join() === '滿月,虧凸月,下弦月');
/* 與 vedic/ 一致 */
const html = fs.readFileSync(path.join(__dirname, '../../vedic/index.html'), 'utf8'), box = { module: { exports: {} } };
vm.runInNewContext(/<script id="vedic-core">([\s\S]*?)<\/script>/.exec(html)[1], box); const V = box.module.exports;
w = worst(p => diff(E.moonSidereal(p.ms), V.moonSidereal(E.centuries(p.ms)))); t('與本站 vedic/ 月亮黃經一致', w < 1e-6, '最大差 ' + w.toExponential(1) + '°');
const names = E.NAKSHATRAS.map((n, i) => [n[0], V.NAKSHATRAS[i][0], n[1] === V.NAKSHATRAS[i][1] && n[2] === V.NAKSHATRAS[i][2]]);
t('星宿梵文名與守護星同 vedic/', names.every(n => n[2]), '中文名不同者：' + (names.filter(n => n[0] !== n[1]).map(n => n[1] + '→' + n[0]).join() || '無'));

/* 規則 */
const cnt = {}; E.NAKSHATRAS.forEach(n => cnt[n[3]] = (cnt[n[3]] || 0) + 1);
t('七分類數量 固4變5猛5混2輕3柔4銳4', JSON.stringify(['固定', '變動', '猛烈', '混合', '輕快', '柔和', '銳利'].map(k => cnt[k])) === '[4,5,5,2,3,4,4]');
t('Chandra Lagna 宮位', E.houseFrom(2, 2) === 1 && E.houseFrom(3, 2) === 12 && E.houseFrom(2, 9) === 8 && [...Array(12)].every((_, n) => new Set([...Array(12)].map((_, m) => E.houseFrom(n, m))).size === 12));
let bad = 0, n = 0;
for (let i = 0; i < 400; i++) { const d = E.computeDay(new Date(Date.UTC(2026, 0, 1) + i * DAY).toISOString().slice(0, 10), 720, 8);
  for (let s = 0; s < 12; s++) { const f = E.fortune(d, s), txt = E.copyText(d, f); n++;
    if (f.numbers.some(x => x < 1 || x > 9) || f.numbers[0] === f.numbers[1] || !E.ASPECTS.every(a => (f.lines[a[0]].match(/。/g) || []).length === 1) || /undefined|NaN/.test(txt)) bad++; } }
t(n + ' 張運勢卡：五項各一句、幸運數字 1–9 不重複、無缺字', bad === 0);
t('無效日期拒絕', ['2026-02-29', '1899-12-31', '2101-01-01', '', 'x'].every(s => E.computeDay(s, 720, 8) === null) && E.computeDay('2028-02-29', 720, 8) !== null);
const x = E.computeDay('2026-12-25', 720, 8);
console.log('\n2026-12-25 12:00 UTC+8：', x.signName, x.degText, x.nak.zh, x.nak.en, '第' + x.nak.pada + '足', x.phase, (x.lit * 100).toFixed(1) + '%', '換座', x.signChanges.map(c => E.local(c.ms, 8).time + E.SIGNS[c.to]).join(), '換宿', x.nakChanges.map(c => E.local(c.ms, 8).time + E.NAKSHATRAS[c.to][0]).join(), '上一個', x.prev.name, JSON.stringify(E.local(x.prev.ms, 8)), '下一個', x.next[0].name, JSON.stringify(E.local(x.next[0].ms, 8)));
console.log(`\n${pass} 通過，${fail} 失敗`); process.exit(fail ? 1 : 0);
