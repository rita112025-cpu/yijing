/* 人類圖測試：node humandesign/tests/run-tests.js（免安裝套件，用 data/tests/mini-dom.js） */
'use strict';
const fs = require('fs'), path = require('path');
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter();
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const coreSrc = html.match(/var HDCore=[\s\S]*?module\.exports=HDCore;\n/)[0];
const HD = eval(coreSrc.replace('module.exports=HDCore', 'HDCore'));

/* 閘門序列與通道表完整性 */
eq('閘門序列 64 個不重複', [HD.GATE_SEQ.length, new Set(HD.GATE_SEQ).size], [64, 64]);
eq('通道 36 條', HD.CHANNELS.length, 36);
eq('九中心閘門合計 64', Object.values(HD.CENTERS).reduce((n, c) => n + c.gates.length, 0), 64);
eq('每條通道連接兩個不同中心', HD.CHANNELS.every(c => HD.GATE_CENTER[c[0]] !== HD.GATE_CENTER[c[1]]), true);
eq('41 號閘門始於黃經 302°', HD.gateLine(302), { gate: 41, line: 1, edge: 0 });
eq('302° 前一瞬是 60 號閘門 6 爻', [HD.gateLine(301.99).gate, HD.gateLine(301.99).line], [60, 6]);
eq('春分點 0° 在 25 號閘門', HD.gateLine(0).gate, 25);

/* 公開範例對照（類型/權威/角色/定義/通道） */
function chartAt(y, mo, d, ut) { return HD.chart(HD.julianDay(y, mo, d, ut)); }
function summary(c) {
  return [c.type, c.authority, c.profile, c.definition,
    c.channels.map(x => x.join('-')).sort().join(' '),
    Object.keys(c.defined).sort().join(',')];
}
/* Ra Uru Hu：1948-04-09 00:05 EST（蒙特婁），公開圖為顯示者 5/1 脾權威單一定義 */
eq('範例 Ra Uru Hu', summary(chartAt(1948, 4, 9, 5 + 5 / 60)),
  ['顯示者', '脾權威（直覺）', '5/1', '單一定義', '10-20 10-57 20-57 25-51 43-23', 'ajna,g,heart,spleen,throat']);
/* 公開計算器範例：1995-07-14 13:30 UT，生產者薦骨權威 1/4 單一定義，太陽 62.1/42.4 */
{
  const c = chartAt(1995, 7, 14, 13.5);
  eq('範例 1995-07-14', summary(c),
    ['生產者', '薦骨權威', '1/4', '單一定義', '27-50 3-60 9-52', 'root,sacral,spleen']);
  eq('範例 1995 太陽閘門', [c.pers[0].gate + '.' + c.pers[0].line, c.des[0].gate + '.' + c.des[0].line], ['62.1', '42.4']);
}
/* 公開教學範例：1989-12-19 15:30 UTC，生產者情緒權威 6/2 二分定義，十字 11/12｜46/25 */
{
  const c = chartAt(1989, 12, 19, 15.5);
  eq('範例 1989-12-19', [c.type, c.authority, c.profile, c.definition, c.cross.join('/')],
    ['生產者', '情緒權威', '6/2', '二分定義', '11/12/46/25']);
}
/* 公開範例：1989-01-19 19:17 EST，生產者情緒權威 4/6 二分定義，通道 1-8 3-60 6-59 10-20 11-56 */
eq('範例 1989-01-19', summary(chartAt(1989, 1, 20, 17 / 60)),
  ['生產者', '情緒權威', '4/6', '二分定義', '1-8 10-20 11-56 3-60 6-59', 'ajna,g,root,sacral,solar,throat']);

/* 設計時刻：太陽黃經恰退 88° */
{
  const jd = HD.julianDay(2000, 6, 15, 4);
  const diff = ((HD.lonAt('太陽', jd) - HD.lonAt('太陽', HD.designJD(jd)) + 540) % 360) - 180;
  eq('設計太陽退 88°', Math.abs(diff - 88) < 1e-6, true);
}

/* 頁面操作：計算、時間不詳抑制、複製、紀錄 */
{
  const p = openPage('humandesign');
  p.$('#date').value = '1995-07-14'; p.$('#time').value = '21:30'; p.$('#tz').value = '8';
  p.$('#calcBtn').click();
  eq('頁面算出範例類型', p.text('#result').includes('生產者') && p.text('#result').includes('薦骨權威'), true);
  eq('頁面有 Bodygraph 圖', p.$('#result').innerHTML.includes('<svg'), true);
  p.$('#copyBtn').click();
  eq('複製給 AI 含系統名與象徵聲明',
    p.copied.length === 1 && p.copied[0].includes('人類圖') && p.copied[0].includes('象徵性詮釋'), true);
  p.$('#saveBtn').click();
  eq('紀錄已存', JSON.parse(p.get('humandesign-records')).length, 1);
  eq('紀錄清單顯示', p.text('#records').includes('生產者'), true);
}
{
  const p = openPage('humandesign');
  p.$('#date').value = '1995-07-14'; p.$('#unknownTime').checked = true;
  p.$('#calcBtn').click();
  const t = p.text('#result');
  eq('時間不詳不給類型結論', t.includes('不計算類型') && !t.includes('薦骨權威') && !t.includes('人生角色 1'), true);
  eq('時間不詳無複製按鈕', p.$('#copyBtn'), null);
}
{
  /* clipboard 失敗走文字框 fallback：拿掉 navigator.clipboard 後重開 */
  const p = openPage('humandesign');
  p.ctx.navigator.clipboard = undefined;
  p.$('#date').value = '1995-07-14'; p.$('#time').value = '21:30'; p.$('#tz').value = '8';
  p.$('#calcBtn').click(); p.$('#copyBtn').click();
  eq('複製 fallback 文字框出現', !!p.$('#copyArea') && p.$('#copyArea').value.includes('人類圖'), true);
}
{
  /* 損壞紀錄：原文另存、不覆蓋、新紀錄可寫 */
  const p = openPage('humandesign', { store: { 'humandesign-records': '[{"date":' } });
  eq('損壞紀錄已另存', p.damaged('humandesign-records'), ['[{"date":']);
  p.$('#date').value = '1995-07-14'; p.$('#time').value = '21:30'; p.$('#tz').value = '8';
  p.$('#calcBtn').click(); p.$('#saveBtn').click();
  eq('損壞後仍可存新紀錄', JSON.parse(p.get('humandesign-records')).length, 1);
  eq('另存原文未被覆蓋', p.damaged('humandesign-records'), ['[{"date":']);
}
{
  /* 鍵盤：按鈕為原生 button，可聚焦；focus 樣式存在 */
  const p = openPage('humandesign');
  eq('計算按鈕是原生 button', p.$('#calcBtn').tag, 'button');
  eq('頁面有 focus-visible 樣式', html.includes(':focus-visible'), true);
  eq('回主站連結存在', html.includes('href="../"'), true);
  eq('不預填出生日期', p.$('#date').value, '');
}
done();
