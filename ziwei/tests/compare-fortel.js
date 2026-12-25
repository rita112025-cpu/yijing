/* 逐盤比對 fortel-ziweidoushu（MIT，中州派王亭之系，與 iztro 是不同作者的獨立程式）。REF=… node compare-fortel.js [盤數] */
const Z = require("../engine.js"), F = require(process.env.REF + "/node_modules/fortel-ziweidoushu");
const N = +process.argv[2] || 3000; let s = 99; const rnd = n => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n); };
const miss = {}; let checks = 0, leap = 0; const ju = {}; const eq = (k, a, b, i) => { checks++; if (String(a) !== String(b)) (miss[k] ||= []).push(`${i} 本程式=${a} fortel=${b}`); };
const opt = Z.optOf("zhongzhou", { sihua: "wang" }), leaps = Z.YEARS.flatMap(Y => Y.ms.filter(q => q.leap && Y.y > 1900 && Y.y < 2100).map(q => [Y.y, q]));
for (let i = 0; i < N; i++) {
  let L; if (i % 4 === 0) { const [y, q] = leaps[(i / 4) % leaps.length]; L = { y, m: q.m, d: rnd(q.n) + 1, leap: true, dn: 0 }; L.dn = q.start + L.d - 1; leap++; } else { const dn = Z.dn(1901, 2, 19) + rnd(72000); L = { ...Z.dn2lunar(dn), dn }; }
  const hb = rnd(12), sex = rnd(2) ? "男" : "女", c = Z.chart({ dn: L.dn, hb, late: false, sex }, opt), info = `${Z.lunarText(L)} ${Z.ZHI[hb]}時 ${sex}`; ju[c.juName] = (ju[c.juName] || 0) + 1;
  const b = new F.DestinyBoard(F.DestinyConfigBuilder.withlunar({ year: L.y, month: L.m, day: L.d, isLeapMonth: L.leap, bornTimeGround: F.DayTimeGround.getByName(hb ? Z.ZHI[hb] + "時" : "早子時"), configType: F.ConfigType.SKY, gender: sex === "男" ? F.Gender.M : F.Gender.F }));
  eq("五行局", c.juName, b.element.toString(), info); eq("命主", c.mz, b.destinyMaster, info); eq("身主", c.sz, b.bodyMaster, info);
  eq("四化", c.hua, ["祿", "權", "科", "忌"].map(k => JSON.parse(JSON.stringify(Object.fromEntries(b.bornStarDerivativeMap)))[k]), info);
  b.cells.forEach((q, p) => { const m = c.pal[p], w = info + Z.ZHI[p], T = q.temples.map(String), names = { 交友: "交友", 事業: "官祿" };
    eq("宮干支", Z.GAN[m.g] + Z.ZHI[p], `${q.sky}${q.ground}`, w); eq("宮名", Z.PAL[m.i], names[T.find(t => t !== "身宮")] || T.find(t => t !== "身宮"), w); eq("身宮", c.shen === p, T.includes("身宮"), w);
    eq("主星", m.main.map(x => x[0]).sort(), q.majorStars.map(String).sort(), w); eq("輔星", m.sub.map(x => x[0]).sort(), q.minorStars.map(String).sort(), w);
    /* fortel：年解、月解都叫解神；旬空截空各列兩格；天德只列在歲前 */
    const mine = m.misc.map(x => x === "年解" ? "解神" : x), its = q.miniStars.map(String); const extra = its.filter(x => !mine.includes(x)), lack = [...mine].filter(x => !its.includes(x));
    eq("雜曜（多出的只能是另一格旬空、截空）", extra.filter(x => !["旬空", "截空"].includes(x)), "", w); eq("雜曜（缺的只能是歲前已列的星）", lack.filter(x => !["天德", "龍德", "華蓋"].includes(x)), "", w);
    eq("大限", m.dx.join("-"), `${q.ageStart}-${q.ageEnd}`, w); eq("長生", m.cs, String(q.lifeStage), w); eq("博士", m.bs.replace("飛廉", "蜚廉"), String(q.scholarStar), w); eq("將前", m.jq, String(q.leaderStar), w); eq("歲前", m.sq.replace("歲建", "太歲"), String(q.yearGodStar), w); });
  const y = Math.min(2099, L.y + 6 + rnd(60)), mm = rnd(12) + 1, r = b.getRuntimContext({ lunarYear: y, lunarMonth: mm, lunarDay: 1, leap: false });
  for (const [t, k] of [["dx", "tenYear"], ["ln", "year"], ["ly", "month"]]) { const l = Z.layer(c, t, y, String(mm)); if (!l) continue; eq({ dx: "大限", ln: "流年", ly: "流月" }[t] + "落宮", l.z, r[k].cellGround.index, info + y + "/" + mm); const mp = Object.fromEntries([...r[k].starDerivativeMap].map(([a, d]) => [String(d), String(a)])); eq({ dx: "大限", ln: "流年", ly: "流月" }[t] + "四化", l.hua, Z.HUA.map(h => mp[h]), info + y + "/" + mm); }
}
console.log(`比對 ${N} 張盤（閏月 ${leap} 張），${checks} 項`, JSON.stringify(ju)); const ks = Object.keys(miss); console.log(ks.length ? "不一致：" : "全部一致"); for (const k of ks) console.log(k, miss[k].length, "\n   ", miss[k].slice(0, 4).join("\n    ")); process.exitCode = ks.length ? 1 : 0;
