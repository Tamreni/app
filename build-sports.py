# يبني تطبيق «تمريني» (sports.html) متعدد الرياضات من training.html + sports-layer.js
# الاستخدام: python3 build-sports.py
#   python3 build-sports.py --all  ← نسخة اختبار محلية (sports-all.html) كل الرياضات فيها مفتوحة، ما تنرفع ولا تنتشر
import sys
ALL='--all' in sys.argv
SRC='training.html'; OUT='sports-all.html' if ALL else 'sports.html'
# الرياضات المعلّقة: تظهر في القائمة بعبارة «قريبًا» وما تنفتح، وبياناتها باقية في قاعدة البيانات. لإرجاع رياضة احذفها من هنا.
SOON=[] if ALL else ['volleyball','padel']
s=open(SRC,encoding='utf-8').read()
layer=open('sports-layer.js',encoding='utf-8').read()
volley=open('sports-sets.js',encoding='utf-8').read()+'\n'+open('sports-self.js',encoding='utf-8').read()+'\n'+open('sports-secure.js',encoding='utf-8').read()+'\n'+open('sports-admin.js',encoding='utf-8').read()+'\n'+open('sports-video.js',encoding='utf-8').read()+'\n'+open('sports-settings.js',encoding='utf-8').read()+'\n'+open('sports-week.js',encoding='utf-8').read()+'\n'+open('sports-padel.js',encoding='utf-8').read()+'\n'+open('sports-mgr.js',encoding='utf-8').read()+'\n'+open('sports-staff.js',encoding='utf-8').read()+'\n'+open('sports-snap.js',encoding='utf-8').read()+'\n'+open('sports-fresh.js',encoding='utf-8').read()

SPORT_DECL = ('var SOON='+repr(SOON)+'; // رياضات معلّقة (قريبًا)\n'
              # رابط التجربة ?try=padel يفتح رياضة معلّقة على هذا الجهاز وحده
              'try{var _t=(location.search.match(/[?&]try=(volleyball|padel)(&|$)/)||[])[1]; if(_t){localStorage.setItem("saff_sp_try",_t);localStorage.setItem("saff_sp_sport",_t);} _t=localStorage.getItem("saff_sp_try"); SOON=SOON.filter(function(k){return k!==_t;});}catch(e){}\n'
              'var SPORT=(function(){try{var s=localStorage.getItem("saff_sp_sport");return ["football","volleyball","padel"].indexOf(s)>=0&&SOON.indexOf(s)<0?s:"football";}catch(e){return "football";}})();\n'
              'var GID=(function(){var m=location.search.match(/[?&]g=([A-Za-z0-9_\\-]+)/),g=m&&m[1];try{if(g)localStorage.setItem("saff_sp_group",g);else g=localStorage.getItem("saff_sp_group");}catch(e){} if(/[?&]local(&|=|$)/.test(location.search))return "local"; return g||"";})();\n'
              'var ROOT = "tm/"+(GID||"none")+"/"+SPORT;')
