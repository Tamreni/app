/* ===== «الإدارة والحكام»: صفحة مستقلة ببطاقات مثل بطاقات اللاعبين — «تمريني» فقط =====
   settings/staff/<id> = {n: الاسم، b: 1 في مجلس الإدارة، r: 1 حكم، l: مكانه في الهيكل (0 الرئيس، 1 نائب، 2 عضو)، t: المنصب، pid: اللاعب إذا كان مسجّلًا، pv: رقم نسخة الصورة، at: وقت الإضافة}
   الصورة في photos/<id>. إذا كان pid موجودًا فالاسم والصورة من ملف اللاعب. ما تحتاج قواعد Firebase جديدة (يكتبها مجلس الإدارة ويقرؤها الجميع).
   الحكم في التمرين: لاعب = sessions/<id>/ref، وغيره = refName بالاسم، والصورة تُعرف من الاسم (stfByName). */
var STF_Q='', STF=null, STF_L=['رئيس مجلس الإدارة','نائب الرئيس','عضو مجلس الإدارة'];
function stfGet(id){ var x=((S.settings||{}).staff||{})[id]; return x&&(x.n||x.pid)&&(x.b||x.r)?Object.assign({},x,{id:id}):null; }
function stfName(x){ return x.pid&&P(x.pid)?pname(x.pid):(x.n||'؟'); }
function stfLvl(x){ if(x.l===0||x.l===1||x.l===2)return x.l; var t=nmAr(x.t); return /نايب/.test(t)?1:/رييس/.test(t)?0:2; } // من أُضيف قبل الهيكل: مكانه من نص منصبه
function stfTitle(x){ return x.t||STF_L[stfLvl(x)]; }
function stfArr(k){ return Object.keys((S.settings||{}).staff||{}).map(stfGet).filter(function(x){return x&&(!k||x[k]);}).sort(function(a,b){return (k==='b'?stfLvl(a)-stfLvl(b):0)||(a.at||0)-(b.at||0);}); }
function stfPhoto(x){
  if(x.pid&&P(x.pid))return P(x.pid).photo||''; if(!x.pv)return '';
  if(mode!=='cloud')return (LOCAL.photos||{})[x.id]||'';
  if(PH[x.id]&&PH[x.id].v===x.pv)return PH[x.id].url;
  PHV[x.id]=1; if(PHX[x.id]!==x.pv){ PHX[x.id]=x.pv; setTimeout(function(){if(window._phNext)_phNext();},0); } // تنزل مع صور اللاعبين
  return '';
}
function stfP(id){ var x=stfGet(id), q=x&&x.pid&&P(x.pid)||x; return x?{id:q.id,pv:q.pv,name:stfName(x),photo:stfPhoto(x)}:null; } // بشكل اللاعب، لدوال الصور
function stfFace(x,cls,full){ return photoHTML(stfP(x.id),cls,full); }
function stfByName(n){ n=nmAr(n); return n?stfArr('r').filter(function(x){return nmAr(stfName(x))===n;})[0]||null:null; }
function stfRefs(x){ var n=nmAr(stfName(x)); return doneSessions().filter(function(s){return s.ref&&P(s.ref)?s.ref===x.pid:!!n&&nmAr(s.refName)===n;}); }
function stfCnt(n){ return n===1?'تمرين واحد':n===2?'تمرينين':n+(n%100>=3&&n%100<=10?' تمارين':' تمرينًا'); }
function stfNum(b,r){ var o=[]; if(b)o.push(b===1?'عضو إدارة':b===2?'عضوا إدارة':b+(b%100>=3&&b%100<=10?' أعضاء إدارة':' عضو إدارة')); if(r)o.push(r===1?'حكم واحد':r===2?'حكمان':r+(r%100>=3&&r%100<=10?' حكام':' حكمًا')); return o.join(' · '); }

