/* 擲杯問事：畫面。規則在 engine.js，文字在 text.js。 */
"use strict";
var KEY="jiaobei-records",SET="jiaobei-settings",MAX=100;
var $=function(id){return document.getElementById(id);};
/* now：這一輪。done 之後問題鎖住，類別與問法種類仍可改，會重新解讀 */
var now={q:"",th:[],mode:1,done:false,id:null,busy:false},touched={cat:false,intent:false};
function add(box,tag,text,cls){var e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;box.appendChild(e);return e;}
function pad(n){return String(n).padStart(2,"0");}
function stamp(t){var d=new Date(t);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+" "+pad(d.getHours())+":"+pad(d.getMinutes());}
function bit(){var a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]&1;}
function mode(){return $("m3").checked?3:1;}

/* ---------- 紀錄 ---------- */
function valid(r){
  return !!r&&typeof r.t==="number"&&typeof r.q==="string"&&(r.mode===1||r.mode===3)&&Array.isArray(r.th)&&r.th.length>0&&r.th.length<=3&&
    r.th.every(function(x){return Array.isArray(x)&&x.length===2&&x.every(function(v){return v===0||v===1;});})&&!!CATS[r.cat]&&INTENTS.some(function(i){return i[0]===r.it;});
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
  var a=load(),r=a.filter(function(x){return x.t===id;})[0];if(!r)return true;
  f(r);var ok=store(a);
  $("recErr").textContent=ok?"":"這次沒有存成功，這個瀏覽器目前無法更新紀錄。";
  return ok;
}
function lastSame(q){
  var lim=Date.now()-30*864e5;
  return load().filter(function(r){return r.t>lim&&JB.same(r.q,q);})[0];
}

/* ---------- 問法檢查 ---------- */
function fill(q){$("q").value=q;touched.intent=false;onQ();$("q").focus();}
function chips(box,list){list.forEach(function(s){add(box,"button",s,"chip").addEventListener("click",function(){if(now.done)reset(s);else fill(s);});});}
function fixes(box,c,cat){c.forEach(function(x){add(box,"p",x.m);chips(box,x.go||CATS[cat].ex);});}
function onQ(){
  var q=$("q").value.trim(),box=$("qHint");box.innerHTML="";$("stop").hidden=true;
  if(!touched.cat)$("cat").value=q?JB.guessCat(q):"other";
  if(!touched.intent)$("intent").value=q?JB.guessIntent(q):"act";
  if(!q||now.done)return;
  var old=lastSame(q),c=JB.check(q),w=JB.yesWord(q);
  if(old){
    var k=JB.kind(old.th[old.th.length-1]);
    add(add(box,"div","","hint"),"p","這句話 "+stamp(old.t)+" 擲過，結果是"+JIAO[k].name+"。"+(k==="x"?"可以先把話說得更清楚再擲。":"一般會隔一段時間、情況有變化再問，要不要再擲由你決定。"));
  }
  if(c.length)fixes(add(box,"div","","hint"),c,$("cat").value);
  else if(w)add(add(box,"div","","hint"),"p","先說好：聖筊代表「"+w+"」。");
}

