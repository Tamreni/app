// الجولة في المزايا: عبارة الترحيب، وكل بطاقة داخل الشاشة ولا تغطي العنصر الذي تؤشّر عليه
const { chromium } = require('playwright'), fs=require('fs');
const APP=process.argv[2]||'training', THEME=process.argv[3]||'light', PFX={training:'saff_tr_',elite:'saff_el_',sports:'saff_sp_'}[APP], W=__dirname+'/.work';
(async()=>{
  const browser=await chromium.launch(); fs.mkdirSync(W,{recursive:true}); const errors=[];
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  for(const [vw,vh,full] of [[390,844,true],[390,664,true],[360,600,false]]){
    const page=await (await browser.newContext({viewport:{width:vw,height:vh},locale:'ar',colorScheme:THEME,hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load/.test(m.text()))errors.push(m.text());});
    await page.route(/^https:/,r=>r.abort()); const tag=`${vw}×${vh}`;
    await page.goto(`http://127.0.0.1:8765/${APP}.html?local`); await page.waitForSelector('#pg-home.active');
    await page.evaluate(full=>{ const m={}, z=x=>String(x).padStart(2,'0'), day=d=>d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());
      for(let i=0;i<14;i++)m['players/p'+i]={name:'لاعب رقم '+i,pos:i<2?'GK':['CB','CM','ST','LW','RB','LB','RW'][i%7],age:25,attrs:{pac:70+i,sho:70,pas:70,dri:70,def:70,phy:70,gk:i<2?75:25}};
      if(full){ const at={}; for(let i=0;i<14;i++)at['p'+i]=true; m['sessions/s1']={num:1,date:day(new Date(Date.now()+2*864e5)),time:'20:00',size:7,status:'open',created:1,att:at,checkin:{},teams:{A:{name:'أ',slots:{}},B:{name:'ب',slots:{}}},goals:{},ratings:{}};
        m['inj/p5']={type:'شد عضلي',from:day(new Date()),days:7,back:day(new Date(Date.now()+7*864e5)),at:1}; }
      isCoach=true; putMany(m); isCoach=false; if(typeof GROUP!=='undefined'&&full){GID='gx';GROUP.name='مخضرمي حواري جدة';} go('home'); openTour(true); },full);
    const n=await page.evaluate(()=>tourList.length), seen=[]; ok(n>=13,`${tag}: الجولة ${n} بطاقة`);
    for(let i=0;i<n;i++){
      await page.waitForTimeout(i<2?1250:1200);
      const r=await page.evaluate(()=>{ const x=tourList[tourI], b=document.getElementById('tour').getBoundingClientRect(), hole=document.getElementById('tourHole').getBoundingClientRect(), el=x.sel&&document.querySelector(x.sel), e=el&&el.getBoundingClientRect(), pt=hole.width>8;
        return {t:x.t,tab:curTab===(x.tab||'home'),in:b.top>=0&&b.bottom<=innerHeight+.5&&b.left>=0&&b.right<=innerWidth, clear:!pt||b.bottom<=hole.top+1||b.top>=hole.bottom-1, on:!pt||(Math.abs(hole.left+9-e.left)<14&&Math.abs(hole.top+9-e.top)<14), pt, has:!!el, over:[...document.querySelectorAll('#tour *')].some(k=>k.scrollWidth>k.clientWidth+2&&getComputedStyle(k).display!=='inline')}; });
      seen.push(r.t); ok(r.in&&r.clear&&r.on&&r.tab&&!r.over,`${tag} ${i+1}. ${r.t}${r.pt?' (يؤشّر)':''}${r.has&&!r.pt?' (العنصر موجود والمساحة لا تكفي)':''}`+(r.in&&r.clear&&r.on&&r.tab&&!r.over?'':' '+JSON.stringify(r)));
      if(vh!==600) await page.screenshot({path:`${W}/tour-${APP}-${THEME}-${vh}-${String(i+1).padStart(2,'0')}.png`});
      if(i===3){ await page.click('#tourBack'); ok(await page.evaluate(()=>tourI===2),`${tag}: زر السابق`); await page.click('#tourNext'); await page.waitForTimeout(1100); }
      await page.click('#tourNext');
    }
    ok(await page.evaluate(p=>curTab==='home'&&!document.querySelector('#tourOv.on')&&localStorage.getItem(p+'tour')==='1'&&!newsPending().length,PFX),`${tag}: تنتهي في الرئيسية ولا يعود إعلانها`);
    const want={training:'أهلًا بك في تمرين ساف',elite:'أهلًا بك في تمرين نخبة السبت',sports:full?'أهلًا بك في تمرين مخضرمي حواري جدة':'أهلًا بك في تمريني'}[APP]; ok(seen[0]===want,`${tag}: «${seen[0]}»`);
    ok(seen.includes('قارن بين لاعبين')&&seen.includes('توقّع طاقاتك'),`${tag}: فيها المقارنة وتوقّع الطاقات`);
    if(vh===664){ // من سبق له الاستخدام: إعلان مرة واحدة يفتح الجولة
      if(APP==='sports'){ ok(await page.evaluate(()=>{const o=GROUP.name; GROUP.name='تمرين الخميس'; const t=tourSteps()[0].t; GROUP.name=o; return t==='أهلًا بك في تمرين الخميس';}),'اسم يبدأ بكلمة «تمرين» لا تتكرر فيه');
        ok(await page.evaluate(()=>{S.settings=S.settings||{};S.settings.rules={vo:0}; const t=tourSteps().some(x=>x.sel==='#voteCard'); delete S.settings.rules; return !t;}),'التصويت متوقف: لا بطاقة له'); }
      await page.evaluate(p=>{ closeModal(); localStorage.setItem(p+'news',JSON.stringify(NEWS.map(n=>n.id).filter(i=>i!=='tour2'))); },PFX); await page.waitForTimeout(500);
      await page.evaluate(()=>openNews()); await page.waitForTimeout(500); ok((await page.textContent('#ov.show')).includes('جولة في المزايا'),'إعلان الجولة'); await page.screenshot({path:`${W}/tour-${APP}-${THEME}-news.png`});
      await page.click('#newsGo'); await page.waitForTimeout(700); ok(await page.evaluate(()=>!!document.querySelector('#tourOv.on #tour')&&!document.querySelector('#ov.show')&&!newsPending().length),'زر الإعلان يبدأ الجولة'); await page.click('#tourSkip'); ok(!(await page.$('#tourOv.on')),'زر التخطّي'); }
    await page.close();
  }
  ok(!errors.length,'بلا أخطاء في الصفحة '+errors.slice(0,3).join(' | ')); await browser.close();
})().catch(e=>{console.log('CRASH '+e.message);process.exit(1);});
