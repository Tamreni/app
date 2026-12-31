// صور اللاعبين الناقصة: 3 معًا على الأكثر (وأقل على الشبكة البطيئة)، والظاهر في الصفحة أولًا، ورسمات قليلة، والفشل والتغيير والضياع أثناء التنزيل (قاعدة وهمية)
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
  await page.addInitScript(([p,root])=>{ if(!/keep/.test(location.search))indexedDB.deleteDatabase('saff_photos'); try{localStorage.setItem(p+'open','*');localStorage.setItem(p+'tour','1');localStorage.setItem(p+'me_skip','1');localStorage.setItem(p+'me_skip_g1','1');localStorage.setItem(p+'news',JSON.stringify(['totm2','sim1','guide1','vid2','rules1','week1','mgr1','staff2','tour2','cap1','padel1']));}catch(e){}
    var P={}; for(var i=0;i<30;i++)P['p'+(100+i)]={name:'لاعب '+(100+i),pos:'CM',age:25,pv:1000+i,attrs:{pac:60+i,sho:60+i,pas:60+i,dri:60+i,def:60+i,phy:60+i,gk:25}};
    var t=window.__SEED={tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}}}, o=t; root.split('/').forEach(function(k){o=o[k]=o[k]||{};}); o.players=P;
    if(root==='tm/g1/football'){ o.settings={staff:{f1:{n:'أبو سالم',b:1,l:0,at:1,pv:77}}}; t.tm_groups.g2={name:'الثانية',created:1,ch:'x'}; t.tm.g2={football:{players:{q1:{name:'سعد',pos:'CM',pv:5},p100:{name:'فهد',pos:'CM',pv:1000}}}}; } },[PFX,ROOT]);
  await page.clock.install();
  await page.goto(`http://127.0.0.1:8765/${APP}.html?tab=players${SP?'&g=g1':''}`);
  const T0=async(tab,g)=>{ await page.goto(`http://127.0.0.1:8765/${APP}.html?tab=${tab}${SP?'&g='+(g||'g1'):''}${g?'&keep':''}`); await until(()=>ready); await run(100); await page.evaluate(HELP); };
  const run=ms=>page.clock.runFor(ms), until=async f=>{for(let i=0;i<100&&!(await page.evaluate(f));i++)await run(50);};
  await until(()=>ready&&__q.length>0);
  const HELP=()=>{ window.__r=0; var f=render; render=function(){__r++;return f.apply(this,arguments);}; window.U=function(s){return 'data:image/png;base64,'+btoa(s);}; window.give=function(v){var x=__q.shift(); x.y(v===undefined?U(x.id):v); return x.id;};
    window.imgs=function(){return document.querySelectorAll('#pg-players img').length;}; window.by=function(i,v){var k=__q.findIndex(function(x){return x.id===i;}),x=__q.splice(k,1)[0]; if(v instanceof Error)x.n(v); else x.y(v===undefined?U(i):v);}; };
  await page.evaluate(HELP);
  const first=await page.evaluate(()=>({q:__q.map(x=>x.id),top:playersArr().map(p=>p.id),grid:[...document.querySelectorAll('#pGrid [onclick*="openPlayer("]')].map(e=>/'(.*?)'/.exec(e.getAttribute('onclick'))[1])}));
  ok(first.q.length===1,'تبدأ صورة واحدة من 30 حتى تُعرف سرعة الشبكة ('+first.q.length+')');
  ok(first.grid.length>=30&&first.q.join()===first.grid.slice(0,1).join(),'أعلى الصفحة ينزل أولًا '+first.q);
  await page.evaluate(()=>give()); await run(60);
  let r=await page.evaluate(()=>({n:imgs(),q:__q.length,r:__r})); ok(r.n===1&&r.r===1,'أول صورة تظهر فورًا'); ok(r.q===3,'والشبكة سريعة: 3 معًا');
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
  await page.evaluate(()=>give(U('old'))); await run(50); for(let i=0;i<40&&!await page.evaluate(i=>__q.some(x=>x.id===i),ch);i++){ await page.evaluate(()=>give()); await run(50); } // قد يسبقها غيرها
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

  /* شبكة بطيئة وتبديل الصفحة */
  await T0('home'); let q=await page.evaluate(()=>__q.map(x=>x.id)); ok(q.length===1,'الرئيسية: صورة واحدة فقط قبل معرفة السرعة');
  await page.evaluate(()=>go('players')); const top=await page.evaluate(()=>[...document.querySelectorAll('#pGrid [onclick*="openPlayer("]')].map(e=>/'(.*?)'/.exec(e.getAttribute('onclick'))[1]).filter(i=>!__q.some(x=>x.id===i)));
  await run(1500); await page.evaluate(()=>give()); await run(50); r=await page.evaluate(()=>({q:__q.map(x=>x.id),n:imgs()})); ok(r.q.length===2&&r.q.join()===top.slice(0,2).join(),'بعد تبديل الصفحة: التالية أعلى صورة في الصفحة الجديدة'); ok(r.n===1,'وأول صورة فيها تظهر فورًا');
  await run(9000); await page.evaluate(()=>{give();}); await run(50); r=await page.evaluate(()=>({q:__q.length})); ok(r.q===1,'شبكة بطيئة جدًا: صورة واحدة كل مرة');
  await page.evaluate(()=>give()); await run(50); await page.evaluate(()=>give()); await run(50); ok(await page.evaluate(()=>__q.length)===3,'رجعت سريعة: 3 معًا');
  // فتح ملف لاعب صورته في آخر القائمة
  const last=top[top.length-1]; await page.evaluate(i=>openPlayer(i),last); await page.evaluate(()=>give()); await run(20); ok(await page.evaluate(i=>__q[__q.length-1].id===i,last),'فتح ملف لاعب: صورته تسبق البقية');
  await page.evaluate(i=>by(i),last); await run(9000); ok(await page.evaluate(()=>!!document.querySelector('.modal img, #modal img, .sheet img, .prof img')),'وتظهر في ملفه المفتوح'); await page.evaluate(()=>closeModal());
  // صورتان تغيّرتا في نفس اللحظة: واحدة محفوظة وواحدة قيد التنزيل
  const two=await page.evaluate(root=>{var a=Object.keys(PH)[0],b=__q[0].id; firebase.database().ref(root).update({['players/'+a+'/pv']:5001,['players/'+b+'/pv']:5002}); return [a,b];},ROOT); await run(50);
  await page.evaluate(b=>by(b,U('old')),two[1]); await run(50);
  for(let i=0;i<40&&await page.evaluate(()=>__q.length);i++){ await page.evaluate(()=>{var x=__q.shift(); x.y(U('v'+x.id));}); await run(20); }
  await run(100); r=await page.evaluate(t=>t.map(i=>PH[i].v+P(i).photo.slice(-8)+(P(i).photo===U('v'+i))),two); ok(/^5001.*true$/.test(r[0])&&/^5002.*true$/.test(r[1]),'صورتان تغيّرتا معًا: الأحدث لكل واحد'); ok(await page.evaluate(()=>playersArr().every(p=>p.photo)),'واكتمل الكل');
  /* حُذفت الصورة وهي تنزل، وحُذف لاعب ينتظر */
  await T0('players'); const del=await page.evaluate(root=>{var a=__q[0].id,b=playersArr().map(p=>p.id).filter(i=>!__q.some(x=>x.id===i))[5]; firebase.database().ref(root).update({['players/'+a+'/pv']:null,['players/'+b]:null}); return [a,b];},ROOT); await run(50);
  for(let i=0;i<40&&await page.evaluate(()=>__q.length);i++){ await page.evaluate(()=>give()); await run(20); }
  r=await page.evaluate(d=>({a:!!PH[d[0]]||!!P(d[0]).photo,b:__log.includes(d[1]),n:playersArr().filter(p=>p.photo).length}),del); ok(!r.a,'صورة حُذفت أثناء تنزيلها لا تُحفظ ولا تظهر'); ok(!r.b&&r.n===28,'لاعب حُذف قبل دوره لا تُطلب صورته، والباقي اكتمل '+r.n);
  /* صور ما تصل أبدًا */
  await T0('players'); await page.evaluate(()=>{window.hung2=__q.splice(0,1);}); await run(59000); ok(await page.evaluate(()=>__q.length)===0,'صورة بلا رد: ننتظر دقيقة'); await run(2000); ok(await page.evaluate(()=>__q.length)===1,'ثم تكمل صورة غيرها');
  for(let i=0;i<2;i++){ await page.evaluate(()=>{hung2.push(__q.shift());}); await run(61000); } await run(300000); ok(await page.evaluate(()=>__q.length===1&&__log.length===4),'والرابعة لا تُترك: لا تتراكم الطلبات ('+await page.evaluate(()=>__log.length)+')');
  for(let i=0;i<40&&await page.evaluate(()=>__q.length);i++){ await page.evaluate(()=>give()); await run(20); }
  ok(await page.evaluate(()=>Object.keys(PH).length)===27,'اكتمل كل ما عدا الضائعة'); await page.evaluate(()=>{hung2[0].y(U(hung2[0].id));}); await run(9000); ok(await page.evaluate(()=>!!P(hung2[0].id).photo&&imgs()===28),'وصلت متأخرة: تظهر');
  /* كل الصور مرفوضة: الطلبات قليلة */
  await T0('players'); for(let t=0;t<120;t++){ await page.evaluate(()=>{while(__q.length)__q.shift().n({code:'PERMISSION_DENIED'});}); await run(5000); }
  r=await page.evaluate(()=>({n:__log.length,m:Math.max(...playersArr().map(p=>__log.filter(x=>x===p.id).length)),r:__r})); ok(r.m<=8&&r.n<=240,'كلها مرفوضة 10 دقائق: '+r.n+' طلبًا، و'+r.m+' للصورة الواحدة (بفواصل تطول)'); ok(r.r<=1,'وبدون رسمات زائدة '+r.r);
  /* مجلس الإدارة يعدّل لاعبًا قبل وصول صورته: الصورة لا تُحذف */
  if(!SP){ const edit=async(before,rm)=>{ await T0('players'); return page.evaluate(async([root,before,rm])=>{ isCoach=true; var i=__q[0].id; firebase.database().ref(root+'/photos/'+i).set('data:image/png;base64,AAAA'); openPlayerForm(i); if(before==='mid'){by(i);await Promise.resolve();await Promise.resolve();await Promise.resolve();} if(rm)pf.p.photo=''; savePlayer(); var t=__fbTree(); root.split('/').forEach(k=>t=t[k]); return {pv:t.players[i].pv,had:P(i).pv,ph:(t.photos||{})[i]||null,arr:!!P(i).photo}; },[ROOT,before,rm]); };
    r=await edit('none'); ok(r.pv>=1000&&r.pv<1100&&!!r.ph,'حفظ التعديل قبل وصول الصورة: تبقى');
    r=await edit('mid'); ok(r.arr&&r.pv>=1000&&r.pv<1100&&!!r.ph,'وصلت والنموذج مفتوح ثم حفظ: تبقى');
    r=await edit('mid',1); ok(!r.pv&&!r.ph,'وضغط «إزالة» يحذفها'); }
  if(SP){ // بطاقة إداري، ثم تبديل المجموعة أثناء التنزيل
    await T0('staff'); r=await page.evaluate(()=>__q.map(x=>x.id)); ok(r.includes('f1'),'صفحة الإدارة: صورة الإداري أولًا '+r);
    r=await page.evaluate(()=>{ isCoach=true; stfForm('f1'); stfSaveForm(); return __fbTree().tm.g1.football.settings.staff.f1.pv; }); ok(r===77,'تعديل بطاقة الإداري قبل وصول صورته: تبقى');
    await T0('players'); await page.evaluate(()=>{window.__o=__q[0];give();}); await run(100); await T0('players','g2');
    r=await page.evaluate(()=>({q:__q.map(x=>x.id).sort().join(),ph:Object.keys(PH).length,root:ROOT})); ok(r.root==='tm/g2/football'&&/^(p100|q1)$/.test(r.q)&&r.ph===0,'تبديل المجموعة أثناء التنزيل: صور المجموعة الجديدة فقط '+JSON.stringify(r));
    for(let i=0;i<3;i++){ await page.evaluate(()=>{while(__q.length)give(U('g2'));}); await run(100); } ok(await page.evaluate(()=>P('p100').photo===U('g2')),'ونفس رقم اللاعب في مجموعتين لا يختلط'); }
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