/* ---------- الصفحة ---------- */
TITLES.staff='الإدارة والحكام';
(function(){ var e=document.createElement('section'); e.className='page'; e.id='pg-staff'; var a=document.getElementById('pg-stats'); a.parentNode.insertBefore(e,a.nextSibling); })();
// زر «الإدارة» في الشريط السفلي بعد «اللاعبون». اللاعب يراه بعد إضافة أول شخص
(function(){ var b=document.createElement('button'); b.className='tab'; b.style.display='none'; b.setAttribute('data-t','staff'); b.setAttribute('onclick',"go('staff')"); b.innerHTML='<svg class="i" viewBox="0 0 24 24"><rect x="8.5" y="3" width="7" height="5.5" rx="1.5"/><rect x="2.5" y="15.5" width="7" height="5.5" rx="1.5"/><rect x="14.5" y="15.5" width="7" height="5.5" rx="1.5"/><path d="M12 8.5V12M6 15.5V12h12v3.5"/></svg>الإدارة'; var p=document.querySelector('.tab[data-t=players]'); p.parentNode.insertBefore(b,p.nextSibling); })();
var _stfRender=render;
render=function(){ _stfRender(); if(!ready)return; document.querySelector('.tab[data-t=staff]').style.display=!SBX&&((isCoach&&!MGR)||curTab==='staff'||stfArr().length)?'':'none'; };
function stfOpen(){ go('staff'); }
function stfCard(x,k,cls){
  var n=k==='r'?stfRefs(x).length:0, sub=k==='b'?esc(stfTitle(x)):k==='r'?(n?'حكّم '+stfCnt(n):'حكم'):[x.b?esc(stfTitle(x)):'',x.r?'حكم':''].filter(Boolean).join(' · ');
  return '<div class="pcard stf-c'+(cls?' '+cls:'')+'" data-id="'+x.id+'" onclick="stfView(\''+x.id+'\')">'+stfFace(x,'stf-ph',cls==='org-0')+'<div class="stf-n">'+esc(stfName(x))+'</div><div class="stf-s">'+sub+'</div></div>';
}
// الهيكل: خط في الوسط، والبطاقات اثنتان حوله، والمفردة تحته في الوسط. يبدأ بالرئيس ثم النواب ثم الأعضاء
function stfOrg(B){
  var rows=[]; [0,1,2].forEach(function(l){ var L=B.filter(function(x){return stfLvl(x)===l;}); for(var i=0;i<L.length;i+=2)rows.push({l:l,a:L.slice(i,i+2)}); });
  return '<div class="stf-org">'+rows.map(function(r,i){ var c=(i?'':' first')+(i===rows.length-1?' last':''), one=r.a.length===1;
    return '<div class="org-r'+(one?' one':'')+c+'" data-l="'+r.l+'">'+stfCard(r.a[0],'b','org-'+r.l)+(one?'':'<i class="org-j"></i>'+stfCard(r.a[1],'b','org-'+r.l))+'</div>'; }).join('')+'</div>';
}
function renderStaff(el){
  var B=stfArr('b'), R=stfArr('r'), all=stfArr(), C=isCoach&&!MGR;
  var h=largeTitle('الإدارة والحكام',all.length?stfNum(B.length,R.length):'',C?'<button class="round-btn" id="stfAdd" onclick="stfForm()" aria-label="إضافة عضو إدارة أو حكم">'+ic('plus','s')+'</button>':'');
  if(!all.length) h+=emptyBox('people','لم يُضف أحد بعد',C?'أضف الرئيس ثم الأعضاء، فيتشكّل هيكل المجلس أمامك.<br><button class="btn sm" id="stfFirst" style="margin-top:14px" onclick="stfForm()">'+ic('plus','xs')+'إضافة أول شخص</button>':'سيظهر هنا أعضاء مجلس الإدارة والحكام.');
  else { if(all.length>=5) h+='<div class="search" style="margin-bottom:6px">'+ic('search','s')+'<input id="stfQ" type="search" autocomplete="off" placeholder="بحث بالاسم" aria-label="بحث بالاسم" value="'+esc(STF_Q)+'" oninput="STF_Q=this.value;stfBody()"></div>'; else STF_Q=''; h+='<div id="stfBody"></div>'; }
  // الصفحة تُرسم من جديد مع كل تحديث: نحافظ على مكان الكتابة في البحث
  var f=document.activeElement&&document.activeElement.id==='stfQ'; el.innerHTML=h; stfBody(); if(f){var i=document.getElementById('stfQ'); if(i){i.focus({preventScroll:true}); try{i.setSelectionRange(i.value.length,i.value.length);}catch(e){}}}
}
// بلا بحث: الهيكل ثم الحكام. ومع البحث: بطاقات النتائج وحدها
function stfBody(){
  var e=document.getElementById('stfBody'); if(!e)return; var q=STF_Q.trim(), B=stfArr('b'), R=stfArr('r');
  var grid=function(L,k){return '<div class="cards">'+L.map(function(x){return stfCard(x,k);}).join('')+'</div>';};
  if(q){ var L=stfArr().filter(function(x){return qHit(stfName(x),q);}); e.innerHTML='<div style="margin-top:14px">'+(L.length?grid(L,''):emptyBox('search','لا توجد نتائج',''))+'</div>'; return; }
  e.innerHTML=(B.length?'<div class="stf-sec">'+gh('مجلس الإدارة')+stfOrg(B)+(isCoach&&!MGR&&stfLvl(B[0])!==0?'<div class="foot" id="stfNoHead" style="text-align:center;margin-top:12px">حدّد الرئيس ليظهر في أعلى الهيكل.</div>':'')+'</div>':'')+(R.length?'<div class="stf-sec">'+gh('الحكام')+grid(R,'r')+'</div>':'');
}
// بطاقة الرئيسية: دعوة لمجلس الإدارة حتى يضيف أول شخص. بعدها يكفي زر الشريط السفلي
function stfHomeH(){
  if(SBX||!isCoach||stfArr().length)return '';
  return '<div class="sim-hero" id="staffHome" style="background:linear-gradient(135deg,#0B4F4A,#17857A);box-shadow:0 8px 20px rgba(11,79,74,.24)" onclick="stfOpen()"><div class="sh-ic">🤝</div><div class="sh-b"><div class="sh-t">الإدارة والحكام</div><div class="sh-s">كوّن هيكل مجلس الإدارة وأضف الحكام</div></div><span class="sh-go" style="color:#0B4F4A">أضف</span></div>';
}

