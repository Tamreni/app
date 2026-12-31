// تسريع حسابات المباراة الطويلة: النتيجة نفسها كما كانت قبل التسريع (بصمات من الكود الأصلي على بيانات عشوائية ثابتة)، والعمل لا يكبر مع طول المباراة
// لحساب البصمات من نسخة أخرى: CORE=/path/video-core.js GOLD=1 node tests/test_video_index.js
const VC=require(process.env.CORE||'../video-core.js'),H=s=>require('crypto').createHash('md5').update(JSON.stringify(s,(k,v)=>typeof v==='number'?+v.toFixed(3)+0:v)).digest('hex').slice(0,10);
const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
let sd=1; const R=()=>{sd=(sd*1664525+1013904223)%4294967296;return sd/4294967296;},I=n=>Math.floor(R()*n),G=()=>R()+R()+R()-1.5;
const GOLD={stitch:'5c7e785773',box:'5e93c738fc',ball:'d2511a0ad5',nested:'7343a27cb9',events:'a202cf6dd9',blobs:'2f8f4c78c9',align:'20f66c927a'},out={};
const same=(k,v,m)=>{out[k]=H(v); if(process.env.GOLD)console.log(m);else ok(out[k]===GOLD[k],m);};
// مقاطع: فيها مقطع بلقطة واحدة، وفراغات، وأوقات متساوية، ومقاطع متداخلة، وترتيب عشوائي
const tracks=(n,span)=>{const L=[];for(let i=0;i<n;i++){const p=L[i-1],len=[1,2,1+I(8),1+I(60)][I(4)],k={id:i+1,t:[],x:[],y:[],b:[],c:[0,0,0].map(()=>120+G()*20)};let t=I(span*5)/5,x=R()*40,y=R()*25; if(p&&R()<.5){t=p.t[p.t.length-1]+[0,.2,1,2.8,3][I(5)];x=p.x[p.x.length-1];y=p.y[p.y.length-1];}
  for(let j=0;j<len;j++){k.t.push(t);k.x.push(x);k.y.push(y);k.b.push([x*20,y*18,30,80]);t=Math.round((t+(R()<.05?0:R()<.05?1.6:.2))*100)/100;x+=G()*.4;y+=G()*.4;} L.push(k);} return L;};
{ const v=[],b=[];for(let i=0;i<40;i++){const T=tracks(40,i%2?60:600),at=VC.boxAt(T,i%3?0:1e5);v.push(VC.stitch(T).map(k=>[k.id,k.t.length,k.t[k.t.length-1]]));for(let q=0;q<60;q++){const k=T[I(40)];b.push(at([k.t[0]-.25,k.t[k.t.length-1]+.25,k.t[0],R()*60][q%4]-(i%3?0:1e5)).map(z=>[z.id,z.b]));}}
  same('stitch',v,'وصل المقاطع: نفس النتيجة'); same('box',b,'مواقع اللاعبين: نفس النتيجة');
  ok(VC.stitch([{id:999,t:[],x:[],y:[],b:[],c:null}].concat(tracks(30,60))).some(k=>k.id===999),'مقطع فارغ لا يخرّب الوصل'); }
// الكرة: مرشّحون عشوائيون حول مسار حقيقي
{ const v=[];for(let s=0;s<12;s++){const f=[];let x=600,y=400,vx=60,vy=9,t=0;for(let i=0;i<300;i++){if(R()<.1){vx=G()*500;vy=G()*200;}x=Math.max(50,Math.min(1200,x+vx*.1));y=Math.max(250,Math.min(650,y+vy*.1));const c=[];if(R()<.8)c.push([x,y,9,9,60,.72,185+G()*8,1]);for(let z=I(7);z--;)c.push([R()*1280,200+R()*500,6+R()*8,6+R()*8,40,.4+R()*.4,130+R()*70,.4+R()*.6]);f.push({t,c});if(R()>.05)t+=R()<.03?2:.1;}v.push(VC.ballTrack(f,()=>[[300,300,40,100]],y=>20+y*.13));}
  same('ball',v,'مسار الكرة: نفس النتيجة');
  const f=[];for(let i=0;i<400;i++){const t=i/10,c=[];if(t>14.6&&t<21.4)c.push([300+Math.abs((i*6)%1400-700),400,9,9,60,.65,156,i%8?.79:.82]);if(t>15&&t<21)c.push([600+i%60*8,600,10,10,70,.78,205,1]);f.push({t,c});} const n=VC.ballTrack(f,()=>[],()=>70),b=n.flat();
  same('nested',n,'مسار أحاط بمسار آخر: نفس النتيجة'); ok(b.some((p,i)=>i&&p[0]<b[i-1][0]),'وفي هذه الحالة نقاط الكرة غير مرتبة بالوقت، وهي حالة ممكنة'); }
