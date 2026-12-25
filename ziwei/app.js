/* 畫面、記錄、解盤。排盤計算全部在 engine.js，這裡不含安星公式。 */
"use strict";
{
const $ = id => document.getElementById(id), esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const { GAN, ZHI, PAL, PAL1, HUA, SIHUA, SCHOOL, mod } = ZW, pad = n => String(n).padStart(2, "0"), clone = x => JSON.parse(JSON.stringify(x));
const LAY = [["dx", "大限", "大"], ["xx", "小限", "小"], ["ln", "流年", "年"], ["ly", "流月", "月"]];
const JI = "左輔右弼文昌文曲天魁天鉞祿存天馬", TI = ["早子時 0:00–0:59", ...Array.from({ length: 11 }, (_, i) => `${ZHI[i + 1]}時 ${i * 2 + 1}:00–${i * 2 + 2}:59`), "晚子時 23:00–23:59"];
const todayDn = () => { const t = new Date(Date.now() + 288e5); return ZW.dn(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }; // 台灣日期
const nowLunar = () => ZW.dn2lunar(todayDn()), stamp = ms => { const t = new Date(ms + 288e5); return `${t.getUTCFullYear()}/${t.getUTCMonth() + 1}/${t.getUTCDate()} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`; };
const palFull = i => PAL[i].endsWith("宮") ? PAL[i] : PAL[i] + "宮";

/* ── 時區 ── */
const TZ = [["Asia/Taipei", "台灣"], ["Asia/Hong_Kong", "香港"], ["Asia/Macau", "澳門"], ["Asia/Shanghai", "中國大陸"], ["Asia/Singapore", "新加坡"], ["Asia/Kuala_Lumpur", "馬來西亞"], ["Asia/Manila", "菲律賓"], ["Asia/Tokyo", "日本"], ["Asia/Seoul", "韓國"], ["Asia/Bangkok", "泰國"], ["Asia/Ho_Chi_Minh", "越南"], ["Asia/Jakarta", "印尼（雅加達）"], ["Asia/Kolkata", "印度"], ["Asia/Dubai", "阿聯"], ["Australia/Sydney", "澳洲（雪梨）"], ["Australia/Brisbane", "澳洲（布里斯本）"], ["Australia/Perth", "澳洲（伯斯）"], ["Pacific/Auckland", "紐西蘭"], ["Europe/London", "英國"], ["Europe/Paris", "法國"], ["Europe/Berlin", "德國"], ["Europe/Amsterdam", "荷蘭"], ["America/New_York", "美國東部"], ["America/Chicago", "美國中部"], ["America/Denver", "美國山區"], ["America/Los_Angeles", "美國太平洋"], ["Pacific/Honolulu", "夏威夷"], ["America/Toronto", "加拿大（多倫多）"], ["America/Vancouver", "加拿大（溫哥華）"], ["America/Sao_Paulo", "巴西（聖保羅）"], ["Africa/Johannesburg", "南非"]];
const tzName = z => TZ.find(t => t[0] === z)?.[1] || z;
const offset = (tz, ms) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(ms).map(x => [x.type, +x.value])); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms) / 6e4); };
const localOff = (tz, wall) => { let o = offset(tz, wall); o = offset(tz, wall - o * 6e4); return o; };
const utc = m => `UTC${m < 0 ? "-" : "+"}${Math.floor(Math.abs(m) / 60)}${m % 60 ? ":" + pad(Math.abs(m) % 60) : ""}`;
const tzNote = (tz, s, h, mi) => { try {
  const wall = Date.UTC(s.y, s.m - 1, s.d, h ?? 12, mi ?? 0), o = localOff(tz, wall), std = Math.min(offset(tz, Date.UTC(2026, 0, 1)), offset(tz, Date.UTC(2026, 6, 1))), out = [];
  if (o !== std && Math.abs(o - std) >= 20) out.push(["warn", `時區資料庫顯示，當時${tzName(tz)}的鐘面時間是 ${utc(o)}，比現行標準時間${o > std ? "快" : "慢"} ${Math.abs(o - std)} 分鐘（夏令時間或當時的制度）。這裡照你輸入的鐘面時間排，沒有自動調整；想用標準時間，請自行換算後再輸入。`]);
  if (tz !== "Asia/Taipei" && h != null) { const t = new Date(wall - o * 6e4 + localOff("Asia/Taipei", wall - o * 6e4 + 288e5) * 6e4); out.push(["", `以出生地當地時間排盤；對應台灣時間 ${t.getUTCFullYear()}/${t.getUTCMonth() + 1}/${t.getUTCDate()} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}。`]); }
  return out; } catch { return []; } };

/* ── 各派說明：u 依你指定、s 有出處、d 出處分歧、c 沿用通行 ── */
const TG = { u: "依你指定", s: "有出處", d: "出處分歧", c: "沿用通行" };
const DIFF = {
  sanhe: ["這一版是其他三派的比較基準。", [["s", "四化：庚干用太陽祿、武曲權、太陰科、天同忌，即《紫微斗數全集》系，也是台灣排盤程式最常見的版本。"], ["s", "雜曜：截路、空亡各佔一宮；天傷固定在交友宮、天使固定在疾厄宮。"], ["s", "命主看命宮地支，身主看出生年支。"], ["d", "閏月：前十五天歸本月，十六日起歸下月；晚子時（23 點後）歸隔天。兩項各家都有不同做法，可在下方改。"]]],
  feixing: ["與通行版的差異：", [["u", "四化：庚干改為天府化科。"], ["d", "查到的飛星派資料多半寫庚干太陰化科（例如梁若瑜的飛星教材）；天府化科多歸在王亭之的中州派。想對照，可把下方「四化表」改成通行。"], ["s", "加上宮干飛化：點一個宮，會標出它的宮干讓祿、權、科、忌飛入哪一宮，忌入的對宮標「忌沖」；飛回自己宮的是自化。"], ["c", "雜曜、閏月、晚子時沒有查到這一派專屬的一致做法，沿用通行版。"]]],
  zhongzhou: ["與通行版的差異：", [["u", "四化：庚干太陰化科。這和這裡的通行版相同，所以四化不會有變化。"], ["d", "中州派內部不一致：陸斌兆系用太陰化科；王亭之系是戊干太陽、庚干天府、壬干天府化科。要用王亭之本，把下方「四化表」改成王亭之本。"], ["s", "雜曜：截空只取一宮（陽年陽宮、陰年陰宮），另加龍德、劫煞、大耗；陰男陽女的天傷、天使互換。"], ["s", "命主改看出生年支。歲前十二神的大耗改稱歲破。"], ["c", "亮度沿用通行表。中州派另有自己的分級，這裡沒有採用。"]]],
  qintian: ["與通行版的差異：", [["s", "標出來因宮：宮干和出生年干相同的宮，只在寅到亥之間找，子、丑不取。也有老師主張子、丑一併參考。"], ["s", "標出自化：↑ 是離心自化（本宮宮干讓本宮的星化），↓ 是向心自化（對宮宮干讓本宮的星化）。"], ["s", "四化與通行版相同。"], ["d", "有欽天教材主張只用十四主星加左輔、右弼、文昌、文曲，不看雜曜。你要求雜曜齊全，所以仍列出通行雜曜。"], ["c", "閏月、晚子時沒有查到這一派一致的規定，沿用通行版。"]]] };
const OPTS = { leap: ["閏月歸屬", { split: "上半歸本月、下半歸下月", whole: "整月歸本月" }], zi: ["晚子時（23 點後）歸屬", { next: "算隔天", same: "算當天" }], sihua: ["四化表", Object.fromEntries(Object.entries(SIHUA).map(([k, v]) => [k, v.name]))], misc: ["雜曜安法", { common: "通行", zhongzhou: "中州派" }] };