CHANGES=[
 ('var ROOT = "training";',SPORT_DECL,1),
 ('manifest-training.json','manifest-sports.json?v=3',1),
 ("'saff_training_v1'","'saff_sports_v1'",1),
 ('saff_tr_','saff_sp_',10),
 ('<picture><source srcset="saff-white.png" media="(prefers-color-scheme: dark)"><img class="logo" src="saff.png" alt="الاتحاد السعودي لكرة القدم"></picture>',
  '<img class="logo" src="icon-sports-192.png?v=3" alt="" onclick="sportMenu()" style="cursor:pointer;border-radius:8px">',1),
 ('icon-saff-192.png','icon-sports-192.png?v=3',2),
 ("loadImg('saff-white.png')","loadImg('icon-sports-192.png?v=3')",2),
 # كلمة سر اللاعب مشتركة بين الرياضات
 ("var x=ROOT+'|'+id+'|'+pin+'|saff'","var x='sports|'+id+'|'+pin+'|saff'",1),
 # قيم افتراضية حسب الرياضة
 ("if(!POS[p.pos]){p.pos='CM';p._mig=true;}","if(!POS[p.pos]){p.pos=DEFPOS;p._mig=true;}",1),
 ("var w=W[pos]||W.CM;","var w=W[pos]||W[DEFPOS];",1),
 ("sm:3,wf:3,pos:'CM',pos2:''","sm:3,wf:3,pos:DEFPOS,pos2:''",1),
 ("pos:['GK','CB','CM','ST','LW','RB','CM','ST','CB','RW'][i%10]","pos:SBX_POS[i%10]",1),
 # زر الرياضة: الشعار يفتح قائمة الرياضات، واسم الرياضة بجنب العنوان
 ('<div class="org">تمرين ساف</div>','<div class="org" onclick="sportMenu()" style="cursor:pointer">تمريني</div>',1),
 # الكتابة في قاعدة البيانات تنعكس على الرياضات الثانية للاعبين المشتركين
 ("function putMany(map){\n  if(!isCoach){toast('⚠️ هذا الإجراء لمجلس الإدارة فقط');return;}\n  if(mode==='cloud'){",
  "function putMany(map){\n  if(!isCoach){toast('⚠️ هذا الإجراء لمجلس الإدارة فقط');return;}\n  if(mode==='cloud'){ mirrorMap(map);",1),
 ("function put(path,val){\n  if(!isCoach){toast('⚠️ هذا الإجراء لمجلس الإدارة فقط');return;}\n  if(mode==='cloud'){",
  "function put(path,val){\n  if(!isCoach){toast('⚠️ هذا الإجراء لمجلس الإدارة فقط');return;}\n  if(mode==='cloud'){ (function(){var m={};m[path]=val;mirrorMap(m);})();",1),
 ('/* ------------------------- state ------------------------- */','/*SPORTLAYER*/\n/* ------------------------- state ------------------------- */',1),
 ("||FORMS[7]['2-3-1'], out=[]","||FORMS[DEFSIZE][Object.keys(FORMS[DEFSIZE])[0]], out=[]",1),
 ("return {date:today(),time:'20:00',size:7};","return {date:today(),time:'20:00',size:DEFSIZE};",1),
 ("size:FORMS[last.size]?last.size:7};","size:FORMS[last.size]?last.size:DEFSIZE};",1),
 ("Object.keys(FORMS[nd.size])[0]:'2-3-1'","Object.keys(FORMS[nd.size])[0]:Object.keys(FORMS[DEFSIZE])[0]",1),
 ("gh('المؤقت')+timerHTML(s)","gh(SPORT==='volleyball'?'النقاط':SPORT==='padel'?'الجيمات':'المؤقت')+timerHTML(s)",1),
 ("lnk('هدف','openGoal()','addGoal','plus')","lnk(SETS_SPORT?'سيت':'هدف','openGoal()','addGoal','plus')",1),
 ('/* ---------- التشغيل ---------- */','/*SPORTLATE*/\n/* ---------- التشغيل ---------- */',1),

 # ===== نصوص الطائرة: بدون أهداف وصناعة =====
 ("  h+=board('الهدّافون','goals');\n  h+=board('المايسترو (صناعة الأهداف)','assists');",
  "  if(!SETS_SPORT){ h+=board('الهدّافون','goals');\n  h+=board('المايسترو (صناعة الأهداف)','assists'); }",1),
 ("cmpRow('الأهداف',sa.goals||0,sb.goals||0)+cmpRow('الصناعة',sa.assists||0,sb.assists||0)+\n    cmpRow('أهداف لكل تمرين',pg(sa,'goals'),pg(sb,'goals'))+",
  "(SETS_SPORT?'':cmpRow('الأهداف',sa.goals||0,sb.goals||0)+cmpRow('الصناعة',sa.assists||0,sb.assists||0)+\n    cmpRow('أهداف لكل تمرين',pg(sa,'goals'),pg(sb,'goals')))+",1),
 ("f('ball','var(--tint)','الأهداف والصناعة حسب المركز')+","(SETS_SPORT?'':f('ball','var(--tint)','الأهداف والصناعة حسب المركز'))+",1),
 ("    // الأهداف: كل فريق في جهته\n",
  "    if(SETS_SPORT){ var vsets=vbOf(s).sets; if(vsets.length){ y=shead(y,'السيتات'); var vh=64; rowBox(y-6,vsets.length*vh+18);\n"
  "      vsets.forEach(function(x,i){ var yy=y+18+i*vh+vh/2-6; txt('السيت '+(i+1),R-34,yy,F(800,30),'#fff'); txt(x.a+'  –  '+x.b,P0+34,yy,F(900,32),x.done?PST.gold:PST.mute,'left'); });\n"
  "      y+=vsets.length*vh+18+50; } }\n    // الأهداف: كل فريق في جهته\n",1),

 # ===== فلاتر ومجموعات المراكز حسب الرياضة =====
 ("var caps=[['all','الكل'],['gk','حراس'],['def','دفاع'],['mid','وسط'],['att','هجوم']];","var caps=SPORT_CAPS;",1),
 ("var GROUPS=[['gk','حراس المرمى'],['def','الدفاع'],['mid','الوسط'],['att','الهجوم']];","var GROUPS=SPORT_GROUPS;",1),
 # ===== بطاقة اللاعب والنموذج: اليد بدل القدم في الطائرة والبادل =====
 ("<span>القدم الضعيفة '+starsHTML(p.wf)+'</span>","'+(SETS_SPORT?'':'<span>القدم الضعيفة '+starsHTML(p.wf)+'</span>')+'",1),
 ("'<span class=\"lbl\">القدم المفضلة</span><div class=\"seg\" id=\"f_foot\">'","'<span class=\"lbl\">'+(SETS_SPORT?'اليد المفضلة':'القدم المفضلة')+'</span><div class=\"seg\" id=\"f_foot\">'",1),
 ("  h+='<span class=\"lbl\">نجوم القدم الضعيفة</span>'+starPick('f_wf','wf',p.wf||3);","  if(!SETS_SPORT) h+='<span class=\"lbl\">نجوم القدم الضعيفة</span>'+starPick('f_wf','wf',p.wf||3);",1),
 ("<span>القدم الضعيفة '+starsHTML(p.wf,'big')+'</span>","'+(SETS_SPORT?'':'<span>القدم الضعيفة '+starsHTML(p.wf,'big')+'</span>')+'",1),
 ("'القدم: '+(FOOT[p.foot]||'—')","(SETS_SPORT?'اليد: ':'القدم: ')+(FOOT[p.foot]||'—')",1),
 # ===== ملف اللاعب: فوز وخسارة بدل الأهداف والصناعة =====
 ("<div><b class=\"num\">'+st.goals+'</b><span>'+nounFor(st.goals,'هدف')+'</span></div><div><b class=\"num\">'+st.assists+'</b><span>'+nounFor(st.assists,'صناعة')+'</span></div>",
  "'+(SETS_SPORT?'<div><b class=\"num\">'+st.w+'</b><span>فوز</span></div><div><b class=\"num\">'+st.l+'</b><span>خسارة</span></div>':'<div><b class=\"num\">'+st.goals+'</b><span>'+nounFor(st.goals,'هدف')+'</span></div><div><b class=\"num\">'+st.assists+'</b><span>'+nounFor(st.assists,'صناعة')+'</span></div>')+'",1),
 ("<div id=\"profWDL\"><b class=\"num\" style=\"font-size:18px\"><i style=\"font-style:normal;color:var(--green)\">'+st.w+'</i> · '+st.d+' · <i style=\"font-style:normal;color:var(--red)\">'+st.l+'</i></b><span>فوز · تعادل · خسارة</span></div>",
  "'+(SETS_SPORT?'<div id=\"profWDL\"><b class=\"num\">'+(st.w+st.l?Math.round(st.w/(st.w+st.l)*100)+'%':'—')+'</b><span>نسبة الفوز</span></div>':'<div id=\"profWDL\"><b class=\"num\" style=\"font-size:18px\"><i style=\"font-style:normal;color:var(--green)\">'+st.w+'</i> · '+st.d+' · <i style=\"font-style:normal;color:var(--red)\">'+st.l+'</i></b><span>فوز · تعادل · خسارة</span></div>')+'",1),
 # ===== عناوين أوضح، وبدون كلمات إنجليزية =====
 ("gh('النتيجة',lnk(","gh(SETS_SPORT?'النتيجة (السيتات)':'النتيجة',lnk(",1),
 ("gh(SPORT==='volleyball'?'النقاط':SPORT==='padel'?'الجيمات':'المؤقت')","gh(SPORT==='volleyball'?'تسجيل النقاط':SPORT==='padel'?'تسجيل الجيمات':'المؤقت')",1),
 ("«إيلو» (Elo)","«إيلو»",1),

 # ===== المجموعات =====
 ("if(typeof firebase!=='undefined' && !('local' in QS)) startCloud(); else startLocal();",
  "if(typeof firebase!=='undefined' && !('local' in QS)){ if('admin' in QS) admOpen(); else if(!GID) showGroups(); else grpBoot(); } else startLocal();",1),
 # ===== الجديد قبل اكتمال السجل (sports-fresh.js): وصل كل شيء إلا التمارين القديمة =====
 ("    function listen(k,ref,i){ refs.push(ref);\n","    function recent(){ if(part[0]&&!part[1]&&CKEYS.every(function(x){return x==='sessions'||got[x];}))sesRecent(part[0].v,cut); }\n    function listen(k,ref,i){ refs.push(ref);\n",1),
 ("if(!part[0]||!part[1])return; RAWC[k]=part[0].v","if(!part[0]||!part[1]){recent();return;} RAWC[k]=part[0].v",1),
 ("every(function(x){return got[x];}))rebuild(); else schedRebuild();","every(function(x){return got[x];}))rebuild(); else schedRebuild(); recent();",1),
 # ===== الفتح الفوري (sports-snap.js): وصول البيانات كلها، ورفض الاستماع =====
 ("    S=normalize(raw); ready=true;","    if(!snapLive())return; S=normalize(raw); ready=true;",1),
 ("      if(!subOn)return; offAll();","      if(!subOn)return; offAll(); snapErr(err,subTries);",1),
 ("var subOn=false, subTries=0,","var snRun=SN.run, subOn=false, subTries=0,",1),
 ("if(subOn) return; subOn=true;","if(subOn||snRun!==SN.run) return; subOn=true;",1),
 ("document.getElementById('cc').value.trim()===COACH_CODE","coachOk(document.getElementById('cc').value.trim())",1),
 ('<div class="org" onclick="sportMenu()" style="cursor:pointer">تمريني</div>','<div class="org" onclick="sportMenu()" style="cursor:pointer"><span id="grpName">تمريني</span></div>',1),
 ("'saff_sp_coach'","'saff_sp_coach_'+GID",3),
 ("function lk(k){return SBX&&/^saff_sp_(me|meh|me_skip|tour)$/.test(k)?k+'_sbx':k;}","function lk(k){if(/^saff_sp_(me|meh|me_skip|push|pushkey|pushskip)$/.test(k))k=k+'_'+GID; return SBX&&/^saff_sp_(me|meh|me_skip|tour)/.test(k)?k+'_sbx':k;}",1),

 # ===== الطاقات حسب الرياضة (بدل القائمة الثابتة للكورة) =====
 ("return ['pac','sho','pas','dri','def','phy'].concat(pr.indexOf('GK')>0?['gk']:[])","return ATTR_KEYS.filter(function(k){return k!=='gk';}).concat(pr.indexOf('GK')>0?['gk']:[])",1),
 ("var CROWD_ATTRS=['pac','sho','pas','dri','def','phy'],","var CROWD_ATTRS=ATTR_KEYS.filter(function(k){return k!=='gk';}),",1),
 ("phy:'مين أقوى بدنياً؟'};","phy:'مين أقوى بدنياً؟'}; if(SPORT_CROWD_Q)CROWD_Q=SPORT_CROWD_Q;",1),
 ("var a=CROWD_ATTRS[(a0+i)%6],","var a=CROWD_ATTRS[(a0+i)%CROWD_ATTRS.length],",1),
 ("keys=['pac','sho','pas','dri','def','phy'].concat(gk?['gk']:[]);","keys=ATTR_KEYS.filter(function(k){return k!=='gk';}).concat(gk?['gk']:[]);",1),
 ("if(['pac','sho','pas','dri','def','phy'].every(function(k){return (p.attrs||{})[k]===60;}))","if(ATTR_KEYS.filter(function(k){return k!=='gk';}).every(function(k){return (p.attrs||{})[k]===60;}))",1),
 ("var SORT_KEYS=['ovr','pac','sho','pas','dri','def','phy','gk','age','name'];","var SORT_KEYS=['ovr'].concat(ATTR_KEYS,['age','name']);",1),

 # ===== توزيعة المراكز (زر i) =====
 ("(الأول هو الأساسي)</span></span><div class=\"card prefs\" id=\"f_prefs\">","(الأول هو الأساسي)</span> '+infoBtn()+'</span><div class=\"card prefs\" id=\"f_prefs\">",1),
 # ===== نجوم المهارة: تنشال في الطائرة والبادل =====
 ("  h+='<div class=\"hstack\" style=\"align-items:flex-start\"><div class=\"grow\"><span class=\"lbl\">نجوم المهارة</span>'+starPick('f_sm','sm',p.sm||3)+'</div></div>';","  if(!SETS_SPORT) h+='<div class=\"hstack\" style=\"align-items:flex-start\"><div class=\"grow\"><span class=\"lbl\">نجوم المهارة</span>'+starPick('f_sm','sm',p.sm||3)+'</div></div>';",1),
 ("<div class=\"mt\" style=\"display:flex;gap:16px;justify-content:center;margin-top:8px\">","<div class=\"mt skillrow\" style=\"display:flex;gap:16px;justify-content:center;margin-top:8px\">",1),
 # ===== اللاعب يسجّل بياناته =====
 ("'<div class=\"m-foot\"><button class=\"btn gray\" id=\"meSkip\"","'<div style=\"text-align:center;margin:12px 0 0\"><button type=\"button\" class=\"lnk\" id=\"selfRegLink\" style=\"background:none;border:none;color:var(--tint);font-size:15px;font-weight:700;cursor:pointer\" onclick=\"closeModal();setTimeout(openSelfReg,250)\">ما لقيت اسمي؟ سجّل بياناتك</button></div><div class=\"m-foot\"><button class=\"btn gray\" id=\"meSkip\"",1),
 ("<button class=\"round-btn\" id=\"addPlayer\" onclick=\"openPlayerForm()\" aria-label=\"إضافة لاعب\">'+ic('plus','s')+'</button></div>':'');","<button class=\"round-btn\" id=\"addPlayer\" onclick=\"openPlayerForm()\" aria-label=\"إضافة لاعب\">'+ic('plus','s')+'</button></div>':(myId()?'':'<button class=\"btn sm tinted\" id=\"selfRegBtn\" onclick=\"openSelfReg()\">سجّل بياناتك</button>'));",1),
 ("<button class=\"lnk\" id=\"myAgeBtn\" style=\"background:none;border:none;color:var(--tint);font-size:15px;font-weight:700;cursor:pointer\" onclick=\"editMyAge()\">✎ '+(p.age?'تعديل عمري':'أضف عمري')+'</button>","<button class=\"lnk\" id=\"myAgeBtn\" style=\"background:none;border:none;color:var(--tint);font-size:15px;font-weight:700;cursor:pointer\" onclick=\"openSelfReg(\\''+id+'\\')\">✎ تعديل بياناتي</button>",1),
 # ===== قائمة المتأخرين: اختيارية لكل مجموعة من الإعدادات (في نخبة السبت شغّالة دايماً بقائمتها الخاصة) =====
 ("var B=LATE_BASE||{from:1,ids:[]}","var B=lateBase()||{from:1,ids:[]}",1),
 ("if(!isCoach||!LATE_BASE)return '';","if(!isCoach||!lateBase())return '';",1),
 # ===== التذكيرات: مخفية لين تصير مهمة الإرسال (.github/push/send.js) ترسل للمجموعات، لأنها ترسل حاليًا لساف والنخبة بس =====
 ("  if(SBX)return 'no';","  if(SBX||!GROUP_PUSH)return 'no';",1),
 # ===== موقع الملعب: كل مجموعة تحدد ملعبها (بدون موقع ملعب ساف الافتراضي) =====
 ("var FIELD_DEFAULT={lat:24.820861,lng:46.461139,r:2000};","var FIELD_DEFAULT=null;",1),
 ("  if(!isDef) h+='<div class=\"m-foot\" style=\"margin-top:10px\"><button class=\"btn tinted block\" id=\"fieldDefault\"","  if(!isDef&&FIELD_DEFAULT) h+='<div class=\"m-foot\" style=\"margin-top:10px\"><button class=\"btn tinted block\" id=\"fieldDefault\"",1),
 # ===== «ادعُ لاعبيك» في رئيسية مجلس الإدارة =====
 ("  h+=bdayHomeH(); h+=kittyMeH();","  h+=inviteHomeH(); h+=guideHomeH(); h+=bdayHomeH(); h+=kittyMeH();",1),
 # ===== «دليل الإدارة»: إعلان لمجلس الإدارة فقط، ورابط أسفل قائمة المشاركة =====
 ("   go:'جرّبها الحين',act:'simOpenMine()'}\n];","""   go:'جرّبها الحين',act:'simOpenMine()'},
  {id:'guide1',coach:1,ic:'🎬',t:'جديد: دليل الإدارة',h:'كل خطواتك في مقطع واحد',s:'دقيقتان تشرحان إدارة التمرين من البداية إلى نهاية الشهر.',
   rows:[['▶️','مقطع الشرح','من إضافة اللاعبين إلى إنهاء التمرين'],['🕐','متى ترسل كل صورة؟','جدول واضح ترجع إليه في أي وقت'],['🔒','لمجلس الإدارة فقط','لا تظهر هذه الصفحة للاعبين']],
   go:'شاهد الدليل',act:'guideOpen()'}
];""",1),
 # ===== الجولة: التصويت قد يكون متوقفًا، واللاعب يستطيع إضافة نفسه =====
 ("function tourVote(){return true;}","function tourVote(){return !!ruleCfg('vo');}",1),
 ("بعدها تستطيع التصويت وتسجيل حضورك.'","وإذا لم تجد اسمك فأضف نفسك من صفحة الدخول.'",1),
 ("return NEWS.filter(function(n){return sn.indexOf(n.id)<0;});","return NEWS.filter(function(n){return sn.indexOf(n.id)<0&&(!n.coach||isCoach)&&(!n.need||n.need());});",1),
 ("تطلع صورة جاهزة ترسلها في القروب.</div>'","تطلع صورة جاهزة ترسلها في القروب.</div><button class=\"btn gray block\" id=\"guideLink\" style=\"margin-top:12px\" onclick=\"closeModal();guideOpen()\">متى أرسل كل صورة؟</button>'",1),
 (".sim-hero .sh-ic{",'''.gd-row{display:flex;gap:12px;align-items:center;padding:11px 0;border-top:.5px solid var(--sep)}.gd-row>div{flex:1;min-width:0}.gd-row b{display:block;font-size:16px}.gd-row div span{display:block;font-size:14px;color:var(--label2);line-height:1.5}
.gd-n{flex:0 0 30px;height:30px;border-radius:50%;background:var(--fill);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px}.gd-warn{margin-top:10px;padding:12px;border-radius:12px;background:var(--fill);font-size:14px;font-weight:700;line-height:1.6}
.gs-card{padding:16px;margin-bottom:14px}.gs-t{font-size:17px;font-weight:800}.gs-s{font-size:14px;color:var(--label2);line-height:1.6;margin:4px 0 12px}
.gs-url{background:var(--fill);border-radius:11px;padding:11px 12px;font-size:14px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}
.gs-img{display:block;width:100%;height:220px;object-fit:cover;object-position:top;border-radius:12px}.gs-vid{display:block;width:100%;height:300px;border-radius:12px;background:#06231B}
.gs-b{display:flex;gap:10px;margin-top:12px}.gs-b .btn{flex:1}.gs-b .btn.gray{flex:0 0 92px}
.sim-hero .sh-ic{''',1),
 # ===== «عين المدرب»: إحصائيات فيديو التمرين وأثرها على الطاقات (sports-video.js) =====
 ("Object.keys(u).forEach(function(k){su+=u[k];}); Object.keys(u).forEach(function(k){u[k]/=su;});","Object.keys(u).forEach(function(k){su+=u[k];}); Object.keys(u).forEach(function(k){u[k]/=su;}); var vd=x.vid||{}; Object.keys(vd).forEach(function(k){if(!(k in u))u[k]=0;});",1),
 ("var want=xs*u[k]+(carry[k]||0),","var want=xs*u[k]+(vd[k]||0)+(carry[k]||0),",1),
 ("resT:resT,late:late,apps:stats[id]?stats[id].apps:0});","resT:resT,late:late,apps:stats[id]?stats[id].apps:0,vid:vidDelta(s,id,parts)});",1),
 ("    h+=gh('الملاحظات')+'<textarea class=\"field\" rows=\"3\"","    h+=vidSecH(s);\n    h+=gh('الملاحظات')+'<textarea class=\"field\" rows=\"3\"",1),
 ("  if(isCoach&&s.status==='done') h+='<div class=\"m-foot\"><button class=\"btn tinted\" onclick=\"reopenSession(","  if(done||Object.keys(vidP(s)).length) h+=vidSecH(s);\n  if(isCoach&&s.status==='done') h+='<div class=\"m-foot\"><button class=\"btn tinted\" onclick=\"reopenSession(",1),
 ("h+=guideHomeH(); h+=bdayHomeH();","h+=vidHomeH(); h+=guideHomeH(); h+=bdayHomeH();",1),
 ("go:'شاهد الدليل',act:'guideOpen()'}\n];","""go:'شاهد الدليل',act:'guideOpen()'},
  {id:'vid2',coach:1,ic:'🎥',t:'جديد: عين المدرب تتابع الكرة',h:'التمريرات والقطع والتسديدات من الفيديو',s:'علّق جوالك على شبك الملعب وصوّر، والتطبيق يرصد الكرة ويحسب لقطات كل لاعب.',
   rows:[['⚽️','لقطات الكرة','تمريرات وقطع وتسديدات، وتدخل في الطاقات'],['✅','تأكيدك للمشكوك فيه','اللقطة غير الواضحة لا تُحسب حتى تؤكدها'],['🏃','المسافة والسرعة','تدخل في طاقتي السرعة والبدنية'],['👆','أنت تسمّي اللاعبين','يعرض لك صورة اللاعب وتختار اسمه'],['🔒','الفيديو يبقى في جهازك','ولا يُرفع إلى الإنترنت']],
   go:'افتح عين المدرب',act:'vidHome()'}
];""",1),
 # ===== «إعدادات مجلس الإدارة» (sports-settings.js) =====
 ("h+=vidHomeH(); h+=guideHomeH();","h+=rulesHomeH(); h+=vidHomeH(); h+=guideHomeH();",1),
 ("act:'vidHome()'}\n];","""act:'vidHome()'},
  {id:'rules1',coach:1,ic:'🎛️',t:'جديد: إعدادات مجلس الإدارة',h:'التمرين كما تريده أنت',s:'صفحة واحدة تضبط منها قواعد مجموعتك.',
   rows:[['📅','التمرين الجديد','اليوم والوقت والعدد والقطة جاهزة مسبقًا'],['⏰','التأخير','دقائق السماح ومدة الإيقاف'],['⭐','التصويت','متى يفتح وكم يستمر'],['📈','الطاقات والجوائز','سرعة تغيّر الطاقات، ولاعب الشهر وفريقه']],
   go:'افتح الإعدادات',act:'rulesOpen()'},
  {id:'week1',coach:1,ic:'🗓️',t:'جديد: أكثر من تمرين في الأسبوع',h:'أسبوعك كله جاهز',s:'حدّد مواعيد الأسبوع، وافتح أكثر من تمرين معًا.',
   rows:[['📅','مواعيد الأسبوع','لكل موعد يومه ووقته'],['🔀','التنقل بين التمارين','من الشريط أعلى صفحة التمرين'],['👤','إداري التمرين','اختره بجانب الحكم في كل تمرين']],
   go:'حدّد المواعيد',act:"rulesOpen('new')"},
  {id:'mgr1',coach:1,ic:'🧑‍💼',t:'جديد: إداري التمرين',h:'لاعب يدير التمرين معك',s:'اختر لاعبًا، فيدير تمرينًا واحدًا من جواله باسمه.',
   rows:[['✅','ماذا يعدّل؟','القائمة والتحضير والتشكيلة والأهداف والقطة'],['🔒','تمرين واحد فقط','ولا يرى أرقام الجوالات ولا يغيّر الإعدادات'],['⭐','التقييم بإذنك','تسمح له به أو تبقيه عندك']],
   go:'اختر الإداري',act:'mgrNews()'}
];""",1),
 # ===== أكثر من تمرين في الأسبوع والإداري (sports-week.js) =====
 ("os=openSession(); if(os&&liveState(os)==='ended') ss.push(os);","os=null; openSessions().forEach(function(x){if(liveState(x)==='ended')ss.push(x);});",1),
 ("    h+=selfCiH(os)+simHomeH(os);","    h+=mgrHomeH()+selfCiH(os)+sessOthersH(os)+simHomeH(os);",1),
 ("  h+=refHTML(s,C);\n","",1),
 ("+refHTML(s,false);",";\n  h+=staffHTML(s,false);",1),
 ("  var head=h, ciH='', goalH=''; h='';","  h+=sessBarH(s,C)+staffHTML(s,C);\n  var head=h, ciH='', goalH=''; h='';",1),
 ("if(openSession()){toast('⚠️ يوجد تمرين مفتوح بالفعل');return;}","if(sessArr().some(function(x){return x.date===date&&x.time===time;})){toast('⚠️ يوجد تمرين في نفس اليوم والوقت');return;}",1),
 ("    var id=uid('s');\n","    var id=uid('s'); SESS_NEW=id;\n",1),
 ("  if(openSession()){toast('⚠️ أنهِ التمرين المفتوح أولاً');return;}\n","",1),
 ("m['sessions/'+id+'/upd']=null; putMany(m); closeModal(); go('session');","m['sessions/'+id+'/upd']=null; SESS_NEW=id; putMany(m); closeModal(); go('session');",1),
 ("new Date(startTs(last)+7*86400000)","new Date(weekAfter(last))",1),
 ("Date.now()>=startTs(s)+VOTE_AFTER;","Date.now()>=voteStart(s);",1),
 ("' ويستمر 12 ساعةً.'","' ويستمر '+hrsTxt(ruleOf(s,'vl'))+'.'",1),
 ("رجع التصويت للمدة الافتراضية (12 ساعةً)'","رجع التصويت إلى مدته المعتادة ('+hrsTxt(ruleCfg('vl'))+')'",1),
 ("function tourApp(){return document.title;}","function tourApp(){var g=GID!=='local'&&GROUP.name; return g?(/^تمرين(\\s|$)/.test(g)?g:'تمرين '+g):'تمريني';}",1),
 (":'<div class=\"small muted\" style=\"margin-bottom:8px\">يفتح تصويت اللاعبين '",":!ruleOf(s,'vo')?'<div class=\"small muted\" id=\"voteOff\" style=\"margin-bottom:8px\">تصويت اللاعبين متوقف من إعدادات التمرين. اختر أفضل لاعب بنفسك.</div>':'<div class=\"small muted\" style=\"margin-bottom:8px\">يفتح تصويت اللاعبين '",1),
 ("        '<div class=\"vend\" id=\"voteEndRow\">","        (!ruleOf(s,'vo')?'':'<div class=\"vend\" id=\"voteEndRow\">",1),
 ("onclick=\"resetVoteEnd()\">الافتراضي</button>':'')+'</div>'+","onclick=\"resetVoteEnd()\">الافتراضي</button>':'')+'</div>')+",1),
 ("if(s.status!=='done'&&Date.now()<voteEnd(s)){","if(s.status!=='done'&&ruleOf(s,'vo')&&Date.now()<voteEnd(s)){",1),
 ("else if(Date.now()<voteStart(s)) msg","else if(ruleOf(s,'vo')&&Date.now()<voteStart(s)) msg",1),
 ("mp['sessions/'+s.id+'/status']='done';","mp['sessions/'+s.id+'/status']='done'; mp['sessions/'+s.id+'/rules']=ruleSnap();",1),
 ("st.field=clone(S.settings.field);","st.field=clone(S.settings.field); if((S.settings||{}).rules) st.rules=clone(S.settings.rules);",1),
 ("var K=x.apps<5?.9:x.apps<15?.7:.55;","var K=(x.apps<5?.9:x.apps<15?.7:.55)*(x.rt==null?ruleCfg('rt'):x.rt);",1),
 ("vid:vidDelta(s,id,parts)});","rt:ruleOf(s,'rt'),vid:ruleOf(s,'rt')?vidDelta(s,id,parts):{}});",1),
 ("isLate(s,id))?-.25:0;","isLate(s,id)&&ruleOf(s,'lt'))?-.25:0;",1),
 ("(lm>0?' · <span style=\"color:var(--orange)\">متأخر '+cnt(lm,'دقيقة')+'</span>':' · في الوقت 👏')","(lm>ruleOf(s2,'gr')?' · <span style=\"color:var(--orange)\">متأخر '+cnt(lm,'دقيقة')+'</span>':' · في الوقت 👏')",1),
 ("من بداية يوم التمرين إلى 3 ساعات بعد بدايته، ويُحسب","من بداية يوم التمرين إلى '+hrsTxt(ruleCfg('cc'))+' بعد بدايته، ويُحسب",1),
 ("teams:{A:{name:'الأخضر',color:lastS","teams:{A:{name:ruleTeam('A'),color:lastS",1),
 ("B:{name:'الأبيض',color:lastS","B:{name:ruleTeam('B'),color:lastS",1),
 ("att:{},goals:{},ratings:{},status:'open',created:Date.now()});","att:{},goals:{},ratings:{},status:'open',created:Date.now(),kitty:ruleKitty()});",1),
 ("Math.ceil(n*2/3))","Math.ceil(n*ruleFrac(ruleM(ym,'pa'))-1e-9))",1),
 ("تقييم (لعبوا ثلثين تمارين الشهر على الأقل)'","تقييم (لعبوا '+ruleShare(ruleM(ym,'pa'))+' تمارين الشهر على الأقل)'",1),
 ("تقييم من اللي لعبوا ثلثين التمارين على الأقل'","تقييم من اللي لعبوا '+ruleShare(ruleM(pym,'pa'))+' التمارين على الأقل'",1),
 ("n*TOTM_NEED-1e-9","n*ruleFrac(ruleM(ym,'tn'))-1e-9",1),
 ("لعبوا 50٪ على الأقل من تمارين الشهر","لعبوا '+ruleM(ym,'tn')+'٪ على الأقل من تمارين الشهر",2),
 # قائمة المتأخرين: الأرقام من الإعدادات
 ("if(x.late>=2){x.ban=LATE_BAN;","if(x.late>=lateRule().n){x.ban=lateRule().b;",1),
 ("if(x.ok>=2){x.late--;","if(x.ok>=lateRule().c){x.late--;",1),
 ("{return {id:id,ok:st[id].ok};}","{return {id:id,ok:st[id].ok,late:st[id].late};}",1),
 ("تأخيران = قائمة الحرمان · المحروم يوقف عن 3 تمارين متتالية · حضور تمرينين في الوقت يمحو تأخيرًا واحدًا. تتحدّث","'+lateRuleTxt()+'. تتحدّث",1),
 ("'+x.ok+' من 2 · باقي '+(2-x.ok===1?'تمرين واحد':'تمرينين')+' ويُمحى</div></div><span class=\"rb r-mid num\">1/2</span>","'+x.ok+' من '+lateRule().c+' · باقي '+cnt(lateRule().c-x.ok,'تمرين',1)+' ويُمحى تأخير</div></div><span class=\"rb r-mid num\">'+x.late+'/'+lateRule().n+'</span>",1),
 ("🟠 متأخر مرة</span>","🟠 عليهم تأخير</span>",1),
 ("· متأخر مرة <b","· عليهم تأخير <b",1),
 ("حضر تمرينين في الوقت وانمحى تأخيره","التزم بالوقت وانمحى تأخيره",1),
 ("sub:'تأخّر مرة · باقي '+(x.ok?'تمرين واحد':'تمرينين')+' ويُمحى'","sub:'تأخّر '+(x.late===2?'مرتين':'مرة')+' · باقي '+cnt(lateRule().c-x.ok,'تمرين',1)+' ويُمحى'",1),
 ("[['2','تأخيران يدخلانك قائمة الحرمان'","[[String(lateRule().n),latesTxt(lateRule().n)+' = قائمة الحرمان'",1),
 ("['3','المحروم يوقف عن ثلاثة تمارين متتالية'","[String(lateRule().b),'المحروم يوقف عن '+cnt(lateRule().b,'تمرين',1)",1),
 ("'حضور تمرينين في الوقت يمحو تأخيرًا واحدًا','rgba","'حضور '+cnt(lateRule().c,'تمرين',1)+' في الوقت يمحو تأخيرًا واحدًا','rgba",1),
 ("var filled=r.k==='once'?(r.ok||0):2;","var LC=lateRule().c, filled=r.k==='once'?(r.ok||0):LC;",1),
 ("txt(filled+'/2',","txt(filled+'/'+LC,",1),
 ("for(var d=0;d<2;d++){ var dx=x+112","for(var d=0;d<LC;d++){ var dx=x+112",1),
 ("🟠 متأخر مرة:","🟠 عليهم تأخير:",1),
 ("'+x.ok+' من 2';}","'+x.ok+' من '+lateRule().c;}",1),
 ("'\\nتأخيران = حرمان 3 تمارين · حضور تمرينين في الوقت يمحو تأخيرًا'","'\\n'+lateRuleTxt()",1),
 # ===== جولات البادل (sports-padel.js) =====
 ("var res=plScore(s,id,sc); if(res){","var pr=pdRes(s,id), res=pr?null:plScore(s,id,sc); if(pr){x.w+=pr.w;x.l+=pr.l;x.d+=pr.d;} if(res){",1),
 ("tm=teamOf(s,id), resT=0;\n    if(tm){","tm=teamOf(s,id), pe=pdElo(s,id), resT=pe||0;\n    if(pe===null&&tm){",1),
 ("if(s.status!=='done')return; var ta=teamOf(s,A.id)","if(s.status!=='done')return; if(pdR(s)){var ph=pdH2H(s,A.id,B.id); both+=ph.n; wA+=ph.a; wB+=ph.b; return;} var ta=teamOf(s,A.id)",1),
 ("  if(hasLineup(s)) h+=gh('التشكيلة',!done","  h+=pdDetailH(s);\n  if(hasLineup(s)&&!pdR(s)) h+=gh('التشكيلة',!done",1),
 ("<div class=\"t\">'+esc(s.teams.A.name)+' <span style=\"display:inline-flex;","<div class=\"t\">'+(pdR(s)?pdTitle(s)+'</div></div>'+chev()+'</div>':esc(s.teams.A.name)+' <span style=\"display:inline-flex;",1),
 ("</span> '+esc(s.teams.B.name)+'</div>'+\n        '</div>'+chev()+'</div>';","</span> '+esc(s.teams.B.name)+'</div>'+\n        '</div>'+chev()+'</div>');",1),
 ("Object.keys(s.goals||{}).length>0);\n  if(ended)","Object.keys(s.goals||{}).length>0)||pdPlayed(s).length>0;\n  if(ended)",1),
 ("  if(kind==='sum'||kind==='post'){\n","  if(kind==='post'&&pdR(s)) y=pdPoster(s,{c:c,y:y,F:F,txt:txt,R:R,P0:P0,shead:shead,rowBox:rowBox,circleImg:circleImg});\n  else if(kind==='sum'||kind==='post'){\n",1),
 ("kitty:ruleKitty()});","kitty:ruleKitty(),vb:pdNewVb()});",1),
 ("var LN=[['def','الدفاع'],['mid','الوسط'],['att','الهجوم']]","var LN=(SPORT==='padel'?[['def','اليسار'],['att','اليمين']]:[['def','الدفاع'],['mid','الوسط'],['att','الهجوم']])",1),
 ("if(liveState(os))a.push('الأهداف');","if(pdR(os)){if(pdLast(os))a.push('الجولات');if(pdPlayed(os).length)a.push('الترتيب');}else if(liveState(os))a.push(SETS_SPORT?'النتيجة':'الأهداف');",1),
 ("toast('تم إنشاء التمرين — اختر اللاعبين ثم وزّع الفريقين');","toast(SPORT==='padel'?'تم إنشاء التمرين. اختر اللاعبين':'تم إنشاء التمرين — اختر اللاعبين ثم وزّع الفريقين');",1),
 # ===== رسالة رفض الحفظ (قواعد الحماية) =====
 ('الحفظ مرفوض من قاعدة البيانات. تأكد أنك نشرت القواعد الجديدة في Firebase.','الحفظ مرفوض. حدّث الصفحة، وإذا تكرر ادخل بكلمة السر من جديد.',1),
 # ===== طلبات المستخدم (27 ديسمبر): بدون «الإعدادات والنسخ الاحتياطي»، والعمر والجوال اختياريان، وبدون رمز القرد =====
 ('  if(isCoach) h+=\'<div class="card" style="margin-top:26px"><div class="cell tap ind" onclick="openSettings()">\'+tile(\'#8E8E93\',\'gear\')+\'<div class="body"><div class="t">الإعدادات والنسخ الاحتياطي</div></div>\'+chev()+\'</div></div>\';\n','  if(isCoach) h+=rulesCell(26);\n',1),
 # ===== «الإدارة والحكام» (sports-staff.js) =====
 ("archive:renderArchive,stats:renderStats})[curTab]","archive:renderArchive,stats:renderStats,staff:renderStaff})[curTab]",1),
 ("h+=crowdCardH(); h+=injHomeH();","h+=crowdCardH(); h+=stfHomeH(); h+=injHomeH();",1),
 ("if(rf&&rf.id&&ids.indexOf(rf.id)<0) ids.push(rf.id);","var rk=rf&&(rf.id||rf.st); if(rk&&ids.indexOf(rk)<0) ids.push(rk);",1),
 ("return loadImg(photoSrc(P(id)));}))).then(function(r){\n    var ph={}; ids.forEach(function(id,i){ph[id]=r[i+2];});\n    var url; try{url=drawLineup2(","return loadImg(photoSrc(P(id)||stfP(id)));}))).then(function(r){\n    var ph={}; ids.forEach(function(id,i){ph[id]=r[i+2];});\n    var url; try{url=drawLineup2(",1),
 ("im=REF.id&&ph[REF.id];","im=ph[REF.id||REF.st];",1),
 ('🙈 ','',4),
 ('رقم الجوال (للواتساب، يشوفه مجلس الإدارة بس)','رقم الجوال (اختياري، للواتساب ويشوفه مجلس الإدارة بس)',1),
 ('\'<span class="lbl">العمر</span><input class="field num" id="f_age"','\'<span class="lbl">العمر (اختياري)</span><input class="field num" id="f_age"',1),
 ("  if(!p.age)m.push('العمر');\n",'',1),
 ('تمرين ساف','تمريني',4),
]
for old,new,n in CHANGES:
    c=s.count(old)
    if c<n: sys.exit('خطأ: لم أجد "%s" (وجدت %d، المتوقع %d)'%(old[:60],c,n))
    s=s.replace(old,new)
s=s.replace('/*SPORTLAYER*/',layer,1)
s=s.replace('/*SPORTLATE*/',volley,1)
for left in ['تمرين ساف','saff_tr_','saff_training_v1','var ROOT = "training";','saff.png','saff-white.png','icon-saff','الاتحاد السعودي','training.html','24.820861','potm-2026','🙈']:
    if left in s: sys.exit('خطأ: بقي "%s"'%left)
open(OUT,'w',encoding='utf-8').write(s); print('تم إنشاء',OUT)
