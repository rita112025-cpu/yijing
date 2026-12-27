(function () {
  'use strict';
  var E = GeoEngine, KEY = 'geomancy-records-v1', MAX = 50, NUM = '一二三四';
  /* S：可重建整個畫面的狀態 */
  var S = { q: '', topic: 'all', method: 'hand', lines: [], man: [], at: 0, id: '', shown: 0, sel: '', keepQ: false }, f = null;
  var timer = null, cur = 0, holding = false, armed = '';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function when(ms) { var d = new Date(ms); return d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fig(p, big) {
    return '<span class="f' + (big ? ' big' : '') + '" role="img" aria-label="' + E.byP[p].zh + '：' + p.split('').map(function (c) { return c === '1' ? '單' : '雙'; }).join('、') + '">' +
      p.split('').map(function (c) { return '<span>' + (c === '1' ? '<i></i>' : '<i></i><i></i>') + '</span>'; }).join('') + '</span>';
  }
  function keep() { try { if (window.claude && claude.hot && claude.hot.snapshot) claude.hot.snapshot(function () { return S; }); } catch (e) {} }

  /* ---------- 沙盤 ---------- */
  function holes(n, done, seed) {
    var h = '', last = E.parity(n);
    for (var i = 0; i < n; i++) h += '<i class="' + (i >= n - last ? 'r' : 'p') + '" style="--y:' + (((i * 7 + seed * 5) % 7) - 3) + 'px"></i>';
    return '<div class="holes' + (done ? ' done' : '') + '">' + h + '</div>';
  }
  function lineHTML(i) {
    var no = '<span class="no">' + (i % 4 ? E.ROWS[i % 4] : '母' + NUM[i / 4] + ' 頭') + '</span>';
    if (S.method === 'manual' && !f) {
      var v = S.man[i];
      return no + '<button type="button" class="odd" data-i="' + i + '" aria-label="第 ' + (i + 1) + ' 行，' + (v === 1 ? '單' : '雙') + '，點一下切換">' + (v === 1 ? '●　單' : '●●　雙') + '</button>';
    }
    var n = S.lines[i], live = i === S.lines.length && holding;
    if (n) return no + holes(n, true, i) + '<span class="res">' + (n % 2 ? '單' : '雙') + '</span>';
    return no + (live ? holes(cur, false, i) : '<div class="holes"></div>') + '<span class="res"></span>';
  }
  function drawTray() {
    var h = '', man = S.method === 'manual' && !f;
    for (var i = 0; i < 16; i++) h += '<div class="line' + (!man && !f && i === S.lines.length ? ' now' : '') + '">' + lineHTML(i) + '</div>';
    $('tray').innerHTML = h;
    $('tray').className = man ? 'manual' : '';
    if (man) $('tray').removeAttribute('aria-hidden'); else $('tray').setAttribute('aria-hidden', 'true');
    $('btn-hold').hidden = S.method !== 'hand' || !!f;
    $('btn-quick').hidden = S.method !== 'quick' || !!f;
    $('btn-manual').hidden = !man;
    $('btn-reset').hidden = !(f || S.lines.length);
    document.querySelectorAll('[name=method]').forEach(function (r) { r.checked = r.value === S.method; r.disabled = !!f || S.lines.length > 0 || holding; });
    var n = S.lines.length;
    $('cast-status').textContent = f ? '十六行都有了。' : man ? '點每一行切換單雙，照你紙上的結果。' : S.method === 'quick' ? '心裡想著問題，準備好就按下去。' :
      n ? '第 ' + n + ' 行是' + (S.lines[n - 1] % 2 ? '單' : '雙') + '，還有 ' + (16 - n) + ' 行。' : '想著問題，按住按鈕，覺得夠了就放開。每按一次是一行，共十六行。';
  }
  function drawLive() { var el = $('tray').children[S.lines.length]; if (el) el.innerHTML = lineHTML(S.lines.length); }
  function tick() {
    if (!holding) return;
    if (cur < 20) { cur++; drawLive(); }
    timer = setTimeout(tick, 60 + E.cryptoInt(70));
  }
  function down() {
    if (holding || f || S.method !== 'hand' || S.lines.length >= 16) return;
    holding = true; cur = 0; $('btn-hold').classList.add('on'); $('btn-hold').textContent = '放開就停'; tick();
  }
  function up() {
    if (!holding) return;
    holding = false; clearTimeout(timer);
    S.lines.push(E.finishLine(cur)); cur = 0;
    $('btn-hold').classList.remove('on'); $('btn-hold').textContent = '按住點沙';
    if (S.lines.length === 16) begin(S.lines); else { drawTray(); keep(); }
  }
  var hb = $('btn-hold'), lastUp = 0;
  hb.addEventListener('pointerdown', function (e) { if (e.button) return; try { hb.setPointerCapture(e.pointerId); } catch (x) {} down(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { hb.addEventListener(t, function () { if (holding) lastUp = Date.now(); up(); }); });
  hb.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  hb.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) down(); } });
  hb.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); lastUp = Date.now(); up(); } });
  hb.addEventListener('blur', up);
  /* 螢幕報讀軟體只送出 click，直接完成一行 */
  hb.addEventListener('click', function () { if (Date.now() - lastUp > 400 && !holding) { down(); cur = 4 + E.cryptoInt(16); up(); } });

  function begin(lines) {
    S.lines = lines; S.at = Date.now(); S.id = S.at + '-' + E.cryptoInt(1e9);
    S.q = $('in-q').value.trim(); S.topic = $('in-topic').value; S.shown = 4; S.sel = 'M1';
    render(); go('shield');
  }
  function go(id) { $(id).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  $('btn-quick').onclick = function () { begin(E.castLines()); };
  $('btn-manual').onclick = function () { begin(S.man.slice()); };
  $('tray').addEventListener('click', function (e) {
    var b = e.target.closest('button.odd'); if (!b) return;
    var i = Number(b.dataset.i); S.man[i] = 3 - S.man[i];
    $('tray').children[i].innerHTML = lineHTML(i); $('tray').children[i].querySelector('button').focus(); keep();
  });
  $('btn-reset').onclick = function () { S.lines = []; S.shown = 0; S.sel = ''; S.at = 0; S.id = ''; f = null; render(); go('cast'); };
  $('methods').addEventListener('change', function (e) { S.method = e.target.value; render(); });

  var CRISIS = /自殺|輕生|不想活|想死|自殘|自傷/, PRO = /病|症|手術|吃藥|懷孕|股票|投資|基金|加密|官司|訴訟|律師|判決/;
  function qNote() {
    var v = $('in-q').value, n = $('q-note');
    n.textContent = CRISIS.test(v) ? '這件事比占卜重要。你可以現在打 1925 安心專線或 1995 生命線，也請找一位信任的人陪你；有立即危險請打 119。' :
      PRO.test(v) ? '這類問題請以醫師、律師或合格財務專業人員的意見為準，這裡只適合用來整理心情和想法。' : '';
    n.hidden = !n.textContent;
  }
  $('in-q').addEventListener('input', function () { S.q = this.value; qNote(); if (f) $('result-q').textContent = S.q.trim(); keep(); });
  $('in-topic').addEventListener('change', function () { S.topic = this.value; if (f) { drawDetail(); drawResult(); } keep(); });

  /* ---------- 盤 ---------- */
  function drawChart() {
    var p = E.posBy[S.sel], src = p && p.from ? p.from : p && p.row !== undefined ? ['M1', 'M2', 'M3', 'M4'] : [];
    var order = ['M1', 'M2', 'M3', 'M4', 'D1', 'D2', 'D3', 'D4', 'N1', 'N2', 'N3', 'N4', 'RW', 'LW', 'R', 'J'];
    $('chart').innerHTML = order.map(function (k) {
      var i = E.POS.indexOf(E.posBy[k]), on = i < S.shown, g = E.byP[f[k]];
      /* 由右往左放：8 格、4 格、2 格，最後一列是裁判在中間、調和在母一下方 */
      var n = i < 8 ? 1 : i < 12 || k === 'R' ? 2 : 4, row = i < 8 ? 1 : i < 12 ? 2 : i < 14 ? 3 : 4;
      var col = i < 8 ? 8 - i : i < 12 ? 7 - (i - 8) * 2 : k === 'RW' ? 5 : k === 'LW' ? 1 : k === 'J' ? 3 : 7;
      var w = n > 1 ? ' w' + n : '';
      return '<button type="button" class="cell' + w + (k === S.sel ? ' sel' : src.indexOf(k) >= 0 ? ' src' : '') + (k === 'J' ? ' big' : '') + '" data-k="' + k + '" style="grid-area:' + row + '/' + col + '/auto/span ' + n + '"' + (on ? '' : ' disabled') + '><span><small>' + E.posBy[k].n + '</small>' +
        (on ? fig(f[k]) + '<b>' + g.zh + '</b>' : '<b>　</b>') + '</span></button>';
    }).join('');
    var done = S.shown >= 16;
    $('stepper').hidden = done;
    if (!done) $('btn-next').textContent = '下一步：' + E.POS[S.shown].n;
  }
  function drawDetail() {
    var d = E.derive(S.lines, f, S.sel), p = E.posBy[S.sel], g = E.byP[f[S.sel]], c = E.checks(f);
    $('detail').innerHTML = '<h3>' + d.title + '</h3>' +
      (d.from ? '<div class="eq">' + d.from.map(function (k) { return '<div>' + fig(f[k]) + E.byP[f[k]].zh + '</div>'; }).join('＋') + '＝<div>' + fig(f[S.sel]) + g.zh + '</div></div>' : '') +
      '<table><tbody>' + d.rows.map(function (r) { return '<tr><td>' + r.r + '</td><td>' + r.l + '</td><td>' + r.c + '</td><td><span class="f"><span>' + (r.v === '1' ? '<i></i>' : '<i></i><i></i>') + '</span></span></td></tr>'; }).join('') + '</tbody></table>' +
      '<h3>' + g.zh + '　' + g.la + '</h3><p class="attr">傳統歸屬：' + g.planet + '、' + g.element + '元素、' + E.MOTION[g.motion] + '</p>' +
      '<p>' + (p.about ? '這個位置看的是' + p.about + '。' : '') + g.core + '</p>' + (S.topic !== 'all' ? '<p>' + g.t[S.topic] + '</p>' : '') +
      (S.sel === 'J' ? '<p class="attr">驗算：裁判共 ' + c.judgePoints + ' 點，是偶數，符合規則。</p>' : '');
  }
  function reveal(n) {
    S.shown = Math.min(16, n); S.sel = E.POS[S.shown === 16 ? 14 : S.shown - 1].k;
    if (S.shown === 16 && n === 16 && lastStep) S.sel = 'R';
    drawChart(); drawDetail(); drawResult(); keep();
  }
  var lastStep = false;
  $('btn-next').onclick = function () { lastStep = true; reveal(S.shown + 1); };
  $('btn-all').onclick = function () { lastStep = false; reveal(16); go('result'); };
  $('chart').addEventListener('click', function (e) {
    var b = e.target.closest('.cell'); if (!b || b.disabled) return;
    S.sel = b.dataset.k; drawChart(); drawDetail(); keep();
    var el = $('chart').querySelector('[data-k=' + S.sel + ']'); if (el) el.focus({ preventScroll: true });
  });

  /* ---------- 解讀 ---------- */
  function rec() { return { id: S.id, at: S.at, question: S.q.trim(), topic: S.topic, method: S.method, lines: S.lines }; }
  function drawResult() {
    var on = !!f && S.shown >= 16;
    $('result').hidden = !on;
    if (!on) return;
    $('result-q').textContent = S.q.trim();
    $('reading').innerHTML = E.reading(f, S.topic).map(function (r) { return '<div><h3>' + r.h + '</h3><p>' + r.t + '</p></div>'; }).join('');
    $('nieces').innerHTML = ['N1', 'N2', 'N3', 'N4'].map(function (k) { var g = E.byP[f[k]]; return '<p><b>' + E.posBy[k].about + '（' + E.posBy[k].n + '「' + g.zh + '」）</b><br>' + g.core + '</p>'; }).join('');
    $('copy-status').textContent = ''; $('copy-fallback').hidden = true;
  }
  $('btn-copy').onclick = function () {
    var text = E.copyText(rec(), when(S.at)), st = $('copy-status'), fb = $('copy-fallback');
    function ok() { fb.hidden = true; st.textContent = '已複製，貼到 Claude 或其他 AI 就能解讀。內容包含你的問題。'; }
    function no() {
      fb.value = text; fb.hidden = false; fb.focus(); fb.select();
      var done = false; try { done = document.execCommand('copy'); } catch (e) {}
      if (done) ok(); else st.textContent = '這裡不能自動複製，文字已選取，請手動複製。';
    }
    try { navigator.clipboard.writeText(text).then(ok, no); } catch (e) { no(); }
  };

  /* ---------- 記錄 ---------- */
  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY)); if (!Array.isArray(a)) return [];
      var ok = a.filter(E.validRecord);
      if (ok.length < a.length && window.RecordGuard) RecordGuard.backup();
      return ok;
    } catch (e) { return []; }
  }
  function store(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e) { return false; } }
  $('keep-q').onchange = function () { S.keepQ = this.checked; keep(); };
  $('btn-save').onclick = function () {
    var r = rec(), l = load().filter(function (x) { return x.id !== r.id; });
    if (!$('keep-q').checked) r.question = '';
    l.unshift(r);
    var ok = store(l.slice(0, MAX));
    drawRecords();
    $('copy-status').textContent = ok ? '已存在這個瀏覽器' + (r.question ? '，包含問題。' : S.q.trim() ? '，沒有存問題。' : '。') : '這個瀏覽器不允許儲存，這張盤沒有存下來。';
  };
  function drawRecords() {
    var l = load();
    $('records').innerHTML = l.length ? l.map(function (r) {
      var c = E.chart(r.lines);
      return '<li data-id="' + esc(r.id) + '"><b>裁判：' + E.byP[c.J].zh + '</b>　<span class="note">' + when(r.at) + '，' + E.TOPICS[r.topic] + '</span>' + (r.question ? '<br>' + esc(r.question) : '') +
        '<div class="btnrow"><button type="button" class="secondary" data-a="view">打開</button><button type="button" class="secondary" data-a="del">' + (armed === r.id ? '確定刪除' : '刪除') + '</button></div></li>';
    }).join('') : '<li class="note">還沒有儲存的盤。</li>';
  }
  $('records').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var id = b.closest('li').dataset.id, l = load(), r = l.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    if (b.dataset.a === 'view') {
      S.q = r.question; S.topic = r.topic; S.method = r.method; S.lines = r.lines.slice(); S.at = r.at; S.id = r.id; S.shown = 16; S.sel = 'J'; S.keepQ = !!r.question;
      armed = ''; render(); go('shield');
    } else if (armed === id) { armed = ''; store(l.filter(function (x) { return x.id !== id; })); drawRecords(); }
    else { armed = id; drawRecords(); }
  });

  $('figs').innerHTML = GEO_FIGURES.map(function (g) {
    return '<div class="fig">' + fig(g.p, true) + '<div><h3>' + g.zh + '<small>' + g.la + '</small></h3><p>' + g.kw.join('、') + '</p><p class="attr">' + g.planet + '、' + g.element + '、' + E.MOTION[g.motion] + '</p></div></div>';
  }).join('');

  function render() {
    f = E.validLines(S.lines) ? E.chart(S.lines) : null;
    if ($('in-q').value.trim() !== S.q.trim()) $('in-q').value = S.q;
    $('in-topic').value = S.topic; $('keep-q').checked = S.keepQ;
    qNote(); drawTray();
    $('shield').hidden = !f;
    if (f) { $('rec-info').textContent = when(S.at) + '，' + E.METHODS[S.method]; drawChart(); drawDetail(); }
    drawResult(); drawRecords(); keep();
  }
  function start(d) {
    if (d && typeof d === 'object' && Array.isArray(d.lines)) Object.keys(S).forEach(function (k) { if (typeof d[k] === typeof S[k]) S[k] = d[k]; });
    if (S.man.length !== 16) S.man = Array(16).fill(2);
    render();
  }
  var hot = window.claude && claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
