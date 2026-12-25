/* 八字命盤：畫面、記錄、解盤。計算全部在 engine.js。 */
"use strict";
{
const $ = id => document.getElementById(id), B = Bazi, HR = 36e5;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = x => JSON.parse(JSON.stringify(x));
const xi = c => B.WX.indexOf(B.WX.includes(c) ? c : B.wx(c)), X = (c, t = c) => `<span class="x x${xi(c)}">${t}</span>`, XG = s => s ? [...s].map(c => X(c)).join("") : "—";
const TABS = ["cast", "chart", "read", "log", "help"];
const S = { tab: "cast", mode: "solar", solar: ["", "", "", "", ""], lunar: ["", "", "", "", ""], leap: false, four: { y: "", m: "", d: "", h: "" }, pick: -1, noHour: false, sex: "", tz: "tw", zi: "23", view: "a", rec: null, sel: null, ver: -1, edit: "" };

/* ── 時區 ── */
const PLACE = [["tw", "台灣", "Asia/Taipei", 8], ["cn", "中國大陸", "Asia/Shanghai", 8], ["hk", "香港", "Asia/Hong_Kong", 8], ["mo", "澳門", "Asia/Macau", 8], ["sg", "新加坡", "Asia/Singapore", 8], ["my", "馬來西亞（吉隆坡）", "Asia/Kuala_Lumpur", 8], ["ph", "菲律賓", "Asia/Manila", 8], ["jp", "日本", "Asia/Tokyo", 9], ["kr", "韓國", "Asia/Seoul", 9], ["vn", "越南（胡志明市）", "Asia/Ho_Chi_Minh", 7], ["th", "泰國", "Asia/Bangkok", 7], ["id", "印尼（雅加達）", "Asia/Jakarta", 7], ["in", "印度", "Asia/Kolkata", 5.5], ["au", "澳洲東部（雪梨）", "Australia/Sydney", 10], ["nz", "紐西蘭", "Pacific/Auckland", 12], ["uk", "英國", "Europe/London", 0], ["fr", "法國", "Europe/Paris", 1], ["de", "德國", "Europe/Berlin", 1], ["ne", "美國東部（紐約）", "America/New_York", -5], ["nc", "美國中部（芝加哥）", "America/Chicago", -6], ["nm", "美國山區（丹佛）", "America/Denver", -7], ["nw", "美國西部（洛杉磯）", "America/Los_Angeles", -8], ["to", "加拿大（多倫多）", "America/Toronto", -5], ["va", "加拿大（溫哥華）", "America/Vancouver", -8], ["br", "巴西（聖保羅）", "America/Sao_Paulo", -3]];
const OFFS = [-12, -11, -10, -9.5, -9, -8, -7, -6, -5, -4, -3.5, -3, -2, -1, 0, 1, 2, 3, 3.5, 4, 4.5, 5, 5.5, 5.75, 6, 6.5, 7, 8, 9, 9.5, 10, 10.5, 11, 12, 13, 14];
const utcName = o => `UTC${o < 0 ? "−" : "+"}${Math.floor(Math.abs(o))}${o % 1 ? ":" + String(Math.abs(o) % 1 * 60).padStart(2, "0") : ""}`;
const place = k => { const p = PLACE.find(x => x[0] === k); return p ? { name: p[1], zone: p[2], off: p[3] } : { name: "", zone: "", off: +k.slice(1) }; };
$("tz").innerHTML = `<optgroup label="地區">${PLACE.map(p => `<option value="${p[0]}">${p[1]} ${utcName(p[3])}</option>`).join("")}</optgroup><optgroup label="只指定時差">${OFFS.map(o => `<option value="u${o}">${utcName(o)}</option>`).join("")}</optgroup>`;
/** 該地區在這個時刻，時區資料庫記載的實際時差（小時）；查不到回傳 null */
const realOff = (zone, utc) => { try { const p = {}; for (const x of new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(utc)) p[x.type] = +x.value; return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - utc) / 6e4) / 60; } catch { return null; } };
const dstOf = (wall, k) => { const p = place(k); if (!p.zone) return null; const r = realOff(p.zone, wall - p.off * HR); return r == null || Math.abs(r - p.off) < .2 ? null : { name: p.name, real: r, std: p.off, fix: wall - (r - p.off) * HR }; };

