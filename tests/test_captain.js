// كابتن كل فريق: الاختيار والتبديل والإلغاء، وبقاؤه بعد التوزيع، والشارة في الملعب والصور، وما يراه اللاعب
// الاستخدام: node tests/test_captain.js <training|elite|sports> [light|dark]
const { chromium } = require('playwright');
const APP=process.argv[2]||'training', THEME=process.argv[3]||'light', fs=require('fs'), W=__dirname+'/.work';
const PFX={elite:'saff_el_',sports:'saff_sp_'}[APP]||'saff_tr_', SFX=APP==='sports'?'_local':'';
(async()=>{
  fs.mkdirSync(W,{recursive:true}); const browser=await chromium.launch();
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const page=await (await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ar',timezoneId:'Asia/Riyadh',colorScheme:THEME})).newPage();
  page.setDefaultTimeout(6000); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>r.abort());
  await page.addInitScript(([p,x])=>{ if(sessionStorage.i)return; sessionStorage.i=1; ['tour','crowdintro','guide','rules'].forEach(k=>localStorage.setItem(p+k,'1')); localStorage.setItem(p+'news',JSON.stringify(['totm2','sim1','guide1','vid2','rules1','week1','mgr1','staff2','tour2'])); localStorage.setItem(p+'coach'+x,'1'); },[PFX,SFX]);
  const ev=(f,a)=>page.evaluate(f,a), w=ms=>page.waitForTimeout(ms||350), shot=async n=>{await w(1200); await page.screenshot({path:`${W}/cap-${APP}-${n}-${THEME}.png`});};
  await page.goto(`http://127.0.0.1:8765/${APP}.html?local`); await page.waitForSelector('#pg-home.active');
  // 16 لاعبًا وتمرين غدًا بلا توزيع
  const seed=()=>ev(()=>{ const P={}, att={}; 'سالم فهد ناصر علي خالد ماجد تركي سعد بدر ياسر عمر حمد راشد مشعل وليد عبدالرحمن'.split(' ').forEach((n,i)=>{const id='p'+i; P[id]={name:n+(i===15?' بن عبدالعزيز المنصور':' العلي'),age:25,foot:'R',pos:i<2?'GK':['CB','RB','LB','CM','RW','LW','ST'][i%7],attrs:{pac:60+i,sho:85-i,pas:60+i*2,dri:70,def:55+i,phy:70,gk:i<2?80:25},created:1}; att[id]=true;});
    put('players',P); put('sessions',{s1:{num:9,date:fmtD(new Date(Date.now()+864e5)),time:'20:00',size:7,formation:Object.keys(FORMS[7])[0],status:'open',created:1,att,goals:{},ratings:{},teams:{A:{name:'الأخضر',slots:{}},B:{name:'الأبيض',slots:{}}}}}); });
  await seed(); await w(900);
  if(await page.$('#ov.show')){ ok((await page.textContent('#ov.show')).includes('كابتن'),'إعلان «جديد» يظهر'); await shot('news'); await ev(()=>{newsSeenAll();closeModal();}); await w(); } else { ok(await ev(()=>newsPending().some(n=>n.id==='cap1')),'إعلان «جديد» في الانتظار'); await ev(()=>{newsSeenAll();}); }
  const cap=()=>ev(()=>{const s=openSession();return {a:capOf(s,'A'),b:capOf(s,'B'),ra:s.teams.A.cap||null,rb:s.teams.B.cap||null,A:teamPlayers(s,'A'),B:teamPlayers(s,'B')};});
  ok(!(await page.$('#capHome')),'قبل التوزيع لا بطاقة في الرئيسية');
  await ev(()=>{foldSet([]);go('session');openCap('A');}); ok((await page.textContent('#toast')).includes('وزّع الفريقين')&&!(await page.$('#ov.show')),'قبل التوزيع: تنبيه بدل قائمة فارغة');
  await ev(()=>autoBalance()); await w(); await ev(()=>go('home')); await w();
  ok((await page.textContent('#capHome')).includes('كابتن كل فريق'),'بعد التوزيع: بطاقة تذكير لمجلس الإدارة'); await ev(()=>document.getElementById('capHome').scrollIntoView({block:'center'})); await shot('home'); await page.click('#capHome'); await w(600);
  ok(await ev(()=>{const r=document.getElementById('caps').getBoundingClientRect();return curTab==='session'&&r.height>40&&r.top>=0&&r.bottom<=innerHeight;}),'البطاقة تفتح قسم التشكيلة عند الكابتن');
  let c=await cap(); await page.click('#capA'); await w();
  ok((await page.$$eval('.capopt',e=>e.map(x=>x.dataset.id).sort().join()))===c.A.slice().sort().join(),'القائمة لاعبو الفريق وحدهم'); ok(await ev(()=>!!document.querySelector('#modal input')),'وفيها بحث'); await shot('pick');
  const last=(l,n)=>l.includes(n)?n:l[2], x=last(c.A,'p15'), y=last(c.B,'p15');
  await page.click(`.capopt[data-id="${x}"]`); await w(); await page.click('#capB'); await w(); await page.click(`.capopt[data-id="${y}"]`); await w(); c=await cap();
  ok(c.a===x&&c.b===y,'حُفظ كابتن لكل فريق'); ok((await page.$$eval('.pitch .capb',e=>e.map(b=>b.closest('.tok').dataset.pid).sort().join()))===[x,y].sort().join(),'الشارة على اللاعبين الصحيحين في الملعب');
  await ev(()=>document.getElementById('caps').scrollIntoView({block:'start'})); await ev(()=>scrollBy(0,-110)); await shot('pitch');
  ok(await ev(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.capc')].every(e=>e.scrollWidth<=e.clientWidth+1)&&document.getElementById('capA').getBoundingClientRect().left>=document.getElementById('capB').getBoundingClientRect().right),'الخانتان داخل العرض بلا تراكب');
  await page.setViewportSize({width:320,height:700}); await w(200); ok(await ev(()=>document.documentElement.scrollWidth<=innerWidth+1),'وعلى شاشة 320'); await page.setViewportSize({width:390,height:844});
  // التوزيع من جديد: الكابتنان في فريقين دائمًا
  for(const k of ['str','pos','mix']){ await ev(k=>autoBalance(k),k); await w(150); c=await cap(); ok([c.a,c.b].sort().join()===[x,y].sort().join()&&c.A.includes(c.a)&&c.B.includes(c.b),'بعد التوزيع ('+k+') لكل فريق كابتنه'); }
  // لاعبان من الأضعف والأقوى كانا في فريق واحد
  ok(await ev(()=>{ const s=clone(openSession()), ids=attendees(s); let good=0,n=0; for(let i=0;i<ids.length;i+=3)for(let j=i+1;j<ids.length;j+=4){ s.teams.A={...s.teams.A,slots:{s0:ids[i]},subs:{},cap:ids[i]}; s.teams.B={...s.teams.B,slots:{s0:ids[j]},subs:{},cap:ids[j]}; const r=balanceSolve(s,'mix'), T=Object.values(r.slotsA).concat(Object.keys(r.subA||{})); n++; if(T.includes(ids[i])!==T.includes(ids[j]))good++; } return n>8&&good===n; }),'أي كابتنين يفصلهما التوزيع في فريقين');
  // نقل يدوي: كابتن بلا بديل في الفريق الآخر
  c=await cap(); await ev(()=>setCap('B','')); await w(); c=await cap(); ok(c.a&&!c.b&&!c.rb,'إلغاء كابتن فريق لا يمس الآخر');
  await page.click('#capA'); await w(); ok(!!(await page.$('#capNone')),'زر «إلغاء الكابتن»'); await page.click('#capNone'); await w(); c=await cap(); ok(!c.a&&!c.b&&!(await page.$('.pitch .capb')),'الإلغاء يزيل الشارة');
  await ev(id=>setCap('A',id),c.A[1]); await w(100); await ev(([a,b])=>{const s=openSession(),m={},A=teamOf(s,a),B=teamOf(s,b);m[lineupPath(s,a)]=A.sub?null:b;m[lineupPath(s,b)]=B.sub?null:a;putMany(m);},[c.A[1],c.B.find(i=>i!=='p0'&&i!=='p1')]); await w(100);
  let d=await cap(); ok(d.b===c.A[1]&&!d.a,'إذا نُقل الكابتن إلى الفريق الآخر تتبعه الشارة'); await ev(id=>setCap('B',id),d.B.find(i=>i!==d.b)); await w(100); d=await cap(); ok(d.b&&d.b!==c.A[1]&&!d.ra,'واختيار غيره يستبدله بلا بقايا');
  // البديل كابتن، واللاعب المحذوف من التشكيلة
  await ev(()=>{const s=openSession(),q=subsOf(s,'A')[0];setCap('A',q);}); await w(); ok(await ev(()=>!!document.querySelector('.subtok.A .capb')),'البديل يمكن أن يكون كابتنًا وتظهر شارته');
  // إعدادات التمرين تحفظ الكابتن
  const b4=await cap(); await ev(()=>openNewSession('s1')); await w(); await page.fill('#ns_title','كلاسيكو'); await page.click('#ns_save'); await w(); d=await cap(); ok(d.a===b4.a&&d.b===b4.b,'تعديل إعدادات التمرين لا يمسح الكابتن');
  // الصور
  const L2=await ev(()=>{const o=drawCap,n=[];drawCap=function(c,x,y,r){n.push([x,y,r]);o(c,x,y,r);};const s=openSession(),q=s.teams.A.slots;setCap('A',Object.values(q)[3]);const u=drawLineup2(openSession(),{});const k=n.length;let p='';try{p=drawPoster('list',openSession(),null,{});}catch(e){p='ERR '+e.message;}drawCap=o;return {u,k,p:typeof p==='string'?p:p&&p.toDataURL?p.toDataURL():'',t:n.length};});
  ok(L2.k===2,'صورة التشكيلة فيها شارتان ('+L2.k+')'); ok((L2.t-L2.k)>0&&(L2.t-L2.k)%2===0&&/^data:image/.test(L2.p),'صورة القائمة فيها شارتان (تُرسم مرتين: قياس ثم رسم)'); [['lineup',L2.u],['list',L2.p]].forEach(([n,u])=>{if(/^data:image/.test(u))fs.writeFileSync(`${W}/cap-${APP}-img-${n}.png`,Buffer.from(u.split(',')[1],'base64'));});
  // اللاعب: يرى ولا يغيّر
  d=await cap(); await ev(([p,x,id])=>{localStorage.removeItem(p+'coach'+x);isCoach=false;window.__me=id;myId=()=>window.__me;go('home');},[PFX,SFX,d.a]); await w();
  ok((await page.textContent('#capHome')).includes('أنت كابتن الأخضر'),'الكابتن تظهر له بطاقة في الرئيسية'); await ev(()=>document.getElementById('capHome').scrollIntoView({block:'center'})); await shot('mine'); await page.click('#capHome'); await w(500);
  ok(await ev(()=>document.querySelectorAll('#ov.show .caps .capc').length===2&&document.querySelectorAll('#ov.show .pitch .capb').length===2),'اللاعب يرى الكابتنين والشارة'); await ev(()=>document.querySelector('#ov.show .caps').scrollIntoView({block:'start'})); await shot('player');
  await ev(()=>{closeModal();openCap('A');}); await w(); ok(!(await page.$('#ov.show')),'ولا يفتح قائمة الاختيار'); await ev(()=>setCap('A','')); ok((await cap()).a===d.a,'ولا يغيّر الكابتن');
  await ev(()=>{window.__me='zz';render();}); ok(!(await page.$('#capHome')),'وغير الكابتن لا تظهر له البطاقة'); ok(await ev(()=>tourSteps().some(x=>x.t==='كابتن الفريق')),'بطاقة في الجولة');
  // تمرين قديم بلا كابتن
  await ev(()=>{isCoach=true;put('sessions/s1/teams/A/cap',null);put('sessions/s1/teams/B/cap',null);isCoach=false;openSessionDetail('s1');}); await w(); ok(!(await page.$('#ov.show .caps'))&&!!(await page.$('#ov.show .pitch')),'تمرين بلا كابتن يظهر للاعب كما كان');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | ')); await browser.close();
})().catch(e=>{console.log('CRASH '+e.message);process.exit(1);});
