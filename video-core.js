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
VC.tiles=function(roi,hh,ok){
  // النموذج يصغّر كل قطعة إلى 640 بكسل، ويضعف إذا صار طول اللاعب أقل من 30 (قيس على صور حقيقية: 20 بكسل 78%، و35 فأكثر 90% تقريبًا).
  // لذلك: صف قطع صغيرة للبعيدين، ثم صفوف أكبر كلما اقتربوا. hh(y): طول من قدمه عند y. ok(x,y,w,h): هل في القطعة جزء من الملعب؟
  var r=[],y=roi.y,B=roi.y+roi.h,R=roi.x+roi.w; for(var g=0;g<6;g++){ var s=Math.max(480,Math.min(Math.max(roi.w,roi.h),640*Math.max(1,hh(y+hh(y))/34))),last=y+s>=B-8,h=Math.min(s,B-y);
    var L=[],n=Math.max(1,Math.ceil((roi.w-s*.12)/(s*.88)-.15)),w=n===1?roi.w:roi.w/(n-(n-1)*.12); for(var i=0;i<n;i++){var x=roi.x+i*w*.88; if(!ok||ok(x,y,w,h))L.push({x:x,y:y,w:Math.min(w,R-x),h:h});}
    r=r.concat(L); if(last)break; y=y+s-Math.min(s*.5,hh(y+s)*1.05); }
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
VC.unmap=function(H,X,Y){ var a=H[0]-X*H[6],b=H[1]-X*H[7],c=X*H[8]-H[2],d=H[3]-Y*H[6],e=H[4]-Y*H[7],f=Y*H[8]-H[5],D=a*e-b*d; return [(c*e-b*f)/D,(a*f-c*d)/D]; };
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
// اللاعب البعيد: خطأ بكسل واحد في قدمه يساوي مترًا أو أكثر في العمق (باتجاه الكاميرا)، ولا يكاد يؤثر يمينًا ويسارًا.
// e: كم مترًا في العمق يساوي خطأ المربع المعتاد. نقسم فرق العمق عليه حتى لا ينقطع تتبّعه، ونمهّد حركته في العمق أكثر
var DN=.15;
VC.blur=function(H,x,y,h){ var s=Math.max(1.5,.022*h),a=VC.map(H,x,y-s/2),b=VC.map(H,x,y+s/2); return [b[0]-a[0],b[1]-a[1]]; };
function far(dx,dy,e){ var l=e?Math.hypot(e[0],e[1]):0; if(l<=DN)return [dx,dy,1,0,1]; var u=e[0]/l,v=e[1]/l,p=dx*u+dy*v,q=dy*u-dx*v; return [p/(l/DN),q,u,v,l/DN]; }
VC.Tracker=function(){this.act=[];this.done=[];this.n=0;};
VC.Tracker.prototype={
  _new:function(t,d){ var k={id:++this.n,t:[t],x:[d.x],y:[d.y],b:[d.b],c:d.c&&d.c.slice(),fx:d.x,fy:d.y,vx:0,vy:0,last:t}; this.act.push(k); return k; },
  _end:function(k){ var i=this.act.indexOf(k); if(i>=0)this.act.splice(i,1); this.done.push(k); },
  step:function(t,ds){
    var me=this; this.act.slice().forEach(function(k){if(t-k.last>MISS)me._end(k);});
    var T=this.act.slice(), N=T.length, M=ds.length, out=new Array(M).fill(null), BIG=9;
    var cost=T.map(function(k){ var dt=t-k.last, px=k.fx+k.vx*Math.min(dt,.6), py=k.fy+k.vy*Math.min(dt,.6), g=Math.min(1.3+3*dt,4.5);
      return ds.map(function(d){ var z=far(d.x-px,d.y-py,d.e),q=Math.hypot(z[0],z[1]); if(q>g)return BIG; var c=cd(k.c,d.c); return c>150?BIG:q/g+.8*Math.min(1.5,c/CS); }); });
    var pairs=[];
    if(N&&M){ // أعمدة وهمية: كل مسار يقدر يبقى بدون رصد
      var C=cost.map(function(r){return r.concat(new Array(N).fill(1.9));}), a=VC.assign(C);
      a.forEach(function(j,i){ if(j<M&&cost[i][j]<1.9)pairs.push([i,j]); });
    }
    // التباس: لو تبادل مسارانِ رصديهما كانت النتيجة قريبة جدًا، نقطع الاثنين ونبدأ من جديد
    var cut={};
    for(var p=0;p<pairs.length;p++)for(var q=p+1;q<pairs.length;q++){ var i=pairs[p][0],j=pairs[p][1],k=pairs[q][0],l=pairs[q][1];
      var z=far(ds[j].x-ds[l].x,ds[j].y-ds[l].y,ds[j].e); if(Math.hypot(z[0],z[1])>NEAR*2)continue;
      if(cost[i][l]<BIG&&cost[k][j]<BIG&&cost[i][l]+cost[k][j]-cost[i][j]-cost[k][l]<.25){cut[p]=1;cut[q]=1;} }
    // التباس ثانٍ: مسار ضاع رصده بجوار مسار آخر وبقي رصد واحد يناسب الاثنين
    var got={}; pairs.forEach(function(z){got[z[0]]=1;});
    pairs.forEach(function(z,p){ for(var i=0;i<N;i++)if(!got[i]&&cost[i][z[1]]<BIG&&cost[i][z[1]]-cost[z[0]][z[1]]<.25)cut[p]=1; });
    pairs.forEach(function(z,p){ var k=T[z[0]],d=ds[z[1]]; if(cut[p]){me._end(k);out[z[1]]=me._new(t,d);return;}
      var dt=Math.max(.02,t-k.last),px=k.fx+k.vx*dt,py=k.fy+k.vy*dt,rx=d.x-px,ry=d.y-py,A=.6,B=.25;
      var w=far(rx,ry,d.e),wa=w[4]>1?A*w[0]:0,wb=w[4]>1?B*w[0]/w[4]:0; if(w[4]>1){ k.fx=px+wa*w[2]-A*w[1]*w[3];k.fy=py+wa*w[3]+A*w[1]*w[2];k.vx+=(wb*w[2]-B*w[1]*w[3])/dt;k.vy+=(wb*w[3]+B*w[1]*w[2])/dt; } else { k.fx=px+A*rx;k.fy=py+A*ry;k.vx+=B*rx/dt;k.vy+=B*ry/dt; } var sp=Math.hypot(k.vx,k.vy); if(sp>9){k.vx*=9/sp;k.vy*=9/sp;}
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
  // مرتبة بالبداية وبالنهاية، فنفحص الثواني الثلاث المجاورة فقط لا كل المقاطع
  var S=tr.filter(function(k){return k.t.length;}).sort(function(a,b){return A0(a)-A0(b);}),E=S.slice().sort(function(a,b){return Z0(a)-Z0(b);});
  var lo=function(a,f,v){var i=0,z=a.length;while(i<z){var m=(i+z)>>1;if(f(a[m])<v)i=m+1;else z=m;}return i;};
  tr.forEach(function(a){ var L=[],i,t=Z0(a); for(i=lo(S,A0,t);i<S.length&&L.length<2&&A0(S[i])-t<3;i++)if(A0(S[i])>t&&gapCost(a,S[i])<1)L.push(S[i]); if(L.length!==1)return; var b=L[0],R=[],u=A0(b);
    for(i=lo(E,Z0,u)-1;i>=0&&!R.length&&u-Z0(E[i])<3;i--)if(E[i]!==a&&gapCost(E[i],b)<1)R.push(E[i]); if(R.length)return; used[a.id]=b;prev[b.id]=a; });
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
  var n=w*h,i,j,out=[],K0=blobMem(bg,n),m=K0.m,st=K0.st,gm=K0.g,li=K0.li,ln=0;
  for(i=0,j=0;i<n;i++,j+=4){ var a=px[j]; if(a<90)continue; var b=px[j+1]; if(b<90)continue; var c=px[j+2]; if(c<90)continue; if((a<b?(a<c?a:c):(b<c?b:c))-gm[i]>40){m[i]=1;li[ln++]=i;} }
  for(var q0=0;q0<ln;q0++){ i=li[q0]; if(m[i]!==1)continue; var sp=0,x0=w,x1=0,y0=h,y1=0,A=0,sx=0,sy=0,sv=0,big=false; st[sp++]=i;m[i]=2;
    var lim=sz((i/w)|0),max=lim*lim*1.9+6;
    while(sp){ var k=st[--sp],x=k%w,y=(k/w)|0; A++; if(A<=max){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;sx+=x;sy+=y;var z=k*4;sv+=Math.min(px[z],px[z+1],px[z+2]);}else big=true;
      for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){ var X=x+dx,Y=y+dy; if(X<0||Y<0||X>=w||Y>=h)continue; var K=Y*w+X; if(m[K]===1){m[K]=2; if(sp<4096)st[sp++]=K;} } }
    var W=x1-x0+1,H=y1-y0+1; if(big||A<Math.max(4,lim*lim*.12)||W>lim*2.2||H>lim*2)continue;
    var cx=sx/A,cy=sy/A,R=Math.max(W,H)*.5+Math.max(2,lim*.3),rn=0,rc=0; for(var t=0;t<32;t++){ var e=Math.cos(t*Math.PI/16),f=Math.sin(t*Math.PI/16); for(var o=0;o<2;o++){ var u=Math.round(cx+e*(R+o*1.5)),s=Math.round(cy+f*(R+o*1.5)); if(u<0||s<0||u>=w||s>=h)continue; var l=(s*w+u)*4; rn++; if(Math.max(Math.abs(px[l]-bg[l]),Math.abs(px[l+1]-bg[l+1]),Math.abs(px[l+2]-bg[l+2]))<=32)rc++; } }
    out.push([cx,cy,W,H,A,A/(W*H),sv/A,rn?rc/rn:0]); }
  for(i=0;i<ln;i++)m[li[i]]=0;
  return out;
};
// لكل خلفية: أغمق قناة في كل نقطة، وقناع نعيد استعماله. تُحذف مع الخلفية نفسها
var BM=new WeakMap(); function blobMem(bg,n){ var K=BM.get(bg); if(!K||K.n!==n){ K={n:n,m:new Uint8Array(n),st:new Int32Array(4096),li:[],g:new Uint8Array(n)}; for(var i=0,j=0;i<n;i++,j+=4)K.g[i]=Math.min(bg[j],bg[j+1],bg[j+2]); BM.set(bg,K); } return K; }
VC.median=function(L){ // خلفية من لقطات متباعدة: وسيط كل نقطة
  var n=L[0].length,k=L.length,o=new Uint8ClampedArray(n),a=new Uint8Array(k); for(var i=0;i<n;i++){ if((i&3)===3){o[i]=255;continue;} for(var j=0;j<k;j++){var v=L[j][i],z=j-1; while(z>=0&&a[z]>v){a[z+1]=a[z];z--;} a[z+1]=v;} o[i]=a[k>>1]; } return o; };
function bScore(c,ref){ var z=BW[0]*Math.min(1,c[7])+BW[1]*c[5]+BW[2]*(1+(c[6]/ref-1)*BP.br)+BW[3]*Math.min(3,Math.max(c[2]/c[3],c[3]/c[2]))+BW[4]; return Math.max(-1,Math.min(1,z/2.5)); }
// أفضل مسار للكرة عبر المرشّحين. f:[{t,c}]، boxes(t): مربعات اللاعبين، mh(y): طول اللاعب بالبكسل هناك. الناتج [[t,x,y],..] مسارات
var BP={gap:1.4,min:4.5,g:.95,cap:1.2,ex:1.1,i2:.31,i1:.2,k:3,kw:2.5,o:.3,far:1.5,br:.35};
VC.ballTrack=function(f,boxes,mh){
  var GAP=BP.gap,VM=34,N=[],al=[],bl=[]; f.forEach(function(F){F.c.forEach(function(c){ al.push(c[6]); var d=Math.sqrt(c[2]*c[3]),e=mh(c[1])*.15; if(d>e*.5&&d<e*1.9&&c[7]>=.8&&c[5]>.5&&Math.max(c[2]/c[3],c[3]/c[2])<2.2)bl.push(c[6]); });}); if(!al.length)return [];
  // لمعان الكرة المتوقع: من البقع التي تشبه الكرة وحدها. لمعان القائمين والخطوط تحت كشافات الليل أقوى من الكرة، فلا يدخل في الحساب
  var by=function(a,b){return a-b;}; al.sort(by);bl.sort(by); var RF=bl.length>=20?bl[Math.floor(bl.length*.8)]:al[Math.floor(al.length*.97)];
  f.forEach(function(F,fi){ var bx=boxes(F.t); F.c.forEach(function(c){ var h=mh(c[1]),inb=0; bx.forEach(function(b){ var ex=b[2]*.12; if(c[0]>b[0]-ex&&c[0]<b[0]+b[2]+ex&&c[1]>b[1]-b[3]*.05&&c[1]<b[1]+b[3]*1.04)inb=Math.max(inb,c[1]>b[1]+b[3]*.62?1:2); });
    var q=bScore(c,RF),s=q-(inb===2?BP.i2:inb===1?BP.i1:0),d=Math.sqrt(c[2]*c[3]),e=h*.15; if(d>e*1.9||d<e*.3)s-=.4; N.push({fi:fi,t:F.t,x:c[0],y:c[1],h:h,s:s,o:!inb,k:!inb&&c[7]>=.8&&q>0,b:0,p:-1,vx:0,vy:0,u:0}); }); });
  var res=[];
  // بعد كل مسار نعيد حساب النقاط التي تغيّر ما قبلها فقط. Q: النقاط التي أُخذت أو تغيّرت
  for(var it=0;it<400;it++){ var best=-1,bs=BP.min,st=0;
    var Q=[],qs=0; for(var j=0;j<N.length;j++){ var n=N[j]; while(N[st].t<n.t-GAP)st++; if(n.u){if(n.u===it)Q.push(j);continue;}
      if(it){ while(qs<Q.length&&Q[qs]<st)qs++; var dirty=false; for(var z=qs;z<Q.length;z++){ var w=N[Q[z]],wx=n.x-w.x,wy=n.y-w.y,wl=(VM*(n.t-w.t)+.3)*n.h/1.75; if(w.fi<n.fi&&wx*wx+wy*wy<=wl*wl*1.000001){dirty=true;break;} } if(!dirty){if(n.b>bs){bs=n.b;best=j;}continue;} }
      var ob=n.b,op=n.p; n.b=n.s;n.p=-1;n.vx=n.vy=0;
      for(var i=st;i<j;i++){ var m=N[i]; if(m.u||m.fi>=n.fi)continue; var dt=n.t-m.t,ub=m.b+n.s-BP.g*Math.max(0,dt-.1); if(ub<=n.b)continue; var u=1.75/n.h,ax=n.x-m.x,ay=n.y-m.y,lm=(VM*dt+.3)/u; if(ax*ax+ay*ay>lm*lm*1.000001)continue; var d2=Math.hypot(n.x-m.x,n.y-m.y)*u; if(d2>VM*dt+.3)continue;
        var ex=m.p>=0?Math.hypot(n.x-m.x-m.vx*dt,n.y-m.y-m.vy*dt)*u:d2*.5, v=m.b+n.s-BP.g*Math.max(0,dt-.1)-Math.min(BP.cap,BP.ex*ex/(1+dt*2)); if(v>n.b){n.b=v;n.p=i;n.vx=(n.x-m.x)/dt;n.vy=(n.y-m.y)/dt;} }
      if(it&&(n.b!==ob||n.p!==op))Q.push(j); if(n.b>bs){bs=n.b;best=j;} }
    if(best<0)break; var P=[],k=best; while(k>=0){P.push(N[k]);k=N[k].p;} P.reverse(); P.forEach(function(n){n.u=it+1;});
    var ks=P.filter(function(n){return n.k;}).map(function(n){return n.t;}); P=P.filter(function(n){return ks.filter(function(t){return Math.abs(t-n.t)<=BP.kw;}).length>=BP.k;}); if(P.length<6)continue;
    var a=P[0],far=0; P.forEach(function(n){far=Math.max(far,Math.hypot(n.x-a.x,n.y-a.y)/n.h*1.75);}); if(far<BP.far||P.filter(function(n){return n.o;}).length/P.length<BP.o)continue;
    P=P.filter(function(n){return !res.some(function(r){return n.t>=r[0][0]&&n.t<=r[r.length-1][0];});}); if(P.length>=6)res.push(P.map(function(n){return [n.t,n.x,n.y];})); }
  return res.sort(function(p,q){return p[0][0]-q[0][0];});
};

// مواقع اللاعبين لحظة t (نقدّر ما بين اللقطتين). shift: إزاحة وقت المقطع
// حواف المربعات تهتز من لقطة إلى أخرى، فنمهّدها بخط مستقيم على نصف ثانية تقريبًا قبل حساب قرب الكرة من القدم
function calm(k){ var n=k.t.length,R=TP.calm; if(!R)return k.b; return k.b.map(function(_,i){ var s0=0,s1=0,s2=0,y=[0,0,0,0],z=[0,0,0,0]; for(var j=Math.max(0,i-3);j<Math.min(n,i+4);j++){ var u=k.t[j]-k.t[i]; if(Math.abs(u)>.65)continue; var w=Math.exp(-u*u/(2*R*R)),b=k.b[j],q=[b[0]+b[2]/2,b[1]+b[3],b[2],b[3]]; s0+=w;s1+=w*u;s2+=w*u*u; for(var c=0;c<4;c++){y[c]+=w*q[c];z[c]+=w*u*q[c];} } var D=s0*s2-s1*s1,o=y.map(function(v,c){return D>1e-6?(v*s2-z[c]*s1)/D:v/s0;}); return [o[0]-o[2]/2,o[1]-o[3],o[2],o[3]]; }); }
VC.boxAt=function(tr,shift){ var B0={},IX={}; // IX: المقاطع الموجودة في كل ثانية، حتى لا نمر على كل المقاطع لكل نقطة
   tr.forEach(function(k,i){B0[i]=calm(k); for(var s=Math.floor(k.t[0]-.25),e=Math.floor(k.t[k.t.length-1]+.25);s<=e;s++)(IX[s]=IX[s]||[]).push(i);}); return function(t){ t+=shift||0; var o=[]; (IX[Math.floor(t)]||[]).forEach(function(ki){ var k=tr[ki],n=k.t.length; if(t<k.t[0]-.25||t>k.t[n-1]+.25)return; var a=0,z=n-1; while(a<z){var m=(a+z)>>1; if(k.t[m]<t)a=m+1;else z=m;} var p=Math.max(0,a-1),h=k.t[a]-k.t[p]; if(h>1.2)return; var f=h>0?Math.max(0,Math.min(1,(t-k.t[p])/h)):0,B=B0[ki][p],Q=B0[ki][a]; o.push({id:k.id,b:B.map(function(v,i){return v+(Q[i]-v)*f;})}); }); return o; }; };

/* ---------- الأحداث: تمريرة، تمريرة مقطوعة، قطع، تسديدة ----------
   ball: نقاط الكرة [t,x,y] مرتبة. at(t): [{id,b}] اللاعبون. team(id): 'A' أو 'B' أو null. C: معايرة المقطع. الناتج [{e,id,t,to}] */
// من يملك الكرة في كل لحظة؟ نختار أقل تسلسل كلفة بين «عند لاعب» و«حرة»: القرب وتوافق السرعة يدلان على اللاعب، وكثرة الانتقال مكلفة
var TP={kv:9,kd:4,kr:1.6,k0:9.583,kb:.341,kf:.174,free:1.13,fast:.283,fv:15.193,sw:.237,steal:4.304,dv:.742,cap:.853,r:.163,r2:.111,core:.338,dmin:1.662,far:1.968,tol:.015,bw:.438,calm:.355};
// ثقتنا في كل لقطة (0 إلى 1): أوزان تعلّمناها من مئات اللقطات المعروفة في المحاكاة (tests/sim_ball.js). وتحتها [حد الحساب التلقائي، حد السؤال]
var EW={ps:[0.247,0.154,0.379,0,0,0.553,0.209,0.428,-0.101,0,0,-0.073,-0.449,-0.025,0.194,-0.546,0],pf:[-1.299,0.08,-0.723,0,0,0.76,0.32,1.615,0.027,0,0,-0.249,-0.217,0.126,-0.286,-0.571,0],tk:[0.465,-0.394,-0.605,0,0,0.455,0.621,0.722,-0.059,0,0,0.144,-0.252,0.155,-0.297,0.337,0],sh:[-1.749,0.027,0.594,0,0,0.525,0.098,0.091,0.448,0,0,0.989,-0.547,-0.022,0.537,-0.496,0]},EQ={ps:[.65,.4],pf:[2,.2],tk:[.6,.3],sh:[.6,.25]};
VC.TP=TP;
function mg(s){ var m=1.5; s.L.forEach(function(q){if(q.id!==s.o.id)m=Math.min(m,q.d-s.o.q.d);}); return m; }
// المسافات بالمتر على أرض الملعب (لا بالبكسل)، لأن العمق في الصورة مضغوط. ونتسامح في العمق بقدر خطأ حواف المربع
VC.touches=function(ball,at,C){
  var n=ball.length,S=ball.map(function(p){ var L=at(p[0]).map(function(q){ var b=q.b,h=b[3],x=b[0]+b[2]/2,y=b[1]+h,f=VC.map(C.H,x,y),e=VC.map(C.H,x,y+h*TP.tol),g=VC.map(C.H,p[1],p[2]+h*.06),X=g[0]-f[0],Y=g[1]-f[1],l=Math.hypot(e[0]-f[0],e[1]-f[1])||1e-6,ux=(e[0]-f[0])/l,uy=(e[1]-f[1])/l,dep=X*ux+Y*uy,lat=X*-uy+Y*ux; dep=Math.sign(dep)*Math.max(0,Math.abs(dep)-l); lat=Math.max(0,Math.abs(lat)-TP.bw); return {id:q.id,d:p[2]<b[1]+h*.3?9:Math.hypot(dep,lat),X:X,Y:Y,h:h}; });
    var g=VC.map(C.H,p[1],p[2]+(L.length?L[0].h*.06:3)); return {t:p[0],x:p[1],y:p[2],m:g,A:L,L:L.filter(function(q){return q.d<TP.far;}).sort(function(a,b){return a.d-b.d;}).slice(0,4)}; });
  S.so=S.every(function(p,i){return !i||p.t>=S[i-1].t;}); // غالبًا مرتبة بالوقت، إلا إذا أحاط مسار للكرة بمسار آخر
  // سرعة الكرة بالنسبة لكل لاعب قريب، وأقل قيمة من عدة جيران حتى لا تخدعنا هزّة لحظية
  var dts=[]; for(var z0=1;z0<n;z0++)dts.push(S[z0].t-S[z0-1].t); dts.sort(function(a,b){return a-b;}); var step=dts[dts.length>>1]||.1,nb=Math.max(1,Math.round(.2/step)),pw=Math.min(1,step/.1); // الكلفة لكل ثانية لا لكل لقطة
  // تغيّر سرعة الكرة فجأة = لمسها أحد. والكرة الحرة لا تغيّر سرعتها فجأة
  S.forEach(function(s,i){ var a=S[i-nb],b=S[i+nb]; s.k=0; if(!a||!b||b.t-a.t>.65)return; var u=s.t-a.t,v=b.t-s.t; s.k=Math.max(0,Math.min(1,(Math.hypot((b.m[0]-s.m[0])/v-(s.m[0]-a.m[0])/u,(b.m[1]-s.m[1])/v-(s.m[1]-a.m[1])/u)-TP.k0)/6)); });
  S.forEach(function(s,i){ var w=99; s.L.forEach(function(q){ var v=[]; [-nb,nb,-2*nb,2*nb].forEach(function(k){ var z=S[i+k]; if(!z||Math.abs(z.t-s.t)>.75||z.t===s.t)return; var m=z.A.filter(function(o){return o.id===q.id;})[0]; if(m)v.push(Math.hypot(m.X-q.X,m.Y-q.Y)/Math.abs(s.t-z.t)); }); q.v=v.length?Math.min.apply(0,v):3; w=Math.min(w,q.v); q.c=TP.r*q.d+TP.r2*q.d*q.d+Math.min(TP.cap,q.v/TP.dv)*(1-s.k)-TP.kb*s.k*Math.max(0,1-q.d/1.6); }); s.f=TP.free-(s.L.length?TP.fast*Math.min(1,w/TP.fv):TP.fast)+TP.kf*s.k; });
  var D=[]; for(var i=0;i<n;i++){ var opt=S[i].L.map(function(q){return {id:q.id,c:q.c*pw,q:q};}).concat([{id:null,c:S[i].f*pw}]),pre=D[i-1],gap=i?S[i].t-S[i-1].t:9;
    opt.forEach(function(o){ if(!pre){o.b=o.c;o.p=-1;return;} o.b=1e9; pre.forEach(function(p,k){ var w=p.id===o.id?0:p.id===null||o.id===null?TP.sw:TP.steal; if(gap>1)w*=.3; if(p.b+w<o.b){o.b=p.b+w;o.p=k;} }); o.b+=o.c; }); D.push(opt); }
  if(!n)return {S:S,T:[]}; var k=0; D[n-1].forEach(function(o,j){if(o.b<D[n-1][k].b)k=j;}); for(i=n-1;i>=0;i--){S[i].o=D[i][k];k=D[i][k].p;}
  var O=[]; for(i=0;i<n;i++){ var o=S[i].o; if(!o.id)continue; var l=O[O.length-1]; if(l&&l.id===o.id&&S[i].t-l.t1<2.5)l.I.push(i); else O.push(l={id:o.id,I:[i],h:o.q.h}); l.t1=S[i].t; l.h=o.q.h; }
  // نقطة الركل ونقطة الاستلام: آخر وأول لحظة كانت فيها الكرة قريبة فعلًا من قدم اللاعب
  O.forEach(function(l){ var dm=l.I.map(function(i){return S[i].o.q.d;}).sort(function(a,b){return a-b;}),lim=dm[dm.length>>2]+TP.core,K=l.I.filter(function(i){return S[i].o.q.d<=lim;}),p=S[K[0]],q=S[K[K.length-1]]; l.i=K[0];l.j=K[K.length-1];l.a=p.t;l.z=q.t;l.m0=p.m;l.m1=q.m;l.n=l.I.length;l.m=l.I.reduce(function(t,i){return t+mg(S[i]);},0);l.d=dm.reduce(function(t,v){return t+v;},0); });
  // الركلة القوية: الكرة انطلقت فجأة، فآخر من كان قريبًا منها هو من ركلها ولو لم يطل بقاؤها عنده
  var sp=function(i,j){var a=S[i],b=S[j]; return a&&b&&b.t-a.t>.05&&b.t-a.t<.5?Math.hypot(b.m[0]-a.m[0],b.m[1]-a.m[1])/(b.t-a.t):0;};
  for(i=nb;i<n-nb;i++){ var v1=sp(i,i+nb); if(v1<TP.kv||v1<sp(i-nb,i)+TP.kd||v1<sp(i-1,i-1+nb)||v1<sp(i+1,i+1+nb))continue; var j,bq=null,bi=0; for(j=Math.max(0,i-nb);j<=i;j++)S[j].L.forEach(function(q){ if(q.d<TP.kr&&(!bq||q.d<bq.d)){bq=q;bi=j;} }); if(!bq)continue;
    var ps=S.so?0:O.length,pz=O.length; while(!S.so&&ps&&!(O[ps-1].a<=S[i].t+.01))ps--; while(ps<pz){var pm=(ps+pz)>>1; if(O[pm].a<=S[i].t+.01)ps=pm+1;else pz=pm;} var pv=ps?O[ps-1]:null; if(pv&&pv.z>=S[bi].t-.15)continue;
    if(pv&&pv.id===bq.id&&S[bi].t-pv.z<1.5){pv.z=S[bi].t;pv.j=bi;pv.m1=S[bi].m;continue;} if(O[ps]&&O[ps].id===bq.id&&O[ps].a-S[bi].t<.3)continue;
    var ob={id:bq.id,c:bq.c,q:bq},old=S[bi].o; S[bi].o=ob; O.splice(ps,0,{id:bq.id,I:[bi],h:bq.h,t1:S[bi].t,i:bi,j:bi,a:S[bi].t,z:S[bi].t,m0:S[bi].m,m1:S[bi].m,n:1,m:mg(S[bi]),d:bq.d}); }
  S.pw=pw; return {S:S,T:O};
};
// طول اللاعب بالبكسل عند كل ارتفاع في الصورة: خط مستقيم من المربعات المرصودة. وإذا قلّت نقدّره من زوايا الملعب
VC.heightAt=function(B,C){
  var n=B.length,a=0,b=0,c=0,d=0; B.forEach(function(q){var y=q[1]+q[3];a+=y;b+=q[3];c+=y*y;d+=y*q[3];}); var k=(n*d-a*b)/(n*c-a*a);
  if(n>=25&&k>0&&k<1.5){var q=(b-k*a)/n; return function(y){return Math.max(12,q+k*y);};}
  var X=(C.pts[0][0]+C.pts[1][0]+C.pts[2][0]+C.pts[3][0])/4,top=Math.min.apply(0,C.pts.map(function(p){return p[1];})); return function(y){ y=Math.max(y,top+3); var p=VC.map(C.H,X-20,y),r=VC.map(C.H,X+20,y); return Math.max(12,1.65*40/Math.max(.05,Math.hypot(p[0]-r[0],p[1]-r[1]))); };
};
/* ---------- مقاس الملعب من الصورة، بلا قياس ----------
   شكل المضلع في الصورة يعطي نسبة العرض إلى الطول: الزوايا قائمة، والبكسل مربع، ومركز العدسة في وسط الصورة.
   المجهول بُعد العدسة، ونرجّح عدسات الجوال المعروفة (العادية .76 والواسعة .42 من عرض الصورة) ونسبة ملاعب الكرة المعتادة.
   ثم أطوال اللاعبين تعطي المقاس بالمتر. swap: المرميان في الجهتين الأخريين. الناتج: معايرة طولها (بين المرميين) 1 */
VC.calib=function(p,vw,vh,swap){
  if(!VC.convex(p))return null; var H=VC.homography(p,1,1); if(!H)return null;
  var D=H[0]*(H[4]*H[8]-H[5]*H[7])-H[1]*(H[3]*H[8]-H[5]*H[6])+H[2]*(H[3]*H[7]-H[4]*H[6]),
    G=[H[4]*H[8]-H[5]*H[7],H[2]*H[7]-H[1]*H[8],0,H[5]*H[6]-H[3]*H[8],H[0]*H[8]-H[2]*H[6],0,H[3]*H[7]-H[4]*H[6],H[1]*H[6]-H[0]*H[7]].map(function(v){return v/D;}),big=Math.max(vw,vh),best=null;
  for(var q=.3;q<1.6;q*=1.02){ var f=q*big,v=[0,1].map(function(k){return [(G[k]-vw/2*G[6+k])/f,(G[3+k]-vh/2*G[6+k])/f,G[6+k]];}),n0=Math.hypot.apply(0,v[0]),n1=Math.hypot.apply(0,v[1]),cos=(v[0][0]*v[1][0]+v[0][1]*v[1][1]+v[0][2]*v[1][2])/n0/n1,r=n1/n0,
      J=Math.pow(cos/.05,2)+Math.pow((Math.abs(Math.log(r))-.48)/.2,2)+Math.min(Math.pow(Math.log(q/.76)/.12,2),Math.pow(Math.log(q/.42)/.13,2)+.5,6);
    if(!best||J<best.J)best={J:J,r:r}; }
  var side=(best.r>1)!==!!swap, o=side?[p[1],p[2],p[3],p[0]]:p, w=side?1/best.r:best.r; // side: المرميان على الضلعين البعيد والقريب
  return {pts:p,side:side,L:1,W:w,H:VC.homography(o,1,w)};
};
// طول الملعب بالمتر: وسيط أطوال اللاعبين الصحيح نحو 1.68 متر (قيس على ثلاثة ملاعب معروفة المقاس)
VC.setScale=function(C,B){ var v=[]; B.forEach(function(b){ var x=b[0]+b[2]/2,y=b[1]+b[3],p=VC.map(C.H,x-10,y),q=VC.map(C.H,x+10,y),m=Math.hypot(p[0]-q[0],p[1]-q[1]); if(m>0&&b[3]>=20)v.push(b[3]*m/20); }); if(v.length<8)return false;
  v.sort(function(a,b){return a-b;}); var f=Math.max(12,Math.min(125,C.L*1.68/v[v.length>>1]))/C.L; var L=C.L,W=C.W; C.L=Math.round(L*f*10)/10; C.W=Math.round(W*f*10)/10; C.g=C.L>75?7.3:C.L>35?5:3; C.H=C.H.map(function(h,i){return i<3?h*C.L/L:i<6?h*C.W/W:h;}); return true; };
// هل النقطة داخل الملعب، بهامش m (جزء من وحدة المعايرة)؟ وما فوق خط الأفق ليس داخله
VC.inside=function(C,x,y,m){ var H=C.H,w=function(a,b){return H[6]*a+H[7]*b+H[8];},cx=0,cy=0; C.pts.forEach(function(p){cx+=p[0]/4;cy+=p[1]/4;}); if(w(x,y)*w(cx,cy)<=0)return false; var q=VC.map(H,x,y); return q[0]>=-m&&q[0]<=C.L+m&&q[1]>=-m&&q[1]<=C.W+m; };

// قطع التعرف على اللاعبين لهذا الملعب: صغيرة للبعيدين كبيرة للقريبين، ولا قطعة خارج الملعب
VC.fieldTiles=function(C,roi,hh){ var P=[]; for(var i=0;i<=24;i++)for(var j=0;j<=16;j++){var p=VC.unmap(C.H,C.L*i/24,C.W*j/16);if(isFinite(p[0])&&VC.inside(C,p[0],p[1],C.L*.01))P.push([p[0],p[1],hh(p[1])]);}
  return VC.tiles(roi,hh,function(x,y,w,h){return P.some(function(p){return p[0]>x-p[2]*.3&&p[0]<x+w+p[2]*.3&&p[1]>y&&p[1]-p[2]<y+h;});}); };
// تقاطع الخط المار بـ a و b مع الخط المار بـ c و d
VC.cross=function(a,b,c,d){ var D=(a[0]-b[0])*(c[1]-d[1])-(a[1]-b[1])*(c[0]-d[0]),p=a[0]*b[1]-a[1]*b[0],q=c[0]*d[1]-c[1]*d[0]; return Math.abs(D)<1e-6?null:[(p*(c[0]-d[0])-(a[0]-b[0])*q)/D,(p*(c[1]-d[1])-(a[1]-b[1])*q)/D]; };

/* ---------- تثبيت الصورة: الجوال المعلّق على الشبك يهتز ----------
   رقع واضحة من صورة الملعب الفارغ نبحث عن مكانها في كل لقطة، فنعرف كم انزاحت الصورة ومالت، ثم نرسمها في مكانها الأول.
   g: صورة رمادية Float32 بعرض w وارتفاع h. step يرجع A: مكان النقطة (x,y) من الصورة الأولى في اللقطة = (A0x+A1y+A2 ، A3x+A4y+A5) */
function half(g,w,h){ var W=w>>1,H=h>>1,o=new Float32Array(W*H); for(var y=0;y<H;y++)for(var x=0;x<W;x++){var i=(y*2)*w+x*2;o[y*W+x]=(g[i]+g[i+1]+g[i+w]+g[i+w+1])/4;} return {g:o,w:W,h:H}; }
function pyr(g,w,h){ var a={g:g,w:w,h:h},b=half(g,w,h); return [a,b,half(b.g,b.w,b.h)]; }
VC.Aligner=function(){ this.A=[1,0,0,0,1,0]; this.P=null; this.lost=0; };
VC.Aligner.prototype.ref=function(g,w,h){
  var P=[],L=pyr(g,w,h),R=7,nx=12,ny=8,m=20; this.w=w;this.h=h;
  for(var j=0;j<ny;j++)for(var i=0;i<nx;i++){ var b=null; for(var y=Math.round(m+(h-2*m)*j/ny);y<m+(h-2*m)*(j+1)/ny;y+=4)for(var x=Math.round(m+(w-2*m)*i/nx);x<m+(w-2*m)*(i+1)/nx;x+=4){ var a=0,c=0,d=0; for(var v=-6;v<=6;v+=2)for(var u=-6;u<=6;u+=2){var k=(y+v)*w+x+u,gx=g[k+1]-g[k-1],gy=g[k+w]-g[k-w];a+=gx*gx;c+=gx*gy;d+=gy*gy;} var e=(a+d)/2-Math.sqrt((a-d)*(a-d)/4+c*c); if(!b||e>b[2])b=[x,y,e]; } if(b&&b[2]>49*40)P.push(b); }
  P.sort(function(a,b){return b[2]-a[2];}); P=P.slice(0,60); if(P.length<8)return false;
  this.P=P.map(function(p){ return {x:p[0],y:p[1],T:L.map(function(l,z){ var s=1<<z,cx=(p[0]+.5)/s-.5,cy=(p[1]+.5)/s-.5,r=z===2?4:R,o=[],mean=0; if(cx<r+2||cy<r+2||cx>l.w-r-3||cy>l.h-r-3)return null; for(var v=-r;v<=r;v++)for(var u=-r;u<=r;u++){var t=smp(l,cx+u,cy+v);o.push(t);mean+=t;} mean/=o.length; return {r:r,v:o.map(function(t){return t-mean;})}; })}; }); return true;
};
function smp(l,x,y){ var a=x|0,b=y|0,f=x-a,e=y-b,i=b*l.w+a,g=l.g; return (g[i]*(1-f)+g[i+1]*f)*(1-e)+(g[i+l.w]*(1-f)+g[i+l.w+1]*f)*e; }
function cut(l,t,cx,cy,o){ var r=t.r,n=0,m=0; if(cx<r+2||cy<r+2||cx>l.w-r-3||cy>l.h-r-3)return false; for(var v=-r;v<=r;v++)for(var u=-r;u<=r;u++){var q=smp(l,cx+u,cy+v);o[n++]=q;m+=q;} m/=n; for(var i=0;i<n;i++)o[i]-=m; return true; }
VC.Aligner.prototype.step=function(g){
  var L=pyr(g,this.w,this.h),A=this.A,l2=L[2],buf=new Float32Array(225),P=this.P,self=this;
  // 1) إزاحة عامة على الصورة المصغّرة
  // lim: نترك الموضع حالما يصير أسوأ من أفضل موضع
  var bx=0,by=0,bs=1e18,Q=P.filter(function(p){return p.T[2];}),cost=function(dx,dy,lim){ var s=0,n=0,pen=(Math.abs(dx)+Math.abs(dy))*2; for(var i=0;i<Q.length;i++){ var p=Q[i],x=(A[0]*p.x+A[1]*p.y+A[2]+.5)/4-.5+dx,y=(A[3]*p.x+A[4]*p.y+A[5]+.5)/4-.5+dy; if(!cut(l2,p.T[2],x,y,buf))continue; var e=0,t=p.T[2].v; for(var k=0;k<81;k+=2)e+=Math.min(50,Math.abs(buf[k]-t[k])); s+=e;n++; if(s/Q.length+pen>lim)return 1e18; } return n>=5?s/n+pen:1e18; };
  var S=this.lost?16:6,c0=cost(0,0,1e18); for(var y=-S;y<=S;y++)for(var x=-S;x<=S;x++){var c=cost(x,y,Math.min(bs,c0)+1e-6);if(c<bs){bs=c;bx=x;by=y;}}
  if(bs>=1e18)return this.miss();
  // 2) ضبط أدق لكل رقعة
  var M=[]; P.forEach(function(p){ var X=A[0]*p.x+A[1]*p.y+A[2]+bx*4,Y=A[3]*p.x+A[4]*p.y+A[5]+by*4,ok=true;
    [1,0].forEach(function(z){ var t=p.T[z],l=L[z],s=1<<z; if(!t||!ok){ok=ok&&z===1;return;} var cx=(X+.5)/s-.5,cy=(Y+.5)/s-.5,r=t.r,w=2*r+1;
      var a=0,b=0,d=0,gx,gy; if(t.gx){gx=t.gx;gy=t.gy;a=t.a;b=t.bb;d=t.d;} else { gx=new Float64Array(w*w);gy=new Float64Array(w*w); for(var v=0;v<w;v++)for(var u=0;u<w;u++){var k=v*w+u,ex=(t.v[v*w+Math.min(w-1,u+1)]-t.v[v*w+Math.max(0,u-1)])/((u===0||u===w-1)?1:2),ey=(t.v[Math.min(w-1,v+1)*w+u]-t.v[Math.max(0,v-1)*w+u])/((v===0||v===w-1)?1:2);gx[k]=ex;gy[k]=ey;a+=ex*ex;b+=ex*ey;d+=ey*ey;} t.gx=gx;t.gy=gy;t.a=a;t.bb=b;t.d=d; }
      var D=a*d-b*b,ox=cx,oy=cy; if(D<1e-3){ok=false;return;} for(var it=0;it<8;it++){ if(!cut(l,t,cx,cy,buf)){ok=false;return;} var p1=0,p2=0,er=0; for(var k2=0;k2<w*w;k2++){var e=t.v[k2]-buf[k2];p1+=e*gx[k2];p2+=e*gy[k2];er+=Math.abs(e);} var dx=(d*p1-b*p2)/D,dy=(a*p2-b*p1)/D; dx=Math.max(-2,Math.min(2,dx));dy=Math.max(-2,Math.min(2,dy)); cx+=dx;cy+=dy; if(Math.abs(dx)+Math.abs(dy)<.02)break; }
      if(Math.hypot(cx-ox,cy-oy)>6){ok=false;return;} X=(cx+.5)*s-.5;Y=(cy+.5)*s-.5; });
    if(ok)M.push([p.x,p.y,X,Y]); });
  if(M.length<6)return this.miss();
  // 3) إزاحة وميل ومقاس واحد للصورة كلها. الرقع التي غطّاها لاعب تخالف البقية فتسقط
  var fit=function(ws){ var s=0,ax=0,ay=0,bx=0,by=0; M.forEach(function(m,i){var w=ws[i];s+=w;ax+=w*m[0];ay+=w*m[1];bx+=w*m[2];by+=w*m[3];}); if(!s)return null; ax/=s;ay/=s;bx/=s;by/=s; var c=0,d=0,n=0; M.forEach(function(m,i){var w=ws[i],x=m[0]-ax,y=m[1]-ay,u=m[2]-bx,v=m[3]-by;c+=w*(x*u+y*v);d+=w*(x*v-y*u);n+=w*(x*x+y*y);}); c/=n||1;d/=n||1; return [c,-d,bx-c*ax+d*ay,d,c,by-d*ax-c*ay]; };
  var md=function(k){var v=M.map(function(m){return m[2+k]-m[k];}).sort(function(a,b){return a-b;});return v[v.length>>1];},F=[1,0,md(0),0,1,md(1)],res=function(m){return Math.hypot(F[0]*m[0]+F[1]*m[1]+F[2]-m[2],F[3]*m[0]+F[4]*m[1]+F[5]-m[3]);};
  [8,4,2,1.2,1.2].forEach(function(T){ var ws=M.map(function(m){var r=res(m)/T;return r<1?(1-r*r)*(1-r*r):0;}),f=fit(ws); if(f&&ws.filter(function(w){return w>0;}).length>=5)F=f; });
  var good=M.filter(function(m){return res(m)<1.2;}).length; if(good<6||good<P.length*.3||Math.abs(Math.hypot(F[0],F[3])-1)>.05)return this.miss();
  this.lost=0; this.A=F; return {ok:true,A:F,n:good,shift:Math.max(Math.hypot(F[2],F[5]),Math.hypot(F[0]*this.w+F[1]*this.h+F[2]-this.w,F[3]*this.w+F[4]*this.h+F[5]-this.h))};
};
VC.Aligner.prototype.miss=function(){ this.lost++; return {ok:false,A:this.A,n:0,shift:0}; };
// لقطات الكرة في مقطع بعد التسمية. who(id): هوية اللاعب (مقطعان لنفس اللاعب = هوية واحدة)، team(هوية)، gk(هوية)
VC.clipEvents=function(C,tr,shift,who,team,gk){
  if(!C.ball||C.ball.length<6)return []; var at=VC.boxAt(tr,shift),span={}; tr.forEach(function(k){var w=who(k.id);(span[w]=span[w]||[]).push([k.t[0],k.t[k.t.length-1]]);});
  var E=VC.events(C.ball,function(t){return at(t).map(function(q){return {id:who(q.id),b:q.b};});},team,C,function(a,b){ return a!==b&&((a[0]==='='&&b[0]==='=')||(span[a]||[]).some(function(p){return (span[b]||[]).some(function(q){return Math.min(p[1],q[1])-Math.max(p[0],q[0])>1;});})); });
  E.slice().forEach(function(e){ if(e.e==='sh'&&e.to&&gk(e.to)&&team(e.to)!==team(e.id))E.push({e:'sv',id:e.to,t:e.t+.5,to:e.id,q:e.q}); });
  return E.filter(function(e){return e.e==='sv'||!gk(e.id)||e.e==='ps'||e.e==='pf';}).sort(function(a,b){return a.t-b.t;});
};
// diff(a,b): هل نحن متأكدون أنهما لاعبان مختلفان؟ (قد يكون مقطعان لنفس اللاعب بعد انقطاع)
VC.events=function(ball,at,team,C,diff){
  var q=VC.touches(ball,at,C),S=q.S,T=q.T,E=[];
  T.forEach(function(a,n){ var b=T[n+1],next=b&&b.a-a.z<4?b:null,ta=team(a.id),tb=next&&team(next.id);
    // التسديدة: كرة سريعة متجهة إلى المرمى، ولا يستلمها زميل
    var F=[],shot=false; for(var fz=a.j,fe=next?next.i+1:S.length;fz<fe;fz++){ if(S[fz].t-a.z<1.6)F.push(S[fz]); else if(S.so)break; }
    if(ta&&F.length>=3&&!(next&&tb===ta)){ var M=F.map(function(p){var m=VC.map(C.H,p.x,p.y);return [m[0],m[1],p.t];}),p0=M[0],pz=M[M.length-1],v=0; M.forEach(function(m,i){for(var z=i+1;z<M.length;z++){var dt=M[z][2]-m[2]; if(dt<.18)continue; v=Math.max(v,Math.hypot(M[z][0]-m[0],M[z][1]-m[1])/dt); break;}});
      if(v>=8&&v<50)[0,C.L].forEach(function(g){ var q=M.reduce(function(b,m){return Math.abs(m[0]-g)<Math.abs(b[0]-g)?m:b;},p0),dx=q[0]-p0[0],D=Math.abs(g-p0[0]),dist=Math.hypot(D,C.W/2-p0[1]); if((g-p0[0])*dx<=0||Math.abs(dx)<Math.min(1.5,D*.4))return;
        var y=p0[1]+(q[1]-p0[1])*(g-p0[0])/dx; if(Math.abs(y-C.W/2)<=(C.g||5)/2+2.5&&dist<=Math.min(30,C.L*.6)&&Math.abs(g-q[0])<=Math.max(4,D*.45))shot=true; }); }
    if(shot){E.push({n:n,e:'sh',id:a.id,t:a.z,to:next?next.id:null});return;}
    if(!next||!ta||!tb||(ta===tb&&diff&&!diff(a.id,next.id)))return; var d=Math.hypot(next.m0[0]-a.m1[0],next.m0[1]-a.m1[1]);
    var gap=next.a-a.z; // q=1: واضحة فتُحسب وحدها. q=0: يؤكدها المدرب
    if(ta===tb){ if(d>=TP.dmin)E.push({n:n,e:'ps',id:a.id,t:a.z,to:next.id}); }
    else{ if(d>=3&&gap>.2&&d/gap>=5)E.push({n:n,e:'pf',id:a.id,t:a.z,to:next.id}); E.push({n:n,e:'tk',id:next.id,t:next.a,to:a.id}); } });
  E.forEach(function(e){ e.f=VC.feat(S,T,e.n,C); e.pr=1/(1+Math.exp(-e.f.reduce(function(t,v,j){return t+v*EW[e.e][j];},0))); e.q=e.pr>=EQ[e.e][0]?1:0; });
  return VC.ALL?E:E.filter(function(e){return e.pr>=EQ[e.e][1];});
};
// صفات اللحظة التي انتقلت فيها الكرة من اللمسة n إلى التي بعدها
VC.feat=function(S,T,n,C){ var a=T[n],b=T[n+1],p=T[n-1],c=T[n+2],L=Math.log,g=b?b.a-a.z:4,d=b?Math.hypot(b.m0[0]-a.m1[0],b.m0[1]-a.m1[1]):8,z=b?b.i:Math.min(S.length-1,a.j+12),fl=S.slice(a.j,z+1),vm=0,mn=9,pw=S.pw||1,nb=Math.max(2,Math.round(2/pw));
  for(var i=nb;i<fl.length;i++){var u=fl[i].t-fl[i-nb].t; if(u<.6)vm=Math.max(vm,Math.min(25,Math.hypot(fl[i].m[0]-fl[i-nb].m[0],fl[i].m[1]-fl[i-nb].m[1])/u));}
  // المسافة بين اللاعبين لحظة الانتقال: المتلاصقان يلتبسان
  if(b){var q=S[b.i],x=q.A.filter(function(o){return o.id===a.id;})[0],y=q.A.filter(function(o){return o.id===b.id;})[0]; if(x&&y)mn=Math.min(9,Math.hypot(x.X-y.X,x.Y-y.Y));}
  var big=0; for(i=1;i<fl.length;i++)big=Math.max(big,fl[i].t-fl[i-1].t);
  return [1,L(.1+g),L(.5+d),L(1+a.n*pw),L(1+(b?b.n*pw:0)),L(.1+a.z-a.a),L(.1+(b?b.z-b.a:0)),a.m/a.n,b?b.m/b.n:0,a.d/a.n,b?b.d/b.n:1,vm/10,L(1+mn),p&&b&&p.id===b.id?1:0,c&&c.id===a.id&&c.a-(b?b.z:0)<1.5?1:0,L(.1+big),b?Math.min(20,d/Math.max(.1,g))/10:0]; };
if(typeof module!=='undefined'&&module.exports)module.exports=VC; else root.VC=VC;
})(typeof window!=='undefined'?window:this);
