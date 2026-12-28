/* ===== «مدير التطبيق»: صلاحية صاحب التطبيق على كل المجموعات =====
   tm_admin/h = بصمة كلمة سر المدير (ما يقرأها أحد)، tm_admin/dev/<الجهاز> = جهاز أثبتها، tm_admin/on = علامة أنها مضبوطة.
   أول ضبط (أو نسيان الكلمة): الصفحة تنسخ القواعد وفيها رمز هذا الجهاز مكان __OWNER__، وصاحب مشروع Firebase وحده يقدر ينشرها.
   نسيان الكلمة: صفحة الإعداد تُفتح بالرابط sports.html?admin=setup فقط (المستخدم طلب إزالة زر «نسيت الكلمة»).
   بعدها الكلمة تكفي في أي جهاز، ولو انتشرت القواعد من جديد بدون الرمز ما يتأثر شيء. */
var ADM_LS='saff_sp_admin', ADM_RULES='', ADM_CONSOLE='https://console.firebase.google.com/project/wc-2026-predictions---saff/database/wc-2026-predictions---saff-default-rtdb/rules';
function isAdmin(){ return !!secLs(ADM_LS); }
function admHash(v){ return grpHash('_admin','admin|'+v); }
// هل هذا الجهاز مدير فعلاً عند قاعدة البيانات؟ (يثبت الكلمة المحفوظة من جديد إذا تغيّرت هوية الجهاز)
function admCheck(probe){
  var h=secLs(ADM_LS); if(!h||!SEC.on)return Promise.resolve(false);
  return secCan(probe||'tm_secrets/_admin/ch').then(function(ok){ return ok||secClaim('a',h).then(function(r){ if(r==='bad')secLs(ADM_LS,null); return r==='ok'; }); });
}
function admPage(title,body){ var o=grpOv(); o.innerHTML='<div class="wrap"><div style="text-align:center;font-size:48px">🛡️</div><h1 style="text-align:center;margin:6px 0 14px;font-size:26px" id="admTitle">'+title+'</h1>'+body+
  '<div class="notice banner show" id="gErr" style="display:none;margin-top:10px"></div><button class="btn gray block" id="admBack" style="margin-top:18px" onclick="admHome()">رجوع للمجموعات</button></div>'; o.scrollTop=0; }
