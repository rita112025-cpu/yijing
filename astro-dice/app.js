/* 占星骰子：畫面與紀錄。規則在 engine.js，文字在 text.js，骰子動畫在 dice.js。 */
"use strict";
var KEY="astro-dice-records",SET="astro-dice-settings",MAX=100;
var $=function(id){return document.getElementById(id);};
/* now：這一次。done 之後問題鎖住，類別仍可改，會重新解讀 */
var now={q:"",d:null,done:false,id:null,busy:false,f:"",sr:""},touched=false;
function add(box,tag,text,cls){var e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;box.appendChild(e);return e;}
function pad(n){return String(n).padStart(2,"0");}
function stamp(t){var d=new Date(t);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+" "+pad(d.getHours())+":"+pad(d.getMinutes());}
function next(){var a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}
function calm(){try{return !window.requestAnimationFrame||window.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return true;}}
function names(d){return[PLANETS[d[0]].n,SIGNS[d[1]].n,AD.house(d[2])];}

/* ---------- 紀錄 ---------- */
function valid(r){
  return !!r&&typeof r.t==="number"&&typeof r.q==="string"&&Object.prototype.hasOwnProperty.call(CATS,r.cat)&&Array.isArray(r.d)&&r.d.length===3&&r.d.every(function(v){return Number.isInteger(v)&&v>=0&&v<12;});
}
function load(){
  try{
    var a=JSON.parse(localStorage.getItem(KEY)||"[]");if(!Array.isArray(a))return[];
    var ok=a.filter(valid);
    if(ok.length<a.length&&window.RecordGuard)RecordGuard.backup();
    return ok;
  }catch(e){return[];}
}
function store(a){try{localStorage.setItem(KEY,JSON.stringify(a));return true;}catch(e){return false;}}
function patch(id,f){
  var a=load(),r=a.filter(function(x){return x.t===id;})[0];if(!r)return;
  f(r);$("recErr").textContent=store(a)?"":"這次沒有存成功，這個瀏覽器目前無法更新紀錄。";
}

/* ---------- 提問 ---------- */
function onQ(){
  var q=$("q").value.trim(),box=$("qHint");box.innerHTML="";$("stop").hidden=true;
  if(!touched)$("cat").value=q?AD.guessCat(q):"other";
  if(!q||now.done||AD.serious(q,"")==="crisis")return;
  var lim=Date.now()-30*864e5,old=load().filter(function(r){return r.t>lim&&AD.same(r.q,q);})[0],h=AD.hint(q,$("cat").value,CATS);
  if(old)add(add(box,"div","","hint"),"p","這句話 "+stamp(old.t)+" 擲過，結果是"+names(old.d).join("、")+"。一般建議情況有變化再問，要不要再擲由你決定。");
  if(h){
    var b=add(box,"div","","hint");add(b,"p",h.m);
    h.go.forEach(function(s){var c=add(b,"button",s,"chip");c.type="button";c.addEventListener("click",function(){$("q").value=s;onQ();$("q").focus();});});
  }
}

/* ---------- 擲骰 ---------- */
var ROLE=["什麼","怎麼","哪裡"];
function labels(d){for(var k=0;k<3;k++)$("lab"+k).textContent=d?names(d)[k]:ROLE[k];}
function lock(on){$("q").disabled=on;}
function buttons(){$("rollBtn").hidden=now.done;$("nextBtn").hidden=!now.done;}
function roll(){
  if(now.busy||now.done)return;
  var q=$("q").value.trim();
  if(AD.serious(q,"")==="crisis"){
    $("stop").hidden=false;
    $("stop").textContent="這件事比占卜重要，這次先不擲。你或身邊的人如果正在受苦，可以現在打 1925 安心專線或 1995 生命線，也找一位信任的人陪著；有立即危險請打 119。";
    $("stop").scrollIntoView({block:"center"});
    return;
  }
  var d=AD.roll(next); // 動畫開始前，結果已經決定
  now.q=q;now.d=d;now.f=AD.form(q);now.sr=AD.serious(q,"");now.busy=true;
  lock(true);$("qHint").innerHTML="";$("cat").disabled=true;$("rollBtn").disabled=true;
  $("say").textContent="骰子滾動中";$("say2").textContent="先停的是行星，再來是星座和宮位";
  for(var k=0;k<3;k++)$("lab"+k).textContent="";
  Dice.throwTo(d,calm(),function(k){$("lab"+k).textContent=names(d)[k];},function(){
    now.busy=false;now.done=true;$("cat").disabled=false;$("rollBtn").disabled=false;
    $("say").textContent="三顆都停了";$("say2").textContent="解讀在下面";
    save();buttons();show();$("result").focus({preventScroll:true});$("result").scrollIntoView({block:"start",behavior:calm()?"auto":"smooth"});
  });
}
function save(){
  var a=load(),t=Date.now();while(a.some(function(r){return r.t===t;}))t++;
  var r={t:t,q:$("keep").checked?now.q:"",cat:$("cat").value,d:now.d,note:""};
  if(!r.q&&now.q){r.f=now.f;r.sr=now.sr;} // 不存問題文字時，只留問法記號，重看時提醒才不會不見
  now.id=t;a.unshift(r);
  $("recErr").textContent=store(a.slice(0,MAX))?"":"這次沒有存成功，這個瀏覽器目前無法儲存紀錄。要留底的話，請用「複製給 AI 解讀」。";
  renderRecords();
}
function reset(){
  now={q:"",d:null,done:false,id:null,busy:false,f:"",sr:""};touched=false;
  lock(false);$("result").hidden=true;Dice.still([0,0,0]);labels(null);
  $("say").textContent="想好要問的事";$("say2").textContent="先在心裡說一遍，再擲";
  $("q").value="";buttons();onQ();$("q").focus();
}