/* ---------- ملف الشخص ---------- */
function stfView(id){
  if(!stfGet(id))return; openModal('');
  var draw=function(){ var x=stfGet(id); if(!x){closeModal();return;}
    var C=isCoach&&!MGR, L=x.r?stfRefs(x):[], h=mh(''), pl=x.pid&&P(x.pid)&&(!P(x.pid).hidden||isCoach); if(C)h=h.replace('<span class="side"></span>','<button class="m-edit" id="stfEdit" onclick="stfForm(\''+id+'\')">'+ic('pencil','xs')+'تعديل</button>');
    h+='<div class="prof" id="stfProf">'+stfFace(x,'stf-big',true)+'<div class="nm">'+esc(stfName(x))+'</div><div class="chips" style="justify-content:center;gap:8px;margin-top:10px">'+(x.b?'<span class="tag on">'+esc(stfTitle(x))+'</span>':'')+(x.r?'<span class="tag on">حكم</span>':'')+'</div></div>';
    if(pl) h+='<div class="card" style="margin-top:16px"><div class="cell tap ind" id="stfPl" onclick="openPlayer(\''+x.pid+'\')">'+tile('var(--tint)','people')+'<div class="body"><div class="t">ملفه لاعبًا</div><div class="s">تقييمه وطاقاته وإحصائياته</div></div>'+chev()+'</div></div>';
    if(x.r) h+=gh('<span style="font-size:17px">التمارين التي حكّمها'+(L.length?' <span class="num muted">'+L.length+'</span>':'')+'</span>')+'<div class="card">'+(L.length?L.slice(0,10).map(function(s){return '<div class="cell tap ind stf-ses" onclick="openSessionDetail(\''+s.id+'\')">'+dateTile(s.date)+'<div class="body"><div class="t">'+(sessLabel(s)?esc(sessLabel(s)):'تمرين')+'</div><div class="s">'+niceDate(s.date)+'</div></div>'+chev()+'</div>';}).join(''):'<div class="cell"><div class="body"><div class="s">لم يحكّم أي تمرين منتهٍ بعد.</div></div></div>')+'</div>'+(L.length>10?'<div class="foot">تظهر آخر 10 تمارين.</div>':'');
    setModal(h); };
  draw(); modalRefresh=draw;
}