// اللقطات: لاعبون وتمريرات وتسديدات، ومرة كل ثلاث نقاط الكرة غير مرتبة بالوقت
{ const v=[];let n=0;for(let s=0;s<12;s++){const L=40,W=25,C={pts:[[200,200],[1100,205],[1250,700],[40,690]],L,W,g:5},P=[...Array(8)].map(()=>({x:R()*L,y:R()*W})),T=[],cur=[],B=[];C.H=VC.homography(C.pts,L,W);let X=9,Y=9,own=0,fx=0,fy=0,fl=0;
  for(let i=0;i<900;i++){const t=Math.round(i*10)/100;P.forEach((p,j)=>{p.x=Math.max(0,Math.min(L,p.x+G()*.5));p.y=Math.max(0,Math.min(W,p.y+G()*.5));if(!cur[j]||R()<.004)T.push(cur[j]={id:'c0_'+T.length,w:j,t:[],b:[]});if(!cur[j].t.length||i%2===0){const q=VC.unmap(C.H,p.x,p.y),h=40+q[1]*.12;cur[j].t.push(t);cur[j].b.push([q[0]-h*.2,q[1]-h,h*.4,h]);}});
    if(fl>0){X+=fx*.1;Y+=fy*.1;fl-=.1;if(fl<=0){own=I(8);P[own].x=X;P[own].y=Y;}}else{X=P[own].x;Y=P[own].y;if(R()<.08){const g=R()<.3,q=P[I(8)],a=g?(own%2?0:L):q.x,b=g?W/2:q.y,d=Math.hypot(a-X,b-Y)+.1;fx=(a-X)/d*14;fy=(b-Y)/d*14;fl=d/14;}}
    if(R()>.1){const q=VC.unmap(C.H,X,Y);B.push([t,Math.round(q[0]),Math.round(q[1])]);}}
  C.ball=s%3?B:B.slice(0,200).concat(B.slice(400),B.slice(200,400));const by={};T.forEach(k=>by[k.id]=k);const who=i=>by[i].w<5?'=p'+by[i].w:i,E=VC.clipEvents(C,T,0,who,w=>(w[0]==='='?+w.slice(2):by[w].w)%2?'A':'B',w=>w==='=p0');n+=E.length;v.push(E.map(e=>[e.e,e.id,e.t,e.to,e.q,e.pr]));}
  same('events',v,'اللقطات: نفس النتيجة ('+n+' لقطة)'); }
// بقع الكرة: لقطات متتالية على خلفية واحدة ثم خلفية أخرى
{ const v=[],w=160,h=90;for(let b=0;b<3;b++){const bg=new Uint8ClampedArray(w*h*4);for(let i=0;i<bg.length;i++)bg[i]=(i&3)===3?255:40+I(60);for(let r=0;r<6;r++){const p=bg.slice();for(let k=10;k--;){const x=I(w),y=I(h),s=2+I(r?9:40),c=100+I(150);for(let a=0;a<s;a++)for(let d=0;d<s;d++)if(x+a<w&&y+d<h)for(let q=0;q<3;q++)p[((y+d)*w+x+a)*4+q]=c;}v.push(VC.blobs(p,bg,w,h,y=>4+y*.05));}}
  same('blobs',v,'بقع الكرة: نفس النتيجة ('+v.flat().length+' بقعة)'); }
{ const w=400,h=240,im=(a,x0,y0)=>{const g=new Float32Array(w*h),c=Math.cos(a),s=Math.sin(a);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x-x0,Y=y-y0,u=c*X+s*Y,z=c*Y-s*X;g[y*w+x]=120+60*Math.sin(u*.17+Math.sin(z*.05)*2)*Math.cos(z*.19)+30*Math.sin(u*.031*z*.02);}return g;},A=new VC.Aligner(),v=[A.ref(im(0,0,0),w,h)]; let won=0;
  [[0,0,0],[.002,3.4,-2.2],[-.003,-7.5,5.3],null,[.001,30,-22],[0,2,1]].forEach(q=>{const r=A.step(q?im(...q):new Float32Array(w*h).fill(90));won+=r.ok;v.push(r,A.lost);}); same('align',v,'تثبيت الصورة: نفس النتيجة، ومعها صورة ضائعة ثم الرجوع (ثبّت '+won+' من 6)'); }
// العمل لكل نقطة لا يكبر مع طول المباراة: نعدّ قراءات المقاطع
{ const reads=m=>{let n=0;const T=[];for(let i=0;i<m*40;i++){const t=[],b=[];for(let j=0;j<30;j++){t.push(i*1.5+j*.2);b.push([0,0,30,80]);}const k={id:i,b};Object.defineProperty(k,'t',{get(){n++;return t;}});T.push(k);}const at=VC.boxAt(T);n=0;for(let q=0;q<100;q++)at(20+q*.3);return n;},a=reads(10),b=reads(88);
  if(process.env.GOLD)console.log(JSON.stringify(out)); else ok(b===a,'مباراة 88 دقيقة: القراءات لكل نقطة كما في 10 دقائق ('+b+' مقابل '+a+')'); }
