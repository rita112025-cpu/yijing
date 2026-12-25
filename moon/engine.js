/* 每日月亮星座：計算與規則（純函式，瀏覽器與 Node 共用，不碰 DOM、不連網）
   月亮黃經與 Lahiri 歲差沿用本站 vedic/ 的同一組公式，兩頁排出的月亮星座才會一致。 */
var MoonEngine = (function () {
  'use strict';
  var DAY = 86400000;
  var SIGNS = ['牡羊座','金牛座','雙子座','巨蟹座','獅子座','處女座',
               '天秤座','天蠍座','射手座','摩羯座','水瓶座','雙魚座'];
  var SIGN_LORDS = ['火星','金星','水星','月亮','太陽','水星',
                    '金星','火星','木星','土星','土星','木星'];
  /* [中文宿名, 梵文名, 守護星, 性質] 性質為 Muhurta 傳統七分類 */
  var NAKSHATRAS = [
    ['婁宿','Ashwini','計都','輕快'],['胃宿','Bharani','金星','猛烈'],['昴宿','Krittika','太陽','混合'],
    ['畢宿','Rohini','月亮','固定'],['觜宿','Mrigashira','火星','柔和'],['參宿','Ardra','羅睺','銳利'],
    ['井宿','Punarvasu','木星','變動'],['鬼宿','Pushya','土星','輕快'],['柳宿','Ashlesha','水星','銳利'],
    ['星宿','Magha','計都','猛烈'],['張宿','Purva Phalguni','金星','猛烈'],['翼宿','Uttara Phalguni','太陽','固定'],
    ['軫宿','Hasta','月亮','輕快'],['角宿','Chitra','火星','柔和'],['亢宿','Swati','羅睺','變動'],
    ['氐宿','Vishakha','木星','混合'],['房宿','Anuradha','土星','柔和'],['心宿','Jyeshtha','水星','銳利'],
    ['尾宿','Mula','計都','銳利'],['箕宿','Purva Ashadha','金星','猛烈'],['斗宿','Uttara Ashadha','太陽','固定'],
    ['女宿','Shravana','月亮','變動'],['虛宿','Dhanishta','火星','變動'],['危宿','Shatabhisha','羅睺','變動'],
    ['室宿','Purva Bhadrapada','木星','猛烈'],['壁宿','Uttara Bhadrapada','土星','固定'],['奎宿','Revati','水星','柔和']
  ];
  var NATURES = {
    '固定': { gist: '宜把事情定下來', o: '星宿偏固定，做了決定就照著走', f: '適合整理長期的固定支出', c: '適合收尾與打地基', r: '說過的話記得兌現', h: '照平常的作息走最省力' },
    '變動': { gist: '宜移動與調整', o: '星宿偏變動，行程留一點彈性', f: '臨時花費先記下來', c: '適合外出、換方法試試', r: '換個地方聊，氣氛會不同', h: '起身走動幾回，別久坐' },
    '猛烈': { gist: '宜用力，也要收力', o: '星宿偏猛烈，力氣用在一件事上就好', f: '衝動下單前先隔一晚', c: '難啃的工作可以趁勢推進', r: '語氣放輕半分', h: '激烈活動前先暖身' },
    '混合': { gist: '宜分段處理', o: '星宿性質混合，快事慢事分開做', f: '大小花費分開看', c: '例行與急件分兩段處理', r: '先分清楚是要建議還是要陪伴', h: '忙一段就歇一段' },
    '輕快': { gist: '宜速辦小事', o: '星宿偏輕快，小事隨手就辦', f: '順手把小帳結清', c: '適合短會議與快速回覆', r: '一句簡短的問候就夠', h: '短時間的伸展就有幫助' },
    '柔和': { gist: '宜交流與美感', o: '星宿偏柔和，用商量的方式會更順', f: '為喜歡的東西花錢時設個上限', c: '適合溝通、設計與潤飾', r: '適合約朋友見面', h: '聽聽音樂，讓自己鬆下來' },
    '銳利': { gist: '宜切割與釐清', o: '星宿偏銳利，適合把不清楚的地方問明白', f: '適合刪掉用不到的訂閱', c: '適合除錯、檢查與刪減', r: '講重點，不翻舊帳', h: '少看一會兒螢幕，讓眼睛休息' }
  };
  /* 今日月亮自本命月亮起算的宮位。tone 依 Gochara 傳統：1、3、6、7、10、11 較順，8 宮宜放慢 */
  var HOUSES = [
    { theme: '自我與身心', tone: '順', o: '月亮回到你的本命星座，感受比平常鮮明，適合先照顧自己的步調', f: '花費容易跟著心情走，先列清單再買', c: '適合提出自己的想法，由你起頭的事較好推動', r: '直接說出需要，比等對方猜來得清楚', h: '留意睡眠與三餐是否規律' },
    { theme: '金錢與言語', tone: '平', o: '注意力落在手邊擁有的資源，適合盤點而不急著擴張', f: '適合對帳、整理預算', c: '用具體數字說明，會比形容詞有力', r: '說話的分寸是今天的重點', h: '飲食別過量，吃慢一點' },
    { theme: '勇氣與溝通', tone: '順', o: '行動的意願較強，適合把擱著的小事往前推', f: '適合比價、問清楚條件', c: '適合寫信、提案與短程往返', r: '主動聯絡一位久未說話的人', h: '適合散步或輕量運動' },
    { theme: '家庭與內在', tone: '緩', o: '心思容易往內收，適合留時間給家與自己', f: '家用與修繕的支出先估個上限', c: '適合整理環境與資料，不必急著表態', r: '家人之間多聽少辯', h: '早點休息，讓腦袋安靜下來' },
    { theme: '創意與學習', tone: '平', o: '想法多，適合玩、學、做一點沒有標準答案的事', f: '娛樂開銷先設額度', c: '適合發想，細節留到之後再定', r: '用輕鬆的方式表達好感', h: '別為了一個念頭想太久，換件事做' },
    { theme: '日常與解題', tone: '順', o: '處理問題的耐心較足，適合清掉待辦', f: '適合處理帳單與該結清的款項', c: '適合排除障礙、改善流程', r: '用幫忙做一件事來表達關心', h: '適合檢視日常習慣，從小處調整' },
    { theme: '伴侶與合作', tone: '順', o: '重心在與人互動，適合一起完成一件事', f: '牽涉到別人的錢，先把話講清楚', c: '適合協商、會面與找人搭檔', r: '適合好好吃一頓飯、聊聊近況', h: '找人一起活動，比較容易持續' },
    { theme: '轉化與深處', tone: '停', o: '傳統上稱為月亮八宮日，步調宜放慢，重要的事多確認一次', f: '避免倉促答應借貸或大額支出', c: '適合檢查與備份，新的開頭可以改天', r: '情緒上來時先停一下再回應', h: '把行程排鬆，保留喘息的空檔' },
    { theme: '信念與遠行', tone: '平', o: '適合把眼光放遠，想想這件事為什麼重要', f: '進修或旅行的花費先看整體計畫', c: '適合請教前輩、閱讀資料', r: '聊聊彼此相信的事，而不只是行程', h: '到戶外走走，看看遠方' },
    { theme: '事業與責任', tone: '順', o: '做事的狀態較容易被看見，適合完成該交付的事', f: '適合檢視收入來源與工作成本', c: '適合報告進度、承擔明確的任務', r: '忙碌時也留一句話給在意的人', h: '工作之間安排固定的休息' },
    { theme: '人際與收穫', tone: '順', o: '適合與朋友、社群往來，也適合驗收成果', f: '適合追蹤應收款項與儲蓄目標', c: '適合借重團隊與既有人脈', r: '朋友聚會讓人放鬆', h: '玩得開心也記得準時回家' },
    { theme: '休息與放下', tone: '緩', o: '適合收尾、獨處與整理心情，不必勉強自己熱絡', f: '留意零碎的小額支出', c: '適合幕後準備與結案', r: '需要獨處時，先告訴對方一聲', h: '把睡眠排在優先' }
  ];
  var TONES = { '順': '較順', '平': '平穩', '緩': '宜收斂', '停': '宜放慢' };
  /* 守護星 → 顏色與數字（娛樂用） */
  var LUCK = {
    '太陽': ['橘紅','#C8622D',1], '月亮': ['米白','#EFE8D2',2], '木星': ['鵝黃','#DDB84A',3],
    '羅睺': ['煙灰','#80868A',4], '水星': ['草綠','#5E8C52',5], '金星': ['粉白','#EBCFCB',6],
    '計都': ['赭褐','#8A5F42',7], '土星': ['靛藍','#33456B',8], '火星': ['朱紅','#B23A2E',9]
  };
  var ASPECTS = [['o','整體'],['f','財務'],['c','事業'],['r','關係'],['h','健康提醒']];

  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
  function norm180(x) { return norm360(x + 180) - 180; }
  function rad(d) { return d * Math.PI / 180; }
  function centuries(ms) { return (ms / DAY + 2440587.5 - 2451545.0) / 36525; }
  function ayanamsa(T) { return 23.85306 + 1.3969 * T; }

  /* Meeus 月亮黃經主要週期項 [D,M,M',F,係數 1e-6 度]，與 vedic/ 相同 */
  var LON_TERMS = [
    [0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],
    [0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],
    [2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
    [0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],
    [4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],
    [2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
    [2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],
    [2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],
    [0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],
    [2,0,0,2,-1495],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],
    [2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],
    [2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],
    [4,1,0,0,520],[1,0,-2,0,-487]
  ];
  /* 月亮黃緯主要項，只用於照亮比例 */
  var LAT_TERMS = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],
    [2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198]];

  function moonTropical(T) {
    var Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T + T * T * T / 538841 - T * T * T * T / 65194000;
    var D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + T * T * T / 545868 - T * T * T * T / 113065000;
    var M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T + T * T * T / 24490000;
    var Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + T * T * T / 69699 - T * T * T * T / 14712000;
    var F = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T - T * T * T / 3526000 + T * T * T * T / 863310000;
    var E = 1 - 0.002516 * T - 0.0000074 * T * T;
    function series(terms) {
      return terms.reduce(function (s, t) {
        return s + t[4] * Math.pow(E, Math.abs(t[1])) * Math.sin(rad(t[0] * D + t[1] * M + t[2] * Mp + t[3] * F));
      }, 0);
    }
    var sum = series(LON_TERMS) + 3958 * Math.sin(rad(119.75 + 131.849 * T)) +
      1962 * Math.sin(rad(53.09 + 479264.29 * T)) + 318 * Math.sin(rad(313.45 + 481266.484 * T));
    return { lon: norm360(Lp + sum / 1e6), lat: series(LAT_TERMS) / 1e6 };
  }
  /* 太陽視黃經（Meeus 低精度式，含光行差） */
  function sunTropical(T) {
    var L = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = rad(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    return norm360(L + (1.914602 - 0.004817 * T) * Math.sin(M) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M) - 0.00569);
  }
  function moonSidereal(ms) { var T = centuries(ms); return norm360(moonTropical(T).lon - ayanamsa(T)); }
  function elongation(ms) { var T = centuries(ms); return norm360(moonTropical(T).lon - sunTropical(T)); }
  function illumination(ms) {
    var T = centuries(ms), m = moonTropical(T);
    var cosPsi = Math.cos(rad(m.lat)) * Math.cos(rad(m.lon - sunTropical(T)));
    var psi = Math.acos(Math.max(-1, Math.min(1, cosPsi)));
    /* 相位角：太陽距離 / 月亮平均距離 */
    var i = Math.atan2(149597871 * Math.sin(psi), 385000 - 149597871 * cosPsi);
    return (1 + Math.cos(i)) / 2;
  }

  function signOf(lon) { return Math.floor(norm360(lon) / 30); }
  /* 每宿 13°20′；乘 3/40 而非除以 13.333…，並補 1e-10，避免正好落在邊界時被浮點誤差算到前一宿 */
  function nakIndex(lon) { return Math.floor(norm360(lon) * 3 / 40 + 1e-10) % 27; }
  function nakshatraOf(lon) {
    var i = nakIndex(lon), n = NAKSHATRAS[i], pos = norm360(norm360(lon) * 3 / 40 - i + 1e-10);
    return { index: i, zh: n[0], en: n[1], lord: n[2], nature: n[3], pada: Math.min(4, Math.floor(pos * 4) + 1) };
  }
  function fmtDeg(lon) {
    var x = norm360(lon) % 30, d = Math.floor(x), m = Math.floor((x - d) * 60);
    return d + '°' + (m < 10 ? '0' : '') + m + '′';
  }

  /* 朔望弦：0 朔、90 上弦、180 望、270 下弦。dir=1 找 ms 之後最近一次，dir=-1 找之前 */
  var QUARTERS = [[0,'朔（新月）'],[90,'上弦'],[180,'望（滿月）'],[270,'下弦']];
  var MEAN_RATE = 360 / 29.530588 / DAY;
  function findPhase(ms, target, dir) {
    var gap = dir > 0 ? norm360(target - elongation(ms)) : -norm360(elongation(ms) - target);
    var t = ms + gap / MEAN_RATE;
    for (var i = 0; i < 12; i++) t += norm180(target - elongation(t)) / MEAN_RATE;
    return t;
  }
  /* 朔望弦當天用該名稱，其餘日子依黃經差分成四段 */
  function phaseName(e, exact) {
    if (exact) return { 0: '新月', 90: '上弦月', 180: '滿月', 270: '下弦月' }[exact.target];
    return ['眉月','盈凸月','虧凸月','殘月'][Math.floor(norm360(e) / 90)];
  }

  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var ms = Date.UTC(+m[1], +m[2] - 1, +m[3]), d = new Date(ms);
    if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return +m[1] >= 1900 && +m[1] <= 2100 ? ms : null;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /* 以 tz 時區顯示 */
  function local(ms, tz) {
    var d = new Date(Math.round(ms / 60000) * 60000 + tz * 3600000);
    return { date: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()),
             time: pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) };
  }

  /* 當日 00:00–24:00 內換星座、換星宿的時刻 */
  function changes(start, fn) {
    var out = [], H = 3600000;
    for (var h = 0; h < 24; h++) {
      var a = start + h * H, b = a + H, before = fn(moonSidereal(a)), after = fn(moonSidereal(b));
      if (before === after) continue;
      while (b - a > 1000) { var mid = (a + b) / 2; if (fn(moonSidereal(mid)) === before) a = mid; else b = mid; }
      out.push({ ms: b, to: after });
    }
    return out;
  }

  /* dateStr: YYYY-MM-DD；minutes: 當地時間自 00:00 起的分鐘；tz: 時區偏移（小時） */
  function computeDay(dateStr, minutes, tz) {
    var utc0 = parseDate(dateStr);
    if (utc0 == null || !isFinite(minutes) || minutes < 0 || minutes >= 1440 ||
        !isFinite(tz) || tz < -12 || tz > 14) return null;
    var start = utc0 - tz * 3600000, ms = start + minutes * 60000;
    var lon = moonSidereal(ms), e = elongation(ms), exact = null;
    QUARTERS.forEach(function (q) {
      var t = findPhase(start, q[0], 1);
      if (t < start + DAY) exact = { name: q[1], ms: t, target: q[0] };
    });
    var next = QUARTERS.map(function (q) { return { name: q[1], ms: findPhase(ms, q[0], 1) }; })
      .sort(function (a, b) { return a.ms - b.ms; });
    var prev = QUARTERS.map(function (q) { return { name: q[1], ms: findPhase(ms, q[0], -1) }; })
      .sort(function (a, b) { return b.ms - a.ms; })[0];
    return { date: dateStr, minutes: minutes, tz: tz, ms: ms, lon: lon, sign: signOf(lon),
      signName: SIGNS[signOf(lon)], degText: fmtDeg(lon), nak: nakshatraOf(lon),
      ayanamsa: ayanamsa(centuries(ms)), elongation: e, waxing: e < 180, lit: illumination(ms),
      phase: phaseName(e, exact), exact: exact, prev: prev, next: next,
      signChanges: changes(start, signOf), nakChanges: changes(start, nakIndex) };
  }

  function houseFrom(natal, moonSign) { return (moonSign - natal + 12) % 12 + 1; }
  function fortune(day, natal) {
    var h = houseFrom(natal, day.sign), H = HOUSES[h - 1], N = NATURES[day.nak.nature], lines = {};
    ASPECTS.forEach(function (a) { lines[a[0]] = H[a[0]] + '；' + N[a[0]] + '。'; });
    var a = LUCK[day.nak.lord], b = LUCK[SIGN_LORDS[natal]];
    var n1 = a[2], n2 = (h + Number(day.date.slice(8))) % 9 + 1;
    if (n2 === n1) n2 = n2 % 9 + 1;
    return { natal: natal, natalName: SIGNS[natal], house: h, theme: H.theme, tone: TONES[H.tone], toneKey: H.tone,
      lines: lines, colors: a === b ? [a] : [a, b], numbers: [n1, n2] };
  }

  function copyText(day, f) {
    var L = ['請依吠陀占星的 Chandra Lagna（以本命月亮為第 1 宮）觀點，以白話解析以下今日月亮資料，並標明哪些是傳統解讀、哪些只是娛樂性質的規則文字。', '',
      '【今日月亮】', '日期時間：' + day.date + ' ' + pad(Math.floor(day.minutes / 60)) + ':' + pad(day.minutes % 60) + '（UTC' + (day.tz >= 0 ? '+' : '') + day.tz + '）',
      '恆星黃道位置（Lahiri）：' + day.signName + ' ' + day.degText + '（黃經 ' + day.lon.toFixed(2) + '°）',
      '星宿：' + day.nak.zh + '（' + day.nak.en + '）第 ' + day.nak.pada + ' 足，守護星' + day.nak.lord + '，性質' + day.nak.nature,
      '月相：' + day.phase + '，照亮 ' + (day.lit * 100).toFixed(1) + '%，' + (day.waxing ? '漸盈' : '漸虧')];
    day.signChanges.forEach(function (c) { L.push('當日換座：' + local(c.ms, day.tz).time + ' 進入' + SIGNS[c.to]); });
    day.nakChanges.forEach(function (c) { L.push('當日換宿：' + local(c.ms, day.tz).time + ' 進入' + NAKSHATRAS[c.to][0]); });
    if (f) {
      L.push('', '【本命月亮】' + f.natalName, '【今日宮位】第 ' + f.house + ' 宮（' + f.theme + '），' + f.tone, '', '【規則產生的運勢文字】');
      ASPECTS.forEach(function (a) { L.push(a[1] + '：' + f.lines[a[0]]); });
      L.push('幸運色：' + f.colors.map(function (c) { return c[0]; }).join('、') + '；幸運數字：' + f.numbers.join('、') + '（娛樂用）');
    }
    L.push('', '以上為規則產生、無 AI 即時生成；屬象徵性詮釋、娛樂與文化參考，非事實或預測。');
    return L.join('\n');
  }

  return { SIGNS: SIGNS, NAKSHATRAS: NAKSHATRAS, NATURES: NATURES, HOUSES: HOUSES, LUCK: LUCK, ASPECTS: ASPECTS,
    ayanamsa: ayanamsa, centuries: centuries, moonSidereal: moonSidereal, elongation: elongation,
    illumination: illumination, signOf: signOf, nakIndex: nakIndex, nakshatraOf: nakshatraOf, fmtDeg: fmtDeg,
    findPhase: findPhase, parseDate: parseDate, local: local, computeDay: computeDay,
    houseFrom: houseFrom, fortune: fortune, copyText: copyText };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MoonEngine;
