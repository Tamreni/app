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
'.vu-v{position:relative;direction:ltr;border-radius:12px;overflow:hidden;background:#000;touch-action:none}.vu-v canvas{display:block;width:100%}.vu-2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}'+
'.vu-bar{height:12px;border-radius:6px;background:var(--fill);overflow:hidden;margin:12px 0 8px}.vu-bar i{display:block;height:100%;width:0;background:var(--tint)}'+
'.vu-th{display:flex;gap:8px;justify-content:center;direction:ltr;margin:10px 0}.vu-th img{height:190px;max-width:32%;object-fit:contain;border-radius:10px;background:#000}'+
'.vu-pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px;margin-top:8px}.vu-pl button{display:flex;align-items:center;gap:8px;min-height:52px;padding:6px 10px;border:0;border-radius:12px;background:var(--fill);color:var(--label);font:inherit;font-weight:700;text-align:right;cursor:pointer}.vu-pl button:disabled{opacity:.35}.vu-pl small{display:block;font-weight:500;color:var(--label2)}'+
'.vu-go{display:flex;align-items:center;gap:10px;flex:1;min-width:0;cursor:pointer}.vu-y,.vu-n{border:0;border-radius:10px;min-height:40px;padding:0 12px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}.vu-y{background:rgba(52,199,89,.16);color:var(--green)}.vu-n{background:var(--fill);color:var(--label2)}.vu-tm{font-weight:800;margin:14px 0 0;font-size:15px}.vu-b{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}.vu-b .btn{flex:1;min-width:130px}';
function frame(title,body){ ov.innerHTML='<div class="wrap"><div class="vu-top"><h1>'+title+'</h1><button class="m-x" id="vuX" aria-label="إغلاق">'+ic('x','xs')+'</button></div><div id="vuErr"></div>'+body+'</div>'; ov.scrollTop=0;
  $('#vuX').onclick=function(){ if(st.busy){askConfirm('<b>إيقاف التحليل والخروج؟</b><br><span class="small">يضيع ما تحلّل من هذا المقطع.</span>',function(){closeModal();close();});return;} close(); }; }
function close(){ run++; if(wake){try{wake.release();}catch(e){}wake=null;} if(vid){vid.pause();vid.removeAttribute('src');vid.load();vid=null;} (st&&st.urls||[]).forEach(function(u){if(u)URL.revokeObjectURL(u);}); st=null; if(ov){ov.remove();ov=null;} render(); }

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
    '<div class="card vu-c"><h2>كيف تصوّر؟</h2><ol><li>ثبّت الجوال على حامل عند منتصف خط التماس، وارفعه قدر ما تستطيع (3 أمتار أو أكثر).</li><li>اجعل الجوال بالعرض، وتأكد أن الزاويتين البعيدتين والمرميين ظاهرة. استخدم العدسة الواسعة إذا لم تكفِ.</li><li>لا تحرّك الجوال ولا تقرّب الصورة أثناء التصوير.</li><li>صوّر بدقة 4K إن أمكن، وإلا فبدقة 1080، حتى تظهر الكرة البعيدة.</li><li>قِس طول الملعب وعرضه بالمتر مرة واحدة (خطوتك الواسعة متر تقريبًا)، لأن المقاس الخاطئ يفسد النتيجة.</li><li>العبوا بكرة بيضاء أو فاتحة اللون، ولا تكون ملابس الفريقين بلون واحد.</li><li>الآيفون: الإعدادات، ثم الكاميرا، ثم التنسيقات، ثم «الأكثر توافقًا».</li></ol></div>'+
    '<div class="card vu-c"><h2>ماذا يحسب؟</h2><p><b>حركة اللاعب:</b> المسافة، وأعلى سرعة، والانطلاقات.<br><b>لقطات الكرة:</b> التمريرات الصحيحة، وقطع الكرة، والتسديدات، والتصديات. اللقطة الواضحة تُحسب وحدها، والمشكوك فيها تظهر لك لتؤكدها أو ترفضها.<br><b>تضيفه أنت بضغطة على اللاعب:</b> ما فات البرنامج، والتمريرات المفتاحية، والمراوغات.<br><b>لا يعرفه وحده:</b> أسماء اللاعبين، فيسألك عنها. والأهداف تسجّلها كالمعتاد.<br><b>انتبه:</b> تفوته لقطات كثيرة، خصوصًا إذا اختفت الكرة خلف اللاعبين أو ابتعدت عن الكاميرا.</p></div>');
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

