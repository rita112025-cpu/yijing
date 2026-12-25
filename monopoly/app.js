(function () {
  'use strict';
  var M = createMonopoly(HEXAGRAMS, TAROT_CARDS, MONOPOLY_EVENTS), KEY = 'monopoly-v1';
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches, ROLL = calm ? 0 : 700, STEP = calm ? 0 : 230;
  var game, busy = false, finishedAt = 0;
  function $(id) { return document.getElementById(id); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function when(ms) { var d = new Date(ms); return d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY)) || {};
      return { games: Number.isInteger(s.games) && s.games > 0 ? s.games : 0, best: Number.isInteger(s.best) ? s.best : null, decks: s.decks };
    } catch (e) { return { games: 0, best: null }; }
  }
  var rec = load(), decks = M.createDecks(rec.decks);
  function save() {
    rec.decks = decks.left;
    try { localStorage.setItem(KEY, JSON.stringify(rec)); return true; } catch (e) { return false; }
  }
  function renderRecord() {
    $('record').textContent = rec.games ? '完成 ' + rec.games + ' 局，最佳運勢值 ' + M.signed(rec.best) + '。' : '還沒有完成的局數。';
    $('btn-clear').disabled = !rec.games;
  }

  /* 8×8 外圈共 28 格，第 0 格在左上，順時針 */
  function gridPos(i) { return i < 8 ? [1, i + 1] : i < 15 ? [i - 6, 8] : i < 22 ? [8, 22 - i] : [29 - i, 1]; }
  M.BOARD.forEach(function (t, i) {
    var c = document.createElement('div'), g = gridPos(i);
    c.className = 'cell ' + t; c.textContent = M.TYPES[t].mark;
    c.style.gridArea = g[0] + '/' + g[1]; c.dataset.i = i;
    c.title = (i ? '第 ' + i + ' 格・' : '') + M.TYPES[t].name;
    $('board').appendChild(c);
  });
  var cells = document.querySelectorAll('.cell');
  function mark(steps) {
    cells.forEach(function (c, i) { c.classList.toggle('here', i === steps % M.SIZE); c.classList.toggle('past', i < steps); });
  }
  var PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  function die(n, final) {
    var s = '';
    for (var i = 0; i < 9; i++) s += '<i' + (PIPS[n - 1].indexOf(i) >= 0 ? ' class="on"' : '') + '></i>';
    $('die').innerHTML = s;
    $('die').classList.toggle('one', n === 1);
    $('die').setAttribute('aria-label', final ? '骰子 ' + n + ' 點' : '骰子');
  }
  function val(v) { return '<span class="val ' + (v > 0 ? 'pos' : v < 0 ? 'neg' : '') + '">' + M.signed(v) + '</span>'; }
  function guaSvg(bin) {
    var s = '';
    for (var i = 0; i < 6; i++) { var y = 44 - i * 8; s += bin[i] === '1' ? '<path d="M0 ' + y + 'H38"/>' : '<path d="M0 ' + y + 'H16M22 ' + y + 'H38"/>'; }
    return '<svg class="gua" viewBox="0 0 38 48" stroke="currentColor" stroke-width="4.5" aria-hidden="true">' + s + '</svg>';
  }
  function showCard(e) {
    var c = e.card;
    $('drawn').innerHTML = '<div class="ev' + (c.bin ? '' : ' plain') + '"><div class="kind">第 ' + e.step + ' 格・' + M.TYPES[c.type].name + '</div>' + (c.bin ? guaSvg(c.bin) : '') +
      '<h3>' + c.title + '</h3>' + val(c.value) + '<p>' + c.text + '</p></div>';
  }
  function renderLog() {
    $('luck').innerHTML = '運勢值 <b>' + M.signed(game.luck) + '</b>';
    $('log').innerHTML = game.log.length ? game.log.map(function (e) {
      return '<li><span>第 ' + e.step + ' 格</span><span>' + e.card.title + '<small>' + e.card.text + '</small></span>' + val(e.card.value) + '</li>';
    }).join('') : '<li class="note" style="display:block">還沒有卡片，擲骰開始。</li>';
  }

  function start() {
    game = M.newGame();
    mark(0); die(1); renderLog(); renderRecord();
    $('result').classList.add('hidden');
    $('drawn').innerHTML = '<p class="note">落在哪一格，就抽那一疊的卡。</p>';
    $('status').textContent = '還有 ' + M.SIZE + ' 步到終點';
    $('btn-roll').disabled = false; $('btn-roll').classList.remove('hidden');
  }
  async function roll() {
    if (busy || game.done) return;
    busy = true; $('btn-roll').disabled = true;
    var n = M.rollDie(), from = game.steps, i;
    $('status').textContent = '擲骰中';
    $('die').classList.add('roll');
    for (i = 0; i < ROLL / 100; i++) { die(M.rollDie()); await wait(100); }
    $('die').classList.remove('roll'); die(n, true);
    var r = M.play(game, n, decks);
    $('status').textContent = '擲出 ' + n + ' 點';
    for (i = 1; i <= r.moved; i++) { await wait(STEP); mark(from + i); }
    if (r.card) showCard(game.log[game.log.length - 1]);
    renderLog();
    if (game.done) finish(); else {
      save();
      $('status').textContent = '擲出 ' + n + ' 點，還有 ' + (M.SIZE - game.steps) + ' 步';
      $('btn-roll').disabled = false; $('btn-roll').focus({ preventScroll: true });
    }
    busy = false;
  }
  function finish() {
    var fresh = rec.best === null || game.luck > rec.best;
    finishedAt = Date.now();
    rec.games++; if (fresh) rec.best = game.luck;
    var ok = save();
    $('btn-roll').classList.add('hidden');
    $('status').textContent = '回到起點，本局結束';
    $('drawn').innerHTML = '';
    $('summary').textContent = M.summary(game) + (fresh && rec.games > 1 ? '刷新了最佳紀錄。' : '') + (ok ? '' : '（瀏覽器無法保存紀錄）');
    $('copy-status').textContent = ''; $('copy-fallback').classList.add('hidden');
    $('result').classList.remove('hidden');
    renderRecord();
    $('result').scrollIntoView({ block: 'nearest' });
  }
  $('btn-roll').onclick = roll;
  $('btn-again').onclick = function () { start(); $('board').scrollIntoView({ block: 'nearest' }); };
  $('btn-clear').onclick = function () {
    if (!confirm('要清除最佳運勢值與局數嗎？')) return;
    rec.games = 0; rec.best = null; save(); renderRecord();
  };
  $('btn-copy').onclick = function () {
    var text = M.copyText(game, when(finishedAt)), st = $('copy-status'), fb = $('copy-fallback');
    function fallback() {
      fb.value = text; fb.classList.remove('hidden'); fb.focus(); fb.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      st.textContent = ok ? '已複製文字，可貼給 AI 解析。' : '自動複製失敗，文字已選取，請手動複製。';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { fb.classList.add('hidden'); st.textContent = '已複製文字，可貼給 AI 解析。'; }, fallback);
    } else fallback();
  };
  start();
})();
