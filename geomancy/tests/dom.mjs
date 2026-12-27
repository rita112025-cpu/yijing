/* 以 jsdom 跑整頁操作（不含版面與真實觸控）：node tests/dom.mjs <jsdom 模組路徑> [輸出靜態畫面的資料夾] */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const { JSDOM, VirtualConsole } = createRequire(import.meta.url)(process.argv[2]), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[3];
const rd = f => fs.readFileSync(path.join(root, f), 'utf8'), wait = ms => new Promise(r => setTimeout(r, ms));
let ok = 0; const bad = [], errs = []; const t = (n, c, x = '') => { if (c) ok++; else bad.push(n + (x ? '｜' + x : '')); };
const html = rd('index.html').replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>' + rd(f) + '</script>');
const open = (init = () => {}) => { const vc = new VirtualConsole(); vc.on('jsdomError', e => errs.push(e.message)); const copied = [];
  const d = new JSDOM(html, { url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    w.matchMedia = () => ({ matches: true }); w.Element.prototype.scrollIntoView = () => {}; w.crypto.getRandomValues || (w.crypto = globalThis.crypto);
    Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: async s => { copied.push(s); } } }); init(w); } });
  const w = d.window, $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)], click = s => (typeof s === 'string' ? $(s) : s).click();
  const set = (s, v) => { $(s).value = v; $(s).dispatchEvent(new w.Event(s === '#in-topic' ? 'change' : 'input', { bubbles: true })); };
  const ev = (type, o = {}) => { const e = new w.MouseEvent(type, { bubbles: true, button: 0, ...o }); $('#btn-hold').dispatchEvent(e); };
  const key = (type, k) => $('#btn-hold').dispatchEvent(new w.KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }));
  const dump = n => { if (out) { $$('textarea').forEach(e => e.textContent = e.value); $$('input').forEach(e => e.toggleAttribute('checked', e.checked)); fs.writeFileSync(path.join(out, n + '.html'), d.serialize().replace(/<script>[\s\S]*?<\/script>/g, '')); } };
  return { w, $, $$, click, set, ev, key, dump, copied, close: () => w.close() }; };
const vis = e => { for (; e && e.nodeType === 1; e = e.parentElement) if (e.hidden) return false; return true; };

{ const p = open(); const { $, $$ } = p; p.dump('open');
  t('16 圖形一覽', $$('.fig').length === 16); t('開頁時沒有盤', !vis($('#shield')) && !vis($('#result')) && vis($('#btn-hold')) && !vis($('#btn-quick')));
  for (let i = 0; i < 13; i++) { p.ev('pointerdown'); await wait(40 + i * 60); if (i === 12) { t('按住時按鈕換字', $('#btn-hold').textContent === '放開就停'); t('按住時點數增加', $$('.line.now .holes i').length >= 4); p.dump('hold'); } p.ev('pointerup'); p.ev('lostpointercapture'); p.click('#btn-hold'); }
  t('13 次按放正好 13 行，放開後的 click 不多算', $('#cast-status').textContent.includes('還有 3 行'), $('#cast-status').textContent);
  t('開始後不能換起盤方式', $('#m-quick').disabled); await wait(450);
  p.key('keydown', ' '); await wait(150); p.key('keyup', ' '); p.key('keydown', 'Enter'); await wait(100); p.key('keyup', 'Enter'); t('空白鍵與 Enter 各點一行', $('#cast-status').textContent.includes('還有 1 行'));
  await wait(450); p.click('#btn-hold'); t('只送 click 也能點完最後一行', vis($('#shield')) && $$('.cell:not([disabled])').length === 4);
  t('沙盤的點數、單雙、紅點一致', $$('.line').every(l => { const n = l.querySelectorAll('.holes i').length; return n >= 4 && n <= 21 && l.querySelector('.res').textContent === (n % 2 ? '單' : '雙') && l.querySelectorAll('i.r').length === (n % 2 ? 1 : 2); }));
  p.click('#btn-all'); p.click('#btn-copy'); await wait(20); const c = p.copied[0]; t('複製給 AI', c.includes('- 裁判') && c.includes('不要套用塔羅') && !/undefined|NaN/.test(c) && $('#copy-status').textContent.includes('已複製'));
  p.click('#btn-reset'); t('重新開始', !vis($('#shield')) && !vis($('#result')) && $$('.holes i').length === 0 && !$('#m-quick').disabled); p.close(); }

