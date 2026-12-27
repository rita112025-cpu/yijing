/* 觀音靈籤頁測試：node qian/tests/run-tests.js（免安裝套件，用最小的假 DOM 執行頁面內的程式） */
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
function open(iso, draws) {
  const els = {}, mem = {};
  const make = () => ({ value: '', hidden: false, disabled: false, kids: [], textContent: '', innerHTML: '',
    classList: { add() {}, remove() {} }, appendChild(k) { this.kids.push(k); } });
  const $ = id => els[id] || (els[id] = make());
  $('cat').value = '工作';
  const fixed = new Date(iso).getTime();
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
  const ctx = vm.createContext({ Date: FakeDate, Uint32Array, navigator: {}, setTimeout: f => f(),
    crypto: { getRandomValues: a => { a[0] = draws.shift(); } }, document: { getElementById: $, createElement: make },
    localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } } });
  vm.runInContext(code + '\n;globalThis.T={DATA,INTERP};', ctx);
  return { $, T: ctx.T, records: () => JSON.parse(mem['guanyin-qian-records'] || '[]') };
}

/* 抽籤、擲出聖筊、存檔；日期用使用者當地日期 */
for (const [name, iso, day] of [
  ['台灣 00:00', '2026-12-26T16:00:00Z', '2026-12-27'],
  ['台灣 07:59', '2026-12-26T23:59:00Z', '2026-12-27'],
  ['台灣 08:00', '2026-12-27T00:00:00Z', '2026-12-27'],
  ['台灣 23:59', '2026-12-27T15:59:00Z', '2026-12-27'],
  ['台灣元旦 07:00', '2026-12-31T23:00:00Z', '2027-01-01'],
]) {
  const p = open(iso, [41, 0, 1]); p.$('drawBtn').onclick(); p.$('jiaoBtn').onclick();
  eq('紀錄日期 ' + name, p.records().map(r => [r.n, r.date]), [[42, day]]);
}
{
  const p = open('2026-12-27T04:00:00Z', [41, 0, 0]); p.$('drawBtn').onclick(); p.$('jiaoBtn').onclick();
  eq('沒有聖筊就不存紀錄', p.records(), []);
  const { DATA, INTERP } = p.T;
  eq('籤號為 1–100 依序不缺', DATA.map(d => d.n), Array.from({ length: 100 }, (_, i) => i + 1));
  eq('每籤四句、有大意且類型有解讀', DATA.filter(d => d.lines.length !== 4 || d.lines.some(l => !l) || !d.gist || !INTERP[d.tone]).map(d => d.n), []);
}
console.log('\n通過 ' + pass + '，失敗 ' + fail);
process.exitCode = fail ? 1 : 0;