/* ---------- 2) زوايا الملعب ---------- */
function corners(){
  var W=vid.videoWidth,H=vid.videoHeight,last=st.clips[st.clips.length-1],D=vid.duration;
  var p=last&&last.vw===W?clone(last.pts):[[W*.3,H*.35],[W*.7,H*.35],[W*.95,H*.9],[W*.05,H*.9]], drag=-1,mid=last&&last.vw===W?!!last.mid:false;
  frame('حدّد زوايا الملعب','<div class="card vu-c"><p>هل تظهر زوايا الملعب الأربع في الصورة؟</p><div class="vu-b" id="vuMid"><button class="btn" data-m="0">الأربع ظاهرة</button><button class="btn" data-m="1">البعيدتان فقط</button></div><p id="vuHow" style="margin-top:10px"></p><div class="vu-v" style="margin-top:10px"><canvas id="vuCv"></canvas></div>'+
    '<div class="vu-2"><label><span class="lbl">طول الملعب بالمتر (من مرمى إلى مرمى)</span><input class="field num" id="vuL" inputmode="decimal" value="'+(last?last.L:50)+'"></label><label><span class="lbl">عرض الملعب بالمتر</span><input class="field num" id="vuW" inputmode="decimal" value="'+(last?last.W:30)+'"></label>'+
    '<label><span class="lbl">يبدأ اللعب عند الدقيقة</span><input class="field num" id="vuA" inputmode="decimal" value="0"></label><label><span class="lbl">وينتهي عند الدقيقة</span><input class="field num" id="vuZ" inputmode="decimal" value="'+Math.ceil(D/6)/10+'"></label></div>'+
    '<label style="display:block;margin-top:12px"><span class="lbl">دقة التحليل</span><select class="field" id="vuQ"><option value="10">عالية (أنصح بها)</option><option value="5">سريعة (نصف الوقت تقريبًا، وتفوتها لقطات أكثر)</option></select></label><p style="margin-top:8px">إذا كانت الكاميرا خلف المرمى، اكتب العرض مكان الطول والطول مكان العرض.</p><button class="btn block" style="margin-top:12px" id="vuGo">ابدأ التحليل</button></div>');
  var c=$('#vuCv'),x=c.getContext('2d'); c.width=W;c.height=H; var R=W/70;
  var draw=function(){ x.drawImage(vid,0,0,W,H); x.beginPath();p.forEach(function(q,i){i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});x.closePath();x.fillStyle='rgba(52,199,131,.18)';x.fill();x.lineWidth=W/480;x.strokeStyle='#34C783';x.stroke();
    p.forEach(function(q,i){x.beginPath();x.arc(q[0],q[1],R,0,7);x.fillStyle='rgba(0,0,0,.55)';x.fill();x.strokeStyle='#fff';x.stroke();x.fillStyle='#fff';x.font='800 '+R*1.2+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(i+1,q[0],q[1]);}); };
  var at=function(e){var b=c.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height];};
  c.onpointerdown=function(e){var q=at(e),m=1e9;p.forEach(function(z,i){var d=Math.hypot(z[0]-q[0],z[1]-q[1]);if(d<m){m=d;drag=i;}}); if(m>W/6)drag=-1; else c.setPointerCapture(e.pointerId);};
  c.onpointermove=function(e){if(drag<0)return;var q=at(e);p[drag]=[Math.max(0,Math.min(W,q[0])),Math.max(0,Math.min(H,q[1]))];draw();}; c.onpointerup=c.onpointercancel=function(){drag=-1;};
  st.setPts=function(q){p=q;draw();};
  var how=function(){ ov.querySelectorAll('#vuMid button').forEach(function(b){var on=+b.dataset.m===+mid;b.className='btn'+(on?'':' gray');b.setAttribute('aria-pressed',on);}); $('#vuHow').innerHTML='اسحب النقاط الأربع إلى أماكنها:<br>1 الزاوية البعيدة يسارًا<br>2 الزاوية البعيدة يمينًا<br>'+(mid?'3 منتصف المرمى الأيمن، على الأرض بين القائمين<br>4 منتصف المرمى الأيسر، على الأرض بين القائمين':'3 الزاوية القريبة يمينًا<br>4 الزاوية القريبة يسارًا'); };
  ov.querySelectorAll('#vuMid button').forEach(function(b){b.onclick=function(){mid=b.dataset.m==='1';how();};}); how();
  seek(Math.min(1,D/2)).then(draw,draw);
  $('#vuGo').onclick=function(){ var n=function(id){return parseFloat($(id).value.replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);}).replace('٫','.'));},L=n('#vuL'),Wd=n('#vuW'),a=n('#vuA')*60,z=Math.min(D,n('#vuZ')*60);
    if(!(L>=10&&L<=130&&Wd>=8&&Wd<=130)){fail('تأكد من طول الملعب وعرضه بالمتر.');return;} if(!(a>=0&&z>a+5)){fail('تأكد من دقيقة البداية والنهاية.');return;}
    var Hm=VC.convex(p)&&VC.homography(p,L,mid?Wd/2:Wd); if(!Hm){fail('النقاط متقاطعة. ضعها بالترتيب المكتوب فوق الصورة.');return;}
    FPS=+$('#vuQ').value; analyse({pts:p,mid:mid?1:0,L:L,W:Wd,H:Hm,a:a,z:z,vw:W,vh:H,name:st.file.name,size:st.file.size}); };
}
/* ---------- 3) التحليل ---------- */
function engine(){
  if(sess)return Promise.resolve();
  return (window.ort?Promise.resolve():new Promise(function(ok,no){var e=document.createElement('script');e.src=ORT;e.onload=ok;e.onerror=no;document.head.appendChild(e);})).then(function(){
    ort.env.wasm.wasmPaths=new URL('vision/',location.href).href; ort.env.wasm.numThreads=1; ort.env.logLevel='error';
    return navigator.gpu?navigator.gpu.requestAdapter().catch(function(){return null;}):null; }).then(function(a){ gpu=!!a;
      var mk=function(ep){return ort.InferenceSession.create(MODEL,{executionProviders:ep});}; return gpu?mk(['webgpu']).catch(function(e){console.warn(e);gpu=false;return mk(['wasm']);}):mk(['wasm']); }).then(function(s){sess=s;});
}
var tc=null,tx=null,inp=null;
function mean(d,x0,y0,x1,y1){ var r=0,g=0,b=0,n=0; x0=Math.max(0,x0|0);y0=Math.max(0,y0|0);x1=Math.min(S0,Math.max(x0+1,x1|0));y1=Math.min(S0,Math.max(y0+1,y1|0)); for(var y=y0;y<y1;y++)for(var x=x0;x<x1;x++){var i=(y*S0+x)*4;r+=d[i];g+=d[i+1];b+=d[i+2];n++;} n=n||1; return [r/n,g/n,b/n]; }
async function detect(tiles){
  if(!tc){tc=document.createElement('canvas');tc.width=tc.height=S0;tx=tc.getContext('2d',{willReadFrequently:true});inp=new Float32Array(3*S0*S0);}
  var all=[];
  for(var q=0;q<tiles.length;q++){ var t=tiles[q],sc=Math.min(S0/t.w,S0/t.h),n=S0*S0; tx.fillStyle='rgb(114,114,114)';tx.fillRect(0,0,S0,S0);tx.drawImage(vid,t.x,t.y,t.w,t.h,0,0,t.w*sc,t.h*sc);
    var d=tx.getImageData(0,0,S0,S0).data; for(var i=0,j=0;i<n;i++,j+=4){inp[i]=d[j+2];inp[n+i]=d[j+1];inp[2*n+i]=d[j];} // YOLOX: ترتيب الألوان أزرق ثم أخضر ثم أحمر
    var f={};f[sess.inputNames[0]]=new ort.Tensor('float32',inp,[1,3,S0,S0]); var o=await sess.run(f),k=o[sess.outputNames[0]],B=VC.decode(k.data,S0,.2,sc,t.x,t.y); if(k.dispose)k.dispose();
    B.forEach(function(b){var x=(b.x-t.x)*sc,y=(b.y-t.y)*sc,w=b.w*sc,h=b.h*sc; b.c=mean(d,x+w*.32,y+h*.2,x+w*.68,y+h*.45).concat(mean(d,x+w*.32,y+h*.52,x+w*.68,y+h*.64));}); all=all.concat(B); }
  return VC.nms(all,.5);
}
// هل تحركت الكاميرا؟ نقارن ما حول الملعب بأول لقطة
function camCheck(C){ var w=320,h=Math.round(320*C.vh/C.vw),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),mask=[],ref=null; c.width=w;c.height=h;
  for(var j=8;j<h-8;j+=2)for(var i=8;i<w-8;i+=2){var m=VC.map(C.H,i*C.vw/w,j*C.vh/h),k=C.vw/w,top=C.pts[0][1]/k; if(j<top-6||m[0]<-2||m[0]>C.L+2||m[1]<-1||m[1]>C.W+1)mask.push(j*w+i);}
  return function(){ x.drawImage(vid,0,0,w,h); var d=x.getImageData(0,0,w,h).data,g=new Float32Array(w*h); for(var i=0;i<g.length;i++)g[i]=d[i*4]+d[i*4+1]+d[i*4+2]; if(!ref){ref=g;return 0;} if(mask.length<200)return 0;
    var best=1e18,bs=0; for(var a=-6;a<=6;a++)for(var b=-6;b<=6;b++){var s=0; for(var z=0;z<mask.length;z++){var p=mask[z];s+=Math.min(120,Math.abs(ref[p]-g[p+b*w+a]));} s+=(Math.abs(a)+Math.abs(b))*mask.length*.05; if(s<best){best=s;bs=Math.hypot(a,b);}} return bs; }; }
