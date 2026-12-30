/* 擲杯問事：規則（不碰畫面）。每片杯：1＝平面朝上，0＝凸面朝上。 */
"use strict";
var JB=(function(){
  /* 兩片 → s 聖筊、x 笑筊、y 陰筊 */
  function kind(t){return t[0]!==t[1]?"s":t[0]?"x":"y";}
  /* 一次為定擲一次就結束；連三聖筊遇到第一個不是聖筊就停 */
  function over(mode,th){return th.length>0&&(mode!==3||th.length>=3||kind(th[th.length-1])!=="s");}
  /* 假設兩片互不影響、每片平面朝上的機率都是 p */
  function prob(p){var s=2*p*(1-p);return{s:s,x:p*p,y:(1-p)*(1-p),s3:s*s*s};}

  var PAIR=/(應不應該|適不適合|順不順利|可不可以|([\u4e00-\u9fff])不\2[\u4e00-\u9fff]?|有沒有)/;
  function strip(q){return q.replace(/應不應該|適不適合|順不順利|可不可以|([\u4e00-\u9fff])不\1|有沒有|是否|能否|可否/g,"");}
  function isYesNo(q){return strip(q)!==q||/嗎|好不|行不/.test(q);}
  function negative(q){return /不要|不該|不應該|不能|不會|不用|不適合|不可以|不去|不做|不買|不換|不辭|不搬|不談|別再|放棄/.test(strip(q));}
  function split(q){
    var s=q.replace(/[，,。？?！!\s]/g,""),m=/^(.+?)(還是|或是|或者)(.+)$/.exec(s);
    if(!m)return null;
    var cut=function(x){return x.replace(/^(我們|我)?(到底|究竟)?(應該|該|是要|是|要|想)?(選擇|選)?/,"").replace(/(比較好|好|呢|嗎)$/,"");};
    if(m[1].length<3&&!/^[要該是選去留]/.test(m[1]))return null; // 「他還是會來嗎」不是兩個選項
    var a=cut(m[1]),b=cut(m[3]);
    return a&&b&&a!==b?[a,b]:null;
  }
  function open(q){return !isYesNo(q)&&/什麼|甚麼|怎麼|怎樣|如何|為何|何時|多久|多少|幾[個時月年次天歲號點]|哪|誰/.test(q);}
  function timed(q){return /[今明後昨本這下上].{0,2}[天日週周月年季次個]|[一二兩三四五六七八九十半\d]+個?[天日週周月年季]|[天日週周月年]內|以前|之前|期間|過年|年底|月底|現在|目前|馬上/.test(q);}
  function broad(q){return /運勢|一輩子|這輩子|人生|未來(?!.*[天週周月年]內)|(今年|明年|最近|整體)(的?)(我)?(好不好|順不順|順利嗎|好嗎|如何)/.test(q);}
  function positive(q){
    var keep=[];q=q.replace(/應不應該|適不適合|順不順利|可不可以|([\u4e00-\u9fff])不\1/g,function(m){keep.push(m);return "\u0001";}); // 「該不該」這類問法不動
    q=q.replace(/不應該/g,"應該").replace(/不可以/g,"可以").replace(/不適合/g,"適合").replace(/不用/g,"需要").replace(/不要/g,"要").replace(/不該/g,"該").replace(/不能/g,"能").replace(/不會/g,"會").replace(/不(?=[去做買換辭搬談])/g,"").replace(/別再/g,"繼續").replace(/放棄/g,"繼續");
    return q.replace(/\u0001/g,function(){return keep.shift();});
  }

  /* 問法檢查：t 種類、m 說明、go 可以直接換上的問法 */
  function check(q){
    q=q.trim();var out=[],two=split(q);
    if(!q)return out;
    if(two)out.push({t:"or",m:"這句話裡有兩個選項，聖筊分不出是應允哪一個。一次先問一個：",go:two.map(function(x){return "這次選「"+x+"」，好嗎？";})});
    else if(open(q))out.push({t:"open",m:"擲筊只能回答「是」或「不是」，這句話比較像要一個說明。換成是非題，例如：",go:null});
    if(!two&&negative(q)){
      var p=positive(q);
      out.push({t:"neg",m:"句子裡有「不」，聖筊的意思會變成應允「不」的那一邊，容易看反。可以改成正面的問法：",go:p!==q?[p]:[]});
    }
    if(!out.length&&broad(q))out.push({t:"broad",m:"範圍有點大，擲出來也不好用。縮成一件事、一段時間，例如：",go:null});
    else if(!out.length&&!timed(q)&&guessIntent(q)!=="fact")out.push({t:"time",m:"加上時間會更好對照，例如：",go:["這個月內，"+q,"三個月內，"+q]});
    return out;
  }
  function has(list,t){return list.some(function(x){return x.t===t;});}
  /* 「要不要」這種問法，聖筊對應前面那個字 */
  function yesWord(q){
    var m=PAIR.exec(q);if(!m)return "";
    var w=m[1];
    if(w==="有沒有")return "有";
    if(/^(應不應該|適不適合|順不順利|可不可以)$/.test(w))return w.slice(2);
    return w[0];
  }

  var MED=/手術|開刀|吃藥|停藥|用藥|藥|病|症|看醫生|就醫|治療|化療|懷孕|疫苗|檢查報告|癌/,INV=/股票|股市|投資|基金|比特幣|加密|期貨|貸款|借錢|保險|買股|賣股|定存/,LAW=/官司|訴訟|提告|告他|告她|律師|判決|和解|遺產|簽約|合約/;
  var CRISIS=/自殺|輕生|不想活(?![動躍潑])|想死|自殘|自傷|活不下去/;
  function serious(q,cat){return CRISIS.test(q)?"crisis":MED.test(q)||cat==="health"?"med":INV.test(q)?"inv":LAW.test(q)?"law":"";}

  function guessCat(q){
    var R=[["health",/身體|健康|睡|運動|減重|散步|看醫生|病|手術|藥|頭痛|壓力/],["study",/考試|考上|考得|證照|讀書|唸書|念書|上課|學校|成績|補習|進修|報考|學測|留學/],["home",/搬家|租屋|租約|房子|買房|看屋|裝潢|住處|房東/],["family",/孩子|小孩|兒子|女兒|爸|媽|父母|公婆|婆婆|家人|長輩|兄|姊|弟|妹/],["love",/感情|另一半|男友|女友|老公|老婆|先生|太太|伴侶|結婚|復合|告白|喜歡|曖昧|交往|分手|離婚|約他|約她/],["work",/工作|裁員|資遣|公司|主管|同事|老闆|換工|離職|轉職|辭|面試|加薪|升遷|升職|案子|專案|客戶|部門|調職|上班|履歷/],["money",/錢|買|賣|投資|股票|基金|貸款|存款|理財|交易|價/],["people",/朋友|合作|夥伴|鄰居|道歉|和好|吵架/]];
    for(var i=0;i<R.length;i++)if(R[i][1].test(q))return R[i][0];
    return "other";
  }
  function guessIntent(q){
    if(/(會|被|怕|擔心).*(失敗|裁|分手|離開|離婚|生病|出事|吵|落榜|沒過|不及格|騙|罵|壞|賠|輸|遲到|搞砸|生氣|討厭|反對|拒絕|丟|出問題|取消)/.test(q))return "fear";
    if(/我們?是不是不?(要|該|適合|可以)/.test(q))return "act";
    if(/可以|可不可|適合|適不適|要不要|該|好嗎|好不好|行嗎/.test(q))return "act";
    if(/是不是|是否|有沒有|是.*嗎/.test(q.replace(/還是|可是|但是/g,""))&&!/機會/.test(q))return "fact";
    if(/會|能|得到|得成|得過|順利|機會|成功/.test(q))return "hope";
    return "act";
  }

  /* 不存問題文字時，紀錄改存這些問法記號，重看才不會把方向讀反 */
  function marks(q){return check(q).map(function(x){return x.t;}).filter(function(t){return t==="neg"||t==="or"||t==="open";});}
  function looks(q,f){return q?check(q):(f||[]).map(function(t){return{t:t};});}
  /* 問的事＋筊象 → 解讀方向 */
  function direction(q,it,k,f){
    var c=looks(q,f),neg=has(c,"neg");
    if(k==="x"||has(c,"or")||has(c,"open"))return "unclear";
    if(it==="fact")return "check";
    if(it==="fear")return (k==="s")!==neg?"care":"ease";
    if(neg)return k==="s"?"hold":"unclear"; // 不贊成「不做」，不等於催你去做
    return k==="s"?"go":"hold";
  }
  /* 把筊象放回問的那句話 */
  function literal(q,it,k,f){
    var c=looks(q,f),me=q?"「"+q+"」":"你心裡問的那件事",w=yesWord(q),t;
    if(has(c,"or"))return "你問的是"+me+"。這句話有兩個選項，筊象對不上是哪一個，所以不管擲出什麼，都先不要當成答案。拆成兩句，一次問一個。";
    if(has(c,"open"))return "你問的是"+me+"。這不是能用「是」或「不是」回答的問題，筊象對不上答案。先改成是非題再擲。";
    if(k==="x")return "你問的是"+me+"。笑筊是還沒有裁示，先不要當成好，也不要當成不好。";
    if(k==="s"){
      t="你問的是"+me+"。聖筊是應允你問的這句話"+(w?"，也就是偏向「"+w+"」":"")+"。";
      if(has(c,"neg"))t+="這句話裡有「不」，所以應允的是「不」的那一邊。";
      else if(it==="fear")t+="意思偏向「有可能」，請當成提醒，不是已經定下來的事。";
      return t;
    }
    t="你問的是"+me+"。陰筊是不贊成這句話"+(w?"，也就是不偏向「"+w+"」":"")+"。";
    if(has(c,"neg"))t+=it==="fear"?"這句話裡有「不」，意思偏向「還是要留意」，請當成提醒。":"這句話裡有「不」，反過來讀很容易看錯，建議改成正面的問法再確認。";
    else if(it==="fear")t+="意思偏向「不至於」，但基本的準備還是照做。";
    else if(it==="hope")t+="意思偏向「照目前的樣子還不行」，條件改變之後可以再看。";
    return t;
  }
  function same(a,b){var f=function(s){return s.replace(/[\s，,。？?！!、「」]/g,"");};return !!f(a)&&f(a)===f(b);}
  return{kind:kind,over:over,prob:prob,check:check,has:has,yesWord:yesWord,serious:serious,guessCat:guessCat,guessIntent:guessIntent,marks:marks,direction:direction,literal:literal,same:same};
})();
