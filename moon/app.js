(function () {
  'use strict';
  var E = MoonEngine, KEY = 'moon-natal-sign-v1', day = null, showAll = false;
  function $(id) { return document.getElementById(id); }
  function when(ms) { var t = E.local(ms, day.tz); return t.date.replace(/-/g, '/') + ' ' + t.time; }

  E.SIGNS.forEach(function (s, i) { $('in-natal').add(new Option(s, String(i))); });

  /* 只存一個 0–11 的星座代號，而且只在使用者勾選「記住」時才存 */
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function remember() {
    var v = $('in-natal').value;
    try {
      if ($('in-remember').checked && v !== '') localStorage.setItem(KEY, v);
      else localStorage.removeItem(KEY);
    } catch (e) { $('in-remember').checked = false; }
  }
  var saved = stored();
  if (/^(\d|1[01])$/.test(saved || '')) { $('in-natal').value = saved; $('in-remember').checked = true; }

  function today() { return E.local(Date.now(), Number($('in-tz').value) || 0).date; }
  $('in-date').value = today();

  function ringSvg(natal) {
    var C = 170, s = '', i, a;
    /* 牡羊座起於正上方，順時針 */
    function pt(deg, r) { var t = (deg - 90) * Math.PI / 180; return [(C + r * Math.cos(t)).toFixed(1), (C + r * Math.sin(t)).toFixed(1)]; }
    function line(deg, r1, r2, w) { var p = pt(deg, r1), q = pt(deg, r2); return '<path d="M' + p + 'L' + q + '" stroke="#5A665E" stroke-width="' + w + '"/>'; }
    [165, 128, 112].forEach(function (r) { s += '<circle cx="170" cy="170" r="' + r + '" fill="none" stroke="#C3CABB"/>'; });
    for (i = 0; i < 12; i++) {
      a = pt(i * 30 + 15, 146);
      s += line(i * 30, 128, 165, 1) + '<text x="' + a[0] + '" y="' + a[1] + '" text-anchor="middle" dominant-baseline="central"' +
        (i === natal ? ' class="natal"' : '') + '>' + E.SIGNS[i].slice(0, 2) + '</text>';
    }
    for (i = 0; i < 27; i++) s += line(i * 40 / 3, 112, 128, .7);
    var m = pt(day.lon, 120);
    s += line(day.lon, 88, 112, 1.5) + '<circle cx="' + m[0] + '" cy="' + m[1] + '" r="7" fill="#B23A2E"/>';
    /* 月相：亮面＝外側半圓＋明暗界線的半橢圓；漸盈時亮面在右（北半球視角） */
    var R = 62, k = day.lit, rx = (R * Math.abs(1 - 2 * k)).toFixed(1);
    s += '<circle cx="170" cy="158" r="62" fill="#3A4340"/><path transform="translate(170 158)' + (day.waxing ? '' : ' scale(-1 1)') +
      '" d="M0-62A62 62 0 0 1 0 62A' + rx + ' 62 0 0 ' + (k > .5 ? 1 : 0) + ' 0-62Z" fill="#F6F0DC"/><circle cx="170" cy="158" r="62" fill="none" stroke="#1B2320"/>' +
      '<text class="small" x="170" y="242" text-anchor="middle">' + day.phase + ' ' + (k * 100).toFixed(1) + '%</text>';
    return '<svg viewBox="0 0 340 340" role="img" aria-label="黃道環：月亮在' + day.signName + day.nak.zh + '，月相' + day.phase + '">' + s + '</svg>';
  }

  function row(k, v, small) { return '<div><dt>' + k + '</dt><dd>' + v + (small ? '<small>' + small + '</small>' : '') + '</dd></div>'; }
  function tone(f) { return '<span class="tone" data-t="' + f.toneKey + '">' + f.tone + '</span>'; }

  function renderSky(natal) {
    $('ring').innerHTML = ringSvg(natal);
    $('facts').innerHTML =
      row('月亮星座', day.signName + ' ' + day.degText, '恆星黃道 Lahiri，黃經 ' + day.lon.toFixed(2) + '°') +
      row('星宿', day.nak.zh + ' ' + day.nak.en, '第 ' + day.nak.pada + ' 足・守護星' + day.nak.lord + '・性質' + day.nak.nature + '，' + E.NATURES[day.nak.nature].gist) +
      row('月相', day.phase + '，照亮 ' + (day.lit * 100).toFixed(1) + '%', day.exact ? '本日 ' + E.local(day.exact.ms, day.tz).time + ' ' + day.exact.name : (day.waxing ? '漸盈' : '漸虧')) +
      row('上一個', day.prev.name, when(day.prev.ms)) +
      row('下一個', day.next[0].name, when(day.next[0].ms) + '；再來是' + day.next[1].name + ' ' + when(day.next[1].ms));
    var c = day.signChanges.map(function (x) { return { ms: x.ms, t: E.SIGNS[x.to] }; })
      .concat(day.nakChanges.map(function (x) { return { ms: x.ms, t: E.NAKSHATRAS[x.to][0] }; }))
      .sort(function (a, b) { return a.ms - b.ms; });
    $('changes').textContent = c.length ? '這一天月亮會換位：' + c.map(function (x) { return E.local(x.ms, day.tz).time + ' 進入' + x.t; }).join('、') + '。運勢以上方的計算時刻為準。' : '這一天月亮沒有換星座或星宿。';
  }

  function renderFortune(natal) {
    $('tab-mine').setAttribute('aria-pressed', String(!showAll));
    $('tab-all').setAttribute('aria-pressed', String(showAll));
    $('view-mine').classList.toggle('hidden', showAll);
    $('view-all').classList.toggle('hidden', !showAll);
    if (natal == null) $('view-mine').innerHTML = '<p>選好本命月亮星座，就會顯示今日運勢卡。</p>';
    else {
      var f = E.fortune(day, natal);
      $('view-mine').innerHTML = '<p class="head">月亮' + f.natalName + tone(f) + '</p>' +
        '<p class="note">今日月亮走到你的第 ' + f.house + ' 宮：' + f.theme + '</p><dl class="lines">' +
        E.ASPECTS.map(function (a) { return row(a[1], f.lines[a[0]]); }).join('') + '</dl><div class="luck"><span>幸運色' +
        f.colors.map(function (c) { return '<i class="sw" style="background:' + c[1] + '"></i>' + c[0]; }).join('') +
        '</span><span>幸運數字 <b>' + f.numbers.join('、') + '</b></span></div>';
    }
    $('view-all').innerHTML = E.SIGNS.map(function (s, i) {
      var f = E.fortune(day, i);
      return '<li><button type="button" data-sign="' + i + '"><span class="head">' + s + tone(f) + '</span><span class="txt">第 ' + f.house + ' 宮・' + f.theme + '。' + f.lines.o + '</span></button></li>';
    }).join('');
  }

  function natalValue() { var v = $('in-natal').value; return v === '' ? null : Number(v); }
  function render() {
    var t = /^(\d{2}):(\d{2})/.exec($('in-time').value), tz = $('in-tz').value;
    var d = t && tz !== '' ? E.computeDay($('in-date').value, +t[1] * 60 + +t[2], Number(tz)) : null;
    $('err').textContent = d ? '' : '請填寫有效的日期（1900–2100 年）、時刻與時區（-12 到 14）。';
    $('sky').classList.toggle('hidden', !d);
    $('fortune-card').classList.toggle('hidden', !d);
    $('copy-status').textContent = ''; $('copy-fallback').classList.add('hidden');
    day = d;
    if (!d) return;
    renderSky(natalValue()); renderFortune(natalValue());
  }

  function shift(n) {
    var ms = E.parseDate($('in-date').value);
    if (ms == null) return;
    var s = new Date(ms + n * 86400000).toISOString().slice(0, 10);
    if (E.parseDate(s) != null) { $('in-date').value = s; render(); }
  }
  $('btn-prev').onclick = function () { shift(-1); };
  $('btn-next').onclick = function () { shift(1); };
  $('btn-today').onclick = function () { $('in-date').value = today(); render(); };
  ['in-date', 'in-time', 'in-tz'].forEach(function (id) { $(id).addEventListener('change', render); });
  $('in-natal').addEventListener('change', function () { remember(); showAll = false; render(); });
  $('in-remember').addEventListener('change', remember);
  $('tab-mine').onclick = function () { showAll = false; render(); };
  $('tab-all').onclick = function () { showAll = true; render(); };
  /* 從總覽點進某星座：只切換檢視，不改動已記住的本命星座 */
  $('view-all').addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-sign]');
    if (!b) return;
    $('in-natal').value = b.getAttribute('data-sign');
    $('in-remember').checked = stored() === $('in-natal').value;
    showAll = false; render();
    $('fortune-h').scrollIntoView({ block: 'start' });
  });

  $('btn-copy').onclick = function () {
    var n = natalValue(), text = E.copyText(day, n == null ? null : E.fortune(day, n)), st = $('copy-status'), fb = $('copy-fallback');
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
  render();
})();
