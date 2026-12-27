/* 西洋占星本命盤頁測試：node natal/tests/run-tests.js（免安裝套件）。日期都是虛構的測試資料或公開的天文事件。 */
'use strict';
process.env.TZ = 'Asia/Taipei';
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'natal-chart-records-v1';
const open = o => openPage('natal', o), recs = p => JSON.parse(p.get(KEY) || '[]');
/* 時間 [時, 分]；省略代表時間不詳。place：地點選單的值 */
function chart(p, [y, m, d], time, { place = '0', tz = 8, lat, lon } = {}) {
  const set = (id, v) => { p.$('#in-' + id).value = v; }, u = p.$('#in-unknown');
  set('year', y); set('month', m); set('day', d); set('tz', tz);
  u.checked = !time; u.dispatchEvent(new p.ctx.Event('change'));
  if (time) { set('hour', time[0]); set('minute', time[1]); }
  set('place', place); p.$('#in-place').dispatchEvent(new p.ctx.Event('change'));
  if (place === 'custom') { set('lat', lat); set('lon', lon); }
  p.$('#chart-form').dispatchEvent(new p.ctx.Event('submit'));
  return p;
}
const svg = p => p.$('#chart').innerHTML, D = [2001, 2, 3];
/* 圖上一點換回「從左方 9 點鐘逆時針量」的角度 */
const angle = (x, y) => ((Math.atan2(320 - y, x - 320) * 180 / Math.PI - 180) % 360 + 360) % 360;
const near = (a, b, tol) => Math.abs((((a - b) % 360 + 540) % 360) - 180) <= tol;
const signs = p => p.$$('#chart text').filter(e => /^[♈-♓]$/.test(e.textContent)).map(e => angle(+e.getAttribute('x'), +e.getAttribute('y')));
const ticks = p => p.$$('#chart line').filter(e => e.getAttribute('stroke-width') === '1.6').map(e => angle(+e.getAttribute('x1'), +e.getAttribute('y1')));

/* 計算核心：公開的天文數值 */
{
  const C = open().ctx.NatalCore, T = (...a) => (C.julianDay(...a) - 2451545) / 36525;
  eq('儒略日 2000-01-01 12:00 ＝ 2451545', C.julianDay(2000, 1, 1, 12), 2451545);
  eq('春分、夏至、秋分、冬至（2000 年）太陽在 0、90、180、270 度', [[3, 20, 7.58, 0], [6, 21, 1.8, 90], [9, 22, 17.47, 180], [12, 21, 13.62, 270]].filter(([m, d, h, x]) => !near(C.lonAt('太陽', T(2000, m, d, h)), x, 0.05)), []);
  eq('月亮 1992-04-12 0 時 ＝ 133.163 度（Meeus《Astronomical Algorithms》例 47.a）', near(C.lonAt('月亮', T(1992, 4, 12, 0)), 133.163, 0.05), true);
  const bad = [], r = Math.PI / 180;
  for (const [lat, lon] of [[25.03, 121.56], [-33.9, 151.2], [51.5, -0.1], [60, 30]]) for (let h = 0; h < 24; h += 3) {
    const c = C.compute({ year: 2001, month: 2, day: 3, hour: h, minute: 0, tz: 0, lat, lon }), t = (c.JD - 2451545) / 36525, e = (23.4392911 - 0.0130042 * t) * r;
    const lst = 280.46061837 + 360.98564736629 * (c.JD - 2451545) + lon;
    const pos = x => ({ ra: Math.atan2(Math.sin(x * r) * Math.cos(e), Math.cos(x * r)) / r, dec: Math.asin(Math.sin(x * r) * Math.sin(e)) });
    const a = pos(c.asc), ha = (lst - a.ra) * r, alt = Math.asin(Math.sin(lat * r) * Math.sin(a.dec) + Math.cos(lat * r) * Math.cos(a.dec) * Math.cos(ha)) / r;
    if (Math.abs(alt) > 0.01 || Math.sin(ha) >= 0 || !near(pos(c.mc).ra, lst, 0.01)) bad.push([lat, h]);
  }
  eq('上升點在東方地平線上、天頂在子午線上（4 地 × 8 個時刻）', bad, []);
}

