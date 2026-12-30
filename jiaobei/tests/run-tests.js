/* 擲杯頁測試：node jiaobei/tests/run-tests.js（免安裝套件，需放在主站資料夾內）。問題與紀錄都是虛構的測試資料。 */
'use strict';
const { openPage, counter } = require('../../data/tests/mini-dom.js');
const { eq, done } = counter(), KEY = 'jiaobei-records';
const open = o => openPage('jiaobei', o), recs = p => JSON.parse(p.get(KEY) || '[]');
const S = [1, 0], X = [1, 1], Y = [0, 0]; // 1 平、0 凸
const ask = (p, q) => { p.$('#q').value = q; p.$('#q').dispatchEvent(new p.ctx.Event('input')); return p; };
const pick = (p, id, v) => { p.$('#' + id).value = v; p.$('#' + id).dispatchEvent(new p.ctx.Event('change')); };
const three = p => { p.$('#m3').checked = true; p.$('#m1').checked = false; p.$('#m3').dispatchEvent(new p.ctx.Event('change')); return p; };
const go = p => { p.$('#throwBtn').click(); return p; };

/* 規則 */
{
  const { JB, CATS, INTENTS, DIR } = open().ctx, k = JB.kind;
  eq('一平一凸＝聖筊、兩平＝笑筊、兩凸＝陰筊', [[1, 0], [0, 1], X, Y].map(k), ['s', 's', 'x', 'y']);
  eq('一次為定：擲一次就結束', [JB.over(1, []), JB.over(1, [S]), JB.over(1, [Y])], [false, true, true]);
  eq('連三聖筊：不是聖筊就停，滿三次才成立', [[S], [S, S], [S, S, S], [X], [S, Y]].map(t => JB.over(3, t)), [false, false, true, true, true]);
  /* 機率：把所有正反組合列出來數，不用公式 */
  let c = { s: 0, x: 0, y: 0 }, s3 = 0; const two = [[0, 0], [0, 1], [1, 0], [1, 1]];
  two.forEach(t => c[k(t)]++); two.forEach(a => two.forEach(b => two.forEach(d => { if ([a, b, d].every(t => k(t) === 's')) s3++; })));
  const p = JB.prob(.5);
  eq('兩面各半：聖 1/2、笑 1/4、陰 1/4、連三聖 1/8', [p.s, p.x, p.y, p.s3], [c.s / 4, c.x / 4, c.y / 4, s3 / 64]);
  eq('任何平面機率下，三種加起來都是 1', Array.from({ length: 41 }, (_, i) => JB.prob(.3 + i / 100)).every(o => Math.abs(o.s + o.x + o.y - 1) < 1e-12), true);
  const q = JB.prob(.6); eq('平面 60%：聖 48%、笑 36%、陰 16%', [q.s, q.x, q.y].map(v => Math.round(v * 100)), [48, 36, 16]);

  const types = s => JB.check(s).map(x => x.t).join();
  eq('問法檢查', ['這個月搬家可以嗎', '我要留在原公司還是換工作？', '我什麼時候會加薪', '我是不是不要換工作', '今年好不好', '我要不要換工作', '他還是會回來嗎', '他是不是在生氣', ''].map(types), ['', 'or', 'open', 'neg', 'broad', 'time', 'time', '', '']);
  eq('二選一拆成兩句', JB.check('我要留在原公司還是換工作？')[0].go, ['這次選「留在原公司」，好嗎？', '這次選「換工作」，好嗎？']);
  eq('否定改正面，「該不該」本身不動', [JB.check('我是不是不要換工作')[0].go, JB.check('我該不該不要理他')[0].go], [['我是不是要換工作'], ['我該不該要理他']]);
  eq('範例問題本身都不會被挑毛病', Object.values(CATS).flatMap(c => c.ex).filter(s => types(s) || JB.serious(s, '')), []);
  eq('範例問題會自動歸到自己的類別', Object.keys(CATS).flatMap(c => CATS[c].ex.map(s => [c, JB.guessCat(s), s])).filter(x => x[0] !== x[1]), []);
  eq('自動判斷問法種類', ['會不會被裁員', '我可以換工作嗎', '我考得過嗎', '他是不是在生氣', '我是不是該換工作'].map(JB.guessIntent), ['fear', 'act', 'hope', 'fact', 'act']);
  const d = (q, it) => ['s', 'x', 'y'].map(r => JB.direction(q, it, r));
  eq('方向：想做的事', d('這個月搬家可以嗎', 'act'), ['go', 'unclear', 'hold']);
  eq('方向：擔心的事，聖筊是多準備、陰筊是放寬心', d('這個月會被罵嗎', 'fear'), ['care', 'unclear', 'ease']);
  eq('方向：擔心的事用否定句問，要反過來', d('這個月不會被罵吧', 'fear'), ['ease', 'unclear', 'care']);
  eq('方向：否定句得陰筊，不當成催人去做', d('這個月不要搬家好嗎', 'act'), ['hold', 'unclear', 'unclear']);
  eq('方向：二選一與開放題，不給是或不是', [d('我要留下還是離開', 'act'), d('我什麼時候會加薪', 'hope')], [Array(3).fill('unclear'), Array(3).fill('unclear')]);
  eq('方向：確認事實，一律請對照事實', d('他是不是在生氣', 'fact'), ['check', 'unclear', 'check']);
  eq('重大事項與危機字詞', ['我要開刀嗎', '該買股票嗎', '要提告嗎', '我不想活了', '週末爬山好嗎'].map(q => JB.serious(q, '')), ['med', 'inv', 'law', 'crisis', '']);
  /* 每一種組合都要有文字，也不能有恐嚇字眼 */
  const miss = [], all = [];
  for (const c in CATS) for (const f in DIR) { const t = CATS[c][f]; if (!t || t.length < 20) miss.push([c, f]); all.push(t); }
  for (const q of ['', '這個月搬家可以嗎', '我要不要換工作', '我不要去好嗎', '留下還是離開', '為什麼這樣']) for (const [it] of INTENTS) for (const r of 'sxy') { const t = JB.literal(q, it, r); if (!t || /undefined|NaN/.test(t)) miss.push([q, it, r]); all.push(t); }
  eq('每種類別、方向、筊象都有解讀', miss, []);
  eq('解讀裡沒有恐嚇或宿命字眼', all.filter(t => /大凶|災|厄|報應|天譴|懲罰|注定|必定|一定會|劫|破財|血光/.test(t)), []);
  eq('不重複的類別解讀有 54 段', new Set(Object.values(CATS).flatMap(c => Object.keys(DIR).map(f => c[f]))).size, 54);
}

