/* ===== طبقة الرياضات (تُحقن في sports.html وقت البناء من sports-layer.js) ===== */
var SPORT_CROWD_Q=null;
var SPORTS = {
  football:{ar:'كرة القدم',ic:'⚽',defPos:'CM',sbxPos:['GK','CB','CM','ST','LW','RB','CM','ST','CB','RW'],cfg:false},
  volleyball:{defSize:6,ar:'الكرة الطائرة',ic:'🏐',defPos:'OH',sbxPos:['SET','OH','MB','OPP','LIB','OH','MB','OPP','SET','OH'],cfg:true,
    POS:{SET:{ar:'معدّ'},OH:{ar:'ضارب جناح'},OPP:{ar:'ضارب معاكس'},MB:{ar:'صاد وسط'},LIB:{ar:'ليبرو'},BK:{ar:'خلفي'}},
    POS_ORDER:['SET','OH','OPP','MB','LIB','BK'],
    POS_GROUP:{SET:'mid',OH:'att',OPP:'att',MB:'def',LIB:'gk',BK:'gk'},
    ATTR:{sho:'الضرب',dri:'الإرسال',def:'الاستقبال',pas:'الإعداد',phy:'الصد'},
    ATTR_KEYS:['sho','dri','def','pas','phy'],
    CROWD_Q:{sho:'مين أقوى ضارب؟',dri:'مين أقوى في الإرسال؟',def:'مين أفضل في الاستقبال؟',pas:'مين أفضل معدّ؟',phy:'مين أقوى في الصد؟'},
    W:{SET:{pas:.5,def:.2,dri:.2,phy:.05,sho:.05}, OH:{sho:.45,def:.25,dri:.2,phy:.1}, OPP:{sho:.55,phy:.2,dri:.15,def:.1}, MB:{phy:.45,sho:.35,dri:.1,def:.1}, LIB:{def:.6,pas:.3,dri:.1}, BK:{def:.5,dri:.25,pas:.25}},
    FORMS:{4:{'4':[['LIB','SET'],['OH','MB']]}, 5:{'5':[['LIB','SET'],['OH','MB','OPP']]}, 6:{'5-1':[['OH','LIB','SET'],['OH','MB','OPP']], '6-2':[['OH','LIB','SET'],['MB','OPP','SET']], 'تشكيلتنا':[['BK','LIB','BK'],['OH','SET','OH']]}}},
  padel:{defSize:2,ar:'البادل',ic:'🎾',defPos:'RT',sbxPos:['RT','LF','RT','LF','RT','LF','RT','LF','RT','LF'],cfg:true,
    POS:{RT:{ar:'يمين (درايف)'},LF:{ar:'يسار (ريفيس)'}},
    POS_ORDER:['RT','LF'],
    POS_GROUP:{RT:'att',LF:'def'},
    ATTR:{pac:'السرعة',sho:'السمّاشة',pas:'التحكم والدقة',dri:'الإرسال والفالي',def:'الدفاع بالجدار',phy:'اللياقة'},
    ATTR_KEYS:['pac','sho','pas','dri','def','phy'],
    CROWD_Q:{pac:'مين أسرع في الملعب؟',sho:'مين أقوى في السمّاشة؟',pas:'مين أدق وأكثر تحكمًا؟',dri:'مين أفضل في الإرسال والفالي؟',def:'مين أفضل في الدفاع بالجدار؟',phy:'مين لياقته أعلى؟'},
    W:{RT:{sho:.3,pac:.2,dri:.2,pas:.15,phy:.1,def:.05}, LF:{def:.3,pas:.25,phy:.15,dri:.15,sho:.1,pac:.05}},
    FORMS:{1:{'فردي':[['RT']]}, 2:{'زوجي':[['LF','RT']]}}}
};
(function(){
  var c=SPORTS[SPORT]; if(!c||!c.cfg)return;
  POS=c.POS; POS_ORDER=c.POS_ORDER; POS_GROUP=c.POS_GROUP; ATTR=c.ATTR; ATTR_KEYS=c.ATTR_KEYS; W=c.W; FORMS=c.FORMS; OLD_POS={};
  TRAITS=[]; TRAIT_POS={}; SPORT_CROWD_Q=c.CROWD_Q||null;
})();
var SETS_SPORT=(SPORT==='volleyball'||SPORT==='padel');
var SPORT_CAPS=[['all','الكل'],['gk','حراس'],['def','دفاع'],['mid','وسط'],['att','هجوم']], SPORT_GROUPS=[['gk','حراس المرمى'],['def','الدفاع'],['mid','الوسط'],['att','الهجوم']];
if(SPORT==='volleyball'){ SPORT_CAPS=[['all','الكل'],['att','ضاربون'],['def','صادّون'],['mid','معدّون'],['gk','ليبرو وخلفي']]; SPORT_GROUPS=[['att','الضاربون'],['def','الصادّون'],['mid','المعدّون'],['gk','الليبرو والخلفيون']]; }
if(SPORT==='padel'){ SPORT_CAPS=[['all','الكل'],['att','يمين'],['def','يسار']]; SPORT_GROUPS=[['att','يمين (درايف)'],['def','يسار (ريفيس)']]; }
var DEFSIZE=SPORTS[SPORT].defSize||7, DEFPOS=SPORTS[SPORT].defPos, SBX_POS=SPORTS[SPORT].sbxPos;
function sportMenu(){
  var h=mh('الرياضة والمجموعة'), row=function(id,color,icon,t,sub,act){return '<div class="cell tap ind" id="'+id+'" onclick="'+act+'">'+tile(color,icon)+'<div class="body"><div class="t">'+t+'</div>'+(sub?'<div class="s">'+sub+'</div>':'')+'</div>'+chev()+'</div>';};
  h+='<div class="gh sm-gh"><h2>الرياضة</h2></div><div class="card">'+Object.keys(SPORTS).map(function(k){
    var s=SPORTS[k], soon=SOON.indexOf(k)>=0, on=k===SPORT;
    return '<div class="cell tap sp-row'+(soon?' soon':'')+'" '+(soon?'data-soon="'+k+'" aria-disabled="true" onclick="soonMsg(\''+k+'\')"':'data-sport="'+k+'" onclick="'+(on?'closeModal()':'setSport(\''+k+'\')')+'"')+'><span class="sp-ic">'+s.ic+'</span><div class="body"><div class="t">'+s.ar+'</div></div>'+
      (soon?'<span class="sp-tag">قريبًا</span>':on?'<span class="sp-tag on">✓ مفتوحة الآن</span>':chev())+'</div>';}).join('')+'</div>';
  if(GID!=='local'){
    h+='<div class="gh sm-gh"><h2 id="grpTitle">مجموعة «'+esc(GROUP.name)+'»</h2></div><div class="card">'+
      row('grpShare','#34C759','upl','ادعُ لاعبيك','الرابط وصور التثبيت ومقطع الشرح','grpShare()')+
      (isCoach?row('guideRow','#5856D6','clock','دليل الإدارة','مقطع شرح، ومتى ترسل كل صورة','closeModal();guideOpen()'):'')+
      row('grpSwitch','#0A84FF','people','الانتقال إلى مجموعة أخرى','','grpSwitch()')+'</div>';
    if(isCoach) h+='<div class="gh sm-gh"><h2>كلمات السر</h2></div><div class="card">'+
      row('grpPass','#FF9500','unlock','تغيير كلمة سر الدخول','الكلمة التي تعطيها للاعبين','closeModal();setTimeout(grpPassForm,250)')+
      row('grpCPass','#FF3B30','lock','تغيير كلمة سر مجلس الإدارة','تُخرج كل من يعرف الكلمة القديمة','closeModal();setTimeout(grpCoachPassForm,250)')+'</div>'+
      '<div class="card" style="margin-top:16px">'+row('grpDel','#FF3B30','trash','حذف المجموعة','تُحذف المجموعة وكل بياناتها نهائيًا','closeModal();grpDelForm()')+'</div>';
  }
  if(!SOON.length) h+='<div class="foot">لكل رياضة لاعبوها وتمارينها. ومن يلعب أكثر من رياضة يتغيّر اسمه وصورته فيها كلها.</div>';
  openModal(h);
}
function soonMsg(k){ toast(SPORTS[k].ic+' '+SPORTS[k].ar+' قريبًا'); }
function setSport(k){ if(!SPORTS[k])return; if(SOON.indexOf(k)>=0){soonMsg(k);return;} try{localStorage.setItem('saff_sp_sport',k);}catch(e){} location.reload(); }
/* تسجيل اللاعب في كل رياضة يدوي من مجلس الإدارة. التعديل على اللاعب (الاسم، الصورة، العمر...) ينعكس فقط على الرياضات اللي هو مسجّل فيها أصلاً.
   إضافة لاعب جديد وحذفه ما ينعكسان على أي رياضة ثانية أبداً. */