/* ── 狀態 ── */
const S = { tab: "cast", rec: null, year: 0, mk: "", on: {}, p: -1, busy: "", ri: -1, ed: "", drafts: {} };
const keyOf = (o, ti) => [o.school, o.leap, o.zi, o.sihua, o.misc, ti].join("|");
const tiOf = i => { const { hb, late } = ZW.hourOf(i.h); return late ? 12 : hb; };
const make = (i, o, ti) => ZW.chart({ dn: i.dn, hb: ti % 12, late: ti === 12, sex: i.sex }, o);
const chartOf = x => x.cur.ti < 0 ? null : x.res[keyOf(x.cur.opt, x.cur.ti)] || null;   // 看記錄時直接用存下來的盤
const ensure = x => { if (x.cur.ti < 0) return null; const k = keyOf(x.cur.opt, x.cur.ti); if (!x.res[k]) { const c = make(x.in, x.cur.opt, x.cur.ti); if (!c) return null; x.res[k] = c; const ks = Object.keys(x.res); if (ks.length > 24) delete x.res[ks.find(q => q !== k)]; } return x.res[k]; };
const wester = i => `${i.solar.y}/${i.solar.m}/${i.solar.d}${i.unk ? " 時辰不詳" : ` ${pad(i.h)}:${pad(i.mi)}`}`;
const eastern = i => ZW.lunarText(i.lunar) + (i.unk ? "" : ` ${i.h === 23 ? "晚子" : ZHI[ZW.hourOf(i.h).hb]}時`);

/* ── 輸入 ── */
$("ftz").innerHTML = TZ.map(([v, n]) => `<option value="${v}">${n}</option>`).join("");
const F = () => ({ mode: $("mode-l").checked ? "l" : "s", y: $("fy").value.trim(), m: $("fm").value.trim(), d: $("fd").value.trim(), leap: $("fleap").checked, h: $("fh").value.trim(), mi: $("fi").value.trim(), unk: $("funk").checked, sex: $("sex-m").checked ? "男" : $("sex-f").checked ? "女" : "", tz: $("ftz").value, name: $("fname").value.trim() });
const setF = f => { $("mode-" + (f.mode || "s")).checked = true; for (const [k, i] of [["y", "fy"], ["m", "fm"], ["d", "fd"], ["h", "fh"], ["mi", "fi"], ["name", "fname"]]) $(i).value = f[k] ?? ""; $("fleap").checked = !!f.leap; $("funk").checked = !!f.unk; $("sex-m").checked = f.sex === "男"; $("sex-f").checked = f.sex === "女"; $("ftz").value = f.tz || "Asia/Taipei"; live(); };
const num = (s, hi) => /^\d{1,2}$/.test(s) && +s <= hi ? +s : NaN;
const readForm = () => { const f = F(), l = f.mode === "l", r = l ? ZW.checkLunar(f.y, f.m, f.d, f.leap) : ZW.checkSolar(f.y, f.m, f.d), h = num(f.h, 23), mi = f.mi === "" ? 0 : num(f.mi, 59); return { f, l, r, h, mi }; };
const live = () => {
  const { f, l, r, h, mi } = readForm(), out = [], bad = {}; $("leapBox").hidden = !l;
  for (const i of ["fh", "fi"]) $(i).disabled = f.unk;
  const full = f.y.length >= 4 && f.m && f.d;
  if (r.err) { const early = { y: f.y.length >= 4, m: f.m !== "", d: f.d !== "" && f.y.length >= 4 && f.m !== "", leap: f.y.length >= 4 && f.m !== "" }; if (early[r.f]) { out.push(["warn", r.err]); bad[{ y: "fy", m: "fm", d: "fd", leap: "fm" }[r.f]] = 1; } }
  else if (full) { out.push(["", l ? `換算西曆：${r.solar.y}/${r.solar.m}/${r.solar.d}` : `換算農曆：${ZW.lunarText(r.lunar)}`]);
    if (!f.unk && f.h !== "" && !Number.isNaN(h) && !Number.isNaN(mi)) { const t = ZW.hourOf(h); out.push(["", `${t.late ? "晚子" : t.hb ? ZHI[t.hb] : "早子"}時。${t.late ? "預設算隔天，排盤後可以改。" : ""}`]); const q = (h * 60 + mi + 60) % 120, e = Math.min(q, 120 - q); if (e <= 15) out.push(["", `離時辰交界只差 ${e} 分鐘，時間若有誤差會換成另一張盤。`]); }
    out.push(...tzNote(f.tz, r.solar, f.unk || Number.isNaN(h) || f.h === "" ? null : h, Number.isNaN(mi) ? 0 : mi)); }
  if (!f.unk && f.h !== "" && Number.isNaN(h)) { out.push(["warn", "時請填 0 到 23（24 小時制）。"]); bad.fh = 1; } if (!f.unk && Number.isNaN(mi)) { out.push(["warn", "分請填 0 到 59。"]); bad.fi = 1; }
  if (f.unk) out.push(["", "沒有時辰就定不出命宮。會列出十三個時段的命宮讓你比對，點選後顯示的是假設盤。"]);
  for (const i of ["fy", "fm", "fd", "fh", "fi"]) $(i).setAttribute("aria-invalid", !!bad[i]);
  $("live").innerHTML = out.map(([c, t]) => `<p class="${c}">${esc(t)}</p>`).join("");
};
const submit = () => {
  const { f, l, r, h, mi } = readForm(), miss = [];
  if (r.err) miss.push(f.y && f.m && f.d ? r.err : "把出生年月日填完整。"); if (!f.unk && (f.h === "" || Number.isNaN(h) || Number.isNaN(mi))) miss.push("填出生時間，或勾選時辰不詳。"); if (!f.sex) miss.push("選性別，大限順逆要用到。");
  $("msg").textContent = miss.join(" "); if (miss.length) return;
  const i = { mode: f.mode, y: +f.y, m: +f.m, d: +f.d, leap: l && f.leap, h: f.unk ? 0 : h, mi: f.unk ? 0 : mi, unk: f.unk, sex: f.sex, tz: f.tz, dn: r.dn, solar: r.solar, lunar: { y: r.lunar.y, m: r.lunar.m, d: r.lunar.d, leap: r.lunar.leap } };
  const same = store.rows.find(x => ["dn", "h", "mi", "unk", "sex", "tz"].every(k => x.in[k] === i[k]) && (!f.name || x.name === f.name));
  if (same) { open(same.id); toast("這筆生辰已有記錄，直接打開。"); return; }
  const now = Date.now(), x = { v: 1, id: now.toString(36) + Math.random().toString(36).slice(2, 7), name: f.name, note: "", created: now, updated: now, in: i, cur: { opt: ZW.optOf(S.rec?.cur.opt.school || "sanhe"), ti: f.unk ? -1 : tiOf(i) }, res: {}, reads: [], c1: "", log: [], src: "" };
  if (!f.unk && !ensure(x)) { $("msg").textContent = "這個日期超出曆法資料範圍，請換一個日期。"; return; }
  show(x); save(x);
};

/* ── 顯示一筆 ── */
const resetView = () => { S.year = nowLunar().y; S.mk = ""; S.on = {}; S.p = -1; S.ri = -1; };
const show = x => { S.rec = x; resetView(); draw(); tab("cast"); scrollTo(0, 0); };
const open = id => { const x = store.rows.find(r => r.id === id); if (x) show(clone(x)); };
const layers = c => LAY.filter(([k]) => S.on[k]).map(([k, n, s], i) => ({ ...(ZW.layer(c, k, S.year, S.mk) || {}), k, n, s, ci: LAY.findIndex(q => q[0] === k) + 1 })).filter(l => l.z != null);
const hb = (k, ci = 0, t = "") => `<b class="h h${ci}" title="${t}">${HUA[k]}</b>`;

