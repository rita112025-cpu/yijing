(function () {
  'use strict';
  var E = TarotEngine, KEY = 'tarot-records-v1', MAX = 50, cur = null, opened = [], busy = false;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function when(ms) { var d = new Date(ms); return d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY)); if (!Array.isArray(a)) return [];
      var ok = a.filter(E.validRecord);
      if (ok.length < a.length && window.RecordGuard) RecordGuard.backup();
      return ok;
    } catch (e) { return []; }
  }
  function store(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }

  function renderSpread() {
    var S = E.SPREADS[cur.spread], el = $('spread');
    el.className = 's-' + cur.spread;
    el.innerHTML = S.positions.map(function (p, i) {
      var d = cur.cards[i], c = E.byId[d.id], tag = S.positions.length > 3 ? (i + 1) + (p[0].length > 2 ? '' : ' ' + p[0]) : p[0];
      return '<div class="slot p' + (i + 1) + '"><button type="button" class="tcard" data-i="' + i + '"><span class="side backside"><span>' + tag +
        '</span></span><span class="side front ' + (c.suit || 'major') + (d.rev ? ' rev' : '') + '">' + TarotArt.face(c) + '<b>' + c.name + '</b></span></button><p class="cap">' + p[0] + '</p></div>';
    }).join('');
    var old = $('legend'); if (old) old.remove();
    if (cur.spread === 'celtic') el.insertAdjacentHTML('afterend', '<p id="legend">' + S.positions.map(function (p, i) { return '<span>' + (i + 1) + ' ' + p[0] + '</span>'; }).join('') + '</p>');
    refresh();
  }
  function refresh() {
    var S = E.SPREADS[cur.spread], left = 0;
    document.querySelectorAll('#spread .tcard').forEach(function (b, i) {
      if (!opened[i]) left++;
      b.classList.toggle('open', !!opened[i]);
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 張，' + S.positions[i][0] + '：' + (opened[i] ? E.label(cur.cards[i]) : '未翻開，點一下翻牌'));
    });
    $('table-status').textContent = left ? '點牌翻開，還有 ' + left + ' 張' : S.name + '，已全部翻開';
    $('btn-all').classList.toggle('hidden', !left);
    renderResult(left === 0);
    return left;
  }
  function renderResult(done) {
    var S = E.SPREADS[cur.spread], any = opened.some(Boolean);
    $('result').classList.toggle('hidden', !any);
    if (!any) return;
    $('result-q').textContent = cur.question ? '問題：' + cur.question : '';
    $('meanings').innerHTML = cur.cards.map(function (d, i) {
      if (!opened[i]) return '';
      var c = E.byId[d.id];
      return '<li><div class="pos">' + (cur.cards.length > 1 ? (i + 1) + '. ' : '') + S.positions[i][0] + '｜' + S.positions[i][1] + '</div><div class="nm">' + c.name +
        (d.rev ? ' <span class="rv">逆位</span>' : ' 正位') + '<small>' + c.en + '</small></div><p><b>' + E.kw(d).join('、') + '</b></p><p>' + E.text(d) + '</p></li>';
    }).join('');
    $('overall').innerHTML = done ? E.reading(cur.spread, cur.cards).map(function (t) { return '<p>' + t + '</p>'; }).join('') : '<p class="note">全部翻開後顯示。</p>';
    $('btn-copy').disabled = !done;
    $('copy-status').textContent = ''; $('copy-fallback').classList.add('hidden');
  }
  function finish() {
    var list = load();
    list.unshift(cur);
    var ok = store(list.slice(0, MAX));
    renderRecords();
    if (!ok) $('table-status').textContent += '；瀏覽器無法保存這筆記錄';
  }
  function open(i) {
    if (!cur || busy || opened[i]) return;
    opened[i] = true;
    if (!refresh()) finish();
  }

  function show() { $('table').classList.remove('hidden'); $('table').scrollIntoView({ block: 'start' }); }
  $('btn-shuffle').onclick = function () {
    if (busy) return;
    var spread = document.querySelector('[name=spread]:checked').value;
    cur = { id: Date.now() + '-' + E.cryptoInt(1e9), at: Date.now(), spread: spread, question: $('in-q').value.trim(), cards: E.draw(spread) };
    opened = []; busy = true;
    $('btn-shuffle').disabled = true;
    $('result').classList.add('hidden');
    $('play').classList.add('hidden');
    $('deck').innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>';
    $('deck').classList.remove('hidden');
    show();
    setTimeout(function () {
      busy = false;
      $('btn-shuffle').disabled = false;
      $('deck').classList.add('hidden');
      $('play').classList.remove('hidden');
      renderSpread();
    }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1450);
  };
  $('spread').addEventListener('click', function (ev) { var b = ev.target.closest('.tcard'); if (b) open(Number(b.getAttribute('data-i'))); });
  $('btn-all').onclick = function () {
    if (!cur || busy) return;
    cur.cards.forEach(function (_, i) { opened[i] = true; });
    refresh(); finish();
  };

  function renderRecords() {
    var list = load();
    $('records').innerHTML = list.length ? list.map(function (r) {
      return '<li data-id="' + esc(r.id) + '"><b>' + E.SPREADS[r.spread].name + '</b> <span class="note">' + when(r.at) + '</span><br>' +
        (r.question ? esc(r.question) + '<br>' : '') + '<span class="note">' + r.cards.map(function (d) { return E.byId[d.id].name + (d.rev ? '逆' : ''); }).join('、') +
        '</span><div class="btnrow"><button type="button" class="small secondary" data-act="view">回顧</button><button type="button" class="small secondary" data-act="del">刪除</button></div></li>';
    }).join('') : '<li class="note">還沒有記錄。</li>';
  }
  $('records').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b || busy) return;
    var id = b.closest('li').getAttribute('data-id'), list = load(), r = list.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    if (b.getAttribute('data-act') === 'view') {
      cur = r; opened = r.cards.map(function () { return true; });
      $('deck').classList.add('hidden'); $('play').classList.remove('hidden');
      renderSpread(); show();
    } else if (confirm('要刪除這筆 ' + when(r.at) + ' 的記錄嗎？')) {
      store(list.filter(function (x) { return x.id !== id; })); renderRecords();
    }
  });

  $('btn-copy').onclick = function () {
    var text = E.copyText(cur, when(cur.at)), st = $('copy-status'), fb = $('copy-fallback');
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
  renderRecords();
})();
