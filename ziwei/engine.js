/* 紫微斗數排盤核心：曆法、安星、四化、運限。只算，不畫面。瀏覽器用 window.ZW，Node 用 require。 */
"use strict";
(root => {
const GAN = [..."甲乙丙丁戊己庚辛壬癸"], ZHI = [..."子丑寅卯辰巳午未申酉戌亥"], mod = (n, m = 12) => ((n % m) + m) % m;
const at = s => [...s].map(c => ZHI.indexOf(c));          // 「申子」→ [8,0]
const PAL = ["命宮", "兄弟", "夫妻", "子女", "財帛", "疾厄", "遷移", "交友", "官祿", "田宅", "福德", "父母"];
const PAL1 = [..."命兄夫子財疾遷友官田福父"];

/* ── 農曆表 1900–2100：閏月*8192＋大小月位元，36 進位；第 0 日＝1900-01-31（庚子年正月初一）── */
const LT = "1j2q 1g2 2w5 100a 18r 23f thy 12i 28p h8y 1g2 17ad 279 217 zor j1 12j ew9 2p5 1e36 2vm 2lh 10st 21i ja tkl 1ck 2w9 ioi 2vm 14iu 10r 21j zau 28q 1ck lvt 1ft 1cpf 237 10r 13yz 23x 12i uol 2as 289 hw3 239 1cfh 112 23x zvu 14i 2p1 oqy 2mi 1gnp 23b 11y 141h 251 1ci s6d 2w5 18q lg7 23f 1cgq 12i 295 107m 28i 279 tor 217 1inf j1 12l 146h 2p5 2oi v1h 2lh 1wel 21i ja 131x 1cl 2w9 11n6 2vm 2li l06 21j 1iom nu 1cl 103t 1ft 1ar tgr 10r 21n guy 12i 1dn9 2as 289 10ur 239 10t re5 245 1p62 15e 2p1 17pm 2mi 2hh tgu 11y 245 gxe 1ci 14th 1et 18r y3b 2i3 122 l3q 295 224y 28i 279 174b 217 x7 wnv 14d 296 i1e 2oi 1e05 2lh 21h zot xi 14l lnu 2x5 1klu 2vm 2li 13yu 21j ye qmt 1g5 1ft lub 1ar 1cff 10r 21n ztm 12i 291 tvu 28a 1jth 239 10t 1419 245 14a rl1 2p1 2mi olx 2hi 1d8u 11y 245 zw2 1ci 2w5 s3u 1aj 1h1z x7 123 142e 296 1g2 tut 285 22z gpn x7".split(" ").map(s => parseInt(s, 36));
const Y0 = 1900, DAY = 864e5, EPOCH = Date.UTC(1900, 0, 31);
const YEARS = []; { let acc = 0; LT.forEach((v, i) => { const leap = v >> 13, ms = []; for (let k = 0; k < (leap ? 13 : 12); k++) { const isL = leap > 0 && k === leap, m = leap && k >= leap ? k : k + 1; ms.push({ m, leap: isL, n: 29 + ((v >> k) & 1), start: acc }); acc += 29 + ((v >> k) & 1); } YEARS.push({ y: Y0 + i, leap, ms }); }); }
const LAST = (() => { const l = YEARS.at(-1).ms.at(-1); return l.start + l.n - 1; })();
const dn = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - EPOCH) / DAY);
const dn2solar = n => { const t = new Date(EPOCH + n * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
const solarDays = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const dn2lunar = n => { if (n < 0 || n > LAST) return null; let i = Math.min(YEARS.length - 1, Math.floor(n / 354)); while (YEARS[i].ms[0].start > n) i--; const Y = YEARS[i], x = Y.ms.findLast(q => q.start <= n); return { y: Y.y, m: x.m, d: n - x.start + 1, leap: x.leap, n: x.n }; };
const lunarMonth = (y, m, leap) => YEARS[y - Y0]?.ms.find(q => q.m === m && q.leap === !!leap) || null;
const RANGE = { from: 1901, to: 2100 };

/* 驗證：回傳 {err} 或 {solar, lunar, dn} */
const int = s => /^\d{1,4}$/.test(String(s).trim()) ? +s : NaN;
const checkSolar = (ys, ms, ds) => {
  const y = int(ys), m = int(ms), d = int(ds);
  if (Number.isNaN(y) || y < RANGE.from || y > RANGE.to) return { err: `西曆年請填 ${RANGE.from} 到 ${RANGE.to}。`, f: "y" };
  if (!(m >= 1 && m <= 12)) return { err: "月份請填 1 到 12。", f: "m" };
  const n = solarDays(y, m); if (!(d >= 1 && d <= n)) return { err: `${y}年${m}月只有${n}天，日期請填 1 到 ${n}。`, f: "d" };
  const k = dn(y, m, d); return { solar: { y, m, d }, lunar: dn2lunar(k), dn: k };
};
const checkLunar = (ys, ms, ds, leap) => {
  const y = int(ys), m = int(ms), d = int(ds);
  if (Number.isNaN(y) || y < RANGE.from || y > RANGE.to) return { err: `農曆年請填 ${RANGE.from} 到 ${RANGE.to}（用西元年數字）。`, f: "y" };
  if (!(m >= 1 && m <= 12)) return { err: "農曆月份請填 1 到 12。", f: "m" };
  const Y = YEARS[y - Y0];
  if (leap && Y.leap !== m) return { err: Y.leap ? `農曆${y}年沒有閏${m}月，那年閏的是${Y.leap}月。` : `農曆${y}年沒有閏月。`, f: "leap" };
  const M = lunarMonth(y, m, leap); if (!(d >= 1 && d <= M.n)) return { err: d === 30 ? `農曆${y}年${leap ? "閏" : ""}${m}月是小月，只有29天。` : `農曆${y}年${leap ? "閏" : ""}${m}月有${M.n}天，日期請填 1 到 ${M.n}。`, f: "d" };
  const k = M.start + d - 1, solar = dn2solar(k); return { solar, lunar: { y, m, d, leap: !!leap, n: M.n }, dn: k };
};
const CN = [..."〇一二三四五六七八九十"], MN = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
const dayName = d => d === 10 ? "初十" : d === 20 ? "二十" : d === 30 ? "三十" : ["初", "十", "廿"][Math.floor(d / 10)] + CN[d % 10];
const gzYear = y => GAN[mod(y - 4, 10)] + ZHI[mod(y - 4)];
const lunarText = l => `${l.y}年（${gzYear(l.y)}）${l.leap ? "閏" : ""}${MN[l.m - 1]}月${dayName(l.d)}`;
/* 時 → 0..11 時辰；23 點是晚子時 */
const hourOf = h => ({ hb: Math.floor(((h + 1) % 24) / 2), late: h === 23 });

/* ── 四化表 ── 每干依序祿權科忌 ── */
const HUA = ["祿", "權", "科", "忌"];
const T0 = ["廉貞 破軍 武曲 太陽", "天機 天梁 紫微 太陰", "天同 天機 文昌 廉貞", "太陰 天同 天機 巨門", "貪狼 太陰 右弼 天機", "武曲 貪狼 天梁 文曲", "太陽 武曲 太陰 天同", "巨門 太陽 文曲 文昌", "天梁 紫微 左輔 武曲", "破軍 巨門 太陰 貪狼"].map(s => s.split(" "));
const swap = o => T0.map((r, i) => o[GAN[i]] ? o[GAN[i]].split(" ") : r);
const SIHUA = {
  common: { name: "庚干太陰化科（通行）", short: "庚：太陽祿、武曲權、太陰科、天同忌", t: T0 },
  fu: { name: "庚干天府化科", short: "庚：太陽祿、武曲權、天府科、天同忌；其餘九干同通行", t: swap({ 庚: "太陽 武曲 天府 天同" }) },
  wang: { name: "王亭之本", short: "戊太陽科、庚天府科、壬天府科；其餘同通行", t: swap({ 戊: "貪狼 太陰 太陽 天機", 庚: "太陽 武曲 天府 天同", 壬: "天梁 紫微 天府 武曲" }) },
  quanshu: { name: "庚干天同化科、太陰化忌", short: "庚：太陽祿、武曲權、天同科、太陰忌；其餘九干同通行", t: swap({ 庚: "太陽 武曲 天同 太陰" }) } };
const SCHOOL = {
  sanhe: { name: "通行版", full: "通行版（三合派）", leap: "split", zi: "next", sihua: "common", misc: "common" },
  feixing: { name: "飛星派", full: "飛星派", leap: "split", zi: "next", sihua: "fu", misc: "common" },
  zhongzhou: { name: "中州派", full: "中州派", leap: "split", zi: "next", sihua: "common", misc: "zhongzhou" },
  qintian: { name: "欽天門", full: "欽天門／河洛派", leap: "split", zi: "next", sihua: "common", misc: "common" } };
const optOf = (school, over = {}) => { const s = SCHOOL[school], o = { school }; for (const k of ["leap", "zi", "sihua", "misc"]) o[k] = over[k] || s[k]; return o; };

/* ── 亮度（子→亥）── */
const BR = {}; `紫微平廟旺旺得旺廟廟旺旺得旺 天機廟陷得旺利平廟陷得旺利平 太陽陷不旺廟旺旺旺得得平不陷 武曲旺廟得利廟平旺廟得利廟平 天同旺不利平平廟陷不旺平平廟 廉貞平利廟平利陷平利廟平利陷 天府廟廟廟得廟得旺廟得旺廟得 太陰廟廟旺陷陷陷不不利旺旺廟 貪狼旺廟平利廟陷旺廟平利廟陷 巨門旺不廟廟陷旺旺不廟廟陷旺 天相廟廟廟陷得得廟得廟陷得得 天梁廟旺廟廟廟陷廟旺陷得廟陷 七殺旺廟廟旺廟平旺廟廟旺廟平 破軍廟旺得陷旺平廟旺得陷旺平 文昌得廟陷利得廟陷利得廟陷利 文曲得廟平旺得廟陷旺得廟陷旺 火星陷得廟利陷得廟利陷得廟利 鈴星陷得廟利陷得廟利陷得廟利 擎羊陷廟－陷廟－陷廟－陷廟－ 陀羅－廟陷－廟陷－廟陷－廟陷`.split(" ").forEach(s => { BR[s.slice(0, 2)] = [...s.slice(2)].map(c => c === "－" ? "" : c); });
const bright = (n, p) => BR[n]?.[p] || "";
const MAIN = ["紫微", "天機", "太陽", "武曲", "天同", "廉貞", "天府", "太陰", "貪狼", "巨門", "天相", "天梁", "七殺", "破軍"];

/* ── 小工具 ── */
const tri = z => ({ 2: 0, 6: 0, 10: 0, 8: 1, 0: 1, 4: 1, 5: 2, 9: 2, 1: 2, 11: 3, 3: 3, 7: 3 })[z];  // 寅午戌0 申子辰1 巳酉丑2 亥卯未3
const LU = at("寅卯巳午巳午申酉亥子"), KUI = at("丑子亥亥丑子丑午卯卯"), YUE = at("未申酉酉未申未寅巳巳");
const MA = at("申寅亥巳");
const palGan = (yg, p) => mod((yg % 5) * 2 + 2 + mod(p - 2), 10);       // 五虎遁，寅宮起
const JU = [["金四局", 4], ["水二局", 2], ["火六局", 6], ["土五局", 5], ["木三局", 3]];
const juOf = (g, z) => JU[((g >> 1) + ((z % 6) >> 1)) % 5];             // 命宮干支納音
const ziwei = (n, d) => { const q = Math.ceil(d / n), r = q * n - d; return mod(2 + q - 1 + (r % 2 ? -r : r)); };

/* 命主依命宮支（通行）或年支（中州）；身主依年支 */
const MZ = ["貪狼", "巨門", "祿存", "文曲", "廉貞", "武曲", "破軍", "武曲", "廉貞", "文曲", "祿存", "巨門"];
const SZ = ["火星", "天相", "天梁", "天同", "文昌", "天機", "火星", "天相", "天梁", "天同", "文昌", "天機"];
const CS = "長生 沐浴 冠帶 臨官 帝旺 衰 病 死 墓 絕 胎 養".split(" "), CS0 = { 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 };
const BS = "博士 力士 青龍 小耗 將軍 奏書 飛廉 喜神 病符 大耗 伏兵 官府".split(" ");
const SQ = "歲建 晦氣 喪門 貫索 官符 小耗 大耗 龍德 白虎 天德 弔客 病符".split(" ");
const JQ = "將星 攀鞍 歲驛 息神 華蓋 劫煞 災煞 天煞 指背 咸池 月煞 亡神".split(" ");

/* ── 主排盤 ──
   inp: { dn: 當地鐘面日期的日序, hb: 時支 0..11, late: 是否 23 點後, sex: "男"|"女" }；opt: optOf() */
const chart = (inp, opt) => {
  const n = inp.dn + (inp.late && opt.zi === "next" ? 1 : 0), L = dn2lunar(n); if (!L) return null;
  const { sex } = inp, h = inp.hb, yg = mod(L.y - 4, 10), yb = mod(L.y - 4), d = L.d;
  const m = L.leap && opt.leap === "split" && d > 15 ? L.m % 12 + 1 : L.m;          // 安星用的月
  const zz = opt.misc === "zhongzhou", yang = yb % 2 === 0, fwd = yang === (sex === "男"), dir = fwd ? 1 : -1;
  const ming = mod(2 + m - 1 - h), shen = mod(2 + m - 1 + h), [juName, ju] = juOf(palGan(yg, ming), ming);
  const pal = Array.from({ length: 12 }, (_, p) => ({ z: p, g: palGan(yg, p), i: mod(ming - p), main: [], sub: [], misc: [] }));
  const put = (k, name, p) => pal[mod(p)][k].push(k === "misc" ? name : [name, bright(name, mod(p))]);
  /* 十四主星 */
  const zw = ziwei(ju, d), tf = mod(4 - zw);
  for (const [s, o] of [["紫微", 0], ["天機", -1], ["太陽", -3], ["武曲", -4], ["天同", -5], ["廉貞", -8]]) put("main", s, zw + o);
  for (const [s, o] of [["天府", 0], ["太陰", 1], ["貪狼", 2], ["巨門", 3], ["天相", 4], ["天梁", 5], ["七殺", 6], ["破軍", 10]]) put("main", s, tf + o);
  /* 輔星 */
  const zuo = 4 + m - 1, you = 10 - (m - 1), chang = 10 - h, qu = 4 + h, lu = LU[yg], t = tri(yb);
  for (const [s, p] of [["左輔", zuo], ["右弼", you], ["文昌", chang], ["文曲", qu], ["天魁", KUI[yg]], ["天鉞", YUE[yg]], ["祿存", lu], ["天馬", MA[t]], ["擎羊", lu + 1], ["陀羅", lu - 1], ["火星", [1, 2, 3, 9][t] + h], ["鈴星", [3, 10, 10, 10][t] + h], ["地空", 11 - h], ["地劫", 11 + h]]) put("sub", s, p);
  /* 雜曜 */
  const M = [], a = (s, p) => M.push([s, p]);
  a("紅鸞", 3 - yb); a("天喜", 9 - yb); a("天姚", 1 + m - 1); a("咸池", at("卯酉午子")[t]); a("天刑", 9 + m - 1);
  a("解神", at("申戌子寅辰午")[(m - 1) >> 1]); a("年解", 10 - yb); a("天巫", at("巳申寅亥")[(m - 1) % 4]); a("天月", at("戌巳辰寅未卯亥未寅午戌寅")[m - 1]); a("陰煞", at("寅子戌申午辰")[(m - 1) % 6]);
  a("三台", zuo + d - 1); a("八座", you - (d - 1)); a("恩光", chang + d - 2); a("天貴", qu + d - 2);
  a("台輔", 6 + h); a("封誥", 2 + h); a("龍池", 4 + yb); a("鳳閣", 10 - yb); a("天哭", 6 - yb); a("天虛", 6 + yb);
  a("天才", ming + yb); a("天壽", shen + yb);
  a("天官", at("未辰巳寅卯酉亥酉戌午")[yg]); a("天福", at("酉申子亥卯寅午巳午巳")[yg]); a("天廚", at("巳午子巳午申寅午酉亥")[yg]);
  a("孤辰", at("寅寅巳巳巳申申申亥亥亥寅")[yb]); a("寡宿", at("戌戌丑丑丑辰辰辰未未未戌")[yb]); a("蜚廉", at("申酉戌巳午未寅卯辰亥子丑")[yb]); a("破碎", at("巳丑酉")[yb % 3]); a("華蓋", at("戌辰丑未")[t]);
  a("天德", 9 + yb); a("月德", 5 + yb); a("天空", yb + 1); a("旬空", yb - yg + 10 + (yang ? 0 : 1));
  const jk = [8, 6, 4, 2, 0][yg % 5];
  if (zz) { a("截空", jk + (yang ? 0 : 1)); a("龍德", yb + 7); a("劫煞", at("亥巳寅申")[t]); a("大耗", mod(yb + 6) + (yang ? 1 : -1)); }
  else { a("截路", jk); a("空亡", jk + 1); }
  const flip = zz && !fwd; a("天傷", ming - (flip ? 5 : 7)); a("天使", ming - (flip ? 7 : 5));
  M.forEach(([s, p]) => put("misc", s, p));
  /* 十二神、大限、小限起點 */
  const jx = at("午子酉卯")[t], age0 = at("辰戌未丑")[t], sd = sex === "男" ? 1 : -1;
  for (let i = 0; i < 12; i++) {
    pal[mod(CS0[ju] + dir * i)].cs = CS[i]; pal[mod(lu + dir * i)].bs = BS[i]; pal[mod(yb + i)].sq = zz && i === 6 ? "歲破" : SQ[i]; pal[mod(jx + i)].jq = JQ[i];
    pal[mod(ming + dir * i)].dx = [ju + 10 * i, ju + 10 * i + 9];
  }
  /* 來因宮：宮干等於生年干，子丑不取 */
  const lai = pal.find(p => p.z > 1 && p.g === yg).z;
  return { v: 1, opt: { ...opt }, sex, lunar: { y: L.y, m: L.m, d: L.d, leap: L.leap }, m, yg, yb, hb: h, late: !!inp.late, yang, ming, shen, ju, juName, mz: MZ[zz ? yb : ming], sz: SZ[yb], lai, age0, sd, hua: SIHUA[opt.sihua].t[yg].slice(), pal };
};

/* ── 由盤面讀出來的東西（紀錄存的盤也走這裡）── */
const where = (c, star) => { const p = c.pal.find(q => q.main.some(s => s[0] === star) || q.sub.some(s => s[0] === star)); return p ? p.z : -1; };
const huaOf = (c, g) => SIHUA[c.opt.sihua].t[g];
const palName = (c, p) => PAL[c.pal[mod(p)].i];
const sanfang = p => [mod(p), mod(p + 4), mod(p + 8), mod(p + 6)];
/* 宮干飛化：某宮飛出的四條 */
const fly = (c, p) => huaOf(c, c.pal[p].g).map((star, k) => { const to = where(c, star); return { star, k, to, self: to === p, opp: to === mod(p + 6) }; });
/* 自化：離心＝本宮干化本宮星；向心＝對宮干化本宮星 */
const zihua = c => c.pal.map((_, p) => ({ out: fly(c, p).filter(f => f.self), in: fly(c, mod(p + 6)).filter(f => f.to === p) }));

/* ── 運限 ── */
const nominal = (c, year) => year - c.lunar.y + 1;
const decade = (c, age) => c.pal.find(p => age >= p.dx[0] && age <= p.dx[1])?.z ?? -1;
const decades = c => [...c.pal].sort((a, b) => a.dx[0] - b.dx[0]).map(p => ({ z: p.z, age: p.dx, year: p.dx.map(a => c.lunar.y + a - 1) }));
const small = (c, age) => mod(c.age0 + c.sd * (age - 1));
const doujun = (c, year) => mod(mod(year - 4) - (c.m - 1) + c.hb);       // 流年斗君：正月所在
const months = (c, year) => (YEARS[year - Y0]?.ms || []).flatMap(q => {   // 閏月依同一閏月規則歸屬
  const nm = (q.leap ? "閏" : "") + MN[q.m - 1] + "月"; if (!q.leap) return [{ key: String(q.m), k: q.m, name: nm, start: q.start, end: q.start + q.n - 1 }];
  return c.opt.leap === "split" ? [{ key: q.m + "a", k: q.m, name: nm + "上半", start: q.start, end: q.start + 14 }, { key: q.m + "b", k: q.m % 12 + 1, name: nm + "下半", start: q.start + 15, end: q.start + q.n - 1 }] : [{ key: q.m + "l", k: q.m, name: nm, start: q.start, end: q.start + q.n - 1 }]; });
/* 一層運限：位置、天干、四化 */
const layer = (c, type, year, mk) => {
  const age = nominal(c, year), yg = mod(year - 4, 10); let z, g, label;
  if (type === "dx") { z = decade(c, age); if (z < 0) return null; g = c.pal[z].g; label = `大限 ${c.pal[z].dx.join("–")}歲`; }
  if (type === "xx") { if (age < 1) return null; z = small(c, age); g = c.pal[z].g; label = `小限 ${age}歲`; }
  if (type === "ln") { z = mod(year - 4); g = yg; label = `流年 ${year}`; }
  if (type === "ly") { const mo = months(c, year).find(x => x.key === mk); if (!mo) return null; z = mod(doujun(c, year) + mo.k - 1); g = mod((yg % 5) * 2 + 2 + mo.k - 1, 10); label = `流月 ${mo.name}`; }
  return { type, z, g, gz: type === "ln" ? gzYear(year) : type === "ly" ? GAN[g] + ZHI[mod(2 + months(c, year).find(x => x.key === mk).k - 1)] : GAN[g] + ZHI[z], label, hua: huaOf(c, g), names: c.pal.map((_, p) => mod(z - p)) };
};
/* 流曜（大限、流年用該層干支） */
const FC = at("巳午申酉申酉亥子寅卯"), FQ = at("酉申午巳午巳卯寅子亥");
const flowStars = (g, z) => { const l = LU[g]; return { 祿: l, 羊: mod(l + 1), 陀: mod(l - 1), 魁: KUI[g], 鉞: YUE[g], 昌: FC[g], 曲: FQ[g], 馬: MA[tri(z)], 鸞: mod(3 - z), 喜: mod(9 - z) }; };

const ZW = { GAN, ZHI, PAL, PAL1, HUA, SIHUA, SCHOOL, MAIN, MN, RANGE, YEARS, mod, optOf, checkSolar, checkLunar, dn, dn2solar, dn2lunar, solarDays, lunarText, gzYear, dayName, hourOf, chart, where, palName, sanfang, fly, zihua, huaOf, nominal, decade, decades, small, doujun, months, layer, flowStars, bright };
if (typeof module !== "undefined" && module.exports) module.exports = ZW; else root.ZW = ZW;
})(typeof window !== "undefined" ? window : globalThis);