/* ── 輸入 ── */
const num = s => { s = String(s).trim().replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)); return s === "" ? null : /^\d+$/.test(s) ? +s : NaN; };
const seg = (el, opts, val, key) => { el.innerHTML = opts.map(([v, t]) => `<button type="button" data-seg="${key}" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join(""); };
const FIELD = [["年", 4], ["月", 2], ["日", 2], ["時", 2], ["分", 2]];
const boxes = k => { const f = i => `<label><input id="${k}${i}" data-k="${k}" data-i="${i}" inputmode="numeric" maxlength="${FIELD[i][1]}" value="${esc(S[k][i])}" aria-label="${k === "lunar" && i < 3 ? "農曆" : ""}${FIELD[i][0]}"${i > 2 && S.noHour ? " disabled" : ""}>${FIELD[i][0]}</label>`;
  return `<div class="nums d">${f(0)}${f(1)}${f(2)}</div>${k === "lunar" ? `<label class="ck"><input type="checkbox" id="leap"${S.leap ? " checked" : ""}> 閏月</label>` : ""}<div class="nums t">${f(3)}${f(4)}</div><p class="live" id="live" aria-live="polite"></p>`; };
const drawMode = () => {
  seg($("modeSeg"), [["solar", "西曆"], ["lunar", "農曆"], ["four", "四柱"]], S.mode, "mode");
  $("modeBox").innerHTML = S.mode === "four" ? `<div class="four">${[["y", "年柱"], ["m", "月柱"], ["d", "日柱"], ["h", "時柱"]].map(([k, n]) => `<div><span class="lb">${n}</span>${[0, 1].map(i => { const c = (S.four[k] || "")[i]; return `<button type="button" id="f${k}${i}" data-four="${k}${i}" aria-haspopup="listbox" aria-label="${n}${i ? "地支" : "天干"}${c && c !== "_" ? "：" + c : ""}"${k === "h" && S.noHour ? " disabled" : ""}>${c && c !== "_" ? X(c) : `<span class="ph">${i ? "地支" : "天干"}</span>`}</button>`; }).join("")}</div>`).join("")}</div><div id="live" aria-live="polite"></div>` : boxes(S.mode);
  live();
};
const drawCommon = () => { seg($("sexSeg"), [["男", "男"], ["女", "女"]], S.sex, "sex"); seg($("ziSeg"), [["23", "23:00 換日"], ["0", "0:00 換日"]], S.zi, "zi"); $("tz").value = S.tz; $("noHour").checked = S.noHour; };
/** 讀目前輸入：{wall} 或 {err} 或 {}（還沒填完） */
const readDate = () => {
  const [y, m, d, h, mi] = S[S.mode].map(num), late = S[S.mode][0].length >= 4;
  if (y == null) return {}; if (!late) return Number.isNaN(y) ? { err: "年份請填數字" } : {};
  let s; if (S.mode === "solar") { const e = B.checkSolar(y, m, d); if (e) return { err: e }; if (m == null || d == null) return {}; s = { y, m, d }; }
  else { s = B.fromLunar(y, m, d, S.leap); if (s.err) return s; if (!s.y) return {}; }
  if (S.noHour) return { ...s, wall: B.wallOf(s.y, s.m, s.d, 12) };
  const e = B.checkClock(h, mi); if (e) return { ...s, err: e }; if (h == null || mi == null) return { ...s, part: 1 };
  return { ...s, wall: B.wallOf(s.y, s.m, s.d, h, mi) };
};
const fourOf = () => { const o = {}; for (const k of "ymdh") { const v = (S.four[k] || "").replace("_", ""); o[k] = k === "h" && S.noHour ? null : v; } return o; };
let cands = [];
const live = () => {
  const L = $("live"); $("msg").textContent = ""; $("dst").hidden = true;
  if (S.mode !== "four") {
    const r = readDate(); L.className = "live" + (r.err ? " err" : "");
    if (r.err) L.textContent = r.err; else if (!r.y) L.textContent = "";
    else if (S.mode === "lunar") L.textContent = `換算西曆：${r.y}年${r.m}月${r.d}日`; else { const l = B.toLunar(r.y, r.m, r.d); L.textContent = l ? `農曆：${B.lunarText(l)}` : ""; }
    if (r.y && !r.err) for (const i of [0]) $(S.mode + i).setCustomValidity("");
    const q = r.wall != null && !S.noHour ? dstOf(r.wall, S.tz) : null; $("dst").hidden = !q;
    if (q) $("dst").innerHTML = `<p>時區資料庫記載，${esc(q.name)}當時的鐘面時間是 ${utcName(q.real)}，可能是日光節約時間或舊制時區。本工具以 ${utcName(q.std)} 計算，沒有自動調整。</p><p>如果你填的是當時的鐘面時間，換成標準時間是 ${B.stamp(q.fix)}。</p><button type="button" class="btn sub" data-fix="${q.fix}">改用這個時間</button>`;
    return;
  }
  const f = fourOf(), er = B.checkFour(f, S.zi), full = ["y", "m", "d", ...(S.noHour ? [] : ["h"])].every(k => (f[k] || "").length === 2);
  cands = !er.length && full ? B.reverse(f, place(S.tz).off, S.zi) : []; if (S.pick >= cands.length) S.pick = -1;
  L.innerHTML = er.length ? er.map(e => `<p class="err">${esc(e)}</p>`).join("") : !full ? `<p class="hint">四柱選齊後，會列出符合的出生日期。</p>`
    : !cands.length ? `<p class="err">干支組合成立，但 ${B.RANGE.from} 到 ${B.RANGE.to} 年之間沒有符合的日期。</p>`
    : `<p class="hint">找到 ${cands.length} 個符合的出生日期，選一個再排盤。</p><div class="cand">${cands.map((c, i) => { const a = B.parts(c.from), l = B.toLunar(...(p => [p.y, p.m, p.d])(B.parts(c.mid))), one = B.ymd(c.from) === B.ymd(c.to - 6e4);
      return `<label><input type="radio" name="cand" value="${i}"${S.pick === i ? " checked" : ""}><span>西曆 ${a.y}年${a.m}月${a.d}日 ${B.clock(c.from)}～${one ? "" : "隔日 "}${one && B.clock(c.to) === "00:00" ? "24:00" : B.clock(c.to)}<small>農曆 ${B.lunarText(l)}${one ? "" : "（以 0:00 後為準）"}</small>${c.cut && !S.noHour ? "<small>這段時間因交節而縮短</small>" : ""}</span></label>`; }).join("")}</div>${S.noHour ? "" : `<p class="hint">選定後以這段時間的中點計算起運，和實際相差最多約 5 天。</p>`}`;
};
const openPop = b => { const [k, i] = [b.dataset.four[0], +b.dataset.four[1]], P = $("pop"), cur = (S.four[k] || "")[i], r = b.getBoundingClientRect();
  P.innerHTML = [...(i ? B.ZHI : B.GAN)].map(c => `<button type="button" role="option" aria-selected="${c === cur}" data-c="${c}">${X(c)}</button>`).join(""); P.dataset.for = b.dataset.four; P.setAttribute("aria-label", b.getAttribute("aria-label")); P.hidden = false;
  const w = P.offsetWidth; P.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 8)) + "px"; P.style.top = r.bottom + scrollY + 6 + "px"; (P.querySelector("[aria-selected=true]") || P.firstChild).focus({ preventScroll: true }); };
const closePop = focus => { const P = $("pop"); if (P.hidden) return; P.hidden = true; if (focus) $("f" + P.dataset.for)?.focus(); };

/* ── 記錄儲存 ── */
const KEY = "bazi-records-v1", store = { mode: "wait", rows: [], col: null, err: "" }; let sample = null;
const good = x => x && x.v === 1 && typeof x.id === "string" && /^[\w-]{1,60}$/.test(x.id) && x.chart && B.gzIdx(x.chart.y || "") >= 0 && x.chart.yun && x.chart.an && x.input && Array.isArray(x.readings);
const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const writeLocal = r => localStorage.setItem(KEY, JSON.stringify(r));
const put = async x => { const c = clone(x); if (store.mode === "cloud") { await store.col.doc(c.id).set(c); const i = store.rows.findIndex(r => r.id === c.id); if (i < 0) store.rows = [...store.rows, c]; else store.rows = store.rows.map(r => r.id === c.id ? c : r); } else { const l = readLocal().filter(r => r.id !== c.id); l.push(c); writeLocal(l); store.rows = l.filter(good); } };
const drop = async id => { if (store.mode === "cloud") { await store.col.doc(id).delete(); store.rows = store.rows.filter(r => r.id !== id); } else { const l = readLocal().filter(r => r.id !== id); writeLocal(l); store.rows = l.filter(good); } };
let ready; const storeReady = new Promise(r => { ready = r; });
const useLocal = () => { if (store.mode !== "wait") return; store.mode = "local"; store.rows = readLocal().filter(good); ready(); drawLog(); };
const initStore = async () => {
  const use = window.claude?.use; if (!use) { useLocal(); return; }
  use("sample").then(f => { sample = f; drawRead(); }).catch(() => {});
  const lim = setTimeout(useLocal, 15000);
  try { const [db, user] = await Promise.all([use("db"), use("user")]), id = db && user && await user.id(); clearTimeout(lim); if (!id) { useLocal(); return; } if (store.mode !== "wait") return;
    store.col = db.collection("data/users/" + id); const slow = setTimeout(() => { store.err = "還連不上你的帳號記錄，請稍等。"; drawLog(); }, 10000);
    store.col.onSnapshot(s => { if (s.metadata.fromCache && store.mode === "wait") return; clearTimeout(slow); store.err = ""; store.rows = s.docs.map(d => d.data()).filter(good); if (store.mode === "wait") { store.mode = "cloud"; ready(); } drawLog(); }, () => { clearTimeout(slow); store.err = "帳號記錄目前讀不到，請重新開啟頁面再試。"; if (store.mode === "wait") useLocal(); else drawLog(); });
  } catch { clearTimeout(lim); useLocal(); }
};
const keyOf = c => [c.wall, c.tz, c.zi, c.sex, c.noHour].join("|"), saveMsg = { id: "", t: "" };
const setSave = (id, t) => { saveMsg.id = id; saveMsg.t = t; const e = $("saveSt"); if (e && S.rec?.id === id) e.textContent = t; };
const SAVED = () => store.mode === "cloud" ? "已自動存進你的帳號" : "已自動存在這個瀏覽器";

/* ── 排盤 ── */
const today = () => { const u = Date.now(), y = new Date(u).getUTCFullYear(); return u >= B.jieAt(y, 1) ? y : y - 1; };
const listOf = (c, i) => i < 0 ? Array.from({ length: c.yun.startYear - c.by }, (_, k) => c.by + k) : Array.from({ length: 10 }, (_, k) => c.yun.steps[i].year + k);
const pickYear = (c, y) => { const last = c.yun.steps[7].year + 9; y = Math.max(c.by, Math.min(last, y)); return { yun: y < c.yun.startYear ? -1 : Math.floor((y - c.yun.startYear) / 10), year: y }; };
const show = (rec, tab = "chart") => { S.rec = clone(rec); S.sel = pickYear(rec.chart, today()); S.ver = -1; S.edit = ""; drawChart(); drawRead(); go(tab); scrollTo(0, 0); };
const submit = async () => {
  const M = $("msg"), fail = (t, id) => { M.textContent = t; $(id)?.focus(); };
  let wall, r; const p = place(S.tz);
  if (S.mode === "four") { const f = fourOf(); if (B.checkFour(f, S.zi).length) return fail("四柱組合不存在，請先修正。"); if (!cands.length) return fail("請先把四柱選齊。"); if (S.pick < 0) return fail("請先選一個出生日期。"); wall = cands[S.pick].mid; }
  else { r = readDate(); if (r.err) return fail(r.err); if (r.wall == null) { const i = S[S.mode].findIndex((v, k) => num(v) == null && !(S.noHour && k > 2)); return fail(i > 2 ? "請填出生的時和分，不知道的話勾選「時辰不詳」。" : "請把出生年、月、日填完整。", S.mode + Math.max(0, i)); } wall = r.wall; }
  if (!S.sex) return fail("請選性別。");
  const input = { mode: S.mode, wall, tz: p.off, zi: S.zi, sex: S.sex, noHour: S.noHour }, chart = B.cast(input);
  if (S.mode === "four" && !S.noHour) chart.warn.unshift("由四柱反查，出生時間取該時段中點，起運日期約有 5 天以內的誤差。");
  const q = S.noHour ? null : dstOf(wall, S.tz); if (q && S.mode !== "four") chart.warn.push(`${q.name}當時的鐘面時間是 ${utcName(q.real)}，本盤以 ${utcName(q.std)} 計算，沒有調整。`);
  const rec = { v: 1, id: "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: "", note: "", at: Date.now(), place: p.name || "", input: S.mode === "four" ? { ...input, four: fourOf() } : S.mode === "lunar" ? { ...input, lunar: S.lunar.slice(0, 3).join("/") + (S.leap ? "閏" : "") } : input, chart, readings: [] };
  const old = store.rows.find(x => keyOf(x.chart) === keyOf(chart));
  if (old) { show(old); setSave(old.id, "這組資料之前排過，已打開原本的記錄"); return; }
  show(rec); setSave(rec.id, "正在儲存…"); await storeReady;
  const dup = store.rows.find(x => keyOf(x.chart) === keyOf(chart));
  if (dup) { if (S.rec?.id === rec.id) show(dup, S.tab); setSave(dup.id, "這組資料之前排過，已打開原本的記錄"); return; }
  try { const cur = S.rec?.id === rec.id ? S.rec : rec; await put(cur); setSave(rec.id, SAVED()); } catch { setSave(rec.id, "沒有存成功。改名或加備註時按「儲存」會再存一次。"); }
  drawLog();
};
/** 改動一筆記錄；fn 收到最新版本 */
const patch = async (id, fn) => { await storeReady; const base = store.rows.find(r => r.id === id) || (S.rec?.id === id ? S.rec : null); if (!base) throw Error("gone"); const x = clone(base); fn(x); if (S.rec?.id === id) S.rec = clone(x); await put(x); };

/* ── 命盤畫面 ── */
const hourName = c => c.h ? `${c.h[1]}時` : "時辰不詳", when = c => c.noHour ? B.ymd(c.wall) : B.stamp(c.wall), nameOf = r => r.name || "未命名";
const lines = a => a.map(t => `<span>${t}</span>`).join("");
const star = (c, k) => !c[k] ? "—" : k === "d" ? (c.sex === "男" ? "元男" : "元女") : B.ten(c.d[0], c[k][0]);
const shaCell = (l, short) => l.length ? l.map(n => `<button type="button" data-sha="${n}">${short ? n.replace("貴人", "") : n}</button>`).join("") : "—";
const relHtml = (r, name) => `<dl class="rel">${[["天干", r.gan], ["地支", r.zhi]].map(([n, l]) => `<dt>${n}</dt><dd>${l.length ? l.map(x => `<span>${x.t}<small>${[...x.on].map(name).join("、")}</small></span>`).join("") : "沒有合沖刑害"}</dd>`).join("")}</dl>`.replace("沒有合沖刑害</dd><dt>地支", "沒有五合</dd><dt>地支");
const ORD = [["h", "時", 3], ["d", "日", 2], ["m", "月", 1], ["y", "年", 0]];
const cell = (cls, t) => `<div class="${cls}">${t}</div>`;
const rowsOf = (rows, n) => rows.map(([k, cells, cls = ""], i) => { const z = i % 2 && i ? " z" : ""; return cell("k" + z + (cls.includes("hd") ? " hd" : cls.includes("top") ? " ks" : ""), k) + cells.map(t => cell(cls + z, t)).join(""); }).join("");
const panA = c => { const P = ORD.map(([k, n, i]) => ({ k, n, i, g: c[k] })), map = f => P.map(p => p.g ? f(p) : "—");
  return `<div class="pan a">${rowsOf([["", P.map(p => p.n + "柱"), "hd"], ["主星", P.map(p => star(c, p.k))], ["天干", map(p => `<span class="G">${X(p.g[0])}</span>`)], ["地支", map(p => `<span class="G">${X(p.g[1])}</span>`)],
    ["藏干", map(p => lines([...B.HIDE[p.g[1]]].map(g => X(g, g + B.wx(g))))), "top"], ["副星", map(p => lines([...B.HIDE[p.g[1]]].map(g => B.ten(c.d[0], g)))), "top"], ["納音", map(p => B.nayin(p.g))],
    ["星運", map(p => B.life(c.d[0], p.g[1]))], ["自坐", map(p => B.life(p.g[0], p.g[1]))], ["空亡", map(p => B.kong(p.g))], ["神煞", map(p => shaCell(B.shensha(p.g, c, p.i))), "top sha"]])}</div>`; };
const flow = (c, sel) => { const age = B.ageAt(c, sel.year); return { yun: sel.yun < 0 ? B.xiaoyun(c, age) : c.yun.steps[sel.yun].gz, year: B.yearGz(sel.year), age }; };
const side = (c, g) => `<i>${B.SHORT[B.ten(c.d[0], g)]}</i>`;
const panB = (c, sel) => { const f = flow(c, sel), st = sel.yun < 0 ? null : c.yun.steps[sel.yun];
  const P = [...ORD.map(([k, n, i]) => ({ k, h: n + "柱", i, g: c[k] })), { k: "u", h: `${sel.yun < 0 ? "小運" : "大運"}<small>${st ? `${st.age}歲<br>${st.year}` : `${f.age}歲<br>${sel.year}`}</small>`, i: 4, g: f.yun }, { k: "v", h: `流年<small>${f.age}歲<br>${sel.year}</small>`, i: 5, g: f.year }];
  const map = fn => P.map(p => p.g ? fn(p) : "—");
  return `<div class="pan b">${rowsOf([["", P.map(p => p.h), "hd"], ["主星", map(p => p.k === "d" ? (c.sex === "男" ? "元男" : "元女") : B.ten(c.d[0], p.g[0]))], ["天干", map(p => `<span class="G">${X(p.g[0])}${p.k === "d" ? "" : side(c, p.g[0])}</span>`)], ["地支", map(p => `<span class="G">${X(p.g[1])}${side(c, B.HIDE[p.g[1]][0])}</span>`)],
    ["藏干", map(p => lines([...B.HIDE[p.g[1]]].map(g => X(g) + B.SHORT[B.ten(c.d[0], g)]))), "top"], ["星運", map(p => B.life(c.d[0], p.g[1]))], ["自坐", map(p => B.life(p.g[0], p.g[1]))], ["空亡", map(p => B.kong(p.g))], ["神煞", map(p => shaCell(B.shensha(p.g, c, p.i), 1)), "top sha"]])}</div>`; };
const vgz = (c, g) => g ? `<span class="v">${X(g[0])}<i>${B.SHORT[B.ten(c.d[0], g[0])]}</i></span><span class="v">${X(g[1])}<i>${B.SHORT[B.ten(c.d[0], B.HIDE[g[1]][0])]}</i></span>` : `<span class="v">—</span>`;
const yunText = c => { const y = c.yun, s = B.parts(y.start); return `<p>出生後 ${y.y} 年 ${y.m} 個月 ${y.d} 天起運，${y.fwd ? "順" : "逆"}行。約在 ${B.ymd(y.start)} 交運，之後每逢西元尾數 ${s.y % 10} 的年份 ${s.m} 月前後換大運。</p><p class="hint">上一個節：${y.prev.n} ${B.stamp(y.prev.at)}；下一個節：${y.next.n} ${B.stamp(y.next.at)}。${c.noHour ? "時辰不詳，以中午 12:00 估算，起運可能相差兩個月內。" : ""}</p>`; };
const six = (c, sel) => { const f = flow(c, sel); return [...ORD].reverse().map(([k, n]) => ({ n, gz: c[k] })).concat([{ n: "運", gz: f.yun }, { n: "歲", gz: f.year }]); };
const cname = n => ({ 運: S.sel && S.sel.yun < 0 ? "小運" : "大運", 歲: "流年" }[n] || n);
const viewB = c => { const sel = S.sel, now = today(), ys = listOf(c, sel.yun), nowSel = pickYear(c, now), inRange = now >= c.by && now <= c.yun.steps[7].year + 9, u = Date.now() + c.tz * HR, fm = B.flowMonths(sel.year, c.tz), child = c.yun.startYear - c.by;
  return `${panB(c, sel)}<h2>細盤六柱提示</h2>${relHtml(B.relations(six(c, sel)), cname)}
  <h2>起運</h2>${yunText(c)}
  <h2>大運</h2><div class="strip s${child ? 9 : 8}">${child ? `<button type="button" data-yun="-1" aria-pressed="${sel.yun < 0}"${inRange && nowSel.yun < 0 ? ` class="now"` : ""}>${c.by}<br>1～${child}<br>歲<br>小運</button>` : ""}${c.yun.steps.map((s, i) => `<button type="button" data-yun="${i}" aria-pressed="${sel.yun === i}"${inRange && nowSel.yun === i ? ` class="now"` : ""}>${s.year}<br>${s.age}歲${vgz(c, s.gz)}</button>`).join("")}</div>
  <h2>${sel.yun < 0 ? "小運期間的流年" : `${c.yun.steps[sel.yun].gz}大運的流年`}</h2><div class="strip s10">${ys.map(y => `<button type="button" data-year="${y}" aria-pressed="${sel.year === y}"${y === now ? ` class="now"` : ""}>${y}<br>${B.ageAt(c, y)}歲${vgz(c, B.yearGz(y))}</button>`).join("")}</div>
  <h2>${sel.year} 年流月</h2><div class="strip s12">${fm.map((m, i) => { const e = fm[i + 1]?.at ?? B.jieAt(sel.year + 1, 1) + c.tz * HR, d = B.parts(m.at); return `<div${u >= m.at && u < e ? ` class="now"` : ""}>${m.jie}<br>${d.m}/${d.d}${vgz(c, m.gz)}</div>`; }).join("")}</div>
  <h2>五行旺相休囚死</h2><p class="sea">${Object.entries(c.an.season).map(([e, s]) => `<span>${X(e)}${s}</span>`).join("")}</p><p class="hint">以月支${c.m[1]}為準。</p>`; };
const godsOf = (d, e) => { const k = B.mod(B.WX.indexOf(e) - B.WX.indexOf(d), 5); return ["比劫", "食傷", "財", "官殺", "印"][k]; };
const an = c => { const a = c.an, el = l => l.map(e => `${X(e)}（${godsOf(a.dayWx, e)}）`).join("、");
  return `<h2>五行分布</h2>${[...B.WX].map((e, i) => `<div class="bar">${X(e)}<i class="b${i}" style="width:${Math.max(1, a.pct[e])}%"></i><span class="n">${a.pct[e].toFixed(1)}%</span><small>${godsOf(a.dayWx, e)}，干支 ${a.seen[e]} 個，連藏干 ${a.all[e]} 個</small></div>`).join("")}
  <h2>日主強弱與喜忌</h2><p class="lead">日主${X(c.d[0])}${X(a.dayWx)}，${a.level}</p><p class="hint">同類加生扶占 ${a.score}%。這是本工具的簡化算法，權重寫在說明頁。</p>
  <ul class="fact"><li><b>得令：</b>${a.ling.ok ? "是" : "否"}。${a.ling.t}。</li><li><b>得地：</b>${a.di.ok ? "是" : "否"}。${a.di.roots.length ? "年、日、時支中，" + a.di.roots.map(r => `${r.n}支${r.z}有${r.lv}根`).join("、") + (a.di.ok ? "" : "，只有餘氣根，力量輕") : "年、日、時支沒有同類的根"}${a.di.month ? `；月支${c.m[1]}也有根` : ""}。</li><li><b>得勢：</b>${a.shi.ok ? "是" : "否"}。${a.shi.helpers.length ? `天干有${a.shi.helpers.join("、")}相助` : "天干沒有同類或生扶"}。</li>
  <li><b>喜：</b>${el(a.good)}${a.level === "中和" ? "，力量接近平衡，以調候為先" : ""}</li>${a.bad.length ? `<li><b>忌：</b>${el(a.bad)}</li>` : ""}<li><b>調候：</b>${a.tiaohou.map(t => `${X(t.g)}（${t.at}）`).join("、")}。${c.d[0]}日生在${c.m[1]}月的參考用神，排在前面的優先。</li></ul>${c.noHour ? `<p class="hint">時辰不詳，以上只用三柱計算。</p>` : ""}
  <h2>格局</h2><p class="lead">${a.ge}</p><p>${a.geWhy}。${a.geNote}</p>`; };
const editBox = (r, where) => `<form class="edit" data-edit="${r.id}"><label>名稱<input id="nm-${where}" maxlength="60" value="${esc(r.name)}"></label><label>備註<textarea id="nt-${where}" rows="3" maxlength="2000">${esc(r.note)}</textarea></label><div class="btns"><button class="btn">儲存</button><button type="button" class="btn sub" data-cancel>取消</button></div><p class="err" role="alert"></p></form>`;
const drawChart = () => {
  const el = $("chart"), r = S.rec; if (!r) { el.innerHTML = `<div class="empty"><p>還沒有命盤。填好出生資料後按「排盤」，或從記錄打開一張。</p><button type="button" class="btn" data-go="cast">去排盤</button></div>`; return; }
  const c = r.chart; el.innerHTML = `<div class="who"><div><h2>${esc(nameOf(r))}（${c.sex}）</h2><p>西曆 ${when(c)}${c.noHour ? "，時辰不詳" : ""}</p><p>農曆 ${B.lunarText(c.lunar)}${c.h ? ` ${hourName(c)}` : ""}</p><p class="hint">${r.place ? esc(r.place) + " " : ""}${utcName(c.tz)}，${c.zi === "23" ? "23:00" : "0:00"} 換日。<span id="saveSt" role="status">${saveMsg.id === r.id ? saveMsg.t : ""}</span></p>${r.note && S.edit !== "chart" ? `<p>${esc(r.note)}</p>` : ""}</div>${S.edit === "chart" ? "" : `<button type="button" class="btn sub" data-ed="chart">改名、備註</button>`}</div>
  ${S.edit === "chart" ? editBox(r, "chart") : ""}${c.warn.length ? `<div class="note">${c.warn.map(w => `<p>${esc(w)}</p>`).join("")}</div>` : ""}
  <div class="seg big" role="group" aria-label="切換命盤">${[["a", "命盤"], ["b", "細盤"]].map(([v, t]) => `<button type="button" data-view="${v}" aria-pressed="${S.view === v}">${t}</button>`).join("")}</div>
  <div class="lay"><div>${S.view === "a" ? `${panA(c)}<h2>四柱提示</h2>${relHtml(B.relations([...ORD].reverse().map(([k, n]) => ({ n, gz: c[k] }))), cname)}` : viewB(c)}<div id="shaTip" class="note" role="status" hidden></div></div><div>${an(c)}<div class="btns"><button type="button" class="btn" data-go="read">看解盤</button></div></div></div>`;
};

/* ── 解盤 ── */
const DIM = ["核心人格與出廠配置", "事業定位與財富密碼", "親密關係與社交邊界", "時代週期與大運流年節奏", "五行能量調頻建議"];
const facts = c => { const P = [...ORD].reverse(), a = c.an, d = c.d[0], now = today(), cur = pickYear(c, now), T = g => `${g}（${B.ten(d, g[0])}／${B.ten(d, B.HIDE[g[1]][0])}）`, rel = l => { const r = B.relations(l); return [...r.gan, ...r.zhi].map(x => `${x.t}〔${[...x.on].map(n => ({ 運: "大運", 歲: "流年" }[n] || n)).join("、")}〕`).join("；") || "無"; };
  const base = P.map(([k, n]) => ({ n, gz: c[k] }));
  const yr = y => { const s = pickYear(c, y), g = s.yun < 0 ? null : c.yun.steps[s.yun].gz; return `- ${y}年（虛歲${B.ageAt(c, y)}）流年 ${T(B.yearGz(y))}${g ? `，大運 ${g}` : "，尚未起運"}；六柱關係：${rel([...base, { n: "運", gz: g }, { n: "歲", gz: B.yearGz(y) }])}`; };
  return `性別：${c.sex}；今年（立春年）${now}，虛歲 ${B.ageAt(c, now)}
四柱：
${P.map(([k, n, i]) => c[k] ? `- ${n}柱 ${c[k]}：主星 ${k === "d" ? "日主" : B.ten(d, c[k][0])}；藏干 ${[...B.HIDE[c[k][1]]].map(g => g + B.ten(d, g)).join("、")}；納音 ${B.nayin(c[k])}；星運 ${B.life(d, c[k][1])}；自坐 ${B.life(c[k][0], c[k][1])}；空亡 ${B.kong(c[k])}；神煞 ${B.shensha(c[k], c, i).join("、") || "無"}` : `- ${n}柱：時辰不詳，不可推測`).join("\n")}
四柱關係：${rel(base)}
五行比重：${[...B.WX].map(e => `${e}${a.pct[e]}%`).join("、")}；月令：${Object.entries(a.season).map(x => x.join("")).join("、")}
日主 ${d}${a.dayWx}，${a.level}（同類加生扶 ${a.score}%）；得令${a.ling.ok ? "是" : "否"}、得地${a.di.ok ? "是" : "否"}、得勢${a.shi.ok ? "是" : "否"}
喜：${a.good.map(e => e + godsOf(a.dayWx, e)).join("、")}${a.bad.length ? `；忌：${a.bad.map(e => e + godsOf(a.dayWx, e)).join("、")}` : ""}；調候參考：${a.tiaohou.map(t => t.g + t.at).join("、")}
格局：${a.ge}（${a.geWhy}）${a.geNote}
大運（${c.yun.fwd ? "順" : "逆"}行）：${c.yun.steps.map(s => `${s.year}起 ${T(s.gz)} 虛歲${s.age}`).join("；")}
目前大運：${cur.yun < 0 ? "尚未起運" : c.yun.steps[cur.yun].gz}
近年：
${Array.from({ length: 6 }, (_, i) => now - 1 + i).filter(y => y >= c.by && y <= c.yun.steps[7].year + 9).map(yr).join("\n") || "超出本盤列出的大運範圍"}`; };
const prompt = c => `你是一位精通傳統子平八字命理（格局派與盲派兼修），同時深諳現代發展心理學、商業職涯規劃與行為經濟學的「現代人生戰略顧問」。

核心：去宿命化，八字是出廠配置與天氣預報，不是判決書；古籍術語轉譯為現代職場、關係與財務語言；客觀犀利且具同理心。
語氣：專業冷靜，嚴禁「血光之災」「孤寡」「短命」「破家」等恐嚇詞彙，也不用剋夫、剋妻、橫死、大凶這類說法，改用中性精準詞彙。

以下是程式排好的命盤，是唯一依據：
<命盤>
${facts(c)}
</命盤>

規則：
- 干支、十神、大運、流年都以上面的資料為準，不可更改、不可自行重排，也不可補上資料裡沒有的干支、神煞或合沖。
- 每個判斷都扣著盤面講，寫出是哪一柱、哪個十神或哪個關係，再翻成白話。
- 用「傾向」「適合留意」這類說法，不下絕對斷語；不預言疾病、死亡、災禍或確定的結果。不指名投資標的。
- 不編造這個人的經歷、職業、家庭或感情狀態。${B.ageAt(c, today()) < 19 ? "\n- 這張盤的主人還未成年，改以照顧者的角度來寫；第 3 節談人際與家庭相處，不談戀愛婚姻；事業與財務改談學習方向和金錢觀念。" : ""}${c.noHour ? "\n- 時辰不詳，不談時柱、子女宮與小運，並在相關處說明限制。" : ""}
- 全文用台灣繁體中文，約 1800 到 2500 字。

格式：依序輸出五節，標題照抄，每節用短段落或條列，重點可用 **粗體**，不要表格，不要在五節之外加前言或結語。
## 1 ${DIM[0]}
## 2 ${DIM[1]}
## 3 ${DIM[2]}
## 4 ${DIM[3]}
（先說目前大運的主題，再逐一談今年起的流年，每一年用「宜：」和「忌：」各列一到三點）
## 5 ${DIM[4]}
（分環境、色彩、社交、作息、決策五項）`;
const BAN = [["血光之災", "意外風險"], ["血光", "受傷風險"], ["孤寡", "獨處傾向"], ["短命", "需要多照顧身體"], ["破家", "家庭財務壓力"], ["剋夫", "與伴侶步調不同"], ["克夫", "與伴侶步調不同"], ["剋妻", "與伴侶步調不同"], ["克妻", "與伴侶步調不同"], ["剋子", "與子女步調不同"], ["橫死", "意外風險"], ["夭折", "需要多照顧身體"], ["大凶", "阻力較大"], ["家破人亡", "家庭壓力"]].sort((a, b) => b[0].length - a[0].length);
const soften = t => { let n = 0; for (const [a, b] of BAN) t = t.split(a).map((s, i, l) => (i < l.length - 1 && n++, s)).join(b); return { t, n }; };
/** 核對解盤提到的干支：四柱與「西元年＋干支」 */
const verify = (t, c) => { const G = `[${B.GAN}][${B.ZHI}]`, bad = new Set(), K = { 年: "y", 月: "m", 日: "d", 時: "h" };
  for (const m of t.matchAll(new RegExp(`(年|月|日|時)柱[^柱${B.GAN}\\n與和跟對及、，。；]{0,3}(${G})`, "g"))) if (c[K[m[1]]] !== m[2]) bad.add(`${m[1]}柱寫成${m[2]}`);
  for (const m of t.matchAll(new RegExp(`(?<!\\d)((?:19|20|21)\\d\\d)\\s*年?\\s*[（(、，,]?\\s*(?:流年)?\\s*(${G})(?!\\s*[月日時大運])`, "g"))) if (B.yearGz(+m[1]) !== m[2]) bad.add(`${m[1]}年寫成${m[2]}`);
  return [...bad]; };
const md = t => { const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"); let h = "", ul = 0; const end = () => { if (ul) h += "</ul>"; ul = 0; };
  for (const l of t.split("\n")) { const s = l.trim(); let m; if (!s || /^-{3,}$/.test(s)) { end(); continue; } if (m = s.match(/^##?\s+(.*)/)) { end(); h += `<h3>${inl(m[1])}</h3>`; } else if (m = s.match(/^#{3,}\s+(.*)/)) { end(); h += `<h4>${inl(m[1])}</h4>`; } else if (m = s.match(/^(?:[-*•]|\d+[.、])\s+(.*)/)) { if (!ul) { h += "<ul>"; ul = 1; } h += `<li>${inl(m[1])}</li>`; } else { end(); h += `<p>${inl(s)}</p>`; } } end(); return h; };
const gen = { id: "", text: "", ctl: null, err: "" };
const drawRead = () => {
  const el = $("read"), r = S.rec; if (!r) { el.innerHTML = `<div class="empty"><p>先排一張盤，再來解盤。</p><button type="button" class="btn" data-go="cast">去排盤</button></div>`; return; }
  const n = r.readings.length, v = S.ver < 0 || S.ver >= n ? n - 1 : S.ver, cur = r.readings[v], busy = gen.ctl, mine = busy && gen.id === r.id;
  el.innerHTML = `<h2 style="margin-top:0">${esc(nameOf(r))}的解盤</h2><p class="gz4 x">${[...ORD].reverse().map(([k]) => XG(r.chart[k])).join("　")}</p>
  <div class="btns">${mine ? `<button type="button" class="btn sub" data-r="stop">停止</button>` : sample ? `<button type="button" class="btn${n ? " sub" : ""}" data-r="gen"${busy ? " disabled" : ""}>${n ? "重新生成" : "開始解盤"}</button>` : ""}${cur && !mine ? `<button type="button" class="btn sub" data-r="copy">複製全文</button>` : ""}${mine ? "" : `<button type="button" class="btn sub" data-r="prompt">複製解盤指令</button>`}</div>
  <p class="hint" id="rMsg" role="status">${mine ? "解盤中，可以先切到別頁，完成後會自動存進記錄。" : busy ? "另一張盤正在解盤，完成後才能開始這一張。" : gen.err && gen.errId === r.id ? gen.err : n ? "" : sample ? "會把性別、四柱、大運流年和分析結果送給 Claude，不含姓名、備註、出生地和出生日期時間。" : "這裡目前不能直接請 Claude 解盤。可以複製解盤指令，貼到 Claude 對話使用。"}</p>
  ${n > 1 && !mine ? `<div class="row"><label class="lb" for="verSel">版本</label><select id="verSel">${r.readings.map((x, i) => `<option value="${i}"${i === v ? " selected" : ""}>第 ${i + 1} 版，${B.stamp(x.at - new Date(x.at).getTimezoneOffset() * 6e4)}</option>`).join("")}</select></div>` : ""}
  ${!mine && cur?.bad?.length ? `<div class="note"><p>這份解盤有干支和命盤不符：${esc(cur.bad.join("、"))}。請以命盤為準，或重新生成。</p></div>` : ""}${!mine && cur?.fixed ? `<p class="hint">已把 ${cur.fixed} 處容易引起不安的用語換成中性說法。</p>` : ""}
  <div class="out" id="out">${mine ? md(gen.text) : cur ? md(cur.text) : ""}</div>${cur && !mine ? `<p class="hint">內容由 AI 依命盤產生，屬於象徵性詮釋，可能出錯。</p>` : ""}`;
};
const generate = async () => {
  if (gen.ctl || !sample || !S.rec) return; const rec = clone(S.rec), c = rec.chart, ctl = new AbortController(); Object.assign(gen, { id: rec.id, text: "", ctl, err: "", errId: rec.id }); drawRead(); let t = "", res;
  try { res = await sample([{ role: "user", content: prompt(c) }], { signal: ctl.signal, cache: false, onText: ({ text }) => { gen.text = soften(text).t; if (S.rec?.id === rec.id && $("out")) $("out").innerHTML = md(gen.text); } }); t = (res.text || "").trim(); if (!t) throw Error("empty"); if (res.truncated) gen.err = "這次內容沒有寫完就停了，已先存下，可以重新生成。"; }
  catch (e) { gen.err = ctl.signal.aborted ? "已停止，這次的內容沒有存。" : e?.code === "rate_limited" ? "目前用量已滿，請稍後再試，或複製解盤指令改到對話裡用。命盤記錄不受影響。" : e?.code === "not_granted" ? "沒有取得使用 Claude 的許可，所以沒有解盤。命盤記錄不受影響。" : "這次沒有解盤成功，可以再試一次。命盤記錄不受影響。"; gen.ctl = null; drawRead(); return; }
  const s = soften(t); gen.ctl = null;
  try { await patch(rec.id, x => { x.readings.push({ at: Date.now(), text: s.t, fixed: s.n, bad: verify(s.t, c) }); }); }
  catch { gen.err = "解盤完成，但沒有存成功。請先複製全文留底。"; if (S.rec?.id === rec.id && !S.rec.readings.some(q => q.text === s.t)) S.rec.readings.push({ at: Date.now(), text: s.t, fixed: s.n, bad: verify(s.t, c) }); }
  if (S.rec?.id === rec.id) S.ver = -1; drawRead(); drawLog();
};
const copy = async (text, el, done = "已複製") => { try { await navigator.clipboard.writeText(text); el.textContent = done; } catch { el.innerHTML = `這個瀏覽器不能自動複製，請從下方全選複製。<textarea rows="8" readonly aria-label="要複製的內容"></textarea>`; const a = el.querySelector("textarea"); a.value = text; a.focus(); a.select(); } };
const plain = (r, x) => `${nameOf(r)}（${r.chart.sex}） ${[...ORD].reverse().map(([k]) => r.chart[k] || "時辰不詳").join(" ")}\n\n${x.text.replace(/\*\*/g, "").replace(/^#+\s*/gm, "")}\n\n（由 AI 依命盤產生，屬於象徵性詮釋，無法用科學方法驗證。）`;

/* ── 記錄列表 ── */
const hay = r => { const c = r.chart, s = c.solar, l = c.lunar; return [nameOf(r), r.note, c.y, c.m, c.d, c.h, `${s.y}/${s.m}/${s.d}`, `${s.y}年${s.m}月${s.d}日`, `${s.y}-${String(s.m).padStart(2, 0)}-${String(s.d).padStart(2, 0)}`, B.lunarText(l), `${l.y}/${l.m}/${l.d}`, c.sex, r.place].join(" ").toLowerCase(); };
const drawLog = () => {
  if (document.activeElement?.closest?.("#rows form")) return;
  $("where").textContent = store.err || (store.mode === "cloud" ? "記錄存在你的 Claude 帳號，手機和電腦開同一頁都看得到。" : store.mode === "local" ? "記錄只存在這個瀏覽器，不會同步到其他裝置，清除瀏覽資料會一起消失。" : "正在連到你的記錄…");
  const q = $("find").value.trim().toLowerCase().split(/\s+/).filter(Boolean), all = [...store.rows].sort((a, b) => b.at - a.at), rows = all.filter(r => { const h = hay(r); return q.every(w => h.includes(w)); });
  $("rows").innerHTML = rows.map(r => { const c = r.chart; return `<article class="rec" data-id="${r.id}"><h3>${esc(nameOf(r))}（${c.sex}）</h3><p>西曆 ${when(c)}${c.noHour ? "，時辰不詳" : ""}</p><p>農曆 ${B.lunarText(c.lunar)}${c.h ? " " + hourName(c) : ""}</p><p class="gz4">${[...ORD].reverse().map(([k]) => `<span>${XG(c[k])}</span>`).join("")}</p>${r.note ? `<p>${esc(r.note)}</p>` : ""}<p class="hint">${r.readings.length ? `已解盤${r.readings.length > 1 ? `，${r.readings.length} 個版本` : ""}` : "尚未解盤"}</p>${S.edit === r.id ? editBox(r, "log") : `<div class="btns"><button type="button" class="btn sub" data-l="open">打開命盤</button>${r.readings.length ? `<button type="button" class="btn sub" data-l="read">看解盤</button>` : ""}<button type="button" class="btn sub" data-l="edit">改名、備註</button><button type="button" class="btn sub" data-l="del">刪除</button></div>`}<p class="err" role="alert"></p></article>`; }).join("") || `<p class="empty">${all.length ? "沒有符合的記錄。" : store.mode === "wait" ? "" : "還沒有記錄。每次排盤都會自動存在這裡。"}</p>`;
};

/* ── 事件 ── */
const go = t => { S.tab = t; closePop(); for (const k of TABS) { $(k).hidden = k !== t; $("tab-" + k).setAttribute("aria-selected", k === t); } if (t === "log") drawLog(); };
for (const k of TABS) $("tab-" + k).addEventListener("click", () => { go(k); scrollTo(0, 0); });
$("form").addEventListener("submit", e => { e.preventDefault(); submit(); });
$("form").addEventListener("input", e => { const { k, i } = e.target.dataset; if (k) { S[k][+i] = e.target.value; live(); } });
$("form").addEventListener("change", e => { const t = e.target; if (t.id === "leap") { S.leap = t.checked; live(); } if (t.id === "tz") { S.tz = t.value; S.pick = -1; live(); } if (t.id === "noHour") { S.noHour = t.checked; S.pick = -1; drawMode(); } if (t.name === "cand") { S.pick = +t.value; $("msg").textContent = ""; } });
$("form").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.seg) { const k = b.dataset.seg; S[k] = b.dataset.v; if (k === "mode") { drawMode(); $("modeSeg").querySelector("[aria-pressed=true]").focus(); } else { if (k === "zi") S.pick = -1; drawCommon(); $(k + "Seg").querySelector("[aria-pressed=true]").focus(); live(); } }
  if (b.dataset.four) { const P = $("pop"); if (!P.hidden && P.dataset.for === b.dataset.four) closePop(); else openPop(b); }
  if (b.dataset.fix) { const p = B.parts(+b.dataset.fix); S.mode = "solar"; S.solar = [p.y, p.m, p.d, p.h, p.mi].map(String); drawMode(); $("dst").hidden = false; $("dst").innerHTML = "<p>已改成標準時間，用西曆填入。</p>"; } });
$("pop").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; const id = $("pop").dataset.for, k = id[0], i = +id[1], v = [...(S.four[k] || "__").padEnd(2, "_")]; v[i] = b.dataset.c; S.four[k] = v.join(""); S.pick = -1; $("pop").hidden = true; drawMode(); const ids = ["y0", "y1", "m0", "m1", "d0", "d1", "h0", "h1"], n = ids.slice(ids.indexOf(id) + 1).find(x => { const c = (S.four[x[0]] || "")[+x[1]]; return (!c || c === "_") && !(S.noHour && x[0] === "h"); }); $("f" + (n || id)).focus({ preventScroll: true }); });
$("pop").addEventListener("keydown", e => { const l = [...$("pop").children], i = l.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]; if (d) { e.preventDefault(); l[Math.max(0, Math.min(l.length - 1, i + d))].focus(); } if (e.key === "Escape") closePop(true); if (e.key === "Tab") closePop(); });
document.addEventListener("click", e => { if (!e.target.closest("#pop,[data-four]")) closePop(); });
addEventListener("resize", () => closePop());
document.addEventListener("click", e => { const g = e.target.closest("[data-go]"); if (g) { go(g.dataset.go); scrollTo(0, 0); } });
$("chart").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const D = b.dataset, keep = sel => { const y = scrollY; drawChart(); scrollTo(0, y); $("chart").querySelector(sel)?.focus({ preventScroll: true }); };
  if (D.view) { S.view = D.view; keep(`[data-view=${D.view}]`); }
  if (D.yun) { const i = +D.yun, l = listOf(S.rec.chart, i), n = today(); S.sel = { yun: i, year: l.includes(n) ? n : l[0] }; keep(`[data-yun="${i}"]`); }
  if (D.year) { S.sel.year = +D.year; keep(`[data-year="${D.year}"]`); }
  if (D.ed) { S.edit = "chart"; drawChart(); $("nm-chart").focus(); }
  if (D.sha) { const s = B.SHA.find(x => x[0] === D.sha), T = $("shaTip"), old = T.textContent.startsWith(s[0]) && !T.hidden; T.hidden = old; T.innerHTML = `<p><b>${s[0]}</b>：${s[3]}。</p><p class="hint">查法：${s[2]}。象徵性說法，僅供參考。</p>`; const pan = $("chart").querySelector(".pan"); pan.after(T); if (!old) T.scrollIntoView({ block: "nearest" }); } });
