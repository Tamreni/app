// «تمريني»: أكثر من تمرين في الأسبوع (مواعيد ثابتة وتمارين مفتوحة معًا) وإداري التمرين
const { chromium } = require('playwright');
const fs=require('fs'), THEME=process.argv[2]||'light', W=__dirname+'/.work';
(async()=>{
  const browser=await chromium.launch(); fs.mkdirSync(W,{recursive:true});
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const page=await (await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ar',timezoneId:'Asia/Riyadh',colorScheme:THEME})).newPage();
  const errors=[]; page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load resource/.test(m.text()))errors.push(m.text());});
  await page.clock.install({time:new Date('2026-12-28T20:03:00+03:00')});
  const mock=fs.readFileSync(__dirname+'/fbmock.js','utf8');
  await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>{const u=r.request().url(); if(u.includes('firebase-app-compat'))return r.fulfill({status:200,contentType:'application/javascript',body:mock}); if(u.includes('firebasejs'))return r.fulfill({status:200,contentType:'application/javascript',body:'/**/'}); return r.abort();});
  await page.addInitScript(()=>{
    if(!sessionStorage.i){sessionStorage.i=1; localStorage.setItem('saff_sp_open','*');localStorage.setItem('saff_sp_tour','1');localStorage.setItem('saff_sp_crowdintro','1');localStorage.setItem('saff_sp_guide','1');localStorage.setItem('saff_sp_rules','1');localStorage.setItem('saff_sp_coach_g1','1');localStorage.setItem('saff_sp_news',JSON.stringify(['totm2','sim1','guide1','vid2','rules1']));}
    var P={}; 'سالم فهد ناصر علي خالد ماجد'.split(' ').forEach(function(n,i){P['p'+i]={name:n,age:25,pos:'CM',attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25},created:1};});
    var T=function(d,h){return new Date('2026-'+d+'T'+h+':00:00+03:00').getTime();};
    var ses=function(num,d,done){var a={},r={}; Object.keys(P).forEach(function(k,i){a[k]=true;r[k]=5+i*.7;}); var s={num:num,date:'2026-'+d,time:'20:00',size:7,status:done?'done':'open',created:num,att:a,checkin:{},ratings:done?r:{},teams:{A:{name:'أ',slots:{}},B:{name:'ب',slots:{}}},goals:{}}; if(done)s.finished=T(d,'23'); return s;};
    window.__PERSIST=true; if(!sessionStorage.__fb)sessionStorage.__fb=JSON.stringify({tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}},tm:{g1:{football:{players:P,sessions:{s1:ses(1,'12-14',1),s2:ses(2,'12-21',1),s3:ses(3,'12-28',0)}}}}}); });
  await page.goto('http://127.0.0.1:8765/sports.html?g=g1'); await page.waitForSelector('#pg-home.active');
  const w=ms=>page.clock.runFor(ms||400), ev=(f,a)=>page.evaluate(f,a), tree=()=>ev(()=>window.__fbTree().tm.g1.football);
  const shot=async n=>{ await w(600); await page.waitForTimeout(500); await page.screenshot({path:`${W}/wk-${n}-${THEME}.png`}); };
  await w(1500); ok((await page.textContent('#ov.show')).includes('أكثر من تمرين في الأسبوع'),'إعلان الجديد يظهر'); await page.click('#newsGo'); await w();
  // المواعيد
  ok(!!(await page.$('#weekAdd')),'زر الإعلان يفتح مواعيد الأسبوع');
  await page.click('#weekAdd'); await w(200); await page.click('#weekAdd'); await w(200);
  const setS=async(i,d,t)=>{ await page.fill(`.ss-slot[data-i="${i}"] input`,t); await page.dispatchEvent(`.ss-slot[data-i="${i}"] input`,'change'); await w(150); await page.selectOption(`.ss-slot[data-i="${i}"] select`,String(d)); await w(150); };
  ok((await page.$$('.ss-slot')).length===2,'موعدان بالأسبوع'); await setS(1,4,'21:30'); await setS(0,1,'20:00'); await shot('slots');
  ok(JSON.stringify(await ev(()=>weekSlots()))==='[{"d":1,"t":"20:00"},{"d":4,"t":"21:30"}]','الاثنين 20:00 والخميس 21:30 '); 
  ok(await ev(()=>{const m=document.getElementById('modal');return m.scrollWidth<=m.clientWidth+1;}),'لا شيء خارج العرض');
  ok(await ev(()=>{const d=nextSessDefaults();return d.date==='2026-12-31'&&d.time==='21:30';}),'التمرين الجديد: الخميس القادم، لأن الاثنين له تمرين');
  // تمرين ثانٍ والأول مفتوح
  await ev(()=>{closeModal();go('session');}); await w(); ok(await ev(()=>openSession().id==='s3'),'المعروض: تمرين اليوم'); ok(!!(await page.$('#sessAdd')),'زر «تمرين آخر»');
  await page.click('#sessAdd'); await w(); await page.click('#ns_save'); await w(1500);
  const id=await ev(()=>openSessions().map(s=>s.id).find(x=>x!=='s3')); ok(!!id&&await ev(()=>openSession().id)===id,'أُنشئ التمرين الثاني وصار هو المعروض'); ok((await tree()).sessions.s3.status==='open','والأول ما زال مفتوحًا');
  await ev(()=>{closeModal();}); await w(); ok((await page.$$('#sessBar [data-sid]')).length===2,'شريط فيه التمرينان');
  ok(await ev(()=>{const d=nextSessDefaults();return d.date==='2027-01-04'&&d.time==='20:00';}),'الموعد التالي بعدهما: الاثنين 4 يناير');
  await ev(()=>openNewSession()); await w(); await page.fill('#ns_date','2026-12-31'); await page.fill('#ns_time','21:30'); await page.click('#ns_save'); await w(); ok(await ev(()=>openSessions().length===2),'لا يتكرر تمرين في نفس اليوم والوقت'); await ev(()=>closeModal()); await w();
  // الإداري والحكم على التمرين المعروض فقط
  await page.click('#mgrRow'); await w(); await page.selectOption('#mgrSel','p1'); await page.click('#mgrSave'); await w(); await page.click('#refRow'); await w(); await page.selectOption('#refSel','p2'); await page.click('#refSave'); await w();
  let t=await tree(); ok(t.sessions[id].mgr==='p1'&&t.sessions[id].ref==='p2'&&!t.sessions.s3.mgr&&!t.sessions.s3.ref,'الإداري والحكم حُفظا في التمرين المعروض وحده'); await ev(()=>scrollTo(0,0)); await shot('session');
  await page.click('#sessBar [data-sid="s3"]'); await w(); ok(await ev(()=>openSession().id==='s3')&&(await page.textContent('#mgrName')).includes('اختر'),'التبديل من الشريط');
  await page.click('#mgrRow'); await w(); await page.selectOption('#mgrSel','__other'); await page.click('#mgrSave'); await w(200); ok(!!(await page.$('#ov.show #mgrSel')),'لا يُحفظ اسم فارغ'); await page.fill('#mgrOther','أبو فهد'); await page.click('#mgrSave'); await w(); ok((await tree()).sessions.s3.mgrName==='أبو فهد','إداري من خارج اللاعبين');
  await ev(()=>checkIn('p0')); await w(); t=await tree(); ok(t.sessions.s3.checkin&&t.sessions.s3.checkin.p0&&!t.sessions[id].checkin,'التحضير يُكتب في المعروض فقط');
  // الثبات مع مرور الوقت
  await page.clock.setSystemTime(new Date('2026-12-30T12:00:00+03:00')); await w(); ok(await ev(()=>openSession().id==='s3'),'المعروض لا يتبدّل وحده'); ok(await ev(()=>{SESS_CUR='';return openSession().id;})===id,'وبعد فتح التطبيق من جديد يظهر التمرين الأقرب');
  ok(await ev(()=>openSession().id==='s3'||sessDefault(openSessions().filter(s=>s.id==='s3')).id==='s3'),'تمرين واحد قديم لم يُنهَ يبقى ظاهرًا');
  // الرئيسية
  await ev(()=>go('home')); await w(); ok((await page.$$('#sessOthers .cell')).length===1,'الرئيسية تعرض التمرين الآخر'); await ev(()=>scrollTo(0,0)); await shot('home');
  // تصويتان مفتوحان
  await page.clock.setSystemTime(new Date('2026-12-31T23:45:00+03:00')); await w();
  ok(await ev(id=>{const o=myId;myId=()=>'p0';const a=S.sessions.s3,b=S.sessions[id];a.voteEndAt=Date.now()+9e6;b.att.p0=true;const x=voteSession().id;b.votes.p0='p1';const y=voteSession().id;delete b.votes.p0;delete b.att.p0;myId=o;return x===id&&y==='s3';},id),'تصويتان معًا: يظهر الذي لم يصوّت فيه');
  // إنهاء أحدهما
  await ev(()=>{sessPick('s3','session');}); await w(); await ev(()=>finishSession()); await w(); await page.click('#cfYes'); await w(2000); t=await tree(); ok(t.sessions.s3.status==='done'&&t.sessions[id].status==='open','إنهاء الأول لا يمس الثاني'); ok(await ev(()=>openSession().id)===id,'وينتقل العرض إلى الثاني');
  await ev(()=>{closeModal();reopenSession('s3');}); await w(); await page.click('#cfYes'); await w(800); ok(await ev(()=>openSession().id==='s3'&&openSessions().length===2),'إعادة فتح تمرين مع وجود آخر مفتوح');
  // فريق الشهر
  ok(await ev(()=>{const k=[S.sessions.s3];Object.values(S.sessions).forEach(s=>{s._st=s.status;s.status='done';});const c=clone(S.settings);const L=Object.values(S.sessions).filter(s=>s.date==='2026-12-31');L.forEach(s=>delete S.sessions[s.id]);const a=totmWin('2026-12');const from=a&&a.from;S.settings.rules.sl=null;const b=totmWin('2026-12');S.settings=c;L.forEach(s=>S.sessions[s.id]=s);Object.values(S.sessions).forEach(s=>{s.status=s._st;});return a===null&&b!==null;}),'فريق الشهر ينتظر تمرين الخميس قبل نهاية الشهر');
  // اللاعب
  await ev(()=>{isCoach=false;go('home');openSessionDetail('s3');}); await w(); ok((await page.textContent('#ov.show #staffCard')).includes('أبو فهد')&&!(await page.$('#ov.show #refRow')),'اللاعب يرى الإداري في تفاصيل التمرين'); await ev(()=>closeModal()); await w(); await ev(()=>openMgr()); await w(200); ok(!(await page.$('#ov.show')),'ولا يغيّر الإداري'); await shot('player');
  await ev(()=>go('home')); await w(); await page.click('#sessOthers .cell'); await w(); ok(await ev(()=>openSession().id)===id,'اللاعب يفتح التمرين الآخر من الرئيسية');
  // الحذف
  await ev(()=>{isCoach=true;rulesOpen('new');}); await w(); await page.click('.ss-slot[data-i="0"] .ss-del'); await w(150); await page.click('.ss-slot[data-i="0"] .ss-del'); await w(150); ok(await ev(()=>!weekSlots().length&&weekNext(Date.now(),true)===null),'حذف المواعيد يرجع للطريقة العادية');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
