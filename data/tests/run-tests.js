/* 紀錄保護測試：node data/tests/run-tests.js（免安裝套件） */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..', '..');
const code = fs.readFileSync(path.join(root, 'data', 'record-guard.js'), 'utf8');
let pass = 0, fail = 0;
function eq(name, a, b) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x === y) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + '\n     實際 ' + x + '\n     預期 ' + y); }
}
/* 假的 localStorage：limit 是可用字數，garble 模擬寫入後讀回內容不同 */
function open(raw, { type = 'array', limit = Infinity, garble = false, before = {} } = {}) {
  class Storage {
    getItem(k) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; }
    setItem(k, v) {
      const used = Object.keys(this).reduce((n, x) => n + (x === k ? 0 : this[x].length), 0);
      if (used + String(v).length > limit) throw new Error('QuotaExceededError');
      this[k] = garble && k.includes('-damaged-') ? String(v).slice(1) : String(v);
    }
    removeItem(k) { delete this[k]; }
  }
  const ls = Object.assign(new Storage(), before); if (raw !== null) ls.k = raw;
  const ctx = vm.createContext({ Storage, localStorage: ls, document: { currentScript: { dataset: { key: 'k', type } }, readyState: 'loading', addEventListener() {}, body: null } });
  ctx.window = ctx;
  vm.runInContext(code, ctx);
  const write = v => { try { ls.setItem('k', v); return true; } catch (e) { return false; } };
  return { ls, write, guard: ctx.RecordGuard, main: () => ls.getItem('k'), copies: () => Object.keys(ls).filter(k => k.startsWith('k-damaged-')).map(k => ls[k]) };
}

for (const [name, raw, type] of [['沒有紀錄', null], ['空清單', '[]'], ['正常清單', '[{"id":1}]'], ['正常物件', '{"games":1}', 'object']]) {
  const p = open(raw, { type }); eq(name + '：不更動', [p.main(), p.copies(), p.write('[]')], [raw, [], true]);
}
for (const [name, raw, type] of [['JSON 截斷', '[{"id":"old"'], ['空字串', ''], ['清單變成物件', '{"a":1}'], ['物件變成清單', '[1]', 'object']]) {
  const p = open(raw, { type }); eq(name + '：另存原文後可寫新紀錄', [p.main(), p.copies(), p.write('[]')], [null, [raw], true]);
}
{
  const raw = '[{"id":1},null,{"id":2}]', p = open(raw);
  eq('只有一筆壞掉：完好的留下，原文另存', [p.main(), p.copies()], ['[{"id":1},{"id":2}]', [raw]]);
}
{
  const p = open('[{"id":"old"', { limit: 15 });
  eq('空間不足無法另存：原文留著並擋下寫入', [p.main(), p.copies(), p.write('[]'), p.main()], ['[{"id":"old"', [], false, '[{"id":"old"']);
  p.ls.setItem('x', '1'); eq('只擋這個鍵名，不影響其他資料', p.ls.getItem('x'), '1');
}
{
  const p = open('[{"id":"old"', { garble: true });
  eq('另存後讀回不一致：原文留著並擋下寫入', [p.main(), p.write('[]')], ['[{"id":"old"', false]);
}
{
  const p = open('[{"id":"old"', { before: { 'k-damaged-1': '[{"id":"old"' } });
  eq('同樣內容不重複另存', p.copies().length, 1);
}
{
  const raw = '[{"id":1},{"x":2}]', p = open(raw);
  eq('工具要求備份：成功', [p.guard.backup(), p.guard.backup(), p.main(), p.copies()], [true, true, raw, [raw]]);
  const q = open(raw, { limit: 20 });
  eq('工具要求備份：失敗就擋下寫入', [q.guard.backup(), q.write('[]'), q.main()], [false, false, raw]);
}

/* 各頁都在自己的程式之前載入，鍵名與程式相同 */
for (const [page, src, type = 'array'] of [['coin.html', 'enrich.js'], ['divination', 'app.js'], ['bazi', 'app.js'], ['ziwei', 'app.js'], ['vedic', 'index.html'],
  ['feixing', 'index.html'], ['qian', 'index.html'], ['name', 'index.html'], ['maya', 'index.html'], ['rune', 'index.html'], ['geomancy', 'app.js'], ['tarot', 'app.js'], ['sibilla', 'app.js'], ['monopoly', 'app.js', 'object']]) {
  const dir = page.endsWith('.html') ? '' : page, rd = f => fs.readFileSync(path.join(root, dir, f), 'utf8');
  const html = rd(dir ? 'index.html' : page), body = html.slice(html.indexOf('<body'));
  const first = body.match(/<script[^>]*>/)[0], key = (first.match(/data-key="([^"]+)"/) || [])[1];
  const used = (rd(src).match(/\b(?:LS_)?KEY\s*=\s*["']([^"']+)["']|const key = '([^']+)'/) || []).slice(1).find(Boolean);
  eq(page + '：最先載入、鍵名與類型正確', [/src="(\.\.\/)?data\/record-guard\.js"/.test(first), key, (first.match(/data-type="([^"]+)"/) || [])[1]], [true, used, type]);
}
console.log('\n通過 ' + pass + '，失敗 ' + fail);
process.exitCode = fail ? 1 : 0;
