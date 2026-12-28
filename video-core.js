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

/* ---------- الكرة ----------
   كاميرا ثابتة: نقارن اللقطة بخلفية الملعب الفارغ، فتبقى الأجسام المتحركة. الكرة = بقعة فاتحة مستديرة، بحجم مناسب للبعد، والعشب حولها من كل جهة.
   أوزان BW محسوبة من مقطعين حقيقيين (ملفات FootAndBall المنشورة)، وانفحص كل مقطع بأوزان الآخر. */
var BW=[1.92,5.09,20.6,-.41,-23.1];
// px, bg: صفوف RGBA بنفس المقاس. sz(y): قطر الكرة المتوقع بالبكسل. الناتج [x,y,w,h,area,fill,bright,iso]
VC.blobs=function(px,bg,w,h,sz){
  var n=w*h,m=new Uint8Array(n),i,j,out=[],st=new Int32Array(4096);
  for(i=0,j=0;i<n;i++,j+=4){ var a=px[j],b=px[j+1],c=px[j+2],v=a<b?(a<c?a:c):(b<c?b:c); if(v<90)continue; var p=bg[j],q=bg[j+1],r=bg[j+2],g=p<q?(p<r?p:r):(q<r?q:r); if(v-g>40)m[i]=1; }
  for(i=0;i<n;i++){ if(m[i]!==1)continue; var sp=0,x0=w,x1=0,y0=h,y1=0,A=0,sx=0,sy=0,sv=0,big=false; st[sp++]=i;m[i]=2;
    var lim=sz((i/w)|0),max=lim*lim*1.9+6;
    while(sp){ var k=st[--sp],x=k%w,y=(k/w)|0; A++; if(A<=max){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;sx+=x;sy+=y;var z=k*4;sv+=Math.min(px[z],px[z+1],px[z+2]);}else big=true;
      for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){ var X=x+dx,Y=y+dy; if(X<0||Y<0||X>=w||Y>=h)continue; var K=Y*w+X; if(m[K]===1){m[K]=2; if(sp<4096)st[sp++]=K;} } }
    var W=x1-x0+1,H=y1-y0+1; if(big||A<Math.max(4,lim*lim*.12)||W>lim*2.2||H>lim*2)continue;
    var cx=sx/A,cy=sy/A,R=Math.max(W,H)*.5+Math.max(2,lim*.3),rn=0,rc=0; for(var t=0;t<32;t++){ var e=Math.cos(t*Math.PI/16),f=Math.sin(t*Math.PI/16); for(var o=0;o<2;o++){ var u=Math.round(cx+e*(R+o*1.5)),s=Math.round(cy+f*(R+o*1.5)); if(u<0||s<0||u>=w||s>=h)continue; var l=(s*w+u)*4; rn++; if(Math.max(Math.abs(px[l]-bg[l]),Math.abs(px[l+1]-bg[l+1]),Math.abs(px[l+2]-bg[l+2]))<=32)rc++; } }
    out.push([cx,cy,W,H,A,A/(W*H),sv/A,rn?rc/rn:0]); }
  return out;
};
VC.median=function(L){ // خلفية من لقطات متباعدة: وسيط كل نقطة
  var n=L[0].length,k=L.length,o=new Uint8ClampedArray(n),a=new Uint8Array(k); for(var i=0;i<n;i++){ if((i&3)===3){o[i]=255;continue;} for(var j=0;j<k;j++){var v=L[j][i],z=j-1; while(z>=0&&a[z]>v){a[z+1]=a[z];z--;} a[z+1]=v;} o[i]=a[k>>1]; } return o; };