/* 星盤圖的方向 */
{
  const p = open(), even = Array.from({ length: 12 }, (_, i) => i * 30 + 15), bad = [], seen = new Set();
  const lons = v => p.ctx.NatalCore.compute({ hour: 12, minute: 0, tz: 8, lat: 25.03, lon: 121.56, ...v }).planets.map(x => x.lon);
  for (const d of [[2001, 2, 3], [2001, 5, 6], [2001, 8, 9], [2001, 11, 12]]) {
    chart(p, d); seen.add(signs(p).map(x => x.toFixed(0)).join());
    const want = lons({ year: d[0], month: d[1], day: d[2] });
    if (!signs(p).every((x, i) => near(x, even[i], 0.1))) bad.push(['星座', d]);
    if (ticks(p).length !== 10 || !ticks(p).every((x, i) => near(x, want[i], 0.1))) bad.push(['行星', d]);
  }
  eq('時間不詳：四個日期都以牡羊座 0° 在左方起算，星座與行星位置正確', [bad, seen.size], [[], 1]);
  const a = svg(chart(p, D)), b = svg(chart(p, D, null, { place: '12' })), c = svg(chart(p, D, null, { place: 'custom', lat: -33.9, lon: 20 }));
  eq('時間不詳：同一天換出生地，圖不會轉', [a === b, a === c], [true, true]);
  eq('時間不詳：不畫 ASC、MC 與四軸，圖說寫明固定方向', [/ASC|MC|stroke="#B23A2E" stroke-width="2"/.test(a), p.text('#chart-note').includes('牡羊座 0° 在左方 9 點鐘')], [false, true]);
  chart(p, D, [9, 30]);
  const asc = p.ctx.NatalCore.compute({ year: 2001, month: 2, day: 3, hour: 9, minute: 30, tz: 8, lat: 25.03, lon: 121.56 }).asc, axis = p.$$('#chart line').filter(e => e.getAttribute('stroke-width') === '2');
  eq('時間已知：仍以上升點在左方', [near(signs(p)[0], 15 - asc, 0.1), axis.length, [axis[0].getAttribute('x1'), axis[0].getAttribute('y1')], /ASC/.test(svg(p)), p.text('#chart-note').includes('上升（ASC）在左方')], [true, 4, ['68.0', '320.0'], true, true]);
}

/* 時間不詳時不列上升與宮位 */
{
  const p = chart(open(), D), house = /第 \d+ 宮|上升[^與、點]*座|宮頭/;
  p.$('#btn-copy').click();
  eq('時間不詳：總覽、行星表、判讀、複製文字都不列上升與宮位', [p.$$('#summary .v').slice(2).map(e => e.textContent), p.$('#house-card').classList.contains('hidden'),
    ['#planet-table', '#reading'].filter(s => house.test(p.text(s))), house.test(p.copied[0]), p.copied[0].includes('時間不詳')], [['時間不詳，不列', '時間不詳，不列'], true, [], false, true]);
  eq('時間不詳：紀錄摘要也不列', recs(p)[0].summary.endsWith('出生時間不詳，上升與宮位不列'), true);
  chart(p, D, [9, 30]); p.$('#btn-copy').click();
  eq('改成時間已知：上升、宮位都列出', [p.$$('#summary .v').slice(2).every(e => /座 \d+°/.test(e.textContent)), p.$('#house-card').classList.contains('hidden'), p.$$('#house-table tr').length, /第 \d+ 宮/.test(p.text('#planet-table')), p.copied[1].includes('宮頭')], [true, false, 13, true, true]);
}