const draw = () => { const x = S.rec; $("form").hidden = !!x; $("view").hidden = !x; $("sum").hidden = !x; if (!x) return;
  const i = x.in; $("sum").innerHTML = `<div><b>${esc(x.name || "未命名")}</b><p>西曆 ${wester(i)}　農曆 ${eastern(i)}</p><p>${i.sex}，出生地${esc(tzName(i.tz))}<span id="saved"></span></p></div><div class="btns"><button type="button" data-a="new">排新盤</button><button type="button" data-a="edit">改生辰</button></div>`; drawSaved();
  drawOpt(); drawUnk(); drawChart(); drawRead(); drawNotes(); };
const drawOpt = () => { const o = S.rec.cur.opt, s = SCHOOL[o.school], def = ZW.optOf(o.school), ch = Object.keys(OPTS).filter(k => o[k] !== def[k]);
  $("schools").innerHTML = Object.entries(SCHOOL).map(([k, v]) => `<button type="button" data-s="${k}" aria-pressed="${k === o.school}">${v.name}</button>`).join("");
  $("optSum").innerHTML = `<span>${s.full}：${SIHUA[o.sihua].name}${ch.length ? `，已改 ${ch.length} 項` : ""}。與通行版的差異和自訂</span>`;
  $("diff").innerHTML = `<p style="margin:0 0 4px">${DIFF[o.school][0]}</p><ul class="dl">${DIFF[o.school][1].map(([t, v]) => `<li><span class="tag tg-${t}">${TG[t]}</span>${v}</li>`).join("")}</ul>`;
  $("opts").innerHTML = Object.entries(OPTS).map(([k, [n, v]]) => `<label for="o-${k}">${n}<select id="o-${k}" data-o="${k}">${Object.entries(v).map(([q, t]) => `<option value="${q}"${o[k] === q ? " selected" : ""}>${t}${q === def[k] ? "（本派預設）" : ""}</option>`).join("")}</select></label>`).join("") + (ch.length ? `<div class="btns"><button type="button" data-a="def">還原本派預設</button></div>` : "");
};
const drawUnk = () => { const x = S.rec, u = $("unk"); u.hidden = !x.in.unk; if (!x.in.unk) return;
  u.innerHTML = `<p><b>時辰不詳，命宮無法確定。</b>下面列出各時段會排出的命宮，選一個只是試排，${x.cur.ti < 0 ? "目前還沒有選。" : "目前看的是假設盤。"}</p><div class="cand">${TI.map((n, t) => { const c = make(x.in, x.cur.opt, t); return c ? `<button type="button" data-ti="${t}" aria-pressed="${x.cur.ti === t}"><b>${n.split(" ")[0]}</b> ${n.split(" ")[1]}<br>命宮${ZHI[c.ming]}・${c.pal[c.ming].main.map(s => s[0]).join("") || "無主星"}・${c.juName}</button>` : ""; }).join("")}</div>`; };

/* ── 命盤 ── */
const AREA = [[4, 3], [4, 2], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4]];
const PT = [[62.5, 100], [37.5, 100], [0, 100], [0, 75], [0, 25], [0, 0], [25, 0], [75, 0], [100, 0], [100, 25], [100, 75], [100, 100]]; // 中央區塊的連線端點
PT[0] = [75, 100]; PT[1] = [25, 100];
const starHtml = (c, s, cls, p, L, zi) => { const [n, br] = s, k = c.hua.indexOf(n); let t = `<span class="s ${cls}"><span class="n">${n}</span>${br ? `<small>${br}</small>` : ""}${k >= 0 ? hb(k, 0, "生年") : ""}`;
  for (const l of L) { const q = l.hua.indexOf(n); if (q >= 0) t += hb(q, l.ci, l.n); }
  if (zi) { for (const f of zi[p].out) if (f.star === n) t += `<b class="z">↑${HUA[f.k]}</b>`; if (c.opt.school === "qintian") for (const f of zi[p].in) if (f.star === n) t += `<b class="z i">↓${HUA[f.k]}</b>`; }
  return t + "</span>"; };
const drawChart = () => {
  const x = S.rec, c = chartOf(x), B = $("board");
  if (!c) { B.className = "board empty"; B.innerHTML = ZHI.map((z, p) => `<div class="cell" style="grid-area:${AREA[p].join("/")}">${z}</div>`).join("") + `<div class="mid"><div>選一個時段<br>就會排出假設盤</div></div>`; $("legend").textContent = ""; $("layers").innerHTML = $("detail").innerHTML = ""; return; }
  const L = layers(c), sel = S.p >= 0 ? ZW.sanfang(S.p) : [], sch = c.opt.school, fx = sch === "feixing", zi = fx || sch === "qintian" ? ZW.zihua(c) : null, fl = fx && S.p >= 0 ? ZW.fly(c, S.p) : [];
  B.className = "board";
  B.innerHTML = c.pal.map((q, p) => { const nm = palFull(q.i), body = c.shen === p, tags = fl.filter(f => f.to === p).map(f => f.self ? "" : `<b>${HUA[f.k]}入</b>`).join("") + (fl[3] && !fl[3].self && mod(fl[3].to + 6) === p ? "<b>忌沖</b>" : "");
    return `<button type="button" class="cell${p === S.p ? " sel" : sel.includes(p) ? " t" : ""}" data-p="${p}" style="grid-area:${AREA[p].join("/")}" aria-pressed="${p === S.p}" aria-label="${nm}${body ? "兼身宮" : ""} ${GAN[q.g]}${ZHI[p]} ${q.main.map(s => s[0] + s[1]).join(" ") || "無主星"}">
    <span class="st">${q.main.map(s => starHtml(c, s, "m", p, L, zi)).join("")}${q.sub.map(s => starHtml(c, s, JI.includes(s[0]) ? "k" : "x", p, L, zi)).join("")}</span><span class="ms">${q.misc.map(m => `<span>${m}</span>`).join("")}</span>${tags ? `<span class="fl">${tags}</span>` : ""}
    <span class="ft"><span>${L.length ? `<span class="lv">${L.map(l => l.k === "xx" ? (l.z === p ? `<b class="h2 h">小限</b>` : "") : `<b class="h h${l.ci}">${l.s}${PAL1[l.names[p]]}</b>`).join("")}</span>` : ""}<span>${q.cs}・${q.bs}</span><br><span>${q.dx.join("–")}</span><br><span class="pn">${nm.replace("宮", nm === "命宮" ? "宮" : "")}${body ? "<em>身</em>" : ""}</span></span><span class="gz${sch === "qintian" && c.lai === p ? " lai" : ""}">${GAN[q.g]}${ZHI[p]}</span></span></button>`; }).join("") + mid(c, L, x);
  $("legend").innerHTML = `星下小字是亮度（廟旺得利平不陷）。${hb(0)}生年四化${L.map(l => `　${hb(0, l.ci)}${l.n}四化`).join("")}${zi ? `　<b class="z">↑</b>${fx ? "自化" : "離心自化"}${fx ? "" : `　<b class="z i">↓</b>向心自化　紅底宮干是來因宮`}` : ""}`;
  drawLayers(c); drawDetail(c, L, zi, fl);
};
const mid = (c, L, x) => { const o = c.opt, ln = S.p >= 0 ? (([a, b, d, e]) => `<path d="M${PT[a]}L${PT[b]}L${PT[d]}Z M${PT[a]}L${PT[e]}"/>`)(ZW.sanfang(S.p)) : "";
  return `<div class="mid"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ln}</svg><div>${x.in.unk ? `<b class="warn">假設${TI[x.cur.ti].split(" ")[0]}</b>` : ""}<strong>${c.juName}</strong>${c.yang ? "陽" : "陰"}${c.sex}　${GAN[c.yg]}${ZHI[c.yb]}年<br>農曆${c.lunar.leap ? "閏" : ""}${ZW.MN[c.lunar.m - 1]}月${ZW.dayName(c.lunar.d)}<br>${c.late ? "晚子" : ZHI[c.hb]}時${c.m !== c.lunar.m ? `，按${ZW.MN[c.m - 1]}月安星` : ""}<br>命主 ${c.mz}　身主 ${c.sz}<br>身宮在${palFull(c.pal[c.shen].i)}${o.school === "qintian" ? `<br>來因宮在${palFull(c.pal[c.lai].i)}` : ""}<br><b>${SCHOOL[o.school].name}</b>${L.length ? `<span class="lit">${L.map(l => `<b class="h h${l.ci}">${l.label}</b>`).join("")}</span>` : ""}</div></div>`; };

