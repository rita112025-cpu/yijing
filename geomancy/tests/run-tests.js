/* node tests/run-tests.js，不需安裝套件 */
'use strict';
const F = require('../figures.js'), E = require('../engine.js');
let pass = 0, fail = 0;
const t = (n, ok, x = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '｜' + x : '')); };
const uniq = a => new Set(a).size === a.length;
const la = p => E.byP[p].la;
const linesOf = ms => ms.join('').split('').map(Number);

// 1. 圖形表：serenapowers.com 圖檔名與維基百科 Geomantic figures 文字規則
const PAT = { Via: '1111', Populus: '2222', Conjunctio: '2112', Carcer: '1221', 'Fortuna Major': '2211', 'Fortuna Minor': '1122', Acquisitio: '2121', Amissio: '1212',
  Laetitia: '1222', Tristitia: '2221', Albus: '2212', Rubeus: '2122', Puella: '1211', Puer: '1121', 'Caput Draconis': '2111', 'Cauda Draconis': '1112' };
t('16 種圖形，單雙組合不重複且齊全', F.length === 16 && uniq(F.map(f => f.p)) && F.every(f => /^[12]{4}$/.test(f.p)));
t('16 個名稱與點法符合參考表', F.every(f => PAT[f.la] === f.p));
const inv = p => p.replace(/./g, c => 3 - c), rev = p => [...p].reverse().join('');
t('維基百科所述關係：Puer 單雙互換為 Albus、上下顛倒為 Puella；Albus 顛倒為 Rubeus', la(inv(PAT.Puer)) === 'Albus' && la(rev(PAT.Puer)) === 'Puella' && la(rev(PAT.Albus)) === 'Rubeus');
// 2. 歸屬：Agrippa 1655
const EL = { 火: 'Cauda Draconis,Fortuna Minor,Amissio,Rubeus', 風: 'Acquisitio,Laetitia,Puer,Conjunctio', 水: 'Populus,Via,Albus,Puella', 土: 'Caput Draconis,Fortuna Major,Carcer,Tristitia' };
t('元素歸屬與 Agrippa 所記通行分法相同', Object.entries(EL).every(([e, l]) => F.filter(f => f.element === e).map(f => f.la).sort().join() === l.split(',').sort().join()));
const PL = { 太陽: 'Fortuna Major,Fortuna Minor', 月亮: 'Via,Populus', 木星: 'Acquisitio,Laetitia', 金星: 'Puella,Amissio', 水星: 'Conjunctio,Albus', 火星: 'Puer,Rubeus', 土星: 'Carcer,Tristitia', 月亮北交點: 'Caput Draconis', 月亮南交點: 'Cauda Draconis' };
t('行星歸屬與 Agrippa 相同', Object.entries(PL).every(([e, l]) => F.filter(f => f.planet === e).map(f => f.la).sort().join() === l.split(',').sort().join()));
t('兩可的正好是上下對稱的四種', F.every(f => (f.motion === 'both') === (rev(f.p) === f.p)) && F.every(f => f.motion === 'both' || F.find(g => g.p === rev(f.p)).motion !== f.motion));
// 3. 已知範例
const A = E.chart(linesOf(['2222', '2222', '1211', '1111']));
t('範例一（Digital Ambler 2020-05-08）16 個圖形全部相符', E.POS.map(p => la(A[p.k])).join() ===
  'Populus,Populus,Puella,Via,Fortuna Major,Tristitia,Fortuna Major,Fortuna Major,Populus,Rubeus,Albus,Populus,Rubeus,Albus,Conjunctio,Conjunctio');
const B = E.chart([12, 8, 15, 11, 4, 10, 16, 9, 5, 7, 12, 5, 11, 10, 10, 16]);
t('範例二（jackofwandstarot 2017，用實際點數）四母、四女、裁判相符', ['M1', 'M2', 'M3', 'M4', 'D1', 'D2', 'D3', 'D4', 'J'].map(k => la(B[k])).join() ===
  'Fortuna Major,Tristitia,Puer,Laetitia,Fortuna Major,Albus,Laetitia,Cauda Draconis,Populus');
