/* ===== أكثر من تمرين في الأسبوع، وطاقم التمرين (الحكم والإداري) — «تمريني» فقط =====
   settings/rules/sl = [{d: اليوم (0 الأحد)، t: 'HH:MM'}] مواعيد الأسبوع الثابتة.
   يمكن فتح أكثر من تمرين معًا: openSession() ترجع التمرين «المعروض»، وكل أزرار الإدارة تعمل عليه.
   التمرين المعروض يبقى ثابتًا حتى يبدّله المستخدم أو ينتهي، فلا تُكتب نتيجة في تمرين آخر بالخطأ. */
var SESS_CUR='', SESS_NEW='', SESS_HID=0; // SESS_NEW: تمرين أُنشئ الآن ولم يصل من قاعدة البيانات بعد
function openSessions(){ return sessArr().filter(function(s){return s.status!=='done';}).sort(function(a,b){return startTs(a)-startTs(b)||(a.created||0)-(b.created||0);}); }
// الافتراضي: الجاري الآن، ثم أقرب تمرين لم يمضِ على بدايته يوم كامل، ثم آخر تمرين بدأ ولم يُنهَ
function sessDefault(L){
  var n=Date.now(), live=L.filter(sessLive)[0];
  return live||L.filter(function(s){return n<startTs(s)+86400000;})[0]||L[L.length-1]||null;
}
openSession=function(){
  var L=openSessions(); if(!L.length)return null;
  if(SESS_NEW&&L.some(function(s){return s.id===SESS_NEW;})){ SESS_CUR=SESS_NEW; SESS_NEW=''; }
  var c=L.filter(function(s){return s.id===SESS_CUR;})[0]; if(c)return c;
  c=sessDefault(L); if(ready)SESS_CUR=c.id; return c;
};
function sessPick(id,tab){ SESS_CUR=id; closeModal(); if(tab)go(tab); else render(); window.scrollTo(0,0); }
// بعد غياب طويل عن التطبيق يرجع للتمرين المناسب للوقت (إذا ما فيه نافذة مفتوحة)
document.addEventListener('visibilitychange',function(){
  if(document.hidden){ SESS_HID=Date.now(); return; }
  if(SESS_HID&&Date.now()-SESS_HID>1800000&&!document.getElementById('ov').classList.contains('show')&&openSessions().length>1){ SESS_CUR=''; try{render();}catch(e){} }
});
function sessLive(s){ return liveState(s)==='live'&&Date.now()-startTs(s)<6*3600000; }
function sessDay(s){ return DAYS_AR[parseD(s.date).getDay()]; }
// شريط التنقل أعلى صفحة التمرين
function sessBarH(s,C){
  var L=openSessions(); if(L.length<2&&!C)return '';
  return '<div class="ss-bar" id="sessBar">'+(L.length>1?L.map(function(x){return '<button class="cap'+(x.id===s.id?' on':'')+'" data-sid="'+x.id+'" onclick="sessPick(\''+x.id+'\')">'+sessDay(x)+' <span class="num">'+parseD(x.date).getDate()+'</span>'+(sessLive(x)?' <i class="tm-dot"></i>':'')+'</button>';}).join(''):'')+
    (C?'<button class="cap ss-add" id="sessAdd" onclick="openNewSession()">'+ic('plus','xs')+'تمرين آخر</button>':'')+'</div>';
}
// الرئيسية: بقية التمارين المفتوحة
function sessOthersH(os){
  var L=openSessions().filter(function(s){return s.id!==os.id;}), me=myId(); if(!L.length)return '';
  return '<div class="ss-h">تمارين أخرى</div><div class="card" id="sessOthers">'+L.map(function(s){var mine=!isCoach&&me&&s.att[me], st=liveState(s);
    return '<div class="cell tap" data-sid="'+s.id+'" onclick="sessPick(\''+s.id+'\''+(isCoach?',\'session\'':'')+')">'+dateTile(s.date)+'<div class="body"><div class="t">'+sessDay(s)+' · '+fmtStart(s)+'</div><div class="s">'+(sessLabel(s)?esc(sessLabel(s)):'تمرين')+(sessLive(s)?' · <b style="color:var(--red)">مباشر</b>':st==='live'?' · لم يُنهَ بعد':st==='ended'?' · انتهت المباراة':'')+(mine?' · <span style="color:var(--green)">أنت في القائمة</span>':'')+'</div></div>'+chev()+'</div>';}).join('')+'</div>'+
    (isCoach?'':L.map(selfCiH).join(''));
}
// التصويت: إذا كان مفتوحًا لتمرينين، يظهر أولًا التمرين الذي لعبه ولم يصوّت فيه
voteSession=function(){
  var me=myId(), L=sessArr().filter(voteOpen).sort(function(a,b){return voteStart(b)-voteStart(a);});
  return L.filter(function(s){return me&&inSess(s,me)&&!s.votes[me];})[0]||L.filter(function(s){return me&&inSess(s,me);})[0]||L[0]||null;
};
updSessions=function(){ return openSessions().filter(function(s){return s.upd&&s.updAt;}).reverse().concat(doneSessions().filter(function(s){return s.upd;})); };

