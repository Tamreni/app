// صلاحية الإداري: لاعب مسجّل يختاره مجلس الإدارة لتمرين واحد. القواعد نفسها ثم التطبيق الحقيقي على المحاكي
const L=require('./lib.js'),{req,ok,hash,admin,anon}=L, fs=require('fs'), path=require('path'), {chromium}=require('playwright');
const THEME=process.env.THEME||'light', W=path.join(__dirname,'../.work'), BASE='http://127.0.0.1:8765/sports.html', TS={'.sv':'timestamp'}, OLD=path.join(__dirname,'before_mgr.rules.json');
const g='gt1', F='tm/'+g+'/football/', CH=hash(g,'2468'), JH=hash(g,'join|play1');
const dt=(d,h)=>{const x=new Date(Date.now()+d*864e5+3*36e5); return {date:x.toISOString().slice(0,10),time:h};};
const pin=(id,p)=>{let x='sports|'+id+'|'+p+'|saff',a=0x811c9dc5,b=5381;for(let i=0;i<x.length;i++){const c=x.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=(Math.imul(b,33)+c)>>>0;}return a.toString(16)+'.'+b.toString(16);};
const seed=()=>{ const P={},att={}; 'سالم فهد ناصر علي خالد ماجد'.split(' ').forEach((n,i)=>{P['p'+(i+1)]={name:n,age:25,foot:'R',pos:'CM',attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25},created:1};att['p'+(i+1)]=true;});
  const T={A:{name:'الأخضر',slots:{}},B:{name:'الأبيض',slots:{}}}, s=(n,o)=>({num:n,size:7,status:'open',created:n,att,teams:T,...o});
  return {tm_groups:{[g]:{name:'شباب الحي',created:1,lk:true}},tm_secrets:{[g]:{ch:CH,jh:JH}},tm:{[g]:{football:{players:P,phones:{p1:'966500000000'},pins:{p1:pin('p1','1111'),p2:pin('p2','2222')},settings:{a:1},
    sessions:{s0:s(1,{...dt(-7,'20:00'),status:'done',mgr:'p1',finished:1}),s1:s(2,{...dt(1,'20:00'),mgr:'p1',votes:{p3:'p2'}}),s2:s(3,{...dt(4,'20:00')})}}}}}; };
