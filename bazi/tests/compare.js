/* 與獨立曆法／八字套件比對。需要 npm 套件：lunar-javascript、tyme4ts、cantian-tymext（ESM）。
   用法：NODE_PATH=<套件目錄> node tests/compare.js [part]；測試資料全是亂數產生的時刻，不含任何真人生日。 */
const B = require("../engine.js"), { Solar, Lunar } = require("lunar-javascript"), T = require("tyme4ts");
const R = {}, bad = {}; const ok = (k, c, msg) => { R[k] ??= [0, 0]; R[k][c ? 0 : 1]++; if (!c && (bad[k] ??= []).length < 6) bad[k].push(msg()); };
let s = 20261224; const rnd = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
const part = process.argv[2] || "all", on = p => part === "all" || part === p, DAY = 864e5, MIN = 6e4;
const lo = B.wallOf(1901, 1, 1), hi = B.wallOf(2101, 1, 1);
const ref = (w, sect) => { const p = B.parts(w), e = Solar.fromYmdHms(p.y, p.m, p.d, p.h, p.mi, 0).getLunar().getEightChar(); e.setSect(sect); return e; };
const near = w => { const p = B.parts(w); for (let k = -1; k < 13; k++) { const j = B.jieAt(p.y, k) + 288e5; if (Math.abs(j - w) < 6 * MIN) return true; } return false; };
const four = w => { for (const [zi, sect] of [["23", 1], ["0", 2]]) { const a = B.pillarsAt(w, 8, zi, false), e = ref(w, sect), g = [e.getYear(), e.getMonth(), e.getDay(), e.getTime()].join(" "), m = [a.y, a.m, a.d, a.h].join(" "); ok(`四柱 對 lunar-javascript（${zi}:00 換日）`, m === g, () => `${B.stamp(w)} 本程式 ${m}｜對照 ${g}`); } };
if (on("pillar")) {
  for (let i = 0; i < 12000; i++) { const w = lo + rnd((hi - lo) / MIN) * MIN; if (!near(w)) four(w); }
  for (let y = 1901; y <= 2100; y++) for (let k = 0; k < 12; k++) { const j = B.jieAt(y, k) + 288e5, f = y < 2030 ? 6 : 8; for (const d of [-f * MIN, f * MIN]) { const w = Math.floor((j + d) / MIN) * MIN; if (w < lo || w >= hi) continue;
    const a = B.pillarsAt(w, 8, "23", false), e = ref(w, 1); ok(`交節前後 ${"6–8"} 分鐘 對 lunar-javascript`, a.y === e.getYear() && a.m === e.getMonth(), () => `${B.stamp(w)} ${a.y}${a.m}｜${e.getYear()}${e.getMonth()}`); } }
  for (let i = 0; i < 3000; i++) { const w = lo + rnd((hi - lo) / DAY) * DAY + (23 * 60 + rnd(60)) * MIN; if (!near(w)) four(w); }
}
if (on("lunar")) {
  const { SolarDay } = T;
  for (let w = lo; w < hi; w += DAY) { const p = B.parts(w), m = B.toLunar(p.y, p.m, p.d), l = SolarDay.fromYmd(p.y, p.m, p.d).getLunarDay(), lm = l.getLunarMonth(); ok("國曆轉農曆 逐日 對 tyme4ts", m.y === lm.getLunarYear().getYear() && m.m === Math.abs(lm.getMonthWithLeap()) && m.leap === lm.isLeap() && m.d === l.getDay(), () => `${B.ymd(w)} ${B.lunarText(m)}｜${l.toString()}`);
    const b = B.fromLunar(m.y, m.m, m.d, m.leap); ok("農曆轉回國曆 逐日 往返", b.y === p.y && b.m === p.m && b.d === p.d, () => B.ymd(w)); }
}
if (on("yun")) for (let i = 0; i < 4000; i++) { const w = lo + rnd((hi - lo) / MIN) * MIN; if (near(w)) continue; const sex = i % 2 ? "男" : "女", c = B.cast({ wall: w, tz: 8, zi: "23", sex }), y = ref(w, 1).getYun(sex === "男" ? 1 : 0, 2), dy = y.getDaYun();
  const days = c.yun.y * 360 + c.yun.m * 30 + c.yun.d, rd = y.getStartYear() * 360 + y.getStartMonth() * 30 + y.getStartDay();
  ok("起運年月日 對 lunar-javascript（容許 1 天）", Math.abs(days - rd) <= 1, () => `${B.stamp(w)} ${sex} ${c.yun.y}/${c.yun.m}/${c.yun.d}｜${y.getStartYear()}/${y.getStartMonth()}/${y.getStartDay()}`);
  ok("八步大運干支 對 lunar-javascript", c.yun.steps.every((s, k) => s.gz === dy[k + 1].getGanZhi()), () => B.stamp(w));
  const xy = dy[0].getXiaoYun(10); ok("小運干支 對 lunar-javascript", xy.slice(0, 5).every((x, k) => x.getGanZhi() === B.xiaoyun(c, k + 1)), () => `${B.stamp(w)} ${xy[0]?.getGanZhi()} ${B.xiaoyun(c, 1)}`);
  const e = ref(w, 1), tn = x => ({ 七杀: "七殺", 伤官: "傷官", 劫财: "劫財", 偏财: "偏財", 正财: "正財" }[x] || x), sm = x => ({ 长生: "長生", 冠带: "冠帶", 临官: "臨官", 绝: "絕", 养: "養" }[x] || x);
  ok("天干十神 對 lunar-javascript", [["y", e.getYearShiShenGan()], ["m", e.getMonthShiShenGan()], ["h", e.getTimeShiShenGan()]].every(([k, v]) => B.ten(c.d[0], c[k][0]) === tn(v)), () => B.stamp(w));
  ok("藏干與副星 對 lunar-javascript", [["y", "Year"], ["m", "Month"], ["d", "Day"], ["h", "Time"]].every(([k, n]) => [...B.HIDE[c[k][1]]].sort().join() === [...e[`get${n}HideGan`]()].sort().join() && [...B.HIDE[c[k][1]]].map(g => B.ten(c.d[0], g)).sort().join() === e[`get${n}ShiShenZhi`]().map(tn).sort().join()), () => B.stamp(w));
  ok("十二長生 對 lunar-javascript", [["y", "Year"], ["m", "Month"], ["d", "Day"], ["h", "Time"]].every(([k, n]) => B.life(c.d[0], c[k][1]) === sm(e[`get${n}DiShi`]())), () => B.stamp(w));
  ok("空亡 對 lunar-javascript", [["y", "Year"], ["m", "Month"], ["d", "Day"], ["h", "Time"]].every(([k, n]) => B.kong(c[k]) === e[`get${n}XunKong`]()), () => B.stamp(w)); }