/* 畫面：一次為定 */
{
  const p = go(ask(open({ random: S }), '我這個月搬家可以嗎？'));
  eq('聖筊：名稱、落地標示、解讀、紀錄', [p.text('#say'), p.text('#lab0'), p.text('#lab1'), p.text('#rName'), p.text('#rDir'), recs(p).map(r => [r.q, r.cat, r.it, r.mode, r.th])],
    ['聖筊', '平面朝上', '凸面朝上', '聖筊：應允', '搬家住所：可以往前走', [['我這個月搬家可以嗎？', 'home', 'act', 1, [S]]]]);
  eq('畫出的面與結果一致', [0, 1].map(i => [p.$('#flat' + i).getAttribute('display'), p.$('#dome' + i).getAttribute('display')]), [['inline', 'none'], ['none', 'inline']]);
  eq('結束後不能再擲同一輪', [p.$('#throwBtn').hidden, p.$('#q').disabled], [true, true]);
  pick(p, 'cat', 'work'); eq('改類別立刻重新解讀，紀錄跟著改', [p.text('#rDir'), recs(p)[0].cat, recs(p).length], ['工作事業：可以往前走', 'work', 1]);
  p.$('#copyBtn').click(); eq('複製內容完整', ['所問：我這個月搬家可以嗎？', '第 1 次 聖筊（平面朝上、凸面朝上）', '規矩：一次為定'].filter(s => !p.copied[0].includes(s)), []);
  p.$('#nextBtn').click(); eq('問下一件事：清空、可再輸入', [p.$('#q').value, p.$('#q').disabled, p.$('#result').hidden, p.$('#throwBtn').hidden, p.text('#lab0')], ['', false, true, false, '']);
  ask(p, '我這個月搬家可以嗎'); eq('同一句話擲過會提醒，但不擋', [p.text('#qHint').includes('擲過，結果是聖筊'), !p.$('#throwBtn').disabled], [true, true]);
}
{
  const p = go(ask(open({ random: [...X, ...Y] }), '我這週找他談，適合嗎？'));
  eq('笑筊：不當成好壞，附改問建議', [p.text('#rName'), p.text('#rDir').includes('先把問題整理清楚'), p.$$('#rFix .chip').length > 0, p.text('#nextBtn')], ['笑筊：還沒有答案', true, true, '改一改再問']);
  p.$('#nextBtn').click(); eq('改一改再問會保留原句', p.$('#q').value, '我這週找他談，適合嗎？');
  go(p); eq('陰筊', [p.text('#rName'), recs(p).length], ['陰筊：不贊成', 2]);
}
{
  const p = go(ask(open({ random: S }), '我要留下還是離開公司？'));
  eq('二選一硬擲：說明對不上，不叫人往前走', [p.text('#rLit').includes('兩個選項'), p.text('#rDir').includes('可以往前走'), p.$$('#rFix .chip').length], [true, false, 2]);
  p.$('#rFix .chip').click(); eq('按建議問法會帶入並重新開始', [p.$('#q').value, p.$('#result').hidden], ['這次選「留下」，好嗎？', true]);
}
{
  const p = go(ask(open({ random: S }), '我這個月動手術好嗎？'));
  eq('手術：請聽醫師，改用健康類解讀', [p.text('#rWarn').includes('醫師'), p.text('#rDir').startsWith('身心健康')], [true, true]);
  const q = go(ask(open({ random: S }), '我不想活了')); eq('危機字詞：不擲、給專線、不存', [q.text('#stop').includes('1925'), q.text('#say'), recs(q).length], [true, '平面朝上，捧在手心', 0]);
  const r = go(open({ random: Y })); eq('沒寫問題也能擲', [r.text('#rLit').startsWith('你問的是你心裡問的那件事'), recs(r)[0].q], [true, '']);
  const h = go(ask(open({ random: S }), '<img src=x onerror=alert(1)>')); eq('問題只當文字顯示', [h.$$('#rLit img').length, h.$$('#records img').length, h.text('#records').includes('<img')], [0, 0, true]);
}

