/* 盧恩符文頁測試：node rune/tests/run-tests.js（免安裝套件）。時間與紀錄都是虛構的測試資料。 */
'use strict';
process.env.TZ = 'Asia/Taipei';
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'rune-records', OLD = 'rune-records-corrupt-backup';
const open = o => openPage('rune', o), stones = p => p.$$('.stone'), face = s => s.querySelector('.face'), label = s => face(s).getAttribute('aria-label');
const recs = p => JSON.parse(p.get(KEY) || '[]');
const draw = (p, spread) => { p.$('[data-spread="' + spread + '"]').click(); p.$('#drawBtn').click(); return p; };

/* 符文資料 */
{
  const p = open(), R = p.ctx.RUNES, NO_REV = ['Gebo', 'Hagalaz', 'Nauthiz', 'Isa', 'Jera', 'Eihwaz', 'Sowilo', 'Ingwaz', 'Dagaz'];
  eq('24 個符文的順序（古弗薩克文）', R.map(r => r[1]), ['Fehu', 'Uruz', 'Thurisaz', 'Ansuz', 'Raidho', 'Kenaz', 'Gebo', 'Wunjo', 'Hagalaz', 'Nauthiz', 'Isa', 'Jera',
    'Eihwaz', 'Perthro', 'Algiz', 'Sowilo', 'Tiwaz', 'Berkano', 'Ehwaz', 'Mannaz', 'Laguz', 'Ingwaz', 'Dagaz', 'Othala']);
  eq('24 個字形', R.map(r => r[0]).join(''), 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ');
  eq('九個不分正逆的符文，與說明文字相同', [R.filter(r => r[6] === null).map(r => r[1]), p.text('body').includes(NO_REV.join('、') + ' 九個符文')], [NO_REV, true]);
  eq('名稱用古弗薩克文，不寫長枝', [p.text('body').includes('古弗薩克文'), p.text('body').includes('長枝')], [true, false]);
  eq('圖鑑列出 24 格', p.$$('[data-rune]').length, 24);
}

/* 抽取 */
{
  const p = open(), bad = [];
  for (let i = 0; i < 3000; i++) {
    const a = p.ctx.drawRunes(5);
    if (new Set(a.map(x => x.idx)).size !== 5 || a.some(x => x.rev && p.ctx.RUNES[x.idx][6] === null)) bad.push(a);
  }
  eq('抽 3000 次：同一牌陣不重複，不分正逆的不會出現逆位', bad, []);
}

/* 翻開、朗讀文字與紀錄時機。亂數依序是：符文位置、（有逆位的符文才有）1 為逆位 */
{
  const p = draw(open({ random: [0, 1, 0, 0, 4] }), 'three'), s = stones(p); // Fehu 逆位、Uruz 正位、Gebo
  eq('翻開前的朗讀文字不洩漏結果', s.map(label), ['翻開第 1 個符文', '翻開第 2 個符文', '翻開第 3 個符文']);
  eq('翻開前沒有紀錄也沒有解讀', [p.get(KEY), p.text('#records').includes('尚無紀錄'), p.text('#readings')], [null, true, '']);
  eq('其他按鍵不翻開', [p.key(face(s[0]), 'Tab'), p.key(face(s[0]), 'a'), label(s[0])], [false, false, '翻開第 1 個符文']);
  eq('Enter 翻開並念出逆位', [p.key(face(s[0]), 'Enter'), label(s[0])], [true, '過去：Fehu，逆位']);
  eq('空白鍵翻開並念出正位', [p.key(face(s[1]), ' '), label(s[1])], [true, '現在：Uruz，正位']);
  eq('還沒翻完：不存紀錄、不出現解讀', [p.get(KEY), p.text('#readings'), label(s[2])], [null, '', '翻開第 3 個符文']);
  face(s[2]).click();
  eq('不分正逆的符文念「無逆位」', label(s[2]), '未來：Gebo，無逆位');
  eq('翻完才存一筆，內容相符', recs(p).map(r => [r.spread, r.picked]), [['three', [{ idx: 0, rev: true }, { idx: 1, rev: false }, { idx: 6, rev: false }]]]);
  face(s[2]).click(); p.key(face(s[0]), 'Enter');
  eq('重複點已翻開的石頭不會多存', recs(p).length, 1);
}
for (const [spread, n] of [['single', 1], ['three', 3], ['cross', 5]]) {
  const p = draw(open(), spread); p.$('#flipAll').click();
  const shown = stones(p).map(s => ['.pos', '.rname', '.orient'].map(c => s.querySelector(c).textContent));
  eq('全部翻開（' + n + ' 個）：朗讀文字與畫面相同，只存一筆', [stones(p).length, stones(p).map(label), recs(p).length], [n, shown.map(([a, b, c]) => a + '：' + b + '，' + c), 1]);
}

/* 紀錄 */
const rec = (t, idx) => ({ t: Date.UTC(2026, 0, t), spread: 'single', question: '', picked: [{ idx, rev: false }] });
const good = [rec(3, 0), rec(2, 6)], G = JSON.stringify(good[0]) + ',' + JSON.stringify(good[1]);
const save = p => { draw(p, 'single'); p.$('#flipAll').click(); return p; };
const listed = p => p.$$('.rec').length, notice = p => p.text('#record-guard') || '';
{
  const p = open({ store: { [KEY]: '[' + G + ']' } });
  eq('完好的紀錄：照常顯示，不更動、不另存', [listed(p), p.get(KEY), p.damaged(KEY), notice(p)], [2, '[' + G + ']', [], '']);
  save(p); eq('新紀錄排在前面', [recs(p).length, recs(p).slice(1)], [3, good]);
  p.$('[data-del="1"]').click(); eq('刪除一筆', [recs(p).length, recs(p)[1]], [2, good[1]]);
}
for (const [name, raw] of [['JSON 截斷', '[' + G.slice(0, 40)], ['是物件不是清單', '{"a":1}'], ['是文字不是清單', '"abc"']]) {
  const p = open({ store: { [KEY]: raw } });
  eq('整份損壞（' + name + '）：原文另存並提示', [listed(p), p.damaged(KEY), notice(p).includes('原始內容已另存')], [0, [raw], true]);
  save(p); eq('整份損壞（' + name + '）：之後照常存新紀錄', [recs(p).length, p.damaged(KEY)], [1, [raw]]);
}
for (const [name, bad] of [['空值', 'null'], ['缺欄位', '{"t":1}'], ['沒有這種牌陣', '{"t":1,"spread":"x","picked":[]}'], ['沒有這個符文', '{"t":1,"spread":"single","picked":[{"idx":99,"rev":false}]}']]) {
  const raw = '[' + JSON.stringify(good[0]) + ',' + bad + ',' + JSON.stringify(good[1]) + ']', p = open({ store: { [KEY]: raw } });
  eq('只有一筆壞掉（' + name + '）：完好的繼續顯示，原文另存', [listed(p), p.damaged(KEY)], [2, [raw]]);
  save(p); eq('只有一筆壞掉（' + name + '）：存新紀錄後完好的還在', [recs(p).length, recs(p).slice(1), p.damaged(KEY)], [3, good, [raw]]);
}
{
  const raw = '[{"t":"第二次損壞"', p = save(open({ store: { [KEY]: raw, [OLD]: '第一次損壞的原文' } }));
  eq('已有舊備份時再次損壞：新的原文也另存，舊備份不動', [p.damaged(KEY), p.get(OLD), recs(p).length], [[raw], '第一次損壞的原文', 1]);
  p.$$('#record-guard button').find(b => b.textContent === '刪除另存的內容').click();
  eq('刪除另存的內容時，舊備份仍然保留', [p.damaged(KEY), p.get(OLD)], [[], '第一次損壞的原文']);
}
for (const [name, raw, n] of [['整份損壞', '[' + G.slice(0, 150), 0], ['一筆空值', '[' + G + ',null]', 2], ['一筆缺欄位', '[' + G + ',{"t":1}]', 2]]) {
  const p = open({ store: { [KEY]: raw }, limit: Math.floor(raw.length * 1.5) });
  eq('空間不足（' + name + '）：說明無法另存，不說已保留，完好的仍顯示', [listed(p), notice(p).includes('無法另存'), /已另存|已保留/.test(p.text('body').replace(/尚無紀錄.*/, ''))], [n, true, false]);
  save(p); eq('空間不足（' + name + '）：原文不被新紀錄蓋掉', [p.get(KEY), p.damaged(KEY)], [raw, []]);
}
{
  const has = p => [p.text('#result').includes('這次沒有存成功'), p.$$('#readings .reading').length > 0];
  const p = save(open({ limit: 10 }));
  eq('沒有舊紀錄、存不進去：結果區說明沒存成功，解讀照常顯示', [p.get(KEY), has(p), notice(p)], [null, [true, true], '']);
  const raw = '[' + G + ']', q = save(open({ store: { [KEY]: raw }, limit: raw.length + 5 }));
  eq('已有紀錄、存不進去：說明沒存成功，舊紀錄不變', [q.get(KEY), listed(q), has(q)], [raw, 2, [true, true]]);
  delete q.ls.x; q.ls.setItem(KEY, '[]'); save(q);
  eq('空間恢復後再抽：存成功，提示消失', [recs(q).length, has(q)], [1, [false, true]]);
  eq('平常存成功時沒有提示', has(save(open())), [false, true]);
}
done();