var SHARED_F=['name','num','age','bday','pv','hidden'];
function mirrorMap(map){
  if(mode!=='cloud'||/\/sandbox$/.test(ROOT))return;
  var ids={};
  Object.keys(map).forEach(function(path){var m=path.match(/^(?:players|photos|pins|phones)\/([^\/]+)/); if(m)ids[m[1]]=1;});
  var idList=Object.keys(ids); if(!idList.length)return;
  Object.keys(SPORTS).forEach(function(sp){
    if(sp===SPORT)return; var base='tm/'+GID+'/'+sp;
    Promise.all(idList.map(function(id){return db.ref(base+'/players/'+id).once('value').then(function(sn){return sn.exists()?id:null;}).catch(function(){return null;});})).then(function(ex){
      var has={}; ex.forEach(function(id){if(id)has[id]=1;}); var upd={}, any=false;
      Object.keys(map).forEach(function(path){
        var m=path.match(/^(players|photos|pins|phones)\/([^\/]+)(?:\/(.+))?$/); if(!m||!has[m[2]])return;
        var v=map[path]; if(v===undefined)v=null;
        if(m[1]==='players'){
          if(!m[3]){ if(v===null)return; SHARED_F.forEach(function(f){ upd['players/'+m[2]+'/'+f]=(v[f]!==undefined?v[f]:null); any=true; }); }
          else if(SHARED_F.indexOf(m[3])>=0){ upd[path]=v; any=true; }
        } else if(v!==null){ upd[path]=v; any=true; }
      });
      if(any) db.ref(base).update(upd).catch(function(e){console.warn(e);});
    });
  });
}
// أيقونة الرياضة جنب الاسم تبقى بألوانها (العنوان ملوّن بتدرّج أخضر كان يغطّيها ويخليها دائرة خضراء)
(function(){var st=document.createElement('style');st.textContent='.sm-gh{margin-top:20px}.sm-gh h2{font-size:17px}.sp-ic{flex:none;width:40px;height:40px;border-radius:12px;background:var(--fill);display:flex;align-items:center;justify-content:center;font-size:23px}.sp-tag{flex:none;background:var(--fill);color:var(--label2);font-size:13px;font-weight:800;padding:4px 12px;border-radius:999px}.sp-tag.on{background:none;color:var(--green);padding:4px 0}.sp-row.soon .sp-ic{opacity:.45}.sp-row.soon .t{color:var(--label2)}#sportIc{color:initial;-webkit-text-fill-color:initial;background:none;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}';document.head.appendChild(st);})();