/* ---------- 兩片杯的畫面 ---------- */
var REST=[{x:122,y:160,r:-8},{x:358,y:160,r:8}],still=REST.map(function(p){return{x:p.x,y:p.y,r:p.r};});
function put(i,x,y,r,s,c,h){ // c：翻面的餘弦，正＝平面朝上；h：離地高度
  $("cup"+i).setAttribute("transform","translate("+x.toFixed(1)+" "+(y-h).toFixed(1)+") rotate("+r.toFixed(1)+") scale("+s.toFixed(3)+" "+(s*Math.max(.16,Math.abs(c))).toFixed(3)+")");
  $("flat"+i).setAttribute("display",c>=0?"inline":"none");$("dome"+i).setAttribute("display",c>=0?"none":"inline");
  $("sh"+i).setAttribute("transform","translate("+(x+6).toFixed(1)+" "+(y+8).toFixed(1)+") rotate("+r.toFixed(1)+") scale("+(1-h/600).toFixed(3)+")");
  $("sh"+i).setAttribute("opacity",(.45*(1-h/330)).toFixed(2));
}
function face(f){return f?"平面朝上":"凸面朝上";}
function rest(t,pos){t.forEach(function(f,i){put(i,pos[i].x,pos[i].y,pos[i].r,1,f?1:-1,0);});}
function labels(t){[0,1].forEach(function(i){$("lab"+i).textContent=t?face(t[i]):"";});}
function calm(){try{return !window.requestAnimationFrame||window.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return true;}}
/* 結果在動畫之前已經由亂數決定；動畫只負責把它演出來 */
function toss(t,done){
  var end=REST.map(function(p){return{x:p.x+(Math.random()-.5)*34,y:138+(Math.random()-.5)*24,r:(Math.random()-.5)*110};});
  var from=still;still=end;labels(null);
  function finish(){rest(t,end);labels(t);done();}
  if(calm())return finish();
  var turns=t.map(function(f,i){return(f?4:5)+(i?2:0);}),spin=[-200-Math.random()*160,200+Math.random()*160],t0=null,over=false,LAND=.56;
  function stop(){if(!over){over=true;clearTimeout(guard);finish();}}
  var guard=setTimeout(stop,2600); // 分頁切到背景時動畫會停，時間到直接顯示結果
  function step(ms){
    if(over)return;
    if(t0===null)t0=ms;
    var a=(ms-t0)/1500;
    if(a>=1)return stop();
    t.forEach(function(f,i){
      var u=Math.min(1,Math.max(0,a*1.06-i*.06)),v=Math.min(1,u/LAND),h,c,w=0;
      if(u<LAND){h=108*4*v*(1-v)*(1-.15*i);c=Math.cos(turns[i]*Math.PI*v);}
      else{
        var b=(u-LAND)/(1-LAND),e=Math.min(1,b/.45);
        h=b<.45?20*4*e*(1-e):0;
        c=(f?1:-1)*(1-(b<.45?.35*Math.sin(Math.PI*e):0));
        w=Math.sin(b*22)*(f?9:4)*(1-b); // 平面朝上時凸面在底下，會多晃幾下
      }
      var ease=1-Math.pow(1-u,2);
      put(i,from[i].x+(end[i].x-from[i].x)*ease,from[i].y+(end[i].y-from[i].y)*ease,(from[i].r+(end[i].r-from[i].r)*ease)+spin[i]*(1-Math.min(1,u/.8))*Math.min(1,u*5)+w,1+h/520,c,h);
    });
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- 擲筊 ---------- */
function lock(on){$("q").disabled=on;$("m1").disabled=on;$("m3").disabled=on;}
function lockKinds(on){$("cat").disabled=on;$("intent").disabled=on;}
function modeNote(){$("modeNote").textContent=mode()===3?"連續三次都是聖筊才算成立，中途出現別的就停。龍山寺確認籤號和求紅線用這個規矩。":"擲一次就看結果。行天宮的說明是以一次為定，不用一再擲到聖筊。";}
function dots(){
  var ul=$("dots");ul.innerHTML="";ul.hidden=now.mode!==3||!now.th.length;
  for(var i=0;i<3&&!ul.hidden;i++){var t=now.th[i],k=t&&JB.kind(t);add(ul,"li",t?JIAO[k].name:now.done?"沒有擲":"第 "+(i+1)+" 次",k||"");}
}
function buttons(){
  $("throwBtn").hidden=now.done;$("nextBtn").hidden=!now.done&&!now.th.length;
  $("nextBtn").textContent=now.done?(JB.kind(now.th[now.th.length-1])==="x"?"改一改再問":"問下一件事"):"重新開始";
  $("throwBtn").textContent=mode()===3?"擲第 "+(now.th.length+1)+" 次":"擲筊";
}
function throwOnce(){
  if(now.busy||now.done)return;
  if(!now.th.length){
    now.q=$("q").value.trim();now.mode=mode();
    if(JB.serious(now.q,"")==="crisis"){
      $("stop").hidden=false;
      $("stop").textContent="這件事比擲筊重要，這次先不擲。你可以現在打 1925 安心專線或 1995 生命線，也找一位信任的人陪你；有立即危險請打 119。";
      return;
    }
  }
  var t=[bit(),bit()];now.busy=true;now.th.push(t);
  lock(true);lockKinds(true);$("throwBtn").disabled=true;$("nextBtn").disabled=true;$("say").textContent="擲出";$("say2").textContent="等兩片都停下來";
  toss(t,function(){
    var k=JB.kind(t);now.busy=false;now.done=JB.over(now.mode,now.th);
    $("throwBtn").disabled=false;$("nextBtn").disabled=false;
    $("say").textContent=JIAO[k].name;
    $("say2").textContent=JIAO[k].face+"，"+(now.done?JIAO[k].mean:"再擲第 "+(now.th.length+1)+" 次");
    dots();buttons();
    if(!now.done)$("throwBtn").focus({preventScroll:true}); // 按鈕停用時會失去焦點，用鍵盤的人可以接著擲
    if(now.done){save();lockKinds(false);show();$("result").focus({preventScroll:true});$("result").scrollIntoView({block:"start",behavior:calm()?"auto":"smooth"});}
  });
}
function save(){
  var a=load(),t=Date.now();while(a.some(function(r){return r.t===t;}))t++;
  var r={t:t,q:$("keep").checked?now.q:"",cat:$("cat").value,it:$("intent").value,mode:now.mode,th:now.th,note:""};
  if(!r.q){r.f=JB.marks(now.q);r.sr=JB.serious(now.q,"");}
  now.id=t;a.unshift(r);
  $("recErr").textContent=store(a.slice(0,MAX))?"":"這次沒有存成功，這個瀏覽器目前無法儲存紀錄。要留底的話，請用「複製給 AI 解析」。";
  renderRecords();
}
function reset(q){
  now={q:"",th:[],mode:mode(),done:false,id:null,busy:false};touched={cat:false,intent:false};
  lock(false);lockKinds(false);$("result").hidden=true;still=REST;rest([1,1],REST);labels(null);
  $("say").textContent="平面朝上，捧在手心";$("say2").textContent="默念完要問的那句話，再擲";
  $("q").value=q||"";dots();buttons();onQ();$("q").focus();
}

/* ---------- 解析 ---------- */
function reading(){
  var k=JB.kind(now.th[now.th.length-1]),cat=$("cat").value,it=$("intent").value,sr=now.q?JB.serious(now.q,cat):now.sr||JB.serious("",cat),n=now.th.length,m="";
  if(sr==="med")cat="health";else if(sr==="inv"&&cat==="other")cat="money";
  var d=JB.direction(now.q,it,k,now.f);
  if(now.mode===3)m=n===3&&k==="s"?"連續三次都是聖筊，照連三聖筊的規矩算成立。單純照機率算，八輪大約會遇到一輪。":
    "第 "+n+" 次是"+JIAO[k].name+"，照連三聖筊的規矩，這次沒有成立。"+(n>1?"前面的聖筊不用湊數，看停下來的這一筊就好。":"");
  return{k:k,d:d,cat:cat,mode:m,lit:JB.literal(now.q,it,k,now.f),text:CATS[cat][d],
    warn:{med:"治療、用藥、停藥和檢查，請聽醫師的，不要用這個結果決定。",inv:"投資、借貸和保險，請看數字和合約，也可以問合格的財務人員，不要用這個結果決定。",law:"簽約和訴訟的事，請先問律師或法律扶助，不要用這個結果決定。"}[sr]||""};
}
function show(){
  var r=reading(),c=JB.check(now.q),fx=$("rFix");
  $("result").hidden=false;
  $("rName").textContent=(now.mode===3&&r.k==="s"?"連三聖筊":JIAO[r.k].name)+"："+JIAO[r.k].mean;
  $("rMean").textContent=JIAO[r.k].face+"，意思是"+JIAO[r.k].sub+"。";
  $("rMode").textContent=r.mode;$("rMode").hidden=!r.mode;
  $("rWarn").textContent=r.warn;$("rWarn").hidden=!r.warn;
  $("rNote").hidden=!now.old;
  $("rNote").textContent=now.old?"這筆紀錄沒有存問題文字，也沒有問法資訊。如果當時的問法帶「不」，下面的方向可能相反。":"";
  $("rLit").textContent=r.lit;
  $("rDir").textContent=CATS[r.cat].n+"："+DIR[r.d];$("rCat").textContent=r.text;
  fx.innerHTML="";
  if(r.d==="unclear"){
    var h=add(fx,"div","","hint");
    if(c.length)fixes(h,c,r.cat);else{add(h,"p","可以參考這樣的問法：");chips(h,CATS[r.cat].ex);}
  }
  $("rSteps").innerHTML="";STEPS[r.d==="unclear"?"x":r.k].forEach(function(s){add($("rSteps"),"li",s);});
  $("feel").innerHTML="";$("feelText").textContent="";$("copyBox").innerHTML="";
  FEEL.forEach(function(f){
    var b=add($("feel"),"button",f[0],"ghost");b.type="button";b.setAttribute("aria-pressed","false");
    b.addEventListener("click",function(){$("feel").querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",String(x===b));});$("feelText").textContent=f[1];});
  });
}
function copyText(){
  var r=reading();
  return["擲杯（擲筊）解析請求（象徵性詮釋，非事實或預測）","所問："+(now.q||"（未填）"),"類別："+CATS[r.cat].n,
    "規矩："+(now.mode===3?"連三聖筊":"一次為定"),
    "擲出："+now.th.map(function(t,i){return "第 "+(i+1)+" 次 "+JIAO[JB.kind(t)].name+"（"+face(t[0])+"、"+face(t[1])+"）";}).join("；"),
    "筊象意思："+JIAO[r.k].mean+"（"+JIAO[r.k].sub+"）",r.mode?"連三聖筊："+r.mode:"","本站解讀："+r.lit+r.text,r.warn?"提醒："+r.warn:"",
    "請依擲筊的象徵意義回應我的問題，並給現實層面的建議；不要宿命化，也不要用恐嚇的說法。"].filter(Boolean).join("\n");
}
function copyResult(){
  var text=copyText(),box=$("copyBox");
  function ok(){box.innerHTML="";add(box,"p","已複製。","note");}
  function manual(){box.innerHTML="";add(box,"p","這裡不能自動複製，請手動複製下面的文字。","note");var ta=add(box,"textarea");ta.readOnly=true;ta.setAttribute("aria-label","擲筊結果文字");ta.value=text;ta.focus();ta.select();}
  try{navigator.clipboard.writeText(text).then(ok,manual);}catch(e){manual();}
}

/* ---------- 紀錄清單與機率 ---------- */
function openRecord(r){
  now={q:r.q,th:r.th,mode:r.mode,done:true,id:r.t,busy:false,f:Array.isArray(r.f)?r.f:[],sr:typeof r.sr==="string"?r.sr:"",old:!r.q&&!Array.isArray(r.f)};touched={cat:true,intent:true};
  $("q").value=r.q;$("cat").value=r.cat;$("intent").value=r.it;$("m1").checked=r.mode===1;$("m3").checked=r.mode===3;modeNote();
  $("qHint").innerHTML="";$("stop").hidden=true;lock(true);lockKinds(false);
  var t=r.th[r.th.length-1],k=JB.kind(t);still=REST;rest(t,REST);labels(t);
  $("say").textContent=JIAO[k].name;$("say2").textContent=stamp(r.t)+" 的紀錄";dots();buttons();show();
  $("result").focus({preventScroll:true});$("result").scrollIntoView({block:"start"});
}
function renderRecords(){
  var a=load(),box=$("records");box.innerHTML="";renderMine(a);
  if(!a.length){add(box,"p","還沒有紀錄，擲完會自動存在這個瀏覽器。","note");return;}
  a.forEach(function(r,i){
    var row=add(box,"div","","rec"),names=r.th.map(function(t){return JIAO[JB.kind(t)].name;}).join("、");
    add(row,"p",stamp(r.t)+"｜"+CATS[r.cat].n+"｜"+names,"note");add(row,"p",r.q||"（沒有存問題）");
    var lb=add(row,"label","後來怎麼了"),nt=add(row,"input");nt.type="text";nt.id="note"+i;nt.maxLength=200;nt.value=typeof r.note==="string"?r.note:"";nt.placeholder="有結果再回來寫";lb.setAttribute("for","note"+i);
    nt.addEventListener("change",function(){patch(r.t,function(x){x.note=nt.value.trim();});});
    var v=add(row,"button","看解析","ghost"),d=add(row,"button","刪除","ghost"),sure=false;v.type=d.type="button";
    v.setAttribute("aria-label","看 "+stamp(r.t)+" 的解析");d.setAttribute("aria-label","刪除 "+stamp(r.t)+" 的紀錄");
    v.addEventListener("click",function(){if(!now.busy)openRecord(load().filter(function(x){return x.t===r.t;})[0]||r);});
    d.addEventListener("click",function(){
      if(!sure){sure=true;d.textContent="確定刪除";d.setAttribute("aria-label","確定刪除 "+stamp(r.t)+" 的紀錄");return;}
      $("recErr").textContent=store(load().filter(function(x){return x.t!==r.t;}))?"":"這次沒有刪除成功，這個瀏覽器目前無法更新紀錄。";renderRecords();
    });
  });
}
function bars(box,list){list.forEach(function(x){add(box,"span",x[0]);var i=add(add(box,"div","","t"),"i");i.style.width=(x[1]*100).toFixed(1)+"%";add(box,"b",(x[1]*100).toFixed(1)+"%");});}
function renderOdds(){
  var p=+$("p").value/100,o=JB.prob(p),box=$("odds");$("pOut").textContent=Math.round(p*100)+"%";box.innerHTML="";
  bars(box,[["聖筊",o.s],["笑筊",o.x],["陰筊",o.y],["連三聖筊",o.s3]]);
}
function renderMine(a){
  var n={s:0,x:0,y:0},all=0,box=$("mine");a.forEach(function(r){r.th.forEach(function(t){n[JB.kind(t)]++;all++;});});box.innerHTML="";
  if(!all)return;
  add(box,"h3","你在這個瀏覽器擲過的 "+all+" 次");
  bars(add(box,"div","","odds"),[["聖筊",n.s/all],["笑筊",n.x/all],["陰筊",n.y/all]]);
  if(all<30)add(box,"p","次數還少，比例會跳得很大，看看就好。","note");
}

/* ---------- 開始 ---------- */
Object.keys(CATS).forEach(function(k){var o=add($("cat"),"option",CATS[k].n);o.setAttribute("value",k);});
INTENTS.forEach(function(x){var o=add($("intent"),"option",x[1]);o.setAttribute("value",x[0]);});
CHOICES.forEach(function(c){add($("choices"),"dt",c[0]);add($("choices"),"dd",c[1]+c[2]);});
SOURCES.forEach(function(s){var a=add(add($("sources"),"li"),"a",s[0]);a.setAttribute("href",s[1]);a.setAttribute("target","_blank");a.setAttribute("rel","noopener");});
try{var st=JSON.parse(localStorage.getItem(SET)||"{}");if(st.mode===3){$("m3").checked=true;$("m1").checked=false;}if(st.keep===false)$("keep").checked=false;}catch(e){}
function saveSet(){try{localStorage.setItem(SET,JSON.stringify({mode:mode(),keep:$("keep").checked}));}catch(e){}}
$("form").addEventListener("submit",function(e){e.preventDefault();$("throwBtn").focus();});
$("q").addEventListener("input",onQ);
["cat","intent"].forEach(function(id){$(id).addEventListener("change",function(){
  touched[id]=true;
  if(!now.done){onQ();return;}
  show();patch(now.id,function(x){x.cat=$("cat").value;x.it=$("intent").value;});renderRecords();
});});
["m1","m3"].forEach(function(id){$(id).addEventListener("change",function(){modeNote();buttons();saveSet();});});
$("keep").addEventListener("change",saveSet);
$("throwBtn").addEventListener("click",throwOnce);
$("nextBtn").addEventListener("click",function(){reset(now.done&&JB.kind(now.th[now.th.length-1])==="x"?now.q:now.done?"":$("q").value);});
$("copyBtn").addEventListener("click",copyResult);
$("p").addEventListener("input",renderOdds);
$("cat").value="other";$("intent").value="act";
rest([1,1],REST);modeNote();dots();buttons();renderOdds();renderRecords();