function bScore(c,ref){ var z=BW[0]*Math.min(1,c[7])+BW[1]*c[5]+BW[2]*c[6]/ref+BW[3]*Math.min(3,Math.max(c[2]/c[3],c[3]/c[2]))+BW[4]; return Math.max(-1,Math.min(1,z/2.5)); }
// أفضل مسار للكرة عبر المرشّحين. f:[{t,c}]، boxes(t): مربعات اللاعبين، mh(y): طول اللاعب بالبكسل هناك. الناتج [[t,x,y],..] مسارات
VC.ballTrack=function(f,boxes,mh){
  var GAP=.8,VM=34,N=[],al=[]; f.forEach(function(F){F.c.forEach(function(c){al.push(c[6]);});}); if(!al.length)return []; al.sort(function(a,b){return a-b;}); var RF=al[Math.floor(al.length*.97)];
  f.forEach(function(F,fi){ var bx=boxes(F.t); F.c.forEach(function(c){ var h=mh(c[1]),inb=0; bx.forEach(function(b){ var ex=b[2]*.12; if(c[0]>b[0]-ex&&c[0]<b[0]+b[2]+ex&&c[1]>b[1]-b[3]*.05&&c[1]<b[1]+b[3]*1.04)inb=Math.max(inb,c[1]>b[1]+b[3]*.62?1:2); });
    var q=bScore(c,RF),s=q-(inb===2?.5:inb===1?.15:0),d=Math.sqrt(c[2]*c[3]),e=h*.15; if(d>e*1.9||d<e*.3)s-=.4; N.push({fi:fi,t:F.t,x:c[0],y:c[1],h:h,s:s,o:!inb,k:!inb&&c[7]>=.8&&q>0,b:0,p:-1,vx:0,vy:0,u:0}); }); });
  var res=[];
  for(var it=0;it<400;it++){ var best=-1,bs=4,st=0;
    for(var j=0;j<N.length;j++){ var n=N[j]; while(N[st].t<n.t-GAP)st++; if(n.u)continue; n.b=n.s;n.p=-1;n.vx=n.vy=0;
      for(var i=st;i<j;i++){ var m=N[i]; if(m.u||m.fi>=n.fi)continue; var dt=n.t-m.t,u=1.75/n.h,d2=Math.hypot(n.x-m.x,n.y-m.y)*u; if(d2>VM*dt+.3)continue;
        var ex=m.p>=0?Math.hypot(n.x-m.x-m.vx*dt,n.y-m.y-m.vy*dt)*u:d2*.5, v=m.b+n.s-1.2*Math.max(0,dt-.1)-Math.min(1.2,.45*ex/(1+dt*2)); if(v>n.b){n.b=v;n.p=i;n.vx=(n.x-m.x)/dt;n.vy=(n.y-m.y)/dt;} }
      if(n.b>bs){bs=n.b;best=j;} }
    if(best<0)break; var P=[],k=best; while(k>=0){P.push(N[k]);k=N[k].p;} P.reverse(); P.forEach(function(n){n.u=1;});
    var ks=P.filter(function(n){return n.k;}).map(function(n){return n.t;}); P=P.filter(function(n){return ks.filter(function(t){return Math.abs(t-n.t)<=.5;}).length>=3;}); if(P.length<6)continue;
    var a=P[0],far=0; P.forEach(function(n){far=Math.max(far,Math.hypot(n.x-a.x,n.y-a.y)/n.h*1.75);}); if(far<1.6||P.filter(function(n){return n.o;}).length/P.length<.3)continue;
    P=P.filter(function(n){return !res.some(function(r){return n.t>=r[0][0]&&n.t<=r[r.length-1][0];});}); if(P.length>=6)res.push(P.map(function(n){return [n.t,n.x,n.y];})); }
  return res.sort(function(p,q){return p[0][0]-q[0][0];});
};

// مواقع اللاعبين لحظة t (نقدّر ما بين اللقطتين). shift: إزاحة وقت المقطع
VC.boxAt=function(tr,shift){ return function(t){ t+=shift||0; var o=[]; tr.forEach(function(k){ var n=k.t.length; if(t<k.t[0]-.25||t>k.t[n-1]+.25)return; var a=0,z=n-1; while(a<z){var m=(a+z)>>1; if(k.t[m]<t)a=m+1;else z=m;} var p=Math.max(0,a-1),h=k.t[a]-k.t[p]; if(h>1.2)return; var f=h>0?Math.max(0,Math.min(1,(t-k.t[p])/h)):0,B=k.b[p],Q=k.b[a]; o.push({id:k.id,b:B.map(function(v,i){return v+(Q[i]-v)*f;})}); }); return o; }; };

/* ---------- الأحداث: تمريرة، تمريرة مقطوعة، قطع، تسديدة ----------
   ball: نقاط الكرة [t,x,y] مرتبة. at(t): [{id,b}] اللاعبون. team(id): 'A' أو 'B' أو null. C: معايرة المقطع. الناتج [{e,id,t,to}] */