/* ===================== المجموعات: تطبيق واحد تستخدمه عدة مجموعات =====================
   قائمة المجموعات: tm_groups/<id> = {name, created, ch: بصمة كلمة سر مجلس الإدارة}
   بيانات كل مجموعة: tm/<id>/<الرياضة>/... */
var GROUP={id:GID,name:GID==='local'?'تمريني':'',ch:'',jh:''};
function grpHash(gid,code){var x='tm-coach|'+gid+'|'+code+'|saff',h1=0x811c9dc5,h2=5381;for(var i=0;i<x.length;i++){var c=x.charCodeAt(i);h1=Math.imul(h1^c,16777619)>>>0;h2=(Math.imul(h2,33)+c)>>>0;}return h1.toString(16)+'.'+h2.toString(16);}
function coachOk(v){ if(GID==='local')return v===COACH_CODE; return !!GROUP.ch&&grpHash(GID,v)===GROUP.ch; }
function applyGroupName(){ var e=document.getElementById('grpName'); if(e&&GROUP.name)e.textContent=GROUP.name; if(GROUP.name&&GID!=='local')document.title=GROUP.name+' · تمريني'; }
function grpDb(cb,fail){
  try{ if(!firebase.apps.length)firebase.initializeApp(firebaseConfig); db=firebase.database(); }catch(e){ fail&&fail(e); return; }
  var u=null; try{u=firebase.auth().currentUser;}catch(e){}
  if(u)return cb();
  firebase.auth().signInAnonymously().then(function(){cb();}).catch(function(e){ fail&&fail(e); });
}
function grpGo(gid){ try{localStorage.setItem('saff_sp_group',gid);}catch(e){} location.href=location.pathname+'?g='+encodeURIComponent(gid); }
function grpOv(){
  var o=document.getElementById('grpOv');
  if(!o){ o=document.createElement('div'); o.id='grpOv'; o.style.cssText='position:fixed;inset:0;z-index:200;background:var(--bg);overflow:auto;padding:28px 16px calc(28px + env(safe-area-inset-bottom))'; document.body.appendChild(o); }
  var l=document.getElementById('loading'); if(l)l.style.display='none';
  return o;
}
function showGroups(msg){
  var o=grpOv();
  try{ msg=msg||sessionStorage.getItem('saff_sp_msg'); sessionStorage.removeItem('saff_sp_msg'); }catch(e){}
  o.innerHTML='<div class="wrap"><div style="text-align:center"><img id="grpLogo" src="icon-sports-192.png?v=3" alt="" style="width:84px;height:84px;border-radius:20px;display:inline-block"></div><h1 style="text-align:center;margin:10px 0 4px;font-size:30px">تمريني</h1>'+
    '<p class="foot" style="text-align:center;margin:0 0 16px">'+esc(msg||'اختر مجموعتك، أو أنشئ مجموعة جديدة.')+'</p>'+
    '<div id="grpList"><div class="card"><div class="cell"><div class="body"><div class="s" style="text-align:center">جارِ التحميل…</div></div></div></div></div>'+
    '<button class="btn block" id="grpNew" style="margin-top:16px" onclick="grpForm()">+ إنشاء مجموعة جديدة</button>'+admListH()+'</div>';
  grpDb(function(){
    secInit().then(function(){return db.ref('tm_groups').once('value');}).then(function(sn){
      var v=sn.val()||{}, list=Object.keys(v).filter(function(k){return v[k]&&v[k].name;}).map(function(k){return {id:k,name:v[k].name,created:v[k].created||0,lock:!!(v[k].jh||v[k].lk)};}).sort(function(a,b){return a.name.localeCompare(b.name,'ar');});
      window._grpList=list; grpRender();
      Object.keys(v).reduce(function(p,k){return p.then(function(){return secMigrate(k,v[k]);});},Promise.resolve()).catch(function(e){console.warn(e);});
    }).catch(function(e){ console.error(e); var g=document.getElementById('grpList'); if(g)g.innerHTML='<div class="card"><div class="cell"><div class="body"><div class="s" style="text-align:center;color:var(--red)">تعذّر تحميل المجموعات. تأكد من الإنترنت وحدّث الصفحة.</div></div></div></div>'; });
  },function(e){ console.error(e); var g=document.getElementById('grpList'); if(g)g.innerHTML='<div class="card"><div class="cell"><div class="body"><div class="s" style="text-align:center;color:var(--red)">تعذّر الاتصال بقاعدة البيانات.</div></div></div></div>'; });
}
function grpRender(){
  var g=document.getElementById('grpList'), all=window._grpList||[]; if(!g)return;
  g.innerHTML=(all.length?'<div class="search" style="margin-bottom:12px">'+ic('search','s')+'<input id="grpQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث عن مجموعتك" oninput="grpRows()"></div>':'')+'<div id="grpRows"></div>';
  grpRows();
}
function grpRows(){ // تتغيّر الصفوف فقط، فتبقى لوحة المفاتيح مفتوحة أثناء البحث
  var g=document.getElementById('grpRows'), qi=document.getElementById('grpQ'), q=nmAr(qi?qi.value:''); if(!g)return;
  var list=(window._grpList||[]).filter(function(x){return !q||qHit(x.name,qi.value);});
  g.innerHTML=(list.length?'<div class="card">'+list.map(function(x){return '<div class="cell tap grprow" data-id="'+esc(x.id)+'" onclick="grpGo(\''+esc(x.id)+'\')"><div class="body"><div class="t">'+(x.lock?'🔒 ':'')+esc(x.name)+'</div></div><span class="v" style="color:var(--label3)">‹</span></div>';}).join('')+'</div>':
    '<div class="card"><div class="cell"><div class="body"><div class="s" style="text-align:center">'+(q?'لا توجد مجموعة بهذا الاسم':'ما فيه مجموعات بعد. أنشئ أول مجموعة!')+'</div></div></div></div>');
}
// حذف المجموعة نهائياً (من داخل المجموعة فقط، بطلب المستخدم): يحتاج كلمة سر مجلس إدارتها، وقاعدة البيانات نفسها تتحقق منها
function grpDelForm(){
  if(!isCoach||GID==='local')return; var o=grpOv();
  o.innerHTML='<div class="wrap"><h1 style="text-align:center;margin:6px 0 16px;font-size:26px">حذف مجموعة</h1>'+
    '<div class="card"><div class="cell"><div class="body"><div class="t" id="gdName">«'+esc(GROUP.name)+'»</div><div class="s" style="margin-top:4px;line-height:1.6;white-space:normal">سيُحذف كل ما فيها: اللاعبون وصورهم والتمارين والنتائج. لا يمكن استرجاعها بعد الحذف.</div></div></div></div>'+
    (isAdmin()?'<span class="lbl">أنت مدير التطبيق. اكتب اسم المجموعة للتأكيد</span><input class="field" id="gdc" maxlength="30" autocomplete="off">':
    '<span class="lbl">كلمة سر مجلس إدارة هذه المجموعة</span><input class="field num" id="gdc" type="tel" inputmode="numeric" maxlength="12" dir="ltr" autocomplete="off">')+
    '<div class="notice banner show" id="gErr" style="display:none;margin-top:10px"></div>'+
    '<button class="btn danger block" id="gdGo" style="margin-top:16px" onclick="grpDelete()">حذف نهائيًا</button>'+
    '<button class="btn gray block" id="gdBack" style="margin-top:10px" onclick="document.getElementById(\'grpOv\').remove()">إلغاء</button></div>';
  o.scrollTop=0;
}
function grpDelete(){
  var gid=GID, v=(document.getElementById('gdc').value||'').trim(), h=grpHash(gid,v), b=document.getElementById('gdGo'), name=document.getElementById('gdName').textContent;
  if(isAdmin()){ if(nmAr(v)!==nmAr(GROUP.name)){ grpErr('الاسم غير مطابق. اكتب اسم المجموعة كما يظهر أعلى الصفحة.'); return; } }
  else if(!v){ grpErr('اكتب كلمة سر مجلس الإدارة.'); return; }
  b.disabled=true;
  var stop=function(m){ b.disabled=false; grpErr(m); };
  var check=isAdmin()?(function(){ return Promise.resolve('ok'); }):SEC.on?(function(){ return secClaim('c',h); }):
    function(){ return db.ref('tm_groups/'+gid).once('value').then(function(sn){ return (sn.val()||{}).ch===h?'ok':'bad'; }); };
  check().then(function(r){
    if(r!=='ok'){ stop(SEC_MSG[r]); return; }
    var m={}; m['tm_groups/'+gid]=null; m['tm/'+gid]=null; if(SEC.on)m['tm_secrets/'+gid]=null; // دفعة وحدة: كلها تنحذف أو لا شيء
    return db.ref().update(m).then(function(){
      snapWipe();
      ['coach_','join_','ch_'].forEach(function(k){secLs('saff_sp_'+k+gid,null);});
      if(secLs('saff_sp_group')===gid)secLs('saff_sp_group',null);
      try{sessionStorage.setItem('saff_sp_msg','تم حذف المجموعة '+name+'.');}catch(e){}
      location.href=location.pathname;
    },function(e){ if(!secDenied(e))throw e; stop((isAdmin()?'':'كلمة السر صحيحة، لكن ')+'قاعدة البيانات لا تسمح بالحذف بعد. يجب نشر قواعد الحماية الجديدة أولًا.'); });
  }).catch(function(e){ console.error(e); stop('تعذّر الاتصال. تأكد من الإنترنت.'); });
}
function grpForm(){
  var o=grpOv();
  o.innerHTML='<div class="wrap"><h1 style="text-align:center;margin:6px 0 16px;font-size:26px">مجموعة جديدة</h1>'+
    '<span class="lbl">اسم المجموعة</span><input class="field" id="gn" maxlength="30" placeholder="مثال: شباب الحي">'+
    '<span class="lbl">كلمة سر دخول المجموعة (للاعبين، 4 أحرف أو أكثر)</span><input class="field" id="gj" maxlength="20" dir="ltr" placeholder="مثال: 1234"><div class="foot">تعطيها للاعبين، وما يدخل المجموعة إلا من يعرفها.</div>'+
    '<span class="lbl">كلمة سر مجلس الإدارة (4 أرقام أو أكثر)</span><input class="field num" id="gc" type="tel" inputmode="numeric" maxlength="12" dir="ltr" placeholder="مثال: 2468">'+
    '<div class="foot">من يعرف هذي الكلمة يقدر يضيف ويعدّل في مجموعتك. لا تعطيها للاعبين، وخلها غير كلمة الدخول، وتذكّرها: ما فيه طريقة لاسترجاعها.</div>'+
    '<div class="notice banner show" id="gErr" style="display:none;margin-top:10px"></div>'+
    '<button class="btn block" id="gSave" style="margin-top:16px" onclick="grpCreate()">إنشاء المجموعة</button>'+
    '<button class="btn gray block" id="gBack" style="margin-top:10px" onclick="showGroups()">رجوع</button></div>';
}
function grpErr(m){var e=document.getElementById('gErr'); if(e){e.style.display='block'; e.innerHTML='<div class="body"><b>تنبيه</b>'+esc(m)+'</div>';}}
function grpCreate(){
  var name=(document.getElementById('gn').value||'').trim(), code=(document.getElementById('gc').value||'').trim(), jcode=(document.getElementById('gj').value||'').trim();
  if(name.length<2){grpErr('اكتب اسماً للمجموعة (حرفين على الأقل).');return;}
  if(jcode.length<4){grpErr('كلمة سر دخول المجموعة 4 أحرف أو أكثر.');return;}
  if(code.length<4){grpErr('كلمة سر مجلس الإدارة 4 أرقام أو أكثر.');return;}
  if(code===jcode){grpErr('كلمة الدخول وكلمة الإدارة لازم تكون مختلفتين.');return;}
  if((window._grpList||[]).some(function(x){return x.name===name;})){grpErr('فيه مجموعة بنفس هذا الاسم. غيّر الاسم.');return;}
  var b=document.getElementById('gSave'); b.disabled=true;
  var gid='g'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  grpDb(function(){
    var ch=grpHash(gid,code), jh=grpHash(gid,'join|'+jcode), m={};
    secInit().then(function(){
      if(!SEC.on)return db.ref('tm_groups/'+gid).set({name:name,created:Date.now(),ch:ch,jh:jh});
      m['tm_groups/'+gid]={name:name,created:Date.now(),lk:true}; m['tm_secrets/'+gid+'/ch']=ch; m['tm_secrets/'+gid+'/jh']=jh;
      return db.ref().update(m);
    }).then(function(){
      try{localStorage.setItem('saff_sp_coach_'+gid,'1');localStorage.setItem('saff_sp_ch_'+gid,ch);localStorage.setItem('saff_sp_join_'+gid,jh);}catch(e){}   // منشئ المجموعة يصير مجلس إدارتها
      try{localStorage.setItem('saff_sp_group',gid);}catch(e){} grpSharePage(gid,name,jcode);
    }).catch(function(e){ console.error(e); b.disabled=false; grpErr('تعذّر إنشاء المجموعة. تأكد أنك نشرت قواعد Firebase الجديدة.'); });
  },function(){ b.disabled=false; grpErr('تعذّر الاتصال بقاعدة البيانات.'); });
}
/* ---------- «ادعُ لاعبيك»: الرابط وصورة التثبيت ومقطع الشرح. تظهر أول ما تنشأ المجموعة، ومن داخلها في أي وقت ---------- */
var SHARE_FILES={img:['tamrini-install.jpg?v=4','image/jpeg','tamrini-install.jpg'],and:['tamrini-install-android.jpg?v=4','image/jpeg','tamrini-install-android.jpg'],vid:['tamrini-video.mp4?v=3','video/mp4','tamrini-video.mp4'],guide:['tamrini-guide.mp4','video/mp4','tamrini-guide.mp4']}, SHARE_READY={};
function grpUrl(gid){ return location.origin+location.pathname+'?g='+encodeURIComponent(gid); }
function grpShare(){ closeModal(); grpSharePage(GID,GROUP.name,''); }
function grpSharePage(gid,name,jcode){ // jcode: كلمة الدخول، نعرفها فقط لحظة الإنشاء (المحفوظ بصمتها)
  var o=grpOv(), url=grpUrl(gid), isNew=!!jcode, card=function(t,s,body,btn){return '<div class="card gs-card"><div class="gs-t">'+t+'</div><div class="gs-s">'+s+'</div>'+body+btn+'</div>';};
  window._gs={url:url,text:'انضم إلى مجموعة «'+name+'» في تطبيق تمريني'+(jcode?'\nكلمة سر الدخول: '+jcode:'')};
  o.innerHTML='<div class="wrap"><div style="text-align:center;font-size:48px">'+(isNew?'🎉':'📣')+'</div><h1 style="text-align:center;margin:6px 0 4px;font-size:26px" id="gsTitle">'+(isNew?'مجموعة «'+esc(name)+'» جاهزة':'ادعُ لاعبيك')+'</h1>'+
    '<p class="foot" style="text-align:center;margin:0 0 16px">'+(isNew?'أرسلها إلى فريقك ليبدؤوا.':'كل ما يحتاجه اللاعب ليدخل مجموعة «'+esc(name)+'».')+'</p>'+
    card('1. رابط المجموعة',jcode?'تُرسل معه كلمة سر الدخول: <b dir="ltr" id="gsCode">'+esc(jcode)+'</b>':'أرسل معه كلمة سر الدخول، فاللاعب الجديد يحتاجها.','<div class="gs-url" id="gsUrl" dir="ltr">'+esc(url)+'</div>',
      '<div class="gs-b"><button class="btn" id="gsLink" onclick="gsLink()">مشاركة الرابط</button><button class="btn gray" id="gsCopy" onclick="gsCopy()">نسخ</button></div>')+
    card('2. صورة التثبيت للآيفون','ست خطوات لمن جواله آيفون.','<img class="gs-img" src="'+SHARE_FILES.img[0]+'" alt="خطوات تثبيت تمريني على الآيفون">','<div class="gs-b"><button class="btn tinted" id="gsImg" onclick="gsFile(\'img\')">مشاركة الصورة</button></div>')+
    card('3. صورة التثبيت للأندرويد','ست خطوات لمن جواله سامسونج أو أي جوال أندرويد آخر.','<img class="gs-img" id="gsAndImg" src="'+SHARE_FILES.and[0]+'" alt="خطوات تثبيت تمريني على الأندرويد">','<div class="gs-b"><button class="btn tinted" id="gsAnd" onclick="gsFile(\'and\')">مشاركة الصورة</button></div>')+
    card('4. مقطع شرح التطبيق','في 38 ثانية يتعرّف اللاعب على أهم ما في التطبيق.','<video class="gs-vid" id="gsVideo" src="'+SHARE_FILES.vid[0]+'" poster="tamrini-video.jpg?v=3" controls playsinline preload="none"></video>','<div class="gs-b"><button class="btn tinted" id="gsVid" onclick="gsFile(\'vid\')">مشاركة المقطع</button></div>')+
    '<button class="btn '+(isNew?'':'gray ')+'block" id="gsEnter" style="margin-top:18px" onclick="'+(isNew?'grpGo(\''+esc(gid)+'\')':'document.getElementById(\'grpOv\').remove()')+'">'+(isNew?'ادخل مجموعتك':'رجوع')+'</button></div>';
  o.scrollTop=0; gsLoad();
}
// الملفات تتحمّل مسبقاً: الآيفون ما يفتح قائمة المشاركة إذا انتظرنا التحميل بعد الضغط
function gsLoad(keys){ (keys||['img','and','vid']).forEach(function(k){ if(SHARE_READY[k])return; var f=SHARE_FILES[k];
  fetch(f[0]).then(function(r){if(!r.ok)throw Error(r.status);return r.blob();}).then(function(b){SHARE_READY[k]=new File([b],f[2],{type:f[1]});}).catch(function(e){console.warn(e);}); }); }