/* ---------- الإضافة والتعديل (مجلس الإدارة) ---------- */
function stfForm(id){
  if(!isCoach||MGR)return; var x=id&&stfGet(id); if(id&&!x)return;
  var taken={}; stfArr().forEach(function(y){if(y.pid&&y.id!==id)taken[y.pid]=1;});
  STF={id:id||'',l:x&&x.b?stfLvl(x):2,b:x?!!x.b:false,r:x?!!x.r:false,src:x?(x.pid&&P(x.pid)?'p':'o'):(playersArr().length?'p':'o'),old:x?stfPhoto(x):''};
  pf={id:null,p:{name:x&&STF.src==='o'?stfName(x):'',photo:x&&STF.src==='o'?STF.old||undefined:''}};
  var ps=playersArr().filter(function(p){return !taken[p.id];}).sort(function(a,b){return a.name.localeCompare(b.name,'ar');});
  if(x&&x.pid&&P(x.pid)&&!ps.some(function(p){return p.id===x.pid;}))ps.unshift(P(x.pid));
  openModal(mh(x?'تعديل البيانات':'إضافة شخص')+
    '<span class="lbl">دوره <span style="opacity:.7">(يمكن اختيار الاثنين)</span></span><div class="stf-two"><button type="button" class="stf-role" id="stfB" onclick="STF.b=!STF.b;stfSync()">'+ic('people','s')+'مجلس الإدارة</button><button type="button" class="stf-role" id="stfR" onclick="STF.r=!STF.r;stfSync()">'+ic('whistle','s')+'حكم</button></div>'+
    '<span class="lbl">من هو؟</span><div class="seg" id="stfSrc"><button type="button" data-k="p" onclick="STF.src=\'p\';stfSync()">لاعب مسجّل</button><button type="button" data-k="o" onclick="STF.src=\'o\';stfSync()">من خارج اللاعبين</button></div>'+
    '<div id="stfBoxP" style="margin-top:12px"><select class="field" id="stfPid" aria-label="اختر اللاعب"><option value="">— اختر اللاعب —</option>'+ps.map(function(p){return '<option value="'+p.id+'"'+(x&&x.pid===p.id?' selected':'')+'>'+esc(p.name)+'</option>';}).join('')+'</select><div class="foot" style="margin-top:8px">اسمه وصورته من ملفه، ويتحدّثان معه.</div></div>'+
    '<div id="stfBoxO" style="margin-top:14px"><div class="photo-edit"><div id="f_pv">'+pfPhotoBox()+'</div><div class="hstack"><label class="btn sm tinted" style="cursor:pointer">'+ic('cam','xs')+'اختيار صورة<input type="file" accept="image/*" id="f_file" style="display:none" onchange="pickPhoto(this)"></label><button type="button" class="btn sm gray" onclick="pf.p.photo=\'\';document.getElementById(\'f_pv\').innerHTML=pfPhotoBox()">إزالة</button></div></div><span class="lbl">الاسم</span><input class="field" id="stfN" maxlength="30" autocomplete="off" placeholder="مثال: أبو سالم" value="'+esc(pf.p.name)+'" oninput="pf.p.name=this.value"></div>'+
    '<div id="stfBoxT"><span class="lbl">مكانه في الهيكل</span><div class="seg" id="stfLv">'+['الرئيس','نائب الرئيس','عضو'].map(function(t,i){return '<button type="button" data-l="'+i+'" onclick="STF.l='+i+';stfSync()">'+t+'</button>';}).join('')+'</div><span class="lbl">اسم المنصب (اختياري)</span><input class="field" id="stfT" maxlength="30" autocomplete="off" placeholder="مثال: أمين الصندوق" value="'+esc(x&&x.t||'')+'"></div>'+
    '<div class="m-foot">'+(x?'<button class="btn danger" id="stfDel" onclick="stfDelete(\''+id+'\')">حذف</button>':'')+'<button class="btn" id="stfSave" onclick="stfSaveForm()">حفظ</button></div>');
  stfSync();
}
function stfSync(){
  var g=function(i){return document.getElementById(i);}; g('stfB').classList.toggle('on',STF.b); g('stfR').classList.toggle('on',STF.r); g('stfB').setAttribute('aria-pressed',STF.b); g('stfR').setAttribute('aria-pressed',STF.r);
  document.querySelectorAll('#stfSrc button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-k')===STF.src);});
  document.querySelectorAll('#stfLv button').forEach(function(b){b.classList.toggle('on',+b.getAttribute('data-l')===STF.l);});
  g('stfBoxP').style.display=STF.src==='p'?'':'none'; g('stfBoxO').style.display=STF.src==='o'?'':'none'; g('stfBoxT').style.display=STF.b?'':'none';
}
function stfSaveForm(){
  if(!isCoach||MGR||!STF)return; var old=STF.id&&stfGet(STF.id), pid=STF.src==='p'?document.getElementById('stfPid').value:'', n=(STF.src==='p'?(pid&&P(pid)?pname(pid):''):document.getElementById('stfN').value).trim().replace(/\s+/g,' ');
  if(!STF.b&&!STF.r){toast('⚠️ اختر دوره: مجلس الإدارة أو حكم');return;}
  if(!n){toast(STF.src==='p'?'⚠️ اختر اللاعب':'⚠️ اكتب الاسم');return;}
  if(stfArr().some(function(y){return y.id!==STF.id&&((pid&&y.pid===pid)||nmAr(stfName(y))===nmAr(n));})){toast('⚠️ هذا الاسم موجود في القائمة. عدّل بطاقته بدل إضافته مرة ثانية');return;}
  var id=STF.id||uid('f'), rec={n:n,at:old&&old.at||Date.now()}, m={}, t=document.getElementById('stfT').value.trim(), u=pid?'':photoSrc(pf.p);
  if(STF.b){rec.b=1;rec.l=STF.l;} if(STF.r)rec.r=1; if(STF.b&&t)rec.t=t; if(pid)rec.pid=pid;
  if(u){ if(u===STF.old&&old&&old.pv&&!old.pid)rec.pv=old.pv; else { rec.pv=Date.now(); m['photos/'+id]=u; if(mode==='cloud')phSave(id,rec.pv,u); } }
  else if(old&&old.pv){ if(!pid&&pf.p.photo===undefined)rec.pv=old.pv; else m['photos/'+id]=null; } // فُتح التعديل قبل وصول الصورة: تبقى كما هي
  // تغيّر اسم حكم من خارج اللاعبين: نحدّث اسمه في التمارين التي حكّمها حتى يبقى سجله
  if(old&&old.r){ var on=nmAr(stfName(old)); if(on!==nmAr(n)||pid)sessArr().forEach(function(s){ if(!(s.ref&&P(s.ref))&&s.refName&&nmAr(s.refName)===on){ if(pid){m['sessions/'+s.id+'/ref']=pid;m['sessions/'+s.id+'/refName']=null;} else m['sessions/'+s.id+'/refName']=n; } }); }
  m['settings/staff/'+id]=rec; putMany(m); closeModal(); toast(old?'تم الحفظ':'تمت إضافة '+n);
}
function stfDelete(id){ var x=stfGet(id); if(!x)return; askConfirm('<b>حذف '+esc(stfName(x))+' من القائمة؟</b><br><span class="small">'+(x.pid?'يبقى لاعبًا كما هو. ':'')+'التمارين التي حكّمها لا تتغيّر.</span>',function(){ var m={}; m['settings/staff/'+id]=null; if(x.pv)m['photos/'+id]=null; putMany(m); closeModal(); toast('تم الحذف'); },'حذف'); }

