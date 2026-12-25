/* 八字計算核心：只做計算，不碰畫面。所有規則的取捨都寫在 index.html 的「說明」。
   時間一律用毫秒：wall＝當地鐘面時間（把鐘面數字當成 UTC 存），utc＝wall 減去時區。 */
"use strict";
const Bazi = (() => {
  const T = typeof JIE !== "undefined" ? { JIE, LUNAR } : require("./data.js");
  const DAY = 864e5, HR = 36e5, MIN = 6e4, mod = (a, n) => ((a % n) + n) % n;
  const GAN = "甲乙丙丁戊己庚辛壬癸", ZHI = "子丑寅卯辰巳午未申酉戌亥", WX = "木火土金水";
  const GAN_WX = [..."木木火火土土金金水水"], ZHI_WX = [..."水土木木土火火土金金土水"];
  const wx = c => GAN.includes(c) ? GAN_WX[GAN.indexOf(c)] : ZHI_WX[ZHI.indexOf(c)];
  const gz = i => GAN[mod(i, 10)] + ZHI[mod(i, 12)];
  const gzIdx = s => { const g = GAN.indexOf(s[0]), z = ZHI.indexOf(s[1]); return g < 0 || z < 0 || (g - z) % 2 ? -1 : mod(6 * g - 5 * z, 60); };
  const step = (s, n) => gz(gzIdx(s) + n);

  /* ── 對照表 ── */
  const HIDE = { 子: "癸", 丑: "己癸辛", 寅: "甲丙戊", 卯: "乙", 辰: "戊乙癸", 巳: "丙庚戊", 午: "丁己", 未: "己丁乙", 申: "庚壬戊", 酉: "辛", 戌: "戊辛丁", 亥: "壬甲" }; // 本氣、中氣、餘氣
  const HIDE_W = { 1: [1], 2: [.7, .3], 3: [.6, .3, .1] };
  const NAYIN = ["海中金", "爐中火", "大林木", "路旁土", "劍鋒金", "山頭火", "澗下水", "城頭土", "白蠟金", "楊柳木", "泉中水", "屋上土", "霹靂火", "松柏木", "長流水", "沙中金", "山下火", "平地木", "壁上土", "金箔金", "覆燈火", "天河水", "大驛土", "釵釧金", "桑柘木", "大溪水", "沙中土", "天上火", "石榴木", "大海水"];
  const nayin = s => NAYIN[Math.floor(gzIdx(s) / 2)];
  const LIFE = ["長生", "沐浴", "冠帶", "臨官", "帝旺", "衰", "病", "死", "墓", "絕", "胎", "養"];
  const LIFE0 = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // 各天干長生所在地支；陽順陰逆，火土同宮
  const life = (g, z) => { const i = GAN.indexOf(g), d = ZHI.indexOf(z) - LIFE0[i]; return LIFE[mod(i % 2 ? -d : d, 12)]; };
  const kong = s => { const i = gzIdx(s), h = i - i % 10; return ZHI[mod(h + 10, 12)] + ZHI[mod(h + 11, 12)]; };
  const TEN = ["比肩", "劫財", "食神", "傷官", "偏財", "正財", "七殺", "正官", "偏印", "正印"], SHORT = { 比肩: "比", 劫財: "劫", 食神: "食", 傷官: "傷", 偏財: "才", 正財: "財", 七殺: "殺", 正官: "官", 偏印: "梟", 正印: "印" };
  const ten = (day, g) => { const a = GAN.indexOf(day), b = GAN.indexOf(g); return TEN[mod((b >> 1) - (a >> 1), 5) * 2 + ((a ^ b) & 1)]; };
  const gen = e => WX[mod(WX.indexOf(e) - 1, 5)]; // 生 e 者
  const nextWx = (e, n) => WX[mod(WX.indexOf(e) + n, 5)]; // 0 同、1 我生、2 我剋、3 剋我、4 生我
  const season = mz => { const m = wx(mz); return { [m]: "旺", [nextWx(m, 1)]: "相", [nextWx(m, 4)]: "休", [nextWx(m, 3)]: "囚", [nextWx(m, 2)]: "死" }; };

  /* ── 曆法 ── */
  const RANGE = { from: 1901, to: 2100 };
  const JIE_NAME = ["小寒", "立春", "驚蟄", "清明", "立夏", "芒種", "小暑", "立秋", "白露", "寒露", "立冬", "大雪"];
  /** 某年第 k 個節（0＝小寒 … 11＝大雪）的世界時毫秒；k 可超出 0–11 */
  const jieAt = (y, k) => { y += Math.floor(k / 12); k = mod(k, 12); const p = ((y - T.JIE.from) * 12 + k) * 5; return p < 0 || p >= T.JIE.data.length ? NaN : Date.UTC(y, 0, 1) + parseInt(T.JIE.data.slice(p, p + 5), 36) * 1000; };
  const wallOf = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h, mi);
  const parts = ms => { const t = new Date(ms); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() }; };
  const solarDays = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const dayIdx = dayNo => mod(dayNo + 17, 60); // dayNo＝距 1970/1/1 的天數；1970/1/1 為辛巳
  const MONTHS = []; { let s = T.LUNAR.start; for (let y = T.LUNAR.from; y <= T.LUNAR.to; y++) { const p = (y - T.LUNAR.from) * 5, leap = parseInt(T.LUNAR.data[p], 16), b = parseInt(T.LUNAR.data.slice(p + 1, p + 5), 16);
    let i = 0; for (let m = 1; m <= 12; m++) for (const l of m === leap ? [false, true] : [false]) { const len = b >> i++ & 1 ? 30 : 29; MONTHS.push({ y, m, leap: l, s, len }); s += len; } } }
  const LM = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
  const LD = d => d === 10 ? "初十" : d === 20 ? "二十" : d === 30 ? "三十" : ["初", "十", "廿"][Math.floor(d / 10)] + "一二三四五六七八九"[d % 10 - 1];
  const lunarText = l => `${l.y}（${gz(l.y - 4)}）年${l.leap ? "閏" : ""}${LM[l.m - 1]}月${LD(l.d)}`;
  /** 國曆日 → 農曆（以曆書日期為準，0:00 換日） */
  const toLunar = (y, m, d) => { const n = Math.floor(wallOf(y, m, d) / DAY); let a = 0, b = MONTHS.length - 1; if (n < MONTHS[0].s || n >= MONTHS[b].s + MONTHS[b].len) return null;
    while (a < b) { const c = (a + b + 1) >> 1; if (MONTHS[c].s <= n) a = c; else b = c - 1; } const M = MONTHS[a]; return { y: M.y, m: M.m, leap: M.leap, d: n - M.s + 1 }; };
  const leapOf = y => { const M = MONTHS.find(x => x.y === y && x.leap); return M ? M.m : 0; };
  const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

  /** 國曆日期檢查：回傳錯誤文字，沒問題回傳 "" */
  const checkSolar = (y, m, d) => {
    if (!isInt(y, RANGE.from, RANGE.to)) return `西曆年請填 ${RANGE.from} 到 ${RANGE.to}`;
    if (m == null) return ""; if (!isInt(m, 1, 12)) return "月份只有 1 到 12";
    if (d == null) return ""; const n = solarDays(y, m);
    return isInt(d, 1, n) ? "" : d > n && d <= 31 ? `${y}年${m}月只有${n}天` : `日期請填 1 到 ${n}`;
  };
  const checkClock = (h, mi) => h != null && !isInt(h, 0, 23) ? "小時請填 0 到 23（24 小時制）" : mi != null && !isInt(mi, 0, 59) ? "分鐘請填 0 到 59" : "";
  /** 農曆檢查並換算：{err} 或 {y,m,d} */
  const fromLunar = (y, m, d, leap) => {
    if (!isInt(y, T.LUNAR.from, T.LUNAR.to)) return { err: `農曆年請填 ${T.LUNAR.from} 到 ${T.LUNAR.to}` };
    if (m == null) return {}; if (!isInt(m, 1, 12)) return { err: "月份只有 1 到 12" };
    const lp = leapOf(y), nm = `${y}年${leap ? "閏" : ""}${LM[m - 1]}月`;
    if (leap && lp !== m) return { err: lp ? `${y}年沒有閏${LM[m - 1]}月，這一年閏的是${LM[lp - 1]}月` : `${y}年沒有閏月` };
    if (d == null) return {}; const M = MONTHS.find(x => x.y === y && x.m === m && x.leap === !!leap);
    if (!isInt(d, 1, 30)) return { err: `日期請填 1 到 ${M.len}` }; if (d > M.len) return { err: `農曆${nm}只有${M.len}天` };
    const p = parts((M.s + d - 1) * DAY); return p.y < RANGE.from || p.y > RANGE.to ? { err: `換算後是西曆 ${p.y} 年，超出 ${RANGE.from} 到 ${RANGE.to} 的範圍` } : { y: p.y, m: p.m, d: p.d };
  };

  /* ── 四柱 ── */
  const monthGz = (yIdx, off) => gz(mod(yIdx, 10) % 5 * 12 + 2 + off); // 五虎遁：甲己年丙寅起；off 0＝寅月
  const hourGz = (dIdx, hz) => gz(mod(dIdx, 10) % 5 * 12 + hz);         // 五鼠遁：甲己日甲子起
  /** 出生時刻 → 四柱。zi："23"＝23:00 換日；"0"＝0:00 換日（晚子時日柱用當日、時干用次日） */
  const pillarsAt = (wall, tz, zi, noHour) => {
    const utc = wall - tz * HR, p = parts(wall); let y = p.y, k = 11;
    while (k > -2 && !(jieAt(y, k) <= utc)) k--;
    if (jieAt(y, 12) <= utc) k = 12; // 時區造成跨年，仍可能已過次年小寒
    const by = k >= 1 && k < 13 ? y : y - 1, off = mod(k - 1, 12), dayNo = Math.floor(wall / DAY), late = !noHour && p.h === 23;
    const di = dayIdx(dayNo + (late && zi === "23" ? 1 : 0)), hz = Math.floor(mod(p.h + 1, 24) / 2);
    return { by, k, jy: y, y: gz(by - 4), m: monthGz(by - 4, off), d: gz(di), h: noHour ? null : hourGz(late && zi === "0" ? di + 1 : di, hz) };
  };

  /** 四柱反查：回傳 RANGE 內所有候選 {from,to,mid}（當地鐘面時間，to 不含） */
  const reverse = ({ y, m, d, h }, tz, zi) => {
    const out = [], yi = gzIdx(y), mz = ZHI.indexOf(m[1]), off = mod(mz - 2, 12), lo = wallOf(RANGE.from, 1, 1), hi = wallOf(RANGE.to + 1, 1, 1);
    if (yi < 0 || monthGz(yi, off) !== m) return out;
    for (let by = RANGE.from - 1; by <= RANGE.to; by++) { if (mod(by - 4, 60) !== yi) continue;
      const a = Math.max(lo, jieAt(by, 1 + off) + tz * HR), b = Math.min(hi, jieAt(by, 2 + off) + tz * HR);
      for (let n = Math.floor(a / DAY) - 1; n <= Math.floor(b / DAY) + 1; n++) { if (gz(dayIdx(n)) !== d) continue; const base = n * DAY, seg = [];
        if (!h) seg.push([base, base + DAY]);
        else { const hz = ZHI.indexOf(h[1]), g = hourGz(dayIdx(n), hz) === h;
          if (hz) { if (g) seg.push([base + (2 * hz - 1) * HR, base + (2 * hz + 1) * HR]); }
          else if (zi === "23") { if (g) seg.push([base - HR, base + HR]); }
          else { if (g) seg.push([base, base + HR]); if (hourGz(dayIdx(n) + 1, 0) === h) seg.push([base + 23 * HR, base + DAY]); } }
        for (const [s, e] of seg) { const f = Math.ceil(Math.max(s, a) / MIN) * MIN, t = Math.ceil(Math.min(e, b) / MIN) * MIN; if (f < t) out.push({ from: f, to: t, mid: f + Math.floor((t - f) / 2 / MIN) * MIN, cut: f !== s || t !== e }); } } }
    return out;
  };
  /** 四柱組合檢查：指出不存在的原因；h 為 null 表示時辰不詳 */
  const checkFour = ({ y, m, d, h }, zi) => {
    const err = [], YZ = i => i % 2 ? "陰" : "陽", nm = { y: "年柱", m: "月柱", d: "日柱", h: "時柱" };
    for (const [k, s] of Object.entries({ y, m, d, h })) if (s && s.length === 2 && gzIdx(s) < 0) { const g = GAN.indexOf(s[0]); err.push(`${nm[k]}「${s}」不存在：${s[0]}是${YZ(g)}干，只能配${YZ(g)}支（${[...ZHI].filter((_, i) => i % 2 === g % 2).join("")}）`); }
    if (err.length) return err;
    if (y?.length === 2 && m?.length === 2) { const ok = monthGz(gzIdx(y), mod(ZHI.indexOf(m[1]) - 2, 12)); if (ok !== m) err.push(`月柱「${m}」不符五虎遁：${y[0]}年的${m[1]}月只能是${ok}`); }
    if (d?.length === 2 && h?.length === 2) { const i = gzIdx(d), hz = ZHI.indexOf(h[1]), ok = [hourGz(i, hz)]; if (!hz && zi === "0") ok.push(hourGz(i + 1, 0)); if (!ok.includes(h)) err.push(`時柱「${h}」不符五鼠遁：${d[0]}日的${h[1]}時只能是${ok.length > 1 ? `${ok[0]}（0:00 後）或${ok[1]}（23:00 後）` : ok[0]}`); }
    return err;
  };

  /* ── 神煞 ── */
  const tri = z => ["申子辰", "寅午戌", "巳酉丑", "亥卯未"].findIndex(s => s.includes(z)), by3 = s => z => s[tri(z)]; // 三合局查法
  const byG = s => { const a = s.split(","); return g => a[GAN.indexOf(g)]; }, byZ = s => z => s[ZHI.indexOf(z)];
  const has = (s, c) => !!s && s.includes(c);
  const F = { tianyi: byG("丑未,子申,亥酉,亥酉,丑未,子申,丑未,寅午,卯巳,卯巳"), taiji: byG("子午,子午,卯酉,卯酉,辰戌丑未,辰戌丑未,寅亥,寅亥,巳申,巳申"), wen: byG("巳,午,申,酉,申,酉,亥,子,寅,卯"), guo: byG("戌,亥,丑,寅,丑,寅,辰,巳,未,申"), yu: byG("辰,巳,未,申,未,申,戌,亥,丑,寅"),
    lu: byG("寅,卯,巳,午,巳,午,申,酉,亥,子"), ren: byG("卯,寅,午,巳,午,巳,酉,申,子,亥"), yan: byG("午,午,寅,未,辰,辰,戌,酉,子,申"), xt: byG("己亥,壬午,丙寅,丁酉,戊寅,己酉,辛巳,甲子,甲申,乙卯"), cg: byG("庚寅,辛卯,乙巳,戊午,丁巳,庚午,壬申,癸酉,癸亥,壬戌"),
    td: byZ("巳庚丁申壬辛亥甲癸寅丙乙"), tdh: byZ("申乙壬巳丁丙寅己戊亥辛庚"), yd: by3("壬丙庚甲"), ydh: by3("丁辛乙己"), ma: by3("寅申亥巳"), jx: by3("子午酉卯"), hg: by3("辰戌丑未"), th: by3("酉卯午子"), js: by3("巳亥寅申"), zs: by3("午子卯酉"), ws: by3("亥巳申寅"),
    hl: byZ("卯寅丑子亥戌酉申未午巳辰"), tx: byZ("酉申未午巳辰卯寅丑子亥戌"), gc: byZ("寅寅巳巳巳申申申亥亥亥寅"), gs: byZ("戌戌丑丑丑辰辰辰未未未戌"), ty: byZ("亥子丑寅卯辰巳午未申酉戌") };
  const opp = z => ZHI[mod(ZHI.indexOf(z) + 6, 12)], yang = c => (GAN.includes(c) ? GAN : ZHI).indexOf(c) % 2 === 0;
  /* [名稱, 判斷(柱, 命局, 位置), 查法, 白話]；位置 0 年 1 月 2 日 3 時 4 大運 5 流年 */
  const yz = (f, x, c, i) => (i !== 0 && has(f(c.y[1]), x[1])) || (i !== 2 && has(f(c.d[1]), x[1]));
  const SHA = [
    ["天乙貴人", (x, c) => has(F.tianyi(c.y[0]), x[1]) || has(F.tianyi(c.d[0]), x[1]), "年干、日干查地支", "容易得到有力人士協助"],
    ["太極貴人", (x, c) => has(F.taiji(c.y[0]), x[1]) || has(F.taiji(c.d[0]), x[1]), "年干、日干查地支", "對哲理、研究有興趣"],
    ["天德貴人", (x, c) => has(x, F.td(c.m[1])), "月支查干支", "遇事較有緩衝"],
    ["月德貴人", (x, c) => has(x, F.yd(c.m[1])), "月支查天干", "待人和氣，較有人緣"],
    ["天德合", (x, c) => has(x, F.tdh(c.m[1])), "月支查干支", "與天德相近，力量較輕"],
    ["月德合", (x, c) => has(x, F.ydh(c.m[1])), "月支查天干", "與月德相近，力量較輕"],
    ["天赦", (x, c, i) => i === 2 && x === ["戊寅", "甲午", "戊申", "甲子"][Math.floor(mod(ZHI.indexOf(c.m[1]) - 2, 12) / 3)], "月支查日柱", "寬解之意"],
    ["三奇貴人", (x, c, i) => i === 2 && ["甲戊庚", "乙丙丁", "壬癸辛"].some(s => { const g = [c.y, c.m, c.d].map(v => v[0]).join(""), g2 = c.h ? [c.m, c.d, c.h].map(v => v[0]).join("") : ""; return [g, g2].some(v => v === s || v === [...s].reverse().join("")); }), "連續三柱天干依序為甲戊庚、乙丙丁、壬癸辛（順逆皆可）", "思路特別，興趣廣"],
    ["文昌貴人", (x, c) => has(F.wen(c.y[0]), x[1]) || has(F.wen(c.d[0]), x[1]), "年干、日干查地支", "學習、文字能力"],
    ["國印貴人", (x, c) => has(F.guo(c.y[0]), x[1]) || has(F.guo(c.d[0]), x[1]), "年干、日干查地支", "重制度與信用"],
    ["學堂", (x, c, i) => i !== 0 && (has({ 金: "巳", 木: "亥", 水: "申", 土: "申", 火: "寅" }[nayin(c.y)[2]], x[1]) || F.xt(c.d[0]) === x), "年柱納音查地支，或日干查干支", "學習環境佳"],
    ["詞館", (x, c, i) => i !== 0 && (has({ 金: "申", 木: "寅", 水: "亥", 土: "亥", 火: "巳" }[nayin(c.y)[2]], x[1]) || F.cg(c.d[0]) === x), "年柱納音查地支，或日干查干支", "表達、文采"],
    ["祿神", (x, c) => F.lu(c.d[0]) === x[1], "日干查地支", "自立、有基本資源"],
    ["金輿", (x, c) => F.yu(c.y[0]) === x[1] || F.yu(c.d[0]) === x[1], "年干、日干查地支", "物質享受、交通工具"],
    ["驛馬", (x, c, i) => yz(F.ma, x, c, i), "年支、日支查地支", "移動、變動、外出機會"],
    ["將星", (x, c, i) => yz(F.jx, x, c, i), "年支、日支查地支", "組織與帶領能力"],
    ["華蓋", (x, c, i) => yz(F.hg, x, c, i), "年支、日支查地支", "喜歡獨立思考，近藝術、宗教"],
    ["桃花", (x, c, i) => yz(F.th, x, c, i), "年支、日支查地支", "人緣、吸引力"],
    ["紅鸞", (x, c, i) => i !== 0 && F.hl(c.y[1]) === x[1], "年支查地支", "感情、喜慶機會"],
    ["天喜", (x, c, i) => i !== 0 && F.tx(c.y[1]) === x[1], "年支查地支", "喜慶、好消息"],
    ["紅艷", (x, c) => F.yan(c.d[0]) === x[1], "日干查地支", "個人魅力"],
    ["天醫", (x, c, i) => i !== 1 && F.ty(c.m[1]) === x[1], "月支查地支", "對健康、照顧、療癒有興趣"],
    ["魁罡", (x, c, i) => i === 2 && ["戊戌", "壬辰", "庚戌", "庚辰"].includes(x), "日柱為戊戌、壬辰、庚戌、庚辰", "性子直，決斷快"],
    ["羊刃", (x, c) => F.ren(c.d[0]) === x[1], "日干查地支（陰干取帝旺位）", "行動力強，需留意衝動"],
    ["飛刃", (x, c) => opp(F.ren(c.d[0])) === x[1], "羊刃對沖的地支", "節奏快，宜多一道確認"],
    ["劫煞", (x, c, i) => yz(F.js, x, c, i), "年支、日支查地支", "突發變數，宜留餘裕"],
    ["災煞", (x, c, i) => i !== 0 && F.zs(c.y[1]) === x[1], "年支查地支", "注意安全細節"],
    ["亡神", (x, c, i) => yz(F.ws, x, c, i), "年支、日支查地支", "心思細密，容易內耗"],
    ["孤辰", (x, c, i) => i !== 0 && F.gc(c.y[1]) === x[1], "年支查地支", "需要獨處空間"],
    ["寡宿", (x, c, i) => i !== 0 && F.gs(c.y[1]) === x[1], "年支查地支", "習慣自己處理事情"],
    ["元辰", (x, c, i) => i !== 0 && ZHI[mod(ZHI.indexOf(c.y[1]) + (yang(c.y[0]) === (c.sex === "男") ? 7 : 5), 12)] === x[1], "年支與性別查地支", "容易覺得卡卡的，宜放慢"],
    ["陰差陽錯", (x, c, i) => i === 2 && ["丙子", "丙午", "丁丑", "丁未", "戊寅", "戊申", "辛卯", "辛酉", "壬辰", "壬戌", "癸巳", "癸亥"].includes(x), "日柱十二日", "溝通容易有時間差"],
  ];
  const shensha = (x, c, i) => x ? SHA.filter(s => s[1](x, c, i)).map(s => s[0]) : [];

  /* ── 干支關係 ── */
  const HE5 = { 甲己: "土", 乙庚: "金", 丙辛: "水", 丁壬: "木", 戊癸: "火" }, HE6 = { 子丑: "土", 寅亥: "木", 卯戌: "火", 辰酉: "金", 巳申: "水", 午未: "土" };
  const SAN = [["申子辰", "水"], ["亥卯未", "木"], ["寅午戌", "火"], ["巳酉丑", "金"]], HUI = [["寅卯辰", "木"], ["巳午未", "火"], ["申酉戌", "金"], ["亥子丑", "水"]];
  const XING3 = ["寅巳申", "丑戌未"], HAI = ["子未", "丑午", "寅巳", "卯辰", "申亥", "酉戌"];
  const pair = (s, a, b) => s === a + b || s === b + a;
  /** cols：[{n:"年",gz:"甲子"}…]；回傳 {gan:[…], zhi:[…]}，每項 {t:文字, k:類別, on:柱名} */
  const relations = cols => {
    const C = cols.filter(c => c.gz), G = [], Z = [], add = (l, k, t, on) => { const e = l.find(x => x.t === t); if (e) on.split("").forEach(n => { if (!e.on.includes(n)) e.on += n; }); else l.push({ k, t, on }); };
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const a = C[i].gz, b = C[j].gz, on = C[i].n + C[j].n;
      for (const [p, e] of Object.entries(HE5)) if (pair(p, a[0], b[0])) add(G, "合", `${p}合${e}`, on); }
    const zs = C.map(c => c.gz[1]), on3 = s => C.filter(c => s.includes(c.gz[1])).map(c => c.n).join(""), full = s => [...s].every(z => zs.includes(z));
    for (const [s, e] of HUI) if (full(s)) add(Z, "會", `${s}三會${e}局`, on3(s));
    const fs = SAN.filter(([s]) => full(s)); for (const [s, e] of fs) add(Z, "合", `${s}三合${e}局`, on3(s));
    const fx = XING3.filter(full); for (const s of fx) add(Z, "刑", `${s}三刑`, on3(s));
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const a = C[i].gz[1], b = C[j].gz[1], on = C[i].n + C[j].n, d = mod(ZHI.indexOf(a) - ZHI.indexOf(b), 12);
      for (const [p, e] of Object.entries(HE6)) if (pair(p, a, b)) add(Z, "合", `${p}合${e}`, on);
      for (const [s, e] of SAN) if (!full(s) && a !== b && s.includes(a) && s.includes(b) && (a === s[1] || b === s[1])) add(Z, "合", `${[...s].filter(z => z === a || z === b).join("")}半合${e}局`, on);
      if (d === 6) add(Z, "沖", `${ZHI.indexOf(a) < 6 ? a + b : b + a}相沖`, on);
      for (const s of XING3) if (!fx.includes(s) && a !== b && s.includes(a) && s.includes(b)) add(Z, "刑", `${[...s].filter(z => z === a || z === b).join("")}相刑`, on);
      if (pair("子卯", a, b)) add(Z, "刑", "子卯相刑", on); if (a === b && "辰午酉亥".includes(a)) add(Z, "刑", `${a}${a}自刑`, on);
      for (const p of HAI) if (pair(p, a, b)) add(Z, "害", `${p}相害`, on); }
    for (const x of [...G, ...Z]) x.on = C.map(c => c.n).filter(n => x.on.includes(n)).join("");
    const ord = "會合沖刑害"; Z.sort((a, b) => ord.indexOf(a.k) - ord.indexOf(b.k)); return { gan: G, zhi: Z };
  };

  /* ── 五行、強弱、格局 ── */
  const TIAO = { // 調候用神（窮通寶鑑一系的通行表），月序寅→丑，第一個字為首選
    甲: "丙癸,庚丙丁戊己,庚丁壬,癸丁庚,癸丁庚,癸丁庚,庚丁壬,庚丁丙,庚甲丁壬癸,庚丁丙戊,丁庚丙,丁庚丙", 乙: "丙癸,丙癸,癸丙戊,癸,癸丙,癸丙,丙癸己,癸丙丁,癸辛,丙戊,丙,丙",
    丙: "壬庚,壬己,壬甲,壬庚癸,壬庚,壬庚,壬戊,壬癸,甲壬,甲戊庚壬,壬戊己,壬甲", 丁: "甲庚,庚甲,甲庚,甲庚,壬庚癸,甲壬庚,甲庚丙戊,甲庚丙戊,甲庚戊,甲庚,甲庚,甲庚",
    戊: "丙甲癸,丙甲癸,甲丙癸,甲丙癸,壬甲丙,癸丙甲,丙癸甲,丙癸,甲丙癸,甲丙,丙甲,丙甲", 己: "丙庚甲,甲癸丙,丙癸甲,癸丙,癸丙,癸丙,丙癸,丙癸,甲丙癸,丙甲戊,丙甲戊,丙甲戊",
    庚: "戊甲壬丙丁,丁甲庚丙,甲丁壬癸,壬戊丙丁,壬癸,丁甲,丁甲,丁甲丙,甲壬,丁丙,丁甲丙,丙丁甲", 辛: "己壬庚,壬甲,壬甲,壬甲癸,壬己癸,壬庚甲,壬甲戊,壬甲,壬甲,壬丙,丙戊壬甲,丙壬戊己",
    壬: "庚丙戊,戊辛庚,甲庚,壬辛庚癸,癸庚辛,辛甲,戊丁,甲庚,甲丙,戊丙庚,戊丙,丙丁甲", 癸: "辛丙,庚辛,丙辛甲,辛,庚壬癸,庚辛壬癸,丁,辛丙,辛甲壬癸,庚辛戊丁,丙辛,丙丁" };
  const tiao = (g, mz) => TIAO[g].split(",")[mod(ZHI.indexOf(mz) - 2, 12)];
  const W = { yg: 8, yz: 4, mg: 12, mz: 40, dz: 12, hg: 12, hz: 12 }; // 強弱權重，合計 100（不含日干）
  const analyse = c => {
    const P = [c.y, c.m, c.d, c.h].filter(Boolean), dg = c.d[0], de = wx(dg), O = () => ({ 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 });
    const seen = O(), all = O(), pw = O();
    P.forEach(p => { seen[wx(p[0])]++; seen[wx(p[1])]++; all[wx(p[0])]++; [...HIDE[p[1]]].forEach(g => all[wx(g)]++); });
    const put = (ch, w) => { if (GAN.includes(ch)) pw[wx(ch)] += w; else { const h = HIDE[ch], r = HIDE_W[h.length]; [...h].forEach((g, i) => pw[wx(g)] += w * r[i]); } };
    put(c.y[0], W.yg); put(c.y[1], W.yz); put(c.m[0], W.mg); put(c.m[1], W.mz); put(c.d[1], W.dz); if (c.h) { put(c.h[0], W.hg); put(c.h[1], W.hz); }
    const sum = Object.values(pw).reduce((a, b) => a + b, 0), pct = O(); for (const e of WX) pct[e] = Math.round(pw[e] / sum * 1000) / 10;
    const me = de, ma = gen(de), score = Math.round((pw[me] + pw[ma]) / sum * 1000) / 10;
    const mw = wx(c.m[1]), ling = mw === me || mw === ma;
    const roots = [["年", c.y], ["日", c.d], ["時", c.h]].filter(x => x[1]).flatMap(([n, p]) => { const h = HIDE[p[1]], i = [...h].findIndex(g => wx(g) === me); return i < 0 ? [] : [{ n, z: p[1], lv: i === 0 ? "本氣" : i === h.length - 1 && h.length === 3 ? "餘氣" : "中氣" }]; });
    const di = roots.some(r => r.lv !== "餘氣"), helpers = [["年干", c.y], ["月干", c.m], ["時干", c.h]].filter(x => x[1] && [me, ma].includes(wx(x[1][0]))).map(x => x[0] + x[1][0]), shi = helpers.length >= 2;
    const mRoot = [...HIDE[c.m[1]]].some(g => wx(g) === me);
    let level = score >= 85 && ling ? "極強" : score >= 55 ? "偏強" : score > 45 ? "中和" : score <= 15 && !roots.length && !mRoot ? "極弱" : "偏弱";
    const self = [me, ma], other = [nextWx(me, 1), nextWx(me, 2), nextWx(me, 3)], tc = tiao(dg, c.m[1]);
    const good = level === "偏強" || level === "極弱" ? other : level === "中和" ? [...new Set([...tc].slice(0, 2).map(wx))] : self;
    const bad = level === "偏強" || level === "極弱" ? self : level === "中和" ? [] : other;
    const stems = P.map(p => p[0]).join(""), hid = P.map(p => HIDE[p[1]]).join("");
    const tiaohou = [...tc].map(g => ({ g, wx: wx(g), at: stems.includes(g) ? "透干" : hid.includes(g) ? "藏支" : "未見" }));
    /* 格局：月支本氣、中氣、餘氣依序看有沒有透出；都沒透就用本氣 */
    const mh = [...HIDE[c.m[1]]], out3 = [c.y, c.m, c.h].filter(Boolean).map(p => p[0]).join(""), isBi = g => wx(g) === me;
    let ge, why; const luRen = F.lu(dg) === c.m[1] ? "建祿格" : yang(dg) && F.ren(dg) === c.m[1] ? "陽刃格" : null;
    if (isBi(mh[0])) { ge = luRen || "月劫格"; why = `月支${c.m[1]}本氣${mh[0]}是${ten(dg, mh[0])}，不以十神取格`; }
    else { const g = mh.find(x => !isBi(x) && out3.includes(x)); const u = g || mh[0]; ge = ten(dg, u) + "格"; why = g ? `月支${c.m[1]}藏${mh.join("")}，${g}透出天干，取${ten(dg, g)}` : `月支${c.m[1]}藏干沒有透出，取本氣${mh[0]}為${ten(dg, mh[0])}`;
      if (luRen && !g) { ge = luRen; why = `月支${c.m[1]}是${dg}的${luRen === "建祿格" ? "祿" : "刃"}位，藏干${mh[0]}沒有透出`; } }
    const geNote = level === "極強" ? "同類力量極高，可能屬專旺或從強，請人工判讀。" : level === "極弱" ? "日主無根又少生扶，可能屬從格，請人工判讀。" : "";
    return { dayWx: de, seen, all, pct, season: season(c.m[1]), score, level, ling: { ok: ling, t: `月支${c.m[1]}屬${mw}，日主${dg}${de}在此月為「${season(c.m[1])[de]}」` }, di: { ok: di, roots, month: mRoot }, shi: { ok: shi, helpers }, good, bad, tiaohou, ge, geWhy: why, geNote };
  };

  /* ── 大運 ── */
  const ageAt = (c, y) => y - c.by + 1; // 虛歲，以立春換年
  const yunOf = (wall, tz, p, sex) => {
    const utc = wall - tz * HR, fwd = yang(p.y[0]) === (sex === "男"), a = jieAt(p.jy, p.k), b = jieAt(p.jy, p.k + 1), mins = Math.floor((fwd ? b - utc : utc - a) / MIN);
    let r = mins; const y = Math.floor(r / 4320); r -= y * 4320; const m = Math.floor(r / 360); r -= m * 360; const d = Math.floor(r / 12); r -= d * 12; const h = r * 2;
    const w = parts(wall), t = new Date(Date.UTC(w.y + y, w.m - 1 + m, 1)), last = solarDays(t.getUTCFullYear(), t.getUTCMonth() + 1);
    const start = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(w.d, last) + d, w.h + h, w.mi);
    const yearOf = ms => { const u = ms - tz * HR, Y = parts(ms).y; return u >= jieAt(Y, 1) ? Y : Y - 1; };
    const y0 = yearOf(start), steps = [];
    for (let i = 0; i < 8; i++) { const s = parts(start); steps.push({ gz: step(p.m, fwd ? i + 1 : -i - 1), year: y0 + i * 10, age: y0 + i * 10 - p.by + 1, from: Date.UTC(s.y + i * 10, s.m - 1, Math.min(s.d, solarDays(s.y + i * 10, s.m)), s.h, s.mi) }); }
    return { fwd, mins, y, m, d, start, startYear: y0, prev: { n: JIE_NAME[mod(p.k, 12)], at: a + tz * HR }, next: { n: JIE_NAME[mod(p.k + 1, 12)], at: b + tz * HR }, steps };
  };
  /** 小運：由時柱起，順逆同大運，虛歲 1 為下一柱 */
  const xiaoyun = (c, age) => c.h ? step(c.h, c.yun.fwd ? age : -age) : null;
  const yearGz = y => gz(y - 4);
  /** 流年 y（立春年）的十二個流月 */
  const flowMonths = (y, tz) => Array.from({ length: 12 }, (_, i) => ({ gz: monthGz(y - 4, i), jie: JIE_NAME[mod(i + 1, 12)], at: jieAt(y, 1 + i) + tz * HR }));

  /** 主函式。i＝{wall, tz, zi:"23"|"0", sex:"男"|"女", noHour}。回傳可直接存檔的命盤 */
  const cast = i => {
    const wall = i.noHour ? Math.floor(i.wall / DAY) * DAY + 12 * HR : i.wall, p = pillarsAt(wall, i.tz, i.zi, i.noHour), w = parts(wall);
    const c = { v: 1, wall, tz: i.tz, zi: i.zi, sex: i.sex, noHour: !!i.noHour, by: p.by, y: p.y, m: p.m, d: p.d, h: p.h, solar: w, lunar: toLunar(w.y, w.m, w.d), warn: [] };
    c.yun = yunOf(wall, i.tz, p, i.sex);
    const near = Math.min(wall - c.yun.prev.at, c.yun.next.at - wall), jn = wall - c.yun.prev.at < c.yun.next.at - wall ? c.yun.prev : c.yun.next;
    if (i.noHour) { const D0 = Math.floor(wall / DAY) * DAY, x = [c.yun.prev, c.yun.next].find(j => j.at >= D0 && j.at < D0 + DAY); if (x) c.warn.push(`出生當天 ${clock(x.at)} 交「${x.n}」，時辰不詳時月柱${x.n === "立春" ? "和年柱" : ""}可能是前後兩種，目前以中午 12:00 計算。`); if (i.zi === "23") c.warn.push("若出生在 23:00 以後，日柱會換成下一天。"); }
    else { if (near < 60 * MIN) c.warn.push(`出生時間和「${jn.n}」交節（${stamp(jn.at)}）只差 ${Math.max(1, Math.round(near / MIN))} 分鐘，${jn.n === "立春" ? "年柱、" : ""}月柱會因此不同，請再確認出生時間。`);
      const q = mod(w.h * 60 + w.mi - 60, 120), e = Math.min(q, 120 - q); if (e <= 25) c.warn.push(`離時辰交界只差 ${e} 分鐘。本工具用鐘面時間，沒有換算真太陽時；若採真太陽時，時柱可能不同。`);
      if (w.h === 23) c.warn.push(i.zi === "23" ? "23:00 後出生，依你的設定日柱已算下一天。" : "23:00 後出生，依你的設定日柱仍算當天，時干用下一天推（晚子時）。"); }
    c.an = analyse(c); return c;
  };
  const p2 = n => String(n).padStart(2, "0"), clock = ms => { const t = parts(ms); return `${p2(t.h)}:${p2(t.mi)}`; }, ymd = ms => { const t = parts(ms); return `${t.y}/${t.m}/${t.d}`; }, stamp = ms => `${ymd(ms)} ${clock(ms)}`;

  return { GAN, ZHI, WX, HIDE, SHORT, SHA, RANGE, LM, wx, gz, gzIdx, step, nayin, life, kong, ten, season, jieAt, wallOf, parts, solarDays, toLunar, leapOf, lunarText, LD, checkSolar, checkClock, fromLunar, checkFour, reverse, pillarsAt, monthGz, hourGz, shensha, relations, tiao, analyse, cast, xiaoyun, yearGz, flowMonths, ageAt, clock, ymd, stamp, mod };
})();
if (typeof module !== "undefined") module.exports = Bazi;
