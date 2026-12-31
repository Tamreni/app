// التمارين تنزل قسمين (startCloud) ويظهر الجديد قبل اكتمال السجل (sports-fresh.js): المعروض يطابق قاعدة البيانات دائمًا. مع محاكي Firebase محلي
const L=require('./lib.js'),{ok,hash,admin}=L, fs=require('fs'), path=require('path'), net=require('net'), {chromium}=require('playwright');
// بوابة: تعدّ ما ينزل، وتقطع الاتصال (down)، أو تقطعه بعد عدد من البايتات (cutAt)، أو تبطئه (slow)
let down=false, bytes=0, cutAt=0, slow=false; const socks=new Set(), kill=()=>socks.forEach(c=>c.destroy());
net.createServer(c=>{ if(down){c.destroy();return;} const u=net.connect(9000,'127.0.0.1'); socks.add(c); c.on('data',d=>u.write(d));
  u.on('data',d=>{ bytes+=d.length; if(cutAt&&bytes>cutAt){cutAt=0;kill();return;} if(!c.destroyed)c.write(d); if(slow){u.pause();setTimeout(()=>u.resume(),40);} });
  [c,u].forEach(x=>{x.on('error',()=>{}); x.on('close',()=>{c.destroy();u.destroy();socks.delete(c);});}); }).listen(9101,'127.0.0.1');
