/* 逐盤比對 iztro（MIT 開源庫，通行版與中州派）。用法：REF=含 node_modules 的資料夾 node compare-iztro.js [隨機盤數] [分片 總片數] */
const Z = require("../engine.js"), REF = process.env.REF, { astro } = require(REF + "/node_modules/iztro");
const N = +process.argv[2] || 3000, S = {}, miss = {}; const SH = +process.argv[3] || 0, OF = +process.argv[4] || 1; let seed = 20261224 + SH * 7919;
const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n); };
const norm = s => ({ 大秏: "大耗", 截路空亡: "截路", 僕役: "交友", 奴僕: "交友", 劫殺: "劫煞", 事業: "官祿" }[s] || s).replace("秏", "耗");
const bad = (k, info) => { (miss[k] ||= []).push(info); };
let checks = 0, charts = 0; const eq = (k, a, b, info) => { checks++; if (a !== b) bad(k, `${info} 本程式=${a} iztro=${b}`); };
const cover = { ju: {}, sex: {}, leap: 0, leap2: 0, late: 0, school: {}, ming: {} };
const one = (dn, ti, sex, opt) => {
  const sd = Z.dn2solar(dn), hb = ti % 12, late = ti === 12, c = Z.chart({ dn, hb, late, sex }, opt), info = `${sd.y}-${sd.m}-${sd.d} 時序${ti} ${sex} ${JSON.stringify(opt)}`;
  const mutagens = {}; "jiaHeavenly yiHeavenly bingHeavenly dingHeavenly wuHeavenly jiHeavenly gengHeavenly xinHeavenly renHeavenly guiHeavenly".split(" ").forEach((g, i) => { mutagens[g] = Z.SIHUA[opt.sihua].t[i]; });
  const x = astro.withOptions({ type: "solar", dateStr: `${sd.y}-${sd.m}-${sd.d}`, timeIndex: ti, gender: sex, fixLeap: opt.leap === "split", language: "zh-TW", config: { dayDivide: opt.zi === "next" ? "forward" : "current", algorithm: opt.misc === "zhongzhou" ? "zhongzhou" : "default", mutagens } });
  charts++; cover.ju[c.juName] = (cover.ju[c.juName] || 0) + 1; cover.sex[sex] = (cover.sex[sex] || 0) + 1; cover.school[opt.school] = (cover.school[opt.school] || 0) + 1; cover.ming[c.ming] = (cover.ming[c.ming] || 0) + 1;
  if (c.lunar.leap) { cover.leap++; if (c.lunar.d > 15) cover.leap2++; } if (late) cover.late++;
  const ld = x.rawDates.lunarDate; eq("農曆", [c.lunar.y, c.lunar.m, c.lunar.d, c.lunar.leap].join(), [ld.lunarYear, ld.lunarMonth, ld.lunarDay, !!ld.isLeap].join(), info);
  eq("命宮", Z.ZHI[c.ming], x.earthlyBranchOfSoulPalace, info); eq("身宮", Z.ZHI[c.shen], x.earthlyBranchOfBodyPalace, info); eq("五行局", c.juName, x.fiveElementsClass, info);
  eq("命主", c.mz, norm(x.soul), info); eq("身主", c.sz, norm(x.body), info);
  x.palaces.forEach((p, i) => { const q = c.pal[(i + 2) % 12], w = info + " 宮" + Z.ZHI[q.z], st = l => l.map(s => norm(s.name)).sort().join();
    eq("宮名", Z.PAL[q.i].replace("宮", ""), norm(p.name).replace("宮", ""), w); eq("宮干支", Z.GAN[q.g] + Z.ZHI[q.z], p.heavenlyStem + p.earthlyBranch, w);
    eq("十四主星", q.main.map(s => s[0]).sort().join(), st(p.majorStars), w); eq("輔星", q.sub.map(s => s[0]).sort().join(), st(p.minorStars), w); eq("雜曜", [...q.misc].sort().join(), st(p.adjectiveStars), w);
    const all = [...p.majorStars, ...p.minorStars]; for (const [n, b] of [...q.main, ...q.sub]) { const o = all.find(s => norm(s.name) === n); if (o) { eq("亮度", b, o.brightness || "", w + n); const k = c.hua.indexOf(n); eq("生年四化", k < 0 ? "" : Z.HUA[k], o.mutagen || "", w + n); } }
    eq("大限", q.dx.join("-"), p.decadal.range.join("-"), w); eq("小限", String(p.ages.every(a => Z.small(c, a) === q.z)), "true", w);
    eq("長生", q.cs, norm(p.changsheng12), w); eq("博士", q.bs, norm(p.boshi12), w); eq("歲前", q.sq, norm(p.suiqian12), w); eq("將前", q.jq, norm(p.jiangqian12), w);
    if (opt.school === "qintian") eq("來因宮", String(c.lai === q.z), String(p.isOriginalPalace), w); });
  return { c, x, info };
};
const runs = (r) => { /* 運限：任取一天 */
  const { c, x, info } = r, y = Math.min(2099, c.lunar.y + 8 + rnd(70)), mo = Z.months(c, y), m = mo[rnd(mo.length)], k = m.start + rnd(m.end - m.start + 1), sd = Z.dn2solar(k), h = x.horoscope(`${sd.y}-${sd.m}-${sd.d}`, 1), w = info + ` → ${sd.y}-${sd.m}-${sd.d}`;
  for (const [t, key] of [["dx", "decadal"], ["xx", "age"], ["ln", "yearly"], ["ly", "monthly"]]) { const L = Z.layer(c, t, y, m.key); if (!L) continue; const o = h[key], nm = { dx: "大限", xx: "小限", ln: "流年", ly: "流月" }[t];
    if (t === "ly" && m.name.includes("閏")) { (S.leapFlow ||= []).push([w, Z.ZHI[L.z] + Z.GAN[L.g], Z.ZHI[(o.index + 2) % 12] + o.heavenlyStem]); if (c.opt.leap !== "split") continue; }
    if (t === "ly" && c.opt.leap === "whole" && c.lunar.leap && c.lunar.d > 15) { S.known = (S.known || 0) + 1; continue; } // iztro 的流月固定把閏月下半生人算下月，不隨「整月歸本月」
    eq(nm + "落宮", L.z, (o.index + 2) % 12, w); eq(nm + "天干", Z.GAN[L.g], o.heavenlyStem, w); eq(nm + "四化", L.hua.join(), o.mutagen.map(norm).join(), w);
    if (o.stars && t !== "ly") { const f = Z.flowStars(L.g, t === "dx" ? L.z : Z.mod(y - 4)); for (const s in f) eq(nm + "流曜", String(o.stars[(f[s] + 10) % 12].some(q => norm(q.name).endsWith(s) || (s === "祿" && /祿/.test(q.name)))), "true", w + s); } } };
