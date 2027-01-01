/* 占星骰子頁測試：node astro-dice/tests/run-tests.js（免安裝套件，需放在主站資料夾內）。問題與紀錄都是虛構的測試資料。 */
'use strict';
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'astro-dice-records';
const open = o => openPage('astro-dice', o), recs = p => JSON.parse(p.get(KEY) || '[]');
const ask = (p, q) => { p.$('#q').value = q; p.$('#q').dispatchEvent(new p.ctx.Event('input')); return p; };
const pick = (p, v) => { p.$('#cat').value = v; p.$('#cat').dispatchEvent(new p.ctx.Event('change')); };
const go = p => { p.$('#rollBtn').click(); return p; };
const Q = '換工作之前，我最需要先看清楚什麼？';
/* 畫面上最正對觀看者的那一面（面積最大） */
const top = (p, k) => { let best = -1, v = -1; for (let i = 0; i < 12; i++) { if (p.$('#f' + k + '_' + i).getAttribute('display') !== 'inline') continue;
  const a = p.$('#p' + k + '_' + i).getAttribute('points').split(' ').map(s => s.split(',').map(Number)); let s = 0; a.forEach((m, j) => { const n = a[(j + 1) % a.length]; s += m[0] * n[1] - n[0] * m[1]; }); if (Math.abs(s) > best) { best = Math.abs(s); v = i; } } return v; };