const C = E.chart(linesOf(['2121', '1221', '1121', '2122']));
t('範例三（Princeton 教學頁）四女相符', [C.D1, C.D2, C.D3, C.D4].join() === '2112,1211,2222,1112');
t('範例四（Prisma Visions）Rubeus 加 Puer 為 Carcer，Carcer 加 Puer 為 Rubeus', la(E.add(PAT.Rubeus, PAT.Puer)) === 'Carcer' && la(E.add(PAT.Carcer, PAT.Puer)) === 'Rubeus');
// 4. 全部 65,536 張盤：另寫一套位元 XOR 算法互相核對
const bits = f => [...f].reduce((s, c) => s * 2 + (c === '1' ? 1 : 0), 0);
let bad = 0, txt = 0, badText = 0, uniq15 = 0; const judges = {}, recs = {};
for (let n = 0; n < 65536; n++) {
  const lines = Array.from({ length: 16 }, (_, i) => (n >> (15 - i)) & 1 ? 1 : 2), f = E.chart(lines), c = E.checks(f);
  const m = [n >> 12, (n >> 8) & 15, (n >> 4) & 15, n & 15], d = [3, 2, 1, 0].map(b => m.reduce((s, x) => s * 2 + ((x >> b) & 1), 0));
  const N = [m[0] ^ m[1], m[2] ^ m[3], d[0] ^ d[1], d[2] ^ d[3]], w = [N[0] ^ N[1], N[2] ^ N[3]], j = w[0] ^ w[1];
  if (E.POS.map(p => bits(f[p.k])).join() !== [...m, ...d, ...N, ...w, j, j ^ m[0]].join() || !c.judgeEven || !c.pairsSame) bad++;
  judges[la(f.J)] = (judges[la(f.J)] || 0) + 1; recs[la(f.R)] = (recs[la(f.R)] || 0) + 1;
  if (uniq(E.POS.slice(0, 15).map(p => f[p.k]))) uniq15++;
  for (const k of ['all', 'work', 'love', 'money', 'plan'].slice(n % 5, n % 5 + 1)) { txt++; const r = E.reading(f, k);
    if (r.some(s => !s.t || /undefined|NaN|null/.test(s.h + s.t) || !/[。？]$/.test(s.t) || /。。/.test(s.t)) || (k !== 'all') !== r.some(s => s.h === E.TOPICS[k])) badText++; }
}
t('65,536 張盤與獨立位元算法全部一致，且裁判為偶數、三組配對相符', bad === 0, bad + ' 張不符');
t('裁判只會是 8 種偶數點圖形，次數相同', Object.keys(judges).sort().join() === F.filter(f => E.points(f.p) % 2 === 0).map(f => f.la).sort().join() && Object.values(judges).every(v => v === 8192), Object.keys(judges).join('、'));
t('前 15 個圖形全不重複的盤正好 16 張（與 Digital Ambler 2013 所述相同）', uniq15 === 16, String(uniq15));
t('調和 16 種都可能出現', Object.keys(recs).length === 16);
t('65,536 段判讀文字完整', badText === 0, txt + ' 段');
// 5. 亂數
const N = 20000; let odd = 0, range = true; const cell = Array(16).fill(0);
for (let i = 0; i < N; i++) E.castLines().forEach((x, j) => { if (x % 2) { odd++; cell[j]++; } if (x < 8 || x > 19) range = false; });
t('快速起盤 32 萬行單雙各半、範圍 8 到 19', range && Math.abs(odd / N / 16 - .5) < .004 && cell.every(c => Math.abs(c / N - .5) < .02), (odd / N / 16 * 100).toFixed(2) + '% 單');
const same = E.chart(linesOf(['1222', '1112', '2111', '1111'])), sr = E.reading(same, 'all').find(s => s.h.startsWith('從哪裡來')).t;
t('兩位證人相同時裁判為人群，解讀不重複同一句', same.RW === same.LW && la(same.J) === 'Populus' && sr.split(E.byP[same.RW].core).length === 2);
const hand = [0, 1, 4, 7, 12, 20, 60].map(n => { let o = 0, ok = true; for (let i = 0; i < N; i++) { const x = E.finishLine(n); o += x % 2; if (x < 4 || x > 21) ok = false; } return ok && Math.abs(o / N - .5) < .02; });
t('手點不論按多久，單雙各半', hand.every(Boolean));
// 6. 文字與記錄
t('每圖 3 個關鍵詞、各段與四個面向齊全、句子不重複', F.every(f => f.kw.length === 3 && [f.core, f.use, f.care, f.ask].every(Boolean) && ['work', 'love', 'money', 'plan'].every(k => f.t[k])) && uniq(F.flatMap(f => [f.core, f.use, f.care, f.ask, ...Object.values(f.t)])));
t('沒有嚇人或宿命的字眼', !/死|災|厄|凶|大禍|注定|必定|一定會|絕對|詛咒|破產|離婚|報應/.test(JSON.stringify(F) + JSON.stringify(E.PAIR)));
const rec = { id: 'x', at: 1, question: '', topic: 'work', method: 'quick', lines: E.castLines() }, x = E.copyText(rec, 'T');
t('給 AI 的文字含 16 個位置且無空值', E.POS.every(p => x.includes('- ' + p.n)) && !/undefined|NaN|null/.test(x));
t('推導說明的結果與盤面一致', E.POS.every(p => E.derive(rec.lines, E.chart(rec.lines), p.k).rows.map(r => r.v).join('') === E.chart(rec.lines)[p.k]));
t('壞記錄會被略過', E.validRecord(rec) && [null, {}, { ...rec, lines: [1] }, { ...rec, topic: 'toString' }, { ...rec, lines: Array(16).fill('1') }, { ...rec, lines: Array(16).fill(0) }, { ...rec, question: 5 }].every(r => !E.validRecord(r)));
console.log(`\n${pass} 通過，${fail} 失敗`); process.exit(fail ? 1 : 0);
