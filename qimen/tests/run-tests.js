/* 奇門遁甲排盤頁測試：node qimen/tests/run-tests.js（免安裝套件，用最小的假 DOM 執行頁面內的程式） */
'use strict';
process.env.TZ = 'Asia/Taipei';
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const guard = fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'record-guard.js'), 'utf8');
const KEY = 'qimen-records';
let pass = 0, fail = 0;
function eq(name, a, b) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x === y) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + '\n     實際 ' + x + '\n     預期 ' + y); }
}
function open({ raw = null } = {}) {
  const els = {};
  const make = () => {
    const cls = new Set();
    return { value: '', dataset: {}, on: {}, children: [], textContent: '', innerHTML: '', style: {},
      classList: { toggle(c, v) { if (v) cls.add(c); else cls.delete(c); }, contains: c => cls.has(c) },
      appendChild(k) { this.children.push(k); }, addEventListener(t, f) { this.on[t] = f; },
      querySelector() { return make(); }, focus() {}, select() {} };
  };
  const $ = id => els[id] || (els[id] = make());
  class Storage {
    getItem(k) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; }
    setItem(k, v) { this[k] = String(v); }
    removeItem(k) { delete this[k]; }
  }
  const ls = new Storage(); if (raw !== null) ls[KEY] = raw;
  const fixed = new Date('2026-12-28T02:00:00Z').getTime();
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
  const ctx = vm.createContext({ Date: FakeDate, Storage, localStorage: ls, navigator: {},
    document: { currentScript: { dataset: { key: KEY, type: 'array' } }, body: null,
      getElementById: $, createElement: make, createTextNode: t => ({ textContent: t }),
      querySelectorAll: () => [] },
    scrollTo() {} });
  ctx.window = ctx;
  vm.runInContext(guard, ctx);
  vm.runInContext(code, ctx);
  return { $, ctx, Q: ctx.Qimen, main: () => ls.getItem(KEY),
    copies: () => Object.keys(ls).filter(k => k.startsWith(KEY + '-damaged-')).map(k => ls[k]) };
}
const cell = (ch, p) => { const c = ch.cells[p]; return [c.god, c.star, c.door, c.tian + '/' + c.di]; };

