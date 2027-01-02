
/* ===== الفتح الفوري: آخر بيانات محفوظة في الجوال تظهر قبل رد الشبكة، ثم تُستبدل بالجديدة — «تمريني» فقط =====
   SNAP=true: المعروض محفوظ وقديم. للقراءة فقط: لا يُكتب شيء ولا تُفتح نماذج حتى تصل البيانات كلها (snapLive).
   المحفوظ في قاعدة مستقلة saff_snap (مفتاحها ROOT، نسخة لكل مجموعة ورياضة) بدون pins ولا phones ولا أي بصمة.
   علامة الصلاحية في localStorage: حذفها يبطل المحفوظ فورًا حتى لو لم يكتمل حذفه من القاعدة. الحفظ يحتاج قواعد الحماية (SEC.on).
   للإيقاف كليًا: SNAP_ON=false، فيرجع الفتح كما كان وينحذف المحفوظ. وأي خطأ أثناء العرض القديم يوقفه وحده في هذا الجوال (snapTrip). */
var SNAP_ON=true, SNAP_V=1; // SNAP_V: ارفعه إذا تغيّر شكل المحفوظ. وزيادة قسم في CKEYS تبطل القديم وحدها
var SNAP=false, SN={run:0,gen:0,n:0,t:0,at:0,wait:4000}, SN_AGE=14*864e5, SN_OFF=2*864e5, SN_LS='saff_sp_snap_', SN_BAD='saff_sp_snapoff', SN_RUN='saff_sp_snaprun';
function snapSig(){ return SNAP_V+'|'+CKEYS.join(); }
function snapOff(){ if(!SNAP_ON)return true; var a=(secLs(SN_BAD)||'').split('|'); return !!a[1]&&a[0]===BUILD&&Math.abs(Date.now()-a[1])<7*864e5; }
// خطأ أثناء العرض القديم: نرجع للفتح المعتاد في هذا الجوال أسبوعًا، أو حتى النسخة التالية من التطبيق
function snapTrip(e){ console.error('snap off',e); if(SNAP)snapHide(1); secLs(SN_BAD,BUILD+'|'+Date.now()); secLs(SN_RUN,null); snapDrop(true); }
function snapLs(root){ return SN_LS+root.split('/').slice(1,3).join('_'); }
function snapTok(root){ var a=(secLs(snapLs(root))||'').split('|'); var d=Date.now()-a[1]; return a[1]&&d<SN_AGE&&d>-3e5?{id:a[0],at:+a[1]}:null; }
function snapMine(gid){ return !!(secLs('saff_sp_join_'+gid)||secLs('saff_sp_ch_'+gid)||secLs('saff_sp_coach_'+gid)==='1'); }
function snapCan(){ return !snapOff()&&!!GID&&GID!=='local'&&!SBX&&!('local' in QS)&&!!window.indexedDB; }
function snapDb(rw,fn){ // fn(مخزن) وترجع طلبًا. أي عطل (غير مدعومة، تالفة، ممتلئة) = null، ويكمل التطبيق كالمعتاد
  return new Promise(function(res){ try{ var q=indexedDB.open('saff_snap',1);
    q.onupgradeneeded=function(){q.result.createObjectStore('s');}; q.onerror=function(){res(null);};
    q.onsuccess=function(){ var d=q.result, r; try{ var tx=d.transaction('s',rw?'readwrite':'readonly'); r=fn(tx.objectStore('s'));
      tx.oncomplete=function(){d.close();res(r?r.result===undefined?null:r.result:null);}; tx.onabort=tx.onerror=function(){d.close();res(null);}; }catch(e){d.close();res(null);} };
  }catch(e){res(null);} });
}
/* ---------- الحفظ ---------- */
function snapSave(){ if(!snapCan()||!SEC.on||SN.t)return; SN.t=setTimeout(function(){ SN.t=0; (window.requestIdleCallback||setTimeout)(snapPut); },SN.n?15000:2000); }
function snapPut(){
  if(!ready||SNAP||!SEC.on||!snapCan()||!snapMine(GID)||CKEYS.some(function(k){return !(k in RAWC);}))return;
  var gen=SN.gen, root=ROOT, id=uid(''), o={players:{}}, j;
  CKEYS.forEach(function(k){ if(k!=='pins'&&k!=='players')o[k]=RAWC[k]; }); // لا بصمات ولا أرقام، والصور في قاعدتها
  // ولا تاريخ ميلاد ولا نوع إصابة ولا ملاحظات الإدارة: ترجع مع البيانات الجديدة
  o.inj={}; Object.keys(RAWC.inj||{}).forEach(function(i){ var x=RAWC.inj[i]; if(x)o.inj[i]={back:x.back,days:x.days}; });
  o.sessions={}; Object.keys(RAWC.sessions||{}).forEach(function(i){ var x=RAWC.sessions[i]; if(x&&x.notes){ x=Object.assign({},x); delete x.notes; } o.sessions[i]=x; });
  Object.keys(RAWC.players||{}).forEach(function(i){ var p=Object.assign({},RAWC.players[i]); ['photo','pin','tel','phone','bday'].forEach(function(k){delete p[k];}); o.players[i]=p; });
  try{ j=JSON.stringify(o); }catch(e){ return; }
  SN.n++;
  snapDb(true,function(o){ return o.put({i:id,k:snapSig(),n:GROUP.name,d:j},root); }).then(function(k){
    if(k===null)return; if(gen!==SN.gen){ snapDb(true,function(o){return o.delete(root);}); return; } // انحذفت الصلاحية أثناء الحفظ
    secLs(snapLs(root),id+'|'+Date.now()); });
}
document.addEventListener('visibilitychange',function(){ if(document.hidden&&SN.t){ clearTimeout(SN.t); SN.t=0; snapPut(); } });
// يحذف المحفوظ لهذه المجموعة (all: لكل المجموعات)
function snapDrop(all){
  SN.gen++; clearTimeout(SN.t); SN.t=0; SN.n=0;
  try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf(all?SN_LS:SN_LS+GID+'_')===0)localStorage.removeItem(k); }); }catch(e){}
  snapPrune();
}
function snapPrune(){ // كل نسخة بلا علامة صالحة أو بلا صلاحية دخول تُحذف
  if(window.indexedDB)snapDb(true,function(o){ var q=o.openKeyCursor(); q.onsuccess=function(){ var c=q.result; if(!c)return; var r=String(c.key); if(snapOff()||!snapTok(r)||!snapMine(r.split('/')[1]))o.delete(c.key); c.continue(); }; });
}
// الدخول مرفوض أو انتهى: لا يبقى شيء من بيانات المجموعة في الجوال ولا الذاكرة ولا الصفحة
function snapWipe(keep){ snapDrop(); if(SNAP||!snapOff())snapHide(keep===1); }
function snapHide(keep){ // keep: الصلاحية باقية، فما وصل من الأقسام الجديدة يبقى، وإلا انتظر الفتح قسمًا لن يصل مرة ثانية
  SNAP=false; ready=false; S=normalize({}); PHONES=null; if(!keep){ RAWC={}; PH={}; SM={}; PHF={}; SN.ph=null; }
  closeModal(); closeConfirm(); snapHint();
  document.querySelectorAll('.page,#modal,#modal2,#modal3,#sbOv').forEach(function(e){e.innerHTML='';}); document.querySelectorAll('#sbOv,#ov3').forEach(function(e){e.classList.remove('show');}); document.querySelectorAll('#tourOv,#qp').forEach(function(e){e.remove();});
  if(!document.getElementById('grpOv'))document.getElementById('loading').style.display='';
}
/* ---------- العرض ---------- */
function snapBoot(no){ // no: ماذا نفعل إذا لا يوجد محفوظ
  var k=snapCan()&&snapMine(GID)&&snapTok(ROOT), gen=SN.gen, old=+secLs(SN_RUN); no=no||function(){}; if(!k){ no(); return; }
  // علامة رسمة بدأت ولم تكتمل: الصفحة علّقت أو انهارت. (حديثة = نافذة ثانية ترسم الآن: نفتح بالطريقة المعتادة هذه المرة)
  if(old){ if(Math.abs(Date.now()-old)>1e4)snapTrip('unfinished'); no(); return; }
  if((navigator.onLine===false||typeof firebase==='undefined')&&Date.now()-k.at>SN_OFF){ no(); return; } // بلا اتصال لا نقدر نتأكد من الصلاحية: يومان فقط
  if(!snapGate()){ no(); return; }
  var t0=Date.now(); snapDb(false,function(o){return o.get(ROOT);}).then(function(v){ var slow=Date.now()-t0>400; // ذاكرة الجوال بطيئة الآن: الصور تنتظر الدخول، فلا تؤخّره
    if(ready||gen!==SN.gen)return; var raw=null;
    if(v&&v.i===k.id&&v.k===snapSig())try{ raw=JSON.parse(v.d); }catch(e){}
    if(!raw||!raw.players){ snapDrop(); no(); return; }
    SN.raw=raw; mode='cloud'; SNAP=SN.ro=true; SN.at=k.at; if(typeof firebase==='undefined')SN.fail=1; // قبل الرسم: لا شيء يُحفظ في وضع «هذا الجهاز»
    secLs(SN_RUN,String(Date.now()));
    try{ S=normalize(raw); ready=true; if(!GROUP.name){GROUP.name=v.n||'';applyGroupName();} render(); }catch(e){ snapTrip(e); no(); return; }
    secLs(SN_RUN,null);
    SN.sc=SESS_CUR; snapHint(); setTimeout(function(){SN.slow=1;snapHint();},12000); setTimeout(snapStale,30000);
    (slow?new Promise(function(r){ setTimeout(r,4000); if(typeof firebase!=='undefined')try{ firebase.auth().onAuthStateChanged(function(u){ if(u)r(); }); }catch(e){} }):Promise.resolve()).then(function(){ phLoadAll().then(function(){ // الصور بعد الرسمة الأولى
      var n=0; if(!SNAP)return; playersArr().forEach(function(p){ if(p.pv&&PH[p.id]&&PH[p.id].v===p.pv){p.photo=PH[p.id].url;n++;} else if(smallSrc(p))n++; }); if(n)render(); }); });
  });
}
// محفوظ قديم ولم تتأكد الصلاحية: ينشال من الشاشة (ويبقى محفوظًا للفتح التالي مع اتصال)
function snapStale(){ if(!SNAP||Date.now()-Math.max(SN.at,SN.ok||0)<SN_OFF)return; snapHide(1); SN.hid=1; _snErr('تعذّر الاتصال. تأكد من الإنترنت ثم حدّث الصفحة.'); }
// سؤال صغير لقاعدة البيانات فور الدخول، قبل خطوات الفتح الأخرى: هل ما زال لهذا الجوال حق؟ إذا رفضت ينشال المحفوظ فورًا
function snapCheck(){
  if(typeof firebase==='undefined'||!db||!snapCan()||!snapMine(GID)||!snapTok(ROOT))return;
  var once=0; firebase.auth().onAuthStateChanged(function(u){ if(!u||once++)return;
    secCan(ROOT+'/settings').then(function(ok){ if(ok)SN.ok=Date.now(); else if(SNAP||!ready)snapWipe(); },function(){}); });
}
// وصلت الأقسام كلها: نهاية العرض القديم. ترجع false إذا انحذفت البيانات بعد رفض الدخول
function snapLive(){
  if(CKEYS.some(function(k){return !(k in RAWC);}))return false;
  SN.ro=false; SN.hid=0;
  if(SNAP){ SNAP=false; snapHint(); if(SESS_CUR===SN.sc)SESS_CUR='';
    // نافذة بُنيت من بيانات قديمة ولا تتحدّث وحدها: نقفلها. قائمة المجموعة والمظهر لا تعتمدان على البيانات
    if(document.getElementById('ov').classList.contains('show')&&!modalRefresh&&!document.querySelector('#modal #grpTitle,#modal [onclick^="setTheme"]'))closeModal(); }
  if(SN.out){ SN.out=0; setTimeout(coachLogout,0); }
  snapSave(); return true;
}
function snapAge(){ var d=new Date(SN.at); return fmtD(d)===today()?'اليوم':fmtD(d)===fmtD(new Date(Date.now()-864e5))?'أمس':d.getDate()+'/'+(d.getMonth()+1); }
function snapHint(){
  var e=document.getElementById('snHint'), p=document.getElementById('grpName'); document.body.classList.toggle('snro',SNAP); if(!SNAP){ if(e)e.remove(); p.parentNode.classList.remove('stale'); return; }
  if(!e){ e=document.createElement('small'); e.id='snHint'; e.setAttribute('role','status'); p.parentNode.appendChild(e); p.parentNode.classList.add('stale'); }
  var m=navigator.onLine===false?'غير متصل':SN.fail?'تعذّر الاتصال':SN.slow?'الاتصال بطيء':''; e.textContent=m?m+' · محفوظ '+snapAge():'يتم التحديث…';
}
/* ---------- المنع أثناء العرض القديم ----------
   البوابة الوحيدة: كل كتابة في التطبيق، من أي ملف، تمر على دوال Reference في مكتبة Firebase. من ظهور المحفوظ حتى وصول
   البيانات الجديدة (SN.ro) ترفض كل شيء، إلا إثبات كلمة السر أثناء الفتح (SN_OPEN). بدون البوابة لا يظهر المحفوظ.
   وما بعدها من أقفال: للرسالة الواضحة، ولمنع بدء شيء الآن يكتب لاحقًا من بيانات قديمة. */
