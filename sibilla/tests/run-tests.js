/* node sibilla/tests/run-tests.js [tarot repo 的 CSV 路徑，可省略] */
'use strict';
const fs = require('fs'), path = require('path'), crypto_ = require('crypto');
const C = require('../cards.js'), E = require('../engine.js'), A = require('../art.js');
let pass = 0, fail = 0;
const t = (n, ok, x = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '｜' + x : '')); };
const uniq = a => new Set(a).size === a.length;
const raw = fs.readFileSync(path.join(__dirname, 'la-vera-sibilla-52-cards.csv'), 'utf8').replace(/\r\n/g, '\n');
const sha = crypto_.createHash('sha256').update(raw).digest('hex');
t('CSV 副本雜湊值與 tarot repo 記錄相同', sha === 'cdbdeb8fb7cf64df1978d902532b369e02abb9fe173b784164a7b21324d236b3', sha.slice(0, 12));
if (process.argv[2]) t('CSV 副本與指定檔案逐位元相同', fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n') === raw);
const rows = raw.trim().split(/\r?\n/).slice(1).map(l => l.split(','));
const SYM = { Hearts: '♥', Clubs: '♣', Spades: '♠', Diamonds: '♦' }, SHOW = { 11: 'J', 12: 'Q', 13: 'K' };
const bad = rows.filter((r, i) => { const c = C[i], s = C.SUITS.find(s => s.key === c.suit);
  const face = (/^(\w+) of/.exec(r[3])[1]).replace('Ace', 'A').replace('Jack', 'J').replace('Queen', 'Q').replace('King', 'K') + SYM[r[1]];
  return r.length !== 6 || s.it !== r[0] || s.en !== r[1] || c.rank !== r[2] || c.name_it !== r[4] || c.name_en !== r[5] || c.id !== (SHOW[r[2]] || r[2]) + SYM[r[1]] || c.id !== face; });
t('52 張的花色、點數、撲克牌、義文名、英文名與 CSV 逐列相同', rows.length === 52 && C.length === 52 && bad.length === 0, bad.map(b => b[3]).join());
t('唯一鍵（撲克牌）52 個無衝突', uniq(C.map(c => c.id)) && Object.keys(E.byId).length === 52);
const dupIt = C.filter(c => C.filter(d => d.name_it === c.name_it).length > 1).map(c => c.id);
t("義文名重複的只有 J♥／Q♥ 的 L'Amante，且兩張資料分開", dupIt.join() === 'J♥,Q♥' && E.byId['J♥'].name === '戀人（男）' && E.byId['Q♥'].name === '戀人（女）' && E.byId['J♥'].upText !== E.byId['Q♥'].upText);
t('中文名不重複', uniq(C.map(c => c.name)));
t('正逆位各 3 個關鍵詞、牌義齊全且 104 句不重複', C.every(c => [c.up, c.rev].every(k => k.length === 3 && k.every(Boolean)) && [c.upText, c.revText].every(s => s && s.endsWith('。'))) && uniq(C.flatMap(c => [c.upText, c.revText])));
const T = require('../../tarot/cards.js'), tt = new Set(T.flatMap(c => [c.upText, c.revText]));
t('牌義與本站塔羅沒有共用句子', C.every(c => !tt.has(c.upText) && !tt.has(c.revText)));
t('52 個圖案齊全且互不相同', Object.keys(A.EMBLEMS).length === 52 && C.every(c => A.EMBLEMS[c.id] && !/undefined|NaN/.test(A.face(c))) && uniq(Object.values(A.EMBLEMS)));
t('牌陣張數與位置', Object.values(E.SPREADS).map(s => s.positions.length).join() === '1,3,5' && E.SPREADS.five.positions.map(p => p[0]).join() === '過去,現在,未來,建議,結果');
const N = 40000, first = {}; let rev = 0, dup = 0;
for (let i = 0; i < N; i++) { const d = E.draw('five'); if (!uniq(d.map(x => x.id))) dup++; first[d[0].id] = (first[d[0].id] || 0) + 1; d.forEach(x => rev += x.rev); }
t(N + ' 次五張牌陣皆無重複牌', dup === 0 && uniq(E.shuffle(C, E.cryptoInt).map(c => c.id)));
t('逆位機率約半', Math.abs(rev / N / 5 - .5) < .006, (rev / N / 5 * 100).toFixed(2) + '%（' + N * 5 + ' 張）');
const ex = N / 52, chi = C.reduce((s, c) => s + ((first[c.id] || 0) - ex) ** 2 / ex, 0);
t('第一張分布均勻', chi < 100, '卡方 ' + chi.toFixed(1) + '（自由度 51）');
let b = 0;
for (const s of ['one', 'three', 'five']) for (let i = 0; i < 3000; i++) { const r = { id: 'x', at: 1, spread: s, question: '', cards: E.draw(s) }, x = E.copyText(r, 'T');
  if (/undefined|NaN|null/.test(x) || !E.validRecord(r) || !E.reading(s, r.cards).every(l => l.endsWith('。')) || !r.cards.every((d, i) => x.includes(`${i + 1}. ${E.SPREADS[s].positions[i][0]}（`) && x.includes(d.id) && x.includes(E.text(d)))) b++; }
t('9000 組判讀與複製文字完整', b === 0);
t('兩張 L\'Amante 同時出現時分開辨識', E.reading('three', [{ id: 'J♥', rev: false }, { id: 'Q♥', rev: true }, { id: 'A♠', rev: false }]).some(l => l.includes('J♥ 與 Q♥')));
t('壞記錄會被略過', [null, {}, { id: 'a', at: 1, question: '', spread: 'one', cards: [{ id: "L'Amante", rev: true }] }, { id: 'a', at: 1, question: '', spread: 'one', cards: [{ id: 'toString', rev: true }] }].every(r => !E.validRecord(r)));
console.log(`\n${pass} 通過，${fail} 失敗`); process.exit(fail ? 1 : 0);