/* ---------- اختيار حكم التمرين: الحكام المسجّلون أولًا ---------- */
var _stfRefOf=refOf;
refOf=function(s){ var r=_stfRefOf(s); if(r&&!r.id){ var x=stfByName(r.name); if(x)r.st=x.id; } return r; };
openRef=function(){
  var s=openSession(); if(!s||!isCoach)return; var r=refOf(s), other=!!(r&&!r.id&&!r.st), R=stfArr('r'), inR={};
  R.forEach(function(x){if(x.pid&&P(x.pid))inR[x.pid]=1;});
  var opt=function(v,n,on){return '<option value="'+v+'"'+(on?' selected':'')+'>'+esc(n)+'</option>';};
  var L=R.map(function(x){ var pl=x.pid&&P(x.pid); return opt(pl?x.pid:'@'+x.id,stfName(x)+' (حكم)',r&&(pl?r.id===x.pid:r.st===x.id)); });
  var ps=playersArr().filter(function(p){return !inR[p.id];}).sort(function(a,b){return a.name.localeCompare(b.name,'ar');}).map(function(p){return opt(p.id,p.name,r&&r.id===p.id);});
  openModal(mh('الحكم')+'<div class="card pad"><select class="field" id="refSel" onchange="document.getElementById(\'refOtherBox\').style.display=this.value===\'__other\'?\'block\':\'none\'">'+
    '<option value="">بدون حكم</option>'+L.concat(ps).join('')+'<option value="__other"'+(other?' selected':'')+'>اسم آخر…</option></select>'+
    '<div id="refOtherBox" style="display:'+(other?'block':'none')+';margin-top:10px"><input class="field" id="refOther" placeholder="اسم الحكم" value="'+(other?esc(r.name):'')+'"></div>'+
    '<div class="foot" style="margin-top:8px">'+(R.length?'الحكام المسجّلون في أول القائمة، وصورهم تظهر في صورة التشكيلة.':'أضف حكامك في صفحة «الإدارة والحكام» من الرئيسية، فيظهرون هنا أول القائمة.')+'</div></div>'+
    '<div class="m-foot"><button class="btn" id="refSave" onclick="saveRef()">حفظ</button></div>');
};
var _stfSaveRef=saveRef;
saveRef=function(){
  var s=openSession(), v=document.getElementById('refSel').value; if(!s||v.charAt(0)!=='@')return _stfSaveRef();
  var x=stfGet(v.slice(1)), m={}; if(!x)return; m['sessions/'+s.id+'/ref']=null; m['sessions/'+s.id+'/refName']=stfName(x); putMany(m); closeModal(); toast('تم حفظ الحكم');
};