$("read").addEventListener("click", e => { const a = e.target.closest("[data-r]")?.dataset.r; if (!a) return; const r = S.rec, x = r.readings[S.ver < 0 ? r.readings.length - 1 : S.ver];
  if (a === "gen") generate(); if (a === "stop") gen.ctl?.abort(); if (a === "copy") copy(plain(r, x), $("rMsg"), "已複製全文"); if (a === "prompt") copy(prompt(r.chart), $("rMsg"), "已複製解盤指令，內含這張盤的干支資料"); });
$("read").addEventListener("change", e => { if (e.target.id === "verSel") { S.ver = +e.target.value; drawRead(); $("verSel").focus(); } });
document.addEventListener("submit", async e => { const f = e.target.closest("[data-edit]"); if (!f) return; e.preventDefault(); const id = f.dataset.edit, [n, t] = [f.querySelector("input").value.trim(), f.querySelector("textarea").value.trim()], b = f.querySelector(".btn"); b.disabled = true;
  try { await patch(id, x => { x.name = n; x.note = t; }); S.edit = ""; document.activeElement?.blur(); setSave(id, SAVED()); drawLog(); drawChart(); drawRead(); } catch { b.disabled = false; f.querySelector(".err").textContent = "沒有存成功，請再按一次。"; } });
