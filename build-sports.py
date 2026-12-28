# يبني تطبيق «تمريني» (sports.html) متعدد الرياضات من training.html + sports-layer.js
# الاستخدام: python3 build-sports.py
#   python3 build-sports.py --all  ← نسخة اختبار محلية (sports-all.html) كل الرياضات فيها مفتوحة، ما تنرفع ولا تنتشر
import re,sys
ALL='--all' in sys.argv
SRC='training.html'; OUT='sports-all.html' if ALL else 'sports.html'
# الرياضات المعلّقة: تظهر في القائمة بعبارة «قريبًا» وما تنفتح، وبياناتها باقية في قاعدة البيانات. لإرجاع رياضة احذفها من هنا.
SOON=[] if ALL else ['volleyball','padel']
s=open(SRC,encoding='utf-8').read()
layer=open('sports-layer.js',encoding='utf-8').read()
volley=open('sports-sets.js',encoding='utf-8').read()+'\n'+open('sports-self.js',encoding='utf-8').read()+'\n'+open('sports-secure.js',encoding='utf-8').read()+'\n'+open('sports-admin.js',encoding='utf-8').read()+'\n'+open('sports-move.js',encoding='utf-8').read()+'\n'+open('sports-video.js',encoding='utf-8').read()

# التطبيقان القديمان بعد نقلهما إلى مجموعتين (sports-move.js). رمز المجموعة ثابت، ومنه تُعرف خصائص التطبيق القديم:
# root (قاعدة بياناته، وبها بصمات كلمات سر اللاعبين)، وelite = خصائص نخبة السبت. وقائمة المتأخرين وموقع الملعب من مصدرهما الأصلي.
LATE=re.search(r"var LATE_BASE = (\{.*?\});', 1\)",open('build-elite.py',encoding='utf-8').read()).group(1)
FIELD=re.search(r"var FIELD_DEFAULT=(\{.*?\});",s).group(1)
OLD_DECL=("var OLD_APPS={nukhba:{name:'نخبة السبت',inv:'تمرين نخبة السبت',root:'training_elite',elite:true,field:"+FIELD+",late:"+LATE+"},"
          "saff:{name:'تمرين ساف',inv:'تمرين ساف',root:'training',field:"+FIELD+"}}, OLDG=OLD_APPS[GID]||null; // تطبيقات قديمة منقولة إلى مجموعات\n")
SPORT_DECL = ('var SOON='+repr(SOON)+'; // رياضات معلّقة (قريبًا)\n'
              'var SPORT=(function(){try{var s=localStorage.getItem("saff_sp_sport");return ["football","volleyball","padel"].indexOf(s)>=0&&SOON.indexOf(s)<0?s:"football";}catch(e){return "football";}})();\n'
              'var GID=(function(){var m=location.search.match(/[?&]g=([A-Za-z0-9_\\-]+)/),g=m&&m[1];try{if(g)localStorage.setItem("saff_sp_group",g);else g=localStorage.getItem("saff_sp_group");}catch(e){} if(/[?&]local(&|=|$)/.test(location.search))return "local"; return g||"";})();\n'
              '/*OLDAPPS*/'
              'var ROOT = "tm/"+(GID||"none")+"/"+SPORT;')