/* 四元素與三模式同分並列 */
{
  const p = open(), bad = [], kinds = new Set();
  for (let i = 0; i < 120; i++) {
    const t = new Date(Date.UTC(2001, 0, 1 + i * 13)); chart(p, [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]);
    const [el, mo] = p.$$('#element-box .v').map(e => [...e.textContent.matchAll(/([^\s・]+) (\d+)/g)].map(m => [m[1], +m[2]])), text = p.text('#reading');
    [[el, '象', '十大行星中'], [mo, '', '模式以']].forEach(([list, tail, head], k) => {
      const max = Math.max(...list.map(x => x[1])), top = list.filter(x => x[1] === max).map(x => x[0] + tail); kinds.add(k + ':' + (top.length > 1));
      if (list.reduce((n, x) => n + x[1], 0) !== 10 || !text.includes(head + top.join('與') + (top.length > 1 ? '並列最多' : '最多') + '（各 ' + max + ' 顆）')) bad.push([i, k]);
    });
  }
  eq('120 個日期：統計合計 10 顆，同分時全部並列', [bad, [...kinds].sort()], [[], ['0:false', '0:true', '1:false', '1:true']]);
}

/* 輸入檢查 */
{
  const p = open(), err = (d, t, o) => { chart(p, d, t, o); return p.$$('.err').filter(e => e.classList.contains('show')).map(e => e.id); };
  eq('不合理的輸入會標出欄位，不排盤', [err([2001, 2, 29], [9, 30]), err([1799, 13, 1], [24, 60]), err(D, [9, 30], { tz: 15 }), p.$('#result').classList.contains('hidden'), p.get(KEY)], [['err-day'], ['err-year', 'err-month', 'err-hour', 'err-minute'], ['err-tz'], true, null]);
  eq('閏日可用', err([2004, 2, 29], [9, 30]), []);
}

/* 紀錄 */
{
  const p = chart(chart(open(), D, [9, 30]), D, [9, 30]); chart(p, D);
  eq('相同輸入不重複新增', recs(p).map(r => r.input.unknownTime), [true, false]);
  p.$('[data-load="1"]').click(); eq('載入舊紀錄', [p.$('#in-unknown').checked, p.$('#in-hour').value, /ASC/.test(svg(p)), recs(p).length], [false, '9', true, 2]);
  p.$('[data-del="0"]').click(); eq('刪除一筆', recs(p).map(r => r.input.unknownTime), [false]);
}
{
  const p = open(), s = p.scripts[0], raw = '[{"name":"old"';
  eq('紀錄保護最先載入，鍵名與程式相同', [s.getAttribute('src'), s.getAttribute('data-key'), s.getAttribute('data-type'), p.scripts.some(x => x.textContent.includes("REC_KEY='" + KEY + "'"))], ['../data/record-guard.js', KEY, 'array', true]);
  const q = chart(open({ store: { [KEY]: raw } }), D);
  eq('損壞紀錄：原文另存，新紀錄照常', [q.damaged(KEY), recs(q).length], [[raw], 1]);
}
{
  const has = p => [p.text('#result-warnings').includes('這次沒有存成功'), p.text('#reading').includes('太陽在')];
  const p = chart(open({ limit: 10 }), D, [9, 30]);
  eq('沒有舊紀錄、存不進去：結果上方說明沒存成功，判讀照常', [p.get(KEY), has(p)], [null, [true, true]]);
  chart(p, D); eq('時間不詳的說明與存檔提示同時顯示', [has(p)[0], p.text('#result-warnings').includes('出生時間不詳')], [true, true]);
  const raw = chart(open(), D, [9, 30]).get(KEY), q = chart(open({ store: { [KEY]: raw }, limit: raw.length + 5 }), D);
  eq('已有紀錄、存不進去：說明沒存成功，舊紀錄不變', [q.get(KEY), has(q)], [raw, [true, true]]);
  chart(q, D, [9, 30]); eq('輸入已在紀錄裡：不需要再存，沒有提示', has(q), [false, true]);
  eq('平常存成功時沒有提示', has(chart(open(), D)), [false, true]);
}
done();
