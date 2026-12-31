// مصغّرات الصور (التطبيقات الثلاثة): للعرض الصغير فقط، والأصل يبقى للحفظ والتعديل والمشاركة
const { chromium } = require('playwright');
const fs=require('fs');
const APP=process.argv[2]||'training', THEME=process.argv[3]||'light', PFX={training:'saff_tr_',elite:'saff_el_',sports:'saff_sp_'}[APP];
(async()=>{
  const browser=await chromium.launch(), errors=[];
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const mock=fs.readFileSync(__dirname+'/fbmock.js','utf8');
  const open=async(init)=>{ const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,locale:'ar',colorScheme:THEME});
    const page=await ctx.newPage(); page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load resource/.test(m.text()))errors.push(m.text());});
    await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>{const u=r.request().url(); if(u.includes('firebase-app-compat'))return r.fulfill({status:200,contentType:'application/javascript',body:mock}); if(u.includes('firebasejs'))return r.fulfill({status:200,contentType:'application/javascript',body:'/**/'}); return r.abort();});
    await page.addInitScript(([p,sp])=>{ window.__PERSIST=true; try{ ['open','tour','crowdintro','guide','rules'].forEach(k=>localStorage.setItem(p+k,k==='open'?'*':'1')); localStorage.setItem(p+(sp?'coach_g1':'coach'),'1'); localStorage.setItem(p+'news',JSON.stringify(['totm2','sim1','guide1','vid2','rules1','week1','mgr1','staff2','tour2','cap1','padel1']));
      if(sp&&!sessionStorage.__fb)sessionStorage.__fb=JSON.stringify({tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}}}); }catch(e){} },[PFX,APP==='sports']);
    if(init)await page.addInitScript(init);
    await page.goto(`http://127.0.0.1:8765/${APP}.html${APP==='sports'?'?g=g1':''}`); await page.waitForFunction(()=>typeof ready!=='undefined'&&ready);
    // صور كبيرة فيها تفاصيل (مثل الحقيقية)، لكل واحدة لون
    await page.evaluate(()=>{ window.mkPh=(c,w,h,type)=>{ const x=document.createElement('canvas'); x.width=w; x.height=h; const g=x.getContext('2d'); if(type!=='image/png'){g.fillStyle=c;g.fillRect(0,0,w,h);} g.fillStyle=c; for(let i=0;i<3500;i++){ g.globalAlpha=.25+.5*((i*37%97)/97); g.fillStyle=i%3?c:'#fff'; g.fillRect((i*131)%w,(i*197)%h,14,14); } if(type==='image/png'){const d=g.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=16)d.data[i]=i*7919%251;g.putImageData(d,0,0);} return x.toDataURL(type||'image/jpeg',.88); };
      window.pl=(n,x)=>Object.assign({name:n,pos:'CM',age:25,attrs:{pac:60,sho:60,pas:60,dri:60,def:60,phy:60,gk:25},created:1},x||{});
      window.img=u=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.naturalWidth,i.naturalHeight]);i.onerror=()=>r(null);i.src=u;});
      window.stored=()=>thDB().then(d=>new Promise(r=>{const q=d.transaction('t').objectStore('t').getAllKeys();q.onsuccess=()=>r(q.result.filter(k=>!/\|s\|/.test(k)));})); });
    return page; };
  const seed=p=>p.evaluate(()=>{ isCoach=true; window.U={a:mkPh('#c33',1024,1024),b:mkPh('#3a3',1024,700),c:mkPh('#33c',1024,1024,'image/png'),d:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='};
    const m={}; ['a','b','c','d','e'].forEach((k,i)=>{ m['players/p'+k]=pl('لاعب '+k,U[k]?{pv:100+i}:{}); if(U[k])m['photos/p'+k]=U[k]; }); putMany(m); });
  const done=(p,n)=>p.waitForFunction(n=>Object.keys(TH).length===n&&!thT,n,{timeout:20000});
  const p=await open(); await seed(p); await p.waitForFunction(()=>['a','b','c','d'].every(k=>P('p'+k)&&P('p'+k).photo));
  ok(await p.evaluate(()=>Object.keys(TH).length===0&&avatar('pa').includes(U.a)),'قبل صنع المصغّرة تظهر الصورة الأصلية');
  await done(p,3); ok(true,'المصغّرات انصنعت بعد الفتح، والصورة الصغيرة أصلًا بقيت كما هي');
  const r=await p.evaluate(async()=>{ render(); go('players'); const o={}; for(const k of ['a','b','c'])o[k]=await img(thumbSrc(P('p'+k))); o.len=['a','b'].every(k=>thumbSrc(P('p'+k)).length<U[k].length/3)&&thumbSrc(P('pc')).length<U.c.length; o.png=/^data:image\/png/.test(thumbSrc(P('pc')))&&/^data:image\/jpeg/.test(thumbSrc(P('pa')));
    o.grid=[...document.querySelectorAll('#pg-players img')].map(i=>i.src).filter(s=>s.length>40000&&(s===U.a||s===U.b||s===U.c)).length; o.d=thumbSrc(P('pd'))===U.d; o.full=['a','b','c','d'].every(k=>photoSrc(P('p'+k))===U[k]&&P('p'+k).photo===U[k]); o.none=thumbSrc(P('pe'))===''&&/^<span/.test(avatar('pe')); return o; });
  ok(r.a[0]===256&&r.a[1]===256&&r.b[1]===256&&Math.abs(r.b[0]-374.5)<2&&r.c[0]===256,'أقصر ضلع 256 والأبعاد متناسبة '+JSON.stringify([r.a,r.b,r.c]));
  ok(r.len&&r.png&&r.d,'أصغر بكثير من الأصل، والشفافة تبقى png'); ok(r.grid===0,'بطاقات اللاعبين كلها بالمصغّرات'); ok(r.full,'p.photo وphotoSrc يبقيان الأصل كاملًا'); ok(r.none,'من بلا صورة يبقى بحرف اسمه');
  await p.evaluate(()=>openPlayer('pa')); await p.waitForTimeout(300); ok(await p.evaluate(()=>[...document.querySelectorAll('#modal img')].some(i=>i.src===U.a)),'ملف اللاعب بالصورة الأصلية');
  // التعديل والحفظ لا يلمسان الصورة
  await p.evaluate(()=>openPlayerForm('pa')); await p.waitForTimeout(300); ok(await p.evaluate(()=>document.querySelector('#f_pv img').src===U.a),'نموذج التعديل بالصورة الأصلية');
  await p.evaluate(()=>{pf.p.age=30;savePlayer();}); await p.waitForTimeout(400);
  const db=await p.evaluate(()=>{let t=__fbTree();ROOT.split('/').forEach(k=>t=t[k]);const j=JSON.stringify(t);return [t.photos.pa===U.a,t.players.pa.pv===100,Object.values(TH).some(x=>j.includes(x)),j.includes(U.b)];});
  ok(db[0]&&db[1]&&!db[2]&&db[3],'قاعدة البيانات فيها الأصل فقط، ورقم النسخة ما تغيّر');
  // صور المشاركة: كل ما يُرسم هو الأصل
  const sh=await p.evaluate(async()=>{ const L=[],o=loadImg; loadImg=u=>{L.push(u);return o(u);}; const t={A:{name:'أ',slots:{}},B:{name:'ب',slots:{}}}; const s0=normalize({players:{},sessions:{x1:{num:1,date:'2026-12-01',time:'20:00',size:7,status:'open',created:1,att:{pa:true,pb:true},teams:t}}}).sessions.x1; const a=slotsOf(s0,'A')[0].id,b=slotsOf(s0,'B')[0].id; t.A.slots[a]='pa';t.B.slots[b]='pb'; putMany({'sessions/x1':{num:1,date:'2026-12-01',time:'20:00',size:7,status:'open',created:1,att:{pa:true,pb:true},teams:t}}); await new Promise(r=>setTimeout(r,300));
    const tok=pitchHTML(S.sessions.x1,true); lineupImage('x1'); await new Promise(r=>setTimeout(r,1500)); loadImg=o; closeModal(); return {tok:!tok.includes(U.a)&&tok.includes(thumbSrc(P('pa'))),full:L.includes(U.a)&&L.includes(U.b),th:L.some(u=>Object.values(TH).includes(u))}; });
  ok(sh.tok,'لاعبو الملعب بالمصغّرات'); ok(sh.full&&!sh.th,'صورة التشكيلة تُرسم بالأصل');
  // كل دالة ترسم صورة أو تكتب في قاعدة البيانات أو تعدّل الصورة: ما تذكر المصغّرة أبدًا
  const src=await p.evaluate(()=>{ const F=Object.getOwnPropertyNames(window).filter(n=>{try{return typeof window[n]==='function'&&!/native code/.test(window[n]);}catch(e){return false;}}).map(n=>[n,String(window[n])]); const own=n=>/^(th[A-Z]|smNext$)/.test(n);
    const W=F.filter(([n,t])=>!own(n)&&/drawImage\(|toDataURL\(|toBlob\(|loadImg\(|photos\/|pf\.p\.photo=|openCropper\(|\bphSave\(/.test(t)); return {n:W.length,bad:W.filter(([n,t])=>/thumbSrc|\bTH\b/.test(t)).map(x=>x[0]),use:F.filter(([n,t])=>n!=='thumbSrc'&&!own(n)&&/thumbSrc\(/.test(t)).map(x=>x[0]).sort()}; });
  ok(src.n>8&&!src.bad.length&&/^(missingOf,)?(openPlayerInner,)?photoHTML,pitchHTML(,renderPlayers)?$/.test(src.use.join()),'المصغّرة للعرض ومعرفة وجود الصورة فقط ('+src.use+')، و'+src.n+' دالة رسم وحفظ وتعديل كلها بالأصل '+src.bad);
  // صورة جديدة: لا تظهر القديمة ولا لحظة
  const ch=await p.evaluate(async()=>{ const old=thumbSrc(P('pa')); U.a2=mkPh('#cc3',1024,1024); putMany({'photos/pa':U.a2,'players/pa/pv':900}); let bad=0; for(let i=0;i<40;i++){ await new Promise(r=>setTimeout(r,20)); if(P('pa').photo===U.a2&&thumbSrc(P('pa'))===old)bad++; } return {bad,now:P('pa').photo===U.a2&&avatar('pa').includes(U.a2)}; });
  ok(ch.bad===0&&ch.now,'الصورة الجديدة تظهر فورًا بلا مصغّرة قديمة');
  await p.waitForFunction(()=>thumbSrc(P('pa')).length<U.a2.length/3&&!thT,null,{timeout:20000}); await p.waitForTimeout(200); ok((await p.evaluate(()=>stored())).length===3,'مصغّرة جديدة، والقديمة انحذفت');
  await p.evaluate(()=>putMany({'players/pb':null,'photos/pb':null})); await done(p,2); await p.waitForTimeout(200); ok((await p.evaluate(()=>stored())).length===2,'حذف اللاعب يحذف مصغّرته');
  if(APP==='sports'){ await p.evaluate(()=>{U.s=mkPh('#939',1024,1024);putMany({'photos/f1':U.s,'settings/staff/f1':{n:'أبو تركي',r:1,b:1,l:0,at:1,pv:500}});go('staff');}); await done(p,3);
    const s=await p.evaluate(()=>{ go('staff'); const g=[...document.querySelectorAll('#pg-staff img')].map(i=>i.src===U.s); stfView('f1'); return {g,big:document.querySelector('#stfProf img').src===U.s,th:stfFace(stfGet('f1'),'avatar').includes(U.s)}; }); ok(s.g.filter(x=>!x).length===1&&s.g.filter(x=>x).length===1&&s.big&&!s.th,'الإدارة والحكام: المصغّرة للبطاقات، والأصل للرئيس وللملف'); await p.evaluate(()=>closeModal()); }
  // الفتح التالي: المصغّرات جاهزة من أول رسمة ولا تُصنع من جديد
  const n=APP==='sports'?3:2; await p.addInitScript(()=>{ const P=HTMLCanvasElement.prototype,o=P.toDataURL; window.__mk=0; P.toDataURL=function(){window.__mk++;return o.apply(this,arguments);}; });
  await p.reload(); await p.waitForFunction(()=>typeof ready!=='undefined'&&ready); ok(await p.evaluate(n=>Object.keys(TH).length===n&&thumbSrc(P('pa')).length<P('pa').photo.length/3,n),'الفتح التالي: المصغّرات من أول رسمة');
  await p.waitForTimeout(2300); ok(await p.evaluate(()=>window.__mk===0),'ولا تُصنع مرة ثانية');
  ok(await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('saff_photos');q.onsuccess=()=>{r(q.result.version===1);q.result.close();};})),'قاعدة الصور المشتركة بقيت على نسختها');
  await p.context().close();
  // متصفح ضعيف أو يحمي الخصوصية أو ذاكرته امتلأت (آيفون): الصورة الأصلية
  for(const [n,f] of [['ذاكرة الرسم ممتلئة (getContext فارغ)',()=>{HTMLCanvasElement.prototype.getContext=()=>null;}],['الرسم يطلع فارغًا',()=>{CanvasRenderingContext2D.prototype.drawImage=()=>{};}],['toDataURL يرجع data:,',()=>{HTMLCanvasElement.prototype.toDataURL=()=>'data:,';}],['toDataURL ممنوع',()=>{HTMLCanvasElement.prototype.toDataURL=()=>{throw new Error('SecurityError');};}],['المتصفح يشوّه قراءة الرسم',()=>{const o=CanvasRenderingContext2D.prototype.getImageData;CanvasRenderingContext2D.prototype.getImageData=function(){const d=o.apply(this,arguments);d.data.fill(255);return d;};}]]){
    // الصور المزروعة تُصنع بالرسم أيضًا، فنزرعها قبل التخريب
    const q=await open(); await q.evaluate(()=>{clearTimeout(thT);thT=1;}); await seed(q); await q.waitForFunction(()=>P('pa')&&P('pa').photo); await q.evaluate(f); await q.evaluate(()=>{thT=0;thSoon();}); await q.waitForFunction(()=>Object.keys(THX).length===3&&!thT,null,{timeout:20000}); ok(await q.evaluate(()=>{render();return Object.keys(TH).length===0&&avatar('pa').includes(U.a)&&avatar('pc').includes(U.c);}),n+': تبقى الصورة الأصلية'); await q.context().close(); }
  // التخزين معلّق أو ممنوع (تصفح خاص) أو ممتلئ أو انقطع: الفتح لا ينتظر، والمصغّرات تعمل لهذه الجلسة
  for(const [n,f] of [['التخزين معلّق',()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n){return n==='saff_thumbs'?{}:o.apply(this,arguments);};}],['التخزين ممنوع',()=>{IDBFactory.prototype.open=function(){throw new DOMException('x','SecurityError');};}],['بلا indexedDB',()=>{Object.defineProperty(window,'indexedDB',{value:undefined});}],['التخزين ممتلئ',()=>{const o=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){if(this.name!=='t')return o.apply(this,arguments);const r=o.apply(this,arguments);this.transaction.abort();return r;};}],['انقطع اتصال التخزين',()=>{const o=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(n){if(n==='t')throw new DOMException('Connection to Indexed Database server lost','UnknownError');return o.apply(this,arguments);};}]]){
    const q=await open(f); const ms=await q.evaluate(async()=>{const t=performance.now();await phLoadAll();return performance.now()-t;}); await seed(q); await done(q,3); ok(ms<500&&await q.evaluate(()=>!avatar('pa').includes(U.a)&&P('pa').photo===U.a),n+': يفتح بلا انتظار ('+Math.round(ms)+' ms) والمصغّرات تعمل'); await q.context().close(); }
  // مصغّرات وصلت متأخرة، ومصغّرة محفوظة لكنها تالفة، وخزن فيه خرابيط
  { const q=await open(); await seed(q); await done(q,3); await q.waitForTimeout(300);
    await q.evaluate(()=>thDB().then(d=>new Promise(r=>{const k=thKey(P('pb'),U.b),t=d.transaction('t','readwrite'),o=t.objectStore('t'); o.put({k,t:'data:image/jpeg;base64,'+'QUJD'.repeat(2000)},ROOT+'|'+k); o.put({k:'zz',t:'"><script>'},ROOT+'|zz'); o.put(null,ROOT+'|n'); t.oncomplete=r;})));
    await q.addInitScript(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n){if(n!=='saff_thumbs')return o.apply(this,arguments);const me=this,q={};window.__late=()=>{const r=o.call(me,n,1);r.onsuccess=()=>{q.result=r.result;q.onsuccess();};};return q;};});
    await q.reload(); await q.waitForFunction(()=>typeof ready!=='undefined'&&ready); await q.evaluate(()=>{window.A=P('pa').photo;window.B=P('pb').photo;clearTimeout(thT);thT=1;go('players');});
    const has=(q,v)=>q.evaluate(v=>[...document.querySelectorAll('#pg-players img')].some(i=>i.src===window[v]),v); ok(await has(q,'A'),'قبل وصول المخزن تظهر الأصلية');
    await q.evaluate(()=>window.__late()); await q.waitForFunction(()=>![...document.querySelectorAll('#pg-players img')].some(i=>i.src===A),null,{timeout:5000}); ok(true,'وصلت متأخرة: تتبدّل لحالها');
    await q.waitForFunction(()=>[...document.querySelectorAll('#pg-players img')].some(i=>i.src===B),null,{timeout:5000}); await q.waitForTimeout(300); ok(await q.evaluate(()=>[...document.querySelectorAll('#pg-players img')].every(i=>i.naturalWidth>0)&&!TH[thKey(P('pb'),B)]&&!TH.zz),'المصغّرة التالفة: ترجع الأصلية ولا تبقى صورة مكسورة'); ok((await q.evaluate(()=>thDB().then(d=>new Promise(r=>{const g=d.transaction('t').objectStore('t').count(ROOT+'|'+thKey(P('pb'),B));g.onsuccess=()=>r(g.result);}))))===0,'وتنحذف من المخزن');
    await q.context().close(); }
  // أكبر مكان لكل مصغّرة على الجوال والآيباد: لا تتمدّد فوق دقتها. والشفافة تبقى شفافة
  for(const w of [390,1024]){ const q=await open(); await q.setViewportSize({width:w,height:844}); await seed(q); await done(q,3);
    const m=await q.evaluate(async()=>{ const T=()=>Object.values(TH); let max=0,n=0; const look=()=>document.querySelectorAll('img').forEach(i=>{if(!T().includes(i.src))return;n++;max=Math.max(max,i.offsetWidth,i.offsetHeight);}); for(const t of [...document.querySelectorAll('.tab')].map(x=>x.dataset.t).filter(Boolean)){go(t);await new Promise(r=>setTimeout(r,60));look();}
      const big={}; for(const [k,f] of [['ملف اللاعب',()=>openPlayer('pa')],['نموذج التعديل',()=>openPlayerForm('pa')]]){f();await new Promise(r=>setTimeout(r,350));big[k]=[...document.querySelectorAll('#modal img')].filter(i=>i.offsetWidth>60).every(i=>!T().includes(i.src));closeModal();await new Promise(r=>setTimeout(r,350));}
      const im=await loadImg(thumbSrc(P('pc'))),c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,256,256).data;let tr=0;for(let i=3;i<d.length;i+=4)if(d[i]<250)tr++; return {max,n,big,tr}; });
    ok(m.n>3&&m.max*3<=256&&Object.values(m.big).every(Boolean)&&m.tr>1000,'عرض '+w+': أكبر مصغّرة '+m.max+' نقطة، والأماكن الكبيرة بالأصل، والشفافة شفافة '+JSON.stringify(m)); await q.context().close(); }
  // لاعبان بصورتين متشابهتين جدًا، ولاعب غيّر صورته لأخرى تشبهها: لا يأخذ أحد مصغّرة غيره
  { const q=await open(); const o=await q.evaluate(async()=>{ const a=mkPh('#c33',1024,1024), t=a.length>>1; let b=''; for(let i=700;i<t&&!b;i++){ const c=a.slice(0,i)+(a[i]==='A'?'B':'A')+a.slice(i+1); if(thKey({id:'x',pv:1},a)===thKey({id:'x',pv:1},c))b=c; } isCoach=true; putMany({'players/k1':pl('أول',{pv:5}),'players/k2':pl('ثان',{pv:5}),'photos/k1':a,'photos/k2':b}); await new Promise(r=>setTimeout(r,200)); const K=(i,v,u)=>thKey({id:i,pv:v},u); return b&&a!==b&&K('k1',5,a)!==K('k2',5,b)&&K('k1',5,a)!==K('k1',6,b); }); ok(o,'مفتاح مختلف لكل لاعب ولكل نسخة ولو تطابقت العيّنة'); await done(q,2); ok(await q.evaluate(()=>{const a=thumbSrc(P('k1')),b=thumbSrc(P('k2'));return Object.keys(TH).filter(k=>/^k1\|/.test(k)&&TH[k]===a).length===1&&Object.keys(TH).filter(k=>/^k2\|/.test(k)&&TH[k]===b).length===1;}),'ولكل واحد مصغّرته'); await q.context().close(); }
  ok(errors.length===0,'بدون أخطاء في الصفحة '+errors.slice(0,3).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
