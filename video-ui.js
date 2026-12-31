/* «عين المدرب»: الواجهة. تنزل عند الحاجة من sports-video.js. الفيديو يُحلَّل داخل الجهاز ولا يُرفع لأي مكان. */
var VU=(function(){
'use strict';
var FPS=5,BF=2,CHUNK=120,S0=640,MODEL='vision/yolox_s.onnx',ORT='vision/ort.webgpu.min.js';
var st=null,ov=null,vid=null,sess=null,gpu=false,wake=null,run=0;
function $(q){return ov.querySelector(q);}
function ses(){return S.sessions[st.sid];}
function mm(t){t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+('0'+t%60).slice(-2);}
function fail(m){var e=$('#vuErr'); if(e){e.textContent=m;e.style.display='block';} else toast('⚠️ '+m);}
var CSS='#vidOv{position:fixed;inset:0;z-index:75;background:var(--bg);overflow:auto;padding:16px 16px calc(28px + env(safe-area-inset-bottom))}#vidOv .wrap{max-width:860px;margin:0 auto}'+
'.vu-top{display:flex;align-items:center;gap:10px;margin-bottom:14px}.vu-top h1{flex:1;font-size:22px;margin:0}.vu-c{padding:16px;margin-bottom:14px}.vu-c h2{font-size:17px;margin:0 0 6px}.vu-c p,.vu-c li{font-size:15px;line-height:1.8;margin:0;color:var(--label2)}.vu-c ol{margin:0;padding-inline-start:22px}'+
'#vuErr{display:none;background:rgba(255,59,48,.12);color:var(--red);border-radius:12px;padding:12px;margin-bottom:14px;font-weight:700;line-height:1.7}'+
'.vu-v{position:relative;direction:ltr;border-radius:12px;overflow:hidden;background:#000;touch-action:none}.vu-v canvas{display:block;width:100%}.vu-d summary{font-weight:700;cursor:pointer;color:var(--label);padding:4px 0;min-height:32px}.vu-d[open] summary{margin-bottom:8px}.vu-ln{background:none;border:0;padding:6px 0;font:inherit;font-weight:700;color:var(--green);text-decoration:underline;cursor:pointer}.vu-2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}'+
'.vu-bar{height:12px;border-radius:6px;background:var(--fill);overflow:hidden;margin:12px 0 8px}.vu-bar i{display:block;height:100%;width:0;background:var(--tint)}'+
'.vu-th{display:flex;gap:8px;justify-content:center;direction:ltr;margin:10px 0}.vu-th img{height:190px;max-width:32%;object-fit:contain;border-radius:10px;background:#000}'+
'.vu-q{margin:12px 0 0}.vu-pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px;margin-top:8px}.vu-pl button{display:flex;align-items:center;gap:8px;min-height:52px;padding:6px 10px;border:0;border-radius:12px;background:var(--fill);color:var(--label);font:inherit;font-weight:700;text-align:right;cursor:pointer}.vu-pl button:disabled{opacity:.35}.vu-pl small{display:block;font-weight:500;color:var(--label2)}'+
'.vu-go{display:flex;align-items:center;gap:10px;flex:1;min-width:0;cursor:pointer}.vu-y,.vu-n{border:0;border-radius:10px;min-height:40px;padding:0 12px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}.vu-y{background:rgba(52,199,89,.16);color:var(--green)}.vu-n{background:var(--fill);color:var(--label2)}.vu-tm{font-weight:800;margin:14px 0 0;font-size:15px}.vu-b{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}.vu-b .btn{flex:1;min-width:130px}';
function frame(title,body){ ov.innerHTML='<div class="wrap"><div class="vu-top"><h1>'+title+'</h1><button class="m-x" id="vuX" aria-label="إغلاق">'+ic('x','xs')+'</button></div><div id="vuErr"></div>'+body+'</div>'; ov.scrollTop=0;
  $('#vuX').onclick=function(){ if(st.busy){askConfirm('<b>إيقاف التحليل والخروج؟</b><br><span class="small">يضيع ما تحلّل من هذا المقطع.</span>',function(){closeModal();close();});return;} close(); }; }
function close(){ run++; poolEnd(); if(wake){try{wake.release();}catch(e){}wake=null;} if(vid){vid.pause();vid.removeAttribute('src');vid.load();vid=null;} (st&&st.urls||[]).forEach(function(u){if(u)URL.revokeObjectURL(u);}); st=null; if(ov){ov.remove();ov=null;} render(); }

/* ---------- الحفظ في هذا الجهاز: حتى لا يضيع التحليل إذا أُغلقت الصفحة ---------- */
function idb(mode,fn){ return new Promise(function(ok,no){ var r=indexedDB.open('tamrini_vid',1); r.onupgradeneeded=function(){r.result.createObjectStore('a');}; r.onerror=function(){no(r.error);};
  r.onsuccess=function(){var d=r.result,t=d.transaction('a',mode),q=fn(t.objectStore('a')); t.oncomplete=function(){d.close();ok(q&&q.result);}; t.onerror=function(){d.close();no(t.error);};}; }); }
function key(){return GID+'|'+st.sid;}
function keep(){ return idb('readwrite',function(o){return o.put({tr:st.tr,nm:st.nm,skip:st.skip,ev:st.ev,ans:st.ans,clips:st.clips,at:Date.now()},key());}).catch(function(e){console.warn(e);}); }

function open(sid){
  if(!document.getElementById('vuCss')){var c=document.createElement('style');c.id='vuCss';c.textContent=CSS;document.head.appendChild(c);}
  ov=document.createElement('div');ov.id='vidOv';ov.dir='rtl';document.body.appendChild(ov);
  st={sid:sid,tr:[],nm:{},skip:{},ev:[],ans:{},clips:[],urls:[],hist:[],saved:vidP(S.sessions[sid])}; vid=document.createElement('video'); vid.muted=true; vid.playsInline=true; vid.preload='auto';
  frame('عين المدرب','<div class="card vu-c">لحظة…</div>');
  idb('readonly',function(o){return o.get(key());}).catch(function(){return null;}).then(function(d){ if(!st)return; if(d&&d.tr&&d.tr.length){st.tr=d.tr;st.nm=d.nm||{};st.skip=d.skip||{};st.ev=d.ev||[];st.ans=d.ans||{};st.clips=d.clips||[];} start(); });
}
/* ---------- 1) البداية ---------- */
function start(){
  var s=ses(), ph=/iPhone|Android|iPad/.test(navigator.userAgent), few=participants(s).length<4;
  frame('عين المدرب',
    (st.tr.length?'<div class="card vu-c" id="vuHave"><h2>عندك تحليل محفوظ لهذا التمرين</h2><p>'+cnt(st.clips.length,'مقطع')+' في هذا الجهاز. تقدر تكمل التسمية من حيث وقفت.</p><div class="vu-b"><button class="btn" id="vuResume">أكمل</button><button class="btn gray" id="vuWipe">ابدأ من جديد</button></div></div>':'')+
    '<div class="card vu-c"><h2>'+(st.tr.length?'أضف مقطعًا آخر':'اختر فيديو التمرين')+'</h2><p>'+niceDate(s.date)+'. يتحلّل الفيديو داخل جهازك، ولا يُرفع إلى الإنترنت.</p>'+
      (few?'<p style="color:var(--red);font-weight:700">سجّل حضور اللاعبين ووزّعهم على الفريقين أولًا، حتى تظهر أسماؤهم عند التسمية.</p>':'')+
      (ph?'<p style="color:var(--orange);font-weight:700" id="vuPhone">الأفضل أن تفتح هذه الصفحة من كمبيوتر بمتصفح Chrome، لأن التحليل على الجوال بطيء جدًا.</p>':'')+
      '<input type="file" id="vuFile" accept="video/*" hidden><button class="btn block" style="margin-top:12px" id="vuPick"'+(few?' disabled':'')+'>'+ic('cam','s')+'اختر الفيديو</button></div>'+
    '<div class="card vu-c"><h2>كيف تصوّر؟</h2><ol><li>علّق الجوال بالعرض على شبك الملعب، في زاوية الملعب، ووجّهه إلى الزاوية المقابلة. ارفعه 3 أمتار أو أكثر.</li><li>اجعل العدسة في فتحة الشبك، حتى لا يغطيها خيط. واختر العدسة الواسعة 0.5، حتى يظهر الملعب كله مع المرميين.</li><li>صوّر بدقة 4K. ولا يضر اهتزاز الشبك، فالبرنامج يثبّت الصورة.</li></ol></div>'+
    '<details class="card vu-c vu-d"><summary>ماذا يحسب؟</summary><p><b>حركة اللاعب:</b> المسافة، وأعلى سرعة، والانطلاقات.<br><b>لقطات الكرة:</b> التمريرات الصحيحة، وقطع الكرة، والتسديدات، والتصديات. اللقطة الواضحة تُحسب وحدها، والمشكوك فيها تظهر لك لتؤكدها أو ترفضها.<br><b>تضيفه أنت بضغطة على اللاعب:</b> ما فات البرنامج، والتمريرات المفتاحية، والمراوغات.<br><b>لا يعرفه وحده:</b> أسماء اللاعبين، فيسألك عنها. والأهداف تسجّلها كالمعتاد.<br><b>انتبه:</b> تفوته لقطات، خصوصًا إذا اختفت الكرة خلف اللاعبين أو ابتعدت عن الكاميرا.</p></details>');
  $('#vuPick').onclick=function(){$('#vuFile').click();};
  $('#vuFile').onchange=function(){if(this.files[0])load(this.files[0]);};
  if(st.tr.length){$('#vuResume').onclick=naming; $('#vuWipe').onclick=function(){askConfirm('<b>حذف التحليل المحفوظ في هذا الجهاز؟</b>',function(){closeModal();st.tr=[];st.nm={};st.skip={};st.ev=[];st.ans={};st.clips=[];st.urls=[];idb('readwrite',function(o){return o.delete(key());}).then(start,start);});};}
}
function load(f){
  var u=URL.createObjectURL(f),bad=function(){URL.revokeObjectURL(u);fail('هذا المتصفح لا يفتح الفيديو. جرّب Chrome على كمبيوتر، وفي الآيفون اختر «الأكثر توافقًا» من إعدادات الكاميرا قبل التصوير.');};
  // المقطع نفسه بعد إعادة فتح الصفحة: نربطه بتحليله بدل ما نحلّله من جديد
  var same=-1; st.clips.forEach(function(c,i){if(c.name===f.name&&c.size===f.size)same=i;});
  vid.onerror=bad; vid.onloadeddata=function(){ vid.onerror=null;vid.onloadeddata=null; if(!vid.videoWidth||!isFinite(vid.duration)){bad();return;}
    if(same>=0){st.urls[same]=u;st.cur=same;naming();toast('هذا المقطع محلّل من قبل');return;}
    st.file={url:u,name:f.name,size:f.size}; corners(); }; vid.src=u;
}
function seek(t){ return new Promise(function(ok,no){ if(!vid)return no(new Error('closed')); t=Math.min(Math.max(0,t),Math.max(0,vid.duration-.05)); if(Math.abs(vid.currentTime-t)<.001&&vid.readyState>=2)return ok();
  var to=setTimeout(function(){off();no(new Error('seek'));},20000),off=function(){clearTimeout(to);if(vid){vid.removeEventListener('seeked',f);vid.removeEventListener('error',e);}},f=function(){off();ok();},e=function(){off();no(new Error('video'));}; vid.addEventListener('seeked',f);vid.addEventListener('error',e); vid.currentTime=t; }); }

/* ---------- 2) حدود الملعب: الخطوة الوحيدة قبل التحليل ----------
   حول الصورة هامش، لأن بعض الزوايا تكون خارجها. والمقاس بالمتر نحسبه وحدنا (VC.calib و VC.setScale) */
function lastPts(W,H){ try{var o=JSON.parse(localStorage.getItem('tm_vu_'+GID));if(o&&o.p&&Math.abs(o.r-W/H)<.02)return {p:o.p.map(function(q){return [q[0]*W,q[1]*H];}),sw:!!o.sw};}catch(e){} return null; }
function corners(){
  var W=vid.videoWidth,H=vid.videoHeight,D=vid.duration,last=lastPts(W,H),tref=Math.min(1,D/2);
  var p=last?last.p:[[W*.05,H*.47],[W*.4,H*.44],[W*.86,H*.5],[W*.48,H*1.75]], sw=last?last.sw:false, drag=-1, off=[0,0], M=.13*W, T=.05*H, CW=W+2*M, CH=H*1.16+T;
  frame('أين حدود الملعب؟','<div class="card vu-c"><p>'+(last?'وضعنا الإطار في مكانه السابق. إذا كان منطبقًا على حدود الملعب فابدأ مباشرة، وإلا فاسحب نقاطه.':'اسحب النقاط حتى ينطبق الإطار الأخضر على خطوط ملعبك.')+' والزاوية التي تحت الجوال تكون خارج الصورة، فاضبطها بالنقطتين الخضراوين.</p><div class="vu-v" style="margin-top:10px"><canvas id="vuCv"></canvas></div>'+
    '<p style="margin-top:8px">الخطان الأصفران مكان المرميين. <button class="vu-ln" id="vuSwap">هما في الجهتين الأخريين</button></p>'+
    '<button class="btn block" style="margin-top:12px" id="vuGo">ابدأ التحليل</button>'+
    '<details class="vu-d" style="margin-top:12px"><summary>خيارات إضافية</summary><div class="vu-2"><label><span class="lbl">ابدأ من الدقيقة</span><input class="field num" id="vuA" inputmode="decimal" value="0"></label><label><span class="lbl">وانتهِ عند الدقيقة</span><input class="field num" id="vuZ" inputmode="decimal" value="'+Math.ceil(D/6)/10+'"></label></div>'+
    '<label style="display:block;margin-top:12px"><span class="lbl">دقة التحليل</span><select class="field" id="vuQ"><option value="10">عالية (أنصح بها)</option><option value="5">سريعة (نصف الوقت تقريبًا، وتفوتها لقطات أكثر)</option></select></label></details></div>');
  var c=$('#vuCv'),x=c.getContext('2d'),k=Math.min(1,2000/CW); c.width=Math.round(CW*k);c.height=Math.round(CH*k); var R=CW/60,cal=null;
  var path=function(a){x.beginPath();a.forEach(function(q,i){i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});};
  var hp=function(q){return [Math.max(-M+R,Math.min(W+M-R,q[0])),Math.max(-T+R,Math.min(CH-T-R,q[1]))];}; // مقبض الزاوية البعيدة يبقى على حافة الهامش حتى تُسحب
  // الزاوية الخارجة عن الصورة: نضبطها من خطيها. لكل خط مقبض عند خروجه من الصورة، وسحبه يدير الخط حول زاويته الأخرى
  var grips=function(){ var o=[],e=W*.03; p.forEach(function(c,i){ if(c[0]>=0&&c[0]<=W&&c[1]>=0&&c[1]<=H)return; [1,3].forEach(function(s){ var n=(i+s)%4,q=p[n],t0=0,t1=1,ok=true; [[c[0],q[0]-c[0],e,W-e],[c[1],q[1]-c[1],e,H-e]].forEach(function(a){ if(Math.abs(a[1])<1e-6){if(a[0]<a[2]||a[0]>a[3])ok=false;return;} var u=(a[2]-a[0])/a[1],v=(a[3]-a[0])/a[1]; t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v)); }); if(ok&&t1-t0>.02)o.push({i:i,n:n,m:(i+4-s)%4,q:[c[0]+(q[0]-c[0])*t0,c[1]+(q[1]-c[1])*t0]}); }); }); return o; },grip=null;
  var draw=function(){ cal=VC.calib(p,W,H,sw); x.setTransform(k,0,0,k,0,0); x.fillStyle='#1c1c1e';x.fillRect(0,0,CW,CH); x.setTransform(k,0,0,k,M*k,T*k); x.drawImage(vid,0,0,W,H);
    path(p);x.closePath();x.fillStyle=cal?'rgba(52,199,131,.16)':'rgba(255,59,48,.25)';x.fill();x.lineWidth=CW/480;x.strokeStyle=cal?'#34C783':'#FF3B30';x.stroke();
    if(cal)[0,1].forEach(function(g){ var a=[.38,.62].map(function(t){return VC.unmap(cal.H,g,cal.W*t);}); path(a);x.lineWidth=CW/110;x.lineCap='round';x.strokeStyle='#FFD60A';x.stroke(); });
    p.map(hp).forEach(function(q,i){x.beginPath();x.arc(q[0],q[1],R,0,7);x.fillStyle=i===drag?'rgba(52,199,131,.35)':'rgba(0,0,0,.5)';x.fill();x.lineWidth=CW/480;x.strokeStyle='#fff';x.stroke();x.beginPath();x.arc(q[0],q[1],CW/500,0,7);x.fillStyle='#fff';x.fill();});
    grips().forEach(function(g){x.beginPath();x.arc(g.q[0],g.q[1],R*.8,0,7);x.fillStyle='rgba(52,199,131,.55)';x.fill();x.lineWidth=CW/480;x.strokeStyle='#fff';x.stroke();});
    if(drag>=0||grip){ var q=grip?grip.at:p[drag],z=CW*.13,X=q[0]<W/2?W+M-z*1.1:-M+z*1.1,Y=-T+z*1.1,m=4; x.save();x.beginPath();x.arc(X,Y,z,0,7);x.clip();x.fillStyle='#1c1c1e';x.fillRect(X-z,Y-z,2*z,2*z);x.drawImage(vid,0,0,W,H,X-q[0]*m,Y-q[1]*m,W*m,H*m);
      x.translate(X-q[0]*m,Y-q[1]*m);x.scale(m,m);path(p);x.closePath();x.lineWidth=CW/1400;x.strokeStyle='#34C783';x.stroke();x.restore(); x.beginPath();x.arc(X,Y,z,0,7);x.lineWidth=CW/300;x.strokeStyle='#fff';x.stroke(); } }; // عدسة مكبّرة أثناء السحب
  var at=function(e){var b=c.getBoundingClientRect();return [(e.clientX-b.left)*CW/b.width-M,(e.clientY-b.top)*CH/b.height-T];};
  c.onpointerdown=function(e){var q=at(e),m=1e9;drag=-1;p.map(hp).forEach(function(z,i){var d=Math.hypot(z[0]-q[0],z[1]-q[1]);if(d<m){m=d;drag=i;}}); grip=null; grips().forEach(function(g){var d=Math.hypot(g.q[0]-q[0],g.q[1]-q[1]);if(d<m){m=d;grip=g;}}); if(m>CW/7){drag=-1;grip=null;return;} if(grip){drag=-1;grip.at=grip.q;} var o=grip?grip.q:hp(p[drag]); off=[o[0]-q[0],o[1]-q[1]];c.setPointerCapture(e.pointerId);draw();};
  c.onpointermove=function(e){if(drag<0&&!grip)return;var q=at(e); if(grip){ grip.at=[Math.max(0,Math.min(W,q[0]+off[0])),Math.max(0,Math.min(H,q[1]+off[1]))]; var z=VC.cross(p[grip.n],grip.at,p[grip.i],p[grip.m]),old=p[grip.i]; if(z&&Math.abs(z[0])<W*40&&Math.abs(z[1])<H*40){p[grip.i]=z;if(!VC.convex(p))p[grip.i]=old;} draw();return; }p[drag]=[Math.max(-M,Math.min(W+M,q[0]+off[0])),Math.max(-T,Math.min(CH-T,q[1]+off[1]))];draw();}; c.onpointerup=c.onpointercancel=function(){drag=-1;grip=null;draw();};
  st.setPts=function(q){p=q;draw();}; st.getPts=function(){return {p:p,cal:cal,g:grips()};}; $('#vuSwap').onclick=function(){sw=!sw;draw();};
  seek(tref).then(draw,draw);
  $('#vuGo').onclick=function(){ var n=function(id){return parseFloat($(id).value.replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);}).replace('٫','.'));},a=n('#vuA')*60,z=Math.min(D,n('#vuZ')*60);
    if(!cal){fail('أضلاع الإطار متقاطعة. اسحب كل نقطة إلى زاويتها.');return;} if(!(a>=0&&z>a+5)){fail('تأكد من دقيقة البداية والنهاية.');return;}
    try{localStorage.setItem('tm_vu_'+GID,JSON.stringify({r:W/H,sw:sw,p:p.map(function(q){return [q[0]/W,q[1]/H];})}));}catch(e){}
    FPS=+$('#vuQ').value; cal.a=a;cal.z=z;cal.vw=W;cal.vh=H;cal.tref=tref;cal.name=st.file.name;cal.size=st.file.size; analyse(cal); };
}
/* ---------- 3) التحليل ---------- */
function engine(){
  if(sess)return Promise.resolve();
  return (navigator.gpu?navigator.gpu.requestAdapter().catch(function(){return null;}):Promise.resolve(null)).then(function(a){ gpu=!!a;
    return gpu?main('webgpu').catch(function(e){console.warn(e);gpu=false;return cpu();}):cpu(); });
}
function main(ep){ return (window.ort?Promise.resolve():new Promise(function(ok,no){var e=document.createElement('script');e.src=ORT;e.onload=ok;e.onerror=no;document.head.appendChild(e);})).then(function(){
    ort.env.wasm.wasmPaths=new URL('vision/',location.href).href; ort.env.wasm.numThreads=1; ort.env.logLevel='error'; return ort.InferenceSession.create(MODEL,{executionProviders:[ep]}); }).then(function(s){sess=s;}); }