CHANGES=[
 ('var ROOT = "training";',SPORT_DECL,1),
 ('manifest-training.json','manifest-sports.json',1),
 ("'saff_training_v1'","'saff_sports_v1'",1),
 ('saff_tr_','saff_sp_',10),
 ('<picture><source srcset="saff-white.png" media="(prefers-color-scheme: dark)"><img class="logo" src="saff.png" alt="الاتحاد السعودي لكرة القدم"></picture>',
  '<img class="logo" src="icon-sports-192.png" alt="" onclick="sportMenu()" style="cursor:pointer;border-radius:8px">',1),
 ('icon-saff-192.png','icon-sports-192.png',2),
 ("loadImg('saff-white.png')","loadImg('icon-sports-192.png')",2),
 # كلمة سر اللاعب مشتركة بين الرياضات
 ("var x=ROOT+'|'+id+'|'+pin+'|saff'","var x=(OLDG?OLDG.root:'sports')+'|'+id+'|'+pin+'|saff'",1), # المجموعة المنقولة تبقى كلمات سر لاعبيها
 # خصائص «نخبة السبت» في مجموعتها المنقولة فقط
 ('var FEAT_TRAITS = true;','var FEAT_TRAITS = !(OLDG&&OLDG.elite);',1),
 ('var FEAT_SELFISH = true;','var FEAT_SELFISH = !(OLDG&&OLDG.elite);',1),
 ('POTM_DAYS=5, POTM_SAT=false;','POTM_DAYS=5, POTM_SAT=!!(OLDG&&OLDG.elite);',1),
 ('var POTM_CROWN={};','var POTM_CROWN=OLDG&&OLDG.elite?/*CROWN*/{}:{};',1),
 ("var INV_DEFAULT='تمرين ساف #","var INV_DEFAULT=(OLDG?OLDG.inv:'تمريني')+' #",1),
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
 ("p:'الهدّافين وصنّاع الأهداف وأفضل لاعب — تتحدّث أول ما تنتهي المباراة.'",
  "p:(SETS_SPORT?'الأكثر فوزاً وحضوراً وأفضل لاعب — تتحدّث أول ما تنتهي المباراة.':'الهدّافين وصنّاع الأهداف وأفضل لاعب — تتحدّث أول ما تنتهي المباراة.')",1),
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
 ("return NEWS.filter(function(n){return sn.indexOf(n.id)<0;});","return NEWS.filter(function(n){return sn.indexOf(n.id)<0&&(!n.coach||isCoach);});",1),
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
  {id:'vid1',coach:1,ic:'🎥',t:'جديد: عين المدرب',h:'إحصائيات من فيديو التمرين',s:'صوّر التمرين بجوال ثابت، والتطبيق يحسب جري كل لاعب وسرعته.',
   rows:[['🏃','المسافة والسرعة','تدخل في طاقتي السرعة والبدنية'],['👆','أنت تسمّي اللاعبين','يعرض لك صورة اللاعب وتختار اسمه'],['🔒','الفيديو يبقى في جهازك','ولا يُرفع إلى الإنترنت']],
   go:'افتح عين المدرب',act:'vidHome()'}
];""",1),
 # ===== رسالة رفض الحفظ (قواعد الحماية) =====
 ('الحفظ مرفوض من قاعدة البيانات. تأكد أنك نشرت القواعد الجديدة في Firebase.','الحفظ مرفوض. حدّث الصفحة، وإذا تكرر ادخل بكلمة السر من جديد.',1),
 # ===== طلبات المستخدم (27 ديسمبر): بدون «الإعدادات والنسخ الاحتياطي»، والعمر والجوال اختياريان، وبدون رمز القرد =====
 ('  if(isCoach) h+=\'<div class="card" style="margin-top:26px"><div class="cell tap ind" onclick="openSettings()">\'+tile(\'#8E8E93\',\'gear\')+\'<div class="body"><div class="t">الإعدادات والنسخ الاحتياطي</div></div>\'+chev()+\'</div></div>\';\n','',1),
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
# الفحص قبل حقن ملفاتنا: بيانات التطبيقين القديمين فيها مقصودة (OLD_APPS)
for left in ['تمرين ساف','saff_tr_','saff_training_v1','var ROOT = "training";','saff.png','saff-white.png','icon-saff','الاتحاد السعودي','training.html','24.820861','potm-2026','🙈']:
    if left in s: sys.exit('خطأ: بقي "%s"'%left)
s=s.replace('/*OLDAPPS*/',OLD_DECL,1).replace('/*CROWN*/{}',"{'2026-11':'potm-2026-11.jpg'}",1)
s=s.replace('/*SPORTLAYER*/',layer,1)
s=s.replace('/*SPORTLATE*/',volley,1)
open(OUT,'w',encoding='utf-8').write(s); print('تم إنشاء',OUT)
