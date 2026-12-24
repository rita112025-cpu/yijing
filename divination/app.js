/* 畫面與紀錄。計算全部在 engine.js；這裡不含任何占卜公式。 */
"use strict";
{
const $ = id => document.getElementById(id), esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const pad = n => String(n).padStart(2, "0");
const SYS = {
  coin: { name: "金錢卦", sub: "六爻納甲。三枚銅錢由初爻往上擲六次，看用神。" },
  mei: { name: "梅花易數", sub: "用數字、農曆時間或隨機取上下卦，看體用。" },
  clock: { name: "時間取卦", sub: "只用當下的點、分、秒，24 小時制。" } };
const KINDS = { 妻財: "錢財、物品；男問感情的對象", 官鬼: "職務、官方、壓力；女問感情的對象", 父母: "文件、合約、學業、長輩、房屋", 兄弟: "同輩、同事、競爭者", 子孫: "晚輩、紓解、放鬆", 世爻: "自己", 應爻: "對方或外在環境" };
const OUT = { w: "待驗證", y: "應驗", p: "部分應驗", n: "未應驗" };
const ADV = {
  感情婚姻: ["可以主動表達、安排相處，把話說清楚會更順。", "先聽聽對方的想法，不急著要答案。", "先照顧好自己的步調，重要的話挑雙方都平靜時再談。"],
  工作: ["適合主動提出或爭取，條件用書面確認。", "先把職務內容、權責和時程問清楚，再做決定。", "先守住手上的事、留好紀錄，等條件明朗再動。"],
  身體健康: ["維持規律作息和原本的照護。", "多留意作息和負擔，有不舒服就去看醫師。", "先減少負擔、好好休息；有症狀請直接就醫，不要等卦象。"],
  財運運勢: ["可以穩步進行，仍先設好金額上限。", "有進有出，先顧好現金流。", "以守為主，非必要的支出、借貸和擔保先緩一緩。"],
  考試求學: ["照計畫推進，把擅長的部分拿穩。", "時間優先放在弱項和模擬練習。", "調整讀書方法或找人指導，先把基本分顧好。"],
  投資: ["卦象偏順不代表會賺，請回到實際資料和自己能承受的風險。", "訊號不一致，不適合據此加碼或減碼。", "卦象偏保守，仍請以實際資料判斷，不以占卜作買賣依據。"],
  家宅: ["適合整理、修繕或談定家中事務。", "先把家人的意見和預算對齊。", "先處理漏水、電線、門鎖這類實際的安全問題，大變動緩一緩。"],
  社會: ["整體偏向緩和，仍以可靠消息為準。", "消息分歧，先觀察、多方查證。", "變數較多，做好自己的準備，不轉傳未證實的消息。"],
  失物: ["卦象偏向找得到，先從最後使用的地方找起。", "可能被東西蓋住或移過位置，擴大範圍再找一次。", "先做掛失、補辦這類實際處理，同時再找。"],
  其他: ["可以往前走，先把第一步定清楚。", "先補上不確定的部分，再決定。", "先緩一緩，把準備做足再動。"] };

/* ── 狀態 ── */
const S = { tab: "cast", sys: "", cat: "", catText: "", sex: "", use: "", auto: true, t: null, dc: "zi", manual: null, ok: "", heads: [], faces: [], way: "", nums: ["", "", ""], rec: null, aiBusy: false, simp: false };
const nowTW = () => { const d = new Date(Date.now() + 288e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() }; };
const T = () => S.auto || !S.t ? nowTW() : S.t;
const tMs = t => Date.UTC(t.y, t.m - 1, t.d, t.h, t.mi, t.s);
const tText = t => `${t.y}/${t.m}/${t.d} ${pad(t.h)}:${pad(t.mi)}:${pad(t.s)}`;
const inRange = t => t.y >= Yi.RANGE.from && t.y <= Yi.RANGE.to;
const pillars = t => { const c = Yi.calendar(t, S.dc); return S.manual ? { month: S.manual.month, day: S.manual.day, kong: Yi.xunkong(S.manual.day[0], S.manual.day[1]), manual: true, c } : { month: c.month, day: c.day, kong: c.kong, c }; };
const rnd = n => { const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
let speech = x => x;

/* ── 小元件 ── */
const bars = (bits, mv = []) => `<div class="bars" role="img" aria-label="${bits ? "由上往下：" + [...bits].reverse().map(b => b === "1" ? "陽" : "陰").join("") : "尚未起卦"}">${[5, 4, 3, 2, 1, 0].map(i => `<i class="${bits[i] === undefined ? "e" : bits[i] === "1" ? "y" : "n"}${mv.includes(i) ? " m" : ""}"></i>`).join("")}</div>`;
const one = (yang, mv) => `<div class="bars"><i class="${yang ? "y" : "n"}${mv ? " m" : ""}"></i></div>`;
const radio = (name, val, cur, body) => `<label><input type="radio" name="${name}" id="${name}-${val}" value="${val}"${cur === val ? " checked" : ""}>${body}</label>`;

/* ── 起卦表單 ── */
const drawSys = () => { $("sysBox").innerHTML = Object.entries(SYS).map(([k, v]) => radio("sys", k, S.sys, `<b>${v.name}</b><span>${v.sub}</span>`)).join(""); };
const drawCat = () => { $("catBox").innerHTML = Object.keys(Yi.CAT).map(k => radio("cat", k, S.cat, k)).join(""); drawCatMore(); };
const drawCatMore = () => {
  let h = ""; const coin = S.sys === "coin";
  if (S.cat === "其他") h += `<label for="catText">類別名稱</label><input id="catText" maxlength="30" value="${esc(S.catText)}">`;
  if (coin && S.cat === "感情婚姻") h += `<p class="hint">金錢卦的用神依問卦人而定：男取妻財，女取官鬼。</p><div class="chips">${radio("sex", "男", S.sex, "問卦人：男")}${radio("sex", "女", S.sex, "問卦人：女")}</div>`;
  if (coin && (S.cat === "社會" || S.cat === "其他")) h += `<label for="useSel">這一類沒有固定用神，請你選一個</label><select id="useSel"><option value="">請選擇</option>${Object.entries(KINDS).map(([k, v]) => `<option value="${k}"${S.use === k ? " selected" : ""}>${k}：${v}</option>`).join("")}</select>`;
  $("catMore").innerHTML = h;
};
const GZ = Array.from({ length: 60 }, (_, i) => Yi.GAN[i % 10] + Yi.ZHI[i % 12]);
const drawTime = () => {
  const t = T();
  $("timeBox").innerHTML = `<div class="chips">${radio("auto", "1", S.auto ? "1" : "0", "用按下起卦的當下")}${radio("auto", "0", S.auto ? "1" : "0", "自己指定時間")}</div>
  ${S.auto ? "" : `<div class="three"><label>日期<input type="date" id="tD" min="1980-01-01" max="2080-12-31" value="${t.y}-${pad(t.m)}-${pad(t.d)}"></label><label>時間（24 小時制）<input type="time" id="tT" value="${pad(t.h)}:${pad(t.mi)}"></label><label>秒<input type="number" id="tS" min="0" max="59" inputmode="numeric" value="${t.s}"></label></div>`}
  <div class="cal" id="cal"></div>`;
  drawCal();
};
let calKey = "";
const drawCal = force => {
  const t = T(), box = $("cal"); if (!box) return;
  if (!inRange(t)) { box.innerHTML = `<p class="warn">曆法資料涵蓋 1980 到 2080 年，請換一個日期。</p>`; calKey = ""; return; }
  const p = pillars(t), c = p.c, key = [S.sys, p.month, p.day, S.dc, S.ok, !!S.manual, c.jie.near, c.lunar.text, c.hourZhi, t.h >= 23].join();
  if (!force && key === calKey && $("clk")) { $("clk").textContent = tText(t); return; }
  calKey = key;
  const other = Yi.calendar(t, S.dc === "zi" ? "mid" : "zi"), coin = S.sys === "coin", open = $("adj")?.open;
  box.innerHTML = `<dl><dt>台灣時間</dt><dd id="clk">${tText(t)}</dd>
    ${S.sys === "clock" ? "" : `<dt>農曆</dt><dd>${c.lunar.text} ${c.hourZhi}時</dd>`}
    <dt>月建</dt><dd>${p.month}月${coin || S.sys === "" ? "" : `（取${p.month[1]}看旺衰）`}</dd>
    ${coin ? `<dt>日干支</dt><dd>${p.day}日</dd><dt>旬空</dt><dd>${p.kong.join("、")}</dd>` : ""}</dl>
    ${c.jie.near ? `<p class="warn">離交節很近：${c.jie.name} ${Yi.fmtMs(c.jie.at, true)}，${c.jie.nextName} ${Yi.fmtMs(c.jie.nextAt, true)}。月建以交節時刻為界，請再確認。</p>` : ""}
    ${t.h >= 23 && S.sys !== "clock" ? `<p class="warn">現在是 23 點之後。${S.dc === "zi" ? "目前算隔天" : "目前算當天"}（${p.day}日）；另一種算法是${other.day}日。</p>` : ""}
    ${coin ? `<label class="chk"><input type="checkbox" id="okCal"${S.ok === p.month + p.day ? " checked" : ""}>月建${p.month}、日干支${p.day}，我確認</label>` : ""}
    <details id="adj"${open ? " open" : ""}><summary>換日與手動調整</summary>
      <div class="chips">${radio("dc", "zi", S.dc, "23:00 換日")}${radio("dc", "mid", S.dc, "24:00 換日")}</div>
      ${coin ? `<div class="two"><label>月建<select id="mM"><option value="">自動</option>${GZ.map(g => `<option${S.manual?.month === g ? " selected" : ""}>${g}</option>`).join("")}</select></label><label>日干支<select id="mD"><option value="">自動</option>${GZ.map(g => `<option${S.manual?.day === g ? " selected" : ""}>${g}</option>`).join("")}</select></label></div><p class="hint">你手邊的萬年曆不同時，可以在這裡改；卦上會註明是手動。</p>` : ""}</details>`;
};
const drawCast = () => {
  let h = "";
  if (!S.sys) h = `<p class="hint">先在上面選一套系統。三套各算各的，不會混用。</p>`;
  if (S.sys === "coin") {
    const n = S.heads.length;
    h = `<p class="hint">正面數決定陰陽：三正＝老陽（動）、兩正一反＝少陰、一正兩反＝少陽、三反＝老陰（動）。這是你指定的定法，也有流派相反。自己擲的話，哪一面算正由你決定，六次要一致。</p>
    <div class="coins">${[5, 4, 3, 2, 1, 0].filter(i => i < n).map(i => { const c = Yi.COIN[S.heads[i]], f = S.faces[i]; return `<div class="thr"><b>${Yi.YAO[i]}</b><span class="c3">${f.map(x => `<em class="${x ? "" : "b"}">${x ? "正" : "反"}</em>`).join("")}</span><div>${one(c.yang, c.move)}<small>${c.face}，${c.name}${c.move ? "，動" : ""}</small></div></div>`; }).join("")}</div>
    ${n < 6 ? `<p><b>${n ? "接著擲" : "從"}${Yi.YAO[n]}${n ? "" : "開始"}</b></p>
      <div class="btns"><button type="button" class="go" data-a="throw">代擲${Yi.YAO[n]}</button><button type="button" data-a="throwAll">${n ? "代擲其餘的爻" : "一次代擲六爻"}</button></div>
      <p class="hint">自己擲：選${Yi.YAO[n]}的結果</p><div class="pick">${[3, 2, 1, 0].map(k => `<button type="button" data-a="face" data-k="${k}">${Yi.COIN[k].face}<small>${Yi.COIN[k].name}</small></button>`).join("")}</div>`
      : `<div class="btns"><button type="submit" class="go">裝卦解讀</button></div>`}
    ${n ? `<div class="btns"><button type="button" data-a="undo">退回上一爻</button><button type="button" data-a="clear">重新擲</button></div>` : ""}`;
  }
  if (S.sys === "mei") {
    h = `<div class="chips">${[["3", "三個數字"], ["2", "兩個數字"], ["t", "農曆時間"], ["r", "隨機"]].map(([k, v]) => radio("way", k, S.way, v)).join("")}</div>`;
    if (S.way === "3" || S.way === "2") h += `<div class="three">${(S.way === "3" ? ["第一數（上卦）", "第二數（下卦）", "第三數（動爻）"] : ["第一數（上卦）", "第二數（下卦）"]).map((l, i) => `<label>${l}<input type="number" min="0" step="1" inputmode="numeric" id="n${i}" value="${esc(S.nums[i])}"></label>`).join("")}</div>${S.way === "2" ? `<p class="hint">動爻取兩數的和。</p>` : ""}`;
    if (S.way === "t") h += `<p class="hint">年支數＋農曆月＋農曆日為上卦，再加時辰數為下卦，總數取動爻。閏月用原月份的數字。</p>`;
    if (S.way) h += `<div class="btns"><button type="submit" class="go">起卦</button></div>`;
  }
  if (S.sys === "clock") h = `<p class="hint">點數取上卦、分數取下卦，點＋分＋秒取變爻。不用農曆，和梅花的時間起卦是兩回事。</p><div class="btns"><button type="submit" class="go">${S.auto ? "以此刻起卦" : "以指定時間起卦"}</button></div>`;
  $("castBox").innerHTML = h; hero();
};
const hero = () => {
  const x = S.rec && S.rec.sys === S.sys && !(S.sys === "coin" && S.heads.length < 6) ? run(S.rec).r : null, live = S.sys === "coin" ? S.heads.map(k => Yi.COIN[k].yang).join("") : "";
  $("heroHex").innerHTML = x ? bars(x.bits, x.moving) : bars(live, S.sys === "coin" ? S.heads.flatMap((k, i) => k % 3 ? [] : [i]) : []);
  $("heroText").textContent = x ? `${SYS[S.sys].name}：${Yi.hex(x.bits).full}${x.bian ? "，變" + Yi.hex(x.bian).full : "，六爻皆靜"}` : S.sys ? `${SYS[S.sys].name}${live ? `，已擲 ${live.length} 爻` : ""}` : "選一套系統，問一件事。";
};
const drawPray = () => {
  const g = $("pGod").value.trim(), n = $("pName").value.trim(), b = $("pBirth").value.trim(), w = $("pHome").value.trim(), q = $("q").value.trim();
  const miss = [[g, "神明"], [n, "姓名"], [q, "想問的事"]].filter(x => !x[0]).map(x => x[1]);
  $("prayOut").innerHTML = miss.length ? `<p class="hint">還缺：${miss.join("、")}。生辰和現居地可以不填。</p>` : `<div class="ai" id="prayText"></div><button type="button" class="plain" data-a="copyPray">複製拜請文</button> <span role="status"></span>`;
  if (!miss.length) $("prayText").textContent = `拜請${g}在上。\n信眾${n}${b ? `，生於${b}` : ""}${w ? `，現居${w}` : ""}，今日誠心請示：\n${q}\n懇請慈悲指引，藉${S.sys ? SYS[S.sys].name : "易卦"}賜示。\n信眾${n}叩謝。`;
};

/* ── 由一筆紀錄重算完整結果：畫面、提示詞、紀錄重開都走這裡 ── */
const run = rec => {
  const now = tMs(rec.t), J = Yi.calendar(rec.t, rec.dc).jdn, mz = rec.month[1];
  let r, read;
  if (rec.sys === "coin") { r = Yi.castCoins(rec.nums, mz, rec.day); read = Yi.readCoins(r, rec.use, rec.cat, now, J, rec.chosen); }
  else {
    r = rec.sys === "clock" ? Yi.castClock(...rec.nums) : rec.way === "t" ? Yi.castMeihuaTime({ lunar: { yearZhi: Yi.ZHI[rec.nums[0] - 1], m: rec.nums[1], d: rec.nums[2] }, hourZhi: Yi.ZHI[rec.nums[3] - 1], hourNum: rec.nums[3] }) : rec.way === "r" ? Yi.castMeihuaRandom(...rec.nums) : Yi.castMeihuaNum(rec.nums);
    read = Yi.readTiYong(r, mz, now);
  }
  return { r, read };
};
const submit = () => {
  const t = T(), miss = []; let nums, way = S.way;
  if (!S.sys) miss.push("選一套系統");
  if (!S.cat) miss.push("選問事類別");
  if (S.cat === "其他" && !S.catText.trim()) miss.push("填類別名稱");
  if (!$("q").value.trim()) miss.push("寫下想問的事");
  if (!inRange(t) || Object.values(t).some(Number.isNaN)) miss.push("改成 1980 到 2080 年之間的時間");
  const use = S.sys === "coin" && S.cat ? Yi.useOf(S.cat, S.sex, S.use) : null;
  if (S.sys === "coin" && S.cat && !use) miss.push(S.cat === "感情婚姻" ? "選問卦人是男或女" : "選用神");
  const p = inRange(t) ? pillars(t) : null;
  if (S.sys === "coin") { if (S.heads.length < 6) miss.push("擲滿六爻"); if (p && S.ok !== p.month + p.day) miss.push("確認月建和日干支"); nums = [...S.heads]; way = "c"; }
  if (S.sys === "clock") { nums = [t.h, t.mi, t.s]; way = "hms"; }
  if (S.sys === "mei") {
    if (!S.way) miss.push("選梅花的起卦方式");
    if (S.way === "2" || S.way === "3") { nums = S.nums.slice(0, +S.way).map(x => String(x).trim()); if (nums.some(x => !/^\d{1,12}$/.test(x))) miss.push(`填滿 ${S.way} 個數字（0 或正整數）`); else nums = nums.map(Number); }
    if (S.way === "t" && p) { const c = p.c; nums = [Yi.ZHI.indexOf(c.lunar.yearZhi) + 1, c.lunar.m, c.lunar.d, c.hourNum]; }
    if (S.way === "r") nums = [rnd(8) + 1, rnd(8) + 1, rnd(6) + 1];
  }
  $("msg").textContent = miss.length ? "還要" + miss.join("、") + "。" : ""; if (miss.length) return;
  S.rec = { v: 1, id: Date.now().toString(36) + rnd(1e6).toString(36), sys: S.sys, way, nums, cat: S.cat, catText: S.cat === "其他" ? S.catText.trim() : "", sex: use && S.cat === "感情婚姻" ? S.sex : "", use, q: $("q").value.trim(), t, dc: S.dc, month: p.month, day: p.day, manual: !!p.manual && S.sys === "coin", lunar: p.c.lunar.text + p.c.hourZhi + "時", chosen: {}, ai: "", out: { s: "w", note: "" } };
  drawResult(); hero(); $("result").focus({ preventScroll: true }); $("result").scrollIntoView({ block: "start" });
};

/* ── 結果 ── */
const catName = x => x.cat === "其他" ? x.catText : x.cat;
const sign = w => (w > 0 ? "＋" : w < 0 ? "－" : "") + Math.abs(w);
const facts = f => `<ul class="f">${f.map(x => `<li><b class="${x.w > 0 ? "up" : x.w < 0 ? "dn" : ""}">${sign(x.w)}</b><span>${x.part ? `<b>${x.part}</b> ` : ""}${esc(x.t)}</span></li>`).join("")}</ul>`;
const VI = v => v === "偏順" ? 0 : v === "拉鋸" ? 1 : 2;
const when = read => [...read.timing.list].sort((a, b) => a.at - b.at)[0]?.month || read.timing.months[0] || "";
const concl = (x, read) => {
  const i = VI(read.verdict), w = when(read), head = ["整體偏順，可以往前走", "有助力也有阻力，先補弱點再決定", "眼前阻力較多，先把準備做足再動"][i];
  return `${head}${w ? `；較值得留意的時段是${w}（推估）` : ""}。`;
};
const tops = read => { const f = (read.res ? read.res.flatMap(u => u.factors.map(x => ({ ...x, inv: u.use === "官鬼" && read.res.length > 1 }))) : read.factors), up = f.filter(x => !x.inv && x.w > 0).sort((a, b) => b.w - a.w)[0], dn = f.filter(x => !x.inv && x.w < 0).sort((a, b) => a.w - b.w)[0]; return { up, dn }; };
const lineTxt = l => `${l.kin}${l.gan}${l.zhi}${l.wx}`;
const flags = l => [l.kong && "旬空", l.po && "月破", l.onMonth && "臨月建", l.onDay && "臨日", l.chongType].filter(Boolean);
const chart = (x, r, read) => {
  const used = Object.fromEntries(read.res.map(u => [u.l.i, u]));
  return `<div class="zhuang"><div class="zr hd"><span>六神</span><span>本卦（上爻在上）</span><span>${r.bian ? "變卦" : ""}</span></div>${[5, 4, 3, 2, 1, 0].map(i => { const l = r.lines[i], c = r.chg && r.chg[i], u = used[i];
    return `<div class="zr"><span>${l.god}</span><div>${one(l.yang, l.move)}<b>${u && !u.hidden ? `<span class="use">${lineTxt(l)}</span>` : lineTxt(l)}</b> ${l.shi ? '<span class="tag">世</span>' : ""}${l.ying ? '<span class="tag">應</span>' : ""}${l.move ? `<span class="tag m">${l.yang ? "○" : "×"} 動</span>` : ""}${flags(l).map(f => `<span class="tag">${f}</span>`).join("")}<small>${Yi.YAO[i]}，月令${l.season}</small>${l.fu ? `<small>${u && u.hidden ? `<span class="use">伏 ${lineTxt(l.fu)}</span>` : `伏 ${lineTxt(l.fu)}`} ${flags(l.fu).join("、")}</small>` : ""}</div>
    <div>${c ? `${one(+r.bian[i], 0)}<b>${lineTxt(c)}</b>${l.move ? `<small>${l.change.join("、") || "無特殊變化"}</small>` : ""}` : ""}</div></div>`; }).join("")}</div>`;
};
const classic = r => {
  const b = Yi.hex(r.bits), v = r.bian && Yi.hex(r.bian), mv = r.moving;
  return `<div class="txt"><p>${b.name}：${b.gua}</p>${mv.map(i => `<p>${b.yao[i]}</p>`).join("")}${mv.length === 6 && b.yong ? `<p>${b.yong}</p>` : ""}${v ? `<p>變卦 ${v.name}：${v.gua}</p>` : ""}<small>《周易》卦辭與動爻爻辭原文，依 Kanripo KR1a0001 本。少數用字和通行本不同，例如「苞」通行本多作「包」。</small></div>`;
};
const body = x => {
  const { r, read } = run(x), b = Yi.hex(r.bits), v = r.bian && Yi.hex(r.bian), hu = r.hu && Yi.hex(r.hu), i = VI(read.verdict), tp = tops(read), coin = x.sys === "coin", tm = read.timing;
  const calc = coin ? [["方法", "金錢卦，六爻由初爻往上"], ["曆法", `月建${x.month}、日干支${x.day}，旬空${r.kong.join("")}${x.manual ? "（手動指定）" : ""}`], ...x.nums.map((k, n) => [Yi.YAO[n], `${Yi.COIN[k].face} → ${Yi.COIN[k].name}${Yi.COIN[k].move ? "，動" : ""}`])]
    : [["方法", `${SYS[x.sys].name}，${r.way}`], ...r.steps, ["月令", `${x.month}月，取${x.month[1]}看旺衰`]];
  return `<div class="res"><h3>1. 起卦方式與計算過程</h3><ol class="calc"><li><b>所問</b><span>${esc(catName(x))}：${esc(x.q)}</span></li><li><b>時間</b><span>${tText(x.t)}${x.sys === "clock" ? "" : `，${x.lunar}`}</span></li>${calc.map(([a, c]) => `<li><b>${a}</b><span>${c}</span></li>`).join("")}</ol></div>
  <div class="res"><h3>2. 本卦與變卦</h3><div class="gua"><div>${bars(r.bits, r.moving)}<b class="nm">${b.full}</b><span>本卦${coin ? `，${r.palace.tri}宮${r.palace.gen}` : ""}</span></div>${hu ? `<div>${bars(r.hu)}<b class="nm">${hu.full}</b><span>互卦</span></div>` : ""}${v ? `<div>${bars(r.bian)}<b class="nm">${v.full}</b><span>變卦</span></div>` : ""}</div>${coin ? chart(x, r, read) : ""}${classic(r)}</div>
  <div class="res"><h3>3. ${coin ? "用神分析" : "體用分析"}</h3>${coin ? read.res.map(u => `<p><b>用神 ${u.use}：${Yi.YAO[u.l.i]}${lineTxt(u.l)}${u.hidden ? "（伏神）" : ""}</b></p>${u.all.length > 1 ? `<div class="chips">${u.all.map(n => radio("ch-" + u.use, String(n), String(u.l.i), `取${Yi.YAO[n]}`)).join("")}</div>` : ""}${facts(u.factors)}`).join("") : `<p><b>體為${read.tiPos}${read.ti}，代表你；用為${read.yong}，代表這件事。</b></p>${facts(read.factors)}`}
    ${read.notes.map(n => `<p>${n}</p>`).join("")}<p class="hint">加減分是這個程式自己訂的整理方式，用來把理由排開，不是古籍原有的分數，也不是機率。</p></div>
  <div class="res"><h3>4. 吉凶判斷與建議</h3><p class="ver nm">${read.verdict}</p><p>${tp.up ? `有利的是：${tp.up.part ? tp.up.part + "，" : ""}${tp.up.t}。` : "目前沒有明顯的助力。"}${tp.dn ? `要留意的是：${tp.dn.part ? tp.dn.part + "，" : ""}${tp.dn.t}。` : ""}</p><p>${ADV[x.cat][i]}</p></div>
  <div class="res"><h3>5. 應期提示（推估）</h3><ul class="f" style="--w:0">${tm.list.map(y => `<li><b>${y.z}</b><span>${y.why}。最近的${y.z}日是 ${y.day}${y.month ? `；${y.month}` : ""}</span></li>`).join("")}${tm.months.map(m => `<li><b>月</b><span>${m}</span></li>`).join("")}</ul>${tm.monthWhy ? `<p>${tm.monthWhy}。</p>` : ""}${tm.num ? `<p>${tm.num}</p>` : ""}</div>
  <div class="res"><h3>6. 一句總結</h3><p class="one">${concl(x, read)}</p></div>`;
};
const PROMPT_RULE = `請用繁體中文，依下面已經算好的卦解讀。卦、爻、干支都已由程式算定並核對，請不要重新起卦或更改。
輸出：三、用神或體用分析；四、吉凶判斷與趨吉避凶建議（現代白話，不用恐嚇字眼）；五、應期提示（標明是推估）；六、一句總結。
規矩：只用這一套系統，不混用其他系統。引用古文時只能引用下面附的卦辭、爻辭，不要憑記憶補其他古籍原句。資料不足就直說。這是象徵性的文化參考；涉及醫療、投資、法律時提醒另尋專業意見。
用純文字，不要用 Markdown 符號，600 字以內。`;
const prompt = x => {
  const { r, read } = run(x), b = Yi.hex(r.bits), v = r.bian && Yi.hex(r.bian), L = [];
  L.push(`系統：${SYS[x.sys].name}`, `類別：${catName(x)}`, `所問：${x.q}`, `時間：${tText(x.t)}（台灣時間）`, `月建：${x.month}${x.sys === "coin" ? `，日干支：${x.day}，旬空：${r.kong.join("")}` : ""}`);
  L.push(`本卦：${b.full}；變卦：${v ? v.full : "無，六爻皆靜"}${r.hu ? `；互卦：${Yi.hex(r.hu).full}` : ""}`);
  if (x.sys === "coin") { if (x.sex) L.push(`問卦人：${x.sex}`); L.push(`${r.palace.tri}宮${r.palace.gen}卦${r.type ? "，" + r.type : ""}`, "由上爻到初爻：", ...[5, 4, 3, 2, 1, 0].map(i => { const l = r.lines[i]; return `${Yi.YAO[i]} ${l.god} ${lineTxt(l)} ${l.yang ? "陽" : "陰"}${l.shi ? " 世" : ""}${l.ying ? " 應" : ""} 月令${l.season}${flags(l).length ? " " + flags(l).join(" ") : ""}${l.move ? ` 動，化${lineTxt(l.to)}${l.change.length ? "（" + l.change.join("、") + "）" : ""}` : ""}${l.fu ? ` 伏${lineTxt(l.fu)}` : ""}`; }), `用神：${read.res.map(u => `${u.use}（${Yi.YAO[u.l.i]}${lineTxt(u.l)}${u.hidden ? "，伏神" : ""}）`).join("、")}`); }
  else L.push(...r.steps.map(s => s.join("：")), ...read.factors.map(f => `${f.part}：${f.t}`));
  L.push(`卦辭：${b.gua}`, ...r.moving.map(i => `動爻：${b.yao[i]}`)); if (v) L.push(`變卦卦辭：${v.gua}`);
  return `${PROMPT_RULE.replace("繁體中文", S.simp ? "簡體中文" : "繁體中文")}\n\n${L.join("\n")}`;
};
const REVIEW = x => `請用${S.simp ? "簡體" : "繁體"}中文，對照原卦檢討這次占卜的結果。純文字，300 字以內。先說結果和原本的判斷哪裡一致、哪裡不一致，再說原卦裡哪個線索當時可能看輕或看重了。不要為了讓卦看起來準而硬湊；看不出關聯就直說。\n\n${prompt(x).split("\n\n").slice(1).join("\n\n")}\n原本的判斷：${concl(x, run(x).read)}\n${x.ai ? "當時的解讀：" + x.ai.slice(0, 1500) + "\n" : ""}實際結果：${OUT[x.out.s]}。${x.out.note || "沒有補充說明"}`;
const drawResult = () => {
  const x = S.rec; if (!x) { $("result").innerHTML = ""; return; }
  $("result").innerHTML = body(x) + `<div class="res"><h3>請 Claude 細解</h3><p>上面是程式照規則整理的結果。想看更完整的白話解讀，可以把這一卦交給 Claude${sample ? "，所問的事和卦象會一起送出" : ""}。</p>
    <div class="btns">${sample ? `<button type="button" class="go" data-a="ai"${S.aiBusy ? " disabled" : ""}>${x.ai ? "重新解讀" : "請 Claude 解讀"}</button>` : ""}<button type="button" data-a="copy">複製給 AI 的內容</button><span role="status" id="cpMsg"></span></div>
    <div id="ai" class="ai" ${x.ai ? "" : "hidden"}></div></div>
    <div class="res"><h3>記下來，日後驗證</h3><p>按下儲存才會留下紀錄。事情有結果後，到「紀錄」標記有沒有應驗。</p><div class="btns"><button type="button" class="go" data-a="save"${saved(x.id) ? " disabled" : ""}>${saved(x.id) ? "已儲存" : "儲存這一卦"}</button><button type="button" data-a="again">問下一件事</button></div><p id="svMsg" role="status"></p></div>`;
  if (x.ai) $("ai").textContent = x.ai;
};

/* ── Claude（只在 Claude 頁面內可用；放到別的網站時自動只剩複製） ── */
let sample = null, downloads = null;
const ask = async (text, box) => {
  box.hidden = false; box.textContent = "解讀中…";
  try { const r = await sample([{ role: "user", content: text }], { onText: ({ text: t }) => { box.textContent = t; }, cache: false }); box.textContent = r.text; return r.text; }
  catch (e) { box.textContent = e && e.code === "rate_limited" ? "目前用量已滿，稍後再試，或改用「複製給 AI 的內容」。" : "這次沒有解讀成功。可以再試一次，或改用「複製給 AI 的內容」。"; return ""; }
};

/* ── 紀錄 ── */
const KEY = "yijing-records-v1", store = { mode: "wait", rows: [], col: null, err: "" };
const saved = id => store.rows.some(r => r.id === id);
const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const writeLocal = rows => localStorage.setItem(KEY, JSON.stringify(rows));
const good = x => x && x.v === 1 && typeof x.id === "string" && /^[\w-]{1,60}$/.test(x.id) && SYS[x.sys] && Yi.CAT[x.cat] && Array.isArray(x.nums) && x.t && (() => { try { run(x); return true; } catch { return false; } })();
const put = async x => { const c = JSON.parse(JSON.stringify(x)); if (store.mode === "cloud") await store.col.doc(c.id).set(c); else { const rows = readLocal().filter(r => r.id !== c.id); rows.push(c); writeLocal(rows); store.rows = rows; } };
const drop = async id => { if (store.mode === "cloud") await store.col.doc(id).delete(); else { const rows = readLocal().filter(r => r.id !== id); writeLocal(rows); store.rows = rows; } };
let ready; const storeReady = new Promise(r => { ready = r; });
const useLocal = () => { if (store.mode !== "wait") return; store.mode = "local"; store.rows = readLocal().filter(good); ready(); drawLog(); };
const initStore = async () => {
  const use = window.claude?.use; if (!use) { useLocal(); return; }
  const lim = setTimeout(useLocal, 12000);
  use("sample").then(f => { sample = f; if (S.rec) drawResult(); }).catch(() => {});
  use("downloads").then(d => { downloads = d; $("saveFile").hidden = !d; }).catch(() => {});
  try {
    const [db, user] = await Promise.all([use("db"), use("user")]), id = db && user && await user.id();
    clearTimeout(lim); if (!id) { useLocal(); return; }
    store.col = db.collection("data/users/" + id);
    const slow = setTimeout(() => { store.err = "還連不上你的帳號紀錄，先等一下。"; drawLog(); }, 10000);
    store.col.onSnapshot(s => { if (!s.metadata.fromCache) { clearTimeout(slow); store.err = ""; } store.rows = s.docs.map(d => d.data()).filter(good); if (store.mode !== "cloud") { store.mode = "cloud"; ready(); if (S.rec) drawResult(); } drawLog(); },
      () => { clearTimeout(slow); store.err = "帳號紀錄目前讀不到，重新開啟頁面再試。"; if (store.mode === "wait") useLocal(); drawLog(); });
  } catch { clearTimeout(lim); useLocal(); }
};
let openId = "";
const drawLog = () => {
  const a = document.activeElement; if (a && a.closest && a.closest("#rows") && a.tagName === "TEXTAREA") return; // 正在寫備註時不重畫
  const moved = store.mode === "cloud" ? readLocal().filter(x => good(x) && !saved(x.id)) : [];
  $("where").textContent = store.mode === "cloud" ? "紀錄存在你的 Claude 帳號裡，手機和電腦開同一頁都看得到，只有你看得到。" : store.mode === "local" ? "紀錄只存在這個瀏覽器，不會跟到其他裝置。清除瀏覽資料會一起刪掉，請用下方備份。" : "正在連到你的紀錄…";
  if (store.err) $("where").textContent += " " + store.err;
  const q = $("find").value.trim(), f = $("flt").value, name = x => Yi.hex(run(x).r.bits).full;
  const rows = [...store.rows].sort((a, b) => tMs(b.t) - tMs(a.t) || (a.id < b.id ? 1 : -1)).filter(x => (!f || x.out.s === f) && (!q || (x.q + catName(x) + name(x) + (x.out.note || "")).includes(q)));
  $("rows").innerHTML = (moved.length ? `<p>這個瀏覽器還有 ${moved.length} 筆舊紀錄。<button type="button" class="plain" data-a="moveUp">搬進帳號</button></p>` : "") + (rows.map(x => { const { r, read } = run(x), b = Yi.hex(r.bits), open = openId === x.id;
    return `<article class="rec" data-id="${x.id}"><div class="hd">${bars(r.bits, r.moving)}<div><h3>${esc(x.q)}</h3><p class="hint">${tText(x.t).slice(0, -3)}，${SYS[x.sys].name}，${esc(catName(x))}</p><p>${b.full}${r.bian ? "變" + Yi.hex(r.bian).full : ""}，${read.verdict}，<b>${OUT[x.out.s]}</b></p></div></div>
    <div class="btns"><button type="button" data-a="open">${open ? "收合" : "查看與驗證"}</button></div>
    ${open ? `<div class="seg" role="group" aria-label="結果">${Object.entries(OUT).map(([k, v]) => `<button type="button" data-a="out" data-k="${k}" aria-pressed="${x.out.s === k}">${v}</button>`).join("")}</div><label for="nt">實際發生了什麼</label><textarea id="nt" rows="3" maxlength="1000">${esc(x.out.note)}</textarea>
      <div class="btns"><button type="button" class="go" data-a="note">存下結果</button>${x.out.s !== "w" ? (sample ? `<button type="button" data-a="review">請 Claude 對照檢討</button>` : "") + `<button type="button" data-a="copyRv">複製檢討內容</button>` : ""}<button type="button" data-a="del">刪除</button></div><p role="status" class="st"></p><div class="ai rv" ${x.review ? "" : "hidden"}>${esc(x.review || "")}</div>${body(x)}${x.ai ? `<div class="res"><h3>當時的 Claude 解讀</h3><div class="ai">${esc(x.ai)}</div></div>` : ""}` : ""}</article>`; }).join("") || `<p>${store.rows.length ? "沒有符合的紀錄。" : "還沒有紀錄。起卦後按「儲存這一卦」，就會出現在這裡。"}</p>`);
};

/* ── 說明 ── */
$("help").innerHTML = `<h2>這個工具怎麼算</h2>
<h3>金錢卦</h3><ul><li>三正＝老陽（動）、兩正一反＝少陰、一正兩反＝少陽、三反＝老陰（動），由初爻往上。</li><li>裝卦含八宮、世應、納甲干支、六親、六神、伏神、旬空、月破、日沖。</li><li>用神：財運、投資、失物取妻財；工作取官鬼；考試、家宅取父母；感情男取妻財、女取官鬼；健康看世爻與官鬼。社會和其他沒有固定用神，由你選。</li><li>旺衰用月令的旺相休囚死；土的墓絕採水土同宮。旺相的靜爻逢日沖算暗動，休囚的算日破。</li><li>三合局、神煞沒有納入。</li></ul>
<h3>梅花易數</h3><ul><li>乾1、兌2、離3、震4、巽5、坎6、艮7、坤8。除以 8 餘 0 作 8，除以 6 餘 0 作 6。</li><li>三個數字依序取上卦、下卦、動爻；兩個數字用總和取動爻。</li><li>農曆時間：年支數＋月＋日取上卦，再加時辰數取下卦，總數取動爻。農曆年從正月初一起算，閏月用原月份的數字。</li><li>沒有動爻的那一卦是體，有動爻的是用。</li></ul>
<h3>時間取卦</h3><ul><li>點數取上卦，分數取下卦，點＋分＋秒取變爻。24 小時制，不用農曆。</li><li>這一套只規定起卦公式，解卦在這裡採體用生剋。</li></ul>
<h3>曆法</h3><ul><li>一律用台灣時間。月建以節氣的交節時刻為界，不是農曆初一。</li><li>日干支預設 23:00 換日，可以改成 24:00。</li><li>涵蓋 1980 到 2080 年。</li></ul>
<h3>哪些是古籍，哪些不是</h3><ul><li>卦辭、爻辭是《周易》原文，取自 <a href="https://github.com/kanripo/KR1a0001">Kanripo 的《周易》KR1a0001</a>。</li><li>分析、建議、總結是這個程式依規則組成的白話，不是古籍文字。</li><li>「請 Claude 解讀」的內容由 AI 產生，每次可能不同，也可能出錯。</li></ul>
<h3>隱私</h3><ul><li>按下儲存才會留紀錄。紀錄頁會寫明存在哪裡。</li><li>只有你按「請 Claude 解讀」時，所問的事和卦象才會送給 Claude。</li></ul>`;

/* ── 簡體切換：只換顯示，不改存檔 ── */
const orig = new WeakMap(), conv = s => S.simp ? [...s].map(c => T2S[c] || c).join("") : s;
const walk = root => { if (root.nodeType === 3) root = root.parentNode; if (!root || root.closest?.("textarea")) return; const w = document.createTreeWalker(root, 4); let n; while (n = w.nextNode()) { if (n.parentNode.closest("script,style,textarea")) continue; if (S.simp) { const v = conv(n.data); if (v !== n.data) { orig.set(n, [n.data, v]); n.data = v; } } else { const o = orig.get(n); if (o && o[1] === n.data) n.data = o[0]; orig.delete(n); } } };
const mo = new MutationObserver(l => { if (S.simp) { for (const m of l) if (m.type === "characterData") walk(m.target); else m.addedNodes.forEach(walk); mo.takeRecords(); } });
mo.observe(document.body, { childList: true, subtree: true, characterData: true });
const setLang = v => { S.simp = v; walk(document.body); mo.takeRecords(); document.documentElement.lang = v ? "zh-Hans" : "zh-Hant"; $("lang").textContent = v ? "切换繁体" : "切換簡體"; $("find").placeholder = conv("搜尋問題或卦名"); };

/* ── 事件 ── */
const tab = k => { S.tab = k; for (const x of ["cast", "log", "help"]) { $(x).hidden = x !== k; $("tab-" + x).setAttribute("aria-selected", x === k); } if (k === "log") drawLog(); };
for (const k of ["cast", "log", "help"]) $("tab-" + k).addEventListener("click", () => tab(k));
const copy = async (text, el) => { try { await navigator.clipboard.writeText(text); el.textContent = "已複製"; } catch { el.innerHTML = `<textarea rows="6" readonly></textarea>`; const t = el.firstChild; t.value = text; t.select(); } };
const throwOne = () => { const f = [rnd(2), rnd(2), rnd(2)]; S.faces.push(f); S.heads.push(f[0] + f[1] + f[2]); };
const reset = () => { S.rec = null; $("result").innerHTML = ""; $("msg").textContent = ""; };
$("form").addEventListener("submit", e => { e.preventDefault(); submit(); });
$("form").addEventListener("change", e => {
  const { name, value, id } = e.target;
  if (name === "sys") { S.sys = value; S.heads = []; S.faces = []; reset(); drawCatMore(); drawCal(true); drawCast(); }
  if (name === "cat") { S.cat = value; S.use = ""; drawCatMore(); }
  if (name === "sex") S.sex = value; if (id === "useSel") S.use = value;
  if (name === "auto") { S.auto = value === "1"; if (!S.auto) S.t = nowTW(); drawTime(); drawCast(); }
  if (name === "dc") { S.dc = value; drawCal(true); }
  if (name === "way") { S.way = value; drawCast(); }
  if (id === "okCal") { const p = pillars(T()); S.ok = e.target.checked ? p.month + p.day : ""; }
  if (id === "mM" || id === "mD") { const c = Yi.calendar(T(), S.dc), m = $("mM").value, d = $("mD").value; S.manual = m || d ? { month: m || c.month, day: d || c.day } : null; S.ok = ""; drawCal(true); }
});
$("form").addEventListener("input", e => { const { id, value } = e.target; if (id === "catText") S.catText = value; if (/^n[012]$/.test(id)) S.nums[+id[1]] = value;
  if (id === "tD" || id === "tT" || id === "tS") { const [y, m, d] = $("tD").value.split("-").map(Number), [h, mi] = $("tT").value.split(":").map(Number), s = Math.min(59, Math.max(0, Math.floor(+$("tS").value || 0))); if (y && m && d && Number.isInteger(h) && Number.isInteger(mi)) { S.t = { y, m, d, h, mi, s }; drawCal(true); } }
  if (/^p[A-Z]|^q$/.test(id) && $("pray").open) drawPray(); });
$("pray").addEventListener("toggle", drawPray);
$("form").addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
  if (a === "copyPray") { copy(conv($("prayText").textContent), b.nextElementSibling); return; }
  if (S.rec) reset();
  if (a === "throw") throwOne(); if (a === "throwAll") while (S.heads.length < 6) throwOne();
  if (a === "face") { const k = +b.dataset.k; S.heads.push(k); S.faces.push([0, 1, 2].map(i => i < k ? 1 : 0)); }
  if (a === "undo") { S.heads.pop(); S.faces.pop(); } if (a === "clear") { S.heads = []; S.faces = []; }
  const old = b.dataset.k; drawCast(); (a === "face" && $("castBox").querySelector(`[data-k="${old}"]`) || $("castBox").querySelector(".go"))?.focus({ preventScroll: true }); });