(async()=>{
  fs.mkdirSync(W,{recursive:true});
  // ===== القواعد =====
  await L.rules(L.NEW); await admin('',seed());
  const join=async(k,h)=>{const u=await anon(); await req('PUT','tm_try/'+g+'/'+u.localId,{k,h,n:1,t:TS},u.idToken); ok((await req('PUT','tm_members/'+g+'/'+u.localId+'/'+k,h,u.idToken)).ok,'دخول جهاز '+k); return u;};
  const bind=(u,p,h)=>req('PUT','tm_members/'+g+'/'+u.localId+'/p/football/'+p,h,u.idToken);
  const can=async(p,v,u,m)=>ok((await req('PUT',F+p,v,u.idToken)).ok,'مسموح: '+m+' '+p), no=async(p,v,u,m)=>ok((await req('PUT',F+p,v,u.idToken)).status===401,'مرفوض: '+m+' '+p);
  const a=await join('j',JH), b=await join('j',JH), x=await anon();
  await no('sessions/s1/att/p6',null,a,'الإداري قبل إثبات اسمه');
  ok((await bind(a,'p1','x.y')).status===401,'مرفوض: كلمة سر لاعب غلط'); ok((await bind(a,'p5','x.y')).status===401,'مرفوض: لاعب بلا كلمة سر'); ok((await bind(x,'p1',pin('p1','1111'))).status===401,'مرفوض: غريب من خارج المجموعة');
  ok((await req('PUT','tm_members/'+g+'/'+b.localId+'/p/football/p1',pin('p1','1111'),a.idToken)).status===401,'مرفوض: إثبات لجهاز آخر');
  ok((await bind(a,'p1',pin('p1','1111'))).ok&&(await bind(b,'p2',pin('p2','2222'))).ok,'مسموح: كل لاعب يثبت اسمه');
  const good=[['att/p6',null],['att/p6',true],['conf/p6','called'],['checkin/p2',5],['checkin/p2',null],['lateMins/p2',4],['absent/p3',true],['teams/A/slots/x1','p1'],['teams/A/cap','p1'],['goals/g1',{t:'A',s:'p1',at:1}],['timer',{half:1}],['notes','ملاحظة'],['kitty/total',100],['kitty/paid/p2',true],['kitty/paid',null],['ref','p4'],['ko1','A'],['time','21:00'],['title','ودية']];
  for(const [k,v] of good) await can('sessions/s1/'+k,v,a,'الإداري في تمرينه');
  for(const [k,v] of good.filter(x=>x[0]!=='checkin/p2')) await no('sessions/s2/'+k,v,a,'الإداري في تمرين آخر');
  for(const [k,v] of [['att/p6',null],['goals/g2',{t:'A'}],['kitty/total',5]]){ await no('sessions/s1/'+k,v,b,'لاعب آخر'); await no('sessions/s0/'+k,v,a,'الإداري في تمرين منتهٍ'); }
  for(const [k,v] of [['mgr','p2'],['mgrR',true],['mgrName','x'],['status','done'],['votes',null],['votes/p3',null],['ratings/p1',10],['mvp','p1'],['ratingsPub',1],['upd',{}],['rules',{}],['vid',{}],['finished',1],['hack',1],['ciGeo',null]]) await no('sessions/s1/'+k,v,a,'الإداري');
  for(const [k,v] of [['sessions/s1',null],['sessions/s9',{date:'2026-12-30',mgr:'p1'}],['sessions/s2/mgr','p1'],['players/p1/attrs/pac',99],['players/p2',null],['settings/a',2],['phones/p1','1'],['pins/p2',null],['inj/p2',{a:1}]]) await no(k,v,a,'الإداري');
  ok((await req('GET',F+'phones',undefined,a.idToken)).status===401,'مرفوض: الإداري يقرأ أرقام الجوالات');
  ok((await req('PATCH','tm/'+g+'/football',{'sessions/s1/att/p6':null,'sessions/s2/att/p6':null},a.idToken)).status===401,'مرفوض: دفعة فيها تمرين آخر');
  await admin(F+'sessions/s1/mgrR',true); for(const [k,v] of [['ratings/p1',8],['mvp','p2'],['ratingsPub',5]]) await can('sessions/s1/'+k,v,a,'الإداري بعد السماح بالتقييم'); await no('sessions/s1/votes/p3',null,a,'التصويت بعد السماح بالتقييم');
  await admin(F+'sessions/s1/mgr','p2'); await no('sessions/s1/att/p6',null,a,'الإداري السابق بعد تغييره'); await can('sessions/s1/att/p6',null,b,'الإداري الجديد');
  await admin(F+'pins/p2',null); await no('sessions/s1/att/p6',true,b,'الإداري بعد إعادة تعيين كلمة سره');
  await admin(F+'pins/p2',pin('p2','2222')); await admin('tm_secrets/'+g+'/jh','new.1'); await no('sessions/s1/att/p6',true,b,'الإداري بعد تغيير كلمة دخول المجموعة');

  // ===== التطبيق =====
  await L.rules(OLD); const s0=seed(); delete s0.tm[g].football.sessions.s1.mgr; delete s0.tm[g].football.pins.p1; await admin('',s0);
  const br=await chromium.launch(), errs=[];
  const dev=async(ls={})=>{ const cx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ar',timezoneId:'Asia/Riyadh',colorScheme:THEME}); await cx.addInitScript(o=>{ if(!localStorage.__s){localStorage.__s=1;Object.entries({saff_sp_open:'*',saff_sp_tour:'1',saff_sp_crowdintro:'1',saff_sp_guide:'1',saff_sp_rules:'1',saff_sp_vidseen2:'1',saff_sp_news:'["totm2","sim1","guide1","vid2","rules1","week1","mgr1","staff2","tour2","cap1"]',...o}).forEach(([k,v])=>localStorage.setItem(k,v));} },ls);
    await cx.route(/^https:/,r=>{const m=r.request().url().match(/firebasejs\/[\d.]+\/(firebase-[a-z]+-compat\.js)/); if(!m)return r.abort(); let t=fs.readFileSync(path.join(process.env.FBDIR,m[1]),'utf8');
      if(/auth-compat/.test(m[1])) t+=`\n;(function(){var i=firebase.initializeApp;firebase.initializeApp=function(c){var a=i.call(firebase,c);firebase.database().useEmulator('127.0.0.1',9000);firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});return a;};})();`; r.fulfill({contentType:'application/javascript',body:t});});
    const p=await cx.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p; };
  const url=BASE+'?g='+g, home=p=>p.waitForSelector('#pg-home.active',{timeout:15000}).then(()=>p.waitForFunction(()=>ready,null,{timeout:15000})), w=(p,t=600)=>p.waitForTimeout(t), S1=k=>admin(F+'sessions/s1'+(k?'/'+k:''));
  const shot=async(p,n)=>{ await w(p,900); await p.screenshot({path:`${W}/mgr-${n}-${THEME}.png`}); ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'لا شيء خارج عرض الشاشة: '+n); };
  const co=await dev({['saff_sp_coach_'+g]:'1',['saff_sp_ch_'+g]:CH}), pl=await dev({['saff_sp_join_'+g]:JH});
  await co.goto(url); await home(co); await w(co); await co.evaluate(()=>mgrNews()); await w(co,900); await co.selectOption('#mgrSel','p1'); ok((await co.textContent('#mgrHint')).includes('قواعد الحماية'),'قبل نشر القواعد: تنبيه واضح لمجلس الإدارة');
  ok(!(await co.$('#mgrSel option[value=__other]')),'الاختيار من اللاعبين المسجلين فقط'); await co.evaluate(()=>closeModal());
  await L.rules(L.NEW); await co.reload(); await home(co); await w(co); await co.evaluate(()=>mgrNews()); await w(co,900); await co.selectOption('#mgrSel','p1'); ok((await co.textContent('#mgrHint')).includes('لم يدخل باسمه بعد'),'تنبيه: اللاعب لم يدخل باسمه بعد'); await shot(co,'pick');
  await co.click('#mgrSave'); await w(co); ok((await S1('mgr'))==='p1'&&!(await S1('mgrR')),'حُفظ الإداري في التمرين الأول'); ok(!(await admin(F+'sessions/s2/mgr')),'والثاني بلا إداري');
  await pl.goto(url); await home(pl); await w(pl); ok(!(await pl.$('.mgrHome')),'قبل الدخول بالاسم: لا بطاقة');
  await pl.evaluate(()=>{closeModal();askMe();}); await w(pl); await pl.selectOption('#meSel','p1').catch(()=>{}); 
  for(const [i,v] of [['#mePin','1111'],['#mePin2','1111']]) if(await pl.$(i)&&await pl.isVisible(i)) await pl.fill(i,v);
  await pl.click('#meOk'); await w(pl,1500); await pl.evaluate(()=>closeModal()); await w(pl);
  ok(await pl.evaluate(()=>myId()==='p1'),'اللاعب دخل باسمه وكلمة سره'); ok(await pl.isVisible('.mgrHome')&&await pl.isVisible('.tab[data-t=session]'),'بطاقة الإداري وتبويب التمرين ظهرا وحدهما'); ok(await pl.evaluate(()=>!isCoach),'وهو في الرئيسية لاعب عادي'); await shot(pl,'home');
  await pl.click('.mgrHome'); await w(pl,900); ok(await pl.evaluate(()=>MGR&&openSession().id==='s1'&&openSessions().length===1),'البطاقة تفتح تمرينه وحده'); await pl.evaluate(()=>scrollTo(0,0)); await shot(pl,'session');
  const tx=await pl.textContent('#pg-session'); ok(!/تقييم اللاعبين من|من صوّت لمين|تقييم اللاعبينتسليم/.test(tx)&&!(await pl.$('.rvin')),'لا تقييم ولا أصوات'); for(const q of ['#finishBtn','#delSess','#fieldBtn','#sessAdd','#mvpSel','#vidOpen']) ok(!(await pl.$(q)),'غير موجود للإداري: '+q);
  await pl.evaluate(()=>openMgr()); ok(!(await pl.$('#mgrSel')),'الإداري لا يغيّر الإداري');
  // يعدّل من الأزرار نفسها
  await pl.evaluate(()=>openCheckin()); await w(pl); await pl.evaluate(()=>setCi('p2','ok')); await w(pl); ok(typeof (await S1('checkin/p2'))==='number','يحضّر لاعبًا'); await pl.evaluate(()=>closeModal());
  await pl.evaluate(()=>autoBalance()); await w(pl,2500); await pl.evaluate(()=>closeModal()); ok(Object.keys((await S1('teams/A/slots'))||{}).length>0,'يوزّع التشكيلة');
  await pl.evaluate(()=>{openGoal();}); await w(pl); await pl.evaluate(()=>{window._g.t='A';window._g.s='p2';saveGoal();}); await w(pl); ok(Object.values((await S1('goals'))||{}).length===1,'يسجّل هدفًا');
  await pl.evaluate(()=>applyConf('s1','p6','no')); await w(pl); ok(!(await S1('att/p6')),'يعدّل القائمة'); await pl.evaluate(()=>kittyToggle('s1','p3')); await w(pl); ok((await S1('kitty/paid/p3'))===true,'يسجّل القطة');
  await pl.evaluate(()=>openNewSession('s1')); await w(pl); await pl.fill('#ns_title','ودية الحي'); await pl.click('#ns_save'); await w(pl,900); let s=await S1(); ok(s.title==='ودية الحي'&&s.status==='open'&&s.mgr==='p1'&&s.votes.p3==='p2'&&Object.keys(s.goals).length===1,'يعدّل اسم التمرين وبقية بياناته باقية');
  await co.waitForTimeout(300); ok(await co.evaluate(()=>S.sessions.s1.title==='ودية الحي'),'التعديل وصل إلى جوال مجلس الإدارة');
  await pl.evaluate(()=>openShare('s1')); await w(pl); ok(await pl.isVisible('#sh-lineup')&&!(await pl.$('#sh-wa'))&&!(await pl.$('#sh-mvp')),'المشاركة: الصور فقط بلا أرقام ولا أصوات'); await shot(pl,'share'); await pl.evaluate(()=>closeModal());
  await pl.evaluate(()=>openPlayer('p2')); await w(pl); ok(!(await pl.$('#editPlayer'))&&!(await pl.$('#pinRow')),'ملف اللاعب بلا تعديل'); await pl.evaluate(()=>closeModal());
  await pl.evaluate(()=>{put('players/p2/attrs/pac',99);put('settings/a',5);put('sessions/s2/notes','x');put('sessions/s1/status','done');}); await w(pl); let all=await admin('tm/'+g+'/football'); ok(all.players.p2.attrs.pac===70&&all.settings.a===1&&!all.sessions.s2.notes&&all.sessions.s1.status==='open','التطبيق نفسه يرفض ما خارج تمرينه');
  ok(!(await pl.evaluate(()=>document.getElementById('bnErr').classList.contains('show'))),'بدون رسالة خطأ');
  await pl.evaluate(()=>coachClick()); await w(pl); ok(await pl.isVisible('#cc'),'زر مجلس الإدارة يطلب كلمة السر كالمعتاد'); await pl.evaluate(()=>closeModal());
  await pl.evaluate(()=>go('home')); await w(pl); ok(await pl.evaluate(()=>!isCoach&&!MGR),'الرجوع للرئيسية يعيده لاعبًا');
  await pl.reload(); await home(pl); await w(pl,1000); ok(await pl.isVisible('.mgrHome'),'الصلاحية باقية بعد إعادة فتح التطبيق');
  // السماح بالتقييم
  await co.evaluate(()=>{sessPick('s1','session');openMgr();}); await w(co); await co.check('#mgrRate'); await co.click('#mgrSave'); await w(co); await pl.click('.mgrHome'); await w(pl); ok(!!(await pl.$('.rvin'))&&!!(await pl.$('#mvpSel'))&&!(await pl.$('#voteWho')),'بعد السماح: التقييم ظهر، والأصوات مخفية');
  await pl.fill('#rin-p2','8.5'); await pl.dispatchEvent('#rin-p2','change'); await w(pl); ok((await S1('ratings/p2'))===8.5,'يحفظ التقييم'); await pl.evaluate(()=>{setMvp('p2');setRatingsPub(true);}); await w(pl); ok((await S1('mvp'))==='p2'&&!!(await S1('ratingsPub'))&&(await admin(F+'players/p2/attrs/pac'))===70,'يسلّم التقييم، والطاقات لا تتغيّر من جواله');
  // مجلس الإدارة ينهي
  await co.evaluate(()=>finishSession()); await w(co); await co.evaluate(()=>{const b=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&x.textContent.trim()==='إنهاء').pop(); b.click();}); await w(co,1200); s=await S1(); ok(s.status==='done'&&!!s.upd&&!!s.upd.p2,'مجلس الإدارة ينهي التمرين والطاقات تُحسب');
  await w(pl); ok(await pl.evaluate(()=>!isCoach&&!MGR&&curTab==='home')&&!(await pl.$('.mgrHome'))&&!(await pl.isVisible('.tab[data-t=session]')),'صلاحية الإداري انتهت فورًا');
  // إلغاء الإداري والخروج
  await co.evaluate(()=>{closeModal();sessPick('s2','session');openMgr();}); await w(co); await co.selectOption('#mgrSel','p1'); await co.click('#mgrSave'); await w(pl,1000); ok(await pl.isVisible('.mgrHome'),'إداري لتمرين آخر: البطاقة ترجع بلا تحديث');
  await pl.click('.mgrHome'); await w(pl); await co.evaluate(()=>openMgr()); await w(co); await co.selectOption('#mgrSel',''); await co.click('#mgrSave'); await w(pl,1000); ok(await pl.evaluate(()=>!isCoach&&curTab==='home')&&!(await pl.$('.mgrHome')),'إلغاء الإداري يخرجه وهو داخل الصفحة');
  await co.evaluate(()=>openMgr()); await w(co); await co.selectOption('#mgrSel','p1'); await co.click('#mgrSave'); await w(pl,1000); const uid=await pl.evaluate(()=>secUid()); await pl.evaluate(()=>{logoutMe();render();}); await w(pl); ok(!(await admin('tm_members/'+g+'/'+uid+'/p'))&&!(await pl.$('.mgrHome')),'خروج اللاعب من اسمه يلغي إثبات جهازه');
  ok(await co.evaluate(()=>isCoach&&!MGR),'مجلس الإدارة بقي كما هو');
  // بطاقة تحديث القواعد لصاحب التطبيق
  await admin('tm_admin/h',hash('_admin','admin|master99')); await admin('tm_admin/on',true); await L.rules(OLD);
  const ad=await dev(); await ad.goto(BASE+'?admin'); await ad.waitForSelector('#admUp .gs-card'); await ad.waitForFunction(()=>!document.getElementById('admCopy').disabled); await shot(ad,'rules'); ok((await ad.evaluate(()=>ADM_RULES)).includes('tm_v2'),'صفحة المدير تعطيه القواعد الجديدة جاهزة للنسخ');
  fs.writeFileSync(W+'/copied.rules.json',await ad.evaluate(()=>ADM_RULES)); await L.rules(W+'/copied.rules.json'); await ad.reload(); await ad.waitForSelector('#ap'); await w(ad,900); ok(!(await ad.$('#admUp .gs-card')),'بعد النشر تختفي البطاقة');
  ok(!errs.length,'بدون أخطاء في الصفحة '+errs.slice(0,3).join(' | ')); await br.close();
})().catch(e=>{console.log('CRASH',e.stack.replace(/\n/g,' | '));process.exit(1);});
