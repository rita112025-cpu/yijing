/* 不需套件的基本測試：node tests/run-tests.js。盤例皆為虛構生辰。 */
const Z = require("../engine.js"); let ok = 0, ng = 0; const t = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { ng++; console.log("✗", n, JSON.stringify(a), "應為", JSON.stringify(b)); } };
/* 亮度：照「紫微斗數筆記」甲級星廟旺表另行抄錄 */
const F = { 紫微: "平 廟 旺 旺 得 旺 廟 廟 旺 旺 得 旺", 天機: "廟 陷 得 旺 利 平 廟 陷 得 旺 利 平", 太陽: "陷 不 旺 廟 旺 旺 旺 得 得 平 不 陷", 武曲: "旺 廟 得 利 廟 平 旺 廟 得 利 廟 平", 天同: "旺 不 利 平 平 廟 陷 不 旺 平 平 廟", 廉貞: "平 利 廟 平 利 陷 平 利 廟 平 利 陷", 天府: "廟 廟 廟 得 廟 得 旺 廟 得 旺 廟 得", 太陰: "廟 廟 旺 陷 陷 陷 不 不 利 旺 旺 廟", 貪狼: "旺 廟 平 利 廟 陷 旺 廟 平 利 廟 陷", 巨門: "旺 不 廟 廟 陷 旺 旺 不 廟 廟 陷 旺", 天相: "廟 廟 廟 陷 得 得 廟 得 廟 陷 得 得", 天梁: "廟 旺 廟 廟 廟 陷 廟 旺 陷 得 廟 陷", 七殺: "旺 廟 廟 旺 廟 平 旺 廟 廟 旺 廟 平", 破軍: "廟 旺 得 陷 旺 平 廟 旺 得 陷 旺 平", 文昌: "得 廟 陷 利 得 廟 陷 利 得 廟 陷 利", 文曲: "得 廟 平 旺 得 廟 陷 旺 得 廟 陷 旺", 火星: "陷 得 廟 利 陷 得 廟 利 陷 得 廟 利", 鈴星: "陷 得 廟 利 陷 得 廟 利 陷 得 廟 利", 擎羊: "陷 廟 — 陷 廟 — 陷 廟 — 陷 廟 —", 陀羅: "— 廟 陷 — 廟 陷 — 廟 陷 — 廟 陷" };
for (const [s, r] of Object.entries(F)) r.split(" ").forEach((v, i) => t(`亮度 ${s}${Z.ZHI[i]}`, Z.bright(s, i), v === "—" ? "" : v));
/* 日期驗證 */
t("平年二月", Z.checkSolar(2023, 2, 29).err, "2023年2月只有28天，日期請填 1 到 28。"); t("閏年二月", Z.checkSolar(2024, 2, 29).lunar.d, 20); t("1900 不收", Z.checkSolar(1900, 1, 1).f, "y"); t("閏月不存在", Z.checkLunar(2024, 2, 1, true).f, "leap"); t("閏月小", Z.checkLunar(2023, 2, 30, true).f, "d");
/* 四化表：每表十干，祿權科忌四星互異 */
for (const [k, v] of Object.entries(Z.SIHUA)) v.t.forEach((r, i) => { t(`${k} ${Z.GAN[i]} 四星`, new Set(r).size, 4); });
t("飛星庚", Z.SIHUA[Z.optOf("feixing").sihua].t[6], ["太陽", "武曲", "天府", "天同"]); t("中州庚", Z.SIHUA[Z.optOf("zhongzhou").sihua].t[6], ["太陽", "武曲", "太陰", "天同"]);
/* 飛化、自化、來因宮：性質檢查 */
for (let dn = Z.dn(1930, 1, 1); dn < Z.dn(2010, 1, 1); dn += 97) for (const hb of [0, 5, 11]) { const c = Z.chart({ dn, hb, sex: "男" }, Z.optOf("qintian")), z = Z.zihua(c);
  t("來因不在子丑", c.lai > 1 && c.pal[c.lai].g === c.yg, true); let n = 0; for (let p = 0; p < 12; p++) { const f = Z.fly(c, p); n += f.length; t("飛化都有落宮", f.every(q => q.to >= 0), true); for (const q of z[p].out) t("離心星在本宮", Z.where(c, q.star), p); for (const q of z[p].in) t("向心星在本宮", Z.where(c, q.star), p); } t("48 條", n, 48);
  t("十四主星各一", c.pal.flatMap(p => p.main).length, 14); t("宮名不重複", new Set(c.pal.map(p => p.i)).size, 12); t("大限不重疊", new Set(c.pal.map(p => p.dx[0])).size, 12); }
console.log("通過", ok, "失敗", ng); process.exitCode = ng ? 1 : 0;
