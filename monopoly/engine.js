/* 命理大富翁規則（不碰 DOM、不連網）。用法：createMonopoly(HEXAGRAMS, TAROT_CARDS, MONOPOLY_EVENTS) */
function createMonopoly(HEX, TAROT, EVENTS) {
  'use strict';
  var TYPES = {
    start: { name: '起點／終點', mark: '起' }, hex: { name: '易經卦象', mark: '卦' }, tarot: { name: '塔羅', mark: '牌' },
    fate: { name: '命運', mark: '命' }, chance: { name: '機會', mark: '機' }, rest: { name: '休息', mark: '休' }
  };
  /* 環形 28 格：第 0 格是起點，走滿 28 步回到同一格即為終點 */
  var MAP = { G: 'hex', T: 'tarot', F: 'fate', C: 'chance', R: 'rest' };
  var BOARD = ['start'].concat('GTFCGTRGCTFGTCRGTFCGTRFGTCF'.split('').map(function (c) { return MAP[c]; }));
  var SIZE = BOARD.length;

  /* 以下兩組運勢值規則只供遊戲使用，不是傳統吉凶判定 */
  /* 卦：六爻中「當位」（初三五為陽、二四上為陰）的爻數減 3，得 -3 到 +3 */
  function hexValue(bin) {
    var n = 0;
    for (var i = 0; i < 6; i++) if ((bin[i] === '1') === (i % 2 === 0)) n++;
    return n - 3;
  }
  /* 塔羅：大牌 3、宮廷牌 2、數字牌 1；正位加、逆位減；牌面主題較沉重的牌相反 */
  var HEAVY = ['major-13', 'major-15', 'major-16', 'major-18', 'wands-10', 'cups-05', 'swords-03', 'swords-05', 'swords-08', 'swords-09', 'swords-10', 'pentacles-05'];
  function tarotValue(c, rev) {
    var v = c.major ? 3 : c.rank > 10 ? 2 : 1;
    return (HEAVY.indexOf(c.id) >= 0) === rev ? v : -v;
  }

  var CARDS = {};
  function add(type, id, fn) { CARDS[id] = { type: type, make: fn }; return id; }
  var IDS = {
    hex: Object.keys(HEX).map(function (b) {
      var h = HEX[b];
      return add('hex', 'hex-' + h.no, function () { return { title: '第 ' + h.no + ' 卦　' + h.name, text: h.summary, bin: b, value: hexValue(b) }; });
    }),
    tarot: TAROT.map(function (c) {
      return add('tarot', c.id, function (rev) { return { title: c.name + (rev ? '（逆位）' : '（正位）'), text: (rev ? c.rev : c.up).join('、'), rev: rev, value: tarotValue(c, rev) }; });
    }),
    fate: EVENTS.fate.map(function (e) { return add('fate', e.id, function () { return { title: e.title, text: e.text, value: e.value }; }); }),
    chance: EVENTS.chance.map(function (e) { return add('chance', e.id, function () { return { title: e.title, text: e.text, value: e.value }; }); })
  };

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
  /* 牌堆：{hex:[剩餘 id…], …}。抽完才重洗，跨局延續。saved 可帶入上次剩餘的牌，格式不符就換新的一疊 */
  function createDecks(saved, rand) {
    rand = rand || cryptoInt;
    var left = {};
    Object.keys(IDS).forEach(function (k) {
      var s = saved && saved[k];
      var ok = Array.isArray(s) && new Set(s).size === s.length && s.every(function (id) { return IDS[k].indexOf(id) >= 0; });
      left[k] = ok ? s.slice() : shuffle(IDS[k], rand);
    });
    return {
      left: left,
      draw: function (type) {
        if (!left[type].length) left[type] = shuffle(IDS[type], rand);
        var id = left[type].pop(), c = CARDS[id].make(type === 'tarot' && rand(2) === 1);
        c.id = id; c.type = type;
        return c;
      }
    };
  }
  function rollDie(rand) { return (rand || cryptoInt)(6) + 1; }

  function newGame() { return { pos: 0, steps: 0, luck: 0, rolls: [], log: [], done: false }; }
  /* 走 n 步並處理落點。超過終點時停在終點，不進入第二圈 */
  function play(game, n, decks) {
    if (game.done) throw new Error('這一局已經結束');
    if (!Number.isInteger(n) || n < 1 || n > 6) throw new Error('骰子須為 1–6');
    var moved = Math.min(n, SIZE - game.steps);
    game.steps += moved; game.pos = game.steps % SIZE;
    game.rolls.push(n);
    var type = BOARD[game.pos], card;
    if (game.steps === SIZE) { game.done = true; return { moved: moved, type: 'start', card: null }; }
    card = type === 'rest' ? { id: 'rest', type: 'rest', title: '休息一下', text: '找個樹蔭坐下喝口茶，什麼都不用做。', value: 1 } : decks.draw(type);
    game.luck += card.value;
    game.log.push({ step: game.steps, roll: n, card: card });
    return { moved: moved, type: type, card: card };
  }

  function signed(v) { return v > 0 ? '+' + v : String(v).replace('-', '−'); }
  function summary(game) {
    var L = game.luck, s = L >= 8 ? '一路順風，路上的好事一件接一件。' : L >= 3 ? '走得輕快，得到的比失去的多。' : L >= -2 ? '有起有落，平平穩穩走完一圈。' :
      L >= -7 ? '路上有些顛簸，還是走回了起點。' : '這一圈風浪不小，走完本身就值得記上一筆。';
    return '本局運勢值 ' + signed(L) + '：' + s;
  }
  function copyText(game, when) {
    var L = ['請把以下桌遊紀錄當成一段旅程，用輕鬆的語氣寫成一篇短短的解析：說明各張卦象、塔羅與事件卡如何串起來。這是娛樂遊戲，請勿當成預測。', '',
      '【遊戲】命理大富翁', '【時間】' + when, '【擲骰】' + game.rolls.join('、') + '（共 ' + game.rolls.length + ' 次）', '【運勢值】' + signed(game.luck), '【總結】' + summary(game), '', '【本局抽到的卡】'];
    game.log.forEach(function (e, i) { L.push((i + 1) + '. 第 ' + e.step + ' 格・' + TYPES[e.card.type].name + '：' + e.card.title + '｜' + e.card.text + '（' + signed(e.card.value) + '）'); });
    L.push('', '以上為隨機與固定規則產生、無 AI 即時生成；屬象徵性詮釋、娛樂與文化參考，非事實或預測。');
    return L.join('\n');
  }
  return { TYPES: TYPES, BOARD: BOARD, SIZE: SIZE, IDS: IDS, HEAVY: HEAVY, hexValue: hexValue, tarotValue: tarotValue, cryptoInt: cryptoInt,
           createDecks: createDecks, rollDie: rollDie, newGame: newGame, play: play, signed: signed, summary: summary, copyText: copyText };
}
if (typeof module !== 'undefined' && module.exports) module.exports = createMonopoly;
