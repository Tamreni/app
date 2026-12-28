/* ===== صلاحية الإداري: لاعب مسجّل يختاره مجلس الإدارة لتمرين واحد — «تمريني» فقط =====
   sessions/<id>/mgr = اللاعب، و mgrR = يسمح له بالتقييم وأفضل لاعب. تنتهي صلاحيته بإنهاء التمرين.
   قاعدة البيانات تتحقق منه: جهازه يكتب بصمة كلمة سره في tm_members/<المجموعة>/<الجهاز>/p/<الرياضة>/<اللاعب>،
   والقواعد تطابقها مع pins، فإعادة تعيين كلمة سره تلغي صلاحيته.
   MGR=true: صفحة التمرين مفتوحة له الآن، و isCoach يصير true فيها وحدها (mgrSync)، وكل كتابة تمر على mgrCan. */
var MGR=false, MGR_ST={}, MGR_RULES=null;
var MGR_KEYS=['num','title','date','time','size','formation','teams','att','conf','checkin','lateSet','lateMins','absent','goals','timer','matchEnd','notes','kitty','ref','refName','ko1','ko2','posFor','h2swap','rotDir','locks','apart','bal','balPri','noSubs','vb'];
var MGR_RATE=['ratings','ratingsPub','mvp','voteEndAt'];
function mgrMine(s){ var me=myId(); return !!s&&!!me&&s.mgr===me&&s.status!=='done'; }
function mgrKey(){ return myId()+'|'+lsGet('saff_sp_meh'); }
// هل فعّلت قاعدة البيانات صلاحية هذا الجهاز؟ 'ok' نعم، 'no' رفضت، 'wait' جارٍ التأكد
function mgrState(){
  if(mode!=='cloud'||!SEC.on||SBX)return 'ok';
  var k=mgrKey(); if(MGR_ST[k])return MGR_ST[k]; MGR_ST[k]='wait';
  db.ref('tm_members/'+GID+'/'+secUid()+'/p/'+SPORT+'/'+myId()).set(lsGet('saff_sp_meh')).then(function(){MGR_ST[k]='ok';render();},function(e){
    if(secDenied(e)){MGR_ST[k]='no';render();} else setTimeout(function(){delete MGR_ST[k];render();},5000); });
  return 'wait';
}
var _mgrOS=openSessions;
openSessions=function(){ var L=_mgrOS(); return MGR?L.filter(mgrMine):L; };
function mgrList(){ return _mgrOS().filter(mgrMine); }
function mgrSync(){
  if(SBX&&!SBX_PLAYER)MGR=false; if(isCoach&&!MGR)return;
  MGR=ready&&curTab==='session'&&mgrList().length>0&&mgrState()==='ok'; isCoach=MGR;
}
// كود بدون صلاحية (ملف اللاعب مثلًا: لا تعديل للطاقات من صفحة الإداري)
function mgrOff(fn){ if(!MGR)return fn(); isCoach=false; try{return fn();}finally{isCoach=MGR;} }
function mgrCan(path){
  var m=path.match(/^sessions\/([^\/]+)\/([^\/]+)/), s=m&&S.sessions[m[1]]; if(!mgrMine(s))return false;
  return MGR_KEYS.indexOf(m[2])>=0||(s.mgrR===true&&MGR_RATE.indexOf(m[2])>=0);
}
var _mgrPut=put, _mgrPM=putMany, _mgrSync0=putSync, _mgrRender=render, _mgrSess=renderSession, _mgrPlayer=openPlayer, _mgrShare=openShare, _mgrInv=openInvite, _mgrCoach=coachClick, _mgrOn=secCoachOn, _mgrOut=logoutMe, _mgrSettle=settleVotes, _mgrMig=migratePositions;
putMany=function(map){
  if(MGR&&!Object.keys(map).every(mgrCan)){ toast('⚠️ هذا الإجراء لمجلس الإدارة فقط'); return; }
  _mgrPM(map);
};
put=function(path,val){
  if(!MGR)return _mgrPut(path,val);
  var m=path.match(/^sessions\/([^\/]+)$/), o={}; // «إعدادات التمرين» تحفظ التمرين كاملًا: نكتب منه حقولها فقط
  if(m&&val)['num','title','date','time','size','formation','teams'].forEach(function(k){o[path+'/'+k]=val[k]===undefined?null:val[k];}); else o[path]=val;
  putMany(o);
};
// تغيّر الطاقات يحسبه جوال مجلس الإدارة عند إنهاء التمرين
putSync=function(s,patch){ if(!MGR)return _mgrSync0(s,patch); putMany(patch); return false; };
settleVotes=function(){ if(!MGR)_mgrSettle(); };
migratePositions=function(){ if(!MGR)_mgrMig(); };
openPlayer=function(id){ if(!MGR)return _mgrPlayer(id); mgrOff(function(){_mgrPlayer(id);}); var r=modalRefresh; if(r)modalRefresh=function(){mgrOff(r);}; };
function mgrRm(sel){ document.querySelectorAll(sel).forEach(function(e){e.remove();}); }
openShare=function(sid){ _mgrShare(sid); if(!MGR)return; var s=S.sessions[sid]||openSession(); mgrRm('#sh-wa,#guideLink'); if(!s.mgrR)mgrRm('#sh-mvp,#sh-rates'); };
openInvite=function(sid){ _mgrInv(sid); if(MGR)mgrRm('#invEdit'); };
coachClick=function(){ mgrOff(_mgrCoach); };
secCoachOn=function(h){ MGR=false; _mgrOn(h); };
logoutMe=function(){ var me=myId(); if(me&&mode==='cloud'&&SEC.on&&MGR_ST[mgrKey()]==='ok')db.ref('tm_members/'+GID+'/'+secUid()+'/p/'+SPORT+'/'+me).set(null).catch(function(e){console.warn(e);}); MGR_ST={}; _mgrOut(); };
render=function(){
  mgrSync(); _mgrRender(); if(!ready)return;
  var b=document.querySelector('.tab[data-t=session]'), on=!isCoach&&mgrList().length>0&&mgrState()==='ok'; if(b&&on)b.style.display='';
  if(MGR)document.getElementById('coachBtn').innerHTML=ic('people','xs')+'إداري التمرين';
};
renderSession=function(el){
  _mgrSess(el); if(!MGR)return; var s=openSession(); if(!s)return;
  mgrRm('#sessAdd,#fieldBtn,#delSess,#finishBtn,#updPrevBtn,#liveUpdNote,#voteWho,#vidOpen');
  if(!el.querySelector('#vidRows'))mgrRm('#vidSec');
  if(!s.mgrR)el.querySelectorAll('.gh[data-fold="تقييم اللاعبين"],.gh[data-fold="أفضل لاعب في التمرين"]').forEach(function(g){ var n=g.nextElementSibling; if(n&&n.classList.contains('gfold'))n.remove(); g.remove(); });
  var st=document.getElementById('staffCard'); if(st)st.insertAdjacentHTML('afterend','<div class="foot" id="mgrNote" style="margin:0 4px 12px">أنت إداري هذا التمرين. تعديلك يظهر للجميع مباشرة، وإنهاء التمرين'+(s.mgrR?'':' وتقييم اللاعبين')+' لمجلس الإدارة.</div>');
};
// بطاقة الإداري في رئيسيته
function mgrHomeH(){
  if(isCoach)return ''; return mgrList().map(function(s){ var st=mgrState(); if(st==='wait')return '';
    return '<div class="sim-hero mgrHome" data-sid="'+s.id+'" style="background:linear-gradient(135deg,#123C69,#1F6FB2);box-shadow:0 8px 20px rgba(31,111,178,.24)"'+(st==='ok'?' onclick="sessPick(\''+s.id+'\',\'session\')"':'')+'><div class="sh-ic">🧑‍💼</div><div class="sh-b"><div class="sh-t">أنت إداري تمرين '+sessDay(s)+'</div><div class="sh-s">'+(st==='ok'?'القائمة والتحضير والتشكيلة والأهداف':'لم تُفعّل صلاحيتك بعد. أخبر مجلس الإدارة.')+'</div></div>'+(st==='ok'?'<span class="sh-go" style="color:#123C69">افتح</span>':'')+'</div>'; }).join('');
}