$("result").addEventListener("change", e => { if (e.target.name.startsWith("ch-")) { S.rec.chosen[e.target.name.slice(3)] = +e.target.value; const y = scrollY; drawResult(); scrollTo(0, y); if (saved(S.rec.id)) put(S.rec).catch(() => {}); } });
$("result").addEventListener("click", async e => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, x = S.rec;
  if (a === "copy") copy(conv(prompt(x)), $("cpMsg"));
  if (a === "again") { reset(); S.heads = []; S.faces = []; S.nums = ["", "", ""]; S.ok = ""; $("q").value = ""; drawCal(true); drawCast(); scrollTo(0, 0); }
  if (a === "ai" && sample) { S.aiBusy = true; b.disabled = true; const t = await ask(prompt(x), $("ai")); S.aiBusy = false; if (t) { x.ai = t; if (saved(x.id)) put(x).catch(() => {}); } if (S.rec === x && t) drawResult(); else if (b.isConnected) b.disabled = false; }
  if (a === "save") { b.disabled = true; $("svMsg").textContent = store.mode === "wait" ? "正在連線…" : ""; await storeReady; try { await put(x); drawLog(); drawResult(); $("svMsg").textContent = store.mode === "cloud" ? "已存進你的帳號。" : "已存在這個瀏覽器。"; } catch { b.disabled = false; $("svMsg").textContent = "沒有存成功，請再按一次；或先複製內容留底。"; } } });