/* بدون كرت شاشة: نسخة من النموذج في كل نواة من المعالج (Web Worker)، وكل قطعة من الصورة تذهب إلى نواة فارغة. النتيجة مطابقة تمامًا للنواة الواحدة.
   ولا نستخدم numThreads لأنها تحتاج ترويستي COOP وCOEP، و GitHub Pages لا ترسلهما */
var pool=null;
// ثلاث نسخ على الأكثر: الرابعة لم تسرّع التحليل حين قسناها، وتأخذ ذاكرة أكثر. والجوال يبقى كما كان
function cores(){ var n=navigator.hardwareConcurrency||1; if(/iPhone|Android|iPad/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent))return 1; return Math.min(n,navigator.deviceMemory<=4?2:3); }
function cpu(){ if(pool)return Promise.resolve(); var me=run,n=cores(); return n<2||!window.Worker?main('wasm'):poolStart(n).catch(function(e){ if(me!==run)throw e; console.warn(e);poolEnd();return main('wasm');}); }
function poolStart(n){
  var V=new URL('vision/',location.href).href,W='ort-wasm-simd-threaded.asyncify',bl=function(u,t){return fetch(u).then(function(r){if(!r.ok)throw new Error(u);return r.arrayBuffer();}).then(function(b){return URL.createObjectURL(new Blob([b],{type:t}));});};
  var P=pool={w:[],q:[],urls:[],on:false};
  // نسخة توقفت بلا رسالة: بعد دقيقتين نعدّها متعطلة. نعدّ بالنبضات لا بالساعة حتى لا يخدعنا نوم الجهاز
  P.tm=setInterval(function(){ P.w.slice().forEach(function(w){ if((w.job||!w.up)&&++w.n>24)die(P,w,new Error('timeout')); }); },5000);
  // تنزيل واحد يكفي كل النسخ
  return Promise.all([bl(V+W+'.wasm','application/wasm'),bl(new URL(MODEL,location.href).href,'application/octet-stream')]).then(function(u){
    var src='var S0='+S0+',VC={};VC.decode='+VC.decode+';'+mean+tensor+boxes+infer+'('+worker+')('+JSON.stringify([new URL(ORT,location.href).href,V+W+'.mjs',u[0],u[1]])+')'; u.push(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    P.urls=u; if(pool!==P){u.forEach(function(x){URL.revokeObjectURL(x);});throw new Error('closed');}
    var up=function(){ return new Promise(function(ok,no){ var w=new Worker(u[2]); w.n=0; w.no=no; P.w.push(w);
      w.onmessage=function(e){ var j=w.job; if(e.data.err){die(P,w,new Error(e.data.err));return;} w.n=0; if(!j){w.up=true;ok();return;} w.job=null; j.ok(e.data.B); next(P); };
      w.onerror=function(e){ if(e.preventDefault)e.preventDefault(); die(P,w,new Error(e.message||'worker')); }; }); };
    return up().then(function(){ var L=[]; for(var i=1;i<n;i++)L.push(up().catch(function(e){console.warn(e);})); return Promise.all(L); }); }).then(function(){ if(pool!==P)throw new Error('closed'); if(!P.w.length)throw new Error('pool'); P.on=true; });
}
// نسخة تعطلت: قطعتها ترجع إلى أول الصف لنسخة أخرى، فلا تضيع أي لقطة
function die(P,w,er){ var i=P.w.indexOf(w); if(i<0)return; P.w.splice(i,1); w.terminate(); w.no(er); if(w.job){P.q.unshift(w.job);w.job=null;} if(P.on){console.warn(er);next(P);} }
function poolEnd(){ var P=pool,er=new Error('closed'); pool=null; if(!P)return; clearInterval(P.tm); P.on=false; P.w.splice(0).forEach(function(w){w.terminate();w.no(er);if(w.job)w.job.no(er);}); P.q.splice(0).forEach(function(j){j.no(er);}); P.urls.forEach(function(u){URL.revokeObjectURL(u);}); }
function next(P){ if(!P.w.length){alone(P);return;} P.w.forEach(function(w){ if(w.job||!P.q.length)return; var j=w.job=P.q.shift(); w.n=0; w.postMessage(j.m); }); }
// تعطلت كل النسخ: نكمل الباقي في الصفحة نفسها كما كان قبل النسخ
function alone(P){ if(P.al||!P.q.length)return; P.al=true; (sess?Promise.resolve():main('wasm')).then(async function(){ while(P.q.length){ var j=P.q.shift(); try{j.ok(await infer(sess,inp,j.m));}catch(e){j.no(e);} } P.al=false; },function(e){ P.al=false; P.q.splice(0).forEach(function(j){j.no(e);}); }); }
// يعمل داخل كل نسخة
function worker(u){ var S=null,I=new Float32Array(3*S0*S0),bad=function(e){postMessage({err:String(e)});}; importScripts(u[0]); ort.env.wasm.wasmPaths={mjs:u[1],wasm:u[2]}; ort.env.wasm.numThreads=1; ort.env.logLevel='error';
  ort.InferenceSession.create(u[3],{executionProviders:['wasm']}).then(function(s){S=s;postMessage({});}).catch(bad);
  onmessage=function(e){ infer(S,I,e.data).then(function(B){postMessage({B:B});}).catch(bad); }; }
var tc=null,tx=null,inp=null;
function mean(d,x0,y0,x1,y1){ var r=0,g=0,b=0,n=0; x0=Math.max(0,x0|0);y0=Math.max(0,y0|0);x1=Math.min(S0,Math.max(x0+1,x1|0));y1=Math.min(S0,Math.max(y0+1,y1|0)); for(var y=y0;y<y1;y++)for(var x=x0;x<x1;x++){var i=(y*S0+x)*4;r+=d[i];g+=d[i+1];b+=d[i+2];n++;} n=n||1; return [r/n,g/n,b/n]; }
function tensor(d,I){ var n=S0*S0; for(var i=0,j=0;i<n;i++,j+=4){I[i]=d[j+2];I[n+i]=d[j+1];I[2*n+i]=d[j];} } // YOLOX: ترتيب الألوان أزرق ثم أخضر ثم أحمر
function boxes(o,d,sc,X,Y){ var B=VC.decode(o,S0,.2,sc,X,Y); B.forEach(function(b){var x=(b.x-X)*sc,y=(b.y-Y)*sc,w=b.w*sc,h=b.h*sc; b.c=mean(d,x+w*.32,y+h*.2,x+w*.68,y+h*.45).concat(mean(d,x+w*.32,y+h*.52,x+w*.68,y+h*.64));}); return B; }
// قطعة واحدة m: {d: ألوانها، sc: التصغير، x و y: مكانها}
async function infer(S,I,m){ tensor(m.d,I); var f={};f[S.inputNames[0]]=new ort.Tensor('float32',I,[1,3,S0,S0]); var o=await S.run(f),k=o[S.outputNames[0]],B=boxes(k.data,m.d,m.sc,m.x,m.y); if(k.dispose)k.dispose(); return B; }
// تقرأ الصورة قبل أن ترجع، فيمكن الانتقال إلى اللقطة التالية قبل وصول النتيجة (إذا كانت pool تعمل)
async function detect(tiles){
  if(!tc){tc=document.createElement('canvas');tc.width=tc.height=S0;tx=tc.getContext('2d',{willReadFrequently:true});inp=new Float32Array(3*S0*S0);}
  var all=[],P=pool,L=[];
  for(var q=0;q<tiles.length;q++){ var t=tiles[q],sc=Math.min(S0/t.w,S0/t.h); tx.fillStyle='rgb(114,114,114)';tx.fillRect(0,0,S0,S0);put(tx,t.x,t.y,t.w,t.h,t.w*sc,t.h*sc);
    var m={d:tx.getImageData(0,0,S0,S0).data,sc:sc,x:t.x,y:t.y}; if(P)L.push(new Promise(function(ok,no){P.q.push({m:m,ok:ok,no:no});})); else all=all.concat(await infer(sess,inp,m)); }
  if(P){ next(P); all=all.concat.apply(all,await Promise.all(L)); }
  return VC.nms(all,.5);
}
// رسم جزء من اللقطة بعد تثبيتها: الجوال المعلّق يهتز، و AL يعرف كم انزاحت الصورة عن مكانها الأول
var AL=null,ac=null,ax=null;
function put(x,sx,sy,sw,sh,dw,dh,F){ var A=F?F.A:AL&&AL.A,s=AL?vid.videoWidth/AL.w:1,V=F?F.v:vid; if(!A||(F?F.still:AL.still)){x.drawImage(V,sx,sy,sw,sh,0,0,dw,dh);return;}
  var D=A[0]*A[4]-A[1]*A[3],a=A[4]/D,b=-A[1]/D,c=-A[3]/D,d=A[0]/D,X=A[2]*s,Y=A[5]*s,kx=dw/sw,ky=dh/sh; x.save();x.beginPath();x.rect(0,0,dw,dh);x.clip();x.fillStyle='#000';x.fillRect(0,0,dw,dh); x.transform(kx*a,ky*c,kx*b,ky*d,-kx*(a*X+b*Y+sx),-ky*(c*X+d*Y+sy)); x.drawImage(V,0,0);x.restore(); }
function gray(){ var d=ax.getImageData(0,0,ac.width,ac.height).data,g=new Float32Array(ac.width*ac.height); for(var i=0,j=0;i<g.length;i++,j+=4)g[i]=(d[j]+2*d[j+1]+d[j+2])/4; return g; }
function steady(){ ax.drawImage(vid,0,0,ac.width,ac.height); if(!AL.P)return true; var r=AL.step(gray()); AL.still=r.ok&&r.shift<.06; return r.ok; }
async function analyse(C){
  var me=++run; st.busy=true; var stop=false;
  frame('يحلّل الفيديو','<div class="card vu-c"><div class="vu-v"><canvas id="vuPv"></canvas></div><div class="vu-bar"><i id="vuBar"></i></div><p id="vuSt">يجهّز برنامج التعرف. أول مرة ينزّل نحو 65 ميجابايت، فانتظر قليلًا.</p><p id="vuSlow" style="display:none;color:var(--orange);font-weight:700">هذا الجهاز لا يدعم تسريع كرت الشاشة، فالتحليل بطيء. الأفضل كمبيوتر أحدث، أو اكتفِ بجزء قصير من التمرين.</p><p>اترك هذه الصفحة مفتوحة وظاهرة إلى أن ينتهي.</p><button class="btn gray block" id="vuStop" style="margin-top:12px" disabled>أوقف واكتفِ بما تحلّل</button></div>');
  $('#vuStop').onclick=function(){stop=true;};
  try{ await engine(); }catch(e){ console.error(e); if(me!==run)return; st.busy=false; corners(); fail('تعذّر تنزيل برنامج التعرف. تحقق من الإنترنت وحاول مرة ثانية.'); return; }
  if(me!==run)return; try{wake=await navigator.wakeLock.request('screen');}catch(e){}
  $('#vuStop').disabled=false; if(!gpu){FPS=5;$('#vuSlow').style.display='block';}
  var xs=C.pts.map(function(p){return p[0];}),ys=C.pts.map(function(p){return p[1];}),x0=Math.max(0,Math.min.apply(0,xs)-C.vw*.02),x1=Math.min(C.vw,Math.max.apply(0,xs)+C.vw*.02),y0=Math.max(0,Math.min.apply(0,ys)-C.vh*.12),y1=Math.min(C.vh,Math.max.apply(0,ys)+C.vh*.03);
  var roi={x:x0,y:y0,w:x1-x0,h:y1-y0},C1={pts:C.pts,L:45,W:45*C.W,H:C.H.map(function(h,i){return i<6?h*45:h;})},tiles=VC.fieldTiles(C1,roi,VC.heightAt([],C1)),tk=new VC.Tracker(),th={},moved=0,movedAt=0,lost=0,n=Math.floor((C.z-C.a)*FPS),t0=performance.now(),err=0,seen=0;
  var pv=$('#vuPv'),px=pv.getContext('2d'); pv.width=960;pv.height=Math.round(960*C.vh/C.vw); var k=960/C.vw,tcv=document.createElement('canvas'),tcx=tcv.getContext('2d'); tcv.width=110;tcv.height=200;
  // الكرة: لقطتان مقابل كل لقطة للاعبين، نطرح منها صورة الملعب الفارغ، ثم نختار أفضل مسار لكل دقيقتين
  var bs=Math.min(1,2560/(x1-x0)),bw=Math.round((x1-x0)*bs),bh=Math.round((y1-y0)*bs),bc=document.createElement('canvas'),bx=bc.getContext('2d',{willReadFrequently:true}),bg=null,HB=[],mh=null,bf=[],pb=[],ball=[]; bc.width=bw;bc.height=bh;
  var near=function(c){return VC.inside(C,c[0],c[1],1.2)||VC.inside(C,c[0],c[1]+mh(c[1])*.12,0);}; // داخل الملعب أو فوقه بقليل
  var inF=function(B){return B.filter(function(b){return VC.inside(C,b.x+b.w/2,b.y+b.h,C.L*.02);});}, box=function(b){return [Math.round(b.x),Math.round(b.y),Math.round(b.w),Math.round(b.h)];};
  var grab=function(){put(bx,x0,y0,x1-x0,y1-y0,bw,bh);return bx.getImageData(0,0,bw,bh).data;};
  ac=ac||document.createElement('canvas');ax=ac.getContext('2d',{willReadFrequently:true});ac.width=960;ac.height=Math.round(960*C.vh/C.vw); AL=new VC.Aligner();
  try{ await seek(C.tref||0); if(me!==run)return; steady(); if(!AL.ref(gray(),ac.width,ac.height))AL.P=null; }catch(e){console.warn(e);}
  // صورة الملعب الفارغ: وسيط 15 لقطة مثبّتة. ومنها أيضًا رقع التثبيت، حتى لا تكون على لاعب. وأول مرة نقيس من أطوال اللاعبين مقاس الملعب
  var back=async function(a){ var L=[],F=[],z=Math.min(vid.duration,a+CHUNK),PB=[],W=[],got=async function(){while(W.length)PB=PB.concat(inF(await W.shift()).map(box));}; a=Math.max(0,z-CHUNK);
    for(var q=0;q<15;q++){ await seek(a+(z-a)*(q+.5)/15);if(me!==run)return; if(!steady())continue; L.push(grab()); if(AL.P){put(ax,0,0,C.vw,C.vh,ac.width,ac.height);F.push(ax.getImageData(0,0,ac.width,ac.height).data);}
      if(!mh){ if(q%2&&PB.length<8)await got(); if(q%2===0||PB.length<8){var dp=detect(tiles);dp.catch(function(){});W.push(dp);if(!pool)await got();} if(me!==run)return; } }
    await got(); if(me!==run)return;
    if(L.length>=5||!bg&&L.length)bg=VC.median(L); if(F.length>=9){ var m=VC.median(F),g=new Float32Array(ac.width*ac.height); for(var i=0,j=0;i<g.length;i++,j+=4)g[i]=(m[j]+2*m[j+1]+m[j+2])/4; var N=new VC.Aligner(); if(N.ref(g,ac.width,ac.height))AL.P=N.P; }
    if(!mh){ if(!VC.setScale(C,PB)){C.L=45;C.W=Math.round(450*C.W)/10;C.H=C.H.map(function(h,i){return i<6?h*45:h;});} mh=VC.heightAt(PB,C); tiles=VC.fieldTiles(C,roi,mh); } };
  var flush=function(){ if(!bf.length)return; mh=VC.heightAt(HB,C); ball=ball.concat.apply(ball,VC.ballTrack(bf,function(t){var a=0,z=pb.length-1;while(a<z){var m=(a+z)>>1;if(pb[m].t<t-.06)a=m+1;else z=m;} return pb[a]&&Math.abs(pb[a].t-t)<.3?pb[a].b:[];},mh)); bf=[];pb=[]; };
  // PQ: لقطات تنتظر نتيجة الرصد. مع عدة نوى ننتقل إلى اللقطة التالية ونحن ننتظر، ثم نأخذ النتائج بترتيب الوقت. فتبقى صورة اللقطة عندنا (keepF) للصور المصغّرة
  var PQ=[],FR=[],keepF=function(){ if(!pool)return null; var f=FR.pop()||document.createElement('canvas'); if(f.width!==C.vw||f.height!==C.vh){f.width=C.vw;f.height=C.vh;} f.getContext('2d').drawImage(vid,0,0); return {v:f,A:AL.A.slice(),still:AL.still}; };
  var drain=async function(m){ while(PQ.length>m){ var q=PQ.shift(),B=null; try{B=await q.p; err=0;}catch(e){ if(me!==run)return; console.warn(e); err++; } if(me!==run)return; if(B)took(q.i,q.t,B,q.F); if(q.F)FR.push(q.F.v); } };
  for(var j=0;j<n*BF&&!stop;j++){
    var i=j/BF,t=C.a+i/FPS; try{ if(j%(CHUNK*FPS*BF)===0){await drain(0);if(me!==run)return;flush();await back(t);if(me!==run)return;} await seek(t); if(me!==run)return;
      if(!steady()){ if(!lost)lost=t; if(t-lost>20){moved=2;movedAt=lost+5;break;} continue; } lost=0; if(!bg)throw new Error('bg');
      bf.push({t:t,c:VC.blobs(grab(),bg,bw,bh,function(y){return mh(y/bs+y0)*bs*.15;}).map(function(c){return [c[0]/bs+x0,c[1]/bs+y0,c[2]/bs,c[3]/bs].concat(c.slice(4));}).filter(near)}); if(i%1)continue;
      var p=detect(tiles); p.catch(function(){}); PQ.push({i:i,t:t,p:p,F:keepF()}); }catch(e){ if(me!==run)return; console.warn(e); if(++err>5)break; continue; }
    // بعد الثانيتين والعشرين يتغيّر mh، فننتظر كل النتائج
    await drain(pool&&i!==FPS*2&&i!==FPS*20?Math.min(4,Math.ceil(pool.w.length/tiles.length)+1):0); if(me!==run)return; if(err>5)break;
  }
  await drain(0); if(me!==run)return; poolEnd();
  function took(i,t,B,F){
    var D=inF(B).map(function(b){var m=VC.map(C.H,b.x+b.w/2,b.y+b.h);return {x:m[0],y:m[1],c:b.c,b:box(b),e:VC.blur(C.H,b.x+b.w/2,b.y+b.h,b.h)};}); seen+=D.length; pb.push({t:t,b:D.map(function(d){return d.b;})}); if(HB.length<4000)D.forEach(function(d){HB.push(d.b);}); if(i===FPS*2||i===FPS*20)mh=VC.heightAt(HB,C);
    var K=tk.step(t,D);
    K.forEach(function(q,j){ var age=t-q.t[0],a=th[q.id]=th[q.id]||[],lim=[.4,4,12]; if(a.length<3&&age>=lim[a.length]){var b=D[j].b,h=b[3]*1.15,w=h*.55; tcx.fillStyle='#000';tcx.fillRect(0,0,110,200);put(tcx,b[0]+b[2]/2-w/2,b[1]-b[3]*.08,w,h,110,200,F);a.push(tcv.toDataURL('image/jpeg',.8));} });
    if(i%5===0){ put(px,0,0,C.vw,C.vh,pv.width,pv.height,F);px.lineWidth=2; D.forEach(function(d){px.strokeStyle='rgb('+d.c.slice(0,3).map(Math.round).join()+')';px.strokeRect(d.b[0]*k,d.b[1]*k,d.b[2]*k,d.b[3]*k);});
      var f=(i+1)/n,el=(performance.now()-t0)/1000; $('#vuBar').style.width=f*100+'%'; $('#vuSt').innerHTML='الدقيقة <b class="num">'+mm(t)+'</b> من <span class="num">'+mm(C.z)+'</span> · في الملعب الآن: '+cnt(D.length,'لاعب')+(i>15?' · الباقي نحو '+cnt(Math.max(1,Math.ceil(el/f*(1-f)/60)),'دقيقة'):''); }
  }
  flush(); if(moved>=2)ball=ball.filter(function(p){return p[0]<movedAt-5;});
  if(moved>=2) tk.done.concat(tk.act).forEach(function(q){var c=q.t.findIndex(function(t){return t>=movedAt-5;}); if(c>=0)['t','x','y','b'].forEach(function(f){q[f].length=c;});});
  var raw=tk.finish(); raw.forEach(function(q){q.th=th[q.id]||[];}); var ci=st.clips.length;
  // بعد التحليل عندنا مربعات أكثر، فنضبط المقاس مرة أخيرة
  var L0=C.L,W0=C.W; if(VC.setScale(C,HB))raw.forEach(function(q){q.x=q.x.map(function(v){return v*C.L/L0;});q.y=q.y.map(function(v){return v*C.W/W0;});});
  var out=VC.stitch(raw).filter(function(q){return VC.dur(q)>=.8;}).map(function(q){var o=ci*1e5; return {id:'c'+ci+'_'+q.id,ci:ci,t:q.t.map(function(t){return Math.round((t+o)*100)/100;}),x:q.x.map(r2),y:q.y.map(r2),b:q.b,c:q.c.map(Math.round),th:q.th.length>3?[q.th[0],q.th[q.th.length>>1],q.th[q.th.length-1]]:q.th};});
  st.busy=false; if(wake){try{wake.release();}catch(e){}wake=null;}
  if(!out.length){corners();fail(moved>=2?'الكاميرا تحركت من بداية المقطع. حدّد دقيقة بداية بعدها.':'لم يُرصد أي لاعب. تأكد من مكان الإطار الأخضر ومن وضوح الفيديو.');return;}
  st.clips.push({name:C.name,size:C.size,pts:C.pts,L:C.L,g:C.g,W:C.W,vw:C.vw,vh:C.vh,a:C.a,z:C.z,H:C.H,ball:ball.map(function(p){return [r2(p[0]),Math.round(p[1]),Math.round(p[2])];})}); st.urls[ci]=st.file.url; st.cur=ci; st.tr=st.tr.concat(out); await keep(); if(me!==run)return; naming();
  if(moved>=2)fail('الكاميرا تحركت عند الدقيقة '+mm(movedAt)+'، فتوقف التحليل عندها. لتحليل الباقي أضف المقطع نفسه بعد إعادة تسميته، وابدأ بعد هذه الدقيقة.');
  else if(err>5)fail('توقف التحليل قبل النهاية لأن المتصفح لم يستطع قراءة بقية الفيديو. ما تحلّل قبلها محفوظ.');
}
function r2(v){return Math.round(v*100)/100;}
/* ---------- لقطات الكرة التلقائية ----------
   كل لقطة {e,p,t,ci,q,k}. ما فيها q=1 تُحسب وحدها، والباقي ينتظر تأكيد المدرب. ردّه محفوظ في st.ans[k] */
function autoEv(){
  var s=ses(),out=[],un=0,who0={}; st.clips.forEach(function(C,ci){ if(!C.ball)return; var tr=st.tr.filter(function(k){return k.ci===ci;}),col={A:[],B:[]},by={};
    tr.forEach(function(k){by[k.id]=k;var p=st.nm[k.id],m=p&&teamOf(s,p); if(m&&P(p).pos!=='GK')col[m.t].push(k.c);});
    var med=function(L){return L[0].map(function(_,i){var v=L.map(function(c){return c[i];}).sort(function(a,b){return a-b;});return v[v.length>>1];});},cA=col.A.length&&med(col.A),cB=col.B.length&&med(col.B);
    var who=function(id){return st.nm[id]?'='+st.nm[id]:id;},tm={},team=function(w){ if(w in tm)return tm[w]; var r=null; if(w[0]==='='){var m=teamOf(s,w.slice(1));r=m?m.t:null;} else if(cA&&cB&&!st.skip[w]){var a=VC.colorDist(by[w].c,cA),b=VC.colorDist(by[w].c,cB); r=Math.abs(a-b)<.25*(a+b)?null:a<b?'A':'B';} return tm[w]=r; };
    var key=ci+JSON.stringify([st.nm,st.skip,C.L,C.ball.length,tr.length,s.teams]); if(!C.memo||C.memo.k!==key)Object.defineProperty(C,'memo',{value:{k:key,E:VC.clipEvents(C,tr,ci*1e5,who,team,function(w){return w[0]==='='&&P(w.slice(1)).pos==='GK';})},enumerable:false,configurable:true}); // لا نعيد الحساب ما دامت الأسماء نفسها
    C.memo.E.forEach(function(e){ if(e.id[0]!=='='){un++;if(!st.skip[e.id])who0[e.id]=(who0[e.id]||0)+1;return;} var p=e.id.slice(1); if(st.ev.some(function(x){return x.p===p&&x.e===e.e&&x.ci===ci&&Math.abs(x.t-e.t)<2.5;}))return; var k=ci+'|'+e.e+'|'+p+'|'+Math.round(e.t); out.push({e:e.e,p:p,t:e.t,ci:ci,q:e.q,pr:e.pr||0,k:k,a:st.ans[k]}); }); });
  return {ok:out.filter(function(x){return x.a===1||(x.q&&x.a!==0);}),ask:out.filter(function(x){return !x.q&&x.a===undefined;}),un:un,who:who0};
}
// بعد تسمية المقاطع الطويلة: نسأل عن أصحاب لقطات الكرة ولو كانت مقاطعهم قصيرة
function ballAsk(){ var w=autoEv().who,b=null; st.tr.forEach(function(k){if(w[k.id]&&!st.nm[k.id]&&k.th.length&&(!b||w[k.id]>w[b.id]))b=k;}); return b; }

/* ---------- 4) التسمية ---------- */
function mins(pid){return st.tr.reduce(function(a,k){return a+(st.nm[k.id]===pid?VC.dur(k):0);},0)/60;}
function pbtn(id,k){ var m=mins(id),ok=!k||VC.can(st.tr,st.nm,k,id); return '<button data-p="'+id+'"'+(ok?'':' disabled')+'>'+avatar(id)+'<span>'+esc(pname(id))+'<small>'+(m>=VID_MIN?'✓ ':'')+(Math.round(m*10)/10)+' من '+VID_MIN+' دقائق</small></span></button>'; }
// البحث بالاسم فوق أزرار اللاعبين (قاعدة القوائم في CLAUDE.md)
function find(root){ var i=root.querySelector('.vu-q input'); if(!i)return; i.oninput=function(){ var n=0; root.querySelectorAll('.vu-pl').forEach(function(g){ var k=0; g.querySelectorAll('button').forEach(function(b){var ok=qHit(pname(b.dataset.p),i.value);b.classList.toggle('lq-x',!ok);if(ok)k++;}); g.classList.toggle('lq-x',!k);g.previousElementSibling.classList.toggle('lq-x',!k); n+=k; }); root.querySelector('.vu-q0').style.display=n?'none':'block'; }; }
function plist(k){ var s=ses(),ids=participants(s).filter(function(i){return P(i);}),h=ids.length<5?'':'<div class="search vu-q">'+ic('search','s')+'<input type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث بالاسم" aria-label="ابحث بالاسم"></div><p class="vu-q0" style="display:none;text-align:center">لا يوجد لاعب بهذا الاسم</p>',by=function(a,b){return mins(a)-mins(b);};
  ['A','B'].forEach(function(t){var L=ids.filter(function(i){var m=teamOf(s,i);return m&&m.t===t;}).sort(by); if(L.length)h+='<div class="vu-tm">'+esc(s.teams[t].name)+'</div><div class="vu-pl">'+L.map(function(i){return pbtn(i,k);}).join('')+'</div>';});
  var R=ids.filter(function(i){return !teamOf(s,i);}).sort(by); if(R.length)h+='<div class="vu-tm">بدون فريق</div><div class="vu-pl">'+R.map(function(i){return pbtn(i,k);}).join('')+'</div>'; return h; }
function naming(){
  var k=VC.nextAsk(st.tr,st.nm,st.skip),bk=!k,ids=participants(ses()).filter(function(i){return P(i);}),ok=ids.filter(function(i){return mins(i)>=VID_MIN;}).length; if(bk)k=ballAsk(); vid.pause();
  frame('من هذا اللاعب؟','<div class="card vu-c"><p id="vuProg"><b>'+ok+' من '+ids.length+'</b> لاعبين اكتملت لهم '+VID_MIN+' دقائق. يكفي هذا القدر لكل لاعب، ولا يلزم أن تسمّي كل المقاطع.</p>'+
    (k?(bk?'<p id="vuBk" style="margin-top:8px"><b>هذا اللاعب له لقطة بالكرة.</b> سمِّه حتى تُحسب له.</p>':'')+'<div class="vu-th" id="vuTh">'+k.th.map(function(u){return '<img src="'+u+'" alt="">';}).join('')+'</div><p style="text-align:center">ظهر '+Math.round(VC.dur(k))+' ثانية، من الدقيقة '+mm(k.t[0]-k.ci*1e5)+(st.clips.length>1?' في المقطع '+(k.ci+1):'')+'</p>'+plist(k)+
      '<div class="vu-b"><button class="btn gray" id="vuNo">لا أعرف، أو ليس لاعبًا</button><button class="btn gray" id="vuUndo"'+(st.hist.length?'':' disabled')+'>تراجع</button></div>':'<p>انتهت المقاطع التي تستحق التسمية.</p>')+'</div>'+
    '<div class="vu-b"><button class="btn tinted" id="vuEv"'+(st.urls.some(Boolean)?'':' disabled')+'>'+(st.clips.some(function(c){return c.ball;})?'راجع لقطات الكرة':'سجّل لقطات اللاعبين')+'</button><button class="btn tinted" id="vuMore">أضف مقطعًا آخر</button><button class="btn" id="vuRes">اعرض النتيجة</button></div>');
  var sc=ov.scrollTop, setn=function(v){ if(v)st.nm[k.id]=v; else st.skip[k.id]=1; st.hist.push(k.id); keep(); naming(); };
  ov.querySelectorAll('.vu-pl button').forEach(function(b){b.onclick=function(){setn(b.dataset.p);};});
  find(ov); if(k){$('#vuNo').onclick=function(){setn(null);}; $('#vuUndo').onclick=function(){var i=st.hist.pop();delete st.nm[i];delete st.skip[i];keep();naming();};}
  $('#vuEv').onclick=events; $('#vuMore').onclick=start; $('#vuRes').onclick=results;
}
/* ---------- 5) اللقطات: اضغط على اللاعب لحظة اللقطة ---------- */
function boxesAt(ci,t){ t+=ci*1e5; var r=[]; st.tr.forEach(function(k){ if(k.ci!==ci||t<k.t[0]-.15||t>k.t[k.t.length-1]+.15)return; var a=0,z=k.t.length-1; while(a<z){var m=(a+z)>>1; if(k.t[m]<t)a=m+1;else z=m;} if(a>0&&Math.abs(k.t[a-1]-t)<Math.abs(k.t[a]-t))a--; if(Math.abs(k.t[a]-t)<.4)r.push({k:k,b:k.b[a]}); }); return r; }
function events(){
  if(!st.urls[st.cur])st.cur=st.urls.findIndex(Boolean); var ci=st.cur,C=st.clips[ci],me=run,go=function(){draw();};
  frame('لقطات اللاعبين','<div class="card vu-c"><p>اضغط على أي لقطة في القائمة لتشاهدها، ثم «نعم» إن كانت صحيحة. ولإضافة لقطة: أوقف الفيديو عندها، ثم اضغط على اللاعب. الأهداف تسجّلها من صفحة التمرين.</p><div class="vu-v" style="margin-top:10px"><canvas id="vuCv"></canvas></div><input type="range" id="vuT" min="'+C.a+'" max="'+C.z+'" step="0.1" value="'+C.a+'" style="width:100%;margin-top:12px;direction:ltr"><div class="vu-b"><button class="btn gray" id="vuB">رجوع 5 ثوانٍ</button><button class="btn" id="vuP">تشغيل</button><button class="btn gray" id="vuS">السرعة 1×</button></div></div><div id="vuL"></div><button class="btn block" id="vuBack" style="margin-top:14px">تم</button>');
  var c=$('#vuCv'),x=c.getContext('2d'); c.width=Math.min(1280,C.vw);c.height=Math.round(c.width*C.vh/C.vw); var k=c.width/C.vw,bx=[];
  var draw=function(){ if(!ov||!document.getElementById('vuT'))return; x.drawImage(vid,0,0,c.width,c.height); bx=boxesAt(ci,vid.currentTime); x.font='700 '+c.width/70+'px sans-serif';x.textAlign='center';
    bx.forEach(function(q){var b=q.b,n=st.nm[q.k.id];x.lineWidth=n?3:1.5;x.strokeStyle=n?'#34C783':'rgba(255,255,255,.7)';x.strokeRect(b[0]*k,b[1]*k,b[2]*k,b[3]*k); if(n){x.fillStyle='#fff';x.strokeStyle='#000';var y=b[1]*k-6,X=(b[0]+b[2]/2)*k;x.strokeText(shortName(n),X,y);x.fillText(shortName(n),X,y);}}); $('#vuT').value=vid.currentTime;
    var bl=C.ball,p=null; if(bl){var a=0,z=bl.length-1;while(a<z){var m=(a+z)>>1;if(bl[m][0]<vid.currentTime)a=m+1;else z=m;} [a-1,a].forEach(function(i){if(bl[i]&&Math.abs(bl[i][0]-vid.currentTime)<.16&&(!p||Math.abs(bl[i][0]-vid.currentTime)<Math.abs(p[0]-vid.currentTime)))p=bl[i];});} if(p){x.beginPath();x.arc(p[1]*k,p[2]*k,c.width/90,0,7);x.lineWidth=3;x.strokeStyle='#FFD60A';x.stroke();} };
  var loop=function(){ if(me!==run||!vid||vid.paused||!document.getElementById('vuT'))return; draw(); if(vid.currentTime>=C.z)vid.pause(); else requestAnimationFrame(loop); };
  var lab=function(){var b=document.getElementById('vuP');if(b)b.textContent=vid&&!vid.paused?'إيقاف':'تشغيل';}; vid.onplay=function(){lab();loop();}; vid.onpause=function(){lab();draw();};
  var more=12,list=function(){ var A=autoEv(),ask=A.ask.sort(function(a,b){return b.pr-a.pr;}),L=st.ev.map(function(e,i){return {e:e.e,p:e.p,t:e.t,ci:e.ci,i:i};}).concat(A.ok).sort(function(a,b){return a.ci-b.ci||a.t-b.t;}),rows=[];
    var row=function(e,q){ rows.push(e); return '<div class="cell vu-ev" data-r="'+(rows.length-1)+'"><div class="vu-go">'+avatar(e.p)+'<div class="body"><div class="t">'+esc(pname(e.p))+'</div><div class="s">'+VID_EV[e.e][0]+' · <span class="num">'+mm(e.t)+'</span>'+(st.clips.length>1?' · المقطع '+(e.ci+1):'')+'</div></div></div>'+(q?'<button class="vu-y">نعم</button><button class="vu-n">لا</button>':'<button class="vdel" aria-label="حذف">'+ic('trash','s')+'</button>')+'</div>'; };
    $('#vuL').innerHTML=(ask.length?gh('تحتاج تأكيدك: '+ask.length)+'<div class="card" id="vuAsk">'+ask.slice(0,more).map(function(e){return row(e,1);}).join('')+'</div>':'')+
      gh('المحسوبة: '+L.length)+'<div class="card" id="vuOk">'+(L.length?L.slice(0,more).map(function(e){return row(e);}).join(''):'<div class="cell"><div class="body"><div class="s">'+(C.ball?'لا توجد لقطات محسوبة بعد. سمّ اللاعبين أولًا، لأن اللقطة لا تُحسب إلا للاعب مسمّى.':'لم تسجّل لقطات بعد.')+'</div></div></div>')+'</div>'+
      (Math.max(ask.length,L.length)>more?'<button class="btn gray block" id="vuAll" style="margin-top:10px">اعرض المزيد</button>':'')+(A.un?'<p class="small muted" id="vuUn" style="margin:12px 4px 0;line-height:1.8">وتوجد '+cnt(A.un,'لقطة')+' للاعبين لم تسمّهم بعد. سمِّ مقاطع أكثر حتى تُحسب.</p>':'');
    if($('#vuAll'))$('#vuAll').onclick=function(){more+=30;list();};
    $('#vuL').querySelectorAll('.vu-ev').forEach(function(d){ var e=rows[+d.dataset.r],set=function(v){return function(){st.ans[e.k]=v;keep();list();};},y=d.querySelector('.vu-y'); if(y){y.onclick=set(1);d.querySelector('.vu-n').onclick=set(0);} else d.querySelector('.vdel').onclick=e.k?set(0):function(){st.ev.splice(e.i,1);keep();list();};
      d.querySelector('.vu-go').onclick=function(){ if(e.ci!==ci){ if(!st.urls[e.ci]){toast('افتح المقطع '+(e.ci+1)+' من «أضف مقطعًا آخر» لتشاهدها');return;} vid.pause();st.cur=e.ci;st.at=e.t;events();return; } show(e.t); }; }); };
  var show=function(t){ ov.scrollTop=0; vid.pause(); vid.currentTime=Math.max(C.a,t-1.5); vid.play().catch(function(){}); setTimeout(function(){if(me===run&&vid&&!vid.paused)vid.pause();},3500); };
  var pickEv=function(pid){ var gk=P(pid).pos==='GK',t=vid.currentTime; openModal(mh(esc(pname(pid)))+'<div class="card" id="vuEvs">'+Object.keys(VID_EV).filter(function(e){return (e==='sv')===gk;}).map(function(e){return '<div class="cell tap" data-e="'+e+'"><div class="body"><div class="t">'+VID_EV[e][0]+'</div></div></div>';}).join('')+'</div>');
    document.querySelectorAll('#vuEvs .cell').forEach(function(b){b.onclick=function(){st.ev.unshift({p:pid,e:b.dataset.e,t:t,ci:ci});keep();closeModal();list();toast('سُجّلت: '+VID_EV[b.dataset.e][0]);};}); };
  c.onclick=function(e){ vid.pause(); var r=c.getBoundingClientRect(),X=(e.clientX-r.left)*C.vw/r.width,Y=(e.clientY-r.top)*C.vh/r.height,best=null,m=C.vw/18; bx.forEach(function(q){var b=q.b,d=Math.hypot(b[0]+b[2]/2-X,b[1]+b[3]/2-Y);if(d<m){m=d;best=q;}}); if(!best){toast('اضغط على لاعب داخل مربع');return;}
    var pid=st.nm[best.k.id]; if(pid){pickEv(pid);return;}
    openModal(mh('من هذا اللاعب؟')+'<div id="vuWho">'+plist(best.k)+'</div>'); find(document.getElementById('vuWho')); document.querySelectorAll('#vuWho button').forEach(function(b){b.onclick=function(){st.nm[best.k.id]=b.dataset.p;st.hist.push(best.k.id);keep();draw();pickEv(b.dataset.p);};}); };
  $('#vuT').oninput=function(){vid.pause();vid.currentTime=+this.value;}; vid.onseeked=go;
  $('#vuP').onclick=function(){if(vid.paused){if(vid.currentTime>=C.z)vid.currentTime=C.a;vid.play();}else vid.pause();}; $('#vuB').onclick=function(){vid.currentTime=Math.max(C.a,vid.currentTime-5);};
  $('#vuS').onclick=function(){vid.playbackRate=vid.playbackRate===1?2:vid.playbackRate===2?.5:1;this.textContent='السرعة '+vid.playbackRate+'×';};
  $('#vuBack').onclick=function(){vid.pause();vid.onplay=vid.onpause=vid.onseeked=null;naming();}; list();
  var u=st.urls[ci]; if(vid.src!==u){vid.onloadeddata=function(){vid.onloadeddata=null;vid.currentTime=st.at?Math.max(C.a,st.at-1.5):C.a;st.at=0;};vid.src=u;}else if(Math.abs(vid.currentTime-C.a)<.01)draw();else vid.currentTime=C.a;
}
/* ---------- 6) النتيجة ---------- */
function calc(){ var r={},E=st.ev.concat(autoEv().ok),ids=participants(ses()).filter(function(i){return P(i);}); ids.forEach(function(id){ var L=st.tr.filter(function(k){return st.nm[k.id]===id;}),e={},n=0; E.forEach(function(x){if(x.p===id){e[x.e]=(e[x.e]||0)+1;n++;}}); if(!L.length&&!n)return; var o=L.length?VC.statsOf(L):{m:0,d:0,ts:0,sp:0,hi:0}; if(!o.m&&!n)return; if(n)o.ev=e; r[id]=o; }); return r; }
function results(){
  vid.pause(); var E=autoEv(),r=calc(),s=clone(ses()); s.vid={p:r}; var n=vidField(s).length,any=Object.keys(r).length;
  frame('إحصائيات الفيديو','<div class="card" id="vuRows">'+(any?vidRowsH(s):'<div class="empty"><b>لا توجد إحصائيات بعد</b>سمّ اللاعبين أولًا.</div>')+'</div><div class="card vu-c" style="margin-top:14px"><p id="vuNote">'+(n>=VID_NEED?'المسافة والسرعة تدخلان في طاقتي السرعة والبدنية لـ '+cnt(n,'لاعب')+'، بحد أقصى 0.8 نقطة في التمرين الواحد.':'المسافة والسرعة لا تدخلان في الطاقات إلا إذا اكتملت '+VID_MIN+' دقائق لـ '+VID_NEED+' لاعبين على الأقل (غير الحراس). اكتمل الآن: '+n+'.')+(E&&E.ask.length?'<br><b>'+cnt(E.ask.length,'لقطة')+'</b> تنتظر تأكيدك ولم تُحسب بعد.':'')+' الأرقام تقريبية، والتمريرات وقطع الكرة والتسديدات أقل من العدد الحقيقي لأن البرنامج لا يرى كل اللقطات.</p></div><div class="vu-b"><button class="btn gray" id="vuBack">رجوع للتسمية</button><button class="btn" id="vuSave"'+(any?'':' disabled')+'>احفظ في التمرين</button></div>');
  ov.querySelectorAll('.vidrow').forEach(function(b){b.removeAttribute('onclick');}); $('#vuBack').onclick=naming;
  $('#vuSave').onclick=function(){ var up=vidSave(st.sid,r); keep().then(function(){close();toast(up?'تم الحفظ وتحدّثت الطاقات':'تم الحفظ، وتدخل في الطاقات عند تحديثها');}); };
}
return {open:open,close:close,_:function(){return st;},gpu:function(){return gpu;},cores:cores,pool:function(){return pool&&pool.w.length;},naming:naming,events:events,auto:autoEv,results:results};
})();
