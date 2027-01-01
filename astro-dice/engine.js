/* 占星骰子：規則（不碰畫面）。一次結果 d＝[行星, 星座, 宮位]，各為 0 到 11。 */
"use strict";
var AD=(function(){
  /* 32 位元亂數 → 0 到 11，各面機會完全相同；落在尾端不足一輪的數字（機率約十億分之一）重取 */
  var TOP=4294967292; // 12 × 357913941
  function face(next){var x;do{x=next();}while(x>=TOP);return x%12;}
  function roll(next){return[face(next),face(next),face(next)];}

  var PAIR=/應不應該|適不適合|順不順利|可不可以|([\u4e00-\u9fff])不\1/;
  function bare(q){return q.trim().replace(/[？?。！!\s]+$/,"");}
  function split(q){
    var s=q.replace(/[，,。？?！!\s]/g,""),m=/^(.+?)(還是|或是|或者)(.+)$/.exec(s);
    if(!m)return null;
    var cut=function(x){return x.replace(/^(我們|我)?(到底|究竟)?(應該|該|是要|是|要|想)?(選擇|選)?/,"").replace(/(比較好|好|呢|嗎)$/,"");};
    if(m[1].length<3&&!/^[要該是選去留]/.test(m[1]))return null; // 「他還是會來嗎」不是兩個選項
    var a=cut(m[1]),b=cut(m[3]);
    return a&&b&&a!==b?[a,b]:null;
  }
  var OPEN=/什麼|甚麼|怎麼|怎樣|如何|為何|多少|哪|誰/,WHEN=/什麼時候|甚麼時候|何時|多久|哪一?[天年月週]|幾[個時月年天歲號點]/;
  var MIND=/(他|她|對方|主管|老闆|同事|朋友|男友|女友|先生|太太|老公|老婆|另一半).{0,6}(在想什麼|怎麼想|怎麼看我|怎麼看待我|喜不喜歡我|喜歡我|愛不愛我|愛我|想我|在意我|討厭我|生我的?氣|是不是真心|真心)/;
  var BROAD=/運勢|一輩子|這輩子|人生|(今年|明年|最近|未來|整體)的?(我)?(好不好|順不順利?|順利嗎|好嗎|如何|怎麼樣|會怎樣|會怎麼樣)/;
  /* 問法：or 二選一、when 問時間、mind 問別人的心、broad 太大、yes 是非題、open 開放題、none 沒寫 */
  function form(q){
    q=q.trim();
    return !q?"none":split(q)?"or":WHEN.test(q)?"when":MIND.test(q)?"mind":BROAD.test(q)?"broad":PAIR.test(q)||/嗎|有沒有|是否|能否|可否|好不/.test(q)?"yes":"open";
  }
  /* 從問句取出那件事 */
  function topic(q){
    var s=bare(q),t=s.replace(/^請問/,"").replace(WHEN,"").replace(/(，|,)?(這樣)?(可以|適合|好|行|對|順利)嗎$/,"").replace(/嗎$/,"")
      .replace(/有沒有/,"有").replace(/是不是|是否|能否|可否|應不應該|適不適合|順不順利|可不可以|([\u4e00-\u9fff])不\1/,"").replace(/[，,\s]+$/,"");
    if(form(q)==="when")t=t.replace(/^(.{0,4}?)(才|會|能|可以)+/,"$1").replace(/^(要|還要)/,"").replace(/(比較|最)?(好|適合)$/,"");
    return t.length>=2?t:s;
  }
  function hint(q,cat,cats){
    var f=form(q),t=topic(q),two=split(q);
    if(f==="or")return{m:"這句話有兩個選項，占星骰子不會替你選。可以一次看一個：",go:two.map(function(x){return "如果選「"+x+"」，我最需要留意什麼？";})};
    if(f==="when")return{m:"占星骰子不回答日期。可以改問現在能準備什麼：",go:["在「"+t+"」之前，我可以先準備什麼？"]};
    if(f==="mind")return{m:"別人心裡怎麼想，要問本人才知道。可以改問自己怎麼做：",go:["面對這段關係，我現在可以怎麼做？","我可以怎麼開口，跟對方聊這件事？"]};
    if(f==="broad")return{m:"範圍有點大，解讀會很空。縮成一件事，例如：",go:cats[cat].ex};
    if(f==="yes")return{m:"占星骰子不回答「是」或「不是」。改問怎麼做，會更用得上：",go:["關於「"+t+"」，我最需要留意什麼？","關於「"+t+"」，我可以怎麼做？"]};
    return null;
  }

  var MED=/手術|開刀|吃藥|停藥|用藥|藥|病|症|看醫生|就醫|治療|化療|懷孕|疫苗|檢查報告|癌/,INV=/股票|股市|投資|基金|比特幣|加密|期貨|貸款|借錢|保險|買股|賣股|定存/,LAW=/官司|訴訟|提告|告他|告她|律師|判決|和解書|遺產|簽約|合約/;
  var CRISIS=/自殺|輕生|尋短|不想活(?![動躍潑])|想死(?!你|妳|他|她)|自殘|自傷|傷害自己|割腕|活不下去|結束(自己的)?生命|不如死了|死了算了|活著(好累|沒意思|沒意義)/;
  function serious(q,cat){return CRISIS.test(q)?"crisis":MED.test(q)||cat==="health"?"med":INV.test(q)?"inv":LAW.test(q)?"law":"";}
  function guessCat(q){
    var R=[["health",/身體|健康|睡|運動|減重|散步|看醫生|病|手術|藥|頭痛|壓力/],["study",/考試|考上|考得|證照|讀書|唸書|念書|上課|學校|成績|補習|進修|報考|學測|留學|學新|學習|[想該要來去]學/],["home",/搬家|租屋|租約|續約|房子|買房|看屋|裝潢|住處|房東/],["family",/孩子|小孩|兒子|女兒|爸|媽|父母|公婆|婆婆|家人|長輩|兄|姊|弟|妹/],["love",/感情|另一半|男友|女友|老公|老婆|先生|太太|伴侶|結婚|復合|告白|喜歡|曖昧|交往|分手|離婚|約他|約她/],["work",/工作|裁員|資遣|公司|主管|同事|老闆|換工|離職|轉職|辭|面試|加薪|升遷|升職|案子|專案|客戶|部門|調職|上班|履歷/],["money",/錢|買|賣|投資|股票|基金|貸款|存款|理財|交易|價/],["people",/朋友|合作|夥伴|鄰居|道歉|和好|吵架|誤會/]];
    for(var i=0;i<R.length;i++)if(R[i][1].test(q))return R[i][0];
    return "other";
  }

  /* 三顆骰子 → 一份解讀 */
  function house(i){return "第 "+(i+1)+" 宮";}
  function read(d,q,cat,f){
    var p=PLANETS[d[0]],s=SIGNS[d[1]],h=HOUSES[d[2]];f=q?form(q):f||"none";
    var me=q?"你問的是「"+bare(q)+"」。":"你問的是心裡那件事。";
    var NOTE={yes:"占星骰子不判斷是或不是，所以這裡讀成：面對這件事，重點在哪裡、可以怎麼做。",or:"占星骰子不替你選邊。請拿下面的重點，分別去看兩個選項，哪一個比較做得到。",when:"占星骰子不給日期，所以這裡讀成：事情成熟之前，可以先顧好什麼。",mind:"別人的心意骰子看不到，所以這裡只讀你可以怎麼應對。",broad:"這個範圍比較大，所以先當成最近一個月的提醒來看。",open:"三顆骰子合起來，給你一個看這件事的角度。",none:"三顆骰子合起來，給你一個看這件事的角度。"};
    return{head:p.head+"，"+s.head+"，"+h.head+"。",ask:me+NOTE[f],main:PS[d[0]][d[1]],where:CATS[cat].lead+CATS[cat].h[d[2]],
      over:"要留意的是"+p.over+"；也別因為"+s.over+"。",step:"從"+h.thing+"裡，"+p.step+"。做的時候，"+s.step+"。",think:p.ask};
  }
  function same(a,b){var f=function(s){return s.replace(/[\s，,。？?！!、「」]/g,"");};return !!f(a)&&f(a)===f(b);}
  return{TOP:TOP,roll:roll,form:form,topic:topic,split:split,hint:hint,serious:serious,guessCat:guessCat,house:house,read:read,same:same,bare:bare};
})();
