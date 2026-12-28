// نقل «نخبة السبت» و«تمرين ساف» إلى مجموعتين في «تمريني»: القواعد الحقيقية + التطبيقات الثلاثة مع محاكي محلي
const L=require('./lib.js'),{ok,hash,admin,rules}=L, fs=require('fs'), path=require('path'), {chromium}=require('playwright');
const FB=process.env.FBDIR, H='http://127.0.0.1:8765/', BASE=H+'sports.html', AH=hash('_admin','admin|manager-9');
const canon=v=>JSON.stringify(v===undefined?null:v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(y=>[y,x[y]])):x), same=(a,b)=>canon(a)===canon(b);
const LATE=['pmwjnhmkz2fpn8','pmwgge5bxccfih','pmwggqzrquiejq'], PX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const pin=(root,id,p)=>{let x=root+'|'+id+'|'+p+'|saff',a=0x811c9dc5,b=5381;for(let i=0;i<x.length;i++){const c=x.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=(Math.imul(b,33)+c)>>>0;}return a.toString(16)+'.'+b.toString(16);};
function seed(root,n){ // بيانات وهمية بنفس شكل التطبيق القديم
  const ids=LATE.concat(Array.from({length:n-3},(_,i)=>'pl'+i)), POS=['GK','CB','CM','ST','LW','RB'], d={players:{},photos:{},pins:{},phones:{},sessions:{},potm:{},crowd:{},inj:{},push:{k:{s:{endpoint:'https://x'}}},pushLog:{s1:{new:1}},sandbox:{players:{z:{name:'تجربة'}}}};
  ids.forEach((id,i)=>{ d.players[id]={name:'لاعب '+(i+1),age:20+i,foot:'R',sm:3,wf:3,pos:POS[i%6],attrs:{pac:60+i,sho:61,pas:62,dri:63,def:64,phy:65},created:i+1}; if(i%2===0){d.players[id].pv=100+i;d.photos[id]=PX;} d.pins[id]=pin(root,id,'1'+(100+i)); });
  d.phones[ids[0]]='966500000001'; d.inj[ids[1]]={t:1};
  for(let k=13;k<=17;k++){ const A=ids.slice(0,7),B=ids.slice(7,14),att={},checkin={}; A.concat(B).forEach(x=>{att[x]=true;}); A.forEach((x,i)=>{checkin[x]=Date.parse('2026-12-'+(k-7<10?'0':'')+(k-7)+'T20:00:00+03:00')+(k===16&&i===3?40:-10)*60000;});
    d.sessions['s'+k]={num:k,date:'2026-12-'+(k-7<10?'0':'')+(k-7),time:'20:00',size:7,status:'done',created:k,att,checkin,teams:{A,B},score:{A:3,B:k%3},votes:{[ids[0]]:ids[1]},goals:{g1:{t:'A',p:ids[3],a:ids[2]}}}; }
  d.potm['2026-11']={c:{0:ids[0],1:ids[1]},r:2,v:{[ids[2]]:ids[0]}}; d.crowd[ids[0]]={[ids[1]+'|pac']:'x'}; return d;
}
(async()=>{
  const T=JSON.parse(fs.readFileSync(L.NEW,'utf8')), E0=seed('training_elite',22), S0=seed('training',18); S0.settings={invite:{text:'نص ساف',dur:2},field:{lat:1.5,lng:2.5,r:500}};
  await rules(L.NEW); await admin('',{training_elite:E0,training:S0,tm_admin:{h:AH,on:true},...L.seed('gother')});
  const before={e:await admin('training_elite'),s:await admin('training')};
  const br=await chromium.launch(), errs=[];
  const phone=async(ls={})=>{ const cx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ar',timezoneId:'Asia/Riyadh'}); await cx.addInitScript(o=>{ if(!localStorage.__s){localStorage.__s=1;const b={};['sp','el','tr'].forEach(k=>Object.assign(b,{['saff_'+k+'_open']:'*',['saff_'+k+'_tour']:'1',['saff_'+k+'_news']:'["totm2","sim1","guide1","vid1"]',['saff_'+k+'_crowdintro']:'1'}));Object.entries({...b,...o}).forEach(([k,v])=>localStorage.setItem(k,v));} },ls);
    await cx.route(/^https:/,r=>{const m=r.request().url().match(/firebasejs\/[\d.]+\/(firebase-[a-z]+-compat\.js)/); if(!m)return r.abort(); let s=fs.readFileSync(path.join(FB,m[1]),'utf8');
      if(/auth-compat/.test(m[1])) s+=`\n;(function(){var i=firebase.initializeApp;firebase.initializeApp=function(c){var a=i.call(firebase,c);firebase.database().useEmulator('127.0.0.1',9000);firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});return a;};})();`;
      r.fulfill({contentType:'application/javascript',body:s});});
    const p=await cx.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p; };
  const home=p=>p.waitForSelector('#pg-home.active',{timeout:15000}).then(()=>p.waitForFunction(()=>ready,null,{timeout:15000})), shot=(p,n)=>process.env.SHOT?p.screenshot({path:process.env.SHOT+'/'+n+'.png',fullPage:true}):0, etxt=(p,re)=>p.waitForFunction(r=>new RegExp(r).test((document.getElementById('gErr')||{}).textContent||''),re,{timeout:8000});
  const x=await phone(); await x.goto(BASE); await x.waitForSelector('.grprow'); ok(!(await x.$('#mv_nukhba')),'غير المدير لا يرى النقل');
  await x.evaluate(()=>mvForm('nukhba')); await x.fill('#mj','play1'); await x.fill('#mc','246810'); await x.click('#mvGo'); await etxt(x,'ليس مدير'); ok(!(await admin('tm_groups/nukhba'))&&!(await admin('tm/nukhba')),'ولا يستطيع تشغيله بالتحايل');
  const m=await phone({saff_sp_admin:AH}); await m.goto(BASE); await m.waitForSelector('#mv_nukhba'); ok(!!(await m.$('#mv_saff')),'المدير يرى نقل التطبيقين'); await shot(m,'mv1');
  await m.click('#mv_nukhba'); await m.fill('#mj','12'); await m.click('#mvGo'); await etxt(m,'4 أحرف'); await m.fill('#mj','play1'); await m.fill('#mc','1234'); await m.click('#mvGo'); await etxt(m,'6 أرقام'); ok(true,'كلمات السر الناقصة مرفوضة'); await shot(m,'mv2');
  // انقطاع في نصف الصور ثم إكمال، وتغيير في التطبيق القديم أثناء النقل
  await m.fill('#mc','246810'); await m.evaluate(()=>{ window._sg=mvGet; var n=0; mvGet=function(p){ if(/^tm\/nukhba\/football\/photos/.test(p)&&++n===8)return Promise.reject(Error('cut')); return _sg(p); }; });
  await m.click('#mvGo'); await etxt(m,'انقطع النقل'); ok(!(await admin('tm_groups/nukhba')),'الانقطاع في النصف: لا تظهر مجموعة ناقصة');
  await m.evaluate(()=>{ var f=false; mvGet=function(p){ if(!f&&/photos/.test(p)){f=true; return db.ref('training_elite/sessions/s17/votes/pl0').set('pl1').then(function(){return _sg(p);});} return _sg(p); }; });
  await m.click('#mvGo'); await m.waitForSelector('#mvOk',{timeout:30000}); const dt=await m.textContent('#grpOv'); ok(/اللاعبون22/.test(dt)&&/الصور11/.test(dt)&&/التمارين5/.test(dt),'المحاولة الثانية تكتمل بالأعداد الصحيحة'); await shot(m,'mv3');
  const N=await admin('tm/nukhba/football'), E=await admin('training_elite'); ok(E.sessions.s17.votes.pl0==='pl1','(التغيير أثناء النقل حصل فعلاً)');
  { const e=JSON.parse(JSON.stringify(E)); delete e.sessions.s17.votes.pl0; ok(same(e,before.e),'بيانات النخبة القديمة لم تتغيّر بالنقل'); }
  for(const k of ['players','photos','sessions','potm','crowd','pins','inj','phones']) ok(same(N[k],E[k])&&!!N[k],'النخبة مطابقة: '+k);
  ok(!N.push&&!N.pushLog&&!N.sandbox,'التذكيرات والتمرين التجريبي لا يُنقلان'); ok(N.settings.late.from===15&&N.settings.late.ids.length===9&&N.settings.field.r===2000,'قائمة المتأخرين وموقع الملعب صارا من إعدادات المجموعة');
  await m.click('#mvShare'); await m.waitForSelector('#gsUrl'); ok((await m.textContent('#gsUrl')).endsWith('?g=nukhba')&&(await m.textContent('#gsCode'))==='play1','صفحة المشاركة فيها الرابط وكلمة الدخول');
  // مقارنة ما يعرضه التطبيقان
  const view=p=>p.evaluate(()=>({n:playersArr().length,late:lateBoard(),ovr:playersArr().map(p=>p.id+ovr(p)).sort(),won:doneSessions().map(s=>s.id).sort(),o:potmOpenTs('2026-12'),c:potmCloseTs('2026-12'),tr:TRAITS.length,crown:potmCrownH('2026-11'),inv:invCfg().text,f:fieldLoc(),st:computeStats(true),mo:monthStats("2026-12")}));
  const cmp=async(old,g,lbl)=>{ const a=await phone({[old==='elite.html'?'saff_el_coach':'saff_tr_coach']:'1'}); await a.goto(H+old); await home(a); await m.goto(BASE+'?g='+g); await home(m); ok(await m.evaluate(()=>isCoach),lbl+': المدير يدخل بصلاحية الإدارة'); const u=await view(a), v=await view(m); for(const k in u) ok(same(u[k],v[k]),lbl+': نفس العرض في التطبيقين ('+k+')'); return v; };
  const v=await cmp('elite.html','nukhba','النخبة'); ok(v.late.once.length>0&&v.won.length===5&&v.crown.includes('potm-2026-11'),'والمقارنة على بيانات غير فارغة'); await m.waitForTimeout(900); await shot(m,'mv4');
  // اللاعب: كلمة الدخول الجديدة ثم كلمته القديمة
  const pl=await phone(); await pl.goto(BASE+'?g=nukhba'); await pl.waitForSelector('#jc'); await pl.fill('#jc','play1'); await pl.click('#jGo'); await home(pl); await pl.waitForSelector('#meSel'); await pl.selectOption('#meSel','pl0'); await pl.fill('#mePin','9999'); await pl.click('#meOk'); await pl.waitForTimeout(300); ok(!(await pl.evaluate(()=>myId())),'كلمة لاعب غلط مرفوضة');
  await pl.fill('#mePin','1103'); await pl.click('#meOk'); await pl.waitForFunction(()=>myId()==='pl0'); ok(!(await pl.evaluate(()=>isCoach)),'اللاعب يدخل بكلمته القديمة نفسها');
  const co=await phone(); await co.goto(BASE+'?g=nukhba'); await co.waitForSelector('#jc'); await co.fill('#jc','play1'); await co.click('#jGo'); await home(co); await co.evaluate(()=>{closeModal();openModal('<input id="cc" value="246810">');coachLogin();}); await co.waitForFunction(()=>isCoach); ok(true,'إداري آخر يدخل بكلمة الإدارة الجديدة');
  // ساف
  await m.goto(BASE); await m.evaluate(()=>grpSwitch()); await m.waitForSelector('#mv_saff'); ok(!(await m.$('#mv_nukhba')),'المنقول يختفي من قائمة النقل'); await m.click('#mv_saff'); await m.fill('#mj','saff1'); await m.fill('#mc','135790'); await m.click('#mvGo'); await m.waitForSelector('#mvOk',{timeout:30000});
  const F=await admin('tm/saff/football'); ok(same(await admin('training'),before.s),'بيانات ساف القديمة لم تتغيّر بالنقل'); for(const k of ['players','photos','sessions','settings','potm','crowd','pins','inj','phones']) ok(same(F[k],before.s[k])&&!!F[k],'ساف مطابق: '+k); await cmp('training.html','saff','ساف');
  const F2=await admin('tm/saff/football');
  await m.evaluate(()=>mvForm('saff')); await m.fill('#mj','zzzz'); await m.fill('#mc','999999'); await m.click('#mvGo'); await etxt(m,'منقولة من قبل'); ok(same(F2,await admin('tm/saff/football')),'النقل مرة ثانية لا يكتب فوق المجموعة');
  ok(!!(await admin('tm/gother/football/players')),'المجموعات الأخرى كما هي'); ok(!errs.length,'بدون أخطاء في الصفحة '+errs.slice(0,3).join(' | ')); await br.close();
})().catch(e=>{console.log('CRASH',e.stack.replace(/\n/g,' | '));process.exit(1);});