if (on("nayin")) { const { SixtyCycle } = T; for (let i = 0; i < 60; i++) { const a = B.nayin(B.gz(i)), b = SixtyCycle.fromIndex(i).getSound().getName(); ok("納音 六十甲子 對 tyme4ts", [...a].every((ch, k) => ch === b[k] || "爐炉劍剑澗涧頭头蠟蜡楊杨鋒锋長长燈灯驛驿釵钗釧钏榴榴柘柘霹雳靂雳箔箔壁壁金金".includes(ch + b[k])), () => a + b); } }
if (on("reverse")) for (let i = 0; i < 6000; i++) { const w = lo + rnd((hi - lo) / MIN) * MIN, zi = i % 2 ? "23" : "0", tz = [8, 9, -5, 5.5, 0, 12][i % 6], p = B.pillarsAt(w, tz, zi, false), r = B.reverse(p, tz, zi);
  ok("反查候選 含原本時刻", r.some(x => x.from <= w && w < x.to), () => `${B.stamp(w)} ${zi} ${tz}`);
  ok("反查候選 起、中、訖都排回同一組四柱", r.every(x => [x.from, x.mid, x.to - MIN].every(t => { const q = B.pillarsAt(t, tz, zi, false); return q.y === p.y && q.m === p.m && q.d === p.d && q.h === p.h; })), () => `${B.stamp(w)} ${zi} ${tz}`);
  ok("反查候選 前一分鐘和後一分鐘都不同", r.every(x => [x.from - MIN, x.to].every(t => { if (t < lo || t >= hi) return true; const q = B.pillarsAt(t, tz, zi, false); return !(q.y === p.y && q.m === p.m && q.d === p.d && q.h === p.h); })), () => `${B.stamp(w)} ${zi} ${tz}`);
  ok("四柱檢查 不誤報", !B.checkFour(p, zi).length, () => `${B.stamp(w)} ${B.checkFour(p, zi)}`); }
(async () => {
  if (on("sha")) { const { getShen, calculateRelation } = await import("cantian-tymext");
    const t = { 天乙贵人: "天乙貴人", 太极贵人: "太極貴人", 天德贵人: "天德貴人", 月德贵人: "月德貴人", 天德合: "天德合", 月德合: "月德合", 天赦星: "天赦", 三奇贵人: "三奇貴人", 文昌贵人: "文昌貴人", 国印: "國印貴人", 学堂: "學堂", 词馆: "詞館", 禄神: "祿神", 金舆: "金輿", 驿马: "驛馬", 将星: "將星", 华盖: "華蓋", 桃花: "桃花", 红鸾: "紅鸞", 天喜: "天喜", 红艳: "紅艷", 天医星: "天醫", 魁罡: "魁罡", 羊刃: "羊刃", 飞刃: "飛刃", 劫煞: "劫煞", 灾煞: "災煞", 亡神: "亡神", 孤辰: "孤辰", 寡宿: "寡宿", 元辰: "元辰", 阴差阳错: "陰差陽錯" }, diff = {};
    for (let i = 0; i < 5000; i++) { const w = lo + rnd((hi - lo) / MIN) * MIN, sex = i % 2 ? "男" : "女", p = B.pillarsAt(w, 8, "23", false), c = { ...p, sex }, g = getShen([p.y, p.m, p.d, p.h].join(" "), i % 2, [B.gz(i), B.gz(i * 7 + 3)]);
      [p.y, p.m, p.d, p.h, B.gz(i), B.gz(i * 7 + 3)].forEach((x, k) => { const a = new Set(B.shensha(x, c, k)), b = new Set(g[k].map(v => t[v]).filter(Boolean)); for (const n of Object.values(t)) { const same = a.has(n) === b.has(n); ok("神煞 逐項 對 cantian-tymext", same, () => `${[p.y, p.m, p.d, p.h]} 第${k}柱 ${x} ${n} 本程式${a.has(n)}`); if (!same) diff[n] = (diff[n] || 0) + 1; } }); }
    console.log("神煞差異", diff); }
  for (const [k, [a, b]] of Object.entries(R)) console.log(`${b ? "✗" : "✓"} ${k}：${a} 通過、${b} 不同${b ? "\n   " + bad[k].join("\n   ") : ""}`);
})();
