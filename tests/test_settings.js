// «إعدادات مجلس الإدارة» في «تمريني»: كل خيار يُضغط من الشاشة ويُفحص أثره الفعلي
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
    localStorage.setItem('saff_sp_open','*');localStorage.setItem('saff_sp_tour','1');localStorage.setItem('saff_sp_crowdintro','1');localStorage.setItem('saff_sp_guide','1');localStorage.setItem('saff_sp_coach_g1','1');localStorage.setItem('saff_sp_news',JSON.stringify(['totm2','sim1','guide1','vid2','week1','mgr1','staff2','tour2','cap1']));
    var P={}; 'سالم فهد ناصر علي خالد ماجد'.split(' ').forEach(function(n,i){P['p'+i]={name:n,age:25,pos:'CM',attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25},created:1};});
    var T=function(d,h,m){return new Date('2026-'+d+'T'+h+':'+m+':00+03:00').getTime();};
    var ses=function(num,d,done){var a={},r={},ci={}; Object.keys(P).forEach(function(k,i){if(done&&num===2&&i>3)return; a[k]=true;r[k]=5+i*.7;}); ci.p0=T(d,'20','08'); ci.p1=T(d,'19','50');
      var s={num:num,date:'2026-'+d,time:'20:00',size:7,status:done?'done':'open',created:num,att:a,checkin:ci,ratings:done?r:{},teams:{A:{name:'أ',slots:{}},B:{name:'ب',slots:{}}},goals:{}}; if(done)s.finished=T(d,'23','00'); return s;};
    window.__SEED={tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}},tm:{g1:{football:{players:P,sessions:{s1:ses(1,'12-14',1),s2:ses(2,'12-21',1),s3:ses(3,'12-28',0)}}}}}; });
  await page.goto('http://127.0.0.1:8765/sports.html?g=g1'); await page.waitForSelector('#pg-home.active');
  const w=ms=>page.clock.runFor(ms||400), ev=f=>page.evaluate(f), tree=()=>ev(()=>window.__fbTree().tm.g1.football);
  await w(1500);
  const shot=async n=>{ await w(600); await page.screenshot({path:`${W}/set-${n}-${THEME}.png`}); };
  const fits=n=>ev(()=>{const m=document.getElementById('modal');return m.scrollWidth<=m.clientWidth+1&&[...m.querySelectorAll('.rl-seg button')].every(b=>b.scrollWidth<=b.clientWidth+1);}).then(r=>ok(r,n+': لا شيء خارج العرض'));
  const news=await page.$('#ov.show'); ok(!!news&&(await page.textContent('#ov.show')).includes('إعدادات مجلس الإدارة'),'إعلان الجديد يظهر للإدارة'); await shot('news');
  await ev(()=>closeModal()); await w();
  ok(!!(await page.$('#rulesHome')),'البطاقة البارزة في الرئيسية'); ok(!!(await page.$('#rulesRow')),'الصف الثابت أسفل الرئيسية'); await shot('home');
  await page.click('#coachBtn'); await w(); await page.click('#rulesBtn'); await w(); ok(!!(await page.$('#rlp_new')),'تُفتح من زر مجلس الإدارة'); await shot('main'); await fits('الرئيسية');
  ok(!(await page.$('#rlReset')),'لا يظهر زر الإرجاع قبل أي تغيير');
  const tap=async(k,v)=>{ await page.click(v===undefined?`#rl_${k}`:`#rl_${k} [data-v="${v}"]`); await w(150); };
  const pg=async p=>{ if(await page.$('#rlBack')){await page.click('#rlBack');await w(100);} await page.click('#rlp_'+p); await w(150); };

  // التصويت
  await pg('vote'); await shot('vote'); await fits('التصويت');
  await tap('va',1); await tap('vl',24);
  ok(await ev(()=>{const s=S.sessions.s3;return voteStart(s)-startTs(s)===3600000&&voteEnd(s)-voteStart(s)===24*3600000;}),'التصويت يفتح بعد ساعة ويستمر 24 ساعة');
  ok(await ev(()=>{const s=S.sessions.s2;return voteStart(s)-startTs(s)===2*3600000&&voteEnd(s)-voteStart(s)===12*3600000;}),'التمرين المنتهي يبقى على وقته القديم');
  await tap('vo'); ok(!(await page.$('#rl_va')),'إيقاف التصويت يخفي خياراته');
  await ev(()=>{closeModal();go('session');}); await w(); ok(!!(await page.$('#voteOff'))&&!(await page.$('#voteEndRow')),'صفحة التمرين توضّح أن التصويت متوقف');
  ok(await ev(()=>{const s=clone(S.sessions.s3);s.date='2026-12-28';s.time='18:00';return !voteOpen(s);}),'لا يفتح التصويت وهو متوقف');
  await ev(()=>rulesOpen('vote')); await w(); await tap('vo'); ok(await ev(()=>{const s=clone(S.sessions.s3);s.time='18:00';return voteOpen(s);}),'تشغيله يعيد التصويت');

  // التأخير
  await pg('att'); await tap('gr',10);
  ok(await ev(()=>!isLate(S.sessions.s3,'p0')&&isLate(S.sessions.s2,'p0')),'سماح 10 دقائق: من وصل بعد 8 دقائق غير متأخر، والتمرين القديم لا يتغيّر');
  await tap('gr',5); ok(await ev(()=>isLate(S.sessions.s3,'p0')),'سماح 5 دقائق: يُحسب متأخرًا');
  await tap('cc',1); ok(await ev(()=>{const s=clone(S.sessions.s3);s.time='18:30';const a=selfCiWindow(s);s.time='19:30';return !a&&selfCiWindow(s);}),'تسجيل الحضور يُقفل بعد ساعة');
  await page.click('#lateToggle'); await w(150); ok(!!(await page.$('#rl_ln')),'تشغيل قائمة المتأخرين يُظهر أرقامها'); await shot('att'); await fits('التأخير');
  await ev(()=>put('settings/late',{on:true,from:1})); await w(150);
  ok(await ev(()=>{const L=lateBoard();return L.banned.length===1&&L.banned[0].left===3;}),'الافتراضي: تأخيران = إيقاف 3');
  await tap('lb',5); ok(await ev(()=>lateBoard().banned[0].left===5),'مدة الإيقاف 5');
  await tap('ln',3); ok(await ev(()=>{const L=lateBoard();return !L.banned.length&&L.once[0].late===2;}),'ثلاثة تأخيرات قبل الإيقاف');
  await tap('lc',1); await ev(()=>openLateBoard()); await w(); const lb=await page.textContent('#ov.show'); ok(lb.includes('3 تأخيرات')&&lb.includes('2/3')&&lb.includes('5 تمارين'),'قائمة المتأخرين تكتب الأرقام الجديدة'); await shot('lateboard');
  const img=await ev(()=>drawLateImage([{id:'p0',k:'once',ok:0,late:2,sub:'x'},{id:'p1',k:'ban',sub:'محروم'}])); fs.writeFileSync(`${W}/set-lateimg-${THEME}.png`,Buffer.from(img.split(',')[1],'base64')); ok(img.length>5000,'صورة القائمة تُرسم');

  // الطاقات
  await ev(()=>rulesOpen('rate')); await w();
  const ch=()=>ev(()=>{const s=clone(S.sessions.s3);s.ratings={p0:7.5,p1:5,p2:6.2,p3:6.2,p4:6.2,p5:6.2};s.checkin.p1=s.checkin.p0;const c=sessionChanges(s);return [c.p0.dO,c.p1.dO,Object.values(c).filter(x=>x.c.d).length];});
  const c1=await ch(); await tap('rt',1.5); const c2=await ch(); await tap('rt',0); await shot('rate'); await fits('الطاقات'); const c0=await ch();
  ok(c1[0]>0&&c2[0]>c1[0]&&c1[1]<0&&c2[1]<c1[1],'سريعة: التغيّر أكبر '+c1[0].toFixed(2)+' ← '+c2[0].toFixed(2)); ok(c0[2]===0,'ثابتة: لا تتغيّر أي طاقة');
  await tap('rt',1); await pg('att'); await tap('lt'); const c3=await ch(); ok(c3[1]>c1[1],'التأخير لا يخفض التقييم بعد إيقافه'); await tap('lt');

  // جوائز الشهر
  await pg('month'); await shot('month'); await fits('الجوائز');
  ok(await ev(()=>potmCands('2026-12').length===4),'الافتراضي: من لعب ثلثي التمارين يترشح'); await tap('pa',75); ok(await ev(()=>!potmCands('2026-12').length),'رفع الحضور المطلوب إلى 75٪ يغيّر المرشحين'); await tap('pa',67);
  await tap('pd',7); ok(await ev(()=>new Date(potmCloseTs('2026-12')).getDate()===8&&new Date(potmCloseTs('2026-11')).getDate()===6),'التصويت 7 أيام لهذا الشهر، والشهر السابق يبقى 5');
  await tap('po'); ok(await ev(()=>!potmCands('2026-12').length&&potmWinner('2026-12')===null),'إيقاف لاعب الشهر'); ok(!(await page.$('#rl_pd')),'وتختفي خياراته'); await tap('po');
  const need=()=>ev(()=>{const k=S.sessions.s3.status;S.sessions.s3.status='done';const r=!!totmWin('2026-12');S.sessions.s3.status=k;return r;});
  ok(await need(),'فريق الشهر يعمل'); await tap('to'); ok(!(await need()),'إيقاف فريق الشهر'); await tap('to');

  // التمرين الجديد
  await pg('new'); await page.click('#weekAdd'); await w(150); await page.selectOption('.ss-slot[data-i="0"] select','4'); await w(150); await page.fill('.ss-slot[data-i="0"] input','21:30'); await page.dispatchEvent('.ss-slot[data-i="0"] input','change'); await w(150); await page.selectOption('#rl_sz','6'); await w(150); await tap('dur',1.5);
  await page.fill('#rl_nA','النمور'); await page.dispatchEvent('#rl_nA','change'); await w(150); await page.fill('#rl_fee','٢٥'); await page.dispatchEvent('#rl_fee','change'); await w(150);
  await ev(()=>{document.getElementById('modal').scrollTop=0;}); await shot('new'); await ev(()=>{document.getElementById('modal').scrollTop=9999;}); await shot('new2'); await fits('التمرين الجديد');
  ok(await ev(()=>{const d=nextSessDefaults();return d.date==='2026-12-31'&&d.time==='21:30'&&d.size===6;}),'الموعد القادم: الخميس 31 ديسمبر 21:30، 6 ضد 6');
  ok(await ev(()=>invCfg().dur===1.5&&invCfg().text.length>20),'مدة الدعوة ساعة ونصف والنص باقٍ');
  await page.click('#rl_inv'); await w(); ok(!!(await page.$('#invTpl')),'نص الدعوة يُفتح');
  await page.click('#invSave'); await w(700); await ev(()=>{closeModal();}); await w();
  await pageMain(); await shot('main2');
  async function pageMain(){ await ev(()=>rulesOpen()); await w(); }
  // إنهاء التمرين يحفظ نسخة من الإعدادات
  await ev(()=>{closeModal();finishTest();function finishTest(){}}); await w();
  const fin=await ev(()=>{const m=(document.documentElement.innerHTML.match(/function (\w+)\(\)\{\s*var s=openSession\(\); if\(!s\)return;\s*var parts=participants\(s\)[^]*?إنهاء التمرين وحفظه/)||[])[1];return m;});
  await page.evaluate(f=>window[f](),fin); await w(); await page.click('#cfYes'); await w(2000);
  const t=await tree(); ok(t.sessions.s3.status==='done'&&t.sessions.s3.rules&&t.sessions.s3.rules.va===1&&t.sessions.s3.rules.vl===24&&t.sessions.s3.rules.gr===5,'إنهاء التمرين يحفظ إعداداته معه');
  ok(!t.sessions.s1.rules&&!t.sessions.s2.rules,'التمارين القديمة لم تُلمس');
  // تمرين جديد من الشاشة
  await ev(()=>{closeModal();openNewSession();}); await w(); ok(await page.inputValue('#ns_a')==='النمور'&&await page.inputValue('#ns_time')==='21:30'&&await page.inputValue('#ns_date')==='2026-12-31','نموذج التمرين الجديد معبأ من الإعدادات');
  await page.evaluate(()=>{const b=[...document.querySelectorAll('#ov.show .m-foot .btn')].pop();b.click();}); await w(1500);
  const n=Object.values((await tree()).sessions).find(s=>s.status==='open'); ok(n&&n.kitty&&n.kitty.per===25&&n.size===6,'التمرين الجديد عليه قطة 25 ريالًا و6 لاعبين');
  // الإرجاع
  await pageMain(); await page.click('#rlReset'); await w(); await page.click('#cfYes'); await w(900);
  ok(await ev(()=>ruleCfg('va')===2&&ruleCfg('gr')===0&&ruleM('2026-12','pd')===5&&!rulesRaw().fee&&isLate(S.sessions.s3,'p0')&&voteStart(S.sessions.s3)-startTs(S.sessions.s3)===3600000),'الإرجاع يعيد الافتراضي، والتمرين المنتهي يحتفظ بإعداداته');
  // اللاعب
  await ev(()=>{closeModal();isCoach=false;go('home');}); await w(); ok(!(await page.$('#rulesRow,#rulesHome')),'اللاعب لا يرى الإعدادات'); await ev(()=>rulesOpen()); await w(200); ok(!(await page.$('#ov.show')),'ولا تُفتح له من الكود');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
