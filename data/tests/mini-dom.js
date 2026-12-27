/* 測試用的最小假瀏覽器（免安裝套件）：解析整個頁面，依序執行其中的程式，讓測試可以點按鈕、輸入欄位、讀畫面。
   只支援測試用得到的部分，不含版面、樣式與真實的朗讀軟體。
   用法：const p = openPage('rune', { store: { 鍵名: 原文 }, limit: 可用字數, now: ISO 時間, random: [依序取用的整數…] }) */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..', '..');
const VOID = ['area', 'br', 'hr', 'img', 'input', 'link', 'meta'], RAW = ['script', 'style', 'textarea', 'title'];
const decode = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[k]);

class El {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.up = null; this.on = {}; this.style = {}; this.val = null; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = v; }
  get dataset() { const d = {}; for (const k in this.attrs) if (k.startsWith('data-')) d[k.slice(5)] = this.attrs[k]; return d; }
  get classList() {
    const list = () => this.className.split(/\s+/).filter(Boolean), put = a => { this.className = a.join(' '); };
    return { contains: c => list().includes(c), add: c => { if (!list().includes(c)) put([...list(), c]); }, remove: c => put(list().filter(x => x !== c)),
      toggle(c, on = !list().includes(c)) { if (on) this.add(c); else this.remove(c); } };
  }
  get textContent() { return this.kids.map(k => typeof k === 'string' ? k : k.textContent).join(''); }
  set textContent(v) { this.kids = v === '' ? [] : [String(v)]; }
  get innerHTML() { return this.html || ''; } // 只回傳最後一次寫入的內容
  set innerHTML(v) { this.html = v; this.kids = []; parse(v, this); }
  get value() { if (this.val !== null) return this.val; if (this.tag === 'select') { const o = this.querySelectorAll('option')[0]; return o ? o.value : ''; } return this.getAttribute('value') ?? (this.tag === 'textarea' ? this.textContent : ''); }
  set value(v) { this.val = String(v); }
  add(...a) { for (const k of a) { if (k instanceof El) { k.remove(); k.up = this; } this.kids.push(k); } }
  append(...a) { this.add(...a); } appendChild(k) { this.add(k); return k; }
  prepend(k) { this.add(k); this.kids.unshift(this.kids.pop()); }
  replaceChildren(...a) { this.kids = []; this.add(...a); }
  remove() { if (this.up) this.up.kids = this.up.kids.filter(k => k !== this); this.up = null; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  dispatchEvent(e) { if (!e.target) e.target = this; if (this['on' + e.type]) this['on' + e.type](e); (this.on[e.type] || []).forEach(f => f.call(this, e)); return !e.defaultPrevented; }
  click() { if (!this.disabled) this.dispatchEvent(new Ev('click')); }
  focus() {} select() {} scrollIntoView() {}
  all() { return this.kids.filter(k => k instanceof El).flatMap(k => [k, ...k.all()]); }
  querySelectorAll(sel) { return this.all().filter(e => matches(e, sel.trim().split(/\s+/))); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
class Ev { constructor(type, o = {}) { Object.assign(this, o, { type, defaultPrevented: false }); } preventDefault() { this.defaultPrevented = true; } }

/* 選擇器：標籤、#id、.class、[屬性] 與其組合，以空白表示內層 */
function matches(e, parts) {
  const last = parts[parts.length - 1], bits = last.match(/^[a-z0-9]+|#[\w-]+|\.[\w-]+|\[[\w-]+(?:="[^"]*")?\]/g);
  if (!bits || bits.join('') !== last) throw new Error('假瀏覽器不支援的選擇器：' + last);
  const ok = bits.every(b => {
    if (b[0] === '#') return e.id === b.slice(1);
    if (b[0] === '.') return e.classList.contains(b.slice(1));
    if (b[0] === '[') { const [, k, v] = b.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/); return v === undefined ? k in e.attrs : e.attrs[k] === v; }
    return e.tag === b;
  });
  if (!ok || parts.length === 1) return ok;
  for (let u = e.up; u; u = u.up) if (matches(u, parts.slice(0, -1))) return true;
  return false;
}
function parse(html, top) {
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:\s*=\s*"[^"]*")?)*)\s*(\/?)>/gi;
  let at = top, pos = 0, m;
  while ((m = re.exec(html))) {
    if (m.index > pos) at.kids.push(decode(html.slice(pos, m.index)));
    pos = re.lastIndex;
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) { let u = at; while (u !== top && u.tag !== tag) u = u.up; if (u !== top) at = u.up; continue; }
    const e = new El(tag);
    for (const a of m[3].matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)) e.attrs[a[1]] = decode(a[2] || '');
    for (const k of ['checked', 'disabled', 'hidden']) e[k] = k in e.attrs;
    e.up = at; at.kids.push(e);
    if (RAW.includes(tag)) { const end = html.indexOf('</' + tag, pos); e.kids.push(tag === 'script' ? html.slice(pos, end) : decode(html.slice(pos, end))); pos = re.lastIndex = html.indexOf('>', end) + 1; }
    else if (!VOID.includes(tag) && !m[4]) at = e;
  }
  if (pos < html.length) at.kids.push(decode(html.slice(pos)));
}