/* ---------- 解讀 ---------- */
function reading(){
  var cat=$("cat").value,sr=now.q?AD.serious(now.q,cat):now.sr||AD.serious("",cat);
  if(sr==="med")cat="health";else if(sr==="inv"&&cat==="other")cat="money";
  var r=AD.read(now.d,now.q,cat,now.f);r.cat=cat;
  r.warn={med:"治療、用藥、停藥和檢查，請聽醫師的，不要用這個結果決定。",inv:"投資、借貸和保險，請看數字和合約，也可以問合格的財務人員，不要用這個結果決定。",law:"簽約和訴訟的事，請先問律師或法律扶助，不要用這個結果決定。"}[sr]||"";
  return r;
}
function show(){
  var r=reading(),d=now.d,n=names(d),three=[PLANETS[d[0]].theme,SIGNS[d[1]].theme,HOUSES[d[2]].theme],box=$("rDice");
  $("result").hidden=false;$("rHead").innerHTML="";r.head.match(/[^，]+[，。]/g).forEach(function(x){add($("rHead"),"span",x);});$("rAsk").textContent=r.ask;
  $("rWarn").textContent=r.warn;$("rWarn").hidden=!r.warn;
  $("rMain").textContent=r.main;$("rWhere").textContent=r.where;$("rOver").textContent=r.over;$("rStep").textContent=r.step;$("rThink").textContent=r.think;
  box.innerHTML="";
  for(var k=0;k<3;k++){
    var li=add(box,"li"),i=add(li,"span","","ic d"+k),t=add(li,"div");i.innerHTML=k<2?Dice.icon(k,d[k]):String(d[2]+1);
    add(t,"strong",ROLE[k]+"："+n[k]);add(t,"span",three[k]);
  }
  $("copyBox").innerHTML="";
}
function copyText(){
  var r=reading(),n=names(now.d);
  return["占星骰子解讀請求（象徵性詮釋，非事實或預測）","所問："+(now.q||"（未填）"),"類別："+CATS[r.cat].n,
    "行星骰（什麼）："+n[0]+"，"+PLANETS[now.d[0]].theme,"星座骰（怎麼）："+n[1]+"，"+SIGNS[now.d[1]].theme,"宮位骰（哪裡）："+n[2]+"，"+HOUSES[now.d[2]].theme,
    "本站解讀："+r.head+r.main+r.where+r.over,r.warn?"提醒："+r.warn:"",
    "請照行星、星座、宮位的順序，把三顆骰子合成一段解讀來回應我的問題，並給現實層面的建議。不要判斷是或不是，不要給日期，不要宿命化，也不要用恐嚇的說法。"].filter(Boolean).join("\n");
}
function copyResult(){
  var text=copyText(),box=$("copyBox");
  function ok(){box.innerHTML="";add(box,"p","已複製。","note");}
  function manual(){box.innerHTML="";add(box,"p","這裡不能自動複製，請手動複製下面的文字。","note");var ta=add(box,"textarea");ta.readOnly=true;ta.setAttribute("aria-label","占星骰子結果文字");ta.value=text;ta.focus();ta.select();}
  try{navigator.clipboard.writeText(text).then(ok,manual);}catch(e){manual();}
}