/* ── 疊盤 ── */
const keepScroll = (box, f) => { const old = [...box.querySelectorAll(".scroll")].map(e => e.scrollLeft); f(); box.querySelectorAll(".scroll").forEach((e, i) => { if (old.length) e.scrollLeft = old[i] || 0; else { const a = e.querySelector(".now,[aria-pressed=true]"); if (a) e.scrollLeft = a.offsetLeft - e.offsetLeft - 40; } }); };
const drawLayers = c => { const box = $("layers"), T = nowLunar(), ds = ZW.decades(c), age = ZW.nominal(c, S.year), dz = ZW.decade(c, age), D = ds.find(d => d.z === dz), ys = D ? Array.from({ length: 10 }, (_, i) => D.year[0] + i) : Array.from({ length: c.ju - 1 }, (_, i) => c.lunar.y + i), td = todayDn(), xz = age > 0 ? ZW.small(c, age) : -1, ms = ZW.months(c, S.year);
  keepScroll(box, () => { box.innerHTML = `<div class="btns"><button type="button" data-a="base" ${Object.values(S.on).some(Boolean) ? "" : "disabled"}>只看本命</button><button type="button" data-a="today">疊今年（${T.y}）</button></div>
  <div class="lay"><div>大限 <span class="hint">再點一次取消</span></div><div class="scroll">${ds.slice(0, 10).map(d => `<button type="button" class="chip a1${T.y >= d.year[0] && T.y <= d.year[1] ? " now" : ""}" data-dx="${d.z}" aria-pressed="${!!S.on.dx && d.z === dz}">${d.age.join("–")}<small>${palFull(c.pal[d.z].i)} ${GAN[c.pal[d.z].g]}${ZHI[d.z]}</small></button>`).join("")}</div></div>
  <div class="lay"><div>流年 <span class="hint">${D ? `大限 ${D.age.join("–")} 歲` : `起大限前（虛歲 ${c.ju} 歲起運）`}</span></div><div class="scroll">${ys.map(y => `<button type="button" class="chip a3${y === T.y ? " now" : ""}" data-y="${y}" aria-pressed="${!!S.on.ln && y === S.year}">${y}<small>${ZW.gzYear(y)} ${ZW.nominal(c, y)}歲</small></button>`).join("")}</div></div>
  <div class="lay"><div>小限</div><div class="scroll"><button type="button" class="chip a2" data-xx="1" aria-pressed="${!!S.on.xx}">${S.year} 年，虛歲 ${age}<small>小限在${xz < 0 ? "" : palFull(c.pal[xz].i)}</small></button></div></div>
  <div class="lay"><div>流月 <span class="hint">${S.year} 年，農曆月</span></div><div class="scroll">${ms.map(m => { const a = ZW.dn2solar(m.start), b = ZW.dn2solar(m.end); return `<button type="button" class="chip a4${td >= m.start && td <= m.end ? " now" : ""}" data-mk="${m.key}" aria-pressed="${!!S.on.ly && S.mk === m.key}">${m.name}<small>${a.m}/${a.d}–${b.m}/${b.d}</small></button>`; }).join("")}</div></div>`; }); };

/* ── 宮位詳情 ── */
const starTxt = (c, s, L) => { const k = c.hua.indexOf(s[0]); return `${s[0]}${s[1] ? `<small>（${s[1]}）</small>` : ""}${k >= 0 ? hb(k) : ""}${L.map(l => { const q = l.hua.indexOf(s[0]); return q >= 0 ? hb(q, l.ci) : ""; }).join("")}`; };
const drawDetail = (c, L, zi, fl) => { const p = S.p, D = $("detail"); if (p < 0) { D.innerHTML = `<p class="hint">點任一宮位，看該宮詳情與三方四正。</p>`; return; }
  const q = c.pal[p], [, a, b, o] = ZW.sanfang(p), all = r => [...c.pal[r].main, ...c.pal[r].sub].map(s => starTxt(c, s, L)).join("、") || "沒有主星與輔星", nm = r => `${palFull(c.pal[r].i)} ${ZHI[r]}`, fx = c.opt.school === "feixing", from = fx ? c.pal.flatMap((_, r) => r === p ? [] : ZW.fly(c, r).filter(f => f.to === p).map(f => `${palFull(c.pal[r].i)}${f.star}化${HUA[f.k]}`)) : [], fw = L.filter(l => l.k === "dx" || l.k === "ln").map(l => { const s = ZW.flowStars(l.g, l.k === "ln" ? mod(S.year - 4) : l.z), h = Object.keys(s).filter(k => s[k] === p).map(k => (l.k === "dx" ? "運" : "流") + k); return h.length ? `${l.n}：${h.join("、")}` : ""; }).filter(Boolean);
  D.innerHTML = `<h2>${palFull(q.i)}（${GAN[q.g]}${ZHI[p]}）${c.shen === p ? "・身宮" : ""}${c.opt.school === "qintian" && c.lai === p ? "・來因宮" : ""}</h2>
  <p class="hint">大限 ${q.dx.join("–")} 歲${L.filter(l => l.k !== "xx").map(l => `，${l.n}${palFull(l.names[p])}`).join("")}</p>
  <dl class="sf"><dt>主星</dt><dd>${q.main.map(s => starTxt(c, s, L)).join("、") || `無主星，一般借對宮${palFull(c.pal[o].i)}的主星參看：${c.pal[o].main.map(s => s[0]).join("、")}`}</dd><dt>輔星</dt><dd>${q.sub.map(s => starTxt(c, s, L)).join("、") || "無"}</dd><dt>雜曜</dt><dd>${q.misc.join("、") || "無"}</dd><dt>十二神</dt><dd>${q.cs}（長生）、${q.bs}（博士）、${q.sq}（歲前）、${q.jq}（將前）</dd>${fw.length ? `<dt>流曜</dt><dd>${fw.join("；")}</dd>` : ""}</dl>
  <h3>三方四正</h3><dl class="sf"><dt>本宮 ${nm(p)}</dt><dd>${all(p)}</dd><dt>對宮 ${nm(o)}</dt><dd>${all(o)}</dd><dt>三合 ${nm(a)}</dt><dd>${all(a)}</dd><dt>三合 ${nm(b)}</dt><dd>${all(b)}</dd></dl>
  ${fx ? `<h3>${GAN[q.g]}干飛出</h3><dl class="sf">${fl.map(f => `<dt>化${HUA[f.k]}</dt><dd>${f.star}，${f.self ? "自化，留在本宮" : `入${palFull(c.pal[f.to].i)}${f.k === 3 ? `，沖${palFull(c.pal[mod(f.to + 6)].i)}` : ""}`}</dd>`).join("")}</dl><h3>飛入本宮</h3><p>${from.join("、") || "沒有"}</p>` : ""}
  ${c.opt.school === "qintian" ? `<h3>自化</h3><p>離心：${zi[p].out.map(f => f.star + "化" + HUA[f.k]).join("、") || "無"}<br>向心：${zi[p].in.map(f => f.star + "化" + HUA[f.k]).join("、") || "無"}</p>` : ""}`; };