/* 骰面與亂數 */
{
  const { AD, PLANETS, SIGNS, HOUSES, PS, CATS, Dice } = open().ctx;
  eq('行星骰 12 面：十顆行星加南北交點', PLANETS.map(x => x.n).join(), '太陽,月亮,水星,金星,火星,木星,土星,天王星,海王星,冥王星,北交點,南交點');
  eq('星座骰 12 面', SIGNS.map(x => x.n).join(), '牡羊座,金牛座,雙子座,巨蟹座,獅子座,處女座,天秤座,天蠍座,射手座,摩羯座,水瓶座,雙魚座');
  eq('宮位骰 12 面', [HOUSES.length, AD.house(0), AD.house(11)], [12, '第 1 宮', '第 12 宮']);
  eq('亂數範圍剛好是 12 的倍數，每面機會相同', [AD.TOP % 12, 2 ** 32 - AD.TOP < 12], [0, true]);
  let seq = [AD.TOP, AD.TOP + 3, 25, 0, 11]; eq('尾端的數字會重取', AD.roll(() => seq.shift()), [1, 0, 11]);
  const n = [0, 1, 2].map(() => Array(12).fill(0)), c = require('crypto').webcrypto, buf = new Uint32Array(1);
  for (let i = 0; i < 60000; i++) AD.roll(() => c.getRandomValues(buf)[0]).forEach((v, k) => n[k][v]++);
  const chi = n.map(a => a.reduce((s, x) => s + (x - 5000) ** 2 / 5000, 0)); // 自由度 11，超過 45 的機會約百萬分之五
  eq('實際擲六萬次，三顆都沒有偏向', chi.filter(x => x > 45), []);
  const len = a => Math.hypot(...a), sub = (a, b) => a.map((x, i) => x - b[i]);
  eq('骰子是正十二面體：每面五個頂點、邊長相同', new Set(Dice.B.flatMap(b => b.p.map((q, i) => len(sub(q, b.p[(i + 1) % 5])).toFixed(6)))).size, 1);
  eq('對面兩面相加是 13', Dice.N.every((a, i) => len(a.map((x, j) => x + Dice.N[11 - i][j])) < 1e-9), true);

  /* 文字齊全 */
  eq('行星×星座 144 句、類別×宮位 108 句，都不重複', [PS.length, PS.every(a => a.length === 12), new Set(PS.flat()).size, Object.values(CATS).every(x => x.h.length === 12), new Set(Object.values(CATS).flatMap(x => x.h)).size], [12, true, 144, true, 108]);
  const all = [], miss = [], heads = new Set();
  for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) for (let d = 0; d < 12; d++) for (const k in CATS) { const r = AD.read([a, b, d], Q, k); heads.add(r.head); const t = Object.values(r).join(''); all.push(t); if (/undefined|NaN|。。|，，|，。/.test(t) || Object.values(r).some(x => x.length < 8)) miss.push([a, b, d, k]); }
  eq('1,728 種組合 × 9 類都有完整解讀', [all.length, miss.length, heads.size], [15552, 0, 1728]);
  eq('沒有恐嚇或宿命字眼', all.filter(t => /大凶|凶|災|厄|報應|天譴|懲罰|注定|必定|一定會|劫|破財|血光|倒楣/.test(t)).length, 0);

  /* 問法 */
  const f = s => AD.form(s);
  eq('問法判斷', ['', Q, '我該不該換工作', '我考得過嗎', '我要留在原公司還是換工作？', '他還是會回來嗎', '我什麼時候會加薪', '主管在想什麼', '他是不是喜歡我', '今年運勢如何'].map(f), ['none', 'open', 'yes', 'yes', 'or', 'yes', 'when', 'mind', 'mind', 'broad']);
  eq('取出那件事', ['我該不該換工作', '這個月搬家可以嗎？', '我什麼時候會加薪', '要多久才會復合', '幾月搬家好'].map(AD.topic), ['我換工作', '這個月搬家', '我加薪', '復合', '搬家']);
  eq('「該不該學…」歸到學習', ['我該不該學畫畫', '跟同學吵架了'].map(AD.guessCat), ['study', 'people']);
  const ex = Object.keys(CATS).flatMap(k => CATS[k].ex.map(s => [k, s]));
  eq('範例問題：不被挑毛病、會歸到自己的類別', ex.filter(([k, s]) => AD.hint(s, k, CATS) || AD.guessCat(s) !== k || AD.serious(s, '')), []);
  const go2 = ['我該不該換工作', '留下還是離開公司', '我什麼時候會加薪', '他是不是喜歡我', '今年運勢如何', '我可以相信他嗎'].flatMap(s => AD.hint(s, 'other', CATS).go);
  eq('建議的問法本身都合格', go2.filter(s => AD.hint(s, 'other', CATS)), []);
  eq('不替人判定是非、選邊、給日期或猜心', ['我該不該換工作', '留下還是離開公司', '我什麼時候會加薪', '他是不是喜歡我'].map(s => /不判斷是或不是|不替你選邊|不給日期|看不到/.test(AD.read([0, 0, 0], s, 'other').ask)), [true, true, true, true]);
  eq('重大事項與危機字詞', ['我要開刀嗎', '該買股票嗎', '要提告嗎', '我不想活了', '朋友說他想死，我怎麼陪', '活著好累', '我不想活動', '想死你了', '週末爬山好嗎'].map(s => AD.serious(s, '')), ['med', 'inv', 'law', 'crisis', 'crisis', 'crisis', '', '', '']);
}

