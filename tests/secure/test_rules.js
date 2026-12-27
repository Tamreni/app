// اختبار القواعد نفسها ضد محاكي Firebase
const L=require('./lib.js'),{req,ok,hash,admin,anon}=L, TS={'.sv':'timestamp'};
(async()=>{
  const g='gt1', F='tm/'+g+'/football/', H=c=>hash(g,c), CH=H('2468'), JH=H('join|play1');
  const can=async(m,p,b,t,msg)=>ok((await req(m,p,b,t)).ok,'مسموح: '+msg), no=async(m,p,b,t,msg)=>ok((await req(m,p,b,t)).status===401,'مرفوض: '+msg);
  const attempt=(u,k,h,n,gg=g)=>req('PUT','tm_try/'+gg+'/'+u.localId,{k,h,n,t:TS},u.idToken);
  const member=(u,k,h,gg=g)=>req('PUT','tm_members/'+gg+'/'+u.localId+'/'+k,h,u.idToken);
  const claim=async(u,k,h,n)=>{const a=await attempt(u,k,h,n); return a.ok&&(await member(u,k,h)).ok;};
  // --- الوضع القديم: إثبات المشكلة
  await L.rules(L.OLD); await admin('',L.seed(g)); let x=await anon();
  ok((await req('GET',F+'phones',undefined,x.idToken)).v.p1==='966500000000','القديم: أي غريب يقرأ أرقام الجوالات');
  ok((await req('DELETE',F+'players/p2',undefined,x.idToken)).ok,'القديم: أي غريب يحذف لاعباً');
  // --- الوضع الجديد
  await L.rules(L.NEW); await admin('',L.seed(g));
  await no('GET','tm_groups',undefined,null,'قراءة بدون تسجيل'); await can('GET','tm_groups',undefined,x.idToken,'قائمة أسماء المجموعات');
  for(const p of ['tm','tm/'+g,F+'players',F+'phones',F+'sessions','tm_secrets','tm_secrets/'+g,'tm_members/'+g,'tm_try/'+g]) await no('GET',p,undefined,x.idToken,'غريب يقرأ '+p);
  for(const [p,v] of [[F+'players/p1/name','x'],[F+'phones/p1','1'],['tm',null],['tm_groups/'+g,null],['tm_groups/'+g+'/name','x'],['tm_groups/'+g+'/ch','z'],['tm_groups/'+g+'/ch',null],['tm_groups/'+g+'/lk',true],['tm_secrets/'+g+'/ch','fake'],['tm_secrets/'+g+'/jh','fake'],['tm/new1/football/players/p1',{name:'x'}],['tm_rules',1]]) await no('PUT',p,v,x.idToken,'غريب يكتب '+p+' = '+JSON.stringify(v));
  // النقل
  await can('PUT','tm_secrets/'+g+'/ch',CH,x.idToken,'نقل بصمة الإدارة كما هي'); await can('PUT','tm_secrets/'+g+'/jh',JH,x.idToken,'نقل بصمة الدخول كما هي');
  await can('PUT','tm_groups/'+g+'/lk',true,x.idToken,'علامة القفل بعد النقل'); await can('DELETE','tm_groups/'+g+'/ch',undefined,x.idToken,'حذف البصمة المكشوفة بعد نقلها'); await can('DELETE','tm_groups/'+g+'/jh',undefined,x.idToken,'حذف بصمة الدخول المكشوفة');
  await no('PUT','tm_secrets/'+g+'/ch',CH,x.idToken,'كتابة البصمة مرة ثانية'); await no('PUT','tm_groups/'+g+'/ch',H('9999'),x.idToken,'إرجاع بصمة مزيفة للقائمة'); await no('GET',F+'players',undefined,x.idToken,'غريب بعد النقل');
  // الدخول
  let p=await anon(); ok(!(await member(p,'j',JH)).ok,'مرفوض: عضوية بدون محاولة مسجلة'); ok(!(await claim(p,'j',H('join|xxxx'),1)),'مرفوض: كلمة دخول غلط'); ok(!(await member(p,'j',JH)).ok,'مرفوض: بصمة تختلف عن المحاولة');
  ok(!(await attempt(p,'j',JH,1)).ok,'مرفوض: تصفير عدّاد المحاولات'); ok(await claim(p,'j',JH,2),'مسموح: كلمة الدخول الصحيحة'); ok(!(await member(p,'c',JH)).ok,'مرفوض: اللاعب يعطي نفسه الإدارة');
  ok(!(await req('PUT','tm_members/'+g+'/'+x.localId+'/j',JH,p.idToken)).ok,'مرفوض: كتابة عضوية جهاز ثاني');
  const T=p.idToken;
  for(const k of ['players','sessions','weeks','settings','potm','crowd','pins','inj','photos/p1']) await can('GET',F+k,undefined,T,'لاعب يقرأ '+k);
  for(const k of ['phones','push','pushLog','sandbox']) await no('GET',F+k,undefined,T,'لاعب يقرأ '+k); await no('GET','tm_secrets/'+g,undefined,T,'لاعب يقرأ البصمات');
  const rec={name:'جديد',age:20,foot:'R',sm:3,wf:3,pos:'CM',pos2:'',attrs:{pac:60,gk:25},created:1,selfReg:true};
  const good=[['players/p9',rec],['players/p1/age',30],['players/p1/pos2',''],['players/p1/bday','01-05'],['players/p1/bday',null],['players/p1/pv',5],['photos/p1','data:image/jpeg;base64,xx'],['photos/p1',null],['pins/p1','a.b'],['sessions/s1/votes/p1','p2'],['sessions/s1/checkin/p1',5],['sessions/s1/ciGeo/p1',{d:5,a:6}],['sessions/s1/kitty/paid/p1','self'],['sessions/s1/kitty/paid/p1',null],['potm/2026-12/c',['p1','p2']],['potm/2026-12/r',2],['potm/2026-12/v/p1','p2'],['crowd/p1/q1','p2'],['crowd/p1/_r',1],['push/k1',{s:{endpoint:'e',keys:{a:'b'}},me:'p1',at:1}],['push/k1',null]];
  for(const [k,v] of good) await can('PUT',F+k,v,T,'لاعب يكتب '+k);
  const bad=[['players',null],['players/p1',null],['players/p1',{name:'z',selfReg:true}],['players/p8',{...rec,attrs:{pac:99}}],['players/p1/attrs/pac',99],['players/p1/hidden',true],['players/zz/name','x'],['pins/p1','c.d'],['sessions/s1',null],['sessions/s1/status','done'],['sessions/s0/votes/p1','p2'],['sessions/s1/checkin/p1',9],['sessions/s1/kitty/paid/p2',null],['sessions/s1/kitty/paid/p1',true],['sessions/s1/goals/g1',{s:'p1'}],['sessions/zz/votes/p1','p2'],['potm/2026-12/c',['p1']],['potm/2026-12',null],['settings/a',2],['weeks/w',1],['inj/p1',{back:1}],['phones/p1','1'],['pushLog/a',1],['photos/p1','http://x'],['hack',1]];
  for(const [k,v] of bad) await no('PUT',F+k,v,T,'لاعب يكتب '+k);
  await no('GET','tm/other/football/players',undefined,T,'لاعب يقرأ مجموعة ثانية');
  // الإدارة
  let c=await anon(); ok(await claim(c,'c',CH,1),'مسموح: كلمة الإدارة الصحيحة'); const K=c.idToken;
  await can('GET',F+'phones',undefined,K,'الإدارة تقرأ الأرقام'); await can('PATCH','tm/'+g+'/football',{'players/p2/attrs/pac':88,'phones/p2':'966','pins/p1':null,'sessions/s1/goals/g1':{s:'p1'}},K,'الإدارة تكتب عدة قيم'); await can('PUT',F+'sandbox',{players:{a:1}},K,'الإدارة تكتب التمرين التجريبي'); await can('PUT','tm/'+g+'/padel/players/p1',{name:'a'},K,'الإدارة تكتب في رياضة ثانية');
  await no('GET','tm/other/football/players',undefined,K,'الإدارة تقرأ مجموعة ثانية');
  // تغيير الكلمات يُخرج الأجهزة القديمة
  await no('PUT','tm_secrets/'+g+'/jh',H('join|z'),T,'لاعب يغيّر كلمة الدخول'); await can('PUT','tm_secrets/'+g+'/jh',H('join|new99'),K,'الإدارة تغيّر كلمة الدخول'); await no('GET',F+'players',undefined,T,'لاعب بالكلمة القديمة'); ok(await claim(p,'j',H('join|new99'),3),'مسموح: لاعب بالكلمة الجديدة');
  await can('PUT','tm_secrets/'+g+'/ch',H('135790'),K,'تغيير كلمة الإدارة'); await no('GET',F+'phones',undefined,K,'إدارة بالكلمة القديمة'); ok(await claim(c,'c',H('135790'),2),'مسموح: إدارة بالكلمة الجديدة');
  // حد المحاولات
  let b=await anon(),n=0; for(let i=1;i<=12;i++) if((await attempt(b,'c',H('0'+i),i)).ok)n++; ok(n===10,'حد المحاولات: 10 ثم توقف ('+n+')'); ok(!(await attempt(b,'c',H('135790'),1)).ok,'مرفوض: المحاولة أثناء الإيقاف');
  await admin('tm_try/'+g+'/'+b.localId+'/t',Date.now()-3700000); ok(await claim(b,'c',H('135790'),1),'بعد ساعة يرجع يقدر يحاول');
  // إنشاء مجموعة، ومجموعة قديمة مفتوحة
  const mk=(id,o,s)=>req('PATCH','',{['tm_groups/'+id]:o,...(s?{['tm_secrets/'+id+'/ch']:'a.1',['tm_secrets/'+id+'/jh']:'b.2'}:{})},x.idToken);
  ok((await mk('gn1',{name:'جديدة',created:5,lk:true},true)).ok,'مسموح: إنشاء مجموعة'); ok(!(await mk('gn1',{name:'سرقة',created:5,lk:true},true)).ok,'مرفوض: الكتابة فوق مجموعة موجودة'); ok(!(await mk('gn2',{name:'بلا',created:5,lk:true},false)).ok,'مرفوض: مجموعة بدون كلمات سر'); ok(!(await mk('gn3',{name:'x',lk:true,evil:1},true)).ok,'مرفوض: حقول غريبة');
  await admin('tm_groups/go',{name:'مفتوحة',ch:'q.1'}); await admin('tm/go/football/players/p1',{name:'س'}); await can('GET','tm/go/football/players',undefined,x.idToken,'مجموعة قديمة بدون كلمة دخول تبقى تفتح'); await no('GET','tm/go/football/phones',undefined,x.idToken,'أرقام المجموعة المفتوحة'); await no('DELETE','tm/go/football/players/p1',undefined,x.idToken,'حذف في المجموعة المفتوحة');
  // حذف المجموعة: لمجلس إدارتها فقط، وبدفعة وحدة
  { const D=(...k)=>Object.fromEntries(k.map(p=>[p+'/'+g,null])), all=D('tm_groups','tm_secrets','tm');
    let c2=await anon(), p2=await anon(); await admin('tm_groups/g2x',{name:'ثانية',lk:true}); await admin('tm_secrets/g2x',{ch:hash('g2x','1111'),jh:'z.1'});
    ok((await attempt(c2,'c',hash('g2x','1111'),1,'g2x')).ok&&(await member(c2,'c',hash('g2x','1111'),'g2x')).ok,'إدارة مجموعة ثانية جاهزة'); await member(p2,'j',''); ok(await claim(p2,'j',H('join|new99'),1),'لاعب جاهز');
    await no('PATCH','',all,x.idToken,'غريب يحذف المجموعة'); await no('PATCH','',all,p2.idToken,'لاعب يحذف المجموعة'); await no('PATCH','',all,c2.idToken,'إدارة مجموعة ثانية تحذف المجموعة'); await no('PATCH','',all,null,'حذف بدون تسجيل');
    const K2=c.idToken; for(const ks of [['tm_groups'],['tm_secrets'],['tm'],['tm_groups','tm'],['tm_secrets','tm'],['tm_groups','tm_secrets']]) await no('PATCH','',D(...ks),K2,'الإدارة تحذف '+ks.join('+')+' فقط');
    await no('PATCH','',{...all,['tm_groups/'+g]:{name:'بديل',lk:true}},K2,'استبدال المجموعة بدل حذفها'); await no('PATCH','',{...all,'tm_groups/g2x':null},K2,'حذف مجموعة أخرى مع مجموعته');
    ok(!!(await admin('tm/'+g+'/football/players')),'البيانات باقية بعد كل المحاولات المرفوضة');
    await can('PATCH','',all,K2,'الإدارة تحذف مجموعتها كاملة'); ok(!(await admin('tm_groups/'+g))&&!(await admin('tm_secrets/'+g))&&!(await admin('tm/'+g)),'انحذفت الأقسام الثلاثة'); ok(!!(await admin('tm_groups/g2x')),'المجموعة الثانية باقية');
    await no('GET',F+'players',undefined,K2,'قراءة مجموعة محذوفة'); }
  // باقي التطبيقات ما تغيّرت
  const o=JSON.parse(require('fs').readFileSync(L.OLD)).rules, w=JSON.parse(require('fs').readFileSync(L.NEW)).rules; ok(Object.keys(o).filter(k=>!/^tm/.test(k)).every(k=>JSON.stringify(o[k])===JSON.stringify(w[k])),'قواعد التطبيقات الأخرى كما هي حرفياً');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
