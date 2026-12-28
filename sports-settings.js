/* ===== «إعدادات مجلس الإدارة»: كل مجموعة تضبط تمرينها كما تريد («تمريني» فقط) =====
   settings/rules/<المفتاح> = القيمة (غير موجود = الافتراضي). التمرين المفتوح يتبع الإعدادات الحالية،
   وعند إنهائه تُحفظ نسخة منها في sessions/<id>/rules، فلا يتغيّر تمرين قديم إذا تغيّرت الإعدادات بعده.
   settings/rules/m/<الشهر>/<المفتاح> = إعدادات لاعب الشهر وفريق الشهر: تسري من ذلك الشهر وما بعده. */
var RULES={ // المفتاح: [الافتراضي، القيم المسموحة]
  vo:[1,[0,1]], va:[2,[1,1.5,2,3]], vl:[12,[6,12,24,48]],
  gr:[0,[0,5,10,15]], cc:[3,[1,2,3]], lt:[1,[0,1]], rt:[1,[0,.5,1,1.5]],
  ln:[2,[1,2,3]], lb:[3,[1,2,3,4,5]], lc:[2,[1,2,3]]
};
var RULES_M={ po:[1,[0,1]], pd:[5,[3,5,7]], pa:[67,[50,67,75]], to:[1,[0,1]], tn:[50,[50,67,75]] };
var RULE_SNAP=['vo','va','vl','gr','cc','lt','rt'];
function rulePick(def,v){ return v!=null&&def[1].indexOf(v)>=0?v:def[0]; }
function rulesRaw(){ var r=(S.settings||{}).rules; return r&&typeof r==='object'?r:{}; }
function ruleCfg(k){ return rulePick(RULES[k],rulesRaw()[k]); }
function ruleOf(s,k){ return s&&s.status==='done'?rulePick(RULES[k],(s.rules||{})[k]):ruleCfg(k); }
function ruleSnap(){ var o={},n=0; RULE_SNAP.forEach(function(k){var v=ruleCfg(k); if(v!==RULES[k][0]){o[k]=v;n++;}}); return n?o:null; }
function ruleM(ym,k){ var m=rulesRaw().m||{}, v=null; Object.keys(m).sort().forEach(function(x){ if(x<=ym&&m[x]&&m[x][k]!=null)v=m[x][k]; }); return rulePick(RULES_M[k],v); }
function ruleFrac(p){ return p===67?2/3:p/100; }
function ruleShare(p){ return {50:'نصف',67:'ثلثي',75:'ثلاثة أرباع'}[p]; }
function hrsTxt(h){ return {1:'ساعة واحدة',1.5:'ساعة ونصف',2:'ساعتين',3:'3 ساعات',6:'6 ساعات'}[h]||h+' ساعة'; }
function minTxt(m){ return m?cnt(m,'دقيقة'):'بدون'; }

/* ---------- أثرها على التطبيق ---------- */
voteStart=function(s){ return startTs(s)+(SBX?VOTE_AFTER:ruleOf(s,'va')*3600000); };
voteEnd=function(s){ var c=+(s&&s.voteEndAt)||0; return c>voteStart(s)?c:voteStart(s)+ruleOf(s,'vl')*3600000; };
voteOpen=function(s){ var n=Date.now(); return !!s&&s.status!=='done'&&!!ruleOf(s,'vo')&&n>=voteStart(s)&&n<voteEnd(s); };
isLate=function(s,pid){ var o=(s.lateSet||{})[pid]; if(o===true)return true; if(o===false)return false; return !!s.checkin[pid]&&lateMin(s,s.checkin[pid])>ruleOf(s,'gr'); };
selfCiWindow=function(s){ if(!s)return false; var n=Date.now(); return s.status!=='done'&&!s.matchEnd&&n>=ciDayStart(s)&&n<=startTs(s)+ruleOf(s,'cc')*3600000; };
potmCloseTs=function(ym){ var n=ymAdd(ym,1); return new Date(+n.slice(0,4),+n.slice(5,7)-1,ruleM(ym,'pd')+1).getTime(); };
(function(){
  var cands=potmCands, win=totmWin, sbx=openInvite;
  potmCands=function(ym){ return ruleM(ym,'po')?cands(ym):[]; };
  totmWin=function(ym){ return ruleM(ym,'to')?win(ym):null; };
  openInvite=function(sid){ if(!sid){ rulesOpen('new'); return; } sbx(sid); }; // قالب الدعوة مفتوح من الإعدادات بدون تمرين
})();
function lateRule(){ return {n:ruleCfg('ln'),b:ruleCfg('lb'),c:ruleCfg('lc')}; }
function latesTxt(n){ return {1:'تأخير واحد',2:'تأخيران',3:'3 تأخيرات'}[n]; }
function lateRuleTxt(){ var r=lateRule(); return latesTxt(r.n)+' = إيقاف '+cnt(r.b,'تمرين',1)+' · حضور '+cnt(r.c,'تمرين',1)+' في الوقت يمحو تأخيرًا واحدًا'; }
// التمرين الجديد: يوم ووقت وعدد ثابت إذا اختارتها الإدارة، وإلا مثل آخر تمرين
(function(){
  var base=nextSessDefaults;
  nextSessDefaults=function(){
    var d=base(), r=rulesRaw();
    if(FORMS[r.sz])d.size=+r.sz;
    if(/^\d\d:\d\d$/.test(r.tm||''))d.time=r.tm;
    if(r.dy>=0&&r.dy<=6){ var x=parseD(today()), busy={}, g=0; sessArr().forEach(function(s){busy[s.date]=1;});
      while((x.getDay()!==+r.dy||busy[fmtD(x)])&&g++<400)x.setDate(x.getDate()+1); d.date=fmtD(x); }
    return d;
  };
})();
function ruleTeam(t){ var v=rulesRaw()[t==='A'?'na':'nb']; return typeof v==='string'&&v.trim()?v.trim().slice(0,20):(t==='A'?'الأخضر':'الأبيض'); }
function ruleKitty(){ var f=+rulesRaw().fee; return f>0?{per:f}:null; }