/* ---------- الإعلان والجولة ---------- */
if(!SETS_SPORT) NEWS.push({id:'staff2',ic:'🤝',need:function(){return isCoach||stfArr().length>0;},t:'جديد: الإدارة والحكام',h:'اعرف من يدير التمرين ويحكّمه',s:'صفحة مستقلة بجانب صفحة اللاعبين.',
   rows:[['👥','مجلس الإدارة','هيكل يبدأ بالرئيس ثم النواب والأعضاء'],['🟨','الحكام','وعدد التمارين التي حكّمها كل حكم'],['📍','مكانها','زر «الإدارة» في الشريط السفلي']],
   go:'افتح الصفحة',act:'stfOpen()'});
var _stfTour=tourSteps;
tourSteps=function(){ var L=_stfTour(), i=L.findIndex(function(x){return x.tab==='archive';}); if(stfArr().length&&!SBX)L.splice(i<0?L.length:i,0,{tab:'staff',sel:'.tab[data-t=staff]',ic:'🤝',t:'الإدارة والحكام',p:'هنا هيكل مجلس الإدارة وحكام التمرين بصورهم. اضغط على أي حكم لترى التمارين التي حكّمها.'}); return L; };
(function(){var st=document.createElement('style');st.textContent='.stf-c{display:flex;flex-direction:column;align-items:center;text-align:center;padding:18px 12px 16px;min-width:0}.stf-ph,.stf-big{border-radius:50%;object-fit:cover;background:var(--fill);color:var(--label2);display:inline-flex;align-items:center;justify-content:center;font-weight:800;flex:none}.stf-ph{width:76px;height:76px;font-size:28px}.stf-big{width:112px;height:112px;font-size:42px}.stf-n{margin-top:12px;font-size:16px;font-weight:700;line-height:1.35;overflow-wrap:anywhere}.stf-s{margin-top:4px;font-size:13px;color:var(--label2);line-height:1.45;overflow-wrap:anywhere}.stf-two{display:flex;gap:10px}.stf-role{flex:1;min-width:0;height:50px;border:1.5px solid transparent;border-radius:14px;background:var(--fill);color:var(--label);font:inherit;font-size:16px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}.stf-role.on{border-color:var(--tint);color:var(--tint);background:var(--card)}.org-r{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 34px minmax(0,1fr);padding-top:24px}.org-r.first{padding-top:0}.org-r.one{grid-template-columns:minmax(0,1fr);justify-items:center;padding-top:26px}.org-r.one.first{padding-top:0}.org-r.one>.pcard{width:calc(50% - 17px)}.org-r.one>.org-0{width:min(230px,70%)}.org-r.one:not(.first):before,.org-j:before,.org-j:after{content:"";position:absolute;background:var(--tint);opacity:.45}.org-r.one:not(.first):before{top:0;height:26px;width:2px;left:calc(50% - 1px)}.org-j{position:relative;display:block}.org-j:before{width:2px;left:calc(50% - 1px);top:-24px;bottom:0}.org-r.first>.org-j:before{top:50%}.org-r.last>.org-j:before{bottom:50%}.org-j:after{left:0;right:0;height:2px;top:calc(50% - 1px)}.org-0 .stf-ph{width:96px;height:96px;font-size:36px;box-shadow:0 0 0 3px var(--card),0 0 0 6px #D4A93C}.org-0 .stf-n{font-size:18px;font-weight:800;margin-top:16px}.org-1 .stf-ph{box-shadow:0 0 0 3px var(--card),0 0 0 5px var(--tint)}';document.head.appendChild(st);})();