async function analyse(C){
  var me=++run; st.busy=true; var stop=false;
  frame('يحلّل الفيديو','<div class="card vu-c"><div class="vu-v"><canvas id="vuPv"></canvas></div><div class="vu-bar"><i id="vuBar"></i></div><p id="vuSt">يجهّز برنامج التعرف. أول مرة ينزّل نحو 65 ميجابايت، فانتظر قليلًا.</p><p id="vuSlow" style="display:none;color:var(--orange);font-weight:700">هذا الجهاز لا يدعم تسريع كرت الشاشة، فالتحليل بطيء. الأفضل كمبيوتر أحدث، أو اكتفِ بجزء قصير من التمرين.</p><p>اترك هذه الصفحة مفتوحة وظاهرة إلى أن ينتهي.</p><button class="btn gray block" id="vuStop" style="margin-top:12px" disabled>أوقف واكتفِ بما تحلّل</button></div>');
  $('#vuStop').onclick=function(){stop=true;};
  try{ await engine(); }catch(e){ console.error(e); if(me!==run)return; st.busy=false; corners(); fail('تعذّر تنزيل برنامج التعرف. تحقق من الإنترنت وحاول مرة ثانية.'); return; }
  if(me!==run)return; try{wake=await navigator.wakeLock.request('screen');}catch(e){}
  $('#vuStop').disabled=false; if(!gpu){FPS=5;$('#vuSlow').style.display='block';}
  var xs=C.pts.map(function(p){return p[0];}),ys=C.pts.map(function(p){return p[1];}),x0=Math.max(0,Math.min.apply(0,xs)-C.vw*.02),x1=Math.min(C.vw,Math.max.apply(0,xs)+C.vw*.02),y0=Math.max(0,Math.min.apply(0,ys)-C.vh*.12),y1=Math.min(C.vh,Math.max.apply(0,ys)+C.vh*.03); if(C.mid){x0=0;x1=C.vw;y1=C.vh;} // النصف القريب من الملعب يمتد إلى حواف الصورة
  var tiles=VC.tiles({x:x0,y:y0,w:x1-x0,h:y1-y0},760),tk=new VC.Tracker(),th={},cam=camCheck(C),moved=0,movedAt=0,n=Math.floor((C.z-C.a)*FPS),t0=performance.now(),err=0,seen=0;
  var pv=$('#vuPv'),px=pv.getContext('2d'); pv.width=960;pv.height=Math.round(960*C.vh/C.vw); var k=960/C.vw,tcv=document.createElement('canvas'),tcx=tcv.getContext('2d'); tcv.width=110;tcv.height=200;
  // الكرة: لقطتان مقابل كل لقطة للاعبين، نطرح منها صورة الملعب الفارغ، ثم نختار أفضل مسار لكل دقيقتين
  var bs=Math.min(1,2560/(x1-x0)),bw=Math.round((x1-x0)*bs),bh=Math.round((y1-y0)*bs),bc=document.createElement('canvas'),bx=bc.getContext('2d',{willReadFrequently:true}),bg=null,HB=[],mh=VC.heightAt(HB,C),bf=[],pb=[],ball=[]; bc.width=bw;bc.height=bh;
  var near=function(c){var p=C.pts,f=Math.max(0,Math.min(1,(c[0]-p[0][0])/(p[1][0]-p[0][0]||1))),m=VC.map(C.H,c[0],Math.max(c[1],p[0][1]+(p[1][1]-p[0][1])*f)); return c[1]>p[0][1]+(p[1][1]-p[0][1])*f-mh(c[1])*.12&&m[0]>-2&&m[0]<C.L+2&&m[1]<C.W+2;}; // داخل الملعب أو فوقه بقليل
  var grab=function(){bx.drawImage(vid,x0,y0,x1-x0,y1-y0,0,0,bw,bh);return bx.getImageData(0,0,bw,bh).data;};
  var back=async function(a){ var L=[],z=Math.min(vid.duration,a+CHUNK); a=Math.max(0,z-CHUNK); for(var q=0;q<15;q++){await seek(a+(z-a)*(q+.5)/15);if(me!==run)return;L.push(grab());} bg=VC.median(L); };
  var flush=function(){ if(!bf.length)return; mh=VC.heightAt(HB,C); ball=ball.concat.apply(ball,VC.ballTrack(bf,function(t){var a=0,z=pb.length-1;while(a<z){var m=(a+z)>>1;if(pb[m].t<t-.06)a=m+1;else z=m;} return pb[a]&&Math.abs(pb[a].t-t)<.3?pb[a].b:[];},mh)); bf=[];pb=[]; };
  for(var j=0;j<n*BF&&!stop;j++){
    var i=j/BF,t=C.a+i/FPS; try{ if(j%(CHUNK*FPS*BF)===0){flush();await back(t);if(me!==run)return;} await seek(t); if(me!==run)return;
      bf.push({t:t,c:VC.blobs(grab(),bg,bw,bh,function(y){return mh(y/bs+y0)*bs*.15;}).map(function(c){return [c[0]/bs+x0,c[1]/bs+y0,c[2]/bs,c[3]/bs].concat(c.slice(4));}).filter(near)}); if(i%1)continue; if(i%(FPS*5)===0){ if(cam()>=3){ if(!moved)movedAt=t; if(++moved>=2)break; }else moved=0; }
      var B=await detect(tiles); err=0; }catch(e){ if(me!==run)return; console.warn(e); if(++err>5)break; continue; }
    if(me!==run)return;
    var D=[]; B.forEach(function(b){var m=VC.map(C.H,b.x+b.w/2,b.y+b.h); if(m[0]<-1||m[0]>C.L+1||m[1]<-1||m[1]>C.W+1)return; D.push({x:m[0],y:m[1],c:b.c,b:[Math.round(b.x),Math.round(b.y),Math.round(b.w),Math.round(b.h)]});}); seen+=D.length; pb.push({t:t,b:D.map(function(d){return d.b;})}); if(HB.length<4000)D.forEach(function(d){HB.push(d.b);}); if(i===FPS*2||i===FPS*20)mh=VC.heightAt(HB,C);
    var K=tk.step(t,D);
    K.forEach(function(q,j){ var age=t-q.t[0],a=th[q.id]=th[q.id]||[],lim=[.4,4,12]; if(a.length<3&&age>=lim[a.length]){var b=D[j].b,h=b[3]*1.15,w=h*.55; tcx.fillStyle='#000';tcx.fillRect(0,0,110,200);tcx.drawImage(vid,b[0]+b[2]/2-w/2,b[1]-b[3]*.08,w,h,0,0,110,200);a.push(tcv.toDataURL('image/jpeg',.8));} });
    if(i%5===0){ px.drawImage(vid,0,0,pv.width,pv.height);px.lineWidth=2; D.forEach(function(d){px.strokeStyle='rgb('+d.c.slice(0,3).map(Math.round).join()+')';px.strokeRect(d.b[0]*k,d.b[1]*k,d.b[2]*k,d.b[3]*k);});
      var f=(i+1)/n,el=(performance.now()-t0)/1000; $('#vuBar').style.width=f*100+'%'; $('#vuSt').innerHTML='الدقيقة <b class="num">'+mm(t)+'</b> من <span class="num">'+mm(C.z)+'</span> · في الملعب الآن: '+cnt(D.length,'لاعب')+(i>15?' · الباقي نحو '+cnt(Math.max(1,Math.ceil(el/f*(1-f)/60)),'دقيقة'):''); }
  }
  flush(); if(moved>=2)ball=ball.filter(function(p){return p[0]<movedAt-5;});
  if(moved>=2) tk.done.concat(tk.act).forEach(function(q){var c=q.t.findIndex(function(t){return t>=movedAt-5;}); if(c>=0)['t','x','y','b'].forEach(function(f){q[f].length=c;});});
  var raw=tk.finish(); raw.forEach(function(q){q.th=th[q.id]||[];}); var ci=st.clips.length;
  var out=VC.stitch(raw).filter(function(q){return VC.dur(q)>=.8;}).map(function(q){var o=ci*1e5; return {id:'c'+ci+'_'+q.id,ci:ci,t:q.t.map(function(t){return Math.round((t+o)*100)/100;}),x:q.x.map(r2),y:q.y.map(r2),b:q.b,c:q.c.map(Math.round),th:q.th.length>3?[q.th[0],q.th[q.th.length>>1],q.th[q.th.length-1]]:q.th};});
  st.busy=false; if(wake){try{wake.release();}catch(e){}wake=null;}
  if(!out.length){corners();fail(moved>=2?'الكاميرا تحركت من بداية المقطع. حدّد دقيقة بداية بعدها.':'لم يُرصد أي لاعب. تأكد من زوايا الملعب ومن وضوح الفيديو.');return;}
  st.clips.push({name:C.name,size:C.size,pts:C.pts,mid:C.mid,L:C.L,W:C.W,vw:C.vw,vh:C.vh,a:C.a,z:C.z,H:C.H,ball:ball.map(function(p){return [r2(p[0]),Math.round(p[1]),Math.round(p[2])];})}); st.urls[ci]=st.file.url; st.cur=ci; st.tr=st.tr.concat(out); await keep(); if(me!==run)return; naming();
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
function plist(k){ var s=ses(),ids=participants(s).filter(function(i){return P(i);}),h='',by=function(a,b){return mins(a)-mins(b);};
  ['A','B'].forEach(function(t){var L=ids.filter(function(i){var m=teamOf(s,i);return m&&m.t===t;}).sort(by); if(L.length)h+='<div class="vu-tm">'+esc(s.teams[t].name)+'</div><div class="vu-pl">'+L.map(function(i){return pbtn(i,k);}).join('')+'</div>';});
  var R=ids.filter(function(i){return !teamOf(s,i);}).sort(by); if(R.length)h+='<div class="vu-tm">بدون فريق</div><div class="vu-pl">'+R.map(function(i){return pbtn(i,k);}).join('')+'</div>'; return h; }
function naming(){
  var k=VC.nextAsk(st.tr,st.nm,st.skip),bk=!k,ids=participants(ses()).filter(function(i){return P(i);}),ok=ids.filter(function(i){return mins(i)>=VID_MIN;}).length; if(bk)k=ballAsk(); vid.pause();
  var hi=-1,hl=0; st.clips.forEach(function(C,i){ if(hi>=0||C.szOk||!C.H)return; var L=VC.sizeHint(st.tr.filter(function(q){return q.ci===i;}),C); if(L){hi=i;hl=L;} });
  frame('من هذا اللاعب؟',(hi<0?'':'<div class="card vu-c" id="vuSz"><h2>تأكد من طول الملعب</h2><p>كتبت <b class="num">'+st.clips[hi].L+'</b> مترًا'+(st.clips.length>1?' في المقطع '+(hi+1):'')+'. وأطوال اللاعبين في الصورة تدل على نحو <b class="num">'+hl+'</b> مترًا. الطول الخاطئ يفسد المسافات ولقطات الكرة.</p><div class="vu-b"><button class="btn" id="vuSzY">اجعله '+hl+' مترًا</button><button class="btn gray" id="vuSzN">طولي صحيح</button></div></div>')+'<div class="card vu-c"><p id="vuProg"><b>'+ok+' من '+ids.length+'</b> لاعبين اكتملت لهم '+VID_MIN+' دقائق. يكفي هذا القدر لكل لاعب، ولا يلزم أن تسمّي كل المقاطع.</p>'+
    (k?(bk?'<p id="vuBk" style="margin-top:8px"><b>هذا اللاعب له لقطة بالكرة.</b> سمِّه حتى تُحسب له.</p>':'')+'<div class="vu-th" id="vuTh">'+k.th.map(function(u){return '<img src="'+u+'" alt="">';}).join('')+'</div><p style="text-align:center">ظهر '+Math.round(VC.dur(k))+' ثانية، من الدقيقة '+mm(k.t[0]-k.ci*1e5)+(st.clips.length>1?' في المقطع '+(k.ci+1):'')+'</p>'+plist(k)+
      '<div class="vu-b"><button class="btn gray" id="vuNo">لا أعرف، أو ليس لاعبًا</button><button class="btn gray" id="vuUndo"'+(st.hist.length?'':' disabled')+'>تراجع</button></div>':'<p>انتهت المقاطع التي تستحق التسمية.</p>')+'</div>'+
    '<div class="vu-b"><button class="btn tinted" id="vuEv"'+(st.urls.some(Boolean)?'':' disabled')+'>'+(st.clips.some(function(c){return c.ball;})?'راجع لقطات الكرة':'سجّل لقطات اللاعبين')+'</button><button class="btn tinted" id="vuMore">أضف مقطعًا آخر</button><button class="btn" id="vuRes">اعرض النتيجة</button></div>');
  var sc=ov.scrollTop, setn=function(v){ if(v)st.nm[k.id]=v; else st.skip[k.id]=1; st.hist.push(k.id); keep(); naming(); };
  ov.querySelectorAll('.vu-pl button').forEach(function(b){b.onclick=function(){setn(b.dataset.p);};});
  if(k){$('#vuNo').onclick=function(){setn(null);}; $('#vuUndo').onclick=function(){var i=st.hist.pop();delete st.nm[i];delete st.skip[i];keep();naming();};}
  if(hi>=0){ var hd=function(){st.clips[hi].szOk=1;keep();naming();}; $('#vuSzN').onclick=hd; $('#vuSzY').onclick=function(){VC.resize(st.tr.filter(function(q){return q.ci===hi;}),st.clips[hi],hl);hd();toast('عدّلنا الطول والمسافات');}; }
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
    openModal(mh('من هذا اللاعب؟')+'<div id="vuWho">'+plist(best.k)+'</div>'); document.querySelectorAll('#vuWho button').forEach(function(b){b.onclick=function(){st.nm[best.k.id]=b.dataset.p;st.hist.push(best.k.id);keep();draw();pickEv(b.dataset.p);};}); };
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
return {open:open,close:close,_:function(){return st;},gpu:function(){return gpu;},naming:naming,events:events,auto:autoEv,results:results};
})();