const opts = () => { const sc = Object.keys(Z.SCHOOL)[rnd(4)], ov = {}; if (rnd(2)) { ov.leap = ["split", "whole"][rnd(2)]; ov.zi = ["next", "same"][rnd(2)]; ov.sihua = Object.keys(Z.SIHUA)[rnd(4)]; ov.misc = ["common", "zhongzhou"][rnd(2)]; } return Z.optOf(sc, ov); };
const lo = Z.dn(1901, 2, 19), hi = Z.dn(2099, 12, 30);
for (let i = 0; i < N; i++) runs(one(lo + rnd(hi - lo), rnd(13), rnd(2) ? "男" : "女", opts()));
/* 閏月：1901–2099 每個閏月取初一、十五、十六、月底，早晚子時都測，兩種閏月規則 */
for (const Y of Z.YEARS) for (const q of Y.ms) if (q.leap && Y.y > 1900 && Y.y < 2100 && Y.y % OF === SH) for (const d of [0, 14, 15, q.n - 1]) for (const ti of [0, 6, 12]) for (const leap of ["split", "whole"]) for (const zi of ["next", "same"]) one(q.start + d, ti, d % 2 ? "男" : "女", Z.optOf("sanhe", { leap, zi }));
/* 除夕晚子時跨農曆年 */
for (const Y of Z.YEARS) if (Y.y > 1901 && Y.y < 2100 && Y.y % OF === SH) for (const zi of ["next", "same"]) one(Y.ms[0].start - 1, 12, "女", Z.optOf("zhongzhou", { zi }));
console.log(`比對 ${charts} 張盤，${checks} 項`); console.log("涵蓋", JSON.stringify(cover)); const ks = Object.keys(miss); console.log("已知規則差異（整月歸本月的流月）", S.known || 0);
console.log(ks.length ? "不一致：" : "全部一致"); for (const k of ks) console.log(k, miss[k].length, "\n   ", miss[k].slice(0, 4).join("\n    "));
process.exitCode = ks.length ? 1 : 0;
