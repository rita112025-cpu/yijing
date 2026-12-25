/* Sibilla 抽牌與規則判讀（純函式，瀏覽器與 Node 共用） */
var SibillaEngine = (function (CARDS) {
  'use strict';
  var PAST = ['過去', '帶你走到這裡的背景'], NOW = ['現在', '目前的狀態與重點'], NEXT = ['未來', '照目前走向可能的發展'];
  var SPREADS = {
    one: { name: '單張', positions: [['指引', '這件事現在最值得留意的地方']] },
    three: { name: '三張：過去・現在・未來', positions: [PAST, NOW, NEXT] },
    five: { name: '五張：過去・現在・未來・建議・結果', positions: [PAST, NOW, NEXT, ['建議', '可以採取的態度或做法'], ['結果', '採納建議後可能的樣貌']] }
  };
  var byId = {};
  CARDS.forEach(function (c) { byId[c.id] = c; });

  /* 0..n-1 均勻隨機整數；捨棄尾端避免取餘數偏差 */
  function cryptoInt(n) {
    var buf = new Uint32Array(1), lim = 4294967296 - 4294967296 % n;
    do { crypto.getRandomValues(buf); } while (buf[0] >= lim);
    return buf[0] % n;
  }
  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rand(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function draw(spread, rand) {
    rand = rand || cryptoInt;
    return shuffle(CARDS, rand).slice(0, SPREADS[spread].positions.length)
      .map(function (c) { return { id: c.id, rev: rand(2) === 1 }; });
  }
  function kw(d) { var c = byId[d.id]; return d.rev ? c.rev : c.up; }
  function text(d) { var c = byId[d.id]; return d.rev ? c.revText : c.upText; }
  function label(d) { return byId[d.id].name + (d.rev ? '（逆位）' : '（正位）'); }
  function short(d) { return '「' + kw(d)[0] + '」'; }
  function suitOf(c) { return CARDS.SUITS.filter(function (s) { return s.key === c.suit; })[0]; }

  function reading(spread, cards) {
    var out = [], n = cards.length, info = cards.map(function (d) { return byId[d.id]; });
    var people = info.filter(function (c) { return c.person; });
    if (n === 1) {
      out.push(label(cards[0]) + '的重點是' + kw(cards[0]).join('、') + '。');
      out.push('花色為' + suitOf(info[0]).name + '，領域偏向' + suitOf(info[0]).field + '。');
      if (people.length) out.push('這是人物牌，可能指身邊的某個人，也可能指你自己正在扮演的角色。');
      return out;
    }
    out.push('脈絡：從過去的' + short(cards[0]) + '，來到現在的' + short(cards[1]) + '，照目前走向，接下來的主題偏向' + short(cards[2]) + '。');
    if (spread === 'five') out.push('建議牌是' + label(cards[3]) + '，' + (cards[3].rev ? '逆位在這裡當成提醒，留意' : '可以參考的方向是') + kw(cards[3]).join('、') + '；結果的主題是' + short(cards[4]) + '。');
    var counts = CARDS.SUITS.map(function (s) { return { s: s, n: info.filter(function (c) { return c.suit === s.key; }).length }; });
    var max = Math.max.apply(null, counts.map(function (c) { return c.n; }));
    if (max >= 2) {
      var top = counts.filter(function (c) { return c.n === max; });
      out.push('花色以' + top.map(function (c) { return c.s.name; }).join('、') + '最多（' + (top.length > 1 ? '各 ' : '') + max + ' 張），重心偏向' + top.map(function (c) { return c.s.field; }).join('，以及') + '。');
    } else out.push('花色分散，這件事同時牽涉好幾個面向。');
    if (n === 5 && counts[2].n === 0) out.push('沒有黑桃，牌面上的阻力較少。');
    if (people.length) out.push('人物牌有 ' + people.length + ' 張：' + people.map(function (c) { return c.name; }).join('、') + '。可能指身邊的人，也可能指你或對方的態度。');
    if (cards.some(function (d) { return d.id === 'J♥'; }) && cards.some(function (d) { return d.id === 'Q♥'; })) out.push('兩張 L\'Amante（J♥ 與 Q♥）同時出現，兩人之間的情感是這組牌的焦點。');
    var revs = cards.filter(function (d) { return d.rev; }).length;
    if (revs === 0) out.push('全部是正位，各張牌的主題表達得較直接。');
    else if (revs === n) out.push('全部是逆位，適合先整理狀況，再決定要不要行動。');
    else out.push('逆位有 ' + revs + ' 張，可以多留意：' + cards.map(function (d, i) { return d.rev ? SPREADS[spread].positions[i][0] : ''; }).filter(Boolean).join('、') + '。');
    return out;
  }

  function copyText(rec, when) {
    var S = SPREADS[rec.spread];
    var L = ['請依 La Vera Sibilla（52 張義大利 Sibilla 牌）自身的系統，以白話解析以下牌陣，不要套用塔羅或雷諾曼牌義；逐一說明每個位置與整體脈絡，並標明這是象徵性詮釋、哪些地方需要現實資訊確認。', '',
      '【問題】' + (rec.question || '（未填寫）'), '【牌陣】' + S.name, '【抽牌時間】' + when, '', '【牌面】'];
    rec.cards.forEach(function (d, i) {
      var c = byId[d.id];
      L.push((i + 1) + '. ' + S.positions[i][0] + '（' + S.positions[i][1] + '）：' + c.id + ' ' + label(d) + ' ' + c.name_it + '／' + c.name_en,
        '   關鍵詞：' + kw(d).join('、'), '   牌義（本站自撰）：' + text(d));
    });
    L.push('', '【規則判讀】');
    reading(rec.spread, rec.cards).forEach(function (t) { L.push('- ' + t); });
    L.push('', '以上為規則產生、無 AI 即時生成；屬象徵性詮釋、娛樂與文化參考，非事實或預測。');
    return L.join('\n');
  }
  function validRecord(r) {
    return !!r && typeof r.id === 'string' && typeof r.at === 'number' && typeof r.question === 'string' &&
      Object.prototype.hasOwnProperty.call(SPREADS, r.spread) && Array.isArray(r.cards) &&
      r.cards.length === SPREADS[r.spread].positions.length &&
      r.cards.every(function (d) { return d && Object.prototype.hasOwnProperty.call(byId, d.id) && typeof d.rev === 'boolean'; });
  }
  return { SPREADS: SPREADS, byId: byId, cryptoInt: cryptoInt, shuffle: shuffle, draw: draw, kw: kw, text: text,
           label: label, reading: reading, copyText: copyText, validRecord: validRecord };
})(typeof module !== 'undefined' && module.exports ? require('./cards.js') : SIBILLA_CARDS);
if (typeof module !== 'undefined' && module.exports) module.exports = SibillaEngine;
