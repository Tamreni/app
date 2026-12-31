// «تمريني» الحقيقي مع مكتبة Firebase الحقيقية ومحاكي محلي: قبل نشر القواعد، ثم بعدها، ومع مستخدمين سابقين
const L=require('./lib.js'),{ok,hash,admin}=L, fs=require('fs'), path=require('path'), {chromium}=require('playwright');
const FB=process.env.FBDIR, BASE='http://127.0.0.1:8765/sports.html';
(async()=>{
  const br=await chromium.launch(); let errs=[];
  const dev=async(ls={})=>{ const cx=await br.newContext({viewport:{width:390,height:844},locale:'ar'}); await cx.addInitScript(o=>{ if(!localStorage.__s){localStorage.__s=1;Object.entries({saff_sp_open:'*',saff_sp_tour:'1',...o}).forEach(([k,v])=>localStorage.setItem(k,v));} },ls);
    await cx.route(/^https:/,r=>{const m=r.request().url().match(/firebasejs\/[\d.]+\/(firebase-[a-z]+-compat\.js)/); if(!m)return r.abort();
      let b=fs.readFileSync(path.join(FB,m[1]),'utf8');
      if(/auth-compat/.test(m[1])) b+=`\n;(function(){var i=firebase.initializeApp;firebase.initializeApp=function(c){var a=i.call(firebase,c);firebase.database().useEmulator('127.0.0.1',9000);firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});return a;};})();`;
      r.fulfill({contentType:'application/javascript',body:b});});
    const p=await cx.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p; };
  const home=p=>p.waitForSelector('#pg-home.active',{timeout:15000}).then(()=>p.waitForFunction(()=>ready&&document.getElementById('loading').style.display==='none'||ready,null,{timeout:15000}));
  const st=p=>p.evaluate(()=>({coach:isCoach,n:playersArr().length,sec:SEC.on})); const w=(p,t=500)=>p.waitForTimeout(t); const err=p=>p.evaluate(()=>document.getElementById('bnErr').classList.contains('show'));
  const g='gt1', url=BASE+'?g='+g, JH=hash(g,'join|play1');
  // 1) التطبيق الجديد + القواعد القديمة
  await L.rules(L.OLD); await admin('',L.seed(g));
  const coachDev=await dev({['saff_sp_coach_'+g]:'1',['saff_sp_join_'+g]:JH}), playerDev=await dev({['saff_sp_join_'+g]:JH});
  await coachDev.goto(url); await home(coachDev); await w(coachDev); let s=await st(coachDev); ok(s.coach&&s.n===2&&!s.sec,'قبل القواعد: الإدارة تفتح كالمعتاد');
  await playerDev.goto(url); await home(playerDev); s=await st(playerDev); ok(!s.coach&&s.n===2,'قبل القواعد: اللاعب يفتح كالمعتاد');
  // 2) نشر القواعد الجديدة
  await L.rules(L.NEW);
  const late=await dev({['saff_sp_coach_'+g]:'1',['saff_sp_join_'+g]:JH});  // إدارة ما فتحت التطبيق في الفترة الانتقالية
  await playerDev.reload(); await home(playerDev); await w(playerDev); s=await st(playerDev); ok(s.sec&&!s.coach&&s.n===2,'بعد القواعد: اللاعب السابق يدخل بدون ما يكتب شيئاً');
  let t=await admin('tm_groups/'+g); ok(!t.ch&&!t.jh&&t.lk===true,'البصمات انحذفت من القائمة المكشوفة تلقائياً'); ok((await admin('tm_secrets/'+g)).jh===JH,'وانتقلت للمكان المحمي');
  await coachDev.reload(); await home(coachDev); await w(coachDev); s=await st(coachDev); ok(s.sec&&s.coach&&s.n===2,'بعد القواعد: الإدارة تبقى إدارة بدون كلمة سر');
  await coachDev.evaluate(()=>new Promise(r=>loadPhones(r))); ok((await coachDev.evaluate(()=>PHONES.p1))==='966500000000','الإدارة ترى الأرقام');
  await coachDev.evaluate(()=>{put('players/p2/attrs/pac',91);}); await w(coachDev); ok((await admin('tm/'+g+'/football/players/p2/attrs/pac'))===91,'الإدارة تعدّل');
  await late.goto(url); await home(late); await w(late); s=await st(late); ok(!s.coach&&s.n===2,'إدارة لم تفتح قبل القواعد: تدخل كلاعب وتحتاج الكلمة مرة واحدة');
  await late.evaluate(()=>{closeModal();coachClick();}); await late.fill('#cc','1111'); await late.click('#ccBtn'); await w(late); ok(!(await st(late)).coach,'كلمة إدارة غلط مرفوضة');
  await late.fill('#cc','2468'); await late.click('#ccBtn'); await w(late); ok((await st(late)).coach,'كلمة الإدارة الصحيحة تفتح'); await late.reload(); await home(late); ok((await st(late)).coach,'وتبقى محفوظة بعد التحديث');
  // لاعب: لا أرقام، وصوته وبياناته تنحفظ
  await playerDev.evaluate(()=>new Promise(r=>loadPhones(r))); ok((await playerDev.evaluate(()=>Object.keys(PHONES).length))===0,'اللاعب ما تصله الأرقام');
  await playerDev.evaluate(()=>{isCoach=true;put('players/p1/attrs/pac',99);isCoach=false;}); await w(playerDev); ok((await admin('tm/'+g+'/football/players/p1/attrs/pac'))===70,'التحايل من جوال اللاعب ما يغيّر الطاقات');
  await playerDev.evaluate(()=>{closeModal();openSelfReg();}); await playerDev.fill('#sr_name','نواف الجديد'); await playerDev.fill('#sr_age','24'); await playerDev.fill('#sr_pin','2468'); await playerDev.fill('#sr_pin2','2468'); await playerDev.click('#sr_save'); await w(playerDev,900);
  let pl=await admin('tm/'+g+'/football/players'), id=Object.keys(pl).find(k=>pl[k].name==='نواف الجديد'); ok(!!id&&!!(await admin('tm/'+g+'/football/pins/'+id)),'اللاعب يسجّل نفسه');
  await playerDev.evaluate(()=>{openSelfReg(myId());}); await playerDev.fill('#sr_age','31'); await playerDev.click('#sr_save'); await w(playerDev); pl=await admin('tm/'+g+'/football/players/'+id); ok(pl.age===31,'ويعدّل بياناته');
  await playerDev.evaluate(id=>{putVote('sessions/s1/kitty/paid/'+id,'self');putVote('sessions/s1/checkin/'+id,5);putVote('sessions/s1/votes/'+id,'p1');potmSetCands('2026-12',['p1','p2']);putVote('potm/2026-12/v/'+id,'p1');putVote('crowd/'+id+'/q','p1');},id); await w(playerDev);
  const f=await admin('tm/'+g+'/football'); ok(f.sessions.s1.kitty.paid[id]==='self'&&f.sessions.s1.checkin[id]===5&&f.sessions.s1.votes[id]==='p1'&&f.potm['2026-12'].r===2&&f.potm['2026-12'].v[id]==='p1'&&f.crowd[id].q==='p1','القطة والحضور والتصويت تنحفظ');
  // 3) جهاز جديد
  const nu=await dev(); await nu.goto(BASE); await nu.waitForSelector('.grprow'); ok((await nu.textContent('#grpList')).includes('🔒'),'القائمة تبيّن القفل'); await nu.click('.grprow'); await nu.waitForSelector('#jc');
  await nu.fill('#jc','xxxx'); await nu.click('#jGo'); await nu.waitForSelector('#jErr:visible'); ok((await nu.textContent('#jErr')).includes('غير صحيحة'),'كلمة دخول غلط مرفوضة'); await nu.fill('#jc','play1'); await nu.click('#jGo'); await home(nu); ok((await st(nu)).n===3,'كلمة الدخول الصحيحة تفتح');
  // 4) تغيير الكلمتين
  await coachDev.evaluate(()=>{closeModal();sportMenu();}); ok(await coachDev.isVisible('#grpCPass'),'زر تغيير كلمة الإدارة موجود'); await coachDev.click('#grpCPass'); await coachDev.waitForSelector('#gcn'); await coachDev.fill('#gcn','1234'); await coachDev.click('#gcSave'); await w(coachDev,200); ok(await coachDev.isVisible('#gcn'),'كلمة إدارة قصيرة مرفوضة');
  await coachDev.fill('#gcn','135790'); await coachDev.click('#gcSave'); await w(coachDev,800); await coachDev.evaluate(()=>{grpPassForm();}); await coachDev.fill('#gjn','new99'); await coachDev.click('#gjSave'); await w(coachDev,800);
  await coachDev.reload(); await home(coachDev); ok((await st(coachDev)).coach,'الإدارة التي غيّرت الكلمة تبقى');
  await late.reload(); await late.waitForSelector('#jc'); ok(!(await late.evaluate(()=>isCoach)),'الإدارة بالكلمة القديمة خرجت'); await nu.reload(); await nu.waitForSelector('#jc'); ok(true,'اللاعب بالكلمة القديمة يُطلب منه الجديدة'); await nu.fill('#jc','new99'); await nu.click('#jGo'); await home(nu); ok(true,'ويدخل بالكلمة الجديدة');
  // 5) الخروج من الإدارة
  await coachDev.evaluate(()=>coachLogout()); await w(coachDev,1000); await coachDev.reload(); await home(coachDev); s=await st(coachDev); ok(!s.coach&&s.n===3,'الخروج من الإدارة يُبقي الجهاز لاعباً'); await coachDev.evaluate(()=>{PHONES=null;return new Promise(r=>loadPhones(r));}); ok((await coachDev.evaluate(()=>Object.keys(PHONES).length))===0,'وتنشال منه قراءة الأرقام فعلاً');
  // 6) مجموعة جديدة
  const mk=await dev(); await mk.goto(BASE); await mk.waitForSelector('#grpNew'); await mk.click('#grpNew'); await mk.fill('#gn','مجموعة ثانية'); await mk.fill('#gj','abcd'); await mk.fill('#gc','246810'); await mk.click('#gSave'); await mk.click('#gsEnter'); await home(mk); await w(mk); s=await st(mk); const gid=await mk.evaluate(()=>GID); ok(s.coach&&s.sec,'إنشاء مجموعة جديدة والدخول كإدارة'); t=await admin('tm_groups/'+gid); ok(t.lk&&!t.ch&&!t.jh,'بدون بصمات مكشوفة');
  await mk.evaluate(()=>{closeModal();put('players/z1',{name:'أ',age:20,pos:'CM',attrs:{}});}); await w(mk); ok((await st(mk)).n===1,'وإضافة لاعب فيها');
  await mk.evaluate(()=>{localStorage.setItem('saff_sp_sport','padel');}); await mk.reload(); await home(mk); ok((await st(mk)).coach,'والتبديل بين الرياضات');
  // 7) حذف مجموعة: من داخل المجموعة فقط
  const dl=await dev({saff_sp_news:'["totm2","sim1","guide1","vid2","rules1","week1","mgr1","staff2","tour2","cap1"]',saff_sp_crowdintro:'1'}); await dl.goto(BASE); await dl.waitForSelector('.grprow'); ok((await dl.$$('.grprow')).length===2&&await dl.isVisible('#grpQ'),'القائمة فيها بحث ومجموعتان');
  await dl.fill('#grpQ','ثانيه'); ok((await dl.$$('.grprow')).length===1,'البحث يصفّي المجموعات'); await dl.fill('#grpQ','');
  ok(!(await dl.textContent('#grpOv')).includes('حذف'),'القائمة الخارجية بدون أي خيار حذف');
  await dl.click('.grprow[data-id='+g+']'); await dl.waitForSelector('#jc'); await dl.fill('#jc','new99'); await dl.click('#jGo'); await home(dl); await dl.evaluate(()=>{closeModal();sportMenu();}); ok(!(await dl.$('#grpDel')),'اللاعب ما يشوف زر الحذف داخل المجموعة'); await dl.evaluate(()=>grpDelForm()); ok(!(await dl.$('#gdc')),'ولا يفتحه من الكود');
  await dl.evaluate(()=>closeModal()); await w(dl); await dl.evaluate(()=>coachClick()); await dl.fill('#cc','135790'); await dl.click('#ccBtn'); await w(dl,1200); await dl.evaluate(()=>sportMenu()); await dl.click('#grpDel'); await dl.fill('#gdc','1111'); await dl.click('#gdGo'); await dl.waitForSelector('#gErr:visible'); ok((await dl.textContent('#gErr')).includes('غير صحيحة')&&!!(await admin('tm_groups/'+g)),'كلمة إدارة غلط ما تحذف');
  await L.rules(path.join(__dirname,'before_delete.rules.json')); await dl.fill('#gdc','135790'); await dl.click('#gdGo'); await dl.waitForFunction(()=>/قواعد الحماية الجديدة/.test(document.getElementById('gErr').textContent)); ok(!!(await admin('tm/'+g)),'قبل نشر القواعد الجديدة: رسالة واضحة ولا ينحذف شيء'); await L.rules(L.NEW);
  await dl.click('#gdGo'); await dl.waitForFunction(()=>document.querySelectorAll('.grprow').length===1&&!document.getElementById('gdGo')); ok(!(await admin('tm_groups/'+g))&&!(await admin('tm_secrets/'+g))&&!(await admin('tm/'+g)),'كلمة الإدارة الصحيحة تحذف المجموعة'); ok((await dl.textContent('#grpOv')).includes('تم حذف المجموعة'),'وتظهر رسالة التأكيد');
  await nu.reload(); await nu.waitForSelector('#grpNew'); ok(true,'لاعب المجموعة المحذوفة يرجع للقائمة');
  await mk.evaluate(()=>{closeModal();sportMenu();}); await mk.click('#grpDel'); await mk.click('#gdBack'); ok(!(await mk.$('#grpOv')),'«إلغاء» يرجع للمجموعة'); await mk.evaluate(()=>grpDelForm()); await mk.fill('#gdc','246810'); await mk.click('#gdGo'); await mk.waitForSelector('#grpNew'); await w(mk,800);
  ok(!(await admin('tm/'+gid))&&!(await admin('tm_groups/'+gid))&&await mk.evaluate(i=>!Object.keys(localStorage).some(k=>k.includes(i))&&!localStorage.getItem('saff_sp_group'),gid),'الحذف من صفحة المجموعة، والجوال نسيها');
  ok((await mk.textContent('#grpList')).includes('ما فيه مجموعات بعد'),'بعد حذف الكل القائمة فاضية');
  for(const [n,p] of [['الإدارة',mk],['اللاعب',nu]]) ok(!(await err(p)),'بدون رسالة خطأ عند '+n);
  ok(!errs.length,'بدون أخطاء في الصفحة '+errs.slice(0,3).join(' | ')); await br.close();
})().catch(e=>{console.log('CRASH',e.stack.replace(/\n/g,' | '));process.exit(1);});
