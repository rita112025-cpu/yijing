/* 玄空飛星頁測試：node feixing/tests/run-tests.js（免安裝套件，用最小的假 DOM 執行頁面內的程式） */
'use strict';
process.env.TZ = 'Asia/Taipei';
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
let pass = 0, fail = 0;
function eq(name, a, b) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x === y) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + '\n     實際 ' + x + '\n     預期 ' + y); }
}
function open(iso) {
  const els = {}, mem = {};
  const make = () => ({ value: '', hidden: false, style: {}, on: {}, kids: [], textContent: '', innerHTML: '',
    classList: { add() {}, toggle() {} }, setAttribute() {}, select() {},
    appendChild(k) { this.kids.push(k); }, addEventListener(t, f) { this.on[t] = f; } });
  const $ = id => els[id] || (els[id] = make());
  for (const m of html.matchAll(/id="([^"]+)"([^>]*)>/g)) $(m[1]).hidden = /\bhidden\b/.test(m[2]);
  $('period').value = '9';
  const fixed = new Date(iso).getTime();
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
  const ctx = vm.createContext({ Date: FakeDate, navigator: {}, document: { getElementById: $, createElement: make },
    localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } } });
  vm.runInContext(code, ctx);
  return { $, ctx, click: id => $(id).on.click(), records: () => JSON.parse(mem['feixing-records'] || '[]') };
}

/* 紀錄日期用使用者當地日期 */
for (const [name, iso, day] of [
  ['台灣 00:00', '2026-12-26T16:00:00Z', '2026-12-27'],
  ['台灣 07:59', '2026-12-26T23:59:00Z', '2026-12-27'],
  ['台灣 08:00', '2026-12-27T00:00:00Z', '2026-12-27'],
  ['台灣 23:59', '2026-12-27T15:59:00Z', '2026-12-27'],
  ['台灣元旦 07:00', '2026-12-31T23:00:00Z', '2027-01-01'],
]) { const p = open(iso); p.click('save'); eq('紀錄日期 ' + name, p.records()[0].date, day); }

/* 只顯示目前盤別的選單 */
{
  const p = open('2026-12-27T04:00:00Z'), shown = () => ['year', 'month', 'house'].filter(m => !p.$('ctrl-' + m).hidden);
  eq('初始只有年盤選單', shown(), ['year']);
  for (const m of ['month', 'house', 'year']) { p.click('tab-' + m); eq('切到 ' + m + ' 只剩一組選單', shown(), [m]); }
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  eq('hidden 不會被 display:flex 蓋掉', /\[hidden\]\s*\{\s*display:\s*none\s*!important/.test(css), true);
}

/* 排盤基本值（與頁面「排法說明」所列一致） */
{
  const { ctx } = open('2026-12-27T04:00:00Z');
  eq('年星入中 2024–2027', [2024, 2025, 2026, 2027].map(y => ctx.yearCenter(y)), [3, 2, 1, 9]);
  eq('正月入中 子年／丑年／寅年', [2020, 2021, 2022].map(y => ctx.monthCenter(y, 1)), [8, 5, 2]);
  const full = c => Object.values(c).sort().join('');
  let bad = 0, n = 0;
  for (let y = 1900; y <= 2100; y++) for (let m = 1; m <= 12; m++) { n++; if (full(ctx.fly(ctx.monthCenter(y, m), 1)) !== '123456789') bad++; }
  for (const period of [8, 9]) for (const mt of Object.keys(ctx.MTN)) {
    const h = ctx.houseChart(period, mt); n++;
    if ([h.yun, h.shan, h.xiang].some(c => full(c) !== '123456789') || ctx.facingMountain(h.facing) !== mt) bad++;
  }
  eq('月盤與宅盤九星不重複、坐向互為對面（' + n + ' 張）', bad, 0);
}
/* 宅盤：與 reference.json 的現成盤逐宮比對（來源列在檔內） */
{
  const ref = require('./reference.json'), { houseChart, MTN } = open('2026-12-27T04:00:00Z').ctx;
  const grid = ['xun', 'li', 'kun', 'zhen', 'center', 'dui', 'gen', 'kan', 'qian'];
  const pattern = h => {
    const sit = MTN[h.mountain].palace, face = MTN[h.facing].palace, on = (star, p) => star[p] === h.period;
    return on(h.shan, sit) && on(h.xiang, face) ? '旺山旺向' : on(h.shan, face) && on(h.xiang, sit) ? '上山下水'
      : on(h.shan, face) && on(h.xiang, face) ? '雙星會向' : on(h.shan, sit) && on(h.xiang, sit) ? '雙星會坐' : '無';
  };
  for (const p of [8, 9]) {
    const all = Object.keys(ref.盤面[p]), charts = all.map(m => houseChart(p, m));
    eq(p + ' 運 24 山齊全', all.length, 24);
    eq(p + ' 運 24 盤九宮的山、運、向星與參考盤不符的坐山', all.filter((m, i) => grid.map(g => '' + charts[i].shan[g] + charts[i].yun[g] + charts[i].xiang[g]).join(' ') !== ref.盤面[p][m]), []);
    eq(p + ' 運 24 山格局與參考表不符的坐山', all.filter((m, i) => pattern(charts[i]) !== ref.格局[p][m]), []);
  }
}

console.log('\n通過 ' + pass + '，失敗 ' + fail);
process.exitCode = fail ? 1 : 0;