const st=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,q)=>(a[q]=v[q],a),{}):v);
let sd=+process.env.SEED||7; const rnd=()=>(sd=sd*48271%2147483647)/2147483647, pick=a=>a[Math.floor(rnd()*a.length)];
(async()=>{
  const g='gy1', D='tm/'+g+'/football/sessions', CH=hash(g,'2468'), JH=hash(g,'join|play1'), W=7*864e5, now=Date.now(), key=t=>'s'+Math.round(t).toString(36)+Math.floor(rnd()*36**5).toString(36).padStart(5,'0');
  const mk=(i,t)=>{ const r={}; for(let k=0;k<60;k++)r['p'+k]=1+Math.floor(rnd()*9); return {num:i,created:Math.round(t),date:new Date(t).toISOString().slice(0,10),time:'20:00',status:'done',ratings:r,att:{p1:true,p2:true}}; };
  await L.rules(L.NEW); const s=L.seed(g), f=s.tm[g].football; s.tm_groups[g]={name:'شباب الحي',created:1,lk:true}; s.tm_secrets={[g]:{ch:CH,jh:JH}}; s.tm_rules=true; f.sessions={};
  for(let i=0;i<60;i++){const t=now-(59-i)*W-36e5; f.sessions[key(t)]=mk(i+1,t);} const ks=Object.keys(f.sessions).sort(), SID=ks[59], OLD=ks[3]; f.sessions[SID].status='open';
  await admin('',s); const full=JSON.stringify(f.sessions).length;
  const br=await chromium.launch({args:['--force-prefers-reduced-motion']}), errs=[], warns=[];
  const dev=async off=>{ const cx=await br.newContext({viewport:{width:390,height:844},locale:'ar'});
    if(off)await cx.addInitScript(o=>{ const N=Date.now, R=Date; Date.now=()=>N()+o; window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(N()+o);}}; Date.now=()=>N()+o; },off); // ساعة الجوال غلط
    await cx.addInitScript(o=>{ if(!localStorage.__s){localStorage.__s=1;Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v));} },{saff_sp_open:'*',saff_sp_tour:'1',saff_sp_guide:'1',saff_sp_news:'["totm2","sim1","guide1","vid2","rules1","week1","mgr1","staff2","tour2","cap1","padel1"]',['saff_sp_join_'+g]:JH,['saff_sp_coach_'+g]:'1',['saff_sp_ch_'+g]:CH});
    await cx.route(/^https:/,r=>{ const m=r.request().url().match(/firebasejs\/[\d.]+\/(firebase-[a-z]+-compat\.js)/); if(!m)return r.abort(); let b=fs.readFileSync(path.join(process.env.FBDIR,m[1]),'utf8');
      if(/auth-compat/.test(m[1]))b+=`\n;(function(){var i=firebase.initializeApp;firebase.initializeApp=function(c){var a=i.call(firebase,c);firebase.database().useEmulator('127.0.0.1',9101);firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});return a;};})();`; r.fulfill({contentType:'application/javascript',body:b}); });
    const p=await cx.newPage(); p.on('pageerror',e=>/Access is denied for this document/.test(e.message)||errs.push(e.message)); p.on('console',m=>/index/i.test(m.text())&&warns.push(m.text())); return p; };
  const url='http://127.0.0.1:8765/sports.html?g='+g, live=p=>p.waitForFunction(()=>ready&&!window.SNAP,null,{timeout:30000}), open=async p=>{await p.goto(url);await live(p);};
  const eq=async(p,n=80)=>{ let a,b,v; for(let i=0;i<n;i++){ v=await admin(D); [a,b]=await p.evaluate(v=>[normalize({sessions:v}).sessions,S.sessions],v); if(st(a)===st(b))return Object.keys(b).length; await p.waitForTimeout(100); } return -1; };
  const same=async(p,m)=>{ const n=await eq(p); ok(n>=0,m+' ('+n+' تمرينًا)'); };
  const back=p=>p.evaluate(()=>{firebase.database().goOffline();firebase.database().goOnline();}), drop=async(p,fn)=>{ down=true; kill(); await fn(); await p.waitForTimeout(200); bytes=0; down=false; await back(p); };

  /* 1) كل حالة وحدها */
  const p=await dev(); await open(p); await same(p,'الفتح: كل التمارين مثل قاعدة البيانات'); ok(await p.evaluate(()=>Object.keys(S.sessions).join()===Object.keys(S.sessions).sort().join()),'الترتيب كما كان');
  await admin(D+'/'+OLD+'/ratings/p1',3); await same(p,'تعديل تمرين قديم'); await admin(D+'/'+SID+'/att/p2',null); await same(p,'تعديل تمرين اليوم'); await admin(D+'/'+ks[5],null); await same(p,'حذف قديم'); await admin(D+'/'+ks[57],null); await same(p,'حذف حديث');
  await p.evaluate(([a,b])=>putMany({['sessions/'+a+'/title']:'قديم',['sessions/'+b+'/title']:'جديد'}),[OLD,SID]); await p.waitForTimeout(300); await same(p,'حفظ من الجوال في القسمين معًا'); ok((await admin(D+'/'+OLD+'/title'))==='قديم'&&(await admin(D+'/'+SID+'/title'))==='جديد','ووصل قاعدة البيانات');
  for(let i=0;i<4;i++){ await drop(p,()=>admin(D+'/'+SID+'/checkin/p1',i+1)); await p.waitForFunction(([s,v])=>S.sessions[s].checkin.p1===v,[SID,i+1],{timeout:15000}); await p.waitForTimeout(300); if(i===0||i===3)ok(bytes<full/4,'الرجوع بعد الانقطاع '+(i+1)+': نزل '+Math.round(bytes/1024)+' من '+Math.round(full/1024)+' KB'); }
  down=true; kill(); await p.waitForTimeout(200); await p.evaluate(([a,b])=>putMany({['sessions/'+a+'/title']:'بدون نت',['sessions/'+b+'/title']:'بدون نت'}),[OLD,SID]); ok(await p.evaluate(([a,b])=>S.sessions[a].title==='بدون نت'&&S.sessions[b].title==='بدون نت',[OLD,SID]),'الحفظ بدون نت يظهر فورًا');
  down=false; await back(p); for(let i=0;i<50&&(await admin(D+'/'+SID+'/title'))!=='بدون نت';i++)await p.waitForTimeout(100); await same(p,'ويصل عند رجوع الاتصال');
  await admin(D,null); await same(p,'حذف كل التمارين'); ok(await p.evaluate(()=>RAWC.sessions===null),'الفارغ يبقى null'); await admin(D,f.sessions); await same(p,'استرجاع نسخة كاملة');

  /* 2) المفاتيح: أي حد وأي شكل، القسمان معًا = الكل، بلا فهرس وبلا رفض */
  const ODD=['s1','sbx1','12','007','-Nold1','Zed','zzzz','a','s','س1','s'+(now+9e10).toString(36)+'zzzzz','s'+(now-40*864e5).toString(36),'szzzzzzzz']; for(const k of ODD)await admin(D+'/'+encodeURIComponent(k),mk(0,now)); await same(p,'مفاتيح غريبة الشكل');
  const bad=await p.evaluate(async path=>{ const r=firebase.database().ref(path), v=(await r.once('value')).val(), K=Object.keys(v), n=[]; for(const c of K.concat(K.map(k=>k+'0'),['s-abc','s0','s'+(9e15).toString(36)])){ const [a,b]=await Promise.all([r.orderByKey().startAt(c).once('value'),r.orderByKey().endAt(c).once('value')]); const u=Object.assign({},b.val(),a.val()); if(Object.keys(u).sort().join()!==K.slice().sort().join())n.push(c); } return {n,t:K.length*2+3}; },D);
  ok(!bad.n.length,'حد القسمة عند '+bad.t+' مفتاحًا مختلفًا: لا ينقص شيء '+bad.n.join());

  /* 3) عشوائي: تعديل وإضافة وحذف وانقطاع وقطع أثناء التنزيل وإعادة فتح، ومن الجوال نفسه */
  const N=+process.env.N||150, cnt={}; let miss=[]; const act={
    edit:async K=>admin(D+'/'+encodeURIComponent(pick(K))+'/ratings/p'+Math.floor(rnd()*60),Math.floor(rnd()*10)+1), clear:async K=>admin(D+'/'+encodeURIComponent(pick(K))+'/ratings',null), del:async K=>K.length>8&&admin(D+'/'+encodeURIComponent(pick(K)),null),
    add:async()=>{const t=now-rnd()*90*864e5;await admin(D+'/'+key(t),mk(1,t));}, odd:async()=>admin(D+'/'+encodeURIComponent(pick(ODD)),mk(2,now)), whole:async K=>admin(D+'/'+encodeURIComponent(pick(K)),mk(3,now)),
    mine:async K=>p.evaluate(m=>putMany(m),{['sessions/'+pick(K)+'/title']:'ت'+rnd(),['sessions/'+pick(K)+'/notes']:'م'+rnd()}), mineDel:async K=>K.length>8&&p.evaluate(k=>put('sessions/'+k,null),pick(K)) };
  for(let i=0;i<N;i++){ const K=Object.keys(await admin(D)||{}), a=pick(Object.keys(act)), b=pick(Object.keys(act)), how=pick(['on','on','on','drop','mid','reload']); cnt[how]=(cnt[how]||0)+1;
    if(how==='on'){ await act[a](K); }
    else if(how==='drop')await drop(p,async()=>{ await act[a](K); await act[b](K); });
    else if(how==='mid'){ await drop(p,async()=>{ await act[a](K); await act[b](K); }); cutAt=500+Math.floor(rnd()*full/3); await p.waitForTimeout(150); cutAt=0; await back(p); }
    else{ if(rnd()<.5)cutAt=bytes+2000+Math.floor(rnd()*full); await p.goto(url); await act[a](K).catch(()=>{}); await p.waitForTimeout(100); cutAt=0; await live(p).catch(()=>{}); }
    if(/^mine/.test(a+b))await p.waitForTimeout(120); if(await eq(p)<0)miss.push(i+how+a+b); }
  ok(!miss.length,N+' تغييرًا عشوائيًا، كلها مطابقة للتنزيل الكامل '+JSON.stringify(cnt)+' '+miss.join());

  /* 4) الجديد قبل اكتمال السجل: يظهر للعرض فقط، ثم تحل البيانات الكاملة محله */
  await admin(D,f.sessions); await same(p,'رجوع البيانات الأولى'); await p.evaluate(()=>snapPut()); await p.waitForTimeout(500); await p.goto('about:blank');
  const NEW=key(now+1000); await admin(D+'/'+SID+'/status','done'); await admin(D+'/'+ks[58],null); await admin(D+'/'+NEW,{...mk(99,now),status:'open'}); await admin(D+'/'+OLD+'/title','قديم تغيّر'); await admin('tm/'+g+'/football/players/p2/name','فهد الجديد'); const was=JSON.stringify(await admin('tm/'+g));
  slow=true; await p.goto(url); 
  const r=await p.evaluate(async([n,d,o])=>{ for(let i=0;i<4000&&!(typeof SN!=='undefined'&&SNAP&&SN.fresh);i++)await new Promise(r=>setTimeout(r,5)); /* نفس اللحظة، حتى لا يكتمل التحديث بين الفحصين */ const x={n:!!S.sessions[n],d:!S.sessions[d],cur:(openSession()||{}).id===n,p:P('p2').name,cnt:Object.keys(S.sessions).length,o:S.sessions[o].title,hint:!!document.getElementById('snHint')}; put('settings/x',1); putVote('sessions/'+n+'/votes/p1','p2'); putMany({'settings/y':1}); x.toast=document.getElementById('toast').textContent; x.snap=SNAP; x.st=[SN.fail,SN.slow,navigator.onLine,Math.round(performance.now())]; return x; },[NEW,ks[58],OLD]);
  ok(r.n&&r.d&&r.cur&&r.p==='فهد الجديد'&&r.cnt===60,'ظهر التمرين الجديد واختفى المحذوف قبل اكتمال السجل '+JSON.stringify(r)); ok(r.snap&&r.hint&&/لحظة|يمكنك العرض فقط/.test(r.toast)&&!r.o,'والقفل باقٍ، والقديم من المحفوظ حتى يكتمل التحديث');
  slow=false; await live(p); await p.waitForTimeout(300); await same(p,'وبعد الاكتمال كل شيء مطابق'); ok(JSON.stringify(await admin('tm/'+g))===was&&await p.evaluate(()=>SN.raw===null),'ولم يُكتب شيء أثناء القفل');
  await p.context().close();

  /* 5) ساعة الجوال غلط */
  for(const [d,m] of [[400*864e5,'متقدمة سنة'],[-400*864e5,'متأخرة سنة'],[-now+864e5,'سنة 1970']]){ const q=await dev(d); await open(q); await same(q,'ساعة الجوال '+m); await admin(D+'/'+NEW+'/title',m); await admin(D+'/'+OLD+'/title',m); await same(q,'  والتعديل يصل'); await q.context().close(); }
  ok(!errs.length&&!warns.length,'بدون أخطاء ولا تحذير فهرس '+errs.concat(warns).join(' | ').slice(0,300)); await br.close(); process.exit();
})().catch(e=>{console.log('CRASH',e);process.exit(1);});
