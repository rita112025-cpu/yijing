/* 占卜計算核心：只做計算與規則整理，不碰畫面。
   三套系統各有自己的起卦函式，互不呼叫：castCoins（金錢卦）、castMeihua*（梅花易數）、castClock（時間取卦）。
   爻一律由下往上存放：index 0 = 初爻，index 5 = 上爻；1 = 陽、0 = 陰。 */
"use strict";
const Yi = (() => {
  const D = typeof HEX !== "undefined" ? { HEX, JIE, LUNAR } : require("./data/yijing-data.js");
  const mod = (a, n) => ((a % n) + n) % n;
  const GAN = "甲乙丙丁戊己庚辛壬癸", ZHI = "子丑寅卯辰巳午未申酉戌亥";
  const YAO = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];

  /* ── 五行 ── */
  const WX = "木火土金水"; // 相生順序
  const ZHI_WX = { 子: "水", 丑: "土", 寅: "木", 卯: "木", 辰: "土", 巳: "火", 午: "火", 未: "土", 申: "金", 酉: "金", 戌: "土", 亥: "水" };
  const sheng = (a, b) => mod(WX.indexOf(b) - WX.indexOf(a), 5) === 1; // a 生 b
  const ke = (a, b) => mod(WX.indexOf(b) - WX.indexOf(a), 5) === 2;    // a 剋 b
  const genOf = e => WX[mod(WX.indexOf(e) - 1, 5)];  // 生 e 者
  const keOf = e => WX[mod(WX.indexOf(e) - 2, 5)];   // 剋 e 者
  const rel = (a, b) => a === b ? "比和" : sheng(a, b) ? "生" : ke(a, b) ? "剋" : sheng(b, a) ? "被生" : "被剋"; // a 對 b
  const chong = (a, b) => mod(ZHI.indexOf(a) - ZHI.indexOf(b), 12) === 6;
  const chongOf = z => ZHI[mod(ZHI.indexOf(z) + 6, 12)];
  const HE = { 子: "丑", 丑: "子", 寅: "亥", 亥: "寅", 卯: "戌", 戌: "卯", 辰: "酉", 酉: "辰", 巳: "申", 申: "巳", 午: "未", 未: "午" };
  const MU = { 木: "未", 火: "戌", 土: "辰", 金: "丑", 水: "辰" };   // 墓（土隨水，水土同宮）
  const JUE = { 木: "申", 火: "亥", 土: "巳", 金: "寅", 水: "巳" };  // 絕
  /** 月令旺衰：旺（同月令）相（月令所生）休（生月令）囚（剋月令）死（月令所剋） */
  const season = (el, monthZhi) => {
    const m = ZHI_WX[monthZhi];
    return el === m ? "旺" : sheng(m, el) ? "相" : sheng(el, m) ? "休" : ke(el, m) ? "囚" : "死";
  };

  /* ── 八卦：先天數、五行 ── */
  const TRI = [null,
    { n: 1, name: "乾", bits: "111", img: "天", wx: "金" }, { n: 2, name: "兌", bits: "110", img: "澤", wx: "金" },
    { n: 3, name: "離", bits: "101", img: "火", wx: "火" }, { n: 4, name: "震", bits: "100", img: "雷", wx: "木" },
    { n: 5, name: "巽", bits: "011", img: "風", wx: "木" }, { n: 6, name: "坎", bits: "010", img: "水", wx: "水" },
    { n: 7, name: "艮", bits: "001", img: "山", wx: "土" }, { n: 8, name: "坤", bits: "000", img: "地", wx: "土" }];
  const triBits = b => TRI.find(t => t && t.bits === b);
  const triNum = n => TRI[mod(n, 8) || 8];

  /* ── 六十四卦 ── */
  const hexMap = {};
  D.HEX.forEach(h => { hexMap[h[1]] = { no: h[0], bits: h[1], name: h[2], full: h[3], gua: h[4], yao: h.slice(5, 11), yong: h[11] || "" }; });
  const hex = bits => hexMap[bits];
  const flip = (bits, idx) => [...bits].map((c, i) => idx.includes(i) ? (c === "1" ? "0" : "1") : c).join("");
  const lower = b => triBits(b.slice(0, 3)), upper = b => triBits(b.slice(3));

  /* ── 八宮：由八純卦依次變初、二、三、四、五爻，再變回四爻（遊魂），下卦復原（歸魂） ── */
  const GEN = ["八純", "一世", "二世", "三世", "四世", "五世", "遊魂", "歸魂"], SHI = [5, 0, 1, 2, 3, 4, 3, 2];
  const palace = {};
  for (const t of TRI.slice(1)) {
    let b = t.bits + t.bits; const seq = [b];
    for (let i = 0; i < 5; i++) seq.push(b = flip(b, [i]));
    seq.push(b = flip(b, [3])); seq.push(t.bits + b.slice(3));
    seq.forEach((x, g) => palace[x] = { tri: t.name, wx: t.wx, gen: GEN[g], shi: SHI[g], ying: mod(SHI[g] + 3, 6), pure: t.bits + t.bits });
  }

  /* ── 納甲：每卦 [內干, 內三支, 外干, 外三支] ── */
  const NJ = { 乾: ["甲", "子寅辰", "壬", "午申戌"], 坎: ["戊", "寅辰午", "戊", "申戌子"], 艮: ["丙", "辰午申", "丙", "戌子寅"], 震: ["庚", "子寅辰", "庚", "午申戌"],
    巽: ["辛", "丑亥酉", "辛", "未巳卯"], 離: ["己", "卯丑亥", "己", "酉未巳"], 坤: ["乙", "未巳卯", "癸", "丑亥酉"], 兌: ["丁", "巳卯丑", "丁", "亥酉未"] };
  const KIN = { 比和: "兄弟", 生: "子孫", 剋: "妻財", 被生: "父母", 被剋: "官鬼" }; // 宮五行（我）對爻五行
  const najia = (bits, wx) => [0, 1, 2, 3, 4, 5].map(i => {
    const a = NJ[(i < 3 ? lower(bits) : upper(bits)).name];
    const gan = i < 3 ? a[0] : a[2], zhi = (i < 3 ? a[1] : a[3])[i % 3], el = ZHI_WX[zhi];
    return { gan, zhi, wx: el, kin: KIN[rel(wx, el)] };
  });
  const CHONG6 = new Set(["111111", "110110", "101101", "100100", "011011", "010010", "001001", "000000", "111100", "100111"]);
  const HE6 = new Set(["000111", "010110", "001101", "000100", "110010", "101001", "100000", "111000"]);
  const GODS = ["青龍", "朱雀", "勾陳", "螣蛇", "白虎", "玄武"];
  const GOD0 = { 甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 3, 庚: 4, 辛: 4, 壬: 5, 癸: 5 };
  /** 日柱所在旬的兩個空亡地支 */
  const xunkong = (g, z) => { const s = mod(ZHI.indexOf(z) - GAN.indexOf(g), 12); return [ZHI[mod(s + 10, 12)], ZHI[mod(s + 11, 12)]]; };

  /* ── 曆法（台灣時間） ── */
  const MIN = 60000, DAY = 864e5;
  const jdn = (y, m, d) => Date.UTC(y, m - 1, d) / DAY + 2440588;
  const fromJdn = j => { const t = new Date((j - 2440588) * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
  const RANGE = { from: 1980, to: 2080 };
  /** 該年第 k 個節（0=小寒 … 11=大雪）的時刻，回傳「台灣時間當成 UTC」的毫秒 */
  const JIE_NAME = ["小寒", "立春", "驚蟄", "清明", "立夏", "芒種", "小暑", "立秋", "白露", "寒露", "立冬", "大雪"];
  const jieAt = (y, k) => { if (k > 11) { y += Math.floor(k / 12); k %= 12; } if (k < 0) { y += Math.floor(k / 12); k = mod(k, 12); }
    const p = ((y - D.JIE.from) * 12 + k) * 4; return Date.UTC(y, 0, 1) + parseInt(D.JIE.data.slice(p, p + 4), 36) * MIN; };
  const lunarOf = J => { // 農曆年月日
    let s = D.LUNAR.start, m = D.LUNAR.month, y = 1979;
    for (let i = 0; i < D.LUNAR.data.length; i++) {
      const c = +D.LUNAR.data[i], leap = c > 1, len = 29 + (c & 1);
      if (i > 0 && !leap) { m = m % 12 + 1; if (m === 1) y++; }
      if (J < s + len) return { y, m, d: J - s + 1, leap };
      s += len;
    }
    return null;
  };
  const LM = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
  const LD = d => d === 10 ? "初十" : d === 20 ? "二十" : d === 30 ? "三十" : ["初", "十", "廿"][Math.floor(d / 10)] + "一二三四五六七八九"[d % 10 - 1];
  /**
   * 曆法換算。t={y,m,d,h,mi,s}，一律視為台灣時間（UTC+8）。
   * dayChange: "zi"＝23:00（子時）換日；"mid"＝24:00 換日。日柱與農曆日同用這個設定，月建依節氣時刻不受影響。
   */
  const calendar = (t, dayChange = "zi") => {
    const J0 = jdn(t.y, t.m, t.d), J = J0 + (dayChange === "zi" && t.h >= 23 ? 1 : 0);
    const now = Date.UTC(t.y, t.m - 1, t.d, t.h, t.mi, t.s || 0);
    let k = 11; while (k >= 0 && jieAt(t.y, k) > now) k--;          // k=-1 → 仍在前一年大雪後
    const mz = mod(k + 1, 12);                                       // 小寒=丑(1) … 大雪=子(0)
    const yz = k >= 1 ? t.y : t.y - 1;                                // 干支年以立春為界（只用來推月干）
    const inYear = mod(mz - 2, 12);                                   // 寅月=0
    const mg = mod((mod(yz - 4, 10) % 5) * 2 + 2 + inYear, 10);
    const day = mod(J - 11, 60);                                      // JDN 11 ≡ 甲子
    const lu = lunarOf(J), hz = Math.floor(mod(t.h + 1, 24) / 2);
    const prev = jieAt(t.y, k), next = jieAt(t.y, k + 1);
    return { month: GAN[mg] + ZHI[mz], day: GAN[day % 10] + ZHI[day % 12], kong: xunkong(GAN[day % 10], ZHI[day % 12]),
      lunar: { ...lu, yearZhi: ZHI[mod(lu.y - 4, 12)], yearGan: GAN[mod(lu.y - 4, 10)], text: `農曆${GAN[mod(lu.y - 4, 10)]}${ZHI[mod(lu.y - 4, 12)]}年${lu.leap ? "閏" : ""}${LM[lu.m - 1]}月${LD(lu.d)}` },
      hourZhi: ZHI[hz], hourNum: hz + 1, jdn: J, civilJdn: J0, late: t.h >= 23,
      jie: { name: JIE_NAME[mod(k, 12)], at: prev, nextName: JIE_NAME[mod(k + 1, 12)], nextAt: next, near: Math.min(now - prev, next - now) <= 120 * MIN } };
  };
  const fmtMs = (ms, time) => { const d = new Date(ms), p = n => String(n).padStart(2, "0");
    return `${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()}` + (time ? ` ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}` : ""); };
  /** 起卦日之後，下一個指定地支的日子（不含當天） */
  const nextDay = (J, z) => { let n = J + 1; while (ZHI[mod(n - 11, 12)] !== z) n++; const d = fromJdn(n); return `${d.y}/${d.m}/${d.d}`; };
  /** 起卦時刻之後，地支屬於 list 的月份區間；相連的月合併；目前正在其中就從現在算起 */
  const nextMonths = (now, list) => {
    const y = new Date(now).getUTCFullYear(), segs = [];
    for (let k = -1; k <= 22; k++) {
      const a = jieAt(y, k), b = jieAt(y, k + 1), z = ZHI[mod(k + 1, 12)];
      if (b <= now || !list.includes(z)) continue;
      const last = segs[segs.length - 1];
      if (last && last.b === a) { last.b = b; last.z += z; } else segs.push({ a, b, z, cur: a <= now });
    }
    return segs;
  };
  const segText = s => `${s.z}月，約 ${s.cur ? "起卦當下" : fmtMs(s.a)}～${fmtMs(s.b)}`;

  /* ── 一、金錢卦 ── */
  const COIN = { 3: { name: "老陽", yang: 1, move: 1, face: "三正" }, 2: { name: "少陰", yang: 0, move: 0, face: "兩正一反" }, 1: { name: "少陽", yang: 1, move: 0, face: "一正兩反" }, 0: { name: "老陰", yang: 0, move: 1, face: "三反" } };
  /** heads：六個 0–3 的「正面數」，由初爻起。month/day 為已確認的月建地支與日干支。 */
  const castCoins = (heads, monthZhi, dayGZ) => {
    const L = heads.map(h => COIN[h]), bits = L.map(l => l.yang).join(""), mv = L.flatMap((l, i) => l.move ? [i] : []);
    const bian = mv.length ? flip(bits, mv) : null, P = palace[bits], [dg, dz] = dayGZ, kong = xunkong(dg, dz);
    const main = najia(bits, P.wx), chg = bian ? najia(bian, P.wx) : null, pure = najia(P.pure, P.wx);
    const have = new Set(main.map(l => l.kin)), noKin = ["父母", "兄弟", "官鬼", "妻財", "子孫"].filter(k => !have.has(k));
    const mark = l => ({ ...l, season: season(l.wx, monthZhi), kong: kong.includes(l.zhi), po: chong(l.zhi, monthZhi), dayChong: chong(l.zhi, dz), onMonth: l.zhi === monthZhi, onDay: l.zhi === dz });
    const lines = main.map((l, i) => {
      const o = { i, yang: L[i].yang, move: !!L[i].move, coin: L[i], ...mark(l), god: GODS[(GOD0[dg] + i) % 6], shi: i === P.shi, ying: i === P.ying };
      const strong = "旺相".includes(o.season) && !o.po;
      if (o.dayChong) o.chongType = o.move ? "動逢日沖" : strong ? "暗動" : "日破";
      o.active = o.move || o.chongType === "暗動";
      if (noKin.includes(pure[i].kin)) o.fu = mark(pure[i]);
      if (o.move) { const c = mark(chg[i]); o.to = c; o.change = changeOf(o, c); }
      return o;
    });
    return { sys: "coin", bits, bian, moving: mv, palace: P, lines, chg: chg && chg.map(mark), kong, monthZhi, dayGZ, noKin,
      type: CHONG6.has(bits) ? "六沖" : HE6.has(bits) ? "六合" : "", bianType: bian ? (CHONG6.has(bian) ? "六沖" : HE6.has(bian) ? "六合" : "") : "" };
  };
  const JIN = { 亥: "子", 寅: "卯", 巳: "午", 申: "酉", 丑: "辰", 辰: "未", 未: "戌", 戌: "丑" };
  const changeOf = (o, c) => {
    const r = [];
    if (sheng(c.wx, o.wx)) r.push("回頭生"); if (ke(c.wx, o.wx)) r.push("回頭剋");
    if (JIN[o.zhi] === c.zhi) r.push("化進神"); if (JIN[c.zhi] === o.zhi) r.push("化退神");
    if (o.zhi === c.zhi) r.push("化伏吟"); if (chong(o.zhi, c.zhi)) r.push("化回頭沖");
    if (HE[o.zhi] === c.zhi) r.push("化回頭合");
    if (MU[o.wx] === c.zhi) r.push("化墓"); if (JUE[o.wx] === c.zhi) r.push("化絕");
    if (c.kong) r.push("化空"); if (c.po) r.push("化破");
    return r;
  };

  /* 問事類別 → 用神（依使用者規則） */
  const CAT = {
    感情婚姻: { sex: { 男: ["妻財"], 女: ["官鬼"] } }, 工作: { use: ["官鬼"] }, 身體健康: { use: ["世爻", "官鬼"] }, 財運運勢: { use: ["妻財"] }, 考試求學: { use: ["父母"] },
    投資: { use: ["妻財"] }, 家宅: { use: ["父母"] }, 社會: { ask: true }, 失物: { use: ["妻財"], fu: true }, 其他: { ask: true } };
  const useOf = (cat, sex, pick) => { const c = CAT[cat]; if (!c) return null; if (c.ask) return pick ? [pick] : null; if (c.sex) return c.sex[sex] || null; return c.use; };

  /** 單一爻（或伏神）受月、日、動爻影響的加減分，每一項都留文字理由 */
  const weigh = (r, l, opt = {}) => {
    const f = [], add = (w, t) => f.push({ w, t }), dz = r.dayGZ[1], dw = ZHI_WX[dz], hid = opt.hidden;
    const strong = "旺相".includes(l.season) && !l.po;
    if (l.po) add(-2, `逢月破（${r.monthZhi}月沖${l.zhi}），本月使不上力`);
    else if (l.onMonth) add(3, `臨月建（${r.monthZhi}），很有力`);
    else add({ 旺: 2, 相: 2, 休: -0.5, 囚: -1, 死: -2 }[l.season], `月令${l.season}（${r.monthZhi}月屬${ZHI_WX[r.monthZhi]}，${l.wx}在此月為${l.season}）`);
    if (l.onDay) add(2, `臨日辰（${dz}）`);
    else if (l.dayChong) { if (l.move) add(-0.5, "動爻逢日沖，力量不穩"); else if (strong) add(1, "旺相逢日沖＝暗動，有暗中推動"); else add(-1.5, "休囚逢日沖＝日破，較無力"); }
    else { if (sheng(dw, l.wx)) add(2, `日辰${dz}（${dw}）來生`); else if (ke(dw, l.wx)) add(-2, `日辰${dz}（${dw}）來剋`); else if (dw === l.wx) add(1, `日辰${dz}比助`); if (HE[l.zhi] === dz) add(0.5, `日辰${dz}相合`); }
    if (l.kong) add(l.move || strong ? -0.5 : -1.5, l.move || strong ? "旬空，但有氣或發動，出空後可用" : "旬空又休囚，眼前落不了實");
    if (l.move) for (const c of l.change) { const w = { 回頭生: 2, 回頭剋: -3, 化進神: 1.5, 化退神: -1.5, 化伏吟: -0.5, 化回頭沖: -1, 化墓: -1, 化絕: -1, 化空: -0.5, 化破: -1 }[c]; if (w) add(w, `發動後${c}（${l.zhi}化${l.to.zhi}）`); }
    const act = r.lines.filter(x => x.active && (hid || x.i !== l.i));
    const yuan = act.filter(x => sheng(x.wx, l.wx)), ji = act.filter(x => ke(x.wx, l.wx)), pos = x => `${YAO[x.i]}${x.kin}${x.zhi}${x.wx}`;
    yuan.forEach(x => add(2, `原神${pos(x)}${x.move ? "發動" : "暗動"}來生`));
    ji.forEach(x => yuan.length ? add(0, `忌神${pos(x)}也動，但原神同動，貪生忘剋，壓力減輕`) : add(-2.5, `忌神${pos(x)}${x.move ? "發動" : "暗動"}來剋`));
    if (!yuan.length && !ji.length && act.length) add(0, "其他動爻對它沒有直接生剋");
    if (hid) { const fly = r.lines[l.i]; add(-1, `不現於卦中，伏在${YAO[l.i]}${fly.kin}${fly.zhi}${fly.wx}之下，需等時機浮現`);
      if (sheng(fly.wx, l.wx)) add(1, "飛神生伏神，較容易浮現"); if (ke(fly.wx, l.wx)) add(-1.5, "飛神剋伏神，受壓制"); if (fly.kong || fly.po) add(0.5, "飛神空破，伏神較容易出來"); }
    return { factors: f, score: f.reduce((a, x) => a + x.w, 0) };
  };
  const label = s => s >= 3 ? "偏順" : s <= -2 ? "多阻" : "拉鋸";

  const readCoins = (r, use, cat, now, J, chosen) => {
    const res = [], notes = [];
    for (const u of use) {
      let c = u === "世爻" ? [r.lines[r.palace.shi]] : u === "應爻" ? [r.lines[r.palace.ying]] : r.lines.filter(l => l.kin === u), hidden = false;
      if (!c.length) { c = r.lines.filter(l => l.fu && l.fu.kin === u).map(l => ({ ...l.fu, i: l.i, move: false })); hidden = true; }
      const w = c.map(l => ({ l, ...weigh(r, l, { hidden }) }));
      const rank = x => (x.l.move ? 100 : 0) + (x.l.chongType === "暗動" ? 60 : 0) + (x.l.shi ? 40 : 0) + x.score;
      w.sort((a, b) => rank(b) - rank(a));
      const pick = w.find(x => chosen && chosen[u] === x.l.i) || w[0];
      res.push({ use: u, hidden, all: w.map(x => x.l.i).sort(), ...pick });
      if (w.length > 1) notes.push(`${u}在卦中出現 ${w.length} 次，預設取${pick === w[0] ? "最有作用的" : "你指定的"}${YAO[pick.l.i]}（順序：發動、暗動、持世、力量），可改選。`);
    }
    const shi = r.lines[r.palace.shi], ying = r.lines[r.palace.ying], sy = rel(shi.wx, ying.wx);
    notes.push(`世爻${shi.zhi}${shi.wx}、應爻${ying.zhi}${ying.wx}：${{ 比和: "世應比和，雙方立場相近", 生: "世生應，你付出較多", 剋: "世剋應，主動權偏在你", 被生: "應生世，對方或環境對你有幫助", 被剋: "應剋世，對方或環境給你壓力" }[sy]}。`);
    if (r.type) notes.push(r.type === "六沖" ? "本卦為六沖卦，事情變動快、容易散，不宜拖。" : "本卦為六合卦，事情較能聚合，但步調偏慢。");
    if (r.bianType) notes.push(`變卦為${r.bianType}卦，${r.bianType === "六沖" ? "後段要防鬆散生變" : "後段有機會收攏"}。`);
    if (!r.moving.length) notes.push("六爻皆靜，沒有變卦，以用神的旺衰與日月為主。");
    if (cat === "失物") { const f = r.lines.filter(l => l.fu && l.fu.kin === "妻財"); notes.push(f.length ? `妻財伏在${YAO[f[0].i]}${f[0].kin}${f[0].zhi}${f[0].wx}之下，東西像是被別的物品蓋住或收在裡面。` : "妻財在卦中可見，沒有妻財伏神。"); }
    let score, main = res[0];
    if (cat === "身體健康" && res.length === 2) { score = res[0].score - res[1].score / 2; notes.push("健康類：世爻代表自己，越有力越好；官鬼代表困擾，越弱越好，所以兩者分開看。"); }
    else { score = main.score; if (!main.hidden && main.l.shi) { score += 1; notes.push("用神持世，事情與你切身相關，也較掌握得到（加 1）。"); } }
    return { kind: "coin", res, notes, score, verdict: label(score), timing: timeCoins(r, main, now, J) };
  };
  /* 應期規則：靜待沖值、動待合值、空待出空、破待填實或出月、伏待值日、弱待生旺 */
  const timeCoins = (r, u, now, J) => {
    const l = u.l, z = l.zhi, out = [], add = (why, zz) => { const g = nextMonths(now, [zz])[0]; out.push({ why, z: zz, day: nextDay(J, zz), at: g ? g.a : Infinity, month: g ? segText(g) : "" }); };
    if (u.hidden) add(`${u.use}伏藏，等${z}日或${z}月出現`, z);
    else if (l.kong) { add(`旬空，等出空後的${z}日、${z}月填實`, z); if (!l.dayChong) add(`或等${chongOf(z)}沖空`, chongOf(z)); }
    else if (l.po) { add(`月破，過了本月後逢${z}填實`, z); add(`或逢${HE[z]}相合`, HE[z]); }
    else if (l.move) { add(`發動，逢${HE[z]}相合`, HE[z]); add(`或逢${z}當值`, z); }
    else { add(`安靜，逢${chongOf(z)}沖動`, chongOf(z)); add(`或逢${z}當值`, z); }
    const weak = u.score < 0 ? nextMonths(now, [...ZHI].filter(x => ZHI_WX[x] === genOf(l.wx) || ZHI_WX[x] === l.wx)).slice(0, 2) : [];
    return { list: out, months: weak.map(segText), monthWhy: weak.length ? `用神屬${l.wx}，目前偏弱，等${genOf(l.wx)}、${l.wx}旺的月份較有力` : "" };
  };

  /* ── 二、梅花易數 ── */
  const build = (sys, up, lo, mv, steps) => {
    const bits = lo.bits + up.bits, i = mv - 1, bian = flip(bits, [i]), hu = bits.slice(1, 4) + bits.slice(2, 5);
    return { sys, up: up.n, lo: lo.n, bits, moving: [i], bian, hu, steps };
  };
  const r8 = n => { const x = mod(n, 8); return `${n} ÷ 8 餘 ${x}${x ? "" : "，作 8"}`; }, r6 = n => { const x = mod(n, 6); return `${n} ÷ 6 餘 ${x}${x ? "" : "，作 6"}`; };
  const step3 = (a, b, c, ta, tb, tc) => { const U = triNum(a), L = triNum(b), m = mod(c, 6) || 6; return [U, L, m, [
    ["上卦", `${ta}${r8(a)} → ${U.name}（${U.img}、${U.wx}）`], ["下卦", `${tb}${r8(b)} → ${L.name}（${L.img}、${L.wx}）`], ["動爻", `${tc}${r6(c)} → ${YAO[m - 1]}動`]]]; };
  const castMeihuaNum = nums => { // 兩數：和取動爻；三數：第三數取動爻
    const [a, b, c] = nums, two = nums.length === 2;
    const [U, L, m, s] = step3(a, b, two ? a + b : c, "第一數 ", "第二數 ", two ? `${a}＋${b}＝` : "第三數 ");
    return { ...build("mei", U, L, m, s), way: two ? "兩數起卦" : "三數起卦", input: nums };
  };
  const castMeihuaTime = cal => {
    const y = ZHI.indexOf(cal.lunar.yearZhi) + 1, { m, d } = cal.lunar, h = cal.hourNum, a = y + m + d, b = a + h;
    const [U, L, mv, s] = step3(a, b, b, `年${cal.lunar.yearZhi}${y}＋月${m}＋日${d}＝`, `${a}＋時${cal.hourZhi}${h}＝`, "總數 ");
    return { ...build("mei", U, L, mv, s), way: "農曆時間起卦", input: [y, m, d, h] };
  };
  const castMeihuaRandom = (u, l, m) => ({ ...build("mei", triNum(u), triNum(l), m, [["上卦", `隨機 ${u} → ${triNum(u).name}（${triNum(u).img}、${triNum(u).wx}）`], ["下卦", `隨機 ${l} → ${triNum(l).name}（${triNum(l).img}、${triNum(l).wx}）`], ["動爻", `隨機 ${m} → ${YAO[m - 1]}動`]]), way: "隨機起卦", input: [u, l, m] });

  /* ── 三、時間取卦（點、分、秒；24 小時制；不用農曆） ── */
  const castClock = (h, mi, s) => {
    const [U, L, m, st] = step3(h, mi, h + mi + s, `${h} 點，`, `${mi} 分，`, `${h}＋${mi}＋${s}＝`);
    return { ...build("clock", U, L, m, st), way: "點分秒起卦", input: [h, mi, s] };
  };

  /** 體用：沒有動爻的經卦為體，有動爻的為用 */
  const readTiYong = (r, monthZhi, now) => {
    const mvLow = r.moving[0] < 3, B = lower(r.bits), T = upper(r.bits), ti = mvLow ? T : B, yo = mvLow ? B : T;
    const hl = lower(r.hu), hu = upper(r.hu), ch = mvLow ? lower(r.bian) : upper(r.bian), ts = season(ti.wx, monthZhi);
    const say = (x, scale) => { const k = rel(x.wx, ti.wx); return { k, w: { 生: 2, 比和: 2, 被剋: 1, 被生: -1, 剋: -2 }[k] * scale,
      t: { 生: `${x.wx}生${ti.wx}，得到幫助`, 比和: `同屬${ti.wx}，比和，方向一致`, 被剋: `${ti.wx}剋${x.wx}，掌握得住但要自己出力`, 被生: `${ti.wx}生${x.wx}，付出、消耗較多`, 剋: `${x.wx}剋${ti.wx}，受到壓力` }[k] }; };
    const Y = say(yo, 1), H1 = say(hu, .5), H2 = say(hl, .5), C = say(ch, 1), sw = { 旺: 1.5, 相: 1, 休: -.5, 囚: -1, 死: -1.5 }[ts];
    const f = [{ part: "體（你）", tri: ti, t: `${ti.name}${ti.wx}，在${monthZhi}月為${ts}，${sw > 0 ? "底氣足" : ts === "休" ? "力道普通" : "底氣較弱"}`, w: sw },
      { part: "用（這件事）", tri: yo, t: Y.t, w: Y.w }, { part: "互卦上（過程）", tri: hu, t: H1.t, w: H1.w }, { part: "互卦下（過程）", tri: hl, t: H2.t, w: H2.w }, { part: "變卦（結果）", tri: ch, t: C.t, w: C.w }];
    const score = f.reduce((a, x) => a + x.w, 0), good = [...ZHI].filter(z => ZHI_WX[z] === ti.wx || ZHI_WX[z] === genOf(ti.wx));
    const notes = []; if (r.bits === "111111" || r.bits === "000000") notes.push("本卦為純乾或純坤，互卦與本卦相同；有些流派改取變卦的互卦，這裡照一般互卦算法。");
    const total = r.up + r.lo + r.moving[0] + 1;
    return { kind: "tiyong", ti: ti.name, yong: yo.name, tiPos: mvLow ? "上卦" : "下卦", factors: f, notes, score, verdict: score >= 2 ? "偏順" : score <= -2 ? "多阻" : "拉鋸",
      timing: { list: [], months: nextMonths(now, good).slice(0, 2).map(segText), monthWhy: `體卦屬${ti.wx}，逢${genOf(ti.wx)}、${ti.wx}旺的月份較有力`, num: `上卦 ${r.up}＋下卦 ${r.lo}＋動爻 ${r.moving[0] + 1}＝${total}，傳統上也拿來當數量參考；單位是日、週或月，要看事情的緩急。` } };
  };

  return { GAN, ZHI, ZHI_WX, YAO, TRI, CAT, COIN, GODS, RANGE, hex, flip, lower, upper, palace, najia, season, rel, chong, HE, xunkong, calendar, fmtMs, jieAt, JIE_NAME, jdn, fromJdn, lunarOf, nextDay, nextMonths, segText,
    castCoins, castMeihuaNum, castMeihuaTime, castMeihuaRandom, castClock, readCoins, readTiYong, useOf, label, mod, all: () => D.HEX.map(h => h[1]) };
})();
if (typeof module !== "undefined") module.exports = Yi;