/* 擲一次（沒有動畫時） */
{
  const p = go(ask(open({ random: [4, 1, 9] }), Q));
  eq('骰面標示、紀錄', [[0, 1, 2].map(k => p.text('#lab' + k)), recs(p).map(r => [r.q, r.cat, r.d])], [['火星', '金牛座', '第 10 宮'], [[Q, 'work', [4, 1, 9]]]]);
  eq('畫出來朝上的面與結果一致', [0, 1, 2].map(k => top(p, k)), [4, 1, 9]);
  eq('解讀合成一句，並對照問題和類別', [p.text('#rHead'), p.text('#rAsk').includes('換工作之前'), p.text('#rWhere').startsWith('放到工作上看')], ['主動爭取，一步一步來，對準長遠的目標。', true, true]);
  eq('結束後鎖住問題、換成下一件事', [p.$('#rollBtn').hidden, p.$('#nextBtn').hidden, p.$('#q').disabled], [true, false, true]);
  pick(p, 'money'); eq('改類別立刻重讀，紀錄跟著改，不新增', [p.text('#rWhere').startsWith('放到錢的事上看'), recs(p)[0].cat, recs(p).length], [true, 'money', 1]);
  p.$('#copyBtn').click(); eq('複製內容完整', ['所問：' + Q, '行星骰（什麼）：火星', '星座骰（怎麼）：金牛座', '宮位骰（哪裡）：第 10 宮', '不要判斷是或不是'].filter(s => !p.copied[0].includes(s)), []);
  p.$('#nextBtn').click(); eq('問下一件事：清空', [p.$('#q').value, p.$('#q').disabled, p.$('#result').hidden, p.text('#lab0')], ['', false, true, '什麼']);
  ask(p, '換工作之前我最需要先看清楚什麼'); eq('同一句話問過會提醒，但不擋', [p.text('#qHint').includes('火星、金牛座、第 10 宮'), !p.$('#rollBtn').disabled], [true, true]);
}
/* 每一面都擲一次，確認畫面、文字一致 */
{
  const bad = [];
  for (let v = 0; v < 12; v++) { const p = go(open({ random: [v, 11 - v, (v + 5) % 12] })), d = recs(p)[0].d; if (JSON.stringify([0, 1, 2].map(k => top(p, k))) !== JSON.stringify(d) || d[0] !== v) bad.push(v); }
  eq('36 個面逐一擲出，畫面都對', bad, []);
}
/* 有動畫時 */
{
  const run = (hidden) => {
    const p = open({ random: [6, 2, 11] }), q = [], timers = [], order = [];
    Object.assign(p.ctx, { matchMedia: () => ({ matches: false }), requestAnimationFrame: f => q.push(f), setTimeout: f => timers.push(f), clearTimeout() {} });
    go(ask(p, Q)); const saved0 = recs(p).length, busy = p.$('#rollBtn').disabled; p.$('#rollBtn').click();
    let ms = 0, n = 0; if (hidden) timers[0](); else while (q.length && n++ < 400) { q.shift()(ms += 16); const s = [0, 1, 2].filter(k => p.text('#lab' + k)).join(''); if (order[order.length - 1] !== s) order.push(s); }
    return [saved0, busy, hidden ? '' : order.join('/'), [0, 1, 2].map(k => top(p, k)), recs(p).length, recs(p)[0].d, /NaN|undefined/.test(p.$$('#dice g').map(e => e.getAttribute('transform')).join())];
  };
  eq('動畫：行星、星座、宮位依序停下，停的面就是結果，只存一筆', run(false), [0, true, '/0/01/012', [6, 2, 11], 1, [6, 2, 11], false]);
  eq('分頁切到背景：時間到直接顯示同一個結果', run(true), [0, true, '', [6, 2, 11], 1, [6, 2, 11], false]);
}
/* 提醒與安全 */
{
  const p = ask(open({ random: [0, 0, 0] }), '我該不該換工作'); eq('是非題：提示並附可點的問法', [p.text('#qHint').includes('不回答「是」或「不是」'), p.$$('#qHint .chip').length], [true, 2]);
  p.$('#qHint .chip').click(); eq('點建議會帶入', [p.$('#q').value, p.$$('#qHint .chip').length], ['關於「我換工作」，我最需要留意什麼？', 0]);
  const m = go(ask(open({ random: [0, 0, 0] }), '這個手術我可以怎麼準備')); eq('手術：請聽醫師，改用健康類解讀', [m.text('#rWarn').includes('醫師'), m.text('#rWhere').startsWith('放到生活習慣上看')], [true, true]);
  const c = go(ask(open({ random: [0, 0, 0] }), '我不想活了')); eq('危機字詞：不擲、給專線、不存', [c.text('#stop').includes('1925') && c.text('#stop').includes('1995'), c.$('#stop').hidden, c.$('#result').hidden, recs(c).length], [true, false, true, 0]);
  const h = go(ask(open({ random: [0, 0, 0] }), '<img src=x onerror=alert(1)>')); eq('問題只當文字顯示', [h.$$('#rAsk img').length, h.$$('#records img').length, h.text('#records').includes('<img')], [0, 0, true]);
  const e = go(open({ random: [0, 0, 0] })); eq('沒寫問題也能擲', [e.text('#rAsk').startsWith('你問的是心裡那件事'), recs(e)[0].q], [true, '']);
}
/* 紀錄 */
{
  const p = go(ask(open({ random: [0, 1, 2, 3, 4, 5] }), '甲的事我可以怎麼做')); p.$('#nextBtn').click(); go(ask(p, '乙的事我可以怎麼做'));
  eq('新紀錄在前', recs(p).map(r => r.q[0]), ['乙', '甲']);
  p.$('#note1').value = '後來順利'; p.$('#note1').dispatchEvent(new p.ctx.Event('change')); eq('寫後來怎麼了，記到對的那筆', recs(p).map(r => r.note), ['', '後來順利']);
  p.$$('#records button')[2].click(); eq('看舊紀錄，不新增', [p.text('#lab0'), top(p, 2), p.$('#q').value[0], recs(p).length], ['太陽', 2, '甲', 2]);
  const x = p.$$('#records button')[1]; x.click(); eq('刪除要按兩次', [recs(p).length, x.textContent], [2, '確定刪除']); x.click(); eq('刪掉的是那一筆', recs(p).map(r => r.q[0]), ['甲']);
}
{
  const p = open({ random: [0, 1, 2] }); p.$('#keep').checked = false; go(ask(p, '不想存的手術該不該做'));
  eq('不勾選就不存問題，只留問法和提醒記號', [recs(p)[0].q, recs(p)[0].f, recs(p)[0].sr, p.get(KEY).includes('不想存')], ['', 'yes', 'med', false]);
  const r0 = open({ store: { [KEY]: p.get(KEY) } }); r0.$$('#records button')[0].click(); eq('重看沒存文字的紀錄，提醒還在', [r0.text('#rWarn').includes('醫師'), r0.text('#rAsk').includes('不判斷是或不是')], [true, true]);
  const good = { t: 1, q: '', cat: 'work', d: [0, 0, 0], note: '' }, full = JSON.stringify(Array.from({ length: 100 }, (_, i) => ({ ...good, t: i + 1 })));
  const f = go(open({ store: { [KEY]: full }, random: [1, 1, 1] })); eq('最多留 100 筆', [recs(f).length, recs(f)[0].d], [100, [1, 1, 1]]);
  const n = go(open({ limit: 10, random: [1, 1, 1] })); eq('存不進去：有提示，結果照常', [n.text('#recErr').includes('沒有存成功'), n.text('#lab0')], [true, '月亮']);
  const cut = '[{"t":1', r = go(open({ store: { [KEY]: cut }, random: [1, 1, 1] })); eq('損壞紀錄：原文另存，新紀錄照常', [r.damaged(KEY), recs(r).length], [[cut], 1]);
  const mix = JSON.stringify([good, { ...good, t: 2, d: [0, 12, 0] }]), s = go(open({ store: { [KEY]: mix }, random: [1, 1, 1] })); eq('只有一筆壞掉：完好的留下，原文另存', [s.damaged(KEY), recs(s).length], [[mix], 2]);
  const u = open(); eq('紀錄鍵名與程式相同', [u.scripts[0].getAttribute('data-key'), u.ctx.KEY], [KEY, KEY]);
  eq('來源都是 https 連結', u.$$('#sources a').map(a => a.getAttribute('href').startsWith('https://')), Array(7).fill(true));
}
done();
