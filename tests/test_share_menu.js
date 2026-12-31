// قائمة المشاركة بعد التمرين: بدون صورة «ملخص التمرين» (بطلب المستخدم)، وباقي الصور تشتغل
const { chromium } = require('playwright');
const APP=process.argv[2]||'training', THEME=process.argv[3]||'light', PFX={training:'saff_tr_',elite:'saff_el_',sports:'saff_sp_'}[APP], W=__dirname+'/.work';
(async()=>{
  const browser=await chromium.launch(); require('fs').mkdirSync(W,{recursive:true});
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const page=await (await browser.newContext({viewport:{width:390,height:844},locale:'ar',colorScheme:THEME})).newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,r=>r.abort());
  await page.addInitScript(p=>{ ['tour','crowdintro'].forEach(k=>localStorage.setItem(p+k,'1')); localStorage.setItem(p+'news','["totm2","sim1","guide1","vid2","rules1","week1","mgr1","staff2","tour2","cap1"]'); localStorage.setItem(p+(p==='saff_sp_'?'coach_local':'coach'),'1'); },PFX);
  await page.goto(`http://127.0.0.1:8765/${APP}.html?local`); await page.waitForSelector('#pg-home.active');
  await page.evaluate(()=>{ isCoach=true; const m={}; ['سالم','فهد','ناصر','علي'].forEach((n,i)=>{m['players/p'+i]={name:n,pos:'CM',age:25,attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25}};});
    m['sessions/s1']={num:1,date:'2026-12-10',time:'20:00',size:5,status:'done',finished:Date.now()-9e8,created:1,att:{p0:true,p1:true,p2:true,p3:true},teams:{A:{name:'أ',subs:{p0:1,p1:2}},B:{name:'ب',subs:{p2:1,p3:2}}},goals:{g:{t:'A',s:'p0',ts:1}},ratings:{p0:9,p1:7,p2:6,p3:7}}; putMany(m); });
  await page.evaluate(()=>openSessionDetail('s1')); await page.waitForSelector('#shareSess');
  ok(!(await page.textContent('#ov')).includes('ملخص')&&(await page.textContent('#shareSess')).includes('صور التمرين'),'زر المشاركة اسمه «مشاركة صور التمرين»');
  await page.click('#shareSess'); await page.waitForSelector('#sh-post'); await page.waitForTimeout(500);
  ok(!(await page.$('#sh-sum'))&&!(await page.textContent('#ov')).includes('ملخص'),'ما فيه «ملخص التمرين» في القائمة');
  ok((await page.$$('.shareopt')).length>=4&&!!(await page.$('#sh-mvp'))&&!!(await page.$('#sh-rates'))&&!!(await page.$('#sh-lineup')),'باقي الخيارات موجودة');
  await page.screenshot({path:`${W}/share-${APP}-${THEME}.png`});
  for(const id of ['sh-post','sh-mvp','sh-rates']){ await page.evaluate(()=>openShare('s1')); await page.click('#'+id); await page.waitForSelector('#posterImg'); await page.waitForTimeout(300); ok(await page.evaluate(()=>document.getElementById('posterImg').naturalWidth>=2160),'الصورة تطلع: '+id); }
  ok(!errors.length,'بدون أخطاء '+errors.join(' | ')); await browser.close();
})().catch(e=>{console.log('❌ CRASH '+e.message);process.exit(1);});
