/* 牌陣紀錄測試：node spread-journal/tests/run-tests.js（免安裝套件）。紀錄都是虛構的測試資料。
   取出頁面程式裡和畫面無關的段落（資料、檢查、儲存、Markdown），放進假的瀏覽器環境執行。 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..', '..');
const { counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'spread-journal';
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const part = name => { const m = html.match(new RegExp('/\\* ─+ ' + name + ' ─+ \\*/([\\s\\S]*?)(?=/\\* ─+ )')); if (!m) throw new Error('找不到段落：' + name); return m[1]; };
const code = [part('固定資料'), part('小工具'), part('資料檢查'), part('儲存'), part('下載與複製'), part('Markdown')].join('\n') +
  '\nfunction refresh() {}\nthis.api = { SPREADS, DECKS, STATUSES, english, readBackup, pack, loadDb, commit, toMarkdown, localDate, isDate, state: () => ({ db, mode, gone }) };';

/* raw 是原有內容；full 模擬空間已滿、blocked 模擬瀏覽器不給存 */
function open(raw = null, { full = false, blocked = false } = {}) {
  const store = raw === null ? {} : { [KEY]: raw }, said = [];
  const node = () => ({ style: { setProperty() {} }, classList: { toggle() {} }, dataset: {}, append() {}, replaceChildren() {}, querySelector: node, setAttribute() {}, focus() {}, set textContent(v) { said.push(String(v)); }, get textContent() { return ''; } });
  const env = { full };
  const localStorage = { getItem: k => (k in store ? store[k] : null), removeItem: k => { delete store[k]; }, setItem(k, v) { if (env.full && k === KEY) throw new Error('QuotaExceededError'); store[k] = String(v); } };
  const ctx = vm.createContext({ document: { getElementById: node, createElement: node, body: node() }, navigator: {}, console, setTimeout: () => 0, clearTimeout() {} });
  Object.defineProperty(ctx, 'localStorage', { get() { if (blocked) throw new Error('SecurityError'); return localStorage; } });
  ctx.window = ctx;
  vm.runInContext(code, ctx, { filename: 'spread-journal/index.html' });
  ctx.api.loadDb();
  return { ...ctx.api, env, store, said, add: r => ctx.api.commit(list => [...list, r]), saved: () => (KEY in store ? JSON.parse(store[KEY]).records : null) };
}
const rec = (id, o = {}) => ({ id, createdAt: '2026-01-02T04:00:00.000Z', updatedAt: '2026-01-02T04:00:00.000Z', date: '2026-01-02', system: 'lenormand', spread: 'lenormand-3-line', category: 'daily',
  question: '測試問題', cards: [{ name: '騎士', note: '消息' }, { name: '信', note: '' }, { name: '自己寫的牌', note: '' }], overall: '', advice: '', tags: [], status: 'pending', feedback: '', ...o });
const wrap = (records, o = {}) => JSON.stringify({ app: KEY, version: 1, records, ...o });

