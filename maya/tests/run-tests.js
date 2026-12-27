/* 瑪雅卓爾金曆頁測試：node maya/tests/run-tests.js（免安裝套件，用最小的假 DOM 執行頁面內的程式） */
'use strict';
process.env.TZ = 'Asia/Taipei';
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const guard = fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'record-guard.js'), 'utf8');
const KEY = 'maya-records';
let pass = 0, fail = 0;
function eq(name, a, b) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x === y) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + '\n     實際 ' + x + '\n     預期 ' + y); }
}
/* raw：開啟頁面前已存在的紀錄原文；view：矩陣可見寬度（格寬 44、間距 3）；limit：可用字數 */
function open({ iso = '2026-12-27T04:00:00Z', raw = null, view = 285, limit = Infinity } = {}) {
  const els = {};
  const make = () => {
    const cls = new Set();
    return { value: '', dataset: {}, on: {}, children: [], textContent: '', innerHTML: '', scrollLeft: 0, clientWidth: view, offsetWidth: 44,
      classList: { toggle(c, v) { if (v) cls.add(c); else cls.delete(c); }, contains: c => cls.has(c) },
      get offsetLeft() { return this.col * 47 + 3; },
      appendChild(k) { k.col = this.children.length % 13; this.children.push(k); }, addEventListener(t, f) { this.on[t] = f; } };
  };
  const $ = id => els[id] || (els[id] = make());
  class Storage {
    getItem(k) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; }
    setItem(k, v) {
      const used = Object.keys(this).reduce((n, x) => n + (x === k ? 0 : this[x].length), 0);
      if (used + String(v).length > limit) throw new Error('QuotaExceededError');
      this[k] = String(v);
    }
    removeItem(k) { delete this[k]; }
  }
  const ls = new Storage(); if (raw !== null) ls[KEY] = raw;
  const fixed = new Date(iso).getTime();
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
  const ctx = vm.createContext({ Date: FakeDate, Storage, localStorage: ls, navigator: {},
    document: { currentScript: { dataset: { key: KEY, type: 'array' } }, readyState: 'loading', addEventListener() {}, body: null, getElementById: $, createElement: make } });
  ctx.window = ctx;
  vm.runInContext(guard, ctx);
  vm.runInContext(code, ctx);
  return { $, ctx, kin: (y, m, d) => ctx.kinOf(y, m, d), main: () => ls.getItem(KEY),
    copies: () => Object.keys(ls).filter(k => k.startsWith(KEY + '-damaged-')).map(k => ls[k]),
    query(date) { $('dateInput').value = date; $('queryBtn').on.click(); } };
}
const dates = p => JSON.parse(p.main() || '[]').map(r => r.date);

/* 日期換算 */
{
  const p = open(), k = (...a) => { const r = p.kin(...a); return [r.kin, r.tone, p.ctx.DAYS[r.dayIdx][0]]; };
  eq('錨點 2012-12-21 ＝ KIN 160、4 Ajaw', k(2012, 12, 21), [160, 4, 'Ajaw']);
  eq('2012-12-20 ＝ 3 Kawak', k(2012, 12, 20), [159, 3, 'Kawak']);
  eq('2026-12-27 ＝ KIN 79、1 Kawak', k(2026, 12, 27), [79, 1, 'Kawak']);
  eq('閏日照常計入', [p.kin(2024, 2, 28).kin, p.kin(2024, 2, 29).kin, p.kin(2024, 3, 1).kin], [86, 87, 88]);
  const start = Date.UTC(1900, 0, 1), anchor = Date.UTC(2012, 11, 21), bad = [];
  let days = 0;
  for (let t = start; t <= Date.UTC(2100, 11, 31); t += 864e5) {
    const d = new Date(t), n = Math.round((t - anchor) / 864e5), m = (a, b) => ((a % b) + b) % b;
    const r = p.kin(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()), kin = m(159 + n, 260) + 1;
    if (r.kin !== kin || r.tone !== m(3 + n, 13) + 1 || r.dayIdx !== m(19 + n, 20) || r.waveStartKin !== kin - r.tone + 1 || r.waveIdx !== (r.waveStartKin - 1) % 20) bad.push(d.toISOString().slice(0, 10));
    days++;
  }
  eq('1900–2100 逐日與從錨點數日子相符（' + days + ' 天）', bad, []);
}

/* 說明文字裡的 Dreamspell 差距。右欄是 yokai.jp 的 Dreamspell 頁面在 2026-12-27 查到的 KIN */
{
  const p = open(), leaps = (a, b) => { let n = 0; for (let y = a; y <= b; y++) if (new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1) n++; return n; };
  const gap = y => 44 + (y < 2024 ? leaps(y + 1, 2024) : -leaps(2025, y)); // 只用於 3 月以後的日期
  for (const [y, m, d, ds] of [[1946, 7, 27, 150], [1970, 7, 21, 64], [2024, 7, 11, 4], [2027, 7, 13, 61]])
    eq('Dreamspell 差距規則 ' + y + '-' + m + '-' + d, (p.kin(y, m, d).kin + gap(y) - 1) % 260 + 1, ds);
  eq('頁面例子與換算一致', [html.includes('2026-12-27 本站是 KIN 79，Dreamspell 是 KIN 123'), p.kin(2026, 12, 27).kin + gap(2026)], [true, 123]);
  eq('不再寫「差幾天」', html.includes('差幾天'), false);
}

