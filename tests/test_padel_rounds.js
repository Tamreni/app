// «جولات البادل»: التوزيع والنتائج والترتيب والإحصائيات والأرشيف (وضع بدون إنترنت)
const { chromium } = require('playwright');
const SP=process.argv[2], TH=process.argv[3]||'light';
(async()=>{
  const b=await chromium.launch(), c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ar',colorScheme:TH}), p=await c.newPage(), errs=[];
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load/.test(m.text()))errs.push(m.text());});
  await p.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>r.abort());
  const ok=(x,m)=>{ if(!x){console.log('❌ FAIL: '+m);process.exitCode=1;} else console.log('✓ '+m); };
  const W=n=>p.waitForTimeout(n||200), shot=async(n,full)=>{await W(700);await p.screenshot({path:`${SP}/rounds-${n}-${TH}.png`,fullPage:!!full});};
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({saff_sp_open:'*',saff_sp_sport:'padel',saff_sp_tour:'1',saff_sp_coach_local:'1',saff_sp_crowdintro:'1',saff_sp_news:'["padel1"]'}))if(!localStorage.getItem(k))localStorage.setItem(k,v);});
  await p.goto('http://127.0.0.1:8765/sports-all.html?local'); await p.waitForSelector('#pg-home.active');
  await p.evaluate(()=>{const m={};['سالم الدوسري','فهد المولد','خالد الغنام','نواف العابد','تركي','ماجد','بندر','عمر','سعد'].forEach((n,i)=>{m['players/p'+i]={name:n,age:25,pos:i%2?'LF':'RT',pos2:'',foot:'R',attrs:{pac:55+i*4,sho:65,pas:70,dri:60,def:62,phy:66},created:1+i};});putMany(m);});
  await p.click('[data-t=session]'); await p.click('text=تمرين جديد'); await p.waitForSelector('#ns_pdf'); await W(400);
  ok(!(await p.isVisible('#ns_a'))&&!(await p.isVisible('#ns_size')),'نموذج التمرين: الجولات افتراضية، وبدون أسماء فرق وألوان'); await shot('new');
  await p.click('#ns_pdf [data-v=m]'); ok(await p.isVisible('#ns_a'),'«مباراة واحدة» تُظهر الفريقين'); await p.click('#ns_pdf [data-v=r]');
  await p.click('#ns_save'); await W(600); ok((await p.inputValue('#invOut')).includes('🎾'),'رسالة الدعوة برمز البادل'); await p.click('#ov .m-x'); await W(400);
  ok(await p.isDisabled('#pdNext'),'لا توزيع بأقل من 4 لاعبين');
  await p.click('#attAll'); await W(); ok(await p.evaluate(()=>attendees(openSession()).length===9),'القائمة تقبل 9 لاعبين'); await shot('start',true);
  const T=await p.textContent('#pg-session'); ok(!/التشكيلة|دقّ|الشوط|هدف|كورة/.test(T),'صفحة التمرين بدون تشكيلة ولا كلمات كرة القدم '+(T.match(/التشكيلة|دقّ|الشوط|هدف|كورة/)||''));
  // 9 لاعبين، ملعبان: 8 يلعبون وواحد يرتاح بالتناوب
  const play=[];
  for(let r=1;r<=9;r++){
    await p.click('#pdNext'); await W(120);
    const R=await p.evaluate(r=>{const s=openSession();return {last:pdLast(s),m:pdM(s).filter(x=>x.r===r),rest:pdRest(s,r)};},r);
    play.push(R); if(r===1){ ok(R.m.length===2&&new Set(R.m.flatMap(x=>[...x.a,...x.b])).size===8&&R.rest.length===1,'الجولة 1: ملعبان، 8 لاعبين مختلفين، وواحد يرتاح'); await shot('round1',true); }
    await p.evaluate(({r})=>{const s=openSession(),m={};pdM(s).filter(x=>x.r===r).forEach(x=>{m['sessions/'+s.id+'/vb/m/'+x.k+'/x']=(r+x.c)%2?6:3;m['sessions/'+s.id+'/vb/m/'+x.k+'/y']=(r+x.c)%2?2:6;});putSync(s,m);},{r});
  }
  const rests={},pairs={}; play.forEach(R=>{R.rest.forEach(i=>rests[i]=(rests[i]||0)+1);R.m.forEach(x=>[x.a,x.b].forEach(q=>{const k=[...q].sort().join();pairs[k]=(pairs[k]||0)+1;}));});
  ok(Object.keys(rests).length===9,'9 جولات: كل لاعب ارتاح مرة واحدة بالضبط'); ok(Math.max(...Object.values(pairs))<=2&&Object.values(pairs).filter(v=>v>1).length<=5,'تكرار الشركاء نادر ('+Object.values(pairs).filter(v=>v>1).length+' من 18)');
  // 4 لاعبين: 3 جولات بكل الشركاء
  ok(await p.evaluate(()=>{for(let z=0;z<20;z++){const s=clone(openSession()),seen={};s.vb={f:'r'};s.att={p0:true,p1:true,p2:true,p3:true};for(let r=1;r<=3;r++){const L=pdDraw(s);s.vb.m=s.vb.m||{};s.vb.m['r'+r+'c1']=L[0];[[L[0].a1,L[0].a2],[L[0].b1,L[0].b2]].forEach(q=>seen[q.sort().join()]=1);}if(Object.keys(seen).length!==6)return false;}return true;}),'4 لاعبين: كل لاعب يلعب مع الثلاثة الآخرين في 3 جولات');
  // إدخال نتيجة من الواجهة
  await p.click('#pdNext'); await W(); await p.click('#pdCur + .card .pd-m'); await p.waitForSelector('#pdSave'); await W(400); await shot('score');
  await p.click('#pd_x [data-v="6"]'); await p.click('#pd_y [data-v="4"]'); await p.click('#pdSave'); await W(400);
  ok(await p.evaluate(()=>{const x=pdM(openSession()).filter(q=>q.r===10)[0];return x.on&&x.x===6&&x.y===4;}),'تسجيل 6 – 4 من النافذة');
  await p.click('#pdCur + .card .pd-m >> nth=1'); await p.waitForSelector('#pdSave');
  const sw=await p.evaluate(()=>{const s=openSession(),M=pdM(s).filter(q=>q.r===10),a=M[1].a[0],t=M[0].b[1];pdSwap('a1',t);const N=pdM(openSession()).filter(q=>q.r===10);return N[1].a[0]===t&&N[0].b[1]===a&&new Set(N.flatMap(x=>[...x.a,...x.b])).size===8;}); ok(sw,'تبديل لاعب مع لاعب في ملعب آخر');
  ok(await p.evaluate(()=>{const s=openSession(),r=pdRest(s,10)[0],o=pdM(s).filter(q=>q.r===10)[1].a[1];pdSwap('a2',r);const z=pdRest(openSession(),10);return z.length===1&&z[0]===o;}),'إدخال اللاعب المرتاح مكان لاعب');
  await p.evaluate(()=>closeModal()); await W(400);
  const tb=await p.evaluate(()=>{const s=openSession(),T=pdTable(s);return {n:T.reduce((a,x)=>a+x.n,0),d:T.reduce((a,x)=>a+x.f-x.g,0),s:T.every((x,i)=>!i||T[i-1].w>=x.w),m:pdPlayed(s).length};}); ok(tb.n===tb.m*4&&tb.d===0&&tb.s,'الترتيب صحيح ('+tb.m+' مباراة)');
  await shot('live',true);
  // الرئيسية للاعب
  await p.evaluate(()=>{const s=openSession(),x=pdM(s).filter(q=>q.r===10&&!q.on)[0];window.__me=x.a[0];window.__my=myId;myId=()=>window.__me;isCoach=false;go('home');}); await W(400);
  ok((await p.textContent('#pdHome')).includes('مباراتك الآن'),'رئيسية اللاعب: مباراتك الآن'); await shot('player-home');
  await p.click('#pdHome'); await W(500); ok(await p.isVisible('#pdLive')&&!(await p.$('#ov .pd-m.tap')),'اللاعب يرى الجولة والترتيب ولا يعدّل'); await shot('player-detail');
  await p.evaluate(()=>{closeModal();isCoach=true;myId=window.__my;go('session');}); await W(400);
  // إنهاء، صورة، إحصائيات، أرشيف
  await p.click('#pdEnd'); await W(300); await p.click('#cfYes'); await W(400); ok(await p.isVisible('#undoEnd')&&!(await p.$('#pdNext')),'إنهاء الجولات');
  await p.evaluate(()=>openShare()); await W(300); const sh=await p.textContent('#ov.show'); ok(sh.includes('النتائج والترتيب')&&!sh.includes('التشكيلة'),'المشاركة: النتائج والترتيب بدل التشكيلة');
  await p.click('#sh-post'); await p.waitForSelector('#posterImg',{timeout:15000}); require('fs').writeFileSync(`${SP}/rounds-poster-${TH}.png`,Buffer.from((await p.getAttribute('#posterImg','src')).split(',')[1],'base64')); ok(true,'صورة النتائج تُرسم'); await p.evaluate(()=>closeModal());
  ok(await p.evaluate(()=>{const s=openSession(),st=computeStats(),T=pdTable(s);return T.every(x=>st[x.id].w===x.w&&st[x.id].l===x.l&&st[x.id].apps===1);}),'الإحصائيات: كل مباراة فوز أو خسارة');
  ok(await p.evaluate(()=>{const s=openSession(),T=pdTable(s),e=T.map(x=>pdElo(s,x.id));return e.every(isFinite)&&e[0]>e[e.length-1];}),'النتائج تؤثر على الطاقات');
  await p.evaluate(()=>finishSession()); await W(300); await p.click('#cfYes'); await W(1200); ok(await p.evaluate(()=>doneSessions().length===1),'حُفظ في الأرشيف'); await shot('archive-detail'); await p.evaluate(()=>closeModal()); await W(400);
  ok((await p.textContent('#pg-archive')).includes('10 جولات'),'الأرشيف: عدد الجولات والأول'); await shot('archive');
  await p.evaluate(()=>openCompare('p0','p1')); await W(300); ok(await p.isVisible('#cmpH2H'),'المقارنة: وجهاً لوجه من الجولات'); await p.evaluate(()=>closeModal());
  await p.click('[data-t=home]'); await W(); await p.click('[data-t=stats]'); await W(); ok(!/كرة القدم|هدف|الأهداف/.test(await p.textContent('#pg-stats')),'الإحصائيات بدون كرة قدم');
  // تمرين ثانٍ بـ24 نقطة: يتذكر الملاعب والنتيجة، والباقي يُحسب للخصم
  await p.evaluate(()=>{openNewSession();document.getElementById('ns_date').value='2027-01-05';saveSessionSettings();}); await W(600); await p.evaluate(()=>{closeModal();go('session');attAll(true);}); await W(300);
  await p.click('#pdGm [data-v="24"]'); await p.click('#pdNext'); await W(); await p.click('.pd-m.tap'); await p.waitForSelector('#pdSave'); await p.click('#pd_x [data-v="14"]'); ok(await p.evaluate(()=>PDE.y===10),'24 نقطة: 14 تعني 10 للخصم'); await W(300); await shot('points'); await p.click('#pdSave'); await W(300);
  await p.click('#pdF [data-v=m]'); await W(300); ok(await p.isVisible('#vbPlusA'),'التحويل إلى مباراة واحدة'); await p.click('#pdF [data-v=r]'); await W(300); ok(await p.evaluate(()=>pdPlayed(openSession()).length===1),'الرجوع إلى الجولات والنتائج محفوظة');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'لا تمدد بالعرض');
  ok(!errs.length,'بدون أخطاء '+errs.slice(0,3).join(' | ')); await b.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