/* 範例一：2026-12-02 10:00 台北，拆補法（sonaorbit.app 手排範例） */
{
  const p = open(), r = p.Q.compute(2026, 12, 2, 10, 0, 8);
  eq('範例一 四柱', r.pillars, ['丙午', '己亥', '庚戌', '辛巳']);
  eq('範例一 節氣局數', [r.term, r.dun, r.ju, r.yuan, r.futou], ['小雪', '陰', 5, '上元', '己酉']);
  eq('範例一 值符值使', [r.chart.zhifuStar, r.chart.zhifuPal, r.chart.zhishiDoor, r.chart.zhishiPal], ['天輔', 2, '杜門', 6]);
  eq('範例一 坎一', cell(r.chart, 1), ['玄武', '天柱', '景門', '丙/壬']);
  eq('範例一 坤二', cell(r.chart, 2), ['值符', '天輔', '生門', '己/辛']);
  eq('範例一 震三', cell(r.chart, 3), ['六合', '天蓬', '驚門', '壬/庚']);
  eq('範例一 巽四', cell(r.chart, 4), ['太陰', '天任', '開門', '丁/己']);
  eq('範例一 乾六', cell(r.chart, 6), ['九地', '天芮·天禽', '杜門', '辛戊/乙']);
  eq('範例一 兌七', cell(r.chart, 7), ['九天', '天英', '傷門', '癸/丙']);
  eq('範例一 艮八', cell(r.chart, 8), ['白虎', '天心', '死門', '乙/丁']);
  eq('範例一 離九', cell(r.chart, 9), ['螣蛇', '天沖', '休門', '庚/癸']);
  eq('範例一 中五地盤', r.chart.earth[5], '戊');
}
/* 範例二：小滿上元陽遁五局己巳時（yan369.ai 完整範例盤） */
{
  const p = open(), ch = p.Q.chartFromJu('陽', 5, 5); // 己巳 idx=5
  eq('範例二 值符值使', [ch.zhifuStar, ch.zhifuPal, ch.zhishiDoor, ch.zhishiPal], ['天芮（天禽）', 6, '死門', 1]);
  eq('範例二 巽四', cell(ch, 4), ['白虎', '天任', '休門', '辛/乙']);
  eq('範例二 離九', cell(ch, 9), ['玄武', '天沖', '生門', '丙/壬']);
  eq('範例二 坤二', cell(ch, 2), ['九地', '天輔', '傷門', '乙/丁']);
  eq('範例二 震三', cell(ch, 3), ['六合', '天蓬', '開門', '癸/丙']);
  eq('範例二 兌七', cell(ch, 7), ['九天', '天英', '杜門', '壬/庚']);
  eq('範例二 艮八', cell(ch, 8), ['太陰', '天心', '驚門', '己/辛']);
  eq('範例二 坎一', cell(ch, 1), ['螣蛇', '天柱', '死門', '庚/癸']);
  eq('範例二 乾六', cell(ch, 6), ['值符', '天芮·天禽', '景門', '丁戊/己']);
}
/* 範例三：陽遁三局甲子日丁卯時、陰遁七局同條件（divinationhub.tw 案例 A/B） */
{
  const p = open(), a = p.Q.chartFromJu('陽', 3, 3), b = p.Q.chartFromJu('陰', 7, 3); // 丁卯 idx=3
  eq('範例三A 離九', cell(a, 9), ['值符', '天沖', '開門', '戊/丁']);
  eq('範例三A 乾六', cell(a, 6), ['六合', '天芮·天禽', '傷門', '乙庚/辛']);
  eq('範例三A 坎一', cell(a, 1), ['白虎', '天柱', '杜門', '壬/丙']);
  eq('範例三A 值使', [a.zhishiDoor, a.zhishiPal], ['傷門', 6]);
  eq('範例三B 值符值使', [b.zhifuStar, b.zhifuPal, b.zhishiDoor, b.zhishiPal], ['天柱', 1, '驚門', 4]);
  eq('範例三B 地盤', [b.earth[7], b.earth[6], b.earth[5], b.earth[1]], ['戊', '己', '庚', '丁']);
}
/* 內部一致性：十八局 × 六十時辰抽樣 */
{
  const p = open(); let ok = true, bad = '';
  for (const dun of ['陽', '陰']) for (let ju = 1; ju <= 9; ju++) for (let h = 0; h < 60; h++) {
    const ch = p.Q.chartFromJu(dun, ju, h);
    const earth = Object.values(ch.earth), doors = [], gods = [], stars = [];
    [1, 8, 3, 4, 9, 2, 7, 6].forEach(pal => { const c = ch.cells[pal]; doors.push(c.door); gods.push(c.god); stars.push(c.starName); });
    if (new Set(earth).size !== 9 || new Set(doors).size !== 8 || new Set(gods).size !== 8 || new Set(stars).size !== 8) {
      ok = false; bad = dun + ju + '局 時序' + h; }
    if (ch.cells[ch.zhifuPal].god !== '值符' || ch.cells[ch.zhishiPal].door !== ch.zhishiDoor) {
      ok = false; bad = '值符值使 ' + dun + ju + '局 時序' + h; }
  }
  eq('一致性 十八局六十時辰' + (bad ? '（' + bad + '）' : ''), ok, true);
}
/* 定局表內部規律：陽遁每元加六、陰遁每元減六 */
{
  const p = open(); let ok = true;
  p.Q.TERMS.forEach(t => { const d = t[2] === '陽' ? 6 : -6;
    if (((t[3][0] - 1 + d) % 9 + 9) % 9 + 1 !== t[3][1]) ok = false;
    if (((t[3][1] - 1 + d) % 9 + 9) % 9 + 1 !== t[3][2]) ok = false; });
  eq('定局表 三元遞進規律', ok, true);
}
/* 交節警告：冬至交節當日應警告，節氣中段不警告 */
{
  const p = open();
  eq('交節警告 冬至日', p.Q.compute(2026, 12, 22, 12, 0, 8).warn, true);
  eq('交節警告 節氣中段', p.Q.compute(2026, 12, 2, 10, 0, 8).warn, false);
}
/* 紀錄：排盤存入、損壞紀錄備份不被覆蓋 */
{
  const p = open();
  p.$('dtInput').value = '2026-12-02T10:00'; p.$('castBtn').on.click();
  eq('紀錄 存入一筆', JSON.parse(p.main()).length, 1);
  eq('紀錄 摘要', JSON.parse(p.main())[0].summary, '陰遁5局・丙午 己亥 庚戌 辛巳');
  const p2 = open({ raw: '{損壞' });
  p2.$('dtInput').value = '2026-12-02T10:00'; p2.$('castBtn').on.click();
  eq('損壞紀錄 原文備份保留', p2.copies(), ['{損壞']);
  eq('損壞紀錄 新紀錄寫入原鍵', JSON.parse(p2.main()).length, 1);
}
/* 複製 fallback：無 clipboard 時顯示可選取文字框 */
{
  const p = open();
  p.$('dtInput').value = '2026-12-02T10:00'; p.$('qInput').value = '測試問題'; p.$('castBtn').on.click();
  p.$('copyBtn').on.click();
  eq('複製 fallback 顯示文字框', p.$('copyBox').innerHTML.includes('textarea'), true);
}
/* 鍵盤：宮位為 button 且有 focus-visible 樣式 */
eq('鍵盤 宮位 button', html.includes('<button type="button" class="palace"'), true);
eq('鍵盤 focus outline', html.includes('.palace:focus-visible'), true);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