// من يملك الكرة في كل لحظة؟ نختار أقل تسلسل كلفة بين «عند لاعب» و«حرة»: القرب وتوافق السرعة يدلان على اللاعب، وكثرة الانتقال مكلفة
var TP={free:1,sw:.8,steal:2,dv:3,r:.2,r2:.15};
// بكم يبتعد أقرب منافس عن الكرة مقارنة بصاحبها (متر)
function mg(s){ var m=1.5; s.L.forEach(function(q){if(q.id!==s.o.id)m=Math.min(m,q.d-s.o.q.d);}); return m; }
VC.touches=function(ball,at){
  var n=ball.length,S=ball.map(function(p){ var L=at(p[0]).map(function(q){ var b=q.b,h=b[3],u=1.75/h,dx=Math.max(0,b[0]+b[2]*.15-p[1],p[1]-b[0]-b[2]*.85)*u,fy=b[1]+h,dy=p[2]>fy?(p[2]-fy)*u*1.6:p[2]<b[1]+h*.45?(b[1]+h*.45-p[2])*u+.25:0; return {id:q.id,d:Math.hypot(dx,dy),x:b[0]+b[2]/2,y:fy,h:h}; }).filter(function(q){return q.d<2;}).sort(function(a,b){return a.d-b.d;}).slice(0,4); return {t:p[0],x:p[1],y:p[2],L:L}; });
  // سرعة الكرة بالنسبة لكل لاعب قريب (متر/ثانية)، من جار لا يبعد أكثر من ثلث ثانية
  S.forEach(function(s,i){ s.L.forEach(function(q){ var v=[]; [i-2,i+2,i-4,i+4].forEach(function(j){ var z=S[j]; if(!z||Math.abs(z.t-s.t)>.75||z.t===s.t)return; var m=z.L.filter(function(o){return o.id===q.id;})[0]; v.push(m?Math.hypot((s.x-z.x)-(q.x-m.x),(s.y-z.y)-(q.y-m.y))*1.75/q.h/Math.abs(s.t-z.t):12); }); q.v=v.length?Math.min.apply(0,v):3; q.c=TP.r*q.d+TP.r2*q.d*q.d+Math.min(1.6,q.v/TP.dv); }); });
  var D=[]; for(var i=0;i<n;i++){ var opt=S[i].L.map(function(q){return {id:q.id,c:q.c,q:q};}).concat([{id:null,c:TP.free}]),pre=D[i-1],gap=i?S[i].t-S[i-1].t:9;
    opt.forEach(function(o){ if(!pre){o.b=o.c;o.p=-1;return;} o.b=1e9; pre.forEach(function(p,k){ var w=p.id===o.id?0:p.id===null||o.id===null?TP.sw:TP.steal; if(gap>1)w*=.3; if(p.b+w<o.b){o.b=p.b+w;o.p=k;} }); o.b+=o.c; }); D.push(opt); }
  if(!n)return {S:S,T:[]}; var k=0; D[n-1].forEach(function(o,j){if(o.b<D[n-1][k].b)k=j;}); for(i=n-1;i>=0;i--){S[i].o=D[i][k];k=D[i][k].p;}
  var O=[]; for(i=0;i<n;i++){ var o=S[i].o; if(!o.id)continue; var l=O[O.length-1]; if(l&&l.id===o.id&&S[i].t-l.z<2.5){l.z=S[i].t;l.x1=S[i].x;l.y1=S[i].y;l.h=o.q.h;l.j=i;l.n++;l.m+=mg(S[i]);l.d+=o.q.d;} else O.push({id:o.id,a:S[i].t,z:S[i].t,x0:S[i].x,y0:S[i].y,x1:S[i].x,y1:S[i].y,h:o.q.h,i:i,j:i,n:1,m:mg(S[i]),d:o.q.d}); }
  return {S:S,T:O};
};
// طول اللاعب بالبكسل عند كل ارتفاع في الصورة: خط مستقيم من المربعات المرصودة. وإذا قلّت نقدّره من زوايا الملعب
VC.heightAt=function(B,C){
  var n=B.length,a=0,b=0,c=0,d=0; B.forEach(function(q){var y=q[1]+q[3];a+=y;b+=q[3];c+=y*y;d+=y*q[3];}); var k=(n*d-a*b)/(n*c-a*a);
  if(n>=25&&k>0&&k<1.5){var q=(b-k*a)/n; return function(y){return Math.max(12,q+k*y);};}
  var X=(C.pts[2][0]+C.pts[3][0])/2; return function(y){ y=Math.max(y,Math.min(C.pts[0][1],C.pts[1][1])); var p=VC.map(C.H,X-20,y),r=VC.map(C.H,X+20,y); return Math.max(12,1.65*40/Math.max(.05,Math.hypot(p[0]-r[0],p[1]-r[1]))); };
};
// لقطات الكرة في مقطع بعد التسمية. who(id): هوية اللاعب (مقطعان لنفس اللاعب = هوية واحدة)، team(هوية)، gk(هوية)
VC.clipEvents=function(C,tr,shift,who,team,gk){
  if(!C.ball||C.ball.length<6)return []; var at=VC.boxAt(tr,shift),span={}; tr.forEach(function(k){var w=who(k.id);(span[w]=span[w]||[]).push([k.t[0],k.t[k.t.length-1]]);});
  var E=VC.events(C.ball,function(t){return at(t).map(function(q){return {id:who(q.id),b:q.b};});},team,C,function(a,b){ return a!==b&&((a[0]==='='&&b[0]==='=')||(span[a]||[]).some(function(p){return (span[b]||[]).some(function(q){return Math.min(p[1],q[1])-Math.max(p[0],q[0])>1;});})); });
  E.slice().forEach(function(e){ if(e.e==='sh'&&e.to&&gk(e.to)&&team(e.to)!==team(e.id))E.push({e:'sv',id:e.to,t:e.t+.5,to:e.id,q:e.q}); });
  return E.filter(function(e){return e.e==='sv'||!gk(e.id)||e.e==='ps'||e.e==='pf';}).sort(function(a,b){return a.t-b.t;});
};
// diff(a,b): هل نحن متأكدون أنهما لاعبان مختلفان؟ (قد يكون مقطعان لنفس اللاعب بعد انقطاع)
VC.events=function(ball,at,team,C,diff){
  var q=VC.touches(ball,at),S=q.S,T=q.T,E=[];
  T.forEach(function(a,n){ var b=T[n+1],next=b&&b.a-a.z<4?b:null,ta=team(a.id),tb=next&&team(next.id);
    // التسديدة: كرة سريعة متجهة إلى المرمى، ولا يستلمها زميل
    var F=S.slice(a.j,next?next.i+1:S.length).filter(function(p){return p.t-a.z<1.6;}),shot=false;
    if(ta&&F.length>=3&&!(next&&tb===ta)){ var M=F.map(function(p){var m=VC.map(C.H,p.x,p.y);return [m[0],m[1],p.t];}),p0=M[0],pz=M[M.length-1],v=0; M.forEach(function(m,i){for(var z=i+1;z<M.length;z++){var dt=M[z][2]-m[2]; if(dt<.18)continue; v=Math.max(v,Math.hypot(M[z][0]-m[0],M[z][1]-m[1])/dt); break;}});
      if(v>=8&&v<50)[0,C.L].forEach(function(g){ var q=M.reduce(function(b,m){return Math.abs(m[0]-g)<Math.abs(b[0]-g)?m:b;},p0),dx=q[0]-p0[0],D=Math.abs(g-p0[0]),dist=Math.hypot(D,C.W/2-p0[1]); if((g-p0[0])*dx<=0||Math.abs(dx)<Math.min(1.5,D*.4))return;
        var y=p0[1]+(q[1]-p0[1])*(g-p0[0])/dx; if(Math.abs(y-C.W/2)<=(C.g||5)/2+2.5&&dist<=Math.min(30,C.L*.6)&&Math.abs(g-q[0])<=Math.max(4,D*.45))shot=true; }); }
    if(shot){E.push({e:'sh',id:a.id,t:a.z,to:next?next.id:null,q:a.n>=3&&a.m/a.n>=.35?1:0});return;}
    if(!next||!ta||!tb||(ta===tb&&diff&&!diff(a.id,next.id)))return; var d=Math.hypot(next.x0-a.x1,next.y0-a.y1)/((a.h+next.h)/2)*1.75;
    // q=1: واضحة فتُحسب وحدها. q=0: غير مؤكدة (الكرة غابت طويلًا أو اللاعبان متلاصقان) فيؤكدها المدرب
    var gap=next.a-a.z,few=Math.min(a.n,next.n),mar=Math.min(a.m/a.n,next.m/next.n);
    if(ta===tb){ if(d>=2)E.push({e:'ps',id:a.id,t:a.z,to:next.id,q:gap<=1.5&&few>=6&&mar>=.4?1:0}); }
    else{ if(d>=3&&gap>.2&&d/gap>=5)E.push({e:'pf',id:a.id,t:a.z,to:next.id,q:0}); E.push({e:'tk',id:next.id,t:next.a,to:a.id,q:gap<=1&&few>=7&&d<=4.5?1:0}); } });
  return E;
};
if(typeof module!=='undefined'&&module.exports)module.exports=VC; else root.VC=VC;
})(typeof window!=='undefined'?window:this);