function gsShare(d,fallback){ if(!navigator.share||(d.files&&!(navigator.canShare&&navigator.canShare(d)))){fallback();return;}
  navigator.share(d).catch(function(e){ if(!e||e.name!=='AbortError')fallback(); }); }
function gsCopy(){ var t=_gs.text+'\n'+_gs.url, bad=function(){toast('⚠️ اضغط على الرابط مطولاً لنسخه');}; try{ navigator.clipboard.writeText(t).then(function(){toast('تم النسخ');},bad); }catch(e){ bad(); } }
function gsLink(){ gsShare({text:_gs.text+'\n'+_gs.url},gsCopy); }
function gsFile(k){ var f=SHARE_FILES[k], save=function(){ var a=document.createElement('a'); a.href=f[0]; a.download=f[2]; document.body.appendChild(a); a.click(); a.remove(); toast('جارِ حفظ الملف، ثم أرسله لفريقك'); };
  if(!SHARE_READY[k]&&navigator.share){ toast('لحظة، الملف يتحمّل. اضغط مرة ثانية'); gsLoad([k]); return; }
  if(!SHARE_READY[k]){ save(); return; } gsShare({files:[SHARE_READY[k]]},save); }
// بطاقة في رئيسية مجلس الإدارة إلى أن يكتمل عدد يكفي لتمرين
function inviteHomeH(){ if(!isCoach||GID==='local'||SBX||playersArr().length>=14)return '';
  return '<div class="sim-hero" id="inviteHome" style="background:linear-gradient(135deg,#0A7D4F,#17A36B);box-shadow:0 8px 20px rgba(10,125,79,.24)" onclick="grpShare()"><div class="sh-ic">📣</div><div class="sh-b"><div class="sh-t">ادعُ لاعبيك</div><div class="sh-s">أرسل لهم الرابط وصور التثبيت ومقطع الشرح</div></div><span class="sh-go" style="color:#0A7D4F">أرسل</span></div>'; }