/* ---------- 紀錄清單與骰面表 ---------- */
function openRecord(r){
  now={q:r.q,d:r.d,done:true,id:r.t,busy:false,f:typeof r.f==="string"?r.f:"",sr:typeof r.sr==="string"?r.sr:""};touched=true;
  $("q").value=r.q;$("cat").value=r.cat;$("qHint").innerHTML="";$("stop").hidden=true;lock(true);
  Dice.still(r.d);labels(r.d);$("say").textContent="之前擲的結果";$("say2").textContent=stamp(r.t)+" 的紀錄";buttons();show();
  $("result").focus({preventScroll:true});$("result").scrollIntoView({block:"start"});
}
function renderRecords(){
  var a=load(),box=$("records");box.innerHTML="";
  if(!a.length){add(box,"p","還沒有紀錄，擲完會自動存在這個瀏覽器。","note");return;}
  a.forEach(function(r,i){
    var row=add(box,"div","","rec");
    add(row,"p",stamp(r.t)+"｜"+CATS[r.cat].n+"｜"+names(r.d).join("、"),"note");add(row,"p",r.q||"（沒有存問題）");
    var lb=add(row,"label","後來怎麼了"),nt=add(row,"input");nt.type="text";nt.id="note"+i;nt.maxLength=200;nt.value=typeof r.note==="string"?r.note:"";nt.placeholder="有結果再回來寫";lb.setAttribute("for","note"+i);
    nt.addEventListener("change",function(){patch(r.t,function(x){x.note=nt.value.trim();});});
    var v=add(row,"button","看解讀","ghost"),x=add(row,"button","刪除","ghost"),sure=false;v.type=x.type="button";
    v.setAttribute("aria-label","看 "+stamp(r.t)+" 的解讀");x.setAttribute("aria-label","刪除 "+stamp(r.t)+" 的紀錄");
    v.addEventListener("click",function(){if(!now.busy)openRecord(load().filter(function(y){return y.t===r.t;})[0]||r);});
    x.addEventListener("click",function(){
      if(!sure){sure=true;x.textContent="確定刪除";x.setAttribute("aria-label","確定刪除 "+stamp(r.t)+" 的紀錄");return;}
      $("recErr").textContent=store(load().filter(function(y){return y.t!==r.t;}))?"":"這次沒有刪除成功，這個瀏覽器目前無法更新紀錄。";renderRecords();
    });
  });
}
function renderFaces(){
  [PLANETS,SIGNS,HOUSES].forEach(function(list,k){
    var ul=$("faces"+k);
    list.forEach(function(x,v){var li=add(ul,"li"),i=add(li,"span","","ic d"+k),t=add(li,"div");i.innerHTML=k<2?Dice.icon(k,v):String(v+1);add(t,"strong",x.n||AD.house(v));add(t,"span",x.theme);});
  });
}

/* ---------- 開始 ---------- */
Object.keys(CATS).forEach(function(k){var o=add($("cat"),"option",CATS[k].n);o.setAttribute("value",k);});
CHOICES.forEach(function(c){add($("choices"),"dt",c[0]);add($("choices"),"dd",c[1]+c[2]);});
SOURCES.forEach(function(s){var a=add(add($("sources"),"li"),"a",s[0]);a.setAttribute("href",s[1]);a.setAttribute("target","_blank");a.setAttribute("rel","noopener");});
try{if(JSON.parse(localStorage.getItem(SET)||"{}").keep===false)$("keep").checked=false;}catch(e){}
$("keep").addEventListener("change",function(){try{localStorage.setItem(SET,JSON.stringify({keep:$("keep").checked}));}catch(e){}});
$("form").addEventListener("submit",function(e){e.preventDefault();$("rollBtn").focus();});
$("q").addEventListener("input",onQ);
$("cat").addEventListener("change",function(){
  touched=true;
  if(!now.done){onQ();return;}
  show();patch(now.id,function(x){x.cat=$("cat").value;});renderRecords();
});
$("rollBtn").addEventListener("click",roll);
$("nextBtn").addEventListener("click",reset);
$("copyBtn").addEventListener("click",copyResult);
$("cat").value="other";
Dice.build($("dice"));Dice.still([0,0,0]);labels(null);buttons();renderFaces();renderRecords();
