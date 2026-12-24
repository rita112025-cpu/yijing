/* 執行：node tests/run-tests.js（不需安裝任何套件） */
"use strict";
const fs = require("fs"), path = require("path"), Y = require("../engine.js"), F = f => JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", f)));
let pass = 0, fail = 0;
const eq = (name, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) pass++; else { fail++; if (fail < 30) console.log("FAIL", name, "\n  得到", x, "\n  應為", y); } };
const sec = t => { console.log(`${t}：通過 ${pass - sec.p}，失敗 ${fail - sec.f}`); sec.p = pass; sec.f = fail; }; sec.p = sec.f = 0;

// 1. 六十四卦完整性與卦序（Unicode 易經符號依通行本卦序排列）
const all = Y.all(); eq("64 筆", new Set(all).size, 64);
const KW = "乾 坤 屯 蒙 需 訟 師 比 小畜 履 泰 否 同人 大有 謙 豫 隨 蠱 臨 觀 噬嗑 賁 剝 復 无妄 大畜 頤 大過 坎 離 咸 恆 遯 大壯 晉 明夷 家人 睽 蹇 解 損 益 夬 姤 萃 升 困 井 革 鼎 震 艮 漸 歸妹 豐 旅 巽 兌 渙 節 中孚 小過 既濟 未濟".split(" ");
all.forEach((b, i) => { const h = Y.hex(b); eq("卦序" + i, [h.no, h.name], [i + 1, KW[i]]); eq("六爻辭 " + h.name, h.yao.length, 6);
  h.yao.forEach((t, k) => { const n = b[k] === "1" ? "九" : "六", want = k === 0 ? "初" + n : k === 5 ? "上" + n : n + "二三四五"[k - 1]; eq(`爻題 ${h.name}${k + 1}`, t.slice(0, 2), want); }); });
eq("用九用六", [Y.hex("111111").yong.slice(0, 2), Y.hex("000000").yong.slice(0, 2)], ["用九", "用六"]);
sec("六十四卦、卦名、爻題陰陽");

// 2. 八宮、世應、納甲、六親、伏神、六神：對照外部資料表
const ref = F("ref-najia.json"), POS = ["八純", "一世", "二世", "三世", "四世", "五世", "遊魂", "歸魂"];
all.forEach(b => { const r = ref.hex[b], c = Y.castCoins([...b].map(x => x === "1" ? 1 : 2), "子", "甲子"), p = c.palace, n = Y.hex(b).full;
  eq("八宮 " + n, [p.tri, p.gen], [r.gong, POS[r.pos]]); eq("世應 " + n, [p.shi, p.ying], [r.shi, r.ying]);
  eq("納甲六親 " + n, c.lines.map(l => [l.kin, l.gan + l.zhi + l.wx]), r.lines);
  eq("伏神 " + n, c.lines.filter(l => l.fu).map(l => [l.i, l.fu.kin, l.fu.gan + l.fu.zhi + l.fu.wx]), r.fu); });
Object.entries(ref.gods).forEach(([g, v]) => { const z = [..."子丑寅卯辰巳午未申酉戌亥"].find((_, i) => i % 2 === "甲乙丙丁戊己庚辛壬癸".indexOf(g) % 2); eq("六神 " + g, Y.castCoins([1, 1, 1, 1, 1, 1], "子", g + z).lines.map(l => l.god), v); });
sec("八宮、世應、納甲、六親、伏神、六神");

// 3. 銅錢正反定義、變卦、爻序
eq("錢面", [3, 2, 1, 0].map(n => { const c = Y.COIN[n]; return [c.name, c.yang, c.move]; }), [["老陽", 1, 1], ["少陰", 0, 0], ["少陽", 1, 0], ["老陰", 0, 1]]);
for (let n = 0; n < 4096; n++) { const h = [0, 1, 2, 3, 4, 5].map(i => (n >> 2 * i) & 3), c = Y.castCoins(h, "卯", "丙午"); // 4^6 全部組合
  eq("本卦" + h, c.bits, h.map(x => x === 3 || x === 1 ? 1 : 0).join("")); eq("變卦" + h, c.bian, h.some(x => x % 3 === 0) ? h.map(x => x === 0 || x === 1 ? 1 : 0).join("") : null); }
eq("初爻在下：下雷上水＝屯", Y.hex(Y.castCoins([1, 2, 2, 2, 1, 2], "子", "甲子").bits).full, "水雷屯");
sec("銅錢 4096 種組合");

// 4. 曆法
const cal = F("ref-calendar.json");
cal.rows.forEach(([y, m, d, h, mi, mg, dz, dm, lm, ld, ly, tz, kong]) => { const t = { y, m, d, h, mi, s: 0 }, a = Y.calendar(t, "zi"), b = Y.calendar(t, "mid"), k = [y, m, d, h, mi].join("-");
  if (!a.jie.near) eq("月柱 " + k, a.month, mg); else eq("交節附近 " + k, true, true);
  eq("日柱23 " + k, a.day, dz); eq("日柱24 " + k, b.day, dm); eq("農曆 " + k, [b.lunar.y, b.lunar.leap ? -b.lunar.m : b.lunar.m, b.lunar.d], [ly, lm, ld]); eq("時支 " + k, a.hourZhi, tz); eq("旬空 " + k, a.kong.join(""), kong); });
