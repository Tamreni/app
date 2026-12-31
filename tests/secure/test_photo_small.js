// الصورة الصغيرة photos/<id>_s: تُكتب بالقواعد الحالية كما هي (مجلس الإدارة، الإداري، اللاعب، تمرين ساف والنخبة)، ولا تصل لأي جوال مفتوح
const L=require('./lib.js'),{req,ok,hash,admin,anon}=L, fs=require('fs'), path=require('path'), {chromium}=require('playwright');
const g='gt1', F='tm/'+g+'/football/', CH=hash(g,'2468'), JH=hash(g,'join|play1'), TS={'.sv':'timestamp'}, IDS=['p1','p2','p3','p4'];
const pin=(app,id,p)=>{let x=app+'|'+id+'|'+p+'|saff',a=0x811c9dc5,b=5381;for(let i=0;i<x.length;i++){const c=x.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=(Math.imul(b,33)+c)>>>0;}return a.toString(16)+'.'+b.toString(16);};
(async()=>{
  const br=await chromium.launch(), errs=[]; let U;
  { const p=await br.newPage(); U=await p.evaluate(()=>['#c33','#3a3','#33c','#aa3','#0aa'].map(c=>{const x=document.createElement('canvas');x.width=x.height=1024;const k=x.getContext('2d');k.fillStyle=c;k.fillRect(0,0,1024,1024);for(let i=0;i<3500;i++){k.globalAlpha=.25+.5*((i*37%97)/97);k.fillStyle=i%3?c:'#fff';k.fillRect((i*131)%1024,(i*197)%1024,14,14);}return x.toDataURL('image/jpeg',.88);})); await p.close(); }
  const data=()=>{ const players={},photos={},att={}; IDS.forEach((k,i)=>{ players[k]={name:'سالم فهد ناصر علي'.split(' ')[i],age:25,foot:'R',pos:'CM',attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25},created:1,pv:100+i}; photos[k]=U[i]; att[k]=true; });
    const d=new Date(Date.now()+864e5+3*36e5).toISOString().slice(0,10); return {players,photos,settings:{a:1},sessions:{s1:{num:1,size:7,status:'open',created:1,att,date:d,time:'20:00',mgr:'p1',teams:{A:{name:'الأخضر',slots:{}},B:{name:'الأبيض',slots:{}}}}}}; };
  const seed=async()=>{ const f=data(); f.pins={p1:pin('sports','p1','1111'),p2:pin('sports','p2','2222')}; await admin('',{tm_groups:{[g]:{name:'شباب الحي',created:1,lk:true}},tm_secrets:{[g]:{ch:CH,jh:JH}},tm:{[g]:{football:f}},training:data(),training_elite:data()}); };
  /* ---- القواعد ---- */
  await L.rules(L.NEW); await seed();
  const dev=async(k,h)=>{const u=await anon(); if(k){await req('PUT','tm_try/'+g+'/'+u.localId,{k,h,n:1,t:TS},u.idToken); ok((await req('PUT','tm_members/'+g+'/'+u.localId+'/'+k,h,u.idToken)).ok,'جهاز '+k);} return u;};
  const c=await dev('c',CH), j=await dev('j',JH), x=await dev(), sm='data:image/jpeg;v=100;base64,/9j/AAAA'; ok((await req('PUT','tm_members/'+g+'/'+j.localId+'/p/football/p1',pin('sports','p1','1111'),j.idToken)).ok,'جهاز الإداري');
  for(const [u,n] of [[c,'مجلس الإدارة'],[j,'اللاعب والإداري']]){ ok((await req('PUT',F+'photos/p1_s',sm,u.idToken)).ok,n+' يكتب الصغيرة'); ok((await req('GET',F+'photos/p1_s',undefined,u.idToken)).v===sm,n+' يقرؤها'); ok((await req('PUT',F+'photos/p1_s',null,u.idToken)).ok,n+' يحذفها'); }
  ok((await req('PATCH','tm/'+g+'/football',{'players/p4':null,'photos/p4':null,'photos/p4_s':null,'phones/p4':null},c.idToken)).ok,'حذف اللاعب مع صورتيه بدفعة واحدة');
  ok((await req('PUT',F+'photos/p1_s',sm,x.idToken)).status===401&&(await req('GET',F+'photos/p1_s',undefined,x.idToken)).status===401,'غريب لا يكتبها ولا يقرؤها');
  for(const r of ['training','training_elite'])ok((await req('PUT',r+'/photos/p1_s',sm,x.idToken)).ok&&(await req('PATCH',r,{'photos/p1_s':null},x.idToken)).ok,r+': تُكتب وتُحذف');
  /* ---- التطبيق الحقيقي على القواعد نفسها ---- */
  const open=async(app,ls)=>{ const cx=await br.newContext({viewport:{width:390,height:844},locale:'ar',timezoneId:'Asia/Riyadh'}); await cx.addInitScript(o=>{ if(!localStorage.__s){localStorage.__s=1;Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v));} },ls);
    await cx.route(/^https:/,r=>{const m=r.request().url().match(/firebasejs\/[\d.]+\/(firebase-[a-z]+-compat\.js)/); if(!m)return r.abort(); let t=fs.readFileSync(path.join(process.env.FBDIR,m[1]),'utf8');
      if(/auth-compat/.test(m[1])) t+=`\n;(function(){var i=firebase.initializeApp;firebase.initializeApp=function(c){var a=i.call(firebase,c);firebase.database().useEmulator('127.0.0.1',9000);firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});return a;};})();`; r.fulfill({contentType:'application/javascript',body:t});});
    const p=await cx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.ws=0; const cd=await cx.newCDPSession(p); await cd.send('Network.enable'); cd.on('Network.webSocketFrameReceived',e=>p.ws+=e.response.payloadData.length); cd.on('Network.webSocketFrameSent',e=>p.up=(p.up||0)+e.response.payloadData.length);
    await p.goto(`http://127.0.0.1:8765/${app}.html${app==='sports'?'?g='+g:''}`); await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:20000}); return p; };
  const quiet=P=>Object.fromEntries(['tour','crowdintro','guide','rules','vidseen2','news'].map(k=>[P+k,k==='news'?'["totm2","sim1","guide1","vid2","rules1","week1","mgr1","staff2","tour2","cap1","padel1"]':'1']).concat([[P+'open','*']]));
  const v=(u,n)=>typeof u==='string'&&u.startsWith('data:image/jpeg;v='+n+';base64,')&&u.length>2000&&u.length<U[0].length/3;
  for(const [app,P,R] of [['sports','saff_sp_',F],['training','saff_tr_','training/'],['elite','saff_el_','training_elite/']]){ await seed(); const S=app==='sports', q=quiet(P);
    const pl=await open(app,{...q,...(S?{[P+'join_'+g]:JH}:{}),[P+'me_skip']:'1',[P+'me_skip_'+g]:'1'}); await pl.waitForFunction(n=>Object.keys(PH).length===n,4,{timeout:15000}); await pl.waitForTimeout(3000);
    ok(!Object.keys(await admin(R+'photos')).some(k=>/_s$/.test(k)),app+': جوال اللاعب لا يكمل صور غيره'); const ws=pl.ws, n0=await pl.evaluate(()=>{window.__r=0;const o=render;render=function(){__r++;return o.apply(this,arguments);};return 1;});
    const co=await open(app,{...q,...(S?{[P+'coach_'+g]:'1',[P+'ch_'+g]:CH}:{[P+'coach']:'1'})}); let ph; for(let i=0;i<60;i++){ ph=await admin(R+'photos'); if(IDS.every(k=>ph[k+'_s']))break; await co.waitForTimeout(250); }
    ok(IDS.every((k,i)=>v(ph[k+'_s'],100+i)),app+': جوال مجلس الإدارة يكمل الناقصة'); ok(IDS.every((k,i)=>ph[k]===U[i]),app+': الأصلية كما هي');
    console.log('  '+app+' board sent KB',Math.round(co.up/1024),'| small KB',(IDS.reduce((a,k)=>a+ph[k+'_s'].length,0)/4096).toFixed(1),'| original KB',(IDS.reduce((a,k)=>a+ph[k].length,0)/4096).toFixed(1));
    await pl.waitForTimeout(500); ok(pl.ws-ws<400&&await pl.evaluate(()=>__r)===0,app+': الجوال المفتوح لم يصله شيء من الرفع ('+(pl.ws-ws)+' بايت)'); await co.context().close(); await pl.context().close();
    // لاعب يغيّر صورته (وهو الإداري في «تمريني»): الصغيرتان الأصل ورقمه من جواله
    await admin(R+'pins/p1',null); const p=await open(app,{...q,...(S?{[P+'join_'+g]:JH}:{}),[P+'me_skip']:'1',[P+'me_skip_'+g]:'1'}); const h=await p.evaluate(()=>pinHash('p1','1111')); await admin(R+'pins/p1',h); await p.waitForFunction(()=>S.pins?S.pins.p1:RAWC.pins&&RAWC.pins.p1);
    await p.evaluate(([P,h])=>{ [lk(P+'me'),lk(P+'me_gt1')].forEach(k=>localStorage.setItem(k,'p1')); [P+'meh',P+'meh_gt1'].forEach(k=>localStorage.setItem(k,h)); },[P,h]); ok(await p.evaluate(()=>myId())==='p1',app+': الجهاز معروف');
    if(S)await p.waitForFunction(()=>{go('session');return MGR===true;},null,{timeout:15000,polling:500}).then(()=>ok(true,'الإداري يعمل'),()=>ok(false,'الإداري يعمل'));
    await p.evaluate(([S,u])=>{ if(S)openSelfReg('p1'); else editMyPhoto(); pf.p.photo=u; if(S)saveSelfReg(); else saveMyPhoto(); },[S,U[4]]); let n; for(let i=0;i<60;i++){ n=await admin(R); if(n.players.p1.pv>1000&&v((n.photos||{}).p1_s,n.players.p1.pv))break; await p.waitForTimeout(250); }
    ok(n.photos.p1===U[4]&&v(n.photos.p1_s,n.players.p1.pv),app+': صورة اللاعب الجديدة: الأصل كامل والصغيرة برقمه'); ok(v(n.photos.p2_s,101)&&n.photos.p2===U[1],app+': صور غيره كما هي'); await p.context().close(); }
  ok(errs.length===0,'بدون أخطاء '+errs.slice(0,3).join(' | ')); await br.close();
})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(1);});