/* ── 解盤 ── */
const ROLE = `你是一位精通紫微斗數各派（熟悉三合、飛星、中州、欽天門／河洛的差異），同時深諳現代發展心理學、商業職涯規劃與行為經濟學的「現代人生戰略顧問」。
核心：去宿命化，命盤是出廠配置與天氣預報，不是判決書；古籍術語轉譯為現代職場、關係與財務語言；客觀犀利且具同理心。
語氣：專業冷靜，嚴禁「血光之災」「孤寡」「短命」「破家」等恐嚇詞彙，改用中性精準詞彙。
解盤須註明所用派別，並扣著實際盤面（命宮主星、四化落宮、大限流年）講，不可捏造星曜。
解盤按五維度輸出：1 核心人格與出廠配置 2 事業定位與財富密碼 3 親密關係與社交邊界 4 時代週期與大限流年節奏（宜／忌）5 五行能量調頻建議（環境、色彩、社交、作息、決策）。`;
const readYear = () => S.on.ln || S.on.dx || S.on.xx || S.on.ly ? S.year : nowLunar().y;
const readLayers = c => { const y = readYear(); return LAY.filter(([k]) => k !== "ly" || (S.on.ly && S.mk)).map(([k, n]) => ({ ...(ZW.layer(c, k, y, S.mk) || {}), k, n })).filter(l => l.z != null); };
const prompt = x => { const c = chartOf(x), y = readYear(), L = readLayers(c), sch = c.opt.school, at = n => palFull(c.pal[ZW.where(c, n)].i), out = [];
  const st = s => `${s[0]}${s[1] ? `(${s[1]})` : ""}${c.hua.includes(s[0]) ? `[生年化${HUA[c.hua.indexOf(s[0])]}]` : ""}`;
  out.push(`派別：${SCHOOL[sch].full}`, `安法：四化表用「${SIHUA[c.opt.sihua].name}」；雜曜用${OPTS.misc[1][c.opt.misc]}安法；閏月${OPTS.leap[1][c.opt.leap]}；晚子時${OPTS.zi[1][c.opt.zi]}`);
  if (x.in.unk) out.push(`注意：出生時辰不詳，這是假設${TI[x.cur.ti].split(" ")[0]}的盤，請在開頭說明。`);
  out.push(`性別：${c.sex}，${c.yang ? "陽" : "陰"}${c.sex}，${GAN[c.yg]}${ZHI[c.yb]}年生`, `五行局：${c.juName}；命主${c.mz}；身主${c.sz}；身宮在${palFull(c.pal[c.shen].i)}`, `生年四化：${c.hua.map((s, k) => `${s}化${HUA[k]}在${at(s)}`).join("、")}`, "十二宮：");
  for (let i = 0; i < 12; i++) { const q = c.pal[mod(c.ming - i)]; out.push(`${palFull(i)}（${GAN[q.g]}${ZHI[q.z]}，大限${q.dx.join("-")}歲）主星：${q.main.map(st).join("、") || "無，借對宮" + c.pal[mod(q.z + 6)].main.map(s => s[0]).join("、")}；輔星：${q.sub.map(st).join("、") || "無"}；雜曜：${q.misc.join("、") || "無"}`); }
  if (sch === "feixing") { out.push("宮干飛化："); for (let i = 0; i < 12; i++) { const p = mod(c.ming - i); out.push(`${palFull(i)}：${ZW.fly(c, p).map(f => `${f.star}化${HUA[f.k]}${f.self ? "自化" : "入" + palFull(c.pal[f.to].i)}`).join("、")}`); } }
  if (sch === "qintian") { const z = ZW.zihua(c); out.push(`來因宮：${palFull(c.pal[c.lai].i)}`); for (let i = 0; i < 12; i++) { const r = z[mod(c.ming - i)], s = [...r.out.map(f => `離心${f.star}化${HUA[f.k]}`), ...r.in.map(f => `向心${f.star}化${HUA[f.k]}`)]; if (s.length) out.push(`${palFull(i)}自化：${s.join("、")}`); } }
  out.push(`要談的時間：${y}年（${ZW.gzYear(y)}），虛歲${ZW.nominal(c, y)}`); for (const l of L) out.push(`${l.label}（${l.gz}）命宮落在本命${palFull(c.pal[l.z].i)}；四化：${l.hua.map((s, k) => `${s}化${HUA[k]}在本命${at(s)}`).join("、")}`); if (!L.some(l => l.k === "dx")) out.push("這一年還沒有起大限。");
  return `${ROLE}

輸出規則：繁體中文（台灣用語），純文字，不用 Markdown 符號。第一行寫「使用派別：…」。五個段落各用一行標題，格式是「1 核心人格與出廠配置」這樣，數字開頭。全文約 1500 到 2000 字。第四段要分「宜」和「忌」。
下面的盤已由程式排定並核對，只能用這裡列出的星曜、宮位和四化；不要重新排盤，不要更動或補上沒列出的星曜。流年重點只談上面給的時間。
這是象徵性的文化框架，無法以科學驗證，用語保留可能性，不寫成必然；提到健康、投資、法律時，提醒以專業意見為準。

【命盤】
${out.join("\n")}`; };
const BAN = [["血光之災", "意外受傷的風險"], ["血光", "受傷風險"], ["孤寡", "偏向獨處"], ["短命", "健康需要留意"], ["破家", "家庭財務承壓"], ["剋夫", "伴侶關係有張力"], ["剋妻", "伴侶關係有張力"], ["剋死", "關係緊張"], ["夭折", "健康需要留意"], ["橫死", "意外風險"], ["牢獄之災", "法律風險"], ["家破人亡", "家庭承受壓力"]];
const clean = t => { let n = 0; for (const [a, b] of BAN) t = t.replaceAll(a, () => { n++; return b; }); return [t.replace(/\*\*|^#+\s*/gm, ""), n]; };
/* 回頭核對：文中的「某星化某」「某星坐某宮」要在盤面上找得到 */
const verify = (t, c, L) => { const bad = new Set(), ST = [...ZW.MAIN, ..."左輔 右弼 文昌 文曲 天魁 天鉞 祿存 天馬 擎羊 陀羅 火星 鈴星 地空 地劫".split(" ")].join("|"), P = PAL.map(p => p.replace("宮", "")).join("|") + "|僕役|奴僕|事業", al = { 僕役: "交友", 奴僕: "交友", 事業: "官祿" }, fl = ["feixing", "qintian"].includes(c.opt.school) ? new Set(c.pal.flatMap((_, p) => ZW.fly(c, p).map(f => f.star + f.k))) : new Set();
  for (const m of t.matchAll(new RegExp(`(${ST})星?(?:自)?化(祿|權|科|忌)`, "g"))) { const k = HUA.indexOf(m[2]); if (c.hua[k] !== m[1] && !L.some(l => l.hua[k] === m[1]) && !fl.has(m[1] + k)) bad.add(m[0]); }
  for (const m of t.matchAll(new RegExp(`(${ST})(?:星)?(?:獨坐|坐守|坐落|坐|落在|落入|守)(?:於|在)?(本命|大限|流年|小限|流月)?(${P})宮?`, "g"))) { const z = ZW.where(c, m[1]), i = PAL.findIndex(p => p.replace("宮", "") === (al[m[3]] || m[3])); if (c.pal[z].i !== i && !(m[2] !== "本命" && L.some(l => l.names[z] === i))) bad.add(m[0]); }
  return [...bad]; };
const aiHtml = t => t.split(/\n+/).filter(s => s.trim()).map(s => /^[【\[]?\s*[1-5１-５][\s、.．：:]*\S/.test(s) && s.trim().length < 26 ? `<h4>${esc(s.replace(/[【】\[\]]/g, "").trim())}</h4>` : `<p>${esc(s)}</p>`).join("");
let sample = null;
const drawRead = () => { const x = S.rec, c = chartOf(x), R = $("read"); if (!c) { R.innerHTML = `<p class="hint">先選一個時段，才能解盤。</p>`; return; }
  const n = x.reads.length, i = S.ri < 0 || S.ri >= n ? n - 1 : S.ri, r = x.reads[i], o = c.opt, busy = S.busy === x.id;
  R.innerHTML = `<p>依目前的${SCHOOL[o.school].name}盤面，講大限、小限和 ${readYear()} 流年${S.on.ly && S.mk ? "、選定的流月" : ""}。${sample ? "按下後會把盤面、性別和出生年干支送給 Claude，不送名稱、生日、出生地和備註；不過懂排盤的人可以從盤面反推生辰。" : ""}</p>
  <div class="btns">${sample ? `<button type="button" class="go" data-a="ai"${busy ? " disabled" : ""}>${busy ? "解盤中…" : n ? "重新生成" : "請 Claude 解盤"}</button>` : ""}<button type="button" data-a="cpPrompt">複製盤面與提示詞</button></div>
  ${sample ? "" : `<p class="hint">這裡連不到 Claude 解盤功能，可以複製盤面與提示詞，貼到 Claude 對話裡。</p>`}
  <p id="aiMsg" role="status" class="hint"></p><div id="stream" class="ai" hidden></div>
  ${n ? `${n > 1 ? `<label for="rsel">解盤記錄<select id="rsel">${x.reads.map((q, k) => `<option value="${k}"${k === i ? " selected" : ""}>第 ${k + 1} 次，${stamp(q.at)}，${esc(q.sch)}</option>`).join("")}</select></label>` : ""}
  <p class="hint">${stamp(r.at)}，${esc(r.sch)}，${esc(r.when)}${r.key !== keyOf(o, x.cur.ti) ? "。這份解盤用的排法和目前顯示的盤不同。" : ""}</p>
  ${r.bad?.length ? `<p class="note"><b>有 ${r.bad.length} 處和盤面對不上：</b>${r.bad.map(esc).join("、")}。請以命盤為準，或重新生成。</p>` : ""}${r.ban ? `<p class="hint">已把 ${r.ban} 個不適當的用詞換成中性說法。</p>` : ""}${r.cut ? `<p class="hint">這份內容因長度被截斷。</p>` : ""}
  <div class="ai">${aiHtml(r.text)}</div><div class="btns"><button type="button" data-a="cpRead">複製全文</button></div><p class="hint">解盤由 AI 依盤面寫成，屬象徵性的文化參考，無法以科學驗證。醫療、投資、法律上的重大決定請找專業人士。</p>` : ""}`; };
const ask = async () => { const x0 = S.rec, id = x0.id, c = chartOf(x0), L = readLayers(c), text = prompt(x0), y = readYear(), key = keyOf(c.opt, x0.cur.ti), sch = SCHOOL[c.opt.school].name + (x0.in.unk ? `（假設${TI[x0.cur.ti].split(" ")[0]}）` : ""); S.busy = id; drawRead();
  const here = () => S.rec?.id === id, box = () => here() ? $("stream") : null; let last = ""; const b0 = box(); if (b0) { b0.hidden = false; b0.textContent = "解盤中…"; }
  try { const r = await sample(text, { cache: false, onText: ({ text: t }) => { last = t; const b = box(); if (b) { b.hidden = false; b.innerHTML = aiHtml(t); } } });
    if (!r.text.trim()) throw { code: "empty" };
    const [t, ban] = clean(r.text), rd = { id: Date.now().toString(36), at: Date.now(), key, sch, when: `${y} 年`, text: t, ban, bad: verify(t, c, L), cut: !!r.truncated };
    const x = here() ? S.rec : clone(store.rows.find(q => q.id === id) || x0); x.reads.push(rd); S.busy = ""; if (here()) { S.ri = -1; drawRead(); } await save(x); }
  catch (e) { S.busy = ""; if (!here()) return; drawRead(); const c0 = e?.code; $("aiMsg").className = "warn"; $("aiMsg").textContent = (c0 === "rate_limited" ? "目前用量已滿，稍後再試。" : c0 === "not_granted" ? "這次沒有允許使用 Claude，所以沒有解盤。" : "這次沒有解盤成功，可以再試一次。") + "命盤和先前的解盤都還在。"; if (last) { $("stream").hidden = false; $("stream").innerHTML = aiHtml(clean(last)[0]); $("aiMsg").textContent += "下面是中斷前的片段，沒有存進記錄。"; } } };

/* ── 三欄評論 ── */
const dr = () => (S.drafts[S.rec.id] ||= {});
const drawNotes = () => { const x = S.rec, d = dr(); $("notes").innerHTML = `
  <div class="fd"><label for="c1">我的評論</label><textarea id="c1" rows="4" maxlength="20000">${esc(d.c1 ?? x.c1)}</textarea><div class="btns"><button type="button" data-a="sv" data-k="c1">儲存評論</button></div></div>
  <div class="fd"><label for="vlog">驗證記錄</label><p class="hint">每次追加一則，會自動帶上日期，先前的不會被覆蓋。</p>${x.log.length ? `<ul class="vl">${x.log.map(l => `<li><time>${stamp(l.at)}</time>${esc(l.t)}</li>`).join("")}</ul>` : ""}<textarea id="vlog" rows="3" maxlength="5000" placeholder="發生了什麼、和盤面怎麼對照">${esc(d.vlog ?? "")}</textarea><div class="btns"><button type="button" data-a="addlog">追加一則</button></div></div>
  <div class="fd"><label for="src">書籍出處</label><textarea id="src" rows="3" maxlength="20000" placeholder="書名、頁碼、版本">${esc(d.src ?? x.src)}</textarea><div class="btns"><button type="button" data-a="sv" data-k="src">儲存出處</button></div></div>`; };

/* ── 記錄儲存 ── */
const KEY = "ziwei-records-v1", store = { mode: "wait", rows: [], col: null, err: "" };
const good = x => x && x.v === 1 && typeof x.id === "string" && /^[\w-]{1,60}$/.test(x.id) && x.in?.solar && x.in?.lunar && SCHOOL[x.cur?.opt?.school] && SIHUA[x.cur.opt.sihua] && x.res && Array.isArray(x.reads) && Array.isArray(x.log);
const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, writeLocal = r => localStorage.setItem(KEY, JSON.stringify(r));
let ready; const storeReady = new Promise(r => { ready = r; }), chain = {}, pend = {};
const upRow = c => { const i = store.rows.findIndex(r => r.id === c.id); if (i < 0) store.rows.push(c); else store.rows[i] = c; };
const save = x => { x.updated = Date.now(); const c = clone(x); pend[c.id] = (pend[c.id] || 0) + 1; S.fail = ""; drawSaved();
  const run = async () => { await storeReady; if (pend[c.id] > 1 && chain[c.id].last !== c) return true; if (new Blob([JSON.stringify(c)]).size > 245e3) throw { code: "big" }; if (store.mode === "cloud") await store.col.doc(c.id).set(c); else { const r = readLocal().filter(q => q.id !== c.id); r.push(c); writeLocal(r); } upRow(c); };
  const p = (chain[c.id]?.p || Promise.resolve()).catch(() => {}).then(run).then(() => true, e => { S.fail = c.id; S.failMsg = e?.code === "big" ? "這筆記錄太大，存不下新的內容。" : "沒有存成功。"; return false; }).finally(() => { pend[c.id]--; drawSaved(); drawLog(); });
  chain[c.id] = { p, last: c }; return p; };
const drawSaved = () => { const e = $("saved"), x = S.rec; if (!e || !x) return; e.innerHTML = S.fail === x.id ? `。<b class="warn">${S.failMsg}</b> <button type="button" class="plain" data-a="retry">再存一次</button>` : pend[x.id] ? "。儲存中…" : store.mode === "cloud" ? "。已存進你的帳號" : store.mode === "local" ? "。已存在這個瀏覽器" : ""; };
const drop = async id => { if (store.mode === "cloud") await store.col.doc(id).delete(); else writeLocal(readLocal().filter(r => r.id !== id)); store.rows = store.rows.filter(r => r.id !== id); };
const useLocal = () => { if (store.mode !== "wait") return; store.mode = "local"; store.rows = readLocal().filter(good); ready(); drawLog(); drawSaved(); };
const merge = () => { const x = S.rec; if (!x || pend[x.id] || S.busy === x.id) return; const r = store.rows.find(q => q.id === x.id); if (r && r.updated > x.updated) { S.rec = clone(r); const f = document.activeElement; if (!f || !f.closest("#notes")) draw(); } }; // 其他裝置改過就換成新的
const initStore = async () => { const use = window.claude?.use; if (!use) { useLocal(); return; }
  const lim = setTimeout(useLocal, 12000); use("sample").then(f => { sample = f; if (S.rec) drawRead(); }).catch(() => {});
  try { const [db, user] = await Promise.all([use("db"), use("user")]), id = db && user && await user.id(); clearTimeout(lim); if (!id || store.mode === "local") { useLocal(); return; }
    store.col = db.collection("data/users/" + id); const slow = setTimeout(() => { store.err = "還連不上你的帳號記錄，連上後會自動補存。"; drawLog(); }, 10000);
    store.col.onSnapshot(s => { if (s.metadata.fromCache && store.mode === "wait") { store.rows = s.docs.map(d => d.data()).filter(good); drawLog(); return; } clearTimeout(slow); store.err = ""; store.rows = s.docs.map(d => d.data()).filter(good); if (store.mode === "wait") { store.mode = "cloud"; ready(); drawSaved(); } merge(); drawLog(); }, () => { clearTimeout(slow); store.err = "帳號記錄目前讀不到，請重新開啟頁面。"; drawLog(); });
  } catch { clearTimeout(lim); useLocal(); } };

/* ── 記錄列表 ── */
const hay = x => { const c = chartOf(x); return [x.name, x.note, x.c1, x.src, ...x.log.map(l => stamp(l.at) + l.t), wester(x.in), `${x.in.solar.y}-${x.in.solar.m}-${x.in.solar.d}`, `${x.in.solar.y}年${x.in.solar.m}月${x.in.solar.d}日`, eastern(x.in), x.in.sex, SCHOOL[x.cur.opt.school].full, c ? c.juName + c.pal[c.ming].main.map(s => s[0]).join("") : "時辰不詳", ...x.reads.map(r => r.text)].join("\n").toLowerCase(); };
const drawLog = () => { const a = document.activeElement; if (a?.closest?.("#rows") && /TEXTAREA|INPUT/.test(a.tagName)) return;
  $("where").textContent = (store.mode === "cloud" ? "記錄存在你的 Claude 帳號裡，手機和電腦用同一個帳號開這一頁都看得到。" : store.mode === "local" ? "記錄只存在這個瀏覽器，不會跟到其他裝置，清除瀏覽資料會一起刪掉。" : "正在連到你的記錄…") + store.err;
  const q = $("find").value.trim().toLowerCase().split(/\s+/).filter(Boolean), rows = [...store.rows].sort((a, b) => b.created - a.created).filter(x => { const h = q.length ? hay(x) : ""; return q.every(w => h.includes(w)); });
  $("cnt").textContent = store.rows.length ? q.length ? `找到 ${rows.length} 筆，共 ${store.rows.length} 筆` : `共 ${rows.length} 筆` : "";
  const mv = store.mode === "cloud" ? readLocal().filter(x => good(x) && !store.rows.some(r => r.id === x.id)) : [];
  $("rows").innerHTML = (mv.length ? `<p>這個瀏覽器還有 ${mv.length} 筆記錄沒進帳號。<button type="button" class="plain" data-a="mv">搬進帳號</button></p>` : "") + (rows.map(x => { const c = chartOf(x), e = S.ed === x.id; return `<article class="rec" data-id="${x.id}"><h3>${esc(x.name || "未命名")}</h3><div class="two"><div><span>西曆</span>${wester(x.in)}</div><div><span>農曆</span>${eastern(x.in)}</div></div>
    <p>${x.in.sex}，${SCHOOL[x.cur.opt.school].name}，${c ? `${c.juName}，命宮${ZHI[c.ming]}${c.pal[c.ming].main.map(s => s[0]).join("") || "無主星"}${x.in.unk ? "（假設盤）" : ""}` : "時辰不詳"}${x.reads.length ? `，解盤 ${x.reads.length} 份` : ""}${x.log.length ? `，驗證 ${x.log.length} 則` : ""}</p>${x.note && !e ? `<p>備註：${esc(x.note)}</p>` : ""}
    ${e ? `<label for="en">名稱<input id="en" maxlength="40" value="${esc(x.name)}"></label><label for="et">備註<textarea id="et" rows="3" maxlength="5000">${esc(x.note)}</textarea></label><div class="btns"><button type="button" class="go" data-a="edok">儲存</button><button type="button" data-a="edno">取消</button></div>` : `<div class="btns"><button type="button" class="go" data-a="open">查看</button><button type="button" data-a="ed">改名、備註</button><button type="button" data-a="del">刪除</button></div>`}</article>`; }).join("") || `<p>${store.rows.length ? "沒有符合的記錄。" : store.mode === "wait" ? "" : "還沒有記錄。排盤後會自動存在這裡。"}</p>`); };

/* ── 說明 ── */
$("help").innerHTML = `<h2>這個工具怎麼排</h2><h3>安星與亮度</h3><ul><li>年以農曆正月初一為界，不用立春。命宮、身宮、五行局、紫微天府諸星依《紫微斗數全書》系的通行安法。</li><li>亮度採七級表（廟旺得利平不陷），和開源排盤庫 iztro、另一份「紫微斗數筆記」的表逐格相同。《全書》原文與部分現代表在少數宮位寫法不同。</li><li>大限由命宮起，依五行局數起運，陽男陰女順行、陰男陽女逆行，年齡一律是虛歲。</li><li>小限依年支三合起宮，男順女逆。小限四化取小限宮的宮干。</li><li>流年命宮在當年地支的宮。流月由流年斗君起正月，四化用農曆月的天干（五虎遁）。</li><li>流曜列在宮位詳情，不蓋在盤面上。</li></ul>
<h3>核對過什麼</h3><ul><li>命宮、身宮、五行局、主星、輔星、雜曜、亮度、四化、十二神、大小限與流年流月，逐盤和 iztro 比對；中州派再和另一套獨立的 fortel 比對。涵蓋每一個閏月、晚子時、五種五行局與男女。</li><li>農曆 1901 到 2100 年逐日比對：和 LunarCalendar 曆法資料只在 2089 年與 2097 年各有一個月差一天，其餘相同；和 ICU 內建中國曆有 417 天不同（約 0.6%），那些日子這裡和 LunarCalendar 一致。</li></ul>
<h3>會讓命盤改變、但沒有自動處理的事</h3><ul><li>夏令時間：偵測到時會提醒，不會自動加減。</li><li>真太陽時：沒有換算。時間接近時辰交界時，換算後可能變成另一個時辰。</li><li>出生地時區：以當地鐘面的日期和時間排盤。國外出生者的農曆日期直接用當地日期查，也有人主張先換成台灣或中原時間。</li><li>時辰不詳：命宮、身宮、五行局、主星位置都要靠時辰，所以只提供各時段的假設盤，不替你決定。</li></ul>
<h3>四派用的版本</h3>${Object.entries(DIFF).map(([k, [h, l]]) => `<h3>${SCHOOL[k].full}</h3><ul>${l.map(([t, v]) => `<li><span class="tag tg-${t}">${TG[t]}</span>${v}</li>`).join("")}</ul>`).join("")}
<h3>記錄與隱私</h3><ul><li>排盤會自動存成記錄，內含盤面，打開時不重新計算。存在哪裡，記錄頁最上方會寫明。</li><li>只有按「請 Claude 解盤」時才會送出資料：盤面、性別、出生年干支和要談的年份。名稱、生日、備註不送，但從盤面可以反推生辰。</li></ul>
<h3>怎麼看待結果</h3><p>紫微斗數是象徵性的文化框架，無法以科學方法驗證。醫療、投資、法律上的重大決定，請找專業人士。</p>`;

/* ── 事件 ── */
const tab = k => { S.tab = k; for (const x of ["cast", "log", "help"]) { $(x).hidden = x !== k; $("tab-" + x).setAttribute("aria-selected", x === k); } if (k === "log") drawLog(); };
for (const k of ["cast", "log", "help"]) $("tab-" + k).addEventListener("click", () => tab(k));
let tt; const toast = t => { $("toast").textContent = t; clearTimeout(tt); tt = setTimeout(() => { $("toast").textContent = ""; }, 3500); };
const copy = async t => { try { await navigator.clipboard.writeText(t); toast("已複製"); } catch { const a = document.createElement("textarea"); a.value = t; a.readOnly = true; a.rows = 8; const n = $("aiMsg"); n.after(a); a.select(); toast("無法自動複製，內容已選取，請手動複製。"); } };
const confirmDel = t => new Promise(r => { const d = $("dlg"); $("dlgText").textContent = t; d.returnValue = "no"; d.onclose = () => r(d.returnValue === "yes"); d.showModal(); $("dlgNo").focus(); });
const setOpt = o => { const x = S.rec; x.cur.opt = o; if (!ensure(x) && x.cur.ti >= 0) return; drawOpt(); drawUnk(); drawChart(); drawRead(); save(x); };
$("form").addEventListener("submit", e => { e.preventDefault(); submit(); }); $("form").addEventListener("input", live); $("form").addEventListener("change", live);
$("sum").addEventListener("click", e => { const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return; if (a === "retry") { save(S.rec); return; } const i = S.rec.in, n = S.rec.name; S.rec = null; draw(); $("msg").textContent = ""; setF(a === "edit" ? { ...i, h: i.unk ? "" : i.h, mi: i.unk ? "" : i.mi, name: n } : {}); $("fy").focus(); });
$("schools").addEventListener("click", e => { const s = e.target.closest("[data-s]")?.dataset.s; if (!s) return; const o = S.rec.cur.opt, d = ZW.optOf(o.school), ov = {}; for (const k of ["leap", "zi"]) if (o[k] !== d[k]) ov[k] = o[k]; setOpt(ZW.optOf(s, ov)); $("schools").querySelector(`[data-s=${s}]`).focus(); });
$("optBox").addEventListener("change", e => { const k = e.target.dataset.o; if (k) { setOpt({ ...S.rec.cur.opt, [k]: e.target.value }); $("o-" + k)?.focus(); } });
$("optBox").addEventListener("click", e => { if (e.target.dataset.a === "def") setOpt(ZW.optOf(S.rec.cur.opt.school)); });
$("unk").addEventListener("click", e => { const t = e.target.closest("[data-ti]"); if (!t) return; S.rec.cur.ti = +t.dataset.ti; ensure(S.rec); drawUnk(); drawChart(); drawRead(); save(S.rec); });
$("board").addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (!b) return; const p = +b.dataset.p; S.p = S.p === p ? -1 : p; drawChart(); $("board").querySelector(`[data-p="${p}"]`)?.focus({ preventScroll: true }); });
$("layers").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const c = chartOf(S.rec), d = b.dataset, T = nowLunar();
  if (d.a === "base") S.on = {}; if (d.a === "today") { S.year = T.y; S.on = { dx: 1, ln: 1 }; }
  if (d.dx) { const D = ZW.decades(c).find(q => q.z === +d.dx), same = ZW.decade(c, ZW.nominal(c, S.year)) === D.z; if (same && S.on.dx) S.on.dx = 0; else { S.on.dx = 1; if (!same) S.year = T.y >= D.year[0] && T.y <= D.year[1] ? T.y : D.year[0]; } }
  if (d.y) { if (S.on.ln && S.year === +d.y) S.on.ln = 0; else { S.year = +d.y; S.on.ln = 1; } } if (d.xx) S.on.xx = S.on.xx ? 0 : 1; if (d.mk) { if (S.on.ly && S.mk === d.mk) S.on.ly = 0; else { S.mk = d.mk; S.on.ly = 1; } }
  if (S.mk && !ZW.months(c, S.year).some(m => m.key === S.mk)) { S.mk = ""; S.on.ly = 0; }
  const sel = d.dx ? `[data-dx="${d.dx}"]` : d.y ? `[data-y="${d.y}"]` : d.mk ? `[data-mk="${d.mk}"]` : d.xx ? "[data-xx]" : `[data-a=${d.a}]`; drawChart(); if (S.busy !== S.rec.id) drawRead(); $("layers").querySelector(sel)?.focus({ preventScroll: true }); });
