// «تمريني»: الطائرة والبادل معلّقة (قريبًا) مع بقاء بياناتها، وقائمة المتأخرين اختيارية لكل مجموعة، والميزات الجديدة للكورة موجودة
const { chromium } = require('playwright');
const fs=require('fs'), THEME=process.argv[2]||'light', W=__dirname+'/.work';
(async()=>{
  const browser=await chromium.launch(); fs.mkdirSync(W,{recursive:true});
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const page=await (await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ar',colorScheme:THEME})).newPage();
  const errors=[]; page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load resource/.test(m.text()))errors.push(m.text());});
  const mock=fs.readFileSync(__dirname+'/fbmock.js','utf8');
  await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>{const u=r.request().url(); if(u.includes('firebase-app-compat'))return r.fulfill({status:200,contentType:'application/javascript',body:mock}); if(u.includes('firebasejs'))return r.fulfill({status:200,contentType:'application/javascript',body:'/**/'}); return r.abort();});
  // جهاز كان آخر مرة على الطائرة، ومجموعة فيها بيانات طائرة وبادل قديمة
  await page.addInitScript(()=>{ if(!localStorage.getItem('saff_sp_sport')&&!sessionStorage.getItem('init')){localStorage.setItem('saff_sp_sport','volleyball');sessionStorage.setItem('init','1');}
    localStorage.setItem('saff_sp_open','*');localStorage.setItem('saff_sp_tour','1');localStorage.setItem('saff_sp_crowdintro','1');localStorage.setItem('saff_sp_coach_g1','1');localStorage.setItem('saff_sp_news',JSON.stringify(['totm2','sim1','guide1','vid1']));
    var A={pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25}, P={}; ['سالم','فهد','ناصر','علي'].forEach(function(n,i){P['p'+i]={name:n,age:25,pos:'CM',attrs:A,created:1};});
    var ses=function(num,late){var d='2026-01-0'+num,ci={},ls={}; Object.keys(P).forEach(function(k){ci[k]=1;ls[k]=k===late;}); return {num:num,date:d,time:'20:00',size:5,status:'done',created:num,finished:num,att:{p0:true,p1:true,p2:true,p3:true},checkin:ci,lateSet:ls,teams:{A:{name:'أ',slots:{}},B:{name:'ب',slots:{}}},ratings:{},goals:{}};};
    window.__SEED={tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}},tm:{g1:{football:{players:P,sessions:{s1:ses(1,'p0'),s2:ses(2,'p0')}},volleyball:{players:{v1:{name:'لاعب طائرة',pos:'SET',age:20}}},padel:{players:{d1:{name:'لاعب بادل',pos:'RT',age:20}}}}}}; });
  await page.goto('http://127.0.0.1:8765/sports.html?g=g1'); await page.waitForSelector('#pg-home.active'); await page.waitForTimeout(400);
  ok(await page.evaluate(()=>SPORT==='football'&&ROOT==='tm/g1/football'),'جهاز كان على الطائرة يفتح على الكورة');
  await page.click('#grpName'); await page.waitForSelector('[data-soon]'); await page.waitForTimeout(400);
  const soon=await page.$$eval('[data-soon]',a=>a.map(e=>e.textContent));
  ok(soon.length===2&&soon.every(t=>t.includes('قريبًا'))&&soon.join().includes('الطائرة')&&soon.join().includes('البادل'),'الطائرة والبادل ظاهرة وعليها «قريبًا»');
  await page.screenshot({path:`${W}/soon-menu-${THEME}.png`});
  for(const k of ['volleyball','padel']){ await page.click(`[data-soon=${k}]`); await page.waitForTimeout(250); ok(await page.evaluate(()=>SPORT==='football'&&/قريبًا/.test((document.getElementById('toast')||document.body).textContent)),k+': الضغط ما يفتحها ويقول قريبًا'); }
  await page.evaluate(()=>setSport('volleyball')); ok(await page.evaluate(()=>SPORT==='football'&&localStorage.getItem('saff_sp_sport')!=='padel'),'ما تنفتح من الكود');
  const t=await page.evaluate(()=>window.__fbTree().tm.g1); ok(t.volleyball.players.v1.name==='لاعب طائرة'&&t.padel.players.d1.name==='لاعب بادل','بيانات الطائرة والبادل باقية كما هي');
  await page.evaluate(()=>closeModal()); await page.waitForTimeout(300);
  // قائمة المتأخرين
  ok(!(await page.$('#lateCard')),'قائمة المتأخرين مطفية من البداية');
  await page.evaluate(()=>openSettings()); await page.waitForSelector('#lateToggle'); await page.waitForTimeout(350); await page.screenshot({path:`${W}/late-setting-${THEME}.png`});
  await page.click('#lateToggle'); await page.waitForTimeout(250);
  ok(await page.$eval('#lateToggle .switch',e=>e.classList.contains('on')),'تشتغل من الإعدادات');
  ok(await page.evaluate(()=>S.settings.late.from===3&&lateBoard().banned.length===0&&lateBoard().once.length===0),'الحساب يبدأ من التمرين القادم وما يحاسب على القديم');
  await page.evaluate(()=>closeModal()); await page.waitForTimeout(300); ok(!!(await page.$('#lateCard')),'بطاقة المتأخرين تظهر للإدارة');
  await page.evaluate(()=>put('settings/late',{on:true,from:1})); await page.waitForTimeout(200);
  ok(await page.evaluate(()=>{const L=lateBoard();return L.banned.length===1&&L.banned[0].id==='p0'&&L.banned[0].left===3;}),'تأخيران = إيقاف 3 تمارين');
  await page.click('#lateCard'); await page.waitForSelector('#lateBanned'); ok((await page.textContent('#lateBanned')).includes('سالم'),'القائمة تفتح وفيها الموقوف');
  await page.evaluate(()=>{closeModal();isCoach=false;render();}); ok(!(await page.$('#lateCard')),'اللاعب ما يشوف قائمة المتأخرين'); await page.evaluate(()=>{isCoach=true;render();});
  await page.evaluate(()=>lateToggle()); await page.waitForTimeout(200); ok(!(await page.$('#lateCard')),'إيقافها يخفي البطاقة');
  // نافذة مجلس الإدارة بدون الإعدادات والنسخ، والعمر والجوال اختياريان، وبدون القرد
  await page.evaluate(()=>go('home')); await page.waitForTimeout(150);
  ok(!(await page.textContent('#pg-home')).includes('النسخ الاحتياطي'),'الرئيسية بدون «الإعدادات والنسخ الاحتياطي»');
  await page.click('#coachBtn'); await page.waitForSelector('#logoutBtn'); const bd=await page.textContent('#ov.show'); ok(!/النسخ|الإعدادات|التصميم/.test(bd)&&bd.includes('قائمة المتأخرين'),'زر مجلس الإدارة: الخروج وقائمة المتأخرين فقط');
  await page.evaluate(()=>{closeModal();openPlayerForm();}); await page.waitForSelector('#f_name'); const pf=await page.textContent('#ov.show'); ok(pf.includes('العمر (اختياري)')&&pf.includes('رقم الجوال (اختياري'),'نموذج اللاعب: العمر والجوال اختياريان');
  await page.fill('#f_name','بدون عمر'); await page.click('#f_save'); await page.waitForTimeout(250);
  ok(await page.evaluate(()=>{const p=playersArr().find(x=>x.name==='بدون عمر');return !!p&&!p.age&&!missingOf(p).includes('العمر');}),'الإدارة تضيف لاعب بدون عمر ولا جوال، وما ينحسب ناقص');
  await page.evaluate(()=>{isCoach=false;openSelfReg();}); await page.waitForSelector('#sr_name'); await page.fill('#sr_name','لاعب جديد'); await page.fill('#sr_pin','1234'); await page.fill('#sr_pin2','1234'); await page.click('#sr_save'); await page.waitForTimeout(500);
  ok(await page.evaluate(()=>{const p=playersArr().find(x=>x.name==='لاعب جديد');return !!p&&p.age===undefined;}),'اللاعب يسجّل نفسه بدون عمر');
  await page.evaluate(()=>{isCoach=true;closeModal();render();setHidden('p1',true);}); await page.click('#cfYes'); await page.waitForTimeout(250); await page.evaluate(()=>openPlayer('p1')); await page.waitForSelector('#profHide');
  ok(!(await page.evaluate(()=>document.body.textContent)).includes('🙈')&&(await page.textContent('#profHide')).includes('إظهار'),'الإخفاء يعمل وبدون رمز القرد'); await page.evaluate(()=>{setHidden('p1',false);closeModal();}); await page.waitForTimeout(200);
  // موقع الملعب
  ok(await page.evaluate(()=>fieldLoc()===null),'ما فيه موقع ملعب جاهز من تطبيق ثاني');
  await page.evaluate(()=>openFieldLoc()); await page.waitForSelector('#fieldHere'); ok((await page.textContent('#fieldNow')).includes('لم يُحدَّد')&&!(await page.$('#fieldDefault')),'المجموعة تحدد ملعبها بنفسها');
  await page.evaluate(()=>fieldSave({lat:21.5,lng:39.2})); await page.waitForTimeout(200); ok(await page.evaluate(()=>fieldLoc().lat===21.5)&&!(await page.$('#fieldDefault')),'موقع المجموعة ينحفظ');
  ok(await page.evaluate(()=>{lsSet('saff_sp_push','1');return localStorage.getItem('saff_sp_push_g1')==='1'&&!localStorage.getItem('saff_sp_push');}),'تفعيل التذكيرات محفوظ لكل مجموعة لحالها');
  ok(await page.evaluate(()=>pushState()==='no')&&!(await page.$('#pushCard,#pushLink')),'التذكيرات مخفية لين تشتغل للمجموعات');
  const src=fs.readFileSync(__dirname+'/../sports.html','utf8');
  // بيانات النخبة مسموحة في سطر OLD_APPS وصورة التتويج فقط (للمجموعة المنقولة، sports-move.js)، وما توصل أي مجموعة ثانية
  const rest=src.replace(/^var OLD_APPS=.*$/m,'').replace("OLDG&&OLDG.elite?{'2026-11':'potm-2026-11.jpg'}:{}",'');
  ok(!/نخبة السبت'|training_elite|pmwg|potm-2026|24\.820861/.test(rest),'بيانات النخبة ليست خارج إعداد المجموعة المنقولة');
  ok(await page.evaluate(()=>OLDG===null&&!POTM_SAT&&!Object.keys(POTM_CROWN).length&&FEAT_TRAITS&&FEAT_SELFISH&&FIELD_DEFAULT===null&&/^تمريني #/.test(INV_DEFAULT)),'المجموعة العادية لا تأخذ شيئًا من خصائص النخبة');
  ok(await page.evaluate(()=>[simHomeH,totmTeam,openTotmArchive,totmShare,changeCore].every(f=>typeof f==='function')&&NEWS.length===3),'توقّع الطاقات وفريق الشهر وأرشيفه موجودة');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