{ const p = open(); const { $, $$ } = p; p.set('#in-q', '接下來三個月，我該把心力放在哪裡？'); p.set('#in-topic', 'work'); p.click('#m-quick'); p.click('#btn-quick'); p.dump('mothers');
  const seen = []; while (vis($('#stepper'))) { p.click('#btn-next'); seen.push($('#detail h3').textContent.split('：')[0]); }
  t('逐步順序', seen.join() === '女一,女二,女三,女四,孫一,孫二,孫三,孫四,右證人,左證人,裁判,調和', seen.join());
  t('走完才出解讀，含所選面向', vis($('#result')) && $('#reading').textContent.includes('工作與學習')); p.click('[data-k=J]'); t('點裁判', $('#detail').textContent.includes('右證人加左證人') && $('#detail').textContent.includes('驗算') && $$('.cell.src').length === 2); p.dump('full');
  p.set('#in-topic', 'love'); t('換面向立即更新', $('#reading').textContent.includes('感情與人際') && !$('#reading').textContent.includes('工作與學習')); p.close(); }

{ const p = open(); const { $, $$ } = p; p.click('#m-manual'); [...'2222222212111111'].forEach((c, i) => c === '1' && p.click(`button.odd[data-i="${i}"]`)); p.dump('manual'); p.click('#btn-manual'); p.click('#btn-all');
  t('已知範例由畫面輸入，盤面名稱正確', $$('.cell b').map(e => e.textContent).join() === '人群,人群,女孩,道路,大幸運,憂傷,大幸運,大幸運,人群,紅,白,人群,紅,白,會合,會合');
  t('畫出的點正確', $$('.cell').map(c => [...c.querySelectorAll('.f span')].map(s => s.children.length).join('')).join() === '2222,2222,1211,1111,2211,2221,2211,2211,2222,2122,2212,2222,2122,2212,2112,2112');
  p.set('#in-q', '<img src=x onerror=alert(1)> 測試'); const L = () => p.w.localStorage.getItem('geomancy-records-v1'); p.click('#btn-save'); t('預設不存問題', !L().includes('測試') && $('#copy-status').textContent.includes('沒有存問題'));
  p.click('#keep-q'); p.click('#btn-save'); t('勾選才存，同一張盤只留一筆，標籤不會被執行', JSON.parse(L()).length === 1 && $('#records').textContent.includes('<img') && !$('#records img')); p.dump('saved');
  p.click('#btn-reset'); p.click('[data-a=view]'); t('打開記錄', vis($('#result')) && $('#result-q').textContent.includes('測試') && $$('.cell b')[15].textContent === '會合');
  p.click('[data-a=del]'); t('刪除先確認', $('[data-a=del]').textContent === '確定刪除' && JSON.parse(L()).length === 1); p.click('[data-a=del]'); t('刪除', JSON.parse(L()).length === 0 && $('#records').textContent.includes('還沒有'));
  p.click('#btn-reset'); p.set('#in-q', '我不想活了'); t('危機字詞', $('#q-note').textContent.includes('1925')); p.set('#in-q', '該買股票嗎'); t('專業提醒', $('#q-note').textContent.includes('專業')); p.set('#in-q', '搬家'); t('一般問題不提示', $('#q-note').hidden); p.close(); }

{ const p = open(w => { Object.defineProperty(w, 'localStorage', { get() { throw Error('x'); } }); Object.defineProperty(w.navigator, 'clipboard', { value: undefined, configurable: true }); }); p.click('#m-quick'); p.click('#btn-quick'); p.click('#btn-all'); p.click('#btn-save'); t('不能儲存時說清楚', p.$('#copy-status').textContent.includes('沒有存下來')); p.click('#btn-copy'); t('不能複製時給文字框', vis(p.$('#copy-fallback')) && p.$('#copy-fallback').value.includes('裁判')); p.close(); }
{ let s; const p = open(w => { w.claude = { hot: { snapshot: f => { s = f; }, ready: f => f({}) } }; }); p.click('#m-quick'); p.set('#in-q', '更新測試'); p.click('#btn-quick'); p.click('#btn-next'); const a = p.$('#chart').textContent, st = JSON.parse(JSON.stringify(s())); p.close();
  const q = open(w => { w.claude = { hot: { snapshot() {}, ready: f => f(st) } }; }); t('頁面更新版本時保留進度', q.$('#chart').textContent === a && q.$('#in-q').value === '更新測試'); q.close(); }
t('沒有程式錯誤', !errs.length, errs.join(' / '));
console.log(`${ok} 通過，${bad.length} 失敗\n` + bad.join('\n')); process.exit(bad.length ? 1 : 0);