$("read").addEventListener("click", e => { const a = e.target.closest("[data-a]")?.dataset.a, x = S.rec; if (a === "ai" && sample && !S.busy) ask(); if (a === "cpPrompt") copy(prompt(x)); if (a === "cpRead") { const n = x.reads.length; copy(x.reads[S.ri < 0 || S.ri >= n ? n - 1 : S.ri].text); } });
$("read").addEventListener("change", e => { if (e.target.id === "rsel") { S.ri = +e.target.value; drawRead(); } });
$("notes").addEventListener("input", e => { dr()[e.target.id] = e.target.value; });
const saveField = async k => { const x = S.rec, v = $(k).value; if (v === x[k]) { delete dr()[k]; return true; } x[k] = v; const ok = await save(x); if (ok) delete S.drafts[x.id]?.[k]; return ok; };
$("notes").addEventListener("change", e => { if (e.target.id === "c1" || e.target.id === "src") saveField(e.target.id); });
$("notes").addEventListener("click", async e => { const b = e.target.closest("[data-a]"); if (!b) return; const x = S.rec;
  if (b.dataset.a === "sv") toast(await saveField(b.dataset.k) ? "已儲存" : "沒有存成功，請再試一次");
  if (b.dataset.a === "addlog") { const t = $("vlog").value.trim(); if (!t) { $("vlog").focus(); return; } x.log.push({ at: Date.now(), t }); delete dr().vlog; b.focus(); drawNotes(); toast(await save(x) ? "已追加一則" : "沒有存成功，請按上方「再存一次」"); } });