/* 牌與牌陣 */
{
  const { SPREADS, DECKS, STATUSES, english } = open();
  eq('六種牌陣與張數', Object.entries(SPREADS).map(([k, s]) => k + ':' + s.cells.length), ['thoth-1:1', 'thoth-3:3', 'thoth-5-cross:5', 'lenormand-3-line:3', 'lenormand-5-line:5', 'lenormand-9-box:9']);
  eq('同一牌陣裡沒有兩張放同一格', Object.values(SPREADS).every(s => new Set(s.cells.map(c => c[1] + '-' + c[2])).size === s.cells.length), true);
  eq('五張十字：中央、左、右、上、下', SPREADS['thoth-5-cross'].cells.map(c => c[0]), ['中央', '左', '右', '上', '下']);
  eq('Thoth 78 張、雷諾曼 36 張，牌名不重複', [DECKS.thoth, DECKS.lenormand].map(d => [d.length, new Set(d.map(c => c[1])).size]), [[78, 78], [36, 36]]);
  eq('使用 Thoth 牌名', ['調節', '慾望', '藝術', '新紀元', '宇宙', '權杖騎士', '圓盤八 謹慎'].map(n => english('thoth', n)), ['Adjustment', 'Lust', 'Art', 'The Aeon', 'The Universe', 'Knight of Wands', '8 of Disks, Prudence']);
  eq('雷諾曼編號', [1, 10, 22, 36].map(n => DECKS.lenormand[n - 1].join(' ')), ['1 騎士 Rider', '10 鐮刀 Scythe', '22 十字路口 Crossroads', '36 十字架 Cross']);
  eq('驗證狀態與順序', Object.entries(STATUSES).map(x => x.join(':')), ['pending:待驗證', 'missed:未應驗', 'partial:部分應驗', 'confirmed:已應驗']);
}
/* 日期 */
{
  const { isDate, localDate } = open();
  eq('日期檢查', ['2026-02-28', '2026-02-30', '2028-02-29', '2026-13-01', '26-1-1', ''].map(isDate), [true, false, true, false, false, false]);
  eq('今天用所在地日期，不是 UTC', localDate(new Date(2026, 0, 2, 0, 5)), '2026-01-02');
}
/* 備份檢查 */
{
  const { readBackup, pack } = open(), why = r => { const x = readBackup(wrap([r])); return x.bad.length ? x.bad[0][1] : 'ok'; };
  const all = ['pending', 'missed', 'partial', 'confirmed'].map(s => rec(s, { status: s }));
  eq('匯出再讀回，內容相同', readBackup(pack(all, { exportedAt: 'x' })), { records: all, bad: [] });
  eq('沒有 missed 的舊備份照樣能讀', readBackup(wrap([rec('a')])).records.length, 1);
  eq('整份不收', ['{"app":', '[]', 'null', '{"app":"other","version":1,"records":[]}', wrap([], { version: 2 }), wrap([], { version: '1' })].map(t => !!readBackup(t).error), Array(6).fill(true));
  eq('單筆檢查', [rec('a'), rec('a b'), rec('a', { date: '2026-02-30' }), rec('a', { system: 'thoth' }), rec('a', { spread: 'constructor' }), rec('a', { cards: [] }), rec('a', { status: 'x' }), rec('a', { tags: [1] }), null].map(why),
    ['ok', '編號不對', '日期不對', '牌陣和系統對不上', '牌陣和系統對不上', '牌的張數或內容不對', '不認得的驗證狀態', '標籤格式不對', '不是一筆紀錄']);
  eq('編號重複只收第一筆', [readBackup(wrap([rec('a'), rec('a')]))].map(x => [x.records.length, x.bad]), [[1, [[2, '編號重複']]]]);
}
/* 儲存 */
{
  const p = open(); p.add(rec('a'));
  eq('第一筆存進去', [p.saved().map(r => r.id), JSON.parse(p.store[KEY]).version], [['a'], 1]);
  p.store[KEY] = wrap([rec('a'), rec('other-tab')]); p.add(rec('b'));
  eq('另一個分頁存的紀錄不會被蓋掉', p.saved().map(r => r.id), ['a', 'other-tab', 'b']);
  const before = p.store[KEY]; p.env.full = true;
  eq('空間已滿：回報失敗，原有紀錄不變', [p.add(rec('c')), p.store[KEY] === before, p.state().db.length], [false, true, 3]);
}
for (const [name, raw] of [['截斷', wrap([rec('a')]).slice(0, 60)], ['一筆壞掉', wrap([rec('a'), { id: 1 }])], ['較新的版本', wrap([rec('a')], { version: 2 })]]) {
  const p = open(raw); eq('原有內容' + name + '：擋下寫入，原文不動', [p.state().mode, p.add(rec('b')), p.store[KEY] === raw], ['broken', false, true]);
}
{
  const p = open(wrap([rec('a'), rec('b')])); delete p.store[KEY]; p.add(rec('c'));
  eq('資料在別處被清除：下次儲存一起寫回並提示', [p.saved().map(r => r.id), p.state().gone], [['a', 'b', 'c'], 'restored']);
  const q = open(null, { blocked: true }); q.add(rec('a'));
  eq('瀏覽器不給存：只留在這個分頁', [q.state().mode, q.state().db.length], ['memory', 1]);
}
/* Markdown */
{
  const { toMarkdown } = open();
  const md = toMarkdown(rec('a', { status: 'missed', question: '# 不是標題\n---\n第三行 | 直線', tags: ['甲', '乙'], cards: [{ name: '騎士', note: 'a|b\\|c\n第二行' }, { name: '<b>信</b>', note: '' }, { name: '', note: '' }], feedback: '沒有發生' }));
  const L = md.split('\n');
  eq('Markdown：標題與狀態', [L[0], L.includes('- **驗證狀態**：未應驗'), L.includes('- **標籤**：甲、乙'), L.includes('## 事後結果回饋')], ['# 牌陣紀錄 2026-01-02', true, true, true]);
  eq('Markdown：直線、反斜線、換行不會弄壞表格', L.filter(x => /^\| \d/.test(x)), ['| 1 | 左 | 騎士（Rider） | a\\|b\\\\\\|c<br>第二行 |', '| 2 | 中 | \\<b>信\\</b> |  |', '| 3 | 右 | （未填） |  |']);
  eq('Markdown：內文的 # 和 --- 不會變成標題', L.slice(L.indexOf('## 問題') + 2, L.indexOf('## 牌陣') - 1), ['\\# 不是標題  ', '\\---  ', '第三行 | 直線']);
}
/* 頁面 */
{
  const others = fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && d.name[0] !== '.' && d.name !== 'spread-journal' && d.name !== 'node_modules').flatMap(d => fs.readdirSync(path.join(root, d.name)).filter(f => /\.(html|js)$/.test(f)).map(f => path.join(root, d.name, f)));
  eq('沒有別的頁面用同一個儲存鍵', others.filter(f => /["']spread-journal["'.]/.test(fs.readFileSync(f, 'utf8'))), []);
  eq('沒有外部資源', html.match(/https?:\/\//g), null);
  eq('有回主站連結，主站有卡片', [html.includes('href="../"'), fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('href="spread-journal/"')], [true, true]);
}
done();