/* 矩陣 */
{
  const p = open({ iso: '2026-12-26T16:00:00Z' }), cells = p.$('matrix').children, on = () => cells.filter(c => c.classList.contains('on')).map(c => c.dataset.kin);
  const box = p.$('matrixScroll'), seen = c => c.offsetLeft >= box.scrollLeft && c.offsetLeft + c.offsetWidth <= box.scrollLeft + box.clientWidth;
  eq('260 格各出現一次', cells.map(c => c.dataset.kin).sort((a, b) => a - b), Array.from({ length: 260 }, (_, i) => i + 1));
  eq('開啟時標出今天（台灣午夜剛過）', on(), [79]);
  const hidden = [];
  for (const c of cells) { c.on.click(); if (on().join() !== String(c.dataset.kin) || !seen(c)) hidden.push(c.dataset.kin); }
  eq('點任一格都只標出該格，且格子在可見範圍', hidden, []);
  cells[0].on.click(); const at = box.scrollLeft; cells[1].on.click();
  eq('格子本來就看得到時不捲動', box.scrollLeft, at);
  eq('點矩陣不會存紀錄', p.main(), null);
  const css = html.match(/@media \(max-width:679px\)\{([\s\S]*?)\n\}/)[1];
  eq('窄螢幕每格至少 44px，且只有矩陣外框可左右捲動', [/\.matrix\{[^}]*minmax\(44px,1fr\)/.test(css), /\.mscroll\{[^}]*overflow-x:auto/.test(html), /id="matrixScroll"><div class="matrix" id="matrix">/.test(html)], [true, true, true]);
}

/* 紀錄 */
const old = '{"date":"2020-01-02","kin":106,"tone":2,"day":"Kimi"}', half = '{"date":"2020-01-03"}';
{
  const p = open({ raw: '[' + old + ']' }); p.query('2026-12-27');
  eq('原有紀錄保留，新紀錄排在前面', [dates(p), p.copies()], [['2026-12-27', '2020-01-02'], []]);
  p.query('2020-01-02'); eq('同一天不重複', dates(p), ['2020-01-02', '2026-12-27']);
  p.$('records').children.slice(-2)[0].children[0].on.click(); eq('刪除一筆', dates(p), ['2026-12-27']);
}
{
  const p = open(); p.query('0999-05-06'); p.query('2026-12-27');
  eq('西元 1000 年以前的紀錄也算完好', [dates(p), p.copies()], [['2026-12-27', '999-05-06'], []]);
}
for (const [name, raw] of [['JSON 截斷', '[{"date":"2020-01'], ['是物件不是清單', '{"a":1}'], ['是文字不是清單', '"abc"']]) {
  const p = open({ raw }); p.query('2026-12-27');
  eq('損壞紀錄（' + name + '）：原文另存，新紀錄照常', [dates(p), p.copies()], [['2026-12-27'], [raw]]);
}
for (const [name, bad] of [['空值', 'null'], ['缺欄位', half]]) {
  const raw = '[' + old + ',' + bad + ']', p = open({ raw }); p.query('2026-12-27');
  eq('只有一筆壞掉（' + name + '）：完好的留下，原文另存', [dates(p), p.copies()], [['2026-12-27', '2020-01-02'], [raw]]);
}
for (const [name, raw] of [['JSON 截斷', '[{"date":"2020-01'], ['缺欄位', '[' + old + ',' + half + ']']]) {
  const p = open({ raw, limit: Math.floor(raw.length * 1.5) }); p.query('2026-12-27');
  eq('空間不足無法另存（' + name + '）：原文不被蓋掉', [p.main(), p.copies()], [raw, []]);
}
{
  const msg = p => p.$('saveMsg').textContent.includes('這次沒有存成功'), shown = p => p.$('result').innerHTML.includes('KIN 79');
  const p = open({ limit: 10 }); eq('開啟頁面時沒有存檔提示', msg(p), false);
  p.query('2026-12-27'); eq('沒有舊紀錄、存不進去：顯示提示，結果照常', [p.main(), msg(p), shown(p)], [null, true, true]);
  p.$('nextBtn').on.click(); eq('換到不存紀錄的日期：提示消失', msg(p), false);
  const raw = '[' + old + ']', q = open({ raw, limit: raw.length + 5 }); q.query('2026-12-27');
  eq('已有紀錄、存不進去：顯示提示，舊紀錄不變', [q.main(), msg(q)], [raw, true]);
  const r = open(); r.query('2026-12-27');
  eq('平常存成功時沒有提示', [dates(r), msg(r)], [['2026-12-27'], false]);
}
console.log('\n通過 ' + pass + '，失敗 ' + fail);
process.exitCode = fail ? 1 : 0;
