// صور اللاعبين الناقصة: 3 معًا فقط، والظاهر في الصفحة أولًا، ورسمات قليلة، والفشل والتغيير أثناء التنزيل (قاعدة وهمية)
const { chromium } = require('playwright');
const fs=require('fs');
const APP=process.argv[2]||'training', SP=APP==='sports', PFX=SP?'saff_sp_':APP==='elite'?'saff_el_':'saff_tr_', ROOT=SP?'tm/g1/football':APP==='elite'?'training_elite':'training';
(async()=>{
  const browser=await chromium.launch();
  const page=await (await browser.newContext({viewport:{width:390,height:844},locale:'ar'})).newPage(); const errors=[];
  page.on('pageerror',e=>errors.push('PAGEERR '+e.message));
  const mock=fs.readFileSync(__dirname+'/fbmock.js','utf8');
  await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>{const u=r.request().url();
    if(u.includes('firebase-app-compat'))return r.fulfill({status:200,contentType:'application/javascript',body:mock+`
      ;(function(){ var d=firebase.database; window.__q=[]; window.__log=[]; window.__max=0; // الصور ما تصل إلا بأمر الاختبار
        firebase.database=function(){ var o=d(); return {ref:function(p){ var r=o.ref(p), m=/photos\\/([^\\/_]+)$/.exec(p||''); if(m)r.once=function(){ return new Promise(function(y,n){ __log.push(m[1]); __q.push({id:m[1],y:function(v){y({val:function(){return v;}});},n:n}); __max=Math.max(__max,__q.length); }); }; return r; }}; }; })();`});
    if(u.includes('firebasejs'))return r.fulfill({status:200,contentType:'application/javascript',body:''});
    return r.abort();});
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  await page.addInitScript(([p,root])=>{ try{localStorage.setItem(p+'open','*');localStorage.setItem(p+'tour','1');localStorage.setItem(p+'me_skip','1');localStorage.setItem(p+'me_skip_g1','1');localStorage.setItem(p+'news',JSON.stringify(['totm2','sim1','guide1','vid2','rules1','week1','mgr1','staff2','tour2','padel1']));}catch(e){}
    var P={}; for(var i=0;i<30;i++)P['p'+(100+i)]={name:'لاعب '+(100+i),pos:'CM',age:25,pv:1000+i,attrs:{pac:60+i,sho:60+i,pas:60+i,dri:60+i,def:60+i,phy:60+i,gk:25}};
    var t=window.__SEED={tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}}}, o=t; root.split('/').forEach(function(k){o=o[k]=o[k]||{};}); o.players=P; },[PFX,ROOT]);
  await page.clock.install();
  await page.goto(`http://127.0.0.1:8765/${APP}.html?tab=players${SP?'&g=g1':''}`);
  const run=ms=>page.clock.runFor(ms), until=async f=>{for(let i=0;i<100&&!(await page.evaluate(f));i++)await run(50);};
  await until(()=>ready&&__q.length>0);
  await page.evaluate(()=>{ window.__r=0; var f=render; render=function(){__r++;return f.apply(this,arguments);}; window.U=function(s){return 'data:image/png;base64,'+btoa(s);}; window.give=function(v){var x=__q.shift(); x.y(v===undefined?U(x.id):v); return x.id;};
    window.imgs=function(){return document.querySelectorAll('#pg-players img').length;}; });
  const first=await page.evaluate(()=>({q:__q.map(x=>x.id),top:playersArr().map(p=>p.id),grid:[...document.querySelectorAll('#pGrid [onclick*="openPlayer("]')].map(e=>/'(.*?)'/.exec(e.getAttribute('onclick'))[1])}));
  ok(first.q.length===3,'تبدأ 3 صور معًا فقط من 30 ('+first.q.length+')');
  ok(first.grid.length>=30&&first.q.join()===first.grid.slice(0,3).join(),'أعلى الصفحة ينزل أولًا '+first.q);
  await page.evaluate(()=>give()); await run(60);
  let r=await page.evaluate(()=>({n:imgs(),q:__q.length,r:__r})); ok(r.n===1&&r.r===1,'أول صورة تظهر فورًا'); ok(r.q===3,'وتبدأ التالية مكانها');
  // يكتب في البحث: الرسم ينتظر، والنص والمكان يبقيان
  await page.focus('#pSearch'); await page.evaluate(()=>{give();}); await run(3000);
  r=await page.evaluate(()=>({a:document.activeElement.id,r:__r})); ok(r.a==='pSearch'&&r.r===1,'أثناء الكتابة ما ينقطع البحث');
  await page.evaluate(()=>{ui.pSearch='لاعب';document.getElementById('pSearch').value='لاعب';document.activeElement.blur();window.scrollTo(0,600);}); await run(1100);
  r=await page.evaluate(()=>({n:imgs(),y:scrollY,v:document.getElementById('pSearch').value})); ok(r.n===2&&r.y===600&&r.v==='لاعب','بعدها تظهر، والتمرير ونص البحث كما هما '+JSON.stringify(r));
  // نافذة مفتوحة فيها نص مكتوب
  await page.evaluate(()=>{openModal('<div class="m-h">x</div><input id="tq">');document.getElementById('tq').value='نص';give();}); await run(9000);
  r=await page.evaluate(()=>({n:imgs(),v:(document.getElementById('tq')||{}).value})); ok(r.n===3&&r.v==='نص','النافذة المفتوحة ونصها كما هما'); await page.evaluate(()=>closeModal());
  // الصورة متاحة لأي صفحة قبل الرسمة المجمّعة
  const id=await page.evaluate(()=>give()); await page.evaluate(()=>0); ok(await page.evaluate(i=>!!photoSrc(P(i)),id),'الصورة في بيانات اللاعب فور وصولها');
  // تغيّرت أثناء التنزيل: القديمة ما تنحفظ والجديدة تنزل
  const ch=await page.evaluate(root=>{var i=__q[0].id; firebase.database().ref(root).update({['players/'+i+'/pv']:9999}); return i;},ROOT); await run(50);
  await page.evaluate(()=>give(U('old'))); await run(50);
  r=await page.evaluate(i=>({has:!!PH[i],again:__log.filter(x=>x===i).length,q:__q.some(x=>x.id===i)}),ch); ok(!r.has&&r.again===2&&r.q,'تغيّرت أثناء التنزيل: القديمة تُهمل وتُطلب الجديدة');
  await page.evaluate(i=>{var k=__q.findIndex(x=>x.id===i),x=__q.splice(k,1)[0]; x.y(U('new'));},ch); await run(50);
  ok(await page.evaluate(i=>PH[i].v===9999&&P(i).photo===U('new'),ch),'والمحفوظة هي الأحدث');
  // فشل: بعد 5 ثوانٍ ثم 10، والباقي يكمل
  const bad=await page.evaluate(()=>{var x=__q.shift(); x.n(new Error('x')); return x.id;}); const cnt=()=>page.evaluate(i=>__log.filter(x=>x===i).length,bad);
  const none=await page.evaluate(()=>give(null)); await run(100);
  for(let i=0;i<40&&await page.evaluate(b=>__q.some(x=>x.id!==b),bad);i++){ await page.evaluate(b=>{for(var k=0;k<__q.length;k++)if(__q[k].id!==b){var x=__q.splice(k,1)[0];x.y(U(x.id));break;}},bad); await run(20); }
  ok(await page.evaluate(()=>Object.keys(PH).length)===28,'فشل صورة ما يوقف الباقي'); ok(await cnt()===1,'الفاشلة ما تُعاد مباشرة');
  await run(5000); ok(await cnt()===2,'تُعاد بعد 5 ثوانٍ'); await page.evaluate(()=>__q.shift().n(new Error('x'))); await run(8000); ok(await cnt()===2,'فشلت ثانية: تنتظر أكثر'); await run(2500); ok(await cnt()===3,'ثم تُعاد');
  await page.evaluate(()=>give()); await run(100);
  r=await page.evaluate(n=>({n:imgs(),none:__log.filter(x=>x===n).length,q:__q.length,max:__max,r:__r}),none); ok(r.n===29&&r.q===0,'اكتملت كل الصور في الصفحة '+r.n); ok(r.none===1,'لاعب بلا صورة ما تُطلب صورته مرة ثانية');
  ok(r.max===3,'ما زادت عن 3 معًا في أي لحظة'); ok(r.r<=12,'رسمات قليلة ('+r.r+')');
  await run(400000); ok(await page.evaluate(()=>__q.length)===0,'بعد الاكتمال ما فيه طلبات');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
