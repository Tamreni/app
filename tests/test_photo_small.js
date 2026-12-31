// الصورة الصغيرة photos/<id>_s (التطبيقات الثلاثة): تنزل بدل الأصل، والأصل عند الحاجة، وأي خلل فيها يرجع للأصل (قاعدة وهمية)
const { chromium } = require('playwright');
const fs=require('fs');
const APP=process.argv[2]||'training', SP=APP==='sports', PFX=SP?'saff_sp_':APP==='elite'?'saff_el_':'saff_tr_', ROOT=SP?'tm/g1/football':APP==='elite'?'training_elite':'training';
(async()=>{
  const browser=await chromium.launch(), errors=[];
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const mock=fs.readFileSync(__dirname+'/fbmock.js','utf8');
  const open=async coach=>{ const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,locale:'ar'}), page=await ctx.newPage(); page.on('pageerror',e=>errors.push(e.message));
    await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>{const u=r.request().url(); if(u.includes('firebase-app-compat'))return r.fulfill({status:200,contentType:'application/javascript',body:mock}); if(u.includes('firebasejs'))return r.fulfill({status:200,contentType:'application/javascript',body:'/**/'}); return r.abort();});
    await page.addInitScript(([p,sp,root,coach])=>{ window.__PERSIST=true; Object.defineProperty(Navigator.prototype,'onLine',{get:()=>true}); try{ ['open','tour','crowdintro','guide','rules'].forEach(k=>localStorage.setItem(p+k,k==='open'?'*':'1')); if(coach)localStorage.setItem(p+(sp?'coach_g1':'coach'),'1'); else {localStorage.setItem(p+'me_skip','1');localStorage.setItem(p+'me_skip_g1','1');} localStorage.setItem(p+'news',JSON.stringify(['totm2','sim1','guide1','vid2','rules1','week1','mgr1','staff2','tour2','cap1','padel1'])); }catch(e){}
      window.mk=(c,w)=>{ const x=document.createElement('canvas'); x.width=x.height=w; const g=x.getContext('2d'); g.fillStyle=c; g.fillRect(0,0,w,w); for(let i=0;i<3500;i++){ g.globalAlpha=.25+.5*((i*37%97)/97); g.fillStyle=i%3?c:'#fff'; g.fillRect((i*131)%w,(i*197)%w,14,14); } return x.toDataURL('image/jpeg',.88); };
      window.U={a:mk('#c33',1024),b:mk('#3a3',1024),c:mk('#33c',1024),d:mk('#aa3',1024)}; window.s=mk('#c33',256); window.sv=(u,v)=>u.replace(';base64,',';v='+v+';base64,');
      window.node=()=>{let t=__fbTree();root.split('/').forEach(k=>t=(t||{})[k]);return t||{};};
      if(!sessionStorage.__fb){ const pl=(n,pv)=>({name:n,pos:'CM',age:25,pv:pv,attrs:{pac:61,sho:62,pas:63,dri:64,def:65,phy:66,gk:25},created:1}), T={tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}}}; let o=T; root.split('/').forEach(k=>o=o[k]=o[k]||{});
        o.players={pa:pl('أحمد',100),pb:pl('بدر',101),pc:pl('جابر',102),pd:pl('داود',103)};
        o.photos={pa:U.a,pb:U.b,pc:U.c,pd:U.d,pa_s:sv(s,100),pb_s:sv(s,99),pd_s:'data:image/jpeg;v=103;base64,"><b>'}; sessionStorage.__fb=JSON.stringify(T); } },[PFX,SP,ROOT,coach]);
    page.go=async()=>{ await page.goto(`http://127.0.0.1:8765/${APP}.html${SP?'?g=g1':''}`); await page.waitForFunction(()=>typeof ready!=='undefined'&&ready); };
    page.reads=()=>page.evaluate(()=>__reads.filter(r=>/photos\//.test(r[1])).map(r=>r[1].split('photos/')[1])); await page.go(); return page; };
  /* ---- اللاعب ---- */
  let p=await open(false); await p.waitForFunction(()=>['pb','pc','pd'].every(k=>photoSrc(P(k)))); await p.waitForTimeout(300);
  let r=await p.reads(); ok(!r.includes('pa'),'من له صغيرة لا ينزل أصله'); ok(['pb','pc','pd'].every(k=>r.includes(k)),'القديمة والناقصة والتالفة: ينزل الأصل كالسابق');
  ok(await p.evaluate(()=>{go('players');return thumbSrc(P('pa'))===s&&[...document.querySelectorAll('#pg-players img')].some(i=>i.src===s)&&!P('pa').photo;}),'الصغيرة هي المعروضة، وليست في بيانات اللاعب');
  ok(await p.evaluate(()=>thumbSrc(P('pb'))!==s&&photoSrc(P('pd'))===U.d),'الصغيرة بنسخة قديمة أو تالفة لا تظهر');
  await p.waitForTimeout(2600); ok(await p.evaluate(()=>!node().photos.pc_s&&node().photos.pb_s===sv(s,99)),'جوال اللاعب لا يرفع صغيرة لغير صورته');
  ok(await p.evaluate(()=>{ openPlayer('pa'); return document.querySelector('#modal .ring img').src===s; }),'الملف يظهر فورًا بالصغيرة'); await p.waitForFunction(()=>{const i=document.querySelector('#modal .ring img');return i&&i.src===U.a;},null,{timeout:5000}); ok(true,'ثم بالأصل'); await p.evaluate(()=>closeModal());
  await p.go(); await p.waitForTimeout(400); r=await p.reads(); ok(r.length===0,'الفتح الثاني بلا تنزيل صور '+r.join()); await p.context().close();
  p=await open(false); await p.waitForFunction(()=>smallSrc(P('pa'))); await p.go(); await p.waitForTimeout(400); r=await p.reads(); ok(!r.some(k=>/^pa/.test(k))&&await p.evaluate(()=>thumbSrc(P('pa'))===s),'الصغيرة محفوظة في الجوال');
  ok(await p.evaluate(()=>phFull(P('pa')).then(u=>u===U.a)),'صور المشاركة تنتظر الأصل');
  // انقطع التنزيل: الصغيرة بعد مهلة، لا حرف الاسم
  ok(await p.evaluate(async()=>{ const o=window._phNext,h=PH.pa; delete PH.pa; delete S.players.pa.photo; window._phNext=()=>{}; PHF.pa={v:100,n:0,at:Date.now()+9e5}; const u=await phFull(P('pa')); window._phNext=o; PH.pa=h; delete PHF.pa; return u===s; }),'إذا فشل الأصل تُستخدم الصغيرة');
  // نسخة قديمة غيّرت الصورة: رقم جديد بلا صغيرة جديدة
  await p.evaluate(root=>{ window.N=mk('#0aa',1024); firebase.database().ref(root).update({'photos/pa':N,'players/pa/pv':777}); },ROOT); await p.waitForFunction(()=>photoSrc(P('pa'))===N,null,{timeout:5000}); ok(await p.evaluate(()=>thumbSrc(P('pa'))!==s),'جوال بنسخة قديمة غيّر الصورة: تظهر الجديدة'); await p.context().close();
  /* ---- اللاعب يغيّر صورته ---- */
  p=await open(false); await p.waitForFunction(()=>smallSrc(P('pa'))); await p.evaluate(([pf])=>{ const h=pinHash('pa','1234'); putVote('pins/pa',h); localStorage.setItem(pf+'me','pa'); localStorage.setItem(pf+'meh',h); localStorage.setItem(pf+'me_g1','pa'); localStorage.setItem(pf+'meh_g1',h); },[PFX]); await p.waitForTimeout(200);
  ok(await p.evaluate(()=>myId()==='pa'),'الجهاز معروف'); const form=()=>p.evaluate(sp=>sp?openSelfReg('pa'):editMyPhoto(),SP), save=()=>p.evaluate(sp=>sp?saveSelfReg():saveMyPhoto(),SP);
  // يفتح ويحفظ بلا تغيير قبل وصول الأصل
  await p.evaluate(sp=>{ const g=window._phNext; window._phNext=()=>{}; sp?openSelfReg('pa'):editMyPhoto(); sp?saveSelfReg():saveMyPhoto(); window._phNext=g; },SP); await p.waitForTimeout(200); ok(await p.evaluate(()=>node().photos.pa===U.a&&node().players.pa.pv===100),'حفظ بلا تغيير: الأصل ورقمه كما هما');
  await p.evaluate(sp=>{ delete PH.pa; delete S.players.pa.photo; PHW={}; const g=window._phNext; window._phNext=()=>{}; sp?openSelfReg('pa'):editMyPhoto(); window._phNext=g; },SP); ok(await p.evaluate(()=>{ window.__c=null; const o=openCropper; openCropper=(i,t,cb)=>{window.__c=i.src;window.__cb=cb;openCropper=o;}; adjustPhoto(); return pf.p.photo===s; }),'النموذج مفتوح بالصغيرة'); await p.waitForFunction(()=>window.__c,null,{timeout:5000}); ok(await p.evaluate(()=>__c===U.a),'الضبط من الأصل لا من الصغيرة');
  await p.evaluate(()=>{ window.N=mk('#0aa',1024); __cb(N); }); await save(); await p.waitForFunction(()=>/;v=/.test(node().photos.pa_s||'')&&!/;v=100;/.test(node().photos.pa_s),null,{timeout:8000});
  ok(await p.evaluate(()=>{const n=node();return n.photos.pa===N&&smParse(n.photos.pa_s,n.players.pa.pv).length>2000&&n.photos.pa_s.length<N.length/3;}),'غيّرها: الأصل كامل، وصغيرته الجديدة برقمها');
  await form(); await p.evaluate(()=>{pf.p.photo='';}); await save(); await p.waitForTimeout(200); ok(await p.evaluate(()=>{const n=node();return !n.photos.pa&&!n.photos.pa_s&&!n.players.pa.pv&&thumbSrc(P('pa'))==='';}),'الإزالة تشيل الأصل والصغيرة'); await p.context().close();
  /* ---- مجلس الإدارة ---- */
  p=await open(true); r=await p.evaluate(()=>isCoach); ok(r,'مجلس الإدارة'); await p.waitForFunction(()=>['pa','pb','pc','pd'].every(k=>photoSrc(P(k)))); r=await p.reads(); ok(r.indexOf('pa')>r.indexOf('pd_s'),'الصغيرة لكل الوجوه أولًا، ثم كل الأصلية');
  await p.waitForFunction(()=>{const n=node();return ['pb','pc','pd'].every(k=>smParse(n.photos[k+'_s'],n.players[k].pv));},null,{timeout:15000}); ok(await p.evaluate(()=>{const n=node().photos;return ['a','b','c','d'].every(k=>n['p'+k]===U[k])&&n.pa_s===sv(s,100);}),'يكمل الناقصة والقديمة والتالفة، والأصلية لم تُلمس');
  const w=await p.evaluate(()=>__fbWrites); await p.evaluate(()=>render()); await p.waitForTimeout(2500); await p.go(); await p.waitForTimeout(2500); ok(await p.evaluate(()=>__fbWrites)===0&&w>0,'لا يرفعها مرة ثانية');
  // حفظ لاعب قبل وصول أي صورة له: لا تضيع صورته
  ok(await p.evaluate(()=>{ const h=PH.pc,m=SM.pc,g=window._phNext; window._phNext=()=>{}; delete PH.pc; delete SM.pc; delete S.players.pc.photo; openPlayerForm('pc'); const none=!pf.p.photo; PH.pc=h; SM.pc=m; S.players.pc.photo=U.c; pf.p.age=33; savePlayer(); window._phNext=g; const n=node(); return none&&n.players.pc.age!==undefined&&n.players.pc.pv===102&&n.photos.pc===U.c&&!!n.photos.pc_s; }),'حفظ بيانات لاعب قبل وصول صورته لا يمسحها');
  await p.waitForTimeout(100); await p.evaluate(()=>{openPlayerForm('pb');pf.p.photo='';savePlayer();}); await p.waitForTimeout(100); ok(await p.evaluate(()=>{const n=node();return !n.photos.pb&&!n.photos.pb_s&&!n.players.pb.pv&&!thumbSrc(P('pb'));}),'إزالة صورة لاعب تشيل الاثنتين');
  await p.evaluate(()=>{deletePlayer('pd');document.querySelector('#cfYes').click();}); await p.waitForTimeout(200); ok(await p.evaluate(()=>{const n=node();return !n.players.pd&&!n.photos.pd&&!n.photos.pd_s;}),'حذف اللاعب يحذف الاثنتين');
  // نسخة قديمة أزالت صورة: تبقى صغيرة بلا صاحب فيحذفها جوال الإدارة
  await p.evaluate(root=>firebase.database().ref(root).update({'photos/pa':null,'players/pa/pv':null}),ROOT); await p.waitForFunction(()=>!node().photos.pa_s,null,{timeout:8000}); ok(true,'أُزيلت من نسخة قديمة: تنحذف الصغيرة أيضًا');
  await p.context().close();
  // مفتاح الإيقاف settings/ps = 0
  const sw=v=>p.evaluate(([root,v])=>firebase.database().ref(root).update({'settings/ps':v}),[ROOT,v]);
  p=await open(false); await p.waitForFunction(()=>['pb','pc','pd'].every(k=>photoSrc(P(k)))); ok(await p.evaluate(()=>!photoSrc(P('pa'))&&!!smallSrc(P('pa'))),'قبل الإيقاف: الصغيرة وحدها'); await sw(0);
  await p.waitForFunction(()=>photoSrc(P('pa'))===U.a,null,{timeout:8000}); ok(await p.evaluate(()=>!smallSrc(P('pa'))),'الإيقاف: جوال اللاعب المفتوح يرجع إلى الأصل'); await p.waitForTimeout(2000); ok(await p.evaluate(()=>!!node().photos.pa_s),'  وجوال اللاعب لا يحذف شيئًا');
  await p.go(); await p.waitForTimeout(400); ok(!(await p.reads()).some(k=>/_s$/.test(k)),'  والفتح التالي لا يطلب الصغيرة'); await p.context().close();
  p=await open(true); await p.waitForFunction(()=>['pa','pb','pc','pd'].every(k=>photoSrc(P(k)))); await p.waitForFunction(()=>['pb','pc','pd'].every(k=>smallSrc(P(k))),null,{timeout:15000}); await sw(0);
  await p.waitForFunction(()=>!Object.keys(node().photos).some(k=>/_s$/.test(k)),null,{timeout:12000}); ok(await p.evaluate(()=>['a','b','c','d'].every(k=>node().photos['p'+k]===U[k])),'الإيقاف: جوال مجلس الإدارة يحذف كل النسخ الصغيرة، والأصلية كما هي');
  { const w=await p.evaluate(()=>__fbWrites); await p.evaluate(()=>render()); await p.waitForTimeout(2200); ok(await p.evaluate(()=>__fbWrites)===w,'  ثم لا يكتب شيئًا'); }
  await sw(null); await p.waitForFunction(()=>['pa','pb','pc','pd'].every(k=>smParse(node().photos[k+'_s'],P(k).pv)),null,{timeout:15000}); ok(true,'إلغاء الإيقاف يعيد النسخ الصغيرة');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
