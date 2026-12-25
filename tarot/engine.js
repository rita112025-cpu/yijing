/* 塔羅抽牌與規則判讀（純函式，瀏覽器與 Node 共用） */
var TarotEngine = (function (CARDS) {
  'use strict';
  /* 凱爾特十字的順序採 Waite 的排法：1 現況、2 橫跨、3 上、4 下、5 左、6 右，7–10 右側由下往上 */
  var SPREADS = {
    one: { name: '單張', positions: [['指引', '這件事現在最值得留意的地方']] },
    three: { name: '三張：過去・現在・未來', positions: [['過去', '帶你走到這裡的背景'], ['現在', '目前的狀態與重點'], ['未來', '照目前走向可能的發展']] },
    celtic: { name: '凱爾特十字', positions: [['現況', '目前的核心處境'], ['挑戰', '橫在眼前的阻力或助力'], ['目標', '意識上的期望，可能達到的最好狀態'],
      ['根基', '事情底層的原因'], ['過去', '正在離開的影響'], ['近期', '即將靠近的影響'], ['自己', '你面對此事的態度'],
      ['環境', '周圍的人與條件'], ['希望與恐懼', '心裡期待也害怕的事'], ['結果', '照目前走向的可能結果']] }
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
  /* 回傳 [{id, rev}]，依牌陣位置順序；整副洗牌後由上往下取，不會重複 */
  function draw(spread, rand) {
    rand = rand || cryptoInt;
    return shuffle(CARDS, rand).slice(0, SPREADS[spread].positions.length)
      .map(function (c) { return { id: c.id, rev: rand(2) === 1 }; });
  }
  function kw(d) { var c = byId[d.id]; return d.rev ? c.rev : c.up; }
  function text(d) { var c = byId[d.id]; return d.rev ? c.revText : c.upText; }
  function label(d) { return byId[d.id].name + (d.rev ? '（逆位）' : '（正位）'); }
  function short(d) { return '「' + kw(d)[0] + '」'; }

  function reading(spread, cards) {
    var out = [], n = cards.length, info = cards.map(function (d) { return byId[d.id]; });
    if (spread === 'one') {
      out.push('這張' + label(cards[0]) + '的重點是' + kw(cards[0]).join('、') + '。把它當成今天看這件事的一個角度。');
    } else if (spread === 'three') {
      out.push('三張牌的脈絡：從過去的' + short(cards[0]) + '，來到現在的' + short(cards[1]) + '，照目前走向，接下來的主題偏向' + short(cards[2]) + '。');
    } else {
      out.push('核心是現況的' + short(cards[0]) + '遇上挑戰的' + short(cards[1]) + '；底層的原因與' + short(cards[3]) + '有關，心中的目標則指向' + short(cards[2]) + '。');
      out.push('時間上，' + short(cards[4]) + '正在離開，' + short(cards[5]) + '逐漸靠近。');
      out.push('你的態度呈現' + short(cards[6]) + '，周圍環境呈現' + short(cards[7]) + '；期待與害怕都繞著' + short(cards[8]) + '。照目前走向，結果的主題是' + short(cards[9]) + '。');
    }
    if (n === 1) {
      out.push(info[0].major ? '這是大牌，傳統上代表較大的人生主題。' : '這是小牌，傳統上對應日常層面，領域是' + suitOf(info[0]).field + '。');
      return out;
    }
    var majors = info.filter(function (c) { return c.major; }).length, revs = cards.filter(function (d) { return d.rev; }).length;
    if (majors * 2 > n) out.push('大牌有 ' + majors + ' 張，超過一半，傳統上表示這件事牽涉較大的主題，不只是日常瑣事。');
    else if (majors === 0) out.push('沒有出現大牌，傳統上表示重點在日常層面，可以從具體的小事調整。');
    else out.push('大牌有 ' + majors + ' 張：' + info.filter(function (c) { return c.major; }).map(function (c) { return c.name; }).join('、') + '，可以優先留意這' + (majors > 1 ? '些位置' : '個位置') + '。');
    var counts = CARDS.SUITS.map(function (s) { return { s: s, n: info.filter(function (c) { return c.suit === s.key; }).length }; });
    var max = Math.max.apply(null, counts.map(function (c) { return c.n; }));
    if (max >= 2) {
      var top = counts.filter(function (c) { return c.n === max; });
      out.push('小牌以' + top.map(function (c) { return c.s.name; }).join('、') + '最多（' + (top.length > 1 ? '各 ' : '') + max + ' 張），重心偏向' + top.map(function (c) { return c.s.field; }).join('，以及') + '。');
    }
    if (n >= 10) {
      var none = counts.filter(function (c) { return c.n === 0; });
      if (none.length) out.push('沒有出現' + none.map(function (c) { return c.s.name; }).join('、') + '，' + none.map(function (c) { return c.s.field; }).join('、') + '可能是目前較少著墨的部分。');
    }
    var ranks = {};
    info.forEach(function (c) { if (!c.major) (ranks[c.rank] = ranks[c.rank] || []).push(c.name); });
    Object.keys(ranks).forEach(function (r) { if (ranks[r].length > 1) out.push(ranks[r].join('、') + '同階出現，代表相近的課題在不同領域重複。'); });
    if (revs === 0) out.push('全部是正位，各張牌的主題表達得較直接。');
    else if (revs === n) out.push('全部是逆位，適合先向內整理，再決定要不要行動。');
    else if (revs * 2 > n) out.push('逆位有 ' + revs + ' 張，超過一半，傳統上表示有些力量還沒順利表達，可以放慢一點。');
    else out.push('逆位有 ' + revs + ' 張，集中看這' + (revs > 1 ? '幾個' : '個') + '位置：' + cards.map(function (d, i) { return d.rev ? SPREADS[spread].positions[i][0] : ''; }).filter(Boolean).join('、') + '。');
    return out;
  }
  function suitOf(c) { return CARDS.SUITS.filter(function (s) { return s.key === c.suit; })[0]; }

  function copyText(rec, when) {
    var S = SPREADS[rec.spread];
    var L = ['請依塔羅牌的傳統象徵，以白話解析以下牌陣，逐一說明每個位置的意思與整體脈絡，並標明這是象徵性詮釋、哪些地方需要現實資訊確認。', '',
      '【問題】' + (rec.question || '（未填寫）'), '【牌陣】' + S.name, '【抽牌時間】' + when, '', '【牌面】'];
    rec.cards.forEach(function (d, i) {
      L.push((i + 1) + '. ' + S.positions[i][0] + '（' + S.positions[i][1] + '）：' + label(d) + ' ' + byId[d.id].en,
        '   關鍵詞：' + kw(d).join('、'), '   牌義：' + text(d));
    });
    L.push('', '【規則判讀】');
    reading(rec.spread, rec.cards).forEach(function (t) { L.push('- ' + t); });
    L.push('', '以上為規則產生、無 AI 即時生成；屬象徵性詮釋、娛樂與文化參考，非事實或預測。');
    return L.join('\n');
  }
  /* 檢查從 localStorage 讀回的記錄，壞掉的略過 */
  function validRecord(r) {
    return !!r && typeof r.id === 'string' && typeof r.at === 'number' && typeof r.question === 'string' &&
      Object.prototype.hasOwnProperty.call(SPREADS, r.spread) && Array.isArray(r.cards) &&
      r.cards.length === SPREADS[r.spread].positions.length &&
      r.cards.every(function (d) { return d && byId[d.id] && typeof d.rev === 'boolean'; });
  }
  return { SPREADS: SPREADS, byId: byId, cryptoInt: cryptoInt, shuffle: shuffle, draw: draw, kw: kw, text: text,
           label: label, reading: reading, copyText: copyText, validRecord: validRecord };
})(typeof module !== 'undefined' && module.exports ? require('./cards.js') : TAROT_CARDS);
if (typeof module !== 'undefined' && module.exports) module.exports = TarotEngine;