function openPage(dir, { store = {}, limit = Infinity, now = '2026-01-02T04:00:00Z', random = [] } = {}) {
  const doc = new El('#document'); parse(fs.readFileSync(path.join(root, dir, 'index.html'), 'utf8'), doc);
  class Storage {
    getItem(k) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; }
    setItem(k, v) {
      const used = Object.keys(this).reduce((n, x) => n + (x === k ? 0 : this[x].length), 0);
      if (used + String(v).length > limit) throw new Error('QuotaExceededError');
      this[k] = String(v);
    }
    removeItem(k) { delete this[k]; }
  }
  const ls = Object.assign(new Storage(), store), fixed = new Date(now).getTime(), copied = [], queue = [...random];
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
  const document = { body: doc.querySelector('body'), currentScript: null, readyState: 'loading', addEventListener: (t, f) => doc.addEventListener(t, f), createElement: t => new El(t),
    getElementById: id => doc.querySelector('#' + id), querySelector: s => doc.querySelector(s), querySelectorAll: s => doc.querySelectorAll(s) };
  const ctx = vm.createContext({ document, Storage, localStorage: ls, Date: FakeDate, Event: Ev, console, confirm: () => true,
    navigator: { clipboard: { writeText(s) { copied.push(s); return { then(f) { f(); } }; } } } });
  ctx.window = ctx;
  if (queue.length) ctx.crypto = { getRandomValues(a) { if (!queue.length) throw new Error('指定的亂數不夠用'); a[0] = queue.shift(); return a; } };
  const scripts = doc.querySelectorAll('script');
  for (const s of scripts) {
    document.currentScript = s;
    const src = s.getAttribute('src');
    vm.runInContext(src ? fs.readFileSync(path.join(root, dir, src), 'utf8') : s.textContent, ctx, { filename: dir + '/' + (src || 'index.html') });
  }
  document.currentScript = null; document.readyState = 'complete'; doc.dispatchEvent(new Ev('DOMContentLoaded'));
  return { ctx, ls, copied, scripts, $: s => doc.querySelector(s), $$: s => doc.querySelectorAll(s), text: s => { const e = doc.querySelector(s); return e ? e.textContent : null; },
    key(e, key) { const ev = new Ev('keydown', { key }); e.dispatchEvent(ev); return ev.defaultPrevented; },
    get: k => ls.getItem(k), damaged: k => Object.keys(ls).filter(x => x.startsWith(k + '-damaged-')).map(x => ls[x]) };
}

/* 計數與比對 */
function counter() {
  let pass = 0, fail = 0;
  return {
    eq(name, a, b) {
      const x = JSON.stringify(a), y = JSON.stringify(b);
      if (x === y) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + '\n     實際 ' + x + '\n     預期 ' + y); }
    },
    done() { console.log('\n通過 ' + pass + '，失敗 ' + fail); process.exitCode = fail ? 1 : 0; }
  };
}
module.exports = { openPage, counter };