$("rows").addEventListener("click", async e => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
  if (a === "moveUp") { b.disabled = true; let n = 0; for (const x of readLocal().filter(good)) if (!saved(x.id)) try { await store.col.doc(x.id).set(x); n++; } catch { break; } $("ioMsg").textContent = `搬了 ${n} 筆。`; return; }
  const el = b.closest(".rec"), x0 = store.rows.find(r => r.id === el.dataset.id); if (!x0) return; const x = JSON.parse(JSON.stringify(x0)), st = el.querySelector(".st");
  if (a === "open") { openId = openId === x.id ? "" : x.id; drawLog(); return; }
  const note = el.querySelector("#nt"); if (note) x.out.note = note.value.trim();
  try {
    if (a === "out") { x.out.s = b.dataset.k; b.focus(); await put(x); drawLog(); }
    if (a === "note") { x.out.at = tText(nowTW()); b.focus(); await put(x); drawLog(); const s2 = $("rows").querySelector(`[data-id="${x.id}"] .st`); if (s2) s2.textContent = "已存下結果。"; }
    if (a === "del") { if (b.dataset.sure) { openId = ""; await drop(x.id); drawLog(); } else { b.dataset.sure = 1; b.textContent = "確定刪除？再按一次"; } }
    if (a === "copyRv") copy(conv(REVIEW(x)), st);
    if (a === "review" && sample) { b.disabled = true; const t = await ask(REVIEW(x), el.querySelector(".rv")); b.disabled = false; if (t) { x.review = t; await put(x); } }
  } catch { if (st) st.textContent = "沒有存成功，請再試一次。"; } });
