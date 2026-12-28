/* «عين المدرب»: حسابات تحليل فيديو التمرين (بدون واجهة، وتشتغل في المتصفح وفي node للاختبار).
   المراحل: رصد الأشخاص (YOLOX) ← تحويل موقع القدم إلى أمتار ← تتبّع ← مقاطع لكل لاعب ← تسمية ← إحصائيات.
   القاعدة: إذا التبس لاعبان نقطع التتبّع ولا نخمّن، والمقطع بدون اسم ما يدخل في إحصائيات أحد. */
(function(root){
'use strict';
var VC={};

/* ---------- الرصد ---------- */
// مخرجات YOLOX: لكل خلية [cx,cy,w,h,obj,80 صنفًا]
VC.decode=function(o,S,thr,scale,ox,oy){
  var r=[],i=0;
  [8,16,32].forEach(function(st){var n=S/st; for(var gy=0;gy<n;gy++)for(var gx=0;gx<n;gx++,i+=85){
    var s=o[i+4]*o[i+5]; if(s<thr)continue;
    var w=Math.exp(o[i+2])*st/scale,h=Math.exp(o[i+3])*st/scale;
    r.push({x:(o[i]+gx)*st/scale-w/2+ox,y:(o[i+1]+gy)*st/scale-h/2+oy,w:w,h:h,s:s}); }});
  return r;
};
VC.nms=function(b,thr){
  b.sort(function(p,q){return q.s-p.s;}); var k=[];
  b.forEach(function(a){ if(!k.some(function(c){
    var iw=Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x), ih=Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y); if(iw<=0||ih<=0)return false;
    var I=iw*ih, A=a.w*a.h, C=c.w*c.h; return I/(A+C-I)>thr||I/Math.min(A,C)>.85; // الثاني: قطعة من لاعب انقسم بين مربعين
  }))k.push(a); }); return k;
};
// تقسيم منطقة الملعب إلى مربعات متداخلة حتى لا يصغر اللاعب البعيد
VC.tiles=function(roi,target){
  var ov=.15,n=Math.max(1,Math.min(4,Math.round(roi.w/target))),w=roi.w/(n-(n-1)*ov),r=[];
  for(var i=0;i<n;i++) r.push({x:roi.x+i*w*(1-ov),y:roi.y,w:w,h:roi.h});
  return r;
};

/* ---------- من الصورة إلى الملعب ---------- */
// p: زوايا الملعب في الصورة (بعيدة يسار، بعيدة يمين، قريبة يمين، قريبة يسار). الناتج بالأمتار
VC.homography=function(p,L,W){
  var d=[[0,0],[L,0],[L,W],[0,W]],A=[],i,j,k;
  for(i=0;i<4;i++){var x=p[i][0],y=p[i][1],u=d[i][0],v=d[i][1]; A.push([x,y,1,0,0,0,-u*x,-u*y,u]); A.push([0,0,0,x,y,1,-v*x,-v*y,v]);}
  for(i=0;i<8;i++){ var m=i; for(j=i+1;j<8;j++)if(Math.abs(A[j][i])>Math.abs(A[m][i]))m=j; var t=A[i];A[i]=A[m];A[m]=t; if(Math.abs(A[i][i])<1e-9)return null;
    for(j=0;j<8;j++)if(j!==i){var f=A[j][i]/A[i][i]; for(k=i;k<9;k++)A[j][k]-=f*A[i][k];} }
  return A.map(function(r,i){return r[8]/r[i];}).concat([1]);
};
VC.map=function(H,x,y){var w=H[6]*x+H[7]*y+H[8]; return [(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w];};
// الشكل صحيح إذا كان مضلعًا محدبًا غير متقاطع
VC.convex=function(p){var s=0; for(var i=0;i<4;i++){var a=p[i],b=p[(i+1)%4],c=p[(i+2)%4],z=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]); if(Math.abs(z)<1e-6)return false; if(s&&z>0!==s>0)return false; s=z;} return true;};

/* ---------- الإسناد (الطريقة الهنغارية) ---------- */
VC.assign=function(C){ // C[صف][عمود]، عدد الصفوف ≤ الأعمدة. يرجّع عمود كل صف
  var n=C.length; if(!n)return []; var m=C[0].length,u=new Float64Array(n+1),v=new Float64Array(m+1),p=new Int32Array(m+1),way=new Int32Array(m+1);
  for(var i=1;i<=n;i++){ p[0]=i; var j0=0,minv=new Float64Array(m+1).fill(Infinity),used=new Uint8Array(m+1);
    do{ used[j0]=1; var i0=p[j0],d=Infinity,j1=0; for(var j=1;j<=m;j++)if(!used[j]){var c=C[i0-1][j-1]-u[i0]-v[j]; if(c<minv[j]){minv[j]=c;way[j]=j0;} if(minv[j]<d){d=minv[j];j1=j;}}
      for(j=0;j<=m;j++){if(used[j]){u[p[j]]+=d;v[j]-=d;}else minv[j]-=d;} j0=j1; }while(p[j0]!==0);
    do{var q=way[j0];p[j0]=p[q];j0=q;}while(j0); }
  var r=new Array(n); for(j=1;j<=m;j++)if(p[j])r[p[j]-1]=j-1; return r;
};
function cd(a,b){ if(!a||!b)return 0; var s=0; for(var i=0;i<a.length;i++)s+=(a[i]-b[i])*(a[i]-b[i]); return Math.sqrt(s/(a.length/3)); }
VC.colorDist=cd;