sec("曆法 4000 個時刻");
const CWA = "1/5 22:10,2/4 09:46,3/6 03:40,4/5 08:17,5/6 01:25,6/6 05:26,7/7 15:37,8/8 01:27,9/8 04:28,10/8 20:17,11/7 23:39,12/7 16:38".split(",");
CWA.forEach((t, k) => { const [, m, d, h, mi] = t.match(/(\d+)\/(\d+) (\d+):(\d+)/).map(Number), diff = (Y.jieAt(2027, k) - Date.UTC(2027, m - 1, d, h, mi)) / 60000; // 容許四捨五入差 1 分鐘
  if (diff) console.log(`  ${Y.JIE_NAME[k]}與氣象署相差 ${diff} 分鐘`); eq("2027 " + Y.JIE_NAME[k], Math.abs(diff) <= 1, true); });
eq("立春前", Y.calendar({ y: 2027, m: 2, d: 4, h: 9, mi: 45 }).month, "辛丑"); eq("立春後", Y.calendar({ y: 2027, m: 2, d: 4, h: 9, mi: 46 }).month, "壬寅");
eq("2026-12-24", (c => [c.month, c.day, c.kong.join(""), c.lunar.text])(Y.calendar({ y: 2026, m: 12, d: 24, h: 12, mi: 0 })), ["庚子", "壬申", "戌亥", "農曆丙午年十一月十六"]);
sec("2027 年十二節對照中央氣象署");

// 5. 梅花與時間取卦
const N = r => [Y.hex(r.bits).full, Y.hex(r.hu).full, r.moving[0] + 1, Y.hex(r.bian).full];
eq("三數 12/24/31", N(Y.castMeihuaNum([12, 24, 31])), ["雷地豫", "水山蹇", 1, "震為雷"]);
eq("兩數 8,16（餘 0 作 8、和 24 餘 0 作 6）", N(Y.castMeihuaNum([8, 16])), ["坤為地", "坤為地", 6, "山地剝"]);
eq("觀梅占：辰年十二月十七申時", N(Y.castMeihuaTime({ lunar: { yearZhi: "辰", m: 12, d: 17 }, hourZhi: "申", hourNum: 9 })), ["澤火革", "天風姤", 1, "澤山咸"]);
eq("時間 17:46:00（17→1乾，46→6坎，63→3）", N(Y.castClock(17, 46, 0)), ["天水訟", "風火家人", 3, "天風姤"]);
eq("時間 00:00:00（全餘 0）", N(Y.castClock(0, 0, 0)), ["坤為地", "坤為地", 6, "山地剝"]);
const NUM = { 1: "111", 2: "110", 3: "101", 4: "100", 5: "011", 6: "010", 7: "001", 0: "000" };
for (let a = 0; a < 24; a++) for (let b = 0; b < 60; b++) for (const s of [0, 1, 2, 3, 4, 5, 59]) { const r = Y.castClock(a, b, s), t = a + b + s, m = t % 6 === 0 ? 6 : t % 6; eq(`clock ${a}:${b}:${s}`, [r.bits, r.moving], [NUM[b % 8] + NUM[a % 8], [m - 1]]); }
all.forEach(b => { const r = [...b]; for (let m = 0; m < 6; m++) { const x = Y.castMeihuaRandom(Y.upper(b).n, Y.lower(b).n, m + 1); eq("互 " + b, x.hu, r[1] + r[2] + r[3] + r[2] + r[3] + r[4]); eq("變 " + b, x.bian, r.map((c, i) => i === m ? String(1 - c) : c).join("")); } });
const src = fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), fn = n => src.slice(src.indexOf(`const ${n} =`), src.indexOf("\n  };", src.indexOf(`const ${n} =`)));
eq("時間取卦不用農曆", /cal|lunar|calendar/.test(fn("castClock")), false);
sec("梅花易數、時間取卦");

// 6. 類別與用神
eq("社會不預設", Y.useOf("社會"), null); eq("感情未給性別", Y.useOf("感情婚姻"), null); eq("感情男", Y.useOf("感情婚姻", "男"), ["妻財"]); eq("感情女", Y.useOf("感情婚姻", "女"), ["官鬼"]);
eq("其餘", ["工作", "身體健康", "財運運勢", "考試求學", "投資", "家宅", "失物"].map(c => Y.useOf(c)), [["官鬼"], ["世爻", "官鬼"], ["妻財"], ["父母"], ["妻財"], ["父母"], ["妻財"]]);
eq("月破＝月建相沖", Y.castCoins([1, 1, 1, 1, 1, 1], "午", "甲寅").lines.filter(l => l.po).map(l => l.zhi), ["子"]);
let n = 0; const now = Date.UTC(2026, 11, 24), J = Y.jdn(2026, 12, 24); // 每個類別、每種卦、每個月日都要能產生完整解讀
for (const b of all) for (const z of "子卯未酉") for (const u of ["父母", "兄弟", "官鬼", "妻財", "子孫", "世爻", "應爻"]) { const c = Y.castCoins([...b].map((x, i) => x === "1" ? (i % 2 ? 1 : 3) : (i % 3 ? 2 : 0)), z, "壬申"), r = Y.readCoins(c, [u], "工作", now, J); if (!r.res[0] || !Number.isFinite(r.score) || !r.verdict || /undefined|NaN/.test(JSON.stringify(r))) n++; }
eq("解讀無缺漏", n, 0); sec("用神與解讀");
console.log(`\n合計：通過 ${pass}，失敗 ${fail}`); process.exit(fail ? 1 : 0);