/* ---------- «دليل الإدارة»: مقطع الشرح ومواعيد إرسال الصور (لمجلس الإدارة فقط) ---------- */
var GUIDE_TIMES=[['رسالة الدعوة','فور إنشاء التمرين'],['التشكيلة','بعد توزيع الفريقين'],['ترتيب التبديل','قبل بداية المباراة، إذا كان هناك بدلاء'],['بعد المباراة','فور نهاية المباراة، وفيها تذكير بالتصويت'],['أفضل لاعب','بعد انتهاء التصويت'],['التقييمات والطاقات','بعد إنهاء التمرين'],['فريق الشهر','بعد إنهاء آخر تمرين في الشهر'],['مرشحو لاعب الشهر','أول يوم في الشهر الجديد']];
function guideOpen(){ if(!isCoach)return;
  lsSet('saff_sp_guide','1'); if(newsSeen().indexOf('guide1')<0)lsSet('saff_sp_news',JSON.stringify(newsSeen().concat(['guide1'])));
  var o=grpOv();
  o.innerHTML='<div class="wrap"><div style="text-align:center;font-size:48px">🎬</div><h1 style="text-align:center;margin:6px 0 4px;font-size:26px" id="guideTitle">دليل الإدارة</h1>'+
    '<p class="foot" style="text-align:center;margin:0 0 16px">هذه الصفحة تظهر لمجلس الإدارة فقط.</p>'+
    '<div class="card gs-card"><div class="gs-t">مقطع الشرح</div><div class="gs-s">خطوات إدارة التمرين من البداية إلى نهاية الشهر، في دقيقتين.</div>'+
      '<video class="gs-vid" id="guideVideo" style="height:420px" src="'+SHARE_FILES.guide[0]+'" poster="tamrini-guide.jpg" controls playsinline preload="none"></video>'+
      '<div class="gs-b"><button class="btn tinted" id="guideShare" onclick="gsFile(\'guide\')">أرسله لإداري آخر</button></div></div>'+
    '<div class="card gs-card" id="guideTimes"><div class="gs-t">متى ترسل كل صورة؟</div>'+GUIDE_TIMES.map(function(x,i){return '<div class="gd-row"><span class="gd-n num">'+(i+1)+'</span><div><b>'+x[0]+'</b><span>'+x[1]+'</span></div></div>';}).join('')+
      '<div class="gd-warn">لا تضغط «إنهاء التمرين» قبل انتهاء التصويت، لأن الإنهاء يغلقه.</div></div>'+
    '<button class="btn gray block" id="guideBack" style="margin-top:18px" onclick="guideClose()">رجوع</button></div>';
  o.scrollTop=0;
}
function guideClose(){ var o=document.getElementById('grpOv'); if(o)o.remove(); render(); }
// بطاقة الرئيسية تبقى إلى أن تُفتح الصفحة أول مرة، وبعدها تجدها في قائمة المجموعة وقائمة المشاركة
function guideHomeH(){ if(!isCoach||SBX||lsGet('saff_sp_guide'))return '';
  return '<div class="sim-hero" id="guideHome" style="background:linear-gradient(135deg,#3F3D9E,#6B69D6);box-shadow:0 8px 20px rgba(88,86,214,.24)" onclick="guideOpen()"><div class="sh-ic">🎬</div><div class="sh-b"><div class="sh-t">دليل الإدارة</div><div class="sh-s">مقطع شرح، ومتى ترسل كل صورة</div></div><span class="sh-go" style="color:#3F3D9E">شاهد</span></div>'; }