$("find").addEventListener("input", drawLog);
$("rows").addEventListener("click", async e => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
  if (a === "mv") { b.disabled = true; let n = 0; for (const x of readLocal().filter(good)) if (!store.rows.some(r => r.id === x.id)) try { await store.col.doc(x.id).set(x); n++; } catch { break; } toast(`搬了 ${n} 筆`); return; }
  const id = b.closest(".rec").dataset.id, x = clone(store.rows.find(r => r.id === id));
  if (a === "open") open(id); if (a === "ed") { S.ed = id; drawLog(); $("en").focus(); } if (a === "edno") { S.ed = ""; b.focus(); drawLog(); }
  if (a === "edok") { x.name = $("en").value.trim(); x.note = $("et").value.trim(); b.disabled = true; if (await save(x)) { S.ed = ""; if (S.rec?.id === id) { S.rec.name = x.name; S.rec.note = x.note; S.rec.updated = x.updated; draw(); } drawLog(); toast("已儲存"); } else { b.disabled = false; toast("沒有存成功，請再按一次"); } }
  if (a === "del" && await confirmDel(`要刪除「${x.name || "未命名"}」（${wester(x.in)}）嗎？命盤、解盤和三欄評論會一起刪掉，無法復原。`)) try { await drop(id); if (S.rec?.id === id) { S.rec = null; draw(); setF({}); } delete S.drafts[id]; drawLog(); toast("已刪除"); } catch { toast("沒有刪除成功，請再試一次"); } });

/* ── 重新載入時還原 ── */
const hot = window.claude?.hot; const state = () => ({ f: F(), id: S.rec?.id || "", tab: S.tab, year: S.year, mk: S.mk, on: S.on, p: S.p, drafts: S.drafts });
hot?.snapshot?.(state);
const boot = d => { d ||= {}; setF(d.f || {}); if (d.drafts) S.drafts = d.drafts; if (["log", "help"].includes(d.tab)) tab(d.tab); initStore(); if (d.id) storeReady.then(() => { const x = store.rows.find(r => r.id === d.id); if (x && !S.rec) { S.rec = clone(x); Object.assign(S, { year: d.year, mk: d.mk, on: d.on || {}, p: d.p ?? -1 }); draw(); } }); };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
