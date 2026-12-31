// «دليل الإدارة» في «تمريني»: لمجلس الإدارة فقط، من الإعلان والرئيسية وقائمة المجموعة وقائمة المشاركة
const { chromium } = require('playwright'), fs=require('fs');
const THEME=process.argv[2]||'light', W=__dirname+'/.work', URL='http://127.0.0.1:8765/sports.html';
(async()=>{
  const browser=await chromium.launch(); fs.mkdirSync(W,{recursive:true}); const mock=fs.readFileSync(__dirname+'/fbmock.js','utf8');
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); }, errors=[];
  const open=async(coach,news)=>{ const p=await (await browser.newContext({viewport:{width:390,height:844},locale:'ar',colorScheme:THEME,deviceScaleFactor:2})).newPage(); p.setDefaultTimeout(8000); p.on('pageerror',e=>errors.push(e.message));
    await p.route(/^https:/,r=>{const u=r.request().url(); return u.includes('firebase-app-compat')?r.fulfill({status:200,contentType:'application/javascript',body:mock}):u.includes('firebasejs')?r.fulfill({status:200,contentType:'application/javascript',body:''}):r.abort();});
    await p.addInitScript(([coach,news])=>{ if(sessionStorage.getItem('__i'))return; sessionStorage.setItem('__i','1'); sessionStorage.setItem('__fb',JSON.stringify({tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}},tm:{g1:{football:{players:{p1:{name:'سالم',pos:'CM',age:25,attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25}}}}}}}));
      const s=(k,v)=>localStorage.setItem('saff_sp_'+k,v); s('open','*');s('tour','1');s('crowdintro','1');s('group','g1');s('news',news); if(coach)s('coach_g1','1'); },[coach,news]);
    await p.addInitScript(()=>{window.__PERSIST=true;}); await p.goto(URL+'?g=g1'); await p.waitForSelector('#pg-home.active',{timeout:8000}); await p.waitForTimeout(900); return p; };
  const fit=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  // اللاعب
  const a=await open(false,'["totm2","sim1","vid2","rules1","week1","mgr1","staff2","tour2","cap1"]');
  ok(await a.evaluate(()=>!isCoach&&!newsPending().length&&!document.getElementById('newsBox')),'اللاعب لا يصله إعلان الدليل');
  ok(!(await a.$('#guideHome')),'ولا بطاقة في الرئيسية'); await a.evaluate(()=>{closeModal();}); await a.waitForTimeout(500); await a.evaluate(()=>sportMenu()); ok(!(await a.$('#guideRow')),'ولا في قائمة المجموعة');
  await a.evaluate(()=>guideOpen()); ok(!(await a.$('#guideTitle')),'ولا تفتح له الصفحة');
  // الإدارة
  const b=await open(true,'["totm2","sim1","vid2","rules1","week1","mgr1","staff2","tour2","cap1"]'); await b.waitForSelector('#newsBox'); ok(await b.evaluate(()=>isCoach)&&(await b.textContent('#ov')).includes('دليل الإدارة'),'الإدارة يصلها إعلان الدليل'); await b.screenshot({path:`${W}/guide-news-${THEME}.png`});
  await b.click('#newsLater'); await b.waitForTimeout(600); ok(await b.isVisible('#guideHome'),'بطاقة «دليل الإدارة» في الرئيسية'); await b.screenshot({path:`${W}/guide-home-${THEME}.png`});
  await b.click('#guideHome'); await b.waitForSelector('#guideTitle'); ok((await b.$$('.gd-row')).length===8,'جدول المواعيد فيه 8 صفوف'); ok(await fit(b),'الصفحة بعرض الشاشة'); await b.waitForTimeout(500); await b.screenshot({path:`${W}/guide-1-${THEME}.png`});
  const v=await b.evaluate(async()=>{ const r=await fetch(document.getElementById('guideVideo').src), q=await fetch('tamrini-guide.jpg'); return [r.status,(await r.blob()).size,q.status]; }); ok(v[0]===200&&v[1]>3e6&&v[2]===200,'المقطع وصورته موجودان ('+v+')');
  await b.evaluate(()=>{ window._c=[]; Object.defineProperty(navigator,'share',{configurable:true,value:d=>{_c.push(d.files[0].name);return Promise.resolve();}}); Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true}); });
  await b.click('#guideShare'); await b.waitForFunction(()=>SHARE_READY.guide); await b.click('#guideShare'); ok((await b.evaluate(()=>_c.join()))==='tamrini-guide.mp4','زر الإرسال يشارك المقطع');
  await b.evaluate(()=>{document.getElementById('grpOv').scrollTop=9999;}); await b.waitForTimeout(3000); await b.screenshot({path:`${W}/guide-2-${THEME}.png`});
  await b.click('#guideBack'); ok(!(await b.$('#grpOv'))&&!(await b.$('#guideHome')),'رجوع يغلقها، والبطاقة تختفي بعد أول مشاهدة');
  await b.click('#grpName'); await b.waitForSelector('#guideRow'); await b.waitForTimeout(600); await b.screenshot({path:`${W}/guide-menu-${THEME}.png`}); await b.click('#guideRow'); ok(await b.isVisible('#guideTitle'),'تفتح من قائمة المجموعة'); await b.click('#guideBack'); await b.waitForTimeout(600);
  await b.evaluate(()=>{ putMany({'sessions/s1':{num:1,date:'2026-12-10',time:'20:00',size:5,status:'done',finished:Date.now()-9e8,created:1,att:{p1:true},teams:{A:{name:'أ',subs:{p1:1}},B:{name:'ب'}},goals:{},ratings:{p1:8}}}); }); await b.waitForFunction(()=>S.sessions.s1); await b.waitForTimeout(300); await b.evaluate(()=>openShare('s1'));
  await b.waitForSelector('#guideLink'); await b.waitForTimeout(600); await b.screenshot({path:`${W}/guide-share-${THEME}.png`}); await b.click('#guideLink'); ok(await b.isVisible('#guideTitle'),'وتفتح من قائمة المشاركة');
  await b.reload(); await b.waitForSelector('#pg-home.active'); await b.waitForTimeout(900); ok(!(await b.$('#newsBox'))&&!(await b.$('#guideHome')),'الإعلان والبطاقة لا يتكرران');
  ok(await b.evaluate(()=>/\?v=/.test(document.querySelector('.logo').getAttribute('src'))&&[...document.querySelectorAll('link[rel=icon],link[rel=apple-touch-icon],link[rel=manifest]')].every(e=>/\?v=/.test(e.href))),'الشعار في الترويسة والتبويب وأيقونة الجوال برقم نسخة'); ok(!errors.length,'بدون أخطاء '+errors.join(' | ')); await browser.close();
})().catch(e=>{console.log('❌ CRASH '+e.message);process.exit(1);});