var SN_OPS=['set','update','remove','push','transaction','setWithPriority','setPriority','onDisconnect'];
var SN_OPEN=/^(tm_try\/[^\/]+\/[^\/]+|tm_members\/[^\/]+\/[^\/]+\/[jc]|tm_secrets\/[^\/]+\/[cj]h|tm_groups\/[^\/]+\/(lk|ch|jh)|tm_admin\/dev\/[^\/]+)$/;
function snapPath(r){ for(var p=[];r;r=r.parent)if(r.key!=null)p.unshift(r.key); return p.join('/'); }
function snapGate(){
  if(typeof firebase==='undefined')return true; // بلا مكتبة لا توجد كتابة أصلًا
  var R; try{ R=firebase.database.Reference.prototype; }catch(e){ return false; }
  if(R.snGate)return true; if(SN_OPS.some(function(k){return typeof R[k]!=='function';}))return false;
  SN_OPS.forEach(function(k){ var o=R[k]; R[k]=function(){
    if(!SN.ro||(k==='set'&&SN_OPEN.test(snapPath(this))))return o.apply(this,arguments);
    snapNo(); return Promise.reject({code:'SNAP',message:k+' '+snapPath(this)}); }; });
  return R.snGate=true;
}
window.addEventListener('error',function(e){ if(SNAP&&e.error)snapTrip(e.error); });
document.addEventListener('focusin',function(e){ if(SNAP&&e.target.matches(SN_FLD)){ e.target.blur(); snapNo(); } }); // خانة تُكتب الآن وتُحفظ بعد وصول البيانات
var SN_FLD=['.page','#modal','#modal2'].map(function(b){return ['input:not([type=search]):not(#pSearch)','textarea','select'].map(function(f){return b+' '+f;}).join();}).join();
// نافذة ثانية لنفس المجموعة خرجت أو رُفضت: نتبعها
window.addEventListener('storage',function(e){ if(e.newValue||(e.key&&e.key!==snapLs(ROOT))||!snapCan())return; SN.gen++; clearTimeout(SN.t); SN.t=0; if(SNAP)snapWipe(1); });
function snapNo(){ // رسالة واحدة، ولا تغطيها رسالة «تم» التي بعدها في نفس الضغطة
  if(!SN.mute){ SN.mute=1; _snToast(navigator.onLine===false||SN.fail||SN.slow?'⚠️ الاتصال غير متاح. يمكنك العرض فقط':'⚠️ لحظة، البيانات تتحدّث. حاول بعد ثوانٍ'); setTimeout(function(){SN.mute=0;},0); }
}
var _snToast=toast; toast=function(m){ if(!SN.mute)_snToast(m); };
function snapLock(fn){ return function(){ if(SNAP){ snapNo(); return; } return fn.apply(this,arguments); }; }
function snapSkip(fn){ return function(){ if(!SNAP)return fn.apply(this,arguments); }; }
// كتابة المستخدم، وكل ما يبدأ الآن ويكتب أو يُرسل لاحقًا من بيانات قديمة
put=snapLock(put); putVote=snapLock(putVote); putMany=snapLock(putMany); sbxWrite=snapLock(sbxWrite); askConfirm=snapLock(askConfirm);
selfCheckin=snapLock(selfCheckin); editMyPhoto=snapLock(editMyPhoto); saveMyPhoto=snapLock(saveMyPhoto); vidOpen=snapLock(vidOpen); grpDelForm=snapLock(grpDelForm);
openShare=snapLock(openShare); openInvite=snapLock(openInvite); openWaMsg=snapLock(openWaMsg);
// الكتابة التلقائية: تنتظر بصمت
settleVotes=snapSkip(settleVotes); migratePositions=snapSkip(migratePositions); potmFreeze=snapSkip(potmFreeze); loadPhones=snapSkip(loadPhones);
var _snMgr=mgrState; mgrState=function(){ return SNAP?'wait':_snMgr(); };
var _snMe=myId; myId=function(){ if(!SNAP)return _snMe(); var v=lsGet('saff_sp_me'); return v&&P(v)&&lsGet('saff_sp_meh')?v:null; }; // للعرض فقط، فالبصمات لا تُحفظ
var _snStf=stfPhoto; stfPhoto=function(x){ return SNAP&&!(x.pid&&P(x.pid))?(PH[x.id]&&PH[x.id].v===x.pv?PH[x.id].url:''):_snStf(x); };
var _snModal=openModal; openModal=function(h){
  if(!SNAP||!/<(select|textarea|input(?![^>]*type="search"))/.test(h))return _snModal(h);
  // نموذج: لا يُعرض. يُبنى لحظة حتى يكمل الكود الذي فتحه، ثم يرجع ما كان قبله
  var m=document.getElementById('modal'), old=m.innerHTML, rf=modalRefresh; setModal(h); snapNo(); setTimeout(function(){ setModal(document.getElementById('ov').classList.contains('show')?old:''); modalRefresh=rf; },0);
};
/* ---------- الدخول والخروج ---------- */
var _snPh=phLoadAll; phLoadAll=function(){ return SN.ph||(SN.ph=_snPh()); }; // مرة واحدة، لا مرتين
var _snGrp=grpBoot; grpBoot=function(){ snapBoot(); _snGrp(); snapCheck(); setTimeout(snapPrune,5000); };
var _snCloud=startCloud; startCloud=function(){ SN.cloud=1; SN.ok=Date.now(); SN.fail=0; snapHint(); _snCloud(); };
var _snLocal=startLocal; startLocal=function(){ if(SNAP){ snapFail(); return; } if(typeof firebase==='undefined'&&snapCan())snapBoot(_snLocal); else _snLocal(); }; // بدون إنترنت ومكتبة Firebase لم تُحمّل
var _snErr=showErr; showErr=function(h){ if(SNAP)snapFail(); else _snErr(h); };
function snapFail(){ SN.fail=1; snapHint(); clearTimeout(SN.rt); SN.rt=setTimeout(function(){snapRetry();},SN.wait=Math.min(60000,SN.wait*2)); }
function snapRetry(ev){ // ev: رجع الاتصال أو رجع المستخدم للتطبيق. إعادة تحميل الصفحة معها فقط، لا بالمؤقت
  if(!document.hidden)snapStale();
  if(!(SNAP||SN.hid)||!SN.fail||document.hidden)return;
  if(typeof firebase==='undefined'||SN.cloud){ if(ev&&navigator.onLine!==false)location.reload(); return; } clearTimeout(SN.rt); SN.fail=0; snapHint(); _snGrp(); }