/* ---------- التتبّع ---------- */
var CS=90, MISS=1.4, NEAR=1.6;
VC.Tracker=function(){this.act=[];this.done=[];this.n=0;};
VC.Tracker.prototype={
  _new:function(t,d){ var k={id:++this.n,t:[t],x:[d.x],y:[d.y],b:[d.b],c:d.c&&d.c.slice(),fx:d.x,fy:d.y,vx:0,vy:0,last:t}; this.act.push(k); return k; },
  _end:function(k){ var i=this.act.indexOf(k); if(i>=0)this.act.splice(i,1); this.done.push(k); },
  step:function(t,ds){
    var me=this; this.act.slice().forEach(function(k){if(t-k.last>MISS)me._end(k);});
    var T=this.act.slice(), N=T.length, M=ds.length, out=new Array(M).fill(null), BIG=9;
    var cost=T.map(function(k){ var dt=t-k.last, px=k.fx+k.vx*Math.min(dt,.6), py=k.fy+k.vy*Math.min(dt,.6), g=Math.min(1.3+3*dt,4.5);
      return ds.map(function(d){ var q=Math.hypot(d.x-px,d.y-py); if(q>g)return BIG; var c=cd(k.c,d.c); return c>150?BIG:q/g+.8*Math.min(1.5,c/CS); }); });
    var pairs=[];
    if(N&&M){ // أعمدة وهمية: كل مسار يقدر يبقى بدون رصد
      var C=cost.map(function(r){return r.concat(new Array(N).fill(1.9));}), a=VC.assign(C);
      a.forEach(function(j,i){ if(j<M&&cost[i][j]<1.9)pairs.push([i,j]); });
    }
    // التباس: لو تبادل مسارانِ رصديهما كانت النتيجة قريبة جدًا، نقطع الاثنين ونبدأ من جديد
    var cut={};
    for(var p=0;p<pairs.length;p++)for(var q=p+1;q<pairs.length;q++){ var i=pairs[p][0],j=pairs[p][1],k=pairs[q][0],l=pairs[q][1];
      if(Math.hypot(ds[j].x-ds[l].x,ds[j].y-ds[l].y)>NEAR*2)continue;
      if(cost[i][l]<BIG&&cost[k][j]<BIG&&cost[i][l]+cost[k][j]-cost[i][j]-cost[k][l]<.14){cut[p]=1;cut[q]=1;} }
    // التباس ثانٍ: مسار ضاع رصده بجوار مسار آخر وبقي رصد واحد يناسب الاثنين
    var got={}; pairs.forEach(function(z){got[z[0]]=1;});
    pairs.forEach(function(z,p){ for(var i=0;i<N;i++)if(!got[i]&&cost[i][z[1]]<BIG&&cost[i][z[1]]-cost[z[0]][z[1]]<.14)cut[p]=1; });
    pairs.forEach(function(z,p){ var k=T[z[0]],d=ds[z[1]]; if(cut[p]){me._end(k);out[z[1]]=me._new(t,d);return;}
      var dt=Math.max(.02,t-k.last),px=k.fx+k.vx*dt,py=k.fy+k.vy*dt,rx=d.x-px,ry=d.y-py,A=.6,B=.25;
      k.fx=px+A*rx;k.fy=py+A*ry;k.vx+=B*rx/dt;k.vy+=B*ry/dt; var sp=Math.hypot(k.vx,k.vy); if(sp>9){k.vx*=9/sp;k.vy*=9/sp;}
      k.last=t;k.t.push(t);k.x.push(d.x);k.y.push(d.y);k.b.push(d.b); if(d.c&&k.c)for(var i=0;i<k.c.length;i++)k.c[i]+=.05*(d.c[i]-k.c[i]); out[z[1]]=k; });
    ds.forEach(function(d,j){if(!out[j])out[j]=me._new(t,d);});
    return out;
  },
  finish:function(){ var me=this; this.act.slice().forEach(function(k){me._end(k);}); return this.done.filter(function(k){return k.t.length>=4;}).sort(function(a,b){return a.t[0]-b.t[0];}); }
};
var A0=function(k){return k.t[0];}, Z0=function(k){return k.t[k.t.length-1];};
VC.dur=function(k){return Z0(k)-A0(k);};
function gapCost(a,b){ // هل يمكن أن يكون b تكملة a؟
  var g=A0(b)-Z0(a); if(g<=0)return Infinity; var n=a.x.length-1,d=Math.hypot(b.x[0]-a.x[n],b.y[0]-a.y[n]); if(d>1.5+6.5*g)return Infinity;
  var c=cd(a.c,b.c); if(c>120)return Infinity; return d/(1.5+6.5*g)+c/CS;
}
// وصل المقاطع التي لا منافس لها فقط
VC.stitch=function(tr){
  var used={},prev={}; tr=tr.slice();
  tr.forEach(function(a){ var L=tr.filter(function(b){return A0(b)>Z0(a)&&A0(b)-Z0(a)<3&&gapCost(a,b)<1;}); if(L.length!==1)return; var b=L[0];
    var R=tr.filter(function(z){return z!==a&&Z0(z)<A0(b)&&A0(b)-Z0(z)<3&&gapCost(z,b)<1;}); if(R.length)return; used[a.id]=b;prev[b.id]=a; });
  return tr.filter(function(k){return !prev[k.id];}).map(function(k){ var m=k,o={id:k.id,t:k.t.slice(),x:k.x.slice(),y:k.y.slice(),b:k.b.slice(),c:k.c,th:(k.th||[]).slice()};
    while(used[m.id]){m=used[m.id];['t','x','y','b'].forEach(function(f){Array.prototype.push.apply(o[f],m[f]);});o.th=o.th.concat(m.th||[]);} return o; });
};