/* ---------- مواعيد الأسبوع ---------- */
function weekSlots(){
  var r=rulesRaw(), L=r.sl?vals(r.sl):(r.dy>=0&&r.dy<=6?[{d:r.dy,t:r.tm||''}]:[]);
  return L.filter(function(x){return x&&x.d>=0&&x.d<=6;}).map(function(x){return {d:+x.d,t:/^\d\d:\d\d$/.test(x.t||'')?x.t:'20:00'};}).sort(function(a,b){return a.d-b.d||a.t.localeCompare(b.t);});
}
function weekSave(L){ put('settings/rules/sl',L.length?L.sort(function(a,b){return a.d-b.d||a.t.localeCompare(b.t);}):null); if(rulesRaw().dy!=null||rulesRaw().tm!=null)putMany({'settings/rules/dy':null,'settings/rules/tm':null}); }
function weekAdd(){ var L=weekSlots(), d=L.length?(L[L.length-1].d+2)%7:(function(){var s=sessArr().sort(function(a,b){return startTs(b)-startTs(a);})[0];return s?parseD(s.date).getDay():6;})();
  if(L.length>=7){toast('⚠️ 7 مواعيد في الأسبوع كحد أقصى');return;} L.push({d:d,t:L.length?L[L.length-1].t:nextSessDefaults().time}); weekSave(L); }
function weekSet(i,k,v){ var L=weekSlots(); if(!L[i]||(k==='t'&&!/^\d\d:\d\d$/.test(v)))return; L[i][k]=k==='d'?+v:v; weekSave(L); }
function weekDel(i){ var L=weekSlots(); L.splice(i,1); weekSave(L); }
// أول موعد بعد وقت معيّن. free: يتجاوز المواعيد التي أُنشئ لها تمرين
function weekNext(after,free){
  var L=weekSlots(), x=new Date(after), cnt0={}; if(!L.length)return null; x.setHours(0,0,0,0);
  if(free)sessArr().forEach(function(s){cnt0[s.date]=(cnt0[s.date]||0)+1;});
  for(var g=0;g<400;g++){ var ds=fmtD(x), D=L.filter(function(s){return s.d===x.getDay();});
    for(var i=free?(cnt0[ds]||0):0;i<D.length;i++){ if(startTs({date:ds,time:D[i].t})>after)return {date:ds,time:D[i].t}; }
    x.setDate(x.getDate()+1); }
  return null;
}
function weekTxt(){ var L=weekSlots(); return L.length?L.map(function(x){return DAYS_AR[x.d];}).filter(function(x,i,a){return a.indexOf(x)===i;}).join(' و'):''; }
function weekHtml(){
  var L=weekSlots();
  return L.map(function(x,i){return '<div class="rl-row ss-slot" data-i="'+i+'"><select class="field" aria-label="اليوم" onchange="weekSet('+i+',\'d\',this.value)">'+DAYS_AR.map(function(d,k){return '<option value="'+k+'"'+(k===x.d?' selected':'')+'>'+d+'</option>';}).join('')+'</select><input class="field" type="time" aria-label="الوقت" value="'+x.t+'" onchange="weekSet('+i+',\'t\',this.value)"><button class="ss-del" aria-label="حذف الموعد" onclick="weekDel('+i+')">'+ic('trash','s')+'</button></div>';}).join('')+
    (L.length?'':'<div class="rl-row"><b>لا توجد مواعيد ثابتة</b><span>التمرين الجديد يأخذ يوم ووقت آخر تمرين.</span></div>')+
    '<div class="cell tap" id="weekAdd" onclick="weekAdd()"><div class="body"><div class="t" style="color:var(--tint);font-weight:700">+ إضافة موعد في الأسبوع</div></div></div>';
}
// فريق الشهر يظهر بعد آخر تمرين في الشهر: الموعد القادم من الجدول، وبدون جدول بعد أسبوع
function weekAfter(s){ var n=weekNext(startTs(s)); return n?startTs(n):startTs(s)+7*86400000; }

