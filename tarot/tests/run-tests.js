/* node tarot/tests/run-tests.js */
'use strict';
const C = require('../cards.js'), E = require('../engine.js'), A = require('../art.js');
let pass = 0, fail = 0;
const t = (n, ok, x = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '｜' + x : '')); };
const uniq = a => new Set(a).size === a.length;
t('78 張：22 大牌＋4×14 小牌', C.length === 78 && C.filter(c => c.major).length === 22 && C.SUITS.every(s => C.filter(c => c.suit === s.key).length === 14));
t('id、中文名、英文名皆唯一', uniq(C.map(c => c.id)) && uniq(C.map(c => c.name)) && uniq(C.map(c => c.en)));
t('每張正逆位各 3 個關鍵詞、各一句牌義', C.every(c => [c.up, c.rev].every(k => k.length === 3 && k.every(Boolean)) && [c.upText, c.revText].every(s => /^[^。]+。$/.test(s))));
t('156 句牌義互不重複', uniq(C.flatMap(c => [c.upText, c.revText])));
t('大牌圖案 22、數字牌圖案數正確', A.MAJOR.length === 22 && A.PIPS.every((p, i) => p.length === i + 1) && C.every(c => !/undefined|NaN/.test(A.face(c))));
t('牌陣張數 1／3／10', ['one', 'three', 'celtic'].map(k => E.SPREADS[k].positions.length).join() === '1,3,10');
t('凱爾特十字位置順序', E.SPREADS.celtic.positions.map(p => p[0]).join() === '現況,挑戰,目標,根基,過去,近期,自己,環境,希望與恐懼,結果');
const full = E.shuffle(C, E.cryptoInt); t('整副洗牌後仍為 78 張不重複', full.length === 78 && uniq(full.map(c => c.id)));
const N = 40000, seen = {}, first = {}; let rev = 0, tot = 0, dup = 0, bad = 0;
for (let i = 0; i < N; i++) { const d = E.draw('celtic'); if (!uniq(d.map(x => x.id))) dup++; first[d[0].id] = (first[d[0].id] || 0) + 1;
  d.forEach(x => { tot++; if (x.rev) rev++; seen[x.id] = (seen[x.id] || 0) + 1; }); }
t(N + ' 次凱爾特十字皆無重複牌', dup === 0);
t('逆位機率約半', Math.abs(rev / tot - .5) < .005, (rev / tot * 100).toFixed(2) + '%（' + tot + ' 張）');
const ex = N / 78, chi = C.reduce((s, c) => s + ((first[c.id] || 0) - ex) ** 2 / ex, 0);
t('78 張都會抽到且第一張分布均勻', Object.keys(seen).length === 78 && chi < 135, '卡方 ' + chi.toFixed(1) + '（自由度 77，135 約為 p=0.00005）');
for (const s of ['one', 'three', 'celtic']) for (let i = 0; i < 3000; i++) { const r = { id: 'x', at: 1, spread: s, question: '', cards: E.draw(s) }, x = E.copyText(r, 'T');
  if (/undefined|NaN|null/.test(x) || !E.validRecord(r) || !E.reading(s, r.cards).every(l => l.endsWith('。')) || !r.cards.every((d, i) => x.includes(`${i + 1}. ${E.SPREADS[s].positions[i][0]}（`) && x.includes(E.text(d)))) bad++; }
t('9000 組判讀與複製文字完整', bad === 0);
t('壞記錄會被略過', [null, {}, { id: 'a', at: 1, question: '', spread: 'one', cards: [{ id: 'nope', rev: true }] }, { id: 'a', at: 1, question: '', spread: 'constructor', cards: [] }].every(r => !E.validRecord(r)));
console.log(`\n${pass} 通過，${fail} 失敗`); process.exit(fail ? 1 : 0);