/* 畫面：連三聖筊 */
{
  const p = go(ask(three(open({ random: [...S, 0, 1, ...S] })), '我這個月搬家可以嗎'));
  eq('第一次聖筊：還沒結束、不出解析、不存', [p.$('#result').hidden, p.text('#throwBtn'), recs(p).length, p.$('#q').disabled], [true, '擲第 2 次', 0, true]);
  go(p); go(p); eq('連三聖筊成立，只存一筆', [p.text('#rName'), p.text('#rMode').includes('算成立'), recs(p).length, recs(p)[0].th.length], ['連三聖筊：應允', true, 1, 3]);
  const q = go(go(ask(three(open({ random: [...S, ...Y] })), '我這個月搬家可以嗎')));
  eq('第二次陰筊就停', [q.text('#rMode').includes('第 2 次是陰筊'), q.text('#rMode').includes('沒有成立'), q.$$('#dots li').map(e => e.textContent), q.$('#throwBtn').hidden], [true, true, ['聖筊', '陰筊', '沒有擲'], true]);
  eq('設定會記住', JSON.parse(q.get('jiaobei-settings')).mode, 3);
  const r = go(ask(three(open({ random: S })), '我這個月搬家可以嗎')); r.$('#nextBtn').click();
  eq('中途重新開始：不留紀錄，問題還在', [recs(r).length, r.$('#q').value, r.text('#throwBtn')], [0, '我這個月搬家可以嗎', '擲第 1 次']);
}

