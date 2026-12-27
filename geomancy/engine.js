/* 西洋地占：起盤、推算、規則判讀（純函式，瀏覽器與 Node 共用） */
var GeoEngine = (function (FIGS) {
  'use strict';
  var ROWS = ['頭', '頸', '身', '足'];
  var MOTION = { 'in': '進入（穩定）', out: '離開（變動）', both: '兩可（上下對稱）' };
  var TONE = { good: '助力較多', mid: '看怎麼用', care: '需要多留意' };
  var TOPICS = { all: '整體', work: '工作與學習', love: '感情與人際', money: '金錢與資源', plan: '計畫與行動' };
  var METHODS = { hand: '按住點沙', quick: '快速起盤', manual: '自行輸入單雙' };
  /* 16 個位置；from 是相加的兩個位置，row 是女圖橫讀的行 */
  var POS = [
    { k: 'M1', n: '母一' }, { k: 'M2', n: '母二' }, { k: 'M3', n: '母三' }, { k: 'M4', n: '母四' },
    { k: 'D1', n: '女一', row: 0 }, { k: 'D2', n: '女二', row: 1 }, { k: 'D3', n: '女三', row: 2 }, { k: 'D4', n: '女四', row: 3 },
    { k: 'N1', n: '孫一', from: ['M1', 'M2'], about: '你自己目前的狀態' },
    { k: 'N2', n: '孫二', from: ['M3', 'M4'], about: '所問這件事的現況' },
    { k: 'N3', n: '孫三', from: ['D1', 'D2'], about: '身處的地方與環境' },
    { k: 'N4', n: '孫四', from: ['D3', 'D4'], about: '牽涉其中的其他人' },
    { k: 'RW', n: '右證人', from: ['N1', 'N2'], about: '你這一邊、已經走過的路' },
    { k: 'LW', n: '左證人', from: ['N3', 'N4'], about: '事情那一邊、接下來的走向' },
    { k: 'J', n: '裁判', from: ['RW', 'LW'], about: '整件事的總結' },
    { k: 'R', n: '調和', from: ['J', 'M1'], about: '這個總結回到你身上' }
  ];
  var byP = {}, posBy = {};
  FIGS.forEach(function (f) { byP[f.p] = f; });
  POS.forEach(function (p) { posBy[p.k] = p; });

  function cryptoInt(n) {
    var buf = new Uint32Array(1), lim = 4294967296 - 4294967296 % n;
    do { crypto.getRandomValues(buf); } while (buf[0] >= lim);
    return buf[0] % n;
  }
  function parity(count) { return count % 2 ? 1 : 2; }
  function add(a, b) {
    var s = '';
    for (var i = 0; i < 4; i++) s += parity(Number(a[i]) + Number(b[i]));
    return s;
  }
  function points(p) { return p.split('').reduce(function (s, c) { return s + Number(c); }, 0); }
  /* 快速起盤：每行 8 到 19 點，單雙各 6 種，機率相同 */
  function castLines(rand) {
    rand = rand || cryptoInt;
    var a = [];
    for (var i = 0; i < 16; i++) a.push(8 + rand(12));
    return a;
  }
  /* 手點：放開後補到至少 4 點，再由亂數加 0 或 1 點，所以單雙各半，不受按多久影響 */
  function finishLine(n, rand) { return Math.min(20, Math.max(4, n)) + (rand || cryptoInt)(2); }

  function chart(lines) {
    if (!validLines(lines)) throw new Error('需要 16 行、每行至少 1 點的整數');
    var f = {}, i, r;
    for (i = 0; i < 4; i++) f['M' + (i + 1)] = lines.slice(i * 4, i * 4 + 4).map(parity).join('');
    for (r = 0; r < 4; r++) f['D' + (r + 1)] = f.M1[r] + f.M2[r] + f.M3[r] + f.M4[r];
    POS.forEach(function (p) { if (p.from) f[p.k] = add(f[p.from[0]], f[p.from[1]]); });
    return f;
  }
  function validLines(a) {
    return Array.isArray(a) && a.length === 16 && a.every(function (n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n && n >= 1 && n <= 99; });
  }
  /* 驗算：裁判點數必為偶數；三組固定配對之和必相同 */
  function checks(f) {
    var a = add(f.N1, f.J), b = add(f.M2, f.R), c = add(f.N2, f.LW);
    return { judgePoints: points(f.J), judgeEven: points(f.J) % 2 === 0, pairs: [a, b, c], pairsSame: a === b && b === c };
  }
  /* 某個位置怎麼來：逐行說明 */
  function derive(lines, f, k) {
    var p = posBy[k], i = POS.indexOf(p), g = f[k];
    if (i < 4) return { title: p.n + '：看第 ' + (i * 4 + 1) + ' 到 ' + (i * 4 + 4) + ' 行的單雙',
      rows: ROWS.map(function (r, j) { var n = lines[i * 4 + j]; return { r: r, l: '第 ' + (i * 4 + j + 1) + ' 行', c: n + ' 點，' + (n % 2 ? '單' : '雙'), v: g[j] }; }) };
    if (i < 8) return { title: p.n + '：橫讀四個母圖的「' + ROWS[p.row] + '」',
      rows: ROWS.map(function (r, j) { return { r: r, l: '母' + '一二三四'[j] + '的' + ROWS[p.row], c: g[j] + ' 點，照抄', v: g[j] }; }) };
    var A = p.from[0], B = p.from[1];
    return { title: p.n + '：' + posBy[A].n + '加' + posBy[B].n, from: [A, B],
      rows: ROWS.map(function (r, j) { var x = Number(f[A][j]), y = Number(f[B][j]); return { r: r, l: x + ' + ' + y + ' = ' + (x + y), c: (x + y) % 2 ? '單數，記 1 點' : '雙數，記 2 點', v: g[j] }; }) };
  }
  var PAIR = {
    'good-good': '兩邊的條件都不錯，照現在的方向穩穩走就好。',
    'good-mid': '你這邊的準備不差，後面會怎麼發展，看你怎麼用。',
    'good-care': '你這邊的條件不錯，接下來那一段需要放慢、多確認。',
    'mid-good': '起點普通，接下來的條件有機會變好。',
    'mid-mid': '兩邊都還沒有明顯傾向，你的選擇影響比較大。',
    'mid-care': '起點普通，接下來有些地方要先準備。',
    'care-good': '前面走得比較辛苦，接下來有機會鬆一點。',
    'care-mid': '前面累積了一些壓力，接下來還有調整的空間。',
    'care-care': '兩邊都提醒你慢一點，先照顧好自己，再處理最重要的一件。'
  };
  function reading(f, topic) {
    var J = byP[f.J], R = byP[f.R], a = byP[f.RW], b = byP[f.LW], out = [], cnt = {}, rep;
    out.push({ h: '總結', t: '裁判是「' + J.zh + '」（' + J.la + '）。' + J.core });
    if (topic && topic !== 'all' && J.t[topic]) out.push({ h: TOPICS[topic], t: J.t[topic] });
    out.push({ h: '從哪裡來、往哪裡去', t: (a.p === b.p ? '兩位證人都是「' + a.zh + '」，你這一邊和事情那一邊說的是同一個主題：' + a.core :
      '右證人「' + a.zh + '」說的是你這一邊：' + a.core + '左證人「' + b.zh + '」說的是事情那一邊：' + b.core) + PAIR[a.tone + '-' + b.tone] });
    out.push({ h: '可以怎麼做', t: J.use + (b.p === J.p ? '' : '面對接下來的部分：' + b.use) });
    out.push({ h: '留意', t: J.care });
    out.push({ h: '回到你身上', t: '調和是「' + R.zh + '」，關鍵詞是' + R.kw.join('、') + '。' + (R.p === J.p ? '它和裁判相同，總結的主題也就是你自己要面對的主題。' : R.use) });
    POS.slice(0, 15).forEach(function (p) { cnt[f[p.k]] = (cnt[f[p.k]] || 0) + 1; });
    rep = Object.keys(cnt).filter(function (k) { return cnt[k] >= 4; }).sort(function (x, y) { return cnt[y] - cnt[x]; });
    if (rep.length) out.push({ h: '反覆出現', t: rep.map(function (k) { return '「' + byP[k].zh + '」出現 ' + cnt[k] + ' 次'; }).join('，') + '，' + byP[rep[0]].kw.join('、') + '是這張盤的背景主題。' });
    out.push({ h: '問自己', t: J.ask });
    return out;
  }
  function dots(p) { return p.split('').map(function (c) { return c === '1' ? '●' : '●●'; }).join(' / '); }
  function copyText(rec, when) {
    var f = chart(rec.lines), c = checks(f), L = [
      '請依西洋地占（Geomancy，歐洲盾形盤）自身的系統，用白話解析以下這張盤。不要套用塔羅、易經、占星宮位或其他系統的牌義。請先說裁判，再說兩位證人怎麼合成裁判，最後給可以實際做的建議；語氣平和、不宿命，標明這是象徵性詮釋，並指出哪些地方需要現實資訊確認。', '',
      '【問題】' + (rec.question || '（未填寫）'), '【面向】' + TOPICS[rec.topic], '【起盤方式】' + METHODS[rec.method], '【起盤時間】' + when, '',
      '【排法】女圖橫讀四母的頭、頸、身、足；孫一＝母一＋母二，孫二＝母三＋母四，孫三＝女一＋女二，孫四＝女三＋女四；右證人＝孫一＋孫二，左證人＝孫三＋孫四；裁判＝右證人＋左證人；調和＝裁判＋母一。相加後單數記 1 點、雙數記 2 點。', '', '【盤面】由上到下：頭 / 頸 / 身 / 足'];
    POS.forEach(function (p) {
      var g = byP[f[p.k]];
      L.push('- ' + p.n + (p.about ? '（' + p.about + '）' : '') + '：' + g.zh + ' ' + g.la + '　' + dots(g.p));
    });
    L.push('', '【驗算】裁判共 ' + c.judgePoints + ' 點，為偶數，' + (c.pairsSame ? '三組配對相符。' : '三組配對不符，請先重算。'), '', '【傳統歸屬】行星與元素依 Agrippa《Of Geomancy》1655 年英譯本所記');
    ['RW', 'LW', 'J', 'R'].forEach(function (k) { var g = byP[f[k]]; L.push('- ' + posBy[k].n + ' ' + g.zh + '：' + g.planet + '、' + g.element + '元素、' + MOTION[g.motion]); });
    L.push('', '【本站白話整理（自撰，非古籍原文）】');
    reading(f, rec.topic).forEach(function (s) { L.push('- ' + s.h + '：' + s.t); });
    L.push('', '以上由固定規則產生，不是 AI 即時生成。屬象徵性詮釋與文化參考，不是事實或預測，目前無法用科學方法驗證；醫療、投資、法律事項請找專業人士。');
    return L.join('\n');
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function validRecord(r) {
    return !!r && typeof r.id === 'string' && typeof r.at === 'number' && isFinite(r.at) && typeof r.question === 'string' &&
      typeof r.topic === 'string' && has(TOPICS, r.topic) && typeof r.method === 'string' && has(METHODS, r.method) && validLines(r.lines);
  }
  return { ROWS: ROWS, POS: POS, posBy: posBy, byP: byP, MOTION: MOTION, TONE: TONE, TOPICS: TOPICS, METHODS: METHODS, PAIR: PAIR, cryptoInt: cryptoInt, parity: parity, add: add,
    points: points, castLines: castLines, finishLine: finishLine, chart: chart, checks: checks, derive: derive, reading: reading, copyText: copyText, validLines: validLines, validRecord: validRecord };
})(typeof module !== 'undefined' && module.exports ? require('./figures.js') : GEO_FIGURES);
if (typeof module !== 'undefined' && module.exports) module.exports = GeoEngine;