/* ---------- الإداري: يختاره مجلس الإدارة لكل تمرين (اسم وصورة، بدون صلاحيات) ---------- */
function mgrOf(s){ if(!s)return null; if(s.mgr&&P(s.mgr))return {id:s.mgr,name:pname(s.mgr)}; var n=String(s.mgrName||'').trim(); return n?{name:n}:null; }
function staffHTML(s,C){
  var one=function(id,r,t,icon,act){ if(!r&&!C)return '';
    var face=r&&r.id?avatar(r.id):'<span class="avatar">'+(r?esc(r.name.charAt(0)):ic(icon,'s'))+'</span>';
    var click=C?act:r.id?'openPlayer(\''+r.id+'\')':'';
    return '<div class="cell'+(click?' tap':'')+'" id="'+id+'Row"'+(click?' onclick="'+click+'"':'')+'>'+face+'<div class="body"><div class="s">'+t+'</div><div class="t" id="'+id+'Name">'+(r?esc(r.name):'<span class="muted">اختر</span>')+'</div></div></div>'; };
  var h=one('ref',refOf(s),'الحكم','whistle','openRef()')+one('mgr',mgrOf(s),'الإداري','people','openMgr()');
  return h?'<div class="card ss-staff" id="staffCard">'+h+'</div>':'';
}
function openMgr(){
  var s=openSession(); if(!s||!isCoach)return; var r=mgrOf(s), other=!!(r&&!r.id);
  var ps=playersArr().slice().sort(function(a,b){return a.name.localeCompare(b.name,'ar');});
  openModal(mh('إداري التمرين')+'<div class="card pad"><select class="field" id="mgrSel" onchange="document.getElementById(\'mgrBox\').style.display=this.value===\'__other\'?\'block\':\'none\'"><option value="">بدون إداري</option>'+
    ps.map(function(p){return '<option value="'+p.id+'"'+(r&&r.id===p.id?' selected':'')+'>'+esc(p.name)+'</option>';}).join('')+'<option value="__other"'+(other?' selected':'')+'>شخص من خارج اللاعبين…</option></select>'+
    '<div id="mgrBox" style="display:'+(other?'block':'none')+';margin-top:10px"><input class="field" id="mgrOther" maxlength="30" placeholder="اسم الإداري" value="'+(other?esc(r.name):'')+'"></div>'+
    '<div class="foot" style="margin-top:8px">يظهر اسمه للاعبين في صفحة التمرين. التعديل يبقى لمن يعرف كلمة سر مجلس الإدارة.</div></div>'+
    '<div class="m-foot"><button class="btn" id="mgrSave" onclick="saveMgr(\''+s.id+'\')">حفظ</button></div>');
}
function saveMgr(sid){
  var v=document.getElementById('mgrSel').value, m={}, b='sessions/'+sid+'/', n=v==='__other'?document.getElementById('mgrOther').value.trim():'';
  if(v==='__other'&&!n){toast('⚠️ اكتب اسم الإداري');return;}
  m[b+'mgr']=v&&v!=='__other'?v:null; m[b+'mgrName']=n||null;
  putMany(m); closeModal(); toast(v?'تم حفظ الإداري':'تم إلغاء الإداري');
}
(function(){var st=document.createElement('style');st.textContent='.ss-bar{display:flex;gap:8px;overflow-x:auto;margin:0 0 12px;padding:2px 0;scrollbar-width:none}.ss-bar::-webkit-scrollbar{display:none}.ss-bar .cap{flex:none}.ss-add{color:var(--tint);display:inline-flex;align-items:center;gap:4px}.ss-h{font-size:15px;font-weight:700;color:var(--label2);margin:16px 4px 8px}.ss-staff{display:flex;margin-bottom:12px}.ss-staff .cell{flex:1;min-width:0;padding:10px 12px}.ss-staff .cell+.cell{border-inline-start:.5px solid var(--sep)}.ss-staff .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ss-slot{display:flex;gap:10px;align-items:center}.ss-slot .field{margin-top:0!important;flex:1.35;min-width:0;padding-inline:10px}.ss-slot select.field{flex:1;padding-left:28px;background-position:10px 50%}.ss-del{flex:none;width:40px;height:40px;border:none;border-radius:50%;background:var(--fill);color:var(--red);display:inline-flex;align-items:center;justify-content:center}';document.head.appendChild(st);})();
