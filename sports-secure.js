/* ===== حماية «تمريني»: كلمتا السر تتحقق منهما قاعدة البيانات نفسها، مو الجوال =====
   tm_secrets/<المجموعة> = بصمتا كلمتي السر (ما يقرأها إلا مجلس الإدارة)
   tm_try/<المجموعة>/<الجهاز> = آخر محاولة (حد المحاولات: 10 ثم انتظار ساعة)
   tm_members/<المجموعة>/<الجهاز> = {j: أثبت كلمة الدخول, c: أثبت كلمة الإدارة}
   لو قواعد الحماية ما انتشرت بعد في Firebase (tm_rules ما ينقرأ) يشتغل التطبيق بالطريقة القديمة. */
var SEC={on:false,q:Promise.resolve()};
function secDenied(e){ return !!e&&(e.code==='PERMISSION_DENIED'||/permission.denied/i.test(String(e.message||e))); }
function secUid(){ return firebase.auth().currentUser.uid; }
function secInit(){ return db.ref('tm_rules').once('value').then(function(){SEC.on=true;},function(e){ if(!secDenied(e))throw e; SEC.on=false; }); }
function secLs(k,v){ try{ if(v===undefined)return localStorage.getItem(k); if(v===null)localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} return null; }
function secKey(kind){ return (kind==='c'?'saff_sp_ch_':'saff_sp_join_')+GID; }
function secQuiet(p){ return p.catch(function(e){ if(!secDenied(e))throw e; }); }
// نقل بصمات المجموعات القديمة لمكانها المحمي ثم حذفها من القائمة المكشوفة (القواعد ما تقبل إلا نفس البصمة)
function secMigrate(gid,g){
  if(!SEC.on||!g||(!g.ch&&!g.jh))return Promise.resolve();
  var p=Promise.resolve(), b='tm_groups/'+gid+'/', s='tm_secrets/'+gid+'/';
  ['ch','jh'].forEach(function(k){ if(!g[k])return;
    p=p.then(function(){return secQuiet(db.ref(s+k).set(g[k]));});
    if(k==='jh')p=p.then(function(){return secQuiet(db.ref(b+'lk').set(true));});
    p=p.then(function(){return secQuiet(db.ref(b+k).set(null));}); });
  return p;
}
// إثبات كلمة السر لقاعدة البيانات: 'ok' صحيحة، 'bad' غلط، 'wait' محاولات كثيرة
function secClaim(kind,hash){
  var adm=kind==='a', run=function(){ var t=db.ref('tm_try/'+(adm?'_admin':GID)+'/'+secUid());
    return t.once('value').then(function(sn){ var v=sn.val()||{}, n=(v.n&&Date.now()-v.t<=3600000)?v.n+1:1, stamp=firebase.database.ServerValue.TIMESTAMP;
      return t.set({k:kind,h:hash,n:n,t:stamp}).catch(function(e){ // ساعة الجوال غير مضبوطة: نجرّب العدّ الآخر
        if(!secDenied(e)||!v.n)throw e; return t.set({k:kind,h:hash,n:n===1?v.n+1:1,t:stamp}); }); })
    .then(function(){ return db.ref(adm?'tm_admin/dev/'+secUid():'tm_members/'+GID+'/'+secUid()+'/'+kind).set(hash).then(function(){return 'ok';},function(e){ if(secDenied(e))return 'bad'; throw e; }); },
          function(e){ if(secDenied(e))return 'wait'; throw e; }); };
  var r=SEC.q.then(run,run); SEC.q=r.catch(function(){}); return r;
}
function secCan(path){ return db.ref(path).once('value').then(function(){return true;},function(e){ if(secDenied(e))return false; throw e; }); }
var SEC_MSG={bad:'كلمة السر غير صحيحة.',wait:'محاولات كثيرة. انتظر ساعة ثم حاول من جديد.'};
// فتح المجموعة: نتأكد من صلاحية هذا الجهاز قبل ما نحمّل البيانات
function secBoot(g){
  var isC=secLs('saff_sp_coach_'+GID)==='1', ch=secLs(secKey('c'))||(isC&&g.ch)||'', jh=secLs(secKey('j'))||'';
  var coach=!isC?Promise.resolve(false):secCan('tm_secrets/'+GID+'/ch').then(function(ok){
    if(ok||!ch)return ok;
    return secClaim('c',ch).then(function(r){ if(r==='ok')secLs(secKey('c'),ch); if(r==='bad')secLs(secKey('c'),null); return r==='ok'; }); });
  return coach.then(function(ok){ return ok||admCheck('tm_secrets/'+GID+'/ch').then(function(a){ if(a){ isCoach=true; secLs('saff_sp_coach_'+GID,'1'); } return a; }); }).then(function(ok){
    if(ok){ startCloud(); return; }
    if(isC){ // الجهاز كان لمجلس الإدارة لكن قاعدة البيانات تحتاج كلمة السر من جديد
      isCoach=false; secLs('saff_sp_coach_'+GID,null);
      if(SBX){ lsDel('saff_sp_sandbox'); location.reload(); return; }
      setTimeout(function(){toast('🔒 اكتب كلمة سر مجلس الإدارة من جديد');},1500);
    }
    return secCan('tm/'+GID+'/'+SPORT+'/settings').then(function(ok2){
      if(ok2){ startCloud(); return; }
      if(!jh){ grpJoinForm(); return; }
      return secClaim('j',jh).then(function(r){ if(r==='ok'){startCloud();return;} if(r==='bad')secLs(secKey('j'),null); grpJoinForm(r==='wait'?SEC_MSG.wait:''); });
    });
  });
}
function secCoachOn(h){ secLs(secKey('c'),h); isCoach=true; lsSet('saff_sp_coach_'+GID,'1'); PHONES=null; closeModal(); toast('تم تفعيل صلاحيات مجلس الإدارة'); render(); }
function secCoachBad(m){ toast('❌ '+m); var e=document.getElementById('cc'); if(e&&e.animate)e.animate([{transform:'translateX(0)'},{transform:'translateX(-8px)'},{transform:'translateX(8px)'},{transform:'translateX(-5px)'},{transform:'translateX(0)'}],{duration:350}); }
function coachLogin(){
  var v=document.getElementById('cc').value.trim(), h=grpHash(GID,v);
  if(!SEC.on||GID==='local'){ if(coachOk(v))secCoachOn(h); else secCoachBad('كلمة السر غير صحيحة'); return; }
  if(!v)return; var b=document.getElementById('ccBtn'); if(b)b.disabled=true;
  secClaim('c',h).then(function(r){ if(b)b.disabled=false; if(r==='ok')secCoachOn(h); else secCoachBad(SEC_MSG[r]); }).catch(function(e){ if(b)b.disabled=false; writeErr(e); });
}
function coachLogout(){
  isCoach=false; lsDel('saff_sp_coach_'+GID); secLs(secKey('c'),null); PHONES=null; closeModal(); render(); toast('تم الخروج من صلاحيات مجلس الإدارة');
  if(!SEC.on)return;
  // يبقى الجهاز لاعباً عادياً، وتنشال منه صلاحية الإدارة في قاعدة البيانات نفسها
  db.ref('tm_secrets/'+GID+'/jh').once('value').then(function(sn){ var jh=sn.val(); if(!jh)return 'ok'; return secClaim('j',jh).then(function(r){ if(r==='ok')secLs(secKey('j'),jh); return r; }); })
    .then(function(r){ if(r==='ok')return db.ref('tm_members/'+GID+'/'+secUid()+'/c').set(null); }).catch(function(e){console.warn(e);});
}
// مجلس الإدارة: تغيير كلمة سر الإدارة (تُخرج كل الأجهزة الثانية إلى أن تكتب الكلمة الجديدة)
function grpCoachPassForm(){
  if(!isCoach||GID==='local')return;
  openModal(mh('كلمة سر مجلس الإدارة')+'<div class="foot" style="margin:0 4px 8px">اكتب 6 أرقام أو أكثر. بعد التغيير يحتاج كل عضو في مجلس الإدارة إلى كتابة الكلمة الجديدة في جواله. تذكّرها: ما فيه طريقة لاسترجاعها.</div>'+
    '<input class="field num" id="gcn" type="tel" inputmode="numeric" maxlength="12" dir="ltr" placeholder="مثال: 246810">'+
    '<div class="m-foot"><button class="btn" id="gcSave" onclick="grpCoachPassSave()">حفظ</button></div>');
}
function grpCoachPassSave(){
  var v=(document.getElementById('gcn').value||'').trim(), h=grpHash(GID,v);
  if(!/^\d{6,12}$/.test(v)){toast('⚠️ 6 أرقام أو أكثر');return;}
  var done=function(){ GROUP.ch=SEC.on?'':h; secLs(secKey('c'),h); closeModal(); toast('تم تغيير كلمة سر مجلس الإدارة'); };
  if(!SEC.on){ db.ref('tm_groups/'+GID+'/ch').set(h).then(done).catch(writeErr); return; }
  db.ref('tm_secrets/'+GID+'/ch').set(h).then(function(){ secLs(secKey('c'),h); return secClaim('c',h); }).then(function(r){ if(r==='ok')done(); else toast('⚠️ '+SEC_MSG[r]); }).catch(writeErr);
}
// كل قيمة لحالها: القواعد ما تسمح للاعب يكتب سجل الشهر كامل
function potmSetCands(ym,c){ putVote('potm/'+ym+'/c',c); putVote('potm/'+ym+'/r',2); }

// خرج من المجموعة أو رُفض دخوله: لا يبقى سجلها في الجوال
var _sdJoin=grpJoinForm; grpJoinForm=function(m){ sdDrop(); _sdJoin(m); };