['online','offline'].forEach(function(k){ window.addEventListener(k,function(e){ if(SNAP||SN.hid){ snapHint(); snapRetry(e); } }); });
document.addEventListener('visibilitychange',snapRetry);
var _snSec=secInit; secInit=function(){ return _snSec().then(function(){ if(SNAP&&!SEC.on)snapWipe(); }); }; // قواعد الحماية غير منشورة: لا نعرض محفوظًا
var _snJoin=grpJoinForm; grpJoinForm=function(m){ snapWipe(); _snJoin(m); };
var _snList=showGroups; showGroups=function(m){ SN.ro=false; if(GID)snapWipe(); else setTimeout(snapPrune,0); _snList(m); };
var _snSwitch=grpSwitch; grpSwitch=function(){ snapWipe(); _snSwitch(); };
var _snAdm=admLogout; admLogout=function(){ snapDrop(true); _snAdm(); };
var _snOut=coachLogout; coachLogout=function(){ if(SNAP){ SN.out=1; snapWipe(1); }else snapDrop(); _snOut(); }; // قبل اكتمال التحديث: تنشال الصلاحية من قاعدة البيانات عند الاتصال
// رُفض الاستماع: أول مرة قد تكون صلاحية الدخول انتهت فقط (startCloud يجددها). إذا تكرر نسأل قاعدة البيانات، فإن أكدت الرفض نمسح كل شيء ونبدأ من شاشة الدخول
function snapErr(e,n){
  if(!snapCan()||!SEC.on||!secDenied(e))return;
  snapDrop(); if(n<1||SN.re)return; SN.re=1;
  secCan(ROOT+'/settings').then(function(ok){ SN.re=0; if(ok)return; SN.run++; snapWipe(); _snGrp(); },function(){SN.re=0;}); // run: الاستماع القديم لا يرجع بعد الدخول من جديد
}
(function(){var st=document.createElement('style');st.textContent='body.snro '+SN_FLD.split(',').join(',body.snro ')+'{pointer-events:none}body .nav .org.stale{line-height:1.25;padding:2px;margin:0;background:none}.org.stale #grpName{display:block;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(90deg,var(--label),var(--tint));-webkit-background-clip:text;background-clip:text}#snHint{display:block;font-size:12px;font-weight:600;line-height:1.35;color:var(--label2);-webkit-text-fill-color:var(--label2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}';document.head.appendChild(st);})();
