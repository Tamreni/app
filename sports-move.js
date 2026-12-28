/* ===== نقل التطبيقين القديمين («نخبة السبت» و«تمرين ساف») إلى مجموعتين في «تمريني» =====
   لمدير التطبيق فقط، من أسفل قائمة المجموعات. التطبيق القديم يُقرأ ولا يُكتب فيه أبداً.
   اسم المجموعة يُكتب آخر شيء، بعد مطابقة كل الأقسام: لو انقطع النقل ما تظهر مجموعة ناقصة، وإعادة الضغط تكمل من حيث وقف.
   رمزا المجموعتين ثابتان (OLD_APPS في build-sports.py) لأن خصائص كل تطبيق قديم تُعرف منهما. */
var MV_SECS=['players','sessions','weeks','settings','potm','crowd','pins','inj','phones'], MV_ON=false; // بدون push وpushLog وsandbox
function mvCanon(v){ return JSON.stringify(v===undefined?null:v,function(k,x){ if(!x||typeof x!=='object'||Array.isArray(x))return x; var o={}; Object.keys(x).sort().forEach(function(y){o[y]=x[y];}); return o; }); }
function mvWait(p){ return Promise.race([p,new Promise(function(a,bad){setTimeout(function(){bad(Error('timeout'));},60000);})]); }
function mvGet(path){ return mvWait(db.ref(path).once('value')).then(function(s){return s.val();}); }
function mvListH(){ // المنقول لا يظهر هنا، لأن مجموعته صارت في القائمة
  var left=isAdmin()?Object.keys(OLD_APPS).filter(function(g){return !(window._grpList||[]).some(function(x){return x.id===g;});}):[];
  return !left.length?'':'<div class="gh sm-gh"><h2>نقل التطبيقات القديمة</h2></div><div class="card">'+left.map(function(g){return '<div class="cell tap" id="mv_'+g+'" onclick="mvForm(\''+g+'\')"><div class="body"><div class="t">نقل «'+OLD_APPS[g].name+'»</div><div class="s">يصير مجموعة هنا بكل بياناته</div></div><span class="v" style="color:var(--label3)">‹</span></div>';}).join('')+'</div>';
}
function mvForm(gid){
  var A=OLD_APPS[gid], o=grpOv();
  o.innerHTML='<div class="wrap"><h1 style="text-align:center;margin:6px 0 4px;font-size:26px" id="mvTitle">نقل «'+A.name+'»</h1>'+
    '<p class="foot" style="text-align:center;margin:0 0 8px">يُنسخ اللاعبون وصورهم والتمارين والنتائج والتصويت. ويبقى التطبيق القديم كما هو.</p>'+
    '<span class="lbl">كلمة سر دخول اللاعبين (4 أحرف أو أكثر)</span><input class="field" id="mj" maxlength="20" dir="ltr" autocomplete="off" placeholder="مثال: 1234">'+
    '<span class="lbl">كلمة سر مجلس الإدارة (6 أرقام أو أكثر)</span><input class="field num" id="mc" type="tel" inputmode="numeric" maxlength="12" dir="ltr" autocomplete="off" placeholder="مثال: 246810"><div class="foot">اختر كلمة جديدة، ولا تعطها للاعبين.</div>'+
    '<div class="notice banner show" id="gErr" style="display:none;margin-top:10px"></div>'+
    '<div class="foot" id="mvSt" style="text-align:center;font-weight:700;margin-top:14px"></div>'+
    '<button class="btn block" id="mvGo" style="margin-top:10px" onclick="mvStart(\''+gid+'\')">ابدأ النقل</button>'+
    '<button class="btn gray block" id="mvBack" style="margin-top:10px" onclick="showGroups()">رجوع</button></div>';
  o.scrollTop=0;
}
function mvStart(gid){
  var j=(document.getElementById('mj').value||'').trim(), c=(document.getElementById('mc').value||'').trim(), A=OLD_APPS[gid], go=document.getElementById('mvGo'), back=document.getElementById('mvBack');
  if(MV_ON)return;
  if(j.length<4){grpErr('كلمة سر دخول اللاعبين 4 أحرف أو أكثر.');return;}
  if(!/^\d{6,12}$/.test(c)){grpErr('كلمة سر مجلس الإدارة 6 أرقام أو أكثر.');return;}
  if(c===j){grpErr('اختر كلمتين مختلفتين.');return;}
  document.getElementById('gErr').style.display='none'; MV_ON=true; go.disabled=back.disabled=true; go.textContent='جارِ النقل…';
  mvRun(gid,j,c,function(t){var e=document.getElementById('mvSt'); if(e)e.textContent=t;}).then(function(n){ MV_ON=false; mvDone(gid,j,n); },function(e){
    MV_ON=false; console.error(e); go.disabled=back.disabled=false; go.textContent='حاول من جديد'; document.getElementById('mvSt').textContent='';
    grpErr(e&&e.mv?e.mv:secDenied(e)?'قاعدة البيانات رفضت النقل. ادخل صفحة «مدير التطبيق» من جديد ثم حاول.':'انقطع النقل. تأكد من الإنترنت واضغط «حاول من جديد»، وسيكمل من حيث وقف.');
  });
}
function mvStop(m){ var e=Error(m); e.mv=m; throw e; }
function mvRun(gid,j,c,say){
  var A=OLD_APPS[gid], to='tm/'+gid+'/football/', got={};
  // ينسخ قسماً ثم يقرؤه من جديد ويطابقه. المطابق من قبل لا يُنسخ مرة ثانية
  var sync=function(path,fix){ return Promise.all([mvGet(A.root+'/'+path),mvGet(to+path)]).then(function(r){
    var v=fix?fix(r[0]):r[0], w=mvCanon(v); if(mvCanon(r[1])===w)return v;
    return mvWait(db.ref(to+path).set(v)).then(function(){return mvGet(to+path);}).then(function(x){ if(mvCanon(x)!==w)mvStop('قسم من البيانات لم يُنسخ كاملًا. لم تُنشأ المجموعة، فحاول من جديد.'); return v; }); }); };
  // ما كان ثابتاً داخل التطبيق القديم نفسه يصير من إعدادات المجموعة
  var fixSet=function(v){ v=Object.assign({},v||{}); if(!v.field)v.field=A.field; if(A.late&&!v.late)v.late=Object.assign({on:true},A.late); return v; };
  var secs=function(t){ return MV_SECS.reduce(function(p,k,i){ return p.then(function(){ say(t+' ('+(i+1)+' من '+MV_SECS.length+')'); return sync(k,k==='settings'?fixSet:null); }).then(function(v){ got[k]=v||{}; }); },Promise.resolve()); };
  var pics=0;
  return mvWait(admCheck()).then(function(ok){ if(!ok)mvStop('هذا الجهاز ليس مدير التطبيق الآن. ادخل من «مدير التطبيق» أسفل قائمة المجموعات.'); return mvGet('tm_groups/'+gid); })
  .then(function(g){ if(g)mvStop('هذه المجموعة منقولة من قبل، وتجدها في قائمة المجموعات.'); return mvGet(A.root+'/players'); })
  .then(function(p){ if(!p||!Object.keys(p).length)mvStop('لم أجد لاعبين في التطبيق القديم، فلم يُنقل شيء.'); return secs('نسخ البيانات'); })
  .then(function(){ var ids=Object.keys(got.players); return ids.reduce(function(p,id,i){ return p.then(function(){ say('نسخ الصور ('+(i+1)+' من '+ids.length+')'); return sync('photos/'+id); }).then(function(v){ if(v)pics++; }); },Promise.resolve()); })
  .then(function(){ return secs('مراجعة أخيرة'); }) // لو تغيّر شيء في التطبيق القديم أثناء النقل
  .then(function(){ var ch=grpHash(gid,c), jh=grpHash(gid,'join|'+j), m={}; m['tm_groups/'+gid]={name:A.name,created:Date.now(),lk:true}; m['tm_secrets/'+gid+'/ch']=ch; m['tm_secrets/'+gid+'/jh']=jh;
    return mvWait(db.ref().update(m)).then(function(){ secLs('saff_sp_coach_'+gid,'1'); secLs('saff_sp_ch_'+gid,ch); secLs('saff_sp_join_'+gid,jh); secLs('saff_sp_group',gid); }); })
  .then(function(){ return {players:Object.keys(got.players).length,photos:pics,sessions:Object.keys(got.sessions).length}; });
}
function mvDone(gid,j,n){
  var A=OLD_APPS[gid], o=grpOv(), row=function(t,v){return '<div class="cell"><div class="body"><div class="t">'+t+'</div></div><b class="num">'+v+'</b></div>';};
  o.innerHTML='<div class="wrap"><div style="text-align:center;font-size:48px">✅</div><h1 style="text-align:center;margin:6px 0 14px;font-size:26px" id="mvOk">تم نقل «'+A.name+'»</h1>'+
    '<div class="card">'+row('اللاعبون',n.players)+row('الصور',n.photos)+row('التمارين',n.sessions)+'</div>'+
    '<div class="foot" style="margin-top:12px;line-height:1.7">طابقنا البيانات بعد النسخ. من الآن سجّل التمارين هنا فقط، لأن ما تضيفه في التطبيق القديم لن ينتقل. كلمة سر كل لاعب الخاصة به بقيت كما هي.</div>'+
    '<button class="btn block" id="mvShare" style="margin-top:18px">أرسل الرابط للاعبين</button><button class="btn gray block" id="mvEnter" style="margin-top:10px" onclick="grpGo(\''+gid+'\')">ادخل المجموعة</button></div>';
  document.getElementById('mvShare').onclick=function(){grpSharePage(gid,A.name,j);}; o.scrollTop=0;
}