function grpSwitch(){ try{localStorage.removeItem('saff_sp_group');}catch(e){} location.href=location.pathname; }
function grpBoot(){
  grpDb(function(){
    secInit().then(function(){return db.ref('tm_groups/'+GID).once('value');}).then(function(sn){
      var g=sn.val();
      if(!g||!g.name){ try{localStorage.removeItem('saff_sp_group');}catch(e){} showGroups('هذي المجموعة غير موجودة. اختر مجموعتك:'); return; }
      GROUP={id:GID,name:g.name,ch:g.ch||'',jh:g.jh||''}; applyGroupName();
      if(SEC.on) return secMigrate(GID,g).then(function(){return secBoot(g);});
      if(g.lk&&!g.jh){ showErr('المجموعة محمية، لكن قواعد الحماية غير منشورة في Firebase.'); return; }
      var saved=null,isC=false; try{saved=localStorage.getItem('saff_sp_join_'+GID);isC=localStorage.getItem('saff_sp_coach_'+GID)==='1';}catch(e){}
      if(GROUP.jh&&saved!==GROUP.jh&&!isC){ grpJoinForm(); return; }
      if(isC&&GROUP.ch)secLs(secKey('c'),GROUP.ch); // حتى لا يُطلب من مجلس الإدارة الدخول من جديد بعد تفعيل الحماية
      startCloud();
    }).catch(function(e){ console.error(e); showErr('تعذّر تحميل المجموعة. تأكد من الإنترنت ثم حدّث الصفحة.'); });
  },function(e){ console.error(e); showErr('تعذّر الاتصال بقاعدة البيانات.'); });
}

