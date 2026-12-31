// بصمة السجل (sdLoad/sdHook): التمارين المحفوظة لا تنزل مرة ثانية إذا لم تتغيّر، والمعروض يطابق قاعدة البيانات دائمًا. مع محاكي Firebase محلي
const L=require('./lib.js'),{ok,hash,admin}=L, fs=require('fs'), path=require('path'), net=require('net'), {chromium}=require('playwright');
// بوابة: تعدّ ما ينزل، وتقطع الاتصال (down)، أو تقطعه بعد عدد من البايتات (cutAt)، أو تبطئه (slow)
let down=false, bytes=0, cutAt=0, slow=false; const socks=new Set(), kill=()=>socks.forEach(c=>c.destroy());
net.createServer(c=>{ if(down){c.destroy();return;} const u=net.connect(9000,'127.0.0.1'); socks.add(c); c.on('data',d=>u.write(d));
  u.on('data',d=>{ bytes+=d.length; if(cutAt&&bytes>cutAt){cutAt=0;kill();return;} if(!c.destroyed)c.write(d); if(slow){u.pause();setTimeout(()=>u.resume(),40);} });
  [c,u].forEach(x=>{x.on('error',()=>{}); x.on('close',()=>{c.destroy();u.destroy();socks.delete(c);});}); }).listen(9101,'127.0.0.1');