$("rows").addEventListener("change", async e => { if (!e.target.name?.startsWith("ch-")) return; const id = e.target.closest(".rec").dataset.id, x = JSON.parse(JSON.stringify(store.rows.find(r => r.id === id))); x.chosen[e.target.name.slice(3)] = +e.target.value; try { await put(x); drawLog(); } catch {} });
$("find").addEventListener("input", drawLog); $("flt").addEventListener("change", drawLog);
const dump = () => JSON.stringify({ app: "yijing-divination", v: 1, records: store.rows });
$("exp").addEventListener("click", () => { $("ioText").value = dump(); $("ioText").select(); $("ioMsg").textContent = `共 ${store.rows.length} 筆，全選後複製。`; });
$("saveFile").addEventListener("click", async () => { try { await downloads.save({ filename: "yijing-records.json", data: dump() }); } catch { $("ioMsg").textContent = "沒有存成檔案。"; } });
$("imp").addEventListener("click", async () => { let d; try { d = JSON.parse($("ioText").value); } catch { $("ioMsg").textContent = "這段文字不是備份內容，沒有匯入。"; return; } const list = (d && d.records || []).filter(good), bad = (d && d.records || []).length - list.length; await storeReady; let n = 0; for (const x of list) if (!saved(x.id)) try { await put(x); n++; } catch { break; } $("ioMsg").textContent = `匯入 ${n} 筆${bad ? `，${bad} 筆格式不符沒有匯入` : ""}。`; drawLog(); });
$("lang").addEventListener("click", () => setLang(!S.simp));

/* ── 啟動 ── */
const boot = d => { if (d && d.S) { Object.assign(S, d.S, { aiBusy: false, simp: false }); $("q").value = d.q || ""; }
  drawSys(); drawCat(); drawTime(); drawCast(); if (S.rec) drawResult(); tab(S.tab); if (d && d.S && d.S.simp) setLang(true); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: JSON.parse(JSON.stringify(S)), q: $("q").value }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
if (!S.sys && !$("sysBox").innerHTML) boot();
setInterval(() => { if (S.auto && S.tab === "cast" && !document.hidden) drawCal(); }, 1000);
initStore();
}