function grpJoinForm(msg){
  var o=grpOv();
  o.innerHTML='<div class="wrap"><div style="text-align:center;font-size:54px">🔒</div><h1 style="text-align:center;margin:6px 0 4px;font-size:26px">'+esc(GROUP.name)+'</h1>'+
    '<p class="foot" style="text-align:center;margin:0 0 16px">اكتب كلمة سر دخول المجموعة.</p>'+
    '<input class="field" id="jc" maxlength="20" dir="ltr" placeholder="كلمة سر الدخول" autocomplete="off">'+
    '<div class="notice banner show" id="jErr" style="display:none;margin-top:10px"></div>'+
    '<button class="btn block" id="jGo" style="margin-top:16px" onclick="grpJoin()">دخول</button>'+
    '<button class="btn gray block" id="jBack" style="margin-top:10px" onclick="grpSwitch()">رجوع للمجموعات</button></div>';
  if(msg){var e=document.getElementById('jErr');e.style.display='block';e.innerHTML='<div class="body"><b>تنبيه</b>'+esc(msg)+'</div>';}
  var i=document.getElementById('jc'); i.addEventListener('keydown',function(ev){if(ev.key==='Enter')grpJoin();});
}
function grpJoin(){
  var v=(document.getElementById('jc').value||'').trim(), h=grpHash(GID,'join|'+v);
  if(SEC.on){ if(!v){ grpJoinForm(SEC_MSG.bad); return; }
    document.getElementById('jGo').disabled=true;
    secClaim('j',h).then(function(r){ if(r==='ok')grpEnter(h); else grpJoinForm(SEC_MSG[r]); }).catch(function(e){ console.error(e); grpJoinForm('تعذّر الاتصال. تأكد من الإنترنت.'); });
    return; }
  if(!v||h!==GROUP.jh){ grpJoinForm('كلمة السر غير صحيحة.'); return; }
  grpEnter(h);
}
function grpEnter(h){
  try{localStorage.setItem('saff_sp_join_'+GID,h);}catch(e){}
  var o=document.getElementById('grpOv'); if(o)o.remove();
  var l=document.getElementById('loading'); if(l)l.style.display='';
  startCloud();
}
// مجلس الإدارة: تغيير كلمة سر دخول المجموعة
function grpPassForm(){
  if(!isCoach||GID==='local')return;
  var h=mh('كلمة سر دخول المجموعة')+'<div class="foot" style="margin:0 4px 8px">اللاعب الجديد يحتاجها ليدخل المجموعة. اللي دخلوا قبل ما يحتاجون يكتبونها من جديد على نفس الجهاز، إلا إذا غيّرتها.</div>'+
    '<input class="field" id="gjn" maxlength="20" dir="ltr" placeholder="الكلمة الجديدة (4 أحرف أو أكثر)">'+
    '<div class="m-foot"><button class="btn" id="gjSave" onclick="grpPassSave()">حفظ</button></div>';
  openModal(h);
}
function grpPassSave(){
  var v=(document.getElementById('gjn').value||'').trim();
  if(v.length<4){toast('⚠️ 4 أحرف أو أكثر');return;}
  var jh=grpHash(GID,'join|'+v);
  (SEC.on?db.ref('tm_secrets/'+GID+'/jh').set(jh).then(function(){return db.ref('tm_groups/'+GID+'/lk').set(true);}):db.ref('tm_groups/'+GID+'/jh').set(jh)).then(function(){ GROUP.jh=jh; try{localStorage.setItem('saff_sp_join_'+GID,jh);}catch(e){} closeModal(); toast('تم تغيير كلمة سر الدخول'); }).catch(writeErr);
}

/* ---------- قائمة المتأخرين: كل مجموعة تشغّلها من «إعدادات التمرين» إذا تبغاها، والحساب يبدأ من التمرين الحالي أو القادم ---------- */
function lateBase(){ var l=(S.settings||{}).late; return l&&l.on?{from:+l.from||1,ids:[]}:null; }
function lateToggle(){
  var on=!!lateBase(), os=openSession();
  put('settings/late',on?null:{on:true,from:(os&&+os.num)||nextSessNum()});
  toast(on?'تم إيقاف قائمة المتأخرين':'تم تشغيل قائمة المتأخرين');
}

var GROUP_PUSH=false; // خلّها true بعد ما تدعم send.js مجموعات «تمريني»
