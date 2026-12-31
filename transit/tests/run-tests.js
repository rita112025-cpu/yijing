/* 行運占星測試：node transit/tests/run-tests.js（免安裝套件，用 data/tests/mini-dom.js） */
'use strict';
const fs = require('fs'), path = require('path');
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter();
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const natalSrc = html.match(/var NatalCore=[\s\S]*?\n\}\)\(\);\n/)[0];
const NatalCore = eval(natalSrc.replace('var NatalCore=', ''));
const transitSrc = html.match(/var TransitCore=[\s\S]*?\n\}\)\(\);\n/)[0];
const TransitCore = eval(transitSrc.replace('var TransitCore=', ''));

/* 錨點一：2026-12-30 12:00 UTC+8 太陽在摩羯座約 8–9°（黃經 278–279°） */
{
  const jd = NatalCore.julianDay(2026, 12, 30, 12 - 8);
  const sun = NatalCore.lonAt('太陽', (jd - 2451545) / 36525);
  eq('錨點 2026-12-30 太陽摩羯座 8–9°', sun > 278 && sun < 279.5, true);
}
/* 錨點二：2024-04-08 日全食，太陽與月亮合相於牡羊座約 19°（黃經約 19°） */
{
  const jd = NatalCore.julianDay(2024, 4, 8, 18.3);
  const T = (jd - 2451545) / 36525;
  const sun = NatalCore.lonAt('太陽', T), moon = NatalCore.lonAt('月亮', T);
  const sep = Math.abs(((sun - moon + 540) % 360) - 180);
  eq('錨點 2024-04-08 日食日月合相', sep < 1 && sun > 18 && sun < 20.5, true);
}
/* 容許度分級與六分減 2° */
eq('容許度日月 8', [TransitCore.orbLimit('太陽', '合相'), TransitCore.orbLimit('月亮', '四分')], [8, 8]);
eq('容許度水金火 6', TransitCore.orbLimit('火星', '三分'), 6);
eq('容許度木土 5', TransitCore.orbLimit('土星', '對分'), 5);
eq('容許度天海冥 3', TransitCore.orbLimit('冥王星', '合相'), 3);
eq('六分減 2', [TransitCore.orbLimit('太陽', '六分'), TransitCore.orbLimit('冥王星', '六分')], [6, 1]);

/* 相位判定：邊界內成立、邊界外不成立、入相出相 */
function oneAspect(tLon, tLater, nLon, tName) {
  return TransitCore.aspects(
    [{ name: tName || '太陽', glyph: '☉', lon: tLon, lonLater: tLater, retro: false }],
    [{ name: '月亮', glyph: '☽', lon: nLon }]);
}
eq('合相邊界內成立', oneAspect(7.9, 8.4, 0).length, 1);
eq('合相邊界外不成立', oneAspect(8.1, 8.6, 0).length, 0);
eq('入相判定', oneAspect(355, 355.5, 0)[0].applying, true);
eq('出相判定', oneAspect(5, 5.5, 0)[0].applying, false);
eq('外行星容許度較嚴', oneAspect(4, 4, 0, '冥王星').length, 0);
eq('六分相成立', oneAspect(58, 58.5, 0)[0].name, '六分');

/* 頁面操作：計算、相位表、複製、紀錄 */
function fill(p, unknown) {
  p.$('#in-year').value = '1990'; p.$('#in-month').value = '6'; p.$('#in-day').value = '15';
  p.$('#in-hour').value = '10'; p.$('#in-minute').value = '30'; p.$('#in-tz').value = '8';
  if (unknown) { p.$('#in-unknown').checked = true; p.$('#in-unknown').dispatchEvent(new p.ctx.Event('change')); }
  p.$('#tr-date').value = '2026-12-30'; p.$('#tr-time').value = '12:00'; p.$('#tr-tz').value = '8';
  p.$('#transit-form').dispatchEvent(new p.ctx.Event('submit'));
}
{
  const p = openPage('transit');
  fill(p, false);
  eq('結果顯示', p.$('#result').classList.contains('hidden'), false);
  eq('行運表含太陽摩羯座', p.text('#transit-table').includes('摩羯座'), true);
  eq('相位表有入相或出相', /入相|出相|精確/.test(p.text('#aspect-table')), true);
  eq('已知時間列上升天頂', p.text('#transit-table').includes('上升') && p.text('#transit-table').includes('天頂'), true);
  p.$('#btn-copy').click();
  eq('複製給 AI 含系統名與象徵聲明',
    p.copied.length === 1 && p.copied[0].includes('行運') && p.copied[0].includes('象徵性詮釋'), true);
  eq('紀錄已存', JSON.parse(p.get('transit-records-v1')).length, 1);
}
/* 時間不詳：上升天頂全面抑制（表格、判讀、紀錄、複製） */
{
  const p = openPage('transit');
  fill(p, true);
  const table = p.text('#aspect-table') + p.text('#transit-table');
  eq('時間不詳相位表無上升天頂', !table.includes('本命上升') && !table.includes('本命天頂') && !table.includes('ASC'), true);
  eq('時間不詳判讀無上升天頂相位', !/行運\S+本命(上升|天頂)/.test(p.text('#reading')), true);
  p.$('#btn-copy').click();
  eq('時間不詳複製文字無上升天頂度數',
    p.copied[0].includes('上升與天頂不列') && !/本命上升 ASC：\S+座/.test(p.copied[0]), true);
  const rec = JSON.parse(p.get('transit-records-v1'))[0];
  eq('時間不詳紀錄摘要無上升度數', rec.summary.includes('上升與天頂不列'), true);
}
/* clipboard 失敗走文字框 fallback */
{
  const p = openPage('transit');
  p.ctx.navigator.clipboard = undefined;
  fill(p, false);
  p.$('#btn-copy').click();
  eq('複製 fallback 文字框出現', p.$('#copy-fallback').value.includes('行運'), true);
}
/* 損壞紀錄：原文另存、不覆蓋、新紀錄可寫 */
{
  const p = openPage('transit', { store: { 'transit-records-v1': '[{"name":' } });
  eq('損壞紀錄已另存', p.damaged('transit-records-v1'), ['[{"name":']);
  fill(p, false);
  eq('損壞後仍可存新紀錄', JSON.parse(p.get('transit-records-v1')).length, 1);
  eq('另存原文未被覆蓋', p.damaged('transit-records-v1'), ['[{"name":']);
}
/* 鍵盤與基本面 */
{
  const p = openPage('transit');
  eq('計算按鈕是原生 button', p.$('#btn-calc').tag, 'button');
  eq('頁面有 focus-visible 樣式', html.includes(':focus-visible'), true);
  eq('回主站連結存在', html.includes('href="../"'), true);
  eq('不預填出生年', p.$('#in-year').value, '');
  eq('行運日期預設有值', /^\d{4}-\d{2}-\d{2}$/.test(p.$('#tr-date').value), true);
}
done();