/* 紀錄 */
{
  const p = go(ask(open({ random: [...S, ...Y] }), '甲這個月可以嗎')); p.$('#nextBtn').click(); go(ask(p, '乙這個月可以嗎'));
  eq('新紀錄在前', recs(p).map(r => r.q), ['乙這個月可以嗎', '甲這個月可以嗎']);
  p.$('#note1').value = '後來順利'; p.$('#note1').dispatchEvent(new p.ctx.Event('change')); eq('寫後來怎麼了，記到對的那筆', recs(p).map(r => r.note), ['', '後來順利']);
  p.$$('#records button')[2].click(); eq('看舊紀錄，不新增', [p.text('#rName'), p.$('#q').value, recs(p).length], ['聖筊：應允', '甲這個月可以嗎', 2]);
  const del = p.$$('#records button')[1]; del.click(); eq('刪除要按兩次', [recs(p).length, del.textContent], [2, '確定刪除']); del.click(); eq('刪掉的是那一筆', recs(p).map(r => r.q), ['甲這個月可以嗎']);
  eq('自己的次數統計', p.text('#mine').includes('擲過的 1 次'), true);
}
{
  const p = open({ random: S }); p.$('#keep').checked = false; go(ask(p, '不想存的這個月可以嗎')); eq('不勾選就不存問題', [recs(p)[0].q, p.get(KEY).includes('不想存')], ['', false]);
  const good = { t: 1, q: '', cat: 'work', it: 'act', mode: 1, th: [S], note: '' }, full = JSON.stringify(Array.from({ length: 100 }, (_, i) => ({ ...good, t: i + 1 })));
  const f = go(open({ store: { [KEY]: full }, random: S })); eq('最多留 100 筆', [recs(f).length, recs(f)[0].t > 100], [100, true]);
  const n = go(open({ limit: 10, random: S })); eq('存不進去：有提示，結果照常', [n.text('#recErr').includes('沒有存成功'), n.text('#rName')], [true, '聖筊：應允']);
  const cut = '[{"t":1', r = go(open({ store: { [KEY]: cut }, random: S })); eq('損壞紀錄：原文另存，新紀錄照常', [r.damaged(KEY), recs(r).length], [[cut], 1]);
  const mix = JSON.stringify([good, { t: 2, q: '', cat: 'work', it: 'act', mode: 1, th: [[1, 5]] }]), s = go(open({ store: { [KEY]: mix }, random: S })); eq('只有一筆壞掉：完好的留下，原文另存', [s.damaged(KEY), recs(s).length], [[mix], 2]);
  const u = open(); eq('紀錄鍵名與程式相同', [u.scripts[0].getAttribute('data-key'), u.ctx.KEY], [KEY, KEY]);
  eq('資料來源都是 https 連結', u.$$('#sources a').map(a => /^https:\/\//.test(a.getAttribute('href'))), Array(8).fill(true));
}

/* 不存問題文字時，重看紀錄的解讀要和當下一樣 */
{
  const view = p => ['#rDir', '#rLit', '#rWarn', '#rCat'].map(s => p.text(s));
  const again = p => { const q = open({ store: { [KEY]: p.get(KEY) } }); q.$$('#records button')[0].click(); return q; };
  const bad = [];
  for (const q of ['我不要換工作，好嗎？', '這個月不會被罵吧', '我要留下還是離開公司？', '我什麼時候會加薪', '我這個月動手術好嗎？', '我這個月該買股票嗎？', '要提告嗎', '這個月搬家可以嗎']) for (const t of [S, X, Y]) {
    const p = open({ random: t }); p.$('#keep').checked = false; go(ask(p, q));
    const r = again(p), a = view(p), b = view(r);
    if (a[0] !== b[0] || a[2] !== b[2] || a[3] !== b[3] || (a[1].includes('有「不」') !== b[1].includes('有「不」')) || (a[1].includes('兩個選項') !== b[1].includes('兩個選項'))) bad.push([q, t.join(''), a[0], b[0]]);
    if (p.get(KEY).includes(q.slice(2, 6)) || r.text('#rNote')) bad.push([q, '文字或舊紀錄提示']);
  }
  eq('不存問題文字：重看的方向、提醒與當下一致，且不含問題文字', bad, []);
  const old = { t: 1, q: '', cat: 'work', it: 'act', mode: 1, th: [S], note: '' };
  const o = open({ store: { [KEY]: JSON.stringify([old]) } }); o.$$('#records button')[0].click();
  eq('以前沒存問法資訊的紀錄：提醒方向可能相反', [o.$('#rNote').hidden, o.text('#rNote').includes('可能相反'), recs(o).length], [false, true, 1]);
  const e = go(open({ random: S })); eq('沒寫問題的新紀錄不出現提醒', [e.$('#rNote').hidden, again(e).$('#rNote').hidden], [true, true]);
  const k = again(go(ask(open({ random: S }), '我不要換工作，好嗎？'))); eq('有存文字的紀錄不出現提醒', k.$('#rNote').hidden, true);
}

/* 含「不想活」但意思是活動的問句 */
{
  const { JB } = open().ctx, sr = q => JB.serious(q, '');
  eq('不想活動、不想活躍不算危機字詞', ['我這週末不想活動，待在家好嗎？', '我最近不想活躍在群組，可以嗎？'].map(sr), ['', '']);
  eq('真正的危機字詞仍然攔下', ['我不想活了', '不想活著', '我不想活，動不動就哭', '最近累得想死，請假好嗎？', '活不下去了'].map(sr), Array(5).fill('crisis'));
  const p = go(ask(open({ random: S }), '我這週末不想活動，待在家好嗎？'));
  eq('活動的問句可以擲', [p.$('#stop').hidden === false, p.text('#say')], [false, '聖筊']);
}
done();