function admHome(){ secLs('saff_sp_group',null); location.href=location.pathname; }
function admOpen(){
  admPage('مدير التطبيق','<p class="foot" style="text-align:center">جارِ التحميل…</p>');
  var bad=function(e){ console.error(e); grpErr('تعذّر الاتصال. تأكد من الإنترنت.'); };
  grpDb(function(){ secInit().then(function(){return admCheck();}).then(function(ok){
    if(ok){ admPage('أنت مدير التطبيق','<p class="foot" style="text-align:center">تدخل أي مجموعة بصلاحية مجلس إدارتها، بدون كلمة سرها.</p>'+admUpH()+'<button class="btn danger block" id="admOut" onclick="admLogout()">إيقاف صلاحية المدير على هذا الجهاز</button>'); admUpChk(); return; }
    return db.ref('tm_admin/on').once('value').then(function(sn){return sn.val()===true;},function(e){ if(!secDenied(e))throw e; return false; }).then(function(on){ if(on&&QS.admin!=='setup')admLogin(); else admSetup(); });
  }).catch(bad); },bad);
}
function admLogin(){
  admPage('مدير التطبيق','<p class="foot" style="text-align:center">هذه الصفحة لصاحب التطبيق فقط.</p><span class="lbl">كلمة سر المدير</span><input class="field" id="ap" type="password" maxlength="40" dir="ltr" autocomplete="current-password" onkeydown="if(event.key===\'Enter\')admEnter()"><button class="btn block" id="apGo" style="margin-top:14px" onclick="admEnter()">دخول</button>'+admUpH());
  admUpChk();
}
function admEnter(){
  var h=admHash((document.getElementById('ap').value||'').trim()), b=document.getElementById('apGo'); b.disabled=true;
  secClaim('a',h).then(function(r){ if(r==='ok'){ secLs(ADM_LS,h); admHome(); return; } b.disabled=false; grpErr(SEC_MSG[r]); }).catch(function(e){ console.error(e); b.disabled=false; grpErr('تعذّر الاتصال. تأكد من الإنترنت.'); });
}
// تحديث قواعد الحماية لاحقًا: تظهر البطاقة فقط إذا كانت القواعد المنشورة أقدم من التطبيق
function admUpH(){ return '<div id="admUp"></div>'; }
function admUpChk(){
  if(!SEC.on)return;
  secCan('tm_v2').then(function(ok){ var e=document.getElementById('admUp'); if(ok||!e)return;
    e.innerHTML='<div class="card gs-card" style="margin-top:18px"><div class="gs-t">قواعد الحماية تحتاج إلى تحديث</div><div class="gs-s">انسخها، ثم افتح صفحة القواعد. احذف النص القديم كله، والصق الجديد، واضغط Publish.</div><div class="gs-b"><button class="btn" id="admCopy" disabled onclick="admCopy()">جارِ التحضير…</button></div><div class="gs-b"><a class="btn tinted" id="admFb" style="text-decoration:none" target="_blank" rel="noopener" href="'+ADM_CONSOLE+'">افتح صفحة القواعد</a></div></div>';
    admRules(); }).catch(function(e){console.warn(e);});
}
function admSetup(){
  admPage('إعداد مدير التطبيق','<p class="foot" style="text-align:center">هذه الصفحة لصاحب التطبيق فقط، لأنها تحتاج حسابه في Firebase. أكمل الخطوات الثلاث من هذا المتصفح نفسه.</p>'+
    '<div class="card gs-card"><div class="gs-t">1. انسخ القواعد</div><div class="gs-s">فيها رمز هذا الجهاز، فلا يصير مديرًا غيره.</div><div class="gs-b"><button class="btn" id="admCopy" disabled onclick="admCopy()">جارِ التحضير…</button></div></div>'+
    '<div class="card gs-card"><div class="gs-t">2. الصقها في Firebase</div><div class="gs-s">احذف النص القديم كله، والصق الجديد، ثم اضغط Publish.</div><div class="gs-b"><a class="btn tinted" id="admFb" style="text-decoration:none" target="_blank" rel="noopener" href="'+ADM_CONSOLE+'">افتح صفحة القواعد</a></div></div>'+
    '<div class="card gs-card"><div class="gs-t">3. اختر كلمة سر المدير</div><div class="gs-s">8 أحرف أو أرقام على الأقل، ولا تعطها لأحد.</div><input class="field" id="an" type="password" maxlength="40" dir="ltr" placeholder="كلمة السر" autocomplete="new-password"><input class="field" id="an2" type="password" maxlength="40" dir="ltr" placeholder="أعد كتابتها" autocomplete="new-password" style="margin-top:8px"><div class="gs-b"><button class="btn" id="anGo" onclick="admSave()">تفعيل</button></div></div>');
  admRules();
}
function admRules(){
  fetch('tamrini-rules.json?t='+Date.now(),{cache:'no-store'}).then(function(r){ if(!r.ok)throw Error(r.status); return r.text(); }).then(function(t){
    if(t.indexOf('__OWNER__')<0)throw Error('rules'); JSON.parse(t);
    ADM_RULES=t.split('__OWNER__').join(secUid()); var b=document.getElementById('admCopy'); if(b){b.disabled=false;b.textContent='نسخ القواعد';}
  }).catch(function(e){ console.error(e); grpErr('تعذّر تحضير القواعد. حدّث الصفحة.'); });
}
function admCopy(){
  var done=function(){ var b=document.getElementById('admCopy'); if(b)b.textContent='✓ تم النسخ'; }, old=function(){ var t=document.createElement('textarea'); t.value=ADM_RULES; t.style.cssText='position:fixed;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0,t.value.length); var ok=false; try{ok=document.execCommand('copy');}catch(e){} t.remove(); if(ok)done(); else grpErr('المتصفح منع النسخ. افتح الصفحة في سفاري.'); };
  try{ navigator.clipboard.writeText(ADM_RULES).then(done,old); }catch(e){ old(); }
}
function admSave(){
  var v=(document.getElementById('an').value||'').trim(), h=admHash(v), b=document.getElementById('anGo');
  if(v.length<8){ grpErr('كلمة السر 8 أحرف أو أرقام على الأقل.'); return; }
  if(v!==(document.getElementById('an2').value||'').trim()){ grpErr('الكلمتان غير متطابقتين.'); return; }
  b.disabled=true;
  db.ref('tm_admin').update({h:h,on:true}).then(function(){ return secInit(); }).then(function(){ return secClaim('a',h); }).then(function(r){ if(r==='ok'){ secLs(ADM_LS,h); admHome(); return; } b.disabled=false; grpErr(SEC_MSG[r]); })
    .catch(function(e){ b.disabled=false; if(!secDenied(e)){ console.error(e); grpErr('تعذّر الاتصال. تأكد من الإنترنت.'); return; } grpErr('قاعدة البيانات لم تقبل. تأكد أنك لصقت القواعد المنسوخة من هذه الصفحة وضغطت Publish، ثم حاول من جديد.'); });
}
function admLogout(){
  // المجموعات التي فُتحت بصلاحية المدير فقط (بدون كلمة إدارتها) ترجع مقفلة
  try{ Object.keys(localStorage).forEach(function(k){ var m=k.match(/^saff_sp_coach_(.+)$/); if(m&&!localStorage.getItem('saff_sp_ch_'+m[1]))localStorage.removeItem(k); }); }catch(e){}
  secLs(ADM_LS,null); var p=SEC.on?db.ref('tm_admin/dev/'+secUid()).set(null):Promise.resolve(); p.then(admHome,function(e){ console.error(e); admHome(); });
}
function admListH(){ return '<div style="text-align:center;margin-top:22px">'+(isAdmin()?'<p class="foot" id="admOn" style="margin:0 0 4px">🛡️ أنت مدير التطبيق: كل المجموعات مفتوحة لك.</p>':'')+'<button type="button" class="lnk" id="admLink" style="background:none;border:none;color:var(--label3);font-size:13px" onclick="admOpen()">مدير التطبيق</button></div>'; }
