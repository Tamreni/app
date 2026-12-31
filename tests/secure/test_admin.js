// «مدير التطبيق»: القواعد أولاً، ثم التطبيق الحقيقي مع محاكي محلي
const L=require('./lib.js'),{req,ok,hash,admin,anon}=L, fs=require('fs'), path=require('path'), {chromium}=require('playwright'), TS={'.sv':'timestamp'};
const FB=process.env.FBDIR, BASE='http://127.0.0.1:8765/sports.html', AH=v=>hash('_admin','admin|'+v);
(async()=>{
  const g='gt1', F='tm/'+g+'/football/', TPL=fs.readFileSync(L.NEW,'utf8'), tmp=path.join(require('os').tmpdir(),'adm.rules.json');
  const can=async(m,p,b,t,msg)=>ok((await req(m,p,b,t)).ok,'مسموح: '+msg), no=async(m,p,b,t,msg)=>ok((await req(m,p,b,t)).status===401,'مرفوض: '+msg);
  const pub=async uid=>{ fs.writeFileSync(tmp,TPL.split('__OWNER__').join(uid)); await L.rules(tmp); };
  const secured=()=>{ const s=L.seed(g); s.tm_groups[g]={name:'شباب الحي',created:1,lk:true}; s.tm_secrets={[g]:{ch:hash(g,'2468'),jh:hash(g,'join|play1')}}; return s; };
  const attempt=(u,k,h,n,gg='_admin')=>req('PUT','tm_try/'+gg+'/'+u.localId,{k,h,n,t:TS},u.idToken), dev=(u,h)=>req('PUT','tm_admin/dev/'+u.localId,h,u.idToken);
  // --- القواعد
  const own=await anon(), x=await anon(), b=await anon(), H=AH('manager-1');
  await L.rules(L.NEW); await admin('',secured());
  await no('PUT','tm_admin/h',H,own.idToken,'ضبط المدير بالقواعد الأصلية بدون رمز جهاز'); await no('PUT','tm_admin/dev/'+own.localId,'x',own.idToken,'جهاز مدير قبل ضبط الكلمة');
  await pub(own.localId);
  for(const [p,v] of [['h',H],['on',true],['dev/'+x.localId,H],['dev/'+own.localId,H]]) await no('PUT','tm_admin/'+p,v,x.idToken,'غريب يكتب tm_admin/'+p.split('/')[0]);
  await no('GET',F+'phones',undefined,own.idToken,'صاحب الرمز قبل كلمة السر لا يقرأ البيانات');
  await can('PATCH','tm_admin',{h:H,on:true},own.idToken,'صاحب الرمز يضبط الكلمة'); await no('PUT','tm_admin/dev/'+own.localId,H,own.idToken,'جهاز مدير بدون محاولة مسجلة');
  await attempt(own,'c',H,1); await no('PUT','tm_admin/dev/'+own.localId,H,own.idToken,'محاولة من نوع آخر لا تُحسب للمدير'); await attempt(own,'a',H,2); ok((await dev(own,H)).ok,'مسموح: كلمة المدير الصحيحة');
  for(const p of ['tm_admin','tm_admin/h','tm_admin/dev']) await no('GET',p,undefined,x.idToken,'غريب يقرأ '+p); await no('GET','tm_admin/h',undefined,own.idToken,'حتى المدير لا يقرأ البصمة'); await can('GET','tm_admin/on',undefined,x.idToken,'علامة الضبط');
  await attempt(x,'a',AH('wrong-one'),1); ok(!(await dev(x,AH('wrong-one'))).ok,'مرفوض: كلمة مدير غلط'); await no('GET',F+'players',undefined,x.idToken,'غريب بعد محاولة غلط');
  await L.rules(L.NEW); const T=own.idToken; // نشر القواعد من جديد بدون رمز لا يلغي المدير
  await can('GET',F+'phones',undefined,T,'المدير يقرأ الأرقام بعد نشر القواعد من جديد'); await can('PUT',F+'players/p1/attrs/pac',80,T,'المدير يعدّل الطاقات'); await can('PUT','tm_secrets/'+g+'/ch',hash(g,'777777'),T,'المدير يغيّر كلمة إدارة منسية'); await can('PUT','tm_secrets/'+g+'/jh',hash(g,'join|zzzz'),T,'المدير يغيّر كلمة الدخول');
  await no('PUT','tm/'+g+'/hack',1,T,'المدير يكتب قسماً غريباً'); await no('GET','tm',undefined,T,'قراءة كل شيء دفعة وحدة'); await no('PATCH','',{['tm_secrets/'+g]:null},T,'المدير يحذف كلمات السر وحدها');
  { await attempt(b,'c',hash(g,'777777'),1,g); await req('PUT','tm_members/'+g+'/'+b.localId+'/c',hash(g,'777777'),b.idToken); await can('GET',F+'phones',undefined,b.idToken,'إدارة المجموعة ما زالت تعمل'); await no('PUT','tm_admin/h',H,b.idToken,'إدارة مجموعة تغيّر كلمة المدير'); await no('PUT','tm_admin/dev/'+b.localId,hash(g,'777777'),b.idToken,'إدارة مجموعة تصير مديراً'); }
  await can('PUT','tm_admin/h',AH('manager-2'),T,'المدير يغيّر كلمته'); await no('GET',F+'phones',undefined,T,'الجهاز بالكلمة القديمة');
  let n=0; for(let i=2;i<=12;i++) if((await attempt(x,'a','h'+i,i)).ok)n++; ok(n===9,'حد محاولات المدير: 10 في الساعة');
  // --- التطبيق
  const br=await chromium.launch(), errs=[];
  const phone=async(ls={})=>{ const cx=await br.newContext({viewport:{width:390,height:844},locale:'ar',permissions:['clipboard-read','clipboard-write']}); await cx.addInitScript(o=>{ if(!localStorage.__s){localStorage.__s=1;Object.entries({saff_sp_open:'*',saff_sp_tour:'1',saff_sp_news:'["totm2","sim1","guide1","vid2","rules1","week1","mgr1","staff2","tour2","cap1"]',saff_sp_crowdintro:'1',...o}).forEach(([k,v])=>localStorage.setItem(k,v));} },ls);
    await cx.route(/^https:/,r=>{const m=r.request().url().match(/firebasejs\/[\d.]+\/(firebase-[a-z]+-compat\.js)/); if(!m)return r.abort(); let s=fs.readFileSync(path.join(FB,m[1]),'utf8');
      if(/auth-compat/.test(m[1])) s+=`\n;(function(){var i=firebase.initializeApp;firebase.initializeApp=function(c){var a=i.call(firebase,c);firebase.database().useEmulator('127.0.0.1',9000);firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});return a;};})();`;
      r.fulfill({contentType:'application/javascript',body:s});});
    const p=await cx.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p; };
  const home=p=>p.waitForSelector('#pg-home.active',{timeout:15000}).then(()=>p.waitForFunction(()=>ready,null,{timeout:15000})), w=(p,t=600)=>p.waitForTimeout(t), etxt=(p,re)=>p.waitForFunction(r=>new RegExp(r).test((document.getElementById('gErr')||{}).textContent||''),re,{timeout:8000});
  const before=path.join(__dirname,'before_admin.rules.json');
  await L.rules(before); await admin('',secured());   // القواعد المنشورة اليوم
  const m=await phone(); await m.goto(BASE); await m.waitForSelector('.grprow'); await m.click('#admLink'); await m.waitForSelector('#admCopy:not([disabled])'); ok(true,'قبل النشر: الرابط يفتح صفحة الإعداد');
  if(process.env.SHOT)await m.screenshot({path:process.env.SHOT+'/adm1.png',fullPage:true});
  await m.fill('#an','short'); await m.click('#anGo'); await etxt(m,'8 أحرف'); await m.fill('#an','manager-9'); await m.fill('#an2','manager-8'); await m.click('#anGo'); await etxt(m,'غير متطابقتين'); ok(true,'كلمة قصيرة أو غير متطابقة مرفوضة');
  await m.fill('#an2','manager-9'); await m.click('#anGo'); await etxt(m,'لم تقبل'); ok(!(await admin('tm_admin')),'التفعيل قبل النشر: رسالة واضحة ولا يُكتب شيء');
  await m.click('#admCopy'); await m.waitForFunction(()=>/تم النسخ/.test(document.getElementById('admCopy').textContent)); const txt=await m.evaluate(()=>navigator.clipboard.readText()), uid=await m.evaluate(()=>secUid());
  ok(txt===TPL.split('__OWNER__').join(uid)&&txt.split(uid).length===3,'النص المنسوخ = القواعد كاملة وفيها رمز الجهاز'); fs.writeFileSync(tmp,txt); await L.rules(tmp);
  const thief=await phone(); await thief.goto(BASE+'?admin'); await thief.waitForSelector('#an'); await thief.fill('#an','thief-1234'); await thief.fill('#an2','thief-1234'); await thief.click('#anGo'); await etxt(thief,'لم تقبل'); ok(true,'جهاز آخر لا يستطيع أخذ الصلاحية بعد النشر');
  await m.click('#anGo'); await m.waitForSelector('#admOn'); await m.waitForSelector('.grprow'); ok((await m.$$('.grprow')).length===1,'تم التفعيل ورجع لقائمة المجموعات');
  await m.click('.grprow'); await home(m); await w(m); let s=await m.evaluate(()=>({c:isCoach,n:playersArr().length})); ok(s.c&&s.n===2,'المدير يدخل مجموعة لا يعرف كلمتيها بصلاحية الإدارة');
  await m.evaluate(()=>new Promise(r=>loadPhones(r))); ok((await m.evaluate(()=>PHONES.p1))==='966500000000','ويرى الأرقام'); await m.evaluate(()=>put('players/p1/attrs/pac',91)); await w(m); ok((await admin(F+'players/p1/attrs/pac'))===91,'ويعدّل'); await m.reload(); await home(m); ok(await m.evaluate(()=>isCoach),'وتبقى الصلاحية بعد التحديث');
  await m.evaluate(()=>{closeModal();grpCoachPassForm();}); await m.fill('#gcn','975310'); await m.click('#gcSave'); await w(m,900); ok((await admin('tm_secrets/'+g)).ch===hash(g,'975310'),'ويضع كلمة إدارة جديدة لمجموعة نسيت كلمتها');
  // جهاز ثانٍ للمدير، وجهاز غريب
  await thief.goto(BASE+'?admin'); await thief.waitForSelector('#ap'); await thief.fill('#ap','wrong-pass'); await thief.click('#apGo'); await etxt(thief,'غير صحيحة'); ok(!(await thief.evaluate(()=>isAdmin())),'كلمة مدير غلط مرفوضة');
  await thief.evaluate(()=>localStorage.setItem('saff_sp_admin','fake.1')); await thief.goto(BASE+'?g='+g); await thief.waitForSelector('#jc'); ok(!(await thief.evaluate(()=>isCoach||isAdmin())),'التحايل من الجوال لا يعطي الصلاحية');
  const m2=await phone(); await m2.goto(BASE+'?admin'); await m2.waitForSelector('#ap'); ok(!(await m2.textContent('#grpOv')).includes('نسيت'),'بدون زر «نسيت الكلمة»'); await m2.goto(BASE+'?admin=setup'); await m2.waitForSelector('#admCopy'); ok(true,'رابط إعادة الضبط يعمل'); await m2.goto(BASE+'?admin'); await m2.waitForSelector('#ap'); if(process.env.SHOT)await m2.screenshot({path:process.env.SHOT+'/adm3.png'}); await m2.fill('#ap','manager-9'); await m2.click('#apGo'); await m2.waitForSelector('#admOn'); await m2.click('.grprow'); await home(m2); ok(await m2.evaluate(()=>isCoach),'جهاز ثانٍ للمدير يدخل بالكلمة فقط');
  // إيقاف الصلاحية
  await m2.goto(BASE+'?admin'); await m2.waitForSelector('#admOut'); await m2.click('#admOut'); await m2.waitForSelector('.grprow'); ok(!(await m2.$('#admOn')),'إيقاف الصلاحية على الجهاز'); await m2.click('.grprow'); await m2.waitForSelector('#jc'); ok(!(await m2.evaluate(()=>isCoach)),'وبعدها تحتاج المجموعة كلمتها');
  // الحذف
  await m.evaluate(()=>{closeModal();grpDelForm();}); if(process.env.SHOT)await m.screenshot({path:process.env.SHOT+'/adm2.png'}); await m.fill('#gdc','اسم آخر'); await m.click('#gdGo'); await etxt(m,'غير مطابق'); ok(!!(await admin('tm_groups/'+g)),'الحذف باسم غير مطابق مرفوض');
  await m.fill('#gdc','شباب الحي'); await m.click('#gdGo'); await m.waitForFunction(()=>!document.getElementById('gdGo')&&document.getElementById('grpNew')); await w(m); ok(!(await admin('tm_groups/'+g))&&!(await admin('tm/'+g))&&!(await admin('tm_secrets/'+g)),'المدير يحذف المجموعة باسمها');
  ok(!errs.length,'بدون أخطاء في الصفحة '+errs.slice(0,3).join(' | ')); await br.close();
})().catch(e=>{console.log('CRASH',e.stack.replace(/\n/g,' | '));process.exit(1);});