const st=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,q)=>(a[q]=v[q],a),{}):v);
let renamed=false; let sd=+process.env.SEED||7; const rnd=()=>(sd=sd*48271%2147483647)/2147483647, pick=a=>a[Math.floor(rnd()*a.length)];
(async()=>{
  const g='gy1', D='tm/'+g+'/football/sessions', CH=hash(g,'2468'), JH=hash(g,'join|play1'), W=7*864e5, now=Date.now(), key=t=>'s'+Math.round(t).toString(36)+Math.floor(rnd()*36**5).toString(36).padStart(5,'0');
  const mk=(i,t)=>{ const r={}; for(let k=0;k<60;k++)r['p'+k]=1+Math.floor(rnd()*9); return {num:i,created:Math.round(t),date:new Date(t).toISOString().slice(0,10),time:'20:00',status:'done',ratings:r,att:{p1:true,p2:true}}; };
  await L.rules(L.NEW); const s=L.seed(g), f=s.tm[g].football; s.tm_groups[g]={name:'شباب الحي',created:1,lk:true}; s.tm_secrets={[g]:{ch:CH,jh:JH}}; s.tm_rules=true; f.sessions={};
  for(let i=0;i<60;i++){const t=now-(59-i)*W-36e5; f.sessions[key(t)]=mk(i+1,t);} const ks=Object.keys(f.sessions).sort(), SID=ks[59], OLD=ks[3]; f.sessions[SID].status='open';
  await admin('',s); const full=JSON.stringify(f.sessions).length;
  const br=await chromium.launch({args:['--force-prefers-reduced-motion']}), errs=[], warns=[], seeds=[];
  const dev=async off=>{ const cx=await br.newContext({viewport:{width:390,height:844},locale:'ar'});
    if(off)await cx.addInitScript(o=>{ const N=Date.now, R=Date; Date.now=()=>N()+o; window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(N()+o);}}; Date.now=()=>N()+o; },off); // ساعة الجوال غلط
    await cx.addInitScript(o=>{ if(!localStorage.__s){localStorage.__s=1;Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v));} },{saff_sp_open:'*',saff_sp_tour:'1',saff_sp_guide:'1',saff_sp_news:'["totm2","sim1","guide1","vid2","rules1","week1","mgr1","staff2","tour2","cap1","padel1"]',['saff_sp_join_'+g]:JH,['saff_sp_coach_'+g]:'1',['saff_sp_ch_'+g]:CH});
    await cx.route(/^https:/,r=>{ const m=r.request().url().match(/firebasejs\/[\d.]+\/(firebase-[a-z]+-compat\.js)/); if(!m)return r.abort(); let b=fs.readFileSync(path.join(process.env.FBDIR,m[1]),'utf8');
      if(renamed&&/database/.test(m[1]))b=b.replace(/onDataUpdate_/g,'zz1_').replace(/pendingWriteTree_/g,'zz2_'); if(/auth-compat/.test(m[1]))b+=`\n;(function(){var i=firebase.initializeApp;firebase.initializeApp=function(c){var a=i.call(firebase,c);firebase.database().useEmulator('127.0.0.1',9101);firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});return a;};})();`; r.fulfill({contentType:'application/javascript',body:b}); });
    const p=await cx.newPage(); p.on('pageerror',e=>/Access is denied for this document/.test(e.message)||errs.push(e.message)); p.on('console',m=>(/index/i.test(m.text())?warns:/^seed/.test(m.text())?seeds:[]).push(m.text())); return p; };
  const url='http://127.0.0.1:8765/sports.html?g='+g, live=p=>p.waitForFunction(()=>ready&&!window.SNAP,null,{timeout:30000}), open=async p=>{await p.goto(url);await live(p);};
  const eq=async(p,n=80)=>{ let a,b,v; for(let i=0;i<n;i++){ v=await admin(D); [a,b]=await p.evaluate(v=>[normalize({sessions:v}).sessions,S.sessions],v); if(st(a)===st(b))return Object.keys(b).length; await p.waitForTimeout(100); } return -1; };
  const same=async(p,m)=>{ const n=await eq(p); ok(n>=0,m+' ('+n+' تمرينًا)'); };
  const back=p=>p.evaluate(()=>{firebase.database().goOffline();firebase.database().goOnline();}), drop=async(p,fn)=>{ down=true; kill(); await fn(); await p.waitForTimeout(200); bytes=0; down=false; await back(p); };

  const save=p=>p.evaluate(async()=>{ for(let i=0;i<40&&sdSrv().w.allWrites.length;i++)await new Promise(r=>setTimeout(r,50)); clearTimeout(SD.t); SD.t=0; sdPut(); await new Promise(r=>setTimeout(r,60)); for(let i=0;i<60&&(SD.new[0]||SD.new[1])&&SD.on;i++)await new Promise(r=>setTimeout(r,30)); await new Promise(r=>setTimeout(r,60)); return sdDb(false,o=>o.getAll()); });
  const re=async p=>{ await p.goto('about:blank'); bytes=0; await p.goto(url); await live(p); await p.waitForTimeout(250); return {kb:Math.round(bytes/1024),hit:await p.evaluate(()=>SD.hit||0),on:await p.evaluate(()=>SD.on)}; };
  const FK=Math.round(full/1024); let r;

  /* 1) الفتح */
  const p=await dev(); await open(p); await same(p,'أول فتح كالمعتاد'); r=await save(p); ok(r.length===2&&r.every(x=>x.h&&x.d)&&r.map(x=>x.d.length).reduce((a,b)=>a+b)>full*.9,'حُفظ القسمان مع بصمتيهما'); ok(!/"absent"|"lateSet"/.test(r[0].d+r[1].d),'المحفوظ كما في قاعدة البيانات، بلا حقول التطبيق');
  r=await re(p); await same(p,'الفتح الثاني مطابق'); ok(r.hit===2&&r.kb<FK/8,'ولم ينزل السجل: '+r.kb+' من '+FK+' KB'); ok(await p.evaluate(()=>[...sdSrv().s.listens.get('/'+ROOT+'/sessions').values()].every(e=>SD.h.includes(e.hashFn()))),'والبصمة بعد الإدخال هي نفسها');
  await admin(D+'/'+OLD+'/title','وهو مفتوح'); await admin(D+'/'+SID+'/title','وهو مفتوح'); await same(p,'والتعديل الحي يصل بعد الفتح بالبصمة'); await p.evaluate(([a,b])=>putMany({['sessions/'+a+'/title']:'مني',['sessions/'+b+'/title']:'مني'}),[OLD,SID]); await p.waitForTimeout(200); await same(p,'والحفظ من الجوال');
  await save(p); await p.goto('about:blank'); await admin(D+'/'+SID+'/checkin/p1',7); r=await re(p); await same(p,'تغيّر تمرين حديث والتطبيق مغلق: يظهر'); ok(r.hit===1&&r.kb<FK/4,'ونزل قسمه وحده: '+r.kb+' KB'); await save(p);
  await p.goto('about:blank'); await admin(D+'/'+OLD+'/ratings/p1',2); r=await re(p); await same(p,'تغيّر تمرين قديم: يظهر'); ok(r.hit===1,'والحديث لم ينزل'); await save(p); await p.goto('about:blank'); await admin(D+'/'+ks[7],null); await re(p); await same(p,'حُذف تمرين والتطبيق مغلق: يختفي'); await save(p);
  await drop(p,()=>admin(D+'/'+SID+'/checkin/p1',9)); await same(p,'انقطاع بعد الفتح بالبصمة'); 
  down=true; kill(); await p.goto('about:blank'); await p.goto(url); await p.waitForTimeout(700); ok(await p.evaluate(()=>!ready||!!window.SNAP),'بلا اتصال: المحفوظ لا يُعرض وحده'); down=false; await live(p); await same(p,'ثم يكمل عند رجوع الاتصال');

  /* 2) محفوظ غير سليم */
  const mod=async(m,fn,hit,bad)=>{ await save(p); await p.evaluate(`(async()=>{const L=await sdDb(false,o=>o.getAll()),f=${fn};for(const x of L){const i=x.i;f(x);await sdDb(true,o=>o.put(x,ROOT+'|'+i));}})()`); seeds.length=0; const r=await re(p); if(bad)await p.waitForTimeout(3500); await same(p,m); ok(r.hit===hit&&!!seeds.length===!!bad,'  '+JSON.stringify([r.hit,seeds.length])); await p.evaluate(()=>{SD.on=true;}); await p.goto(url); await live(p); };
  await mod('بصمة غلط: ينزل كالمعتاد','x=>{x.h="AAAA"}',0); await mod('نص مقطوع','x=>{x.d=x.d.slice(0,99)}',0); await mod('محتوى تغيّر وبصمته صحيحة: يُكشف وينزل من جديد','x=>{x.d=x.d.replace(/"num":\\d+/g,\'"num":999\');x.c=sdSum(x.d);x.ok=0}',2,true);
  await mod('محتوى تالف: يُكشف قبل أن يظهر','x=>{x.d=x.d.replace(/"num":\\d+/g,\'"num":999\')}',0); await mod('قسم بحد مختلف','x=>{if(x.i===0)x.cut="s0"}',1); await mod('حد عمره أكثر من 75 يومًا: يتجدد','x=>{x.cut="s"+(Date.now()-80*864e5).toString(36)}',0); await mod('شكل قديم','x=>{x.v=0}',0); await mod('بلا القسم القديم','x=>{if(x.i===1)x.h=""}',0);
  await save(p); const q0=await p.context().newPage(); await q0.goto(url); await live(q0); await q0.evaluate(()=>{IDBObjectStore.prototype.put=()=>{throw new DOMException('x','QuotaExceededError');};}); await admin(D+'/'+SID+'/title','ممتلئ'); await same(q0,'التخزين ممتلئ'); await q0.waitForTimeout(100); await q0.close();
  await p.context().addInitScript(()=>{ if(localStorage.__idb)indexedDB.open=()=>{throw new Error('no idb');}; if(localStorage.__hang){const o=indexedDB.open.bind(indexedDB);indexedDB.open=(n,v)=>n==='saff_seed'?{}:o(n,v);} });
  await p.evaluate(()=>{localStorage.__hang='1';}); r=await re(p); await same(p,'التخزين معلّق: الفتح يكمل'); await p.evaluate(()=>{delete localStorage.__hang;localStorage.__idb='1';}); r=await re(p); await same(p,'بلا تخزين'); await p.evaluate(()=>{delete localStorage.__idb;});

  /* 3) مكتبة بشكل مختلف */
  await p.goto(url); await live(p); await save(p); renamed=true; r=await re(p); await same(p,'أسماء المكتبة الداخلية تغيّرت: تنزيل كالمعتاد'); ok(r.hit===0&&await p.evaluate(()=>!sdSrv()),'  بلا بصمة وبلا أخطاء'); renamed=false; await re(p);

  /* 4) سحب الصلاحية: لا يظهر شيء وينحذف المحفوظ */
  { await p.goto('about:blank'); const c=await dev(); await open(c); await save(c); await c.goto('about:blank'); await admin('tm_secrets/'+g+'/jh',hash(g,'join|new9')); await admin('tm_secrets/'+g+'/ch',hash(g,'new9')); await admin('tm_members/'+g,null); await c.goto(url); await c.waitForTimeout(2500);
    ok(await c.evaluate(()=>!ready&&!Object.keys(S.sessions||{}).length&&!RAWC.sessions),'صلاحية مسحوبة: لا يظهر شيء من المحفوظ'); ok(!((await c.evaluate(()=>sdDb(false,o=>o.getAll())))||[]).length,'  وينحذف من الجوال'); await admin('tm_secrets/'+g+'/jh',JH); await admin('tm_secrets/'+g+'/ch',CH); await c.context().close(); }

  /* 5) عشوائي: تعديل والتطبيق مفتوح أو مغلق، ثم فتح بالبصمة */
  await p.goto(url); await live(p); const N=+process.env.N||60; let miss=[],hits=0; const E=k=>D+'/'+encodeURIComponent(k), act=[K=>admin(E(pick(K))+'/ratings/p'+Math.floor(rnd()*60),1+Math.floor(rnd()*10)),K=>K.length>8&&admin(E(pick(K)),null),()=>admin(E(key(now-rnd()*90*864e5)),mk(1,now)),()=>admin(E(pick(['12','007','-Nold1','س1','zzz','s'])),mk(2,now)),K=>admin(E(pick(K))+'/teams',{0:'a',1:'b',5:{x:1.5}}),K=>admin(E(pick(K))+'/ratings',null),K=>p.evaluate(([k,v])=>put('sessions/'+k+'/title',v),[pick(K),'ن'+rnd()]).catch(()=>{}),()=>0,()=>0];
  for(let i=0;i<N;i++){ const K=Object.keys(await admin(D)||{}); if(rnd()<.5){await pick(act)(K);await p.waitForTimeout(80);} if(rnd()<.8)await save(p); await p.goto('about:blank'); if(rnd()<.6)await pick(act)(K); if(rnd()<.2)cutAt=bytes+3000+Math.floor(rnd()*full/2); await p.goto(url); await live(p).catch(()=>{}); cutAt=0; hits+=await p.evaluate(()=>SD.hit||0); if(await eq(p)<0)miss.push(i); }
  ok(!miss.length,N+' فتحًا عشوائيًا، كلها مطابقة للتنزيل الكامل '+miss.join()); ok(hits>N*.6,'واستُعملت البصمة '+hits+' مرة'); 
  ok(!errs.length&&!warns.length,'بدون أخطاء '+errs.concat(warns).join(' | ').slice(0,300)); await br.close(); process.exit();
})().catch(e=>{console.log('CRASH',e);process.exit(1);});