/* ---------- الصفحة ---------- */
var RULES_PG='';
var DAYS_AR=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function rulesOpen(pg){
  if(!isCoach)return; RULES_PG=pg||'';
  if(!lsGet('saff_sp_rules')||newsSeen().indexOf('rules1')<0){ lsSet('saff_sp_rules','1'); if(newsSeen().indexOf('rules1')<0)lsSet('saff_sp_news',JSON.stringify(newsSeen().concat(['rules1']))); try{render();}catch(e){} }
  openModal(''); rulesInner(); modalRefresh=rulesInner;
}
function rulesGo(pg){ RULES_PG=pg; rulesInner(); document.getElementById('modal').scrollTop=0; }
function rulePut(k,v){
  var d=RULES[k], m={}; m['settings/rules/'+k]=d&&v===d[0]?null:v; putMany(m);
}
function rulePutM(k,v){ put('settings/rules/m/'+ymOf(new Date())+'/'+k,v); }
function ruleSeg(k,opts,month){
  var cur=month?ruleM(ymOf(new Date()),k):ruleCfg(k);
  return '<div class="seg rl-seg" id="rl_'+k+'">'+opts.map(function(o){return '<button type="button" data-v="'+o[0]+'" class="'+(o[0]===cur?'on':'')+'" onclick="'+(month?'rulePutM':'rulePut')+'(\''+k+'\','+o[0]+')">'+o[1]+'</button>';}).join('')+'</div>';
}
function ruleBox(t,s,body){ return '<div class="rl-row"><b>'+t+'</b>'+(s?'<span>'+s+'</span>':'')+body+'</div>'; }
function ruleSw(k,t,s,month){
  var on=!!(month?ruleM(ymOf(new Date()),k):ruleCfg(k));
  return '<div class="cell tap" id="rl_'+k+'" role="switch" aria-checked="'+on+'" onclick="'+(month?'rulePutM':'rulePut')+'(\''+k+'\','+(on?0:1)+')"><div class="body"><div class="t">'+t+'</div>'+(s?'<div class="s">'+s+'</div>':'')+'</div><span class="switch'+(on?' on':'')+'"></span></div>';
}
function rulesInner(){
  var r=rulesRaw(), ym=ymOf(new Date()), h, card=function(x){return '<div class="card">'+x+'</div>';}, sec=function(t,x,f){return '<div class="gh sm-gh"><h2>'+t+'</h2></div>'+card(x)+(f?'<div class="foot">'+f+'</div>':'');};
  var link=function(id,color,icon,t,s,act){return '<div class="cell tap ind" id="'+id+'" onclick="'+act+'">'+tile(color,icon)+'<div class="body"><div class="t">'+t+'</div><div class="s">'+s+'</div></div>'+chev()+'</div>';};
  if(!RULES_PG){
    var v=ruleCfg('vo'), gr=ruleCfg('gr'), rt=ruleCfg('rt'), po=ruleM(ym,'po'), to=ruleM(ym,'to');
    h=mh('إعدادات مجلس الإدارة')+'<div class="foot" style="margin:0 4px 12px">اضبط التمرين كما يناسب مجموعتك. كل تغيير يُحفظ فورًا، والتمارين المنتهية لا تتأثر.</div>'+card(
      link('rlp_new','#0A7D4F','cal','التمرين الجديد',(r.dy>=0?'يوم '+DAYS_AR[r.dy]:'اليوم مثل آخر تمرين')+(r.tm?' · '+ruleClock(r.tm):'')+(+r.fee>0?' · القطة '+money(+r.fee):''),"rulesGo('new')")+
      link('rlp_att','#FF9500','clock','التحضير والتأخير',(gr?'سماح '+minTxt(gr):'بدون دقائق سماح')+' · قائمة المتأخرين '+(lateBase()?'تعمل':'متوقفة'),"rulesGo('att')")+
      link('rlp_vote','#D4A93C','star','تصويت أفضل لاعب',v?'يفتح بعد '+hrsTxt(ruleCfg('va'))+' ويستمر '+hrsTxt(ruleCfg('vl')):'متوقف',"rulesGo('vote')")+
      link('rlp_rate','#5856D6','trend','الطاقات',{0:'لا تتغيّر بعد التمرين',0.5:'تتغيّر ببطء',1:'السرعة العادية',1.5:'تتغيّر بسرعة'}[rt]+' · تقييم الزملاء '+(crowdCfg().on?'مفتوح':'متوقف'),"rulesGo('rate')")+
      link('rlp_month','#FF3B30','trophy','جوائز الشهر','لاعب الشهر '+(po?'مفعّل':'متوقف')+' · فريق الشهر '+(to?'مفعّل':'متوقف'),"rulesGo('month')"))+
      (Object.keys(r).length?'<div class="m-foot"><button class="btn gray block" id="rlReset" onclick="rulesReset()">إرجاع كل الإعدادات إلى الافتراضي</button></div>':'');
    setModal(h); return;
  }
  var T={new:'التمرين الجديد',att:'التحضير والتأخير',vote:'تصويت أفضل لاعب',rate:'الطاقات',month:'جوائز الشهر'}[RULES_PG];
  h=mh(T).replace('<span class="side"></span>','<button class="rl-back" id="rlBack" onclick="rulesGo(\'\')">‹ رجوع</button>');
  if(RULES_PG==='new'){
    h+=sec('الموعد والعدد',
      ruleBox('يوم التمرين','','<select class="field" id="rl_dy" onchange="put(\'settings/rules/dy\',this.value===\'\'?null:+this.value)"><option value="">بعد أسبوع من آخر تمرين</option>'+DAYS_AR.map(function(d,i){return '<option value="'+i+'"'+(r.dy===i?' selected':'')+'>كل '+d+'</option>';}).join('')+'</select>')+
      ruleBox('وقت البداية',r.tm?'':'الآن: مثل آخر تمرين','<div class="rl-time"><input class="field" type="time" id="rl_tm" value="'+esc(r.tm||'')+'" onchange="put(\'settings/rules/tm\',this.value||null)">'+(r.tm?'<button class="btn sm gray" id="rl_tmx" onclick="put(\'settings/rules/tm\',null)">مثل آخر تمرين</button>':'')+'</div>')+
      ruleBox('عدد اللاعبين في كل فريق','','<select class="field" id="rl_sz" onchange="put(\'settings/rules/sz\',+this.value||null)"><option value="">مثل آخر تمرين</option>'+Object.keys(FORMS).map(function(n){return '<option value="'+n+'"'+(+r.sz===+n?' selected':'')+'>'+n+' ضد '+n+'</option>';}).join('')+'</select>')+
      ruleBox('مدة التمرين','تظهر في رسالة الدعوة','<div class="seg rl-seg" id="rl_dur">'+[1,1.5,2,2.5,3].map(function(x){return '<button type="button" data-v="'+x+'" class="'+(invCfg().dur===x?'on':'')+'" onclick="put(\'settings/invite/dur\','+x+')">'+String(x)+' س</button>';}).join('')+'</div>'),
      'تظهر هذه القيم جاهزة عند إنشاء تمرين جديد، ويمكنك تغييرها لأي تمرين.');
    h+=sec('الفريقان والقطة',
      '<div class="rl-two">'+['A','B'].map(function(t){return ruleBox(t==='A'?'اسم الفريق الأول':'اسم الفريق الثاني','','<input class="field" id="rl_n'+t+'" maxlength="20" value="'+esc(ruleTeam(t))+'" onchange="put(\'settings/rules/'+(t==='A'?'na':'nb')+'\',this.value.trim()||null)">');}).join('')+'</div>'+
      ruleBox('القطة على كل لاعب (ريال)','تُضاف إلى كل تمرين جديد، واتركها فارغة إذا كان المبلغ يتغيّر','<input class="field num" id="rl_fee" inputmode="decimal" placeholder="مثلاً 25" value="'+(+r.fee>0?+r.fee:'')+'" onchange="ruleFee(this.value)">'));
    h+=sec('رسالة الدعوة',link('rl_inv','#34C759','note','نص رسالة الدعوة','اكتبه مرة واحدة، والتاريخ والوقت يتغيّران وحدهما','ruleInvite()'));
  }
  if(RULES_PG==='att'){
    var f=fieldLoc(), lr=lateRule();
    h+=sec('تسجيل الحضور من الملعب',link('rl_field','#0A84FF','flag','موقع الملعب',f?'محدد · داخل '+fmtDist(fieldR()):'لم يُحدَّد بعد، فلا يستطيع اللاعب تسجيل حضوره','openFieldLoc()')+
      ruleBox('يُقفل تسجيل الحضور بعد البداية بـ','يفتح من بداية يوم التمرين',ruleSeg('cc',[[1,'ساعة'],[2,'ساعتين'],[3,'3 ساعات']])));
    h+=sec('التأخير',ruleBox('دقائق السماح','من يصل خلالها لا يُحسب متأخرًا',ruleSeg('gr',[[0,'بدون'],[5,'5 د'],[10,'10 د'],[15,'15 د']]))+
      ruleSw('lt','التأخير يخفض التقييم','خصم بسيط من أداء المتأخر عند تحديث الطاقات'));
    h+=sec('قائمة المتأخرين','<div class="cell tap" id="lateToggle" role="switch" aria-checked="'+!!lateBase()+'" onclick="lateToggle()"><div class="body"><div class="t">تشغيل القائمة</div><div class="s">تراها الإدارة فقط</div></div><span class="switch'+(lateBase()?' on':'')+'"></span></div>'+
      (lateBase()?ruleBox('كم تأخيرًا قبل الإيقاف؟','',ruleSeg('ln',[[1,'1'],[2,'2'],[3,'3']]))+
      ruleBox('مدة الإيقاف (عدد التمارين)','',ruleSeg('lb',[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']]))+
      ruleBox('كم حضورًا في الوقت يمحو تأخيرًا؟','',ruleSeg('lc',[[1,'1'],[2,'2'],[3,'3']])):''),
      lateBase()?lateRuleTxt()+'. إذا غيّرت هذه الأرقام تُحسب القائمة كلها من جديد.':'');
  }
  if(RULES_PG==='vote'){
    var on=ruleCfg('vo');
    h+=sec('التصويت بعد كل تمرين',ruleSw('vo','تصويت اللاعبين',on?'اللاعبون يختارون أفضل لاعب':'أفضل لاعب تختاره الإدارة، أو يُحسب من التقييم')+
      (on?ruleBox('يفتح بعد بداية التمرين بـ','',ruleSeg('va',[[1,'1 س'],[1.5,'1.5 س'],[2,'2 س'],[3,'3 س']]))+
      ruleBox('مدة التصويت','',ruleSeg('vl',[[6,'6 س'],[12,'12 س'],[24,'24 س'],[48,'48 س']])):''),
      on?'يسري على التمرين المفتوح أيضًا. وإنهاء التمرين يقفل التصويت فورًا.':'');
  }
  if(RULES_PG==='rate'){
    h+=sec('بعد كل تمرين',ruleBox('سرعة تغيّر الطاقات','كم ترتفع أو تنخفض طاقات اللاعب بعد التمرين',ruleSeg('rt',[[0,'ثابتة'],[.5,'بطيئة'],[1,'عادية'],[1.5,'سريعة']])),
      ruleCfg('rt')?'':'الطاقات لا تتغيّر بعد التمارين، وتعدّلها الإدارة بيدها.');
    h+=sec('رأي اللاعبين',link('rl_crowd','#5856D6','people','تقييم الزملاء',crowdCfg().on?'مفتوح للاعبين':'متوقف','openCrowdAdmin()'));
  }
  if(RULES_PG==='month'){
    var o=[[50,'النصف'],[67,'الثلثان'],[75,'75٪']];
    h+=sec('لاعب الشهر',ruleSw('po','لاعب الشهر','اللاعبون يصوّتون بين الأعلى تقييمًا',1)+(ruleM(ym,'po')?
      ruleBox('مدة التصويت','تبدأ من أول يوم في الشهر التالي',ruleSeg('pd',[[3,'3 أيام'],[5,'5 أيام'],[7,'7 أيام']],1))+
      ruleBox('الحضور المطلوب للترشح','من تمارين الشهر',ruleSeg('pa',o,1)):''));
    h+=sec('فريق الشهر',ruleSw('to','فريق الشهر','الأعلى تقييمًا في كل مركز',1)+(ruleM(ym,'to')?
      ruleBox('الحضور المطلوب','من تمارين الشهر',ruleSeg('tn',o,1)):''),
      'تسري من شهر '+ymName(ym)+'، والأشهر السابقة لا تتغيّر.');
  }
  setModal(h);
}
function ruleClock(t){ var a=t.split(':'), d=new Date(); d.setHours(+a[0],+a[1],0,0); return fmtClock(d.getTime()); }
function ruleFee(v){ var n=parseFloat(arNum(v)); put('settings/rules/fee',n>0?Math.round(n*100)/100:null); }
function ruleInvite(){ var s=openSession(); openInvEdit(s?s.id:''); }
function rulesReset(){
  askConfirm('<b>إرجاع كل الإعدادات إلى الافتراضي؟</b><br><span class="small">لا يتأثر موقع الملعب ولا نص الدعوة ولا أي تمرين منتهٍ.</span>',function(){
    // جوائز الأشهر السابقة تبقى كما كانت: نكتب الافتراضي من هذا الشهر بدل حذف السجل
    var old=rulesRaw().m, m=null, ym=ymOf(new Date());
    if(old){ m={}; Object.keys(old).forEach(function(x){if(x<ym)m[x]=old[x];}); if(Object.keys(m).length){m[ym]={}; Object.keys(RULES_M).forEach(function(k){m[ym][k]=RULES_M[k][0];});}else m=null; }
    put('settings/rules',m?{m:m}:null); toast('رجعت الإعدادات إلى الافتراضي'); setTimeout(function(){rulesOpen();},300);
  },'إرجاع');
}
// الرئيسية: بطاقة بارزة إلى أن تُفتح أول مرة، وصف ثابت في الأسفل
function rulesHomeH(){ if(!isCoach||SBX||lsGet('saff_sp_rules'))return '';
  return '<div class="sim-hero" id="rulesHome" style="background:linear-gradient(135deg,#1F4E79,#2F7FC1);box-shadow:0 8px 20px rgba(31,78,121,.24)" onclick="rulesOpen()"><div class="sh-ic">🎛️</div><div class="sh-b"><div class="sh-t">إعدادات مجلس الإدارة</div><div class="sh-s">اضبط التمرين والتصويت والتأخير كما تريد</div></div><span class="sh-go" style="color:#1F4E79">افتح</span></div>'; }
function rulesCell(top){ return '<div class="card" style="margin-top:'+top+'px"><div class="cell tap ind" id="'+(top>20?'rulesRow':'rulesBtn')+'" onclick="rulesOpen()">'+tile('#2F7FC1','gear')+'<div class="body"><div class="t">إعدادات التمرين</div><div class="s">الموعد والتصويت والتأخير والطاقات والجوائز</div></div>'+chev()+'</div></div>'; }
(function(){var st=document.createElement('style');st.textContent='.rl-row{padding:13px 16px;border-top:.5px solid var(--sep)}.rl-row:first-child{border-top:0}.rl-row+.cell{border-top:.5px solid var(--sep)}.rl-row>b{display:block;font-size:16px;font-weight:600}.rl-row>span{display:block;font-size:13px;color:var(--label2);line-height:1.5;margin-top:2px}.rl-row>.seg,.rl-row>.field,.rl-row>.rl-time{margin-top:10px}.rl-seg button{min-width:0;padding:0 2px;height:36px;white-space:nowrap}.rl-time{display:flex;gap:10px;align-items:center}.rl-time .field{flex:1;min-width:0}.rl-time .btn{flex:none}.rl-two{display:grid;grid-template-columns:1fr 1fr}.rl-two .rl-row{border-top:0;min-width:0}.rl-two .rl-row:first-child{padding-left:0}.rl-back{background:none;border:none;color:var(--tint);font-size:16px;font-weight:600;padding:6px 0;cursor:pointer;white-space:nowrap}';document.head.appendChild(st);})();
