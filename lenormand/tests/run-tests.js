/* 雷諾曼頁測試：node lenormand/tests/run-tests.js（免安裝套件）。 */
'use strict';
process.env.TZ = 'Asia/Taipei';
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'lenormand-records';
const open = o => openPage('lenormand', o), slots = p => p.$$('.slot'), face = s => s.querySelector('.face'), label = s => face(s).getAttribute('aria-label');
const recs = p => JSON.parse(p.get(KEY) || '[]');
const draw = (p, spread) => { p.$('[data-spread="' + spread + '"]').click(); p.$('#drawBtn').click(); return p; };

/* 36 張完整性與撲克牌對應（標準 Petit Lenormand，兩來源核對） */
{
  const p = open(), C = p.ctx.CARDS;
  eq('36 張名稱與順序', C.map(c => c[1]), ['騎士','幸運草','船','房子','樹','雲','蛇','棺材','花束','鐮刀','鞭子','鳥','孩子','狐狸','熊','星星','鸛','狗','塔','花園','山','十字路口','老鼠','心','戒指','書','信','男人','女人','百合','太陽','月亮','鑰匙','魚','錨','十字架']);
  eq('編號 1-36', C.map(c => c[0]), Array.from({length:36},(_,i)=>i+1));
  eq('撲克牌對應', C.map(c => c[3]), ['9♥','6♦','10♠','K♥','7♥','K♣','Q♣','9♦','Q♠','J♦','J♣','7♦','J♠','9♣','10♣','6♥','Q♥','10♥','6♠','8♠','8♣','Q♦','7♣','J♥','A♣','10♦','7♠','A♥','A♠','K♠','A♦','8♥','8♦','K♦','9♠','6♣']);
  eq('撲克牌不重複、四花色各 9 張', [new Set(C.map(c=>c[3])).size, ['♥','♦','♠','♣'].map(s=>C.filter(c=>c[3].endsWith(s)).length)], [36,[9,9,9,9]]);
  eq('每張有關鍵詞與牌義', C.every(c => c[4] && c[5] && c[5].length > 10), true);
  eq('圖鑑列出 36 格', p.$$('[data-card]').length, 36);
  eq('不預填問題', p.$('#question').value || '', '');
}

/* 抽牌不重複 */
{
  const p = open(), bad = [];
  for (let i = 0; i < 3000; i++) {
    const a = p.ctx.drawCards(9);
    if (new Set(a).size !== 9 || a.some(x => x < 0 || x > 35)) bad.push(a);
  }
  eq('抽 3000 次九張：不重複且在範圍內', bad, []);
}

/* 翻牌、朗讀與紀錄時機 */
{
  const p = draw(open({ random: [0, 0, 0] }), 'three'), s = slots(p);
  eq('翻開前朗讀不洩漏', s.map(label), ['翻開第 1 張牌','翻開第 2 張牌','翻開第 3 張牌']);
  eq('翻開前無紀錄無解讀', [p.get(KEY), p.text('#readings')], [null, '']);
  eq('其他按鍵不翻開', [p.key(face(s[0]), 'Tab'), label(s[0])], [false, '翻開第 1 張牌']);
  eq('Enter 翻開並念出牌名', [p.key(face(s[0]), 'Enter'), label(s[0])], [true, '情境：騎士（No.1，9♥）']);
  eq('空白鍵翻開', [p.key(face(s[1]), ' '), label(s[1]).startsWith('行動：')], [true, true]);
  eq('未翻完不存紀錄', [p.get(KEY), p.text('#readings')], [null, '']);
  face(s[2]).click();
  eq('翻完存一筆', [recs(p).length, recs(p)[0].spread, recs(p)[0].picked.length], [1, 'three', 3]);
  eq('解讀含相鄰組合與複製按鈕', [p.text('#readings').includes('相鄰組合'), !!p.$('#copyBtn')], [true, true]);
  face(s[2]).click();
  eq('重複點不重存', recs(p).length, 1);
}
for (const [spread, n] of [['three',3],['nine',9]]) {
  const p = draw(open(), spread); p.$('#flipAll').click();
  eq('全部翻開（'+n+' 張）：只存一筆、牌不重複', [slots(p).length, recs(p).length, new Set(recs(p)[0].picked).size], [n,1,n]);
}
{
  const p = draw(open(), 'nine'); p.$('#flipAll').click();
  eq('九宮格中心為核心', label(slots(p)[4]).startsWith('核心：'), true);
  eq('複製文字含系統名與位置', [p.ctx.copyText().includes('雷諾曼'), p.ctx.copyText().includes('核心：')], [true,true]);
}

/* 損壞紀錄 */
{
  const good = { t: Date.UTC(2026,0,3), spread:'three', question:'', picked:[0,1,2] };
  const raw = '[' + JSON.stringify(good) + ',null]';
  const p = open({ store: { [KEY]: raw } });
  eq('一筆壞掉：完好顯示、原文另存', [p.$$('.rec').length, p.damaged(KEY)], [1,[raw]]);
  const raw2 = '[{"t":1';
  const q = open({ store: { [KEY]: raw2 } });
  eq('整份損壞：原文另存並提示', [q.$$('.rec').length, q.damaged(KEY), (q.text('#record-guard')||'').includes('原始內容已另存')], [0,[raw2],true]);
  draw(q,'three'); q.$('#flipAll').click();
  eq('損壞後照常存新紀錄', [recs(q).length, q.damaged(KEY)], [1,[raw2]]);
}
done();