/* ---------- التسمية ---------- */
VC.overlap=function(a,b){return Math.min(Z0(a),Z0(b))-Math.max(A0(a),A0(b));};
// هل يمكن أن يكون المقطع لهذا اللاعب؟ (ليس في مكانين في وقت واحد، والمسافة بين مقاطعه ممكنة)
VC.can=function(tr,nm,k,pid){ return tr.every(function(o){ if(o===k||nm[o.id]!==pid)return true; if(VC.overlap(o,k)>.25)return false;
  var a=A0(o)<A0(k)?o:k,b=a===o?k:o,g=Math.max(.2,A0(b)-Z0(a)),n=a.x.length-1; return Math.hypot(b.x[0]-a.x[n],b.y[0]-a.y[n])<=2.5+8*g; }); };
// المقطع التالي الأنفع للسؤال: الأطول بدون اسم (وأقصر من 5 ثوانٍ ما يستاهل السؤال)
VC.nextAsk=function(tr,nm,skip){ var b=null; tr.forEach(function(k){ if(nm[k.id]||(skip&&skip[k.id])||VC.dur(k)<5)return; if(!b||VC.dur(k)>VC.dur(b))b=k; }); return b; };

/* ---------- الإحصائيات ---------- */
var VMAX=9.5; VC.SPRINT=5; VC.FAST=3.6;
function smooth(k){ // وسيط ثم متوسط على نحو ثانية واحدة، على نقاط متساوية كل 0.2 ثانية
  var st=.2,n=Math.floor(VC.dur(k)/st)+1,X=[],Y=[],j=0,i,ok=[]; for(i=0;i<n;i++){var t=A0(k)+i*st; while(j<k.t.length-2&&k.t[j+1]<t)j++; var j2=Math.min(j+1,k.t.length-1),h=k.t[j2]-k.t[j],f=h>0?Math.max(0,Math.min(1,(t-k.t[j])/h)):0; X.push(k.x[j]+(k.x[j2]-k.x[j])*f);Y.push(k.y[j]+(k.y[j2]-k.y[j])*f);ok.push(h<=1.5);}
  var med=function(a){return a.map(function(_,i){var w=a.slice(Math.max(0,i-2),i+3).sort(function(p,q){return p-q;});return w[w.length>>1];});};
  var avg=function(a){return a.map(function(_,i){var r=Math.min(3,i,a.length-1-i),s=0;for(var z=i-r;z<=i+r;z++)s+=a[z];return s/(2*r+1);});};
  return {st:st,x:avg(med(X)),y:avg(med(Y)),ok:ok};
}
VC.statsOf=function(list){ // list: مقاطع لاعب واحد
  var T=0,D=0,F=0,SP=0,top=[];
  list.forEach(function(k){ if(VC.dur(k)<1.5)return; var s=smooth(k),run=0,n=s.x.length;
    for(var i=5;i<n;i++){ if(!s.ok[i]){run=0;continue;} var v=Math.hypot(s.x[i]-s.x[i-5],s.y[i]-s.y[i-5])/(5*s.st); if(v>VMAX){run=0;continue;}
      T+=s.st; D+=(v<.35?0:v)*s.st; if(v>=VC.FAST)F+=s.st; if(v>=VC.SPRINT){run+=s.st; if(run>=.6&&run-s.st<.6)SP++;}else run=0; top.push(v); } });
  top.sort(function(a,b){return b-a;}); // السرعة القصوى: عاشر أعلى قراءة (ثانيتان تقريبًا)، حتى لا ترفعها قراءة شاذة
  var tv=top.length?top[Math.min(9,top.length-1)]:0;
  return {m:Math.round(T/6)/10,d:Math.round(D),ts:Math.round(tv*36)/10,sp:SP,hi:T?Math.round(F/T*1000)/10:0};
};
if(typeof module!=='undefined'&&module.exports)module.exports=VC; else root.VC=VC;
})(typeof window!=='undefined'?window:this);
