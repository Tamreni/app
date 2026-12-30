// «تمريني»: صفحة «الإدارة والحكام» — الإضافة والتعديل والحذف والبحث واختيار الحكم وما يراه اللاعب
const { chromium } = require('playwright');
const fs=require('fs'), THEME=process.argv[2]||'light', W=__dirname+'/.work';
(async()=>{
  const browser=await chromium.launch(); fs.mkdirSync(W,{recursive:true});
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const page=await (await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ar',timezoneId:'Asia/Riyadh',colorScheme:THEME})).newPage();
  page.setDefaultTimeout(6000); const errors=[]; page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load resource/.test(m.text()))errors.push(m.text());});
  const mock=fs.readFileSync(__dirname+'/fbmock.js','utf8');
  await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>{const u=r.request().url(); if(u.includes('firebase-app-compat'))return r.fulfill({status:200,contentType:'application/javascript',body:mock}); if(u.includes('firebasejs'))return r.fulfill({status:200,contentType:'application/javascript',body:'/**/'}); return r.abort();});
  await page.addInitScript(()=>{
    if(!sessionStorage.i){sessionStorage.i=1; ['open','tour','crowdintro','guide','rules'].forEach(k=>localStorage.setItem('saff_sp_'+k,k==='open'?'*':'1')); localStorage.setItem('saff_sp_coach_g1','1'); localStorage.setItem('saff_sp_news',JSON.stringify(['totm2','sim1','guide1','vid2','rules1','week1','mgr1','tour2']));}
    var P={}; 'سالم فهد ناصر علي خالد ماجد'.split(' ').forEach(function(n,i){P['p'+i]={name:n,age:25,pos:'CM',attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25},created:1};});
    var day=function(n){return new Date(Date.now()+n*864e5).toLocaleDateString('en-CA',{timeZone:'Asia/Riyadh'});};
    var ses=function(num,d,done,x){var a={}; Object.keys(P).forEach(function(k){a[k]=true;}); var s={num:num,date:day(d),time:'20:00',size:7,status:done?'done':'open',created:num,att:a,teams:{A:{name:'أ',slots:{'0':'p0'}},B:{name:'ب',slots:{'0':'p1'}}}}; if(done)s.finished=Date.now()+d*864e5; return Object.assign(s,x||{});};
    window.__PERSIST=true; if(!sessionStorage.__fb)sessionStorage.__fb=JSON.stringify({tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}},tm:{g1:{football:{players:P,sessions:{s1:ses(1,-14,1,{refName:'ابو تركي'}),s2:ses(2,-7,1,{ref:'p2'}),s3:ses(3,2,0)}}}}}); });
  await page.goto('http://127.0.0.1:8765/sports.html?g=g1'); await page.waitForSelector('#pg-home.active');
  const w=ms=>page.waitForTimeout(ms||350), ev=(f,a)=>page.evaluate(f,a), tree=()=>ev(()=>window.__fbTree().tm.g1.football), staff=async()=>Object.entries((await tree()).settings.staff||{}).map(([id,x])=>({id,...x}));
  const shot=async n=>{ await w(1700); await page.screenshot({path:`${W}/staff-${n}-${THEME}.png`}); };
  const fits=()=>ev(()=>{const m=document.querySelector('#ov.show #modal')||document.documentElement;return m.scrollWidth<=m.clientWidth+1;});
  const png=c=>ev(c=>{const x=document.createElement('canvas');x.width=x.height=200;const g=x.getContext('2d');g.fillStyle=c;g.fillRect(0,0,200,200);return x.toDataURL('image/jpeg');},c);
  const toastT=()=>page.textContent('#toast');
  await w(900); ok((await page.textContent('#ov.show')).includes('الإدارة والحكام'),'إعلان الجديد يظهر لمجلس الإدارة'); await page.click('#newsGo'); await w();
  ok(await ev(()=>curTab==='staff'&&document.getElementById('navTitle').textContent==='الإدارة والحكام'&&document.querySelector('.tab[data-t=home]').classList.contains('active')),'الزر يفتح الصفحة المستقلة'); ok(!!(await page.$('#stfFirst')),'الصفحة الفارغة تدعو للإضافة'); await shot('empty');
  // إضافة: لاعب عضو إدارة بمنصب
  await page.click('#stfFirst'); await w(); await page.click('#stfSave'); ok((await toastT()).includes('اختر دوره'),'لا يُحفظ بلا دور'); await page.click('#stfB'); await page.click('#stfSave'); ok((await toastT()).includes('اختر اللاعب'),'ولا بلا اسم');
  ok(await ev(()=>document.getElementById('stfPid').classList.contains('qs')),'قائمة اللاعبين فيها بحث'); await page.selectOption('#stfPid','p0'); await page.fill('#stfT','نائب الرئيس'); ok(await fits(),'النموذج داخل العرض'); await shot('form'); await page.click('#stfSave'); await w();
  let L=await staff(); ok(L.length===1&&L[0].pid==='p0'&&L[0].b===1&&!L[0].r&&L[0].t==='نائب الرئيس','حُفظ عضو الإدارة مرتبطًا بلاعب');
  // من الخارج بصورة: رئيس وحكم
  const add=async(n,b,r,t,ph)=>{ await page.click('#stfAdd'); await w(200); if(b)await page.click('#stfB'); if(r)await page.click('#stfR'); await page.click('#stfSrc [data-k=o]'); await page.fill('#stfN',n); if(t)await page.fill('#stfT',t); if(ph)await ev(u=>{pf.p.photo=u;document.getElementById('f_pv').innerHTML=pfPhotoBox();},ph); if(ph)await shot('form-out'); await page.click('#stfSave'); await w(250); };
  await add('عبدالله المنصور',1,0,'رئيس مجلس الإدارة',await png('#c33')); await add('أبو تركي',0,1,'',await png('#36c'));
  L=await staff(); const boss=L.find(x=>x.b&&!x.pid), rf=L.find(x=>x.r); const T=await tree(); ok(boss.pv&&T.photos[boss.id].startsWith('data:image/')&&!JSON.stringify(T.settings).includes('data:image'),'الصورة محفوظة وحدها خارج الإعدادات');
  ok(await ev(()=>stfArr('b').map(stfName).join()==='عبدالله المنصور,سالم'),'الرئيس يظهر قبل النائب');
  await add('ابو تركى',0,1); ok((await toastT()).includes('موجود في القائمة')&&(await staff()).length===3,'الاسم لا يتكرر ولو اختلف الإملاء'); await ev(()=>closeModal());
  // لاعب حكم وعضو معًا
  await page.click('#stfAdd'); await w(200); ok(!(await page.$('#stfPid option[value=p0]')),'من أُضيف لا يظهر مرة ثانية'); await page.click('#stfB'); await page.click('#stfR'); await page.selectOption('#stfPid','p2'); await page.click('#stfSave'); await w();
  ok(await ev(()=>document.querySelectorAll('.stf-c').length===5&&!!document.getElementById('stfQ')===false),'من له دوران يظهر في القسمين'); await add('سعد الحربي',0,1);
  ok((await page.$$eval('#pg-staff .stf-sec',e=>e.length))===2,'قسمان: الإدارة والحكام'); ok(await fits(),'الصفحة داخل العرض'); await ev(()=>scrollTo(0,0)); await shot('page');
  const rects=await page.$$eval('.stf-c',e=>e.map(x=>{const r=x.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];})); ok(rects.every((a,i)=>rects.every((b,j)=>i===j||a[2]<=b[0]+.5||b[2]<=a[0]+.5||a[3]<=b[1]+.5||b[3]<=a[1]+.5)),'لا بطاقة فوق بطاقة');
  // البحث
  await page.fill('#stfQ','ابو'); await w(100); ok(await ev(()=>[...document.querySelectorAll('.stf-c')].filter(x=>x.offsetParent).length===1),'البحث بلا همزة يجد «أبو تركي»'); await ev(()=>render()); ok(await ev(()=>document.activeElement.id==='stfQ'&&[...document.querySelectorAll('.stf-c')].filter(x=>x.offsetParent).length===1),'البحث يبقى بعد تحديث البيانات'); await page.fill('#stfQ','ززز'); ok(await ev(()=>document.getElementById('stfNone').offsetParent!==null),'لا توجد نتائج'); await page.fill('#stfQ','');
  // ملف الحكم وسجله (الاسم القديم مكتوب بلا همزة)
  await page.click(`.stf-c[data-id="${rf.id}"]`); await w(); ok((await page.$$('#ov.show .stf-ses')).length===1,'سجل الحكم فيه التمرين القديم'); await shot('view');
  await page.click('#stfEdit'); await w(); await page.fill('#stfN','تركي السالم'); await page.click('#stfSave'); await w(); let t=await tree(); ok(t.sessions.s1.refName==='تركي السالم'&&t.settings.staff[rf.id].pv===rf.pv&&!!t.photos[rf.id],'تغيير اسم الحكم يحفظ سجله وصورته');
  // اختيار حكم التمرين
  await ev(()=>{go('session');}); await w(); await page.click('#refRow'); await w(); const op=await page.$$eval('#refSel option',e=>e.map(x=>x.value)); ok(op[1]==='@'+rf.id&&op[2]==='p2'&&op.filter(x=>x==='p2').length===1,'الحكام أول القائمة وبلا تكرار'); await page.selectOption('#refSel','@'+rf.id); await page.click('#refSave'); await w();
  t=await tree(); ok(t.sessions.s3.refName==='تركي السالم'&&!t.sessions.s3.ref,'حُفظ حكم التمرين'); ok(!!(await page.$('#refRow img.avatar')),'صورته تظهر في صفحة التمرين'); await shot('session');
  await page.click('#refRow'); await w(); ok(await ev(id=>document.getElementById('refSel').value==='@'+id,rf.id),'ويبقى مختارًا عند الفتح'); await page.selectOption('#refSel','__other'); await page.fill('#refOther','ضيف'); await page.click('#refSave'); await w(); ok((await tree()).sessions.s3.refName==='ضيف','واسم آخر ما زال ممكنًا'); await ev(n=>put('sessions/s3/refName',n),'تركي السالم'); await w();
  ok(await ev(async()=>{let n=null;const o=drawLineup2,q=showShareImg;drawLineup2=(s,p)=>{n=p;return o(s,p);};showShareImg=()=>{};lineupImage('s3');await new Promise(r=>setTimeout(r,2500));drawLineup2=o;showShareImg=q;const r=refOf(S.sessions.s3);return !!(n&&n[r.st]);}),'صورة الحكم تدخل في صورة التشكيلة');
  // الرئيسية
  await ev(()=>go('home')); await w(); ok((await page.textContent('#staffHome')).includes('3 أعضاء إدارة · 3 حكام')&&(await page.$$('#staffHome .avatar')).length===3,'بطاقة الرئيسية بالعدد والصور'); await ev(()=>document.getElementById('staffHome').scrollIntoView({block:'center'})); await shot('home');
  // جهاز لاعب: يرى ولا يعدّل، والصور تنزل من قاعدة البيانات
  await ev(async()=>{localStorage.removeItem('saff_sp_coach_g1'); localStorage.setItem('saff_sp_news',JSON.stringify(['totm2','sim1','tour2'])); (await phDB()).transaction('p','readwrite').objectStore('p').clear();}); await page.reload(); await page.waitForSelector('#pg-home.active'); await w(900);
  ok((await page.textContent('#ov.show')).includes('الإدارة والحكام'),'اللاعب يرى الإعلان بعد إضافة أشخاص'); await page.click('#newsGo'); await w(700); ok(await ev(()=>!isCoach&&curTab==='staff'&&!document.getElementById('stfAdd')&&document.querySelectorAll('.stf-c').length===6),'اللاعب يرى البطاقات بلا زر إضافة'); ok((await page.$$('.stf-c img.stf-ph')).length===2,'والصور تنزل عنده');
  await page.click(`.stf-c[data-id="${rf.id}"]`); await w(); ok(!(await page.$('#stfEdit')),'ولا يظهر له زر التعديل'); await ev(()=>{closeModal();stfForm();}); ok(!(await page.$('#ov.show')),'ولا يفتح النموذج'); await page.click('#stfBack'); await w(); ok(await ev(()=>curTab==='home'),'زر الرجوع');
  ok(await ev(()=>tourSteps().some(x=>x.sel==='#staffHome')),'بطاقة في الجولة');
  // الحذف
  await ev(()=>{isCoach=true;stfOpen();}); await w(); await page.click(`.stf-c[data-id="${rf.id}"]`); await w(); await page.click('#stfEdit'); await w(); await page.click('#stfDel'); await w(); await page.click('#cfYes'); await w(); t=await tree(); ok(!t.settings.staff[rf.id]&&!t.photos[rf.id]&&t.sessions.s1.refName==='تركي السالم','الحذف يزيل الشخص وصورته ولا يغيّر التمارين القديمة');
  // حذف اللاعب المرتبط يبقي العضو باسمه
  await ev(()=>put('players/p0',null)); await w(); ok(await ev(()=>stfArr('b').map(stfName).includes('سالم')),'حذف اللاعب لا يحذف العضو');
  // مجموعة بلا أحد: اللاعب لا يرى البطاقة ولا الإعلان
  await ev(()=>{put('settings/staff',null);}); await w(); ok(await ev(()=>{isCoach=false;go('home');return !document.getElementById('staffHome')&&!newsPending().some(n=>n.id==='staff1');}),'بلا أشخاص: لا بطاقة ولا إعلان للاعب');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