document.addEventListener("click", e => { if (e.target.closest("[data-cancel]")) { S.edit = ""; drawChart(); drawLog(); } });
$("rows").addEventListener("click", async e => { const b = e.target.closest("[data-l]"); if (!b) return; const el = b.closest(".rec"), r = store.rows.find(x => x.id === el.dataset.id), a = b.dataset.l; if (!r) return;
  if (a === "open") show(r); if (a === "read") show(r, "read"); if (a === "edit") { S.edit = r.id; drawLog(); $("nm-log").focus(); }
  if (a === "del") { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "確定刪除？再按一次"; const u = document.createElement("button"); u.type = "button"; u.className = "btn sub"; u.textContent = "不刪"; u.onclick = () => drawLog(); b.after(u); return; } b.disabled = true;
    try { await drop(r.id); if (S.rec?.id === r.id) { S.rec = null; drawChart(); drawRead(); } drawLog(); } catch { drawLog(); $("rows").querySelector(`[data-id="${r.id}"] > .err`).textContent = "沒有刪除成功，請再試一次。"; } } });
$("find").addEventListener("input", drawLog);
$("shaList").innerHTML = B.SHA.map(s => `<div><b>${s[0]}</b><span>${s[3]}<small>${s[2]}</small></span></div>`).join("");

/* ── 啟動 ── */
let booted = false;
const boot = d => { if (booted) return; booted = true; if (d?.S) { Object.assign(S, d.S); $("find").value = d.q || ""; } drawMode(); drawCommon(); drawChart(); drawRead(); go(S.tab); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: clone(S), q: $("find").value }));
if (hot?.ready) { hot.ready(boot); setTimeout(() => boot(hot.data), 1500); } else boot(hot?.data);
initStore();
}
