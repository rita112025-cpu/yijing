/* 占星骰子：三顆十二面骰的立體畫面（自繪，正投影）。結果由 app.js 先決定，這裡只負責把它演出來。 */
"use strict";
var Dice=(function(){
  function circ(x,y,r){return "M"+(x-r)+" "+y+"a"+r+" "+r+" 0 1 0 "+2*r+" 0a"+r+" "+r+" 0 1 0 "+-2*r+" 0";}
  /* 符號畫在 -12 到 12 的格子裡，用線條畫，手機才不會變成彩色表情符號 */
  var NODE="M-4.6 4.9C-12 -3 -7.5 -10 0 -10C7.5 -10 12 -3 4.6 4.9"+circ(-6.6,7.2,3)+circ(6.6,7.2,3);
  var GLYPH=[[
    circ(0,0,9)+circ(0,0,1),
    "M-4 -9.5A9.5 9.5 0 1 1 -4 9.5A12 12 0 0 0 -4 -9.5Z",
    "M-5 -11.5A5 5 0 0 0 5 -11.5"+circ(0,-2,4.5)+"M0 2.5V11.5M-4.2 7H4.2",
    circ(0,-4.8,5.8)+"M0 1V11.5M-4.8 6.3H4.8",
    circ(-2.8,3,6.6)+"M2 -1.8L9.8 -9.6M3.6 -9.8H10V-3.4",
    "M-8.5 -5.5C-7.5 -11.5 0.5 -11.5 0.5 -5.5C0.5 -1 -3.5 2.8 -9 4.5H9.5M5 -10V10.5",
    "M-3.5 -11.5V7M-8 -7.5H1.5M-3.5 -1C-0.5 -5.5 6.5 -5 6.5 0C6.5 4 3 5.5 3 8.3C3 10.6 5.2 11.3 7.2 9.8",
    "M-8 -10.5C-5 -8 -5 -1.5 -8 1M8 -10.5C5 -8 5 -1.5 8 1M-5.8 -4.8H5.8M0 -11V4.5"+circ(0,7.7,3),
    "M-8 -10.5V-6C-8 1.5 8 1.5 8 -6V-10.5M0 -11V11.5M-4.5 6H4.5",
    "M-5.5 10.5V-10.5H1C8 -10.5 8 0.5 1 0.5H-5.5M-5.5 10.5H6.5",
    NODE,"R"+NODE],[
    "M0 10.5V-3C0 -8 -2.3 -10.5 -5 -10.5C-9.4 -10.5 -10 -5.5 -6.8 -3.5M0 -3C0 -8 2.3 -10.5 5 -10.5C9.4 -10.5 10 -5.5 6.8 -3.5",
    circ(0,4.2,6.6)+"M-8.5 -10.8C-7 -4 -3.5 -2.4 0 -2.4C3.5 -2.4 7 -4 8.5 -10.8",
    "M-8.5 -10.5C-4 -7.8 4 -7.8 8.5 -10.5M-8.5 10.5C-4 7.8 4 7.8 8.5 10.5M-3.6 -8.6V8.6M3.6 -8.6V8.6",
    circ(-6,-3,3.3)+circ(6,3,3.3)+"M-9.3 -3C-8.5 -9.5 3 -10.5 9.5 -6.5M9.3 3C8.5 9.5 -3 10.5 -9.5 6.5",
    circ(-5.4,3.2,3.5)+"M-3.2 0.5C-6.5 -4 -5.5 -10.8 0 -10.8C6.2 -10.8 6.4 -5 4.2 0C2.2 5 1.6 10 5 10C7.2 10 8.2 8.6 8.8 6.8",
    "M-11 -8C-9.5 -9.5 -8.3 -8.5 -8.3 -6V7M-8.3 -5C-6.8 -9.8 -3 -9.8 -3 -5V7M-3 -5C-1.5 -9.8 2.3 -9.8 2.3 -5V5C2.3 8.5 4.2 10.5 7.5 11.3M2.3 -2C5 -6.8 9.8 -5 8.8 0C7.8 4.5 3 8.5 -1.2 10.8",
    "M-9.5 8.5H9.5M-9.5 3.5H-3C-8 -1.5 -5.8 -9 0 -9C5.8 -9 8 -1.5 3 3.5H9.5",
    "M-11 -8C-9.5 -9.5 -8.3 -8.5 -8.3 -6V7M-8.3 -5C-6.8 -9.8 -3 -9.8 -3 -5V7M-3 -5C-1.5 -9.8 2.3 -9.8 2.3 -5V5C2.3 10.2 7.5 10.2 10.2 5.2M6.3 5.6L10.3 5L11.2 9",
    "M-9.5 9.5L9.5 -9.5M1.5 -9.8H9.8V-1.5M-7 -1L1 7",
    "M-10 -8.5C-7.8 -10 -6 -8.5 -6 -5.5V4.5M-6 -4C-4.5 -9.8 0.8 -10.2 0.8 -4V5C0.8 9 -1 10.8 -4.2 10.8M0.8 4C0.8 -0.5 8.8 -1.5 8.8 4C8.8 9.5 1.4 8.8 0.8 4",
    "M-10.5 -2L-6.5 -6.5L-2.2 -2L2.2 -6.5L6.5 -2L10.5 -6.5M-10.5 6.5L-6.5 2L-2.2 6.5L2.2 2L6.5 6.5L10.5 2",
    "M-8 -10.5C-3 -4 -3 4 -8 10.5M8 -10.5C3 -4 3 4 8 10.5M-8.5 0H8.5"]];
  function mark(k,v,w,tr){ // k 第幾顆、v 第幾面
    if(k===2)return '<text text-anchor="middle" y="7.4" style="font-size:'+(v>8?19:22)+'px" fill="currentColor">'+(v+1)+"</text>"+(v===5||v===8?'<path d="M-5.5 11H5.5" stroke="currentColor" stroke-width="2"/>':""); // 6 和 9 加底線，倒過來也分得出來
    var g=GLYPH[k][v],flip=g[0]==="R";
    return '<path d="'+(flip?g.slice(1):g)+'"'+(flip?' transform="rotate(180)"':"")+' fill="none" stroke="currentColor" stroke-width="'+(w||2.3)+'" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function icon(k,v){return '<svg viewBox="-14 -14 28 28" aria-hidden="true">'+mark(k,v,2.2)+"</svg>";}

  /* 正十二面體 */
  function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
  function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function unit(a){var l=Math.sqrt(dot(a,a));return[a[0]/l,a[1]/l,a[2]/l];}
  var F=(1+Math.sqrt(5))/2,V=[],N=[],B=[];
  [-1,1].forEach(function(a){[-1,1].forEach(function(b){
    V.push([0,a/F,b*F],[a/F,b*F,0],[a*F,0,b/F]);[-1,1].forEach(function(c){V.push([a,b,c]);});
  });});
  V=V.map(unit);
  [[1,0,F],[1,0,-F],[0,F,1],[0,F,-1],[F,1,0],[F,-1,0]].forEach(function(n){N.push(unit(n));});
  for(var i=5;i>=0;i--)N.push(N[i].map(function(x){return -x;})); // 對面兩面的號碼相加是 13
  var IN=0;
  N.forEach(function(n){
    var near=V.slice().sort(function(a,b){return dot(b,n)-dot(a,n);}).slice(0,5),inr=dot(near[0],n);IN=inr;
    var u=unit(near[0].map(function(x,j){return x-n[j]*inr;})),r=cross(u,n);
    near.sort(function(a,b){return Math.atan2(dot(a,r),dot(a,u))-Math.atan2(dot(b,r),dot(b,u));});
    B.push({n:n,u:u,r:r,p:near});
  });
  /* 鏡頭從斜上方看，朝上的那一面略為後傾 */
  var T=.42,UP=[0,Math.sin(T),Math.cos(T)],BACK=[0,Math.cos(T),-Math.sin(T)],LIGHT=unit([-.45,.75,.62]);
  function pose(v,yaw){ // 讓第 v 面朝上的旋轉矩陣（三列）
    var b=B[v],c=Math.cos(yaw),s=Math.sin(yaw),R=[c,s*BACK[1],s*BACK[2]],U=[-s,c*BACK[1],c*BACK[2]];
    return[0,1,2].map(function(i){return[0,1,2].map(function(j){return R[i]*b.r[j]+U[i]*b.u[j]+UP[i]*b.n[j];});});
  }
  function spin(ax,a,M){
    var c=Math.cos(a),s=Math.sin(a),t=1-c,x=ax[0],y=ax[1],z=ax[2],Q=[[t*x*x+c,t*x*y-s*z,t*x*z+s*y],[t*x*y+s*z,t*y*y+c,t*y*z-s*x],[t*x*z-s*y,t*y*z+s*x,t*z*z+c]];
    return Q.map(function(q){return[0,1,2].map(function(j){return q[0]*M[0][j]+q[1]*M[1][j]+q[2]*M[2][j];});});
  }
  function mul(M,v){return[dot(M[0],v),dot(M[1],v),dot(M[2],v)];}

  var SKIN=[{hi:[255,211,84],lo:[176,104,8],ink:"#3A2200"},{hi:[240,98,70],lo:[132,24,20],ink:"#FFFFFF"},{hi:[255,253,244],lo:[150,156,178],ink:"#1D3A8F"}];
  var HOME=[88,240,392],FLOOR=132,SIZE=74,GLY=.0305,el=[];
  function $(id){return document.getElementById(id);}
  function build(box){
    var h="";
    for(var k=0;k<3;k++){
      h+='<ellipse id="sh'+k+'" rx="62" ry="40" fill="#0B1B4A"/><g id="die'+k+'" style="color:'+SKIN[k].ink+'">';
      for(var v=0;v<12;v++)h+='<g id="f'+k+"_"+v+'" display="none"><polygon id="p'+k+"_"+v+'" stroke-width="2.5" stroke-linejoin="round"/><g id="g'+k+"_"+v+'">'+mark(k,v)+"</g></g>";
      h+="</g>";
    }
    box.innerHTML=h;
    for(k=0;k<3;k++){el[k]=[];for(v=0;v<12;v++)el[k][v]=[$("f"+k+"_"+v),$("p"+k+"_"+v),$("g"+k+"_"+v)];}
  }
  function rgb(k,t){var a=SKIN[k].hi,b=SKIN[k].lo;return "rgb("+a.map(function(x,i){return Math.round(b[i]+(x-b[i])*t);}).join(",")+")";}
  function draw(k,M,x,y,h){
    var S=SIZE*(1+h/700),cy=y-h;
    for(var v=0;v<12;v++){
      var b=B[v],n=mul(M,b.n),e=el[k][v];
      if(n[2]<.03){e[0].setAttribute("display","none");continue;}
      var r=mul(M,b.r),u=mul(M,b.u),t=Math.max(0,Math.min(1,.16+.84*Math.max(0,dot(n,LIGHT)))),g=S*GLY;
      e[0].setAttribute("display","inline");
      e[1].setAttribute("points",b.p.map(function(q){var w=mul(M,q);return(x+S*w[0]).toFixed(1)+","+(cy-S*w[1]).toFixed(1);}).join(" "));
      e[1].setAttribute("fill",rgb(k,t));e[1].setAttribute("stroke",rgb(k,Math.min(1,t+.14)));
      e[2].setAttribute("opacity",Math.max(0,Math.min(1,(n[2]-.15)*6)).toFixed(2)); // 幾乎側面的符號淡出
      e[2].setAttribute("transform","matrix("+[g*r[0],-g*r[1],-g*u[0],g*u[1],x+S*IN*n[0],cy-S*IN*n[1]].map(function(z){return z.toFixed(4);}).join(" ")+")");
    }
    $("sh"+k).setAttribute("transform","translate("+(x+10+h*.25).toFixed(1)+" "+(y+44).toFixed(1)+") scale("+(1-h/420).toFixed(3)+")");
    $("sh"+k).setAttribute("opacity",(.5*(1-h/260)).toFixed(2));
  }
  function still(d){for(var k=0;k<3;k++)draw(k,pose(d[k],0),HOME[k],FLOOR,0);}
  /* landed(k)：第 k 顆停下來；done()：全部停好 */
  function throwTo(d,calm,landed,done){
    if(calm){still(d);for(var i=0;i<3;i++)landed(i);return done();}
    var run=d.map(function(v,k){
      var a=Math.random()*.9-.45;
      return{M:pose(v,(Math.random()-.5)*.5),ax:unit([Math.cos(a),Math.sin(a)*.6,(Math.random()-.5)*.9]),turn:-(4+k*.6+Math.random())*Math.PI,x:HOME[k]+(Math.random()-.5)*10,y:FLOOR+(Math.random()-.5)*10,from:-90-k*40,len:1050+k*420,ok:false};
    }),t0=null,over=false;
    function stop(){
      if(over)return;over=true;clearTimeout(guard);
      run.forEach(function(r,k){draw(k,r.M,r.x,r.y,0);if(!r.ok){r.ok=true;landed(k);}});done();
    }
    var guard=setTimeout(stop,3200); // 分頁切到背景時動畫會停，時間到直接顯示結果
    function step(ms){
      if(over)return;if(t0===null)t0=ms;
      run.forEach(function(r,k){
        if(r.ok)return;
        var a=Math.min(1,(ms-t0)/r.len),q=1-a,h=120*Math.pow(q,1.4)*Math.abs(Math.cos(a*Math.PI*3.5)),e=1-q*q;
        draw(k,spin(r.ax,r.turn*q*q,r.M),r.from+(r.x-r.from)*e,r.y+70*q*q,h);
        if(a>=1){r.ok=true;landed(k);}
      });
      if(run.every(function(r){return r.ok;}))return stop();
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  return{build:build,still:still,throwTo:throwTo,icon:icon,N:N,B:B,pose:pose,mul:mul};
})();