/* ---------- مجلس الإدارة: اختيار الإداري ---------- */
function mgrNews(){ closeModal(); go('session'); if(openSession())openMgr(); }
function openMgr(){
  var s=openSession(); if(!s||!isCoach||MGR)return;
  var ps=playersArr().slice().sort(function(a,b){return a.name.localeCompare(b.name,'ar');});
  openModal(mh('إداري التمرين')+'<div class="card pad"><select class="field" id="mgrSel" onchange="mgrHint()"><option value="">بدون إداري</option>'+
    ps.map(function(p){return '<option value="'+p.id+'"'+(s.mgr===p.id?' selected':'')+'>'+esc(p.name)+'</option>';}).join('')+'</select>'+
    '<div id="mgrMore"><label class="mgr-r"><span><b>يقيّم اللاعبين أيضًا</b><small>ويختار أفضل لاعب</small></span><input type="checkbox" id="mgrRate"'+(s.mgrR?' checked':'')+'></label><div class="foot" id="mgrHint" style="margin-top:8px"></div></div></div>'+
    '<div class="foot">يدير هذا التمرين وحده من جواله: القائمة والتحضير والتشكيلة والأهداف والقطة. تنتهي صلاحيته عند إنهاء التمرين، ويمكنك إلغاؤها في أي وقت.</div>'+
    '<div class="m-foot"><button class="btn" id="mgrSave" onclick="saveMgr(\''+s.id+'\')">حفظ</button></div>');
  mgrHint();
  if(mode==='cloud'&&SEC.on&&MGR_RULES!==true)secCan('tm_v2').then(function(ok){MGR_RULES=ok;mgrHint();}).catch(function(e){console.warn(e);});
}
function mgrHint(){
  var e=document.getElementById('mgrSel'); if(!e)return; var v=e.value, h=document.getElementById('mgrHint');
  document.getElementById('mgrMore').style.display=v?'':'none'; if(!v)return;
  h.innerHTML=MGR_RULES===false?'<b style="color:var(--orange)">يظهر اسمه الآن، لكن صلاحيته لا تعمل قبل أن يحدّث صاحب التطبيق قواعد الحماية.</b>':
    hasPin(v)?'يفتح التطبيق باسمه، فيجد بطاقة «أنت إداري التمرين» في الرئيسية.':'<b style="color:var(--orange)">لم يدخل باسمه بعد.</b> اطلب منه أن يفتح التطبيق ويختار اسمه وكلمة سره.';
}
function saveMgr(sid){
  var v=document.getElementById('mgrSel').value, m={}, b='sessions/'+sid+'/';
  m[b+'mgr']=v||null; m[b+'mgrR']=v&&document.getElementById('mgrRate').checked?true:null; m[b+'mgrName']=null;
  putMany(m); closeModal(); toast(v?pname(v)+' إداري هذا التمرين':'تم إلغاء الإداري');
}
(function(){var st=document.createElement('style');st.textContent='.mgr-r{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;cursor:pointer}.mgr-r b{display:block;font-size:16px}.mgr-r small{font-size:14px;color:var(--label2)}.mgr-r input{width:26px;height:26px;flex:none;accent-color:var(--tint)}.mgrHome{margin-top:12px}';document.head.appendChild(st);})();
