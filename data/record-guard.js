/* 紀錄保護：在各工具的程式之前載入，避免損壞的本機紀錄被下一次存檔蓋掉。
   用法：<script src="../data/record-guard.js" data-key="紀錄鍵名" data-type="array 或 object"></script>
   內容損壞：原文另存到「鍵名-damaged-時間」，讀回核對無誤後才清理原位置；清單裡還完好的紀錄會留下。
   另存失敗：原文留在原位置，並擋下對該鍵名的寫入，直到重新開啟頁面。
   只讀寫本機的 localStorage，不傳送任何資料。 */
(function () {
  'use strict';
  var tag = document.currentScript, KEY = tag.dataset.key, TYPE = tag.dataset.type || 'array', PRE = KEY + '-damaged-';
  var locked = false, box = null;

  function isObject(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function healthy(raw) {
    try { var v = JSON.parse(raw); return v === null || (TYPE === 'object' ? isObject(v) : Array.isArray(v) && v.every(isObject)); }
    catch (e) { return false; }
  }
  function copies() { return Object.keys(localStorage).filter(function (k) { return k.indexOf(PRE) === 0; }).sort(); }
  /* 另存原文並讀回核對；同樣內容不重複另存 */
  function copy(raw) {
    try {
      if (copies().some(function (k) { return localStorage.getItem(k) === raw; })) return true;
      var k = PRE + Date.now();
      while (localStorage.getItem(k) !== null) k += '_';
      localStorage.setItem(k, raw);
      return localStorage.getItem(k) === raw;
    } catch (e) { return false; }
  }
  function lock() {
    if (locked) return;
    locked = true;
    var set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (this === localStorage && String(k) === KEY) throw new Error('原有紀錄損壞且無法另存，已停止寫入');
      return set.call(this, k, v);
    };
  }

  function clean(raw) {
    var rest = [];
    try { var v = JSON.parse(raw); if (TYPE === 'array' && Array.isArray(v)) rest = v.filter(isObject); } catch (e) { /* 整段讀不出來 */ }
    try { if (rest.length) localStorage.setItem(KEY, JSON.stringify(rest)); else localStorage.removeItem(KEY); } catch (e) { lock(); }
  }

  /* 工具讀取時略過了部分不完整的紀錄，存檔前先留一份完整原文 */
  function backup() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw === null) return true;
      var ok = copy(raw);
      if (!ok) lock();
      show();
      return ok;
    } catch (e) { return false; }
  }

  function button(text, fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.style.cssText = 'font:inherit;margin:8px 8px 0 0;padding:6px 12px;border:1px solid #5A6660;border-radius:4px;background:#fff;color:#1B2320;cursor:pointer'; b.onclick = fn; return b; }
  function show() {
    if (!document.body) return;
    var list; try { list = copies(); } catch (e) { return; }
    if (!list.length && !locked) { if (box) box.remove(); box = null; return; }
    if (!box) {
      box = document.createElement('section');
      box.id = 'record-guard'; box.setAttribute('role', 'status');
      box.style.cssText = 'margin:12px 0;padding:12px 14px;border:1px solid #B23A2E;border-radius:4px;background:#FFF8F0;color:#1B2320;font-size:15px;line-height:1.6';
      (document.querySelector('main') || document.querySelector('.wrap') || document.body).prepend(box);
    }
    var p = document.createElement('p'); p.style.margin = '0';
    p.textContent = locked ? '這個工具的本機紀錄有損壞，而且無法另存（可能是空間不足）。為避免蓋掉原始內容，這次不會儲存新紀錄。請先複製原始內容保存。'
      : '這個工具有 ' + list.length + ' 份無法完整讀取的舊紀錄，原始內容已另存在這個瀏覽器，不影響新紀錄。';
    var area = document.createElement('textarea'); area.readOnly = true; area.hidden = true; area.setAttribute('aria-label', '損壞紀錄的原始內容');
    area.style.cssText = 'width:100%;height:120px;margin-top:8px;font-size:16px;background:#fff;color:#1B2320';
    var msg = document.createElement('span'); msg.style.display = 'block';
    box.replaceChildren(p, button('複製原始內容', function () {
      var raw = locked ? [localStorage.getItem(KEY)].concat(list.map(function (k) { return localStorage.getItem(k); })) : list.map(function (k) { return localStorage.getItem(k); });
      area.value = raw.join('\n\n');
      function manual() { area.hidden = false; area.style.display = 'block'; area.select(); msg.textContent = '請手動複製下方文字。'; }
      try { navigator.clipboard.writeText(area.value).then(function () { msg.textContent = '已複製。'; }, manual); } catch (e) { manual(); }
    }));
    if (list.length) box.append(button('刪除另存的內容', function () {
      if (!confirm('刪除這 ' + list.length + ' 份另存的原始內容？刪除後無法復原。')) return;
      list.forEach(function (k) { localStorage.removeItem(k); });
      show();
    }));
    box.append(msg, area);
  }

  try {
    var raw = localStorage.getItem(KEY);
    if (raw !== null && !healthy(raw)) { if (copy(raw)) clean(raw); else lock(); }
  } catch (e) { /* 瀏覽器不允許本機儲存時，各工具會自行處理 */ }
  window.RecordGuard = { backup: backup };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
