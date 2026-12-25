/* node monopoly/tests/run-tests.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const HEX = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../data/hexagrams.js'), 'utf8') + ';HEXAGRAMS');
const T = require('../../tarot/cards.js'), EV = require('../events.js'), M = require('../engine.js')(HEX, T, EV);
let pass = 0, fail = 0;
const t = (n, ok, x = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '｜' + x : '')); };
const uniq = a => new Set(a).size === a.length, cnt = k => M.BOARD.filter(b => b === k).length;
t('棋盤 28 格，只有第 0 格是起點', M.SIZE === 28 && M.BOARD[0] === 'start' && cnt('start') === 1, ['hex', 'tarot', 'fate', 'chance', 'rest'].map(k => k + ' ' + cnt(k)).join('、'));
t('命運、機會各至少 20 張，標題與內文不重複', ['fate', 'chance'].every(k => EV[k].length >= 20) && uniq([...EV.fate, ...EV.chance].map(e => e.title)) && uniq([...EV.fate, ...EV.chance].map(e => e.text)), EV.fate.length + '／' + EV.chance.length);
t('事件運勢值皆為 -3 到 3 的整數', [...EV.fate, ...EV.chance].every(e => Number.isInteger(e.value) && Math.abs(e.value) <= 3));
const N = 120000, c = Array(7).fill(0); for (let i = 0; i < N; i++) c[M.rollDie()]++;
t('骰子只出現 1–6 且分布均勻', c[0] === 0 && c.slice(1).reduce((a, b) => a + b) === N && c.slice(1).every(x => Math.abs(x / N - 1 / 6) < .006), c.slice(1).map(x => (x / N * 100).toFixed(1) + '%').join(' '));
t('超出範圍的點數會被拒絕', [0, 7, 1.5, '3'].every(n => { try { M.play(M.newGame(), n, M.createDecks()); return false; } catch (e) { return true; } }));
let ok = true;
for (const k of ['hex', 'tarot', 'fate', 'chance']) { const d = M.createDecks(), n = M.IDS[k].length, a = [], b = [];
  for (let i = 0; i < n; i++) a.push(d.draw(k).id); ok = ok && uniq(a) && d.left[k].length === 0; for (let i = 0; i < n; i++) b.push(d.draw(k).id); ok = ok && uniq(b) && a.join() !== b.join(); }
t('四疊牌各自抽完前不重複，抽完才重洗', ok, ['hex', 'tarot', 'fate', 'chance'].map(k => M.IDS[k].length).join('／'));
{ const d = M.createDecks(), seen = []; for (let i = 0; i < 30; i++) seen.push(d.draw('hex').id); const e = M.createDecks(JSON.parse(JSON.stringify(d.left))); for (let i = 0; i < 34; i++) seen.push(e.draw('hex').id); t('牌堆存檔後延續，跨局仍不重複', uniq(seen) && seen.length === 64); }
t('損壞的牌堆存檔會換新', M.createDecks({ hex: ['x'], tarot: 'a', fate: ['fate-1', 'fate-1'] }).left.hex.length === 64);
let bad = 0, rolls = 0, rev = 0, tar = 0; const luck = [], G = 20000, d = M.createDecks();
for (let g = 0; g < G; g++) { const s = M.newGame(); let sum = 0, steps = 0;
  while (!s.done) { const n = M.rollDie(), r = M.play(s, n, d); rolls++; const want = Math.min(28, steps + n);
    if (s.steps !== want || r.moved !== want - steps || s.pos !== want % 28 || r.type !== M.BOARD[s.pos]) bad++; steps = want;
    if (r.card) { sum += r.card.value; if (r.card.type !== r.type || Math.abs(r.card.value) > 3 || !r.card.title || !r.card.text) bad++; if (r.type === 'tarot') { tar++; rev += r.card.rev; } } else if (steps !== 28) bad++; }
  const x = M.copyText(s, 'T');
  if (steps !== 28 || s.pos !== 0 || sum !== s.luck || s.log.length !== s.rolls.length - 1 || s.log.reduce((a, e) => a + e.card.value, 0) !== s.luck || /undefined|NaN|null/.test(x) || !s.log.every(e => x.includes(e.card.title) && x.includes(e.card.text)) || !x.includes(M.summary(s))) bad++;
  try { M.play(s, 1, d); bad++; } catch (e) {} luck.push(s.luck); }
t(G + ' 局：走格位置、停在終點、累計、卡片列表與總結都正確', bad === 0, '平均每局擲 ' + (rolls / G).toFixed(1) + ' 次');
t('塔羅逆位約半', Math.abs(rev / tar - .5) < .01, (rev / tar * 100).toFixed(1) + '%');
luck.sort((a, b) => a - b); const tiers = [-Infinity, -7, -2, 3, 8, Infinity];
console.log('運勢值：最低 ' + luck[0] + '，中位數 ' + luck[G / 2] + '，最高 ' + luck[G - 1] + '；五段總結占比 ' + tiers.slice(1).map((h, i) => (luck.filter(v => v >= tiers[i] && v < h).length / G * 100).toFixed(0) + '%').join('／'));
t('總結分段邊界', [-8, -7, -3, -2, 2, 3, 7, 8].map(l => M.summary({ luck: l }).split('：')[1][0]).join('') === '這路路有有走走一');
t('卦值：既濟 +3、未濟 −3、乾坤 0', M.hexValue('101010') === 3 && M.hexValue('010101') === -3 && M.hexValue('111111') === 0 && M.hexValue('000000') === 0);
t('塔羅值：太陽 ±3、高塔相反、權杖侍者 2、聖杯二 1', (f => f('major-19', false) === 3 && f('major-19', true) === -3 && f('major-16', false) === -3 && f('major-16', true) === 3 && f('wands-11', false) === 2 && f('cups-02', true) === -1)((id, r) => M.tarotValue(T.find(c => c.id === id), r)) && M.HEAVY.every(id => T.some(c => c.id === id)));
console.log(`\n${pass} 通過，${fail} 失敗`); process.exit(fail ? 1 : 0);
